/// <reference lib="webworker" />
import { callLab, DJANGO_ZIP, installDjango, installPython, PYODIDE_VERSION } from './boot';
import type { FromWorker, PageResult, RunResult, ToWorker } from './protocol';

const CDN = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
/** Unpacked size of everything we fetch. Only used to draw the progress bar. */
const TOTAL = 15_000_000;

const send = (message: FromWorker) => postMessage(message);
type Loaded = Parameters<typeof installPython>[0] & { loadPackage(names: string[], options?: object): Promise<unknown> };
interface PyodideModule {
  loadPyodide(options: { indexURL: string }): Promise<Loaded>;
}

let stage: 'python' | 'django' = 'python';
let loaded = 0;
let lastSent = 0;

/** Count bytes as they arrive, so the page can show real progress. */
const plainFetch = self.fetch.bind(self);
self.fetch = async (...args) => {
  const response = await plainFetch(...args);
  if (!response.ok || !response.body) return response;
  const counted = response.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        loaded += chunk.byteLength;
        if (loaded - lastSent > 150_000) {
          lastSent = loaded;
          send({ type: 'stage', stage, loaded: Math.min(loaded, TOTAL), total: TOTAL });
        }
        controller.enqueue(chunk);
      },
    }),
  );
  return new Response(counted, { status: response.status, headers: response.headers });
};

let python: Promise<Loaded> | undefined;
let django: Promise<Loaded> | undefined;

function boot() {
  if (python) return;
  send({ type: 'stage', stage: 'python', loaded: 0, total: TOTAL });
  const zip = fetch(DJANGO_ZIP).then((r) => {
    if (!r.ok) throw new Error(`Django did not download (${r.status}).`);
    return r.arrayBuffer();
  });
  zip.catch(() => {});
  python = (async () => {
    const { loadPyodide } = (await import(/* @vite-ignore */ `${CDN}pyodide.mjs`)) as PyodideModule;
    const py = await loadPyodide({ indexURL: CDN });
    installPython(py);
    stage = 'django';
    send({ type: 'stage', stage: 'django', loaded, total: TOTAL });
    return py;
  })();
  django = python.then(async (py) => {
    await py.loadPackage(['sqlite3', 'tzdata'], { messageCallback: () => {} });
    installDjango(py, new Uint8Array(await zip));
    send({ type: 'stage', stage: 'ready' });
    return py;
  });
  const failed = (error: unknown) => send({ type: 'failed', message: error instanceof Error ? error.message : String(error) });
  django.catch(failed);
}

self.onmessage = async ({ data }: MessageEvent<ToWorker>) => {
  boot();
  if (data.type === 'boot') return;
  try {
    const needsDjango = data.type === 'browse' || data.spec.django;
    const py = await (needsDjango ? django! : python!);
    const result = data.type === 'run' ? (callLab(py, 'run', data.spec) as RunResult) : (callLab(py, 'browse', data.ask) as PageResult);
    send({ type: 'result', id: data.id, result });
  } catch (error) {
    send({ type: 'failed', id: data.id, message: error instanceof Error ? error.message : String(error) });
  }
};
