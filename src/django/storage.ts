import { useSyncExternalStore } from 'react';

export const STORAGE_KEY = 'django-from-zero-v1';

export interface Saved {
  /** Finished steps, as `lesson/stepNumber` (starting at 0). */
  done: string[];
  /** Code and gap text the learner typed, by `lesson/stepNumber`. */
  drafts: Record<string, string>;
  /** Where the learner was last. */
  last: { lesson: string; step: number } | null;
}

export const empty = (): Saved => ({ done: [], drafts: {}, last: null });

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function parseSaved(raw: string | null): Saved {
  try {
    const v: unknown = JSON.parse(raw ?? 'null');
    if (!isRecord(v)) return empty();
    const last = isRecord(v.last) && typeof v.last.lesson === 'string' && Number.isInteger(v.last.step) && (v.last.step as number) >= 0
      ? { lesson: v.last.lesson, step: v.last.step as number }
      : null;
    return {
      done: Array.isArray(v.done) ? [...new Set(v.done.filter((x): x is string => typeof x === 'string'))] : [],
      drafts: Object.fromEntries(Object.entries(isRecord(v.drafts) ? v.drafts : {}).filter((e): e is [string, string] => typeof e[1] === 'string')),
      last,
    };
  } catch {
    return empty();
  }
}

function read(): Saved {
  try {
    return parseSaved(localStorage.getItem(STORAGE_KEY));
  } catch {
    return empty();
  }
}

let saved = read();
let writable = true;
const listeners = new Set<() => void>();

function save(next: Saved) {
  saved = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    writable = true;
  } catch {
    writable = false;
  }
  listeners.forEach((fn) => fn());
}

/** Keep two open tabs in step. */
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY) return;
    saved = read();
    listeners.forEach((fn) => fn());
  });

export const stepKey = (lesson: string, step: number) => `${lesson}/${step}`;
export function markDone(key: string) {
  if (!saved.done.includes(key)) save({ ...saved, done: [...saved.done, key] });
}
export function saveDraft(key: string, text: string | null) {
  const drafts = { ...saved.drafts };
  if (text === null) delete drafts[key];
  else drafts[key] = text;
  save({ ...saved, drafts });
}
export function saveLast(lesson: string, step: number) {
  if (saved.last?.lesson !== lesson || saved.last.step !== step) save({ ...saved, last: { lesson, step } });
}
export const readDraft = (key: string) => saved.drafts[key];
export const clearAll = () => save(empty());
export const canSave = () => writable;

export const useSaved = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => saved,
  );
