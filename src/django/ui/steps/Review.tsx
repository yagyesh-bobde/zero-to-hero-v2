import { useMemo, useState } from 'react';
import { Bot, GitPullRequest } from 'lucide-react';
import { cleanCode, hang } from '../Code';
import { paint } from '../highlight';
import { Questions } from '../Questions';
import { Rich } from '../rich';
import { Moral, StepHead, type StepProps } from '../StepShell';
import type { ReviewStep } from '../../types';

export default function Review({ step, onDone, isDone }: StepProps<ReviewStep>) {
  const [tapped, setTapped] = useState<number | null>(null);
  const [found, setFound] = useState(false);
  const [finished, setFinished] = useState(false);
  const rows = useMemo(() => {
    const lines = cleanCode(step.diff).split('\n');
    const painted = paint(lines.map((l) => l.slice(1)).join('\n'), step.lang);
    return lines.map((l, i) => ({ sign: l[0] ?? ' ', text: l.slice(1), parts: painted[i] }));
  }, [step]);
  const tap = (line: number) => {
    setTapped(line);
    if (step.bug.includes(line)) setFound(true);
  };
  const wrong = tapped !== null && !step.bug.includes(tapped);
  return (
    <>
      <StepHead step={step} />
      <article className="pr">
        <header>
          <GitPullRequest size={20} aria-hidden="true" />
          <div>
            <h2>{step.pr}</h2>
            <p className="small"><Bot size={14} aria-hidden="true" /> opened by an AI agent</p>
          </div>
        </header>
        <p className="pr-claim"><Rich text={step.claim} /></p>
        <div className="pr-file">{step.file}</div>
        <div className="diff" role="group" aria-label="The change. Tap the line with the problem.">
          {rows.map((r, i) => {
            const line = i + 1;
            const kind = r.sign === '+' ? 'add' : r.sign === '-' ? 'del' : '';
            const state = found && step.bug.includes(line) ? 'hit' : tapped === line ? 'missed' : '';
            return (
              <button key={i} className={`dl ${kind} ${state}`} onClick={() => tap(line)} aria-label={`Line ${line}, ${kind === 'add' ? 'added' : kind === 'del' ? 'removed' : 'same as before'}: ${cleanCode(step.diff).split('\n')[i].slice(1).trim() || 'empty'}`}>
                <span className="sign" aria-hidden="true">{r.sign}</span>
                <span className="tx" style={hang(r.text)}>{r.parts.length ? r.parts : ' '}</span>
              </button>
            );
          })}
        </div>
      </article>
      <p className={`why review-why ${found ? 'good' : wrong ? 'bad' : ''}`} aria-live="polite">
        {found ? <><strong>Found it. </strong><Rich text={step.found} /></> : wrong ? <><strong>Not that line. </strong><Rich text={step.miss} /></> : 'Tap the line where the problem is.'}
      </p>
      {!found && <button className="link" onClick={() => { setTapped(step.bug[0]); setFound(true); }}>Show me the line</button>}
      {(found || isDone) && <Questions questions={step.questions} onDone={() => { setFinished(true); onDone(); }} />}
      {(finished || isDone) && <Moral><strong>When you review code like this, ask:</strong> <Rich text={step.ask} /></Moral>}
    </>
  );
}
