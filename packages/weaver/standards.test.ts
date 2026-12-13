import { describe, expect, it } from "vitest";
import {
  codesIn,
  domainsForGrade,
  gradesForDomain,
  inGrade,
  coverageLine,
  coverageOf,
  gradeFits,
  isGeneratable,
  skillForCodeIn,
  skillForStandard,
  standardById,
  standardForCode,
  standardLabel,
  standards,
  skillStandards,
} from "./standards";
import { auditWorksheet } from "./worksheet-audit";
import {
  generateMixedWorksheet,
  generateWorksheet,
  splitCount,
  parseIntent,
  skills,
  type Difficulty,
  type SkillId,
} from "./worksheet-generator";

const base = {
  grade: 5,
  count: 8,
  difficulty: "Medium" as Difficulty,
  format: "Practice",
  wordProblems: 0,
  seed: "seed-std",
  pageSize: "Letter",
  answerFormat: "free" as const,
};

describe("standards catalogue", () => {
  it("bundles only grades 1-9 problem types", () => {
    expect(standards.length).toBeGreaterThan(50);
    for (const s of standards) {
      expect(s.introGrade).toBeGreaterThanOrEqual(1);
      expect(s.introGrade).toBeLessThanOrEqual(9);
      expect(s.masteryGrade).toBeGreaterThanOrEqual(s.introGrade);
      expect(s.id).toMatch(/^(PYP|MYP)-/);
    }
  });

  it("has a unique id per entry", () => {
    expect(new Set(standards.map((s) => s.id)).size).toBe(standards.length);
  });

  it("maps every generator skill to standards that exist", () => {
    for (const skill of skills) {
      const ids = skillStandards[skill.id];
      expect(ids, `${skill.id} has no mapping`).toBeTruthy();
      expect(ids.length).toBeGreaterThan(0);
      for (const id of ids) expect(standardById(id), `${id} missing`).toBeDefined();
    }
  });

  it("resolves a standard back to the skill that generates it", () => {
    for (const skill of skills) {
      const primary = skillStandards[skill.id][0];
      expect(isGeneratable(primary)).toBe(true);
      expect(skillForStandard(primary)).toBeTruthy();
    }
  });
});

describe("standards codes in a prompt", () => {
  it("finds Common Core and IB codes", () => {
    expect(codesIn("4.NBT.B.5 and PYP-FRAC-005 please")).toEqual(["4.NBT.B.5", "PYP-FRAC-005"]);
    expect(codesIn("ten fraction questions")).toEqual([]);
  });

  it("resolves a Common Core code to a catalogue entry", () => {
    expect(standardForCode("4.NBT.B.5")?.id).toBe("PYP-NUM-008");
    expect(standardForCode("pyp-frac-005")?.id).toBe("PYP-FRAC-005");
    expect(standardForCode("9.ZZ.Q")).toBeUndefined();
  });

  it("picks the skill named by a code in the prompt", () => {
    expect(skillForCodeIn("build 4.NBT.B.5 practice")).toBe("mult-facts");
    expect(skillForCodeIn("PYP-FRAC-004 for grade 4")).toBe("compare");
    expect(skillForCodeIn("just fractions")).toBeUndefined();
  });

  it("lets a code override keyword matching in parseIntent", () => {
    const spec = parseIntent("PYP-NUM-009, 10 questions, grade 4");
    expect(spec.detected.skill).toBe(true);
    expect(spec.skill).toBe("div-facts" satisfies SkillId);
  });
});

describe("worksheet alignment", () => {
  it("tags every question and derives the coverage list", () => {
    const ws = generateWorksheet({ ...base, skill: "mult-frac" });
    expect(ws.questions.every((q) => Boolean(q.standardId))).toBe(true);
    expect(ws.standards).toEqual(["MYP-FRAC-001"]);
    expect(coverageOf(ws)[0].items.length).toBe(ws.questions.length);
  });

  it("gives story items on an arithmetic sheet their own standard", () => {
    const ws = generateWorksheet({ ...base, grade: 4, skill: "add-like", wordProblems: 2 });
    expect(new Set(ws.questions.map((q) => q.standardId)).size).toBe(2);
    expect(ws.questions.at(-1)?.standardId).toBe("PYP-NUM-010");
  });

  it("prints IB code first with the Common Core code beside it", () => {
    expect(standardLabel("PYP-NUM-008")).toBe("PYP-NUM-008 (4.NBT.B.5)");
    const ws = generateWorksheet({ ...base, grade: 3, skill: "mult-facts" });
    expect(coverageLine(ws)).toBe("Aligned to PYP-NUM-008 (4.NBT.B.5)");
  });

  it("falls back to the sheet standard when nothing is tagged", () => {
    const ws = generateWorksheet({ ...base, skill: "add-like" });
    const bare = {
      ...ws,
      questions: ws.questions.map((q) => ({ ...q, standardId: undefined })),
    };
    expect(coverageLine(bare)).toBe(ws.standard);
  });

  it("checks a standard against the grade window", () => {
    const s = standardById("PYP-NUM-008")!;
    expect(gradeFits(s, s.introGrade)).toBe(true);
    expect(gradeFits(s, s.introGrade - 1)).toBe(true);
    expect(gradeFits(s, s.masteryGrade + 3)).toBe(false);
  });
});

describe("audit standards check", () => {
  it("passes an aligned sheet and names the coverage", () => {
    const ws = generateWorksheet({ ...base, grade: 3, skill: "mult-facts" });
    const audit = auditWorksheet(ws);
    expect(audit.standards.ok).toBe(true);
    expect(audit.standards.untagged).toEqual([]);
    expect(audit.standards.covered[0]).toContain("items 1-8");
  });

  it("flags untagged items with their numbers", () => {
    const ws = generateWorksheet({ ...base, grade: 3, skill: "mult-facts" });
    ws.questions[2] = { ...ws.questions[2], standardId: undefined };
    const audit = auditWorksheet(ws);
    expect(audit.standards.ok).toBe(false);
    expect(audit.standards.untagged).toEqual([3]);
    expect(audit.standards.note).toContain("1 item");
  });

  it("flags an unknown standard id", () => {
    const ws = generateWorksheet({ ...base, grade: 3, skill: "mult-facts" });
    ws.questions = ws.questions.map((q) => ({ ...q, standardId: "PYP-NOPE-999" }));
    expect(auditWorksheet(ws).standards.ok).toBe(false);
  });

  it("flags content pitched well outside the worksheet grade", () => {
    const ws = generateWorksheet({ ...base, grade: 1, skill: "mult-frac" });
    const audit = auditWorksheet(ws);
    expect(audit.standards.ok).toBe(false);
    expect(audit.standards.note).toContain("grade 1");
  });
});

describe("grade-aware domains", () => {
  it("only offers domains that exist at a grade", () => {
    const g1 = domainsForGrade(1);
    expect(g1.length).toBeGreaterThan(0);
    expect(g1.length).toBeLessThan(domainsForGrade("all").length);
    for (const d of g1) {
      expect(standards.some((s) => s.domain === d && inGrade(s, 1))).toBe(true);
    }
  });

  it("only offers grades that exist in a domain", () => {
    for (const d of domainsForGrade("all")) {
      const grades = gradesForDomain(d);
      expect(grades.length).toBeGreaterThan(0);
      for (const g of grades)
        expect(standards.some((s) => s.domain === d && inGrade(s, g))).toBe(true);
    }
  });
});

describe("mixed sheets", () => {
  it("splits the item count evenly across topics", () => {
    expect(splitCount(10, 3)).toEqual([4, 3, 3]);
    expect(splitCount(8, 2)).toEqual([4, 4]);
  });

  it("covers every chosen standard on one sheet", () => {
    const ws = generateMixedWorksheet({
      ...base,
      count: 9,
      skills: ["mult-facts", "add-like", "compare"],
    });
    expect(ws.questions).toHaveLength(9);
    expect(ws.questions.map((q) => q.id)).toEqual(Array.from({ length: 9 }, (_, i) => `q${i + 1}`));
    for (const id of ["PYP-NUM-008", "PYP-FRAC-005", "PYP-FRAC-004"]) {
      expect(ws.standards).toContain(id);
    }
    expect(auditWorksheet(ws).standards.untagged).toEqual([]);
  });

  it("falls back to a plain sheet for a single topic", () => {
    const ws = generateMixedWorksheet({ ...base, skills: ["mult-facts"] });
    expect(ws.title).toBe(generateWorksheet({ ...base, skill: "mult-facts" }).title);
  });
});
