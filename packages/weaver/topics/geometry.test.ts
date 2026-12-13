import { describe, expect, it } from "vitest";
import { geometryTopics } from "./geometry";

const rng = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

describe("geometry topics", () => {
  it("answers match closed-form values", () => {
    const byId = Object.fromEntries(geometryTopics.map((t) => [t.id, t]));
    expect(byId["pythagorean"]!.render({ a: 3, b: 4 }).answer).toBe("5.0");
    expect(byId["triangle-angle-sum"]!.render({ A: 50, B: 60 }).answer).toBe("70°");
    expect(byId["law-cosines-sss"]!.render({ a: 7, b: 5, c: 8, sketch: 0 }).answer).toBe("60.0°");
    expect(byId["right-trig"]!.render({ h: 10, A: 30 }).answer).toBe("5.0");
  });
  it("every drawn item is valid and its last step states the answer", () => {
    for (const t of geometryTopics)
      for (const level of ["Easy", "Medium", "Hard"] as const)
        for (let s = 1; s <= 20; s++) {
          const out = t.render(t.make(level, rng(s * 97)));
          expect(out.answer, t.id).not.toMatch(/nan/i);
          expect(out.steps?.at(-1), t.id).toContain(out.answer.replace("°", ""));
          if (out.visual) for (const p of out.visual.pts) expect(p.every(Number.isFinite)).toBe(true);
        }
  });
});
