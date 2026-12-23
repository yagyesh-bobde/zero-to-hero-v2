import { useState } from 'react';
import { ArrowLeft, ArrowRight, Play } from 'lucide-react';
import { runLab, useLab, canRun } from '../../engine/client';
import { specFor, tidy } from '../../engine/exercise';
import type { RunResult } from '../../engine/protocol';
import type { CodeStep } from '../../types';
import { Code, CodeCard } from '../Code';
import { LabWait } from '../LabStatus';
import { ErrorCard, Output } from '../Results';
import { Rich } from '../rich';
import { StepHead, useKeys, type StepProps } from '../StepShell';
import { Dots } from './Watch';

export default function CodeWalk({ step, onDone }: StepProps<CodeStep>) {
  const [at, setAt] = useState(0);
  const [seen, setSeen] = useState(() => new Set([0]));
  const last = step.stops.length - 1;
  const go = (to: number) => {
    const next = Math.max(0, Math.min(last, to));
    const now = new Set(seen).add(next);
    setAt(next);
    setSeen(now);
    if (now.size === step.stops.length) onDone();
  };
  useKeys({ ArrowRight: () => go(at + 1), ArrowLeft: () => go(at - 1) });
  const stop = step.stops[at];
  return (
    <>
      <StepHead step={step} />
      <div className={`walk ${step.js ? 'with-js' : ''}`}>
        <CodeCard title={step.file ?? (step.lab?.file || undefined)} lang={step.lang}>
          <Code code={step.code} lang={step.lang} on={stop.line} stops={step.stops.map((s) => s.line)} onPick={go} />
        </CodeCard>
        <div className="walk-say">
          <div className="walk-nav">
            <button className="btn icon" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous line"><ArrowLeft size={18} /></button>
            <button className={`btn ${at < last ? 'play' : ''}`} onClick={() => go(at + 1)} disabled={at === last}>Next line <ArrowRight size={18} /></button>
            <Dots count={step.stops.length} at={at} onPick={go} />
          </div>
          <p aria-live="polite" key={at}><Rich text={stop.say} /></p>
          {stop.show && <pre className="now" key={`s${at}`}><span>Right now</span>{stop.show}</pre>}
        </div>
        {step.js && (
          <CodeCard title={step.jsTitle ?? 'The same idea in JavaScript'} lang="js">
            <Code code={step.js} lang="js" on={stop.js} />
          </CodeCard>
        )}
      </div>
      {step.lab && <RunReal step={step} />}
      {step.more?.map((m) => (
        <details className="more" key={m.title}>
          <summary>{m.title}</summary>
          <p><Rich text={m.text} /></p>
          {m.code && <CodeCard lang={m.lang}><Code code={m.code} lang={m.lang} /></CodeCard>}
        </details>
      ))}
    </>
  );
}

function RunReal({ step }: { step: CodeStep }) {
  const lab = useLab();
  const setup = step.lab!;
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [problem, setProblem] = useState('');
  const start = async () => {
    setBusy(true);
    setProblem('');
    try {
      setResult(await runLab(specFor(setup, tidy(step.code))));
    } catch (e) {
      setProblem(e instanceof Error ? e.message : String(e));
    }
    setBusy(false);
  };
  return (
    <section className="run-real">
      <div className="run-real-head">
        <button className="btn" onClick={start} disabled={busy}><Play size={16} /> {busy ? 'Running' : result ? 'Run it again' : 'Run it for real'}</button>
        <span className="small">{setup.django ? 'Real Django and a real SQLite database, inside this page.' : 'Real Python, inside this page.'}</span>
      </div>
      {busy && !canRun(lab, setup.django) && <LabWait django={setup.django} />}
      {problem && <p className="err" role="alert">{problem}</p>}
      {result?.error && <ErrorCard error={result.error} />}
      {result ? <Output result={result} /> : step.output && <div className="term"><span className="term-title">It prints</span><pre tabIndex={0}>{step.output.trim()}</pre></div>}
    </section>
  );
}
