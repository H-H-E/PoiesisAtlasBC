import type { Params, TopicDef } from "./types";
import { byLevel, dec, fmt, int, pickOf, sgn } from "./util";

const N = (p: Params, k: string) => Number(p[k]);
const blank = "______";
const I = { strand: "integers" as const, strandLabel: "Integers" };
const A = { strand: "algebra" as const, strandLabel: "Algebra" };

const nz = (r: () => number, hi: number) => {
  const v = int(r, 1, hi);
  return r() < 0.5 ? -v : v;
};

/** "3x", "−x", "x" */
const term = (c: number, v = "x") => (c === 1 ? v : c === -1 ? `−${v}` : `${fmt(c)}${v}`);
/** Joins "3x" and a constant into "3x + 4" / "3x − 4". */
const lin = (c: number, k: number, v = "x") =>
  k === 0 ? term(c, v) : `${term(c, v)} ${k < 0 ? "−" : "+"} ${Math.abs(k)}`;

/** Order-of-operations templates over three or four operands. */
function evalTemplate(
  t: number,
  a: number,
  b: number,
  c: number,
  d: number,
): [string, number, string] {
  switch (t) {
    case 0:
      return [
        `${sgn(a)} + ${sgn(b)} × ${sgn(c)}`,
        a + b * c,
        `Multiply first: ${b * c}; then ${a} + ${b * c}.`,
      ];
    case 1:
      return [
        `(${sgn(a)} + ${sgn(b)}) × ${sgn(c)}`,
        (a + b) * c,
        `Brackets first: ${a + b}; then × ${c}.`,
      ];
    case 2:
      return [
        `${sgn(a)} × ${sgn(b)} − ${sgn(c)}`,
        a * b - c,
        `Multiply first: ${a * b}; then − ${c}.`,
      ];
    case 3:
      return [`${sgn(a * c)} ÷ ${sgn(c)} + ${sgn(b)}`, a + b, `Divide first: ${a}; then + ${b}.`];
    case 4:
      return [
        `${sgn(a)} + ${sgn(b)}^2 − ${sgn(c)}`,
        a + b * b - c,
        `Exponent first: ${b * b}; then add and subtract left to right.`,
      ];
    default:
      return [
        `${sgn(a)} × (${sgn(b)} − ${sgn(c)}) + ${sgn(d)}`,
        a * (b - c) + d,
        `Brackets: ${b - c}; multiply: ${a * (b - c)}; then + ${d}.`,
      ];
  }
}

export const integerAlgebraTopics: TopicDef[] = [
  {
    ...I,
    id: "int-add-sub",
    name: "Adding and Subtracting Integers",
    standard: "CCSS.MATH.CONTENT.7.NS.A.1",
    standardIds: ["PYP-NUM-013", "MYP-NUM-001"],
    title: "Integers",
    subtitle: "Adding and Subtracting",
    directions: "Add or subtract. Watch the signs.",
    keywords: [
      "adding integers",
      "subtracting integers",
      "integer addition",
      "negative numbers",
      "adding negative",
    ],
    grades: [6, 7],
    make(level, r) {
      const hi = byLevel(level, 10, 25, 100);
      return { a: nz(r, hi), b: nz(r, hi), o: r() < 0.5 ? "+" : "−" };
    },
    render(p) {
      const v = p.o === "+" ? N(p, "a") + N(p, "b") : N(p, "a") - N(p, "b");
      return {
        prompt: `${sgn(N(p, "a"))} ${p.o} ${sgn(N(p, "b"))} = ${blank}`,
        answer: fmt(v),
        worked:
          p.o === "−"
            ? `Add the opposite: ${sgn(N(p, "a"))} + ${sgn(-N(p, "b"))} = ${fmt(v)}.`
            : `${sgn(N(p, "a"))} + ${sgn(N(p, "b"))} = ${fmt(v)}.`,
      };
    },
  },
  {
    ...I,
    id: "int-mult-div",
    name: "Multiplying and Dividing Integers",
    standard: "CCSS.MATH.CONTENT.7.NS.A.2",
    standardIds: ["PYP-NUM-013", "MYP-NUM-002"],
    title: "Integers",
    subtitle: "Multiplying and Dividing",
    directions: "Multiply or divide. Watch the signs.",
    keywords: [
      "multiplying integers",
      "dividing integers",
      "integer multiplication",
      "multiply negative",
    ],
    grades: [6, 7],
    make(level, r) {
      const hi = byLevel(level, 6, 10, 15);
      return { a: nz(r, hi), b: nz(r, hi), o: r() < 0.5 ? "×" : "÷" };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      if (p.o === "×")
        return {
          prompt: `${sgn(a)} × ${sgn(b)} = ${blank}`,
          answer: fmt(a * b),
          worked: `${Math.abs(a)} × ${Math.abs(b)} = ${Math.abs(a * b)}; ${a * b < 0 ? "signs differ, so negative" : "signs match, so positive"}.`,
        };
      return {
        prompt: `${sgn(a * b)} ÷ ${sgn(a)} = ${blank}`,
        answer: fmt(b),
        worked: `${Math.abs(a * b)} ÷ ${Math.abs(a)} = ${Math.abs(b)}; ${b < 0 ? "signs differ, so negative" : "signs match, so positive"}.`,
      };
    },
  },
  {
    ...I,
    id: "int-all-ops",
    name: "Integers · All Operations",
    standard: "CCSS.MATH.CONTENT.7.NS.A.3",
    standardIds: ["PYP-NUM-013"],
    title: "Integers",
    subtitle: "All Operations",
    directions: "Watch the sign of each number and each operation.",
    keywords: ["integers all operations", "all operations with integers", "integer operations"],
    grades: [6, 8],
    make(level, r) {
      const o = pickOf(["+", "−", "×", "÷"], r);
      const hi = o === "×" || o === "÷" ? byLevel(level, 6, 10, 15) : byLevel(level, 10, 25, 100);
      return { a: nz(r, hi), b: nz(r, hi), o };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      if (p.o === "÷")
        return {
          prompt: `${sgn(a * b)} ÷ ${sgn(a)} = ${blank}`,
          answer: fmt(b),
          worked: `${a} × ${b} = ${a * b}.`,
        };
      const v = p.o === "+" ? a + b : p.o === "−" ? a - b : a * b;
      return {
        prompt: `${sgn(a)} ${p.o} ${sgn(b)} = ${blank}`,
        answer: fmt(v),
        worked: `${sgn(a)} ${p.o} ${sgn(b)} = ${fmt(v)}.`,
      };
    },
  },
  {
    ...I,
    id: "abs-value",
    name: "Absolute Value",
    standard: "CCSS.MATH.CONTENT.6.NS.C.7.C",
    standardIds: ["PYP-NUM-013"],
    title: "Absolute Value",
    subtitle: "Distance from Zero",
    directions: "Evaluate each expression.",
    keywords: ["absolute value", "distance from zero"],
    grades: [6, 7],
    make(level, r) {
      const hi = byLevel(level, 20, 50, 100);
      return {
        a: nz(r, hi),
        b: level === "Easy" ? 0 : nz(r, hi),
        o: level === "Easy" ? "" : pickOf(["+", "−"], r),
      };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      if (!p.o)
        return {
          prompt: `|${fmt(a)}| = ${blank}`,
          answer: fmt(Math.abs(a)),
          worked: `${fmt(a)} is ${Math.abs(a)} units from zero.`,
        };
      const v = p.o === "+" ? Math.abs(a) + Math.abs(b) : Math.abs(a) - Math.abs(b);
      return {
        prompt: `|${fmt(a)}| ${p.o} |${fmt(b)}| = ${blank}`,
        answer: fmt(v),
        worked: `${Math.abs(a)} ${p.o} ${Math.abs(b)} = ${fmt(v)}.`,
      };
    },
  },
  {
    ...A,
    strand: "arithmetic",
    strandLabel: "Arithmetic",
    id: "order-ops",
    name: "Order of Operations",
    standard: "CCSS.MATH.CONTENT.5.OA.A.1",
    standardIds: ["PYP-NUM-012"],
    title: "Order of Operations",
    subtitle: "Whole Numbers",
    directions: "Evaluate. Follow the order of operations.",
    keywords: ["order of operations", "pemdas", "bodmas", "bidmas", "gemdas"],
    grades: [5, 7],
    make(level, r) {
      const t = int(r, 0, byLevel(level, 2, 4, 5));
      const hi = byLevel(level, 9, 12, 15);
      const a = int(r, 2, hi);
      const b = int(r, 2, hi);
      let c = int(r, 2, hi);
      if (t === 2 && c > a * b) c = int(r, 1, a * b);
      return { t, a, b, c, d: int(r, 1, hi) };
    },
    render(p) {
      const [expr, v, why] = evalTemplate(N(p, "t"), N(p, "a"), N(p, "b"), N(p, "c"), N(p, "d"));
      return { prompt: `${expr} = ${blank}`, answer: fmt(v), worked: `${why} Result: ${fmt(v)}.` };
    },
  },
  {
    ...I,
    id: "order-ops-int",
    name: "Order of Operations with Integers",
    standard: "CCSS.MATH.CONTENT.7.NS.A.3",
    standardIds: ["PYP-NUM-012", "PYP-NUM-013"],
    title: "Order of Operations",
    subtitle: "With Integers",
    directions: "Evaluate. Follow the order of operations and watch the signs.",
    keywords: [
      "order of operations with integers",
      "order of operations negative",
      "integer order of operations",
    ],
    grades: [6, 8],
    make(level, r) {
      const hi = byLevel(level, 6, 9, 12);
      return {
        t: int(r, 0, byLevel(level, 3, 4, 5)),
        a: nz(r, hi),
        b: nz(r, hi),
        c: nz(r, hi),
        d: nz(r, hi),
      };
    },
    render(p) {
      const [expr, v, why] = evalTemplate(N(p, "t"), N(p, "a"), N(p, "b"), N(p, "c"), N(p, "d"));
      return { prompt: `${expr} = ${blank}`, answer: fmt(v), worked: `${why} Result: ${fmt(v)}.` };
    },
  },
  {
    ...A,
    strand: "decimals",
    strandLabel: "Decimals & Percents",
    id: "order-ops-dec",
    name: "Order of Operations with Decimals",
    standard: "CCSS.MATH.CONTENT.6.NS.B.3",
    standardIds: ["PYP-NUM-012", "MYP-NUM-002"],
    title: "Order of Operations",
    subtitle: "With Decimals",
    directions: "Evaluate. Follow the order of operations.",
    keywords: [
      "order of operations with decimals",
      "order of operations decimals",
      "order of operations with fractions",
    ],
    grades: [6, 7],
    make(level, r) {
      const t = int(r, 0, byLevel(level, 1, 2, 2));
      return {
        t,
        a: int(r, 11, 99) / 10,
        b: int(r, 11, byLevel(level, 49, 99, 99)) / 10,
        c: int(r, 2, byLevel(level, 5, 9, 9)),
      };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      const c = N(p, "c");
      if (p.t === 0)
        return {
          prompt: `${dec(a)} + ${dec(b)} × ${c} = ${blank}`,
          answer: dec(a + b * c),
          worked: `${dec(b)} × ${c} = ${dec(b * c)}; + ${dec(a)} = ${dec(a + b * c)}.`,
        };
      if (p.t === 1)
        return {
          prompt: `(${dec(a)} + ${dec(b)}) × ${c} = ${blank}`,
          answer: dec((a + b) * c),
          worked: `${dec(a + b)} × ${c} = ${dec((a + b) * c)}.`,
        };
      return {
        prompt: `${dec(a * c)} ÷ ${c} − ${dec(b)} = ${blank}`,
        answer: dec(a - b),
        worked: `${dec(a * c)} ÷ ${c} = ${dec(a)}; − ${dec(b)} = ${dec(a - b)}.`,
      };
    },
  },
  {
    ...A,
    id: "eval-expr",
    name: "Evaluating Expressions",
    standard: "CCSS.MATH.CONTENT.6.EE.A.2.C",
    standardIds: ["MYP-ALG-002"],
    title: "Evaluating Expressions",
    subtitle: "Substitute and Simplify",
    directions: "Substitute the value of the variable, then evaluate.",
    keywords: [
      "evaluate expressions",
      "evaluating expressions",
      "substitute",
      "evaluate the expression",
      "substitution",
    ],
    grades: [6, 7],
    make(level, r) {
      const neg = level === "Hard";
      return {
        c: int(r, 2, byLevel(level, 5, 9, 12)),
        k: neg ? nz(r, 20) : int(r, 1, 20),
        x: neg ? nz(r, 9) : int(r, 1, byLevel(level, 5, 10, 10)),
        sq: level === "Hard" && r() < 0.5 ? 1 : 0,
      };
    },
    render(p) {
      const c = N(p, "c");
      const k = N(p, "k");
      const x = N(p, "x");
      const sq = N(p, "sq") === 1;
      const v = c * (sq ? x * x : x) + k;
      const expr = sq ? lin(c, k, "x^2") : lin(c, k);
      return {
        prompt: `Evaluate ${expr} when x = ${fmt(x)}.`,
        answer: fmt(v),
        worked: `${c} × ${sq ? `(${fmt(x)})^2` : sgn(x)} ${k < 0 ? "−" : "+"} ${Math.abs(k)} = ${fmt(v)}.`,
      };
    },
  },
  {
    ...A,
    id: "one-step-eq",
    name: "One-Step Equations",
    standard: "CCSS.MATH.CONTENT.6.EE.B.7",
    standardIds: ["MYP-ALG-003"],
    title: "One-Step Equations",
    subtitle: "Solve for x",
    directions: "Solve each equation.",
    keywords: ["one-step equations", "one step equations", "solve for x", "simple equations"],
    grades: [6, 7],
    make(level, r) {
      const neg = level === "Hard";
      return {
        x: neg ? nz(r, 20) : int(r, 1, byLevel(level, 12, 30, 30)),
        k: int(r, 2, byLevel(level, 9, 15, 25)),
        o: pickOf(["+", "−", "×", "÷"], r),
      };
    },
    render(p) {
      const x = N(p, "x");
      const k = N(p, "k");
      switch (p.o) {
        case "+":
          return {
            prompt: `x + ${k} = ${fmt(x + k)}`,
            answer: `x = ${fmt(x)}`,
            worked: `Subtract ${k} from both sides: x = ${fmt(x)}.`,
          };
        case "−":
          return {
            prompt: `x − ${k} = ${fmt(x - k)}`,
            answer: `x = ${fmt(x)}`,
            worked: `Add ${k} to both sides: x = ${fmt(x)}.`,
          };
        case "×":
          return {
            prompt: `${k}x = ${fmt(k * x)}`,
            answer: `x = ${fmt(x)}`,
            worked: `Divide both sides by ${k}: x = ${fmt(x)}.`,
          };
        default:
          return {
            prompt: `x ÷ ${k} = ${fmt(x)}`,
            answer: `x = ${fmt(x * k)}`,
            worked: `Multiply both sides by ${k}: x = ${fmt(x * k)}.`,
          };
      }
    },
  },
  {
    ...A,
    id: "two-step-eq",
    name: "Two-Step Equations",
    standard: "CCSS.MATH.CONTENT.7.EE.B.4.A",
    standardIds: ["MYP-ALG-003"],
    title: "Two-Step Equations",
    subtitle: "Solve for x",
    directions: "Solve each equation. Undo addition or subtraction first.",
    keywords: ["two-step equations", "two step equations", "2-step equations"],
    grades: [7, 8],
    make(level, r) {
      const neg = level !== "Easy";
      return {
        a: int(r, 2, byLevel(level, 5, 9, 12)) * (level === "Hard" && r() < 0.3 ? -1 : 1),
        b: neg ? nz(r, 20) : int(r, 1, 20),
        x: neg ? nz(r, 12) : int(r, 1, 10),
      };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      const x = N(p, "x");
      return {
        prompt: `${lin(a, b)} = ${fmt(a * x + b)}`,
        answer: `x = ${fmt(x)}`,
        worked: `${b < 0 ? "Add" : "Subtract"} ${Math.abs(b)}: ${term(a)} = ${fmt(a * x)}; divide by ${fmt(a)}: x = ${fmt(x)}.`,
      };
    },
  },
  {
    ...A,
    id: "multi-step-eq",
    name: "Multi-Step Equations",
    standard: "CCSS.MATH.CONTENT.8.EE.C.7.B",
    standardIds: ["MYP-ALG-003"],
    title: "Multi-Step Equations",
    subtitle: "Variables on Both Sides",
    directions: "Solve each equation. Collect the x terms on one side.",
    keywords: [
      "multi-step equations",
      "multi step equations",
      "variables on both sides",
      "equations with brackets",
    ],
    grades: [8, 9],
    make(level, r) {
      const a = int(r, 3, byLevel(level, 6, 9, 12));
      let c = int(r, 1, a - 1);
      if (level === "Hard" && r() < 0.4) c = -c;
      const x = level === "Easy" ? int(r, 1, 10) : nz(r, 10);
      const b = nz(r, 15);
      return { a, b, c, x };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      const c = N(p, "c");
      const x = N(p, "x");
      const d = a * x + b - c * x;
      return {
        prompt: `${lin(a, b)} = ${lin(c, d)}`,
        answer: `x = ${fmt(x)}`,
        worked: `Subtract ${term(c)}: ${lin(a - c, b)} = ${fmt(d)}; then ${term(a - c)} = ${fmt(d - b)}, so x = ${fmt(x)}.`,
      };
    },
  },
  {
    ...A,
    id: "distribute",
    name: "Distributive Property",
    standard: "CCSS.MATH.CONTENT.6.EE.A.3",
    standardIds: ["MYP-ALG-001"],
    title: "Distributive Property",
    subtitle: "Expand the Brackets",
    directions: "Expand each expression.",
    keywords: [
      "distributive property",
      "expand brackets",
      "expanding brackets",
      "distribute",
      "expand the expression",
    ],
    grades: [6, 8],
    make(level, r) {
      const neg = level !== "Easy";
      return {
        a: neg && level === "Hard" ? nz(r, 9) : int(r, 2, 9),
        c: int(r, 1, byLevel(level, 1, 5, 9)),
        k: neg ? nz(r, 12) : int(r, 1, 12),
      };
    },
    render(p) {
      const a = N(p, "a");
      const c = N(p, "c");
      const k = N(p, "k");
      return {
        prompt: `Expand ${fmt(a)}(${lin(c, k)}).`,
        answer: lin(a * c, a * k),
        worked: `${fmt(a)} × ${term(c)} = ${term(a * c)}; ${fmt(a)} × ${sgn(k)} = ${fmt(a * k)}.`,
      };
    },
  },
  {
    ...A,
    id: "like-terms",
    name: "Combining Like Terms",
    standard: "CCSS.MATH.CONTENT.7.EE.A.1",
    standardIds: ["MYP-ALG-001"],
    title: "Combining Like Terms",
    subtitle: "Simplify Expressions",
    directions: "Simplify by combining like terms.",
    keywords: [
      "combining like terms",
      "combine like terms",
      "like terms",
      "simplify expressions",
      "simplifying expressions",
    ],
    grades: [6, 8],
    make(level, r) {
      const neg = level !== "Easy";
      const p1 = int(r, 1, 9);
      let p2 = neg ? nz(r, 9) : int(r, 1, 9);
      if (p1 + p2 === 0) p2 += 1;
      return {
        a: p1,
        b: neg ? nz(r, 15) : int(r, 1, 15),
        c: p2,
        d: neg ? nz(r, 15) : int(r, 1, 15),
      };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      const c = N(p, "c");
      const d = N(p, "d");
      const ct = `${c < 0 ? "−" : "+"} ${term(Math.abs(c))}`;
      const dt = `${d < 0 ? "−" : "+"} ${Math.abs(d)}`;
      return {
        prompt: `${lin(a, b)} ${ct} ${dt}`,
        answer: lin(a + c, b + d),
        worked: `x terms: ${a} ${c < 0 ? "−" : "+"} ${Math.abs(c)} = ${a + c}; constants: ${b} ${d < 0 ? "−" : "+"} ${Math.abs(d)} = ${b + d}.`,
      };
    },
  },
  {
    ...A,
    id: "properties",
    name: "Properties of Operations",
    standard: "CCSS.MATH.CONTENT.3.OA.B.5",
    standardIds: ["MYP-ALG-001"],
    title: "Properties of Operations",
    subtitle: "Name the Property",
    directions: "Name the property shown by each equation.",
    keywords: [
      "properties of operations",
      "commutative property",
      "associative property",
      "identity property",
      "algebraic properties",
    ],
    grades: [3, 7],
    make(level, r) {
      return {
        kind: int(r, 0, byLevel(level, 3, 5, 6)),
        a: int(r, 2, 15),
        b: int(r, 2, 15),
        c: int(r, 2, 15),
      };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      const c = N(p, "c");
      const rows: [string, string][] = [
        [`${a} + ${b} = ${b} + ${a}`, "commutative property of addition"],
        [`${a} × ${b} = ${b} × ${a}`, "commutative property of multiplication"],
        [`${a} + 0 = ${a}`, "identity property of addition"],
        [`${a} × 1 = ${a}`, "identity property of multiplication"],
        [`(${a} + ${b}) + ${c} = ${a} + (${b} + ${c})`, "associative property of addition"],
        [`(${a} × ${b}) × ${c} = ${a} × (${b} × ${c})`, "associative property of multiplication"],
        [`${a} × (${b} + ${c}) = ${a} × ${b} + ${a} × ${c}`, "distributive property"],
      ];
      const [eq, name] = rows[N(p, "kind")] ?? rows[0];
      return { prompt: eq, answer: name, worked: `This equation shows the ${name}.` };
    },
    distract: () => [
      "commutative property of addition",
      "commutative property of multiplication",
      "associative property of addition",
      "identity property of multiplication",
      "distributive property",
    ],
  },
];
