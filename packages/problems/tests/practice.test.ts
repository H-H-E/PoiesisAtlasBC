import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine, math, type BatchOptions, type PracticeSetOptions, type Problem, type SkillDefinition } from '../src/index';
import { verifyFoundationProblem } from './foundation-oracle';
import { verifyDomainProblem } from './domain-oracle';

function simpleSkill(id: string, generated: () => void = () => {}): SkillDefinition {
  return {
    id, version: '1', domain: 'foundations', title: id, description: 'A test doubling family.',
    level: 'Elementary', prerequisites: [], tags: [], parameters: ['maxNumber'], answerFormat: 'An integer.',
    generate({ rng, max }) {
      generated();
      const n = rng.int(1, max);
      return {
        statement: `Double ${n}.`, latex: `2 \\times ${n}`,
        answer: { kind: 'rational', value: String(2 * n), form: 'integer' },
        expression: { type: 'operation', operator: '*', args: [{ type: 'number', value: '2' }, { type: 'number', value: String(n) }] },
        params: { n }, hints: ['Add the number to itself.'], solution: [{ text: `${n} + ${n} = ${2 * n}.` }],
      };
    },
  };
}

function bySkill(problems: Problem[]): Record<string, Problem[]> {
  const groups: Record<string, Problem[]> = {};
  for (const problem of problems) (groups[problem.skill] ??= []).push(problem);
  return groups;
}

test('mixed practice loads multiple domains, balances counts and preserves mathematical correctness', async () => {
  const config: PracticeSetOptions = {
    seed: 'mixed-classroom', count: 17,
    skills: ['arithmetic.addition', 'algebra.linear-equations.two-step', 'probability.dice.sum', 'calculus.derivatives.polynomial'],
  };
  const problems = await math.generatePracticeSet(config);
  assert.equal(problems.length, config.count);
  assert.equal(new Set(problems.map(p => p.id)).size, config.count);
  assert.equal(new Set(problems.map(p => p.domain)).size, 4);
  const counts = Object.values(bySkill(problems)).map(group => group.length);
  assert.equal(counts.length, config.skills.length);
  assert.ok(Math.max(...counts) - Math.min(...counts) <= 1);
  for (let i = 0; i < problems.length; i++) {
    const p = problems[i];
    assert.ok(p.domain === 'foundations' ? verifyFoundationProblem(p) : verifyDomainProblem(p));
    assert.ok(math.validate(p, math.formatAnswer(p.answer)).correct);
    if (i > 0) assert.notEqual(p.skill, problems[i - 1].skill);
  }
});

test('practice children replay independently; typed seeds and chunk settings do not collapse identity', async () => {
  const config: PracticeSetOptions = { seed: 'a'.repeat(256), count: 15, skills: ['fractions.add', 'functions.sequences.arithmetic-term'] };
  const a = await math.generatePracticeSet(config, { chunkSize: 4 });
  assert.deepEqual(a, await math.generatePracticeSet(config, { chunkSize: 1000 }));
  assert.deepEqual(a, JSON.parse(JSON.stringify(a)));
  for (const p of a) {
    assert.equal(typeof p.seed, 'string');
    assert.ok(String(p.seed).length <= 256);
    assert.deepEqual(p, await math.generate({ skill: p.skill, seed: p.seed, difficulty: p.difficulty }));
  }
  const numeric = await math.generatePracticeSet({ ...config, seed: 42 });
  const text = await math.generatePracticeSet({ ...config, seed: '42' });
  assert.notDeepEqual(numeric.map(p => p.id), text.map(p => p.id));
  assert.notDeepEqual(a.map(p => p.id), (await math.generatePracticeSet({ ...config, seed: 'b'.repeat(256) })).map(p => p.id));
});

test('grouped order preserves selection order and has exactly the same per-skill problems as interleaving', async () => {
  const skills = ['arithmetic.addition', 'fractions.multiply', 'functions.sequences.arithmetic-sum'];
  const config: PracticeSetOptions = { seed: 'order-modes', count: 14, skills };
  const interleaved = await math.generatePracticeSet(config);
  const grouped = await math.generatePracticeSet({ ...config, order: 'grouped' });
  assert.deepEqual(bySkill(grouped), bySkill(interleaved));
  const runs = grouped.filter((p, index) => index === 0 || p.skill !== grouped[index - 1].skill).map(p => p.skill);
  assert.deepEqual(runs, skills);
  assert.deepEqual(grouped, await math.generatePracticeSet({ ...config, order: 'grouped' }));
});

test('balanced scheduling avoids adjacent repeats across cycle and short-set boundaries', async () => {
  const all = Array.from({ length: 7 }, (_, i) => simpleSkill(`practice.skill-${i}`));
  const engine = createEngine({ skills: all });
  for (const n of [1, 2, 3, 7]) {
    const skills = all.slice(0, n).map(s => s.id);
    for (const count of [0, 1, n - 1, n, n + 1, 2 * n, 3 * n + 1]) {
      for (const seed of [0, 9, 'blocks']) {
        const problems = await engine.generatePracticeSet({ seed, count, skills });
        const groups = bySkill(problems), counts = skills.map(skill => groups[skill]?.length ?? 0);
        assert.equal(problems.length, count);
        assert.ok(Math.max(...counts) - Math.min(...counts) <= 1);
        if (count >= n) assert.ok(counts.every(c => c > 0));
        if (n > 1) for (let i = 1; i < problems.length; i++) assert.notEqual(problems[i - 1].skill, problems[i].skill);
      }
    }
  }
  const skills = all.slice(0, 3).map(s => s.id), recipients = new Set<string>();
  for (let seed = 0; seed < 30; seed++) {
    const group = bySkill(await engine.generatePracticeSet({ seed, count: 4, skills }));
    recipients.add(skills.find(skill => group[skill]?.length === 2)!);
  }
  assert.equal(recipients.size, 3, 'Remainders should not always favor the first input skill.');
});

test('interleaved set growth preserves its prefix while per-skill difficulty remains isolated', async () => {
  const config: PracticeSetOptions = {
    seed: 'difficulty', count: 9,
    skills: [
      { skill: 'arithmetic.addition', difficulty: { maxNumber: 2, allowNegatives: false } },
      { skill: 'calculus.derivatives.polynomial', difficulty: { maxNumber: 7, degree: 5 } },
      { skill: 'statistics.mean', difficulty: { maxNumber: 50, terms: 8 } },
    ],
  };
  const problems = await math.generatePracticeSet(config);
  assert.deepEqual(problems, (await math.generatePracticeSet({ ...config, count: 22 })).slice(0, config.count));
  for (const p of problems) {
    const requested = config.skills.find(selection => typeof selection !== 'string' && selection.skill === p.skill);
    assert.ok(requested && typeof requested !== 'string');
    assert.deepEqual(p.difficulty, requested.difficulty);
    assert.ok(p.domain === 'foundations' ? verifyFoundationProblem(p) : verifyDomainProblem(p));
    if (p.skill === 'arithmetic.addition') {
      assert.ok(Number(p.params.a) >= 0 && Number(p.params.a) <= 2);
      assert.ok(Number(p.params.b) >= 0 && Number(p.params.b) <= 2);
    }
  }
});

test('input settings are captured before asynchronous loading so later caller mutation cannot change a set', async () => {
  const skill = simpleSkill('practice.snapshot');
  let finish!: () => void;
  const ready = new Promise<void>(resolve => { finish = resolve; });
  const { generate: _generate, version: _version, ...descriptor } = skill;
  const engine = createEngine({ catalog: [descriptor], loaders: { foundations: async () => { await ready; return { skills: [skill] }; } } });
  const difficulty = { maxNumber: 3 };
  const config: PracticeSetOptions = { seed: 'capture', count: 2, skills: [{ skill: skill.id, difficulty }] };
  const promise = engine.generatePracticeSet(config);
  difficulty.maxNumber = 999;
  config.seed = 'changed';
  config.count = 1;
  finish();
  const problems = await promise;
  assert.equal(problems.length, 2);
  assert.ok(problems.every(p => p.difficulty.maxNumber === 3 && String(p.seed).startsWith('capture:')));
});

test('invalid practice configurations fail before loading, generating or reporting progress', async () => {
  let loaded = 0, generated = 0, reported = 0;
  const skill = simpleSkill('practice.valid', () => generated++);
  const { generate: _generate, version: _version, ...descriptor } = skill;
  const engine = createEngine({ catalog: [descriptor], loaders: { foundations: async () => { loaded++; return { skills: [skill] }; } } });
  const base = { seed: 'valid', count: 2, skills: [skill.id] };
  const invalid: unknown[] = [
    null, [], {}, { ...base, count: -1 }, { ...base, count: 10001 }, { ...base, count: 1.5 },
    { ...base, count: Infinity }, { ...base, seed: '' }, { ...base, seed: 'x'.repeat(257) },
    { ...base, seed: NaN }, { ...base, seed: Number.MAX_SAFE_INTEGER + 1 },
    { ...base, order: 'random' }, { ...base, order: null }, { ...base, skills: [] },
    { ...base, skills: Array(10001).fill(skill.id) }, { ...base, skills: new Array(2) },
    { ...base, skills: [skill.id, { skill: skill.id }] }, { ...base, skills: [skill.id, 'missing'] },
    { ...base, skills: [skill.id, null] }, { ...base, skills: [7] },
    { ...base, skills: [{ skill: 7 }] }, { ...base, skills: [{ skill: skill.id, difficulty: null }] },
    { ...base, skills: [{ skill: skill.id, difficulty: [] }] },
    { ...base, skills: [{ skill: skill.id, difficulty: { maxNumber: 1001 } }] },
    { ...base, skills: [{ skill: skill.id, difficulty: { degree: 2 } }] },
  ];
  for (const options of invalid) await assert.rejects(engine.generatePracticeSet(options as PracticeSetOptions, { onProgress: () => reported++ }));
  for (const settings of [null, [], { chunkSize: 0 }, { chunkSize: 1001 }, { chunkSize: 1.5 }, { onProgress: true }, { signal: {} }]) {
    await assert.rejects(engine.generatePracticeSet(base, settings as BatchOptions));
  }
  assert.deepEqual({ loaded, generated, reported }, { loaded: 0, generated: 0, reported: 0 });
});

test('empty valid sets do no work and report completion exactly once', async () => {
  let loaded = 0;
  const skill = simpleSkill('practice.empty');
  const { generate: _generate, version: _version, ...descriptor } = skill;
  const engine = createEngine({ catalog: [descriptor], loaders: { foundations: async () => { loaded++; return { skills: [skill] }; } } });
  const progress: number[][] = [];
  assert.deepEqual(await engine.generatePracticeSet({ seed: 0, count: 0, skills: [skill.id] }, { onProgress: (n, total) => progress.push([n, total]) }), []);
  assert.equal(loaded, 0);
  assert.deepEqual(progress, [[0, 0]]);
});

test('progress is strictly increasing, reaches completion once, and chunking yields to the event loop', async () => {
  const engine = createEngine({ skills: [simpleSkill('practice.progress')] });
  const progress: number[][] = [];
  let timerRan = false;
  const timer = setTimeout(() => { timerRan = true; }, 0);
  try {
    const problems = await engine.generatePracticeSet({ seed: 0, count: 11, skills: ['practice.progress'] }, {
      chunkSize: 3, onProgress: (n, total) => { progress.push([n, total]); if (n > 3) assert.ok(timerRan); },
    });
    assert.equal(problems.length, 11);
    assert.deepEqual(progress, [[3, 11], [6, 11], [9, 11], [11, 11]]);
    const exact: number[] = [];
    await engine.generatePracticeSet({ seed: 0, count: 6, skills: ['practice.progress'] }, { chunkSize: 3, onProgress: n => exact.push(n) });
    assert.deepEqual(exact, [3, 6]);
  } finally { clearTimeout(timer); }
});

test('practice cancellation works before loading, during loading, and between chunks', async () => {
  let loaded = 0, generated = 0;
  const skill = simpleSkill('practice.cancel', () => generated++);
  const { generate: _generate, version: _version, ...descriptor } = skill;
  let finish!: () => void;
  const ready = new Promise<void>(resolve => { finish = resolve; });
  const engine = createEngine({ catalog: [descriptor], loaders: { foundations: async () => { loaded++; await ready; return { skills: [skill] }; } } });
  const config = { seed: 0, count: 20, skills: [skill.id] };
  await assert.rejects(engine.generatePracticeSet(config, { signal: AbortSignal.abort() }), { name: 'AbortError' });
  assert.equal(loaded, 0);
  const loadingController = new AbortController();
  const pending = engine.generatePracticeSet(config, { signal: loadingController.signal });
  loadingController.abort(); finish();
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(generated, 0);
  const controller = new AbortController(), progress: number[] = [];
  await assert.rejects(engine.generatePracticeSet(config, {
    signal: controller.signal, chunkSize: 4, onProgress: n => { progress.push(n); controller.abort(); },
  }), { name: 'AbortError' });
  assert.equal(generated, 4);
  assert.deepEqual(progress, [4]);
});

test('practice supports the maximum total with bounded replayable unique child seeds', async () => {
  const skill = simpleSkill('practice.maximum'), engine = createEngine({ skills: [skill] });
  const problems = await engine.generatePracticeSet({ seed: 'x'.repeat(256), count: 10000, skills: [skill.id] }, { chunkSize: 1000 });
  assert.equal(problems.length, 10000);
  assert.equal(new Set(problems.map(p => p.seed)).size, 10000);
  for (const p of [problems[0], problems[9999]]) {
    assert.ok(String(p.seed).length <= 256);
    assert.deepEqual(p, await engine.generate({ skill: p.skill, seed: p.seed, difficulty: p.difficulty }));
  }
});
