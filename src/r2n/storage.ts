import { useMemo, useSyncExternalStore } from 'react';
import type { Mark, Marks } from './map';

/** Progress and drafts live in this browser only. Everything still works when storage is blocked. */
const PREFIX = 'react-to-native:v1:';
const DONE = `${PREFIX}done`;
const LAST = `${PREFIX}last`;
const MAP = `${PREFIX}map`;

const memory = new Map<string, string>();
function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    if (value === null) memory.delete(key);
    else memory.set(key, value);
  }
}

export type Done = Record<string, number[]>;

/** Reads saved progress and drops anything that isn't in the shape we expect. */
export function parseDone(raw: string | null): Done {
  if (!raw) return {};
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return Object.fromEntries(
      Object.entries(data).flatMap(([key, steps]) =>
        Array.isArray(steps) ? [[key, [...new Set(steps.filter((n): n is number => Number.isInteger(n) && n > 0))]]] : [],
      ),
    );
  } catch {
    return {};
  }
}

let cachedRaw: string | null | undefined;
let cached: Done = {};
function getDone(): Done {
  const raw = read(DONE);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseDone(raw);
  }
  return cached;
}

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener('storage', fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', fn);
  };
};

export const useDone = () => useSyncExternalStore(subscribe, getDone);

export function markDone(key: string, step: number) {
  // Read again first, so a second tab's progress isn't lost.
  const done = getDone();
  if (done[key]?.includes(step)) return;
  write(DONE, JSON.stringify({ ...done, [key]: [...(done[key] ?? []), step].sort((a, b) => a - b) }));
  notify();
}

export const getLast = () => read(LAST);
export const useLast = () => useSyncExternalStore(subscribe, getLast);
export function setLast(href: string) {
  if (getLast() === href) return;
  write(LAST, href);
  notify();
}

export const readDraft = (id: string) => read(`${PREFIX}draft:${id}`);
export const saveDraft = (id: string, value: string | null) => write(`${PREFIX}draft:${id}`, value);

/** What you said about things on the map. */
export function parseMarks(raw: string | null): Marks {
  if (!raw) return {};
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return Object.fromEntries(
      Object.entries(data).flatMap(([id, value]: [string, unknown]) => {
        if (!value || typeof value !== 'object') return [];
        const { seen, wants } = value as { seen?: unknown; wants?: unknown };
        const mark: Mark = { ...(seen === 'knew' || seen === 'new' ? { seen } : {}), ...(wants === true ? { wants } : {}) };
        return Object.keys(mark).length ? [[id, mark]] : [];
      }),
    );
  } catch {
    return {};
  }
}
let marksRaw: string | null | undefined;
let marks: Marks = {};
function getMarks(): Marks {
  const raw = read(MAP);
  if (raw !== marksRaw) {
    marksRaw = raw;
    marks = parseMarks(raw);
  }
  return marks;
}
export const useMarks = () => useSyncExternalStore(subscribe, getMarks);
export function setMark(id: string, change: Mark) {
  write(MAP, JSON.stringify({ ...getMarks(), [id]: { ...getMarks()[id], ...change } }));
  notify();
}

/** How the map shows things: big cards with pictures, or short rows. */
export type MapView = 'cards' | 'rows';
const VIEW = `${PREFIX}map-view`;
export const useMapView = (): MapView => useSyncExternalStore(subscribe, () => (read(VIEW) === 'rows' ? 'rows' : 'cards'));
export function setMapView(view: MapView) {
  write(VIEW, view === 'cards' ? null : view);
  notify();
}

/** Areas of the map that are folded shut, as one string so React can compare it. */
const FOLDED = `${PREFIX}map-folded`;
const getFolded = () => read(FOLDED) ?? '';
export function useFolded(): Set<string> {
  const raw = useSyncExternalStore(subscribe, getFolded);
  return useMemo(() => new Set(raw.split(',').filter(Boolean)), [raw]);
}
export function setFolded(ids: Iterable<string>) {
  const list = [...new Set(ids)].filter((id) => /^[a-z0-9-]+$/.test(id));
  write(FOLDED, list.length ? list.join(',') : null);
  notify();
}

/** Clears progress, drafts and map marks of this course only. */
export function resetAll() {
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith(PREFIX) && !key.endsWith(':theme')) window.localStorage.removeItem(key);
    }
  } catch {
    memory.clear();
  }
  notify();
}

export type Theme = 'light' | 'dark' | 'system';
export const THEME_KEY = `${PREFIX}theme`;
export const useTheme = (): Theme =>
  useSyncExternalStore(subscribe, () => {
    const saved = read(THEME_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  });
const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)');
export const useDark = () => {
  const theme = useTheme();
  const system = useSyncExternalStore(
    (fn) => {
      const query = systemDark();
      query.addEventListener('change', fn);
      return () => query.removeEventListener('change', fn);
    },
    () => systemDark().matches,
  );
  return theme === 'system' ? system : theme === 'dark';
};
export function setTheme(theme: Theme) {
  write(THEME_KEY, theme === 'system' ? null : theme);
  notify();
}
