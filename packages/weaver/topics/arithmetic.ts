import type { Params, TopicDef } from "./types";
import { byLevel, fmt, int, money, pickOf } from "./util";

const N = (p: Params, k: string) => Number(p[k]);
const blank = "______";

const base = {
  strand: "arithmetic" as const,
  strandLabel: "Arithmetic",
};

export const arithmeticTopics: TopicDef[] = [
  {
    ...base,
    id: "add-facts",
    name: "Addition Facts",
    standard: "CCSS.MATH.CONTENT.2.OA.B.2",
    standardIds: ["PYP-NUM-003"],
    title: "Addition Facts",
    subtitle: "Within 10, 20 and 100",
    directions: "Add. Write each sum.",
    keywords: [
      "addition facts",
      "addition fact",
      "add within",
      "sums to",
      "adding facts",
      "basic addition",
    ],
    grades: [1, 3],
    make(level, r) {
      const max = byLevel(level, 10, 20, 100);
      const a = int(r, level === "Hard" ? 11 : 0, max - (level === "Hard" ? 11 : 1));
      const b = int(r, level === "Hard" ? 2 : 0, max - a);
      return { a, b };
    },
    render(p) {
      const s = N(p, "a") + N(p, "b");
      return {
        prompt: `${p.a} + ${p.b} = ${blank}`,
        answer: fmt(s),
        worked: `${p.a} + ${p.b} = ${s}.`,
      };
    },
  },
  {
    ...base,
    id: "sub-facts",
    name: "Subtraction Facts",
    standard: "CCSS.MATH.CONTENT.2.OA.B.2",
    standardIds: ["PYP-NUM-003"],
    title: "Subtraction Facts",
    subtitle: "Within 10, 20 and 100",
    directions: "Subtract. Write each difference.",
    keywords: [
      "subtraction facts",
      "subtraction fact",
      "subtract within",
      "basic subtraction",
      "take away",
    ],
    grades: [1, 3],
    make(level, r) {
      const max = byLevel(level, 10, 20, 100);
      const a = int(r, level === "Hard" ? 21 : 1, max);
      const b = int(r, 0, a);
      return { a, b };
    },
    render(p) {
      const d = N(p, "a") - N(p, "b");
      return {
        prompt: `${p.a} − ${p.b} = ${blank}`,
        answer: fmt(d),
        worked: `${p.a} − ${p.b} = ${d}.`,
      };
    },
  },
  {
    ...base,
    id: "mult-facts-big",
    name: "Multiplication Facts Beyond 12",
    standard: "CCSS.MATH.CONTENT.4.NBT.B.5",
    standardIds: ["PYP-NUM-008"],
    title: "Multiplication Facts",
    subtitle: "Beyond the 12 Times Table",
    directions: "Multiply. Write each product.",
    keywords: ["beyond 12", "13 times", "15 times table", "times tables to 20", "beyond the 12"],
    grades: [4, 5],
    make(level, r) {
      const a = int(r, 13, byLevel(level, 15, 20, 25));
      const b = int(r, 2, byLevel(level, 6, 9, 12));
      return { a, b };
    },
    render(p) {
      const v = N(p, "a") * N(p, "b");
      return {
        prompt: `${p.a} × ${p.b} = ${blank}`,
        answer: fmt(v),
        worked: `${p.a} × ${p.b} = ${fmt(v)}.`,
      };
    },
  },
  {
    ...base,
    id: "long-mult",
    name: "Long Multiplication",
    standard: "CCSS.MATH.CONTENT.5.NBT.B.5",
    standardIds: ["PYP-NUM-008"],
    title: "Long Multiplication",
    subtitle: "Multi-Digit by Multi-Digit",
    directions: "Multiply. Use the standard algorithm and show your work.",
    keywords: [
      "long multiplication",
      "multi-digit multiplication",
      "multiply multi-digit",
      "2-digit by 2-digit",
      "3-digit by",
    ],
    grades: [4, 6],
    make(level, r) {
      const [da, db] = byLevel<[number, number]>(
        level,
        [2, 1],
        pickOf(
          [
            [3, 1],
            [2, 2],
          ] as [number, number][],
          r,
        ),
        pickOf(
          [
            [3, 2],
            [4, 2],
            [3, 3],
          ] as [number, number][],
          r,
        ),
      );
      const a = int(r, 10 ** (da - 1) + 1, 10 ** da - 1);
      const b = int(r, Math.max(2, 10 ** (db - 1) + 1), 10 ** db - 1);
      return { a, b };
    },
    render(p) {
      const v = N(p, "a") * N(p, "b");
      return {
        prompt: `${fmt(N(p, "a"))} × ${fmt(N(p, "b"))} = ${blank}`,
        answer: fmt(v),
        worked: `${fmt(N(p, "a"))} × ${fmt(N(p, "b"))} = ${fmt(v)}.`,
      };
    },
  },
  {
    ...base,
    id: "long-div",
    name: "Long Division (No Remainder)",
    standard: "CCSS.MATH.CONTENT.5.NBT.B.6",
    standardIds: ["PYP-NUM-009"],
    title: "Long Division",
    subtitle: "No Remainders",
    directions: "Divide. Show each step of long division.",
    keywords: [
      "long division",
      "divide multi-digit",
      "division algorithm",
      "dividing large numbers",
    ],
    grades: [4, 6],
    make(level, r) {
      const d = byLevel(level, int(r, 2, 9), int(r, 3, 9), int(r, 11, 39));
      const q = byLevel(level, int(r, 4, 19), int(r, 21, 199), int(r, 21, 299));
      return { d, q };
    },
    render(p) {
      const n = N(p, "d") * N(p, "q");
      return {
        prompt: `${fmt(n)} ÷ ${p.d} = ${blank}`,
        answer: fmt(N(p, "q")),
        worked: `${p.d} × ${fmt(N(p, "q"))} = ${fmt(n)}, so ${fmt(n)} ÷ ${p.d} = ${fmt(N(p, "q"))}.`,
      };
    },
  },
  {
    ...base,
    id: "mixed-add-sub",
    name: "Mixed Addition and Subtraction",
    standard: "CCSS.MATH.CONTENT.2.NBT.B.5",
    standardIds: ["PYP-NUM-006", "PYP-NUM-007"],
    title: "Addition and Subtraction",
    subtitle: "Mixed Practice",
    directions: "Watch the sign. Add or subtract.",
    keywords: [
      "mixed addition and subtraction",
      "addition and subtraction",
      "add and subtract whole",
    ],
    grades: [1, 4],
    make(level, r) {
      const max = byLevel(level, 20, 100, 1000);
      const op = r() < 0.5 ? "+" : "−";
      let a = int(r, 1, max);
      let b = int(r, 1, max);
      if (op === "−" && b > a) [a, b] = [b, a];
      return { a, b, op };
    },
    render(p) {
      const v = p.op === "+" ? N(p, "a") + N(p, "b") : N(p, "a") - N(p, "b");
      return {
        prompt: `${fmt(N(p, "a"))} ${p.op} ${fmt(N(p, "b"))} = ${blank}`,
        answer: fmt(v),
        worked: `${fmt(N(p, "a"))} ${p.op} ${fmt(N(p, "b"))} = ${fmt(v)}.`,
      };
    },
  },
  {
    ...base,
    id: "mixed-mult-div",
    name: "Mixed Multiplication and Division",
    standard: "CCSS.MATH.CONTENT.3.OA.C.7",
    standardIds: ["PYP-NUM-008", "PYP-NUM-009"],
    title: "Multiplication and Division",
    subtitle: "Mixed Facts",
    directions: "Watch the sign. Multiply or divide.",
    keywords: [
      "multiplication and division",
      "mixed multiplication and division",
      "multiply and divide",
    ],
    grades: [3, 5],
    make(level, r) {
      const hi = byLevel(level, 6, 10, 12);
      return { a: int(r, 2, hi), b: int(r, 2, hi), op: r() < 0.5 ? "×" : "÷" };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      if (p.op === "×")
        return {
          prompt: `${a} × ${b} = ${blank}`,
          answer: fmt(a * b),
          worked: `${a} × ${b} = ${a * b}.`,
        };
      return {
        prompt: `${a * b} ÷ ${a} = ${blank}`,
        answer: fmt(b),
        worked: `${a} × ${b} = ${a * b}, so ${a * b} ÷ ${a} = ${b}.`,
      };
    },
  },
  {
    ...base,
    id: "mixed-three-ops",
    name: "Mixed Addition, Subtraction and Multiplication",
    standard: "CCSS.MATH.CONTENT.3.OA.C.7",
    standardIds: ["PYP-NUM-010"],
    title: "Three Operations",
    subtitle: "Add, Subtract and Multiply",
    directions: "Watch the sign. Add, subtract or multiply.",
    keywords: [
      "add subtract and multiply",
      "addition subtraction and multiplication",
      "three operations",
    ],
    grades: [3, 5],
    make(level, r) {
      const op = pickOf(["+", "−", "×"], r);
      const hi = op === "×" ? byLevel(level, 6, 10, 12) : byLevel(level, 20, 100, 1000);
      let a = int(r, 2, hi);
      let b = int(r, 2, hi);
      if (op === "−" && b > a) [a, b] = [b, a];
      return { a, b, op };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      const v = p.op === "+" ? a + b : p.op === "−" ? a - b : a * b;
      return {
        prompt: `${fmt(a)} ${p.op} ${fmt(b)} = ${blank}`,
        answer: fmt(v),
        worked: `${fmt(a)} ${p.op} ${fmt(b)} = ${fmt(v)}.`,
      };
    },
  },
  {
    ...base,
    id: "mixed-four-ops",
    name: "All Four Operations",
    standard: "CCSS.MATH.CONTENT.4.OA.A.3",
    standardIds: ["PYP-NUM-010"],
    title: "All Operations",
    subtitle: "Add, Subtract, Multiply and Divide",
    directions: "Watch the sign. Use the correct operation.",
    keywords: [
      "all four operations",
      "four operations",
      "all operations whole",
      "mixed operations",
    ],
    grades: [3, 6],
    make(level, r) {
      const op = pickOf(["+", "−", "×", "÷"], r);
      const small = byLevel(level, 6, 10, 12);
      const big = byLevel(level, 50, 500, 5000);
      if (op === "×" || op === "÷") return { a: int(r, 2, small), b: int(r, 2, small), op };
      let a = int(r, 2, big);
      let b = int(r, 2, big);
      if (op === "−" && b > a) [a, b] = [b, a];
      return { a, b, op };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      if (p.op === "÷")
        return {
          prompt: `${a * b} ÷ ${a} = ${blank}`,
          answer: fmt(b),
          worked: `${a} × ${b} = ${a * b}.`,
        };
      const v = p.op === "+" ? a + b : p.op === "−" ? a - b : a * b;
      return {
        prompt: `${fmt(a)} ${p.op} ${fmt(b)} = ${blank}`,
        answer: fmt(v),
        worked: `${fmt(a)} ${p.op} ${fmt(b)} = ${fmt(v)}.`,
      };
    },
  },
  {
    ...base,
    id: "fact-families",
    name: "Fact Families",
    standard: "CCSS.MATH.CONTENT.1.OA.B.4",
    standardIds: ["PYP-NUM-003"],
    title: "Fact Families",
    subtitle: "Related Facts",
    directions: "Use the first fact to complete the related fact.",
    keywords: ["fact family", "fact families", "related facts", "inverse operations"],
    grades: [1, 4],
    make(level, r) {
      const mult = level !== "Easy" && r() < 0.6;
      const hi = mult ? byLevel(level, 6, 10, 12) : byLevel(level, 10, 20, 50);
      return { a: int(r, 2, hi), b: int(r, 2, hi), mult: mult ? 1 : 0, flip: r() < 0.5 ? 1 : 0 };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      const flip = N(p, "flip") === 1;
      if (N(p, "mult") === 1) {
        const prod = a * b;
        const [x, y] = flip ? [b, a] : [a, b];
        return {
          prompt: `${a} × ${b} = ${prod}, so ${prod} ÷ ${x} = ${blank}`,
          answer: fmt(y),
          worked: `Division undoes multiplication: ${prod} ÷ ${x} = ${y}.`,
        };
      }
      const sum = a + b;
      const [x, y] = flip ? [b, a] : [a, b];
      return {
        prompt: `${a} + ${b} = ${sum}, so ${sum} − ${x} = ${blank}`,
        answer: fmt(y),
        worked: `Subtraction undoes addition: ${sum} − ${x} = ${y}.`,
      };
    },
  },
  {
    ...base,
    id: "pow10-whole",
    name: "Multiply and Divide by Powers of Ten",
    standard: "CCSS.MATH.CONTENT.5.NBT.A.2",
    standardIds: ["PYP-NUM-004"],
    title: "Powers of Ten",
    subtitle: "Whole Numbers × and ÷ 10, 100, 1000",
    directions: "Multiply or divide by the power of ten.",
    keywords: [
      "powers of ten",
      "multiply by 10",
      "times 100",
      "divide by 10",
      "by 10, 100",
      "powers of 10",
    ],
    grades: [4, 6],
    make(level, r) {
      const k = int(r, 1, byLevel(level, 1, 2, 3));
      const n = int(r, 2, byLevel(level, 99, 999, 9999));
      return { n, k, op: r() < 0.5 ? "×" : "÷" };
    },
    render(p) {
      const n = N(p, "n");
      const t = 10 ** N(p, "k");
      if (p.op === "×")
        return {
          prompt: `${fmt(n)} × ${fmt(t)} = ${blank}`,
          answer: fmt(n * t),
          worked: `Shift each digit ${p.k} place(s) left: ${fmt(n * t)}.`,
        };
      return {
        prompt: `${fmt(n * t)} ÷ ${fmt(t)} = ${blank}`,
        answer: fmt(n),
        worked: `Shift each digit ${p.k} place(s) right: ${fmt(n)}.`,
      };
    },
  },
  {
    ...base,
    id: "pow10-decimal",
    name: "Decimals × and ÷ Powers of Ten",
    standard: "CCSS.MATH.CONTENT.5.NBT.A.2",
    standardIds: ["PYP-NUM-004", "PYP-FRAC-006"],
    title: "Powers of Ten with Decimals",
    subtitle: "Moving the Decimal Point",
    directions: "Multiply or divide. Move the decimal point the right number of places.",
    keywords: [
      "decimals by powers of ten",
      "decimal point shift",
      "decimals times 10",
      "decimals by 10",
    ],
    grades: [5, 6],
    make(level, r) {
      const places = byLevel(level, 1, 2, 3);
      const n = int(r, 11, byLevel(level, 99, 999, 9999)) / 10 ** places;
      return { n, k: int(r, 1, byLevel(level, 1, 2, 3)), op: r() < 0.5 ? "×" : "÷" };
    },
    render(p) {
      const n = N(p, "n");
      const t = 10 ** N(p, "k");
      const v = p.op === "×" ? n * t : n / t;
      const out = fmt(Number(v.toFixed(8)));
      return {
        prompt: `${fmt(n)} ${p.op} ${fmt(t)} = ${blank}`,
        answer: out,
        worked: `Move the decimal point ${p.k} place(s) ${p.op === "×" ? "right" : "left"}: ${out}.`,
      };
    },
  },
  {
    ...base,
    id: "pow10-exponent",
    name: "Powers of Ten as Exponents",
    standard: "CCSS.MATH.CONTENT.5.NBT.A.2",
    standardIds: ["MYP-NUM-006"],
    title: "Powers of Ten",
    subtitle: "Exponent Form",
    directions: "Write the number as a power of ten, or the power of ten as a number.",
    keywords: [
      "power of ten exponent",
      "10 to the power",
      "exponent form of 10",
      "powers of ten as exponents",
    ],
    grades: [5, 7],
    make(level, r) {
      return {
        k: int(r, 1, byLevel(level, 4, 6, 9)),
        m: int(r, 1, 9),
        dir: pickOf(["to-exp", "to-num", "sci"], r),
      };
    },
    render(p) {
      const k = N(p, "k");
      const m = N(p, "m") || 1;
      const n = fmt(10 ** k);
      if (p.dir === "to-exp")
        return {
          prompt: `Write ${n} as a power of ten.`,
          answer: `10^${k}`,
          worked: `${n} has ${k} zeros, so it is 10^${k}.`,
        };
      if (p.dir === "sci")
        return {
          prompt: `${m} × 10^${k} = ${blank}`,
          answer: fmt(m * 10 ** k),
          worked: `10^${k} = ${n}; ${m} × ${n} = ${fmt(m * 10 ** k)}.`,
        };
      return {
        prompt: `Write 10^${k} as a whole number.`,
        answer: n,
        worked: `10^${k} is 1 followed by ${k} zeros: ${n}.`,
      };
    },
  },
  {
    ...base,
    id: "whole-word",
    name: "Whole-Number Word Problems",
    standard: "CCSS.MATH.CONTENT.4.OA.A.3",
    standardIds: ["PYP-NUM-010"],
    title: "Word Problems",
    subtitle: "Whole Numbers, All Operations",
    directions: "Read each problem. Decide which operation to use, then solve.",
    keywords: [
      "whole number word problems",
      "arithmetic word problems",
      "story problems whole",
      "word problems with whole numbers",
    ],
    grades: [2, 5],
    make(level, r) {
      const op = pickOf(["+", "−", "×", "÷"], r);
      const ctx = int(r, 0, 3);
      if (op === "×" || op === "÷") {
        const hi = byLevel(level, 6, 10, 15);
        return { op, a: int(r, 2, hi), b: int(r, 2, hi), ctx };
      }
      const hi = byLevel(level, 50, 500, 5000);
      let a = int(r, 10, hi);
      let b = int(r, 5, hi);
      if (op === "−" && b > a) [a, b] = [b, a];
      return { op, a, b, ctx };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      const ctx = N(p, "ctx");
      const things = ["stickers", "books", "apples", "marbles"][ctx] ?? "stickers";
      const who = ["Maya", "Leo", "Priya", "Sam"][ctx] ?? "Maya";
      if (p.op === "+")
        return {
          prompt: `${who} has ${fmt(a)} ${things}. A friend gives ${who} ${fmt(b)} more. How many ${things} does ${who} have now?`,
          answer: `${fmt(a + b)} ${things}`,
          worked: `${fmt(a)} + ${fmt(b)} = ${fmt(a + b)}.`,
        };
      if (p.op === "−")
        return {
          prompt: `${who} has ${fmt(a)} ${things} and gives away ${fmt(b)}. How many ${things} are left?`,
          answer: `${fmt(a - b)} ${things}`,
          worked: `${fmt(a)} − ${fmt(b)} = ${fmt(a - b)}.`,
        };
      if (p.op === "×")
        return {
          prompt: `${who} packs ${a} boxes with ${b} ${things} in each box. How many ${things} is that in all?`,
          answer: `${fmt(a * b)} ${things}`,
          worked: `${a} × ${b} = ${a * b}.`,
        };
      return {
        prompt: `${who} shares ${a * b} ${things} equally among ${a} friends. How many ${things} does each friend get?`,
        answer: `${fmt(b)} ${things}`,
        worked: `${a * b} ÷ ${a} = ${b}.`,
      };
    },
  },
  {
    ...base,
    strand: "money",
    strandLabel: "Money",
    id: "money-add-sub",
    name: "Adding and Subtracting Money",
    standard: "CCSS.MATH.CONTENT.4.MD.A.2",
    standardIds: ["PYP-MEAS-006"],
    title: "Money",
    subtitle: "Adding and Subtracting Amounts",
    directions: "Add or subtract the money amounts. Keep the decimal points lined up.",
    keywords: [
      "adding money",
      "subtracting money",
      "money addition",
      "add money",
      "money amounts",
      "money",
    ],
    grades: [2, 5],
    make(level, r) {
      const hi = byLevel(level, 500, 2000, 20000);
      let a = int(r, 25, hi);
      let b = int(r, 25, hi);
      const op = r() < 0.5 ? "+" : "−";
      if (op === "−" && b > a) [a, b] = [b, a];
      return { a, b, op };
    },
    render(p) {
      const a = N(p, "a") / 100;
      const b = N(p, "b") / 100;
      const v = p.op === "+" ? N(p, "a") + N(p, "b") : N(p, "a") - N(p, "b");
      return {
        prompt: `${money(a)} ${p.op} ${money(b)} = ${blank}`,
        answer: money(v / 100),
        worked: `${money(a)} ${p.op} ${money(b)} = ${money(v / 100)}.`,
      };
    },
  },
  {
    ...base,
    strand: "money",
    strandLabel: "Money",
    id: "money-mult-div",
    name: "Multiplying and Dividing Money",
    standard: "CCSS.MATH.CONTENT.5.NBT.B.7",
    standardIds: ["PYP-MEAS-006"],
    title: "Money",
    subtitle: "Multiplying and Dividing Amounts",
    directions: "Multiply or divide the money amount.",
    keywords: [
      "multiplying money",
      "dividing money",
      "money multiplication",
      "money division",
      "money",
    ],
    grades: [4, 6],
    make(level, r) {
      const cents = int(r, 25, byLevel(level, 500, 2000, 9999));
      return { c: cents, k: int(r, 2, byLevel(level, 5, 9, 12)), op: r() < 0.5 ? "×" : "÷" };
    },
    render(p) {
      const c = N(p, "c");
      const k = N(p, "k");
      if (p.op === "×")
        return {
          prompt: `${money(c / 100)} × ${k} = ${blank}`,
          answer: money((c * k) / 100),
          worked: `${c}¢ × ${k} = ${c * k}¢ = ${money((c * k) / 100)}.`,
        };
      return {
        prompt: `${money((c * k) / 100)} ÷ ${k} = ${blank}`,
        answer: money(c / 100),
        worked: `${c * k}¢ ÷ ${k} = ${c}¢ = ${money(c / 100)}.`,
      };
    },
  },
  {
    ...base,
    strand: "money",
    strandLabel: "Money",
    id: "making-change",
    name: "Making Change",
    standard: "CCSS.MATH.CONTENT.2.MD.C.8",
    standardIds: ["PYP-MEAS-006"],
    title: "Making Change",
    subtitle: "How Much Change?",
    directions: "Find the change from each payment.",
    keywords: ["making change", "make change", "change from", "how much change"],
    grades: [2, 5],
    make(level, r) {
      const paid = pickOf(byLevel(level, [100, 500], [500, 1000, 2000], [2000, 5000, 10000]), r);
      const cost = int(r, Math.round(paid * 0.2), paid - 1);
      return { paid, cost };
    },
    render(p) {
      const paid = N(p, "paid");
      const cost = N(p, "cost");
      return {
        prompt: `An item costs ${money(cost / 100)}. You pay with ${money(paid / 100)}. How much change do you get?`,
        answer: money((paid - cost) / 100),
        worked: `${money(paid / 100)} − ${money(cost / 100)} = ${money((paid - cost) / 100)}.`,
      };
    },
  },
  {
    ...base,
    strand: "money",
    strandLabel: "Money",
    id: "round-money",
    name: "Rounding Money",
    standard: "CCSS.MATH.CONTENT.5.NBT.A.4",
    standardIds: ["PYP-NUM-005"],
    title: "Rounding Money",
    subtitle: "Nearest Dollar and Ten Cents",
    directions: "Round each amount as asked.",
    keywords: ["rounding money", "round money", "nearest dollar", "nearest ten cents"],
    grades: [3, 5],
    make(level, r) {
      const cents = int(r, 101, byLevel(level, 999, 9999, 99999));
      const to = level === "Easy" ? "dollar" : pickOf(["dollar", "ten cents"], r);
      return { c: cents % 10 === 5 ? cents + 1 : cents, to };
    },
    render(p) {
      const c = N(p, "c");
      const step = p.to === "dollar" ? 100 : 10;
      const v = Math.round(c / step) * step;
      return {
        prompt: `Round ${money(c / 100)} to the nearest ${p.to}.`,
        answer: money(v / 100),
        worked: `${money(c / 100)} is closest to ${money(v / 100)}.`,
      };
    },
  },
];
