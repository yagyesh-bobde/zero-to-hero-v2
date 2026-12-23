import { Check } from 'lucide-react';
import type { LessonRef } from './curriculum';
import { PART_COLOR } from './Header';
import { doneCount, STEPS_PER_LESSON } from './progress';
import type { Done } from './storage';

/** Empty ring, part-filled ring, or a tick. */
export function StatusDot({ done, lesson }: { done: Done; lesson: LessonRef }) {
  const count = doneCount(done, lesson.key);
  if (count >= STEPS_PER_LESSON) {
    return (
      <span role="img" aria-label="Finished" className="grid size-5 shrink-0 place-items-center rounded-full bg-good text-card">
        <Check aria-hidden className="size-3.5" strokeWidth={3} />
      </span>
    );
  }
  const around = 2 * Math.PI * 8;
  return (
    <svg role="img" aria-label={count ? `${count} of ${STEPS_PER_LESSON} steps done` : 'Not started'} viewBox="0 0 20 20" className="size-5 shrink-0 -rotate-90">
      <circle cx="10" cy="10" r="8" fill="none" stroke="var(--strong-border)" strokeWidth="2" />
      {count > 0 && (
        <circle cx="10" cy="10" r="8" fill="none" stroke={PART_COLOR[lesson.part]} strokeWidth="2.5" strokeLinecap="round" strokeDasharray={`${(count / STEPS_PER_LESSON) * around} ${around}`} />
      )}
    </svg>
  );
}
