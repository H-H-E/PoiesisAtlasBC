// ─────────────────────────────────────────────────────────────
// Worksheet compiler — deterministic, JSON-first.
//
// parseIntent() turns the teacher's natural-language prompt into a
// structured spec (the "parsed chips"). generateWorksheet() turns a
// spec into canonical worksheet JSON. Nothing here touches React, so
// the same code runs for the live preview, class-set variants and
// any future server-side rendering.
// ─────────────────────────────────────────────────────────────

import type { TriangleVisual } from "./figures";
import { topicById, topics, type TopicStrand } from "./topics";
import { skillForCodeIn, standardForQuestion } from "./standards";

export type QuestionType =
  | "fraction-add"
  | "fraction-sub"
  | "word-problem"
  | "ten-frame"
  | "number-line"
  | "array";

/**
 * Visual math primitives for K–3. Rendered as SVG in the preview and print
 * DOM, and as vectors in the PDF — all compiled from these JSON fields, so
 * the worksheet JSON stays the single source of truth.
 */
export type Visual =
  | { kind: "ten-frame"; a: number; b: number }
  | { kind: "number-line"; min: number; max: number; start: number; jump: number; op: "+" | "−" }
  | { kind: "array"; rows: number; cols: number }
  | TriangleVisual;

export interface Question {
  id: string;
  type: QuestionType;
  prompt?: string;
  a?: [number, number];
  b?: [number, number];
  op?: "+" | "−";
  answer: string;
  worked: string;
  locked?: boolean;
  edited?: boolean;
  /** Multiple-choice options (only present when answerFormat is "mc"). */
  choices?: string[];
  /** Index into `choices` of the correct option. */
  correct?: number;
  /** Optional visual model drawn beneath the prompt. */
  visual?: Visual;
  /** Numbered worked steps (registry topics that provide them). */
  steps?: string[];
  /** Curriculum problem type from the bundled standards catalogue. */
  standardId?: string;
  /** Registry topic that generated this item (absent on core-skill items). */
  topic?: string;
  /** Parameters the topic renders from — the audit re-derives the answer from these. */
  params?: Record<string, number | string>;
  /** Difficulty band the item was drawn at. */
  level?: "Easy" | "Medium" | "Hard";
}

/** How students record their answer on the printed page. */
export type AnswerFormat = "free" | "mc" | "blank" | "work";

export const answerFormats: { id: AnswerFormat; label: string; hint: string }[] = [
  { id: "free", label: "Open response", hint: "A ruled line after each item." },
  { id: "mc", label: "Multiple choice", hint: "Four lettered options, one correct." },
  { id: "blank", label: "Fill in the blank", hint: "A boxed blank sized for one answer." },
  { id: "work", label: "Show your work", hint: "A gridded box for written reasoning." },
];

export interface WorksheetJSON {
  id: string;
  title: string;
  subtitle: string;
  grade: number;
  standard: string;
  directions: string;
  meta: {
    format: string;
    difficulty: string;
    count: number;
    seed: string;
    pageSize: string;
    answerFormat: AnswerFormat;
    /** Set on class-set variants when a roster name is assigned. */
    studentName?: string;
  };
  questions: Question[];
  /** Curriculum problem types covered, derived from the questions. */
  standards?: string[];
}

export type CoreSkillId =
  | "add-like"
  | "sub-like"
  | "add-unlike"
  | "compare"
  | "mult-frac"
  | "div-frac"
  | "word"
  | "multi-digit"
  | "regroup-sub"
  | "mult-facts"
  | "div-facts"
  | "decimal-ops"
  | "ten-frame"
  | "number-line"
  | "array";

/** Core skills plus any registry topic id. */
export type SkillId = CoreSkillId | (string & {});

export type Strand =
  | "fractions"
  | "arithmetic"
  | "geometry"
  | "measurement"
  | "visual"
  | TopicStrand;
export type Difficulty = "Easy" | "Medium" | "Hard" | "Mixed";

export interface Skill {
  id: SkillId;
  name: string;
  strandLabel: string;
  strand: Strand;
  standard: string;
  title: string;
  subtitle: string;
  directions: string;
  keywords: string[];
}

const coreSkills: Skill[] = [
  {
    id: "add-like",
    name: "Addition · Like Denominators",
    strandLabel: "Fractions",
    strand: "fractions",
    standard: "CCSS.MATH.CONTENT.4.NF.B.3.A",
    title: "Adding Fractions",
    subtitle: "Like Denominators",
    directions: "Add the following fractions. Simplify your answers if possible.",
    keywords: [
      "add fraction",
      "adding fraction",
      "like denominator",
      "fraction addition",
      "sum of fraction",
    ],
  },
  {
    id: "sub-like",
    name: "Subtraction · Like Denominators",
    strandLabel: "Fractions",
    strand: "fractions",
    standard: "CCSS.MATH.CONTENT.4.NF.B.3.A",
    title: "Subtracting Fractions",
    subtitle: "Like Denominators",
    directions: "Subtract the following fractions. Simplify your answers if possible.",
    keywords: [
      "subtract fraction",
      "subtracting fraction",
      "fraction subtraction",
      "take away fraction",
    ],
  },
  {
    id: "add-unlike",
    name: "Addition · Unlike Denominators",
    strandLabel: "Fractions",
    strand: "fractions",
    standard: "CCSS.MATH.CONTENT.5.NF.A.1",
    title: "Adding Fractions",
    subtitle: "Unlike Denominators",
    directions: "Rewrite each pair with a common denominator, then add. Simplify if possible.",
    keywords: ["unlike denominator", "different denominator", "common denominator"],
  },
  {
    id: "compare",
    name: "Comparing Fractions",
    strandLabel: "Fractions",
    strand: "fractions",
    standard: "CCSS.MATH.CONTENT.4.NF.A.2",
    title: "Comparing Fractions",
    subtitle: "Greater Than, Less Than, Equal",
    directions: "Compare each pair of fractions. Write >, < or = and explain your reasoning.",
    keywords: [
      "compare fraction",
      "comparing fraction",
      "greater than",
      "less than",
      "order fraction",
    ],
  },
  {
    id: "mult-frac",
    name: "Multiplying Fractions",
    strandLabel: "Fractions",
    strand: "fractions",
    standard: "CCSS.MATH.CONTENT.5.NF.B.4.A",
    title: "Multiplying Fractions",
    subtitle: "Fraction by Fraction",
    directions: "Multiply. Write each product in simplest form.",
    keywords: [
      "multiply fraction",
      "multiplying fraction",
      "fraction multiplication",
      "product of fraction",
      "times fraction",
    ],
  },
  {
    id: "div-frac",
    name: "Dividing Fractions",
    strandLabel: "Fractions",
    strand: "fractions",
    standard: "CCSS.MATH.CONTENT.6.NS.A.1",
    title: "Dividing Fractions",
    subtitle: "Multiply by the Reciprocal",
    directions: "Divide. Multiply by the reciprocal, then simplify.",
    keywords: [
      "divide fraction",
      "dividing fraction",
      "fraction division",
      "reciprocal",
      "quotient of fraction",
    ],
  },
  {
    id: "word",
    name: "Word Problems · Mixed",
    strandLabel: "Fractions",
    strand: "fractions",
    standard: "CCSS.MATH.CONTENT.4.NF.B.3.D",
    title: "Fraction Word Problems",
    subtitle: "Mixed Practice",
    directions: "Read each problem carefully. Show your work and label your answer.",
    keywords: ["word problem", "story problem", "real world"],
  },
  {
    id: "multi-digit",
    name: "Multi-Digit Addition",
    strandLabel: "Arithmetic",
    strand: "arithmetic",
    standard: "CCSS.MATH.CONTENT.4.NBT.B.4",
    title: "Multi-Digit Addition",
    subtitle: "Standard Algorithm",
    directions: "Add. Line up the place values and regroup where needed.",
    keywords: [
      "multi-digit addition",
      "multi digit addition",
      "column addition",
      "place value addition",
      "adding numbers",
    ],
  },
  {
    id: "regroup-sub",
    name: "Subtraction with Regrouping",
    strandLabel: "Arithmetic",
    strand: "arithmetic",
    standard: "CCSS.MATH.CONTENT.4.NBT.B.4",
    title: "Subtraction with Regrouping",
    subtitle: "Standard Algorithm",
    directions: "Subtract. Regroup across place values where needed.",
    keywords: ["regroup", "borrowing", "multi-digit subtraction", "subtraction with regrouping"],
  },
  {
    id: "mult-facts",
    name: "Multiplication Facts",
    strandLabel: "Arithmetic",
    strand: "arithmetic",
    standard: "CCSS.MATH.CONTENT.3.OA.C.7",
    title: "Multiplication Facts",
    subtitle: "Fluency Practice",
    directions: "Multiply. Write the product on the line.",
    keywords: [
      "multiplication fact",
      "times table",
      "multiplication practice",
      "multiply",
      "multiplying",
      "product",
    ],
  },
  {
    id: "div-facts",
    name: "Division Facts",
    strandLabel: "Arithmetic",
    strand: "arithmetic",
    standard: "CCSS.MATH.CONTENT.3.OA.C.7",
    title: "Division Facts",
    subtitle: "Fluency Practice",
    directions: "Divide. Write the quotient on the line.",
    keywords: ["division fact", "divide", "dividing", "division practice", "quotient"],
  },
  {
    id: "decimal-ops",
    name: "Decimals · Add & Subtract",
    strandLabel: "Arithmetic",
    strand: "arithmetic",
    standard: "CCSS.MATH.CONTENT.5.NBT.B.7",
    title: "Adding and Subtracting Decimals",
    subtitle: "Tenths and Hundredths",
    directions: "Line up the decimal points. Add or subtract, then write the answer.",
    keywords: ["decimal", "decimals", "tenths", "hundredths", "decimal point"],
  },
  {
    id: "ten-frame",
    name: "Ten Frames · Addition to 20",
    strandLabel: "Visual Models",
    strand: "visual",
    standard: "CCSS.MATH.CONTENT.1.OA.C.6",
    title: "Adding with Ten Frames",
    subtitle: "Counting On to 20",
    directions: "Count the dots in each ten frame. Then write the total.",
    keywords: ["ten frame", "ten-frame", "tenframe", "counting on", "kindergarten"],
  },
  {
    id: "number-line",
    name: "Number Line · Add & Subtract",
    strandLabel: "Visual Models",
    strand: "visual",
    standard: "CCSS.MATH.CONTENT.2.MD.B.6",
    title: "Number Line Jumps",
    subtitle: "Addition and Subtraction to 20",
    directions: "Start at the marked point. Draw the jump, then write the number you land on.",
    keywords: ["number line", "numberline", "jumps", "hops on a line"],
  },
  {
    id: "array",
    name: "Arrays · Multiplication",
    strandLabel: "Visual Models",
    strand: "visual",
    standard: "CCSS.MATH.CONTENT.3.OA.A.1",
    title: "Multiplication with Arrays",
    subtitle: "Rows and Columns",
    directions:
      "Count the rows and columns in each array. Write the multiplication fact and the product.",
    keywords: ["array", "arrays", "rows and columns", "repeated addition", "multiplication model"],
  },
];

export const skills: Skill[] = [
  ...coreSkills,
  ...topics.map((t) => ({
    id: t.id,
    name: t.name,
    strandLabel: t.strandLabel,
    strand: t.strand,
    standard: t.standard,
    title: t.title,
    subtitle: t.subtitle,
    directions: t.directions,
    keywords: t.keywords,
  })),
];

export const skillById = (id: string): Skill => skills.find((s) => s.id === id) ?? skills[0];

// ─────────────────────────────────────────────────────────────
// Intent parsing
// ─────────────────────────────────────────────────────────────

export interface IntentSpec {
  grade: number;
  count: number;
  difficulty: Difficulty;
  format: string;
  skill: SkillId;
  strand: Strand;
  wordProblems: number; // how many items should be word problems
  /** which fields the prompt actually specified (drives the parsed chips) */
  detected: Record<keyof Omit<IntentSpec, "detected">, boolean>;
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
};

const FORMAT_PATTERNS: [RegExp, string][] = [
  [/\bdo[-\s]?now\b/, "Do Now"],
  [/\bexit\s?ticket\b/, "Exit Ticket"],
  [/\bwarm[-\s]?up\b|\bbell\s?ringer\b/, "Warm-up"],
  [/\bquiz\b|\btest\b|\bassessment\b/, "Assessment"],
  [/\bspiral\b/, "Spiral Review"],
  [/\bsub[-\s]?plan\b/, "Sub Plan"],
  [/\bhomework\b|\bpractice\b/, "Practice"],
];

/**
 * Word-boundary keyword match, tolerant of a trailing plural/gerund.
 * A plain substring test would score "like denominator" inside
 * "unlike denominators" and route the sheet to the wrong skill.
 */
function matchesKeyword(text: string, keyword: string): boolean {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z0-9])${escaped}[a-z]*(?![a-z])`).test(text);
}

function toNumber(token: string): number | null {
  const n = Number(token);
  if (Number.isFinite(n)) return n;
  return NUMBER_WORDS[token.toLowerCase()] ?? null;
}

export function parseIntent(promptRaw: string, fallback?: Partial<IntentSpec>): IntentSpec {
  const p = promptRaw.toLowerCase();
  const detected = {
    grade: false,
    count: false,
    difficulty: false,
    format: false,
    skill: false,
    strand: false,
    wordProblems: false,
  };

  // Grade
  let grade = fallback?.grade ?? 4;
  const gradeMatch =
    p.match(/\bgrade\s*(\d{1,2})\b/) ??
    p.match(/\b(\d{1,2})(?:st|nd|rd|th)\s*grade\b/) ??
    p.match(/\bg(\d)\b/);
  if (gradeMatch) {
    const g = Number(gradeMatch[1]);
    if (g >= 1 && g <= 12) {
      grade = g;
      detected.grade = true;
    }
  }

  // Count
  let count = fallback?.count ?? 10;
  // Allow a few descriptive words between the number and the noun
  // ("24 fraction addition problems"), but never read a grade as a count.
  const countMatch = p.match(
    /(?<!grade\s)(?<!gr\.?\s)\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty)\s+(?:[a-z][a-z-]*\s+){0,3}?(?:questions?|problems?|items?|tasks?|exercises?|fractions?|facts?|arrays?|equations?|expressions?|comparisons?|sums?)\b/,
  );
  if (countMatch) {
    const n = toNumber(countMatch[1]);
    if (n && n >= 1 && n <= 30) {
      count = n;
      detected.count = true;
    }
  }

  // Difficulty
  let difficulty: Difficulty = (fallback?.difficulty as Difficulty) ?? "Medium";
  if (
    /\bmixed\s*(difficulty|levels?)?\b/.test(p) &&
    /\bmixed\s*difficulty|mixed\s*levels?\b/.test(p)
  ) {
    difficulty = "Mixed";
    detected.difficulty = true;
  } else if (/\bhard(er)?\b|\bchalleng(e|ing)\b|\brigorous\b|\badvanced\b/.test(p)) {
    difficulty = "Hard";
    detected.difficulty = true;
  } else if (/\beasy|\bsimple\b|\bbasic\b|\bintro(ductory)?\b/.test(p)) {
    difficulty = "Easy";
    detected.difficulty = true;
  } else if (/\bmedium\b|\bon[-\s]?level\b|\bgrade[-\s]?level\b/.test(p)) {
    difficulty = "Medium";
    detected.difficulty = true;
  } else if (/\bmixed\b/.test(p)) {
    difficulty = "Mixed";
    detected.difficulty = true;
  }

  // Format
  let format = fallback?.format ?? "Practice";
  for (const [re, label] of FORMAT_PATTERNS) {
    if (re.test(p)) {
      format = label;
      detected.format = true;
      break;
    }
  }

  // "no word problems" is a refusal, not a request — it must neither select the
  // word-problem skill nor be read as asking for word problems further down.
  const refusesWordProblems = /\b(no|without|zero)\s+(word|story)\s+problems?\b/.test(p);

  // Skill — best keyword match wins
  let skill: SkillId = (fallback?.skill as SkillId) ?? "add-like";
  let best = 0;
  // An explicit standards code ("4.NBT.B.5", "PYP-FRAC-005") wins outright.
  const coded = skillForCodeIn(promptRaw);
  if (coded) {
    skill = coded;
    detected.skill = true;
    best = Infinity;
  }
  for (const s of skills) {
    if (refusesWordProblems && s.id === "word") continue;
    let score = 0;
    for (const k of s.keywords) if (matchesKeyword(p, k)) score += k.length;
    if (score > best) {
      best = score;
      skill = s.id;
      detected.skill = true;
    }
  }
  const strand = skillById(skill).strand;
  detected.strand = detected.skill;

  // Word problems
  let wordProblems = 0;
  if (refusesWordProblems) {
    wordProblems = 0;
    detected.wordProblems = true;
  } else {
    const wpMatch = p.match(
      /\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:multi[-\s]?step\s*)?word\s*problems?\b/,
    );
    if (wpMatch) {
      wordProblems = Math.min(toNumber(wpMatch[1]) ?? 1, count);
      detected.wordProblems = true;
    } else if (/\bword\s*problems?\b|\bstory\s*problems?\b/.test(p)) {
      wordProblems = skill === "word" ? count : Math.max(1, Math.round(count * 0.2));
      detected.wordProblems = true;
    }
  }
  if (skill === "word" && wordProblems === 0 && !refusesWordProblems) wordProblems = count;

  return { grade, count, difficulty, format, skill, strand, wordProblems, detected };
}

// ─────────────────────────────────────────────────────────────
// Generation
// ─────────────────────────────────────────────────────────────

function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let s = h | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const gcd = (x: number, y: number): number => (y === 0 ? Math.abs(x) : gcd(y, x % y));

export function fractionAnswerText(num: number, den: number): string {
  if (num === 0) return "0";
  const d = gcd(Math.abs(num), Math.abs(den)) || 1;
  const raw = `${num}/${den}`;
  // A denominator of 1 is a whole number — print it as one, never as "4/1".
  const sd = den / d;
  const simplified = sd === 1 ? `${num / d}` : `${num / d}/${sd}`;
  return raw === simplified ? raw : `${raw} or ${simplified}`;
}

type Level = "Easy" | "Medium" | "Hard";

function levelFor(difficulty: Difficulty, index: number, total: number): Level {
  if (difficulty !== "Mixed") return difficulty;
  const third = Math.max(1, Math.ceil(total / 3));
  if (index < third) return "Easy";
  if (index < third * 2) return "Medium";
  return "Hard";
}

// Denominator pools are chosen to match how the audit bands an item
// (<=4 Easy, <=8 Medium, else Hard), so a sheet asked for Easy reads Easy.
const DENOMS: Record<Level, number[]> = {
  Easy: [2, 3, 4],
  Medium: [5, 6, 8],
  Hard: [9, 10, 12, 16],
};

const CONTEXTS = [
  { subject: "a recipe", unit: "cup", nounA: "sugar", nounB: "flour" },
  { subject: "a garden bed", unit: "meter", nounA: "soil", nounB: "mulch" },
  { subject: "a water bottle", unit: "liter", nounA: "juice", nounB: "water" },
  { subject: "a class project", unit: "hour", nounA: "research", nounB: "writing" },
  { subject: "a ribbon", unit: "yard", nounA: "red ribbon", nounB: "blue ribbon" },
  { subject: "a snack tray", unit: "tray", nounA: "fruit", nounB: "crackers" },
];

const pick = <T>(arr: T[], r: () => number): T => arr[Math.floor(r() * arr.length) % arr.length];

function makeFractionOp(id: string, skill: SkillId, level: Level, r: () => number): Question {
  const sub = skill === "sub-like";
  if (skill === "add-unlike") {
    const d1 = pick([2, 3, 4, 5, 6], r);
    const mult = pick([2, 3, 4], r);
    const d2 = d1 * mult;
    const n1 = 1 + Math.floor(r() * (d1 - 1));
    const n2 = 1 + Math.floor(r() * (d2 - 1));
    const num = n1 * mult + n2;
    return {
      id,
      type: "fraction-add",
      a: [n1, d1],
      b: [n2, d2],
      op: "+",
      answer: fractionAnswerText(num, d2),
      worked: `${n1}/${d1} = ${n1 * mult}/${d2}. ${n1 * mult}/${d2} + ${n2}/${d2} = ${num}/${d2}.`,
    };
  }
  const den = pick(DENOMS[level], r);
  const max = level === "Hard" ? den : Math.max(2, den - 1);
  let n1 = 1 + Math.floor(r() * (max - 1));
  let n2 = 1 + Math.floor(r() * (max - 1));
  if (sub) {
    if (n2 > n1) [n1, n2] = [n2, n1];
    // A difference of zero is not worth a line on the page: nudge the
    // minuend up when there is room, otherwise the subtrahend down.
    if (n1 === n2) {
      if (n1 < max) n1 += 1;
      else n2 = Math.max(1, n2 - 1);
    }
    if (n1 === n2) n1 = n2 + 1;
  } else if (level !== "Hard" && n1 + n2 > den) {
    n2 = Math.max(1, den - n1);
  }
  const num = sub ? n1 - n2 : n1 + n2;
  return {
    id,
    type: sub ? "fraction-sub" : "fraction-add",
    a: [n1, den],
    b: [n2, den],
    op: sub ? "−" : "+",
    answer: fractionAnswerText(num, den),
    worked: `${n1} ${sub ? "−" : "+"} ${n2} = ${num}. Denominator ${den} stays. Result: ${fractionAnswerText(num, den)}.`,
  };
}

function makeIntegerOp(id: string, skill: SkillId, level: Level, r: () => number): Question {
  const digits = level === "Easy" ? 2 : level === "Medium" ? 3 : 4;
  const lo = 10 ** (digits - 1);
  const hi = 10 ** digits - 1;
  let a = lo + Math.floor(r() * (hi - lo));
  let b = lo + Math.floor(r() * (hi - lo));
  const sub = skill === "regroup-sub";
  if (sub && b > a) [a, b] = [b, a];
  const result = sub ? a - b : a + b;
  return {
    id,
    type: "word-problem",
    prompt: `${a.toLocaleString()} ${sub ? "−" : "+"} ${b.toLocaleString()} = ______`,
    answer: result.toLocaleString(),
    worked: `${a} ${sub ? "−" : "+"} ${b} = ${result}${sub ? " (regroup across place values as needed)" : ""}.`,
  };
}

function makeCompare(id: string, level: Level, r: () => number): Question {
  const d1 = pick(DENOMS[level], r);
  const d2 =
    pick(
      DENOMS[level].filter((d) => d !== d1),
      r,
    ) ?? d1 + 1;
  const n1 = 1 + Math.floor(r() * (d1 - 1));
  const n2 = 1 + Math.floor(r() * (d2 - 1));
  const left = n1 / d1;
  const right = n2 / d2;
  const sign = left > right ? ">" : left < right ? "<" : "=";
  return {
    id,
    type: "word-problem",
    prompt: `Compare ${n1}/${d1} and ${n2}/${d2}. Write >, < or = and explain how you know.`,
    answer: `${n1}/${d1} ${sign} ${n2}/${d2}`,
    worked: `Common denominator ${d1 * d2}: ${n1 * d2}/${d1 * d2} vs ${n2 * d1}/${d1 * d2} → ${sign}.`,
  };
}

function makeWordProblem(id: string, skill: SkillId, level: Level, r: () => number): Question {
  const ctx = pick(CONTEXTS, r);
  const den = pick(DENOMS[level], r);
  const sub = skill === "sub-like" || skill === "regroup-sub";
  let n1 = 1 + Math.floor(r() * (den - 1));
  let n2 = 1 + Math.floor(r() * (den - 1));
  if (sub) {
    if (n2 > n1) [n1, n2] = [n2, n1];
    if (n1 === n2) n1 = Math.min(den, n1 + 1);
    if (n1 === n2) n2 = Math.max(1, n2 - 1);
  } else if (n1 + n2 > den) {
    n2 = Math.max(1, den - n1);
  }
  const num = sub ? n1 - n2 : n1 + n2;
  const answer = fractionAnswerText(num, den);
  const prompt = sub
    ? `${ctx.subject.charAt(0).toUpperCase() + ctx.subject.slice(1)} holds ${n1}/${den} ${ctx.unit} of ${ctx.nounA}. ${n2}/${den} ${ctx.unit} is used. How much is left?`
    : `${ctx.subject.charAt(0).toUpperCase() + ctx.subject.slice(1)} needs ${n1}/${den} ${ctx.unit} of ${ctx.nounA} and ${n2}/${den} ${ctx.unit} of ${ctx.nounB}. How much is that in all?`;
  const extra = level === "Hard" ? " Explain your reasoning in one sentence." : "";
  return {
    id,
    type: "word-problem",
    prompt: prompt + extra,
    answer: `${answer} ${ctx.unit}`,
    worked: `${n1}/${den} ${sub ? "−" : "+"} ${n2}/${den} = ${answer} ${ctx.unit}.`,
  };
}

/** Multiplication / division fact fluency — the fact itself is in the prompt. */
function makeFactOp(id: string, skill: SkillId, level: Level, r: () => number): Question {
  const hi = level === "Easy" ? 6 : level === "Medium" ? 10 : 12;
  const a = 2 + Math.floor(r() * (hi - 1));
  const b = 2 + Math.floor(r() * (hi - 1));
  const product = a * b;
  if (skill === "div-facts") {
    return {
      id,
      type: "word-problem",
      prompt: `${product} ÷ ${a} = ______`,
      answer: String(b),
      worked: `${a} × ${b} = ${product}, so ${product} ÷ ${a} = ${b}.`,
    };
  }
  return {
    id,
    type: "word-problem",
    prompt: `${a} × ${b} = ______`,
    answer: String(product),
    worked: `${a} groups of ${b} is ${product}.`,
  };
}

/** Decimal addition and subtraction to hundredths. */
function makeDecimalOp(id: string, level: Level, r: () => number): Question {
  const places = level === "Easy" ? 1 : 2;
  const scale = 10 ** places;
  const hi = level === "Hard" ? 100 : 20;
  const draw = () => Math.round((1 + r() * (hi - 1)) * scale) / scale;
  let a = draw();
  let b = draw();
  const sub = r() < 0.5;
  if (sub && b > a) [a, b] = [b, a];
  const result = Math.round((sub ? a - b : a + b) * scale) / scale;
  const fmt = (n: number) => n.toFixed(places);
  return {
    id,
    type: "word-problem",
    prompt: `${fmt(a)} ${sub ? "−" : "+"} ${fmt(b)} = ______`,
    answer: fmt(result),
    worked: `Line up the decimal points: ${fmt(a)} ${sub ? "−" : "+"} ${fmt(b)} = ${fmt(result)}.`,
  };
}

/** Fraction multiplication and division, written inline in the prompt. */
function makeFractionMultDiv(id: string, skill: SkillId, level: Level, r: () => number): Question {
  const div = skill === "div-frac";
  const d1 = pick(DENOMS[level], r);
  const d2 = pick(DENOMS[level], r);
  const n1 = 1 + Math.floor(r() * (d1 - 1));
  const n2 = 1 + Math.floor(r() * (d2 - 1));
  const num = div ? n1 * d2 : n1 * n2;
  const den = div ? d1 * n2 : d1 * d2;
  const answer = fractionAnswerText(num, den);
  return {
    id,
    type: "word-problem",
    prompt: `${n1}/${d1} ${div ? "÷" : "×"} ${n2}/${d2} = ______`,
    answer,
    worked: div
      ? `Multiply by the reciprocal: ${n1}/${d1} × ${d2}/${n2} = ${num}/${den} = ${answer}.`
      : `Multiply across: ${n1} × ${n2} = ${num} and ${d1} × ${d2} = ${den}. ${answer}.`,
  };
}

// ── Visual-model item makers (K–3) ───────────────────────────

function makeTenFrame(id: string, level: Level, r: () => number): Question {
  const cap = level === "Easy" ? 10 : 20;
  const a = 1 + Math.floor(r() * Math.min(10, cap - 1));
  const b = 1 + Math.floor(r() * Math.min(10, cap - a));
  const total = a + b;
  return {
    id,
    type: "ten-frame",
    prompt: `How many dots in all? ${a} + ${b} = ______`,
    visual: { kind: "ten-frame", a, b },
    answer: String(total),
    worked: `${a} dots and ${b} more dots. ${a} + ${b} = ${total}.`,
  };
}

function makeNumberLine(id: string, skill: SkillId, level: Level, r: () => number): Question {
  const max = level === "Hard" ? 20 : 10;
  const sub = r() < (skill === "number-line" ? 0.4 : 0);
  const start = 1 + Math.floor(r() * (max - 2));
  const jump = sub
    ? 1 + Math.floor(r() * Math.max(1, start - 1))
    : 1 + Math.floor(r() * Math.max(1, max - start));
  const landing = sub ? start - jump : start + jump;
  const op: "+" | "−" = sub ? "−" : "+";
  return {
    id,
    type: "number-line",
    prompt: `Start at ${start} and jump ${jump} ${sub ? "back" : "forward"}. ${start} ${op} ${jump} = ______`,
    visual: { kind: "number-line", min: 0, max, start, jump, op },
    answer: String(landing),
    worked: `${start} ${op} ${jump} = ${landing} on a 0–${max} number line.`,
  };
}

function makeArray(id: string, level: Level, r: () => number): Question {
  const hi = level === "Easy" ? 5 : level === "Medium" ? 7 : 9;
  const rows = 2 + Math.floor(r() * (hi - 1));
  const cols = 2 + Math.floor(r() * (hi - 1));
  return {
    id,
    type: "array",
    prompt: `Write the multiplication fact shown. ${rows} × ${cols} = ______`,
    visual: { kind: "array", rows, cols },
    answer: String(rows * cols),
    worked: `${rows} rows of ${cols} = ${rows} × ${cols} = ${rows * cols}.`,
  };
}

export interface GenerateOptions {
  grade: number;
  count: number;
  difficulty: Difficulty;
  format: string;
  skill: SkillId;
  wordProblems: number;
  seed: string;
  pageSize: string;
  answerFormat?: AnswerFormat;
  /** keep these questions in place (locked / hand-edited items) */
  preserve?: Question[];
}

// ─────────────────────────────────────────────────────────────
// Answer formats
// ─────────────────────────────────────────────────────────────

/**
 * Build plausible distractors by perturbing the first numeric value inside
 * the answer text. Works for "3/8", "1,204" and "5/6 cup" alike, so units
 * and phrasing survive into the options.
 */
function distractorsFor(answer: string): string[] {
  const correct = answer.split(" or ")[0].trim();
  const frac = correct.match(/(\d+)\/(\d+)/);
  const out: string[] = [];
  if (frac) {
    const n = Number(frac[1]);
    const d = Number(frac[2]);
    const cands: [number, number][] = [
      [n + 1, d],
      [Math.max(1, n - 1), d],
      [n, Math.max(2, d + 1)],
      [n + 2, d],
      [d, Math.max(1, n)],
    ];
    for (const [cn, cd] of cands) out.push(correct.replace(frac[0], `${cn}/${cd}`));
  } else {
    const int = correct.match(/-?[\d,]*\d/);
    if (!int) return [];
    const base = Number(int[0].replace(/,/g, ""));
    if (!Number.isFinite(base)) return [];
    for (const delta of [10, -1, 100, 1, -10]) {
      const v = base + delta;
      if (v === base) continue;
      out.push(correct.replace(int[0], v.toLocaleString()));
    }
  }
  return out.filter((v, i, arr) => v !== correct && arr.indexOf(v) === i);
}

/** Attach multiple-choice options (deterministically shuffled) where possible. */
export function withAnswerFormat(
  questions: Question[],
  format: AnswerFormat,
  seed: string,
): Question[] {
  if (format !== "mc") return questions.map(({ choices: _c, correct: _k, ...q }) => q);
  const r = rng(`${seed}|mc`);
  return questions.map((q) => {
    const correct = q.answer.split(" or ")[0].trim();
    const own = q.topic && q.params ? topicById(q.topic)?.distract?.(q.params) : undefined;
    const pool = (own?.filter((d) => d !== correct) ?? distractorsFor(q.answer)).slice(0, 3);
    if (pool.length < 3) return { ...q, choices: undefined, correct: undefined };
    const opts = [correct, ...pool];
    // Fisher–Yates with the deterministic RNG.
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    return { ...q, choices: opts, correct: opts.indexOf(correct) };
  });
}

export const choiceLetter = (i: number) => "ABCDEFGH"[i] ?? "?";

/** Mirrors the audit's duplicate rule so generation can avoid repeats up front. */
function itemSignature(q: Question): string {
  if (q.a && q.b && q.op) return `${q.a[0]}/${q.a[1]}${q.op}${q.b[0]}/${q.b[1]}`;
  return (q.prompt ?? q.answer)
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.,!?]/g, "")
    .trim();
}

export function generateQuestions(opts: GenerateOptions): Question[] {
  const r = rng(`${opts.seed}|${opts.skill}|${opts.difficulty}|${opts.count}|${opts.grade}`);
  const skill = opts.skill;
  const wordCount = Math.min(opts.wordProblems, opts.count);
  // Distribute word problems toward the end of the sheet.
  const wordIndexes = new Set<number>();
  for (let i = 0; i < wordCount; i++) wordIndexes.add(opts.count - 1 - i);

  const topic = topicById(skill);
  const makeOne = (id: string, level: Level, i: number): Question => {
    if (topic) {
      const params = topic.make(level, r);
      const out = topic.render(params);
      return { id, type: "word-problem", ...out, topic: topic.id, params, level };
    }
    if (skill === "ten-frame") return makeTenFrame(id, level, r);
    if (skill === "number-line") return makeNumberLine(id, skill, level, r);
    if (skill === "array") return makeArray(id, level, r);
    if (skill === "compare") return makeCompare(id, level, r);
    if (skill === "word" || wordIndexes.has(i)) return makeWordProblem(id, skill, level, r);
    if (skill === "multi-digit" || skill === "regroup-sub")
      return makeIntegerOp(id, skill, level, r);
    if (skill === "mult-facts" || skill === "div-facts") return makeFactOp(id, skill, level, r);
    if (skill === "decimal-ops") return makeDecimalOp(id, level, r);
    if (skill === "mult-frac" || skill === "div-frac")
      return makeFractionMultDiv(id, skill, level, r);
    return makeFractionOp(id, skill, level, r);
  };

  const out: Question[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < opts.count; i++) {
    const level = levelFor(opts.difficulty, i, opts.count);
    const id = `q${i + 1}`;
    // Draw until this item differs from every earlier one. Small pools (an
    // Easy ten-frame has few distinct sums) can run out, so the retry budget
    // is finite and the last draw is accepted either way.
    let q = makeOne(id, level, i);
    for (let attempt = 1; attempt < 14 && seen.has(itemSignature(q)); attempt++) {
      q = makeOne(id, level, i);
    }
    seen.add(itemSignature(q));
    out.push(q);
  }

  // Re-apply preserved (locked or hand-edited) questions by position — but
  // only where the item shape still fits the sheet (a locked fraction item
  // must not survive into a ten-frame worksheet).
  if (opts.preserve?.length) {
    for (let i = 0; i < out.length; i++) {
      const keep = opts.preserve[i];
      if (keep && (keep.locked || keep.edited) && shapeOf(keep) === shapeOf(out[i])) {
        out[i] = { ...keep, id: out[i].id };
      }
    }
  }
  const formatted = withAnswerFormat(out, opts.answerFormat ?? "free", opts.seed);
  // Tag every item with the curriculum problem type it exercises. Done last
  // so preserved and reformatted items are tagged the same way as fresh ones.
  return formatted.map((q) => ({ ...q, standardId: standardForQuestion(skill, q) }));
}

export function generateWorksheet(
  opts: GenerateOptions & { titleOverride?: Partial<WorksheetJSON> },
): WorksheetJSON {
  const skill = skillById(opts.skill);
  const questions = generateQuestions(opts);
  return {
    id: `ws_${opts.skill}_${opts.seed}`.replace(/[^a-z0-9_]/gi, "").slice(0, 24),
    title: skill.title,
    subtitle: skill.subtitle,
    grade: opts.grade,
    standard: skill.standard,
    directions: skill.directions,
    meta: {
      format: opts.format,
      difficulty: opts.difficulty,
      count: questions.length,
      seed: opts.seed,
      pageSize: opts.pageSize,
      answerFormat: opts.answerFormat ?? "free",
    },
    questions,
    standards: Array.from(
      new Set(questions.map((q) => q.standardId).filter((id): id is string => Boolean(id))),
    ),
    ...opts.titleOverride,
  };
}

// ─────────────────────────────────────────────────────────────
// Mixed sheets — several problem types on one page
// ─────────────────────────────────────────────────────────────

const shapeOf = (q: Question) => q.visual?.kind ?? (q.a && q.b ? "fraction" : "text");

/** Split `total` items as evenly as possible across `parts` topics. */
export function splitCount(total: number, parts: number): number[] {
  if (parts <= 0) return [];
  const base = Math.floor(total / parts);
  const extra = total % parts;
  return Array.from({ length: parts }, (_, i) => base + (i < extra ? 1 : 0));
}

/**
 * One sheet covering several problem types, in the order chosen. Each topic
 * gets its own deterministic block, then items are renumbered as one page.
 */
export function generateMixedWorksheet(
  opts: Omit<GenerateOptions, "skill"> & {
    skills: SkillId[];
    titleOverride?: Partial<WorksheetJSON>;
  },
): WorksheetJSON {
  const list = opts.skills.filter((s, i, a) => a.indexOf(s) === i);
  if (list.length <= 1) {
    const { skills: _s, ...rest } = opts;
    return generateWorksheet({ ...rest, skill: list[0] ?? "add-like" });
  }

  const per = splitCount(opts.count, list.length);
  const blocks: Question[] = [];
  list.forEach((sk, i) => {
    if (per[i] <= 0) return;
    blocks.push(
      ...generateQuestions({
        ...opts,
        skill: sk,
        count: per[i],
        seed: `${opts.seed}|${sk}`,
        wordProblems: 0,
        preserve: undefined,
      }),
    );
  });

  let questions = blocks.map((q, i) => ({ ...q, id: `q${i + 1}` }));
  if (opts.preserve?.length) {
    questions = questions.map((q, i) => {
      const keep = opts.preserve?.[i];
      return keep && (keep.locked || keep.edited) && shapeOf(keep) === shapeOf(q)
        ? { ...keep, id: q.id }
        : q;
    });
  }

  const named = list.map((s) => skillById(s));
  return {
    id: `ws_mixed_${opts.seed}`.replace(/[^a-z0-9_]/gi, "").slice(0, 24),
    title: "Mixed Practice",
    subtitle: named.map((s) => s.title).join(" · "),
    grade: opts.grade,
    standard: named[0].standard,
    directions: "Work through each set in order. Show your work where it helps.",
    meta: {
      format: opts.format,
      difficulty: opts.difficulty,
      count: questions.length,
      seed: opts.seed,
      pageSize: opts.pageSize,
      answerFormat: opts.answerFormat ?? "free",
    },
    questions,
    standards: Array.from(
      new Set(questions.map((q) => q.standardId).filter((id): id is string => Boolean(id))),
    ),
    ...opts.titleOverride,
  };
}

export function randomSeed(): string {
  const block = () => Math.random().toString(36).slice(2, 5);
  return `${block()}-${block()}-${block()}`;
}
