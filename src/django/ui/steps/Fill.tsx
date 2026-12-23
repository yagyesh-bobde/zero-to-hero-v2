import { useMemo, useState } from 'react';
import { bootLab } from '../../engine/client';
import { checkLabels, fillTemplate, specFor, templateLines } from '../../engine/exercise';
import { readDraft, saveDraft } from '../../storage';
import type { FillStep } from '../../types';
import { CodeCard, hang } from '../Code';
import { FileTabs } from '../FileTabs';
import { paint } from '../highlight';
import { LabWait } from '../LabStatus';
import { Checks, ErrorCard, Output } from '../Results';
import { Rich } from '../rich';
import { StepHead, type StepProps } from '../StepShell';
import { useRun } from '../useRun';

function readGaps(id: string, count: number): string[] {
  try {
    const v: unknown = JSON.parse(readDraft(id) ?? '[]');
    return Array.from({ length: count }, (_, i) => (Array.isArray(v) && typeof v[i] === 'string' ? v[i] : ''));
  } catch {
    return Array.from({ length: count }, () => '');
  }
}

export default function Fill({ step, id, onDone }: StepProps<FillStep>) {
  const [values, setValues] = useState(() => readGaps(id, step.gaps.length));
  const { result, busy, problem, stale, run, runSoon, clear } = useRun(onDone);
  const lines = useMemo(() => templateLines(step.template), [step]);
  const labels = useMemo(() => checkLabels(step.checks), [step]);
  const full = values.every((v) => v.trim());
  const spec = (now: string[]) => specFor(step.lab, fillTemplate(step, now.map((v) => v.trim())), step.checks);

  const change = (i: number, text: string) => {
    const next = values.map((v, j) => (j === i ? text : v));
    setValues(next);
    saveDraft(id, JSON.stringify(next));
    if (next.every((v) => v.trim())) runSoon(spec(next), 550);
    else clear();
  };
  const show = () => {
    const next = step.gaps.map((g) => g.answer);
    setValues(next);
    saveDraft(id, JSON.stringify(next));
    void run(spec(next));
  };
  const reset = () => {
    setValues(step.gaps.map(() => ''));
    saveDraft(id, null);
    clear();
  };

  const tip = step.gaps.map((g, i) => g.tips?.find(([p]) => values[i].trim() && p.test(values[i].trim()))?.[1]);
  const firstTip = tip.findIndex(Boolean);
  const firstEmpty = values.findIndex((v) => !v.trim());
  const passed = Boolean(result?.ok) && !stale;
  return (
    <>
      <StepHead step={step} />
      <div className="work">
        <div className="work-code">
          <FileTabs main={step.lab.file ?? 'main.py'} given={step.lab.given} django={step.lab.django}>
            <CodeCard>
              <div className="code fill" tabIndex={-1}>
                {lines.map((parts, i) => (
                  <div key={i} className="ln">
                    <span className="no" aria-hidden="true">{i + 1}</span>
                    <span className="tx" style={hang(typeof parts[0] === 'string' ? parts[0] : '')}>
                      {parts.map((p, j) => typeof p === 'string'
                        ? <span key={j}>{paint(p)[0]}</span>
                        : <GapInput key={j} n={p} value={values[p]} size={Math.max(step.gaps[p].answer.length, values[p].length, 3)} state={passed ? 'good' : tip[p] ? 'bad' : ''} onChange={(t) => change(p, t)} onEnter={() => full && void run(spec(values))} />)}
                      {!parts.length && ' '}
                    </span>
                  </div>
                ))}
              </div>
            </CodeCard>
          </FileTabs>
          <div className="work-buttons">
            <button className="btn ghost" onClick={show}>Show the answer</button>
            <button className="btn ghost" onClick={reset} disabled={values.every((v) => !v)}>Start over</button>
          </div>
        </div>
        <div className="work-out">
          <div className={`tell ${passed ? 'good' : firstTip >= 0 ? 'bad' : ''}`} role="status">
            {passed ? <Rich text={step.done} />
              : firstTip >= 0 ? <Rich text={`Gap ${firstTip + 1}: ${tip[firstTip]}`} />
              : firstEmpty >= 0 ? <Rich text={`Gap ${firstEmpty + 1}: ${step.gaps[firstEmpty].hint}`} />
              : busy || stale ? 'Running your version.' : 'Look at the checks below. Something is not right yet.'}
          </div>
          {full && <LabWait django={step.lab.django} />}
          {problem && <p className="err" role="alert">{problem}</p>}
          <Checks labels={labels} results={full ? result?.checks : undefined} stale={stale || busy} />
          {full && result?.error && <ErrorCard error={result.error} />}
          {full && result && <Output result={result} />}
        </div>
      </div>
    </>
  );
}

function GapInput({ n, value, size, state, onChange, onEnter }: { n: number; value: string; size: number; state: string; onChange: (t: string) => void; onEnter: () => void }) {
  return (
    <span className="gap">
      <input value={value} size={Math.min(size + 1, 34)} className={state} aria-label={`Gap ${n + 1}`} placeholder={String(n + 1)} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
        onFocus={bootLab} onChange={(e) => onChange(e.target.value.replace(/[“”]/g, '"').replace(/[‘’]/g, "'"))} onKeyDown={(e) => e.key === 'Enter' && onEnter()} />
    </span>
  );
}
