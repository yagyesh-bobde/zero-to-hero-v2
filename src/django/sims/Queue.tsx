import { useState } from 'react';
import { Blocks } from '../ui/Blocks';
import { SimShell, Toggle, useGoals, type SimProps } from './shell';

interface State { next: number; queue: number[]; job: { order: number; sent: boolean; again: boolean } | null; mails: Record<number, number>; lost: number[]; says: string; twice: boolean; saved: boolean }
const start: State = { next: 1, queue: [], job: null, mails: {}, lost: [], says: 'Place an order. The web server puts a small note in the queue and answers right away.', twice: false, saved: false };

export default function QueueSim({ onDone }: SimProps) {
  const [s, set] = useState(start);
  const [late, setLate] = useState(false);
  const [checks, setChecks] = useState(false);
  const goals = useGoals([
    { text: 'Crash the worker in the middle of a task and **lose** the email.', met: s.lost.length > 0 },
    { text: 'Turn on **acks_late**. Crash right after the email is sent, so the customer gets it **twice**.', met: s.twice },
    { text: 'Also turn on the “already sent?” check. Crash at the same spot, and the customer gets **one** email.', met: s.saved },
  ], onDone);
  const place = () => set({ ...s, next: s.next + 1, queue: [...s.queue, s.next], says: `Order ${s.next} is in. Its task waits in the queue.` });
  const work = () => {
    if (!s.job) {
      const [order, ...queue] = s.queue;
      set({ ...s, queue, job: { order, sent: false, again: Boolean(s.mails[order]) }, says: late ? 'The worker took the task. The queue keeps a copy until the task is finished.' : 'The worker took the task. The queue forgot it at once.' });
    } else if (!s.job.sent) {
      const { order, again } = s.job;
      if (checks && s.mails[order]) set({ ...s, job: { ...s.job, sent: true }, says: `The task looked first: order ${order} already has its email. So it sends nothing.` });
      else set({ ...s, job: { ...s.job, sent: true }, mails: { ...s.mails, [order]: (s.mails[order] ?? 0) + 1 }, twice: s.twice || (again && late), says: again ? `The email for order ${order} went out a second time.` : `The email for order ${order} is sent. The task is not finished yet.` });
    } else set({ ...s, job: null, saved: s.saved || (checks && late && s.job.again && s.mails[s.job.order] === 1), says: 'Task finished. Now it is gone from the queue for good.' });
  };
  const crash = () => {
    const { order, sent } = s.job!;
    if (late) set({ ...s, job: null, queue: [order, ...s.queue], says: 'The worker died. The task was not finished, so the queue hands it out again.' });
    else set({ ...s, job: null, lost: sent ? s.lost : [...s.lost, order], says: sent ? 'The worker died, but the email was already out.' : `The worker died, and nobody remembers the task. Order ${order} never gets an email.` });
  };
  const label = !s.job ? 'Worker takes a task' : !s.job.sent ? 'Worker sends the email' : 'Worker finishes the task';
  return (
    <SimShell goals={goals} says={s.says} controls={(
      <>
        <button className="btn" onClick={place} disabled={s.queue.length > 3}>Place an order</button>
        <button className="btn play" onClick={work} disabled={!s.job && !s.queue.length}>{label}</button>
        <button className="btn danger" onClick={crash} disabled={!s.job}>Crash the worker</button>
        <Toggle on={late} onChange={setLate}><code>acks_late=True</code>: forget the task only when it is finished</Toggle>
        <Toggle on={checks} onChange={setChecks}>Task checks “already sent?” first</Toggle>
      </>
    )}>
      <Blocks blocks={[
        { t: 'row', blocks: [
          { t: 'stack', name: 'Queue in Redis', items: [...(late && s.job ? [{ text: `email order ${s.job.order} (kept)`, tone: 'dim' as const }] : []), ...s.queue.map((q) => ({ text: `email order ${q}` }))], empty: 'No tasks waiting' },
          { t: 'stack', name: 'Celery worker', items: s.job ? [{ text: `order ${s.job.order}: ${s.job.sent ? 'email step done' : 'started'}`, tone: 'info' }] : [], empty: 'Idle' },
          { t: 'stack', name: 'Customer inbox', items: [...Object.entries(s.mails).map(([o, n]) => ({ text: `order ${o}: ${n} ${n === 1 ? 'email' : 'emails'}`, tone: n > 1 ? 'bad' as const : 'good' as const })), ...s.lost.map((o) => ({ text: `order ${o}: nothing, ever`, tone: 'bad' as const }))], empty: 'No mail yet' },
        ] },
      ]} />
    </SimShell>
  );
}
