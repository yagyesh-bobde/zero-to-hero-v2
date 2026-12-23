import { useState, type CSSProperties } from 'react';
import { schedule } from './logic';
import { Pick, SimShell, useGoals, type SimProps } from './shell';

export default function EventLoopSim({ onDone }: SimProps) {
  const [server, setServer] = useState<'sync' | 'async'>('sync');
  const [blocking, setBlocking] = useState([false, false, false, false]);
  const [ran, setRan] = useState<{ server: 'sync' | 'async'; blocking: boolean[]; n: number } | null>(null);
  const plan = ran && schedule(ran.server, ran.blocking);
  const blocks = ran?.blocking.some(Boolean);
  const goals = useGoals([
    { text: 'Run four requests on one **sync** worker.', met: ran?.server === 'sync' },
    { text: 'Run them on one **async** worker, where every wait uses `await`.', met: ran?.server === 'async' && !blocks },
    { text: 'Let one request wait **without** `await`, and slow down everyone else.', met: ran?.server === 'async' && Boolean(blocks) },
  ], onDone);
  const scale = plan ? Math.max(plan.total, 1) : 1;
  const says = !ran ? 'Each request does a little work, waits 300 ms for another service, then does a little more work.'
    : ran.server === 'sync' ? `Done after ${plan!.total} ms. One worker, one request at a time. While it waits, it does nothing else.`
    : blocks ? `Done after ${plan!.total} ms. The red wait held the only thread, so the others had to sit still.` : `Done after ${plan!.total} ms. While one request waits, the same thread works on the next one.`;
  const change = (fn: () => void) => { fn(); setRan(null); };
  return (
    <SimShell goals={goals} says={says} controls={<button className="btn play" onClick={() => setRan({ server, blocking: server === 'sync' ? blocking.map(() => false) : blocking, n: (ran?.n ?? 0) + 1 })}>Send 4 requests</button>}>
      <Pick label="Kind of worker" value={server} options={[['sync', 'Sync worker'], ['async', 'Async worker']]} onChange={(v) => change(() => setServer(v))} />
      <div className="gantt">
        {blocking.map((b, i) => (
          <div className="gantt-row" key={i}>
            <b>Request {i + 1}</b>
            {server === 'async' && <button className="btn small-btn" aria-pressed={b} onClick={() => change(() => setBlocking(blocking.map((x, j) => (j === i ? !x : x))))}>{b ? 'blocks' : 'awaits'}</button>}
            <div className="gantt-line" key={ran?.n ?? 0}>
              {plan?.rows[i].map((bar, j) => <i key={j} className={bar.kind} style={{ left: `${(bar.from / scale) * 100}%`, width: `${((bar.to - bar.from) / scale) * 100}%`, '--d': `${(bar.from / scale) * 1.2}s` } as CSSProperties} />)}
            </div>
          </div>
        ))}
        <p className="gantt-key"><span className="work">working</span><span className="wait">waiting with await</span><span className="block">waiting and blocking</span><span className="queue">in line</span></p>
      </div>
    </SimShell>
  );
}
