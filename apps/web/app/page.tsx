"use client";
import { useState } from "react";
import records from "../generated.json";
import { worksheet, type Skill } from "@atlas/practice";

export default function Home() {
  const [index, pick] = useState(2);
  const [seed, setSeed] = useState(1);
  const [answers, reveal] = useState(false);
  const topic = records[index];
  const rows = worksheet(topic.id as Skill, seed);
  return (
    <main>
      <header>
        <strong>◒ Poiesis Atlas</strong>
        <span>BC Mathematics &nbsp; / &nbsp; Pilot</span>
      </header>
      <section className="intro">
        <small>Number sense &nbsp; / &nbsp; Grades 6–8</small>
        <h1>Fractions</h1>
        <nav>
          {records.map((r, i) => (
            <button
              key={r.id}
              aria-pressed={index === i}
              onClick={() => {
                pick(i);
                reveal(false);
              }}
            >
              Grade {r.grade} · {r.title}
            </button>
          ))}
        </nav>
      </section>
      <div className="grid">
        <article>
          <small>Teaching notes</small>
          <h2>{topic.title}</h2>
          <p>{topic.objective}</p>
          <div className="model">{topic.example}</div>
          <h3>What if a student writes {topic.error}?</h3>
          <p>{topic.probe}</p>
          <h3>Try this next</h3>
          <p>{topic.support}</p>
          <a href={topic.source}>BC Mathematics {topic.grade} curriculum ↗</a>
        </article>
        <section className="sheet">
          <small>Practice &nbsp; / &nbsp; Set {seed}</small>
          <h2>{topic.title}</h2>
          <p>{topic.instruction}</p>
          <div className="controls">
            <button
              onClick={() => {
                setSeed(seed + 1);
                reveal(false);
              }}
            >
              New set
            </button>
            <button aria-pressed={answers} onClick={() => reveal(!answers)}>
              {answers ? "Hide answers" : "Show answers"}
            </button>
            <button onClick={() => window.print()}>
              Print {answers ? "key" : "sheet"}
            </button>
          </div>
          <ol>
            {rows.map((r, i) => (
              <li key={r.prompt}>
                <small>{i + 1}</small>
                {r.prompt}
                <b>{answers ? r.answer : ""}</b>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <footer>
        <small>Split-grade activity</small>
        <h2>One number line, three tasks</h2>
        <p>
          Mark 0, 1 and 2 on a long strip. Give each group a different colour
          and leave room beyond 2.
        </p>
        {records.map((r) => (
          <p key={r.id}>
            <strong>Grade {r.grade}</strong> · {r.activity}
          </p>
        ))}
        <hr />
        Original pilot materials. The grade links point to BC curriculum pages.
        Teaching suggestions are unreviewed.
      </footer>
    </main>
  );
}
