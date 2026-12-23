import { useState } from 'react';
import { Badge, Btn, cn, Lanes, Phone, Row, Side, Sides, useTimeouts, type Block } from '../../kit';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

/* ---------- Watch: a tip that jumps, and one that doesn't ---------- */

const SPAN = 60;
const LATE = { wrong: 14, right: 46 };
const EARLY = { right: 26 };
const PLACES = [54, 26, 72];

const LATE_JS: Block[] = [
  { at: 0, len: 12, text: 'draw' },
  { at: 33, len: 12, text: 'fix' },
];
const LATE_SCREEN: Block[] = [
  { at: LATE.wrong, len: 10, text: 'show', tone: 'bad' },
  { at: LATE.right, len: 10, text: 'show', tone: 'good' },
];
const EARLY_JS: Block[] = [
  { at: 0, len: 12, text: 'draw' },
  { at: 12, len: 12, text: 'fix' },
];
const EARLY_SCREEN: Block[] = [{ at: EARLY.right, len: 10, text: 'show', tone: 'good' }];

function GymApp({ name, place, tip }: { name: string; place: number; tip: 'none' | 'corner' | 'right' }) {
  return (
    <div className="grid min-w-0 content-start gap-2 text-center">
      <span>
        <Badge tone={name === 'Too late' ? 'bad' : 'good'}>{name}</Badge>
      </span>
      <Phone label={`${name}: gym app`} height={210}>
        <div className="relative flex-1">
          <div className="absolute inset-x-0 rounded-lg bg-muted py-1.5 text-[13px] font-medium" style={{ top: `${place}%` }}>
            Book a class
          </div>
          {tip !== 'none' && (
            <div
              className={cn('absolute rounded-lg border px-2 py-1 text-xs font-medium', tip === 'right' ? 'inset-x-0 mx-auto w-fit border-good-line bg-good-bg text-good' : 'top-0 left-0 border-bad-line bg-bad-bg text-bad')}
              style={tip === 'right' ? { top: `calc(${place}% - 32px)` } : undefined}
            >
              New today
            </div>
          )}
        </div>
      </Phone>
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [now, setNow] = useState<number | null>(null);
  const [runs, setRuns] = useState(0);
  const { after, clear } = useTimeouts();
  const time = now ?? 0;
  const place = PLACES[Math.max(0, runs - 1) % PLACES.length];
  const open = () => {
    clear();
    setRuns(runs + 1);
    setNow(0);
    for (let t = 2; t <= SPAN; t += 2) after(t * 22, () => setNow(t));
    if (runs >= 1) after(SPAN * 22 + 40, done);
  };
  const started = now !== null;
  return (
    <Sides>
      <Side label="What a person sees">
        <div className="grid grid-cols-2 gap-2">
          <GymApp name="Too late" place={place} tip={!started || time < LATE.wrong ? 'none' : time < LATE.right ? 'corner' : 'right'} />
          <GymApp name="In time" place={place} tip={!started || time < EARLY.right ? 'none' : 'right'} />
        </div>
        <Row className="justify-center">
          <Btn variant="primary" onClick={open}>
            {runs === 0 ? 'Open the screen' : 'Move the button and open again'}
          </Btn>
        </Row>
      </Side>
      <Side label="Who works when, in slow motion">
        <Lanes
          label="Who works when"
          span={SPAN}
          now={time}
          lanes={[
            { name: 'Too late: your JS', blocks: started ? LATE_JS : [] },
            { name: 'Too late: the screen', blocks: started ? LATE_SCREEN : [] },
            { name: 'In time: your JS', blocks: started ? EARLY_JS : [] },
            { name: 'In time: the screen', blocks: started ? EARLY_SCREEN : [] },
          ]}
        />
      </Side>
    </Sides>
  );
}

/* ---------- See the code: where the work is ---------- */

const NEW_WAY = 'New Architecture';
const OLD_WAY = 'Old bridge (history)';

function WhereNow({ values, frame }: CodeViewProps<{ app: string }>) {
  const where = frame.vars?.['working now'];
  const stops = [
    { id: 'React', sub: 'your JS' },
    values.app === NEW_WAY ? { id: 'Shadow tree', sub: 'a plan, in C++' } : { id: 'Bridge', sub: 'a waiting line' },
    { id: 'Real views', sub: 'on the screen' },
  ];
  return (
    <ol aria-label="Where the work is" className="grid grid-cols-3 gap-1.5">
      {stops.map((stop) => (
        <li
          key={stop.id}
          aria-current={stop.id === where ? 'step' : undefined}
          className={cn('rounded-xl border px-1 py-2 text-center transition-colors', stop.id === where ? 'border-info-line bg-info-bg text-info' : 'bg-card text-soft')}
        >
          <div className="text-[13px] font-medium">{stop.id}</div>
          <div className="text-xs">{stop.sub}</div>
        </li>
      ))}
    </ol>
  );
}

/* ---------- exercises ---------- */

/**
 * Lets a check see every picture a person would see. An effect runs after the screen was painted, so our `useEffect`
 * takes a photo first. A layout effect runs before that. The measured place is fake while checking, so it is always the same.
 */
const withPhotos = (label: string, target: string, top: number, height: number) => `
import { Text, View } from 'react-native';

const place = { top: ${top}, height: ${height} };
const photos = [];
function takePhoto() {
  const el = document.querySelector('[data-testid="label"]');
  const now = el ? Number(el.id.slice(3)) : null;
  if (photos.length === 0 || photos[photos.length - 1] !== now) photos.push(now);
}
const Watched = {
  ...React,
  useEffect: (fn, deps) => React.useEffect(() => { takePhoto(); return fn(); }, deps),
};
defineModule('react', { ...Watched, default: Watched });

const proto = Element.prototype;
proto.realRect = proto.realRect || proto.getBoundingClientRect;
proto.getBoundingClientRect = function () {
  if (!globalThis.IS_REACT_ACT_ENVIRONMENT || this.textContent.trim() !== '${target}') return this.realRect();
  const { top, height } = place;
  return { x: 20, y: top, left: 20, top, width: 200, height, right: 220, bottom: top + height };
};

function ${label}({ top, children }) {
  return (
    <View testID="label" nativeID={'at-' + Math.round(top)} style={{ position: 'absolute', left: 20, top, backgroundColor: '#18181b', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 10 }}>
      <Text style={{ color: '#fff' }}>{children}</Text>
    </View>
  );
}
`;

const photoStrip = (name: string, props = '') => `
import { Pressable, Text, View } from 'react-native';
function Preview() {
  const [seen, setSeen] = React.useState([]);
  const [long, setLong] = React.useState(false);
  React.useEffect(() => {
    const id = setTimeout(() => { takePhoto(); setSeen([...photos]); }, 120);
    return () => clearTimeout(id);
  }, [long]);
  const say = (top) => (top === null ? 'no label' : 'label at ' + top);
  return (
    <View style={{ flex: 1 }}>
      {typeof ${name} === 'function' ? <${name} ${props} /> : null}
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 20, gap: 8 }}>
        ${props ? "<Pressable accessibilityRole=\"button\" onPress={() => setLong(!long)} style={{ backgroundColor: '#e4e4e7', borderRadius: 8, padding: 10 }}><Text>Make the note {long ? 'shorter' : 'longer'}</Text></Pressable>" : ''}
        <Text style={{ color: '#52525b', fontSize: 13 }}>A person saw: {seen.map(say).join(', then ')}</Text>
      </View>
    </View>
  );
}`;

const spots = (list: (number | null)[]) => list.map((top) => (top === null ? 'no label' : `the label at ${top}`)).join(', then ');

export const lesson: Lesson = {
  id: 'new-architecture',
  goal: 'explain JSI, Fabric and Turbo Modules in plain words, and place something on the screen without a jump.',
  words: [
    ['Native', 'The phone’s own side: Kotlin on Android, Swift on iOS, and C++ that works on both.'],
    ['Bridge', 'The old way. JS and native sent each other text messages through a waiting line. It is history.'],
    ['JSI', 'The new way. JS can hold a native object and call it directly, like a normal function.'],
    ['Fabric', 'The part that turns your components into real views on the screen.'],
    ['Shadow tree', 'Fabric’s plan of the screen, in C++. It knows the size and place of every box before anyone sees it.'],
    ['Turbo Module', 'Native code you can call from JS. It is made when you first use it, not when the app starts.'],
    ['Codegen', 'A tool that reads your TypeScript and writes the code that connects JS and native.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The tip that jumps',
      intro: 'A gym app shows a small tip above a button. First it must find out **where the button is**. Press **Open the screen** and watch the tip. Then move the button and open it again.',
      View: Watch,
      takeaway: 'On the left, the screen is shown first and measured later, so people see the tip in the wrong corner. On the right, measuring and fixing happen **before** anything is shown. The **New Architecture** makes that possible: JS can ask native for a place and get the answer at once.',
      simulated: 'This is a slow-motion model. The times are examples. A real jump lasts only a moment, and it feels like a flicker.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A parking app shows a tip right under “Zone B”. `useLayoutEffect` is like `useEffect`, but it runs **before** the screen changes. Switch to the old bridge to see why this could not work in the past.',
      file: 'ZonePicker.jsx',
      lang: 'jsx',
      code: `
export default function ZonePicker() {
  const zone = useRef(null);
  const [tipTop, setTipTop] = useState(null);

  useLayoutEffect(() => {
    const box = zone.current.getBoundingClientRect();
    setTipTop(box.bottom);
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <View ref={zone}>
        <Text>Zone B</Text>
      </View>
      {tipTop !== null && <Tip top={tipTop} />}
    </View>
  );
}`,
      controls: { app: choice('The app runs on', [NEW_WAY, OLD_WAY]) },
      frames: ({ app }) =>
        app === NEW_WAY
          ? [
              { at: 'useState(null)', say: 'React calls your component. We don’t know the place yet, so `tipTop` is `null` and there is no tip.', vars: { 'working now': 'React', tipTop: 'null', 'a person sees': 'the old screen' } },
              { at: '<View ref={zone}>', say: 'For every `View` and `Text`, **Fabric** makes a box in its plan, the **shadow tree**. JS calls that C++ code directly. This direct line is called **JSI**.', vars: { 'working now': 'Shadow tree', tipTop: 'null', 'a person sees': 'the old screen' } },
              { at: '<Text>Zone B</Text>', say: 'Fabric works out where each box goes. In this example, Zone B ends at 140. This is still only a plan.', vars: { 'working now': 'Shadow tree', tipTop: 'null', 'a person sees': 'the old screen' } },
              { at: 'useLayoutEffect', say: 'The plan is ready, and nobody has seen it. This is the moment for `useLayoutEffect`.', vars: { 'working now': 'React', tipTop: 'null', 'a person sees': 'the old screen' } },
              { at: 'getBoundingClientRect', say: 'We ask for the place of the box. The answer comes back on the same line, like from any function. No waiting.', vars: { 'working now': 'Shadow tree', 'box.bottom': '140', 'a person sees': 'the old screen' } },
              { at: 'setTipTop(box.bottom)', say: 'We save 140. State that you set in a layout effect is drawn right away, before the screen changes.', vars: { 'working now': 'React', tipTop: '140', 'a person sees': 'the old screen' } },
              { at: '{tipTop !== null', say: 'Now the plan has the tip too. Fabric compares it with the last plan and changes the real views **in one go**. The first thing a person sees is already right.', vars: { 'working now': 'Real views', tipTop: '140', 'a person sees': 'Zone B with its tip' } },
            ]
          : [
              { at: 'useState(null)', say: 'This part was the same. `tipTop` is `null`, so there is no tip.', vars: { 'working now': 'React', tipTop: 'null', 'a person sees': 'the old screen' } },
              { at: '<View ref={zone}>', say: 'JS could not call native code. It wrote a message, like “make a View”, turned it into text and put it in a waiting line: the **bridge**.', vars: { 'working now': 'Bridge', tipTop: 'null', 'a person sees': 'the old screen' } },
              { at: 'useLayoutEffect', say: 'The effect did run, but too early. The message was still in the line, so there was nothing to measure yet.', vars: { 'working now': 'React', tipTop: 'null', 'a person sees': 'the old screen' } },
              { at: 'getBoundingClientRect', say: 'A direct question like this did not exist. Old code used `measure`, which put a question in the same line and got its answer later.', vars: { 'working now': 'Bridge', 'box.bottom': 'no answer yet', 'a person sees': 'the old screen' } },
              { at: '<Text>Zone B</Text>', say: 'Native read its messages and showed the screen. People already see Zone B, without a tip.', vars: { 'working now': 'Real views', tipTop: 'null', 'a person sees': 'Zone B, no tip' } },
              { at: 'setTipTop(box.bottom)', say: 'Then the answer came: 140. JS drew again and sent new messages through the line.', vars: { 'working now': 'Bridge', tipTop: '140', 'a person sees': 'Zone B, no tip' } },
              { at: '{tipTop !== null', say: 'At last the tip showed up. People saw two pictures instead of one. That is the jump.', vars: { 'working now': 'Real views', tipTop: '140', 'a person sees': 'the tip pops in' } },
            ],
      View: WhereNow,
      more: {
        title: 'Can I still use the old one? And what about Turbo Modules?',
        body: 'No. Since React Native 0.82 the New Architecture is the only one. `newArchEnabled=false` does nothing. **Turbo Modules** use the same direct line for things without a view, like storage or a scanner. The old app made every native module at startup. A Turbo Module is made the first time you use it. **Codegen** reads a TypeScript file and writes the connecting code for Kotlin and Swift. The next lesson makes one. One warning: direct also means your JS **waits** for the answer. A slow direct call stops everything your JS does.',
      },
      simulated: 'The steps are in the real order, but the numbers are examples and this page doesn’t run Fabric.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'An app on React Native 0.89 has a strange bug. An agent sets `newArchEnabled=false` to “go back to the old engine”. What changes?',
          right: 1,
          options: [
            ['The app uses the bridge again', 'That was possible until 0.81. After that, the switch is ignored.'],
            ['Nothing. The app still runs on the New Architecture', 'Since 0.82 there is no other one. The bug is still there, and now there is a useless line too.'],
            ['The app doesn’t build any more', 'The setting is only ignored. That makes it sneaky: it looks as if you did something.'],
          ],
        },
        {
          ask: 'A list on screen has 20 podcasts. The title of **one** of them changes. What does Fabric do with the real views?',
          right: 2,
          options: [
            ['It removes all 20 rows and makes new ones', 'That would be slow, and the list would flash. Fabric compares before it touches anything.'],
            ['It measures and paints every row again', 'It compares the old plan with the new one and finds one difference.'],
            ['It changes the text in one view', 'The new plan shares everything that is the same. The list of changes has one item: this text.'],
          ],
        },
        {
          ask: 'A tap handler calls a native function directly, and that function needs 300 ms to read a file. What does a person notice?',
          right: 1,
          options: [
            ['Nothing, because direct calls are fast', 'The **call** is fast. The work inside still takes 300 ms, and JS waits for all of it.'],
            ['For a moment, other taps do nothing', 'Your JS stands still until the answer is there. Slow work should give back a promise instead.'],
            ['The app crashes', 'Waiting is allowed. It only feels broken.'],
          ],
        },
        {
          ask: 'An app has a barcode scanner as a Turbo Module. Someone opens the app and only reads the home screen. What about the scanner?',
          right: 0,
          options: [
            ['Its native code is not started', 'A Turbo Module is made when JS asks for it the first time. The home screen never asks.'],
            ['It is started with the app, and waits', 'The old way did that with every module. More modules meant a slower start.'],
            ['It is downloaded when the scan screen opens', 'The code is already inside the app. Only **starting** it waits.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A bike app shows a price label right **under** “Bike 12”. The label starts at 0, the top of the screen. People must never see it there. The preview tells you every picture a person saw.',
      file: 'BikeMap.jsx',
      lang: 'jsx',
      code: `
import { useEffect, useLayoutEffect } from 'react';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';

export default function BikeMap() {
  const bike = useRef(null);
  const [top, setTop] = useState(0);

  [[hook]](() => {
    const box = bike.[[ref]].getBoundingClientRect();
    setTop(box.[[side]]);
  }, []);

  return (
    <View style={{ flex: 1, padding: 20, paddingTop: 160 }}>
      <Text ref={bike}>Bike 12</Text>
      <Price top={top}>1 euro per hour</Price>
    </View>
  );
}`,
      gaps: {
        hook: {
          answer: 'useLayoutEffect',
          hint: 'You need the effect that runs **before** the screen changes.',
          say: (v) => (v === 'useEffect' ? '`useEffect` runs after the screen was shown. People see the label at 0 first, then it jumps.' : undefined),
        },
        ref: {
          answer: 'current',
          hint: 'A ref is a box. Its content is in one property with a fixed name.',
          say: (v) => (v === 'value' ? 'React refs don’t use `value`. Think of “the thing in here right now”.' : undefined),
        },
        side: {
          answer: 'bottom',
          hint: 'The label goes **under** the text. Which side of the box is that?',
          say: (v) => (v === 'top' ? 'Then the label covers the text. We want the other side.' : v === 'height' ? 'That is how tall the box is, not where it ends on the screen.' : undefined),
        },
      },
      wrong: { hook: 'useEffect', ref: 'current', side: 'bottom' },
      run: {
        env: 'rn',
        support: withPhotos('Price', 'Bike 12', 160, 24),
        preview: photoStrip('BikeMap'),
        checks: [
          {
            name: 'The price ends up right under the bike',
            run: async (t) => {
              await t.render();
              const [last] = (await t.eval('(takePhoto(), photos.slice(-1))')) as (number | null)[];
              t.expect(last === 184, `“Bike 12” goes from 160 to 184. The label ended up at ${last}. It should be at 184.`);
            },
          },
          {
            name: 'Nobody sees the price in a wrong place',
            run: async (t) => {
              await t.render();
              const seen = (await t.eval('(takePhoto(), photos)')) as (number | null)[];
              t.expect(seen.length === 1, `A person saw ${spots(seen)}. That is a jump. They should only see it at 184.`);
            },
          },
        ],
      },
      passed: 'One picture, and it is the right one. You measured the plan and fixed it before anybody looked.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'A cooking app has a **Help** button with a tip under it. Write `HelpScreen({ note })`. It shows the text `note`, then the text `Help`, then `<Tip top={number}>Tap here</Tip>` (given to you). Measure Help with `getBoundingClientRect()` and put the tip at its `bottom`. People must never see the tip missing or in a wrong place. A longer `note` pushes Help down, so when `note` changes, the tip must move too.',
      file: 'HelpScreen.jsx',
      starter: `import { useLayoutEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

export default function HelpScreen({ note }) {
  // 1. a ref for Help, and state for the place of the tip

  // 2. before the screen changes: measure Help, save its bottom

  return (
    <View style={{ flex: 1, padding: 20, paddingTop: 60 }}>
      <Text>{note}</Text>
      <Text>Help</Text>
    </View>
  );
}
`,
      answer: `import { useLayoutEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

export default function HelpScreen({ note }) {
  const help = useRef(null);
  const [top, setTop] = useState(0);

  useLayoutEffect(() => {
    const box = help.current.getBoundingClientRect();
    setTop(box.bottom);
  }, [note]);

  return (
    <View style={{ flex: 1, padding: 20, paddingTop: 60 }}>
      <Text>{note}</Text>
      <Text ref={help}>Help</Text>
      <Tip top={top}>Tap here</Tip>
    </View>
  );
}
`,
      alts: [
        `import * as React from 'react';
import { Text, View } from 'react-native';

const HelpScreen = (props) => {
  const [place, setPlace] = React.useState(null);
  const box = React.useRef();
  React.useLayoutEffect(() => {
    const { top, height } = box.current.getBoundingClientRect();
    setPlace(top + height);
  });
  return (
    <View style={{ flex: 1, paddingTop: 60 }}>
      <Text>{props.note}</Text>
      <View ref={box}><Text>Help</Text></View>
      {place === null ? null : <Tip top={place}>Tap here</Tip>}
    </View>
  );
};
export default HelpScreen;`,
      ],
      wrong: [
        `import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
export default function HelpScreen({ note }) {
  const help = useRef(null);
  const [top, setTop] = useState(null);
  useEffect(() => {
    setTop(help.current.getBoundingClientRect().bottom);
  }, [note]);
  return (
    <View style={{ flex: 1 }}>
      <Text>{note}</Text>
      <Text ref={help}>Help</Text>
      {top !== null && <Tip top={top}>Tap here</Tip>}
    </View>
  );
}`,
        `import { useLayoutEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
export default function HelpScreen({ note }) {
  const help = useRef(null);
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    setTop(help.current.getBoundingClientRect().bottom);
  }, []);
  return (
    <View style={{ flex: 1 }}>
      <Text>{note}</Text>
      <Text ref={help}>Help</Text>
      <Tip top={top}>Tap here</Tip>
    </View>
  );
}`,
      ],
      hints: [
        'You need three things: `const help = useRef(null);`, a state for the top, and `ref={help}` on the Help text.',
        'Measure inside `useLayoutEffect`: `help.current.getBoundingClientRect().bottom`. Save it in your state.',
        'The last part of the effect says when it runs again. Help moves when the note changes, so use `[note]`.',
      ],
      run: {
        env: 'rn',
        support: withPhotos('Tip', 'Help', 100, 20),
        preview: photoStrip('HelpScreen', "note={long ? 'Wash the rice three times. Then leave it in cold water for half an hour, so it cooks evenly and does not stick to the pan.' : 'Wash the rice.'}"),
        checks: [
          {
            name: 'The note, Help and the tip are on the screen',
            run: async (t) => {
              await t.render('default', { note: 'Wash the rice.' });
              const text = await t.text();
              for (const part of ['Wash the rice.', 'Help', 'Tap here']) t.expect(text.includes(part), `We can’t find “${part}”. The screen says “${text}”.`);
            },
          },
          {
            name: 'The first picture is already right',
            run: async (t) => {
              await t.render('default', { note: 'Wash the rice.' });
              const seen = (await t.eval('(takePhoto(), photos)')) as (number | null)[];
              t.expect(seen.at(-1) === 120, `Help ends at 120. The tip ended up like this: ${spots(seen.slice(-1))}. Is the ref on Help, and do you use \`bottom\`?`);
              t.expect(seen.length === 1, `A person saw ${spots(seen)}. That is a jump. Measure before the screen changes.`);
            },
          },
          {
            name: 'A longer note moves the tip too',
            run: async (t) => {
              await t.render('default', { note: 'Wash the rice.' });
              await t.eval('(takePhoto(), place.top = 180)');
              await t.render('default', { note: 'Wash the rice three times.' });
              const seen = (await t.eval('(takePhoto(), photos)')) as (number | null)[];
              t.expect(seen.at(-1) === 200, `The note got longer, so Help now ends at 200. On screen we have ${spots(seen.slice(-1))}. When should the effect run again?`);
              t.expect(seen.length === 2, `A person saw ${spots(seen)}. After the note changed, the tip should move once.`);
            },
          },
        ],
      },
      passed: 'The tip is right from the first picture, and it follows the button. With the old bridge you could not promise that.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Load photos with a direct call', body: 'We are on the New Architecture, so we don’t need promises any more. A **direct call through JSI** skips the bridge, which makes the gallery faster.' },
      file: 'Gallery.jsx',
      lang: 'jsx',
      diff: `
  export default function Gallery() {
    const [photos, setPhotos] = useState([]);
    const [busy, setBusy] = useState(false);

-   async function load() {
+   function load() {
      setBusy(true);
-     const list = await NativePhotos.readAll();
+     const list = NativePhotos.readAllSync();
      setPhotos(list);
      setBusy(false);
    }

    return <Grid photos={photos} busy={busy} onLoad={load} />;
  }`,
      bug: {
        line: 'NativePhotos.readAllSync()',
        why: 'Reading every photo is slow work. As a direct call, **JS stands still** until all of it is finished.',
        miss: 'That line is fine by itself. Look for a place where JS has to wait for something slow.',
        missAt: {
          'function load() {': 'A normal function is fine if the work in it is quick. Is it?',
          'setBusy(true);': 'This asks for a spinner, and that is a good idea. But why does nobody get to see it?',
        },
      },
      questions: [
        {
          ask: 'Someone with 8,000 photos taps **Load**. What do they see?',
          right: 2,
          options: [
            ['The photos, at once', 'The call starts at once. Reading 8,000 photos still takes just as long.'],
            ['A spinner, and then the photos', 'React can only draw the spinner when `load` gives control back. With this change, it does that at the very end.'],
            ['A frozen screen: no spinner, and other buttons do nothing', 'JS is stuck on one line. It can’t draw and it can’t handle taps.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 0,
          options: [
            ['Keep `await NativePhotos.readAll()`', 'Native can do the slow work on another thread, and JS stays free. A promise doesn’t use the old bridge either, so it is not the slow part.'],
            ['Call `readAllSync` inside `useLayoutEffect`', 'Then the screen can’t even show up before all photos are read.'],
            ['Set `newArchEnabled=false`', 'That does nothing in 0.82 and later. And the New Architecture is not the problem.'],
          ],
        },
      ],
      takeaway: 'when you see a direct native call, ask: **“how long can this take on an old phone?”** Quick question: fine. Files, network or lots of data: use a promise.',
    },
  ],
  recap: {
    points: [
      '**JSI** is the direct line between JS and native. It replaced the bridge, which was a waiting line of text messages.',
      '**Fabric** makes a plan of the screen, the shadow tree. Then it changes the real views in one go.',
      '**Turbo Modules** are native functions for your JS. They start when you first use them. **Codegen** writes the connecting code.',
      'Measure in `useLayoutEffect` and set state there. People only see the finished result.',
      'A direct call makes JS wait. Use promises for slow work.',
    ],
    explain: {
      ask: 'A teammate asks: “What did the New Architecture really change for our app?” What do you say?',
      answer:
        'Before, our JavaScript and the phone’s own code sent each other messages through a waiting line. Now JavaScript can call native code directly. So we can measure a view and move something before the screen is shown, and nothing jumps. Native modules also start only when we use them, so having many of them doesn’t slow down the start so much. We can’t switch it off, and we should still use promises for slow work.',
    },
    sources: [
      { title: 'React Native docs: About the New Architecture', url: 'https://reactnative.dev/architecture/landing-page' },
      { title: 'React Native docs: Render, commit and mount', url: 'https://reactnative.dev/architecture/render-pipeline' },
      { title: 'React Native docs: Measuring the layout', url: 'https://reactnative.dev/docs/the-new-architecture/layout-measurements' },
      { title: 'React Native blog: New Architecture is here', url: 'https://reactnative.dev/blog/2024/10/23/the-new-architecture-is-here' },
      { title: 'React Native blog: 0.82, New Architecture only', url: 'https://reactnative.dev/blog/2025/10/08/react-native-0.82' },
      { title: 'React docs: useLayoutEffect', url: 'https://react.dev/reference/react/useLayoutEffect' },
    ],
    versions: 'The New Architecture is the default since 0.76 and the only one since 0.82. `getBoundingClientRect()` on a ref works since 0.82. Older code uses `measure` or `measureInWindow`, and they still work. Checked with React Native 0.89.',
  },
};
