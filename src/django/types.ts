/**
 * The lesson format. Lessons are plain data; `AUTHORING.md` explains how to write them.
 *
 * Text fields allow `code`, **bold** and [links](https://...). Nothing else.
 */
export type Tone = 'good' | 'bad' | 'warn' | 'info' | 'dim';
export type Lang = 'python' | 'js' | 'sql' | 'json' | 'text';
export type IconName =
  | 'browser' | 'phone' | 'server' | 'db' | 'queue' | 'worker' | 'redis' | 'mail'
  | 'user' | 'file' | 'lock' | 'clock' | 'globe' | 'bell' | 'card' | 'shield' | 'code';
/** One line, or first and last line. Lines start at 1. */
export type Lines = number | [number, number];

/* ---------- pictures for Watch steps ---------- */
export type Block =
  /** Boxes in a row. `move` sends a labelled dot between two of them (0 = first box). */
  | { t: 'flow'; nodes: { name: string; icon?: IconName; note?: string; tone?: Tone }[]; move?: { from: number; to: number; label: string; tone?: Tone } }
  /** A database table. `drop` rows are crossed out, `new` and `changed` rows are marked. */
  | { t: 'table'; name: string; cols: string[]; rows: { cells: string[]; tone?: 'keep' | 'drop' | 'new' | 'changed' }[] }
  /** Things happening over time in two or three lanes, with an optional shared value next to each row. */
  | { t: 'timeline'; lanes: string[]; shared?: string; rows: { lane: number; text: string; value?: string; tone?: Tone }[] }
  | { t: 'code'; lang?: Lang; file?: string; text: string; on?: Lines }
  /** Text a program printed. */
  | { t: 'out'; title?: string; text: string; tone?: Tone }
  /** Names and the values they hold. */
  | { t: 'vars'; title?: string; items: { name: string; value: string; tone?: Tone }[] }
  /** A list or a queue. */
  | { t: 'stack'; name: string; items: { text: string; tone?: Tone }[]; empty?: string }
  /** A small app screen, to show what a person sees. */
  | { t: 'screen'; title: string; kind?: 'list' | 'error' | 'loading' | 'message'; lines: string[] }
  | { t: 'note'; text: string; tone?: Tone }
  /** Two (or three) side by side with a heading. */
  | { t: 'compare'; sides: { title: string; tone?: Tone; blocks: Block[] }[] }
  /** Side by side, no headings. */
  | { t: 'row'; blocks: Block[] };

export interface Scene {
  /** The text on the button that opens this scene. The first scene is open already, so its button is never shown. */
  button?: string;
  say: string;
  view: Block[];
}

/* ---------- code that really runs ---------- */
export interface LabSetup {
  /** The learner's file. Default `main.py`. Use `gigs/...` or `shop/models.py` for Django. */
  file?: string;
  /** Needs Django and the practice database. */
  django?: boolean;
  /** Other files, shown read-only next to the learner's file. */
  given?: Record<string, string>;
  /** Files that must exist but are not worth showing. */
  hidden?: Record<string, string>;
  /** Python that runs after the learner's file so there is something to look at. */
  demo?: string;
  settings?: string;
  /** The old `shop/models.py`. Its tables and `rows` exist before the learner's file runs. For migration lessons. */
  before?: string;
  rows?: string;
  /** After a run with no failed checks, show the learner's site in a small browser, starting here. */
  site?: string;
}

export interface Question {
  ask: string;
  code?: string;
  lang?: Lang;
  /** Exactly one has `right`. Every option says why. They are shown in a mixed order. */
  options: { text: string; why: string; right?: true }[];
}

export interface Gap {
  answer: string;
  /** Shown while this gap is empty. */
  hint: string;
  /** Pattern (tested on the trimmed text) and what to say about it. Used for typical slips. */
  tips?: [RegExp, string][];
  /** A typical wrong answer. The tests make sure it fails. */
  wrong: string;
}

interface Base {
  title: string;
  /** One to three short sentences. */
  intro?: string;
  /** New terms, explained where they first appear. */
  words?: [term: string, meaning: string][];
}

export interface WatchStep extends Base {
  kind: 'watch';
  scenes: Scene[];
  /** The whole idea in one or two sentences, shown at the end. */
  moral: string;
}
export interface CodeStep extends Base {
  kind: 'code';
  file?: string;
  lang?: Lang;
  code: string;
  /** The same idea in JavaScript. */
  js?: string;
  /** What to call the box with the JS. */
  jsTitle?: string;
  stops: {
    line: Lines;
    say: string;
    js?: Lines;
    /** What is true right now, for example `total = 3`. */
    show?: string;
  }[];
  /** If set, the page has a "Run it for real" button, and the tests check that `output` is what it really prints. */
  lab?: LabSetup;
  output?: string;
  /** Extra reading for people who want it. */
  more?: { title: string; text: string; code?: string; lang?: Lang }[];
}
export interface GuessStep extends Base {
  kind: 'guess';
  code?: string;
  lang?: Lang;
  file?: string;
  questions: Question[];
}
export interface FillStep extends Base {
  kind: 'fill';
  /** The code, with `{{1}}`, `{{2}}` where the gaps are. */
  template: string;
  gaps: Gap[];
  lab: LabSetup;
  checks: string;
  /** Said when everything is right. */
  done: string;
}
export interface WriteStep extends Base {
  kind: 'write';
  starter: string;
  answer: string;
  hints: string[];
  lab: LabSetup;
  checks: string;
  /** Pattern in the learner's code and what to say about it. Shown before the check results. */
  tips?: [RegExp, string][];
  /** Typical wrong answers. The tests make sure each one fails. */
  wrong: { code: string; why: string }[];
  /** Other correct ways. The tests make sure each one passes. */
  alsoRight?: string[];
  done: string;
}
export interface ReviewStep extends Base {
  kind: 'review';
  /** The PR title, as an agent might write it. */
  pr: string;
  /** What the PR says it does. */
  claim: string;
  file: string;
  lang?: Lang;
  /** Each line starts with `+`, `-` or a space, then the code. */
  diff: string;
  /** Lines of the diff (starting at 1) that hold the problem. Tapping any of them is right. */
  bug: number[];
  found: string;
  /** Said when the learner taps another line. */
  miss: string;
  questions: Question[];
  /** The question to ask next time. */
  ask: string;
}
export type SimName =
  | 'race' | 'cache' | 'queue' | 'webhook' | 'rooms' | 'eventloop' | 'onion' | 'deploy' | 'pool' | 'ratelimit';
export interface SimStep extends Base {
  kind: 'sim';
  sim: SimName;
  /** Said when all the goals are done. */
  done: string;
}
export type Step = WatchStep | CodeStep | GuessStep | FillStep | WriteStep | ReviewStep | SimStep;
export type StepKind = Step['kind'];

export interface Lesson {
  id: string;
  steps: Step[];
  /** What is not real on this page, in one or two sentences. */
  simulated?: string;
  sources: { label: string; url: string }[];
}

export interface LessonInfo {
  id: string;
  title: string;
  /** What you can do after it. Starts with a verb. */
  goal: string;
}
export interface Part {
  id: string;
  title: string;
  blurb: string;
  lessons: LessonInfo[];
}
