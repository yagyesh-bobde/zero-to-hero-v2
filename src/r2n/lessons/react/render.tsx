import { useState } from 'react';
import { code } from '../../engine/driver';
import { Btn, cn, Log, Phone, Side, Sides, Stat, type LogLine } from '../../kit';
import { choice, codeStep, toggle, type Lesson, type WatchProps } from '../../types';

const PARTS = [
  { id: 'Order', depth: 0, note: 'remembers the cups' },
  { id: 'Title', depth: 1, note: 'always the same text' },
  { id: 'Cups', depth: 1, note: 'shows the number' },
  { id: 'Tips', depth: 1, note: 'always the same text' },
  { id: 'Heart', depth: 1, note: 'remembers the like' },
] as const;
type Name = (typeof PARTS)[number]['id'];

function Watch({ done }: WatchProps) {
  const [cups, setCups] = useState(1);
  const [liked, setLiked] = useState(false);
  const [calls, setCalls] = useState<Record<Name, number>>({ Order: 1, Title: 1, Cups: 1, Tips: 1, Heart: 1 });
  const [last, setLast] = useState<{ ran: readonly Name[]; changed: string } | null>(null);
  const [used, setUsed] = useState<string[]>([]);
  const draw = (who: string, ran: readonly Name[], changed: string) => {
    setCalls((old) => ({ ...old, ...Object.fromEntries(ran.map((name) => [name, old[name] + 1])) }));
    setLast({ ran, changed });
    const next = [...used, who];
    setUsed(next);
    if (next.includes('cups') && next.includes('heart')) done();
  };
  return (
    <Sides>
      <Side label="What a person sees">
        <Phone title="Coffee order" label="Coffee app" height={274}>
          <div key={`cups${cups}`} className={cn('rounded-xl border px-3 py-2 text-center text-lg font-semibold tabular-nums', cups > 1 && last?.changed === 'cups' && 'animate-flash')}>
            {cups} {cups === 1 ? 'cup' : 'cups'}
          </div>
          <p className="text-center text-[13px] text-soft">Tip: bring your own cup.</p>
          <div className="mt-auto grid gap-2">
            <Btn
              variant="primary"
              onClick={() => {
                setCups(cups + 1);
                draw('cups', PARTS.map((p) => p.id), 'cups');
              }}
            >
              Add a cup
            </Btn>
            <Btn
              onClick={() => {
                setLiked(!liked);
                draw('heart', ['Heart'], 'heart');
              }}
            >
              <span key={String(liked)} className={cn('rounded px-1', last?.changed === 'heart' && 'animate-flash')}>
                {liked ? '♥ Liked' : '♡ Like'}
              </span>
            </Btn>
          </div>
        </Phone>
      </Side>
      <Side label="Functions React calls">
        <ul className="grid gap-1.5" aria-label="Components and how often React called them">
          {PARTS.map((part) => {
            const ran = last?.ran.includes(part.id);
            return (
              <li
                key={`${part.id}${calls[part.id]}`}
                style={{ marginLeft: part.depth * 18 }}
                className={cn('flex min-h-10 items-center justify-between gap-2 rounded-xl border px-3 py-1', ran ? 'animate-flash border-warn-line bg-warn-bg text-warn' : 'bg-card')}
              >
                <span className="min-w-0">
                  <span className="font-mono text-[13px] font-medium">{part.id}</span>
                  <span className={cn('ml-2 text-xs', !ran && 'text-soft')}>{part.note}</span>
                </span>
                <span className="text-xs font-medium whitespace-nowrap tabular-nums">called {calls[part.id]}×</span>
              </li>
            );
          })}
        </ul>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Functions called" value={last ? last.ran.length : '–'} tone={last ? 'warn' : undefined} />
          <Stat label="Changed on screen" value={last ? 1 : '–'} tone={last ? 'good' : undefined} />
        </div>
      </Side>
    </Sides>
  );
}

type Moment = 'The first draw' | 'A tap on the button';
function linesFor(moment: Moment, strict: boolean, index: number): LogLine[] {
  const once = ['Order runs', 'Total runs', 'Menu runs'];
  // Each frame before the commit adds the lines of one component.
  const upTo = moment === 'The first draw' ? index + 1 : index;
  return once.slice(0, Math.max(0, upTo)).flatMap((text) => (strict ? [text, { text: `${text} (extra check)`, tone: 'warn' as const }] : [text]));
}

export const lesson: Lesson = {
  id: 'render',
  goal: 'say what a render is, what starts one, and why a component must not change anything while it draws.',
  words: [
    ['Component', 'A function that returns what a piece of the screen should look like.'],
    ['Render', 'React calls your component function and reads what it returns. In this course we also say “React draws”.'],
    ['Commit', 'The moment React puts the differences on the real screen.'],
    ['Pure', 'Same input, same answer, and nothing else in the app gets changed on the way.'],
    ['Strict Mode', 'A helper that calls your components twice while you develop, so mistakes show up early.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Five functions run, one word changes',
      intro: 'Tap **Add a cup**, then tap **Like**. Watch which functions React calls, and how little changes on the phone.',
      View: Watch,
      takeaway: 'A **render** is React calling your function to ask “what should this look like now?”. When a component draws again, the components inside it draw again too. Then React changes only what is different on the screen.',
      simulated: 'We count one call per draw. The next step shows when React calls twice.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'One parent, two children. Run it for the first draw, then for a tap. Then turn on **Strict Mode** and look at the log.',
      file: 'Order.jsx',
      lang: 'jsx',
      code: `
function Total({ cups }) {
  console.log('Total runs');
  return <p>Total: {cups * 3} coins</p>;
}

function Menu() {
  console.log('Menu runs');
  return <p>One cup costs 3 coins</p>;
}

export default function Order() {
  const [cups, setCups] = useState(1);
  console.log('Order runs');
  return (
    <div>
      <Total cups={cups} />
      <Menu />
      <button onClick={() => setCups(cups + 1)}>Add</button>
    </div>
  );
}`,
      controls: {
        moment: choice('What happens', ['The first draw', 'A tap on the button']),
        strict: toggle('Strict Mode is on (only works while you develop)'),
      },
      frames: ({ moment, strict }) => {
        const twice = strict ? ' Strict Mode calls it a second time, to check that the answer is the same.' : '';
        if (moment === 'The first draw') {
          return [
            { at: 'function Order()', say: `The app starts. React calls \`Order\` to find out what the screen looks like.${twice}`, vars: { cups: '1' } },
            { at: ['function Total', '<Total cups'], say: `\`Order\` returned a \`<Total>\`, so React calls \`Total\` next and gives it \`cups\`.${twice}`, vars: { cups: '1' } },
            { at: ['function Menu', '<Menu />'], say: `Then \`Menu\`. It goes on like this until there are no more components inside.${twice}`, vars: { cups: '1' } },
            { at: '<div>', say: 'Rendering is over. Now the **commit**: React builds the real screen from all those answers, once.', vars: { cups: '1', 'changed on screen': 'everything' } },
          ];
        }
        return [
          { at: 'setCups(cups + 1)', say: 'Someone taps. A set call changes the state, and **that** is what asks React for a new render.', vars: { cups: '1' } },
          { at: 'function Order()', say: `React calls the component that owns the state: \`Order\`.${twice}`, vars: { cups: '2' } },
          { at: ['function Total', '<Total cups'], say: `Its children are called too. \`Total\` gets the new \`cups\` and answers “6 coins”.${twice}`, vars: { cups: '2' } },
          { at: ['function Menu', '<Menu />'], say: `\`Menu\` is called as well, even though nothing about it changed. Its parent drew again, and that is enough.${twice}`, vars: { cups: '2' } },
          { at: 'Total: {cups * 3}', say: 'The **commit**: React compares the new answers with the old ones. Only the number is different, so only the number is changed.', vars: { cups: '2', 'changed on screen': '3 → 6' } },
        ];
      },
      View: ({ values, index, isLast }) => {
        const first = values.moment === 'The first draw';
        const shown = first ? isLast : true;
        return (
          <div className="grid gap-3">
            <Log label="console.log" lines={linesFor(values.moment, values.strict, index)} height={164} empty="Nothing logged yet." />
            <div className="grid min-h-[112px] content-center gap-1 rounded-xl border bg-card px-4 py-3 text-sm">
              {shown ? (
                <>
                  <p>
                    Total: <span key={String(isLast)} className={cn('rounded font-semibold', isLast && 'animate-flash')}>{!first && isLast ? 6 : 3}</span> coins
                  </p>
                  <p>One cup costs 3 coins</p>
                  <span className="mt-1 w-fit rounded-lg bg-primary px-3 py-1 text-on-primary">Add</span>
                </>
              ) : (
                <p className="text-soft">Nothing on the screen yet. React is still asking.</p>
              )}
            </div>
          </div>
        );
      },
      more: {
        title: 'Is it bad that Menu runs again?',
        body: 'Usually not. Calling a small function is very fast, and the screen isn’t touched when the answer is the same. When a component is slow, you can tell React to skip it. That is what `memo` and the React Compiler do, and both have their own lesson later.',
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      code: `
function Footer() {
  console.log('Footer runs');
  return <input placeholder="Your email" />;
}

export default function Page() {
  const [tab, setTab] = useState('news');
  return (
    <div>
      <button onClick={() => setTab('sport')}>Sport</button>
      <h1>{tab}</h1>
      <Footer />
    </div>
  );
}`,
      questions: [
        {
          ask: 'The page is open and someone taps **Sport**. Does “Footer runs” show up in the log again?',
          right: 2,
          options: [
            ['No, because Footer doesn’t use `tab`', 'React doesn’t look at that by default. It calls the children of a component that draws again.'],
            ['No, because Footer has no props', 'Having no props doesn’t protect it. Its parent draws again, so it draws again.'],
            ['Yes, because its parent draws again', '`Page` owns the state that changed. React calls `Page`, and then everything inside it.'],
          ],
        },
        {
          ask: 'Before the tap, someone typed half of their email in the footer. What happens to that text?',
          right: 0,
          options: [
            ['It stays', '`Footer` returns the same thing as before. In the commit there is nothing to change there, so React leaves the text field alone.'],
            ['It is gone, because Footer was drawn again', 'Drawing means calling the function. It doesn’t mean throwing the old text field away.'],
            ['It moves to the heading', 'React compares piece by piece. The heading and the text field are different pieces.'],
          ],
        },
        {
          ask: 'The tab is already `sport`. Someone taps **Sport** again. What changes on the screen?',
          right: 1,
          options: [
            ['The whole page blinks', 'Even a normal draw doesn’t blink. React only touches what is different.'],
            ['Nothing', 'The new value is the same as the old one. React sees that and skips the work.'],
            ['The heading is removed and made again', 'React only changes the heading when its text is different.'],
          ],
        },
        {
          ask: 'With Strict Mode on, your log shows every line twice. What will people see in the finished app?',
          right: 2,
          options: [
            ['Everything twice as slow', 'The extra call only happens while you develop. It is not in the finished app.'],
            ['Two footers', 'React calls the function twice, but it uses one answer.'],
            ['Nothing special, it runs once there', 'Strict Mode’s extra call is a test for you. The finished app doesn’t do it.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'This shows who sits where at a wedding table, from A to Z. It has to be **pure**: draw it ten times, and you get the same list ten times. And it must not change the list it was given.',
      file: 'Table.jsx',
      lang: 'jsx',
      code: `
function Seat({ name, number }) {
  return <li>{[[label]]}. {name}</li>;
}

export default function Table({ guests }) {
  const sorted = [[copy]].sort();
  return (
    <ul>
      {sorted.map((name, i) => (
        <Seat key={name} name={name} number={i + 1} />
      ))}
    </ul>
  );
}`,
      gaps: {
        label: {
          answer: 'number',
          hint: 'The seat number is handed to `Seat` from outside. Use the name it has there.',
          say: (v) => (/\+\+|\+=|count|seat/i.test(v) ? 'A counter that goes up would go up again on every draw. Use the number that `Seat` is given.' : v === 'i' ? '`i` only exists inside `Table`. What does `Seat` call it?' : undefined),
        },
        copy: {
          answer: '[...guests]',
          alts: ['guests.slice()', 'Array.from(guests)'],
          hint: '`sort` changes the list you call it on. Make a copy first: `[...list]` puts everything from a list in a new one.',
          say: (v) => (v === 'guests' ? 'It looks right on the screen. But `sort` changes the list itself, and that list belongs to someone else. Sort a copy.' : undefined),
        },
      },
      wrong: { label: 'number', copy: 'guests' },
      run: {
        env: 'web',
        support: `const party = ['Zed', 'Ada', 'Mo'];`,
        preview: `
function Preview() {
  const [draws, setDraws] = React.useState(1);
  return (
    <div>
      <style>{'ul { list-style: none; padding: 0; }'}</style>
      <p><strong>Sorted, for the table</strong></p>
      <Table guests={party} />
      <p className="soft">The list we gave it: {party.join(', ')}</p>
      <button onClick={() => setDraws(draws + 1)}>Draw again</button>
      <span className="soft">Drawn {draws}×</span>
    </div>
  );
}`,
        checks: [
          {
            name: 'Guests are in order, with the right numbers',
            run: async (t) => {
              await t.render('Table', { guests: ['Zed', 'Ada', 'Mo'] });
              const rows = (await t.texts('li')).join(', ');
              t.expect(rows === '1. Ada, 2. Mo, 3. Zed', `The table shows “${rows}”. It should show “1. Ada, 2. Mo, 3. Zed”.`);
            },
          },
          {
            name: 'It doesn’t change the list it was given',
            run: async (t) => {
              await t.render('Table', { guests: code('party') });
              const after = String(await t.eval('party.join(", ")'));
              t.expect(after === 'Zed, Ada, Mo', `We gave it “Zed, Ada, Mo”. After drawing, our own list says “${after}”. Sort a copy.`);
            },
          },
        ],
      },
      passed: 'It is pure now. The seat number comes from outside, and the list we gave it is still the way it was.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'A bakery shows who is in line. Write `Line`, which gets `names`, a list of names. Show each one in an `li` as `1. Ada`, `2. Bo` and so on. Add a **Refresh** button and the text `Refreshed: 0`. Each tap makes that number one higher, and the places in line must stay the same.',
      file: 'Line.jsx',
      starter: `import { useState } from 'react';

export default function Line({ names }) {
  // 1. remember how often someone tapped Refresh

  return (
    <div>
      <button>Refresh</button>
      {/* 2. show "Refreshed: 0" and the names with their place */}
    </div>
  );
}
`,
      answer: `import { useState } from 'react';

export default function Line({ names }) {
  const [times, setTimes] = useState(0);

  return (
    <div>
      <button onClick={() => setTimes(times + 1)}>Refresh</button>
      <p>Refreshed: {times}</p>
      <ul>
        {names.map((name, i) => (
          <li key={name}>
            {i + 1}. {name}
          </li>
        ))}
      </ul>
    </div>
  );
}
`,
      alts: [
        `import { useState } from 'react';
const Person = ({ text }) => <li>{text}</li>;
export default function Line(props) {
  const [n, setN] = useState(0);
  const rows = [];
  let place = 0;
  for (const name of props.names) {
    place += 1;
    rows.push(<Person key={place} text={\`\${place}. \${name}\`} />);
  }
  return <section><ol>{rows}</ol><p>Refreshed: {n}</p><button onClick={() => setN((old) => old + 1)}>Refresh</button></section>;
}`,
      ],
      wrong: [
        `import { useState } from 'react';
let place = 0;
export default function Line({ names }) {
  const [times, setTimes] = useState(0);
  return (
    <div>
      <button onClick={() => setTimes(times + 1)}>Refresh</button>
      <p>Refreshed: {times}</p>
      <ul>{names.map((name) => { place += 1; return <li key={name}>{place}. {name}</li>; })}</ul>
    </div>
  );
}`,
        `export default function Line({ names }) {
  let times = 0;
  return (
    <div>
      <button onClick={() => { times = times + 1; }}>Refresh</button>
      <p>Refreshed: {times}</p>
      <ul>{names.map((name, i) => <li key={name}>{i + 1}. {name}</li>)}</ul>
    </div>
  );
}`,
      ],
      hints: [
        'Only state can start a new draw: `const [times, setTimes] = useState(0);`',
        'In `names.map((name, i) => ...)`, `i` is the position, starting at 0. So the place in line is `i + 1`.',
        'The row is `<li key={name}>{i + 1}. {name}</li>`, and the button gets `onClick={() => setTimes(times + 1)}`.',
      ],
      run: {
        env: 'web',
        preview: `
function Preview() {
  if (typeof Line !== 'function') return null;
  return (
    <div>
      <style>{'ul, ol { list-style: none; padding: 0; }'}</style>
      <Line names={['Ada', 'Bo', 'Cleo']} />
    </div>
  );
}`,
        checks: [
          {
            name: 'Everyone has their place in line',
            run: async (t) => {
              await t.render('default', { names: ['Ada', 'Bo', 'Cleo'] });
              const rows = (await t.texts('li')).join(', ');
              t.expect(rows, 'There are no `li` rows yet. Show one for each name.');
              t.expect(rows === '1. Ada, 2. Bo, 3. Cleo', `The line shows “${rows}”. It should show “1. Ada, 2. Bo, 3. Cleo”.`);
            },
          },
          {
            name: 'Refresh counts the taps',
            run: async (t) => {
              await t.render('default', { names: ['Ada', 'Bo'] });
              const before = await t.text();
              t.expect(before.includes('Refreshed: 0'), 'We looked for the text “Refreshed: 0” at the start, but it isn’t there.');
              await t.click('Refresh');
              await t.click('Refresh');
              const after = /Refreshed: ?(\S*?)(?=1\.|Refresh|$)/.exec(await t.text())?.[1] ?? '?';
              t.expect((await t.text()).includes('Refreshed: 2'), `After two taps it says “Refreshed: ${after}”. It should be 2. A normal variable doesn’t ask React to draw again, state does.`);
            },
          },
          {
            name: 'Places stay the same after a new draw',
            run: async (t) => {
              await t.render('default', { names: ['Ada', 'Bo'] });
              await t.click('Refresh');
              const rows = (await t.texts('li')).join(', ');
              t.expect(rows === '1. Ada, 2. Bo', `After one more draw the line shows “${rows}”. It should still be “1. Ada, 2. Bo”. Work the place out fresh in each draw.`);
            },
          },
        ],
      },
      passed: 'All checks pass. State starts the new draw, and each draw works out the same answer. That is a pure component.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Count how often people open a gym class', body: 'We now track every time someone opens a class from the list. The team can finally see which classes are popular.' },
      file: 'ClassRow.jsx',
      lang: 'jsx',
      diff: `
  function ClassRow({ gymClass, onOpen }) {
+   track('class_opened', gymClass.id);
+
+   function open() {
+     onOpen(gymClass.id);
+   }
+
    return (
-     <button onClick={() => onOpen(gymClass.id)}>
+     <button onClick={open}>
        {gymClass.name}
      </button>
    );
  }`,
      bug: {
        line: "track('class_opened', gymClass.id);",
        why: 'This line is in the body of the component, so it runs on every **draw**. It counts how often React asks, not how often people tap.',
        miss: 'That line only runs when someone taps, or it only describes the screen. Which line runs each time React calls `ClassRow`?',
        missAt: {
          'onOpen(gymClass.id);': 'This one is inside `open`, so it waits for a tap. Which new line doesn’t wait for anything?',
          'onClick={open}': 'This is right: it hands over the function, without calling it. Look for a line that runs by itself.',
        },
      },
      questions: [
        {
          ask: 'Someone scrolls through the list and opens nothing. What does the team see?',
          right: 1,
          options: [
            ['Zero opens', 'That is what we want. But each row calls `track` as soon as it is drawn.'],
            ['An “open” for every row that was drawn, and more when the list draws again', 'Every row calls `track` in its body. The numbers are far too high, and nobody can trust them.'],
            ['An error message on the screen', 'Nothing breaks on the screen. That is why this one gets merged so easily.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 0,
          options: [
            ['Move the `track` line into `open`', '`open` runs when someone taps, and only then. That is what we want to count.'],
            ['Turn Strict Mode off', 'Then you count half as many wrong opens on your own computer. In the finished app nothing changes.'],
            ['Move the `track` line below `open`', 'It is still in the body of the component, so it still runs on every draw.'],
          ],
        },
      ],
      takeaway: 'look at the lines between the start of a component and its `return`. They run on **every draw**. Saving, sending and counting don’t belong there.',
    },
  ],
  recap: {
    points: [
      'A **render** is React calling your function to ask what the screen should look like.',
      'Two things start one: the first time a component appears, and a state change in it or in a component above it.',
      'When a parent draws again, its children draw again too.',
      'After that comes the **commit**. React changes only what is different on the real screen.',
      'A component must be pure: same input, same answer, and no sending, saving or counting while it draws.',
    ],
    explain: {
      ask: 'A teammate says: “My console.log runs twice for one tap, and it runs in components I didn’t even touch. Is something broken?” What do you say?',
      answer:
        'Probably not. When state changes, React calls that component again, and also every component inside it, to ask what the screen should look like. In development, Strict Mode calls each of them one extra time, to catch components that change things while they draw. The finished app doesn’t do that extra call. And calling a function isn’t the same as changing the screen: React compares the answers and only touches what is different.',
    },
    sources: [
      { title: 'React docs: Render and commit', url: 'https://react.dev/learn/render-and-commit' },
      { title: 'React docs: Keeping components pure', url: 'https://react.dev/learn/keeping-components-pure' },
      { title: 'React docs: StrictMode', url: 'https://react.dev/reference/react/StrictMode' },
    ],
    versions: 'This is React 19.3 without extra tools. If a project uses the React Compiler or `memo`, React can skip children whose input didn’t change.',
  },
};
