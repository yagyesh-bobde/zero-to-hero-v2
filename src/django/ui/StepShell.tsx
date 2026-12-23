import { createContext, useContext, useEffect, type ReactNode } from 'react';
import type { Step } from '../types';
import { Rich } from './rich';

export interface StepProps<S> {
  step: S;
  /** `lesson/stepNumber`, for drafts. */
  id: string;
  onDone: () => void;
  isDone: boolean;
}

export function StepHead({ step }: { step: Pick<Step, 'title' | 'intro' | 'words'> }) {
  return (
    <header className="step-head">
      <h1 tabIndex={-1}>{step.title}</h1>
      {step.intro && <p className="lead"><Rich text={step.intro} /></p>}
      {step.words && step.words.length > 0 && (
        <dl className="words">{step.words.map(([term, meaning]) => <div key={term}><dt>{term}</dt><dd><Rich text={meaning} /></dd></div>)}</dl>
      )}
    </header>
  );
}

export function Moral({ children }: { children: ReactNode }) {
  return <div className="moral" role="status">{children}</div>;
}

/** Keyboard keys that only work while you are not typing. */
export function useKeys(handlers: Record<string, () => void>) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement;
      if (el.closest('input, textarea, select, [contenteditable="true"], dialog[open]')) return;
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && el.matches('.dt-scroll, .code, pre') && el.scrollWidth > el.clientWidth) return;
      const run = handlers[e.key];
      if (run) {
        e.preventDefault();
        run();
      }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  });
}

export const NarrowContext = createContext(false);
export const useNarrow = () => useContext(NarrowContext);
