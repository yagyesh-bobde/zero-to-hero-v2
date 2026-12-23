import { useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { Blocks } from '../ui/Blocks';
import type { Tone } from '../types';
import { SimShell, Toggle, useGoals, type SimProps } from './shell';

type Layer = 'Auth' | 'Timer' | 'RateLimit';
const ABOUT: Record<Layer, string> = { Auth: 'no token? answer 401', Timer: 'adds X-Time to the answer', RateLimit: 'counts requests' };

export default function OnionSim({ onDone }: SimProps) {
  const [order, setOrder] = useState<Layer[]>(['Auth', 'Timer', 'RateLimit']);
  const [token, setToken] = useState(true);
  const [run, setRun] = useState<{ log: { lane: number; text: string; tone?: Tone }[]; status: number; timed: boolean } | null>(null);
  const [n, setN] = useState(0);
  const goals = useGoals([
    { text: 'Send a request that reaches the **view**.', met: run?.status === 200 },
    { text: 'Take the token away, and see which layers never run.', met: run?.status === 401 },
    { text: 'Change the order, so even a **401** answer gets the `X-Time` header.', met: run?.status === 401 && run.timed },
  ], onDone);
  const send = () => {
    const log: { lane: number; text: string; tone?: Tone }[] = [];
    let status = 200;
    let timed = false;
    const inside: Layer[] = [];
    for (const layer of order) {
      if (layer === 'Auth' && !token) {
        log.push({ lane: 0, text: 'Auth: no token. Stop here with 401', tone: 'bad' });
        status = 401;
        break;
      }
      log.push({ lane: 0, text: `${layer}: ${layer === 'Auth' ? 'token is fine' : layer === 'Timer' ? 'start the clock' : 'count 1 more'}` });
      inside.push(layer);
    }
    if (status === 200) log.push({ lane: 0, text: 'The view runs', tone: 'good' });
    for (const layer of inside.reverse()) {
      log.push({ lane: 1, text: layer === 'Timer' ? 'Timer: add X-Time' : `${layer}: pass the answer on` });
      if (layer === 'Timer') timed = true;
    }
    log.push({ lane: 1, text: `Browser gets ${status}${timed ? ' with X-Time' : ', no X-Time'}`, tone: status === 200 ? 'good' : 'warn' });
    setRun({ log, status, timed });
    setN(n + 1);
  };
  const up = (i: number) => {
    const next = [...order];
    [next[i - 1], next[i]] = [next[i], next[i - 1]];
    setOrder(next);
    setRun(null);
  };
  const says = !run ? 'A request goes down through the list. The answer comes back up through the same layers.'
    : run.status === 200 ? 'All the way in, then all the way out.' : run.timed ? 'Timer sits outside Auth now, so it sees every answer, even a 401.' : 'Auth answered by itself. Everything below it never ran, so nobody added X-Time.';
  return (
    <SimShell goals={goals} says={says} controls={<><button className="btn play" onClick={send}>Send a request</button><Toggle on={token} onChange={(v) => { setToken(v); setRun(null); }}>The request has a token</Toggle></>}>
      <div className="onion">
        <span className="mini-title">MIDDLEWARE, top to bottom</span>
        <ol>
          {order.map((l, i) => (
            <li key={l}><b>{l}</b><small>{ABOUT[l]}</small><button className="btn icon small-btn" disabled={i === 0} onClick={() => up(i)} aria-label={`Move ${l} up`}><ArrowUp size={16} /></button></li>
          ))}
          <li className="view"><b>Your view</b><small>makes the answer</small></li>
        </ol>
      </div>
      <Blocks scene={n} blocks={[{ t: 'timeline', lanes: ['Request going in', 'Answer coming out'], rows: run?.log ?? [] }]} />
    </SimShell>
  );
}
