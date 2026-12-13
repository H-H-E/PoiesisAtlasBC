// ─────────────────────────────────────────────────────────────
// Curriculum standards — the IB problem-type catalogue (grades 1–9)
// bundled as static data, plus the mapping from the generator's skills
// to the problem types they actually exercise.
//
// Every generated question carries a `standardId` from this catalogue.
// The audit verifies those ids exist and suit the worksheet's grade, and
// the sheet footer states the coverage. Nothing here touches React.
// ─────────────────────────────────────────────────────────────

import catalogue from "./ib-standards.json";
import type { Question, SkillId } from "./worksheet-generator";
import { topicById, topics } from "./topics";

export interface Standard {
  id: string;
  name: string;
  description: string;
  programme: string;
  introGrade: number;
  masteryGrade: number;
  domain: string;
  topic: string;
  subtopic: string;
  difficulty: string;
  /** Common Core codes parsed from the catalogue's source columns. */
  ccss: string[];
  prerequisites: string[];
  related: string[];
  source: string;
}

export const standards: Standard[] = catalogue as Standard[];

const byId = new Map(standards.map((s) => [s.id, s]));

export function standardById(id: string | undefined): Standard | undefined {
  return id ? byId.get(id) : undefined;
}

/** Domains present in the catalogue, in first-appearance order. */
export const standardDomains: string[] = Array.from(new Set(standards.map((s) => s.domain)));

export const standardProgrammes: string[] = Array.from(new Set(standards.map((s) => s.programme)));

/** A standard belongs to a grade between its introduction and mastery years. */
export function inGrade(s: Standard, grade: number): boolean {
  return grade >= s.introGrade && grade <= s.masteryGrade;
}

/**
 * Domains that actually have problem types at this grade. Offering every
 * domain at every grade is a lie — algebra is not a Grade 1 choice.
 */
export function domainsForGrade(grade: number | "all"): string[] {
  if (grade === "all") return standardDomains;
  return standardDomains.filter((d) => standards.some((s) => s.domain === d && inGrade(s, grade)));
}

/** Grades that have at least one problem type in this domain. */
export function gradesForDomain(domain: string | "all"): number[] {
  const all = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  if (domain === "all") return all;
  return all.filter((g) => standards.some((s) => s.domain === domain && inGrade(s, g)));
}

// ─────────────────────────────────────────────────────────────
// Skill ↔ standard mapping
// ─────────────────────────────────────────────────────────────

/**
 * The problem type each generator skill produces. First entry is the
 * primary tag; later entries cover contextual variants on the same sheet.
 */
export const skillStandards: Record<SkillId, string[]> = {
  "add-like": ["PYP-FRAC-005", "PYP-FRAC-002"],
  "sub-like": ["PYP-FRAC-005", "PYP-FRAC-002"],
  "add-unlike": ["PYP-FRAC-005", "PYP-FRAC-003"],
  compare: ["PYP-FRAC-004"],
  word: ["PYP-NUM-010"],
  "multi-digit": ["PYP-NUM-006"],
  "regroup-sub": ["PYP-NUM-007"],
  "ten-frame": ["PYP-NUM-003"],
  "number-line": ["PYP-NUM-002", "PYP-NUM-003"],
  array: ["PYP-NUM-008"],
  "mult-frac": ["MYP-FRAC-001"],
  "div-frac": ["MYP-FRAC-001"],
  "mult-facts": ["PYP-NUM-008"],
  "div-facts": ["PYP-NUM-009"],
  "decimal-ops": ["MYP-NUM-001", "PYP-FRAC-006"],
  // Registry topics declare their own catalogue tags.
  ...Object.fromEntries(topics.map((t) => [t.id, t.standardIds])),
};

/**
 * Where two skills share a primary standard, the one a teacher means when
 * they pick the standard itself (the array model is a way of teaching
 * multiplication, not the default sheet for it).
 */
const preferredGenerator: Record<string, SkillId> = {
  "PYP-NUM-008": "mult-facts",
  "PYP-FRAC-005": "add-like",
  "MYP-FRAC-001": "mult-frac",
  "PYP-NUM-002": "number-line",
};

/** Standards the generator can actually produce a worksheet for. */
const generatableIndex = new Map<string, SkillId>();
for (const [skill, ids] of Object.entries(skillStandards) as [SkillId, string[]][]) {
  const primary = ids[0];
  if (!primary) continue;
  const preferred = preferredGenerator[primary];
  if (preferred && preferred !== skill) continue;
  if (!generatableIndex.has(primary)) generatableIndex.set(primary, skill);
}

/** The skill that generates this standard, if any. */
export function skillForStandard(id: string): SkillId | undefined {
  return generatableIndex.get(id);
}

export function isGeneratable(id: string): boolean {
  return generatableIndex.has(id);
}

const CODE_RE =
  /\b(?:(?:PYP|MYP)-[A-Z]{3,5}-\d{3}|(?:K|\d{1,2})\.[A-Z]{2,3}(?:\.[A-Z0-9]+){0,3})\b/gi;

/** Standards codes (IB or Common Core) written in a teacher's prompt. */
export function codesIn(text: string): string[] {
  return (text.match(CODE_RE) ?? []).map((c) => c.toUpperCase());
}

/** Resolve a standards code written in a prompt to a catalogue entry. */
export function standardForCode(code: string): Standard | undefined {
  const c = code.toUpperCase();
  return byId.get(c) ?? standards.find((s) => s.ccss.some((x) => x.toUpperCase() === c));
}

/** The skill to generate when a prompt names a standards code. */
export function skillForCodeIn(text: string): SkillId | undefined {
  for (const code of codesIn(text)) {
    const s = standardForCode(code);
    if (!s) continue;
    const direct = generatableIndex.get(s.id);
    if (direct) return direct;
    // Fall back to any skill that lists this standard as a variant tag.
    for (const [skill, ids] of Object.entries(skillStandards) as [SkillId, string[]][]) {
      if (ids.includes(s.id)) return skill;
    }
  }
  return undefined;
}

/** The standard a single generated question exercises. */
export function standardForQuestion(skill: SkillId, q: Pick<Question, "type">): string {
  const ids = skillStandards[skill] ?? [];
  if (topicById(skill)) return ids[0] ?? "PYP-NUM-010";
  const primary = ids[0] ?? "PYP-NUM-010";
  // A story problem on an arithmetic sheet is a multi-step context item.
  if (q.type === "word-problem" && skill !== "word") {
    // Some skills write the maths itself into the prompt as a word-problem-
    // typed item (comparisons, fraction multiply/divide) — those stay on the
    // primary tag rather than becoming multi-step context problems.
    const promptMath = skill === "mult-frac" || skill === "div-frac" || skill === "compare";
    if (!promptMath && !skill.includes("facts") && skill !== "decimal-ops") return "PYP-NUM-010";
  }
  return primary;
}

// ─────────────────────────────────────────────────────────────
// Coverage
// ─────────────────────────────────────────────────────────────

export interface Coverage {
  standard: Standard | undefined;
  id: string;
  /** 1-based item numbers covered by this standard. */
  items: number[];
}

/** Which standards a worksheet covers, and the items covering each. */
export function coverageOf(worksheet: { questions: { standardId?: string }[] }): Coverage[] {
  const map = new Map<string, number[]>();
  worksheet.questions.forEach((q, i) => {
    const id = q.standardId ?? "untagged";
    const list = map.get(id);
    if (list) list.push(i + 1);
    else map.set(id, [i + 1]);
  });
  return [...map.entries()].map(([id, items]) => ({ id, items, standard: byId.get(id) }));
}

/** "PYP-FRAC-005 (5.NF.A.1)" — IB code first, Common Core beside it. */
export function standardLabel(id: string): string {
  const s = byId.get(id);
  if (!s) return id;
  return s.ccss.length ? `${s.id} (${s.ccss[0]})` : s.id;
}

/** The footer line printed on the page and drawn into the PDF. */
export function coverageLine(worksheet: {
  questions: { standardId?: string }[];
  standard: string;
}): string {
  const ids = coverageOf(worksheet)
    .map((c) => c.id)
    .filter((id) => byId.has(id));
  if (!ids.length) return worksheet.standard;
  return `Aligned to ${ids.map(standardLabel).join(" · ")}`;
}

/** A standard suits a grade when it sits in its introduction–mastery window. */
export function gradeFits(s: Standard, grade: number): boolean {
  return grade >= s.introGrade - 1 && grade <= s.masteryGrade + 2;
}
