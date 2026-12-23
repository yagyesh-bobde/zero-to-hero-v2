import { lazy, Suspense, useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { bootLab } from '../engine/client';
import type { RunSpec } from '../engine/protocol';
import { readDraft, saveDraft } from '../storage';
import { FileTabs } from './FileTabs';
import { LabWait } from './LabStatus';
import { ErrorCard, Output } from './Results';
import { useRun } from './useRun';
import { Code } from './Code';

const Editor = lazy(() => import('./Editor'));
const FILE = 'gigs/play.py';
const IDEAS: [string, string][] = [
  ['Rows in a table', `from gigs.models import Event\n\n# show() draws a table. The SQL tab has the query behind it.\nshow(Event.objects.filter(venue__city="Pune").order_by("starts_at"))\n`],
  ['Count per group', `from django.db.models import Count, Sum\nfrom gigs.models import Event\n\nrows = Event.objects.annotate(\n    buyers=Count("orders"),\n    seats_sold=Sum("orders__quantity"),\n).values("title", "buyers", "seats_sold")\nshow(rows)\n`],
  ['See an N+1', `from gigs.models import Event\n\n# Look at the SQL tab. Then add .select_related("venue") and run it again.\nfor event in Event.objects.all():\n    print(event.title, "at", event.venue.name)\n`],
  ['A transaction that fails', `from django.db import transaction\nfrom gigs.models import Event\n\ntry:\n    with transaction.atomic():\n        Event.objects.filter(pk=1).update(seats_left=0)\n        raise ValueError("changed my mind")\nexcept ValueError:\n    pass\n\nprint(Event.objects.get(pk=1).seats_left)  # still 12\n`],
  ['Just Python', `people = [{"name": "Asha", "age": 31}, {"name": "Ben", "age": 17}]\nadults = [p["name"] for p in people if p["age"] >= 18]\nprint(adults)\n`],
];

export default function Playground() {
  const [code, setCode] = useState(() => readDraft('playground') ?? IDEAS[0][1]);
  const { result, busy, problem, run } = useRun(() => {});
  useEffect(bootLab, []);
  const start = (text: string) => {
    // `show` belongs to the lab, so pass it in as a name the file can import from builtins.
    const spec: RunSpec = { main: FILE, files: { [FILE]: text }, django: true, builtins: true };
    void run(spec);
  };
  const change = (text: string) => {
    setCode(text);
    saveDraft('playground', text);
  };
  return (
    <main className="page" id="main" tabIndex={-1}>
      <header className="step-head"><h1>Playground</h1><p className="lead">Real Python and real Django, with the course’s practice data. Try anything. Each run starts fresh, so nothing can break.</p></header>
      <div className="ideas" role="group" aria-label="Examples">{IDEAS.map(([name, text]) => <button key={name} className="btn small-btn" onClick={() => { change(text); start(text); }}>{name}</button>)}</div>
      <div className="work">
        <div className="work-code">
          <FileTabs main={FILE} django>
            <div className="code-card is-editor"><Suspense fallback={<Code code={code} />}><Editor value={code} onChange={change} onRun={() => start(code)} label="Playground code" mark={result?.error?.line ? { line: result.error.line, kind: 'error' } : null} /></Suspense></div>
          </FileTabs>
          <div className="work-buttons"><button className="btn main" onClick={() => start(code)} disabled={busy}><Play size={16} /> {busy ? 'Running' : 'Run'}</button></div>
        </div>
        <div className="work-out">
          <LabWait django />
          {problem && <p className="err" role="alert">{problem}</p>}
          {result?.error && <ErrorCard error={result.error} />}
          {result && <Output result={result} />}
          {result && !result.error && !result.stdout && !result.panels.length && !result.sql.length && <p className="tell">It ran, but gave nothing back. Use print(...) or show(...).</p>}
        </div>
      </div>
    </main>
  );
}
