import { compile } from './compile';
import { createDriver, NotYet, type Check, type CheckResult } from './driver';
import { friendly, syntaxHelp } from './friendly';
import type { Send, Unit } from './protocol';

export type Env = 'web' | 'rn';

/** Everything needed to run one exercise. */
export type RunSpec = {
  env: Env;
  /** Helper code that runs first. Its top-level names are visible to the learner's code. */
  support?: string;
  /** Extra code for the live preview. Define `Preview` here to show a function's result on screen. */
  preview?: string;
  checks: Check[];
};

export type Outcome =
  /** The code can't run yet, usually because it is half typed. */
  | { state: 'stopped'; message: string }
  | { state: 'checked'; results: CheckResult[]; passed: boolean };

const own = new Map<string, Unit>();
/** Compiles the course's own helper code. A mistake there is ours, so it throws. */
export function compileOwn(source: string | undefined): Unit | undefined {
  if (!source) return undefined;
  const cached = own.get(source);
  if (cached) return cached;
  const made = compile(source, false);
  if (!made.ok) throw new Error(`Helper code, line ${made.line}: ${made.message}`);
  own.set(source, made.unit);
  return made.unit;
}

export async function runChecks(source: string, spec: RunSpec, send: Send, isStale: () => boolean = () => false): Promise<Outcome | null> {
  const made = compile(source);
  if (!made.ok) return { state: 'stopped', message: syntaxHelp(made.line, made.message) };
  const load = { mode: 'check' as const, support: compileOwn(spec.support), code: made.unit, preview: compileOwn(spec.preview) };
  const results: CheckResult[] = [];
  const driver = createDriver(send);
  for (const check of spec.checks) {
    if (isStale()) return null;
    // Every check starts from a clean page.
    const loaded = await send({ cmd: 'load', args: load });
    if (!loaded.ok) return { state: 'stopped', message: friendly(loaded.error) };
    try {
      await check.run(driver);
      const crashes = await send({ cmd: 'crashes', args: {} });
      const first = crashes.ok ? (crashes.value as string[])[0] : undefined;
      if (first) throw new NotYet(friendly(first));
      results.push({ name: check.name, ok: true });
    } catch (error) {
      if (!(error instanceof NotYet)) throw error;
      results.push({ name: check.name, ok: false, message: error.message });
    }
  }
  await send({ cmd: 'unmount', args: {} });
  return { state: 'checked', results, passed: results.every((r) => r.ok) };
}
