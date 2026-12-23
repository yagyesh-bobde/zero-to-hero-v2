import type { ComponentType } from 'react';
import type { RunSpec } from './engine/run';

export type PartId = 'react' | 'rn' | 'android' | 'ios' | 'possible';
export type Lang = 'jsx' | 'js' | 'ts' | 'kotlin' | 'swift' | 'xml' | 'gradle' | 'ruby' | 'json' | 'sh' | 'log' | 'java' | 'text';

/**
 * Text fields may use `code` and **bold**. Nothing else.
 */
export type Rich = string;

/* ---------- 1. Watch ---------- */
export type WatchProps = {
  /** Call once the learner has seen the whole thing. It shows the takeaway and ticks the step. */
  done: () => void;
};
export type WatchStep = {
  kind: 'watch';
  title: string;
  intro: Rich;
  View: ComponentType<WatchProps>;
  takeaway: Rich;
  /** Say what is not real here. Shown as a small "Simulated" note. */
  simulated?: Rich;
};

/* ---------- 2. See the code ---------- */
export type Control =
  | { type: 'toggle'; label: Rich; initial: boolean }
  | { type: 'choice'; label: Rich; options: readonly string[]; initial: string };
export const toggle = (label: Rich, initial = false) => ({ type: 'toggle', label, initial }) as const;
export const choice = <const O extends readonly string[]>(label: Rich, options: O, initial: O[number] = options[0]) =>
  ({ type: 'choice', label, options, initial }) as { type: 'choice'; label: Rich; options: O; initial: O[number] };

export type ValuesOf<C extends Record<string, Control>> = {
  [K in keyof C]: C[K] extends { type: 'choice'; options: infer O extends readonly string[] } ? O[number] : boolean;
};
export type Frame = {
  /** Text found in the line that is running (first match wins), or several lines. */
  at: string | string[];
  say: Rich;
  /** Values worth watching at this moment. */
  vars?: Record<string, string | undefined>;
};
export type CodeViewProps<V> = { values: V; index: number; frame: Frame; isLast: boolean };
export type CodeStep<C extends Record<string, Control> = Record<string, Control>> = {
  kind: 'code';
  title: string;
  intro: Rich;
  file?: string;
  lang: Lang;
  code: string;
  controls: C;
  frames: (values: ValuesOf<C>) => Frame[];
  /** Optional picture of the result, next to the code. */
  View?: ComponentType<CodeViewProps<ValuesOf<C>>>;
  more?: { title: string; body: Rich; code?: string; lang?: Lang };
  simulated?: Rich;
};
/** Keeps the control names typed inside `frames` and `View`. */
export const codeStep = <const C extends Record<string, Control>>(step: Omit<CodeStep<C>, 'kind'>): CodeStep =>
  ({ kind: 'code', ...step }) as unknown as CodeStep;

/* ---------- 3. Guess ---------- */
export type Question = {
  ask: Rich;
  code?: string;
  lang?: Lang;
  /** [answer, why it is right or wrong] */
  options: [Rich, Rich][];
  right: number;
};
export type GuessStep = { kind: 'guess'; title: string; intro?: Rich; code?: string; lang?: Lang; file?: string; questions: Question[] };

/* ---------- 4. Fill the gap ---------- */
export type Gap = {
  answer: string;
  /** Other spellings that are also right. For JS gaps the code really runs, so this is only a shortcut. */
  alts?: string[];
  hint: Rich;
  /** A message for a specific wrong value. Return undefined to fall back to the hint. */
  say?: (value: string) => Rich | undefined;
};
export type FillViewProps = { values: Record<string, string>; right: Record<string, boolean>; passed: boolean };
export type FillStep = {
  kind: 'fill';
  title: string;
  intro: Rich;
  file?: string;
  lang: Lang;
  /** Code with gaps written as [[name]]. */
  code: string;
  gaps: Record<string, Gap>;
  /** A typical wrong set of values. The tests prove it fails. */
  wrong: Record<string, string>;
  /** Give this for JS: the filled code really runs. */
  run?: RunSpec;
  /** Give this for everything else: a picture that changes while typing. */
  View?: ComponentType<FillViewProps>;
  passed: Rich;
  simulated?: Rich;
};

/* ---------- 5. Write it ---------- */
export type WriteStep = {
  kind: 'write';
  title: string;
  task: Rich;
  file?: string;
  starter: string;
  answer: string;
  /** Different code that is also right. The tests prove it passes. */
  alts: string[];
  /** Typical wrong code. The tests prove each one fails. */
  wrong: string[];
  hints: [Rich, Rich, Rich] | [Rich, Rich, Rich, Rich];
  run: RunSpec;
  passed: Rich;
};

export type TextCheck = { name: string; test: (text: string) => true | Rich };
/** For Kotlin, Swift, XML, Gradle and shell: we read the text, we don't run it. */
export type TextStep = {
  kind: 'text';
  title: string;
  task: Rich;
  file?: string;
  lang: Lang;
  starter: string;
  answer: string;
  alts: string[];
  wrong: string[];
  hints: [Rich, Rich, Rich] | [Rich, Rich, Rich, Rich];
  checks: TextCheck[];
  View?: ComponentType<{ text: string; passed: string[]; done: boolean }>;
  passed: Rich;
  simulated: Rich;
};

/** One sentence in, one line of code out. */
export type LineTask = { ask: Rich; answer: string; alts?: string[]; wrong: string; check: (line: string) => true | Rich };
export type LinesStep = {
  kind: 'lines';
  title: string;
  task: Rich;
  lang: Lang;
  lines: LineTask[];
  passed: Rich;
  simulated: Rich;
};

/* ---------- 6. Review a PR ---------- */
export type ReviewStep = {
  kind: 'review';
  title: string;
  pr: { title: string; body: Rich };
  file: string;
  lang: Lang;
  /** Each line starts with "+", "-" or " ", then a space, then code. */
  diff: string;
  bug: {
    /** Text inside the guilty line. Must match exactly one line, or list several lines that all count. */
    line: string | string[];
    ask?: Rich;
    why: Rich;
    /** Said when another line is picked. Can answer specific lines, keyed by text inside them. */
    miss: Rich;
    missAt?: Record<string, Rich>;
  };
  questions: Question[];
  takeaway: Rich;
};

export type Step = WatchStep | CodeStep | GuessStep | FillStep | WriteStep | TextStep | LinesStep | ReviewStep;

export type Source = { title: string; url: string };
export type Lesson = {
  id: string;
  /** Finishes the sentence "After this you can…" */
  goal: Rich;
  /** Terms that are new in this lesson, each with one short sentence. */
  words: [string, Rich][];
  /** Watch first, then the code, then practice, then review. */
  steps: Step[];
  recap: {
    points: Rich[];
    /** A question a teammate might ask, and a good answer in simple words. */
    explain: { ask: Rich; answer: Rich };
    sources: Source[];
    /** Version notes, when the answer depends on a version. */
    versions?: Rich;
  };
};

export type LessonMeta = { id: string; part: PartId; title: string; blurb: string; minutes: number };
export type Chapter = { title: string; lessons: Omit<LessonMeta, 'part'>[] };
export type Part = { id: PartId; name: string; short: string; about: string; chapters: Chapter[] };
