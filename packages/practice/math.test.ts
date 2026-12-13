import { test } from "node:test";
import assert from "node:assert/strict";
import { skills, worksheet } from "./index.ts";
for (const skill of skills)
  test(skill, () => {
    for (let seed = 1; seed <= 100; seed++) {
      const rows = worksheet(skill, seed, 12);
      assert.deepEqual(rows, worksheet(skill, seed, 12));
      assert.equal(new Set(rows.map((r) => r.prompt)).size, 12);
      for (const { prompt, answer } of rows) {
        const [a, b, c, d] = prompt.match(/\d+/g)!.map(Number);
        const [x, y, z] = answer.split(/[ /]/).map(Number);
        if (skill === "mixed") assert.equal(a * z, (x * z + y) * b);
        if (skill === "add") assert.equal(x * b * d, y * (a * d + c * b));
        if (skill === "compare")
          assert.equal(answer, a / b > c / d ? ">" : "<");
      }
    }
  });
test("invalid requests", () => {
  assert.throws(() => worksheet("add", 0));
  assert.throws(() => worksheet("mixed", 1, 15));
});
