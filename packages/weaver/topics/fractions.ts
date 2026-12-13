import type { Params, TopicDef } from "./types";
import { byLevel, dec, fmt, frac, gcd, int, lcm, mixed, pickOf } from "./util";

const N = (p: Params, k: string) => Number(p[k]);
const blank = "______";
const F = { strand: "fractions" as const, strandLabel: "Fractions" };
const D = { strand: "decimals" as const, strandLabel: "Decimals & Percents" };
const DENS = (level: "Easy" | "Medium" | "Hard") =>
  byLevel(level, [2, 3, 4], [3, 4, 5, 6, 8], [6, 8, 9, 10, 12]);

/** Mixed-number text from whole + n/d (no simplification needed by construction). */
const mixedText = (w: number, n: number, d: number) => (w ? `${w} ${n}/${d}` : `${n}/${d}`);

/** Rational arithmetic on [num, den] pairs. */
type R = [number, number];
const op = (a: R, b: R, o: string): R => {
  if (o === "+") return [a[0] * b[1] + b[0] * a[1], a[1] * b[1]];
  if (o === "−") return [a[0] * b[1] - b[0] * a[1], a[1] * b[1]];
  if (o === "×") return [a[0] * b[0], a[1] * b[1]];
  return [a[0] * b[1], a[1] * b[0]];
};

const TERMINATING = [2, 4, 5, 8, 10, 20, 25];

export const fractionTopics: TopicDef[] = [
  {
    ...F,
    id: "simplify-frac",
    name: "Simplifying Fractions",
    standard: "CCSS.MATH.CONTENT.4.NF.A.1",
    standardIds: ["PYP-FRAC-003"],
    title: "Simplifying Fractions",
    subtitle: "Lowest Terms",
    directions: "Write each fraction in simplest form.",
    keywords: [
      "simplifying fractions",
      "simplify fractions",
      "simplest form",
      "lowest terms",
      "reduce fractions",
      "reducing fractions",
    ],
    grades: [4, 6],
    make(level, r) {
      const d = pickOf(DENS(level), r);
      const n = int(r, 1, d - 1);
      const k = int(r, 2, byLevel(level, 3, 5, 9));
      return { n: n * k, d: d * k };
    },
    render(p) {
      const v = frac(N(p, "n"), N(p, "d"));
      const g = gcd(N(p, "n"), N(p, "d"));
      return {
        prompt: `Simplify ${p.n}/${p.d}.`,
        answer: v,
        worked: `Divide top and bottom by ${g}: ${v}.`,
      };
    },
  },
  {
    ...F,
    id: "improper-mixed",
    name: "Improper Fractions and Mixed Numbers",
    standard: "CCSS.MATH.CONTENT.4.NF.B.3",
    standardIds: ["PYP-FRAC-001"],
    title: "Mixed Numbers",
    subtitle: "Converting Improper Fractions",
    directions: "Convert between improper fractions and mixed numbers.",
    keywords: [
      "improper fractions",
      "improper fraction",
      "convert to mixed",
      "as a mixed number",
      "to an improper",
    ],
    grades: [4, 5],
    make(level, r) {
      const d = pickOf(DENS(level), r);
      const w = int(r, 1, byLevel(level, 3, 6, 12));
      let n = int(r, 1, d - 1);
      while (gcd(n, d) !== 1) n = n === d - 1 ? 1 : n + 1;
      return { w, n, d, dir: r() < 0.5 ? "to-mixed" : "to-improper" };
    },
    render(p) {
      const w = N(p, "w");
      const n = N(p, "n");
      const d = N(p, "d");
      const top = w * d + n;
      if (p.dir === "to-mixed")
        return {
          prompt: `Write ${top}/${d} as a mixed number.`,
          answer: mixedText(w, n, d),
          worked: `${top} ÷ ${d} = ${w} remainder ${n}: ${mixedText(w, n, d)}.`,
        };
      return {
        prompt: `Write ${mixedText(w, n, d)} as an improper fraction.`,
        answer: `${top}/${d}`,
        worked: `${w} × ${d} + ${n} = ${top}: ${top}/${d}.`,
      };
    },
  },
  {
    ...F,
    id: "equiv-frac",
    name: "Equivalent Fractions",
    standard: "CCSS.MATH.CONTENT.4.NF.A.1",
    standardIds: ["PYP-FRAC-003"],
    title: "Equivalent Fractions",
    subtitle: "Find the Missing Number",
    directions: "Find the missing number that makes the fractions equal.",
    keywords: ["equivalent fractions", "equivalent fraction", "equal fractions"],
    grades: [3, 5],
    make(level, r) {
      const d = pickOf(DENS(level), r);
      return {
        n: int(r, 1, d - 1),
        d,
        k: int(r, 2, byLevel(level, 4, 6, 10)),
        miss: r() < 0.5 ? "top" : "bottom",
      };
    },
    render(p) {
      const n = N(p, "n");
      const d = N(p, "d");
      const k = N(p, "k");
      if (p.miss === "top")
        return {
          prompt: `${n}/${d} = ?/${d * k}`,
          answer: String(n * k),
          worked: `${d} × ${k} = ${d * k}, so ${n} × ${k} = ${n * k}.`,
        };
      return {
        prompt: `${n}/${d} = ${n * k}/?`,
        answer: String(d * k),
        worked: `${n} × ${k} = ${n * k}, so ${d} × ${k} = ${d * k}.`,
      };
    },
  },
  {
    ...F,
    id: "sub-unlike",
    name: "Subtracting Fractions · Unlike Denominators",
    standard: "CCSS.MATH.CONTENT.5.NF.A.1",
    standardIds: ["PYP-FRAC-005"],
    title: "Subtracting Fractions",
    subtitle: "Unlike Denominators",
    directions: "Subtract. Find a common denominator and simplify.",
    keywords: [
      "subtracting fractions with unlike",
      "subtract unlike denominators",
      "subtracting unlike",
      "fraction subtraction unlike",
    ],
    grades: [5, 6],
    make(level, r) {
      const dens = DENS(level);
      const d1 = pickOf(dens, r);
      let d2 = pickOf(dens, r);
      if (d2 === d1) d2 = dens[(dens.indexOf(d1) + 1) % dens.length];
      let a: R = [int(r, 1, d1 - 1), d1];
      let b: R = [int(r, 1, d2 - 1), d2];
      if (a[0] / a[1] < b[0] / b[1]) [a, b] = [b, a];
      return { an: a[0], ad: a[1], bn: b[0], bd: b[1] };
    },
    render(p) {
      const [n, d] = op([N(p, "an"), N(p, "ad")], [N(p, "bn"), N(p, "bd")], "−");
      const L = lcm(N(p, "ad"), N(p, "bd"));
      return {
        prompt: `${p.an}/${p.ad} − ${p.bn}/${p.bd} = ${blank}`,
        answer: frac(n, d),
        worked: `Common denominator ${L}: ${(N(p, "an") * L) / N(p, "ad")}/${L} − ${(N(p, "bn") * L) / N(p, "bd")}/${L} = ${frac(n, d)}.`,
      };
    },
  },
  {
    ...F,
    id: "mixed-add-sub-frac",
    name: "Adding and Subtracting Mixed Numbers",
    standard: "CCSS.MATH.CONTENT.5.NF.A.1",
    standardIds: ["PYP-FRAC-005"],
    title: "Mixed Numbers",
    subtitle: "Adding and Subtracting",
    directions: "Add or subtract. Write each answer as a mixed number in simplest form.",
    keywords: [
      "adding mixed numbers",
      "subtracting mixed numbers",
      "mixed number addition",
      "mixed numbers",
      "mixed number",
    ],
    grades: [4, 6],
    make(level, r) {
      const d1 = pickOf(DENS(level), r);
      const d2 = level === "Easy" ? d1 : pickOf(DENS(level), r);
      const o = r() < 0.5 ? "+" : "−";
      let a = { w: int(r, 1, 6), n: int(r, 1, d1 - 1), d: d1 };
      let b = { w: int(r, 1, 6), n: int(r, 1, d2 - 1), d: d2 };
      if (o === "−" && a.w + a.n / a.d < b.w + b.n / b.d) [a, b] = [b, a];
      return { aw: a.w, an: a.n, ad: a.d, bw: b.w, bn: b.n, bd: b.d, o };
    },
    render(p) {
      const A: R = [N(p, "aw") * N(p, "ad") + N(p, "an"), N(p, "ad")];
      const B: R = [N(p, "bw") * N(p, "bd") + N(p, "bn"), N(p, "bd")];
      const [n, d] = op(A, B, String(p.o));
      const ans = mixed(n, d);
      return {
        prompt: `${mixedText(N(p, "aw"), N(p, "an"), N(p, "ad"))} ${p.o} ${mixedText(N(p, "bw"), N(p, "bn"), N(p, "bd"))} = ${blank}`,
        answer: ans,
        worked: `As improper fractions: ${A[0]}/${A[1]} ${p.o} ${B[0]}/${B[1]} = ${frac(n, d)} = ${ans}.`,
      };
    },
  },
  {
    ...F,
    id: "mixed-mult-div-frac",
    name: "Multiplying and Dividing Mixed Numbers",
    standard: "CCSS.MATH.CONTENT.6.NS.A.1",
    standardIds: ["MYP-FRAC-001"],
    title: "Mixed Numbers",
    subtitle: "Multiplying and Dividing",
    directions: "Multiply or divide. Write each answer in simplest form.",
    keywords: [
      "multiplying mixed numbers",
      "dividing mixed numbers",
      "mixed number multiplication",
      "mixed numbers",
    ],
    grades: [5, 7],
    make(level, r) {
      const d1 = pickOf(DENS(level), r);
      const d2 = pickOf(DENS(level), r);
      return {
        aw: int(r, 1, byLevel(level, 2, 4, 6)),
        an: int(r, 1, d1 - 1),
        ad: d1,
        bw: int(r, 1, byLevel(level, 2, 3, 5)),
        bn: int(r, 1, d2 - 1),
        bd: d2,
        o: r() < 0.5 ? "×" : "÷",
      };
    },
    render(p) {
      const A: R = [N(p, "aw") * N(p, "ad") + N(p, "an"), N(p, "ad")];
      const B: R = [N(p, "bw") * N(p, "bd") + N(p, "bn"), N(p, "bd")];
      const [n, d] = op(A, B, String(p.o));
      const ans = mixed(n, d);
      return {
        prompt: `${mixedText(N(p, "aw"), N(p, "an"), N(p, "ad"))} ${p.o} ${mixedText(N(p, "bw"), N(p, "bn"), N(p, "bd"))} = ${blank}`,
        answer: ans,
        worked: `${A[0]}/${A[1]} ${p.o} ${B[0]}/${B[1]} = ${frac(n, d)} = ${ans}.`,
      };
    },
  },
  {
    ...F,
    id: "frac-all-ops",
    name: "Fractions · All Operations",
    standard: "CCSS.MATH.CONTENT.6.NS.A.1",
    standardIds: ["MYP-FRAC-001"],
    title: "Fractions",
    subtitle: "All Four Operations",
    directions: "Watch the sign. Write each answer in simplest form.",
    keywords: [
      "fractions all operations",
      "all operations with fractions",
      "mixed fraction operations",
      "four operations fractions",
    ],
    grades: [5, 7],
    make(level, r) {
      const d1 = pickOf(DENS(level), r);
      const d2 = pickOf(DENS(level), r);
      const o = pickOf(["+", "−", "×", "÷"], r);
      let a: R = [int(r, 1, d1 - 1), d1];
      let b: R = [int(r, 1, d2 - 1), d2];
      if (o === "−" && a[0] / a[1] < b[0] / b[1]) [a, b] = [b, a];
      return { an: a[0], ad: a[1], bn: b[0], bd: b[1], o };
    },
    render(p) {
      const [n, d] = op([N(p, "an"), N(p, "ad")], [N(p, "bn"), N(p, "bd")], String(p.o));
      return {
        prompt: `${p.an}/${p.ad} ${p.o} ${p.bn}/${p.bd} = ${blank}`,
        answer: frac(n, d),
        worked: `${p.an}/${p.ad} ${p.o} ${p.bn}/${p.bd} = ${frac(n, d)}.`,
      };
    },
  },
  {
    ...F,
    id: "frac-of-whole",
    name: "Fraction of a Number",
    standard: "CCSS.MATH.CONTENT.4.NF.B.4",
    standardIds: ["MYP-FRAC-001"],
    title: "Fraction of a Number",
    subtitle: "Finding a Part",
    directions: "Find the fraction of each number.",
    keywords: [
      "fraction of a number",
      "fraction of a whole number",
      "fractions of amounts",
      "fraction of a set",
    ],
    grades: [3, 5],
    make(level, r) {
      const d = pickOf(DENS(level), r);
      return { n: int(r, 1, d - 1), d, k: int(r, 2, byLevel(level, 5, 10, 15)) };
    },
    render(p) {
      const whole = N(p, "d") * N(p, "k");
      const v = N(p, "n") * N(p, "k");
      return {
        prompt: `${p.n}/${p.d} of ${whole} = ${blank}`,
        answer: String(v),
        worked: `${whole} ÷ ${p.d} = ${p.k}; ${p.k} × ${p.n} = ${v}.`,
      };
    },
  },
  {
    ...D,
    id: "dec-frac",
    name: "Decimals and Fractions",
    standard: "CCSS.MATH.CONTENT.4.NF.C.6",
    standardIds: ["PYP-FRAC-006"],
    title: "Decimals and Fractions",
    subtitle: "Converting Both Ways",
    directions:
      "Convert each decimal to a fraction in simplest form, or each fraction to a decimal.",
    keywords: [
      "decimals to fractions",
      "fractions to decimals",
      "convert decimals",
      "decimal to fraction",
      "fraction to decimal",
    ],
    grades: [4, 7],
    make(level, r) {
      const d = pickOf(byLevel(level, [2, 4, 5, 10], [4, 5, 8, 20, 25], TERMINATING), r);
      let n = int(r, 1, d - 1);
      while (gcd(n, d) !== 1) n += 1;
      if (n >= d) n = 1;
      return { n, d, dir: r() < 0.5 ? "to-frac" : "to-dec" };
    },
    render(p) {
      const n = N(p, "n");
      const d = N(p, "d");
      const v = dec(n / d);
      if (p.dir === "to-frac")
        return {
          prompt: `Write ${v} as a fraction in simplest form.`,
          answer: frac(n, d),
          worked: `${v} = ${frac(Math.round((n / d) * 1000), 1000)} after simplifying.`,
        };
      return { prompt: `Write ${n}/${d} as a decimal.`, answer: v, worked: `${n} ÷ ${d} = ${v}.` };
    },
  },
  {
    ...D,
    id: "fdp-convert",
    name: "Fractions, Decimals and Percents",
    standard: "CCSS.MATH.CONTENT.6.RP.A.3.C",
    standardIds: ["PYP-FRAC-006", "MYP-NUM-003"],
    title: "Fractions, Decimals and Percents",
    subtitle: "Converting Between Forms",
    directions: "Convert each number to the form asked for.",
    keywords: [
      "fractions decimals and percents",
      "fraction decimal percent",
      "convert percent",
      "percent to decimal",
      "percents to fractions",
    ],
    grades: [5, 7],
    make(level, r) {
      const d = pickOf(byLevel(level, [2, 4, 10], [4, 5, 20, 25], [8, 20, 25, 40]), r);
      let n = int(r, 1, d - 1);
      while (gcd(n, d) !== 1) n += 1;
      if (n >= d) n = 1;
      const pair = pickOf(["f-p", "p-f", "d-p", "p-d"], r);
      return { n, d, pair };
    },
    render(p) {
      const n = N(p, "n");
      const d = N(p, "d");
      const pct = `${dec((n / d) * 100)}%`;
      const dv = dec(n / d);
      const fv = frac(n, d);
      switch (p.pair) {
        case "f-p":
          return {
            prompt: `Write ${fv} as a percent.`,
            answer: pct,
            worked: `${fv} = ${dv} = ${pct}.`,
          };
        case "p-f":
          return {
            prompt: `Write ${pct} as a fraction in simplest form.`,
            answer: fv,
            worked: `${pct} = ${dec((n / d) * 100)}/100 = ${fv}.`,
          };
        case "d-p":
          return {
            prompt: `Write ${dv} as a percent.`,
            answer: pct,
            worked: `${dv} × 100 = ${pct}.`,
          };
        default:
          return {
            prompt: `Write ${pct} as a decimal.`,
            answer: dv,
            worked: `${pct} ÷ 100 = ${dv}.`,
          };
      }
    },
  },
  {
    ...D,
    id: "dec-mult",
    name: "Multiplying Decimals",
    standard: "CCSS.MATH.CONTENT.5.NBT.B.7",
    standardIds: ["MYP-NUM-002"],
    title: "Multiplying Decimals",
    subtitle: "Count the Decimal Places",
    directions: "Multiply. Place the decimal point carefully.",
    keywords: ["multiplying decimals", "multiply decimals", "decimal multiplication"],
    grades: [5, 7],
    make(level, r) {
      const pa = byLevel(level, 1, 1, 2);
      const pb = byLevel(level, 0, 1, int(r, 1, 2));
      return {
        a: int(r, 11, byLevel(level, 99, 99, 999)),
        pa,
        b: int(r, 2, byLevel(level, 9, 99, 99)),
        pb,
      };
    },
    render(p) {
      const A = N(p, "a") / 10 ** N(p, "pa");
      const B = N(p, "b") / 10 ** N(p, "pb");
      const v = dec((N(p, "a") * N(p, "b")) / 10 ** (N(p, "pa") + N(p, "pb")));
      return {
        prompt: `${dec(A)} × ${dec(B)} = ${blank}`,
        answer: v,
        worked: `${p.a} × ${p.b} = ${N(p, "a") * N(p, "b")}; ${N(p, "pa") + N(p, "pb")} decimal place(s): ${v}.`,
      };
    },
  },
  {
    ...D,
    id: "dec-div",
    name: "Dividing Decimals",
    standard: "CCSS.MATH.CONTENT.6.NS.B.3",
    standardIds: ["MYP-NUM-002"],
    title: "Dividing Decimals",
    subtitle: "Exact Quotients",
    directions: "Divide. Each quotient ends exactly.",
    keywords: ["dividing decimals", "divide decimals", "decimal division"],
    grades: [5, 7],
    make(level, r) {
      const q = int(r, 11, byLevel(level, 99, 999, 999)) / byLevel(level, 10, 100, 100);
      const d = byLevel(level, int(r, 2, 9), int(r, 2, 9), int(r, 11, 49) / 10);
      return { q: Number(q.toFixed(3)), d };
    },
    render(p) {
      const q = N(p, "q");
      const d = N(p, "d");
      const n = dec(q * d);
      return {
        prompt: `${n} ÷ ${dec(d)} = ${blank}`,
        answer: dec(q),
        worked: `${dec(d)} × ${dec(q)} = ${n}, so the quotient is ${dec(q)}.`,
      };
    },
  },
  {
    ...D,
    id: "pct-of",
    name: "Percent of a Number",
    standard: "CCSS.MATH.CONTENT.6.RP.A.3.C",
    standardIds: ["PYP-FRAC-007"],
    title: "Percentages",
    subtitle: "Percent of a Number",
    directions: "Find the percent of each number.",
    keywords: ["percent of a number", "percentage of", "percent of", "find the percentage"],
    grades: [5, 7],
    make(level, r) {
      const pct = pickOf(
        byLevel(level, [10, 25, 50, 75], [5, 15, 20, 30, 40, 60], [12, 35, 45, 65, 85, 120]),
        r,
      );
      const base = 20 * int(r, 1, byLevel(level, 10, 25, 50));
      return { pct, base };
    },
    render(p) {
      const v = (N(p, "pct") * N(p, "base")) / 100;
      return {
        prompt: `${p.pct}% of ${fmt(N(p, "base"))} = ${blank}`,
        answer: dec(v),
        worked: `${p.pct}/100 × ${fmt(N(p, "base"))} = ${dec(v)}.`,
      };
    },
  },
  {
    ...D,
    id: "pct-what",
    name: "What Percent Is It?",
    standard: "CCSS.MATH.CONTENT.6.RP.A.3.C",
    standardIds: ["PYP-FRAC-007"],
    title: "Percentages",
    subtitle: "What Percent?",
    directions: "Find what percent the first number is of the second.",
    keywords: ["what percent", "what percentage", "is what percent of"],
    grades: [6, 7],
    make(level, r) {
      const pct = pickOf(
        byLevel(level, [10, 20, 25, 50], [5, 15, 30, 40, 60, 75], [12, 35, 45, 64, 85, 150]),
        r,
      );
      return { pct, whole: 20 * int(r, 1, 25) };
    },
    render(p) {
      const part = (N(p, "pct") * N(p, "whole")) / 100;
      return {
        prompt: `${dec(part)} is what percent of ${fmt(N(p, "whole"))}?`,
        answer: `${p.pct}%`,
        worked: `${dec(part)} ÷ ${fmt(N(p, "whole"))} = ${dec(N(p, "pct") / 100)} = ${p.pct}%.`,
      };
    },
  },
  {
    ...D,
    id: "pct-whole",
    name: "Finding the Whole from a Percent",
    standard: "CCSS.MATH.CONTENT.6.RP.A.3.C",
    standardIds: ["PYP-FRAC-007", "MYP-FRAC-002"],
    title: "Percentages",
    subtitle: "Finding the Whole",
    directions: "Find the whole amount.",
    keywords: [
      "find the whole",
      "percent of what number",
      "whole from a percent",
      "of what number",
    ],
    grades: [6, 8],
    make(level, r) {
      const pct = pickOf(byLevel(level, [10, 25, 50], [20, 30, 40, 75], [15, 35, 45, 60, 80]), r);
      return { pct, whole: 20 * int(r, 1, 25) };
    },
    render(p) {
      const part = (N(p, "pct") * N(p, "whole")) / 100;
      return {
        prompt: `${dec(part)} is ${p.pct}% of what number?`,
        answer: fmt(N(p, "whole")),
        worked: `${dec(part)} ÷ ${dec(N(p, "pct") / 100)} = ${fmt(N(p, "whole"))}.`,
      };
    },
  },
  {
    ...D,
    id: "pct-change",
    name: "Percent Increase and Decrease",
    standard: "CCSS.MATH.CONTENT.7.RP.A.3",
    standardIds: ["MYP-FRAC-004"],
    title: "Percent Change",
    subtitle: "Increase and Decrease",
    directions: "Find the new amount after each change.",
    keywords: [
      "percent increase",
      "percent decrease",
      "percentage increase",
      "percent change",
      "discount and markup",
    ],
    grades: [7, 8],
    make(level, r) {
      const pct = pickOf(byLevel(level, [10, 20, 25, 50], [5, 15, 30, 40], [12, 35, 45, 65]), r);
      return { pct, base: 20 * int(r, 1, 25), dir: r() < 0.5 ? "increase" : "decrease" };
    },
    render(p) {
      const b = N(p, "base");
      const delta = (b * N(p, "pct")) / 100;
      const v = p.dir === "increase" ? b + delta : b - delta;
      return {
        prompt: `${p.dir === "increase" ? "Increase" : "Decrease"} ${fmt(b)} by ${p.pct}%.`,
        answer: dec(v),
        worked: `${p.pct}% of ${fmt(b)} is ${dec(delta)}; ${fmt(b)} ${p.dir === "increase" ? "+" : "−"} ${dec(delta)} = ${dec(v)}.`,
      };
    },
  },
  {
    ...D,
    id: "ratio-simplify",
    name: "Simplifying Ratios",
    standard: "CCSS.MATH.CONTENT.6.RP.A.1",
    standardIds: ["PYP-FRAC-008"],
    title: "Ratios",
    subtitle: "Simplest Form",
    directions: "Write each ratio in simplest form.",
    keywords: ["simplify ratios", "simplifying ratios", "ratio simplest form", "ratios"],
    grades: [6, 7],
    make(level, r) {
      let a = int(r, 1, byLevel(level, 5, 9, 12));
      let b = int(r, 1, byLevel(level, 5, 9, 12));
      while (gcd(a, b) !== 1) b += 1;
      if (a === b) a += 1;
      return { a, b, k: int(r, 2, byLevel(level, 5, 9, 15)) };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      const k = N(p, "k");
      return {
        prompt: `Simplify ${a * k}:${b * k}.`,
        answer: `${a}:${b}`,
        worked: `Divide both by ${k}: ${a}:${b}.`,
      };
    },
  },
  {
    ...D,
    id: "proportions",
    name: "Proportions",
    standard: "CCSS.MATH.CONTENT.7.RP.A.2",
    standardIds: ["PYP-FRAC-008", "MYP-FRAC-002"],
    title: "Proportions",
    subtitle: "Solve for x",
    directions: "Solve each proportion for x.",
    keywords: [
      "proportions",
      "proportion",
      "equivalent ratios",
      "solve for x proportion",
      "ratio and proportion",
    ],
    grades: [6, 8],
    make(level, r) {
      const a = int(r, 1, byLevel(level, 5, 9, 15));
      const b = int(r, 2, byLevel(level, 6, 12, 20));
      return { a, b, k: int(r, 2, byLevel(level, 4, 8, 12)), miss: pickOf(["c", "d"], r) };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      const k = N(p, "k");
      if (p.miss === "c")
        return {
          prompt: `${a}/${b} = x/${b * k}`,
          answer: `x = ${a * k}`,
          worked: `${b} × ${k} = ${b * k}, so x = ${a} × ${k} = ${a * k}.`,
        };
      return {
        prompt: `${a}/${b} = ${a * k}/x`,
        answer: `x = ${b * k}`,
        worked: `${a} × ${k} = ${a * k}, so x = ${b} × ${k} = ${b * k}.`,
      };
    },
  },
  {
    ...D,
    id: "unit-rate",
    name: "Unit Rates",
    standard: "CCSS.MATH.CONTENT.6.RP.A.2",
    standardIds: ["PYP-FRAC-008", "MYP-NUM-004"],
    title: "Unit Rates",
    subtitle: "Per One",
    directions: "Find the unit rate.",
    keywords: ["unit rates", "unit rate", "price per", "rate per"],
    grades: [6, 7],
    make(level, r) {
      return {
        k: int(r, 2, byLevel(level, 5, 9, 12)),
        rate: int(r, 2, byLevel(level, 9, 25, 60)),
        ctx: int(r, 0, 2),
      };
    },
    render(p) {
      const k = N(p, "k");
      const rate = N(p, "rate");
      const total = k * rate;
      if (p.ctx === 0)
        return {
          prompt: `${k} notebooks cost $${total}. How much does one notebook cost?`,
          answer: `$${rate}`,
          worked: `$${total} ÷ ${k} = $${rate}.`,
        };
      if (p.ctx === 1)
        return {
          prompt: `A car travels ${total} miles in ${k} hours. How many miles per hour?`,
          answer: `${rate} miles per hour`,
          worked: `${total} ÷ ${k} = ${rate}.`,
        };
      return {
        prompt: `A printer prints ${total} pages in ${k} minutes. How many pages per minute?`,
        answer: `${rate} pages per minute`,
        worked: `${total} ÷ ${k} = ${rate}.`,
      };
    },
  },
];
