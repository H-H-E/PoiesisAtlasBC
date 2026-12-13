"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import lessons from "../catalog.json";
import { Text } from "./math";
import { suggestions } from "./links";
import Fractions from "./fractions";
const Practice = dynamic(() => import("./practice"));
const subjects = {
  math: "Mathematics",
  science: "Science",
  ela: "English Language Arts",
  socials: "Social Studies",
};
type Subject = keyof typeof subjects;
type Concept = {
  id: string;
  name: string;
  domainLabel: string;
  description: string;
  grades: number[];
  sources: string[];
  whyItMatters?: string;
  misconceptions?: string[];
  teachingIdeas?: string[];
  examples: { prompt: string; answer: string }[];
  assessment: {
    id: string;
    prompt: string;
    answerGuidance: string;
    successCriteria: string[];
  }[];
};
type Pack = {
  subject: string;
  nodes: Concept[];
  edges: { from: string; to: string; type: string }[];
};
const gradeName = (n: number) => (n === 0 ? "K" : n);
function gradeLabel(c: Concept) {
  return c.grades.length === 1
    ? gradeName(c.grades[0])
    : gradeName(c.grades[0]) + "–" + c.grades.at(-1);
}
function Browser({ params }: { params: URLSearchParams }) {
  const [subject, change] = useState<Subject>(
    Object.hasOwn(subjects, params.get("subject") || "")
      ? (params.get("subject") as Subject)
      : "math",
  );
  const [grade, setGrade] = useState(""),
    [query, search] = useState(""),
    [id, pick] = useState(params.get("concept") || "8-fractions");
  const [pack, load] = useState<Pack>(),
    [error, fail] = useState(false);
  useEffect(() => {
    const control = new AbortController();
    fail(false);
    fetch("/atlas/" + subject + ".json", { signal: control.signal })
      .then((r) => r.json())
      .then(load)
      .catch(() => {
        if (!control.signal.aborted) fail(true);
      });
    return () => control.abort();
  }, [subject]);
  const nodes = pack?.subject === subject ? pack.nodes : [];
  const matches = nodes.filter(
    (n) =>
      (!grade || n.grades.includes(+grade)) &&
      [n.name, n.id, n.domainLabel, n.description, ...(n.misconceptions || [])]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const c = matches.find((n) => n.id === id) ?? matches[0];
  useEffect(() => {
    const selected = document.querySelector<HTMLElement>(
      ".results [aria-pressed=true]",
    );
    if (selected && selected.parentElement)
      selected.parentElement.scrollTop =
        selected.offsetTop - selected.parentElement.offsetTop;
  }, [pack, id]);
  const links =
    pack?.edges.filter((e) => e.to === c?.id || e.from === c?.id) ?? [];
  const labs = lessons.filter((l) => l.sourceConceptIds.includes(c?.id));
  const href = (key: string) =>
    "/?subject=" + subject + "&concept=" + encodeURIComponent(key);
  return (
    <>
      <section className="intro">
        <small>British Columbia &nbsp; / &nbsp; K–12</small>
        <h1>Curriculum atlas</h1>
        <nav>
          {(Object.keys(subjects) as Subject[]).map((s) => (
            <button
              key={s}
              aria-pressed={s === subject}
              onClick={() => {
                change(s);
                pick("");
                search("");
                setGrade("");
                history.replaceState(null, "", "/?subject=" + s);
              }}
            >
              {subjects[s]}
            </button>
          ))}
        </nav>
      </section>
      <div className="workspace">
        <aside>
          <div className="filters">
            <input
              type="search"
              placeholder="Find a concept…"
              aria-label="Search concepts"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <select
              aria-label="Grade"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
            >
              <option value="">All grades</option>
              {Array.from({ length: 13 }, (_, i) => (
                <option key={i} value={i}>
                  Grade {gradeName(i)}
                </option>
              ))}
            </select>
          </div>
          <small>{matches.length} concepts</small>
          <div className="results">
            {matches.map((n) => (
              <button
                key={n.id}
                aria-pressed={n === c}
                onClick={() => {
                  pick(n.id);
                  history.replaceState(null, "", href(n.id));
                  if (window.innerWidth <= 900)
                    document.querySelector(".detail")?.scrollIntoView();
                }}
              >
                {n.name}
                <span>
                  Grade {gradeLabel(n)} · {n.domainLabel}
                </span>
              </button>
            ))}
          </div>
        </aside>
        {!c ? (
          <p role="status">
            {error
              ? "Unable to load this subject. Refresh to retry."
              : nodes.length
                ? "No concepts match these filters."
                : "Loading concepts…"}
          </p>
        ) : (
          <section className="sheet detail" key={c.id}>
            <small>
              Grade {gradeLabel(c)} · {c.domainLabel}
            </small>
            <h2>{c.name}</h2>
            {subject !== "math" && (
              <p>
                <Text value={c.description} />
              </p>
            )}
            <nav>
              {labs.map((l) => (
                <a key={l.id} className="cta" href={l.route}>
                  {l.title}
                </a>
              ))}
              {suggestions[c.id] && (
                <a className="cta" href={"/?practice=" + suggestions[c.id]}>
                  Build worksheet
                </a>
              )}
            </nav>
            {c.whyItMatters && <p>{c.whyItMatters}</p>}
            {c.teachingIdeas?.map((t) => (
              <p key={t}>{t}</p>
            ))}
            {c.examples
              .filter((x) => !c.assessment.some((a) => a.prompt === x.prompt))
              .map((x, i) => (
                <details key={i}>
                  <summary>
                    <Text value={x.prompt} />
                  </summary>
                  <Text value={x.answer} />
                </details>
              ))}
            {c.misconceptions?.map((t) => (
              <p key={t}>
                <strong>Possible misconception · </strong>
                {t}
              </p>
            ))}
            {labs
              .flatMap((l) => l.misconceptions)
              .map((m, i) => (
                <details key={i}>
                  <summary>Misconception · {m.claim}</summary>
                  {m.correction}
                </details>
              ))}
            <h3>Check for understanding</h3>
            {c.assessment.map((a) => (
              <div key={a.id}>
                <p>
                  <Text value={a.prompt} />
                </p>
                <details>
                  <summary>Teacher guidance</summary>
                  <Text value={a.answerGuidance} />
                  {a.successCriteria.map((t) => (
                    <p key={t}>
                      <Text value={t} />
                    </p>
                  ))}
                </details>
              </div>
            ))}
            {links.length > 0 && (
              <>
                <h3>Related concepts</h3>
                <p>These connections are editorial suggestions.</p>
                {links.map((e, i) => {
                  const before = e.to === c.id;
                  const key = before ? e.from : e.to;
                  return (
                    <div key={i}>
                      <a href={href(key)}>
                        {nodes.find((n) => n.id === key)?.name}
                      </a>{" "}
                      ·{" "}
                      {e.type === "PREREQUISITE"
                        ? before
                          ? "Suggested prerequisite"
                          : "Builds on this"
                        : (before ? "← " : "→ ") +
                          e.type.toLowerCase().replaceAll("_", " ")}
                    </div>
                  );
                })}
              </>
            )}
            <hr />
            <a href={href(c.id)}>Link to concept</a> ·{" "}
            {c.sources.map((url, i) => (
              <a key={url} href={url}>
                BC source {i + 1} ↗{" "}
              </a>
            ))}
          </section>
        )}
      </div>
    </>
  );
}
export default function Home() {
  const [params, set] = useState<URLSearchParams>();
  useEffect(() => set(new URLSearchParams(location.search)), []);
  const domain = params?.get("domain");
  const view = params?.has("practice")
    ? "practice"
    : params?.has("lessons") || domain
      ? "lessons"
      : params?.has("fractions")
        ? "fractions"
        : "atlas";
  return (
    <main>
      <header>
        <strong>◒ Poiesis Atlas</strong>
        <nav>
          {[
            ["atlas", "Curriculum"],
            ["lessons", "Interactive lessons"],
            ["practice", "Worksheets"],
            ["fractions", "Fraction lab"],
          ].map(([key, title]) => (
            <a
              key={key}
              aria-current={view === key ? "page" : undefined}
              href={key === "atlas" ? "/" : "/?" + key + "=1"}
            >
              {title}
            </a>
          ))}
        </nav>
      </header>
      {params &&
        (view === "fractions" ? (
          <Fractions />
        ) : view === "practice" ? (
          <Practice params={params} />
        ) : view === "lessons" ? (
          <section className="intro">
            <small>Math Explained · {domain || "All topics"}</small>
            <h1>Interactive lessons</h1>
            <div className="labs">
              {lessons
                .filter((l) => !domain || l.domain === domain)
                .map((l) => (
                  <a key={l.id} href={l.route}>
                    <small>
                      {l.domain} · {l.estimatedMinutes} min
                    </small>
                    <h3>{l.title}</h3>
                  </a>
                ))}
            </div>
          </section>
        ) : (
          <Browser params={params} />
        ))}
      <footer>
        Independent teaching materials · Curriculum mappings and teaching
        suggestions await educator review. BC curriculum © Province of British
        Columbia.
      </footer>
    </main>
  );
}
