/** What the page asks the lab to run, and what it gets back. */
export interface RunSpec {
  /** The learner's file, for example `gigs/views.py`. It must be one of `files`. */
  main: string;
  files: Record<string, string>;
  /** Needs Django and the database. */
  django?: boolean;
  /** Python that runs after the learner's file, to have something to show. */
  demo?: string;
  /** Python with `@check("...")` functions. */
  checks?: string;
  /** A Python dict of settings to change for this run. */
  settings?: string;
  /** The old `shop/models.py`, for migration lessons. */
  before?: string;
  /** Python that adds rows to the old tables. */
  rows?: string;
  trace?: boolean;
  /** Let the learner's file call `show()` without an import. Used by the playground. */
  builtins?: boolean;
  /** Seconds before the lab stops the code. */
  limit?: number;
}

export interface CheckResult {
  label: string;
  ok: boolean;
  message: string;
}
export interface TableOut {
  type: 'table';
  title: string;
  cols: string[];
  rows: string[][];
  more: number;
}
export interface HttpOut {
  type: 'http';
  title: string;
  status: number;
  reason: string;
  headers: Record<string, string>;
  body: string;
}
export interface TraceStep {
  line: number;
  fn: string;
  vars: Record<string, string>;
}
export interface RunError {
  kind: string;
  message: string;
  plain: string;
  line: number | null;
  traceback: string;
}
export interface RunResult {
  ok: boolean;
  error: RunError | null;
  stdout: string;
  panels: (TableOut | HttpOut)[];
  sql: { sql: string; full: string }[];
  checks: CheckResult[];
  trace: TraceStep[];
  ms: number;
}
export interface PageResult {
  status: number;
  url: string;
  html: string;
}

export type LabStage = 'idle' | 'python' | 'django' | 'ready' | 'failed';
export type ToWorker =
  | { type: 'boot' }
  | { type: 'run'; id: number; spec: RunSpec }
  | { type: 'browse'; id: number; ask: { url: string; method?: 'GET' | 'POST'; data?: Record<string, string>; fresh?: boolean } };
export type FromWorker =
  | { type: 'stage'; stage: LabStage; loaded?: number; total?: number }
  | { type: 'result'; id: number; result: RunResult | PageResult }
  | { type: 'failed'; id?: number; message: string };
