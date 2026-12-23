import { useEffect, useMemo, useState } from 'react';
import type { FillStep } from '../types';
import type { RunSpec } from '../engine/run';
import { readDraft, saveDraft } from '../storage';
import { Btn, Note, Rich } from '../ui/basics';
import { CodeLines, Tokens } from '../ui/CodeLines';
import { cn } from '../ui/cn';
import { answersOf, fillCode, GAP, gapHelp, gapNames, isRight } from './gaps';
import { Preview, useRunner } from './Runner';
import { Split, StepHead, type StepProps } from './shared';

function parse(raw: string | null): Record<string, string> {
  try {
    const data: unknown = JSON.parse(raw ?? '{}');
    return data && typeof data === 'object' ? (Object.fromEntries(Object.entries(data).filter(([, v]) => typeof v === 'string')) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function useGaps(step: FillStep, id: string) {
  const [values, setValues] = useState(() => parse(readDraft(id)));
  const set = (next: Record<string, string>) => {
    setValues(next);
    saveDraft(id, JSON.stringify(next));
  };
  const names = useMemo(() => gapNames(step), [step]);
  const right = Object.fromEntries(names.map((name) => [name, isRight(step.gaps[name], values[name] ?? '', step.lang)]));
  return { values, set, names, right };
}
type Gaps = ReturnType<typeof useGaps>;

function GapCode({ step, gaps, passed }: { step: FillStep; gaps: Gaps; passed: boolean }) {
  return (
    <CodeLines
      wrap
      code={step.code}
      lang={step.lang}
      file={step.file}
      renderLine={(line) => {
        if (!line.includes('[[')) return undefined;
        return line.split(GAP).map((part, i) => {
          if (i % 2 === 0) return <Tokens key={i} text={part} lang={step.lang} />;
          const number = gaps.names.indexOf(part) + 1;
          const value = gaps.values[part] ?? '';
          return (
            <input
              key={i}
              aria-label={`Gap ${number}`}
              placeholder={`gap ${number}`}
              value={value}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              onChange={(event) => gaps.set({ ...gaps.values, [part]: event.target.value })}
              style={{ width: `calc(${Math.max(6, step.gaps[part].answer.length, value.length) + 1}ch + 18px)` }}
              className={cn(
                'mx-0.5 max-w-full indent-0 rounded-md border-2 bg-card px-1.5 py-0 font-mono text-base leading-[1.6] placeholder:text-soft/60 sm:text-[13.5px]',
                Math.max(step.gaps[part].answer.length, value.length) > 24 && 'max-sm:px-1 max-sm:tracking-[-0.06em]',
                passed || gaps.right[part] ? 'border-good-line text-good' : 'border-info-line',
              )}
            />
          );
        });
      }}
    />
  );
}

function Tools({ step, gaps, passed, help }: { step: FillStep; gaps: Gaps; passed: boolean; help: string }) {
  return (
    <>
      <Note live tone={passed ? 'good' : 'plain'}>
        <Rich>{passed ? step.passed : help}</Rich>
      </Note>
      <div className="flex flex-wrap gap-2">
        <Btn size="sm" onClick={() => gaps.set(answersOf(step))} disabled={passed}>
          Show the answer
        </Btn>
        <Btn size="sm" variant="ghost" onClick={() => gaps.set({})}>
          Start over
        </Btn>
      </div>
    </>
  );
}

function FillRun({ step, id, onDone, spec }: StepProps<FillStep> & { spec: RunSpec }) {
  const gaps = useGaps(step, id);
  const runner = useRunner(spec, fillCode(step, gaps.values));
  const full = gaps.names.every((name) => gaps.values[name]?.trim());
  const passed = full && runner.outcome?.state === 'checked' && runner.outcome.passed;
  useEffect(() => {
    if (passed) onDone();
  }, [passed, onDone]);
  let help = gapHelp(step, gaps.values);
  if (full && runner.outcome) {
    const { outcome } = runner;
    const wrong = outcome.state === 'stopped' ? outcome.message : outcome.results.find((r) => !r.ok)?.message;
    const said = gaps.names.some((name) => !gaps.right[name] && step.gaps[name].say?.(gaps.values[name].trim()));
    if (!said && wrong) help = wrong;
  }
  return (
    <Split
      left={
        <>
          <GapCode step={step} gaps={gaps} passed={passed} />
          <Tools step={step} gaps={gaps} passed={passed} help={help ?? 'Checking…'} />
        </>
      }
      right={<Preview runner={runner} spec={spec} />}
    />
  );
}

function FillMatch({ step, id, onDone }: StepProps<FillStep>) {
  const gaps = useGaps(step, id);
  const passed = gaps.names.every((name) => gaps.right[name]);
  useEffect(() => {
    if (passed) onDone();
  }, [passed, onDone]);
  const left = (
    <>
      <GapCode step={step} gaps={gaps} passed={passed} />
      <Tools step={step} gaps={gaps} passed={passed} help={gapHelp(step, gaps.values) ?? ''} />
    </>
  );
  const { View } = step;
  return View ? <Split left={left} right={<View values={gaps.values} right={gaps.right} passed={passed} />} /> : <div className="grid min-w-0 gap-4">{left}</div>;
}

export function Fill(props: StepProps<FillStep>) {
  const { step } = props;
  return (
    <>
      <StepHead title={step.title} intro={step.intro} simulated={step.simulated} />
      {step.run ? <FillRun {...props} spec={step.run} /> : <FillMatch {...props} />}
    </>
  );
}
