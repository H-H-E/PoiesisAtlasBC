import type { Params, TopicDef } from "./types";
import {
  byLevel,
  dec,
  factorsOf,
  fmt,
  gcd,
  int,
  isPrime,
  lcm,
  pickOf,
  primeFactors,
  roman,
  words,
} from "./util";

const N = (p: Params, k: string) => Number(p[k]);
const blank = "______";
const base = { strand: "number-sense" as const, strandLabel: "Number Sense" };
const PLACE = ["ones", "tens", "hundreds", "thousands", "ten thousands", "hundred thousands"];
const DPLACE = ["tenths", "hundredths", "thousandths"];

/** A number whose digits are all distinct and non-zero (keeps place questions unambiguous). */
function distinctDigits(r: () => number, len: number): number {
  const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  let out = 0;
  for (let i = 0; i < len; i++) {
    const d = pool.splice(Math.floor(r() * pool.length) % pool.length, 1)[0];
    out = out * 10 + d;
  }
  return out;
}

function expandedParts(n: number): string[] {
  const s = String(n);
  return s
    .split("")
    .map((d, i) => Number(d) * 10 ** (s.length - 1 - i))
    .filter((v) => v > 0)
    .map(fmt);
}

function expandedDecimal(n: number, places: number): string[] {
  const whole = Math.floor(n);
  const parts = whole > 0 ? expandedParts(whole) : [];
  const frac = Math.round((n - whole) * 10 ** places);
  const fs = String(frac).padStart(places, "0");
  fs.split("").forEach((d, i) => {
    if (d !== "0") parts.push(dec(Number(d) / 10 ** (i + 1)));
  });
  return parts;
}

export const numberSenseTopics: TopicDef[] = [
  {
    ...base,
    id: "round-whole",
    name: "Rounding Whole Numbers",
    standard: "CCSS.MATH.CONTENT.3.NBT.A.1",
    standardIds: ["PYP-NUM-005"],
    title: "Rounding",
    subtitle: "Nearest Ten, Hundred and Thousand",
    directions: "Round each number to the place given.",
    keywords: [
      "rounding",
      "round to the nearest",
      "round whole numbers",
      "nearest ten",
      "nearest hundred",
      "nearest thousand",
    ],
    grades: [3, 5],
    make(level, r) {
      const place = byLevel(level, 1, int(r, 1, 2), int(r, 2, 3));
      let n = int(r, 10 ** place + 1, byLevel(level, 999, 9999, 99999));
      // Avoid exact ties at the halfway digit.
      if (Math.floor(n / 10 ** (place - 1)) % 10 === 5) n += 10 ** (place - 1);
      return { n, place };
    },
    render(p) {
      const n = N(p, "n");
      const step = 10 ** N(p, "place");
      const v = Math.round(n / step) * step;
      const name = ["", "ten", "hundred", "thousand"][N(p, "place")];
      return {
        prompt: `Round ${fmt(n)} to the nearest ${name}.`,
        answer: fmt(v),
        worked: `Look at the digit to the right of the ${name}s place: ${fmt(n)} rounds to ${fmt(v)}.`,
      };
    },
  },
  {
    ...base,
    strand: "decimals",
    strandLabel: "Decimals",
    id: "round-decimal",
    name: "Rounding Decimals",
    standard: "CCSS.MATH.CONTENT.5.NBT.A.4",
    standardIds: ["PYP-NUM-005", "PYP-FRAC-006"],
    title: "Rounding Decimals",
    subtitle: "Tenths, Hundredths and Thousandths",
    directions: "Round each decimal to the place given.",
    keywords: [
      "rounding decimals",
      "round decimals",
      "nearest tenth",
      "nearest hundredth",
      "round to one decimal",
    ],
    grades: [5, 6],
    make(level, r) {
      const to = byLevel(level, 1, int(r, 1, 2), int(r, 2, 3));
      const places = to + 1;
      let raw = int(r, 10 ** places + 1, 10 ** (places + 2) - 1);
      if (raw % 10 === 5) raw += 1;
      if (raw % 10 === 0) raw += 3;
      return { raw, places, to };
    },
    render(p) {
      const n = N(p, "raw") / 10 ** N(p, "places");
      const to = N(p, "to");
      const v = Math.round(N(p, "raw") / 10) / 10 ** to;
      const out = v.toFixed(to);
      return {
        prompt: `Round ${dec(n)} to the nearest ${DPLACE[to - 1].slice(0, -1)}.`,
        answer: out,
        worked: `Look one place to the right: ${dec(n)} rounds to ${out}.`,
      };
    },
  },
  {
    ...base,
    id: "expanded-whole",
    name: "Expanded Form",
    standard: "CCSS.MATH.CONTENT.2.NBT.A.3",
    standardIds: ["PYP-NUM-004"],
    title: "Expanded Form",
    subtitle: "Whole Numbers",
    directions: "Write each number in expanded form.",
    keywords: ["expanded form", "expanded notation", "write in expanded"],
    grades: [2, 4],
    make(level, r) {
      return { n: int(r, byLevel(level, 11, 101, 1001), byLevel(level, 999, 9999, 999999)) };
    },
    render(p) {
      const parts = expandedParts(N(p, "n"));
      return {
        prompt: `Write ${fmt(N(p, "n"))} in expanded form.`,
        answer: parts.join(" + "),
        worked: `Split by place value: ${parts.join(" + ")}.`,
      };
    },
  },
  {
    ...base,
    strand: "decimals",
    strandLabel: "Decimals",
    id: "expanded-decimal",
    name: "Decimals in Expanded Form",
    standard: "CCSS.MATH.CONTENT.5.NBT.A.3.A",
    standardIds: ["PYP-NUM-004", "PYP-FRAC-006"],
    title: "Expanded Form",
    subtitle: "Decimals",
    directions: "Write each decimal in expanded form.",
    keywords: ["decimals in expanded form", "expanded form decimal", "decimal expanded"],
    grades: [4, 6],
    make(level, r) {
      const places = byLevel(level, 1, 2, 3);
      return { raw: int(r, 10 ** places + 1, 10 ** (places + 2) - 1), places };
    },
    render(p) {
      const n = N(p, "raw") / 10 ** N(p, "places");
      const parts = expandedDecimal(n, N(p, "places"));
      return {
        prompt: `Write ${dec(n)} in expanded form.`,
        answer: parts.join(" + "),
        worked: `Split by place value: ${parts.join(" + ")}.`,
      };
    },
  },
  {
    ...base,
    id: "standard-form",
    name: "Standard Form from Expanded Form",
    standard: "CCSS.MATH.CONTENT.2.NBT.A.3",
    standardIds: ["PYP-NUM-004"],
    title: "Standard Form",
    subtitle: "From Expanded Form",
    directions: "Write each number in standard form.",
    keywords: ["standard form", "from expanded form", "write in standard form"],
    grades: [2, 4],
    make(level, r) {
      return { n: int(r, byLevel(level, 11, 101, 1001), byLevel(level, 999, 9999, 999999)) };
    },
    render(p) {
      const n = N(p, "n");
      return {
        prompt: `${expandedParts(n).join(" + ")} = ${blank}`,
        answer: fmt(n),
        worked: `Combine the place values: ${fmt(n)}.`,
      };
    },
  },
  {
    ...base,
    id: "place-value",
    name: "Place Value",
    standard: "CCSS.MATH.CONTENT.4.NBT.A.1",
    standardIds: ["PYP-NUM-004"],
    title: "Place Value",
    subtitle: "Value of a Digit",
    directions: "Find the value of the named digit.",
    keywords: ["place value", "value of the digit", "value of a digit", "what place"],
    grades: [2, 5],
    make(level, r) {
      const len = byLevel(level, int(r, 2, 3), int(r, 4, 5), 6);
      return { n: distinctDigits(r, len), pos: int(r, 0, len - 1) };
    },
    render(p) {
      const s = String(N(p, "n"));
      const pos = N(p, "pos");
      const d = Number(s[pos]);
      const placeIdx = s.length - 1 - pos;
      const v = d * 10 ** placeIdx;
      return {
        prompt: `What is the value of the digit ${d} in ${fmt(N(p, "n"))}?`,
        answer: fmt(v),
        worked: `${d} is in the ${PLACE[placeIdx]} place, so its value is ${fmt(v)}.`,
      };
    },
  },
  {
    ...base,
    strand: "decimals",
    strandLabel: "Decimals",
    id: "place-value-decimal",
    name: "Decimal Place Value",
    standard: "CCSS.MATH.CONTENT.5.NBT.A.1",
    standardIds: ["PYP-NUM-004", "PYP-FRAC-006"],
    title: "Decimal Place Value",
    subtitle: "Value of a Digit",
    directions: "Find the value of the named digit.",
    keywords: [
      "decimal place value",
      "tenths place",
      "hundredths place",
      "value of the digit decimal",
    ],
    grades: [4, 6],
    make(level, r) {
      const places = byLevel(level, 1, 2, 3);
      const whole = int(r, 1, 2);
      return {
        raw: distinctDigits(r, whole + places),
        places,
        pos: int(r, whole, whole + places - 1),
      };
    },
    render(p) {
      const places = N(p, "places");
      const s = String(N(p, "raw"));
      const pos = N(p, "pos");
      const d = Number(s[pos]);
      const k = pos - (s.length - places) + 1;
      const n = N(p, "raw") / 10 ** places;
      const v = dec(d / 10 ** k);
      return {
        prompt: `What is the value of the digit ${d} in ${dec(n)}?`,
        answer: v,
        worked: `${d} is in the ${DPLACE[k - 1]} place, so its value is ${v}.`,
      };
    },
  },
  {
    ...base,
    id: "number-words",
    name: "Numbers in Words",
    standard: "CCSS.MATH.CONTENT.4.NBT.A.2",
    standardIds: ["PYP-NUM-004"],
    title: "Numbers in Words",
    subtitle: "Reading and Writing Numbers",
    directions: "Write each number in words, or in digits.",
    keywords: [
      "numbers in words",
      "number words",
      "write in words",
      "word form",
      "reading and writing numbers",
    ],
    grades: [1, 4],
    make(level, r) {
      return {
        n: int(r, 1, byLevel(level, 100, 9999, 999999)),
        dir: r() < 0.5 ? "to-words" : "to-digits",
      };
    },
    render(p) {
      const n = N(p, "n");
      if (p.dir === "to-words")
        return {
          prompt: `Write ${fmt(n)} in words.`,
          answer: words(n),
          worked: `${fmt(n)} is read "${words(n)}".`,
        };
      return {
        prompt: `Write "${words(n)}" in digits.`,
        answer: fmt(n),
        worked: `"${words(n)}" is ${fmt(n)}.`,
      };
    },
  },
  {
    ...base,
    strand: "patterns",
    strandLabel: "Patterns",
    id: "skip-count",
    name: "Skip Counting",
    standard: "CCSS.MATH.CONTENT.2.NBT.A.2",
    standardIds: ["PYP-PAT-001"],
    title: "Skip Counting",
    subtitle: "Missing Numbers",
    directions: "Find the missing number in each count.",
    keywords: ["skip counting", "skip count", "count by", "missing numbers", "counting by 2"],
    grades: [1, 3],
    make(level, r) {
      const step = pickOf(byLevel(level, [2, 5, 10], [3, 4, 25, 100], [6, 7, 8, 9, 50]), r);
      return { start: step * int(r, 0, 10), step, gap: int(r, 1, 4) };
    },
    render(p) {
      const s = N(p, "start");
      const step = N(p, "step");
      const gap = N(p, "gap");
      const seq = Array.from({ length: 5 }, (_, i) => s + i * step);
      const shown = seq.map((v, i) => (i === gap ? blank : fmt(v)));
      return {
        prompt: `${shown.join(", ")}`,
        answer: fmt(seq[gap]),
        worked: `Counting by ${step}s: the missing number is ${fmt(seq[gap])}.`,
      };
    },
  },
  {
    ...base,
    strand: "patterns",
    strandLabel: "Patterns",
    id: "number-patterns",
    name: "Number Patterns",
    standard: "CCSS.MATH.CONTENT.4.OA.C.5",
    standardIds: ["PYP-PAT-001"],
    title: "Number Patterns",
    subtitle: "Find the Next Term",
    directions: "Find the rule, then write the next number in the pattern.",
    keywords: ["number patterns", "number pattern", "next term", "find the rule", "sequences"],
    grades: [3, 6],
    make(level, r) {
      const kind =
        level === "Hard" && r() < 0.5 ? "mult" : r() < 0.3 && level !== "Easy" ? "sub" : "add";
      if (kind === "mult") return { kind, start: int(r, 1, 5), step: int(r, 2, 3) };
      const step = int(r, 2, byLevel(level, 5, 12, 25));
      return { kind, start: kind === "sub" ? int(r, step * 6, step * 10) : int(r, 1, 20), step };
    },
    render(p) {
      const s = N(p, "start");
      const k = N(p, "step");
      const next = (v: number) => (p.kind === "mult" ? v * k : p.kind === "sub" ? v - k : v + k);
      const seq = [s];
      for (let i = 0; i < 4; i++) seq.push(next(seq[i]));
      const rule =
        p.kind === "mult" ? `multiply by ${k}` : p.kind === "sub" ? `subtract ${k}` : `add ${k}`;
      return {
        prompt: `${seq.slice(0, 4).map(fmt).join(", ")}, ${blank}`,
        answer: fmt(seq[4]),
        worked: `The rule is ${rule}, so the next term is ${fmt(seq[4])}.`,
      };
    },
  },
  {
    ...base,
    id: "roman-numerals",
    name: "Roman Numerals",
    standard: "CCSS.MATH.CONTENT.4.NBT.A.2",
    standardIds: ["PYP-NUM-004"],
    title: "Roman Numerals",
    subtitle: "Converting Both Ways",
    directions: "Convert between Roman numerals and standard numbers.",
    keywords: ["roman numerals", "roman numeral"],
    grades: [3, 6],
    make(level, r) {
      return {
        n: int(r, 1, byLevel(level, 39, 399, 3999)),
        dir: r() < 0.5 ? "to-roman" : "to-number",
      };
    },
    render(p) {
      const n = N(p, "n");
      if (p.dir === "to-roman")
        return {
          prompt: `Write ${n} in Roman numerals.`,
          answer: roman(n),
          worked: `${n} = ${roman(n)}.`,
        };
      return {
        prompt: `Write ${roman(n)} as a number.`,
        answer: String(n),
        worked: `${roman(n)} = ${n}.`,
      };
    },
    distract(p) {
      const n = N(p, "n");
      const near = [n + 1, n > 1 ? n - 1 : n + 2, n + 10, n > 10 ? n - 10 : n + 5];
      return p.dir === "to-roman" ? near.map(roman) : near.map(String);
    },
  },
  {
    ...base,
    id: "roman-arith",
    name: "Roman Numeral Arithmetic",
    standard: "CCSS.MATH.CONTENT.4.NBT.A.2",
    standardIds: ["PYP-NUM-004"],
    title: "Roman Numerals",
    subtitle: "Adding and Subtracting",
    directions: "Add or subtract. Write each answer in Roman numerals.",
    keywords: ["roman numeral addition", "roman numeral arithmetic", "operations with roman"],
    grades: [4, 6],
    make(level, r) {
      const hi = byLevel(level, 20, 200, 1500);
      let a = int(r, 2, hi);
      let b = int(r, 1, hi);
      const op = r() < 0.5 ? "+" : "−";
      if (op === "−" && b >= a) [a, b] = [b + 1, a];
      return { a, b, op };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      const v = p.op === "+" ? a + b : a - b;
      return {
        prompt: `${roman(a)} ${p.op} ${roman(b)} = ${blank}`,
        answer: roman(v),
        worked: `${a} ${p.op} ${b} = ${v} = ${roman(v)}.`,
      };
    },
    distract(p) {
      const v = p.op === "+" ? N(p, "a") + N(p, "b") : N(p, "a") - N(p, "b");
      return [v + 1, v + 10, v > 1 ? v - 1 : v + 2].map(roman);
    },
  },
  {
    ...base,
    id: "number-bases",
    name: "Other Number Bases",
    standard: "CCSS.MATH.CONTENT.5.NBT.A.1",
    standardIds: ["PYP-NUM-004"],
    title: "Number Bases",
    subtitle: "Base 2, 5, 8 and 16",
    directions: "Convert each number between base ten and the base given.",
    keywords: [
      "binary",
      "base 2",
      "number bases",
      "other bases",
      "hexadecimal",
      "base five",
      "base 8",
    ],
    grades: [5, 9],
    make(level, r) {
      const b = pickOf(byLevel(level, [2, 5], [2, 5, 8], [2, 8, 16]), r);
      return {
        n: int(r, 2, byLevel(level, 31, 255, 4095)),
        b,
        dir: r() < 0.5 ? "to-base" : "to-ten",
      };
    },
    render(p) {
      const n = N(p, "n");
      const b = N(p, "b");
      const s = n.toString(b).toUpperCase();
      if (p.dir === "to-base")
        return {
          prompt: `Write ${n} (base ten) in base ${b}.`,
          answer: s,
          worked: `Repeatedly divide by ${b}: ${n} = ${s} in base ${b}.`,
        };
      return {
        prompt: `Write ${s} (base ${b}) in base ten.`,
        answer: String(n),
        worked: `Sum each digit × its power of ${b}: ${n}.`,
      };
    },
    distract(p) {
      const n = N(p, "n");
      const b = N(p, "b");
      const near = [n + 1, n - 1, n + b];
      return p.dir === "to-base" ? near.map((v) => v.toString(b).toUpperCase()) : near.map(String);
    },
  },
  {
    ...base,
    id: "exponents",
    name: "Exponents",
    standard: "CCSS.MATH.CONTENT.6.EE.A.1",
    standardIds: ["MYP-NUM-006"],
    title: "Exponents",
    subtitle: "Evaluate Powers",
    directions: "Evaluate each power.",
    keywords: [
      "exponents",
      "evaluate powers",
      "squared and cubed",
      "powers of numbers",
      "exponent",
    ],
    grades: [5, 8],
    make(level, r) {
      const e = byLevel(level, int(r, 2, 3), int(r, 2, 4), int(r, 3, 6));
      const b = int(r, 2, byLevel(level, 10, 6, 5));
      return { b, e };
    },
    render(p) {
      const v = N(p, "b") ** N(p, "e");
      return {
        prompt: `${p.b}^${p.e} = ${blank}`,
        answer: fmt(v),
        worked: `${Array(N(p, "e")).fill(p.b).join(" × ")} = ${fmt(v)}.`,
      };
    },
  },
  {
    ...base,
    id: "roots",
    name: "Square and Cube Roots",
    standard: "CCSS.MATH.CONTENT.8.EE.A.2",
    standardIds: ["MYP-NUM-006"],
    title: "Roots",
    subtitle: "Perfect Squares and Cubes",
    directions: "Find each root.",
    keywords: ["square roots", "square root", "cube roots", "cube root", "perfect squares"],
    grades: [6, 8],
    make(level, r) {
      const cube = level !== "Easy" && r() < (level === "Hard" ? 0.6 : 0.3);
      return { root: int(r, 2, cube ? 10 : byLevel(level, 12, 15, 25)), cube: cube ? 1 : 0 };
    },
    render(p) {
      const k = N(p, "root");
      const cube = N(p, "cube") === 1;
      const n = cube ? k ** 3 : k ** 2;
      return {
        prompt: `What is the ${cube ? "cube" : "square"} root of ${fmt(n)}?`,
        answer: String(k),
        worked: `${cube ? `${k} × ${k} × ${k}` : `${k} × ${k}`} = ${fmt(n)}.`,
      };
    },
  },
  {
    ...base,
    id: "factors",
    name: "Factors",
    standard: "CCSS.MATH.CONTENT.4.OA.B.4",
    standardIds: ["PYP-NUM-011"],
    title: "Factors",
    subtitle: "List All Factors",
    directions: "List every factor of each number, smallest to largest.",
    keywords: ["factors of", "list the factors", "factor pairs", "all factors"],
    grades: [4, 6],
    make(level, r) {
      return { n: int(r, byLevel(level, 6, 20, 50), byLevel(level, 30, 72, 150)) };
    },
    render(p) {
      const f = factorsOf(N(p, "n"));
      return {
        prompt: `List all the factors of ${p.n}.`,
        answer: f.join(", "),
        worked: `Test each number up to √${p.n} for factor pairs: ${f.join(", ")}.`,
      };
    },
  },
  {
    ...base,
    id: "prime-composite",
    name: "Prime or Composite",
    standard: "CCSS.MATH.CONTENT.4.OA.B.4",
    standardIds: ["PYP-NUM-011"],
    title: "Prime and Composite",
    subtitle: "Classify Each Number",
    directions: "Write prime or composite for each number.",
    keywords: ["prime or composite", "prime numbers", "composite numbers", "prime number"],
    grades: [4, 6],
    make(level, r) {
      return { n: int(r, 2, byLevel(level, 30, 100, 200)) };
    },
    render(p) {
      const n = N(p, "n");
      const prime = isPrime(n);
      const f = factorsOf(n);
      return {
        prompt: `Is ${n} prime or composite?`,
        answer: prime ? "prime" : "composite",
        worked: prime
          ? `${n} has only two factors: 1 and ${n}.`
          : `${n} has factors ${f.join(", ")}.`,
      };
    },
    distract: () => ["prime", "composite", "neither", "both"],
  },
  {
    ...base,
    id: "prime-factorization",
    name: "Prime Factorization",
    standard: "CCSS.MATH.CONTENT.6.NS.B.4",
    standardIds: ["PYP-NUM-011"],
    title: "Prime Factorization",
    subtitle: "Factor Trees",
    directions: "Write each number as a product of primes, smallest first.",
    keywords: ["prime factorization", "prime factorisation", "factor tree", "product of primes"],
    grades: [5, 7],
    make(level, r) {
      let n = int(r, byLevel(level, 12, 40, 100), byLevel(level, 50, 200, 1000));
      while (isPrime(n)) n += 1;
      return { n };
    },
    render(p) {
      const f = primeFactors(N(p, "n"));
      return {
        prompt: `${fmt(N(p, "n"))} = ${blank}`,
        answer: f.join(" × "),
        worked: `Divide by primes in order: ${f.join(" × ")}.`,
      };
    },
  },
  {
    ...base,
    id: "gcf",
    name: "Greatest Common Factor",
    standard: "CCSS.MATH.CONTENT.6.NS.B.4",
    standardIds: ["PYP-NUM-011"],
    title: "Greatest Common Factor",
    subtitle: "GCF",
    directions: "Find the greatest common factor of each pair.",
    keywords: [
      "greatest common factor",
      "gcf",
      "highest common factor",
      "hcf",
      "greatest common divisor",
    ],
    grades: [5, 7],
    make(level, r) {
      const g = int(r, 2, byLevel(level, 6, 12, 25));
      let a = int(r, 1, byLevel(level, 6, 9, 12));
      let b = int(r, 1, byLevel(level, 6, 9, 12));
      while (gcd(a, b) !== 1 || a === b) b = b + 1;
      if (a > b) [a, b] = [b, a];
      return { x: g * a, y: g * b };
    },
    render(p) {
      const v = gcd(N(p, "x"), N(p, "y"));
      return {
        prompt: `GCF of ${p.x} and ${p.y} = ${blank}`,
        answer: String(v),
        worked: `The largest number dividing both ${p.x} and ${p.y} is ${v}.`,
      };
    },
  },
  {
    ...base,
    id: "lcm",
    name: "Least Common Multiple",
    standard: "CCSS.MATH.CONTENT.6.NS.B.4",
    standardIds: ["PYP-NUM-011"],
    title: "Least Common Multiple",
    subtitle: "LCM",
    directions: "Find the least common multiple of each pair.",
    keywords: ["least common multiple", "lcm", "lowest common multiple"],
    grades: [5, 7],
    make(level, r) {
      const hi = byLevel(level, 10, 15, 25);
      const x = int(r, 2, hi);
      let y = int(r, 2, hi);
      if (y === x) y += 1;
      return { x, y };
    },
    render(p) {
      const v = lcm(N(p, "x"), N(p, "y"));
      return {
        prompt: `LCM of ${p.x} and ${p.y} = ${blank}`,
        answer: String(v),
        worked: `The smallest number both ${p.x} and ${p.y} divide into is ${v}.`,
      };
    },
  },
  {
    ...base,
    id: "divisibility",
    name: "Divisibility Rules",
    standard: "CCSS.MATH.CONTENT.4.OA.B.4",
    standardIds: ["PYP-NUM-011"],
    title: "Divisibility Rules",
    subtitle: "Yes or No",
    directions: "Use the divisibility rules. Write yes or no.",
    keywords: ["divisibility rules", "divisibility", "divisible by"],
    grades: [4, 6],
    make(level, r) {
      const d = pickOf(byLevel(level, [2, 5, 10], [2, 3, 5, 9, 10], [3, 4, 6, 8, 9]), r);
      return { n: int(r, 100, byLevel(level, 999, 9999, 99999)), d };
    },
    render(p) {
      const n = N(p, "n");
      const d = N(p, "d");
      const yes = n % d === 0;
      return {
        prompt: `Is ${fmt(n)} divisible by ${d}?`,
        answer: yes ? "yes" : "no",
        worked: `${fmt(n)} ÷ ${d} = ${dec(n / d, 3)}, so ${yes ? "yes" : "no"}.`,
      };
    },
    distract: () => ["yes", "no", "only by 1", "cannot tell"],
  },
];
