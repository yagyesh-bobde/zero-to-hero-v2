import { useState } from 'react';
import { Blocks } from '../ui/Blocks';
import { doDeploy, newDeploy, type DeployAction } from './logic';
import { SimShell, useGoals, type SimProps } from './shell';

const ACTIONS: [DeployAction, string][] = [
  ['addRequired', 'Add phone as a required column'],
  ['deploy', 'Deploy the new code'],
  ['require', 'Make phone required'],
  ['addNull', 'Add phone, allow empty'],
  ['backfill', 'Fill in the old rows'],
];

export default function DeploySim({ onDone }: SimProps) {
  const [d, setD] = useState(newDeploy);
  const goals = useGoals([
    { text: 'Break something. It is safe here.', met: d.broke },
    { text: 'Start again, and get to a **required** phone column with nothing broken.', met: d.column === 'required' && !d.broke },
  ], onDone);
  const last = d.log.at(-1);
  return (
    <SimShell goals={goals} says={last?.text ?? 'The site is live and people keep signing up. We want every customer to have a phone number. What do you do first?'} controls={(
      <>
        {ACTIONS.map(([a, text]) => <button key={a} className="btn" onClick={() => setD(doDeploy(d, a))}>{text}</button>)}
        <button className="btn ghost" onClick={() => setD(newDeploy())}>Start again</button>
      </>
    )}>
      <Blocks blocks={[
        { t: 'vars', items: [
          { name: 'code on the servers', value: d.code === 'old' ? 'old, no phone' : 'new, uses phone' },
          { name: 'phone column', value: d.column === 'none' ? 'does not exist' : d.column === 'optional' ? 'exists, may be empty' : 'required', tone: d.column === 'required' ? 'good' : undefined },
          { name: 'rows without a phone', value: d.column === 'none' ? 'all of them' : d.empties ? 'some' : 'none' },
        ] },
        { t: 'stack', name: 'What you did', items: d.log.map((l) => ({ text: l.text, tone: l.ok ? 'good' : 'bad' })), empty: 'Nothing yet' },
      ]} />
    </SimShell>
  );
}
