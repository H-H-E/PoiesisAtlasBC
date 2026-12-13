import { triangleFromSides } from "../figures";
import type { Params, Rendered, TopicDef } from "./types";
import { byLevel, int } from "./util";

const G = { strand: "geometry" as const, strandLabel: "Geometry & Trig" };
const N = (p: Params, k: string) => Number(p[k]);
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
/** Nearest tenth, as text without trailing ".0" noise removed (keeps one place). */
const t1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
const done = (prompt: string, answer: string, steps: string[], visual?: Rendered["visual"]) =>
  ({ prompt, answer, steps, worked: steps.join(" "), ...(visual ? { visual } : {}) }) as Rendered;

export const geometryTopics: TopicDef[] = [
  {
    ...G,
    id: "law-cosines-sas",
    name: "Law of Cosines (SAS)",
    standard: "CCSS.MATH.CONTENT.HSG.SRT.D.11",
    standardIds: ["MYP-GEO-003"],
    title: "Law of Cosines: Missing Side",
    subtitle: "Two sides and the included angle",
    directions: "Use the Law of Cosines to find the missing side. Round to the nearest tenth.",
    keywords: ["law of cosines", "cosine rule", "sas", "trig", "triangle"],
    grades: [9, 12],
    make(level, r) {
      const hi = byLevel(level, 20, 30, 40);
      const b = int(r, 6, hi);
      const c = int(r, 6, hi);
      const A = byLevel(level, int(r, 30, 89), int(r, 20, 150), int(r, 15, 160));
      return { b, c, A, sketch: level === "Hard" ? 1 : 0 };
    },
    render(p) {
      const b = N(p, "b");
      const c = N(p, "c");
      const A = N(p, "A");
      const a2 = b * b + c * c - 2 * b * c * Math.cos(rad(A));
      const a = Math.sqrt(a2);
      const steps = [
        "a² = b² + c² − 2bc·cos A.",
        `a² = ${b}² + ${c}² − 2(${b})(${c})·cos ${A}°.`,
        `a² ≈ ${t1(a2)}.`,
        `a ≈ ${t1(a)}.`,
      ];
      const fig = p["sketch"] === 1 ? undefined
        : triangleFromSides(a, b, c, { names: ["A", "B", "C"], sides: ["a = ?", String(b), String(c)], angles: [`${A}°`, "", ""] }) ?? undefined;
      const prompt = fig ? `b = ${b}, c = ${c}, A = ${A}°. Find side a.` : `In △ABC, A = ${A}°, b = ${b}, c = ${c}. Sketch the triangle and find a.`;
      return done(prompt, t1(a), steps, fig);
    },
  },
  {
    ...G,
    id: "law-cosines-sss",
    name: "Law of Cosines (SSS)",
    standard: "CCSS.MATH.CONTENT.HSG.SRT.D.11",
    standardIds: ["MYP-GEO-003"],
    title: "Law of Cosines: Missing Angle",
    subtitle: "Three sides known",
    directions: "Use the Law of Cosines to find angle A. Round to the nearest tenth of a degree.",
    keywords: ["sss triangle angle", "law of cosines angle", "cosine rule angle", "sss"],
    grades: [9, 12],
    make(level, r) {
      const hi = byLevel(level, 15, 25, 35);
      for (;;) {
        const a = int(r, 4, hi);
        const b = int(r, 4, hi);
        const c = int(r, 4, hi);
        if (a + b > c + 1 && a + c > b + 1 && b + c > a + 1)
          return { a, b, c, sketch: level === "Hard" ? 1 : 0 };
      }
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      const c = N(p, "c");
      const cosA = (b * b + c * c - a * a) / (2 * b * c);
      const A = deg(Math.acos(cosA));
      const steps = [
        "cos A = (b² + c² − a²) / (2bc).",
        `cos A = (${b}² + ${c}² − ${a}²) / (2·${b}·${c}) = ${b * b + c * c - a * a}/${2 * b * c}.`,
        `cos A ≈ ${cosA.toFixed(4)}.`,
        `A = cos⁻¹(${cosA.toFixed(4)}) ≈ ${t1(A)}°.`,
      ];
      const fig = p["sketch"] === 1 ? undefined
        : triangleFromSides(a, b, c, { names: ["A", "B", "C"], sides: [String(a), String(b), String(c)], angles: ["?", "", ""] }) ?? undefined;
      const prompt = fig ? `a = ${a}, b = ${b}, c = ${c}. Find angle A.` : `In △ABC, a = ${a}, b = ${b}, c = ${c}. Sketch the triangle and find A.`;
      return done(prompt, `${t1(A)}°`, steps, fig);
    },
  },
  {
    ...G,
    id: "pythagorean",
    name: "Pythagorean Theorem",
    standard: "CCSS.MATH.CONTENT.8.G.B.7",
    standardIds: ["MYP-GEO-001"],
    title: "Pythagorean Theorem",
    subtitle: "Find the hypotenuse",
    directions: "Find the hypotenuse c. Round to the nearest tenth.",
    keywords: ["pythagorean", "pythagoras", "hypotenuse", "right triangle"],
    grades: [7, 10],
    make(level, r) {
      const hi = byLevel(level, 12, 20, 30);
      return { a: int(r, 3, hi), b: int(r, 3, hi) };
    },
    render(p) {
      const a = N(p, "a");
      const b = N(p, "b");
      const c = Math.hypot(a, b);
      const steps = ["c² = a² + b².", `c² = ${a}² + ${b}² = ${a * a + b * b}.`, `c = √${a * a + b * b} ≈ ${t1(c)}.`];
      const base = triangleFromSides(a, b, c, { names: ["A", "B", "C"], sides: [String(a), String(b), "c = ?"], angles: ["", "", ""] });
      return done(`Legs ${a} and ${b}: find the hypotenuse c.`, t1(c), steps, base ? { ...base, right: 2 } : undefined);
    },
  },
  {
    ...G,
    id: "right-trig",
    name: "Right-Triangle Trig (SOH-CAH-TOA)",
    standard: "CCSS.MATH.CONTENT.HSG.SRT.C.8",
    standardIds: ["MYP-GEO-002"],
    title: "Right-Triangle Trigonometry",
    subtitle: "Find the side opposite an angle",
    directions: "Use sine to find the missing side. Round to the nearest tenth.",
    keywords: ["soh cah toa", "right triangle trig", "trigonometry", "sine"],
    grades: [8, 11],
    make(level, r) {
      return { h: int(r, 8, byLevel(level, 20, 35, 60)), A: int(r, 20, 70) };
    },
    render(p) {
      const h = N(p, "h");
      const A = N(p, "A");
      const opp = h * Math.sin(rad(A));
      const adj = h * Math.cos(rad(A));
      const steps = ["sin A = opposite / hypotenuse.", `x = ${h}·sin ${A}°.`, `x ≈ ${t1(opp)}.`];
      // Right angle at C: a = opposite A, b = adjacent, c = hypotenuse.
      const base = triangleFromSides(opp, adj, h, { names: ["A", "B", "C"], sides: ["x", "", String(h)], angles: [`${A}°`, "", ""] });
      return done(`Hypotenuse ${h}, angle ${A}°: find the opposite side x.`, t1(opp), steps, base ? { ...base, right: 2 } : undefined);
    },
  },
  {
    ...G,
    id: "triangle-angle-sum",
    name: "Triangle Angle Sum",
    standard: "CCSS.MATH.CONTENT.8.G.A.5",
    standardIds: ["MYP-GEO-004"],
    title: "Triangle Angle Sum",
    subtitle: "Angles in a triangle add to 180°",
    directions: "Find the missing angle.",
    keywords: ["angle sum", "triangle angles", "180", "missing angle"],
    grades: [6, 9],
    make(level, r) {
      const A = int(r, 25, byLevel(level, 80, 100, 120));
      const B = int(r, 20, 160 - A);
      return { A, B };
    },
    render(p) {
      const A = N(p, "A");
      const B = N(p, "B");
      const C = 180 - A - B;
      const s = (x: number) => Math.sin(rad(x));
      const fig = triangleFromSides(s(A), s(B), s(C), { names: ["A", "B", "C"], sides: ["", "", ""], angles: [`${A}°`, `${B}°`, "x"] });
      return done(`Two angles are ${A}° and ${B}°. Find the third angle x.`, `${C}°`, ["A + B + C = 180°.", `x = 180° − ${A}° − ${B}° = ${C}°.`], fig ?? undefined);
    },
  },
];
