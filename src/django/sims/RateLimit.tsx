import { useState } from 'react';
import { Blocks } from '../ui/Blocks';
import { SimShell, useGoals, type SimProps } from './shell';

const LIMIT = 5;
const WINDOW = 10;

export default function RateLimitSim({ onDone }: SimProps) {
  const [now, setNow] = useState(0);
  const [hits, setHits] = useState<{ at: number; ok: boolean }[]>([]);
  const window = Math.floor(now / WINDOW);
  const count = hits.filter((h) => Math.floor(h.at / WINDOW) === window).length;
  const okIn = (from: number) => hits.filter((h) => h.ok && h.at >= from && h.at < from + 3).length;
  const burst = Math.max(0, ...hits.map((h) => okIn(h.at)));
  const last = hits.at(-1);
  const blockedAt = hits.findIndex((h) => !h.ok);
  const goals = useGoals([
    { text: `Get a **429** answer.`, met: blockedAt >= 0 },
    { text: 'Wait until you are let in again.', met: blockedAt >= 0 && hits.slice(blockedAt).some((h) => h.ok) },
    { text: 'Find the weak spot: get **10** requests through in under 3 seconds.', met: burst >= 10 },
  ], onDone);
  const says = !last ? `The rule: ${LIMIT} requests in each ${WINDOW} seconds. Redis keeps one counter for each time window.`
    : last.at === now ? last.ok ? `Counter is ${Math.min(count, LIMIT)}. Let in.` : `Counter is ${count}, over ${LIMIT}. The answer is 429, “too many requests”.`
    : count === 0 && now % WINDOW === 0 ? 'A new window starts, with a new counter at 0.' : 'Time passes.';
  return (
    <SimShell goals={goals} says={says} controls={(
      <>
        <button className="btn play" onClick={() => setHits([...hits, { at: now, ok: count < LIMIT }])}>Send a request</button>
        <button className="btn" onClick={() => setNow(now + 1)}>Wait 1 second</button>
        <button className="btn ghost" onClick={() => { setNow(0); setHits([]); }}>Start again</button>
      </>
    )}>
      <Blocks blocks={[{ t: 'vars', items: [{ name: 'time', value: `${now}s` }, { name: `rate:asha:${window}`, value: String(count), tone: count > LIMIT ? 'bad' : undefined }, { name: 'new window in', value: `${WINDOW - (now % WINDOW)}s` }] }]} />
      <div className="hits" aria-hidden="true">
        {Array.from({ length: WINDOW * 2 }, (_, i) => {
          const at = Math.max(0, window - 1) * WINDOW + i;
          return (
            <div key={at} className={`${at === now ? 'now' : ''} ${at % WINDOW === 0 ? 'edge' : ''}`}>
              {hits.filter((h) => h.at === at).map((h, j) => <i key={j} className={h.ok ? 'ok' : 'no'} />)}
              <small>{at % 5 === 0 ? `${at}s` : ''}</small>
            </div>
          );
        })}
      </div>
    </SimShell>
  );
}
