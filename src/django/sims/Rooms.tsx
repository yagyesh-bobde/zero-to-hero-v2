import { useState } from 'react';
import { SimShell, Toggle, useGoals, type SimProps } from './shell';

const PEOPLE = [{ name: 'Asha', server: 1 }, { name: 'Ben', server: 1 }, { name: 'Chloe', server: 2 }] as const;

export default function RoomsSim({ onDone }: SimProps) {
  const [rooms, setRooms] = useState<Record<string, boolean>>({});
  const [redis, setRedis] = useState(false);
  const [got, setGot] = useState<string[] | null>(null);
  const [turn, setTurn] = useState(0);
  const [reached, setReached] = useState({ only: false, missed: false, all: false });
  const goals = useGoals([
    { text: 'Send news that reaches someone **in** the room and skips someone who is **not** in it.', met: reached.only },
    { text: 'Put Chloe in the room, with Redis off. She **misses** the news.', met: reached.missed },
    { text: 'Turn on Redis, and reach Chloe too.', met: reached.all },
  ], onDone);
  const emit = () => {
    const heard = PEOPLE.filter((p) => rooms[p.name] && (redis || p.server === 1)).map((p) => p.name as string);
    setGot(heard);
    setTurn(turn + 1);
    setReached({
      only: reached.only || (heard.length > 0 && PEOPLE.some((p) => p.server === 1 && !rooms[p.name])),
      missed: reached.missed || (Boolean(rooms.Chloe) && !redis),
      all: reached.all || (redis && heard.includes('Chloe')),
    });
  };
  const missed = got && rooms.Chloe && !got.includes('Chloe');
  const says = !got ? 'Three phones are connected. Put some of them in the room “event-1”, then sell a seat.'
    : missed ? 'Chloe is in the room, but her connection lives on server 2. Server 1 can only reach its own phones.'
    : got.length ? `${got.join(' and ')} got “11 seats left”.` : 'Nobody was in the room, so nobody got the news.';
  return (
    <SimShell goals={goals} says={says} controls={(
      <>
        <button className="btn play" onClick={emit}>Server 1 sells a seat</button>
        <Toggle on={redis} onChange={(v) => { setRedis(v); setGot(null); }}>Connect the servers through Redis</Toggle>
      </>
    )}>
      <div className="rooms">
        {[1, 2].map((server) => (
          <section key={server} className="room-server">
            <h3>Server {server}</h3>
            <div className="room-people">
              {PEOPLE.filter((p) => p.server === server).map((p) => {
                const state = got?.includes(p.name) ? 'got' : '';
                return (
                  <div key={p.name} className={`room-phone ${rooms[p.name] ? 'in' : ''} ${state}`}>
                    <b>{p.name}</b>
                    <span key={state + turn} className="room-news">{state ? '11 seats left' : 'no news'}</span>
                    <button className="btn small-btn" aria-pressed={Boolean(rooms[p.name])} onClick={() => { setRooms({ ...rooms, [p.name]: !rooms[p.name] }); setGot(null); }}>{rooms[p.name] ? `Take ${p.name} out` : `Put ${p.name} in`}</button>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
        <div className={`room-bus ${redis ? 'on' : ''}`}>{redis ? 'Redis passes every emit to both servers' : 'No link between the servers'}</div>
      </div>
    </SimShell>
  );
}
