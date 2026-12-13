import fs from "node:fs/promises";
import { build } from "esbuild";
import { getLessons } from "./lib/content/catalog";
import { renderLessonHtml } from "./lib/rendering/lesson-html";
import { validateLesson } from "./lib/mathematics/checks";
import catalog from "./content/curriculum-index.json";
const root = "../../apps/web/public";
const lessons = getLessons();
const routes = new Set();
const meta = [];
for (const lesson of lessons) {
  const check = validateLesson(lesson);
  if (
    check.status !== "passed" ||
    routes.has(lesson.route) ||
    !/^\/lessons\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+\/$/.test(lesson.route)
  )
    throw Error(lesson.id + JSON.stringify(check.issues));
  routes.add(lesson.route);
  const unit = catalog.units.find((u) => u.id === lesson.id);
  if (
    !unit ||
    unit.route !== lesson.route ||
    lesson.sourceConceptIds.some((id) => !unit.sourceConceptIds.includes(id))
  )
    throw Error("Unknown lesson mapping " + lesson.id);
  const {
    id,
    title,
    domain,
    estimatedMinutes,
    sourceConceptIds,
    misconceptions,
    route,
  } = lesson;
  meta.push({
    id,
    title,
    domain,
    estimatedMinutes,
    sourceConceptIds,
    misconceptions,
    route: route + "index.html",
  });
}
if (routes.size !== catalog.units.length) throw Error("Incomplete lesson set");
await fs.rm(root + "/lessons", { force: true, recursive: true });
for (const lesson of lessons) {
  await fs.mkdir(root + lesson.route, { recursive: true });
  await fs.writeFile(
    root + lesson.route + "index.html",
    renderLessonHtml(lesson),
  );
}
await fs.mkdir(root + "/fonts", { recursive: true });
for (const [family, weights] of [
  ["ibm-plex-sans", [400, 600]],
  ["lora", [400, 600]],
  ["caveat", [500]],
] as const) {
  const src = "node_modules/@fontsource/" + family;
  for (const w of weights) {
    const name = family + "-latin-" + w + "-normal.woff2";
    await fs.copyFile(src + "/files/" + name, root + "/fonts/" + name);
  }
  await fs.copyFile(
    src + "/LICENSE",
    root + "/fonts/LICENSE-" + family + ".txt",
  );
}
await fs.rm(root + "/runtime", { recursive: true, force: true });
await build({
  entryPoints: ["lib/runtime/lesson.ts"],
  outdir: root + "/runtime",
  bundle: true,
  format: "esm",
  splitting: true,
  minify: true,
  target: ["es2022"],
  chunkNames: "chunks/[name]-[hash]",
  legalComments: "linked",
});
await fs.copyFile("styles.css", root + "/runtime/styles.css");
await fs.writeFile("../../apps/web/catalog.json", JSON.stringify(meta));
console.log("Validated and exported", meta.length, "interactive lessons");
