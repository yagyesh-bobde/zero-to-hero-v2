import { ideas as moving } from './patterns/moving';
import { ideas as screens } from './patterns/screens';
import type { Idea } from '../types';

/** Two files, so two people can write this area at the same time. `moving` first: tabs, sheets, swipes. Then whole screens. */
export const ideas: Idea[] = [...moving, ...screens];
