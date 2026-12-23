import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import type { CodeStep, CodeViewProps, Control, ValuesOf } from '../types';
import { Btn, Card, Choice, Rich, Toggle } from '../ui/basics';
import { CodeLines, FileBar, findLines, linesOf } from '../ui/CodeLines';
import { Split, StepHead, type StepProps } from './shared';

type Values = ValuesOf<Record<string, Control>>;

export function Code({ step, onDone }: StepProps<CodeStep>) {
  const [values, setValues] = useState<Values>(() => Object.fromEntries(Object.entries(step.controls).map(([k, c]) => [k, c.initial])) as Values);
  const [index, setIndex] = useState(0);
  const frames = useMemo(() => step.frames(values), [step, values]);
  const at = Math.min(index, frames.length - 1);
  const frame = frames[at];
  const isLast = at === frames.length - 1;
  const lines = useMemo(() => linesOf(step.code), [step.code]);
  const View = step.View as ComponentType<CodeViewProps<Values>> | undefined;
  const controls = Object.entries(step.controls);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  useEffect(() => {
    if (isLast) done.current();
  }, [isLast]);

  const change = (key: string, next: boolean | string) => {
    setValues((old) => ({ ...old, [key]: next }) as Values);
    setIndex(0);
  };

  const player = (
    <Card className="overflow-hidden">
      <FileBar file={step.file} right={<span className="ml-auto shrink-0 text-[13px] whitespace-nowrap text-soft tabular-nums">Step {at + 1} of {frames.length}</span>} />
      <div className="grid gap-3 border-b p-4">
        <p aria-live="polite" className="min-h-[3.2em] text-[16px] sm:min-h-[3.2em]">
          <Rich>{frame.say}</Rich>
        </p>
        <div className="flex gap-2">
          <Btn onClick={() => setIndex(at - 1)} disabled={at === 0} aria-label="Previous line">
            <ArrowLeft aria-hidden />
          </Btn>
          <Btn variant={isLast ? 'outline' : 'primary'} onClick={() => setIndex(isLast ? 0 : at + 1)} className="min-w-36">
            {isLast ? <RotateCcw aria-hidden /> : null}
            {isLast ? 'Run it again' : 'Run next line'}
            {isLast ? null : <ArrowRight aria-hidden />}
          </Btn>
        </div>
      </div>
      <CodeLines bare code={step.code} lang={step.lang} active={findLines(lines, frame.at)} />
    </Card>
  );

  const side = (
    <>
      {controls.length > 0 && (
        <Card className="grid gap-2.5 p-4">
          <span className="text-sm font-medium text-soft">Change something, then run it again</span>
          {controls.map(([key, control]) =>
            control.type === 'toggle' ? (
              <Toggle key={key} label={control.label} checked={Boolean(values[key])} onChange={(next) => change(key, next)} />
            ) : (
              <Choice key={key} label={control.label} options={control.options} value={String(values[key])} onChange={(next) => change(key, next)} />
            ),
          )}
        </Card>
      )}
      {frame.vars && (
        <Card className="p-4">
          <span className="text-sm font-medium text-soft">Right now</span>
          <dl className="mt-2 grid gap-1.5 font-mono text-[13.5px]">
            {Object.entries(frame.vars).filter(([, value]) => value !== undefined).map(([name, value]) => (
              <div key={`${name}=${value}`} className="flex animate-rise flex-wrap justify-between gap-x-4">
                <dt className="text-soft">{name}</dt>
                <dd className="[overflow-wrap:anywhere]">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}
      {View && <View values={values} index={at} frame={frame} isLast={isLast} />}
    </>
  );

  return (
    <>
      <StepHead title={step.title} intro={step.intro} simulated={step.simulated} />
      {controls.length || frame.vars || View ? <Split left={player} right={side} /> : player}
      {step.more && (
        <details className="rounded-2xl border bg-card px-4 py-3">
          <summary className="font-medium">{step.more.title}</summary>
          <div className="mt-3 grid min-w-0 gap-3">
            <p className="max-w-[68ch] text-soft">
              <Rich>{step.more.body}</Rich>
            </p>
            {step.more.code && <CodeLines code={step.more.code} lang={step.more.lang ?? step.lang} />}
          </div>
        </details>
      )}
    </>
  );
}
