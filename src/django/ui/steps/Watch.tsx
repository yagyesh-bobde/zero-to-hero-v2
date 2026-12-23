import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import type { WatchStep } from '../../types';
import { Blocks } from '../Blocks';
import { Rich } from '../rich';
import { Moral, StepHead, useKeys, type StepProps } from '../StepShell';

export default function Watch({ step, onDone }: StepProps<WatchStep>) {
  const [at, setAt] = useState(0);
  const last = step.scenes.length - 1;
  const go = (to: number) => {
    const next = Math.max(0, Math.min(last, to));
    setAt(next);
    if (next === last) onDone();
  };
  useKeys({ ArrowRight: () => go(at + 1), ArrowLeft: () => go(at - 1) });
  const scene = step.scenes[at];
  return (
    <>
      <StepHead step={step} />
      <section className="stage" aria-label="Demo">
        <div className="stage-top">
          <p className="stage-say" aria-live="polite"><Rich text={scene.say} /></p>
          <Dots count={step.scenes.length} at={at} onPick={go} />
        </div>
        <div className="stage-view" key={at === 0 ? 'start' : 'run'}><Blocks blocks={scene.view} scene={at} /></div>
        <div className="stage-foot">
          <button className="btn icon" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Back one scene"><ArrowLeft size={18} /></button>
          {at < last
            ? <button className="btn play" onClick={() => go(at + 1)}>{step.scenes[at + 1].button ?? 'Next'} <ArrowRight size={18} /></button>
            : <button className="btn" onClick={() => go(0)}><RotateCcw size={16} /> Watch again</button>}
        </div>
      </section>
      {at === last && <Moral><Rich text={step.moral} /></Moral>}
    </>
  );
}

export function Dots({ count, at, onPick }: { count: number; at: number; onPick: (n: number) => void }) {
  return (
    <div className="dots" aria-label={`${at + 1} of ${count}`} role="group">
      {Array.from({ length: count }, (_, i) => (
        <button key={i} className={i === at ? 'on' : i < at ? 'past' : ''} onClick={() => onPick(i)} aria-label={`Go to ${i + 1} of ${count}`} aria-current={i === at || undefined} />
      ))}
    </div>
  );
}
