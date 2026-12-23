import { Image } from 'lucide-react';
import { useReducer, useState } from 'react';
import { Btn, Item, Phone, Row, Side } from '../../kit';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

type Status = 'ready' | 'sending' | 'failed' | 'sent';
const NEXT: Record<string, Status> = { send: 'sending', fail: 'failed', arrive: 'sent' };
const reducer = (_: Status, action: { type: string }): Status => NEXT[action.type];

function Watch({ done }: WatchProps) {
  // Left: three separate switches. Each handler was written on a different day.
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sent, setSent] = useState(false);
  // Right: one status, changed in one place.
  const [status, dispatch] = useReducer(reducer, 'ready');

  const send = () => {
    setSending(true);
    setSent(false);
    dispatch({ type: 'send' });
  };
  const fail = () => {
    setSending(false);
    setFailed(true);
    dispatch({ type: 'fail' });
  };
  const arrive = () => {
    setSending(false);
    setSent(true);
    dispatch({ type: 'arrive' });
    if (failed) done();
  };
  const on = (value: boolean) => (value ? 'true' : 'false');
  return (
    <div className="mx-auto grid w-full min-w-0 max-w-[540px] gap-5">
      <Row className="min-h-10">
        {status === 'sending' ? (
          <>
            <Btn variant="primary" onClick={fail}>
              The network fails
            </Btn>
            <Btn onClick={arrive}>It arrives</Btn>
          </>
        ) : (
          <Btn variant="primary" onClick={send}>
            {status === 'failed' ? 'Try again' : status === 'sent' ? 'Send another' : 'Send the photo'}
          </Btn>
        )}
      </Row>
      <div className="grid grid-cols-2 gap-3 sm:gap-6">
        <Side label="Three switches" tone="bad">
          <Phone title="Photo" label="App with three switches" height={256}>
            <Picture />
            {sending && <Item title="Sending…" tone="info" />}
            {failed && <Item title="Not sent" tone="bad" />}
            {sent && <Item title="Sent" tone="good" />}
          </Phone>
          <p className="font-mono text-[12.5px] leading-6 text-soft">
            sending: {on(sending)}
            <br />
            failed: {on(failed)}
            <br />
            sent: {on(sent)}
          </p>
        </Side>
        <Side label="One reducer" tone="good">
          <Phone title="Photo" label="App with one reducer" height={256}>
            <Picture />
            {status === 'sending' && <Item title="Sending…" tone="info" />}
            {status === 'failed' && <Item title="Not sent" tone="bad" />}
            {status === 'sent' && <Item title="Sent" tone="good" />}
          </Phone>
          <p className="font-mono text-[12.5px] leading-6 text-soft">status: “{status}”</p>
        </Side>
      </div>
    </div>
  );
}
const Picture = () => (
  <div className="grid h-12 shrink-0 place-items-center rounded-xl bg-muted text-soft">
    <Image aria-hidden className="size-6" />
  </div>
);

function CinemaView({ values, isLast }: CodeViewProps<{ tap: string; start: string }>) {
  const before = Number(values.start);
  const after = values.tap === 'Add 1' ? before + 1 : values.tap === 'Family' ? before + 4 : 0;
  return (
    <Phone title="Cinema" label="Cinema app" height={170}>
      <Item title={`${isLast ? after : before} tickets`} sub={isLast ? 'New state' : 'Old state, for now'} tone={isLast ? 'good' : undefined} />
    </Phone>
  );
}

export const lesson: Lesson = {
  id: 'reducers',
  goal: 'put every change to a piece of state in one function, and spot work that doesn’t belong in there.',
  words: [
    ['Reducer', 'A function that gets the old state and a message, and gives back the new state.'],
    ['Action', 'The message. An object that says what happened, like `{ type: "added" }`.'],
    ['Dispatch', 'To send an action. React passes it on to your reducer.'],
    ['Pure', 'The same input always gives the same output, and nothing outside the function changes.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The photo that is sent and not sent',
      intro: 'Two apps send the same photo. Press **Send the photo**, let the network fail, try again, and let it arrive. Watch both phones.',
      View: Watch,
      takeaway: 'Three switches can say things that make no sense together, like “sent” and “not sent”. A **reducer** is one function that decides the whole next state, so nothing is left behind.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A cinema app counts tickets. The buttons only say **what happened**. The reducer at the top decides **what changes**.',
      file: 'Cinema.jsx',
      lang: 'jsx',
      code: `
function reducer(state, action) {
  switch (action.type) {
    case 'added':
      return { ...state, tickets: state.tickets + action.count };
    case 'cleared':
      return { ...state, tickets: 0 };
    default:
      throw new Error('Unknown action: ' + action.type);
  }
}

export default function Cinema({ start }) {
  const [state, dispatch] = useReducer(reducer, start);
  return (
    <div>
      <p>{state.film}: {state.tickets} tickets</p>
      <button onClick={() => dispatch({ type: 'added', count: 1 })}>Add 1</button>
      <button onClick={() => dispatch({ type: 'added', count: 4 })}>Family</button>
      <button onClick={() => dispatch({ type: 'cleared' })}>Clear</button>
    </div>
  );
}`,
      controls: { tap: choice('What you tap', ['Add 1', 'Family', 'Clear']), start: choice('Tickets before the tap', ['2', '5']) },
      frames: ({ tap, start }) => {
        const n = Number(start);
        const clear = tap === 'Clear';
        const count = tap === 'Add 1' ? 1 : 4;
        const next = clear ? 0 : n + count;
        const state = `{ film: 'Up', tickets: ${n} }`;
        const action = clear ? `{ type: 'cleared' }` : `{ type: 'added', count: ${count} }`;
        return [
          { at: 'useReducer(reducer, start)', say: '`useReducer` gives you two things: the `state` as it is now, and `dispatch`, a function that sends messages.', vars: { state } },
          { at: clear ? 'Clear</button>' : tap === 'Add 1' ? 'Add 1</button>' : 'Family</button>', say: 'You tap. The button sends a message, called an **action**. It says what happened. It doesn’t say how to change the state.', vars: { state: `${state} (still)`, action } },
          { at: ['function reducer', 'useReducer(reducer, start)'], say: 'React draws `Cinema` again. When it gets to `useReducer`, it runs your reducer with the old state and the message.', vars: { state, action } },
          { at: clear ? "case 'cleared'" : "case 'added'", say: '`switch` looks at the type of the message and jumps to the matching `case`.', vars: { state, action } },
          {
            at: clear ? 'tickets: 0 }' : 'state.tickets + action.count',
            say: clear ? '`...state` copies everything, so the film stays. Then we set the tickets to 0. This new object is the next state.' : `\`...state\` copies everything, so the film stays. Then the tickets become ${n} + ${count}. This new object is the next state.`,
            vars: { state, action, 'new state': `{ film: 'Up', tickets: ${next} }` },
          },
          { at: '<p>{state.film}', say: `The drawing goes on with the new state. The person sees ${next} tickets.`, vars: { state: `{ film: 'Up', tickets: ${next} }` } },
        ];
      },
      View: CinemaView,
      more: {
        title: 'When is useState enough?',
        body: 'Most of the time. If a value stands alone, like the text in one field, use `useState`. Pick a reducer when several values must change together, or when many buttons change the same thing. You can use both in one component.',
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'A music player starts with `{ song: 3, playing: true }`.',
      code: `
function reducer(state, action) {
  switch (action.type) {
    case 'next':
      return { ...state, song: state.song + 1 };
    case 'stopped':
      return { playing: false };
    default:
      return state;
  }
}`,
      questions: [
        {
          ask: 'You send `{ type: \'next\' }`. What is the new state?',
          right: 2,
          options: [
            ['`{ song: 4 }`', '`...state` copies all the old values first. So `playing` comes along.'],
            ['`{ song: 3, playing: true }`', 'The case for `next` returns a new object with a bigger song number.'],
            ['`{ song: 4, playing: true }`', 'Everything is copied, and then `song` gets its new value.'],
          ],
        },
        {
          ask: 'You send `{ type: \'stopped\' }`. Which song does the screen show now?',
          right: 0,
          options: [
            ['None. The song number is gone', 'This case forgot `...state`. What you return is the **whole** new state, so `song` is lost.'],
            ['Song 3', 'It would, if the case copied the old state with `...state`. This one doesn’t.'],
            ['Song 1, it starts again', 'Nobody sets `song` to 1. It is missing from the object, so it is `undefined`.'],
          ],
        },
        {
          ask: 'A teammate types `{ type: \'Next\' }`, with a capital N. What does the person using the app see?',
          right: 1,
          options: [
            ['The next song', 'Capital letters count. `Next` and `next` are two different words for the code.'],
            ['Nothing happens, and no error shows', '`default` returns the old state, so the mistake is silent. Throwing an error there makes it loud.'],
            ['A crash', 'Only if `default` throws an error. Here it quietly returns the old state.'],
          ],
        },
        {
          ask: 'A tap handler does this. The state says song 3. What does it print?',
          code: `dispatch({ type: 'next' });\nconsole.log(state.song);`,
          lang: 'js',
          right: 0,
          options: [
            ['3', '`dispatch` works like a set function. This handler keeps its old state, and the next draw gets the new one.'],
            ['4', 'The new state comes with the next draw. This handler still holds the old one.'],
            ['`undefined`', 'The old state is still there and complete. `song` is 3.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A rental car app counts the kilometres and remembers if you paid. Fill the three gaps, then drive and pay in the preview.',
      file: 'Trip.jsx',
      lang: 'jsx',
      code: `
import { useReducer } from 'react';

function reducer(trip, action) {
  switch (action.type) {
    case 'drove':
      return {
        ...trip,
        km: trip.km + [[amount]],
      };
    case 'paid':
      return { [[keep]], paid: true };
    default:
      throw new Error('Unknown action: ' + action.type);
  }
}

export default function Trip() {
  const [trip, dispatch] = useReducer(reducer, { km: 0, paid: false });
  return (
    <div>
      <p>{trip.km} km, {trip.paid ? 'paid' : 'not paid'}</p>
      <button onClick={() => dispatch({ type: 'drove', km: 5 })}>Drive 5</button>
      <button onClick={() => dispatch({ type: 'drove', km: 20 })}>Drive 20</button>
      <button
        onClick={() => [[send]]({ type: 'paid' })}
      >
        Pay
      </button>
    </div>
  );
}`,
      gaps: {
        amount: {
          answer: 'action.km',
          hint: 'The button puts the distance in the message. Read it from the `action`.',
          say: (v) => (/^\d+$/.test(v) ? 'That is right for one button only. Read the number from the message.' : v === 'km' ? 'There is no `km` by itself here. It lives inside the `action`.' : undefined),
        },
        keep: {
          answer: '...trip',
          alts: ['km: trip.km'],
          hint: 'What you return is the whole new state. Copy the old one first, with three dots.',
          say: (v) => (v === '...state' ? 'Right idea. But in this reducer the old state is called `trip`.' : v === 'trip' ? 'That puts the old state in a box inside the new one. Three dots copy what is in it.' : undefined),
        },
        send: {
          answer: 'dispatch',
          hint: 'Which function sends a message to the reducer? `useReducer` gave it to you.',
          say: (v) => (v === 'reducer' ? 'Don’t call the reducer yourself. React does that. Send the message with the other function.' : undefined),
        },
      },
      wrong: { amount: 'action.km', keep: 'trip', send: 'dispatch' },
      run: {
        env: 'web',
        checks: [
          {
            name: 'Driving adds the distance from the message',
            run: async (t) => {
              await t.render();
              await t.click('Drive 5');
              await t.click('Drive 20');
              const text = await t.text('p');
              t.expect(text === '25 km, not paid', `After driving 5 and 20 the screen says “${text}”. It should say “25 km, not paid”.`);
            },
          },
          {
            name: 'Paying keeps the distance',
            run: async (t) => {
              await t.render();
              await t.click('Drive 20');
              await t.click('Pay');
              const text = await t.text('p');
              t.expect(text === '20 km, paid', `After driving 20 and paying the screen says “${text}”. It should say “20 km, paid”.`);
            },
          },
        ],
      },
      passed: 'Yes. The button says what happened, and the reducer keeps the rest of the state safe.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'The screen of a kitchen timer is ready, but its buttons do nothing. Connect `timer` and `dispatch` with `useReducer`, and write the `reducer`. **added** adds `action.minutes`. **started** makes the status `running`. **reset** goes back to `START`. Any other message throws an error.',
      file: 'KitchenTimer.jsx',
      starter: `import { useReducer } from 'react';

const START = { minutes: 5, status: 'idle' };

function reducer(timer, action) {
  // 1. give back a new state for each action.type
  return timer;
}

export default function KitchenTimer() {
  // 2. replace these two lines with useReducer
  const timer = START;
  const dispatch = () => {};

  return (
    <div>
      <p>{timer.minutes} min, {timer.status}</p>
      <button onClick={() => dispatch({ type: 'added', minutes: 1 })}>+1</button>
      <button onClick={() => dispatch({ type: 'added', minutes: 10 })}>+10</button>
      <button onClick={() => dispatch({ type: 'started' })}>Start</button>
      <button onClick={() => dispatch({ type: 'reset' })}>Reset</button>
    </div>
  );
}
`,
      answer: `import { useReducer } from 'react';

const START = { minutes: 5, status: 'idle' };

function reducer(timer, action) {
  switch (action.type) {
    case 'added':
      return { ...timer, minutes: timer.minutes + action.minutes };
    case 'started':
      return { ...timer, status: 'running' };
    case 'reset':
      return START;
    default:
      throw new Error('Unknown action: ' + action.type);
  }
}

export default function KitchenTimer() {
  const [timer, dispatch] = useReducer(reducer, START);

  return (
    <div>
      <p>{timer.minutes} min, {timer.status}</p>
      <button onClick={() => dispatch({ type: 'added', minutes: 1 })}>+1</button>
      <button onClick={() => dispatch({ type: 'added', minutes: 10 })}>+10</button>
      <button onClick={() => dispatch({ type: 'started' })}>Start</button>
      <button onClick={() => dispatch({ type: 'reset' })}>Reset</button>
    </div>
  );
}
`,
      alts: [
        `import * as React from 'react';
const START = { minutes: 5, status: 'idle' };
const reducer = ({ minutes, status }, { type, minutes: more }) => {
  if (type === 'added') return { minutes: minutes + more, status };
  if (type === 'started') return { minutes, status: 'running' };
  if (type === 'reset') return { minutes: 5, status: 'idle' };
  throw Error(type);
};
export default function KitchenTimer() {
  const [timer, send] = React.useReducer(reducer, START);
  return (
    <section>
      <p>{\`\${timer.minutes} min, \${timer.status}\`}</p>
      <button onClick={() => send({ type: 'added', minutes: 1 })}>+1</button>
      <button onClick={() => send({ type: 'added', minutes: 10 })}>+10</button>
      <button onClick={() => send({ type: 'started' })}>Start</button>
      <button onClick={() => send({ type: 'reset' })}>Reset</button>
    </section>
  );
}`,
      ],
      wrong: [
        `import { useReducer } from 'react';
const START = { minutes: 5, status: 'idle' };
function reducer(timer, action) {
  switch (action.type) {
    case 'added': return { ...timer, minutes: timer.minutes + action.minutes };
    case 'started': timer.status = 'running'; return { ...timer };
    case 'reset': return { minutes: 5, status: 'idle' };
    default: throw new Error('Unknown');
  }
}
export default function KitchenTimer() {
  const [timer, dispatch] = useReducer(reducer, START);
  return (
    <div>
      <p>{timer.minutes} min, {timer.status}</p>
      <button onClick={() => dispatch({ type: 'added', minutes: 1 })}>+1</button>
      <button onClick={() => dispatch({ type: 'added', minutes: 10 })}>+10</button>
      <button onClick={() => dispatch({ type: 'started' })}>Start</button>
      <button onClick={() => dispatch({ type: 'reset' })}>Reset</button>
    </div>
  );
}`,
        `import { useReducer } from 'react';
const START = { minutes: 5, status: 'idle' };
function reducer(timer, action) {
  switch (action.type) {
    case 'added': return { ...timer, minutes: timer.minutes + action.minutes };
    case 'started': return { status: 'running' };
    case 'reset': return START;
    default: throw new Error('Unknown');
  }
}
export default function KitchenTimer() {
  const [timer, dispatch] = useReducer(reducer, START);
  return (
    <div>
      <p>{timer.minutes} min, {timer.status}</p>
      <button onClick={() => dispatch({ type: 'added', minutes: 1 })}>+1</button>
      <button onClick={() => dispatch({ type: 'added', minutes: 10 })}>+10</button>
      <button onClick={() => dispatch({ type: 'started' })}>Start</button>
      <button onClick={() => dispatch({ type: 'reset' })}>Reset</button>
    </div>
  );
}`,
        `import { useReducer } from 'react';
const START = { minutes: 5, status: 'idle' };
function reducer(timer, action) {
  switch (action.type) {
    case 'added': timer.minutes += action.minutes; return timer;
    case 'started': timer.status = 'running'; return timer;
    case 'reset': return START;
    default: throw new Error('Unknown');
  }
}
export default function KitchenTimer() {
  const [timer, dispatch] = useReducer(reducer, START);
  return (
    <div>
      <p>{timer.minutes} min, {timer.status}</p>
      <button onClick={() => dispatch({ type: 'added', minutes: 1 })}>+1</button>
      <button onClick={() => dispatch({ type: 'added', minutes: 10 })}>+10</button>
      <button onClick={() => dispatch({ type: 'started' })}>Start</button>
      <button onClick={() => dispatch({ type: 'reset' })}>Reset</button>
    </div>
  );
}`,
      ],
      hints: [
        'Connect it first: `const [timer, dispatch] = useReducer(reducer, START);`',
        'In the reducer, use `switch (action.type)` with one `case` for each message, and `default` for the rest.',
        'Copy the old state before you change one part: `return { ...timer, status: \'running\' };`',
        'Adding looks like this: `return { ...timer, minutes: timer.minutes + action.minutes };` And in `default`: `throw new Error(\'Unknown\');`',
      ],
      run: {
        env: 'web',
        checks: [
          {
            name: 'It starts at 5 minutes, and + adds the right amount',
            run: async (t) => {
              await t.render();
              t.expect((await t.text('p')) === '5 min, idle', `It starts with “${await t.text('p')}”. It should say “5 min, idle”.`);
              await t.click('+1');
              await t.click('+10');
              const text = await t.text('p');
              t.expect(text !== '5 min, idle', 'The + buttons change nothing. Is dispatch connected, and does “added” return a new object?');
              t.expect(text === '16 min, idle', `After +1 and +10 it says “${text}”. It should say “16 min, idle”.`);
            },
          },
          {
            name: 'Start keeps the minutes',
            run: async (t) => {
              await t.render();
              await t.click('+1');
              await t.click('Start');
              const text = await t.text('p');
              t.expect(!text.startsWith('min') && !text.startsWith('undefined'), 'After Start the minutes are gone. The object you return is the whole new state, so copy the old one first.');
              t.expect(text === '6 min, running', `After +1 and Start it says “${text}”. It should say “6 min, running”.`);
            },
          },
          {
            name: 'Reset goes back to the start',
            run: async (t) => {
              await t.render();
              await t.click('+10');
              await t.click('Start');
              await t.click('Reset');
              const text = await t.text('p');
              t.expect(text === '5 min, idle', `After Reset it says “${text}”. It should say “5 min, idle” again.`);
            },
          },
          {
            name: 'It leaves the old state alone',
            run: async (t) => {
              const old = await t.eval("['added', 'started', 'reset'].map((type) => { const old = { minutes: 7, status: 'paused' }; reducer(old, { type, minutes: 1 }); return old.minutes + ' ' + old.status; }).join()");
              t.expect(old === '7 paused,7 paused,7 paused', 'Your reducer changed the old state object. Give back a new object, or React won’t notice the change.');
            },
          },
          {
            name: 'An unknown message throws an error',
            run: async (t) => {
              const loud = await t.eval("(() => { try { reducer({ minutes: 5, status: 'idle' }, { type: 'oops' }); return false; } catch { return true; } })()");
              t.expect(loud, 'We sent a message called “oops” and nothing happened. Throw an error for unknown messages, so typing mistakes are easy to find.');
            },
          },
        ],
      },
      passed: 'All checks pass. Every way this timer can change is now in one place, and you can test it without a screen.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Email the guest when a table is booked', body: 'Booking and the email now happen in **one place**, the reducer. That way nobody can forget to send it.' },
      file: 'Booking.jsx',
      lang: 'jsx',
      diff: `
  function reducer(state, action) {
    switch (action.type) {
      case 'guestAdded':
        return { ...state, guests: state.guests + 1 };
+     case 'booked':
+       sendEmail(state.guests);
+       return { ...state, booked: true };
      default:
        throw new Error('Unknown: ' + action.type);
    }
  }

  function Booking() {
    const [state, dispatch] = useReducer(reducer, START);
+   const book = () => dispatch({ type: 'booked' });
    return <Table state={state} onBook={book} />;
  }`,
      bug: {
        line: 'sendEmail(state.guests)',
        why: 'A reducer runs **while React draws**, and React may run it more than once. It may only work out the next state. Sending an email is work for the outside world.',
        miss: 'That line only describes the next state. Look for a line that does something in the outside world.',
        missAt: {
          'booked: true': 'That is a good new state: a copy, with one thing changed.',
          'const book =': 'This handler is fine. In fact, it is a good home for something that is in the wrong place now.',
          "throw new Error('Unknown": 'Throwing here is a good habit. It makes typing mistakes loud.',
        },
      },
      questions: [
        {
          ask: 'You try it on your computer. `StrictMode` is on (a helper that runs some code twice during development, to show hidden bugs). You book **once**. How many emails go out?',
          right: 1,
          options: [
            ['One', '`StrictMode` calls every reducer twice in development. A pure reducer doesn’t mind. This one sends mail.'],
            ['Two', 'React ran the reducer twice to check that it is pure. It isn’t, and the extra email shows it.'],
            ['None', 'The email line does run. It runs too often.'],
          ],
        },
        {
          ask: 'What is the smallest good fix?',
          right: 2,
          options: [
            ['Turn off `StrictMode`', 'That hides the warning, not the bug. React may still run a reducer again when it has to redo a draw.'],
            ['Only send it `if (!state.booked)` in the reducer', 'Both runs get the same old state, so `booked` is false both times. Two emails again.'],
            ['Call `sendEmail` in `book`, next to the `dispatch`', 'A tap handler runs exactly once per tap. That is the right place for work like this.'],
          ],
        },
      ],
      takeaway: 'read each `case` and ask: **“does this only work out the new state?”** Sending, saving, timers and random numbers belong outside.',
    },
  ],
  recap: {
    points: [
      'A reducer takes the old state and an action, and returns the **whole** new state.',
      'Buttons say what happened. The reducer decides what changes.',
      'Copy first with `...state`, or you lose the other values.',
      'One `status` can’t say “sent” and “not sent” at the same time. Three switches can.',
      'A reducer must be pure: no saving, no sending, no timers.',
    ],
    explain: {
      ask: 'A teammate asks: “Why not three useStates? It is less code.” What do you say?',
      answer:
        'For small things, useState is fine. But here the three values belong together. Every button has to remember to update all of them, and one day somebody forgets, and the screen says “sent” and “not sent” at once. With a reducer, each button only says what happened, and one function decides the whole new state. It is a bit more code, but all changes are in one place, and I can test it without a screen.',
    },
    sources: [
      { title: 'React docs: useReducer', url: 'https://react.dev/reference/react/useReducer' },
      { title: 'React docs: Extracting state logic into a reducer', url: 'https://react.dev/learn/extracting-state-logic-into-a-reducer' },
      { title: 'React docs: StrictMode', url: 'https://react.dev/reference/react/StrictMode' },
    ],
  },
};
