import { Component, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { spy, type Driver } from '../../engine/driver';
import { Btn, Item, Phone, Row, Side, Sides } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- two real little apps that listen to the same weather ---------- */
type Weather = { city: string; days?: number[] };
const GOOD: Weather = { city: 'Oslo', days: [4, 6, 3] };
const BROKEN: Weather = { city: 'Oslo' };
function createFeed() {
  let now = GOOD;
  const listeners = new Set<() => void>();
  return {
    get: () => now,
    send(next: Weather) {
      now = next;
      listeners.forEach((tell) => tell());
    },
    listen(tell: () => void) {
      listeners.add(tell);
      return () => void listeners.delete(tell);
    },
  };
}
type Feed = ReturnType<typeof createFeed>;

/** A separate React root, so a crash in here is a real crash, and this page survives it. */
function LittleApp({ children, onDeath }: { children: ReactNode; onDeath?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const first = useRef({ children, onDeath });
  useEffect(() => {
    const host = document.createElement('div');
    host.className = 'grid gap-2';
    box.current?.append(host);
    const root = createRoot(host, {
      onCaughtError: () => undefined,
      onUncaughtError: () => first.current.onDeath?.(),
    });
    root.render(first.current.children);
    return () => {
      host.remove();
      window.setTimeout(() => root.unmount());
    };
  }, []);
  return <div ref={box} />;
}

function WeatherCard({ feed }: { feed: Feed }) {
  const weather = useSyncExternalStore(feed.listen, feed.get, feed.get);
  // When `days` is missing, this line throws, like in a real app.
  return <Item title={`Weather in ${weather.city}`} sub={weather.days!.map((day) => `${day}°`).join('   ')} />;
}
class CardBoundary extends Component<{ children: ReactNode; onRetry: () => void }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <Item
        tone="warn"
        title="No weather now"
        right={
          <Btn
            size="sm"
            onClick={() => {
              this.setState({ broken: false });
              this.props.onRetry();
            }}
          >
            Try again
          </Btn>
        }
      />
    );
  }
}
const Day = ({ children }: { children: ReactNode }) => (
  <>
    <div className="border-b pb-2 text-[15px] font-semibold">My day</div>
    <Item title="Dentist" sub="Today at 14:00" />
    {children}
    <Item title="Buy bread" sub="Reminder" />
  </>
);

type Phase = 'fine' | 'broken' | 'repaired' | 'done';
function Watch({ done }: WatchProps) {
  const [feed] = useState(createFeed);
  const [phase, setPhase] = useState<Phase>('fine');
  const [dead, setDead] = useState(false);
  const [round, setRound] = useState(0);
  const retry = () => {
    if (feed.get() !== GOOD) return;
    setPhase('done');
    done();
  };
  const hint = {
    fine: 'Both apps work.',
    broken: 'The weather came without its numbers.',
    repaired: 'The data is good again. Now tap Try again in the right phone.',
    done: 'One app came back. The other one is still blank.',
  }[phase];
  return (
    <div className="grid gap-5">
      <Row className="min-h-[76px] justify-center text-center">
        {phase === 'fine' && (
          <Btn
            variant="primary"
            onClick={() => {
              feed.send(BROKEN);
              setPhase('broken');
            }}
          >
            Send broken weather
          </Btn>
        )}
        {phase === 'broken' && (
          <Btn
            variant="primary"
            onClick={() => {
              feed.send(GOOD);
              setPhase('repaired');
            }}
          >
            Send good weather again
          </Btn>
        )}
        {phase === 'done' && (
          <Btn
            onClick={() => {
              setPhase('fine');
              setDead(false);
              setRound(round + 1);
            }}
          >
            Start over
          </Btn>
        )}
        <p aria-live="polite" className="w-full text-[15px] text-soft">
          {hint}
        </p>
      </Row>
      <Sides>
        <Side label="No error boundary" tone="bad">
          <Phone label="App without a boundary" height={290}>
            <LittleApp key={round} onDeath={() => setDead(true)}>
              <Day>
                <WeatherCard feed={feed} />
              </Day>
            </LittleApp>
          </Phone>
          <p className="min-h-6 text-center text-[15px] text-soft">{dead ? 'React removed the whole app.' : ''}</p>
        </Side>
        <Side label="A boundary around the weather" tone="good">
          <Phone label="App with a boundary" height={290}>
            <LittleApp key={round}>
              <Day>
                <CardBoundary onRetry={retry}>
                  <WeatherCard feed={feed} />
                </CardBoundary>
              </Day>
            </LittleApp>
          </Phone>
          <p className="min-h-6 text-center text-[15px] text-soft">{phase === 'done' ? 'The weather is back.' : dead ? 'Only the weather is missing.' : ''}</p>
        </Side>
      </Sides>
    </div>
  );
}

/** Draws the product with the broken stock. Says it in plain words when nobody catches the error. */
async function drawBroken(t: Driver) {
  try {
    await t.render('Product', { onError: spy('error') });
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes('No stock number')) throw error;
    t.fail('The stock threw an error, nobody caught it, and the whole screen went blank. React looks for `static getDerivedStateFromError`.');
  }
}

export const lesson: Lesson = {
  id: 'error-boundaries',
  goal: 'keep one broken part from taking down the whole screen, and know which errors a boundary never sees.',
  words: [
    ['Throw', 'What code does when something goes wrong: it stops and sends an error up.'],
    ['Error boundary', 'A component that catches errors from the parts inside it, and shows something else instead.'],
    ['Class component', 'The older way to write a component, with `class`. An error boundary still needs it.'],
    ['Reset', 'Let the broken part start again, as if it were new.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'One missing number, one blank app',
      intro: 'Two copies of the same app get their weather from the same server. Tap **Send broken weather**. Then send good weather again, and see which app can recover.',
      View: Watch,
      takeaway: 'If a component throws while it draws and nobody catches it, React takes the **whole app** off the screen. An **error boundary** catches it, so only that part goes away. And it gives people a way back.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A boundary must be a **class**, the older way to write a component. In a class, `this.state` is its state and `this.props` are its props. You write it once and use it all over your app.',
      file: 'Boundary.jsx',
      lang: 'jsx',
      code: `
class Boundary extends Component {
  state = { broken: false };

  static getDerivedStateFromError(error) {
    return { broken: true };
  }

  componentDidCatch(error, info) {
    report(error, info.componentStack);
  }

  render() {
    if (this.state.broken) return this.props.fallback;
    return this.props.children;
  }
}

<Boundary fallback={<p>No weather now</p>}>
  <Weather />
</Boundary>`,
      controls: { event: choice('Where does `Weather` throw?', ['Nowhere', 'While it draws', 'In a tap handler', 'In a timer']) },
      frames: ({ event }) => {
        const start = [
          { at: '<Boundary fallback', say: 'React draws the boundary. The weather sits inside it, so the weather is its `children`.', vars: { broken: 'false' } },
          { at: 'return this.props.children', say: 'Nothing is broken. So the boundary shows what is inside it, and stays out of the way.', vars: { broken: 'false' } },
        ];
        if (event === 'Nowhere') return [...start, { at: '<Weather />', say: 'The weather draws. People don’t notice that there is a boundary at all.', vars: { broken: 'false', screen: 'the weather' } }];
        if (event === 'While it draws') {
          return [
            ...start,
            { at: '<Weather />', say: '`Weather` throws while it draws. React has no picture for it. It looks up for the **nearest** boundary.', vars: { broken: 'false', error: 'days is missing' } },
            { at: 'static getDerivedStateFromError', say: 'React calls this function on the boundary. What it gives back becomes the new state. The name is long, but it has to be exactly this.', vars: { broken: 'true', error: 'days is missing' } },
            { at: 'return this.props.fallback', say: 'The boundary draws again. Now `broken` is true, so it shows the fallback.', vars: { broken: 'true' } },
            { at: 'report(error', say: 'The fallback is on the screen. Now React calls `componentDidCatch`. This is the place to tell your crash tool. `componentStack` says which component it was.', vars: { broken: 'true', screen: 'No weather now' } },
          ];
        }
        const tap = event === 'In a tap handler';
        return [
          ...start,
          { at: '<Weather />', say: tap ? 'The weather is on the screen. Someone taps it, and the tap handler throws.' : 'The weather is on the screen. A second later a timer fires, and the code in it throws.', vars: { broken: 'false', screen: 'the weather' } },
          {
            at: 'static getDerivedStateFromError',
            say: `React does **not** call this. ${tap ? 'A tap handler' : 'A timer'} runs after the drawing is done. The picture is fine, so there is nothing to replace.`,
            vars: { broken: 'false', screen: 'the weather' },
          },
          {
            at: 'return this.props.children',
            say: `On a web page, the screen stays as it was. People see nothing special, only that ${tap ? 'their tap did nothing' : 'something didn’t happen'}. You need \`try\` and \`catch\` in that code, and a message in state.`,
            vars: { broken: 'false', screen: 'the weather' },
          },
        ];
      },
      more: {
        title: 'Do I have to write this class?',
        body: 'One time, or never. Many apps use the small package `react-error-boundary`, which has the class ready for you. There is no hook that does the same. One exception to know: if a function given to the `startTransition` from `useTransition` throws, a boundary **does** catch it, even if it is async.',
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      code: `
<Boundary fallback={<p>Page is broken</p>}>
  <Title />
  <Boundary fallback={<p>No reviews</p>}>
    <Reviews />
  </Boundary>
  <BuyButton />
</Boundary>`,
      questions: [
        {
          ask: '`Reviews` throws while it draws. What do people see?',
          right: 0,
          options: [
            ['The title, “No reviews” and the buy button', 'React looks up from `Reviews` and stops at the nearest boundary. Everything outside of it stays.'],
            ['“Page is broken”', 'The error never gets that far. The inner boundary catches it first.'],
            ['“No reviews” and “Page is broken”', 'One error is caught one time. The outer boundary never hears about it.'],
          ],
        },
        {
          ask: '`BuyButton` throws while it draws. What do people see?',
          right: 2,
          options: [
            ['Everything except the buy button', 'React can’t leave out one component by itself. It swaps the whole inside of the nearest boundary.'],
            ['The title and the reviews', 'They sit inside the same boundary as the button. So they are replaced too.'],
            ['Only “Page is broken”', 'The nearest boundary above `BuyButton` is the outer one. Its whole inside is replaced, also the parts that were fine.'],
          ],
        },
        {
          ask: 'This is a web page. Someone taps **Buy**, and the tap handler throws. What do people see?',
          right: 1,
          options: [
            ['“Page is broken”', 'A boundary catches errors from drawing. This one comes from a tap, after the drawing is done.'],
            ['The same page as before, and nothing happens', 'The picture is still fine, so React keeps it. The handler needs its own `try` and `catch`. In a React Native app from the store it is worse: this error can close the app.'],
            ['A blank screen', 'An error in a tap handler never makes React remove the app.'],
          ],
        },
        {
          ask: '`Reviews` loads its data in an effect, with an async function. The server is down and that function throws. Then what?',
          right: 1,
          options: [
            ['“No reviews” shows up', 'It would be handy. But the error happens in async code, long after the draw. The boundary isn’t told.'],
            ['The reviews stay in their loading state', 'Nobody caught the error, so nobody changed the state. Catch it, save it in state, and show a message.'],
            ['React tries to load it again', 'React knows nothing about this download, so it can’t repeat it.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A film app. The data of “Red Fox” is broken, so its page throws. That is fine, a boundary catches it. But when people go on to the **next** film, that page must work again. For that we use `key`: a new key means a fresh, new boundary.',
      file: 'Films.jsx',
      lang: 'jsx',
      code: `
import { Component, useState } from 'react';

class Boundary extends Component {
  state = { broken: false };

  static [[method]]() {
    return { broken: [[value]] };
  }

  render() {
    if (this.state.broken) return <p>We can’t show this film.</p>;
    return this.props.children;
  }
}

export default function Films({ films }) {
  const [film, setFilm] = useState(films[0]);
  return (
    <>
      {films.map((f) => (
        <button key={f.id} onClick={() => setFilm(f)}>{f.name}</button>
      ))}
      <Boundary key={[[reset]]}>
        <FilmPage film={film} />
      </Boundary>
    </>
  );
}`,
      gaps: {
        method: {
          answer: 'getDerivedStateFromError',
          hint: 'The long name React looks for. It gets state from an error: `get`, `Derived`, `State`, `From`, `Error`.',
          say: (v) => (v === 'componentDidCatch' ? 'That one is for reporting. We need the one that gives back new state.' : v.toLowerCase() === 'getderivedstatefromerror' ? 'Right name. Check the capital letters: React looks for the exact spelling.' : undefined),
        },
        value: {
          answer: 'true',
          hint: 'An error happened. Is this part broken now?',
          say: (v) => (v === 'false' ? 'Then the boundary would try to show the broken film again. Something did go wrong here.' : undefined),
        },
        reset: {
          answer: 'film.id',
          alts: ['film.name'],
          hint: 'It must change when people go to another film. What is different for each film?',
          say: (v) => (v === 'film' ? 'A key has to be a text or a number. A whole object turns into the same text every time. Use something small **from** the film.' : /^['"]/.test(v) || /^\d+$/.test(v) ? 'That key never changes, so the boundary never starts again.' : undefined),
        },
      },
      wrong: { method: 'getDerivedStateFromError', value: 'true', reset: '1' },
      run: {
        env: 'web',
        support: `
const films = [
  { id: 1, name: 'Blue Lake', cast: ['Ana', 'Tom'] },
  { id: 2, name: 'Red Fox' },
  { id: 3, name: 'Old Moon', cast: ['Lena'] },
];
function FilmPage({ film }) {
  return <div className="card"><h3>{film.name}</h3>With {film.cast.join(' and ')}</div>;
}`,
        preview: `
function Preview() {
  return <Films films={films} />;
}`,
        checks: [
          {
            name: 'A broken film shows a message, and the buttons stay',
            run: async (t) => {
              await t.render('Preview');
              await t.click('Red Fox');
              const text = await t.text();
              t.expect(text.includes('We can’t show this film.'), `Red Fox is broken, but the screen says “${text}”.`);
              t.expect((await t.count('button')) === 3, 'The film buttons are gone.');
            },
          },
          {
            name: 'The next film works again',
            run: async (t) => {
              await t.render('Preview');
              await t.click('Red Fox');
              await t.click('Old Moon');
              const text = await t.text();
              t.expect(text.includes('With Lena'), 'Old Moon has good data, but the boundary still shows its message. It remembers `broken`. Give it a key that changes with each film.');
            },
          },
        ],
      },
      passed: 'That’s it. A new `key` throws the old boundary away, together with its `broken: true`. The next film starts clean.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write a boundary called `SafeCard`. Normally it shows its children. When a child throws, it shows `This part is broken` and a **Try again** button. It also calls the prop `onError(error)` one time, so the team hears about it. **Try again** lets the children draw again.',
      file: 'SafeCard.jsx',
      starter: `import { Component } from 'react';

export default class SafeCard extends Component {
  // 1. state: is it broken?

  // 2. an error happened: give back the new state

  // 3. tell the team: this.props.onError(error)

  render() {
    // 4. broken? show the message and the button
    return this.props.children;
  }
}
`,
      answer: `import { Component } from 'react';

export default class SafeCard extends Component {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  componentDidCatch(error) {
    this.props.onError(error);
  }

  render() {
    if (this.state.broken) {
      return (
        <div>
          <p>This part is broken</p>
          <button onClick={() => this.setState({ broken: false })}>Try again</button>
        </div>
      );
    }
    return this.props.children;
  }
}
`,
      alts: [
        `import React, { useState } from 'react';
class Catcher extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { this.props.onError(error, info); }
  render() {
    const { error } = this.state;
    return error ? <section>This part is broken <button onClick={this.props.again}>Try again</button></section> : this.props.children;
  }
}
const SafeCard = ({ children, onError }) => {
  const [round, setRound] = useState(0);
  return <Catcher key={round} onError={onError} again={() => setRound(round + 1)}>{children}</Catcher>;
};
export default SafeCard;`,
      ],
      wrong: [
        `export default function SafeCard({ children, onError }) {
  try {
    return children;
  } catch (error) {
    onError(error);
    return <p>This part is broken</p>;
  }
}`,
        `import { Component } from 'react';
export default class SafeCard extends Component {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(error) { this.props.onError(error); }
  render() {
    if (this.state.broken) return <div><p>This part is broken</p><button>Try again</button></div>;
    return this.props.children;
  }
}`,
        `import { Component } from 'react';
export default class SafeCard extends Component {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() {
    if (this.state.broken) return <div><p>This part is broken</p><button onClick={() => this.setState({ broken: false })}>Try again</button></div>;
    return this.props.children;
  }
}`,
      ],
      hints: [
        'Start with `state = { broken: false };`. In `render`, look at `this.state.broken` first.',
        'Add `static getDerivedStateFromError() { return { broken: true }; }`. React calls it when a child throws.',
        'Add `componentDidCatch(error) { this.props.onError(error); }` to tell the team.',
        'The button sets the state back: `<button onClick={() => this.setState({ broken: false })}>Try again</button>`',
      ],
      run: {
        env: 'web',
        support: `
const shop = { broken: true };
function Stock() {
  if (shop.broken) throw new Error('No stock number');
  return <p>12 in stock</p>;
}`,
        preview: `
function Product({ onError }) {
  return <div className="card"><h3>Blue lamp</h3><SafeCard onError={onError}><Stock /></SafeCard></div>;
}
function Preview() {
  const [good, setGood] = React.useState(false);
  const [heard, setHeard] = React.useState([]);
  return (
    <div>
      {React.useMemo(() => <Product onError={(error) => setHeard((old) => [...old, error && error.message])} />, [])}
      <button onClick={() => { shop.broken = good; setGood(!good); }}>{good ? 'Break' : 'Repair'} the shop’s data</button>
      <p className="soft">The team heard: {heard.length ? heard.map(String).join(', ') : 'nothing'}</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'Good children are shown as they are',
            run: async (t) => {
              await t.eval('(shop.broken = false)');
              await t.render('Product', { onError: spy('error') });
              const text = await t.text();
              t.expect(text === 'Blue lamp12 in stock' || text === 'Blue lamp 12 in stock', `Nothing is wrong, but the screen says “${text}”. It should show the children.`);
            },
          },
          {
            name: 'A broken child shows the message, the rest stays',
            run: async (t) => {
              await drawBroken(t);
              const text = await t.text();
              t.expect(text.includes('This part is broken'), `The stock is broken, and the screen says “${text}”. It should say “This part is broken”.`);
              t.expect(text.includes('Blue lamp'), 'The title “Blue lamp” is gone. Only the broken part should be replaced.');
            },
          },
          {
            name: 'The team hears about it once',
            run: async (t) => {
              await drawBroken(t);
              const calls = await t.calls('error');
              t.expect(calls.length > 0, 'Nobody called `onError`. React gives you the error in `componentDidCatch`.');
              t.expect(calls.length === 1, `\`onError\` was called ${calls.length} times for one error. Call it only in \`componentDidCatch\`.`);
              t.expect(JSON.stringify(calls[0]).includes('No stock number'), 'Give the error to `onError`, so the team can see what went wrong.');
            },
          },
          {
            name: 'Try again brings it back',
            run: async (t) => {
              await drawBroken(t);
              await t.click('Try again');
              t.expect((await t.text()).includes('This part is broken'), 'The data is still bad, so after **Try again** the message should come back.');
              await t.eval('(shop.broken = false)');
              await t.click('Try again');
              const text = await t.text();
              t.expect(text.includes('12 in stock') && !text.includes('broken'), `The data is good again and we tapped **Try again**, but the screen says “${text}”.`);
            },
          },
        ],
      },
      passed: 'All checks pass. People see a calm message and a way back, and the team gets the error. Put this one in every app you make.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Use the new error boundary for payments', body: 'The whole app now sits in a `<Boundary>`, so errors are **handled in one place**. I removed the extra `try` and `catch` from the pay button.' },
      file: 'PayButton.jsx',
      lang: 'jsx',
      diff: `
  function PayButton({ order }) {
    const [busy, setBusy] = useState(false);
-   const [problem, setProblem] = useState('');

    async function pay() {
      setBusy(true);
-     try {
-       showReceipt(await sendPayment(order));
-     } catch {
-       setProblem('The payment did not work. Try again.');
-     }
+     const receipt = await sendPayment(order);
+     showReceipt(receipt);
      setBusy(false);
    }

    return (
      <>
        <button disabled={busy} onClick={pay}>
          {busy ? 'Paying…' : 'Pay'}
        </button>
-       <p>{problem}</p>
      </>
    );
  }`,
      bug: {
        line: 'const receipt = await sendPayment(order)',
        why: 'When the payment fails, this line throws inside an async tap handler. A boundary only catches errors from **drawing**. So nobody catches this one, and the lines below never run.',
        miss: 'That line is not where it goes wrong. Imagine the internet drops while someone pays. Which line throws, and who catches it?',
        missAt: {
          'setBusy(false)': 'Good eye: this line doesn’t run when the payment fails. But why not? Which line above it stops everything?',
          'try {': 'Removing this is part of the mistake. Now tap the new line that has no protection any more.',
          'showReceipt(receipt)': 'This runs only after a good payment. Look at the line that can fail.',
        },
      },
      questions: [
        {
          ask: 'The payment fails. What does the person see?',
          right: 1,
          options: [
            ['The message of the boundary', 'That is what the agent hoped for. But the boundary never hears about errors in a tap handler.'],
            ['“Paying…” forever, on a button they can’t tap', '`setBusy(false)` never runs. They don’t know if they paid, and they can’t try again.'],
            ['A blank screen', 'Only errors while drawing do that. Here the picture stays, stuck at “Paying…”.'],
          ],
        },
        {
          ask: 'What is the smallest good fix?',
          right: 2,
          options: [
            ['Put a second `<Boundary>` right around `PayButton`', 'Closer doesn’t help. A boundary doesn’t catch tap handlers, wherever it is.'],
            ['Move `setBusy(false)` above the `await`', 'Then the button works again, but the person still isn’t told. And they can pay twice by accident.'],
            ['Bring back `try` and `catch`, and show the problem from state', 'The handler catches its own error and tells the person. The boundary stays as a safety net for drawing.'],
          ],
        },
      ],
      takeaway: 'a boundary is **not** a replacement for `try` and `catch`. If a PR removes one, ask where that error goes now.',
    },
  ],
  recap: {
    points: [
      'An error while drawing, with no boundary above it, removes the whole app from the screen.',
      'An error boundary is a class with `static getDerivedStateFromError`. Use `componentDidCatch` to report the error.',
      'The nearest boundary above the error wins. Everything inside it is replaced.',
      'It does **not** catch errors in tap handlers, timers and other async code. Use `try` and `catch` there.',
      'Give people a way back: a **Try again** button, or a `key` that changes.',
      'Put one around the whole app, and one around each part that can fail alone. Not around every tiny thing.',
    ],
    explain: {
      ask: 'A teammate asks: “We have an error boundary around the app. Why do people still get stuck when a request fails?” What do you say?',
      answer:
        'A boundary only catches errors that happen while React draws. A request runs later, in a tap handler or an effect. When it fails, the picture on the screen is still fine, so React does nothing. We have to catch that error ourselves, put it in state, and show a message with a try again button. The boundary is the safety net for bugs in drawing.',
    },
    sources: [
      { title: 'React docs: Catching rendering errors with an error boundary', url: 'https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary' },
      { title: 'React docs: getDerivedStateFromError', url: 'https://react.dev/reference/react/Component#static-getderivedstatefromerror' },
      { title: 'React docs: Errors in a Transition', url: 'https://react.dev/reference/react/useTransition#displaying-an-error-to-users-with-error-boundary' },
    ],
    versions: 'Boundaries work this way since React 16. In 19.3 a boundary still has to be a class. Errors that **nobody** catches are different on a phone: in a React Native release build (the one people install), an error while drawing or in a tap handler usually closes the app. A failed `async` call doesn’t. It fails in silence.',
  },
};
