import type { Level, Rand } from "./types";

export const int = (r: Rand, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
export const pickOf = <T>(arr: readonly T[], r: Rand): T =>
  arr[Math.floor(r() * arr.length) % arr.length];
export const byLevel = <T>(level: Level, easy: T, medium: T, hard: T): T =>
  level === "Easy" ? easy : level === "Medium" ? medium : hard;

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const lcm = (a: number, b: number) => Math.abs(a * b) / gcd(a, b);

/** Thousands separators, en-US, typographic minus. */
export const fmt = (n: number) => {
  const s = Math.abs(n).toLocaleString("en-US", { maximumFractionDigits: 6 });
  return n < 0 ? `−${s}` : s;
};

/** Signed number in parentheses when negative, for use inside expressions. */
export const sgn = (n: number) => (n < 0 ? `(${fmt(n)})` : fmt(n));

/** Round away floating noise. */
export const clean = (n: number, places = 6) => Number(n.toFixed(places));

/** Decimal text without trailing zeros. */
export const dec = (n: number, places = 6) => fmt(clean(n, places));

export const money = (n: number) => {
  const s = Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? `−$${s}` : `$${s}`;
};

/** Simplified fraction text: "3/4", "2", "−5/6". */
export function frac(num: number, den: number): string {
  if (den < 0) [num, den] = [-num, -den];
  const g = gcd(Math.abs(num), den) || 1;
  const n = num / g;
  const d = den / g;
  if (d === 1) return fmt(n);
  return `${n < 0 ? "−" : ""}${Math.abs(n)}/${d}`;
}

/** Mixed-number text: "3 2/5", "4", "2/3". */
export function mixed(num: number, den: number): string {
  if (den < 0) [num, den] = [-num, -den];
  const g = gcd(Math.abs(num), den) || 1;
  const n = num / g;
  const d = den / g;
  if (d === 1) return fmt(n);
  const whole = Math.trunc(n / d);
  const rem = Math.abs(n % d);
  if (whole === 0) return frac(n, d);
  return `${fmt(whole)} ${rem}/${d}`;
}

/** Answers are compared without spacing, separators or case. */
export const normAnswer = (s: string) =>
  s.toLowerCase().replace(/−/g, "-").replace(/[\s,]/g, "").replace(/\.$/, "");

const ONES = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function under1000(n: number): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h) parts.push(`${ONES[h]} hundred`);
  if (rest) {
    if (rest < 20) parts.push(ONES[rest]);
    else parts.push(TENS[Math.floor(rest / 10)] + (rest % 10 ? `-${ONES[rest % 10]}` : ""));
  }
  return parts.join(" ");
}

/** Whole number to words, up to 999,999,999. */
export function words(n: number): string {
  if (n === 0) return "zero";
  const parts: string[] = [];
  const m = Math.floor(n / 1_000_000);
  const t = Math.floor((n % 1_000_000) / 1000);
  const u = n % 1000;
  if (m) parts.push(`${under1000(m)} million`);
  if (t) parts.push(`${under1000(t)} thousand`);
  if (u) parts.push(under1000(u));
  return parts.join(" ");
}

const ROMAN: [number, string][] = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];
export function roman(n: number): string {
  let out = "";
  for (const [v, s] of ROMAN)
    while (n >= v) {
      out += s;
      n -= v;
    }
  return out;
}

export function factorsOf(n: number): number[] {
  const out: number[] = [];
  for (let i = 1; i <= n; i++) if (n % i === 0) out.push(i);
  return out;
}

export const isPrime = (n: number) => n > 1 && factorsOf(n).length === 2;

export function primeFactors(n: number): number[] {
  const out: number[] = [];
  let x = n;
  for (let p = 2; p * p <= x; p++)
    while (x % p === 0) {
      out.push(p);
      x /= p;
    }
  if (x > 1) out.push(x);
  return out;
}

/** "9:05 am" from minutes after midnight. */
export function clock12(mins: number): string {
  const m = ((mins % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const mm = m % 60;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(mm).padStart(2, "0")} ${h24 < 12 ? "am" : "pm"}`;
}

export const hm = (mins: number) =>
  `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, "0")}`;

export function duration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (!h) return `${m} min`;
  if (!m) return `${h} h`;
  return `${h} h ${m} min`;
}
