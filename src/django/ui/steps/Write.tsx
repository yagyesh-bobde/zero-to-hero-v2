import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Footprints, Lightbulb, Play } from 'lucide-react';
import { bootLab } from '../../engine/client';
import { checkLabels, specFor, tidy } from '../../engine/exercise';
import type { TraceStep } from '../../engine/protocol';
import { readDraft, saveDraft } from '../../storage';
import type { WriteStep } from '../../types';
import { Code, CodeCard } from '../Code';
import { FileTabs } from '../FileTabs';
import { LabWait } from '../LabStatus';
import { Site } from '../Site';
import { Checks, ErrorCard, Output } from '../Results';
import { Rich } from '../rich';
import { StepHead, type StepProps } from '../StepShell';
import { useRun } from '../useRun';

const Editor = lazy(() => import('../Editor'));
const withoutComments = (code: string) => code.replace(/#.*$/gm, '');

export default function Write({ step, id, onDone }: StepProps<WriteStep>) {
  const starter = tidy(step.starter);
  const [code, setCode] = useState(() => readDraft(id) ?? starter);
  const [hints, setHints] = useState(0);
  const [answer, setAnswer] = useState(false);
  const [trace, setTrace] = useState<{ steps: TraceStep[]; at: number } | null>(null);
  const { result, busy, problem, stale, run, runSoon, clear } = useRun(onDone);
  const labels = useMemo(() => checkLabels(step.checks), [step]);
  const spec = (text: string) => specFor(step.lab, text, step.checks);
  const touched = code !== starter;

  useEffect(() => {
    bootLab();
    if (touched) void run(spec(code)); // show where they stopped last time
    // Only when the step opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const change = (text: string) => {
    if (text === code) return;
    setCode(text);
    setTrace(null);
    saveDraft(id, text === starter ? null : text);
    if (text === starter) clear();
    else runSoon(spec(text), 900);
  };
  const walk = async () => {
    const { runLab } = await import('../../engine/client');
    try {
      const r = await runLab({ ...spec(code), checks: undefined, trace: true });
      setTrace({ steps: r.trace, at: 0 });
    } catch { /* the normal run already shows the problem */ }
  };
  const tips = touched ? (step.tips ?? []).filter(([p]) => p.test(withoutComments(code))).map(([, say]) => say) : [];
  const passed = Boolean(result?.ok) && !stale;
  const here = trace?.steps[trace.at];
  return (
    <>
      <StepHead step={step} />
      <div className="work">
        <div className="work-code">
          <FileTabs main={step.lab.file ?? 'main.py'} given={step.lab.given} django={step.lab.django}>
            <div className="code-card is-editor">
              <Suspense fallback={<Code code={code} />}>
                <Editor value={code} onChange={change} onRun={() => void run(spec(code))} label="Your code"
                  mark={here ? { line: here.line, kind: 'step' } : result?.error?.line && !stale ? { line: result.error.line, kind: 'error' } : null} />
              </Suspense>
            </div>
          </FileTabs>
          <div className="work-buttons">
            <button className="btn play" onClick={() => void run(spec(code))} disabled={busy}><Play size={16} /> {busy ? 'Running' : 'Run'}</button>
            <button className="btn" onClick={() => setHints(Math.min(hints + 1, step.hints.length))} disabled={hints === step.hints.length}><Lightbulb size={16} /> Hint</button>
            {!step.lab.django && <button className="btn" onClick={() => void walk()} disabled={busy}><Footprints size={16} /> Step through</button>}
            <button className="btn ghost" onClick={() => setAnswer(!answer)} aria-expanded={answer}>{answer ? 'Hide the answer' : 'Show the answer'}</button>
            <button className="btn ghost" onClick={() => { change(starter); setHints(0); }} disabled={!touched}>Start over</button>
          </div>
          {trace && <Tracer trace={trace} onMove={(at) => setTrace({ ...trace, at })} onClose={() => setTrace(null)} />}
          {hints > 0 && <ol className="hints">{step.hints.slice(0, hints).map((h) => <li key={h}><Rich text={h} /></li>)}</ol>}
          {answer && <CodeCard title="One right answer"><Code code={step.answer} /></CodeCard>}
        </div>
        <div className="work-out">
          <LabWait django={step.lab.django} />
          {problem && <p className="err" role="alert">{problem}</p>}
          {passed && <div className="tell good" role="status"><Rich text={step.done} /></div>}
          {!passed && tips.map((t) => <div className="tell bad" key={t}><Rich text={t} /></div>)}
          {result?.error && <ErrorCard error={result.error} />}
          <Checks labels={labels} results={touched && !result?.error ? result?.checks : undefined} stale={stale || busy} />
          {result && <Output result={result} />}
        </div>
      </div>
      {step.lab.site && passed && <Site start={step.lab.site} />}
    </>
  );
}

function Tracer({ trace, onMove, onClose }: { trace: { steps: TraceStep[]; at: number }; onMove: (at: number) => void; onClose: () => void }) {
  const { steps, at } = trace;
  if (!steps.length) return <p className="tell">Nothing ran, so there is nothing to step through.</p>;
  const vars = Object.entries(steps[at].vars);
  return (
    <section className="tracer" aria-label="Step through your code">
      <div className="tracer-top">
        <button className="btn icon" onClick={() => onMove(Math.max(0, at - 1))} disabled={at === 0} aria-label="Step back"><ArrowLeft size={18} /></button>
        <button className="btn icon" onClick={() => onMove(Math.min(steps.length - 1, at + 1))} disabled={at === steps.length - 1} aria-label="Step forward"><ArrowRight size={18} /></button>
        <input type="range" min={0} max={steps.length - 1} value={at} onChange={(e) => onMove(Number(e.target.value))} aria-label="Step" />
        <span className="small">{at + 1} / {steps.length}</span>
        <button className="btn ghost" onClick={onClose}>Close</button>
      </div>
      <p className="small">About to run line {steps[at].line}. {vars.length ? 'Values so far:' : 'No values yet.'}</p>
      {vars.length > 0 && <div className="vars"><dl>{vars.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl></div>}
    </section>
  );
}
