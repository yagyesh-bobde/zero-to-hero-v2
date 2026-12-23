import { lessons, type FlatLesson } from '../course';
import { stepKey, type Saved } from '../storage';

export const doneSteps = (saved: Saved, lesson: FlatLesson) => lesson.steps.map((_, i) => saved.done.includes(stepKey(lesson.id, i)));
export const isFinished = (saved: Saved, lesson: FlatLesson) => lesson.steps.length > 0 && doneSteps(saved, lesson).every(Boolean);

/** Where "Continue" goes: the place they left, or the first thing after it that is not done. */
export function nextPlace(saved: Saved): { lesson: FlatLesson; step: number } | null {
  const at = saved.last ? lessons.findIndex((l) => l.id === saved.last!.lesson) : -1;
  if (at < 0) return lessons[0] ? { lesson: lessons[0], step: 0 } : null;
  const here = lessons[at];
  const step = Math.min(saved.last!.step, Math.max(0, here.steps.length - 1));
  if (!saved.done.includes(stepKey(here.id, step))) return { lesson: here, step };
  const later = here.steps.findIndex((_, i) => i > step && !saved.done.includes(stepKey(here.id, i)));
  if (later >= 0) return { lesson: here, step: later };
  for (const lesson of [...lessons.slice(at + 1), ...lessons.slice(0, at + 1)]) {
    const open = doneSteps(saved, lesson).indexOf(false);
    if (open >= 0) return { lesson, step: open };
  }
  return null;
}
