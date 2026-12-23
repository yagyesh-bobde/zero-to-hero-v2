import { ArrowRight, Check, ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { readDraft, saveDraft } from '../storage';
import type { Lesson } from '../types';
import { Btn, Card, Rich } from '../ui/basics';
import { related } from '../related';
import { Split, StepHead } from './shared';

export function Recap({ lesson, id, onDone }: { lesson: Lesson; id: string; onDone: () => void }) {
  const [text, setText] = useState(() => readDraft(id) ?? '');
  const [open, setOpen] = useState(false);
  const { recap, words } = lesson;
  // `id` is "part/lesson/step".
  const further = related[id.split('/').slice(0, 2).join('/')];
  useEffect(onDone, [onDone]);
  return (
    <>
      <StepHead title="What to remember" intro={`Now you can ${lesson.goal}`} />
      <Split
        left={
          <>
            <Card className="p-4 sm:p-5">
              <ul className="grid gap-3">
                {recap.points.map((point) => (
                  <li key={point} className="flex gap-3">
                    <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-good-bg text-good">
                      <Check aria-hidden className="size-3.5" strokeWidth={3} />
                    </span>
                    <span className="min-w-0">
                      <Rich>{point}</Rich>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="grid gap-3 p-4 sm:p-5">
              <span className="text-sm font-medium text-soft">Say it in your own words</span>
              <label htmlFor="explain" className="text-[19px] leading-snug font-semibold">
                <Rich>{recap.explain.ask}</Rich>
              </label>
              <textarea
                id="explain"
                value={text}
                placeholder="Type two or three sentences, as if a teammate asked you."
                onChange={(event) => {
                  setText(event.target.value);
                  saveDraft(id, event.target.value || null);
                }}
                className="min-h-28 w-full resize-y rounded-xl border bg-code p-3.5 text-base placeholder:text-soft/80"
              />
              <Btn className="justify-self-start" aria-expanded={open} onClick={() => setOpen(!open)}>
                {open ? 'Hide our answer' : 'Compare with our answer'}
              </Btn>
              {open && (
                <p className="animate-rise rounded-xl border bg-muted px-4 py-3">
                  <Rich>{recap.explain.answer}</Rich>
                </p>
              )}
              <p className="text-sm text-soft">Nobody grades this one. Compare the two yourself: did you name the cause, and what a person would see?</p>
            </Card>
          </>
        }
        right={
          <>
            {further && (
              <Card className="p-4 sm:p-5">
                <h2 className="text-sm font-medium text-soft">Go further</h2>
                <ul className="mt-2 grid">
                  {further.map((link) => (
                    <li key={link.href}>
                      <a href={link.href} className="flex min-h-10 items-center justify-between gap-3 py-1 text-[15px] font-medium hover:underline hover:underline-offset-4">
                        {link.title}
                        <ArrowRight aria-hidden className="size-4 shrink-0 text-soft" />
                      </a>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            <Card className="p-4 sm:p-5">
              <h2 className="text-sm font-medium text-soft">Words from this lesson</h2>
              <dl className="mt-3 grid gap-3">
                {words.map(([word, meaning]) => (
                  <div key={word}>
                    <dt className="font-semibold">
                      <Rich>{word}</Rich>
                    </dt>
                    <dd className="text-[15px] text-soft">
                      <Rich>{meaning}</Rich>
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
            <Card className="p-4 sm:p-5">
              <h2 className="text-sm font-medium text-soft">Where this comes from</h2>
              <ul className="mt-2 grid">
                {recap.sources.map((source) => (
                  <li key={source.url}>
                    <a href={source.url} target="_blank" rel="noreferrer" className="flex min-h-10 items-center justify-between gap-3 py-1 text-[15px] underline decoration-strong underline-offset-4 hover:decoration-foreground">
                      {source.title}
                      <ExternalLink aria-label="opens in a new tab" className="size-4 shrink-0 text-soft" />
                    </a>
                  </li>
                ))}
              </ul>
              {recap.versions && (
                <p className="mt-3 border-t pt-3 text-sm text-soft">
                  <Rich>{recap.versions}</Rich>
                </p>
              )}
            </Card>
          </>
        }
      />
    </>
  );
}
