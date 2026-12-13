import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { library, make } from "./app/library.ts";
import { suggestions } from "./app/links.ts";
import katex from "katex";
test("all worksheet options generate replayable, printable items", async () => {
  const ids = new Set(library.map((x) => x.id));
  assert.equal(ids.size, library.length);
  const stats = {};
  for (const { id, source } of library) {
    stats[source] = (stats[source] || 0) + 1;
    try {
      const generate = () => make(id, "1", 8, "Medium");
      const sheet = await generate();
      assert.deepEqual(sheet, await generate());
      assert.equal(sheet.rows.length, 8);
      for (const r of sheet.rows) {
        assert.ok(r.answer?.trim() && r.prompt.trim(), id);
        assert.doesNotMatch(
          r.prompt + r.answer,
          /undefined|NaN|\[object Object\]/,
        );
        if (r.latex) katex.renderToString(r.latex, { throwOnError: true });
      }
    } catch (e) {
      throw new Error(id + " " + e.message);
    }
  }
  console.log(stats);
});
test("every suggested worksheet resolves from an existing Atlas concept", () => {
  const pack = JSON.parse(fs.readFileSync("../../data/atlas/math.json"));
  for (const [key, value] of Object.entries(suggestions)) {
    assert.ok(
      pack.nodes.some((n) => n.id === key),
      key,
    );
    assert.ok(
      library.some((l) => l.id === value),
      value,
    );
  }
});
test("every Palgebra solution satisfies the original equation", async () => {
  // Small arithmetic parser from Math Explained, independent of Palgebra
  const { evaluateExpression } =
    await import("../../packages/explained/lib/mathematics/evaluate.ts");
  for (const { id } of library.filter((s) => s.id.startsWith("a:"))) {
    for (const mode of ["Easy", "Medium"]) {
      for (const { prompt, answer } of (await make(id, "proof", 16, mode))
        .rows) {
        const [left, right] = prompt.split(" = ");
        const x = Number(answer.split(" = ")[1]);
        const fn = (s) =>
          evaluateExpression(
            s.replaceAll("×", "*").replaceAll("x", "(" + x + ")"),
          );
        assert.equal(fn(left), fn(right));
      }
    }
  }
});
