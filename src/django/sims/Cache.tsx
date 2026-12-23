import { useState } from 'react';
import { Blocks } from '../ui/Blocks';
import { SimShell, Toggle, useGoals, type SimProps } from './shell';

const TTL = 30;
interface State { db: number; cached: { price: number; until: number } | null; now: number; queries: number; last: { from: 'cache' | 'db'; price: number; stale: boolean } | null; hit: boolean; stale: boolean; expired: boolean; fresh: boolean; changed: boolean }
const start: State = { db: 12, cached: null, now: 0, queries: 0, last: null, hit: false, stale: false, expired: false, fresh: false, changed: false };

export default function CacheSim({ onDone }: SimProps) {
  const [s, set] = useState(start);
  const [clean, setClean] = useState(false);
  const alive = s.cached && s.cached.until > s.now ? s.cached : null;
  const goals = useGoals([
    { text: 'Get an answer from the cache, not the database.', met: s.hit },
    { text: 'Show somebody an **old price**.', met: s.stale },
    { text: 'Wait until the saved copy runs out, then open the page again.', met: s.expired },
    { text: 'Turn on the delete rule, change the price, and show the **right** price at once.', met: s.fresh },
  ], onDone);
  const open = () => {
    if (alive) {
      const stale = alive.price !== s.db;
      set({ ...s, hit: true, stale: s.stale || stale, last: { from: 'cache', price: alive.price, stale } });
    } else
      set({ ...s, cached: { price: s.db, until: s.now + TTL }, queries: s.queries + 1, last: { from: 'db', price: s.db, stale: false }, expired: s.expired || s.cached !== null, fresh: s.fresh || (clean && s.changed), changed: false });
  };
  const change = () => set({ ...s, db: s.db + 1, cached: clean ? null : s.cached, changed: clean, last: null });
  const says = !s.last ? (s.queries ? 'The price changed in the database. What will the next person see?' : 'Open the page to start.')
    : s.last.stale ? `The page says $${s.last.price}, but the real price is $${s.db}. The cache does not know it is old.`
    : s.last.from === 'cache' ? 'The cache had it. No database work, about 1 ms.' : 'The cache was empty, so Django asked the database (about 80 ms) and kept a copy for 30 seconds.';
  return (
    <SimShell goals={goals} says={says} controls={(
      <>
        <button className="btn play" onClick={open}>Open the page</button>
        <button className="btn" onClick={change}>Change the price</button>
        <button className="btn" onClick={() => set({ ...s, now: s.now + 10, last: null })}>Wait 10 seconds</button>
        <Toggle on={clean} onChange={setClean}>Delete the saved copy when the price changes</Toggle>
      </>
    )}>
      <Blocks scene={s.now + s.queries + Number(s.hit)} blocks={[
        { t: 'flow', nodes: [
          { name: 'Page', icon: 'browser', note: s.last ? `shows $${s.last.price}` : 'not open', tone: s.last?.stale ? 'bad' : s.last ? 'good' : undefined },
          { name: 'Redis cache', icon: 'redis', note: alive ? `$${alive.price}, ${alive.until - s.now}s left` : 'empty' },
          { name: 'Database', icon: 'db', note: `$${s.db}` },
        ], move: s.last ? { from: s.last.from === 'cache' ? 1 : 2, to: 0, label: `$${s.last.price}`, tone: s.last.stale ? 'bad' : 'good' } : undefined },
        { t: 'vars', items: [{ name: 'time', value: `${s.now}s` }, { name: 'database queries', value: String(s.queries) }] },
      ]} />
    </SimShell>
  );
}
