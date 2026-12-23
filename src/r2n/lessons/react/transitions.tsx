import { memo, useEffect, useLayoutEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Btn, cn, Field, Row, Stat, Toggle, useTimeouts } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/** Its own small React app, so the slow list is drawn once for each update, not twice. */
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

/* ---------- a list that is slow on purpose ---------- */
const RECIPES = ['Pasta bake', 'Tomato soup', 'Pancakes', 'Apple pie', 'Fried rice', 'Pasta salad', 'Fish tacos', 'Lentil stew', 'Pizza', 'Bean chili', 'Pesto pasta', 'Waffles', 'Curry', 'Onion tart', 'Plum cake', 'Ramen', 'Cold pasta', 'Omelette', 'Fruit salad', 'Dumplings'];
const ROW_MS = 5;
function workHard(ms: number) {
  const end = performance.now() + ms;
  for (let i = 0; i < 5_000_000 && performance.now() < end; i += 1);
}
function Recipe({ name, query }: { name: string; query: string }) {
  if (query) workHard(ROW_MS);
  const hit = query !== '' && name.toLowerCase().includes(query.toLowerCase());
  return <li className={cn('rounded-lg border px-2.5 py-1 text-sm', hit ? 'border-info-line bg-info-bg font-medium text-info' : 'text-soft')}>{name}</li>;
}
const RecipeList = memo(function RecipeList({ query }: { query: string }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {RECIPES.map((name) => (
        <Recipe key={name} name={name} query={query} />
      ))}
    </ul>
  );
});

const WORD = 'pasta';
const LETTER_MS = 70;
type Run = { start: number; seen: number; worst: number; soft: boolean };
type Results = { hard?: number; soft?: number };

function Search({ done }: WatchProps) {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [soft, setSoft] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [typing, setTyping] = useState(false);
  const [results, setResults] = useState<Results>({});
  const run = useRef<Run | null>(null);
  const { after } = useTimeouts();

  const change = (next: string) => {
    setText(next);
    if (soft) startTransition(() => setQuery(next));
    else setQuery(next);
  };
  const typeForMe = () => {
    setTyping(true);
    setText('');
    setQuery('');
    after(250, () => {
      run.current = { start: performance.now(), seen: 0, worst: 0, soft };
      for (let i = 1; i <= WORD.length; i += 1) after(i * LETTER_MS, () => change(WORD.slice(0, i)));
    });
  };
  // Runs when new letters are on the screen. How late are they?
  useLayoutEffect(() => {
    const now = run.current;
    if (!now) return;
    while (now.seen < text.length) {
      now.seen += 1;
      now.worst = Math.max(now.worst, performance.now() - now.start - now.seen * LETTER_MS);
    }
    if (text !== WORD) return;
    run.current = null;
    setTyping(false);
    setResults((old) => ({ ...old, [now.soft ? 'soft' : 'hard']: Math.max(1, Math.round(now.worst)) }));
  }, [text]);
  useEffect(() => {
    if (results.hard !== undefined && results.soft !== undefined) done();
  }, [results, done]);

  const late = (ms?: number) => (ms === undefined ? 'Not tried' : `${ms} ms late`);
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Toggle label="Update the list in a transition" checked={soft} onChange={setSoft} />
        <code className="rounded-lg border bg-code px-3 py-2 font-mono text-[12.5px] [overflow-wrap:anywhere]">
          {soft ? 'startTransition(() => setQuery(next));' : 'setQuery(next);'}
        </code>
      </div>
      <Row className="items-end">
        <Btn variant="primary" onClick={typeForMe} disabled={typing} className="w-full sm:w-auto">
          Type “{WORD}” for me
        </Btn>
        <Field label="Search recipes" value={text} onChange={change} className="flex-1" />
      </Row>
      <div className="grid grid-cols-2 gap-2">
        <p className="col-span-2 text-sm text-soft">How late was the slowest letter?</p>
        <Stat label="Normal way" value={late(results.hard)} tone={results.hard === undefined ? undefined : 'bad'} />
        <Stat label="In a transition" value={late(results.soft)} tone={results.soft === undefined ? undefined : 'good'} />
      </div>
      <div className={cn('transition-opacity', isPending && 'opacity-50')}>
        <RecipeList query={query} />
      </div>
    </div>
  );
}
const Watch = ({ done }: WatchProps) => (
  <Island>
    <Search done={done} />
  </Island>
);

export const lesson: Lesson = {
  id: 'transitions',
  goal: 'keep typing and tapping smooth while a slow part of the screen catches up.',
  words: [
    ['Urgent update', 'Something people expect at once, like a letter they type.'],
    ['Transition', 'An update you mark as “not urgent”. React draws it in the background and may stop halfway for something urgent.'],
    ['useTransition', 'A hook that gives you `startTransition` to mark updates, and `isPending` to know if one is still busy.'],
    ['useDeferredValue', 'A hook that gives you a copy of a value. The copy may run a little behind.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Letters that come too late',
      intro: 'We made this list slow on purpose. Tap **Type “pasta” for me** and watch the letters in the field. Then turn on the switch and do it again. You can also type yourself.',
      View: Watch,
      takeaway: 'Same slow list, but now the letters show up on time. A **transition** tells React: “this part can wait”. React draws the list in the background, and drops that work when a new letter comes in.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'There are two states. `text` is for the field and is **urgent**. `query` is for the slow list and **can wait**. `memo` lets React skip the list while `query` stays the same.',
      file: 'RecipeSearch.jsx',
      lang: 'jsx',
      code: `
const RecipeList = memo(SlowRecipeList);

export default function RecipeSearch() {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [isPending, startTransition] = useTransition();

  function type(event) {
    const next = event.target.value;
    setText(next);
    startTransition(() => setQuery(next));
  }

  return (
    <>
      <input value={text} onChange={type} />
      {isPending && <p>Updating…</p>}
      <RecipeList query={query} />
    </>
  );
}`,
      controls: { event: choice('What the person does', ['Types “p”', 'Types “p” and quickly “a”']) },
      frames: ({ event }) => {
        const quick = event !== 'Types “p”';
        return [
          { at: 'setText(next)', say: 'The person types “p”. This is a normal update, so it is **urgent**.', vars: { field: 'empty', list: 'all recipes' } },
          { at: 'startTransition(() =>', say: '`startTransition` runs our function right away. But the update inside gets a label: **not urgent**.', vars: { field: 'empty', list: 'all recipes' } },
          { at: ['<input', '{isPending'], say: 'React draws the urgent part first. The field shows “p”, and `isPending` is true, so people see “Updating…”.', vars: { field: 'p', isPending: 'true', list: 'all recipes' } },
          { at: 'const RecipeList = memo', say: 'In this first draw `query` is still the old one. `memo` sees the same props and skips the slow list. That is why it is so fast.', vars: { field: 'p', isPending: 'true', list: 'all recipes (skipped)' } },
          ...(quick
            ? [
                { at: '<RecipeList', say: 'Now React starts on the slow list for “p”, in small pieces. Between two pieces it looks up: did something urgent happen?', vars: { field: 'p', isPending: 'true', list: 'drawing “p”…' } },
                { at: 'setText(next)', say: 'Yes! The person typed “a”. React **puts the list aside** and shows the letter first.', vars: { field: 'pa', isPending: 'true', list: 'all recipes' } },
                { at: '<RecipeList', say: 'Then it starts the list again, for “pa”. The half-finished list for “p” is thrown away. Nobody ever sees it.', vars: { field: 'pa', isPending: 'true', list: 'drawing “pa”…' } },
              ]
            : [{ at: '<RecipeList', say: 'Now React draws the slow list for “p” in the background. The old list stays on the screen, and people can go on typing.', vars: { field: 'p', isPending: 'true', list: 'drawing “p”…' } }]),
          { at: ['{isPending', '<RecipeList'], say: 'The list is ready. React shows it, and `isPending` goes back to false.', vars: { field: quick ? 'pa' : 'p', isPending: 'false', list: `recipes with “${quick ? 'pa' : 'p'}”` } },
        ];
      },
      more: {
        title: 'And useDeferredValue?',
        body: 'It does the same job from the other side. Use it when you can’t reach the `set` call, for example when the value comes in as a prop. You get a copy that runs a little behind, and you give that copy to the slow part. To know if it is behind, compare the two.',
        code: `const lateQuery = useDeferredValue(query);
const isBehind = query !== lateQuery;

<RecipeList query={lateQuery} />`,
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      code: `
const SlowChart = memo(Chart);

function Stats() {
  const [tab, setTab] = useState('Week');
  const [isPending, startTransition] = useTransition();

  function open(next) {
    startTransition(() => setTab(next));
  }

  return (
    <>
      <Tabs onOpen={open} />
      {isPending && <p>Busy…</p>}
      <SlowChart tab={tab} />
    </>
  );
}`,
      questions: [
        {
          ask: 'The chart takes half a second to draw. Someone taps **Year**. What is on the screen during that time?',
          right: 1,
          options: [
            ['A blank space where the chart was', 'React keeps the old picture until the new one is complete. It never shows half a chart.'],
            ['The Week chart and “Busy…”', '`isPending` turns true at once, and `memo` skips the old chart in that quick draw. The old chart stays until the new one is ready.'],
            ['The Year chart, but empty', 'The chart gets “Year” only in the background. That draw isn’t on the screen yet.'],
          ],
        },
        {
          ask: 'They tap **Year** and right after that **Month**. What do they see in the end?',
          right: 2,
          options: [
            ['First Year, and then Month', 'React drops the Year chart as soon as it has something newer to draw.'],
            ['Year, because it came first', 'The newest update counts. Here an old transition never wins over a newer one.'],
            ['Only Month', 'React stops working on Year and goes on with Month. No time is lost on a chart nobody wants.'],
          ],
        },
        {
          ask: 'Does the transition make `SlowChart` draw **faster**?',
          right: 0,
          options: [
            ['No, it still takes half a second', 'The work is the same. But React can take a break between two components, so taps and typing get a turn.'],
            ['Yes, React uses a second thread', 'It all happens on the same JavaScript thread. React only takes breaks.'],
            ['Yes, it draws only what is visible', 'React draws the whole chart. If the chart itself is too slow, you still have to fix that.'],
          ],
        },
        {
          ask: 'Someone writes this. Is the update a transition?',
          code: `
startTransition(() => {
  setTimeout(() => setTab('Year'), 500);
});`,
          right: 2,
          options: [
            ['Yes, it is inside the brackets', 'It is written inside, but it **runs** later. By then `startTransition` is long finished.'],
            ['Yes, but half a second late', 'The update comes half a second later, and as a normal, urgent one.'],
            ['No, it is a normal update', 'Only updates that happen while the function runs get the label. Put `startTransition` inside the timer instead.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'Now with the other hook. `useDeferredValue` gives you a copy of a value that may run behind. `SongList` is given to you. It is slow, and already wrapped in `memo`. The field must stay fast, and people should see when the list is behind.',
      file: 'SongSearch.jsx',
      lang: 'jsx',
      code: `
import { useDeferredValue, useState } from 'react';

export default function SongSearch() {
  const [text, setText] = useState('');
  const lateText = [[hook]](text);
  const isBehind = [[behind]];

  return (
    <>
      <input
        placeholder="Search songs"
        value={[[box]]}
        onChange={(event) => setText(event.target.value)}
      />
      <p>{isBehind ? 'Updating…' : 'Up to date'}</p>
      <SongList text={lateText} />
    </>
  );
}`,
      gaps: {
        hook: {
          answer: 'useDeferredValue',
          hint: 'Defer means “do it later”. Look at the import line.',
          say: (v) => (v === 'useTransition' ? 'That one gives you a function to mark updates. Here we want a late **copy** of a value.' : undefined),
        },
        behind: {
          answer: 'text !== lateText',
          alts: ['lateText !== text'],
          hint: 'The list is behind when the copy is **not the same** as the real text. In JS, “not the same” is `!==`.',
          say: (v) => (/^\w+\s*===?\s*\w+$/.test(v) ? 'That is true when they are the same. We want to know when they are different.' : undefined),
        },
        box: {
          answer: 'text',
          hint: 'The field must show each letter at once. Which of the two values is never late?',
          say: (v) => (v === 'lateText' ? 'Then the letters themselves come late, and the typing feels broken. The field always needs the urgent value.' : undefined),
        },
      },
      wrong: { hook: 'useDeferredValue', behind: 'text !== lateText', box: 'lateText' },
      run: {
        env: 'web',
        support: `
const slow = { on: false };
const seen = [];
function burn(ms) { const end = performance.now() + ms; while (slow.on && performance.now() < end); }
function typeSong(value) {
  const box = document.querySelector('#app input');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(box, value);
  box.dispatchEvent(new Event('input', { bubbles: true }));
}
const SONGS = ['Paper Moon', 'Green Hill', 'Morning Bus', 'Hello Rain', 'Long Way', 'Summer Bell', 'Little Boat', 'Red Kite', 'Slow Train', 'Moonlight', 'Empty Street', 'Warm Bread', 'Silver Lake', 'Old Radio', 'Night Swim', 'Yellow Door'];
function Song({ name, text }) {
  burn(6);
  const hit = text && name.toLowerCase().includes(text.toLowerCase());
  return <span style={{ display: 'inline-block', margin: '0 12px 4px 0' }} className={hit ? 'good' : 'soft'}>{name}</span>;
}
const SongList = React.memo(function SongList({ text }) {
  const app = document.getElementById('app');
  const box = app && app.querySelector('input');
  seen.push({ text, field: box ? box.getAttribute('value') || '' : '', label: app ? app.textContent : '' });
  return <div>{SONGS.map((name) => <Song key={name} name={name} text={text} />)}</div>;
});`,
        preview: `
function Preview() {
  slow.on = true;
  return <SongSearch />;
}`,
        checks: [
          {
            name: 'The letters are there before the slow list starts',
            run: async (t) => {
              await t.render();
              await t.eval("typeSong('moon')");
              const draw = (await t.eval("seen.find((s) => s.text === 'moon')")) as { field: string; label: string } | undefined;
              t.expect(draw, 'We typed “moon”, but the list never got that word.');
              t.expect(draw?.field === 'moon', 'React had to draw the slow list first, and only then showed the letters. The field needs the urgent value, and the list the late one.');
            },
          },
          {
            name: 'People see “Updating…” while the list is behind',
            run: async (t) => {
              await t.render();
              t.expect((await t.text()).includes('Up to date'), 'Nobody typed yet, so it should say “Up to date”.');
              await t.eval("typeSong('moon')");
              const label = String(await t.eval("seen.find((s) => s.text === 'moon')?.label"));
              t.expect(label.includes('Updating…'), 'While the list was still busy, the screen did not say “Updating…”.');
              t.expect((await t.text()).includes('Up to date'), 'The list is ready, so it should say “Up to date” again.');
            },
          },
        ],
      },
      passed: 'That’s it. Type fast in the preview: every letter is there at once, and the slow list follows when it can.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'A library app has two buttons, **New** and **Popular**. It starts at New. `<Shelf kind="New" />` is given to you. It is slow and already wrapped in `memo`, and `kind` is the name of a button. When someone taps a button, the line `Tab: Popular` changes **at once**. The shelf follows in a transition. As long as the shelf is behind, show `Updating…`.',
      file: 'Library.jsx',
      starter: `import { useState, useTransition } from 'react';

export default function Library() {
  const [tab, setTab] = useState('New');
  // 1. a second state, for the slow shelf
  // 2. get isPending and startTransition

  function open(next) {
    // 3. the tab is urgent, the shelf can wait
    setTab(next);
  }

  return (
    <>
      <button onClick={() => open('New')}>New</button>
      <button onClick={() => open('Popular')}>Popular</button>
      <p>Tab: {tab}</p>
      {/* 4. show “Updating…” while the shelf is behind */}
      <Shelf kind={tab} />
    </>
  );
}
`,
      answer: `import { useState, useTransition } from 'react';

export default function Library() {
  const [tab, setTab] = useState('New');
  const [shelf, setShelf] = useState('New');
  const [isPending, startTransition] = useTransition();

  function open(next) {
    setTab(next);
    startTransition(() => setShelf(next));
  }

  return (
    <>
      <button onClick={() => open('New')}>New</button>
      <button onClick={() => open('Popular')}>Popular</button>
      <p>Tab: {tab}</p>
      {isPending && <p>Updating…</p>}
      <Shelf kind={shelf} />
    </>
  );
}
`,
      alts: [
        `import { useDeferredValue, useState } from 'react';
const Library = () => {
  const [tab, setTab] = useState('New');
  const kind = useDeferredValue(tab);
  return (
    <div>
      {['New', 'Popular'].map((name) => <button key={name} onClick={() => setTab(name)}>{name}</button>)}
      <p>Tab: {tab}</p>
      {kind !== tab ? <em>Updating…</em> : null}
      <Shelf kind={kind} />
    </div>
  );
};
export default Library;`,
        `import React from 'react';
export default function Library() {
  const [state, setState] = React.useState({ tab: 'New' });
  const [kind, setKind] = React.useState('New');
  const open = (tab) => () => {
    React.startTransition(() => { setKind(tab); });
    setState({ tab });
  };
  return <>
    <button onClick={open('New')}>New</button><button onClick={open('Popular')}>Popular</button>
    <p>Tab: {state.tab} {state.tab === kind ? '' : 'Updating...'}</p>
    <Shelf kind={kind} />
  </>;
}`,
      ],
      wrong: [
        `import { useState, useTransition } from 'react';
export default function Library() {
  const [tab, setTab] = useState('New');
  const [isPending, startTransition] = useTransition();
  const open = (next) => startTransition(() => setTab(next));
  return <><button onClick={() => open('New')}>New</button><button onClick={() => open('Popular')}>Popular</button><p>Tab: {tab}</p>{isPending && <p>Updating…</p>}<Shelf kind={tab} /></>;
}`,
        `import { useState, useTransition } from 'react';
export default function Library() {
  const [tab, setTab] = useState('New');
  const [shelf, setShelf] = useState('New');
  const [, startTransition] = useTransition();
  const open = (next) => { setTab(next); startTransition(() => setShelf(next)); };
  return <><button onClick={() => open('New')}>New</button><button onClick={() => open('Popular')}>Popular</button><p>Tab: {tab}</p><Shelf kind={shelf} /></>;
}`,
        `import { useState } from 'react';
export default function Library() {
  const [tab, setTab] = useState('New');
  const [shelf, setShelf] = useState('New');
  const open = (next) => { setTab(next); setShelf(next); };
  return <><button onClick={() => open('New')}>New</button><button onClick={() => open('Popular')}>Popular</button><p>Tab: {tab}</p>{tab !== shelf && <p>Updating…</p>}<Shelf kind={shelf} /></>;
}`,
      ],
      hints: [
        'Two states: `const [tab, setTab] = useState(\'New\');` for the line, and `const [shelf, setShelf] = useState(\'New\');` for the slow part.',
        'Get the hook: `const [isPending, startTransition] = useTransition();`',
        'In `open`, set the tab the normal way. Then: `startTransition(() => setShelf(next));`',
        'Show `{isPending && <p>Updating…</p>}`, and give the late state to the slow part: `<Shelf kind={shelf} />`.',
      ],
      run: {
        env: 'web',
        support: `
const slow = { on: false };
const seen = [];
function burn(ms) { const end = performance.now() + ms; while (slow.on && performance.now() < end); }
const BOOKS = { New: ['Snow Bread', 'The Quiet Owl', 'Far Harbour', 'Ten Keys'], Popular: ['Moon Soup', 'Tall Ships', 'Old Maps', 'A Warm Coat'] };
function Copy({ title }) { burn(7); return title ? <li>{title}</li> : null; }
const Shelf = React.memo(function Shelf({ kind }) {
  const app = document.getElementById('app');
  seen.push({ kind, screen: app ? app.textContent : '' });
  const books = BOOKS[kind] || [];
  return <div className="card"><strong>{kind} books</strong><ul>{Array.from({ length: 20 }, (_, i) => <Copy key={i} title={books[i]} />)}</ul></div>;
});`,
        preview: `
function Preview() {
  slow.on = true;
  return <Library />;
}`,
        checks: [
          {
            name: 'It starts at New, and a tap opens the other shelf',
            run: async (t) => {
              await t.render();
              t.expect((await t.text()).includes('Tab: New') && (await t.text()).includes('New books'), `At the start the screen says “${await t.text()}”. It should show “Tab: New” and the New shelf.`);
              await t.click('Popular');
              const text = await t.text();
              t.expect(text.includes('Tab: Popular') && text.includes('Popular books'), `After tapping Popular the screen says “${text}”. It should show “Tab: Popular” and the Popular shelf.`);
              t.expect(!text.includes('Updating'), 'The shelf is ready, but the screen still says “Updating…”.');
            },
          },
          {
            name: 'The tab changes before the slow shelf is drawn',
            run: async (t) => {
              await t.render();
              await t.click('Popular');
              const screen = String(await t.eval("seen.find((s) => s.kind === 'Popular')?.screen"));
              t.expect(screen.includes('Tab: Popular'), 'When React started on the Popular shelf, the line still said “Tab: New”. The tap felt slow. Give the tab its own, urgent state.');
            },
          },
          {
            name: 'People see “Updating…” while the shelf is behind',
            run: async (t) => {
              await t.render();
              await t.click('Popular');
              const screen = String(await t.eval("seen.find((s) => s.kind === 'Popular')?.screen"));
              t.expect(screen.includes('Updating'), 'While React was drawing the shelf, the screen didn’t say “Updating…”.');
            },
          },
        ],
      },
      passed: 'All checks pass. The tap answers at once, the old shelf stays until the new one is ready, and people know something is coming.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Make the address search smooth', body: 'Typing felt slow because of the big result list. I wrapped the update in `startTransition`, so it **no longer blocks** the field.' },
      file: 'AddressSearch.jsx',
      lang: 'jsx',
      diff: `
+ const Results = memo(SlowResults);

  function AddressSearch() {
    const [text, setText] = useState('');
+   const [isPending, startTransition] = useTransition();

    return (
      <>
        <input
          value={text}
-         onChange={(e) => setText(e.target.value)}
+         onChange={(e) => {
+           startTransition(() => setText(e.target.value));
+         }}
        />
+       {isPending && <Spinner />}
        <Results text={text} />
      </>
    );
  }`,
      bug: {
        line: 'startTransition(() => setText(e.target.value))',
        why: 'There is only one state, and it feeds the **field** too. Now the letters themselves are “not urgent”. The field has to wait for the slow list again.',
        miss: 'That line is fine. Which parts of the screen use `text`? Are all of them allowed to be late?',
        missAt: {
          'memo(SlowResults)': 'This is good, and needed: React can skip the list while its text stays the same.',
          'value={text}': 'This line didn’t change. But it is a big clue: the field shows `text`. So who decides when `text` changes?',
          '{isPending && <Spinner />}': 'Showing that something is busy is a nice touch. The problem is **what** is busy.',
        },
      },
      questions: [
        {
          ask: 'What does someone feel who types a street name?',
          right: 0,
          options: [
            ['Letters show up late, or get lost when they type fast', 'React puts the field back to the old `text` until the transition is done. A letter typed in between is added to that old text.'],
            ['The field is smooth, the list is late', 'That is what we want. But for that, the field and the list need **two** different values.'],
            ['Nothing changed', 'It got worse. Before, the field was slow but right. Now the letters themselves can wait or disappear.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 1,
          options: [
            ['Put the `<input>` in `memo`', 'The field has to change on every letter. Skipping it is the opposite of what we need.'],
            ['Set `text` the normal way, and give the list `useDeferredValue(text)`', 'The field gets the urgent value and the list gets the late copy. One line more, and it works.'],
            ['Wait 300 ms before calling `setText`', 'Then every letter shows up 300 ms late. The field must never wait.'],
          ],
        },
      ],
      takeaway: 'find the `value={...}` of a text field, and follow it back to its `set` call. If that call sits in a transition, stop the PR.',
    },
  ],
  recap: {
    points: [
      'Some updates are urgent: letters, taps, switches. Others can wait: long lists, charts, a new page.',
      '`startTransition` marks an update as not urgent. React draws it in the background and drops it when something newer comes.',
      '`useDeferredValue` gives you a late copy of a value. Give it to the slow part, and wrap that part in `memo`.',
      'The old picture stays while React works. Use `isPending` to show that something is coming.',
      'Never use a transition for the value of a text field.',
      'It doesn’t make slow code fast. It only keeps the app listening.',
    ],
    explain: {
      ask: 'A teammate asks: “Isn’t `startTransition` the same as waiting 300 ms with a timer?” What do you say?',
      answer:
        'No. A timer always waits, on a fast phone too, and when it fires the slow draw still blocks everything. A transition starts right away. It draws in small pieces and stops when the person types something new. On a fast phone people hardly notice a delay, and on a slow phone the field still answers. For saving requests to a server, a timer can still be a good idea.',
    },
    sources: [
      { title: 'React docs: useTransition', url: 'https://react.dev/reference/react/useTransition' },
      { title: 'React docs: useDeferredValue', url: 'https://react.dev/reference/react/useDeferredValue' },
      { title: 'React docs: startTransition', url: 'https://react.dev/reference/react/startTransition' },
    ],
  },
};
