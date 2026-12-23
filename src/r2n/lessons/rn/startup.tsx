import { useState } from 'react';
import { Badge, Btn, Item, Lanes, Phone, Row, Side, Sides, Skeleton, Stat, Stats, Toggle, useTimeouts, type Block } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- Watch: a race from the tap to a useful screen ---------- */

type Fixes = { map: boolean; stats: boolean; saved: boolean };
const NONE: Fixes = { map: false, stats: false, saved: false };
const SPAN = 2400;
const START = 350;
const HOME = 350;
const MAP = 500;
const STATS = 400;
const DRAW = 100;
const DATA = 700;

/** Example numbers for one start of the app. */
function plan(fix: Fixes) {
  const js: Block[] = [];
  let at = 0;
  const work = (len: number, text: string, tone: Block['tone']) => {
    js.push({ at, len, text, tone });
    at += len;
  };
  work(START, 'start', 'plain');
  work(HOME, 'home', 'info');
  if (!fix.map) work(MAP, 'map', 'bad');
  if (!fix.stats) work(STATS, 'stats', 'bad');
  work(DRAW, '', 'good');
  const first = at;
  if (fix.stats) work(STATS, 'stats', 'plain');
  const net: Block[] = [{ at: first, len: DATA, text: fix.saved ? 'fresh data' : 'wait for data', tone: fix.saved ? 'plain' : 'warn' }];
  return { js, net, first, useful: fix.saved ? first : first + DATA };
}

function CafeApp({ name, time, first, useful }: { name: string; time: number | null; first: number; useful: number }) {
  return (
    <div className="grid min-w-0 content-start gap-2 text-center">
      <span>
        <Badge tone={name === 'Before' ? 'bad' : 'good'}>{name}</Badge>
      </span>
      <Phone label={`${name}: cafe app`} height={200}>
        {time === null || time < first ? (
          <div className="grid flex-1 place-content-center gap-2 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl border bg-muted text-lg font-semibold">C</span>
            <span className="text-xs text-soft">{time === null ? 'Not started' : 'Starting'}</span>
          </div>
        ) : (
          <div className="grid gap-2 text-left">
            <span className="text-[13px] font-semibold">Cafes near you</span>
            {time < useful ? (
              <Skeleton rows={2} />
            ) : (
              <>
                <Item title="Blue Cup" sub="200 m" />
                <Item title="Corner" sub="450 m" />
              </>
            )}
          </div>
        )}
      </Phone>
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [fix, setFix] = useState<Fixes>(NONE);
  const [now, setNow] = useState<number | null>(null);
  const { after, clear } = useTimeouts();
  const before = plan(NONE);
  const yours = plan(fix);
  const count = Object.values(fix).filter(Boolean).length;

  const change = (next: Partial<Fixes>) => {
    clear();
    setNow(null);
    setFix({ ...fix, ...next });
  };
  const start = () => {
    clear();
    setNow(0);
    for (let i = 1; i <= 40; i += 1) after(i * 34, () => setNow((i / 40) * SPAN));
    if (count >= 2) after(1400, done);
  };
  const at = now ?? 0;
  const shown = (blocks: Block[]) => (now === null ? [] : blocks);
  const seconds = (ms: number) => (now !== null && now >= ms ? `${(ms / 1000).toFixed(1)} s` : '–');

  return (
    <Sides>
      <Side label="Tap the icon on both phones">
        <div className="grid grid-cols-2 gap-2">
          <CafeApp name="Before" time={now} first={before.first} useful={before.useful} />
          <CafeApp name="Yours" time={now} first={yours.first} useful={yours.useful} />
        </div>
        <Row className="justify-center">
          <Btn variant="primary" onClick={start}>
            Start both apps
          </Btn>
        </Row>
        <div className="grid gap-1">
          <Toggle label="Load the map screen only when it opens" checked={fix.map} onChange={(map) => change({ map })} />
          <Toggle label="Send usage stats after the first screen" checked={fix.stats} onChange={(stats) => change({ stats })} />
          <Toggle label="Show saved cafes first" checked={fix.saved} onChange={(saved) => change({ saved })} />
        </div>
      </Side>
      <Side label="What the apps are doing">
        <Lanes
          label="Work during the start"
          span={SPAN}
          now={at}
          lanes={[
            { name: 'Before: app', blocks: shown(before.js) },
            { name: 'Before: network', blocks: shown(before.net) },
            { name: 'Yours: app', blocks: shown(yours.js) },
            { name: 'Yours: network', blocks: shown(yours.net) },
          ]}
        />
        <Stats>
          <Stat label="Your first screen" value={seconds(yours.first)} />
          <Stat label="Your useful screen" value={seconds(yours.useful)} tone={count > 0 && now !== null && now >= yours.useful ? 'good' : undefined} />
        </Stats>
      </Side>
    </Sides>
  );
}

/* ---------- exercises ---------- */

/**
 * A screen file that writes down when it is loaded for the first time. The sandbox finds it by its path.
 * The screen itself waits until `open()` is called, so a check can look at the text shown meanwhile.
 */
const lateFile = (path: string, text: string) => `
import { Text } from 'react-native';
const late = { ran: 0, open: () => {} };
const opened = new Promise((resolve) => { late.open = resolve; });
function LateScreen() {
  React.use(opened);
  return <Text>${text}</Text>;
}
const lateExports = { __esModule: true, default: LateScreen };
Object.defineProperty(Object.prototype, '${path}', {
  configurable: true,
  get() { late.ran += 1; return lateExports; },
});
`;

export const lesson: Lesson = {
  id: 'startup',
  goal: 'explain what happens between the tap and the first useful screen, and move work out of the way.',
  words: [
    ['Cold start', 'The app was not running at all. The phone must do everything from the beginning. This is the slowest start.'],
    ['First screen', 'The first moment your own screen shows something, even grey boxes.'],
    ['Useful screen', 'The first moment a person can do what they came for.'],
    ['Lazy', 'Load it when somebody needs it, not before.'],
    ['Idle', 'A moment when JS has nothing urgent to do.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The race to the first screen',
      intro: 'Two phones open the same cafe app. Press **Start both apps** and look at the time. Then switch on some fixes and start again. Try to win by more than a second.',
      View: Watch,
      takeaway: 'You didn’t make anything faster. You **moved** work: the map waits until someone opens it, and the stats wait until the screen is there. Saved cafes turn the first screen into a **useful** one.',
      simulated: 'This is a model with example numbers. Real times depend on the phone, and an old phone can be many times slower than yours.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'An app for shop owners. `Reports` is a big screen that few people open. Watch **when each file runs**. First the app opens, then someone taps Reports.',
      file: 'App.jsx',
      lang: 'jsx',
      code: `
import { lazy, Suspense, useEffect, useState } from 'react';
import { Text } from 'react-native';
import { startAnalytics } from './analytics';
import Home from './Home';

const Reports = lazy(() => import('./Reports'));

export default function App() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const id = requestIdleCallback(startAnalytics);
    return () => cancelIdleCallback(id);
  }, []);

  if (!open) return <Home onReports={() => setOpen(true)} />;
  return (
    <Suspense fallback={<Text>One moment</Text>}>
      <Reports />
    </Suspense>
  );
}`,
      controls: { when: choice('What happens', ['The app opens', 'Someone taps Reports']) },
      frames: ({ when }) =>
        when === 'The app opens'
          ? [
              { at: "import Home from './Home'", say: 'An `import` at the top runs that file **now**, before your screen can show. We need Home at once, so that is fine.', vars: { 'Home.jsx': 'has run', 'Reports.jsx': 'waiting', analytics: 'waiting', 'a person sees': 'the app’s logo' } },
              { at: 'lazy(() => import', say: 'This `import` is inside a function, and nobody has called the function yet. So the Reports file **doesn’t run**. `lazy` only keeps the recipe.', vars: { 'Home.jsx': 'has run', 'Reports.jsx': 'waiting', analytics: 'waiting', 'a person sees': 'the app’s logo' } },
              { at: 'if (!open)', say: 'React draws Home. This is the **first screen**. Everything above this line made people wait, so keep it short.', vars: { 'Home.jsx': 'has run', 'Reports.jsx': 'waiting', analytics: 'waiting', 'a person sees': 'Home' } },
              { at: 'requestIdleCallback', say: 'Effects run after the draw. This one says: “call `startAnalytics` when JS has a quiet moment”. Taps and drawing go first.', vars: { 'Home.jsx': 'has run', 'Reports.jsx': 'waiting', analytics: 'in the queue', 'a person sees': 'Home' } },
              { at: 'import { startAnalytics }', say: 'A quiet moment. Now the stats start. Nobody had to wait for them.', vars: { 'Home.jsx': 'has run', 'Reports.jsx': 'waiting', analytics: 'has run', 'a person sees': 'Home' } },
            ]
          : [
              { at: 'setOpen(true)', say: 'The tap changes the state, so React draws `App` again.', vars: { 'Reports.jsx': 'waiting', 'a person sees': 'Home' } },
              { at: '<Reports />', say: 'React needs Reports for the first time. Now `lazy` calls your function, and the file is loaded and runs.', vars: { 'Reports.jsx': 'running', 'a person sees': 'Home' } },
              { at: '<Suspense fallback', say: 'Reports isn’t ready yet. `Suspense` shows its `fallback` meanwhile. Without a fallback, people would see an empty place.', vars: { 'Reports.jsx': 'running', 'a person sees': 'One moment' } },
              { at: '<Reports />', say: 'The file is ready, and Reports is on the screen. The next time it opens at once, because a file runs only one time.', vars: { 'Reports.jsx': 'has run', 'a person sees': 'Reports' } },
            ],
      more: {
        title: 'What happens before my JS, and how do I measure it?',
        body: 'The phone makes a place for your app, starts the native part, and loads your bundle. Hermes doesn’t have to read JS text, because a release build has ready bytecode. Then `index.js` runs. Always measure a **release** build on a slow, real phone. Android writes the time to the first screen into its log by itself. On iOS, use the App Launch tool in Instruments, which comes with Xcode.',
        code: `
adb logcat | grep Displayed

# Displayed com.shop/.MainActivity: +1s334ms`,
        lang: 'sh',
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: '`App.jsx` imports `Atlas.jsx` at the top. Most people never open the Atlas. When does `sortAll` run?',
          code: `// Atlas.jsx
import cities from './cities.json';
const SORTED = sortAll(cities);

export default function Atlas() { /* ... */ }`,
          lang: 'jsx',
          right: 1,
          options: [
            ['When someone opens the Atlas', 'That would be true for code **inside** `Atlas()`. This line is outside, so it belongs to the file.'],
            ['While the app starts, for everyone', 'A line at the top of a file runs when the file is loaded. Everyone waits for a list that few people need.'],
            ['Never, until `SORTED` is used', 'JavaScript doesn’t wait for that. It makes the value when it reaches the line.'],
          ],
        },
        {
          ask: 'On your computer’s emulator, the debug app needs 6 seconds to open. What does that tell you about the version in the store?',
          right: 2,
          options: [
            ['It also needs about 6 seconds', 'A debug app gets its JS from Metro, and it does many extra checks. It is always slower.'],
            ['It is fast enough, because release is always fast', 'It is faster than debug. But on a cheap phone it can still be slow.'],
            ['Almost nothing. Build a release and use a real phone', 'Only then you measure what people really have.'],
          ],
        },
        {
          ask: 'You want to know how slow your app **can** be. How do you start it for the measurement?',
          right: 0,
          options: [
            ['Close it completely first, then tap the icon', 'That is a cold start. The phone has to do everything, so you see all the work.'],
            ['Press the home button, then tap the icon again', 'The app was still in memory. It only comes back, and that is always quick.'],
            ['Save a file, so that it reloads', 'A reload runs only your JS again. The native part isn’t measured at all.'],
          ],
        },
        {
          ask: 'You put `lazy` around five big screens. What is different for someone who installs the app from the store?',
          right: 1,
          options: [
            ['The download is smaller', 'All five screens are still inside the app. In a release, everything is in one bundle.'],
            ['The app has less to do when it starts', 'The files are there, but they don’t run until someone opens the screen.'],
            ['The screens need internet when they open', 'Nothing is downloaded. They are loaded from the app itself.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A pantry app has a scanner screen with heavy camera code. Its file must run only after a tap on **Scan a label**. Until the camera is ready, people see **Opening**.',
      file: 'Pantry.jsx',
      lang: 'jsx',
      code: `
import * as React from 'react';
import { Pressable, Text, View } from 'react-native';

const Scanner = React.[[later]](
  () => [[load]]('./Scanner')
);

export default function Pantry() {
  const [scan, setScan] = React.useState(false);
  return (
    <View style={{ padding: 24, paddingTop: 72 }}>
      <Pressable onPress={() => setScan(true)}>
        <Text>Scan a label</Text>
      </Pressable>
      <React.Suspense
        [[meanwhile]]={<Text>Opening</Text>}
      >
        {scan && <Scanner />}
      </React.Suspense>
    </View>
  );
}`,
      gaps: {
        later: {
          answer: 'lazy',
          hint: 'Which React function loads a component when it is first needed?',
          say: (v) => (v === 'memo' ? '`memo` skips drawing again. It doesn’t load anything later.' : v === 'use' ? '`use` reads a promise while drawing. We need the one that makes a component from a file.' : undefined),
        },
        load: {
          answer: 'import',
          hint: 'You know this word from the top of files. As a function, it gives back a promise.',
          say: (v) => (v === 'require' ? '`require` gives you the file directly. React wants a **promise** here, a “later” value.' : undefined),
        },
        meanwhile: {
          answer: 'fallback',
          hint: 'The prop with what to show **meanwhile**. It was in the last example too.',
          say: (v) => (v === 'loading' || v === 'placeholder' ? 'A good name, but React uses another one.' : undefined),
        },
      },
      wrong: { later: 'lazy', load: 'require', meanwhile: 'fallback' },
      run: {
        env: 'rn',
        support: lateFile('./Scanner', 'Point at a label'),
        preview: `
import { Text, View } from 'react-native';
function Preview() {
  const [ran, setRan] = React.useState(0);
  React.useEffect(() => {
    const id = setInterval(() => {
      setRan(late.ran);
      if (late.ran > 0) setTimeout(late.open, 900);
    }, 150);
    return () => clearInterval(id);
  }, []);
  return (
    <View style={{ flex: 1 }}>
      <Pantry />
      <Text style={{ position: 'absolute', left: 24, right: 24, bottom: 32, color: '#52525b', fontSize: 13 }}>Scanner.jsx: {ran > 0 ? 'has run' : 'has not run yet'}</Text>
    </View>
  );
}`,
        checks: [
          {
            name: 'The scanner file doesn’t run at the start',
            run: async (t) => {
              await t.render();
              const ran = await t.eval('late.ran');
              t.expect(ran === 0, 'Nobody has tapped yet, but `Scanner.jsx` has already run.');
            },
          },
          {
            name: 'A tap shows Opening, then the scanner',
            run: async (t) => {
              await t.render();
              await t.click('Scan a label');
              const first = await t.text();
              t.expect(first.includes('Opening'), `The camera isn’t ready yet. The screen says “${first}”. It should also say “Opening”.`);
              await t.eval('late.open()');
              const then = await t.text();
              t.expect(then.includes('Point at a label') && !then.includes('Opening'), `Now the camera is ready. The screen says “${then}”.`);
            },
          },
        ],
      },
      passed: 'The heavy file waits for the tap. Everyone who only looks at the pantry starts faster.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write `App()` for a bakery. It shows the text **Fresh bread** and a button **Open stats** at once. The button opens the default component from `./Stats`. That file must run only when someone opens it, and **Loading** shows meanwhile. `startAnalytics()` is given to you. It is slow, so call it **one time**, with `requestIdleCallback`, after the first draw. If the app closes before that, cancel it with `cancelIdleCallback`.',
      file: 'App.jsx',
      starter: `import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Stats from './Stats';

startAnalytics();

export default function App() {
  const [open, setOpen] = useState(false);

  return (
    <View style={{ padding: 24, paddingTop: 72, gap: 12 }}>
      <Text>Fresh bread</Text>
      <Pressable onPress={() => setOpen(true)}>
        <Text>Open stats</Text>
      </Pressable>
      {open && <Stats />}
    </View>
  );
}
`,
      answer: `import { lazy, Suspense, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

const Stats = lazy(() => import('./Stats'));

export default function App() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const id = requestIdleCallback(startAnalytics);
    return () => cancelIdleCallback(id);
  }, []);

  return (
    <View style={{ padding: 24, paddingTop: 72, gap: 12 }}>
      <Text>Fresh bread</Text>
      <Pressable onPress={() => setOpen(true)}>
        <Text>Open stats</Text>
      </Pressable>
      <Suspense fallback={<Text>Loading</Text>}>
        {open && <Stats />}
      </Suspense>
    </View>
  );
}
`,
      alts: [
        `import * as React from 'react';
import { Pressable, Text, View } from 'react-native';

function useWhenIdle(work) {
  React.useEffect(() => {
    const handle = requestIdleCallback(() => { work(); });
    return () => { cancelIdleCallback(handle); };
  }, [work]);
}

const App = () => {
  const [Screen, setScreen] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  useWhenIdle(startAnalytics);
  const openStats = async () => {
    setBusy(true);
    const file = await import('./Stats');
    setScreen(() => file.default);
  };
  return (
    <View>
      <Text>Fresh bread</Text>
      <Pressable onPress={openStats}><Text>Open stats</Text></Pressable>
      {busy && <React.Suspense fallback={<Text>Loading</Text>}>{Screen ? <Screen /> : <Text>Loading</Text>}</React.Suspense>}
    </View>
  );
};
export default App;`,
      ],
      wrong: [
        `import { lazy, Suspense, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
const Stats = lazy(() => import('./Stats'));
export default function App() {
  const [open, setOpen] = useState(false);
  requestIdleCallback(startAnalytics);
  return (
    <View>
      <Text>Fresh bread</Text>
      <Pressable onPress={() => setOpen(true)}><Text>Open stats</Text></Pressable>
      <Suspense fallback={<Text>Loading</Text>}>{open && <Stats />}</Suspense>
    </View>
  );
}`,
        `import { Suspense, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Stats from './Stats';
export default function App() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const id = requestIdleCallback(startAnalytics);
    return () => cancelIdleCallback(id);
  }, []);
  return (
    <View>
      <Text>Fresh bread</Text>
      <Pressable onPress={() => setOpen(true)}><Text>Open stats</Text></Pressable>
      <Suspense fallback={<Text>Loading</Text>}>{open && <Stats />}</Suspense>
    </View>
  );
}`,
        `import { lazy, Suspense, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
const Stats = lazy(() => import('./Stats'));
export default function App() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    requestIdleCallback(startAnalytics);
  }, []);
  return (
    <View>
      <Text>Fresh bread</Text>
      <Pressable onPress={() => setOpen(true)}><Text>Open stats</Text></Pressable>
      <Suspense fallback={<Text>Loading</Text>}>{open && <Stats />}</Suspense>
    </View>
  );
}`,
        `import { lazy, Suspense, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
const Stats = lazy(() => import('./Stats'));
export default function App() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const id = setTimeout(startAnalytics, 500);
    return () => clearTimeout(id);
  }, []);
  return (
    <View>
      <Text>Fresh bread</Text>
      <Pressable onPress={() => setOpen(true)}><Text>Open stats</Text></Pressable>
      <Suspense fallback={<Text>Loading</Text>}>{open && <Stats />}</Suspense>
    </View>
  );
}`,
      ],
      hints: [
        'Two things run too early in the starter: the `import` of Stats, and `startAnalytics()` at the top of the file.',
        'Outside the component: `const Stats = lazy(() => import(\'./Stats\'));`. Around `<Stats />`: `<Suspense fallback={<Text>Loading</Text>}>`.',
        'Move the analytics into `useEffect` with `[]`. `requestIdleCallback(startAnalytics)` gives you an id. The cleanup calls `cancelIdleCallback(id)`.',
      ],
      run: {
        env: 'rn',
        support: `${lateFile('./Stats', '120 breads today')}
const analytics = { starts: 0, idle: 0 };
function startAnalytics() { analytics.starts += 1; }
function requestIdleCallback(work) { analytics.idle += 1; return setTimeout(work, 50); }
function cancelIdleCallback(id) { clearTimeout(id); }
`,
        preview: `
import { Text, View } from 'react-native';
function Preview() {
  const [seen, setSeen] = React.useState({ ran: 0, starts: 0 });
  React.useEffect(() => {
    const id = setInterval(() => {
      setSeen({ ran: late.ran, starts: analytics.starts });
      if (late.ran > 0) setTimeout(late.open, 900);
    }, 150);
    return () => clearInterval(id);
  }, []);
  const Main = typeof App === 'function' ? App : () => null;
  return (
    <View style={{ flex: 1 }}>
      <Main />
      <View style={{ position: 'absolute', left: 24, right: 24, bottom: 32, gap: 4 }}>
        <Text style={{ color: '#52525b', fontSize: 13 }}>Stats.jsx: {seen.ran > 0 ? 'has run' : 'has not run yet'}</Text>
        <Text style={{ color: '#52525b', fontSize: 13 }}>Analytics started: {seen.starts} {seen.starts === 1 ? 'time' : 'times'}</Text>
      </View>
    </View>
  );
}`,
        checks: [
          {
            name: 'The first screen is there at once',
            run: async (t) => {
              await t.render();
              const text = await t.text();
              t.expect(text.includes('Fresh bread') && text.includes('Open stats'), `The screen says “${text}”. It should show “Fresh bread” and “Open stats”.`);
            },
          },
          {
            name: 'Stats.jsx runs only when someone opens it',
            run: async (t) => {
              await t.render();
              const early = await t.eval('late.ran');
              t.expect(early === 0, 'Nobody opened the stats, but `Stats.jsx` has already run. Is it still imported at the top?');
              await t.click('Open stats');
              const waiting = await t.text();
              t.expect(waiting.includes('Loading'), `Stats is on its way. The screen says “${waiting}”. It should also say “Loading”.`);
              await t.eval('late.open()');
              const text = await t.text();
              t.expect(text.includes('120 breads today'), `Stats is ready now, but we can’t see it. The screen says “${text}”.`);
            },
          },
          {
            name: 'Analytics starts later, and only one time',
            run: async (t) => {
              await t.render();
              const early = await t.eval('analytics.starts');
              t.expect(early === 0, '`startAnalytics` ran before the phone had a quiet moment. Give it to `requestIdleCallback`.');
              await t.advance(1000);
              await t.click('Open stats');
              await t.advance(1000);
              const starts = await t.eval('analytics.starts');
              t.expect(starts === 1, `After a while, \`startAnalytics\` should have run 1 time. It ran ${starts} times.`);
              t.expect(Number(await t.eval('analytics.idle')) > 0, 'It starts later, but not at a quiet moment. A fixed delay can end right when someone taps. Use `requestIdleCallback`.');
            },
          },
          {
            name: 'Nothing starts after the app has closed',
            run: async (t) => {
              await t.render();
              await t.unmount();
              await t.advance(1000);
              const starts = await t.eval('analytics.starts');
              t.expect(starts === 0, 'The app closed, but the analytics still started. Cancel it in the cleanup.');
            },
          },
        ],
      },
      passed: 'The first screen waits for nothing now. The heavy things still happen, only later.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Show offers on the home screen', body: 'Loads the offers at the start. We keep the logo until they are here, so the screen **never flickers**. Tested on office wifi, looks great.' },
      file: 'App.jsx',
      lang: 'jsx',
      diff: `
  export default function App() {
    const recipes = useSavedRecipes();
+   const [offers, setOffers] = useState(null);
+
+   useEffect(() => {
+     fetchOffers().then(setOffers);
+   }, []);
+
+   if (offers === null) return <Logo />;

    return (
      <Home
        recipes={recipes}
+       offers={offers}
      />
    );
  }`,
      bug: {
        line: 'if (offers === null)',
        why: 'The recipes are saved on the phone and could show at once. Now **everyone waits for the network** before they see anything.',
        miss: 'That line is fine. Which line decides what a person sees while the network is slow?',
        missAt: {
          'fetchOffers().then(setOffers);': 'It should also handle a failed call, that is true. But asking for offers doesn’t stop the screen. Another line does.',
          'const recipes = useSavedRecipes();': 'These come from the phone. They are the reason why the screen could be fast.',
        },
      },
      questions: [
        {
          ask: 'Someone opens the app in the kitchen, without internet. They want to read a saved recipe. What happens?',
          right: 2,
          options: [
            ['They see their recipes, but no offers', 'That would be the good version. This one never gets to `<Home>`.'],
            ['They see the logo for a moment, then the recipes', '`offers` changes only when the call works. Without internet it stays `null`.'],
            ['They see the logo and nothing else', 'The recipe is on the phone, two lines away. But the app waits for offers that never come.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 1,
          options: [
            ['Wait at most 10 seconds, then show Home', 'Better than forever. But 10 seconds of logo is still far too long.'],
            ['Remove that line, and let Home show the offers when they arrive', 'Keep a place for them on the screen, so nothing jumps. The recipes are there at once.'],
            ['Load the offers with `lazy`', '`lazy` is for code. Offers are data, and the line would still wait for them.'],
          ],
        },
      ],
      takeaway: 'when something stands before the first screen, ask: **“must everyone wait for this, even without internet?”** Almost always the answer is no.',
    },
  ],
  recap: {
    points: [
      'A cold start: the phone starts the app, loads the bundle, runs your files, draws, and then gets data.',
      'Everything at the top of an imported file runs before the first screen.',
      '`lazy` and `import()` make a screen’s file wait until it is opened. The download stays the same size.',
      'Move extra work behind the first draw with `requestIdleCallback`.',
      'Measure a release build, on a slow real phone, from a cold start.',
    ],
    explain: {
      ask: 'A teammate asks: “Our app takes four seconds to open. Where do we start?” What do you say?',
      answer:
        'First measure a release build on a cheap phone, after closing the app completely. Then list everything that happens before the first screen. For each thing, ask if this person needs it right now. Screens they haven’t opened can load later. Analytics can start after the first draw. And if we have saved data, we show that first and get the new data in the background.',
    },
    sources: [
      { title: 'React Native docs: Optimizing JavaScript loading', url: 'https://reactnative.dev/docs/optimizing-javascript-loading' },
      { title: 'React Native docs: Performance', url: 'https://reactnative.dev/docs/performance' },
      { title: 'React Native docs: requestIdleCallback', url: 'https://reactnative.dev/docs/global-requestIdleCallback' },
      { title: 'React docs: lazy', url: 'https://react.dev/reference/react/lazy' },
      { title: 'Android docs: App startup time', url: 'https://developer.android.com/topic/performance/vitals/launch-time' },
      { title: 'Apple docs: Reducing your app’s launch time', url: 'https://developer.apple.com/documentation/xcode/reducing-your-app-s-launch-time' },
    ],
    versions: '`InteractionManager` was removed in React Native 0.87. Use `requestIdleCallback`. Checked with React Native 0.89 and React 19.3.',
  },
};
