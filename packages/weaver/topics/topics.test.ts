import { describe, expect, it } from "vitest";
import { auditWorksheet } from "../worksheet-audit";
import { generateWorksheet, parseIntent, skillById } from "../worksheet-generator";
import { standardById } from "../standards";
import { topics } from "./index";
import { mixed, roman, words, frac, primeFactors } from "./util";

const LEVELS = ["Easy", "Medium", "Hard"] as const;
const SEEDS = Array.from({ length: 20 }, (_, i) => `sweep-${i}`);

describe("topic registry", () => {
  it("has unique ids that do not collide with core skills", () => {
    const ids = topics.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of topics) expect(skillById(t.id).id).toBe(t.id);
  });

  it("tags every topic with catalogue standards that exist", () => {
    for (const t of topics) {
      expect(t.standardIds.length, t.id).toBeGreaterThan(0);
      for (const id of t.standardIds) expect(standardById(id), `${t.id} → ${id}`).toBeDefined();
    }
  });
});

describe.each(topics.map((t) => [t.id, t] as const))("%s", (_id, t) => {
  const grade = standardById(t.standardIds[0])?.introGrade ?? t.grades[0];

  it("is deterministic by seed", () => {
    const a = generateWorksheet({
      grade,
      count: 8,
      difficulty: "Medium",
      format: "Practice",
      skill: t.id,
      wordProblems: 0,
      seed: "det",
      pageSize: "letter",
    });
    const b = generateWorksheet({
      grade,
      count: 8,
      difficulty: "Medium",
      format: "Practice",
      skill: t.id,
      wordProblems: 0,
      seed: "det",
      pageSize: "letter",
    });
    expect(a.questions).toEqual(b.questions);
  });

  it.each(LEVELS)("passes the trust audit across 20 seeds at %s", (difficulty) => {
    for (const seed of SEEDS) {
      const ws = generateWorksheet({
        grade,
        count: 10,
        difficulty,
        format: "Practice",
        skill: t.id,
        wordProblems: 0,
        seed,
        pageSize: "letter",
      });
      const audit = auditWorksheet(ws);
      expect(audit.mismatched, `${seed}`).toBe(0);
      expect(audit.difficulty.ok, `${seed}`).toBe(true);
      expect(audit.standards.ok, `${seed}: ${JSON.stringify(audit.standards)}`).toBe(true);
      for (const q of ws.questions) {
        expect(q.prompt).toBeTruthy();
        expect(q.answer).toBeTruthy();
        expect(q.answer).not.toMatch(/NaN|undefined|Infinity/);
        expect(q.prompt).not.toMatch(/NaN|undefined|Infinity/);
      }
    }
  });

  it("has mostly distinct items", () => {
    const ws = generateWorksheet({
      grade,
      count: 10,
      difficulty: "Hard",
      format: "Practice",
      skill: t.id,
      wordProblems: 0,
      seed: "dup",
      pageSize: "letter",
    });
    expect(new Set(ws.questions.map((q) => q.prompt)).size).toBeGreaterThanOrEqual(7);
  });

  it("is found from a prompt using its first keyword", () => {
    expect(parseIntent(`Grade ${grade} ${t.keywords[0]}, 10 questions`).skill).toBe(t.id);
  });

  it("flags a tampered answer", () => {
    const ws = generateWorksheet({
      grade,
      count: 3,
      difficulty: "Medium",
      format: "Practice",
      skill: t.id,
      wordProblems: 0,
      seed: "tamper",
      pageSize: "letter",
    });
    ws.questions[0] = { ...ws.questions[0], answer: `${ws.questions[0].answer}9` };
    expect(auditWorksheet(ws).mismatched).toBe(1);
  });
});

describe("independent answer checks", () => {
  const gen = (skill: string, seed = "x") =>
    generateWorksheet({
      grade: 6,
      count: 10,
      difficulty: "Hard",
      format: "Practice",
      skill,
      wordProblems: 0,
      seed,
      pageSize: "letter",
    }).questions;
  const num = (s: string) => Number(s.replace(/−/g, "-").replace(/,/g, ""));

  it("arithmetic prompts evaluate to their answers", () => {
    for (const id of [
      "add-facts",
      "sub-facts",
      "long-mult",
      "long-div",
      "mixed-four-ops",
      "int-all-ops",
      "order-ops",
      "order-ops-int",
    ]) {
      for (const q of gen(id)) {
        const expr = q
          .prompt!.replace(" = ______", "")
          .replace(/−/g, "-")
          .replace(/×/g, "*")
          .replace(/÷/g, "/")
          .replace(/\^/g, "**")
          .replace(/,/g, "");
        expect(Function(`return (${expr})`)(), `${id}: ${q.prompt}`).toBeCloseTo(num(q.answer), 6);
      }
    }
  });

  it("equations are satisfied by their solutions", () => {
    for (const id of ["one-step-eq", "two-step-eq", "multi-step-eq"]) {
      for (const q of gen(id)) {
        const x = num(q.answer.replace("x = ", ""));
        const js = (s: string) => s.replace(/−/g, "-").replace(/(\d)x/g, "$1*x").replace(/÷/g, "/");
        const [l, r] = q.prompt!.split("=").map((s) => Function("x", `return (${js(s)})`)(x));
        expect(l, `${id}: ${q.prompt}`).toBeCloseTo(r, 6);
      }
    }
  });

  it("helpers", () => {
    expect(roman(1994)).toBe("MCMXCIV");
    expect(words(4372)).toBe("four thousand three hundred seventy-two");
    expect(words(100005)).toBe("one hundred thousand five");
    expect(mixed(17, 5)).toBe("3 2/5");
    expect(mixed(-7, 2)).toBe("−3 1/2");
    expect(frac(6, 8)).toBe("3/4");
    expect(primeFactors(60)).toEqual([2, 2, 3, 5]);
  });
});
