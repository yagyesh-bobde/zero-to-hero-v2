import { Lightbulb } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import type { CheckResult } from '../engine/driver';
import { readDraft, saveDraft } from '../storage';
import type { Lang, LinesStep, TextStep, WriteStep } from '../types';
import { Btn, Card, Note, Rich } from '../ui/basics';
import { CodeLines, FileBar } from '../ui/CodeLines';
import { cn } from '../ui/cn';
import { CheckList } from './Checks';
import { Preview, useRunner } from './Runner';
import { Split, StepHead, type StepProps } from './shared';

const Editor = lazy(() => import('../ui/Editor'));

function useDraft(id: string, starter: string) {
  const [text, setText] = useState(() => readDraft(id) ?? starter);
  return [
    text,
    (next: string) => {
      setText(next);
      saveDraft(id, next === starter ? null : next);
    },
  ] as const;
}

function Pad({ file, lang, text, setText, starter }: { file?: string; lang: Lang; text: string; setText: (next: string) => void; starter: string }) {
  return (
    <Card className="overflow-hidden bg-code focus-within:border-strong focus-within:ring-2 focus-within:ring-ring/35">
      <FileBar
        file={file}
        right={
          <Btn variant="ghost" size="sm" className="-mr-2 ml-auto" onClick={() => setText(starter)}>
            Start over
          </Btn>
        }
      />
      <Suspense
        fallback={
          <pre data-busy className="min-h-52 overflow-hidden py-3 pl-12 font-mono text-[16px] leading-[1.7] lg:text-[14px]">{text}</pre>
        }
      >
        <Editor value={text} onChange={setText} lang={lang} label="Your code. Press Escape, then Tab, to leave." />
      </Suspense>
    </Card>
  );
}

function Help({ hints, answer, lang }: { hints: readonly string[]; answer: string; lang: Lang }) {
  const [shown, setShown] = useState(0);
  const [open, setOpen] = useState(false);
  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-wrap gap-2">
        <Btn size="sm" onClick={() => setShown(Math.min(shown + 1, hints.length))} disabled={shown === hints.length}>
          <Lightbulb aria-hidden />
          {shown === 0 ? 'Give me a hint' : shown === hints.length ? 'No more hints' : 'Another hint'}
        </Btn>
        <Btn size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Hide the answer' : 'Show the answer'}
        </Btn>
      </div>
      {shown > 0 && (
        <ol aria-live="polite" className="grid gap-2">
          {hints.slice(0, shown).map((hint, i) => (
            <li key={i} className="animate-rise rounded-xl border border-warn-line bg-warn-bg px-3.5 py-2.5 text-[15px] text-warn">
              <strong className="font-semibold">Hint {i + 1}. </strong>
              <Rich>{hint}</Rich>
            </li>
          ))}
        </ol>
      )}
      {open && (
        <div className="grid min-w-0 animate-rise gap-2">
          <p className="text-sm text-soft">One good answer. Yours can look different and still pass.</p>
          <CodeLines code={answer} lang={lang} />
        </div>
      )}
    </div>
  );
}

export function Write({ step, id, onDone }: StepProps<WriteStep>) {
  const [text, setText] = useDraft(id, step.starter);
  const runner = useRunner(step.run, text);
  const { outcome } = runner;
  const passed = outcome?.state === 'checked' && outcome.passed;
  useEffect(() => {
    if (passed) onDone();
  }, [passed, onDone]);
  const count = outcome?.state === 'checked' ? outcome.results.filter((r) => r.ok).length : 0;
  return (
    <>
      <StepHead title={step.title} intro={step.task} />
      <Split
        wide
        left={
          <>
            <Pad file={step.file} lang="jsx" text={text} setText={setText} starter={step.starter} />
            <Note live tone={passed ? 'good' : 'plain'}>
              {outcome === null ? 'Getting ready…' : outcome.state === 'stopped' ? outcome.message : passed ? <Rich>{step.passed}</Rich> : `${count} of ${step.run.checks.length} checks pass. They run by themselves while you type.`}
            </Note>
            <Help hints={step.hints} answer={step.answer} lang="jsx" />
          </>
        }
        right={
          <>
            <Preview runner={runner} spec={step.run} />
            {outcome?.state === 'checked' && <CheckList results={outcome.results} />}
          </>
        }
      />
    </>
  );
}

export function runTextChecks(step: Pick<TextStep, 'checks'>, text: string): CheckResult[] {
  return step.checks.map(({ name, test }) => {
    const said = test(text);
    return said === true ? { name, ok: true } : { name, ok: false, message: said };
  });
}

export function WriteText({ step, id, onDone }: StepProps<TextStep>) {
  const [text, setText] = useDraft(id, step.starter);
  const results = runTextChecks(step, text);
  const passed = results.every((r) => r.ok);
  useEffect(() => {
    if (passed) onDone();
  }, [passed, onDone]);
  const { View } = step;
  return (
    <>
      <StepHead title={step.title} intro={step.task} simulated={step.simulated} />
      <Split
        wide
        left={
          <>
            <Pad file={step.file} lang={step.lang} text={text} setText={setText} starter={step.starter} />
            {passed && (
              <Note live tone="good">
                <Rich>{step.passed}</Rich>
              </Note>
            )}
            <Help hints={step.hints} answer={step.answer} lang={step.lang} />
          </>
        }
        right={
          <>
            {View && <View text={text} passed={results.filter((r) => r.ok).map((r) => r.name)} done={passed} />}
            <CheckList results={results} />
          </>
        }
      />
    </>
  );
}

export function WriteLines({ step, id, onDone }: StepProps<LinesStep>) {
  const [raw, setRaw] = useDraft(id, '[]');
  let values: string[] = [];
  try {
    const data: unknown = JSON.parse(raw);
    if (Array.isArray(data)) values = data.map(String);
  } catch {
    /* an old or broken draft: start clean */
  }
  const said = step.lines.map((line, i) => (values[i]?.trim() ? line.check(values[i].trim()) : null));
  const right = said.filter((s) => s === true).length;
  const passed = right === step.lines.length;
  useEffect(() => {
    if (passed) onDone();
  }, [passed, onDone]);
  const [open, setOpen] = useState(false);
  return (
    <>
      <StepHead title={step.title} intro={step.task} simulated={step.simulated} />
      <ol className="grid max-w-3xl min-w-0 gap-4">
        {step.lines.map((line, i) => (
          <li key={i} className="grid min-w-0 gap-2">
            <label htmlFor={`${id}-${i}`} className="text-[16px]">
              <span className="mr-2 font-semibold text-soft tabular-nums">{i + 1}</span>
              <Rich>{line.ask}</Rich>
            </label>
            <input
              id={`${id}-${i}`}
              value={values[i] ?? ''}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              onChange={(event) => {
                const next = step.lines.map((_, j) => values[j] ?? '');
                next[i] = event.target.value;
                setRaw(JSON.stringify(next));
              }}
              className={cn('min-h-12 w-full min-w-0 rounded-xl border-2 bg-code px-3.5 font-mono text-base sm:text-[14px]', said[i] === true && 'border-good-line')}
            />
            <p aria-live="polite" className={cn('text-[15px]', said[i] === true ? 'text-good' : 'text-soft')}>
              {said[i] === true ? 'Correct.' : said[i] ? <Rich>{String(said[i])}</Rich> : null}
            </p>
          </li>
        ))}
      </ol>
      <div className="grid max-w-3xl min-w-0 gap-3">
        <Note live tone={passed ? 'good' : 'plain'}>
          {passed ? <Rich>{step.passed}</Rich> : `${right} of ${step.lines.length} lines are right.`}
        </Note>
        <div className="flex flex-wrap gap-2">
          <Btn size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? 'Hide the answers' : 'Show the answers'}
          </Btn>
          <Btn size="sm" variant="ghost" onClick={() => setRaw('[]')}>
            Start over
          </Btn>
        </div>
        {open && <CodeLines code={step.lines.map((l) => l.answer).join('\n')} lang={step.lang} />}
      </div>
    </>
  );
}
