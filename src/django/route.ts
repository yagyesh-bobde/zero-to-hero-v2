import { useSyncExternalStore } from 'react';

export type Route = { page: 'home' } | { page: 'lesson'; id: string; step: number } | { page: 'playground' } | { page: 'words' };

export function parseHash(hash: string): Route {
  const lesson = /^#\/lesson\/([a-z0-9-]+)(?:\/(\d+))?$/.exec(hash);
  if (lesson) return { page: 'lesson', id: lesson[1], step: Math.max(0, Number(lesson[2] ?? 1) - 1) };
  if (hash === '#/playground') return { page: 'playground' };
  if (hash === '#/words') return { page: 'words' };
  return { page: 'home' };
}
export const toLesson = (id: string, step = 0) => `#/lesson/${id}/${step + 1}`;
export const useHash = () => useSyncExternalStore((fn) => {
  window.addEventListener('hashchange', fn);
  return () => window.removeEventListener('hashchange', fn);
}, () => location.hash);
