import { findLesson, lessons, type LessonRef } from './curriculum';
import { hrefTo, parseHash } from './route';
import type { Done } from './storage';

/** Every lesson ends with a recap, so it has one more step than its data. */
export const STEP_NAMES = {
  watch: 'Watch',
  code: 'See the code',
  guess: 'Guess',
  fill: 'Fill the gap',
  write: 'Write it',
  text: 'Write it',
  lines: 'Write it',
  review: 'Review a PR',
  recap: 'Recap',
} as const;
export const STEPS_PER_LESSON = 7;

export const doneCount = (done: Done, key: string) => Math.min(STEPS_PER_LESSON, done[key]?.length ?? 0);
export const isLessonDone = (done: Done, key: string) => doneCount(done, key) >= STEPS_PER_LESSON;

/** 0 to 1, counted in steps, so one step already moves the bar. */
export const share = (done: Done, list: LessonRef[]) =>
  list.length ? list.reduce((sum, lesson) => sum + doneCount(done, lesson.key), 0) / (list.length * STEPS_PER_LESSON) : 0;

export type Spot = { lesson: LessonRef; step: number; href: string };

/** Where "Continue" goes: the last open place, or the next unfinished lesson if that one is done. */
export function nextSpot(done: Done, last: string | null): Spot | null {
  const at = (lesson: LessonRef, step: number): Spot => ({ lesson, step, href: hrefTo(lesson.key, step) });
  const firstOpen = (key: string) => {
    for (let step = 1; step <= STEPS_PER_LESSON; step += 1) if (!done[key]?.includes(step)) return step;
    return 1;
  };
  const route = last ? parseHash(last) : null;
  const lesson = route?.page === 'lesson' ? findLesson(route.key) : undefined;
  if (lesson && route?.page === 'lesson' && !isLessonDone(done, lesson.key)) return at(lesson, Math.min(route.step, STEPS_PER_LESSON));
  const start = lesson ? lesson.index : 0;
  const open = [...lessons.slice(start), ...lessons.slice(0, start)].find((item) => !isLessonDone(done, item.key));
  return open ? at(open, firstOpen(open.key)) : null;
}
