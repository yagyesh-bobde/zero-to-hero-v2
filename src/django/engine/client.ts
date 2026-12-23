import { useSyncExternalStore } from 'react';
import type { FromWorker, LabStage, PageResult, RunResult, RunSpec, ToWorker } from './protocol';

/** The lab stops slow code by itself. If even that fails, the page ends the worker and starts a new one. */
const KILL_AFTER_MS = 25_000;

export interface LabState {
  stage: LabStage;
  /** 0 to 1 while downloading. */
  progress: number;
  message?: string;
}

let state: LabState = { stage: 'idle', progress: 0 };
let worker: Worker | null = null;
let nextId = 1;
const waiting = new Map<number, { resolve: (r: RunResult | PageResult) => void; reject: (e: Error) => void; timer?: number }>();
const listeners = new Set<() => void>();

function update(next: LabState) {
  state = next;
  listeners.forEach((fn) => fn());
}

function stop(reason: string) {
  worker?.terminate();
  worker = null;
  for (const { reject, timer } of waiting.values()) {
    window.clearTimeout(timer);
    reject(new Error(reason));
  }
  waiting.clear();
}

export function bootLab() {
  if (worker) return;
  update({ stage: 'python', progress: 0 });
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
    if (data.type === 'stage') {
      update({ stage: data.stage, progress: data.stage === 'ready' ? 1 : (data.loaded ?? 0) / (data.total ?? 1) });
      if (data.stage === 'ready') startTimers();
      return;
    }
    if (data.type === 'result') {
      const job = waiting.get(data.id);
      waiting.delete(data.id);
      window.clearTimeout(job?.timer);
      job?.resolve(data.result);
      return;
    }
    if (data.id === undefined) {
      stop(data.message);
      update({ stage: 'failed', progress: 0, message: data.message });
      return;
    }
    const job = waiting.get(data.id);
    waiting.delete(data.id);
    window.clearTimeout(job?.timer);
    job?.reject(new Error(data.message));
  };
  worker.onerror = (event) => {
    event.preventDefault();
    stop('The Python worker stopped.');
    update({ stage: 'failed', progress: 0, message: event.message || 'The Python worker stopped.' });
  };
  worker.postMessage({ type: 'boot' } satisfies ToWorker);
}

/** Only count time once Python is up, so a slow download is never mistaken for an endless loop. */
function startTimers() {
  for (const [id, job] of waiting) job.timer ??= window.setTimeout(() => giveUp(id), KILL_AFTER_MS);
}

function giveUp(id: number) {
  if (!waiting.has(id)) return;
  stop('Your code ran for too long, so the lab was restarted. Look for a loop that never ends.');
  update({ stage: 'idle', progress: 0 });
  bootLab();
}

type Ask = { type: 'run'; spec: RunSpec } | { type: 'browse'; ask: Extract<ToWorker, { type: 'browse' }>['ask'] };

function ask(message: Ask): Promise<RunResult | PageResult> {
  bootLab();
  const id = nextId++;
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    if (state.stage === 'ready') startTimers();
    worker?.postMessage({ ...message, id } as ToWorker);
  });
}

export const runLab = (spec: RunSpec) => ask({ type: 'run', spec }) as Promise<RunResult>;
export const browseLab = (page: Extract<Ask, { type: 'browse' }>['ask']) => ask({ type: 'browse', ask: page }) as Promise<PageResult>;

export function retryLab() {
  stop('Trying again.');
  bootLab();
}

export const useLab = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
  );
/** Can code of this kind run right now? */
export const canRun = (lab: LabState, django?: boolean) => lab.stage === 'ready' || (lab.stage === 'django' && !django);
