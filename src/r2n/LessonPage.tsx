import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { lessons, type LessonRef } from './curriculum';
import { STEP_NAMES } from './progress';
import { loadLesson } from './registry';
import { hrefTo } from './route';
import { Code } from './steps/Code';
import { Fill } from './steps/Fill';
import { Guess } from './steps/Guess';
import { Recap } from './steps/Recap';
import { Review } from './steps/Review';
import { Watch } from './steps/Watch';
import { Write, WriteLines, WriteText } from './steps/Write';
import { markDone, setLast, useDone } from './storage';
import type { Lesson } from './types';
import { Btn, btnClass } from './ui/basics';
import { cn } from './ui/cn';

function StepView({ lesson, index, id, isDone, onDone }: { lesson: Lesson; index: number; id: string; isDone: boolean; onDone: () => void }) {
  const step = lesson.steps[index];
  const props = { id, isDone, onDone };
  if (!step) return <Recap lesson={lesson} id={id} onDone={onDone} />;
  switch (step.kind) {
    case 'watch':
      return <Watch step={step} {...props} />;
    case 'code':
      return <Code step={step} {...props} />;
    case 'guess':
      return <Guess step={step} {...props} />;
    case 'fill':
      return <Fill step={step} {...props} />;
    case 'write':
      return <Write step={step} {...props} />;
    case 'text':
      return <WriteText step={step} {...props} />;
    case 'lines':
      return <WriteLines step={step} {...props} />;
    case 'review':
      return <Review step={step} {...props} />;
  }
}

/** One broken step shows a message. The rest of the lesson keeps working. */
class StepBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid justify-items-start gap-3 py-12">
        <h1 className="text-2xl font-semibold">This step broke</h1>
        <p className="text-soft">That is our bug, not yours. Try it again, or go on to the next step.</p>
        <Btn onClick={() => this.setState({ failed: false })}>Try again</Btn>
      </div>
    );
  }
}

export function LessonPage({ meta, stepNumber }: { meta: LessonRef; stepNumber: number }) {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const done = useDone();
  const main = useRef<HTMLElement>(null);
  const opened = useRef(false);

  useEffect(() => {
    let live = true;
    setFailed(false);
    loadLesson(meta.key).then(
      (next) => live && setLesson(next),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [meta.key, tries]);

  const names = lesson ? [...lesson.steps.map((step) => STEP_NAMES[step.kind]), STEP_NAMES.recap] : [];
  const total = names.length;
  const at = Math.min(stepNumber, total || stepNumber);
  const finished = done[meta.key] ?? [];
  const isDone = finished.includes(at);
  const onDone = useCallback(() => markDone(meta.key, at), [meta.key, at]);

  const before = lessons[meta.index - 1];
  const after = lessons[meta.index + 1];
  const back = at > 1 ? hrefTo(meta.key, at - 1) : before ? hrefTo(before.key, 1) : '#/';
  const next = at < total ? hrefTo(meta.key, at + 1) : after ? hrefTo(after.key) : '#/';
  const nextLabel = at < total ? names[at] : after ? `Next lesson: ${after.title}` : 'Course home';

  useEffect(() => {
    setLast(hrefTo(meta.key, at));
    window.scrollTo(0, 0);
    // Move the reader to the new step, but don't steal focus on the first load.
    if (opened.current) main.current?.focus({ preventScroll: true });
    opened.current = true;
  }, [meta.key, at]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.metaKey || event.ctrlKey || event.altKey || target.closest('input,textarea,select,[contenteditable],[role=dialog]')) return;
      if (event.key === ']') window.location.hash = next;
      if (event.key === '[') window.location.hash = back;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, back]);

  return (
    <>
      <nav aria-label="Steps in this lesson" className="border-b">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="flex justify-between gap-3 pt-3 text-sm lg:hidden">
            <span className="font-medium">{names[at - 1] ?? ' '}</span>
            <span className="text-soft tabular-nums">{total ? `${at} of ${total}` : ''}</span>
          </p>
          <ol className="flex gap-1.5 py-1.5 lg:gap-1 lg:py-2">
            {names.map((name, i) => {
              const n = i + 1;
              const here = n === at;
              const ok = finished.includes(n);
              return (
                <li key={n} className="flex-1 lg:flex-none">
                  <a
                    href={hrefTo(meta.key, n)}
                    aria-current={here ? 'step' : undefined}
                    aria-label={`Step ${n}: ${name}${ok ? ', done' : ''}`}
                    className={cn('flex h-9 items-center justify-center gap-2 rounded-lg text-sm transition-colors lg:px-3', here ? 'font-medium lg:bg-muted' : 'text-soft hover:text-foreground lg:hover:bg-muted/60')}
                  >
                    <span aria-hidden className={cn('h-1.5 w-full rounded-full lg:hidden', here ? 'bg-foreground' : ok ? 'bg-good' : 'bg-border')} />
                    <span aria-hidden className={cn('hidden size-5 place-items-center rounded-full text-[11px] font-semibold tabular-nums lg:grid', ok ? 'bg-good text-card' : here ? 'bg-primary text-on-primary' : 'border border-strong')}>
                      {ok ? <Check className="size-3" strokeWidth={3.5} /> : n}
                    </span>
                    <span aria-hidden className="hidden lg:inline">{name}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      </nav>

      <main ref={main} tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pt-7 pb-12 outline-none sm:px-6 sm:pt-10">
        {failed && (
          <div className="grid justify-items-start gap-3 py-12">
            <h1 className="text-2xl font-semibold">This lesson didn’t load</h1>
            <p className="text-soft">Check your internet connection, then try again.</p>
            <Btn onClick={() => setTries(tries + 1)}>Try again</Btn>
          </div>
        )}
        {!lesson && !failed && <div role="status" aria-label="Loading the lesson" className="h-[60vh] animate-pulse rounded-2xl bg-muted/50" />}
        {lesson && (
          <div key={at} className="grid min-w-0 gap-6">
            <StepBoundary>
              <StepView lesson={lesson} index={at - 1} id={`${meta.key}/${at}`} isDone={isDone} onDone={onDone} />
            </StepBoundary>
          </div>
        )}
      </main>

      <div className="sticky bottom-0 z-10 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <a href={back} title="Shortcut: [" className={btnClass('ghost')}>
            <ArrowLeft aria-hidden />
            {at > 1 ? 'Back' : before ? 'Previous lesson' : 'Home'}
          </a>
          <a href={next} title="Shortcut: ]" className={btnClass(isDone ? 'primary' : 'outline', 'md', 'min-w-0 shrink')}>
            <span className="truncate">{lesson ? nextLabel : 'Next'}</span>
            <ArrowRight aria-hidden />
          </a>
        </div>
      </div>
    </>
  );
}
