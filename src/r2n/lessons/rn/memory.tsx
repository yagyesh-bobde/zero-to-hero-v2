import { useState } from 'react';
import { Badge, Btn, cn, Item, Phone, Row, Side, Sides, useTimeouts } from '../../kit';
import { choice, codeStep, toggle, type Lesson, type WatchProps } from '../../types';

/* ---------- Watch: screens that never really close ---------- */

const BASE_MB = 60;
const SCREEN_MB = 25;
const FULL_MB = 260;

function ChatApp({ name, inChat, beeps }: { name: string; inChat: boolean; beeps: number | null }) {
  return (
    <div className="grid min-w-0 content-start gap-2 text-center">
      <span>
        <Badge tone={name === 'Leaky' ? 'bad' : 'good'}>{name}</Badge>
      </span>
      <Phone label={`${name} chat app`} height={196} title={inChat ? 'Ana' : 'Chats'}>
        {inChat ? (
          <div className="grid gap-1.5 text-left text-[13px]">
            <span className="w-fit rounded-xl bg-muted px-2.5 py-1.5">Tea at 4?</span>
            <span className="ml-auto w-fit rounded-xl bg-info-bg px-2.5 py-1.5 text-info">Yes!</span>
          </div>
        ) : (
          <div className="grid gap-2 text-left">
            <Item title="Ana" sub={beeps === null ? 'Yes!' : 'New message'} />
            <span className={cn('min-h-10 text-center text-xs', beeps ? 'text-bad' : 'text-soft')}>{beeps === null ? '' : beeps === 0 ? 'No sound. The chat is closed.' : beeps === 1 ? 'Beep! But the chat is closed.' : `${beeps} beeps at once!`}</span>
          </div>
        )}
      </Phone>
    </div>
  );
}

function Alive({ name, screens }: { name: string; screens: number }) {
  const mb = BASE_MB + screens * SCREEN_MB;
  return (
    <div className="grid min-w-0 gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{name}</span>
        <span className="font-mono text-[13px] text-soft tabular-nums">{mb} MB</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-muted">
        <div className={cn('h-full rounded-full transition-[width] duration-500', screens > 1 ? 'bg-bad' : 'bg-good')} style={{ width: `${Math.min(100, (mb / FULL_MB) * 100)}%` }} />
      </div>
      <div className="flex min-h-14 flex-wrap content-start gap-1">
        {screens === 0 && <span className="text-[13px] text-soft">No chat screen in memory</span>}
        {Array.from({ length: Math.min(screens, 7) }, (_, i) => (
          <Badge key={i} tone="bad">
            Chat {i + 1}
          </Badge>
        ))}
        {screens > 7 && <Badge tone="bad">and {screens - 7} more</Badge>}
      </div>
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [visits, setVisits] = useState(0);
  const [inChat, setInChat] = useState(false);
  const [message, setMessage] = useState(false);
  const { after } = useTimeouts();

  const visit = () => {
    setInChat(true);
    setMessage(false);
    setVisits(visits + 1);
    after(900, () => setInChat(false));
  };
  const send = () => {
    setMessage(false);
    after(150, () => {
      setMessage(true);
      if (visits >= 3) done();
    });
  };
  return (
    <Sides>
      <Side label="What a person sees and hears">
        <div className="grid grid-cols-2 gap-2">
          <ChatApp name="Leaky" inChat={inChat} beeps={message ? visits : null} />
          <ChatApp name="Clean" inChat={inChat} beeps={message ? 0 : null} />
        </div>
        <Row className="justify-center">
          <Btn variant="primary" disabled={inChat} onClick={visit}>
            Open and close the chat
          </Btn>
          <Btn disabled={inChat} onClick={send}>
            A message arrives
          </Btn>
        </Row>
      </Side>
      <Side label="What is still in memory">
        <Alive name="Leaky app" screens={visits} />
        <Alive name="Clean app" screens={inChat ? 1 : 0} />
        <p className="text-sm text-soft">You opened the chat {visits === 1 ? '1 time' : `${visits} times`}.</p>
      </Side>
    </Sides>
  );
}

const CLOSE = 'The screen closes';
const OTHER = 'Another match';

/* ---------- lesson ---------- */

export const lesson: Lesson = {
  id: 'memory',
  goal: 'spot code that keeps things alive after a screen is gone, prove it with a snapshot, and clean it up.',
  words: [
    ['Memory leak', 'Something the app doesn’t need any more, but still holds on to. It adds up.'],
    ['Listener', 'A function that you give to someone else, so they can call it when something happens.'],
    ['Garbage collector', 'The part of the engine that throws away what nobody can reach any more. It works by itself.'],
    ['Cleanup', 'The function an effect returns. React calls it when the screen closes.'],
    ['Cache', 'A place where you keep things so that you don’t have to load them again.'],
    ['Heap snapshot', 'A list of everything your JS holds in memory at one moment.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The screens that never left',
      intro: 'Two chat apps look the same. Press **Open and close the chat** three times and watch the memory. Then press **A message arrives**. The chat is closed, so it should be quiet.',
      View: Watch,
      takeaway: 'In the leaky app, each closed chat left a **listener** behind. A listener keeps its whole screen in memory, and it still reacts. People notice it as double sounds, a slow app, and in the end an app that closes by itself.',
      simulated: 'This is a model. The megabytes are examples, and a real screen often needs less. The pattern is real: it only goes up.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'This hook shows a live football score. It starts two things: a **listener** for the score and a **timer** for the minutes. Watch who switches them off. Then try it without the cleanup.',
      file: 'useLiveScore.js',
      lang: 'js',
      code: `
export function useLiveScore(matchId) {
  const [score, setScore] = useState('0 : 0');
  const [minute, setMinute] = useState(0);

  useEffect(() => {
    const live = scores.listen(matchId, setScore);
    const clock = setInterval(() => {
      setMinute((old) => old + 1);
    }, 60000);

    return () => {
      live.remove();
      clearInterval(clock);
    };
  }, [matchId]);

  return { score, minute };
}`,
      controls: { then: choice('What happens next', [CLOSE, OTHER]), clean: toggle('The effect has its cleanup', true) },
      frames: ({ then, clean }) => {
        const start = [
          { at: 'scores.listen', say: 'The screen opened, and the effect runs. We give `setScore` to the live service. From now on, **the service holds our function**.', vars: { listeners: '1', timers: '0', screen: 'open' } },
          { at: 'const clock = setInterval', say: 'Now a timer. The phone holds this function, and calls it every minute until someone says stop.', vars: { listeners: '1', timers: '1', screen: 'open' } },
        ];
        if (clean) {
          return [
            ...start,
            { at: 'return () => {', say: 'We hand React a cleanup function. It doesn’t run yet. React keeps it for later.', vars: { listeners: '1', timers: '1', screen: 'open' } },
            then === CLOSE
              ? { at: 'live.remove()', say: 'The screen closes, so React calls the cleanup. First we take our function back from the service.', vars: { listeners: '0', timers: '1', screen: 'closing' } }
              : { at: 'live.remove()', say: 'Someone picks another match, so `matchId` changes. React cleans up the **old** match first.', vars: { listeners: '0', timers: '1', screen: 'open' } },
            { at: 'clearInterval(clock)', say: 'Then the timer stops.', vars: { listeners: '0', timers: '0', screen: then === CLOSE ? 'closing' : 'open' } },
            then === CLOSE
              ? { at: 'export function useLiveScore', say: 'Nobody holds our functions now, so nobody holds the screen. The **garbage collector** can throw it away. That happens by itself.', vars: { listeners: '0', timers: '0', screen: 'free to go' } }
              : { at: '[matchId]', say: 'Now the effect runs again for the new match. One listener and one timer, as it should be.', vars: { listeners: '1', timers: '1', screen: 'open' } },
          ];
        }
        return [
          ...start,
          { at: 'return () => {', say: 'Imagine that these four lines are missing. The effect has started two things, and nobody knows how to stop them.', vars: { listeners: '1', timers: '1', screen: 'open' } },
          then === CLOSE
            ? { at: 'scores.listen', say: 'The screen closes. But the service still holds `setScore`. And `setScore` belongs to our screen, so **the whole screen stays** in memory.', vars: { listeners: '1 left over', timers: '1 left over', screen: 'closed, but in memory' } }
            : { at: '[matchId]', say: 'Someone picks another match. The effect runs again and starts two new things. The old two are still there.', vars: { listeners: '1 old, 1 new', timers: '1 old, 1 new', screen: 'open' } },
          then === CLOSE
            ? { at: 'setMinute((old)', say: 'Every minute, the timer still calls into a screen that nobody sees. Open the screen ten times and you have ten of them.', vars: { listeners: '1 left over', timers: '1 left over', screen: 'closed, but in memory' } }
            : { at: 'const [score, setScore]', say: 'Both matches write into the same `score`. People see it jump between two games. That is often how you **notice** a leak.', vars: { listeners: '1 old, 1 new', timers: '1 old, 1 new', screen: 'open' } },
        ];
      },
      more: {
        title: 'How do I find a leak in a real app?',
        body: 'Open React Native DevTools and go to **Memory**. Take a heap snapshot. Open and close one screen five times. Take another one and choose **Comparison**. If there are five new copies of the same thing, you found it. Before each snapshot, the garbage collector runs, so what is left is really held by someone. DevTools shows only JS. For images and native code, use the memory tools in Android Studio and Xcode.',
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'A recipe app keeps every recipe it has loaded, so that going back is quick. Someone browses for an hour. What happens to the memory?',
          code: `const cache = new Map();

export async function getRecipe(id) {
  if (!cache.has(id)) cache.set(id, await load(id));
  return cache.get(id);
}`,
          lang: 'js',
          right: 2,
          options: [
            ['The garbage collector empties the `Map` when it gets big', 'It only throws away what nobody can reach. `cache` is always reachable, with everything in it.'],
            ['It stays the same, because each recipe is loaded only once', 'Once each, yes. But a thousand recipes are still a thousand recipes.'],
            ['It grows with every recipe, until the app is closed', 'No single line is wrong. The cache only has no **limit**. That is a leak too.'],
          ],
        },
        {
          ask: 'A photo file has 2 MB. It is 4000 by 3000 dots. The app opens it at full size, to show it as a small round avatar. About how much memory does it need?',
          right: 1,
          options: [
            ['2 MB, like the file', 'The file is packed. To draw it, the phone has to unpack every dot.'],
            ['48 MB', '4000 × 3000 dots, with 4 bytes each. The size on the **screen** doesn’t matter if nobody makes the picture smaller first.'],
            ['Almost nothing, because the avatar is small', 'Only if it was made smaller **before** it was opened. Ask your server for a small version.'],
          ],
        },
        {
          ask: 'You think that the profile screen leaks. What is a good test?',
          right: 0,
          options: [
            ['Snapshot, open and close it five times, snapshot again, compare', 'If five copies are left, you have proof. One visit is not enough: some things are kept on purpose, but only once.'],
            ['Open it one time and look at the megabytes', 'Every screen needs memory while it is open. A leak is what **stays** after it closed.'],
            ['Wait for people to report crashes', 'They will only say “it closes sometimes”. A leak shows up late, and far away from its cause.'],
          ],
        },
        {
          ask: 'A weather screen starts `setInterval(loadWeather, 10000)` in an effect, without a cleanup. Someone opens and closes it 3 times, and is now on another screen. How many timers are running?',
          right: 1,
          options: [
            ['0, because the screen is closed', 'React removes the screen. It doesn’t know about your timer.'],
            ['3', 'Each visit started one, and nobody stopped them. That is also data and battery, for nothing.'],
            ['1, because it is the same timer', 'Every call to `setInterval` makes a new one.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A travel app keeps photos so that it doesn’t load them again. This time the cache has a **limit**: at most 3 photos. When there are more, the oldest one must go. A `Map` remembers the order in which things were put in.',
      file: 'photoCache.js',
      lang: 'js',
      code: `
const MAX = 3;
const cache = new Map();

export function remember(id, photo) {
  cache.[[put]](id, photo);

  if (cache.[[count]] > MAX) {
    const oldest = cache.keys().next().value;
    cache.[[drop]](oldest);
  }
}

export function recall(id) {
  return cache.get(id);
}`,
      gaps: {
        put: {
          answer: 'set',
          hint: 'The opposite of `get`.',
          say: (v) => (v === 'add' ? '`add` is for a `Set`. A `Map` has a key and a value, and uses another word.' : v === 'push' ? 'That is for lists.' : undefined),
        },
        count: {
          answer: 'size',
          hint: 'How many things are in the `Map`? It is not the same word as for a list.',
          say: (v) => (v === 'length' ? 'Lists have `length`. On a `Map` it is `undefined`, so nothing would ever be removed.' : v === 'size()' ? 'Without the brackets. It is a value, not a function.' : undefined),
        },
        drop: {
          answer: 'delete',
          hint: 'Which method takes **one** key out?',
          say: (v) => (v === 'clear' ? 'That throws away everything, also the photo you put in a moment ago.' : v === 'remove' ? 'A good guess. The `Map` uses another word for it.' : undefined),
        },
      },
      wrong: { put: 'set', count: 'length', drop: 'delete' },
      run: {
        env: 'web',
        preview: `
const TOWNS = ['Rome', 'Oslo', 'Lima', 'Cairo', 'Kyoto', 'Paris', 'Quito', 'Delhi'];
function Preview() {
  const [seen, setSeen] = React.useState(0);
  const next = () => { remember(TOWNS[seen % TOWNS.length], 'photo'); setSeen(seen + 1); };
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <button onClick={next}>Look at the next photo</button>
      <p>Photos seen: {seen}</p>
      <p>In memory: {cache.size === 0 ? 'none' : [...cache.keys()].join(', ')}</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'Remembers a photo',
            run: async (t) => {
              await t.call('remember', 'rome', 'photo of Rome');
              const photo = await t.call('recall', 'rome');
              t.expect(photo === 'photo of Rome', `We put in a photo of Rome and got back ${JSON.stringify(photo) ?? 'nothing'}.`);
            },
          },
          {
            name: 'The oldest photo goes first',
            run: async (t) => {
              for (const id of ['rome', 'oslo', 'lima', 'cairo']) await t.call('remember', id, `photo of ${id}`);
              const rome = await t.call('recall', 'rome');
              const oslo = await t.call('recall', 'oslo');
              const cairo = await t.call('recall', 'cairo');
              t.expect(!rome, 'We put in 4 photos, and Rome was the first. It should be gone, but it is still there.');
              t.expect(oslo && cairo, 'Oslo and Cairo should still be there. Too many photos were removed.');
            },
          },
          {
            name: 'Never holds more than 3',
            run: async (t) => {
              for (let i = 1; i <= 50; i += 1) await t.call('remember', `town ${i}`, 'photo');
              let held = 0;
              for (let i = 1; i <= 50; i += 1) if (await t.call('recall', `town ${i}`)) held += 1;
              t.expect(held === 3, `After 50 photos, ${held} are in memory. It should be 3.`);
            },
          },
        ],
      },
      passed: 'After 50 photos there are still only 3 in memory. Every cache needs an answer to the question “when does something leave?”.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write `Recorder()` for a voice recorder. It shows **0 seconds** and counts up every second: **1 seconds**, **2 seconds** and so on. It counts only while the app is on the screen. Use `AppState.addEventListener(\'change\', fn)`: `fn` gets `\'active\'`, `\'inactive\'` or `\'background\'`. When someone comes back, it goes on from the same number. When the recorder closes, **nothing** may be left: no timer and no listener.',
      file: 'Recorder.jsx',
      starter: `import { useEffect, useState } from 'react';
import { AppState, Text, View } from 'react-native';

export default function Recorder() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    setInterval(() => setSeconds((old) => old + 1), 1000);
  }, []);

  return (
    <View style={{ padding: 24, paddingTop: 72 }}>
      <Text style={{ fontSize: 24 }}>{seconds} seconds</Text>
    </View>
  );
}
`,
      answer: `import { useEffect, useState } from 'react';
import { AppState, Text, View } from 'react-native';

export default function Recorder() {
  const [seconds, setSeconds] = useState(0);
  const [active, setActive] = useState(true);

  useEffect(() => {
    const listener = AppState.addEventListener('change', (next) => {
      setActive(next === 'active');
    });
    return () => listener.remove();
  }, []);

  useEffect(() => {
    if (!active) return;
    const clock = setInterval(() => {
      setSeconds((old) => old + 1);
    }, 1000);
    return () => clearInterval(clock);
  }, [active]);

  return (
    <View style={{ padding: 24, paddingTop: 72 }}>
      <Text style={{ fontSize: 24 }}>{seconds} seconds</Text>
    </View>
  );
}
`,
      alts: [
        `import * as React from 'react';
import { AppState, Text } from 'react-native';

const Recorder = () => {
  const [count, setCount] = React.useState(0);
  React.useEffect(() => {
    let clock = null;
    const stop = () => {
      clearInterval(clock);
      clock = null;
    };
    const start = () => {
      stop();
      clock = setInterval(() => setCount((c) => c + 1), 1000);
    };
    start();
    const sub = AppState.addEventListener('change', (state) => (state === 'active' ? start() : stop()));
    return () => {
      stop();
      sub.remove();
    };
  }, []);
  return <Text>{\`\${count} seconds\`}</Text>;
};
export default Recorder;`,
        `import { useEffect, useState } from 'react';
import { Text, useAppState } from 'react-native';
export default function Recorder() {
  const state = useAppState();
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (state !== 'active') return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [state]);
  return <Text>{seconds} seconds</Text>;
}`,
      ],
      wrong: [
        `import { useEffect, useState } from 'react';
import { AppState, Text } from 'react-native';
export default function Recorder() {
  const [seconds, setSeconds] = useState(0);
  const [active, setActive] = useState(true);
  useEffect(() => {
    AppState.addEventListener('change', (next) => setActive(next === 'active'));
  }, []);
  useEffect(() => {
    if (!active) return;
    const clock = setInterval(() => setSeconds((old) => old + 1), 1000);
    return () => clearInterval(clock);
  }, [active]);
  return <Text>{seconds} seconds</Text>;
}`,
        `import { useEffect, useState } from 'react';
import { AppState, Text } from 'react-native';
export default function Recorder() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    let clock = setInterval(() => setSeconds((old) => old + 1), 1000);
    const listener = AppState.addEventListener('change', (next) => {
      if (next === 'background') clearInterval(clock);
      if (next === 'active') clock = setInterval(() => setSeconds((old) => old + 1), 1000);
    });
    return () => { clearInterval(clock); listener.remove(); };
  }, []);
  return <Text>{seconds} seconds</Text>;
}`,
        `import { useEffect, useState } from 'react';
import { Text } from 'react-native';
export default function Recorder() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const clock = setInterval(() => setSeconds((old) => old + 1), 1000);
    return () => clearInterval(clock);
  }, []);
  return <Text>{seconds} seconds</Text>;
}`,
      ],
      hints: [
        'Make it two small effects: one that listens to the app, and one that counts. Put `active` in a state between them.',
        '`AppState.addEventListener` gives you an object. Keep it, and return `() => listener.remove()`.',
        'The counting effect: if not `active`, do nothing. Otherwise start the interval and return `() => clearInterval(clock)`. It depends on `[active]`.',
      ],
      run: {
        env: 'rn',
        preview: `
import { Pressable, Text, View } from 'react-native';
function Preview() {
  const [open, setOpen] = React.useState(true);
  const [away, setAway] = React.useState(false);
  const [left, setLeft] = React.useState(0);
  React.useEffect(() => {
    const id = setInterval(() => setLeft(phone.listenerCount()), 200);
    return () => clearInterval(id);
  }, []);
  const button = { backgroundColor: '#e4e4e7', borderRadius: 8, padding: 11 };
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>{open && typeof Recorder === 'function' ? <Recorder /> : null}</View>
      <View style={{ padding: 16, gap: 8 }}>
        <Text style={{ color: '#52525b', fontSize: 13 }}>Listeners on the phone: {left}</Text>
        <Pressable accessibilityRole="button" style={button} onPress={() => { phone.setAppState(away ? 'active' : 'background'); setAway(!away); }}><Text>{away ? 'Come back to the app' : 'Leave the app'}</Text></Pressable>
        <Pressable accessibilityRole="button" style={button} onPress={() => setOpen(!open)}><Text>{open ? 'Close the recorder' : 'Open the recorder'}</Text></Pressable>
      </View>
    </View>
  );
}`,
        checks: [
          {
            name: 'Counts the seconds',
            run: async (t) => {
              await t.render();
              const first = await t.text();
              t.expect(first.includes('0 seconds'), `At the start the screen should say “0 seconds”. It says “${first}”.`);
              await t.advance(3000);
              const text = await t.text();
              t.expect(text.includes('3 seconds'), `After 3 seconds the screen says “${text}”.`);
            },
          },
          {
            name: 'Waits while the app is in the background',
            run: async (t) => {
              await t.render();
              await t.advance(3000);
              await t.eval("phone.setAppState('background')");
              await t.advance(5000);
              const away = await t.text();
              t.expect(away.includes('3 seconds'), `It had 3 seconds. Then the app was in the background for 5 seconds. Now it says “${away}”. It should still be 3.`);
              await t.eval("phone.setAppState('active')");
              await t.advance(2000);
              const back = await t.text();
              t.expect(back.includes('5 seconds'), `The app came back, and 2 more seconds went by. It says “${back}”. It should say “5 seconds”.`);
            },
          },
          {
            name: 'Never runs two timers',
            run: async (t) => {
              await t.render();
              await t.eval("phone.setAppState('inactive')");
              await t.eval("phone.setAppState('active')");
              await t.advance(4000);
              const text = await t.text();
              t.expect(text.includes('4 seconds'), `Someone looked at a notification: \`inactive\`, then \`active\`. 4 seconds later it says “${text}”. If it counts too fast, two timers are running.`);
            },
          },
          {
            name: 'Leaves nothing behind',
            run: async (t) => {
              await t.render();
              await t.advance(1000);
              await t.unmount();
              const timers = await t.timers();
              t.expect(timers === 0, `The recorder is closed, but ${timers} timer is still running. Use \`clearInterval\` in the cleanup.`);
              const listeners = await t.eval('phone.listenerCount()');
              t.expect(listeners === 0, `The recorder is closed, but ${listeners} listener is still there. Call \`remove()\` in the cleanup.`);
            },
          },
        ],
      },
      passed: 'No timer and no listener left. You can open this screen a thousand times.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Fix: the GPS stays on after leaving the map', body: 'The effect had no cleanup, so the GPS was never stopped. I **added the missing cleanup**. This closes the battery bug.' },
      file: 'useMyPlace.js',
      lang: 'js',
      diff: `
  export function useMyPlace() {
    const [place, setPlace] = useState(null);

    useEffect(() => {
      const watch = Gps.watch(setPlace);
-     // TODO: stop the GPS when the screen closes
+     return () => watch.stop;
    }, []);

    return place;
  }`,
      bug: {
        line: 'return () => watch.stop;',
        why: 'The brackets are missing. The cleanup only **looks at** `stop`. It never calls it, so the GPS stays on.',
        miss: 'That line is fine. Look at the cleanup, one character at a time. What does it really do?',
        missAt: {
          'Gps.watch(setPlace)': 'This starts the GPS, and it keeps the result in `watch`. That is right. Who stops it?',
          '}, []);': 'The empty list is right: start one time, and clean up one time.',
        },
      },
      questions: [
        {
          ask: 'Someone opens and closes the map 4 times, and then puts the phone in their pocket with the app open. What happens?',
          right: 2,
          options: [
            ['The GPS is off, because the PR added a cleanup', 'React calls the cleanup, that is true. But the cleanup does nothing.'],
            ['React shows an error about a wrong cleanup', 'The effect returned a function, so React is happy. No error, no warning.'],
            ['Four GPS watches run at the same time', 'The battery gets empty, and the four closed screens stay in memory. The bug is the same as before the PR.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 0,
          options: [
            ['`return () => watch.stop();`', 'Two characters. Now the cleanup really calls the function.'],
            ['`return watch.stop();`', 'This stops the GPS **at once**, when the screen opens. And React doesn’t get a cleanup function.'],
            ['Put `watch` into the list: `}, [watch]);`', '`watch` doesn’t exist outside of the effect. And the cleanup would still do nothing.'],
          ],
        },
      ],
      takeaway: 'when a PR adds a cleanup, ask: **“did anyone open and close the screen, and check that it is really off?”** A cleanup that looks right is not proof.',
    },
  ],
  recap: {
    points: [
      'What you start in an effect, you stop in its cleanup: listeners, timers, GPS, live connections.',
      'A listener that is left behind keeps its **whole screen** in memory.',
      'A cache needs a limit.',
      'A picture needs memory for every dot, not for its file size. Load it in the size you show.',
      'To prove a leak: snapshot, open and close five times, snapshot, compare.',
    ],
    explain: {
      ask: 'A teammate says: “JavaScript has a garbage collector, so we can’t have leaks.” What do you say?',
      answer:
        'The garbage collector only removes things that nobody can reach. If a screen gives a function to a timer or a live connection and never takes it back, that timer still reaches the screen. So the screen stays, even if nobody sees it. We have to stop what we start, in the cleanup of the effect. And we can check it: open and close the screen five times and compare two memory snapshots.',
    },
    sources: [
      { title: 'React docs: useEffect and its cleanup', url: 'https://react.dev/reference/react/useEffect' },
      { title: 'React Native docs: AppState', url: 'https://reactnative.dev/docs/appstate' },
      { title: 'React Native docs: DevTools, Memory', url: 'https://reactnative.dev/docs/react-native-devtools' },
      { title: 'Chrome docs: Heap snapshots', url: 'https://developer.chrome.com/docs/devtools/memory-problems/heap-snapshots' },
      { title: 'Android docs: Loading large pictures', url: 'https://developer.android.com/topic/performance/graphics/load-bitmap' },
      { title: 'Apple docs: Reducing your app’s memory use', url: 'https://developer.apple.com/documentation/xcode/reducing-your-app-s-memory-use' },
    ],
    versions: 'Checked with React Native 0.89. It also has a new hook, `useAppState()`, which adds and removes the listener for you. Older versions need `AppState.addEventListener`.',
  },
};
