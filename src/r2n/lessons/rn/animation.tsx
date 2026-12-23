import { useEffect, useRef, useState, type RefObject } from 'react';
import { Badge, Btn, Lanes, Note, Rich, useTimeouts, type Block } from '../../kit';
import { code } from '../../engine/driver';
import { codeStep, toggle, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

/* ---------- watch ---------- */

const ROUND = 2400;

function Track({ name, ball, state }: { name: string; ball: RefObject<HTMLSpanElement | null>; state: 'free' | 'busy' }) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between gap-2 text-sm font-medium">
        <span>{name}</span>
        <Badge tone={state === 'busy' ? 'bad' : 'good'}>{state}</Badge>
      </div>
      <div className="relative h-12 overflow-hidden rounded-xl border bg-muted/50 px-2">
        <div className="relative h-full w-[calc(100%-32px)]">
          <span ref={ball} className={`absolute top-2 size-8 rounded-full ${state === 'busy' ? 'bg-bad' : 'bg-foreground'}`} style={{ left: '0%' }} />
        </div>
      </div>
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const jsBall = useRef<HTMLSpanElement>(null);
  const uiBall = useRef<HTMLSpanElement>(null);
  const stuck = useRef(false);
  const [busy, setBusy] = useState(false);
  const [blocks, setBlocks] = useState(0);
  const [taps, setTaps] = useState(0);
  const [waiting, setWaiting] = useState(0);
  const { after } = useTimeouts();

  useEffect(() => {
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      if (calm && !stuck.current) return;
      const part = (performance.now() % ROUND) / ROUND;
      const left = `${(part < 0.5 ? part * 2 : 2 - part * 2) * 100}%`;
      if (uiBall.current) uiBall.current.style.left = left;
      if (jsBall.current && !stuck.current) jsBall.current.style.left = left;
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  const block = () => {
    stuck.current = true;
    setBusy(true);
    setWaiting(0);
    after(1400, () => {
      stuck.current = false;
      setBusy(false);
      setBlocks((n) => n + 1);
      setWaiting((late) => {
        setTaps((n) => n + late);
        return 0;
      });
      done();
    });
  };
  const tap = () => (busy ? setWaiting((n) => n + 1) : setTaps((n) => n + 1));

  const story = busy
    ? 'The JS thread is working on a big list. It can’t move its ball, and it can’t answer your taps.'
    : blocks > 0
      ? 'The upper ball stood still, then **jumped**. The lower ball never noticed. Taps that came in between were answered late.'
      : 'Both balls look the same, as long as the JS thread has nothing else to do.';
  return (
    <div className="mx-auto grid w-full max-w-[520px] gap-4">
      <Track name="Moved by the JS thread" ball={jsBall} state={busy ? 'busy' : 'free'} />
      <Track name="Moved by the UI thread" ball={uiBall} state="free" />
      <Btn variant="primary" size="lg" onClick={block} disabled={busy}>
        {busy ? 'Working…' : 'Give the JS thread a lot of work'}
      </Btn>
      <Btn onClick={tap}>Tapped {taps} times</Btn>
      <div className="min-h-[92px]">
        <Note live>
          <Rich>{story}</Rich>
        </Note>
      </div>
    </div>
  );
}

/* ---------- code picture ---------- */

const SPAN = 400;
function Threads({ values, index }: CodeViewProps<{ busy: boolean }>) {
  const js: Block[] = [{ at: 0, len: 60, text: 'plan', tone: 'info' }];
  if (values.busy) js.push({ at: 90, len: 260, text: 'big list', tone: 'bad' });
  const ui: Block[] = Array.from({ length: 8 }, (_, i) => ({ at: 80 + i * 34, len: 28, text: String(i + 1), tone: 'good' }));
  const now = [0, 20, 60, 90, SPAN][index] ?? SPAN;
  return (
    <div className="grid gap-3">
      <Lanes
        label="Who works when"
        span={SPAN}
        now={now}
        lanes={[
          { name: 'JS thread', blocks: js },
          { name: 'UI thread, one block for each picture', blocks: ui },
        ]}
      />
    </div>
  );
}

/* ---------- stand-ins ---------- */

// A tiny stand-in for react-native-reanimated: shared values, animated styles, withTiming and withSpring.
const REANIMATED = `
import * as RN from 'react-native';
const knob = { seen: [] };
const reading = { now: null };
function makeShared(initial) {
  const watchers = new Set();
  let value = initial;
  let timer;
  const put = (next) => { value = next; [...watchers].forEach((draw) => draw()); };
  const shared = {
    watchers,
    get() { reading.now?.add(shared); return value; },
    set(next) {
      clearTimeout(timer);
      const goal = typeof next === 'function' ? next(value) : next;
      if (goal === null || typeof goal !== 'object') return put(goal);
      const from = value;
      let step = 0;
      const move = () => {
        step += 1;
        const part = step / 16;
        put(step === 16 ? goal.to : from + (goal.to - from) * (1 - (1 - part) ** 3));
        if (step < 16) timer = setTimeout(move, 16);
      };
      timer = setTimeout(move, 16);
    },
  };
  Object.defineProperty(shared, 'value', { get: () => shared.get(), set: (next) => shared.set(next) });
  return shared;
}
function AnimatedView({ style, ...rest }) {
  const [, draw] = React.useReducer((n) => n + 1, 0);
  const used = new Set();
  reading.now = used;
  const flat = RN.StyleSheet.flatten([style].flat(9).filter(Boolean).map((part) => (part.worklet ? part.worklet() : part)));
  reading.now = null;
  React.useEffect(() => {
    knob.seen.push(flat.transform?.[0]?.translateX);
    used.forEach((shared) => shared.watchers.add(draw));
    return () => used.forEach((shared) => shared.watchers.delete(draw));
  });
  return <RN.View {...rest} style={flat} />;
}
defineModule('react-native-reanimated', {
  __esModule: true,
  default: { View: AnimatedView },
  useSharedValue: (initial) => React.useState(() => makeShared(initial))[0],
  useAnimatedStyle: (worklet) => ({ worklet }),
  withTiming: (to) => ({ to }),
  withSpring: (to) => ({ to }),
});
const styles = RN.StyleSheet.create({
  track: { width: 96, height: 52, borderRadius: 26, padding: 4, backgroundColor: '#d4d4d8' },
  on: { backgroundColor: '#eab308' },
  knob: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff' },
});
`;

// The real Animated from react-native-web. We only write down what was asked for.
const ANIMATED = `
import * as RN from 'react-native';
const moves = [];
const note = (kind) => (value, config) => {
  moves.push({ kind, to: config.toValue, ms: config.duration, native: config.useNativeDriver });
  return RN.Animated[kind](value, { ...config, useNativeDriver: false });
};
defineModule('react-native', { ...RN, Animated: { ...RN.Animated, timing: note('timing'), spring: note('spring') } });
// How well can you see the word? 0 is not at all, 1 is fully.
function seen(word) {
  let node = [...document.querySelectorAll('*')].filter((one) => one.textContent === word && one.children.length === 0 && !/SCRIPT|STYLE/.test(one.tagName)).pop();
  if (!node) return 0;
  let clear = 1;
  for (; node instanceof Element; node = node.parentElement) {
    const { opacity } = getComputedStyle(node);
    if (opacity !== '') clear *= Number(opacity);
  }
  return clear;
}
`;

export const lesson: Lesson = {
  id: 'animation',
  goal: 'build animations that stay smooth, even when your JavaScript is busy.',
  words: [
    ['JS thread', 'The worker that runs your React code, your state updates and your tap handlers.'],
    ['UI thread', 'The worker that draws the screen. It is also called the main thread.'],
    ['Frame', 'One picture. A screen shows 60 or even 120 of them every second.'],
    ['Native driver', 'It lets the UI thread do all the steps of an `Animated` animation.'],
    ['Shared value', 'A value in Reanimated that both threads can use. Changing it doesn’t draw your component again.'],
    ['Worklet', 'A small JavaScript function that can run on the UI thread.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Two balls, one busy thread',
      intro: 'Two balls move from side to side. Press the big button to keep the **JS thread** busy. While it works, look at both balls, and try to tap the small button.',
      View: Watch,
      takeaway: 'An animation made of many small JS steps stops when JS is busy. An animation that runs on the **UI thread** doesn’t need JS any more once it has started.',
      simulated: 'This is a model. Your browser isn’t really blocked, and a real phone has more going on than two balls.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A panel slides up from the bottom, with the `Animated` that comes with React Native. The important word is **`useNativeDriver`**. Make the JS thread busy and run it again.',
      file: 'SizePanel.jsx',
      lang: 'jsx',
      code: `
import { useEffect } from 'react';
import { Animated, Text, useAnimatedValue } from 'react-native';

export default function SizePanel({ open }) {
  const y = useAnimatedValue(300);

  useEffect(() => {
    Animated.timing(y, {
      toValue: open ? 0 : 300,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [open, y]);

  return (
    <Animated.View style={{ transform: [{ translateY: y }] }}>
      <Text>Choose a size</Text>
    </Animated.View>
  );
}`,
      controls: { busy: toggle('The JS thread gets busy') },
      frames: ({ busy }) => [
        { at: 'useAnimatedValue(300)', say: '`y` is a special value, not state. When it changes, React does **not** draw this component again. 300 means: 300 points too low, so out of sight.', vars: { y: '300', draws: '1' } },
        { at: 'toValue: open ? 0 : 300', say: '`open` became `true`. We make a plan: go to 0 in 250 milliseconds.', vars: { y: '300', draws: '2' } },
        { at: 'useNativeDriver: true', say: 'This line gives the **whole plan** to the UI thread. With `false`, JS would work out every single step.', vars: { y: '300', draws: '2' } },
        { at: '}).start();', say: busy ? 'The animation starts. Right after that, JS begins to build a big list, and it has no time for anything else.' : 'The animation starts. JS has nothing left to do for it.', vars: { y: 'moving', draws: '2' } },
        {
          at: 'transform: [{ translateY: y }]',
          say: busy
            ? 'The UI thread still draws every step on time. The panel is smooth, even though JS is stuck. A **tap** on the panel would have to wait.'
            : 'The UI thread moves the panel up, picture by picture. The component was never drawn again for it.',
          vars: { y: '0', draws: '2' },
        },
      ],
      View: Threads,
      more: {
        title: 'The same panel with Reanimated',
        body: 'Reanimated is a library for bigger jobs: animations that follow a finger, or that depend on each other. The function in `useAnimatedStyle` is a **worklet**, so it runs on the UI thread. To call your normal JS from a worklet, use `scheduleOnRN(fn, value)` from `react-native-worklets`.',
        code: `const y = useSharedValue(300);

const slide = useAnimatedStyle(() => ({
  transform: [{ translateY: y.get() }],
}));

useEffect(() => {
  y.set(withTiming(open ? 0 : 300, { duration: 250 }));
}, [open, y]);

return <Animated.View style={slide}>…</Animated.View>;`,
      },
      simulated: 'The timeline is a drawing with round numbers, not a measurement.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'This moves a progress bar with state. At the same time, the app reads a big file in JavaScript for one second. What do you see?',
          code: `
const [width, setWidth] = useState(0);

useEffect(() => {
  const timer = setInterval(() => setWidth((w) => w + 2), 16);
  return () => clearInterval(timer);
}, []);`,
          lang: 'js',
          right: 2,
          options: [
            ['The bar moves smoothly', 'Each step needs the JS thread. It is reading the file, so nobody takes the step.'],
            ['The bar moves, but slower', 'It isn’t slow. For that second there are no steps at all.'],
            ['The bar stands still for a second', 'Timers, state and drawing in React all need the JS thread. While it is busy, nothing moves.'],
          ],
        },
        {
          ask: 'You use React Native 0.89. You animate the **height** of a box with `Animated` and `useNativeDriver: true`. What happens?',
          right: 0,
          options: [
            ['It works', 'Since 0.89 the native driver can also animate sizes, margins and gaps. Many older posts still say that it can’t.'],
            ['An error: height is not supported', 'That was true for a long time. The new Shared Animation Backend changed it.'],
            ['It works, but on the JS thread', '`true` means that the UI thread does it. It never switches back in silence.'],
          ],
        },
        {
          ask: 'With Reanimated, in a normal tap handler. What does this print?',
          code: `
// x is 0
x.set(100);
console.log(x.get());`,
          lang: 'js',
          right: 1,
          options: [
            ['`100`', 'It looks like a normal variable, but the new value first has to reach the UI thread.'],
            ['`0`', 'The change arrives a moment later. If you need the number right now, keep it in your own variable.'],
            ['`undefined`', 'There is always a value. It is just still the old one.'],
          ],
        },
        {
          ask: 'A box slides smoothly on the UI thread. JS is busy for one second. The person taps the box in that second. When does `onPress` run?',
          right: 1,
          options: [
            ['Right away, because the box is on the UI thread', 'The **movement** is on the UI thread. Your `onPress` is normal JavaScript.'],
            ['After JS has finished its work', 'Smooth isn’t the same as quick to answer. Long work in JS still hurts, so make it shorter.'],
            ['Never, the tap is lost', 'The tap waits in line. It is late, but it comes.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A light switch with **Reanimated**. The white knob must **glide** to the other side: `0` is left, `44` is right.',
      file: 'LightSwitch.jsx',
      lang: 'jsx',
      code: `
import { useState } from 'react';
import { Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle, useSharedValue, withTiming,
} from 'react-native-reanimated';

export default function LightSwitch() {
  const [on, setOn] = useState(false);
  const x = [[make]];
  const glide = useAnimatedStyle(() => ({
    transform: [{ translateX: [[read]] }],
  }));

  function flip() {
    setOn(!on);
    x.set([[go]]);
  }

  return (
    <Pressable
      accessibilityLabel="Light"
      onPress={flip}
      style={[styles.track, on && styles.on]}
    >
      <Animated.View style={[styles.knob, [[use]]]} />
    </Pressable>
  );
}`,
      gaps: {
        make: {
          answer: 'useSharedValue(0)',
          hint: 'You need a value that both threads can use. The knob starts on the left.',
          say: (v) => (/useState/.test(v) ? 'State would draw the component again for every step. Use a shared value.' : v === 'useSharedValue()' ? 'Good. Now say where the knob starts.' : undefined),
        },
        read: {
          answer: 'x.get()',
          alts: ['x.value'],
          hint: '`x` is a box with a number in it. Ask the box for its number.',
          say: (v) => (v === 'x' ? '`x` is the box. You need the number inside it.' : v === 'x.get' ? 'Almost. Call it with `()`.' : undefined),
        },
        go: {
          answer: 'withTiming(on ? 0 : 44)',
          alts: ['withTiming(!on ? 44 : 0)'],
          hint: '`withTiming(…)` makes it glide. Inside: if the light is on now, go to 0, else go to 44.',
          say: (v) => (/^on \? 0 : 44$/.test(v) ? 'The knob gets to the right place, but it **jumps**. Wrap it in `withTiming`.' : /on \? 44 : 0/.test(v) && !/!on/.test(v) ? 'Here `on` is still the **old** value. If it was on, the knob must go to 0.' : undefined),
        },
        use: {
          answer: 'glide',
          hint: 'The view has a fixed style. Add the one that moves.',
          say: (v) => (v === 'x' ? 'A style is needed here, not the number.' : undefined),
        },
      },
      wrong: { make: 'useSharedValue(0)', read: 'x.get()', go: 'on ? 0 : 44', use: 'glide' },
      run: {
        env: 'rn',
        support: REANIMATED,
        preview: `
import * as RN from 'react-native';
function Preview() {
  return (
    <RN.View style={{ flex: 1, backgroundColor: '#f4f4f5', paddingTop: 56, paddingHorizontal: 14 }}>
      <RN.Text style={{ fontSize: 22, fontWeight: '700', marginBottom: 10 }}>Porch</RN.Text>
      <RN.View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <RN.Text style={{ fontSize: 17, fontWeight: '600' }}>Front door</RN.Text>
        {typeof LightSwitch === 'function' ? <LightSwitch /> : null}
      </RN.View>
      <RN.Text style={{ color: '#71717a', marginTop: 12 }}>Tap the switch.</RN.Text>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'The knob starts on the left',
            run: async (t) => {
              await t.render();
              const x = await t.eval('knob.seen.at(-1)');
              t.expect(x === 0, `The knob should start at 0. It is at ${JSON.stringify(x) ?? 'no place at all'}. Does the view use your moving style?`);
            },
          },
          {
            name: 'A tap moves it to the right',
            run: async (t) => {
              await t.render();
              await t.click('Light');
              await t.advance(1000);
              const x = await t.eval('knob.seen.at(-1)');
              t.expect(x === 44, `After one tap the knob should be at 44. It is at ${JSON.stringify(x) ?? 'no place at all'}.`);
            },
          },
          {
            name: 'It glides, it doesn’t jump',
            run: async (t) => {
              await t.render();
              await t.click('Light');
              await t.advance(1000);
              const between = Number(await t.eval('knob.seen.filter((x) => x > 0 && x < 44).length'));
              t.expect(between > 3, 'The knob went from 0 to 44 in one jump. There was no picture in between.');
            },
          },
          {
            name: 'A second tap moves it back',
            run: async (t) => {
              await t.render();
              await t.click('Light');
              await t.advance(1000);
              await t.click('Light');
              await t.advance(1000);
              const x = await t.eval('knob.seen.at(-1)');
              t.expect(x === 0, `After two taps the knob should be back at 0. It is at ${JSON.stringify(x) ?? 'no place at all'}.`);
            },
          },
        ],
      },
      passed: 'The knob glides, and `LightSwitch` itself is drawn only once per tap.',
      simulated: 'This is a small stand-in for Reanimated. In a browser everything runs on one thread. On a phone, the glide runs on the UI thread.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write `SavedToast`. It gets `visible`, and shows the word **Saved** in an `Animated.View`. At first it can’t be seen. When `visible` becomes `true`, its `opacity` goes to `1` in **200 milliseconds**. When it becomes `false`, it goes back to `0`. Let the **native driver** do the work.',
      file: 'SavedToast.jsx',
      starter: `import { useEffect } from 'react';
import { Animated, Text, useAnimatedValue } from 'react-native';

export default function SavedToast({ visible }) {
  // 1. make an animated value that starts at 0
  // 2. when visible changes, animate it to 1 or 0
  // 3. use it as the opacity

  return (
    <Animated.View>
      <Text>Saved</Text>
    </Animated.View>
  );
}
`,
      answer: `import { useEffect } from 'react';
import { Animated, Text, useAnimatedValue } from 'react-native';

export default function SavedToast({ visible }) {
  const opacity = useAnimatedValue(0);

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: visible ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [visible, opacity]);

  return (
    <Animated.View style={{ opacity }}>
      <Text>Saved</Text>
    </Animated.View>
  );
}
`,
      alts: [
        `import { useEffect, useRef } from 'react';
import { Animated, Text } from 'react-native';

const fade = (value, toValue) =>
  Animated.timing(value, { toValue, duration: 200, useNativeDriver: true });

export default function SavedToast({ visible }) {
  const shown = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) return;
    fade(shown, 1).start();
    return () => fade(shown, 0).start();
  }, [visible]);
  const y = shown.interpolate({ inputRange: [0, 1], outputRange: [20, 0] });
  return (
    <Animated.View style={[{ padding: 4 }, { opacity: shown, transform: [{ translateY: y }] }]}>
      <Text>Saved</Text>
    </Animated.View>
  );
}`,
      ],
      wrong: [
        `import { useEffect } from 'react';
import { Animated, Text, useAnimatedValue } from 'react-native';
export default function SavedToast({ visible }) {
  const opacity = useAnimatedValue(0);
  useEffect(() => {
    Animated.timing(opacity, { toValue: visible ? 1 : 0, duration: 200, useNativeDriver: false }).start();
  }, [visible]);
  return <Animated.View style={{ opacity }}><Text>Saved</Text></Animated.View>;
}`,
        `import { useEffect } from 'react';
import { Animated, Text, useAnimatedValue } from 'react-native';
export default function SavedToast({ visible }) {
  const opacity = useAnimatedValue(0);
  useEffect(() => {
    Animated.timing(opacity, { toValue: visible ? 1 : 0, duration: 200, useNativeDriver: true });
  }, [visible]);
  return <Animated.View style={{ opacity }}><Text>Saved</Text></Animated.View>;
}`,
        `import { useEffect } from 'react';
import { Animated, Text, useAnimatedValue } from 'react-native';
export default function SavedToast({ visible }) {
  const opacity = useAnimatedValue(0);
  useEffect(() => {
    if (visible) Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    else Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: false }).start();
  }, [visible]);
  return <Animated.View style={{ opacity }}><Text>Saved</Text></Animated.View>;
}`,
        `import { Animated, Text } from 'react-native';
export default function SavedToast({ visible }) {
  return <Animated.View style={{ opacity: visible ? 1 : 0 }}><Text>Saved</Text></Animated.View>;
}`,
      ],
      hints: [
        'The value: `const opacity = useAnimatedValue(0);`. The style: `<Animated.View style={{ opacity }}>`.',
        'Start the animation in `useEffect(() => { … }, [visible, opacity])`.',
        '`Animated.timing(opacity, { toValue: visible ? 1 : 0, duration: 200, useNativeDriver: true })`',
        '`Animated.timing(…)` only makes the plan. Add `.start()` at the end.',
      ],
      run: {
        env: 'rn',
        support: ANIMATED,
        preview: `
import * as RN from 'react-native';
function Preview() {
  const [visible, setVisible] = React.useState(false);
  return (
    <RN.View style={{ flex: 1, backgroundColor: '#f4f4f5', paddingTop: 56, paddingHorizontal: 14, paddingBottom: 24 }}>
      <RN.Text style={{ fontSize: 22, fontWeight: '700', marginBottom: 10 }}>My recipe</RN.Text>
      <RN.View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 14, gap: 4 }}>
        <RN.Text style={{ fontWeight: '600' }}>Lemon cake</RN.Text>
        <RN.Text style={{ color: '#71717a' }}>4 eggs, 2 lemons, 200 g sugar</RN.Text>
      </RN.View>
      <RN.View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        {typeof SavedToast === 'function' ? <SavedToast visible={visible} /> : null}
      </RN.View>
      <RN.Pressable accessibilityRole="button" onPress={() => setVisible(!visible)} style={{ backgroundColor: '#18181b', borderRadius: 12, padding: 14, alignItems: 'center' }}>
        <RN.Text style={{ color: '#fff', fontWeight: '600' }}>{visible ? 'Hide the message' : 'Save'}</RN.Text>
      </RN.Pressable>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'You can’t see it at first',
            run: async (t) => {
              await t.render('default', { visible: false });
              await t.sleep(50);
              const clear = Number(await t.eval("seen('Saved')"));
              t.expect(clear < 0.05, '`visible` is `false`, but the word “Saved” is on the screen.');
            },
          },
          {
            name: 'It appears when visible becomes true',
            run: async (t) => {
              await t.render('default', { visible: false });
              await t.render('default', { visible: true });
              await t.sleep(380);
              const clear = Number(await t.eval("seen('Saved')"));
              t.expect(clear > 0.95, `\`visible\` is \`true\` for a while now, but the opacity is ${clear.toFixed(1)}. Did you call \`.start()\`?`);
            },
          },
          {
            name: 'It goes away when visible becomes false',
            run: async (t) => {
              await t.render('default', { visible: true });
              await t.sleep(380);
              t.expect(Number(await t.eval("seen('Saved')")) > 0.95, 'It never appeared, so it can’t go away yet.');
              await t.render('default', { visible: false });
              await t.sleep(380);
              const clear = Number(await t.eval("seen('Saved')"));
              t.expect(clear < 0.05, `\`visible\` is \`false\` again, but the opacity is still ${clear.toFixed(1)}.`);
            },
          },
          {
            name: 'The native driver does it, in 200 milliseconds',
            run: async (t) => {
              await t.render('default', { visible: false });
              await t.render('default', { visible: true });
              const move = (await t.eval('moves.filter((one) => one.to === 1).at(-1) ?? null')) as { ms?: number; native?: boolean } | null;
              t.expect(move, 'No animation goes to 1. Use `Animated.timing`, so it fades in.');
              t.expect(move?.native === true, 'The native driver is off, so JS works out every step. Set `useNativeDriver: true`.');
              t.expect(move?.ms === 200, `The animation takes ${move?.ms ?? 'the default 500'} milliseconds. It should take 200.`);
              await t.render('default', { visible: false });
              const back = (await t.eval('moves.filter((one) => one.to === 0).at(-1) ?? null')) as { ms?: number; native?: boolean } | null;
              t.expect(back?.native === true && back.ms === 200, 'Fading in is right. Fading out must also use the native driver, and take 200 milliseconds.');
            },
          },
        ],
      },
      passed: 'It fades in and out, and the plan goes to the UI thread in one piece.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Fix the opening hours box', body: 'The box opens by animating its `height`. **Height doesn’t work with the native driver**, so I turned it off. We are on React Native 0.89. It looks smooth on my computer.' },
      file: 'OpeningHours.jsx',
      lang: 'jsx',
      diff: `
  const height = useAnimatedValue(0);

  function toggleHours() {
    const next = !open;
    setOpen(next);
    Animated.timing(height, {
      toValue: next ? 220 : 0,
      duration: 250,
-     useNativeDriver: true,
+     useNativeDriver: false,
    }).start();
+   loadHours();
  }`,
      bug: {
        line: 'useNativeDriver: false',
        why: 'The reason is **out of date**. In React Native 0.89 the native driver can animate `height`. With `false`, JS must work out every step, and it is busy with `loadHours()` at the same moment.',
        miss: 'That line is fine. Read the reason in the PR again. Is it still true for 0.89?',
        missAt: {
          'loadHours();': 'It does give JS some work at a bad moment. But that only hurts because of another new line.',
          'toValue: next ? 220 : 0': 'A fixed height isn’t very flexible, but it was fine before. Look at the green lines.',
          'setOpen(next);': 'Setting state once is fine. The animation doesn’t use it for its steps.',
        },
      },
      questions: [
        {
          ask: 'A person with a slow phone opens the box. What do they see after this PR?',
          right: 1,
          options: [
            ['The same as before', 'On a fast computer, yes. On a slow phone JS can’t do both jobs in time.'],
            ['The box opens in jerks, or stands still and then jumps', 'Handling the loaded hours and moving the box now share the JS thread.'],
            ['The box doesn’t open', 'It opens. It just doesn’t look good on the way.'],
          ],
        },
        {
          ask: 'Another app still uses React Native 0.84. There, `height` really isn’t allowed with the native driver. What is a good way out?',
          right: 0,
          options: [
            ['Animate `transform` or `opacity` instead, or use Reanimated', 'Both run on the UI thread, also in older versions.'],
            ['Set `useNativeDriver: true` anyway', 'In 0.84 that ends in an error for `height`.'],
            ['Change `height` with `setState` and a timer', 'That is even more work for JS: every step draws the component again.'],
          ],
        },
      ],
      takeaway: 'when a PR says “this isn’t supported”, ask **“in which version?”** and open the release notes.',
    },
  ],
  recap: {
    points: [
      'Your code runs on the JS thread. The screen is drawn on the UI thread.',
      'Animations that take each step in JS freeze when JS is busy. On the UI thread they go on.',
      '`Animated`: always set `useNativeDriver: true`. Since 0.89 that also works for sizes, margins and gaps.',
      'Reanimated: shared values, `useAnimatedStyle`, `withTiming`. Good for gestures and bigger jobs.',
      'Smooth isn’t quick. Taps still wait for JS, so keep long work out of its way.',
    ],
    explain: {
      ask: 'A tester says: “The menu slides in smoothly, but for a second I can’t tap anything in it.” How can both be true?',
      answer:
        'Two threads do two jobs. The slide runs on the UI thread, so it is smooth no matter what. But a tap runs our JavaScript, and the JS thread was busy at that moment, probably with loading and drawing the menu’s content. The tap waited in line. So the animation is fine. We should find the long work, make it smaller, or do it after the menu is open.',
    },
    sources: [
      { title: 'React Native docs: Animations', url: 'https://reactnative.dev/docs/animations' },
      { title: 'React Native 0.89: Shared Animation Backend', url: 'https://reactnative.dev/blog/2026/12/09/react-native-0.89' },
      { title: 'Reanimated: Your first animation', url: 'https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/your-first-animation/' },
      { title: 'Reanimated: useSharedValue', url: 'https://docs.swmansion.com/react-native-reanimated/docs/core/useSharedValue/' },
      { title: 'Worklets: scheduleOnRN', url: 'https://docs.swmansion.com/react-native-worklets/docs/threading/scheduleOnRN/' },
    ],
    versions: 'Checked with React Native 0.89 and Reanimated 4. The Shared Animation Backend came in 0.85 and is on by default since 0.89. The “Animations” page in the docs still says that sizes don’t work with the native driver. The release notes are newer.',
  },
};
