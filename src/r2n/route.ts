import { useSyncExternalStore } from 'react';

/** `#/` is home. `#/react/render/2` is step 2 of a lesson. */
export type Route = { page: 'home' } | { page: 'lesson'; key: string; step: number };

export function parseHash(hash: string): Route {
  const m = /^#\/(react|rn|android|ios)\/([a-z0-9-]+)(?:\/(\d+))?\/?$/.exec(hash);
  return m ? { page: 'lesson', key: `${m[1]}/${m[2]}`, step: Math.max(1, Number(m[3] ?? 1)) } : { page: 'home' };
}

export const hrefTo = (key: string, step = 1) => `#/${key}/${step}`;

const subscribe = (fn: () => void) => {
  window.addEventListener('hashchange', fn);
  return () => window.removeEventListener('hashchange', fn);
};
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  return parseHash(hash);
}
export function go(href: string) {
  window.location.hash = href;
}
