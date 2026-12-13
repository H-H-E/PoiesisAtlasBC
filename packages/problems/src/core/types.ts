export type Seed = string | number;
export type Domain = 'foundations' | 'algebra' | 'functions' | 'geometry' | 'calculus' | 'linear-algebra' | 'probability' | 'statistics' | 'discrete' | 'finance';
export type Parameter = 'maxNumber' | 'allowNegatives' | 'allowFractions' | 'terms' | 'degree' | 'coefficientRange' | 'reasoningSteps';
export interface Difficulty {
  maxNumber?: number;
  allowNegatives?: boolean;
  allowFractions?: boolean;
  terms?: number;
  degree?: number;
  coefficientRange?: [number, number];
  reasoningSteps?: number;
}
export interface SkillDescriptor {
  id: string;
  domain: Domain;
  title: string;
  description: string;
  level: 'Elementary' | 'Middle school' | 'High school' | 'Undergraduate';
  prerequisites: string[];
  tags: string[];
  parameters: Parameter[];
  answerFormat: string;
}
export type MathNode =
  | { type: 'call'; fn: string; args: MathNode[] }
  | { type: 'text'; value: string }
  | { type: 'number'; value: string }
  | { type: 'symbol'; name: string }
  | { type: 'operation'; operator: '+' | '-' | '*' | '/' | '^' | '=' | '<' | '>'; args: MathNode[] }
  | { type: 'list'; items: MathNode[] }
  | { type: 'matrix'; rows: MathNode[][] };
export type AnswerSpec =
  | { kind: 'rational'; value: string; unit?: string; form?: 'value' | 'reduced' | 'integer' }
  | { kind: 'decimal'; value: number;
      /** Zero compares exactly with value.toFixed(precision); positive values allow numeric tolerance. */
      absoluteTolerance: number; precision: number; unit?: string }
  | { kind: 'tuple'; values: string[]; labels?: string[] }
  | { kind: 'set'; values: string[] }
  | { kind: 'polynomial'; coefficients: string[]; variable: string; form?: 'expanded' }
  | { kind: 'text'; value: string; accepted: string[]; caseSensitive?: boolean }
  | { kind: 'matrix'; rows: string[][] };
export interface Step { text: string; latex?: string }
export type DiagramSpec =
  | { type: 'triangle'; vertices: [number, number][]; labels: string[]; caption: string }
  | { type: 'rectangle'; width: number; height: number; labels: [string, string]; caption: string }
  | { type: 'plot'; points: [number, number][]; connect: boolean; caption: string }
  | { type: 'bars'; labels: string[]; values: number[]; caption: string };
export interface Provenance { kind: 'original' | 'adapted'; source: string; note: string }
export interface ProblemDraft {
  statement: string;
  latex: string;
  answer: AnswerSpec;
  hints: string[];
  solution: Step[];
  /** Machine-readable mathematical construction; not executable source code. */
  expression: MathNode;
  /** Independent oracle input for verification; uses JSON-safe scalar values. */
  params: Record<string, unknown>;
  misconceptions?: string[];
  distractors?: string[];
  diagram?: DiagramSpec;
  provenance?: Provenance[];
}
export interface Problem extends ProblemDraft {
  id: string;
  schemaVersion: 1;
  engineVersion: string;
  generatorVersion: string;
  seed: Seed;
  skill: string;
  domain: Domain;
  title: string;
  difficulty: Difficulty;
  prerequisites: string[];
  answerFormat: string;
  estimatedSeconds: number;
  provenance: Provenance[];
}
export interface Random {
  float(): number;
  int(min: number, max: number): number;
  nonzero(min: number, max: number): number;
  pick<T>(values: readonly T[]): T;
  shuffle<T>(values: readonly T[]): T[];
  bool(): boolean;
}
export interface GeneratorContext {
  rng: Random;
  difficulty: Difficulty;
  max: number;
  /** Signed integer respecting allowNegatives. */
  integer(min?: number, max?: number): number;
}
export interface SkillDefinition extends SkillDescriptor {
  version: string;
  generate(context: GeneratorContext): ProblemDraft;
}
export interface GenerateOptions { skill: string; seed: Seed; difficulty?: Difficulty }
export type PracticeSkill = string | { skill: string; difficulty?: Difficulty };
export interface PracticeSetOptions {
  seed: Seed;
  /** Total problems, from 0 to 10,000. */
  count: number;
  /** One to 10,000 distinct, registered skill IDs with optional per-skill settings. */
  skills: readonly PracticeSkill[];
  /** Interleaved uses seeded permutation cycles; grouped follows the input skill order. */
  order?: 'interleaved' | 'grouped';
}
export interface ValidationResult { correct: boolean; status: 'correct' | 'incorrect' | 'invalid'; feedback: string; normalized?: string }
export interface BatchOptions { signal?: AbortSignal; onProgress?: (completed: number, total: number) => void; chunkSize?: number }
export interface DifficultyEstimate { computational: number; conceptual: number; reasoningSteps: number; estimatedSeconds: number; basis: 'heuristic'; calibrated: false }
