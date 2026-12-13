import { math, createRandom } from "@poiesis/math-engine";
import {
  skills,
  generateWorksheet,
  type Visual,
  type Difficulty,
} from "@atlas/weaver";
import { topicById } from "@atlas/weaver/topics";
import { auditWorksheet } from "@atlas/weaver/audit";
import { generatorRegistry, generateWorksheetById } from "@atlas/universe";
import { equations } from "@atlas/practice/equations";
import { LEVELS } from "@atlas/practice/facts";

export type Row = {
  prompt: string;
  answer: string;
  work?: string;
  latex?: string;
  visual?: Visual;
  hint?: string;
  choices?: string[];
};
const human = (s: string) =>
  s.replaceAll(/[-_]/g, " ").replace(/^./, (c) => c.toUpperCase());
export const library = [
  ...skills.map((s) => ({
    id: "w:" + s.id,
    name: s.name,
    group: s.strandLabel,
    source: "Worksheet Weaver",
  })),
  ...math.listSkills().map((s) => ({
    id: "p:" + s.id,
    name: s.title,
    group: human(s.domain) + " · " + s.level,
    source: "Poiesis Problems",
  })),
  ...generatorRegistry.map((s) => ({
    id: "u:" + s.id,
    name: human(s.id),
    group: "Worked examples",
    source: "Worksheet Universe",
  })),
  ...Object.keys(equations(() => 0.5)).map((id) => ({
    id: "a:" + id,
    name: human(id),
    group: "Solve for x",
    source: "Palgebra",
  })),
  ...LEVELS.map((l) => ({
    id: "f:" + l.id,
    name: l.id < 6 ? "Add or subtract " + l.id : "Sums to 18",
    group: l.name,
    source: "Math Fact Fun Factory",
  })),
];
export async function make(
  id: string,
  seed: string,
  count: number,
  difficulty: Difficulty,
  mc = false,
): Promise<{ rows: Row[]; note: string; review?: string }> {
  if (
    !library.some((l) => l.id === id) ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 24 ||
    !seed.trim()
  )
    throw Error("Choose a topic, count and set.");
  const [kind, skill] = id.split(":");
  if (kind === "w") {
    const sheet = generateWorksheet({
      skill,
      seed,
      count,
      difficulty,
      grade: topicById(skill)?.grades[0] ?? 5,
      format: "Practice",
      pageSize: "Letter",
      wordProblems: 0,
      answerFormat: mc ? "mc" : "free",
    });
    const audit = auditWorksheet(sheet);
    if (audit.mismatched) throw Error("Answer check failed. Try another set.");
    return {
      rows: sheet.questions.map((q) => ({
        prompt: q.prompt || [q.a?.join("/"), q.op, q.b?.join("/")].join(" "),
        answer: q.answer,
        work: q.worked,
        visual: q.visual,
        choices: q.choices,
      })),
      note: sheet.directions,
      review: [
        audit.manual ? "Review " + audit.manual + " items manually." : "",
        audit.duplicates.length ? "Includes repeated questions." : "",
      ].join(" "),
    };
  }
  if (kind === "p") {
    const batch = await math.generateBatch({ skill, seed }, count);
    return {
      rows: batch.map((p) => ({
        prompt: p.statement,
        latex: p.latex,
        answer:
          math.formatAnswer(p.answer) +
          ("unit" in p.answer && p.answer.unit ? " " + p.answer.unit : ""),
        work: p.solution.map((x) => x.text).join(" "),
        hint: p.hints[0],
      })),
      note: batch[0].answerFormat,
    };
  }
  const rand = createRandom(seed);
  if (kind === "f") {
    const facts = rand.shuffle(LEVELS[Number(skill) - 1].facts);
    return {
      rows: Array.from({ length: count }, (_, i) => {
        const fact = facts[i % facts.length];
        const [a, b] = fact.split(/[+-]/).map(Number);
        return {
          prompt: fact + " = ",
          answer: String(fact.includes("+") ? a + b : a - b),
        };
      }),
      note: "Find each missing value.",
    };
  }
  if (kind === "a") {
    const types = equations(rand.float);
    return {
      rows: Array.from({ length: count }, () => {
        const q = types[skill as keyof typeof types](
          difficulty === "Easy" ? "basic" : "advanced",
        );
        return {
          prompt: (q.left + " = " + q.right).replaceAll("*", "×"),
          answer: "x = " + q.solution,
        };
      }),
      note: "Solve each equation for x.",
    };
  }
  return {
    rows: Array.from({ length: count }, (_, i) => {
      const item = generateWorksheetById(skill, { seed: seed + "-" + i })
        .manifest[0];
      return {
        prompt: item.problemText,
        answer:
          item.correctAnswer.value +
          (item.correctAnswer.canonical.unit
            ? " " + item.correctAnswer.canonical.unit
            : ""),
        work: item.workedSolution.map((s) => s.text).join(" "),
      };
    }),
    note: "Show your reasoning.",
  };
}
