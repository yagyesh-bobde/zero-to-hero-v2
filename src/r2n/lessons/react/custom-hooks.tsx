import { useEffect, useState } from 'react';
import { Badge, Btn, Item, Phone, Rich, Side, Sides } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- the same hook, used in two ways ---------- */
function useBag() {
  const [count, setCount] = useState(0);
  return { count, add: () => setCount((n) => n + 1) };
}

const TopBar = ({ count }: { count: number }) => (
  <div className="flex items-center justify-between border-b pb-2">
    <span className="text-[15px] font-semibold">Book shop</span>
    <Badge tone={count > 0 ? 'good' : 'plain'}>Bag: {count}</Badge>
  </div>
);
const BookRow = ({ count, where, onAdd }: { count: number; where: string; onAdd: () => void }) => (
  <>
    <Item title="The Quiet Owl" sub={count === 0 ? 'Not in your bag' : `You added ${count}`} />
    <Btn variant="primary" aria-label={`Add to bag, ${where}`} onClick={onAdd}>
      Add to bag
    </Btn>
  </>
);

function TopBarAlone() {
  const bag = useBag();
  return <TopBar count={bag.count} />;
}
function BookRowAlone({ onAdd }: { onAdd: () => void }) {
  const bag = useBag();
  return (
    <BookRow
      count={bag.count}
      where="two calls"
      onAdd={() => {
        bag.add();
        onAdd();
      }}
    />
  );
}

function ShopTogether({ onAdd }: { onAdd: () => void }) {
  const bag = useBag();
  return (
    <>
      <TopBar count={bag.count} />
      <BookRow
        count={bag.count}
        where="one call"
        onAdd={() => {
          bag.add();
          onAdd();
        }}
      />
    </>
  );
}

function Watch({ done }: WatchProps) {
  const [taps, setTaps] = useState({ apart: 0, together: 0 });
  useEffect(() => {
    if (taps.apart >= 1 && taps.together >= 1) done();
  }, [taps, done]);
  return (
    <Sides>
      <Side label="Two calls" tone="bad">
        <Phone label="Shop with two calls" height={210}>
          <TopBarAlone />
          <BookRowAlone onAdd={() => setTaps((old) => ({ ...old, apart: old.apart + 1 }))} />
        </Phone>
        <p className="text-center text-[15px] text-soft">
          <Rich>The top bar calls `useBag()`. The book calls `useBag()` too.</Rich>
        </p>
      </Side>
      <Side label="One call" tone="good">
        <Phone label="Shop with one call" height={210}>
          <ShopTogether onAdd={() => setTaps((old) => ({ ...old, together: old.together + 1 }))} />
        </Phone>
        <p className="text-center text-[15px] text-soft">
          <Rich>The screen calls `useBag()` once and passes the count to both.</Rich>
        </p>
      </Side>
    </Sides>
  );
}

export const lesson: Lesson = {
  id: 'custom-hooks',
  goal: 'move a piece of behaviour into your own hook, and say what is shared and what is not.',
  words: [
    ['Hook', 'A function that starts with `use` and plugs into React, like `useState`.'],
    ['Custom hook', 'A hook you write yourself. Inside, it calls other hooks.'],
    ['Effect', 'Code that React runs after it has updated the screen. You make one with `useEffect`.'],
    ['Cleanup', 'The function an effect gives back. React calls it to stop what the effect started.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Same hook, different bags',
      intro: 'A **hook** is a function that starts with `use` and plugs into React. Both shops use the same hook, `useBag`. Tap **Add to bag** in each phone and look at the top bar.',
      View: Watch,
      takeaway: 'A custom hook shares the **recipe**, not the food. Each call to `useBag()` makes its own box of state. Want one shared number? Call the hook once, higher up, and pass the result down.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A workout app has two stopwatches. The hook `useSeconds` holds all the timer code: the state, the start and the stop. The screen only asks for the seconds.',
      file: 'Workout.jsx',
      lang: 'jsx',
      code: `
function useSeconds(running) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  return seconds;
}

function Workout({ plankOn, squatsOn }) {
  const plank = useSeconds(plankOn);
  const squats = useSeconds(squatsOn);
  return <p>Plank {plank}s, squats {squats}s</p>;
}`,
      controls: { event: choice('What happens', ['Plank starts', 'Both start', 'The screen closes']) },
      frames: ({ event }) => {
        if (event === 'The screen closes') {
          return [
            { at: 'return <p>', say: 'Both timers have been running for a while. Now the person leaves this screen.', vars: { plank: '12', squats: '4', 'timers running': '2' } },
            { at: 'clearInterval(id)', say: 'React removes `Workout`. Before that is finished, it runs the cleanup of the first `useSeconds` call. The plank timer stops.', vars: { plank: 'gone', squats: '4', 'timers running': '1' } },
            { at: 'clearInterval(id)', say: 'Then the cleanup of the second call. It has its own `id`, so it stops its own timer.', vars: { plank: 'gone', squats: 'gone', 'timers running': '0' } },
            { at: 'function Workout', say: '`Workout` never had to think about timers. The hook started them, so the hook stops them. Every screen that uses it gets this for free.', vars: { 'timers running': '0' } },
          ];
        }
        const both = event === 'Both start';
        const timers = both ? '2' : '1';
        return [
          { at: 'const plank', say: 'React draws `Workout`. This line calls our hook. Think of the hook’s lines as if they were written right here.', vars: { plank: 'not yet', squats: 'not yet' } },
          { at: 'useState(0)', say: 'This call gets its own box of state, with 0 in it.', vars: { "plank's box": '0' } },
          { at: 'useEffect(() => {', say: 'The hook hands React an **effect**: code to run after the screen is updated. So no timer starts yet.', vars: { "plank's box": '0', 'timers running': '0' } },
          { at: 'const squats', say: 'The same function again, but a **new call**. It gets a second box and a second effect. Nothing is shared.', vars: { "plank's box": '0', "squats' box": '0' } },
          { at: 'return <p>', say: 'Both calls gave back a plain number. The screen shows “Plank 0s, squats 0s”.', vars: { plank: '0', squats: '0', 'timers running': '0' } },
          { at: 'const id = setInterval', say: 'The screen is ready, so the effects run. Plank is running: it starts a timer.', vars: { plank: '0', squats: '0', 'timers running': '1' } },
          both
            ? { at: 'const id = setInterval', say: 'Squats is running too. Its own effect starts a second timer, with its own `id`.', vars: { plank: '0', squats: '0', 'timers running': '2' } }
            : { at: 'if (!running) return;', say: 'Squats is not running. Its effect stops here, so there is no second timer.', vars: { plank: '0', squats: '0', 'timers running': '1' } },
          { at: 'setSeconds((s)', say: `One second later. ${both ? 'Each timer adds 1 to its own box.' : 'The plank timer adds 1 to the plank box. The squats box is not touched.'}`, vars: { "plank's box": '1', "squats' box": both ? '1' : '0', 'timers running': timers } },
          { at: 'return <p>', say: `State inside a hook belongs to the component that called it. So React draws \`Workout\` again: “Plank 1s, squats ${both ? 1 : 0}s”.`, vars: { plank: '1', squats: both ? '1' : '0', 'timers running': timers } },
        ];
      },
      more: {
        title: 'Why must the name start with “use”?',
        body: 'The name is a sign for people and for the lint tool (a program that reads your code and warns you). It says: “there are hooks inside, so follow the rules”. The rules are short. Call hooks at the top of a component or of another hook. Never inside an `if`, a loop, a tap handler, or after an early `return`. A function that uses no hooks inside should have a normal name, like `formatSeconds`.',
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      code: `
function useToggle() {
  const [on, setOn] = useState(false);
  return [on, () => setOn(!on)];
}

function Room() {
  const [lamp, flipLamp] = useToggle();
  const [fan, flipFan] = useToggle();
  return (
    <>
      <button onClick={flipLamp}>Lamp {lamp ? 'on' : 'off'}</button>
      <button onClick={flipFan}>Fan {fan ? 'on' : 'off'}</button>
    </>
  );
}`,
      questions: [
        {
          ask: 'You tap **Lamp** once. What do the two buttons say?',
          right: 1,
          options: [
            ['Lamp on, Fan on', 'That would need one shared box. But there are two calls to `useToggle`, so there are two boxes.'],
            ['Lamp on, Fan off', 'Two calls, two boxes. `flipLamp` only changes the box of the first call.'],
            ['Lamp off, Fan off', '`flipLamp` sets state, and that state belongs to `Room`. So React draws `Room` again with the new value.'],
          ],
        },
        {
          ask: 'The same screen shows a `Hall`, and `Hall` also calls `useToggle()` for its lamp. You turn the lamp on in `Room`. What does `Hall` show?',
          right: 2,
          options: [
            ['Lamp on, because it is the same hook', 'It is the same code, not the same state. Two people can follow one recipe and still have two cakes.'],
            ['Lamp on, but only after `Hall` draws again', 'Drawing again reads the box of `Hall`. That box still says off.'],
            ['Lamp off', '`Hall` made its own call, so it has its own box. Nobody changed it.'],
          ],
        },
        {
          ask: 'Someone writes `if (hasFan) { useToggle(); }` in `Room`. Later `hasFan` goes from `false` to `true`. What happens?',
          right: 0,
          options: [
            ['React stops with an error', 'React knows hooks only by their order. Suddenly there is one more than last time, so it can’t match them up.'],
            ['The fan starts as off, all good', 'It would be nice, but React counts hooks on every draw, and the count must stay the same.'],
            ['Nothing, React skips new hooks', 'React doesn’t skip it. It throws: “Rendered more hooks than during the previous render”.'],
          ],
        },
        {
          ask: '`Room` and `Hall` must always show the **same** lamp. What do you do?',
          right: 1,
          options: [
            ['Give both calls the same name: `useToggle(\'lamp\')`', 'The hook ignores that text. And two calls stay two boxes, whatever you pass in.'],
            ['Call `useToggle()` once in their parent and pass the result down', 'One call, one box. Both parts get the same value from above.'],
            ['Move `useToggle` into its own file', 'Where the code lives doesn’t matter. Every call still makes new state.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A label shows the phone’s battery. `battery` is given to you: `battery.listen(fn)` calls `fn` with each new level, and `battery.unlisten(fn)` stops that. Finish the hook so it cleans up after itself, then use it.',
      file: 'BatteryLabel.jsx',
      lang: 'jsx',
      code: `
import { useEffect, useState } from 'react';

function useBattery() {
  const [level, setLevel] = useState(battery.level);

  useEffect(() => {
    battery.listen(setLevel);
    return () => [[stop]];
  }, []);

  return [[out]];
}

export default function BatteryLabel() {
  const percent = [[call]];
  return <p>Battery: {percent}%</p>;
}`,
      gaps: {
        stop: {
          answer: 'battery.unlisten(setLevel)',
          hint: 'The line above starts listening. What is the opposite, with the same function?',
          say: (v) =>
            /unlisten\(\s*\)/.test(v)
              ? 'Tell the battery **which** function should stop. It is the one we gave to `listen`.'
              : /\blisten\(/.test(v)
                ? 'That starts listening one more time. We want to stop.'
                : /^battery\.unlisten$/.test(v)
                  ? 'That is only the name of the function. Call it, and say which listener should stop.'
                  : undefined,
        },
        out: {
          answer: 'level',
          hint: 'What does the screen want from this hook? One number.',
          say: (v) => (v === 'setLevel' ? 'That is the function that changes the number. The screen wants the number itself.' : v === 'percent' ? '`percent` is a name in the component below. In here, the number has another name.' : undefined),
        },
        call: {
          answer: 'useBattery()',
          hint: 'Use the hook from above, the same way you use `useState`: call it.',
          say: (v) => (v === 'useBattery' ? 'That is the function itself. Add `()` to call it.' : v === 'battery.level' ? 'That reads the level once and never hears about changes. Use the hook.' : undefined),
        },
      },
      wrong: { stop: 'battery.listen(setLevel)', out: 'level', call: 'useBattery()' },
      run: {
        env: 'web',
        support: `
const battery = {
  level: 80,
  listeners: new Set(),
  listen(fn) { battery.listeners.add(fn); },
  unlisten(fn) { battery.listeners.delete(fn); },
  drain(amount) {
    battery.level = Math.max(0, battery.level - amount);
    battery.listeners.forEach((fn) => fn(battery.level));
  },
};`,
        preview: `
function Preview() {
  const [open, setOpen] = React.useState(true);
  const [count, setCount] = React.useState(0);
  React.useEffect(() => { setCount(battery.listeners.size); });
  return (
    <div>
      {open ? <BatteryLabel /> : <p className="soft">The label is closed.</p>}
      <button onClick={() => battery.drain(10)}>Use 10%</button>
      <button onClick={() => setOpen(!open)}>{open ? 'Close' : 'Open'} the label</button>
      <p className={count > (open ? 1 : 0) ? 'bad' : 'soft'}>Still listening: {count}</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'The label shows the level, and follows it',
            run: async (t) => {
              await t.render();
              t.expect((await t.text()) === 'Battery: 80%', `The label says “${await t.text()}”. It should start with “Battery: 80%”.`);
              await t.eval('battery.drain(10)');
              t.expect((await t.text()) === 'Battery: 70%', `The battery went down to 70, but the label says “${await t.text()}”.`);
            },
          },
          {
            name: 'Nothing listens after the label closes',
            run: async (t) => {
              await t.render();
              await t.unmount();
              const left = await t.eval('battery.listeners.size');
              t.expect(left === 0, 'The label is gone, but the battery still calls it. The cleanup has to stop the listener.');
            },
          },
        ],
      },
      passed: 'That’s it. The hook starts the listener **and** stops it. Now ten screens can use the battery, and none of them can forget the cleanup.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'A quiz gives people a few seconds for each question. Write a hook called `useCountdown(start)`. It gives back the seconds left: first `start`, then 1 less every second, and it **stays at 0** at the end. When the screen closes, its timer must stop. The preview calls your hook two times.',
      file: 'useCountdown.jsx',
      starter: `import { useEffect, useState } from 'react';

export function useCountdown(start) {
  // 1. remember how many seconds are left

  // 2. every second: one less, but never below 0
  //    and stop the timer when the screen closes

  // 3. give back the seconds left
}
`,
      answer: `import { useEffect, useState } from 'react';

export function useCountdown(start) {
  const [left, setLeft] = useState(start);

  useEffect(() => {
    const id = setInterval(() => {
      setLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return left;
}
`,
      alts: [
        `import { useEffect, useState } from 'react';
export const useCountdown = (start) => {
  const [left, setLeft] = useState(start);
  useEffect(() => {
    if (left === 0) return;
    const id = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  return left;
};`,
        `import { useEffect, useState } from 'react';
export default function useCountdown(start) {
  const [passed, setPassed] = useState(0);
  const left = start - passed;
  const isOver = left <= 0;
  useEffect(() => {
    if (isOver) return undefined;
    const id = setInterval(() => setPassed((n) => n + 1), 1000);
    return () => { clearInterval(id); };
  }, [isOver]);
  return left;
}`,
      ],
      wrong: [
        `import { useEffect, useState } from 'react';
export function useCountdown(start) {
  const [left, setLeft] = useState(start);
  useEffect(() => {
    setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
  }, []);
  return left;
}`,
        `import { useEffect, useState } from 'react';
export function useCountdown(start) {
  const [left, setLeft] = useState(start);
  useEffect(() => {
    const id = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, []);
  return left;
}`,
        `import { useEffect, useState } from 'react';
export function useCountdown(start) {
  const [left, setLeft] = useState(start);
  useEffect(() => {
    const id = setInterval(() => setLeft(left - 1), 1000);
    return () => clearInterval(id);
  }, []);
  return left;
}`,
      ],
      hints: [
        'Start with the state: `const [left, setLeft] = useState(start);` and end with `return left;`.',
        'Start the timer inside `useEffect(() => { ... }, [])`. Use `setInterval` with `1000`, that is one second.',
        'In the timer, ask for the newest number: `setLeft((s) => Math.max(0, s - 1))`. `Math.max` picks the bigger one, so it never goes below 0.',
        'Save the timer’s id, and give back a cleanup as the last line of the effect: `return () => clearInterval(id);`',
      ],
      run: {
        env: 'web',
        preview: `
function Question({ name, seconds }) {
  const left = useCountdown(seconds);
  return <p>{name}: <strong className={left === 0 ? 'bad' : ''}>{String(left)}</strong></p>;
}
function Quiz({ first = 5, second = 8 }) {
  return <div className="card"><Question name="Question 1" seconds={first} /><Question name="Question 2" seconds={second} /></div>;
}
function Preview() {
  const [round, setRound] = React.useState(1);
  if (typeof useCountdown !== 'function') return <p className="soft">Waiting for a hook called useCountdown.</p>;
  return (
    <div>
      <Quiz key={round} />
      <button onClick={() => setRound(round + 1)}>Start again</button>
    </div>
  );
}`,
        checks: [
          {
            name: 'It starts at the number you pass in',
            run: async (t) => {
              t.expect((await t.eval('typeof useCountdown')) === 'function', 'We can’t find a hook called `useCountdown`. Keep that exact name.');
              await t.render('Quiz', { first: 5, second: 8 });
              const [one, two] = await t.texts('strong');
              t.expect(one === '5' && two === '8', `We asked for 5 and 8 seconds. The screen shows ${one} and ${two}. Does your hook return the seconds left?`);
            },
          },
          {
            name: 'Each call counts down by itself',
            run: async (t) => {
              await t.render('Quiz', { first: 5, second: 8 });
              await t.advance(3000);
              const [one, two] = await t.texts('strong');
              t.expect(one === '2' && two === '5', `After 3 seconds the screen shows ${one} and ${two}. It should show 2 and 5.`);
            },
          },
          {
            name: 'It stays at 0',
            run: async (t) => {
              await t.render('Quiz', { first: 2, second: 3 });
              await t.advance(6000);
              const [one, two] = await t.texts('strong');
              t.expect(one === '0' && two === '0', `Time is over, but the screen shows ${one} and ${two}. It should stay at 0.`);
            },
          },
          {
            name: 'No timer runs after the screen closes',
            run: async (t) => {
              await t.render('Quiz', { first: 5, second: 8 });
              await t.advance(1000);
              await t.unmount();
              const left = await t.timers();
              t.expect(left === 0, `The screen is closed, but ${left} ${left === 1 ? 'timer is' : 'timers are'} still running. Give back a cleanup from the effect.`);
            },
          },
        ],
      },
      passed: 'All checks pass. One small hook, used twice, with its own state each time and no timer left behind.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Move the unread counter into a hook', body: 'The unread code now lives in `useUnread`, so other screens can use it too. I call it after the guest check, so guests **skip the work**.' },
      file: 'Inbox.jsx',
      lang: 'jsx',
      diff: `
+ function useUnread(userId) {
+   const [unread, setUnread] = useState(0);
+   useEffect(() => {
+     return listenUnread(userId, setUnread);
+   }, [userId]);
+   return unread;
+ }
+
  function Inbox({ user }) {
    const [filter, setFilter] = useState('all');
-   const [unread, setUnread] = useState(0);
-   useEffect(() => {
-     if (user) return listenUnread(user.id, setUnread);
-   }, [user]);
    if (!user) return <SignIn />;
+   const unread = useUnread(user.id);

    return (
      <>
        <h1>{unread} new messages</h1>
        <Filter value={filter} onChange={setFilter} />
      </>
    );
  }`,
      bug: {
        line: ['if (!user) return <SignIn />;', 'const unread = useUnread(user.id);'],
        ask: 'Tap the line that makes this break.',
        why: 'For guests, the function returns before it reaches `useUnread`. For signed in people it doesn’t. So the number of hooks changes between two draws of the same component.',
        miss: 'That line is fine. Think about a guest. Which hooks run for a guest, and which hooks run after they sign in?',
        missAt: {
          'return listenUnread(userId, setUnread)': 'This is good: `listenUnread` gives back a function that stops it, and the effect returns that as its cleanup.',
          '}, [userId]);': 'This list is right. If the user changes, the effect stops the old listener and starts a new one.',
          "useState('all')": 'This hook runs on every draw, because nothing returns before it. Look further down.',
        },
      },
      questions: [
        {
          ask: 'Who gets hurt?',
          right: 2,
          options: [
            ['Guests, they see a crash right away', 'A guest always stops at the early return. The number of hooks stays the same, so nothing breaks yet.'],
            ['Nobody, the hook is still called at the top', 'It looks that way, but a `return` comes first. “After an early return” is the same as “inside an if”.'],
            ['Guests who sign in while this screen is open', 'The draw before had 1 hook call. Now `useUnread` adds more, and React throws an error. They sign in and the screen dies.'],
          ],
        },
        {
          ask: 'What is a good small fix?',
          right: 0,
          options: [
            ['Call `useUnread(user?.id)` above the early return, and let the hook do nothing without an id', 'Now the same hooks run on every draw. The “is there a user?” check moves inside the effect, where an `if` is fine.'],
            ['Rename `useUnread` to `getUnread`', 'That only hides it from the lint tool, the program that warns you about broken rules. There are still hooks inside, and React still counts them.'],
            ['Wrap `useUnread(user.id)` in `try` and `catch`', 'The rules don’t allow a hook in there. And the number of hooks would still change.'],
          ],
        },
      ],
      takeaway: 'when you see a new `use...()` call, look **up**. Is there an `if`, a loop or an early `return` above it?',
    },
  ],
  recap: {
    points: [
      'A custom hook is a function that starts with `use` and calls other hooks.',
      'It shares the **logic**. Every call gets its own state and its own effects.',
      'What the hook starts, the hook stops. Put the cleanup inside, so no screen can forget it.',
      'Call hooks at the top: not in an `if`, a loop or a handler, and not after an early `return`.',
      'Need one shared value? Call the hook once, higher up, and pass the result down.',
    ],
    explain: {
      ask: 'A teammate says: “I use `useCart()` in the header and on the product page, but the header always shows 0. Is the hook broken?” What do you say?',
      answer:
        'The hook works. But a hook shares code, not state. The header made one call and the product page made another call, so there are two carts. Adding a product only changes the second one. Call `useCart` once in a component above both, and pass the cart down with props or context. Then there is only one cart to look at.',
    },
    sources: [
      { title: 'React docs: Reusing logic with custom hooks', url: 'https://react.dev/learn/reusing-logic-with-custom-hooks' },
      { title: 'React docs: Rules of Hooks', url: 'https://react.dev/reference/rules/rules-of-hooks' },
    ],
  },
};
