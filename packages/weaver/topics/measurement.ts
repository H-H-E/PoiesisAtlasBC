import type { Params, TopicDef } from "./types";
import { byLevel, clock12, dec, duration, fmt, frac, hm, int, pickOf } from "./util";

const N = (p: Params, k: string) => Number(p[k]);
const blank = "______";
const M = { strand: "measurement" as const, strandLabel: "Measurement" };
const T = { strand: "time" as const, strandLabel: "Time" };
const S = { strand: "statistics" as const, strandLabel: "Statistics & Probability" };

const METRIC: { unit: string; to: string; f: number; kind: string }[] = [
  { unit: "km", to: "m", f: 1000, kind: "length" },
  { unit: "m", to: "cm", f: 100, kind: "length" },
  { unit: "cm", to: "mm", f: 10, kind: "length" },
  { unit: "kg", to: "g", f: 1000, kind: "mass" },
  { unit: "L", to: "mL", f: 1000, kind: "capacity" },
];
const CUSTOMARY: { unit: string; to: string; f: number }[] = [
  { unit: "ft", to: "in", f: 12 },
  { unit: "yd", to: "ft", f: 3 },
  { unit: "mi", to: "ft", f: 5280 },
  { unit: "lb", to: "oz", f: 16 },
  { unit: "gal", to: "qt", f: 4 },
  { unit: "qt", to: "pt", f: 2 },
  { unit: "c", to: "fl oz", f: 8 },
];
const CROSS: { unit: string; to: string; f: number }[] = [
  { unit: "in", to: "cm", f: 2.54 },
  { unit: "mi", to: "km", f: 1.609 },
  { unit: "kg", to: "lb", f: 2.205 },
  { unit: "L", to: "qt", f: 1.057 },
  { unit: "ft", to: "m", f: 0.305 },
];
const TIME_UNITS: { unit: string; to: string; f: number }[] = [
  { unit: "minutes", to: "seconds", f: 60 },
  { unit: "hours", to: "minutes", f: 60 },
  { unit: "days", to: "hours", f: 24 },
  { unit: "weeks", to: "days", f: 7 },
  { unit: "years", to: "months", f: 12 },
];

/** A data set of n integers with integer mean and a single mode. */
function dataSet(r: () => number, n: number, hi: number): number[] {
  const out = Array.from({ length: n }, () => int(r, 1, hi));
  // A guaranteed single mode: repeat the first value once.
  out[n - 1] = out[0];
  // Force the sum to a multiple of n by nudging a middle value.
  const sum = out.reduce((s, v) => s + v, 0);
  const fix = (n - (sum % n)) % n;
  out[1] += fix;
  if (out[1] === out[0]) out[1] += n;
  return out;
}

function stats(xs: number[]) {
  const sorted = [...xs].sort((a, b) => a - b);
  const n = sorted.length;
  const mean = xs.reduce((s, v) => s + v, 0) / n;
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const counts = new Map<number, number>();
  for (const v of xs) counts.set(v, (counts.get(v) ?? 0) + 1);
  const top = Math.max(...counts.values());
  const modes = [...counts.entries()]
    .filter(([, c]) => c === top)
    .map(([v]) => v)
    .sort((a, b) => a - b);
  return { mean, median, modes, range: sorted[n - 1] - sorted[0] };
}

export const measurementTopics: TopicDef[] = [
  {
    ...M,
    id: "metric-convert",
    name: "Metric Conversions",
    standard: "CCSS.MATH.CONTENT.5.MD.A.1",
    standardIds: ["PYP-MEAS-002"],
    title: "Metric Conversions",
    subtitle: "Length, Mass and Capacity",
    directions: "Convert each measurement.",
    keywords: [
      "metric conversions",
      "metric units",
      "convert metric",
      "km to m",
      "grams to kilograms",
      "metric conversion",
    ],
    grades: [4, 6],
    make(level, r) {
      const u = int(r, 0, METRIC.length - 1);
      const dir = level === "Easy" ? "down" : pickOf(["down", "up"], r);
      const v = level === "Hard" ? int(r, 11, 99) / 10 : int(r, 1, 20);
      return { u, dir, v };
    },
    render(p) {
      const c = METRIC[N(p, "u")];
      const v = N(p, "v");
      if (p.dir === "down")
        return {
          prompt: `${dec(v)} ${c.unit} = ${blank} ${c.to}`,
          answer: `${dec(v * c.f)} ${c.to}`,
          worked: `1 ${c.unit} = ${fmt(c.f)} ${c.to}; ${dec(v)} × ${fmt(c.f)} = ${dec(v * c.f)}.`,
        };
      return {
        prompt: `${dec(v * c.f)} ${c.to} = ${blank} ${c.unit}`,
        answer: `${dec(v)} ${c.unit}`,
        worked: `${dec(v * c.f)} ÷ ${fmt(c.f)} = ${dec(v)}.`,
      };
    },
  },
  {
    ...M,
    id: "customary-convert",
    name: "Customary Conversions",
    standard: "CCSS.MATH.CONTENT.4.MD.A.1",
    standardIds: ["PYP-MEAS-002"],
    title: "Customary Conversions",
    subtitle: "Feet, Pounds, Gallons and More",
    directions: "Convert each measurement.",
    keywords: [
      "customary units",
      "customary conversions",
      "feet to inches",
      "pounds to ounces",
      "gallons to quarts",
      "imperial units",
    ],
    grades: [4, 6],
    make(level, r) {
      const u = int(r, 0, CUSTOMARY.length - 1);
      return {
        u,
        dir: level === "Easy" ? "down" : pickOf(["down", "up"], r),
        v: int(r, 2, byLevel(level, 6, 12, 25)),
      };
    },
    render(p) {
      const c = CUSTOMARY[N(p, "u")];
      const v = N(p, "v");
      if (p.dir === "down")
        return {
          prompt: `${v} ${c.unit} = ${blank} ${c.to}`,
          answer: `${fmt(v * c.f)} ${c.to}`,
          worked: `1 ${c.unit} = ${fmt(c.f)} ${c.to}; ${v} × ${fmt(c.f)} = ${fmt(v * c.f)}.`,
        };
      return {
        prompt: `${fmt(v * c.f)} ${c.to} = ${blank} ${c.unit}`,
        answer: `${v} ${c.unit}`,
        worked: `${fmt(v * c.f)} ÷ ${fmt(c.f)} = ${v}.`,
      };
    },
  },
  {
    ...M,
    id: "cross-convert",
    name: "Metric and Customary Conversions",
    standard: "CCSS.MATH.CONTENT.6.RP.A.3.D",
    standardIds: ["PYP-MEAS-002", "MYP-NUM-004"],
    title: "Converting Between Systems",
    subtitle: "Metric and Customary",
    directions: "Convert each measurement. Round to the nearest tenth.",
    keywords: [
      "metric and customary",
      "between measurement systems",
      "inches to centimeters",
      "miles to kilometers",
      "convert between systems",
    ],
    grades: [6, 8],
    make(level, r) {
      return { u: int(r, 0, CROSS.length - 1), v: int(r, 2, byLevel(level, 10, 25, 100)) };
    },
    render(p) {
      const c = CROSS[N(p, "u")];
      const v = N(p, "v");
      const out = (Math.round(v * c.f * 10) / 10).toFixed(1);
      return {
        prompt: `${v} ${c.unit} ≈ ${blank} ${c.to} (1 ${c.unit} ≈ ${c.f} ${c.to})`,
        answer: `${out} ${c.to}`,
        worked: `${v} × ${c.f} = ${dec(v * c.f, 3)} ≈ ${out}.`,
      };
    },
  },
  {
    ...M,
    id: "temperature",
    name: "Temperature Conversion",
    standard: "CCSS.MATH.CONTENT.6.EE.A.2.C",
    standardIds: ["MYP-ALG-002"],
    title: "Temperature",
    subtitle: "Celsius and Fahrenheit",
    directions: "Convert each temperature. Use F = 9/5 × C + 32.",
    keywords: [
      "temperature conversion",
      "celsius to fahrenheit",
      "fahrenheit to celsius",
      "convert temperature",
      "temperature",
    ],
    grades: [5, 8],
    make(level, r) {
      const c = 5 * int(r, byLevel(level, 0, -4, -8), byLevel(level, 8, 16, 20));
      return { c, dir: level === "Easy" ? "c-f" : pickOf(["c-f", "f-c"], r) };
    },
    render(p) {
      const c = N(p, "c");
      const f = (c * 9) / 5 + 32;
      if (p.dir === "c-f")
        return {
          prompt: `${fmt(c)}°C = ${blank}°F`,
          answer: `${fmt(f)}°F`,
          worked: `9/5 × ${fmt(c)} + 32 = ${fmt(f)}.`,
        };
      return {
        prompt: `${fmt(f)}°F = ${blank}°C`,
        answer: `${fmt(c)}°C`,
        worked: `(${fmt(f)} − 32) × 5/9 = ${fmt(c)}.`,
      };
    },
  },
  {
    ...T,
    id: "time-convert",
    name: "Converting Time Units",
    standard: "CCSS.MATH.CONTENT.4.MD.A.1",
    standardIds: ["PYP-MEAS-004"],
    title: "Converting Time",
    subtitle: "Seconds to Years",
    directions: "Convert each amount of time.",
    keywords: [
      "converting time",
      "time units",
      "hours to minutes",
      "minutes to seconds",
      "convert time",
    ],
    grades: [3, 5],
    make(level, r) {
      return {
        u: int(r, 0, TIME_UNITS.length - 1),
        v: int(r, 2, byLevel(level, 5, 12, 30)),
        dir: level === "Easy" ? "down" : pickOf(["down", "up"], r),
      };
    },
    render(p) {
      const c = TIME_UNITS[N(p, "u")];
      const v = N(p, "v");
      if (p.dir === "down")
        return {
          prompt: `${v} ${c.unit} = ${blank} ${c.to}`,
          answer: `${fmt(v * c.f)} ${c.to}`,
          worked: `${v} × ${c.f} = ${fmt(v * c.f)}.`,
        };
      return {
        prompt: `${fmt(v * c.f)} ${c.to} = ${blank} ${c.unit}`,
        answer: `${v} ${c.unit}`,
        worked: `${fmt(v * c.f)} ÷ ${c.f} = ${v}.`,
      };
    },
  },
  {
    ...T,
    id: "time-add-sub",
    name: "Adding and Subtracting Time",
    standard: "CCSS.MATH.CONTENT.3.MD.A.1",
    standardIds: ["PYP-MEAS-004"],
    title: "Adding and Subtracting Time",
    subtitle: "Hours and Minutes",
    directions: "Add or subtract the times (hours:minutes).",
    keywords: ["adding time", "subtracting time", "add hours and minutes", "time addition"],
    grades: [3, 5],
    make(level, r) {
      const step = byLevel(level, 15, 5, 1);
      let a = step * int(r, 60 / step, (10 * 60) / step);
      let b = step * int(r, 1, (5 * 60) / step);
      const o = r() < 0.5 ? "+" : "−";
      if (o === "−" && b > a) [a, b] = [b, a];
      return { a, b, o };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      const v = p.o === "+" ? a + b : a - b;
      return {
        prompt: `${hm(a)} ${p.o} ${hm(b)} = ${blank}`,
        answer: hm(v),
        worked: `In minutes: ${a} ${p.o} ${b} = ${v} = ${hm(v)}.`,
      };
    },
  },
  {
    ...T,
    id: "elapsed-time",
    name: "Elapsed Time",
    standard: "CCSS.MATH.CONTENT.3.MD.A.1",
    standardIds: ["PYP-MEAS-004"],
    title: "Elapsed Time",
    subtitle: "How Long Did It Take?",
    directions: "Find how much time passed.",
    keywords: ["elapsed time", "how much time passed", "how long", "time interval"],
    grades: [3, 5],
    make(level, r) {
      const step = byLevel(level, 30, 5, 1);
      const start = step * int(r, (7 * 60) / step, (15 * 60) / step);
      const len =
        step * int(r, 1, byLevel(level, (3 * 60) / step, (5 * 60) / step, (9 * 60) / step));
      return { start, len };
    },
    render(p) {
      const s = N(p, "start");
      const l = N(p, "len");
      return {
        prompt: `From ${clock12(s)} to ${clock12(s + l)}, how much time passes?`,
        answer: duration(l),
        worked: `Count on from ${clock12(s)}: ${duration(l)}.`,
      };
    },
  },
  {
    ...S,
    id: "mean-median-mode",
    name: "Mean, Median, Mode and Range",
    standard: "CCSS.MATH.CONTENT.6.SP.B.5.C",
    standardIds: ["PYP-STAT-003", "MYP-STAT-002"],
    title: "Mean, Median, Mode and Range",
    subtitle: "Measures of Center and Spread",
    directions: "Find the measure asked for in each data set.",
    keywords: [
      "mean median mode",
      "mean, median",
      "measures of center",
      "find the mean",
      "average",
      "range of data",
    ],
    grades: [5, 8],
    make(level, r) {
      const n = byLevel(level, 5, 7, 9);
      const xs = dataSet(r, n, byLevel(level, 12, 30, 60));
      return { xs: xs.join(","), m: pickOf(["mean", "median", "mode", "range"], r) };
    },
    render(p) {
      const xs = String(p.xs).split(",").map(Number);
      const s = stats(xs);
      const list = xs.join(", ");
      const v =
        p.m === "mean"
          ? s.mean
          : p.m === "median"
            ? s.median
            : p.m === "mode"
              ? s.modes[0]
              : s.range;
      const how =
        p.m === "mean"
          ? `Sum ${xs.reduce((a, b) => a + b, 0)} ÷ ${xs.length}`
          : p.m === "median"
            ? "Middle of the sorted list"
            : p.m === "mode"
              ? "Most frequent value"
              : "Largest − smallest";
      return {
        prompt: `Find the ${p.m} of: ${list}`,
        answer: dec(v),
        worked: `${how} = ${dec(v)}.`,
      };
    },
  },
  {
    ...S,
    id: "probability-text",
    name: "Simple Probability",
    standard: "CCSS.MATH.CONTENT.7.SP.C.7.A",
    standardIds: ["MYP-PROB-001"],
    title: "Probability",
    subtitle: "Single Events",
    directions: "Write each probability as a fraction in simplest form.",
    keywords: ["probability", "chance of", "likelihood", "simple probability"],
    grades: [6, 8],
    make(level, r): Params {
      const kind = pickOf(["bag", "die", "spinner"], r);
      if (kind === "die")
        return {
          kind,
          want: pickOf(["even", "odd", "greater than 4", "a 6", "less than 3", "prime"], r),
        };
      return {
        kind,
        a: int(r, 1, byLevel(level, 5, 9, 15)),
        b: int(r, 1, byLevel(level, 5, 9, 15)),
        c: level === "Easy" ? 0 : int(r, 1, 9),
      };
    },
    render(p) {
      if (p.kind === "die") {
        const hits =
          { even: 3, odd: 3, "greater than 4": 2, "a 6": 1, "less than 3": 2, prime: 3 }[
            String(p.want)
          ] ?? 1;
        return {
          prompt: `A fair six-sided die is rolled. What is the probability of rolling ${p.want}?`,
          answer: frac(hits, 6),
          worked: `${hits} favorable outcome(s) out of 6: ${frac(hits, 6)}.`,
        };
      }
      const a = N(p, "a");
      const b = N(p, "b");
      const c = N(p, "c");
      const total = a + b + c;
      if (p.kind === "bag")
        return {
          prompt: `A bag has ${a} red, ${b} blue${c ? ` and ${c} green` : ""} marbles. One is picked at random. What is P(red)?`,
          answer: frac(a, total),
          worked: `${a} red out of ${total} marbles: ${frac(a, total)}.`,
        };
      return {
        prompt: `A spinner has ${a} yellow, ${b} purple${c ? ` and ${c} orange` : ""} equal sections. What is P(purple)?`,
        answer: frac(b, total),
        worked: `${b} purple out of ${total} sections: ${frac(b, total)}.`,
      };
    },
  },
];
