import type { ReactNode } from 'react';
import { Rich, Simulated } from '../ui/basics';

export type StepProps<S> = {
  step: S;
  /** Where drafts for this step are saved. */
  id: string;
  isDone: boolean;
  onDone: () => void;
};

export function StepHead({ title, intro, simulated }: { title: string; intro?: string; simulated?: string }) {
  return (
    <header className="grid max-w-[68ch] gap-2.5">
      <h1 className="text-[26px] leading-tight font-semibold sm:text-[32px]">
        <Rich>{title}</Rich>
      </h1>
      {intro && (
        <p className="text-[17px] text-soft">
          <Rich>{intro}</Rich>
        </p>
      )}
      {simulated && <Simulated>{simulated}</Simulated>}
    </header>
  );
}

/** Main thing on the left, helper things on the right. Stacked on a phone. */
export function Split({ left, right, wide }: { left: ReactNode; right: ReactNode; wide?: boolean }) {
  return (
    <div className={`grid min-w-0 items-start gap-5 ${wide ? 'lg:grid-cols-2' : 'lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]'}`}>
      <div className="grid min-w-0 gap-4">{left}</div>
      <div className="grid min-w-0 gap-4">{right}</div>
    </div>
  );
}
