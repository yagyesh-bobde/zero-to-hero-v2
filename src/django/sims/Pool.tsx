import { useState } from 'react';
import { SimShell, Slider, Toggle, useGoals, type SimProps } from './shell';

const MAX = 60;
const WANT = 300;
const SHARED = 8;

export default function PoolSim({ onDone }: SimProps) {
  const [servers, setServers] = useState(1);
  const [procs, setProcs] = useState(2);
  const [threads, setThreads] = useState(1);
  const [pool, setPool] = useState(false);
  const slots = servers * procs * threads;
  const connections = pool ? Math.min(slots, servers * SHARED) : slots;
  const tooMany = connections > MAX;
  const speed = tooMany ? 0 : slots * 10;
  const goals = useGoals([
    { text: `Serve ${WANT} requests each second.`, met: speed >= WANT },
    { text: `Ask for more than ${MAX} database connections, and see it fail.`, met: tooMany },
    { text: `Turn on the pool, and serve at least 700 each second without going over ${MAX}.`, met: pool && speed >= 700 },
  ], onDone);
  const says = tooMany ? `Postgres allows ${MAX} connections here, and you asked for ${connections}. New requests fail with “too many clients”.`
    : speed < WANT ? `${slots} ${slots === 1 ? 'request' : 'requests'} at a time. Each takes 100 ms, so that is ${speed} each second. The rest wait in line.`
    : `${speed} requests each second, with ${connections} database connections.`;
  return (
    <SimShell goals={goals} says={says} controls={(
      <div className="sliders">
        <Slider label="Servers" value={servers} min={1} max={6} onChange={setServers} />
        <Slider label="Processes on each server" value={procs} min={1} max={8} onChange={setProcs} />
        <Slider label="Threads in each process" value={threads} min={1} max={4} onChange={setThreads} />
        <Toggle on={pool} onChange={setPool}>A pool: each server shares {SHARED} connections</Toggle>
      </div>
    )}>
      <div className="meters">
        <Meter name="Requests at the same time" value={slots} max={192} />
        <Meter name="Database connections" value={connections} max={MAX * 1.6} limit={MAX / (MAX * 1.6)} bad={tooMany} />
        <Meter name="Requests each second" value={speed} max={1000} bad={speed < WANT} />
      </div>
      <p className="small">This model says each request takes 100 ms and uses the database for a small part of that. Real numbers come from measuring.</p>
    </SimShell>
  );
}

function Meter({ name, value, max, limit, bad }: { name: string; value: number; max: number; limit?: number; bad?: boolean }) {
  return (
    <div className={`meter ${bad ? 'is-bad' : ''}`}>
      <span>{name}</span><b>{value}</b>
      <div className="bar" aria-hidden="true"><i style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />{limit && <em style={{ left: `${limit * 100}%` }} />}</div>
    </div>
  );
}
