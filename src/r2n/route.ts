import { useSyncExternalStore } from 'react';

/** `#/` is home. `#/react/render/2` is step 2 of a lesson. `#/map/widgets` is one thing on the map. */
export type Route = { page: 'home' } | { page: 'map'; id?: string } | { page: 'lesson'; key: string; step: number };

export function parseHash(hash: string): Route {
  const map = /^#\/map(?:\/([a-z0-9-]+))?\/?$/.exec(hash);
  if (map) return { page: 'map', id: map[1] };
  const m = /^#\/(react|rn|android|ios|possible)\/([a-z0-9-]+)(?:\/(\d+))?\/?$/.exec(hash);
  return m ? { page: 'lesson', key: `${m[1]}/${m[2]}`, step: Math.max(1, Number(m[3] ?? 1)) } : { page: 'home' };
}

export const hrefTo = (key: string, step = 1) => `#/${key}/${step}`;
export const mapHref = (id?: string) => (id ? `#/map/${id}` : '#/map');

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
