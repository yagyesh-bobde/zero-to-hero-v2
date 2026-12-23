import { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { Question } from '../types';
import { Code, CodeCard } from './Code';
import { Rich } from './rich';

/** A steady mixed order, so the right answer is not always in the same place. */
export function mixed(q: Question): Question['options'] {
  const score = (text: string) => {
    let h = 2166136261;
    for (const c of q.ask + text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  };
  return [...q.options].sort((a, b) => score(a.text) - score(b.text));
}

export function Questions({ questions, onDone }: { questions: Question[]; onDone: () => void }) {
  const [right, setRight] = useState<Set<number>>(new Set());
  return (
    <div className="questions">
      {questions.map((q, i) => (
        <QuestionCard key={i} q={q} number={questions.length > 1 ? i + 1 : undefined} onRight={() => {
          const next = new Set(right).add(i);
          setRight(next);
          if (next.size === questions.length) onDone();
        }} />
      ))}
    </div>
  );
}

function QuestionCard({ q, number, onRight }: { q: Question; number?: number; onRight: () => void }) {
  const options = useMemo(() => mixed(q), [q]);
  const [picked, setPicked] = useState<number | null>(null);
  const choice = picked === null ? null : options[picked];
  return (
    <section className="q">
      <h2>{number && <span className="q-no">{number}</span>}<span><Rich text={q.ask} /></span></h2>
      {q.code && <CodeCard lang={q.lang}><Code code={q.code} lang={q.lang} /></CodeCard>}
      <div className="opts" role="group" aria-label="Answers">
        {options.map((o, i) => (
          <button key={o.text} className={picked === i ? (o.right ? 'right' : 'wrong') : ''} aria-pressed={picked === i} onClick={() => {
            setPicked(i);
            if (o.right) onRight();
          }}>
            <span className="opt-mark" aria-hidden="true">{picked === i ? (o.right ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />) : String.fromCharCode(65 + i)}</span>
            <span><Rich text={o.text} /></span>
          </button>
        ))}
      </div>
      <p className={`why ${choice ? (choice.right ? 'good' : 'bad') : ''}`} aria-live="polite">
        {choice && <><strong>{choice.right ? 'Yes. ' : 'Not this one. '}</strong><Rich text={choice.why} /></>}
      </p>
    </section>
  );
}
