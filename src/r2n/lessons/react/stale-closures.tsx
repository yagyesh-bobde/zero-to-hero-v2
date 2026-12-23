import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { spy, type Driver } from '../../engine/driver';
import { Btn, Phone, Row, Side } from '../../kit';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

function Bubble({ laps, times, wrong }: { laps: number | null; times: number; wrong: boolean }) {
  return (
    <div key={times} className={`animate-rise rounded-2xl rounded-bl-sm border px-3 py-2 text-[13px] font-medium ${laps === null ? 'bg-muted text-soft' : wrong ? 'border-bad-line bg-bad-bg text-bad' : 'border-good-line bg-good-bg text-good'}`}>
      {laps === null ? '…' : `“${laps} ${laps === 1 ? 'lap' : 'laps'}!”`}
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [laps, setLaps] = useState(0);
  const [said, setSaid] = useState<{ old: number; fresh: number; times: number } | null>(null);

  // `seen` comes from the draw that made the timer. `laps` in the effect event comes from the newest draw.
  const speak = useEffectEvent((seen: number) => {
    setSaid({ old: seen, fresh: laps, times: (said?.times ?? 0) + 1 });
    if (laps >= 3) done();
  });
  const first = useRef(laps);
  useEffect(() => {
    const seen = first.current;
    const id = window.setInterval(() => speak(seen), 1500);
    return () => window.clearInterval(id);
  }, []);

  const phone = (label: string, words: number | null) => (
    <Phone title="Run" label={label} height={250}>
      <div className="grid flex-1 place-items-center rounded-xl bg-muted">
        <span className="text-center">
          <span className="block text-3xl leading-tight font-semibold tabular-nums">{laps}</span>
          <span className="text-xs text-soft">{laps === 1 ? 'lap' : 'laps'}</span>
        </span>
      </div>
      <div className="text-xs text-soft">The voice says</div>
      <Bubble laps={words} times={said?.times ?? 0} wrong={words !== said?.fresh} />
    </Phone>
  );
  return (
    <div className="mx-auto grid w-full min-w-0 max-w-[540px] gap-5">
      <Row>
        <Btn variant="primary" onClick={() => setLaps(laps + 1)}>
          Run one lap
        </Btn>
      </Row>
      <div className="grid grid-cols-2 gap-3 sm:gap-6">
        <Side label="Remembers" tone="bad">
          {phone('App with the old voice', said?.old ?? null)}
        </Side>
        <Side label="Looks again" tone="good">
          {phone('App with the fixed voice', said?.fresh ?? null)}
        </Side>
      </div>
    </div>
  );
}

const OPEN = 'Opens';
const LAP = 'New lap';
const TICK = 'Timer ticks';
function RunView({ values, index, isLast }: CodeViewProps<{ event: string; laps: string }>) {
  const n = Number(values.laps);
  const laps = values.event === LAP ? n + 1 : n;
  const seconds = values.event === OPEN ? 0 : values.event === TICK && isLast ? 6 : 5;
  const voice = values.event === TICK && index >= 2;
  return (
    <Phone title="Run" label="Running app" height={200}>
      <div className="grid flex-1 place-items-center rounded-xl bg-muted text-center">
        <span>
          <span className="block text-2xl font-semibold tabular-nums">{laps} laps</span>
          <span className="text-xs text-soft">{seconds} seconds</span>
        </span>
      </div>
      <Bubble laps={voice ? laps : null} times={voice ? 1 : 0} wrong={false} />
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
  id: 'stale-closures',
  goal: 'explain why a timer or listener sees an old value, and pick the right one of three fixes.',
  words: [
    ['Closure', 'A function together with the values it could see when it was made.'],
    ['Stale', 'Old. The value was right once, and it isn’t any more.'],
    ['Listener', 'A function you hand to something else, to be called when something happens.'],
    ['Effect event', 'A function made with `useEffectEvent`. When it is called, it sees the newest props and state.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The voice that lives in the past',
      intro: 'Two running apps say your laps out loud, again and again. You can read what they say. Press **Run one lap** three times. Look at the number, and at what each voice says.',
      View: Watch,
      takeaway: 'The left voice was made at the start, when you had 0 laps. A function keeps the values from the draw that **made** it. The timer calls that same old function forever, so it says 0 forever.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'One timer, started once. It counts seconds and says your laps. Two things in it need a newer value, and each has its own fix.',
      file: 'RunScreen.jsx',
      lang: 'jsx',
      code: `
export default function RunScreen({ laps }) {
  const [seconds, setSeconds] = useState(0);

  const sayLaps = useEffectEvent(() => {
    speak(laps + ' laps');
  });

  useEffect(() => {
    const id = setInterval(() => {
      setSeconds((old) => old + 1);
      sayLaps();
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return <p>{laps} laps, {seconds} seconds</p>;
}`,
      controls: { event: choice('What happens', [OPEN, LAP, TICK]), laps: choice('Laps so far', ['0', '3']) },
      frames: ({ event, laps }) => {
        const n = Number(laps);
        if (event === OPEN) {
          return [
            { at: 'useEffectEvent(() => {', say: 'React draws the screen. We give `useEffectEvent` a function. React promises: whoever calls `sayLaps` gets the newest version of it.', vars: { laps: `${n}` } },
            { at: 'return <p>', say: 'The screen shows. Now React runs the effect.', vars: { laps: `${n}`, seconds: '0' } },
            { at: 'const id = setInterval', say: 'The effect starts one timer. The function in it is made **now**. Any prop or state it reads directly would stay as it is now.', vars: { laps: `${n}`, timers: '1' } },
            { at: '}, []);', say: 'The list is empty, so this timer is never started again. `sayLaps` doesn’t go in the list. That is a rule for effect events.', vars: { laps: `${n}`, timers: '1' } },
          ];
        }
        if (event === LAP) {
          return [
            { at: 'function RunScreen', say: `You run a lap. The screen is drawn again, and \`laps\` is now ${n + 1}.`, vars: { laps: `${n + 1}`, timers: '1' } },
            { at: "speak(laps + ' laps')", say: `This draw makes a new function that sees ${n + 1}. \`useEffectEvent\` keeps this newest one ready for the timer.`, vars: { laps: `${n + 1}`, timers: '1' } },
            { at: '}, []);', say: 'The effect doesn’t run again. The timer keeps its rhythm, and no second is lost.', vars: { laps: `${n + 1}`, timers: '1' } },
          ];
        }
        return [
          { at: 'const id = setInterval', say: 'One second is over. The timer calls its function, the one that was made when the screen opened.', vars: { laps: `${n}`, seconds: '5' } },
          { at: 'setSeconds((old) => old + 1)', say: 'We don’t read `seconds` here. We send React a small function: “take whatever you have, and add 1”. React hands it the newest number.', vars: { laps: `${n}`, seconds: '5 becomes 6' } },
          { at: 'sayLaps();', say: 'We don’t read `laps` here either. We call the effect event.', vars: { laps: `${n}` } },
          { at: "speak(laps + ' laps')", say: `Inside the effect event, \`laps\` comes from the **newest** draw. The voice says “${n} laps”.`, vars: { laps: `${n}`, voice: `“${n} laps”` } },
          { at: 'return <p>', say: 'And the screen shows the new second.', vars: { laps: `${n}`, seconds: '6' } },
        ];
      },
      View: RunView,
      more: {
        title: 'Three fixes, and the rules for effect events',
        body: '**1. Put the value in the list** when a new value should start everything again, like a new chat room. **2. Use an updater**, `set((old) => ...)`, when you only need the old state to make the next one. **3. Use `useEffectEvent`** when you need the newest value but must not start again. Its rules: call it only from an effect or another effect event, never while drawing. Don’t pass it to other components or hooks. Don’t put it in the list. And don’t use it to hide a value that should start the effect again.',
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      code: `
function Clock() {
  const [n, setN] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setN(n + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return <p>{n}</p>;
}`,
      questions: [
        {
          ask: 'You wait five seconds. What does the clock show?',
          right: 1,
          options: [
            ['5', 'The timer does tick five times. But each time it works out `0 + 1`, with the `n` from the first draw.'],
            ['1', 'The function was made when `n` was 0. So every tick says “set it to 1”.'],
            ['0', 'The first tick does change it to 1. After that it is stuck.'],
          ],
        },
        {
          ask: 'You change one line to `setN((old) => old + 1)`. What does it show after five seconds?',
          right: 2,
          options: [
            ['1, the function is still the old one', 'The function is old, but it no longer reads `n`. It lets React fill in the newest number.'],
            ['An error, `old` doesn’t exist', '`old` is the name of the input. React calls this function and gives it the current value.'],
            ['5', 'Each tick says “add 1 to what you have”. That never gets old.'],
          ],
        },
        {
          ask: 'You keep `setN(n + 1)`, but write `[n]` as the list. What happens?',
          right: 0,
          options: [
            ['It counts to 5, but a new timer is made every second', 'It works. After each tick `n` changes, so React stops the timer and starts a new one that sees the new `n`.'],
            ['It still stops at 1', 'With `n` in the list, a fresh function is made after each change. So it isn’t stale.'],
            ['It counts faster and faster', 'That happens when the cleanup is missing. Here the old timer is stopped each time.'],
          ],
        },
        {
          ask: 'Another effect calls an effect event named `onTick`. A teammate adds it to the list: `[onTick]`. What happens?',
          right: 1,
          options: [
            ['Nothing changes, it is always the same function', 'An effect event is a **different** function on every draw. React does that on purpose.'],
            ['The effect runs again after every draw', 'The function is new each time, so the list is never the same. Leave effect events out of the list.'],
            ['The effect never runs', 'It runs too often, not too little.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A story editor saves every 5 seconds. It must save the **newest** text. And typing must not start the 5 seconds again, or a fast writer would never get a save. Fill the gaps, then type in the preview.',
      file: 'Story.jsx',
      lang: 'jsx',
      code: `
import { useEffect, useEffectEvent, useState } from 'react';

export default function Story({ onSave }) {
  const [text, setText] = useState('');

  const save = [[hook]](() => {
    onSave(text);
  });

  useEffect(() => {
    const id = setInterval(() => save(), 5000);
    return () => clearInterval(id);
  }, [[list]]);

  return (
    <input placeholder="Once upon a time" value={text}
      onChange={(event) => setText(event.target.value)} />
  );
}`,
      gaps: {
        hook: {
          answer: 'useEffectEvent',
          hint: 'Which hook makes a function that always sees the newest state? It is in the import line.',
          say: (v) => (v === 'useCallback' ? '`useCallback` keeps a function, but the timer would still hold the first one, with the empty text.' : v === 'useEffect' ? 'That would run it after each draw. We want a function that the timer can call.' : undefined),
        },
        list: {
          answer: '[]',
          hint: 'When should the timer start again? Never, while this screen is open. How do you write an empty list?',
          say: (v) =>
            /text/.test(v)
              ? 'Then each letter stops the timer and starts the 5 seconds again. Someone who keeps typing never gets a save.'
              : /save/.test(v)
                ? 'An effect event doesn’t go in the list. It is a new function on every draw, so the timer would start again each time.'
                : undefined,
        },
      },
      wrong: { hook: 'useEffectEvent', list: '[text]' },
      run: {
        env: 'web',
        preview: `
function Preview() {
  const [saved, setSaved] = React.useState([]);
  return (
    <div>
      <Story onSave={(text) => setSaved((old) => [...old.slice(-3), text])} />
      <p className="soft">Saves every 5 seconds. Last saves:</p>
      <ul>{saved.map((text, i) => <li key={i}>{text ? '“' + text + '”' : '(empty)'}</li>)}</ul>
    </div>
  );
}`,
        checks: [
          {
            name: 'It saves the newest text',
            run: async (t) => {
              await t.render('default', { onSave: spy('save') });
              await watchCursor(t);
              await t.type('Once upon a time', 'A cat');
              await t.advance(5000);
              const saved = (await t.calls('save')).map((args) => args[0]);
              t.expect(saved.length > 0, 'Five seconds went by and nothing was saved.');
              t.expect(saved[0] !== '', 'It saved an empty text. The timer still holds the function from the first draw.');
              t.expect(saved.join() === 'A cat', `It should save “A cat” once. It saved: ${saved.map((s) => `“${String(s)}”`).join(', ')}.`);
            },
          },
          {
            name: 'It also saves while someone keeps typing',
            run: async (t) => {
              await t.render('default', { onSave: spy('save') });
              await watchCursor(t);
              for (const text of ['A', 'A d', 'A dog']) {
                await t.type('Once upon a time', text);
                await t.advance(2000);
              }
              const saved = (await t.calls('save')).map((args) => args[0]);
              t.expect(saved.length > 0, 'We typed for 6 seconds and nothing was saved. Each letter started the 5 seconds again. Check the list.');
              t.expect(saved.join() === 'A dog', `It should have saved “A dog” by now. It saved: ${saved.map((s) => `“${String(s)}”`).join(', ')}.`);
            },
          },
        ],
      },
      passed: 'Right. One steady timer, and it always finds the newest text.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write `Dice`: shake the phone to roll. `shaker.listen(fn)` is given to you. It calls `fn` at each shake, and gives back a function that stops it. The buttons **6** and **20** pick the sides, starting at 6. Each shake calls `onRoll(sides)` with the sides picked **now**, and `Rolls: 0` goes up by one. Start listening once, not again for each roll or button. Stop when the screen closes.',
      file: 'Dice.jsx',
      starter: `import { useEffect, useEffectEvent, useState } from 'react';

export default function Dice({ onRoll }) {
  const [sides, setSides] = useState(6);
  const [rolls, setRolls] = useState(0);

  // 1. what to do at each shake

  // 2. start listening once, and stop at the end

  return (
    <div>
      <p>Rolls: {rolls}</p>
      <button onClick={() => setSides(6)}>6</button>
      <button onClick={() => setSides(20)}>20</button>
    </div>
  );
}
`,
      answer: `import { useEffect, useEffectEvent, useState } from 'react';

export default function Dice({ onRoll }) {
  const [sides, setSides] = useState(6);
  const [rolls, setRolls] = useState(0);

  const roll = useEffectEvent(() => {
    onRoll(sides);
    setRolls((old) => old + 1);
  });

  useEffect(() => {
    const stop = shaker.listen(() => roll());
    return () => stop();
  }, []);

  return (
    <div>
      <p>Rolls: {rolls}</p>
      <button onClick={() => setSides(6)}>6</button>
      <button onClick={() => setSides(20)}>20</button>
    </div>
  );
}
`,
      alts: [
        `import * as React from 'react';
export default function Dice({ onRoll }) {
  const [sides, setSides] = React.useState(6);
  const [rolls, setRolls] = React.useState(0);
  const latest = React.useRef(null);
  React.useEffect(() => { latest.current = { sides, onRoll }; });
  React.useEffect(() => shaker.listen(() => {
    latest.current.onRoll(latest.current.sides);
    setRolls((n) => n + 1);
  }), []);
  return (
    <section>
      <p>Rolls: {rolls}</p>
      {[6, 20].map((n) => <button key={n} onClick={() => setSides(n)}>{n}</button>)}
    </section>
  );
}`,
      ],
      wrong: [
        `import { useEffect, useState } from 'react';
export default function Dice({ onRoll }) {
  const [sides, setSides] = useState(6);
  const [rolls, setRolls] = useState(0);
  useEffect(() => {
    return shaker.listen(() => { onRoll(sides); setRolls(rolls + 1); });
  }, []);
  return (
    <div>
      <p>Rolls: {rolls}</p>
      <button onClick={() => setSides(6)}>6</button>
      <button onClick={() => setSides(20)}>20</button>
    </div>
  );
}`,
        `import { useEffect, useState } from 'react';
export default function Dice({ onRoll }) {
  const [sides, setSides] = useState(6);
  const [rolls, setRolls] = useState(0);
  useEffect(() => {
    return shaker.listen(() => { onRoll(sides); setRolls(rolls + 1); });
  }, [sides, rolls]);
  return (
    <div>
      <p>Rolls: {rolls}</p>
      <button onClick={() => setSides(6)}>6</button>
      <button onClick={() => setSides(20)}>20</button>
    </div>
  );
}`,
        `import { useEffect, useEffectEvent, useState } from 'react';
export default function Dice({ onRoll }) {
  const [sides, setSides] = useState(6);
  const [rolls, setRolls] = useState(0);
  const roll = useEffectEvent(() => { onRoll(sides); setRolls(rolls + 1); });
  useEffect(() => { shaker.listen(() => roll()); }, []);
  return (
    <div>
      <p>Rolls: {rolls}</p>
      <button onClick={() => setSides(6)}>6</button>
      <button onClick={() => setSides(20)}>20</button>
    </div>
  );
}`,
      ],
      hints: [
        'Put the work in an effect event: `const roll = useEffectEvent(() => { ... });` It sees the newest `sides`.',
        'Inside it, call `onRoll(sides)` and then `setRolls((old) => old + 1)`.',
        'Listen in an effect with an empty list: `const stop = shaker.listen(() => roll());`',
        'End the effect with `return () => stop();` so nothing listens after the screen closes.',
      ],
      run: {
        env: 'web',
        support: `
const shaker = {
  fns: new Set(),
  started: 0,
  listen(fn) {
    shaker.started += 1;
    shaker.fns.add(fn);
    return () => { shaker.fns.delete(fn); };
  },
  shake() { [...shaker.fns].forEach((fn) => fn()); },
};`,
        preview: `
function Preview() {
  const [last, setLast] = React.useState(null);
  return (
    <div>
      <Dice onRoll={(sides) => setLast({ sides, got: 1 + Math.floor(Math.random() * sides) })} />
      <button onClick={() => shaker.shake()}>Shake the phone</button>
      <p className="soft">{last ? 'You rolled ' + last.got + ' with a ' + last.sides + '-sided dice' : 'Pick a dice, then shake'}</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'Each shake is one roll',
            run: async (t) => {
              await t.render('default', { onRoll: spy('roll') });
              await t.eval('shaker.shake()');
              t.expect((await t.calls('roll')).length > 0, 'We shook the phone and nothing happened. Call shaker.listen in an effect.');
              await t.eval('shaker.shake()');
              await t.eval('shaker.shake()');
              const text = await t.text('p');
              t.expect(text !== 'Rolls: 1', 'After three shakes it still says “Rolls: 1”. The listener remembers the old number of rolls.');
              t.expect(text === 'Rolls: 3', `After three shakes it says “${text}”. It should say “Rolls: 3”.`);
            },
          },
          {
            name: 'A shake uses the sides picked now',
            run: async (t) => {
              await t.render('default', { onRoll: spy('roll') });
              await t.click('20');
              await t.eval('shaker.shake()');
              const calls = (await t.calls('roll')).map((args) => args[0]);
              t.expect(calls[0] !== 6, 'We picked 20 and shook the phone, but onRoll got 6. The listener still holds the first draw.');
              t.expect(calls.join() === '20', `We picked 20 and shook once. onRoll should get 20, one time. It got: ${calls.join(', ') || 'nothing'}.`);
            },
          },
          {
            name: 'It starts listening only once',
            run: async (t) => {
              await t.render('default', { onRoll: spy('roll') });
              await t.click('20');
              await t.eval('shaker.shake()');
              await t.click('6');
              const started = Number(await t.eval('shaker.started'));
              t.expect(started > 0, 'It never started to listen.');
              t.expect(started === 1, `It started to listen ${started} times. Start once, and use an effect event for the newest values.`);
            },
          },
          {
            name: 'It stops when the screen closes',
            run: async (t) => {
              await t.render('default', { onRoll: spy('roll') });
              t.expect((await t.eval('shaker.started')) !== 0, 'It never started to listen, so there is nothing to stop yet.');
              await t.unmount();
              t.expect((await t.eval('shaker.fns.size')) === 0, 'The screen is closed, but it still listens. Return a function that calls what shaker.listen gave you.');
            },
          },
        ],
      },
      passed: 'All checks pass. It listens once, and still knows the newest values. Both parts matter.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Refresh the bus times every minute', body: 'The linter wanted `stop` in the list. That would start the timer again each time, so I **left it out** to keep things fast.' },
      file: 'BusTimes.jsx',
      lang: 'jsx',
      diff: `
  function BusTimes({ stop }) {
    const [times, setTimes] = useState([]);

    useEffect(() => {
      loadTimes(stop, setTimes);
+     const id = setInterval(() => {
+       loadTimes(stop, setTimes);
+     }, 60000);
+     return () => clearInterval(id);
-   }, [stop]);
+   }, []);

    return <Board name={stop} times={times} />;
  }`,
      bug: {
        line: '}, []);',
        why: 'With an empty list the effect runs once, for the first stop. When someone picks another stop, it doesn’t run again. The timer keeps asking for the **old** stop.',
        miss: 'That line is fine. Follow the word `stop`: who tells the effect that it has changed?',
        missAt: {
          'setInterval(() => {': 'A timer is right for “every minute”. But which `stop` does its function remember?',
          'return () => clearInterval(id)': 'Good, the timer is stopped at the end. The problem is that it never starts again for a new stop.',
          '}, [stop]);': 'That line is removed. It was right! Look at what replaced it.',
          'name={stop}': 'The name on the board comes straight from the props, so it is always right. That makes the wrong times harder to notice.',
        },
      },
      questions: [
        {
          ask: 'Someone looks at **Harbour**, then picks **Museum**. What do they see?',
          right: 2,
          options: [
            ['The times for Museum, but a minute late', 'The timer remembers Harbour. A minute later it loads Harbour again.'],
            ['An empty board', 'The times from Harbour are still in state, so they stay on the screen.'],
            ['The name Museum above the times for Harbour', 'The name follows the props. The times don’t. They will miss their bus.'],
          ],
        },
        {
          ask: 'What is the right fix here?',
          right: 0,
          options: [
            ['Put `stop` back in the list', 'A new stop **should** start everything again: load at once, and start a new minute.'],
            ['Wrap `loadTimes` in `useEffectEvent` and keep `[]`', 'Then the new stop loads only at the next tick, up to a minute late. An effect event must not hide a value like this.'],
            ['Tell the linter to be quiet for this line', 'The linter found the bug. Making it quiet doesn’t fix the board.'],
          ],
        },
      ],
      takeaway: 'when a value is missing from the list, ask: **“should a new value start this again?”** Yes: put it in the list. No: use an updater or `useEffectEvent`.',
    },
  ],
  recap: {
    points: [
      'A function keeps the values from the draw that made it. Timers and listeners hold on to old functions.',
      'A new value should start it again? Put it in the list.',
      'You only need the old state to make the next one? Use `set((old) => ...)`.',
      'You need the newest value without starting again? Use `useEffectEvent`.',
      'Call an effect event only from effects or other effect events. Don’t pass it on, and don’t list it.',
    ],
    explain: {
      ask: 'A teammate says: “My interval logs 0 forever, but the screen shows 7. How can that be?” What do you say?',
      answer:
        'The interval got its function when the screen first opened, and the count was 0 then. A function keeps the values from the draw it was made in. The screen is drawn again each time, so it shows 7, but the interval still calls the first function. If you only want to add one, use an updater. If you need to read the newest value without restarting the interval, use useEffectEvent.',
    },
    sources: [
      { title: 'React docs: useEffectEvent', url: 'https://react.dev/reference/react/useEffectEvent' },
      { title: 'React docs: Separating events from effects', url: 'https://react.dev/learn/separating-events-from-effects' },
      { title: 'React docs: Removing effect dependencies', url: 'https://react.dev/learn/removing-effect-dependencies' },
      { title: 'React blog: React 19.2', url: 'https://react.dev/blog/2025/10/01/react-19-2' },
    ],
    versions: '`useEffectEvent` is stable since React 19.2. In older projects people keep the newest value in a ref instead.',
  },
};
