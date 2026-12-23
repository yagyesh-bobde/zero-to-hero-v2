import { Bug, GitPullRequest } from 'lucide-react';
import { useRef, useState } from 'react';
import type { ReviewStep } from '../types';
import { Card, Note, Rich } from '../ui/basics';
import { cn } from '../ui/cn';
import { FileBar, linesOf, Tokens, useMoreToSee } from '../ui/CodeLines';
import { Questions } from './Questions';
import { Split, StepHead, type StepProps } from './shared';

export const diffLines = (diff: string) => linesOf(diff).map((line) => ({ sign: line[0] ?? ' ', text: line.slice(2) }));
export const isBugLine = (step: ReviewStep, text: string) => [step.bug.line].flat().some((part) => text.includes(part));

export function Review({ step, isDone, onDone }: StepProps<ReviewStep>) {
  const lines = diffLines(step.diff);
  const [picked, setPicked] = useState<number | null>(null);
  const [answered, setAnswered] = useState(isDone);
  const box = useRef<HTMLDivElement>(null);
  useMoreToSee(box);
  const found = picked !== null && isBugLine(step, lines[picked].text);
  const missed = picked !== null && !found ? (Object.entries(step.bug.missAt ?? {}).find(([part]) => lines[picked].text.includes(part))?.[1] ?? step.bug.miss) : null;

  const diff = (
    <Card className="overflow-hidden">
      <div className="grid gap-1 border-b p-4">
        <div className="flex items-start gap-2.5">
          <GitPullRequest aria-hidden className="mt-1 size-[18px] shrink-0 text-good" />
          <h2 className="text-[17px] leading-snug font-semibold">
            <Rich>{step.pr.title}</Rich>
          </h2>
        </div>
        <p className="text-[15px] text-soft">
          <Rich>{step.pr.body}</Rich>
        </p>
      </div>
      <FileBar file={step.file} />
      {!found && (
        <p className="border-b px-4 py-2.5 text-[15px] font-medium lg:hidden">
          <Rich>{step.bug.ask ?? 'Tap the line that causes the problem.'}</Rich>
        </p>
      )}
      <div ref={box} role="group" aria-label="Changed lines" className="overflow-x-auto bg-code py-2 font-mono text-[12.5px] leading-[1.7] sm:text-[13px]">
        <div className="w-max min-w-full">
          {lines.map((line, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={picked === i}
              disabled={found && picked !== i}
              onClick={() => setPicked(i)}
              className={cn(
                'flex min-h-7 w-full items-center border-l-[3px] border-transparent pr-4 text-left whitespace-pre transition-[filter,background-color] enabled:hover:brightness-95 dark:enabled:hover:brightness-125',
                line.sign === '+' && 'bg-good-bg',
                line.sign === '-' && 'bg-bad-bg',
                line.sign === ' ' && 'enabled:hover:bg-muted',
                picked === i && (found ? 'border-bad ring-2 ring-bad ring-inset' : 'border-strong ring-1 ring-strong ring-inset'),
              )}
            >
              <span className={cn('w-8 shrink-0 text-center select-none', line.sign === '+' ? 'text-good' : line.sign === '-' ? 'text-bad' : 'text-soft')}>
                {line.sign === '-' ? '−' : line.sign}
              </span>
              <span>{line.text ? <Tokens text={line.text} lang={step.lang} /> : ' '}</span>
            </button>
          ))}
        </div>
      </div>
    </Card>
  );

  return (
    <>
      <StepHead title={step.title} intro="Green lines with a + are new. Red lines with a − are gone. It looks fine at first. Would you merge it?" />
      <Split
        wide
        left={diff}
        right={
          <>
            {!found && (
              <Card className="hidden gap-2 p-5 lg:grid">
                <span className="flex items-center gap-2 text-sm font-medium text-soft">
                  <Bug aria-hidden className="size-4" />
                  Find the bug
                </span>
                <p className="text-[19px] leading-snug font-semibold">
                  <Rich>{step.bug.ask ?? 'Tap the line that causes the problem.'}</Rich>
                </p>
              </Card>
            )}
            <div aria-live="polite" className="empty:hidden">
              {found && (
                <Note tone="good" className="animate-rise">
                  <strong className="font-semibold">Found it. </strong>
                  <Rich>{step.bug.why}</Rich>
                </Note>
              )}
              {missed && (
                <Note key={picked} tone="bad" className="animate-rise">
                  <strong className="font-semibold">Not this line. </strong>
                  <Rich>{missed}</Rich>
                </Note>
              )}
            </div>
            {found && (
              <Questions
                questions={step.questions}
                lang={step.lang}
                onDone={() => {
                  setAnswered(true);
                  onDone();
                }}
              />
            )}
            {found && answered && (
              <Note tone="info" className="animate-rise">
                <strong className="font-semibold">Next time you review: </strong>
                <Rich>{step.takeaway}</Rich>
              </Note>
            )}
          </>
        }
      />
    </>
  );
}
