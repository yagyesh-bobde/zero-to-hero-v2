import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, FlaskConical } from 'lucide-react';
import { Rich } from '../ui/rich';

export interface SimProps { onDone: () => void }

/** Goals stay ticked once you reach them, even if you change the setup after. */
export function useGoals(goals: { text: string; met: boolean }[], onDone: () => void) {
  const [met, setMet] = useState<boolean[]>(() => goals.map(() => false));
  const now = goals.map((g, i) => met[i] || g.met);
  const key = now.join();
  const call = useRef(onDone);
  call.current = onDone;
  useEffect(() => {
    setMet(now);
    if (now.every(Boolean)) call.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return goals.map((g, i) => ({ text: g.text, met: now[i] }));
}

export function SimShell({ goals, controls, children, says }: { goals: { text: string; met: boolean }[]; controls: ReactNode; children: ReactNode; says?: string }) {
  return (
    <div className="sim">
      <div className="sim-main">
        <p className="sim-tag"><FlaskConical size={14} aria-hidden="true" /> Simulation. This part is a model, not the real thing.</p>
        <p className="sim-says" aria-live="polite">{says && <Rich text={says} />}</p>
        <div className="sim-controls">{controls}</div>
        <div className="sim-view">{children}</div>
      </div>
      <aside className="sim-goals" aria-label="Goals">
        <h2>Make these happen</h2>
        <ol>{goals.map((g, i) => <li key={g.text} className={g.met ? 'good' : ''}><span className="mark" aria-hidden="true">{g.met ? <Check size={14} strokeWidth={3} /> : i + 1}</span><span><Rich text={g.text} />{g.met && <span className="sr"> (done)</span>}</span></li>)}</ol>
      </aside>
    </div>
  );
}

export function Toggle({ on, onChange, children }: { on: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return (
    <label className="toggle">
      <input type="checkbox" role="switch" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span className="track" aria-hidden="true"><i /></span>
      <span>{children}</span>
    </label>
  );
}

export function Pick<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="pick" role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={v} aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>)}
    </div>
  );
}

export function Slider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <label className="slider"><span>{label}</span><b>{value}</b><input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} /></label>
  );
}
