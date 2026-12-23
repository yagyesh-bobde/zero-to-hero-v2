import type { Lesson } from './types';

const files = import.meta.glob<{ lesson: Lesson }>('./lessons/*/*.tsx');

/** Loads one lesson. Each lesson is its own chunk, so the course home stays small. */
export async function loadLesson(key: string): Promise<Lesson> {
  const load = files[`./lessons/${key}.tsx`];
  if (!load) throw new Error(`No lesson file for ${key}`);
  return (await load()).lesson;
}
