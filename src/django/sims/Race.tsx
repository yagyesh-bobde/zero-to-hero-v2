import { useState } from 'react';
import { Blocks } from '../ui/Blocks';
import { Code, CodeCard } from '../ui/Code';
import { newRace, RACE_CODE, RACE_LINES, raceOver, stepRace, type RaceMode, type Who } from './logic';
import { Pick, SimShell, useGoals, type SimProps } from './shell';

export default function RaceSim({ onDone }: SimProps) {
  const [race, setRace] = useState(() => newRace('plain'));
  const over = raceOver(race);
  const goals = useGoals([
    { text: 'With **no lock**, sell the last seat twice.', met: race.mode === 'plain' && race.sold === 2 },
    { text: 'With **select_for_update**, make one worker wait, then finish both.', met: race.mode === 'lock' && race.waited && over },
    { text: 'With **one UPDATE**, finish both and sell only one seat.', met: race.mode === 'update' && over && race.sold === 1 },
  ], onDone);
  const busy = (w: Who) => (race.workers[w].end !== '' && race.lock !== w) || (race.workers[w].waiting && race.lock !== null);
  const next = (['A', 'B'] as Who[]).filter((w) => !busy(w));
  const lineOf = (w: Who) => RACE_LINES[race.mode][Math.min(race.workers[w].at, RACE_LINES[race.mode].length - 1)];
  const says = over
    ? race.sold === 2 ? 'Two people paid for one seat. Both workers read “1 left” before either one saved.' : 'One seat, one sale. The other person was told it is sold out.'
    : race.workers.A.waiting && race.lock ? 'Worker A is stuck until B commits.' : race.workers.B.waiting && race.lock ? 'Worker B is stuck until A commits.' : 'One seat is left, and two people press Buy at the same time. You decide who runs next.';
  return (
    <SimShell goals={goals} says={says} controls={(
      <>
        {(['A', 'B'] as Who[]).map((w) => <button key={w} className="btn play" disabled={!next.includes(w)} onClick={() => setRace(stepRace(race, w))}>Run worker {w}</button>)}
        <button className="btn" onClick={() => setRace(newRace(race.mode))}>Start again</button>
      </>
    )}>
      <Pick<RaceMode> label="How the code protects the seat" value={race.mode} options={[['plain', 'No lock'], ['lock', 'select_for_update'], ['update', 'One UPDATE']]} onChange={(m) => setRace(newRace(m))} />
      <CodeCard title="Both workers run this code"><Code code={RACE_CODE[race.mode]} plain on={over ? undefined : lineOf(next[0] ?? 'A')} /></CodeCard>
      <Blocks blocks={[
        { t: 'vars', items: [{ name: 'seats_left in the database', value: String(race.seats) }, { name: 'tickets sold', value: String(race.sold), tone: race.sold > 1 ? 'bad' : race.sold ? 'good' : undefined }, ...(race.mode === 'lock' ? [{ name: 'row lock', value: race.lock ? `worker ${race.lock}` : 'free' }] : [])] },
        { t: 'timeline', lanes: ['Worker A', 'Worker B'], shared: 'Seats', rows: race.log.map((l) => ({ lane: l.who === 'A' ? 0 : 1, text: l.text, value: String(l.seats), tone: l.tone })) },
      ]} />
    </SimShell>
  );
}
