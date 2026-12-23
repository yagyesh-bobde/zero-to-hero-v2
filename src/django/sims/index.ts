import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { SimName } from '../types';
import type { SimProps } from './shell';

export const sims: Record<SimName, LazyExoticComponent<ComponentType<SimProps>>> = {
  race: lazy(() => import('./Race')),
  cache: lazy(() => import('./Cache')),
  queue: lazy(() => import('./Queue')),
  webhook: lazy(() => import('./Webhook')),
  rooms: lazy(() => import('./Rooms')),
  eventloop: lazy(() => import('./EventLoop')),
  onion: lazy(() => import('./Onion')),
  deploy: lazy(() => import('./Deploy')),
  pool: lazy(() => import('./Pool')),
  ratelimit: lazy(() => import('./RateLimit')),
};
