import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { code } from '../../engine/driver';
import { Btn, Row, Side, Sides } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/** Its own small React app, so the work we count is only the work you cause. */
function Island({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const first = useRef(children);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const host = document.createElement('div');
    box.current?.append(host);
    const root = createRoot(host);
    root.render(first.current);
    setReady(true);
    return () => {
      host.remove();
      window.setTimeout(() => root.unmount());
    };
  }, []);
  return (
    <div className="min-w-0">
      <div ref={box} />
      {!ready && <div inert>{children}</div>}
    </div>
  );
}

/* ---------- one component, before and after the real compiler ---------- */
type Tally = { sums: number; draws: number };
type CartProps = { items: number[]; note: string; tally: Tally };

function addUp(items: number[], tally: Tally) {
  tally.sums += 1;
  return items.reduce((sum, price) => sum + price, 0);
}
function Count({ name, times }: { name: string; times: number }) {
  return (
    <div className="flex items-center justify-between gap-2 text-[15px]">
      <code className="font-mono text-[13px] text-soft">{name}</code>
      <span key={times} className="animate-flash rounded-lg bg-muted px-2 py-0.5 text-sm font-medium tabular-nums">
        ran {times}×
      </span>
    </div>
  );
}
function PayButton({ total, tally }: { total: number; tally: Tally }) {
  tally.draws += 1;
  return (
    <>
      <div className="rounded-lg bg-primary py-2.5 text-center text-sm font-medium text-on-primary">Pay {total}</div>
      <div className="mt-1 grid gap-1.5 border-t pt-3">
        <Count name="addUp(items)" times={tally.sums} />
        <Count name="<PayButton />" times={tally.draws} />
      </div>
    </>
  );
}
const Note = ({ children }: { children: string }) => <p className="text-[15px]">Note: {children}</p>;

/** What a person writes. No memo, no useMemo. */
function CartAsWritten({ items, note, tally }: CartProps) {
  const total = addUp(items, tally);
  return (
    <>
      <Note>{note}</Note>
      <PayButton total={total} tally={tally} />
    </>
  );
}

/** React keeps the compiler's helper here. Compiled code imports it from "react/compiler-runtime". */
const { c: _c } = (React as unknown as { __COMPILER_RUNTIME: { c: (size: number) => unknown[] } }).__COMPILER_RUNTIME;

/** The output of babel-plugin-react-compiler 1.0.0 for the component above. Only the types were added. */
function CartCompiled(t0: CartProps) {
  const $ = _c(11);
  const { items, note, tally } = t0;
  let t1: number;
  if ($[0] !== items || $[1] !== tally) {
    t1 = addUp(items, tally);
    $[0] = items;
    $[1] = tally;
    $[2] = t1;
  } else {
    t1 = $[2] as number;
  }
  const total = t1;
  let t2: ReactNode;
  if ($[3] !== note) {
    t2 = <Note>{note}</Note>;
    $[3] = note;
    $[4] = t2;
  } else {
    t2 = $[4] as ReactNode;
  }
  let t3: ReactNode;
  if ($[5] !== tally || $[6] !== total) {
    t3 = <PayButton total={total} tally={tally} />;
    $[5] = tally;
    $[6] = total;
    $[7] = t3;
  } else {
    t3 = $[7] as ReactNode;
  }
  let t4: ReactNode;
  if ($[8] !== t2 || $[9] !== t3) {
    t4 = (
      <>
        {t2}
        {t3}
      </>
    );
    $[8] = t2;
    $[9] = t3;
    $[10] = t4;
  } else {
    t4 = $[10] as ReactNode;
  }
  return t4;
}

const NOTES = ['Leave at the door', 'Ring the bell', 'Call me first'];
function Compare({ done }: WatchProps) {
  const [notes, setNotes] = useState(0);
  const [items, setItems] = useState([5, 7]);
  const [left] = useState<Tally>(() => ({ sums: 0, draws: 0 }));
  const [right] = useState<Tally>(() => ({ sums: 0, draws: 0 }));
  useEffect(() => {
    if (notes >= 3 && items.length > 2) done();
  }, [notes, items, done]);
  const note = NOTES[notes % NOTES.length];
  const box = 'grid gap-3 rounded-2xl border p-4';
  return (
    <div className="grid gap-5">
      <Row>
        <Btn variant="primary" onClick={() => setNotes(notes + 1)}>
          Change the note
        </Btn>
        <Btn onClick={() => setItems([...items, 3])}>Add an item</Btn>
      </Row>
      <Sides>
        <Side label="The code you write" tone="warn">
          <div className={box}>
            <CartAsWritten items={items} note={note} tally={left} />
          </div>
        </Side>
        <Side label="The same code, after the compiler" tone="good">
          <div className={box}>
            <CartCompiled items={items} note={note} tally={right} />
          </div>
        </Side>
      </Sides>
    </div>
  );
}
const Watch = ({ done }: WatchProps) => (
  <Island>
    <Compare done={done} />
  </Island>
);

export const lesson: Lesson = {
  id: 'react-compiler',
  goal: 'say what the React Compiler does for you, when it skips your code, and which bugs it can bring to light.',
  words: [
    ['React Compiler', 'A tool that reads your components and adds memoisation for you. It is stable since version 1.0.'],
    ['Build time', 'The moment your code is turned into the files that ship. It happens on a computer, not on the phone.'],
    ['Memoisation', 'Keep the last result, and use it again when nothing it needs has changed.'],
    ['Pure', 'The same input always gives the same output, and nothing outside is changed.'],
    ['Lint rule', 'A check that reads your code without running it, and warns you about a mistake.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The same code, less work',
      intro: 'Two shopping carts. You write no `memo` and no `useMemo` in either one. Tap **Change the note** three times and watch the counters. The price has nothing to do with the note. Then tap **Add an item**.',
      View: Watch,
      takeaway: 'The **React Compiler** changed the code before it shipped. Now each piece runs only when something it needs has changed. A new note is not a reason to add up the prices again.',
      simulated: 'The compiler can’t run on this page. We ran version 1.0 on a computer and put its real output in the second cart. React runs both carts for real.',
    },
    codeStep({
      title: 'Here is what the compiler makes',
      intro: 'You never write this file, but you may meet it while debugging. `$` is a small notebook that React keeps for this component. Each number is one line in it.',
      file: 'Basket.jsx, after the build',
      lang: 'jsx',
      code: `
// You write:
//   const total = addUp(items);
//   return <Bill total={total} note={note} />;

function Basket({ items, note }) {
  const $ = _c(5);

  let total = $[1];
  if ($[0] !== items) {
    total = addUp(items);
    $[0] = items;
    $[1] = total;
  }

  let view = $[4];
  if ($[2] !== total || $[3] !== note) {
    view = <Bill total={total} note={note} />;
    $[2] = total;
    $[3] = note;
    $[4] = view;
  }
  return view;
}`,
      controls: { event: choice('Why does it draw?', ['The first time', 'A new note', 'Only the parent drew']) },
      frames: ({ event }) => {
        const first = event === 'The first time';
        const note = event === 'A new note';
        const items = 'same';
        return [
          {
            at: 'const $ = _c(5)',
            say: first
              ? 'React draws `Basket` for the first time. This line asks for a notebook with 5 empty lines.'
              : 'React draws `Basket` again. It gets **the same notebook** back, with the notes from last time.',
            vars: { notebook: first ? 'empty' : 'filled in' },
          },
          ...(first ? [] : [{ at: 'let total = $[1]', say: '`total` starts with the answer from the notebook: 12.', vars: { items, total: '12 (kept)' } }]),
          {
            at: 'if ($[0] !== items)',
            say: first ? 'Are these the `items` from last time? The notebook is empty, so no.' : 'Are these the `items` from last time? Yes. So everything inside this `if` is skipped. No adding up, `total` is still 12.',
            vars: first ? { items: 'new', addUp: 'about to run' } : { items, addUp: 'skipped', total: '12 (kept)' },
          },
          ...(first
            ? [{ at: ['    total = addUp', '$[0] = items', '$[1] = total;'], say: 'So it does the work, and writes down two things: what it used, and what came out.', vars: { items: 'new', addUp: 'ran', total: '12' } }]
            : []),
          {
            at: 'if ($[2] !== total',
            say: first
              ? 'The same question for the picture. Nothing is written down yet, so it has to be made.'
              : note
                ? 'The same question for the picture. `total` is the same, but `note` is new. So this part must run.'
                : 'The same question for the picture. `total` and `note` are both the same. Skipped too.',
            vars: { total: first ? '12' : '12 (kept)', note: first || note ? 'new' : 'same' },
          },
          ...(first || note
            ? [
                { at: 'view = <Bill', say: 'It makes a new `<Bill />` and writes it in the notebook, next to the values it used.', vars: { note: 'new', Bill: 'new' } },
                { at: 'return view', say: first ? 'React draws `Bill`. The next draw can use the notebook.' : 'React draws `Bill` with the new note. Only this part ran. The adding up did not.', vars: { addUp: first ? 'ran' : 'skipped', Bill: 'drawn' } },
              ]
            : [{ at: 'return view', say: 'It gives back the **very same** picture as last time. React sees that and doesn’t even draw `Bill`.', vars: { addUp: 'skipped', Bill: 'skipped' } }]),
        ];
      },
      more: {
        title: 'How do you turn it on in React Native?',
        body: 'React Native builds your JavaScript with a tool called Babel. The compiler is a plugin for it, and it must be the **first** plugin in the list, because it needs to read your original code. New Expo apps have had it on by default since SDK 54. In React DevTools, a compiled component gets a “Memo” badge with a small sparkle.',
        lang: 'js',
        code: `// npm install -D babel-plugin-react-compiler
// babel.config.js
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    'babel-plugin-react-compiler', // must be first
    // ...your other plugins
  ],
};`,
      },
      simulated: 'Real output has more lines and names like `t1`. We shortened it by hand. The logic is the same.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'The compiler is on. Each question shows some code from the app.',
      questions: [
        {
          ask: 'This component writes to a prop. What does the compiler do?',
          lang: 'jsx',
          code: `
function Trip({ trip }) {
  trip.seen = true;
  return <TripMap stops={trip.stops} />;
}`,
          right: 1,
          options: [
            ['It stops the build with an error', 'By default it doesn’t. An app with one bad component can still ship.'],
            ['It leaves `Trip` as it is, and still improves the other components', 'It sees a broken rule. It can’t be sure what is safe, so it skips this one and goes on.'],
            ['It fixes the line for you', 'It never repairs your code. The lint rule tells you about it, and you fix it.'],
          ],
        },
        {
          ask: 'Two different components both call the slow `addUp` with the **same** `items`. How often does it run for the first screen?',
          lang: 'jsx',
          code: `
function Basket({ items }) {
  return <p>Total: {addUp(items)}</p>;
}
function Header({ items }) {
  return <p>To pay: {addUp(items)}</p>;
}`,
          right: 2,
          options: [
            ['Once, the compiler sees it is the same', 'Every component has its own notebook. They can’t look into each other’s.'],
            ['Not at all, the build already did it', 'The build changes the code, but it doesn’t know your items. They only exist when the app runs.'],
            ['Twice', 'One time for each component. If that is too slow, add up once in the parent and pass the total down.'],
          ],
        },
        {
          ask: 'A screen shows old data since you turned the compiler on. You add this line, and it works again. What now?',
          lang: 'jsx',
          code: `
function Prices({ store }) {
  'use no memo';
  return <p>{store.getPrice()}</p>;
}`,
          right: 0,
          options: [
            ['The component probably breaks a rule of React. Find it, fix it, and take the line out', 'The price changes inside `store`, but `store` itself looks the same. So the compiler keeps the old price. `"use no memo"` skips one function: a tool to find the problem, not the repair.'],
            ['Done, leave the line there', 'The broken rule is still there. It can bite again when the code around it changes.'],
            ['The compiler has a bug, turn it off for the whole app', 'That is possible, but rare. Most of the time the code reads or changes something it should not.'],
          ],
        },
        {
          ask: 'What does the compiler do with this old component?',
          lang: 'jsx',
          code: `
class OldChart extends Component {
  render() {
    return <Bars data={this.props.data} />;
  }
}`,
          right: 2,
          options: [
            ['It turns it into a function first', 'It never changes what kind of component you wrote.'],
            ['It adds memoisation, like everywhere', 'It works on function components and hooks. A class is neither.'],
            ['Nothing', 'Class components stay exactly as they are. They still work, but without the extra help.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'The compiler trusts two promises: a component **changes nothing** it was given, and it uses **only** its props, state and context. Finish this list of borrowed books so it keeps both. `today` is a day number, like 12.',
      file: 'Loans.jsx',
      lang: 'jsx',
      code: `
export default function Loans({ books, today }) {
  const sorted = [[copy]].sort((a, b) => a.due - b.due);

  return (
    <ul>
      {sorted.map((book) => (
        <li key={book.title}>
          {book.title}:
          {book.due < [[now]] ? ' late' : ' fine'}
        </li>
      ))}
    </ul>
  );
}`,
      gaps: {
        copy: {
          answer: '[...books]',
          alts: ['books.slice()', 'Array.from(books)', 'books.concat()'],
          hint: '`sort` changes the list it works on. So give it a copy. Three dots inside `[ ]` make one.',
          say: (v) => (v === 'books' ? 'That sorts the parent’s own list. Every other screen that uses it now sees a different order.' : v === '...books' ? 'Almost. The three dots need a new list around them: `[ ]`.' : undefined),
        },
        now: {
          answer: 'today',
          hint: 'Which prop tells us what day it is?',
          say: (v) => (/date/i.test(v) ? 'That reads the clock while drawing. The clock is not a prop, so nobody can see that the answer changed. Which prop has the day?' : undefined),
        },
      },
      wrong: { copy: 'books', now: 'today' },
      run: {
        env: 'web',
        support: `
const myBooks = [{ title: 'Old Maps', due: 20 }, { title: 'Snow Bread', due: 9 }, { title: 'Tall Ships', due: 14 }];`,
        preview: `
function ParentList() {
  return <p className="soft">The parent’s own list: {myBooks.map((b) => b.title).join(', ')}</p>;
}
function Preview() {
  const [today, setToday] = React.useState(12);
  return (
    <div>
      <p>Day {today}</p>
      <Loans books={myBooks} today={today} />
      <ParentList day={today} />
      <button onClick={() => setToday(today + 3)}>3 days later</button>
    </div>
  );
}`,
        checks: [
          {
            name: 'The first book to return is on top',
            run: async (t) => {
              await t.render('default', { books: code('myBooks'), today: 12 });
              const shown = (await t.texts('li')).join(', ');
              t.expect(shown === 'Snow Bread: late, Tall Ships: fine, Old Maps: fine', `On day 12 the list says “${shown}”. Snow Bread was due on day 9, so it is late.`);
            },
          },
          {
            name: 'The parent’s list is not changed',
            run: async (t) => {
              await t.render('default', { books: code('myBooks'), today: 12 });
              const order = await t.eval("myBooks.map((b) => b.title).join(', ')");
              t.expect(order === 'Old Maps, Snow Bread, Tall Ships', `The parent’s list is now “${order}”. This component moved the books around in it. Sort a copy.`);
            },
          },
          {
            name: 'A new day gives a new answer',
            run: async (t) => {
              await t.render('default', { books: code('myBooks'), today: 12 });
              await t.render('default', { books: code('myBooks'), today: 18 });
              const shown = (await t.texts('li')).join(', ');
              t.expect(shown === 'Snow Bread: late, Tall Ships: late, Old Maps: fine', `On day 18 the list says “${shown}”. Tall Ships was due on day 14, so it is late now.`);
            },
          },
        ],
      },
      passed: 'That’s it. Same props, same picture, and nothing outside was touched. This is code the compiler can safely remember.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'This scoreboard looks fine the first time. Tap **Draw again** in the preview and watch the name grow. Rewrite `Scoreboard` so it is safe to draw ten times, or to remember. Show one `<li>` for each player, best score first, like `Bo 20`. The player whose `id` is `myId` gets “(you)” after the name: `Ada (you) 30`. Don’t change `players` or anything in it.',
      file: 'Scoreboard.jsx',
      starter: `export default function Scoreboard({ players, myId }) {
  players.sort((a, b) => b.score - a.score);

  const me = players.find((player) => player.id === myId);
  me.name = me.name + ' (you)';

  return (
    <ul>
      {players.map((player) => (
        <li key={player.id}>{player.name} {player.score}</li>
      ))}
    </ul>
  );
}
`,
      answer: `export default function Scoreboard({ players, myId }) {
  const sorted = [...players].sort((a, b) => b.score - a.score);

  return (
    <ul>
      {sorted.map((player) => (
        <li key={player.id}>
          {player.name}{player.id === myId ? ' (you)' : ''} {player.score}
        </li>
      ))}
    </ul>
  );
}
`,
      alts: [
        `const label = (player, myId) => (player.id === myId ? \`\${player.name} (you)\` : player.name);
const Scoreboard = ({ players, myId }) => {
  const rows = players
    .map((player) => ({ ...player, name: label(player, myId) }))
    .sort((a, b) => b.score - a.score);
  return <ul>{rows.map(({ id, name, score }) => <li key={id}>{\`\${name} \${score}\`}</li>)}</ul>;
};
export default Scoreboard;`,
        `export default function Scoreboard(props) {
  const best = Array.from(props.players);
  best.sort((a, b) => (a.score < b.score ? 1 : -1));
  const items = [];
  for (const p of best) {
    items.push(<li key={p.id}>{p.name} {p.id === props.myId && '(you) '}{p.score}</li>);
  }
  return <ol>{items}</ol>;
}`,
      ],
      wrong: [
        `export default function Scoreboard({ players, myId }) {
  const sorted = players.sort((a, b) => b.score - a.score);
  return <ul>{sorted.map((p) => <li key={p.id}>{p.name}{p.id === myId ? ' (you)' : ''} {p.score}</li>)}</ul>;
}`,
        `export default function Scoreboard({ players, myId }) {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  sorted.find((p) => p.id === myId).name += ' (you)';
  return <ul>{sorted.map((p) => <li key={p.id}>{p.name} {p.score}</li>)}</ul>;
}`,
        `export default function Scoreboard({ players, myId }) {
  const sorted = [...players].sort((a, b) => a.score - b.score);
  return <ul>{sorted.map((p) => <li key={p.id}>{p.name}{p.id === myId ? ' (you)' : ''} {p.score}</li>)}</ul>;
}`,
      ],
      hints: [
        'Two lines break the promise. `players.sort` moves things in somebody else’s list. `me.name = ...` writes on somebody else’s player.',
        'Sort a copy: `const sorted = [...players].sort((a, b) => b.score - a.score);`',
        'A copied list still holds the **same players**. So don’t write on a player. Decide what to show while you draw it: `{player.id === myId ? \' (you)\' : \'\'}`',
      ],
      run: {
        env: 'web',
        support: `
const team = [{ id: 1, name: 'Bo', score: 20 }, { id: 2, name: 'Ada', score: 30 }, { id: 3, name: 'Kim', score: 10 }];`,
        preview: `
function Preview() {
  const [draws, setDraws] = React.useState(1);
  return (
    <div>
      <Scoreboard players={team} myId={2} />
      <button onClick={() => setDraws(draws + 1)}>Draw again</button>
      <p className="soft">Drawn {draws} {draws === 1 ? 'time' : 'times'}, always with the same team.</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'The best score is on top, and “(you)” is there',
            run: async (t) => {
              await t.render('default', { players: code('team'), myId: 2 });
              const shown = (await t.texts('li')).join(', ');
              t.expect(shown === 'Ada (you) 30, Bo 20, Kim 10', `The list says “${shown}”. It should say “Ada (you) 30, Bo 20, Kim 10”.`);
            },
          },
          {
            name: 'Drawing again gives the same list',
            run: async (t) => {
              await t.render('default', { players: code('team'), myId: 2 });
              await t.render('default', { players: code('team'), myId: 2 });
              await t.render('default', { players: code('team'), myId: 2 });
              const shown = (await t.texts('li')).join(', ');
              t.expect(shown === 'Ada (you) 30, Bo 20, Kim 10', `After three draws with the same players the list says “${shown}”. Each draw left something behind.`);
            },
          },
          {
            name: 'The players are not changed',
            run: async (t) => {
              await t.render('default', { players: code('team'), myId: 2 });
              const names = await t.eval("team.map((p) => p.name).join(', ')");
              t.expect(!String(names).includes('you'), 'A player’s name was changed for the whole app. A copy of the list still holds the same players, so don’t write on them.');
              t.expect(names === 'Bo, Ada, Kim', `The list you were given is now in the order “${names}”. It was “Bo, Ada, Kim”. Sort a copy.`);
            },
          },
          {
            name: 'It works for another player too',
            run: async (t) => {
              await t.render('default', { players: code('team'), myId: 3 });
              const shown = (await t.texts('li')).join(', ');
              t.expect(shown === 'Ada 30, Bo 20, Kim (you) 10', `With \`myId\` 3 the list says “${shown}”. Now Kim should get “(you)”.`);
            },
          },
        ],
      },
      passed: 'All checks pass. Draw it once or a hundred times, the result is the same. Good to know: when we tried the first version, compiler 1.0 did not warn us. So this one is on you.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Clean up the inbox before we turn on the compiler', body: '`useMinuteTick` draws the inbox again **every minute**, so “2 min ago” stays right. I moved the time math into a helper. The lint rules pass, so the React Compiler is safe to turn on.' },
      file: 'Inbox.jsx',
      lang: 'jsx',
      diff: `
+ function timeAgo(sentAt) {
+   const minutes = Math.floor((Date.now() - sentAt) / 60000);
+   return minutes + ' min ago';
+ }
+
  function Inbox({ messages }) {
-   const now = useMinuteTick();
+   useMinuteTick();

    return (
      <ul>
        {messages.map((m) => (
          <li key={m.id}>
            {m.text}
-           <small>{minutesBetween(m.sentAt, now)} min ago</small>
+           <small>{timeAgo(m.sentAt)}</small>
          </li>
        ))}
      </ul>
    );
  }`,
      bug: {
        line: ['Date.now() - sentAt', '{timeAgo(m.sentAt)}', '  useMinuteTick();', 'function timeAgo(sentAt)'],
        why: 'The helper secretly reads the clock. The compiler sees a list that needs only `messages`. The messages are the same, so it reuses the old list, minute after minute.',
        miss: 'That line is fine. The text depends on two things: when the message was sent, and what time it is **now**. Can the compiler still see both?',
        missAt: {
          'const now = useMinuteTick()': 'This old line was the good one. `now` was a value everybody could see. Look at what replaced it.',
          'messages.map(': 'The map is fine. But which values does the compiler think this list needs?',
        },
      },
      questions: [
        {
          ask: 'The compiler is on. Someone keeps the inbox open for ten minutes. What do they see?',
          right: 1,
          options: [
            ['The times go up, like before', '`Inbox` does draw each minute. But the compiled code asks “new messages?”, hears “no”, and reuses the finished list.'],
            ['“2 min ago” stays there for ten minutes', 'The list is remembered with only `messages` as its reason to change. The clock is hidden inside the helper.'],
            ['The build fails', 'Nothing warns you. We ran the real compiler and its lint rules on this code: no complaints, because the clock is hidden in a helper.'],
          ],
        },
        {
          ask: 'What is the best fix?',
          right: 0,
          options: [
            ['Pass the time in: `const now = useMinuteTick()` and `timeAgo(m.sentAt, now)`', 'Now the time is a value the compiler can see. When it changes, the list is made again.'],
            ['Put `"use no memo"` in `Inbox` and leave it there', 'It would hide the problem. But the helper still reads the clock in secret, and the next screen that uses it breaks again.'],
            ['Wrap the list in `useMemo` with `[messages]`', 'That does by hand exactly what the compiler did: remember the list until the messages change.'],
          ],
        },
      ],
      takeaway: 'ask what a component reads that is **not** a prop, state or context. The clock, a random number and a ref’s `.current` are the usual ones.',
    },
  ],
  recap: {
    points: [
      'The React Compiler works at **build time**. It rewrites your components and hooks so they reuse old results.',
      'You write plain code. For new code you rarely need `memo`, `useMemo` or `useCallback` by hand.',
      'If it sees a broken rule, it skips that one component and carries on. The lint rules in `eslint-plugin-react-hooks` tell you which and why.',
      'It can’t see everything. Keep components pure: change nothing you were given, and read only props, state and context.',
      '`"use no memo"` skips one function. Use it to find a problem, then remove it.',
    ],
    explain: {
      ask: 'A teammate asks: “We have the React Compiler now. Can I forget about how React draws?” What do you say?',
      answer:
        'You can forget most of the memo and useCallback typing. But the compiler trusts you. It believes that a component gives the same picture for the same props and state, and that it changes nothing outside. If I sort a prop in place, or read the clock inside a helper, it may skip my component, or worse, remember an old result. So I still write pure components, and I keep the lint rules on.',
    },
    sources: [
      { title: 'React docs: React Compiler', url: 'https://react.dev/learn/react-compiler/introduction' },
      { title: 'React docs: Installing it (Babel, Metro)', url: 'https://react.dev/learn/react-compiler/installation' },
      { title: 'React docs: Debugging the compiler', url: 'https://react.dev/learn/react-compiler/debugging' },
      { title: 'React docs: "use no memo"', url: 'https://react.dev/reference/react-compiler/directives/use-no-memo' },
      { title: 'React docs: The lint rules', url: 'https://react.dev/reference/eslint-plugin-react-hooks' },
      { title: 'React blog: React Compiler 1.0', url: 'https://react.dev/blog/2025/10/07/react-compiler-1' },
    ],
    versions: 'This lesson is about React Compiler 1.0 with React 19. It also supports React 17 and 18, with one extra package. We tried the examples with `babel-plugin-react-compiler` 1.0.0 and `eslint-plugin-react-hooks` 7.1.1.',
  },
};
