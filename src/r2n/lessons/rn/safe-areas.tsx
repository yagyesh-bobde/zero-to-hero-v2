import { Circle, ChevronLeft, Square } from 'lucide-react';
import { useState } from 'react';
import type { Driver } from '../../engine/driver';
import { Badge, Choice, cn, Rich, type Tone } from '../../kit';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

/* ---------- pictures ---------- */

const DEVICES = ['New iPhone', 'Android', 'Old iPhone'] as const;
type Device = (typeof DEVICES)[number];
/** Example numbers, in pt or dp. */
const INSETS: Record<Device, { top: number; bottom: number }> = {
  'New iPhone': { top: 59, bottom: 34 },
  Android: { top: 24, bottom: 48 },
  'Old iPhone': { top: 20, bottom: 0 },
};
/** The drawn phones are smaller than real ones. */
const small = (size: number) => Math.round(size * 0.68);

/** A phone without any padding of its own: the screen reaches every edge, like in a real app. */
function BarePhone({ device, label, top, bottom, height = 268, list }: { device: Device; label: string; top: number; bottom: number; height?: number; list?: boolean }) {
  const bar = INSETS[device];
  const rows = ['Lisbon', 'Oslo', 'Kyoto', 'Lima', 'Rome'];
  return (
    <div role="group" aria-label={label} className="mx-auto w-full max-w-[200px] rounded-[30px] border border-strong bg-muted p-1.5 shadow-sm">
      <div className={cn('relative flex flex-col overflow-hidden border bg-info-bg text-sm', device === 'Old iPhone' ? 'rounded-md' : 'rounded-[24px]')} style={{ height }}>
        <div className="shrink-0 px-3 text-info transition-[padding] duration-300" style={{ paddingTop: small(top) }}>
          <div className="py-1.5 text-[15px] font-semibold">My trips</div>
        </div>
        <div className={cn('flex min-h-0 flex-1 flex-col gap-1.5 overflow-hidden px-3', list && 'justify-end')}>
          {rows.slice(0, list ? 5 : 2).map((row) => (
            <span key={row} className="shrink-0 rounded-lg border bg-card px-2.5 py-1">{row}</span>
          ))}
          {list && <div className="shrink-0 transition-[height] duration-300" style={{ height: Math.max(0, small(bottom) - 6) }} />}
        </div>
        {!list && (
          <div className="shrink-0 px-3 transition-[padding] duration-300" style={{ paddingBottom: small(bottom) }}>
            <div className="rounded-lg bg-primary py-1.5 text-center font-medium text-on-primary">Add a trip</div>
          </div>
        )}
        <div aria-hidden className="absolute inset-x-0 top-0 flex items-center justify-between px-3 text-[11px] font-medium" style={{ height: small(bar.top) }}>
          <span>9:41</span>
          {device === 'New iPhone' && <span className="absolute top-2 left-1/2 h-5 w-16 -translate-x-1/2 rounded-full bg-foreground" />}
          {device === 'Android' && <span className="absolute top-1 left-1/2 size-2.5 -translate-x-1/2 rounded-full bg-foreground" />}
          <span className="flex items-end gap-[2px]">
            {[4, 6, 8].map((h) => (
              <span key={h} className="w-[3px] rounded-sm bg-foreground" style={{ height: h }} />
            ))}
          </span>
        </div>
        {device === 'New iPhone' && <span aria-hidden className="absolute bottom-1.5 left-1/2 h-1 w-20 -translate-x-1/2 rounded-full bg-foreground" />}
        {device === 'Android' && (
          <div aria-hidden className="absolute inset-x-0 bottom-0 flex items-center justify-around bg-card/75 px-5" style={{ height: small(bar.bottom) }}>
            <ChevronLeft className="size-4" />
            <Circle className="size-3.5" />
            <Square className="size-3.5" />
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- 1. watch ---------- */

const STORIES: Record<Device, string> = {
  'New iPhone': 'The author has this phone. Both apps look perfect.',
  Android: 'On the left the title sits too low, and the phone’s own buttons cover **Add a trip**.',
  'Old iPhone': 'On the left there is an empty strip at the top and at the bottom.',
};

function Watch({ done }: WatchProps) {
  const [device, setDevice] = useState<Device>('New iPhone');
  const [seen, setSeen] = useState<Device[]>(['New iPhone']);
  const pick = (next: Device) => {
    setDevice(next);
    const all = seen.includes(next) ? seen : [...seen, next];
    setSeen(all);
    if (all.length === DEVICES.length) done();
  };
  const side = (label: string, tone: Tone, insets: { top: number; bottom: number }) => (
    <div className="grid min-w-0 content-start gap-2">
      <div className="text-center">
        <Badge tone={tone}>{label}</Badge>
      </div>
      <BarePhone device={device} label={label} height={222} {...insets} />
    </div>
  );
  return (
    <>
      <div className="mx-auto w-full max-w-[420px]">
        <Choice label="Phone" hideLabel options={DEVICES} value={device} onChange={pick} />
      </div>
      <p className="mx-auto min-h-12 max-w-[46ch] text-center text-[15px] text-soft">
        <Rich>{STORIES[device]}</Rich>
      </p>
      <div className="mx-auto grid w-full max-w-[480px] grid-cols-2 gap-3 sm:gap-8">
        {side('Fixed numbers', 'bad', INSETS['New iPhone'])}
        {side('Asks the phone', 'good', INSETS[device])}
      </div>
    </>
  );
}

/* ---------- 2. code ---------- */

function TripsPicture({ values, index }: CodeViewProps<{ device: Device }>) {
  const insets = INSETS[values.device];
  return <BarePhone list device={values.device} label="Trips app" top={index >= 2 ? insets.top : 0} bottom={index >= 4 ? Math.max(insets.bottom, 16) : 0} height={290} />;
}

/* ---------- 4 and 5 ---------- */

/** Draws the parts of the phone that lie over the app, and a button to switch phones. */
const ON_PHONE = `
const RNX = require('react-native');
const PHONES = [
  { name: 'New iPhone', top: 47, bottom: 34 },
  { name: 'Android', top: 24, bottom: 48 },
  { name: 'Old iPhone', top: 20, bottom: 0 },
];
function OnPhone({ children, corner }) {
  const [at, setAt] = React.useState(0);
  const device = PHONES[at];
  React.useEffect(() => { phone.setInsets({ top: device.top, bottom: device.bottom }); }, [device]);
  const over = { position: 'absolute', zIndex: 5, pointerEvents: 'none' };
  return (
    <RNX.View style={{ flex: 1 }}>
      <RNX.View style={{ flex: 1 }}>{children}</RNX.View>
      {at === 0 && <RNX.View style={[over, { top: 12, left: '50%', marginLeft: -40, width: 80, height: 24, borderRadius: 12, backgroundColor: '#000' }]} />}
      {at === 0 && <RNX.View style={[over, { bottom: 10, left: '50%', marginLeft: -50, width: 100, height: 5, borderRadius: 3, backgroundColor: '#000' }]} />}
      {at === 1 && <RNX.View style={[over, { top: 7, left: '50%', marginLeft: -5, width: 10, height: 10, borderRadius: 5, backgroundColor: '#000' }]} />}
      {at === 1 && (
        <RNX.View style={[over, { bottom: 0, left: 0, right: 0, height: 48, backgroundColor: 'rgba(255,255,255,0.7)', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingHorizontal: 40 }]}>
          {['◁', '○', '□'].map((sign) => <RNX.Text key={sign} style={{ fontSize: 20, color: '#18181b' }}>{sign}</RNX.Text>)}
        </RNX.View>
      )}
      {at === 2 && <RNX.Text style={[over, { top: 2, alignSelf: 'center', fontSize: 11, fontWeight: '600' }]}>9:41</RNX.Text>}
      <RNX.View style={{ position: 'absolute', zIndex: 6, top: corner ? device.top + 6 : 190, left: 0, right: corner ? 12 : 0, alignItems: corner ? 'flex-end' : 'center', pointerEvents: 'box-none' }}>
        <RNX.Pressable onPress={() => setAt((at + 1) % PHONES.length)} style={{ minHeight: corner ? 32 : 44, justifyContent: 'center', borderRadius: 22, paddingHorizontal: corner ? 11 : 18, backgroundColor: '#18181b' }}>
          <RNX.Text style={{ color: '#fff', fontWeight: '600', fontSize: corner ? 12 : 15 }}>{device.name + '  ⟳'}</RNX.Text>
        </RNX.Pressable>
      </RNX.View>
    </RNX.View>
  );
}`;

/**
 * Adds up all space on one side of a text: paddings, margins and spacer boxes, up to the edge of the screen.
 * Works with any way of writing it, so the checks compare two phones instead of looking for one style.
 */
const spaceAt = async (t: Driver, side: 'Top' | 'Bottom', text: string) => {
  const found = await t.eval(`(() => {
    const app = document.querySelector('#app');
    let el = [...app.querySelectorAll('*')].filter((x) => x.textContent.trim() === ${JSON.stringify(text)}).at(-1);
    if (!el) return null;
    const num = (value) => parseFloat(value) || 0;
    let sum = 0;
    for (; el && el !== app; el = el.parentElement) {
      const look = getComputedStyle(el);
      sum += num(look.padding${side}) + num(look.margin${side}) + (look.position === 'absolute' ? num(look.${side.toLowerCase()}) : 0);
      for (let next = el.${side === 'Top' ? 'previous' : 'next'}ElementSibling; next; next = next.${side === 'Top' ? 'previous' : 'next'}ElementSibling) {
        if (next.textContent.trim() === '') sum += num(getComputedStyle(next).height);
      }
    }
    return sum;
  })()`);
  if (found === null) t.fail(`We can’t find “${text}” on the screen.`);
  return Number(found);
};
const setInsets = (t: Driver, top: number, bottom: number) => t.eval(`phone.setInsets({ top: ${top}, bottom: ${bottom} })`);

/** Moves the top inset from 20 to 60. The text must move by the same 40. */
async function followsTop(t: Driver, text: string) {
  await setInsets(t, 20, 0);
  const before = await spaceAt(t, 'Top', text);
  await setInsets(t, 60, 0);
  const moved = (await spaceAt(t, 'Top', text)) - before;
  t.expect(moved !== 0, `We took a phone with a taller camera area, and “${text}” didn’t move. Use \`insets.top\`, not a fixed number.`);
  t.expect(moved === 40, moved > 40 ? `The top inset grew by 40, but “${text}” moved ${moved}. The space is added more than once.` : `The top inset grew by 40, but “${text}” moved only ${moved}.`);
  t.expect(before >= 20, `With a top inset of 20, there is only ${before} of space above “${text}”.`);
}

export const lesson: Lesson = {
  id: 'safe-areas',
  goal: 'keep your app clear of the camera, the home bar and the Android buttons, on every phone.',
  words: [
    ['Safe area', 'The part of the screen that nothing covers. No camera, no clock, no home bar.'],
    ['Inset', 'How much is covered on one side, as a number. For example `top: 59`.'],
    ['Hook', 'A function that starts with `use`. A component calls it to get something, here the insets.'],
    ['SafeAreaProvider', 'Sits once at the top of your app. It measures the phone, and hands the numbers down.'],
    ['Home bar', 'The thin line at the bottom of an iPhone without a home button.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'One app, three phones',
      intro: 'The left app uses numbers that fit the author’s phone. The right app asks the phone. Try **all three** phones.',
      View: Watch,
      takeaway: 'Every phone covers a different part of the screen. A number that is right on your phone is wrong on the next one. So **ask the phone**, and never type the number yourself.',
      simulated: 'These phones are drawings, and the sizes are example numbers.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'The numbers come from a library that almost every app has: `react-native-safe-area-context`. Change the phone and look at `insets`.',
      file: 'App.jsx',
      lang: 'jsx',
      code: `
export default function App() {
  return (
    <SafeAreaProvider>
      <Trips />
    </SafeAreaProvider>
  );
}
function Trips() {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <Text>My trips</Text>
      </View>
      <FlatList
        data={trips}
        renderItem={renderTrip}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) }}
      />
    </View>
  );
}`,
      controls: { device: choice('Phone', DEVICES) },
      frames: ({ device }) => {
        const { top, bottom } = INSETS[device];
        const vars = { 'insets.top': String(top), 'insets.bottom': String(bottom) };
        const end = Math.max(bottom, 16);
        return [
          { at: '<SafeAreaProvider>', say: 'The provider sits at the very top of the app, once. It measures what the phone covers.' },
          { at: 'useSafeAreaInsets()', say: `The hook gives us the numbers for this phone: ${top} at the top, ${bottom} at the bottom. If the phone is turned, we get new numbers and React draws again.`, vars },
          { at: 'paddingTop: insets.top', say: `The title moves ${top} down, below the ${device === 'New iPhone' ? 'camera' : 'clock'}. The colour of the header still reaches the top edge, because padding is **inside** the box.`, vars },
          { at: '<FlatList', say: 'The list itself goes all the way down to the edge. While you scroll, rows pass behind the bar at the bottom. That looks right, and it is what we want.', vars },
          {
            at: 'contentContainerStyle',
            say: `Only the **end** of the list needs room, so the last row can come out from behind the bar. \`Math.max\` takes the bigger one of ${bottom} and 16: that is ${end}.${bottom < 16 ? ' This phone covers nothing, so we still get a nice 16.' : ''}`,
            vars: { ...vars, paddingBottom: String(end) },
          },
        ];
      },
      View: TripsPicture,
      simulated: 'The phone is a drawing, scrolled to the end of the list. The sizes are example numbers.',
      more: {
        title: 'Two shorter ways',
        body: '`SafeAreaView` is a `View` that adds the insets as padding. Take it from the **library**: the one from `react-native` is outdated and only works on iPhones. With `edges` you choose the sides. `contentInsetAdjustmentBehavior` lets an iPhone add the space inside a list. **Android ignores it**, so it is never the whole answer.',
        lang: 'jsx',
        code: `
<SafeAreaView edges={['top']} style={{ flex: 1 }}>

<ScrollView contentInsetAdjustmentBehavior="automatic">`,
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'The top inset is 47. How much space is above the title?',
          code: `
<SafeAreaView style={{ paddingTop: 10 }}>
  <Text>Recipes</Text>
</SafeAreaView>`,
          lang: 'jsx',
          right: 2,
          options: [
            ['10, because your style wins', 'Your style doesn’t replace the inset. The two work together.'],
            ['47, because the inset is bigger', 'That would be `Math.max`. `SafeAreaView` does something else by default.'],
            ['57', 'It **adds** the inset to your own padding: 47 + 10. Good to know when a gap looks too big.'],
          ],
        },
        {
          ask: 'An agent fixed the list under the camera with one line: `contentInsetAdjustmentBehavior="automatic"`. It looks great on an iPhone. And on Android?',
          right: 1,
          options: [
            ['It works too, React Native is the same everywhere', 'Many props are only for one system. The docs mark this one with “iOS”.'],
            ['Nothing changes. The first row is still under the clock', 'Android ignores this prop. Use the insets there: they work on both.'],
            ['The app shows an error', 'Props that a system doesn’t know are ignored quietly. That is why nobody noticed.'],
          ],
        },
        {
          ask: 'A new app calls `useSafeAreaInsets()`, but nobody added a `SafeAreaProvider`. What happens?',
          right: 0,
          options: [
            ['An error: “No safe area value available”', 'The hook asks the provider above it. There is none, so it stops and tells you what to add.'],
            ['All insets are 0', 'That would hide the mistake. The library prefers to tell you.'],
            ['It works, the hook measures by itself', 'The provider measures. The hook only reads.'],
          ],
        },
        {
          ask: 'A video screen uses only `insets.top` and `insets.bottom`. Someone turns their iPhone sideways. What do they see?',
          right: 1,
          options: [
            ['Everything is fine, the insets turn with the phone', 'The numbers do change. But the app reads only two of the four.'],
            ['The camera covers something at the side', 'Now the camera is at the left or the right. There is `insets.left` and `insets.right` for that.'],
            ['The hook keeps the old numbers', 'It gives new numbers, and the component draws again.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A bedtime story. The title must stay below the camera. The text should run **behind** the home bar while you scroll, but the last line must stop above it. Then press the dark button in the preview to change the phone, and scroll to the end. `title` and `words` are styles we give you.',
      file: 'Story.jsx',
      lang: 'jsx',
      code: `
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function Story({ text }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: '#fef3c7' }}>
      <View
        style={{ paddingTop: [[above]] }}
      >
        <Text style={title}>The lost kite</Text>
      </View>
      <ScrollView
        [[where]]={{
          paddingBottom: Math.[[pick]](insets.bottom, 16),
        }}
      >
        <Text style={words}>{text}</Text>
      </ScrollView>
    </View>
  );
}`,
      gaps: {
        above: {
          answer: 'insets.top',
          hint: 'The hook gave us an object with four numbers. Take the one for this side.',
          say: (v) => (/^\d+$/.test(v) ? 'That fits one phone. Take the number from `insets`.' : v === 'top' || v === 'inset.top' ? 'Almost. The object is called `insets`.' : undefined),
        },
        where: {
          answer: 'contentContainerStyle',
          hint: 'Not the style of the list, but the style of the **content** inside it. A long name with three words.',
          say: (v) => (v === 'style' ? 'That makes the list itself end higher. The text is cut off above the home bar, with an empty strip below.' : undefined),
        },
        pick: {
          answer: 'max',
          hint: 'We want the bigger one of the two numbers.',
          say: (v) => (v === 'min' ? 'That takes the **smaller** one. On an old phone we get 0, and on a new one only 16.' : undefined),
        },
      },
      wrong: { above: '47', where: 'style', pick: 'min' },
      run: {
        env: 'rn',
        support: `${ON_PHONE}
const title = { fontSize: 20, fontWeight: '700', color: '#78350f', paddingHorizontal: 18, paddingVertical: 10 };
const words = { fontSize: 17, lineHeight: 26, color: '#451a03', paddingHorizontal: 18 };`,
        preview: `
const STORY = 'Mina had a red kite. One windy day it flew over the hill, past the mill, and out of sight. She asked the baker. She asked the postman. Nobody had seen it. Then a crow landed on the fence with a red ribbon in its beak. Mina followed the crow through the field, over the little bridge and into the old orchard. There, high in an apple tree, hung the kite. The crow had built its nest right next to it. So Mina left the kite where it was. In spring, three small crows looked out from under a red roof. The end.';
function Preview() {
  return <OnPhone corner>{typeof Story === 'function' ? <Story text={STORY} /> : null}</OnPhone>;
}`,
        checks: [
          {
            name: 'The title stays below the camera, on every phone',
            run: async (t) => {
              await t.render('default', { text: 'Mina had a red kite.' });
              await followsTop(t, 'The lost kite');
            },
          },
          {
            name: 'The last line stops above the home bar',
            run: async (t) => {
              await t.render('default', { text: 'Mina had a red kite.' });
              for (const [bottom, want] of [[34, 34], [48, 48], [0, 16]]) {
                await setInsets(t, 47, bottom);
                const space = await spaceAt(t, 'Bottom', 'Mina had a red kite.');
                t.expect(space === want, `With a bottom inset of ${bottom}, there is ${space} of space below the text. We want ${want}: the bigger one of ${bottom} and 16.`);
              }
            },
          },
          {
            name: 'The list itself reaches the bottom edge',
            run: async (t) => {
              await t.render('default', { text: 'Mina had a red kite.' });
              const inside = await t.eval(`(() => {
                const words = [...document.querySelectorAll('#app *')].filter((x) => x.textContent.trim() === 'Mina had a red kite.').at(-1);
                for (let el = words; el; el = el.parentElement) {
                  if (/auto|scroll/.test(getComputedStyle(el).overflowY)) return parseFloat(getComputedStyle(el).paddingBottom) || 0;
                }
                return 0;
              })()`);
              t.expect(inside === 0, 'The space is on the list, not on its content. Put it in the style of the content.');
            },
          },
        ],
      },
      passed: 'The text runs behind the home bar while you scroll, and the last line still comes out above it.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'An audio guide. Finish `NowPlaying()`. The blue colour must fill the **whole** screen, also behind the camera. The title `Room 12` starts below the top inset. Below the `Play` button there is the bottom inset, but at least 16. It must be right on every phone, so read the numbers with the hook. Press the dark button in the preview to change the phone.',
      file: 'NowPlaying.jsx',
      starter: `import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function NowPlaying() {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'space-between',
        backgroundColor: '#bfdbfe',
        paddingHorizontal: 20,
      }}
    >
      <Text style={{ fontSize: 28 }}>Room 12</Text>
      <Text style={{ fontSize: 28 }}>Play</Text>
    </View>
  );
}
`,
      answer: `import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function NowPlaying() {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'space-between',
        backgroundColor: '#bfdbfe',
        paddingHorizontal: 20,
        paddingTop: insets.top,
        paddingBottom: Math.max(insets.bottom, 16),
      }}
    >
      <Text style={{ fontSize: 28 }}>Room 12</Text>
      <Text style={{ fontSize: 28 }}>Play</Text>
    </View>
  );
}
`,
      alts: [
        `import * as React from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
const NowPlaying = () => {
  const { bottom } = useSafeAreaInsets();
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#bfdbfe' }}>
      <Text style={{ fontSize: 28, padding: 12 }}>Room 12</Text>
      <View style={{ flex: 1 }} />
      <Pressable style={{ marginBottom: bottom > 16 ? bottom : 16 }}><Text>Play</Text></Pressable>
    </SafeAreaView>
  );
};
export default NowPlaying;`,
        `import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
export default function NowPlaying() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: '#bfdbfe' }}>
      <View style={{ height: insets.top }} />
      <Text>Room 12</Text>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(16, insets.bottom) }}><Text>Play</Text></View>
    </View>
  );
}`,
      ],
      wrong: [
        `import { Text, View } from 'react-native';
export default function NowPlaying() {
  return (
    <View style={{ flex: 1, justifyContent: 'space-between', backgroundColor: '#bfdbfe', paddingTop: 47, paddingBottom: 34 }}>
      <Text>Room 12</Text>
      <Text>Play</Text>
    </View>
  );
}`,
        `import { Text } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
export default function NowPlaying() {
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#bfdbfe' }}>
      <Text style={{ marginTop: insets.top }}>Room 12</Text>
      <Text style={{ marginBottom: Math.max(insets.bottom, 16) }}>Play</Text>
    </SafeAreaView>
  );
}`,
        `import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
export default function NowPlaying() {
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={{ flex: 1, justifyContent: 'space-between', backgroundColor: '#bfdbfe' }}>
        <Text>Room 12</Text>
        <Text>Play</Text>
      </View>
    </SafeAreaView>
  );
}`,
      ],
      hints: [
        'First line inside the function: `const insets = useSafeAreaInsets();`',
        'Padding is **inside** the coloured box. So put the padding on the box that has the colour, and the colour still reaches the edge.',
        'The top is `paddingTop: insets.top`.',
        'The bottom is the bigger one of two numbers: `paddingBottom: Math.max(insets.bottom, 16)`.',
      ],
      run: {
        env: 'rn',
        support: ON_PHONE,
        preview: `
function Preview() {
  return <OnPhone>{typeof NowPlaying === 'function' ? <NowPlaying /> : null}</OnPhone>;
}`,
        checks: [
          {
            name: 'The colour fills the whole screen',
            run: async (t) => {
              await t.render('default');
              const outside = await t.eval(`(() => {
                const app = document.querySelector('#app');
                let el = [...app.querySelectorAll('*')].find((x) => !['', 'transparent', 'rgba(0, 0, 0, 0)'].includes(getComputedStyle(x).backgroundColor));
                if (!el) return -1;
                const num = (value) => parseFloat(value) || 0;
                let sum = num(getComputedStyle(el).marginTop) + num(getComputedStyle(el).marginBottom);
                for (el = el.parentElement; el && el !== app; el = el.parentElement) sum += num(getComputedStyle(el).paddingTop) + num(getComputedStyle(el).paddingBottom);
                return sum;
              })()`);
              t.expect(outside !== -1, 'We can’t find a box with a background colour.');
              t.expect(outside === 0, `There is ${String(outside)} of empty space **outside** the blue box, so a white strip shows. Put the space inside the coloured box.`);
            },
          },
          {
            name: 'The title is below the camera, on every phone',
            run: async (t) => {
              await t.render('default');
              await followsTop(t, 'Room 12');
            },
          },
          {
            name: 'Play is above the home bar, on every phone',
            run: async (t) => {
              await t.render('default');
              await setInsets(t, 47, 0);
              const none = await spaceAt(t, 'Bottom', 'Play');
              t.expect(none >= 16, `This phone covers nothing at the bottom. There should still be at least 16 below “Play”. There is ${none}.`);
              await setInsets(t, 47, 34);
              const some = await spaceAt(t, 'Bottom', 'Play');
              await setInsets(t, 47, 48);
              const more = await spaceAt(t, 'Bottom', 'Play');
              t.expect(more !== some, 'We took a phone with a taller bar at the bottom, and “Play” didn’t move. Use `insets.bottom`.');
              t.expect(more - some === 14, `The bottom inset grew by 14, but the space below “Play” grew by ${more - some}. The space is added more than once.`);
              t.expect(some - none === 18, `With an inset of 0 we want 16, and with 34 we want 34. The difference should be 18, but it is ${some - none}. Take the bigger number, don’t add them.`);
            },
          },
        ],
      },
      passed: 'All checks pass. It is right on phones you have never seen, because you ask the phone.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Fix title under the camera', body: 'A user wrote that the title is too close to the camera on their phone. I now use the **official insets** for the header. Works on all phones, because nothing is a fixed number.' },
      file: 'ProfileScreen.jsx',
      lang: 'jsx',
      diff: `
- import { SafeAreaView } from 'react-native-safe-area-context';
+ import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

  export default function ProfileScreen({ user }) {
+   const insets = useSafeAreaInsets();
    return (
      <SafeAreaView edges={['top']} style={styles.screen}>
-       <View style={styles.header}>
+       <View style={[styles.header, { paddingTop: insets.top }]}>
          <Text style={styles.name}>{user.name}</Text>
        </View>
        <Posts user={user} />
      </SafeAreaView>
    );
  }

  const styles = StyleSheet.create({
    screen: { flex: 1 },
    header: { paddingHorizontal: 16 },
+   name: { fontSize: 22 },
  });`,
      bug: {
        line: '{ paddingTop: insets.top }]}>',
        why: 'The `SafeAreaView` around it already adds the top inset. Now the same space is added twice.',
        miss: 'That line is fine alone. Ask: who already makes room at the top?',
        missAt: {
          'useSafeAreaInsets();': 'Reading the numbers is fine. The question is what we do with them.',
          "edges={['top']}": 'This line was here before, and it was right. It adds the space at the top. So what does the new code add?',
          'fontSize: 22': 'Only the size of the name.',
        },
      },
      questions: [
        {
          ask: 'What do people with a new iPhone (top inset 59) see?',
          right: 0,
          options: [
            ['A big empty gap of 118 above the name', '59 from the `SafeAreaView` and 59 from the new padding. On an old phone it is only 40, so it is easy to miss.'],
            ['The name is under the camera again', 'There is more space than before, not less.'],
            ['It looks right, because both use the same number', 'They use the same number, but they don’t know about each other. The two are added.'],
          ],
        },
        {
          ask: 'The user only wanted a **little** more space. What is the best fix?',
          right: 2,
          options: [
            ['`paddingTop: insets.top / 2`', 'Now the gap is different on every phone, and nobody knows why.'],
            ['Remove the `SafeAreaView` and write `paddingTop: 70`', 'That is a fixed number again. It fits one phone.'],
            ['Remove the new lines, and add `paddingTop: 8` to the header', 'The `SafeAreaView` takes care of the camera. The header adds its own small space.'],
          ],
        },
      ],
      takeaway: 'when you see `insets.top`, look **up** the tree: is there a `SafeAreaView` or a navigation header that already makes that space? One side, one owner.',
    },
  ],
  recap: {
    points: [
      'Every phone covers a different part of the screen. Read the numbers, never type them.',
      '`SafeAreaProvider` once at the top. `useSafeAreaInsets()` gives you `top`, `bottom`, `left` and `right`.',
      'Lists: put the space in `contentContainerStyle`, so the rows can scroll behind the bar.',
      '`Math.max(insets.bottom, 16)` looks good on phones with and without a home bar.',
      '`SafeAreaView` **adds** the inset to your padding. Use it or the hook for one side, not both.',
    ],
    explain: {
      ask: 'A tester sends a picture: a big empty gap at the top, only on new iPhones. What do you say?',
      answer:
        'I think the top inset is added twice. For example, a SafeAreaView makes room for the camera, and a header inside it also uses insets.top. On old phones the inset is small, so nobody notices. On new iPhones it is about 60, so the gap is about 120. I look for everything above the title that makes space at the top, and I keep only one. Navigation headers count too: they already make that space.',
    },
    sources: [
      { title: 'Safe area context docs: Usage', url: 'https://rnsac.appandflow.com/docs/usage' },
      { title: 'Safe area context docs: SafeAreaView and edges', url: 'https://rnsac.appandflow.com/docs/api/safe-area-view' },
      { title: 'Safe area context docs: useSafeAreaInsets', url: 'https://rnsac.appandflow.com/docs/api/use-safe-area-insets' },
      { title: 'React Navigation docs: Supporting safe areas', url: 'https://reactnavigation.org/docs/handling-safe-area/' },
      { title: 'React Native docs: ScrollView, contentInsetAdjustmentBehavior', url: 'https://reactnative.dev/docs/scrollview' },
      { title: 'React Native docs: SafeAreaView (outdated)', url: 'https://reactnative.dev/docs/safeareaview' },
    ],
    versions: 'Checked with React Native 0.89. Since 0.89, a list with `contentInsetAdjustmentBehavior="automatic"` takes the bigger one of your padding and the inset. Before, it added them.',
  },
};
