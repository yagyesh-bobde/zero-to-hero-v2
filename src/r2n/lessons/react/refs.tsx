import { memo, useCallback, useRef, useState } from 'react';
import { spy, type Driver } from '../../engine/driver';
import { Btn, cn, Item, Phone, Row } from '../../kit';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

type Kind = 'variable' | 'ref' | 'state';
type CupProps = { draw: number; onCount: (kind: Kind, count: number) => void };
type CardProps = { name: string; code: string; shown: number; onTap: () => void };
function CupCard({ name, code, shown, onTap }: CardProps) {
  return (
    <>
      <div className="col-span-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-medium">{name}</div>
          <code className="font-mono text-[12.5px] text-soft">{code}</code>
        </div>
        <Btn size="sm" aria-label={`Drink one, ${name}`} onClick={onTap}>
          Drink one
        </Btn>
      </div>
      <Count label="On the screen" value={shown} />
    </>
  );
}
function Count({ label, value, behind }: { label: string; value: number; behind?: boolean }) {
  return (
    <div className={cn('flex items-center justify-between rounded-lg border px-2.5 py-1 text-xs', behind ? 'border-warn-line bg-warn-bg text-warn' : 'bg-muted text-soft')}>
      {label}
      <strong className={cn('text-lg font-semibold tabular-nums', !behind && 'text-foreground')}>{value}</strong>
    </div>
  );
}
// Three real components. `memo` keeps them from drawing until `draw` changes.
const WithVariable = memo(function WithVariable({ onCount }: CupProps) {
  let cups = 0;
  return (
    <CupCard
      name="A variable"
      code="let cups = 0"
      shown={cups}
      onTap={() => {
        cups += 1;
        onCount('variable', cups);
      }}
    />
  );
});
const WithRef = memo(function WithRef({ onCount }: CupProps) {
  const cups = useRef(0);
  return (
    <CupCard
      name="A ref"
      code="useRef(0)"
      shown={cups.current}
      onTap={() => {
        cups.current += 1;
        onCount('ref', cups.current);
      }}
    />
  );
});
const WithState = memo(function WithState({ onCount }: CupProps) {
  const [cups, setCups] = useState(0);
  return (
    <CupCard
      name="State"
      code="useState(0)"
      shown={cups}
      onTap={() => {
        setCups(cups + 1);
        onCount('state', cups + 1);
      }}
    />
  );
});

function Watch({ done }: WatchProps) {
  const [draw, setDraw] = useState(0);
  const [memory, setMemory] = useState({ variable: 0, ref: 0, state: 0 });
  const [behind, setBehind] = useState({ variable: false, ref: false });
  const onCount = useCallback((kind: Kind, count: number) => {
    setMemory((old) => ({ ...old, [kind]: count }));
    if (kind !== 'state') setBehind((old) => ({ ...old, [kind]: true }));
  }, []);
  const redraw = () => {
    setDraw(draw + 1);
    // The variable is made again, so it starts at 0. The ref keeps its number.
    setMemory({ ...memory, variable: 0 });
    setBehind({ variable: false, ref: false });
    if (memory.ref > 0 && memory.variable > 0) done();
  };
  const row = (kind: Kind, off: boolean, card: React.ReactNode) => (
    <div className="grid min-w-0 grid-cols-2 content-start gap-2 rounded-2xl border bg-card p-3">
      {card}
      <Count label="In memory" value={memory[kind]} behind={off} />
    </div>
  );
  const ready = behind.ref && behind.variable;
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        {row('variable', behind.variable, <WithVariable draw={draw} onCount={onCount} />)}
        {row('ref', behind.ref, <WithRef draw={draw} onCount={onCount} />)}
        {row('state', false, <WithState draw={draw} onCount={onCount} />)}
      </div>
      <Row>
        <Btn variant={ready ? 'primary' : 'outline'} onClick={redraw}>
          Draw the screen again
        </Btn>
      </Row>
    </>
  );
}

const OPEN = 'Screen opens';
const TAP = 'New search';
function SearchView({ values, index, isLast }: CodeViewProps<{ event: string; taps: string }>) {
  const drawn = values.event === TAP || index > 1;
  const focus = values.event === TAP && isLast;
  return (
    <Phone title="Recipes" label="Recipe app" height={200}>
      {drawn ? (
        <>
          <div className={cn('rounded-lg border px-3 py-2 text-[13px]', focus ? 'border-info-line bg-info-bg text-info' : 'text-soft')}>{focus ? '|  Ready to type' : 'Find a recipe'}</div>
          <Item title="New search" sub="A button" />
        </>
      ) : (
        <p className="text-[13px] text-soft">Nothing on the screen yet</p>
      )}
    </Phone>
  );
}

/**
 * Chrome logs a policy message when code moves the cursor inside the hidden checks page.
 * So the fields only note that they were asked for it, in `data-cursor`.
 */
const watchCursor = (t: Driver) =>
  t.eval("document.querySelectorAll('input').forEach((el) => { el.focus = () => { el.dataset.cursor = 'yes'; }; })");

export const lesson: Lesson = {
  id: 'refs',
  goal: 'choose between a ref and state, and move the cursor to a field with a ref.',
  words: [
    ['Ref', 'A small box, `{ current: ... }`, that stays the same between draws. React doesn’t watch what you put in.'],
    ['Element', 'The real thing on the page, like the text field you can click on.'],
    ['Focus', 'The field with the cursor in it. What you type goes there.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'A box React doesn’t watch',
      intro: 'Three ways to count cups of tea. Press each **Drink one** a few times and look at the numbers. Yellow means the screen is behind. Then press **Draw the screen again**.',
      View: Watch,
      takeaway: 'The **variable** forgets everything at each draw. The **ref** remembers, but nobody tells the screen. **State** remembers and draws. So: if people must see it, use state.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'Refs have two uses, and here are both. `field` holds the real text field, so we can put the cursor in it. `taps` holds a number that nobody needs to see.',
      file: 'Recipes.jsx',
      lang: 'jsx',
      code: `
function SearchField({ ref }) {
  return <input ref={ref} placeholder="Find a recipe" />;
}

export default function Recipes() {
  const field = useRef(null);
  const taps = useRef(0);

  function newSearch() {
    taps.current = taps.current + 1;
    field.current.focus();
  }

  return (
    <div>
      <SearchField ref={field} />
      <button onClick={newSearch}>New search</button>
    </div>
  );
}`,
      controls: { event: choice('What happens', [OPEN, TAP]), taps: choice('Taps so far', ['0', '3']) },
      frames: ({ event, taps }) => {
        const n = Number(taps);
        if (event === OPEN) {
          return [
            { at: 'useRef(null)', say: 'React draws `Recipes`. The box `field` is made, and it is empty. There is no text field on the page yet, so there is nothing to put in.', vars: { 'field.current': 'null', 'taps.current': '0' } },
            { at: '<SearchField ref={field} />', say: 'We hand the box to our own component. In React 19, `ref` is a normal prop.', vars: { 'field.current': 'null', 'taps.current': '0' } },
            { at: '<input ref={ref}', say: '`SearchField` gives the box to the `<input>`. React puts the field on the page, and **then** puts the real field in the box.', vars: { 'field.current': '<input>', 'taps.current': '0' } },
          ];
        }
        return [
          { at: 'onClick={newSearch}', say: 'You tap the button. The drawing is finished long ago, so now it is safe to look in the boxes.', vars: { 'field.current': '<input>', 'taps.current': `${n}` } },
          { at: 'taps.current = taps.current + 1', say: `We put ${n + 1} in the box. This changes it **right now**. React doesn’t notice, and doesn’t draw.`, vars: { 'field.current': '<input>', 'taps.current': `${n + 1}`, 'new draws': '0' } },
          { at: 'field.current.focus()', say: 'We take the real field out of its box and tell it: take the cursor. The person can type at once, without tapping the field.', vars: { 'field.current': '<input>', 'taps.current': `${n + 1}`, 'new draws': '0' } },
        ];
      },
      View: SearchView,
      more: {
        title: 'Older code uses forwardRef',
        body: 'Before React 19 a component couldn’t get `ref` as a prop. You had to wrap it in `forwardRef`. You will still see that in many projects, and it still works. New code doesn’t need it.',
        code: `// before React 19
const SearchField = forwardRef(function SearchField(props, ref) {
  return <input ref={ref} placeholder="Find a recipe" />;
});`,
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      code: `
function Goals() {
  const goals = useRef(0);

  function score() {
    goals.current = goals.current + 1;
  }

  return <button onClick={score}>Goals: {goals.current}</button>;
}`,
      questions: [
        {
          ask: 'You tap the button three times. What does it say?',
          right: 0,
          options: [
            ['Goals: 0', 'The box holds 3, but nobody asked React to draw. The button still shows the first drawing.'],
            ['Goals: 3', 'That would need a new draw. Changing a ref never causes one.'],
            ['Goals: 1', 'A ref doesn’t wait or skip. It is 3 in memory. The screen hasn’t changed at all.'],
          ],
        },
        {
          ask: 'Now the parent draws `Goals` again, for its own reasons. What does the button say?',
          right: 2,
          options: [
            ['Goals: 0', 'That would be a normal variable, which starts again at each draw. A ref keeps its value.'],
            ['Goals: 4', 'Drawing doesn’t add a goal. Only a tap does.'],
            ['Goals: 3', 'The new draw reads the box and finds 3. The number jumps by surprise. That is why you don’t read a ref while drawing.'],
          ],
        },
        {
          ask: 'What happens when this component is drawn for the first time?',
          code: `
function Login() {
  const field = useRef(null);
  field.current.focus();
  return <input ref={field} />;
}`,
          right: 1,
          options: [
            ['The cursor is in the field', 'The field isn’t on the page yet. React fills the box **after** this function is finished.'],
            ['It crashes, because `field.current` is still `null`', 'You can’t focus something that isn’t there. Do it in a tap handler or an effect, after the draw.'],
            ['Nothing, React ignores the line', 'React doesn’t protect you here. `null.focus()` is an error.'],
          ],
        },
        {
          ask: 'Two `<Goals />` are on the page. You tap only the first one. What is in the box of the second?',
          code: `<Goals />\n<Goals />`,
          right: 1,
          options: [
            ['1, they share one ref', 'You are thinking of a variable outside the component. A ref belongs to one copy.'],
            ['0, each has its own box', 'Like state, each copy of a component gets its own ref.'],
            ['`null`, because it was never tapped', '`useRef(0)` puts 0 in the box at the start.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A stopwatch. **Start** makes a timer, and **Stop** has to find the same timer again. The timer’s number goes in a ref: we need it later, but nobody looks at it. Fill the gaps and try it.',
      file: 'Stopwatch.jsx',
      lang: 'jsx',
      code: `
import { useRef, useState } from 'react';

export default function Stopwatch() {
  const [seconds, setSeconds] = useState(0);
  const timer = [[make]];

  function start() {
    clearInterval(timer.current);
    [[box]] = setInterval(() => {
      setSeconds((old) => old + 1);
    }, 1000);
  }

  function stop() {
    clearInterval([[which]]);
  }

  return (
    <div>
      <p>{seconds} seconds</p>
      <button onClick={start}>Start</button>
      <button onClick={stop}>Stop</button>
    </div>
  );
}`,
      gaps: {
        make: {
          answer: 'useRef(null)',
          alts: ['useRef()', 'useRef(0)'],
          hint: 'Make an empty box that stays the same between draws.',
          say: (v) => (v === 'null' || v === '0' ? 'A normal value starts again at each draw, and the seconds draw all the time. Make a ref.' : /^useState/.test(v) ? 'We don’t show this number, so no state is needed. Which hook makes a box?' : v === 'useRef' ? 'Call it, with what should be in the box at the start: nothing yet.' : undefined),
        },
        box: {
          answer: 'timer.current',
          hint: '`timer` is the box. How do you write “what is in the box”?',
          say: (v) => (v === 'timer' ? 'That would replace the whole box. Put the number **in** it.' : undefined),
        },
        which: {
          answer: 'timer.current',
          hint: 'Stop needs the number in the box, not the box.',
          say: (v) => (v === 'timer' ? 'That hands over the whole box. `clearInterval` doesn’t know what to do with it, and the watch keeps running.' : v === 'seconds' ? 'That is the time on the screen. Stop needs to know **which timer**.' : undefined),
        },
      },
      wrong: { make: 'useRef(null)', box: 'timer.current', which: 'timer' },
      run: {
        env: 'web',
        checks: [
          {
            name: 'Start counts the seconds',
            run: async (t) => {
              await t.render();
              await t.click('Start');
              await t.advance(3000);
              const text = await t.text('p');
              t.expect(text === '3 seconds', `After 3 seconds it says “${text}”.`);
            },
          },
          {
            name: 'Stop really stops it',
            run: async (t) => {
              await t.render();
              await t.click('Start');
              await t.advance(3000);
              await t.click('Stop');
              await t.advance(5000);
              const text = await t.text('p');
              t.expect(text === '3 seconds', `We stopped at 3 seconds and waited. Now it says “${text}”. The timer is still running.`);
            },
          },
        ],
      },
      passed: 'It stops. The seconds are state, because people see them. The timer’s number is a ref, because only the code needs it.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write a `Diary` that saves by itself. It has a field with the placeholder `Dear diary` and a button **Write**. A tap on **Write** puts the cursor in the field. When someone types, call `onSave(text)` **one second after the last letter**, and only once.',
      file: 'Diary.jsx',
      starter: `import { useRef } from 'react';

export default function Diary({ onSave }) {
  // 1. a box for the field, and a box for the timer

  function type(event) {
    const text = event.target.value;
    // 2. stop the old timer, start a new one
  }

  return (
    <div>
      <input placeholder="Dear diary" onChange={type} />
      <button>Write</button>
    </div>
  );
}
`,
      answer: `import { useRef } from 'react';

export default function Diary({ onSave }) {
  const field = useRef(null);
  const timer = useRef(null);

  function type(event) {
    const text = event.target.value;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onSave(text), 1000);
  }

  return (
    <div>
      <input ref={field} placeholder="Dear diary" onChange={type} />
      <button onClick={() => field.current.focus()}>Write</button>
    </div>
  );
}
`,
      alts: [
        `import { useEffect, useRef, useState } from 'react';
const Field = ({ ref, ...rest }) => <input ref={ref} placeholder="Dear diary" {...rest} />;
export default function Diary({ onSave }) {
  const [text, setText] = useState(null);
  const box = useRef();
  useEffect(() => {
    if (text === null) return;
    const id = setTimeout(() => { onSave(text); }, 1000);
    return () => clearTimeout(id);
  }, [text]);
  const go = () => { box.current?.focus(); };
  return <><Field ref={box} value={text ?? ''} onChange={(e) => setText(e.target.value)} /><button onClick={go}>Write</button></>;
}`,
      ],
      wrong: [
        `import { useRef } from 'react';
export default function Diary({ onSave }) {
  const field = useRef(null);
  function type(event) {
    const text = event.target.value;
    setTimeout(() => onSave(text), 1000);
  }
  return (
    <div>
      <input ref={field} placeholder="Dear diary" onChange={type} />
      <button onClick={() => field.current.focus()}>Write</button>
    </div>
  );
}`,
        `import { useRef, useState } from 'react';
export default function Diary({ onSave }) {
  const field = useRef(null);
  const [text, setText] = useState('');
  let timer = null;
  function type(event) {
    const next = event.target.value;
    setText(next);
    clearTimeout(timer);
    timer = setTimeout(() => onSave(next), 1000);
  }
  return (
    <div>
      <input ref={field} value={text} placeholder="Dear diary" onChange={type} />
      <button onClick={() => field.current.focus()}>Write</button>
    </div>
  );
}`,
      ],
      hints: [
        'Make two boxes: `const field = useRef(null);` and `const timer = useRef(null);`',
        'Give the first box to the field with `ref={field}`. The button calls `field.current.focus()`.',
        'In `type`, stop the old timer first: `clearTimeout(timer.current);`',
        'Then start a new one and keep its number: `timer.current = setTimeout(() => onSave(text), 1000);`',
      ],
      run: {
        env: 'web',
        preview: `
function Preview() {
  const [saved, setSaved] = React.useState([]);
  return (
    <div>
      <Diary onSave={(text) => setSaved((old) => [...old, text])} />
      <p className="soft">Saved: {saved.length ? saved.map((text) => '“' + text + '”').join(', ') : 'nothing yet'}</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'Write puts the cursor in the field',
            run: async (t) => {
              await t.render('default', { onSave: spy('save') });
              await watchCursor(t);
              await t.click('Write');
              t.expect((await t.attr('Dear diary', 'data-cursor')) === 'yes', 'We tapped Write, but the cursor isn’t in the field. Give the field a ref, and call focus on it.');
            },
          },
          {
            name: 'It saves one second after typing',
            run: async (t) => {
              await t.render('default', { onSave: spy('save') });
              await watchCursor(t);
              await t.type('Dear diary', 'Hi');
              await t.advance(900);
              t.expect((await t.calls('save')).length === 0, 'It saved too early. Wait for one second.');
              await t.advance(200);
              const saved = (await t.calls('save')).map((args) => args[0]);
              t.expect(saved.length > 0, 'More than one second went by, and nothing was saved. Call onSave with the text.');
              t.expect(saved.join() === 'Hi', `It should save “Hi” one time. It saved: ${saved.map((s) => `“${String(s)}”`).join(', ')}.`);
            },
          },
          {
            name: 'Fast typing saves only once',
            run: async (t) => {
              await t.render('default', { onSave: spy('save') });
              await watchCursor(t);
              for (const text of ['S', 'Su', 'Sun']) {
                await t.type('Dear diary', text);
                await t.advance(300);
              }
              await t.advance(2000);
              const saved = (await t.calls('save')).map((args) => String(args[0]));
              t.expect(saved.length <= 1, `We typed “Sun” quickly, and it saved ${saved.length} times: ${saved.map((s) => `“${s}”`).join(', ')}. Stop the old timer at each letter. Its number must survive a new draw.`);
              t.expect(saved[0] === 'Sun', `It saved “${saved[0] ?? 'nothing'}”. It should save “Sun”.`);
            },
          },
        ],
      },
      passed: 'All checks pass. One box holds a thing on the page, the other holds a number for later. Those are the two uses of a ref.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Show how many tries are left', body: 'After a wrong PIN we now count down. I used a ref instead of state, so the screen **doesn’t draw more than it needs to**.' },
      file: 'PinScreen.jsx',
      lang: 'jsx',
      diff: `
  function PinScreen({ check }) {
    const [pin, setPin] = useState('');
+   const tries = useRef(3);

    function unlock() {
      if (check(pin)) return;
+     tries.current = tries.current - 1;
    }

    return (
      <div>
        <input value={pin} onChange={(e) => setPin(e.target.value)} />
        <button onClick={unlock}>Unlock</button>
+       <p>{tries.current} tries left</p>
      </div>
    );
  }`,
      bug: {
        line: ['<p>{tries.current} tries left</p>', 'const tries = useRef(3)'],
        why: 'People need to **see** this number, but it lives in a ref. When it goes down, React isn’t told, so the screen keeps the old number.',
        miss: 'That line does what it should. Ask of each new line: does a person have to see this?',
        missAt: {
          'tries.current = tries.current - 1': 'It counts down correctly, in memory. Who tells the screen about it?',
          'if (check(pin)) return;': 'This was here before, and it is right: a good PIN skips the rest.',
          'setPin(e.target.value)': 'The PIN is state, and it shows on the screen. That is right. Compare it with the new number.',
        },
      },
      questions: [
        {
          ask: 'Someone types a wrong PIN and taps **Unlock**. What do they see?',
          right: 1,
          options: [
            ['“2 tries left”, right away', 'That needs a new draw. Changing a ref doesn’t ask for one.'],
            ['“3 tries left”, until they type the next digit', 'Typing changes `pin`, which is state. That draw shows the new number, too late and by accident.'],
            ['“3 tries left” forever, also in memory', 'In memory it is 2. After three wrong tries they are locked out, and the screen never warned them in time.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 0,
          options: [
            ['Make it state: `const [tries, setTries] = useState(3)`', 'Setting state asks for a draw, so the person sees the new number at once.'],
            ['Copy the ref to a variable before the `return`', 'The copy is made while drawing. Without a new draw, nobody makes a new copy.'],
            ['Call `setPin(pin)` to make React draw', 'The value is the same, so React skips the draw. And it hides what you mean.'],
          ],
        },
      ],
      takeaway: 'when you see `.current` between the tags, stop and ask: **“who tells the screen when this changes?”**',
    },
  ],
  recap: {
    points: [
      'A ref is a box that survives every draw. Changing it doesn’t draw anything.',
      'People must see it? State. Only your code needs it, like a timer’s number? A ref.',
      'With `ref={box}` React puts the real field in the box, after the draw.',
      'Don’t read or write `.current` while drawing. Use it in tap handlers and effects.',
      'In React 19, `ref` is a normal prop. You don’t need `forwardRef` in new code.',
    ],
    explain: {
      ask: 'A teammate says: “I changed all state to refs, now the app draws less. Good, right?” What do you say?',
      answer:
        'It draws less because React no longer knows when something changes. That is fine for things nobody sees, like the number of a timer. But for anything on the screen, the person now sees old values until something else makes it draw. So keep what people see in state, and use refs for the rest.',
    },
    sources: [
      { title: 'React docs: useRef', url: 'https://react.dev/reference/react/useRef' },
      { title: 'React docs: Referencing values with refs', url: 'https://react.dev/learn/referencing-values-with-refs' },
      { title: 'React docs: forwardRef', url: 'https://react.dev/reference/react/forwardRef' },
    ],
    versions: '`ref` as a normal prop works since React 19. In React 18 and older, a component needs `forwardRef` for that.',
  },
};
