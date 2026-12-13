// ─────────────────────────────────────────────────────────────
// Worksheet audit — the verification behind "ready to print".
//
// Nothing here trusts the generator. Every item's stated answer is
// re-derived from the item's own JSON (operands, visual model, or the
// arithmetic written in the prompt) and compared. Items whose truth cannot
// be established mechanically — story problems, AI-authored wording — are
// reported as needing a human read rather than silently counted as verified.
// ─────────────────────────────────────────────────────────────

import { normAnswer, topicById } from "./topics";
import type { Difficulty, Question, WorksheetJSON } from "./worksheet-generator";
import { coverageOf, gradeFits, standardLabel } from "./standards";

export type ItemStatus = "verified" | "mismatch" | "manual";

export interface ItemVerdict {
  id: string;
  index: number;
  status: ItemStatus;
  /** Short, teacher-readable explanation of what was (or wasn't) checked. */
  detail: string;
  expected?: string;
  stated: string;
}

export type Band = "Easy" | "Medium" | "Hard";

export interface WorksheetAudit {
  items: ItemVerdict[];
  verified: number;
  mismatched: number;
  manual: number;
  /** Groups of indices (1-based) that share a prompt. */
  duplicates: number[][];
  difficulty: {
    counts: Record<Band, number>;
    /** True when the mix matches what the teacher asked for. */
    ok: boolean;
    note: string;
  };
  standards: {
    ok: boolean;
    note: string;
    types: string[];
    /** Item numbers (1-based) carrying no recognised standard. */
    untagged: number[];
    /** Standards tagged on this sheet that sit outside the grade window. */
    offGrade: string[];
    /** Coverage lines: "PYP-FRAC-005 (5.NF.A.1) — items 1-8". */
    covered: string[];
  };
  /** Overall: no mismatches, no duplicates. */
  passed: boolean;
}

const EPS = 1e-9;

/** Numeric value of the first "n/d" or plain number found in a string. */
export function valueOf(text: string): number | null {
  const frac = text.match(/(-?\d+)\s*\/\s*(\d+)/);
  if (frac) {
    const d = Number(frac[2]);
    return d === 0 ? null : Number(frac[1]) / d;
  }
  const int = text.match(/-?[\d,]*\d(?:\.\d+)?/);
  if (!int) return null;
  const n = Number(int[0].replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

const near = (a: number, b: number) => Math.abs(a - b) < EPS;

/** Re-derive one item's answer from its own JSON. */
export function verifyQuestion(q: Question, index: number): ItemVerdict {
  const base = { id: q.id, index, stated: q.answer };
  const stated = valueOf(q.answer);

  // 0. Registry topics re-render the item from its stored parameters.
  const topic = !q.edited ? topicById(q.topic) : undefined;
  if (topic && q.params) {
    let fresh;
    try {
      fresh = topic.render(q.params);
    } catch {
      return { ...base, status: "mismatch", detail: "Stored parameters no longer render." };
    }
    if (normAnswer(fresh.answer) !== normAnswer(q.answer)) {
      return {
        ...base,
        status: "mismatch",
        expected: fresh.answer,
        detail: `${topic.name}: recomputed answer is ${fresh.answer}.`,
      };
    }
    if (q.prompt && normAnswer(fresh.prompt) !== normAnswer(q.prompt)) {
      return {
        ...base,
        status: "manual",
        detail: "Prompt differs from its parameters — read it once.",
      };
    }
    return { ...base, status: "verified", detail: `${topic.name} recomputed and matched.` };
  }

  // 1. Structured fraction operands.
  if (q.a && q.b && q.op) {
    const [n1, d1] = q.a;
    const [n2, d2] = q.b;
    if (!d1 || !d2) {
      return { ...base, status: "mismatch", detail: "Denominator of zero in the operands." };
    }
    const expected = q.op === "+" ? n1 / d1 + n2 / d2 : n1 / d1 - n2 / d2;
    const label = `${n1}/${d1} ${q.op} ${n2}/${d2}`;
    if (stated === null || !near(stated, expected)) {
      return {
        ...base,
        status: "mismatch",
        expected: String(expected),
        detail: `${label} does not equal the stated answer.`,
      };
    }
    return { ...base, status: "verified", detail: `${label} recomputed and matched.` };
  }

  // 2. Visual models carry their own arithmetic.
  if (q.visual && q.visual.kind !== "triangle") {
    const v = q.visual;
    const expected =
      v.kind === "ten-frame"
        ? v.a + v.b
        : v.kind === "array"
          ? v.rows * v.cols
          : v.op === "+"
            ? v.start + v.jump
            : v.start - v.jump;
    if (stated === null || !near(stated, expected)) {
      return {
        ...base,
        status: "mismatch",
        expected: String(expected),
        detail: `The ${v.kind.replace("-", " ")} model shows ${expected}.`,
      };
    }
    return { ...base, status: "verified", detail: `Model recomputed as ${expected}.` };
  }

  const prompt = q.prompt ?? "";

  // 3. A comparison item states its own inequality.
  const cmp = q.answer.match(/(\d+)\s*\/\s*(\d+)\s*([<>=])\s*(\d+)\s*\/\s*(\d+)/);
  if (cmp) {
    const left = Number(cmp[1]) / Number(cmp[2]);
    const right = Number(cmp[4]) / Number(cmp[5]);
    const truth = left > right ? ">" : left < right ? "<" : "=";
    if (truth !== cmp[3]) {
      return {
        ...base,
        status: "mismatch",
        expected: `${cmp[1]}/${cmp[2]} ${truth} ${cmp[4]}/${cmp[5]}`,
        detail: "The stated comparison is the wrong way round.",
      };
    }
    return {
      ...base,
      status: "verified",
      detail: "Comparison checked against common denominators.",
    };
  }

  // 3b. Fraction arithmetic written into the prompt ("2/3 × 3/4 = ___").
  const fracArith = prompt.match(/(\d+)\s*\/\s*(\d+)\s*([+−\-×*÷/])\s*(\d+)\s*\/\s*(\d+)\s*=/);
  if (fracArith) {
    const [, n1s, d1s, opRaw, n2s, d2s] = fracArith;
    const n1 = Number(n1s);
    const d1 = Number(d1s);
    const n2 = Number(n2s);
    const d2 = Number(d2s);
    const op = opRaw === "*" ? "×" : opRaw === "-" ? "−" : opRaw;
    if (!d1 || !d2 || ((op === "÷" || op === "/") && n2 === 0)) {
      return { ...base, status: "mismatch", detail: "Undefined fraction in the prompt." };
    }
    const left = n1 / d1;
    const right = n2 / d2;
    const expected =
      op === "+"
        ? left + right
        : op === "−"
          ? left - right
          : op === "×"
            ? left * right
            : left / right;
    const label = `${n1}/${d1} ${op} ${n2}/${d2}`;
    if (stated === null || !near(stated, expected)) {
      return {
        ...base,
        status: "mismatch",
        expected: String(expected),
        detail: `${label} does not equal the stated answer.`,
      };
    }
    return { ...base, status: "verified", detail: `${label} recomputed and matched.` };
  }

  // 4. Bare arithmetic written into the prompt ("1,204 + 87 = ___").
  const arith = prompt.match(/([\d,]+(?:\.\d+)?)\s*([+−\-×*÷/])\s*([\d,]+(?:\.\d+)?)\s*=/);
  if (arith) {
    const a = Number(arith[1].replace(/,/g, ""));
    const b = Number(arith[3].replace(/,/g, ""));
    const op = arith[2];
    const expected =
      op === "+"
        ? a + b
        : op === "−" || op === "-"
          ? a - b
          : op === "×" || op === "*"
            ? a * b
            : b === 0
              ? null
              : a / b;
    if (expected === null) {
      return {
        ...base,
        status: "manual",
        detail: "Division by zero in the prompt — read this item.",
      };
    }
    if (stated === null || !near(stated, expected)) {
      return {
        ...base,
        status: "mismatch",
        expected: expected.toLocaleString(),
        detail: `${arith[1]} ${op} ${arith[3]} does not equal the stated answer.`,
      };
    }
    return { ...base, status: "verified", detail: "Prompt arithmetic recomputed and matched." };
  }

  // 5. Anything else is prose: a teacher has to read it.
  return {
    ...base,
    status: "manual",
    detail:
      "Worded item — the answer cannot be recomputed from the JSON. Read it once before printing.",
  };
}

function bandOf(q: Question): Band {
  if (q.level && q.topic) return q.level;
  if (q.visual) {
    if (q.visual.kind === "array") return q.visual.rows * q.visual.cols > 30 ? "Hard" : "Medium";
    if (q.visual.kind === "ten-frame") return q.visual.a + q.visual.b > 10 ? "Medium" : "Easy";
    if (q.visual.kind === "triangle") return "Medium";
    return q.visual.max > 10 ? "Medium" : "Easy";
  }
  const den = q.a?.[1] ?? q.b?.[1];
  if (den) {
    // Unlike denominators are a step up regardless of size.
    if (q.a && q.b && q.a[1] !== q.b[1]) return "Hard";
    if (den <= 4) return "Easy";
    if (den <= 8) return "Medium";
    return "Hard";
  }
  const digits = (q.prompt ?? "").match(/\d[\d,]*/g)?.[0]?.replace(/,/g, "").length ?? 0;
  if (q.type === "word-problem" && digits === 0) return "Hard";
  if (digits >= 4) return "Hard";
  if (digits === 3) return "Medium";
  return q.type === "word-problem" ? "Medium" : "Easy";
}

function difficultyVerdict(counts: Record<Band, number>, target: Difficulty, total: number) {
  if (total === 0) return { ok: true, note: "No questions to assess." };
  const share = (b: Band) => counts[b] / total;
  if (target === "Mixed") {
    const present = (["Easy", "Medium", "Hard"] as Band[]).filter((b) => counts[b] > 0).length;
    return present >= 2
      ? { ok: true, note: "Mixed sheet spans more than one difficulty band." }
      : { ok: false, note: "A mixed sheet should span at least two difficulty bands." };
  }
  const band = target as Band;
  return share(band) >= 0.5
    ? { ok: true, note: `Most items sit in the requested ${band} band.` }
    : {
        ok: false,
        note: `Requested ${band}, but most items land elsewhere.`,
      };
}

/** Normalized prompt signature — whitespace, case and operand punctuation removed. */
function signature(q: Question): string {
  if (q.a && q.b && q.op) return `${q.a[0]}/${q.a[1]}${q.op}${q.b[0]}/${q.b[1]}`;
  return (q.prompt ?? q.answer)
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.,!?]/g, "")
    .trim();
}

/**
 * Standards alignment: every item must carry a problem type that exists in
 * the bundled catalogue and suits the worksheet's grade.
 */
function standardsVerdict(worksheet: WorksheetJSON, questions: Question[]) {
  const coverage = coverageOf({ questions });
  const untagged = coverage.filter((c) => !c.standard).flatMap((c) => c.items);
  const known = coverage.filter((c) => c.standard);
  const offGrade = known
    .filter((c) => !gradeFits(c.standard!, worksheet.grade))
    .map((c) => standardLabel(c.id));
  const covered = known.map((c) => `${standardLabel(c.id)} — ${itemRange(c.items)}`);

  if (!questions.length) {
    // An empty sheet has nothing to misalign.
    return { ok: true, note: "No items yet.", untagged, offGrade, covered };
  }
  if (untagged.length) {
    return {
      ok: false,
      note: `${untagged.length} item${untagged.length === 1 ? "" : "s"} carry no curriculum standard. Regenerate to tag them.`,
      untagged,
      offGrade,
      covered,
    };
  }
  if (offGrade.length) {
    return {
      ok: false,
      note: `${offGrade.join(", ")} sits outside grade ${worksheet.grade}.`,
      untagged,
      offGrade,
      covered,
    };
  }
  return {
    ok: true,
    note: `Every item is aligned to ${known.length === 1 ? known[0] && standardLabel(known[0].id) : `${known.length} standards`} at grade ${worksheet.grade}.`,
    untagged,
    offGrade,
    covered,
  };
}

/** "1-8" / "1-3, 7" */
function itemRange(items: number[]): string {
  const parts: string[] = [];
  let start = items[0];
  let prev = items[0];
  for (const n of items.slice(1)) {
    if (n === prev + 1) {
      prev = n;
      continue;
    }
    parts.push(start === prev ? `${start}` : `${start}-${prev}`);
    start = n;
    prev = n;
  }
  parts.push(start === prev ? `${start}` : `${start}-${prev}`);
  return `item${items.length === 1 ? "" : "s"} ${parts.join(", ")}`;
}

export function auditWorksheet(worksheet: WorksheetJSON): WorksheetAudit {
  const questions = worksheet.questions;
  const items = questions.map((q, i) => verifyQuestion(q, i + 1));

  const verified = items.filter((v) => v.status === "verified").length;
  const mismatched = items.filter((v) => v.status === "mismatch").length;
  const manual = items.filter((v) => v.status === "manual").length;

  const bySig = new Map<string, number[]>();
  questions.forEach((q, i) => {
    const s = signature(q);
    if (!s) return;
    bySig.set(s, [...(bySig.get(s) ?? []), i + 1]);
  });
  const duplicates = [...bySig.values()].filter((g) => g.length > 1);

  const counts: Record<Band, number> = { Easy: 0, Medium: 0, Hard: 0 };
  for (const q of questions) counts[bandOf(q)]++;
  const difficulty = {
    counts,
    ...difficultyVerdict(counts, worksheet.meta.difficulty as Difficulty, questions.length),
  };

  const types = Array.from(new Set(questions.map((q) => q.type)));
  const standards = { ...standardsVerdict(worksheet, questions), types };

  return {
    items,
    verified,
    mismatched,
    manual,
    duplicates,
    difficulty,
    standards,
    passed: mismatched === 0 && duplicates.length === 0 && standards.ok,
  };
}

// ─────────────────────────────────────────────────────────────
// Trust state — the single canonical readiness of a worksheet.
// Every surface (toolbar pill, review header, collapsed strip)
// renders this, so "Verified" can never sit above open warnings.
// ─────────────────────────────────────────────────────────────

export type TrustTone = "idle" | "ready" | "review" | "problem";

export interface TrustState {
  tone: TrustTone;
  /** Full sentence-case label, e.g. "2 things to review". */
  label: string;
  /** Compact uppercase label for the collapsed strip, e.g. "2 REVIEW". */
  short: string;
  /** Number of outstanding quality issues (0 when ready). */
  count: number;
}

/** Outstanding quality issues, matching the checks shown in the review panel. */
export function trustIssueCount(audit: WorksheetAudit): number {
  return (
    (audit.mismatched > 0 ? 1 : 0) +
    (audit.duplicates.length > 0 ? 1 : 0) +
    (audit.standards.ok ? 0 : 1) +
    (audit.difficulty.ok ? 0 : 1)
  );
}

export function trustState(
  audit: WorksheetAudit,
  total: number,
  hasGenerated: boolean,
): TrustState {
  if (!hasGenerated || total === 0) {
    return { tone: "idle", label: "Awaiting intent", short: "Awaiting", count: 0 };
  }
  if (audit.mismatched > 0) {
    const n = audit.mismatched;
    return {
      tone: "problem",
      label: `${n} answer${n === 1 ? "" : "s"} to fix`,
      short: `${n} FIX`,
      count: n,
    };
  }
  const issues = trustIssueCount(audit);
  if (issues > 0) {
    return {
      tone: "review",
      label: `${issues} thing${issues === 1 ? "" : "s"} to review`,
      short: `${issues} REVIEW`,
      count: issues,
    };
  }
  return { tone: "ready", label: "Ready to print", short: "Ready", count: 0 };
}

/** One-line status for the header chip. */
export function auditHeadline(audit: WorksheetAudit, total: number): string {
  if (total === 0) return "Awaiting intent";
  if (audit.mismatched > 0)
    return `${audit.mismatched} answer${audit.mismatched === 1 ? "" : "s"} to fix`;
  if (audit.manual > 0) return `Verified ${audit.verified}/${total} · ${audit.manual} to read`;
  return `Verified ${audit.verified}/${total}`;
}
