import { Check, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Lang, Question } from '../types';
import { Badge, Btn, Card, Note, Rich } from '../ui/basics';
import { cn } from '../ui/cn';
import { CodeLines } from '../ui/CodeLines';

/** One question at a time. Each answer says why. You move on once you get it right. */
export function Questions({ questions, lang, onDone }: { questions: Question[]; lang: Lang; onDone: () => void }) {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const head = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const question = questions[at];
  const last = picked.at(-1);
  const solved = last === question.right;
  const isEnd = at === questions.length - 1;

  useEffect(() => {
    if (moved.current) head.current?.focus({ preventScroll: true });
  }, [at]);

  return (
    <Card className="grid gap-4 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-soft">
          Question {at + 1} of {questions.length}
        </span>
        {solved && isEnd && <Badge tone="good">All done</Badge>}
      </div>
      <h2 ref={head} tabIndex={-1} className="text-[19px] leading-snug font-semibold outline-none">
        <Rich>{question.ask}</Rich>
      </h2>
      {question.code && <CodeLines code={question.code} lang={question.lang ?? lang} />}
      <div className="grid gap-2">
        {question.options.map(([answer], i) => {
          const tried = picked.includes(i);
          const right = tried && i === question.right;
          return (
            <button
              key={i}
              type="button"
              disabled={solved && !right}
              onClick={() => {
                if (solved) return;
                setPicked([...picked.filter((p) => p !== i), i]);
                if (i === question.right && isEnd) onDone();
              }}
              className={cn(
                'flex min-h-12 items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors',
                !tried && 'hover:border-strong hover:bg-muted disabled:opacity-55',
                right && 'border-good-line bg-good-bg text-good',
                tried && !right && 'border-bad-line bg-bad-bg text-bad',
              )}
            >
              <span className="min-w-0 [overflow-wrap:anywhere]">
                <Rich>{answer}</Rich>
              </span>
              {right && <Check aria-label="Right" className="size-5 shrink-0" />}
              {tried && !right && <X aria-label="Not this one" className="size-5 shrink-0" />}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {last !== undefined && (
          <Note key={last} tone={solved ? 'good' : 'bad'} className="animate-rise">
            <strong className="font-semibold">{solved ? 'Yes. ' : 'Not this one. '}</strong>
            <Rich>{question.options[last][1]}</Rich>
          </Note>
        )}
      </div>
      {solved && !isEnd && (
        <Btn
          variant="primary"
          className="justify-self-start"
          onClick={() => {
            moved.current = true;
            setAt(at + 1);
            setPicked([]);
          }}
        >
          Next question
        </Btn>
      )}
    </Card>
  );
}
