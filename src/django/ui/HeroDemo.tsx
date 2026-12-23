import { useState } from 'react';
import { Toggle } from '../sims/shell';
import { Code, CodeCard } from './Code';

const ROWS = [
  { title: 'Folk Night', city: 'Pune', left: 12, day: 'May 3' },
  { title: 'Loud Fridays', city: 'Goa', left: 0, day: 'May 10' },
  { title: 'Attic Jazz', city: 'Pune', left: 3, day: 'May 4' },
  { title: 'Paper Boats Live', city: 'Goa', left: 45, day: 'May 12' },
];

/** A one-minute taste: change the question, see the Django code, the SQL and the rows change with it. */
export function HeroDemo() {
  const [city, setCity] = useState(true);
  const [seats, setSeats] = useState(false);
  const [order, setOrder] = useState(false);
  const code = ['Event.objects', city && '.filter(venue__city="Pune")', seats && '.filter(seats_left__gt=5)', order && '.order_by("-seats_left")'].filter(Boolean).join('\n  ') + (!city && !seats && !order ? '.all()' : '');
  const where = [city && "venue.city = 'Pune'", seats && 'event.seats_left > 5'].filter(Boolean).join('\n  AND ');
  const sql = `SELECT …\nFROM event${city ? '\nJOIN venue ON venue_id = venue.id' : ''}${where ? `\nWHERE ${where}` : ''}${order ? '\nORDER BY event.seats_left DESC' : ''}`;
  const keep = (r: (typeof ROWS)[number]) => (!city || r.city === 'Pune') && (!seats || r.left > 5);
  const rows = order ? [...ROWS].sort((a, b) => b.left - a.left) : ROWS;
  return (
    <section className="hero-demo" aria-label="Try it: change the question and watch the code">
      <div className="hero-switches">
        <Toggle on={city} onChange={setCity}>Only in Pune</Toggle>
        <Toggle on={seats} onChange={setSeats}>More than 5 seats</Toggle>
        <Toggle on={order} onChange={setOrder}>Most seats first</Toggle>
      </div>
      <div className="hero-pair">
        <CodeCard title="You write Django"><Code code={code} plain /></CodeCard>
        <CodeCard title="The database gets SQL" lang="sql"><Code code={sql} lang="sql" plain /></CodeCard>
      </div>
      <div className="dt"><table>
        <thead><tr><th>title</th><th>city</th><th>seats_left</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.title} className={keep(r) ? '' : 'row-drop'}><td>{r.title}{!keep(r) && <span className="sr"> (left out)</span>}</td><td>{r.city}</td><td>{r.left}</td></tr>)}</tbody>
      </table></div>
    </section>
  );
}
