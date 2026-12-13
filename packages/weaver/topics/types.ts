// ─────────────────────────────────────────────────────────────
// Topic registry contract.
//
// A topic is one worksheet type. It draws parameters for an item at a given
// level, and renders those parameters into prompt / answer / worked text.
// Because rendering is a pure function of the stored params, the audit can
// re-derive every answer from the worksheet JSON alone.
// ─────────────────────────────────────────────────────────────

import type { TriangleVisual } from "../figures";

export type Level = "Easy" | "Medium" | "Hard";
export type Rand = () => number;
export type Params = Record<string, number | string>;

export interface Rendered {
  prompt: string;
  answer: string;
  worked: string;
  /** Numbered worked steps for the answer key (worked = steps joined). */
  steps?: string[];
  /** Diagram drawn from the params. */
  visual?: TriangleVisual;
}

export type TopicStrand =
  | "arithmetic"
  | "number-sense"
  | "fractions"
  | "decimals"
  | "integers"
  | "algebra"
  | "measurement"
  | "money"
  | "time"
  | "statistics"
  | "patterns"
  | "geometry";

export interface TopicDef {
  id: string;
  name: string;
  strand: TopicStrand;
  strandLabel: string;
  /** Common Core code shown in the header. */
  standard: string;
  /** Catalogue problem types (first is primary). */
  standardIds: string[];
  title: string;
  subtitle: string;
  directions: string;
  keywords: string[];
  /** Typical grade span. */
  grades: [number, number];
  make(level: Level, r: Rand): Params;
  render(p: Params): Rendered;
  /** Wrong-but-plausible options for answers that aren't numeric. */
  distract?(p: Params): string[];
}
