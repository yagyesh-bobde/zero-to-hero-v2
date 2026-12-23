import { useState, type ReactNode } from 'react';
import { Database, Lock } from 'lucide-react';
import { tidy } from '../engine/exercise';
import { Code, CodeCard } from './Code';
import { DataSheet } from './DataSheet';

/** The learner's file, next to the files it works with. */
export function FileTabs({ main, given, django, children }: { main: string; given?: Record<string, string>; django?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(main);
  const [data, setData] = useState(false);
  const others = Object.keys(given ?? {}).filter((f) => f !== main);
  const text = open === main ? undefined : given?.[open];
  return (
    <div className="files">
      <div className="file-tabs" role="tablist" aria-label="Files">
        <button role="tab" aria-selected={open === main} onClick={() => setOpen(main)}>{main}</button>
        {others.map((f) => <button key={f} role="tab" aria-selected={open === f} onClick={() => setOpen(f)}><Lock size={12} aria-label="Read only" /> {f}</button>)}
        {django && <button className="data-btn" onClick={() => setData(true)}><Database size={14} aria-hidden="true" /> See the data</button>}
      </div>
      <div hidden={text !== undefined}>{children}</div>
      {text !== undefined && <CodeCard><Code code={tidy(text)} lang={open.endsWith('.py') ? 'python' : 'text'} /></CodeCard>}
      {data && <DataSheet onClose={() => setData(false)} />}
    </div>
  );
}
