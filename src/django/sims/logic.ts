/** The rules behind the simulations, kept apart from the screens so they can be tested. */

/* ---------- two workers sell the last seat ---------- */
export type RaceMode = 'plain' | 'lock' | 'update';
export type Who = 'A' | 'B';
interface Worker { at: number; seen: number | null; end: '' | 'sold' | 'full'; waiting: boolean }
export interface Race {
  mode: RaceMode;
  seats: number;
  sold: number;
  lock: Who | null;
  waited: boolean;
  workers: Record<Who, Worker>;
  log: { who: Who; text: string; seats: number; tone?: 'good' | 'bad' | 'warn' }[];
}
export const RACE_CODE: Record<RaceMode, string> = {
  plain: `event = Event.objects.get(pk=1)
if event.seats_left > 0:
    event.seats_left -= 1
    event.save()`,
  lock: `with transaction.atomic():
    event = Event.objects.select_for_update().get(pk=1)
    if event.seats_left > 0:
        event.seats_left -= 1
        event.save()`,
  update: `sold = Event.objects.filter(
    pk=1, seats_left__gt=0
).update(seats_left=F("seats_left") - 1)
if sold: ...`,
};
/** The code line each worker runs next. */
export const RACE_LINES: Record<RaceMode, [number, number][]> = {
  plain: [[1, 1], [2, 2], [3, 4]],
  lock: [[2, 2], [3, 3], [4, 5], [1, 1]],
  update: [[1, 3], [4, 4]],
};
export function newRace(mode: RaceMode): Race {
  const worker = (): Worker => ({ at: 0, seen: null, end: '', waiting: false });
  return { mode, seats: 1, sold: 0, lock: null, waited: false, workers: { A: worker(), B: worker() }, log: [] };
}
export function stepRace(race: Race, who: Who): Race {
  const me = race.workers[who];
  if (me.end && !(race.mode === 'lock' && race.lock === who)) return race;
  const r: Race = { ...race, workers: { ...race.workers, [who]: { ...me } }, log: [...race.log] };
  const w = r.workers[who];
  const say = (text: string, tone?: 'good' | 'bad' | 'warn') => r.log.push({ who, text, seats: r.seats, tone });
  if (r.mode === 'update') {
    if (w.at === 0) {
      w.seen = r.seats > 0 ? 1 : 0;
      r.seats -= w.seen;
      say(w.seen ? 'One UPDATE: check and take a seat. 1 row changed' : 'One UPDATE: no seat to take. 0 rows changed');
      w.at = 1;
    } else finish();
    return r;
  }
  if (w.at === 0) {
    if (r.mode === 'lock') {
      if (r.lock && r.lock !== who) {
        w.waiting = true;
        r.waited = true;
        say('Wants the row. It is locked, so wait', 'warn');
        return r;
      }
      r.lock = who;
      w.waiting = false;
    }
    w.seen = r.seats;
    say(`${r.mode === 'lock' ? 'Lock the row and read' : 'Read'}: ${r.seats} left`);
    w.at = 1;
  } else if (w.at === 1) {
    if (w.seen! > 0) {
      say(`Is ${w.seen} more than 0? Yes`);
      w.at = 2;
    } else {
      say('Is 0 more than 0? No');
      w.end = 'full';
      w.at = 3;
      if (r.mode === 'plain') say('Say “sold out”');
    }
  } else if (w.at === 2) {
    r.seats = w.seen! - 1;
    r.sold += 1;
    w.end = 'sold';
    w.at = 3;
    say(`Save seats_left = ${r.seats}. Sold a seat`, r.sold > 1 ? 'bad' : 'good');
  } else if (r.mode === 'lock' && r.lock === who) {
    r.lock = null;
    say('Commit. The lock is gone');
  }
  return r;
  function finish() {
    w.end = w.seen ? 'sold' : 'full';
    if (w.seen) r.sold += 1;
    say(w.seen ? 'Changed 1 row, so make the order' : 'Changed 0 rows, so say “sold out”', w.seen ? 'good' : undefined);
  }
}
export const raceOver = (r: Race) => Boolean(r.workers.A.end && r.workers.B.end && !r.lock);

/* ---------- a safe column change while the site is running ---------- */
export type DeployAction = 'addRequired' | 'addNull' | 'deploy' | 'backfill' | 'require';
export interface Deploy {
  column: 'none' | 'optional' | 'required';
  code: 'old' | 'new';
  empties: boolean;
  log: { text: string; ok: boolean }[];
  broke: boolean;
}
export const newDeploy = (): Deploy => ({ column: 'none', code: 'old', empties: true, log: [], broke: false });
export function doDeploy(d: Deploy, action: DeployAction): Deploy {
  const good = (text: string, change: Partial<Deploy>): Deploy => ({ ...d, ...change, log: [...d.log, { text, ok: true }] });
  const bad = (text: string): Deploy => ({ ...d, broke: true, log: [...d.log, { text, ok: false }] });
  switch (action) {
    case 'addRequired':
      if (d.column !== 'none') return bad('The column is already there.');
      return bad('The database refused. Old rows have no phone, and the column does not allow empty values.');
    case 'addNull':
      if (d.column !== 'none') return bad('The column is already there.');
      return good('Added phone, and it may be empty. Old code does not notice it.', { column: 'optional' });
    case 'deploy':
      if (d.code === 'new') return bad('The new code is already running.');
      if (d.column === 'none') return bad('New code asked for a column that does not exist. Every page crashed, so the deploy was undone.');
      return good('New code is live. It writes a phone on every new row.', { code: 'new' });
    case 'backfill':
      if (d.column === 'none') return bad('There is no phone column to fill yet.');
      if (d.code === 'old') return good('Filled the old rows. But old code is still running, and it just added a new row with no phone.', { empties: true });
      return good('Filled every old row, a small batch at a time.', { empties: false });
    case 'require':
      if (d.column === 'none') return bad('There is no phone column yet.');
      if (d.column === 'required') return bad('It is already required.');
      if (d.empties) return bad('The database refused. Some rows still have no phone.');
      return good('phone is now required. Nothing broke on the way.', { column: 'required' });
  }
}

/* ---------- one thread, many requests ---------- */
export interface Bar { from: number; to: number; kind: 'work' | 'wait' | 'block' | 'queue' }
export const WORK = 20;
export const WAIT = 300;
/** When each request does what, in milliseconds. `blocking[i]` = request i waits without `await`. */
export function schedule(server: 'sync' | 'async', blocking: boolean[]): { rows: Bar[][]; total: number } {
  const rows: Bar[][] = blocking.map(() => []);
  let free = 0;
  if (server === 'sync') {
    blocking.forEach((_, i) => {
      if (free) rows[i].push({ from: 0, to: free, kind: 'queue' });
      rows[i].push({ from: free, to: free + WORK, kind: 'work' }, { from: free + WORK, to: free + WORK + WAIT, kind: 'block' }, { from: free + WORK + WAIT, to: free + 2 * WORK + WAIT, kind: 'work' });
      free += 2 * WORK + WAIT;
    });
    return { rows, total: free };
  }
  const back: { i: number; at: number }[] = [];
  blocking.forEach((blocks, i) => {
    if (free) rows[i].push({ from: 0, to: free, kind: 'queue' });
    rows[i].push({ from: free, to: free + WORK, kind: 'work' });
    free += WORK;
    if (blocks) {
      rows[i].push({ from: free, to: free + WAIT, kind: 'block' }, { from: free + WAIT, to: free + WAIT + WORK, kind: 'work' });
      free += WAIT + WORK;
    } else back.push({ i, at: free });
  });
  for (const { i, at } of back) {
    const start = Math.max(free, at + WAIT);
    rows[i].push({ from: at, to: at + WAIT, kind: 'wait' });
    if (start > at + WAIT) rows[i].push({ from: at + WAIT, to: start, kind: 'queue' });
    rows[i].push({ from: start, to: start + WORK, kind: 'work' });
    free = start + WORK;
  }
  return { rows, total: free };
}
