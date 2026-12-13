import { createRandom, shortHash, stableStringify } from './random';
import { q } from './math';
import { validate, formatAnswer } from './validate';
import { exportWorksheet } from './worksheet';
import type { BatchOptions, Difficulty, DifficultyEstimate, Domain, GenerateOptions, GeneratorContext, PracticeSetOptions, Problem, SkillDefinition, SkillDescriptor } from './types';
export const ENGINE_VERSION = '0.1.0';
export type DomainLoader = () => Promise<{ skills: SkillDefinition[] }>;
export interface EngineOptions { catalog?: SkillDescriptor[]; loaders?: Partial<Record<Domain, DomainLoader>>; skills?: SkillDefinition[] }
function difficultyFor(skill: SkillDescriptor, difficulty: Difficulty): Difficulty {
  if (!difficulty || typeof difficulty !== 'object' || Array.isArray(difficulty)) throw new TypeError('Difficulty must be an object.');
  const result: Difficulty = {};
  for (const [key, value] of Object.entries(difficulty)) {
    if (value === undefined) continue;
    if (!skill.parameters.includes(key as never)) throw new RangeError(`${skill.id} does not support the parameter ${key}.`);
    if (key === 'allowNegatives' || key === 'allowFractions') { if (typeof value !== 'boolean') throw new TypeError(`${key} must be true or false.`); }
    else if (key === 'coefficientRange') {
      if (!Array.isArray(value) || value.length !== 2 || value.some(v => !Number.isSafeInteger(v) || Math.abs(v) > 1000) || value[0] > value[1] || (value[0] === 0 && value[1] === 0)) throw new RangeError('coefficientRange must contain a nonzero integer, within [-1000, 1000].');
    } else {
      const bounds = key === 'maxNumber' ? [2, 1000] : key === 'degree' ? [1, 6] : key === 'terms' ? [2, 8] : [1, 20];
      if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < bounds[0] || value > bounds[1]) throw new RangeError(`${key} must be an integer from ${bounds[0]} to ${bounds[1]}.`);
    }
    (result as Record<string, unknown>)[key] = Array.isArray(value) ? [...value] : value;
  }
  return result;
}
function abort(signal?: AbortSignal): void { if (signal?.aborted) throw new DOMException('Generation cancelled.', 'AbortError'); }
const yieldThread = () => new Promise<void>(resolve => setTimeout(resolve, 0));
export function createEngine(options: EngineOptions = {}) {
  const descriptors = new Map((options.catalog ?? []).map(s => [s.id, s]));
  const registry = new Map<string, SkillDefinition>();
  const loading = new Map<Domain, Promise<void>>();
  function addSkill(skill: SkillDefinition, fromCatalog = false): void {
    if (!skill.id || !/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(skill.id)) throw new TypeError('Skill IDs must be lowercase dotted or hyphenated names.');
    if (registry.has(skill.id) || (!fromCatalog && descriptors.has(skill.id))) throw new Error(`Skill already registered: ${skill.id}`);
    if (!skill.version || typeof skill.generate !== 'function') throw new TypeError('A plugin needs a version and a generator.');
    registry.set(skill.id, skill);
    const { generate: _generate, version: _version, ...descriptor } = skill;
    descriptors.set(skill.id, descriptor);
  }
  const registerSkill = (skill: SkillDefinition): void => addSkill(skill);
  (options.skills ?? []).forEach(registerSkill);
  function descriptor(id: string): SkillDescriptor { const result = descriptors.get(id); if (!result) throw new RangeError(`Unknown skill: ${id}`); return result; }
  async function loadSkill(id: string): Promise<SkillDefinition> {
    if (!registry.has(id)) {
      const meta = descriptor(id); const loader = options.loaders?.[meta.domain];
      if (!loader) throw new Error(`No module loader for ${meta.domain}.`);
      if (!loading.has(meta.domain)) {
        const promise = loader().then(({ skills }) => { skills.forEach(skill => addSkill(skill, true)); }).catch(error => { loading.delete(meta.domain); throw error; });
        loading.set(meta.domain, promise);
      }
      await loading.get(meta.domain);
    }
    const result = registry.get(id); if (!result) throw new Error(`Module did not register ${id}.`); return result;
  }
  function checkOptions(config: GenerateOptions): Difficulty {
    if (!config || typeof config !== 'object' || typeof config.skill !== 'string') throw new TypeError('Provide a skill and a seed.');
    if (!((typeof config.seed === 'string' && config.seed.length > 0 && config.seed.length <= 256) || (typeof config.seed === 'number' && Number.isSafeInteger(config.seed)))) throw new TypeError('Seed must be a nonempty string up to 256 characters, or a safe integer.');
    return difficultyFor(descriptor(config.skill), config.difficulty ?? {});
  }
  function construct(skill: SkillDefinition, config: GenerateOptions, difficulty: Difficulty): Problem {
    const identity = stableStringify([ENGINE_VERSION, skill.id, skill.version, config.seed, difficulty]);
    const rng = createRandom(stableStringify([ENGINE_VERSION, skill.id, skill.version, config.seed])), max = difficulty.maxNumber ?? 12;
    const context: GeneratorContext = {
      rng, max, difficulty,
      integer(min = 1, upper = max) { const magnitude = rng.int(min, upper); const negative = rng.bool(); return difficulty.allowNegatives && min >= 0 && negative ? -magnitude : magnitude; }
    };
    const draft = skill.generate(context);
    return {
      ...draft,
      id: `${skill.id}:${shortHash(identity)}`,
      schemaVersion: 1, engineVersion: ENGINE_VERSION, generatorVersion: skill.version,
      seed: config.seed, skill: skill.id, domain: skill.domain, title: skill.title,
      difficulty: { ...difficulty, ...(difficulty.coefficientRange ? { coefficientRange: [...difficulty.coefficientRange] as [number, number] } : {}) }, prerequisites: [...skill.prerequisites], answerFormat: skill.answerFormat,
      estimatedSeconds: Math.max(15, draft.solution.length * 20),
      provenance: (draft.provenance ?? [{ kind: 'original' as const, source: `src/domains/${skill.domain}.ts`, note: 'Constructive generator written for Poiesis Problems.' }]).map(item => ({...item}))
    };
  }
  async function generate(config: GenerateOptions): Promise<Problem> {
    const difficulty = checkOptions(config); const skill = await loadSkill(config.skill); return construct(skill, config, difficulty);
  }
  async function generateBatch(config: GenerateOptions, count: number, settings: BatchOptions = {}): Promise<Problem[]> {
    if (!Number.isSafeInteger(count) || count < 0 || count > 10000) throw new RangeError('Batch size must be from 0 to 10,000.');
    const difficulty = checkOptions(config); abort(settings.signal);
    const skill = await loadSkill(config.skill); abort(settings.signal);
    const chunk = settings.chunkSize ?? 100;
    if (!Number.isSafeInteger(chunk) || chunk < 1 || chunk > 1000) throw new RangeError('Chunk size must be from 1 to 1,000.');
    const problems: Problem[] = [];
    for (let i = 0; i < count; i++) {
      abort(settings.signal);
      problems.push(construct(skill, { ...config, seed: `${String(config.seed).slice(0,190)}:${typeof config.seed}:${shortHash(stableStringify(config.seed))}/batch/${i}` }, difficulty));
      if ((i + 1) % chunk === 0) { settings.onProgress?.(i + 1, count); if (i + 1 < count) await yieldThread(); }
    }
    settings.onProgress?.(count, count); return problems;
  }
  async function generatePracticeSet(config: PracticeSetOptions, settings: BatchOptions = {}): Promise<Problem[]> {
    if (!config || typeof config !== 'object' || Array.isArray(config)) throw new TypeError('Provide a practice set configuration.');
    const { seed, count } = config, order = config.order === undefined ? 'interleaved' : config.order;
    if (!Number.isSafeInteger(count) || count < 0 || count > 10000) throw new RangeError('Practice set size must be from 0 to 10,000.');
    if (!((typeof seed === 'string' && seed.length > 0 && seed.length <= 256) || (typeof seed === 'number' && Number.isSafeInteger(seed)))) throw new TypeError('Seed must be a nonempty string up to 256 characters, or a safe integer.');
    if (order !== 'interleaved' && order !== 'grouped') throw new RangeError('Practice order must be interleaved or grouped.');
    if (!Array.isArray(config.skills) || config.skills.length < 1 || config.skills.length > 10000) throw new RangeError('Choose from 1 to 10,000 distinct skills.');
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) throw new TypeError('Batch settings must be an object.');
    const { signal, onProgress } = settings, chunk = settings.chunkSize ?? 100;
    if (!Number.isSafeInteger(chunk) || chunk < 1 || chunk > 1000) throw new RangeError('Chunk size must be from 1 to 1,000.');
    if (onProgress !== undefined && typeof onProgress !== 'function') throw new TypeError('onProgress must be a function.');
    if (signal !== undefined && (!signal || typeof signal !== 'object' || typeof signal.aborted !== 'boolean')) throw new TypeError('signal must be an AbortSignal.');
    const seen = new Set<string>();
    // Normalize every selection before loading modules or producing any problems/callbacks.
    const selections = Array.from(config.skills, selection => {
      if (typeof selection !== 'string' && (!selection || typeof selection !== 'object' || Array.isArray(selection))) throw new TypeError('Each selection needs a skill ID and optional difficulty.');
      const skill = typeof selection === 'string' ? selection : selection.skill;
      if (typeof skill !== 'string') throw new TypeError('Each selection needs a skill ID.');
      if (seen.has(skill)) throw new RangeError(`Duplicate practice skill: ${skill}`);
      seen.add(skill);
      const requested = typeof selection === 'string' || selection.difficulty === undefined ? {} : selection.difficulty;
      return { skill, difficulty: difficultyFor(descriptor(skill), requested) };
    });
    abort(signal);
    if (count === 0) { onProgress?.(0, 0); return []; }

    // One seeded permutation determines both balanced remainder allocation and cyclic order.
    // Distinct neighbors, including cycle boundaries, are guaranteed whenever >1 skill is selected.
    const permutation = createRandom(stableStringify([ENGINE_VERSION, 'practice-v1', seed, selections.map(s => s.skill)]))
      .shuffle(selections.map((_, index) => index));
    const allocations = selections.map(() => Math.floor(count / selections.length));
    for (let i = 0; i < count % selections.length; i++) allocations[permutation[i]]++;
    const schedule = order === 'interleaved'
      ? Array.from({ length: count }, (_, index) => permutation[index % selections.length])
      : selections.flatMap((_, index) => Array<number>(allocations[index]).fill(index));
    // Only allocated domains are loaded, but all descriptor-level configuration was checked above.
    const definitions = await Promise.all(selections.map((s, index) => allocations[index] ? loadSkill(s.skill) : undefined));
    abort(signal);
    const prefix = `${String(seed).slice(0,170)}:${typeof seed}:${shortHash(stableStringify(seed))}/practice-v1`;
    const occurrences = selections.map(() => 0), problems: Problem[] = [];
    for (let index = 0; index < schedule.length; index++) {
      abort(signal);
      const selected = schedule[index], { skill, difficulty } = selections[selected];
      // A skill's nth problem is identical in grouped and interleaved sets, and directly replayable.
      const childSeed = `${prefix}/${selected}/${occurrences[selected]++}`;
      problems.push(construct(definitions[selected]!, { skill, seed: childSeed }, difficulty));
      const completed = index + 1;
      if (completed % chunk === 0 || completed === count) {
        onProgress?.(completed, count);
        if (completed < count) await yieldThread();
      }
    }
    return problems;
  }
  function estimateDifficulty(problem: Problem): DifficultyEstimate {
    const level = descriptor(problem.skill).level;
    return { computational: Math.min(5, 1 + Math.log10(Math.max(2, problem.difficulty.maxNumber ?? 12))), conceptual: { Elementary: 1, 'Middle school': 2, 'High school': 3, Undergraduate: 4 }[level], reasoningSteps: problem.solution.length, estimatedSeconds: problem.estimatedSeconds, basis: 'heuristic', calibrated: false };
  }
  function generateDistractors(problem: Problem): string[] {
    const candidates = [...(problem.distractors ?? [])];
    if (problem.answer.kind === 'rational') {
      const answer = q(problem.answer.value);
      candidates.push(answer.add(1).toFraction(), answer.sub(1).toFraction(), answer.neg().toFraction());
    }
    const unique = new Map<string, string>();
    for (const candidate of candidates) {
      const result = validate(problem, candidate);
      if (!result.correct && result.status !== 'invalid') unique.set(result.normalized ?? candidate.toLowerCase(), candidate);
    }
    return [...unique.values()].slice(0, 4);
  }
  return {
    generate, generateBatch, generatePracticeSet, validate, registerSkill, estimateDifficulty, generateDistractors, exportWorksheet, formatAnswer,
    listSkills: (): SkillDescriptor[] => [...descriptors.values()].map(s => ({...s, tags: [...s.tags], prerequisites: [...s.prerequisites], parameters: [...s.parameters]})),
    getPrerequisites: (id: string): string[] => [...descriptor(id).prerequisites],
    getHint: (problem: Problem, index = 0): string | undefined => problem.hints[index],
    getSolution: (problem: Problem) => problem.solution.map(step => ({...step})),
    generateVariant: (problem: Problem, constraints: Difficulty) => generate({ skill: problem.skill, seed: problem.seed, difficulty: { ...problem.difficulty, ...constraints } })
  };
}
export type MathEngine = ReturnType<typeof createEngine>;
