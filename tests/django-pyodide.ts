import { readFileSync } from 'node:fs';
import { loadPyodide, type PyodideInterface } from 'pyodide';
import { callLab, DJANGO_VERSION, installDjango, installPython } from '../src/django/engine/boot';
import type { RunResult, RunSpec } from '../src/django/engine/protocol';

/** The same lab the browser uses, started in Node. The first run downloads two small Pyodide packages. */
export async function startLab() {
  /** What a browser would show in its console. */
  const noise: string[] = [];
  const py: PyodideInterface = await loadPyodide({ stderr: (line) => noise.push(line) });
  await py.loadPackage(['sqlite3', 'tzdata'], { messageCallback: () => {} });
  installPython(py);
  installDjango(py, new Uint8Array(readFileSync(`public/django/django-${DJANGO_VERSION}.zip`)));
  return {
    noise,
    run: (spec: RunSpec) => callLab(py, 'run', spec) as RunResult,
    browse: (ask: unknown) => callLab(py, 'browse', ask),
  };
}
export type Lab = Awaited<ReturnType<typeof startLab>>;
