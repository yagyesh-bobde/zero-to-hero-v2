import { useState } from 'react';
import { Blocks } from '../ui/Blocks';
import type { Tone } from '../types';
import { SimShell, Toggle, useGoals, type SimProps } from './shell';

interface State { event: number; open: boolean; balance: number; seen: number[]; paidFor: number[]; log: { lane: number; text: string; value: string; tone?: Tone }[]; doubled: boolean; blocked: boolean; fresh: boolean }
const start: State = { event: 1, open: true, balance: 0, seen: [], paidFor: [], log: [], doubled: false, blocked: false, fresh: false };

export default function WebhookSim({ onDone }: SimProps) {
  const [s, set] = useState(start);
  const [lose, setLose] = useState(true);
  const [remember, setRemember] = useState(false);
  const goals = useGoals([
    { text: 'Lose our reply, let the sender try again, and add the money **twice**.', met: s.doubled },
    { text: 'Turn on “remember event ids” and send the same event twice. The money is added **once**.', met: s.blocked },
    { text: 'Send a **new** event, and see that it still counts.', met: s.fresh },
  ], onDone);
  const id = `evt_${s.event}`;
  const deliver = () => {
    const log = [...s.log, { lane: 0, text: `Send ${id}: +$10`, value: `$${s.balance}` }];
    let { balance } = s;
    const known = s.seen.includes(s.event);
    const paidBefore = s.paidFor.includes(s.event);
    if (remember && known) log.push({ lane: 1, text: `Seen ${id} before. Do nothing, answer 200`, value: `$${balance}`, tone: 'good' });
    else {
      balance += 10;
      log.push({ lane: 1, text: `Add $10, answer 200`, value: `$${balance}`, tone: paidBefore ? 'bad' : undefined });
    }
    log.push(lose ? { lane: 0, text: 'No reply came. Try again later', value: `$${balance}`, tone: 'warn' } : { lane: 0, text: 'Got 200. Done with this event', value: `$${balance}`, tone: 'good' });
    set({ ...s, balance, log: log.slice(-9), open: lose, seen: known ? s.seen : [...s.seen, s.event], paidFor: paidBefore ? s.paidFor : [...s.paidFor, s.event],
      doubled: s.doubled || (!remember && paidBefore), blocked: s.blocked || (remember && known), fresh: s.fresh || (remember && !known && s.seen.length > 0) });
  };
  const says = !s.log.length ? 'A payment company tells our server “someone paid $10”. Send it.' : s.open ? 'The sender never heard back, so it must send the same event again. It cannot know we already did the work.' : 'The sender is happy. It will not send this event again.';
  return (
    <SimShell goals={goals} says={says} controls={(
      <>
        <button className="btn play" onClick={deliver} disabled={!s.open}>{s.seen.includes(s.event) ? `Send ${id} again` : `Send ${id}`}</button>
        <button className="btn" onClick={() => set({ ...s, event: s.event + 1, open: true })}>Next payment</button>
        <Toggle on={lose} onChange={setLose}>The network loses our reply</Toggle>
        <Toggle on={remember} onChange={setRemember}>Remember event ids in a unique column</Toggle>
      </>
    )}>
      <Blocks blocks={[
        { t: 'vars', items: [{ name: 'gift card balance', value: `$${s.balance}`, tone: s.balance > s.paidFor.length * 10 ? 'bad' : undefined }, { name: 'really paid', value: `$${s.paidFor.length * 10}` }, ...(remember ? [{ name: 'ids we remember', value: s.seen.map((n) => `evt_${n}`).join(', ') || 'none' }] : [])] },
        { t: 'timeline', lanes: ['Payment company', 'Our server'], shared: 'Balance', rows: s.log },
      ]} />
    </SimShell>
  );
}
