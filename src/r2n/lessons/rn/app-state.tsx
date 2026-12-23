import { useState } from 'react';
import { Btn, Choice, Item, Log, Note, Phone, Rich, type LogLine } from '../../kit';
import { code } from '../../engine/driver';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- watch ---------- */

type Os = 'iPhone' | 'Android';
const START = 40;

function Watch({ done }: WatchProps) {
  const [os, setOs] = useState<Os>('iPhone');
  const [place, setPlace] = useState<'app' | 'home' | 'drawer'>('app');
  const [trips, setTrips] = useState(0);
  const [lines, setLines] = useState<LogLine[]>([]);
  const [looked, setLooked] = useState(false);
  const ios = os === 'iPhone';
  const log = (...next: LogLine[]) => setLines((old) => [...old, ...next]);

  const home = () => {
    if (place === 'home') {
      setPlace('app');
      setTrips(trips + 1);
      log({ text: 'active', tone: 'good' });
      if (looked) done();
      return;
    }
    setPlace('home');
    log(...(ios ? ['inactive', 'background'] : ['background']));
  };
  const drawer = () => {
    if (place === 'drawer') {
      setPlace('app');
      setLooked(true);
      if (ios) log({ text: 'active', tone: 'good' });
      if (trips > 0) done();
      return;
    }
    setPlace('drawer');
    if (ios) log('inactive');
  };
  const restart = (next: Os) => {
    setOs(next);
    setPlace('app');
    setTrips(0);
    setLines([]);
  };

  const story =
    place === 'home'
      ? 'The app is out of sight. The system stops its timers, and may close it completely.'
      : place === 'drawer'
        ? ios
          ? 'On an iPhone the app is now `inactive`. You can still see it, but your fingers can’t reach it.'
          : 'On Android the app state **doesn’t change**. The app only gets a small `blur` event.'
        : trips > 0
          ? `${trips * 15} minutes really passed. The first row counted seconds, and it stood still. The second row looked at the clock.`
          : 'Your parking ticket is good for 40 minutes. Both rows agree.';
  return (
    <div className="mx-auto grid w-full max-w-[620px] gap-4 sm:grid-cols-2 sm:items-start">
      <Phone
        title="Parking ticket"
        os={ios ? 'ios' : 'android'}
        height={232}
        overlay={
          place === 'app' ? undefined : (
            <div className="grid w-full gap-1 self-start rounded-2xl border bg-card p-3 text-center text-[13px] text-foreground">
              <strong>{place === 'home' ? 'Home screen' : 'Notifications'}</strong>
              <span className="text-soft">{place === 'home' ? '15 minutes pass…' : 'No new messages'}</span>
            </div>
          )
        }
      >
        <Item title={`${START} min left`} sub="counts every second" tone={trips > 0 ? 'bad' : undefined} />
        <Item title={`${Math.max(0, START - trips * 15)} min left`} sub="looks at the clock" tone={trips > 0 ? 'good' : undefined} />
      </Phone>
      <div className="grid gap-3">
        <Btn variant="primary" onClick={home} disabled={place === 'drawer' || trips > 1}>
          {place === 'home' ? 'Come back 15 minutes later' : 'Go to the home screen'}
        </Btn>
        <Btn onClick={drawer} disabled={place === 'home'}>
          {place === 'drawer' ? 'Close the notifications' : 'Pull down the notifications'}
        </Btn>
        <Log label="New app state" lines={lines} height={104} empty="No change yet. It is active." />
        <Choice label="Which phone?" options={['iPhone', 'Android'] as const} value={os} onChange={restart} />
      </div>
      <div className="min-h-[92px] sm:col-span-2">
        <Note live>
          <Rich>{story}</Rich>
        </Note>
      </div>
    </div>
  );
}

/* ---------- stand-ins ---------- */

// Like on a phone: a timer doesn't fire while the app is in the background.
const SLEEPY_TIMERS = `
import * as RN from 'react-native';
function setInterval(fn, ms) {
  const timer = {};
  const loop = () => {
    timer.id = setTimeout(() => {
      if (RN.AppState.currentState !== 'background') fn();
      loop();
    }, ms);
  };
  loop();
  return timer;
}
function clearInterval(timer) { if (timer) clearTimeout(timer.id); }
`;

const INBOX = `
import * as RN from 'react-native';
const inbox = { calls: 0, messages: ['Dinner at 7?'] };
async function load() {
  inbox.calls += 1;
  return [...inbox.messages];
}
`;

export const lesson: Lesson = {
  id: 'app-state',
  goal: 'keep a screen right when people leave your app and come back later.',
  words: [
    ['App state', 'Where your app is right now: in front, half covered, or out of sight.'],
    ['active', 'The app is in front, and people can use it.'],
    ['background', 'The app is out of sight. People are on the home screen or in another app.'],
    ['inactive', 'iPhone only: a short in-between state, for example while the notifications cover the app.'],
    ['Listener', 'A function that the system calls when something happens. You must remove it when you are done.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Fifteen minutes on the home screen',
      intro: 'Leave the app with **Go to the home screen**, and come back. Then **pull down the notifications** and close them. Try the other phone too.',
      View: Watch,
      takeaway: 'Timers stop when your app is out of sight. The clock doesn’t. So never count time yourself: **look at the clock**, and look again when the app is `active`.',
      simulated: 'This is a model. How soon a real phone stops or closes an app depends on the system.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A live score. It loads again when you **come back**, and it shows “Paused” when the app isn’t in front. Change the phone and what the person does.',
      file: 'Score.jsx',
      lang: 'jsx',
      code: `
import { useEffect, useState } from 'react';
import { AppState, Text, useAppState } from 'react-native';

export default function Score({ load }) {
  const [score, setScore] = useState('…');
  const appState = useAppState();

  useEffect(() => {
    const refresh = async () => setScore(await load());
    refresh();

    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') refresh();
    });
    return () => sub.remove();
  }, [load]);

  return <Text>{appState === 'active' ? score : 'Paused'}</Text>;
}`,
      controls: {
        os: choice('Phone', ['iPhone', 'Android']),
        event: choice('The person…', ['Leaves and returns', 'Opens the notifications', 'Closes this screen']),
      },
      frames: ({ os, event }) => {
        const ios = os === 'iPhone';
        const start = [
          { at: 'const appState = useAppState();', say: 'This hook gives us the state **now**, and draws the component again when it changes. It is new in React Native 0.89.', vars: { appState: 'active', screen: '…' } },
          { at: '    refresh();', say: 'The screen opens, so we load the score once.', vars: { appState: 'active', screen: '2 : 1' } },
          { at: "AppState.addEventListener('change'", say: 'We ask the system: “Call this function when the state changes.” We keep the answer in `sub`.', vars: { appState: 'active', screen: '2 : 1', listeners: '1 more' } },
        ];
        const pause = "return <Text>{appState === 'active'";
        if (event === 'Closes this screen')
          return [
            ...start,
            { at: 'return () => sub.remove();', say: 'The screen goes away. We remove our listener. Without this line it would stay, and load scores for a screen that nobody sees.', vars: { listeners: 'back to before' } },
          ];
        if (event === 'Opens the notifications')
          return ios
            ? [
                ...start,
                { at: pause, say: 'The notifications cover the app. On an iPhone the state is now `inactive`, so we show “Paused”.', vars: { appState: 'inactive', screen: 'Paused' } },
                { at: "if (next === 'active') refresh();", say: 'The notifications close, and the state is `active` again. We load the score, even after such a short look.', vars: { appState: 'active', screen: '2 : 2' } },
              ]
            : [
                ...start,
                { at: pause, say: 'The notifications cover the app, but on Android the state **stays** `active`. Nothing changes here. If you need this moment, listen to the `blur` event.', vars: { appState: 'active', screen: '2 : 1' } },
              ];
        return [
          ...start,
          {
            at: pause,
            say: ios ? 'The person goes to the home screen. An iPhone says `inactive` first, and `background` right after.' : 'The person goes to the home screen. Android says `background`. It never says `inactive`.',
            vars: { appState: ios ? 'inactive, then background' : 'background', screen: 'Paused' },
          },
          { at: "if (next === 'active') refresh();", say: 'The person comes back. The state is `active`, so we ask for the newest score.', vars: { appState: 'active', screen: '3 : 2' } },
          { at: pause, say: 'We draw the new score. It is right at the moment they look at it.', vars: { appState: 'active', screen: '3 : 2' } },
        ];
      },
      more: {
        title: 'Hook or listener?',
        body: 'Use `useAppState()` when the state changes what you **draw**. Use a listener when something should **happen** at that moment, like loading or saving. Before 0.89 there was only the listener. If loading costs a lot, remember when you loaded last, and skip it after a short look at the notifications.',
        code: `let loadedAt = 0;

function refreshIfOld() {
  const age = Date.now() - loadedAt;
  if (age < 30_000) return;
  loadedAt = Date.now();
  refresh();
}`,
      },
      simulated: 'The lines are shown in the order they would run. In the next steps your own code really runs.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'A person on **Android** goes to the home screen. What does this print?',
          code: `
AppState.addEventListener('change', (next) => {
  console.log(next);
});`,
          lang: 'js',
          right: 1,
          options: [
            ['`inactive`, then `background`', 'That is what an iPhone does. Android has no `inactive`.'],
            ['background', 'Right. So never wait for `inactive` to save something: on Android it doesn’t come.'],
            ['Nothing, the app is closed', 'The app isn’t closed yet. It still gets told that it is out of sight.'],
          ],
        },
        {
          ask: 'A stopwatch adds 1 every second with `setInterval`. It shows 60. You use another app for five minutes, then come back. What does it show?',
          right: 0,
          options: [
            ['A bit more than 60', 'The timer stood still. Five minutes are missing. Save the **start time**, and subtract it from the clock.'],
            ['360', 'Only if the timer kept running. Phones stop it to save the battery.'],
            ['0', 'Only if the system closed the app while you were away. That can happen too!'],
          ],
        },
        {
          ask: 'A pasta app must ring after 9 minutes, also when you are in another app. What should it use?',
          right: 2,
          options: [
            ['`setTimeout` with 9 minutes', 'The timer stops when the app is out of sight. The pasta gets very soft.'],
            ['A listener for `active`', 'That runs when the person comes **back**. It can’t call them back.'],
            ['A notification that the system shows later', 'The system keeps the time for you. It works even when your app is asleep.'],
          ],
        },
        {
          ask: 'Your Android app opens the photo picker, a screen that belongs to the system. What is the state of your app?',
          right: 0,
          options: [
            ['background', 'Another screen took over, so your app counts as out of sight. Don’t sign people out just because you see `background`.'],
            ['active', 'It feels like your app, but the picker is a different Activity. Yours is paused.'],
            ['inactive', 'Android never says `inactive`.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'An egg timer. `endsAt` is the time on the clock when the egg is ready. It must be right **every second**, and **right away** when you come back.',
      file: 'EggTimer.jsx',
      lang: 'jsx',
      code: `
import { useEffect, useState } from 'react';
import { AppState, Text } from 'react-native';

export default function EggTimer({ endsAt }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const tick = () => setNow([[clock]]);
    const timer = setInterval(tick, 1000);
    const sub = AppState.addEventListener('change', (next) => {
      if (next === [[when]]) tick();
    });
    return () => {
      clearInterval(timer);
      [[clean]];
    };
  }, []);

  const left = Math.max(0, Math.round(([[time]]) / 1000));
  return <Text>{left === 0 ? 'Ready!' : left + ' seconds left'}</Text>;
}`,
      gaps: {
        clock: {
          answer: 'Date.now()',
          alts: ['new Date().getTime()', '() => Date.now()'],
          hint: 'Don’t count. Ask the clock what time it is.',
          say: (v) => (/\+\s*1000/.test(v) ? 'That counts seconds. While the app is away, nobody counts.' : v === 'Date.now' ? 'React would call this function for you, but be clear: call it yourself with `()`.' : undefined),
        },
        when: {
          answer: "'active'",
          alts: ['"active"'],
          hint: 'Which state means that the person can see your app again? It is a text.',
          say: (v) => (v === 'active' ? 'Right word. It is a text, so put quotes around it.' : /background|inactive/.test(v) ? 'That is when the person leaves. We want the moment they come back.' : undefined),
        },
        clean: {
          answer: 'sub.remove()',
          hint: 'The listener is in `sub`. It has a function to take it away.',
          say: (v) => (v === 'sub.remove' ? 'That only names the function. Add `()` to call it.' : /removeEventListener/.test(v) ? 'That was the old way, and it is gone. Ask `sub` itself.' : undefined),
        },
        time: {
          answer: 'endsAt - now',
          hint: 'How much time is between now and the end?',
          say: (v) => (v === 'now - endsAt' ? 'The other way around. The end is the bigger number.' : undefined),
        },
      },
      wrong: { clock: '(old) => old + 1000', when: "'background'", clean: 'sub.remove()', time: 'endsAt - now' },
      run: {
        env: 'rn',
        support: SLEEPY_TIMERS,
        preview: `
import * as RN from 'react-native';
function Empty() { return null; }
function Preview() {
  const [endsAt] = React.useState(() => Date.now() + 180000);
  const [away, setAway] = React.useState(false);
  const leave = () => {
    setAway(true);
    phone.setAppState('background');
    setTimeout(() => { phone.setAppState('active'); setAway(false); }, 5000);
  };
  return (
    <RN.View style={{ flex: 1, backgroundColor: '#f4f4f5', paddingTop: 56, paddingHorizontal: 14, paddingBottom: 24 }}>
      <RN.Text style={{ fontSize: 22, fontWeight: '700', marginBottom: 10 }}>Egg timer</RN.Text>
      <RN.View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 18, alignItems: 'center' }}>
        {typeof EggTimer === 'function' ? <EggTimer endsAt={endsAt} /> : null}
      </RN.View>
      <RN.View style={{ flex: 1 }} />
      <RN.Pressable accessibilityRole="button" onPress={leave} style={{ backgroundColor: '#18181b', borderRadius: 12, padding: 14, alignItems: 'center' }}>
        <RN.Text style={{ color: '#fff', fontWeight: '600' }}>Leave the app for 5 seconds</RN.Text>
      </RN.Pressable>
      {away && (
        <RN.View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#3f3f46', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <RN.Text style={{ color: '#fff', fontSize: 20, fontWeight: '700' }}>Home screen</RN.Text>
          <RN.Text style={{ color: '#e4e4e7' }}>The timer of the app is stopped</RN.Text>
        </RN.View>
      )}
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'It counts down while you look',
            run: async (t) => {
              await t.render('default', { endsAt: code('Date.now() + 180000') });
              t.expect((await t.text()) === '180 seconds left', `The egg needs 180 more seconds. The screen says “${(await t.text()) || 'nothing at all'}”.`);
              await t.advance(10000);
              t.expect((await t.text()) === '170 seconds left', `10 seconds passed, so 170 are left. The screen says “${await t.text()}”.`);
            },
          },
          {
            name: 'It is right the moment you come back',
            run: async (t) => {
              await t.render('default', { endsAt: code('Date.now() + 180000') });
              await t.eval("(phone.setAppState('background'), 0)");
              await t.advance(60000);
              await t.eval("(phone.setAppState('active'), 0)");
              const text = await t.text();
              t.expect(text === '120 seconds left', `You were away for 60 seconds, so 120 are left. The screen says “${text}”.`);
            },
          },
          {
            name: 'It says “Ready!” if the egg finished while you were away',
            run: async (t) => {
              await t.render('default', { endsAt: code('Date.now() + 180000') });
              await t.eval("(phone.setAppState('background'), 0)");
              await t.advance(300000);
              await t.eval("(phone.setAppState('active'), 0)");
              const text = await t.text();
              t.expect(text === 'Ready!', `You were away for five minutes. The screen says “${text}”.`);
            },
          },
          {
            name: 'It cleans up when the screen closes',
            run: async (t) => {
              const before = Number(await t.eval('phone.listenerCount()'));
              await t.render('default', { endsAt: code('Date.now() + 180000') });
              await t.render('Empty');
              const after = Number(await t.eval('phone.listenerCount()'));
              t.expect(after === before, 'The screen is closed, but its listener is still there. Remove it.');
            },
          },
        ],
      },
      passed: 'It looks at the clock instead of counting. Press “Leave the app for 5 seconds” and watch the number jump.',
      simulated: 'A browser tab can’t really go to the background here. We stop `setInterval` while the app state is `background`, like a phone does.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write `Messages`. It gets a function `load` that gives back a list of texts, after a short wait. Load when the screen **opens**, and again **every time** the app becomes `active`. Show each message in its own `Text`. Remove your listener when the screen closes.',
      file: 'Messages.jsx',
      starter: `import { useEffect, useState } from 'react';
import { AppState, Text, View } from 'react-native';

export default function Messages({ load }) {
  const [messages, setMessages] = useState([]);

  // 1. load now
  // 2. load again when the app becomes active
  // 3. clean up

  return (
    <View>
      {messages.map((text) => <Text key={text}>{text}</Text>)}
    </View>
  );
}
`,
      answer: `import { useEffect, useState } from 'react';
import { AppState, Text, View } from 'react-native';

export default function Messages({ load }) {
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    const refresh = async () => setMessages(await load());
    refresh();

    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') refresh();
    });
    return () => sub.remove();
  }, [load]);

  return (
    <View>
      {messages.map((text) => <Text key={text}>{text}</Text>)}
    </View>
  );
}
`,
      alts: [
        `import { useEffect, useState } from 'react';
import { Text, useAppState } from 'react-native';

export default function Messages({ load }) {
  const [messages, setMessages] = useState([]);
  const appState = useAppState();
  useEffect(() => {
    if (appState !== 'active') return;
    let gone = false;
    load().then((list) => { if (!gone) setMessages(list); });
    return () => { gone = true; };
  }, [appState, load]);
  return <>{messages.map((text, i) => <Text key={i}>{text}</Text>)}</>;
}`,
      ],
      wrong: [
        `import { useEffect, useState } from 'react';
import { AppState, Text, View } from 'react-native';
export default function Messages({ load }) {
  const [messages, setMessages] = useState([]);
  useEffect(() => {
    const refresh = async () => setMessages(await load());
    refresh();
    AppState.addEventListener('change', (next) => { if (next === 'active') refresh(); });
  }, [load]);
  return <View>{messages.map((text) => <Text key={text}>{text}</Text>)}</View>;
}`,
        `import { useEffect, useState } from 'react';
import { AppState, Text, View } from 'react-native';
export default function Messages({ load }) {
  const [messages, setMessages] = useState([]);
  useEffect(() => {
    const refresh = async () => setMessages(await load());
    refresh();
    const sub = AppState.addEventListener('change', () => refresh());
    return () => sub.remove();
  }, [load]);
  return <View>{messages.map((text) => <Text key={text}>{text}</Text>)}</View>;
}`,
      ],
      hints: [
        'Everything goes in one `useEffect(() => { … }, [load])`.',
        'Make a small function inside it: `const refresh = async () => setMessages(await load());`. Call it once right there.',
        '`const sub = AppState.addEventListener("change", (next) => { if (next === "active") refresh(); });`',
        'The last line of the effect: `return () => sub.remove();`',
      ],
      run: {
        env: 'rn',
        support: INBOX,
        preview: `
import * as RN from 'react-native';
function Empty() { return null; }
const NEW = ['I have the tickets', 'Bring a warm coat', 'See you there!'];
function Preview() {
  const [away, setAway] = React.useState(false);
  const leave = () => { setAway(true); phone.setAppState('background'); };
  const back = () => {
    const next = NEW[inbox.messages.length - 1];
    if (next) inbox.messages.push(next);
    setAway(false);
    phone.setAppState('active');
  };
  return (
    <RN.View style={{ flex: 1, backgroundColor: '#f4f4f5', paddingTop: 56, paddingHorizontal: 14, paddingBottom: 24 }}>
      <RN.Text style={{ fontSize: 22, fontWeight: '700', marginBottom: 10 }}>Messages</RN.Text>
      <RN.View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 14, minHeight: 110 }}>
        {typeof Messages === 'function' ? <Messages load={load} /> : null}
      </RN.View>
      <RN.View style={{ flex: 1 }} />
      <RN.Pressable accessibilityRole="button" onPress={leave} style={{ backgroundColor: '#18181b', borderRadius: 12, padding: 14, alignItems: 'center' }}>
        <RN.Text style={{ color: '#fff', fontWeight: '600' }}>Go to the home screen</RN.Text>
      </RN.Pressable>
      {away && (
        <RN.View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#3f3f46', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
          <RN.Text style={{ color: '#fff', fontSize: 20, fontWeight: '700' }}>Home screen</RN.Text>
          <RN.Pressable accessibilityRole="button" onPress={back} style={{ backgroundColor: '#fff', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 18 }}>
            <RN.Text style={{ fontWeight: '600' }}>Come back an hour later</RN.Text>
          </RN.Pressable>
        </RN.View>
      )}
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'The messages load when the screen opens',
            run: async (t) => {
              await t.render('default', { load: code('load') });
              await t.advance(50);
              const text = await t.text();
              t.expect(text.includes('Dinner at 7?'), `There is one message, “Dinner at 7?”. The screen says “${text || 'nothing at all'}”.`);
            },
          },
          {
            name: 'New messages are there when you come back',
            run: async (t) => {
              await t.render('default', { load: code('load') });
              await t.advance(50);
              await t.eval("(phone.setAppState('background'), inbox.messages.push('I have the tickets'))");
              await t.eval("(phone.setAppState('active'), 0)");
              await t.advance(50);
              t.expect((await t.text()).includes('I have the tickets'), 'A message came while you were away. You are back, and it isn’t on the screen.');
              await t.eval("(phone.setAppState('background'), inbox.messages.push('Bring a warm coat'))");
              await t.eval("(phone.setAppState('active'), 0)");
              await t.advance(50);
              t.expect((await t.text()).includes('Bring a warm coat'), 'It worked the first time, but not the second time you came back.');
            },
          },
          {
            name: 'It doesn’t load while the person leaves',
            run: async (t) => {
              await t.render('default', { load: code('load') });
              await t.advance(50);
              const before = Number(await t.eval('inbox.calls'));
              t.expect(before > 0, 'Nothing was loaded yet.');
              await t.eval("(phone.setAppState('inactive'), 0)");
              await t.eval("(phone.setAppState('background'), 0)");
              await t.advance(50);
              t.expect(Number(await t.eval('inbox.calls')) === before, 'The person left the app, and it loaded again. Nobody is looking. Only load when the new state is `active`.');
            },
          },
          {
            name: 'Nothing is left behind when the screen closes',
            run: async (t) => {
              const before = Number(await t.eval('phone.listenerCount()'));
              await t.render('default', { load: code('load') });
              await t.advance(50);
              t.expect(Number(await t.eval('phone.listenerCount()')) > before, 'The screen doesn’t listen for the app state yet.');
              await t.render('Empty');
              t.expect(Number(await t.eval('phone.listenerCount()')) === before, 'The screen is closed, but its listener is still there. It would load messages for nobody.');
            },
          },
        ],
      },
      passed: 'Fresh when it opens, fresh when you come back, and quiet when it is closed.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Refresh the queue at the bakery', body: 'People complained about old waiting numbers. The screen now loads the number again **when the app comes back**. Tested: go home, come back, the number is new.' },
      file: 'WaitingNumber.jsx',
      lang: 'jsx',
      diff: `
  export function WaitingNumber({ shopId }) {
    const [number, setNumber] = useState(null);

    useEffect(() => {
      const refresh = async () => setNumber(await getNumber(shopId));
      refresh();
+     AppState.addEventListener('change', (next) => {
+       if (next === 'active') refresh();
+     });
    }, [shopId]);

    return <Text>{number ?? '…'}</Text>;
  }`,
      bug: {
        line: "AppState.addEventListener('change'",
        why: 'The listener is added but **never removed**. Every time this screen opens, or `shopId` changes, one more stays behind. They all keep loading.',
        miss: 'That line does its job. Ask yourself what is still there after the screen is closed.',
        missAt: {
          "if (next === 'active') refresh();": 'This is the right moment to load. Look at who removes this function again.',
          '}, [shopId]);': 'The effect runs again for a new shop, and that is right. What does the old run leave behind?',
          '    refresh();': 'Loading when the screen opens is fine. That line was there before.',
        },
      },
      questions: [
        {
          ask: 'A person opened the screens of five shops, one after the other, and closed them. Now they go home and come back. How many extra calls does the app make for closed screens?',
          right: 2,
          options: [
            ['None', 'Closing a screen doesn’t remove a listener by itself.'],
            ['One', 'Only if all five shared one listener. Each screen added its own.'],
            ['Five', 'One for each closed screen, each time they come back. It gets worse the longer the app is used.'],
          ],
        },
        {
          ask: 'What is the smallest good fix?',
          right: 1,
          options: [
            ['Change `[shopId]` to `[]`', 'Then a new shop would show the old number, and the listener still stays.'],
            ['Keep the result in `sub`, and end the effect with `return () => sub.remove()`', 'React calls this when the screen closes and before the effect runs again. So there is never more than one.'],
            ['Call `AppState.removeEventListener`', 'It was removed from React Native years ago. Today you call `remove()` on what `addEventListener` gave you.'],
          ],
        },
      ],
      takeaway: 'for every `addEventListener`, look for its `remove()`.',
    },
  ],
  recap: {
    points: [
      'iPhone: `active`, `inactive`, `background`. Android: only `active` and `background`.',
      'Timers stop when the app is away. Save a point in time and compare it with the clock.',
      'Load again when the state becomes `active`. That is when someone looks.',
      '`useAppState()` for what you draw. A listener for what should happen. Always `remove()` it.',
      'Must something happen while the app is away? Use a notification from the system.',
    ],
    explain: {
      ask: 'A tester says: “I started a 10 minute timer, answered a call, and it was four minutes late.” What happened?',
      answer:
        'During the call our app was in the background, and the phone stopped our timer to save battery. We counted seconds ourselves, so those four minutes were never counted. We should save the time when the timer ends, and always calculate “end minus now” from the clock. We also look at the clock again when the app becomes active. And to ring on time while the app is away, we ask the system to show a notification.',
    },
    sources: [
      { title: 'React Native docs: AppState', url: 'https://reactnative.dev/docs/appstate' },
      { title: 'React Native docs: Timers', url: 'https://reactnative.dev/docs/timers' },
      { title: 'React Native 0.89 release post', url: 'https://reactnative.dev/blog/2026/12/09/react-native-0.89' },
    ],
    versions: 'Checked in the docs and source code of React Native 0.89. `useAppState()` is new in 0.89. In older versions, use `AppState.addEventListener` and your own state.',
  },
};
