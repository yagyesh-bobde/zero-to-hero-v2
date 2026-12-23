import { useEffect, useState } from 'react';
import models from '../engine/lab/gigs/models.py?raw';
import { runLab } from '../engine/client';
import type { RunResult } from '../engine/protocol';
import { Code, CodeCard } from './Code';
import { Dialog } from './Dialog';
import { LabWait } from './LabStatus';
import { DataTable } from './Results';

const DEMO = `
from gigs.models import *
show(Event.objects.all())
show([{"event": e.title, "extras": e.extras} for e in Event.objects.all()], "Event.extras (JSON)")
show(Venue.objects.all())
show(Artist.objects.all())
show([{"event": e.title, "artists": ", ".join(a.name for a in e.artists.all())} for e in Event.objects.prefetch_related("artists")], "Event.artists")
show(Customer.objects.all())
show(Order.objects.all())
show(GiftCardEntry.objects.all())
`;
let kept: RunResult | null = null;

/** The practice tables, read from the real practice database. */
export function DataSheet({ onClose }: { onClose: () => void }) {
  const [result, setResult] = useState(kept);
  const [tab, setTab] = useState<'rows' | 'models'>('rows');
  useEffect(() => {
    if (kept) return;
    let live = true;
    runLab({ main: 'gigs/peek.py', files: { 'gigs/peek.py': '' }, django: true, demo: DEMO }).then((r) => {
      kept = r;
      if (live) setResult(r);
    }, () => {});
    return () => { live = false; };
  }, []);
  return (
    <Dialog title="The practice data" onClose={onClose}>
      <p>A made-up site that sells tickets for small concerts. Every exercise starts with these same rows, so you can’t break anything.</p>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'rows'} onClick={() => setTab('rows')}>Rows</button>
        <button role="tab" aria-selected={tab === 'models'} onClick={() => setTab('models')}>gigs/models.py</button>
      </div>
      {tab === 'models' ? <CodeCard><Code code={models} /></CodeCard>
        : result ? <div className="blocks">{result.panels.map((p, i) => p.type === 'table' && <DataTable key={i} table={p} />)}</div>
        : <LabWait django />}
    </Dialog>
  );
}
