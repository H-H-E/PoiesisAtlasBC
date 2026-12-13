import { useState, useEffect } from "react";
import { library, make } from "./library";
import { Formula } from "./math";
import type { Visual, Difficulty } from "@atlas/weaver";
import { triangleSvg } from "@atlas/weaver/figures";

function Model({ v }: { v: Visual }) {
  if (v.kind === "triangle")
    return <div dangerouslySetInnerHTML={{ __html: triangleSvg(v) }} />;
  if (v.kind === "number-line")
    return (
      <div className="line">
        {Array.from({ length: v.max + 1 }, (_, i) => (
          <span key={i} style={{ fontWeight: i === v.start ? 900 : 400 }}>
            {i}
          </span>
        ))}
      </div>
    );
  const array = v.kind === "array";
  return (
    <div
      className="dots"
      style={{
        gridTemplateColumns: "repeat(" + (array ? v.cols : 5) + ", 18px)",
      }}
    >
      {Array.from(
        { length: array ? v.rows * v.cols : v.a + v.b > 10 ? 20 : 10 },
        (_, i) => (
          <span key={i}>
            {array || i < v.a ? "●" : i < v.a + v.b ? "○" : " "}
          </span>
        ),
      )}
    </div>
  );
}
export default function Practice({ params }: { params: URLSearchParams }) {
  const initial = params.get("practice") ?? "";
  const setNumber = Number(params.get("set")),
    items = Number(params.get("count"));
  const difficulty = params.get("level") as Difficulty;

  const [id, setId] = useState(
    library.some((s) => s.id === initial) ? initial : "w:add-unlike",
  );
  const [search, filter] = useState(""),
    [seed, next] = useState(
      Number.isSafeInteger(setNumber) && setNumber > 0 && setNumber < 1000000000
        ? setNumber
        : 1,
    ),
    [count, size] = useState([4, 8, 12, 16].includes(items) ? items : 8),
    [level, setLevel] = useState<Difficulty>(
      [
        "Easy",
        "Medium",
        ...(initial?.startsWith("w:") ? ["Hard", "Mixed"] : []),
      ].includes(difficulty)
        ? difficulty
        : "Medium",
    ),
    [answers, show] = useState(false),
    [mc, toggle] = useState(params.get("choice") === "1");
  const [result, setResult] = useState<Awaited<ReturnType<typeof make>>>(),
    [error, fail] = useState("");
  const current = library.find((s) => s.id === id)!;
  useEffect(() => {
    const query = new URLSearchParams({
      practice: id,
      set: String(seed),
      count: String(count),
      level,
      choice: mc ? "1" : "0",
    });
    history.replaceState(null, "", "/?" + query);
    let active = true;
    show(false);
    setResult(undefined);
    fail("");
    make(id, String(seed), count, level, mc)
      .then((v) => {
        if (active) setResult(v);
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, [id, seed, count, level, mc]);
  const matches = library.filter((s) =>
    [s.name, s.group, s.source, s.id]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  return (
    <div className="workspace">
      <aside>
        <small>{library.length} worksheet options</small>
        <input
          aria-label="Search generators"
          type="search"
          value={search}
          placeholder="Search by topic or project"
          onChange={(e) => filter(e.target.value)}
        />
        <div className="results">
          {matches.map((s) => (
            <button
              key={s.id}
              aria-pressed={s.id === id}
              onClick={() => {
                setId(s.id);
                setLevel("Medium");
                toggle(false);
              }}
            >
              {s.name}
              <span>
                {s.source} · {s.group}
              </span>
            </button>
          ))}
          {!matches.length && "No matches. Try “fraction”."}
        </div>
      </aside>
      <section className="sheet build">
        <small>
          {current.source} · Set {seed}
        </small>
        <h2>{current.name}</h2>
        <div className="controls">
          <label>
            Items{" "}
            <select value={count} onChange={(e) => size(+e.target.value)}>
              {[4, 8, 12, 16].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          {["a", "w"].includes(id[0]) && (
            <select
              aria-label="Difficulty"
              value={level}
              onChange={(e) => setLevel(e.target.value as Difficulty)}
            >
              {(id.startsWith("a:")
                ? ["Easy", "Medium"]
                : ["Easy", "Medium", "Hard", "Mixed"]
              ).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          )}
          {id.startsWith("w:") && (
            <button aria-pressed={mc} onClick={() => toggle(!mc)}>
              Multiple choice
            </button>
          )}
          <button onClick={() => next(seed + 1)}>New set</button>
          <button onClick={() => show(!answers)}>
            {answers ? "Hide answers" : "Show answers"}
          </button>
          <button disabled={!result} onClick={() => window.print()}>
            Print {answers ? "key" : "sheet"}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {result && (
          <>
            <p>{result.note}</p>
            {result.review?.trim() && <p className="hint">{result.review}</p>}
            <ol>
              {result.rows.map((r, i) => (
                <li key={i}>
                  <small>{i + 1}</small>
                  <div>
                    {r.prompt}
                    {r.latex && (
                      <div>
                        <Formula value={r.latex} />
                      </div>
                    )}
                    {r.visual && <Model v={r.visual} />}
                    {r.choices && (
                      <p>
                        {r.choices
                          .map((x, j) => String.fromCharCode(65 + j) + ") " + x)
                          .join("   ")}
                      </p>
                    )}
                    {r.hint && (
                      <details className="hint">
                        <summary>Hint</summary>
                        {r.hint}
                      </details>
                    )}
                    {answers && (
                      <div className="answer">
                        <strong>{r.answer}</strong>
                        <div>{r.work}</div>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </div>
  );
}
