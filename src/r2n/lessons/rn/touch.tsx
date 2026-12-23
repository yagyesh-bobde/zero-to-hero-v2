import { X } from 'lucide-react';
import { useRef, useState } from 'react';
import { code, type Driver } from '../../engine/driver';
import { Badge, cn, Phone, Rich, useTimeouts } from '../../kit';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

/* ---------- 1. watch ---------- */

/** Where ten fingers land, counted from the middle of the icon. Example numbers. */
const TAPS = [
  [2, -3],
  [16, -4],
  [-8, 6],
  [-19, 8],
  [5, 18],
  [10, 9],
  [12, -20],
  [-15, -10],
  [26, 14],
  [-6, -17],
];
const ICON = 24;
type Setup = { id: string; name: string; sub: string; slop: number; parent?: number };
const SETUPS: Setup[] = [
  { id: 'none', name: 'Only the icon', sub: 'The icon is 24 by 24.', slop: 0 },
  { id: 'slop', name: 'With `hitSlop={12}`', sub: '12 extra on every side.', slop: 12 },
  { id: 'tight', name: '`hitSlop` in a small parent', sub: 'The box around it is 32 by 32.', slop: 12, parent: 32 },
];
/** How far from the middle a tap still counts. */
const reach = (setup: Setup) => Math.min(ICON / 2 + setup.slop, setup.parent ? setup.parent / 2 : Infinity);
const works = (setup: Setup, [x, y]: number[]) => Math.abs(x) <= reach(setup) && Math.abs(y) <= reach(setup);
const ZOOM = 3.2;
const square = (size: number) => ({ width: size * ZOOM, height: size * ZOOM, marginLeft: (-size * ZOOM) / 2, marginTop: (-size * ZOOM) / 2 });

function Watch({ done }: WatchProps) {
  const [setup, setSetup] = useState(SETUPS[0]);
  const [shown, setShown] = useState(0);
  const [results, setResults] = useState<Record<string, number>>({});
  const seen = useRef(new Set<string>());
  const { after, clear } = useTimeouts();

  const start = (next: Setup) => {
    clear();
    setSetup(next);
    setShown(0);
    TAPS.forEach((_, i) => after(150 + i * 110, () => setShown(i + 1)));
    after(150 + TAPS.length * 110, () => {
      setResults((old) => ({ ...old, [next.id]: TAPS.filter((tap) => works(next, tap)).length }));
      seen.current.add(next.id);
      if (seen.current.size === SETUPS.length) done();
    });
  };

  return (
    <div className="mx-auto grid w-full max-w-[860px] min-w-0 items-center gap-5 md:grid-cols-2 md:gap-10">
      <div className="grid min-w-0 gap-2">
        {SETUPS.map((item) => {
          const hits = results[item.id];
          return (
            <button
              key={item.id}
              type="button"
              aria-label={`Test: ${item.name.replace(/`/g, '')}`}
              aria-pressed={setup.id === item.id}
              onClick={() => start(item)}
              className={cn('flex min-h-14 min-w-0 items-center justify-between gap-3 rounded-xl border bg-card px-3.5 py-1.5 text-left transition-colors hover:bg-muted', setup.id === item.id && 'border-info-line bg-info-bg')}
            >
              <span className="min-w-0">
                <span className="block text-[15px] font-medium">
                  <Rich>{item.name}</Rich>
                </span>
                <span className="block text-sm text-soft">{item.sub}</span>
              </span>
              <Badge tone={hits === undefined ? 'plain' : hits >= 8 ? 'good' : 'bad'}>{hits === undefined ? '10 taps' : `${hits} of 10 work`}</Badge>
            </button>
          );
        })}
      </div>
      <div className="grid min-w-0 gap-2">
        <div role="img" aria-label="A close icon, made bigger, with the place where taps count" className="relative h-[172px] overflow-hidden md:h-[216px] rounded-2xl border bg-muted/50">
          {setup.parent && <div className="absolute top-1/2 left-1/2 rounded-xl border-2 border-strong bg-card" style={square(setup.parent)} />}
          <div className="absolute top-1/2 left-1/2 rounded-xl border-2 border-dashed border-info-line bg-info-bg/60 transition-all" style={square(reach(setup) * 2)} />
          <div className="absolute top-1/2 left-1/2 grid place-items-center rounded-lg border border-strong bg-card" style={square(ICON)}>
            <X aria-hidden className="size-12" />
          </div>
          {TAPS.slice(0, shown).map((tap, i) => (
            <span
              key={i}
              className={cn('absolute size-4 -translate-1/2 rounded-full border-2 border-card', works(setup, tap) ? 'bg-good' : 'bg-bad')}
              style={{ left: `calc(50% + ${tap[0] * ZOOM}px)`, top: `calc(50% + ${tap[1] * ZOOM}px)` }}
            />
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[13px] text-soft">
          <span className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-good" />works</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-bad" />nothing happens</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm border-2 border-dashed border-info-line" />taps count here</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- 2. code ---------- */

function PayPicture({ frame }: CodeViewProps<{ finger: 'Taps once' | 'Taps twice fast' | 'Slides away' }>) {
  const { busy, pressed, payments } = frame.vars ?? {};
  return (
    <Phone title="Parking" label="Parking app" height={250}>
      <span className="text-soft">Garage 4, two hours</span>
      <span className="text-xl font-semibold">6.00</span>
      <span className={cn('grid min-h-11 place-items-center rounded-xl bg-primary px-3 font-medium text-on-primary transition-opacity', pressed === 'true' && 'opacity-50', busy === 'true' && 'opacity-60')}>{busy === 'true' ? 'Paying…' : 'Pay'}</span>
      <span className="mt-auto text-center text-[13px] text-soft">Payments sent: {payments}</span>
    </Phone>
  );
}

/* ---------- 4 and 5 ---------- */

/**
 * The browser version of Pressable has no hitSlop. This one draws the extra area, and taps on it count.
 */
const SLOP = `
const RN = require('react-native');
function PressableWithSlop({ hitSlop, children, ...rest }) {
  const s = typeof hitSlop === 'number' ? { top: hitSlop, bottom: hitSlop, left: hitSlop, right: hitSlop } : { top: 0, bottom: 0, left: 0, right: 0, ...hitSlop };
  const area = { position: 'absolute', top: -s.top, bottom: -s.bottom, left: -s.left, right: -s.right, borderWidth: 1, borderStyle: 'dashed', borderColor: '#60a5fa', borderRadius: 12 };
  return (
    <RN.Pressable {...rest}>
      {(state) => (
        <>
          <RN.View style={area} dataSet={{ slop: [s.top, s.right, s.bottom, s.left].join(',') }} />
          {typeof children === 'function' ? children(state) : children}
        </>
      )}
    </RN.Pressable>
  );
}
defineModule('react-native', { ...RN, Pressable: PressableWithSlop });
const server = { calls: 0, finish: () => undefined };
const send = () => { server.calls += 1; return new Promise((resolve) => { server.finish = resolve; }); };`;

const SERVER = `
const server = { calls: 0, finish: () => undefined };
const send = () => { server.calls += 1; return new Promise((resolve) => { server.finish = resolve; }); };`;

/** Puts a finger down on the button and leaves it there. */
async function fingerDown(t: Driver) {
  await t.eval("document.querySelector('#app [tabindex]').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0, buttons: 1 }))");
  await t.sleep(120);
}
/** Taps the button, whatever it says right now. */
const tapAgain = (t: Driver) => t.eval("void document.querySelector('#app [tabindex]')?.click()");
/** The lowest opacity on the button or inside it. */
const seeThrough = (t: Driver) => t.eval("Math.min(...[...document.querySelectorAll('#app [tabindex], #app [tabindex] *')].map((el) => Number(getComputedStyle(el).opacity || 1)))");

export const lesson: Lesson = {
  id: 'touch',
  goal: 'make buttons that are easy to hit, never fire twice, and never fire by accident.',
  words: [
    ['Press', 'A finger goes down on something and comes up again, still on it. Only then `onPress` runs.'],
    ['hitSlop', 'Extra room around a button where taps also count. Nobody can see it.'],
    ['Pressed', 'The time while the finger is down. You can show it, so people feel that the app noticed them.'],
    ['pt and dp', 'The units for sizes on a screen: pt on iOS, dp on Android. A plain number in a style uses them.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Ten taps on a small icon',
      intro: 'Fingers are big, and they often land next to the icon. Test all **three** setups. Each one gets the **same** ten taps.',
      View: Watch,
      takeaway: 'A 24 by 24 icon misses most taps. `hitSlop` gives it more room, and the icon looks the same. But the extra room **stops at the edge of the parent**. In a small parent, most of it is lost.',
      simulated: 'The ten taps are example taps. The rule for what counts is the one from the React Native docs.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A button that pays for parking. Paying takes a moment. Change what the finger does, and watch `busy` and `pressed`.',
      file: 'PayButton.jsx',
      lang: 'jsx',
      code: `
export default function PayButton({ pay }) {
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    try {
      await pay();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Pressable
      onPress={start}
      disabled={busy}
      hitSlop={8}
      style={({ pressed }) => [styles.pay, pressed && styles.dim]}
    >
      <Text>{busy ? 'Paying…' : 'Pay'}</Text>
    </Pressable>
  );
}`,
      controls: { finger: choice('What the finger does', ['Taps once', 'Taps twice fast', 'Slides away']) },
      frames: ({ finger }) => {
        const down = [
          { at: 'hitSlop', say: 'The button is 40 tall. `hitSlop={8}` adds 8 on every side, so for a finger it is 56 tall. It looks the same.', vars: { busy: 'false', pressed: 'false', payments: '0' } },
          { at: 'pressed && styles.dim', say: 'The finger goes down. `style` can be a function: it gets `pressed`, and we make the button paler. The person feels “it noticed me”. Nothing is paid yet.', vars: { busy: 'false', pressed: 'true', payments: '0' } },
        ];
        if (finger === 'Slides away') {
          return [
            ...down,
            { at: 'pressed && styles.dim', say: 'The finger slides far off the button. `pressed` is `false` again, and the button looks normal.', vars: { busy: 'false', pressed: 'false', payments: '0' } },
            { at: 'onPress={start}', say: 'The finger comes up, but not on the button. So `onPress` does **not** run. That is how people change their mind.', vars: { busy: 'false', pressed: 'false', payments: '0' } },
          ];
        }
        const second = { at: 'disabled={busy}', say: 'Here is the second tap. The button is off, so nothing happens. Without this line, the person would pay twice.', vars: { busy: 'true', pressed: 'false', payments: '1' } };
        return [
          ...down,
          { at: 'onPress={start}', say: 'The finger comes up, still on the button. Now it counts as a press, and `start` runs.', vars: { busy: 'false', pressed: 'false', payments: '0' } },
          { at: 'setBusy(true)', say: 'This comes **first**, before any waiting. It asks React to draw again, with the button off.', vars: { busy: 'false', pressed: 'false', payments: '0' } },
          { at: 'await pay()', say: 'We send the payment. Now `start` waits for the answer, so React gets its turn: it draws, and the button turns off.', vars: { busy: 'true', pressed: 'false', payments: '1' } },
          ...(finger === 'Taps twice fast' ? [second] : []),
          { at: "busy ? 'Paying…'", say: 'While we wait, the button says “Paying…”. People see that something is going on, and don’t tap again.', vars: { busy: 'true', pressed: 'false', payments: '1' } },
          { at: 'setBusy(false)', say: 'The answer is here. `finally` also runs when the payment fails, so the button never stays off forever.', vars: { busy: 'false', pressed: 'false', payments: '1' } },
        ];
      },
      View: PayPicture,
      more: {
        title: 'How big is big enough?',
        body: 'Apple asks for at least **44 by 44 pt**. Google asks for at least **48 by 48 dp**. If you make it 48 you are fine on both. You get there with the size itself, with `hitSlop`, or with both together.',
        lang: 'jsx',
        code: `
// 24 + 12 + 12 = 48
<Pressable hitSlop={12} onPress={close}>
  <CloseIcon size={24} />
</Pressable>`,
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'A card opens a recipe. The heart inside the card saves it. Someone taps the heart. What runs?',
          code: `
<Pressable onPress={openRecipe}>
  <Text>Lemon cake</Text>
  <Pressable onPress={saveRecipe}>
    <Heart />
  </Pressable>
</Pressable>`,
          lang: 'jsx',
          right: 1,
          options: [
            ['Both: it saves, then it opens', 'That is how clicks work on a web page: the outer one hears it too. In React Native only one part gets the touch.'],
            ['Only `saveRecipe`', 'The deepest part under the finger gets the touch, and it keeps it. The card hears nothing.'],
            ['Only `openRecipe`, because the card is bigger', 'Size doesn’t matter. React Native asks the innermost part first.'],
          ],
        },
        {
          ask: 'A list of rows. Each row opens on `onPress`. Someone puts a finger on a row and drags to scroll. What happens?',
          right: 2,
          options: [
            ['The row opens when the finger comes up', 'That would open a screen every time you scroll. The list prevents it.'],
            ['The list can’t scroll, because the row has the touch', 'The row has it at first. But the list may take it over, and it does.'],
            ['The list takes over the touch, and the row doesn’t open', 'The row looks pressed for a moment. Then the list starts to scroll, and the press is cancelled.'],
          ],
        },
        {
          ask: 'An agent wrote this guard. Someone taps **Send** twice, fast. What happens?',
          code: `
const send = async () => {
  await checkLogin();
  setBusy(true);
  await sendGift();
};
<Pressable onPress={send} disabled={busy}>`,
          lang: 'jsx',
          right: 0,
          options: [
            ['The gift is sent twice', 'The button turns off only **after** the login check. Until then, a second tap still counts.'],
            ['It is sent once, because of `disabled`', '`disabled` works, but it comes too late. `setBusy(true)` must be the first line.'],
            ['Nothing is sent', 'Both taps wait for the login check, and then both go on.'],
          ],
        },
        {
          ask: '**Edit** and **Delete** sit next to each other, 4 apart. Both have `hitSlop={20}`. Delete comes last in the code. Someone taps the right edge of Edit. What runs?',
          right: 1,
          options: [
            ['Edit, because the finger is on it', 'The invisible room of Delete also covers that spot. And Delete lies on top.'],
            ['Delete', 'The two areas overlap. The one that comes later in the code lies on top, so it wins. Big `hitSlop` needs space between buttons.'],
            ['Both of them', 'Only one part gets a touch. Never two.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A playlist has a small **×** to remove a song. It is 28 by 28 (that is in the style `icon`). Make it at least **48 by 48** for a finger. It must turn off while the song is being removed. In our preview, a dashed line shows the `hitSlop`, and you can tap there too.',
      file: 'RemoveSong.jsx',
      lang: 'jsx',
      code: `
import { useState } from 'react';
import { Pressable, Text } from 'react-native';

export default function RemoveSong({ remove }) {
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    await remove();
    setBusy(false);
  };
  return (
    <Pressable
      accessibilityLabel="Remove song"
      onPress={start}
      disabled={[[off]]}
      hitSlop={[[room]]}
      style={(state) => ({
        opacity: state.[[down]] ? 0.3 : 1,
      })}
    >
      <Text style={icon}>×</Text>
    </Pressable>
  );
}`,
      gaps: {
        off: {
          answer: 'busy',
          alts: ['busy === true', '!!busy'],
          hint: 'It should be off while we wait. Which state says that we are waiting?',
          say: (v) => (v === '!busy' ? 'That is the wrong way round. Now it is off when nothing happens.' : v === 'true' ? 'Now it is always off. Use the state that says we are waiting.' : undefined),
        },
        room: {
          answer: '10',
          alts: ['12', '{ top: 10, bottom: 10, left: 10, right: 10 }'],
          hint: '48 minus 28 is 20. Half of it goes on each side.',
          say: (v) => (v === '20' ? '20 is the total. `hitSlop` adds its number on **every** side, so half is enough. It works, but it may cover a neighbour.' : v === '48' ? '`hitSlop` is only the **extra** part on each side, not the whole size.' : undefined),
        },
        down: {
          answer: 'pressed',
          hint: 'The word for “the finger is on it right now”.',
          say: (v) => (v === 'active' || v === 'hover' ? 'That is a word from CSS. React Native calls it something else.' : undefined),
        },
      },
      wrong: { off: 'false', room: '4', down: 'active' },
      run: {
        env: 'rn',
        support: `${SLOP}
const icon = { width: 28, fontSize: 24, lineHeight: 28, textAlign: 'center' };`,
        preview: `
import { View, Text } from 'react-native';
function Song({ name, onGone }) {
  const [sent, setSent] = React.useState(0);
  const remove = () => {
    setSent((n) => n + 1);
    return new Promise((resolve) => setTimeout(resolve, 1200));
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingRight: 14, borderBottomWidth: 1, borderColor: '#e4e4e7' }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: 16, fontWeight: '600' }}>{name}</Text>
        <Text style={{ fontSize: 13, color: '#52525b' }}>Asked to remove: {sent}×</Text>
      </View>
      {typeof RemoveSong === 'function' ? <RemoveSong remove={remove} /> : null}
    </View>
  );
}
function Preview() {
  return (
    <View style={{ flex: 1, paddingTop: 54, paddingHorizontal: 18, backgroundColor: '#fff' }}>
      <Text style={{ fontSize: 24, fontWeight: '700', marginBottom: 8 }}>Road trip</Text>
      <Song name="Blue Lorry" />
      <Song name="Two Lakes" />
      <Song name="Slow Train" />
      <Text style={{ marginTop: 16, fontSize: 14, color: '#52525b' }}>Tap an × twice, fast. It should ask only once.</Text>
    </View>
  );
}`,
        checks: [
          {
            name: 'A fast second tap does nothing',
            run: async (t) => {
              await t.render('default', { remove: code('send') });
              await tapAgain(t);
              const first = await t.eval('server.calls');
              t.expect(first === 1, 'One tap should ask the server to remove the song. It didn’t.');
              await tapAgain(t);
              const calls = await t.eval('server.calls');
              t.expect(calls === 1, `Two fast taps asked the server ${String(calls)} times. The button must be off while it waits.`);
            },
          },
          {
            name: 'It works again after the answer',
            run: async (t) => {
              await t.render('default', { remove: code('send') });
              await tapAgain(t);
              await t.eval('server.finish()');
              await tapAgain(t);
              t.expect((await t.eval('server.calls')) === 2, 'The first answer came back, but the button is still off.');
            },
          },
          {
            name: 'A finger has at least 48 by 48',
            run: async (t) => {
              await t.render('default', { remove: code('send') });
              const sides = String(await t.attr('css:[data-slop]', 'data-slop')).split(',').map(Number);
              const tall = 28 + sides[0] + sides[2];
              const wide = 28 + sides[1] + sides[3];
              t.expect(tall >= 48 && wide >= 48, `For a finger the button is now ${wide || 28} by ${tall || 28}. It should be at least 48 by 48.`);
            },
          },
          {
            name: 'It gets paler while the finger is on it',
            run: async (t) => {
              await t.render('default', { remove: code('send') });
              t.expect((await seeThrough(t)) === 1, 'It is pale even without a finger.');
              await fingerDown(t);
              t.expect(Number(await seeThrough(t)) < 1, 'A finger is on the button, and it looks the same as before.');
            },
          },
        ],
      },
      passed: 'The × looks as small as before, but it is easy to hit, and two fast taps count as one.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'A library app. Build `ReserveButton({ reserve })`: one `Pressable` with a `Text`, and `minHeight: 48`. It says `Reserve`. A tap calls `reserve()`, which gives you a promise. While you wait it says `Reserving…`. After that it says `Reserved`. More taps must **never** call `reserve` again. While a finger is on it, its `opacity` is `0.6`.',
      file: 'ReserveButton.jsx',
      starter: `import { useState } from 'react';
import { Pressable, Text } from 'react-native';

export default function ReserveButton({ reserve }) {
  // 'Reserve', then 'Reserving…', then 'Reserved'
  const [label, setLabel] = useState('Reserve');

  return (
    <Pressable
      style={{ minHeight: 48, backgroundColor: '#dbeafe', padding: 14 }}
    >
      <Text>{label}</Text>
    </Pressable>
  );
}
`,
      answer: `import { useState } from 'react';
import { Pressable, Text } from 'react-native';

export default function ReserveButton({ reserve }) {
  const [label, setLabel] = useState('Reserve');
  const start = async () => {
    setLabel('Reserving…');
    await reserve();
    setLabel('Reserved');
  };
  return (
    <Pressable
      onPress={start}
      disabled={label !== 'Reserve'}
      style={({ pressed }) => ({
        minHeight: 48,
        backgroundColor: '#dbeafe',
        padding: 14,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Text>{label}</Text>
    </Pressable>
  );
}
`,
      alts: [
        `import * as React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
const styles = StyleSheet.create({ box: { height: 52, justifyContent: 'center' }, down: { opacity: 0.6 } });
const ReserveButton = (props) => {
  const [busy, setBusy] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const [finger, setFinger] = React.useState(false);
  const started = React.useRef(false);
  function press() {
    if (started.current) return;
    started.current = true;
    setBusy(true);
    props.reserve().then(() => { setBusy(false); setReady(true); });
  }
  return (
    <Pressable onPressIn={() => setFinger(true)} onPressOut={() => setFinger(false)} style={[styles.box, finger && styles.down]} onPress={press}>
      <Text>{ready ? 'Reserved' : busy ? 'Reserving…' : 'Reserve'}</Text>
    </Pressable>
  );
};
export default ReserveButton;`,
      ],
      wrong: [
        `import { useState } from 'react';
import { Pressable, Text } from 'react-native';
export default function ReserveButton({ reserve }) {
  const [label, setLabel] = useState('Reserve');
  const start = async () => {
    setLabel('Reserving…');
    await reserve();
    setLabel('Reserved');
  };
  return (
    <Pressable onPress={start} style={({ pressed }) => ({ minHeight: 48, opacity: pressed ? 0.6 : 1 })}>
      <Text>{label}</Text>
    </Pressable>
  );
}`,
        `import { useState } from 'react';
import { Pressable, Text } from 'react-native';
export default function ReserveButton({ reserve }) {
  const [label, setLabel] = useState('Reserve');
  const start = async () => {
    await reserve();
    setLabel('Reserved');
  };
  return (
    <Pressable onPress={start} disabled={label !== 'Reserve'} style={{ minHeight: 48 }}>
      <Text>{label}</Text>
    </Pressable>
  );
}`,
      ],
      hints: [
        'Write a function `start` that is `async`. Inside: set the label to `Reserving…`, then `await reserve()`, then set it to `Reserved`.',
        'The first `setLabel` must come **before** the `await`. Give `start` to `onPress`.',
        'Turn the button off as soon as it is not `Reserve` any more: `disabled={label !== \'Reserve\'}`',
        '`style` can be a function: `style={({ pressed }) => ({ minHeight: 48, opacity: pressed ? 0.6 : 1 })}`',
      ],
      run: {
        env: 'rn',
        support: SERVER,
        preview: `
import { View, Text } from 'react-native';
function Preview() {
  const [calls, setCalls] = React.useState(0);
  const reserve = () => {
    setCalls((n) => n + 1);
    return new Promise((resolve) => setTimeout(resolve, 1500));
  };
  return (
    <View style={{ flex: 1, paddingTop: 54, paddingHorizontal: 18, gap: 10, backgroundColor: '#fff' }}>
      <Text style={{ fontSize: 24, fontWeight: '700' }}>The Glass Garden</Text>
      <Text style={{ fontSize: 15, color: '#52525b' }}>A novel. One copy is on the shelf.</Text>
      {typeof ReserveButton === 'function' ? <ReserveButton reserve={reserve} /> : null}
      <Text style={{ marginTop: 'auto', marginBottom: 30, fontSize: 14, color: '#52525b' }}>reserve() was called {calls}×</Text>
    </View>
  );
}`,
        checks: [
          {
            name: 'The words change: Reserve, Reserving…, Reserved',
            run: async (t) => {
              await t.render('default', { reserve: code('send') });
              t.expect((await t.text()) === 'Reserve', `At the start it says “${await t.text()}”. It should say “Reserve”.`);
              await t.click('Reserve');
              t.expect((await t.eval('server.calls')) === 1, 'A tap should call `reserve()` once.');
              t.expect((await t.text()) === 'Reserving…', `While we wait it says “${await t.text()}”. It should say “Reserving…”.`);
              await t.eval('server.finish()');
              t.expect((await t.text()) === 'Reserved', `After the answer it says “${await t.text()}”. It should say “Reserved”.`);
            },
          },
          {
            name: 'More taps never reserve again',
            run: async (t) => {
              await t.render('default', { reserve: code('send') });
              await t.click('Reserve');
              await tapAgain(t);
              const calls = Number(await t.eval('server.calls'));
              t.expect(calls > 0, 'The first tap should call `reserve()`.');
              t.expect(calls === 1, `Two fast taps called \`reserve()\` ${calls} times.`);
              await t.eval('server.finish()');
              await tapAgain(t);
              t.expect((await t.eval('server.calls')) === 1, 'It already says “Reserved”, but another tap calls `reserve()` again.');
            },
          },
          {
            name: 'It is at least 48 tall',
            run: async (t) => {
              await t.render('default', { reserve: code('send') });
              const tall = await t.eval("Math.max(0, ...[...document.querySelectorAll('#app [tabindex]')].flatMap((el) => [parseFloat(getComputedStyle(el).minHeight) || 0, parseFloat(getComputedStyle(el).height) || 0]))");
              t.expect(Number(tall) >= 48, 'The `Pressable` is not at least 48 tall. Give it `minHeight: 48`.');
            },
          },
          {
            name: 'It shows the finger',
            run: async (t) => {
              await t.render('default', { reserve: code('send') });
              t.expect((await seeThrough(t)) === 1, 'Without a finger the button should not be pale.');
              await fingerDown(t);
              const now = await seeThrough(t);
              t.expect(Math.abs(Number(now) - 0.6) < 0.01, `A finger is on the button, and its opacity is ${String(now)}. It should be 0.6.`);
            },
          },
        ],
      },
      passed: 'All checks pass. People see each step, and one book is reserved, not three.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Make the delete button feel faster', body: 'The delete button felt slow, so it now reacts **right away**. I also made it easier to hit. Tested by tapping it many times: it is much faster.' },
      file: 'EpisodeRow.jsx',
      lang: 'jsx',
      diff: `
  export default function EpisodeRow({ episode, play, remove }) {
    return (
      <View style={styles.row}>
        <Pressable
          onPress={() => play(episode.id)}
+         style={styles.title}
        >
          <Text>{episode.title}</Text>
        </Pressable>
        <Pressable
          accessibilityLabel="Delete download"
-         onPress={() => remove(episode.id)}
+         onPressIn={() => remove(episode.id)}
+         hitSlop={12}
        >
          <TrashIcon size={24} />
        </Pressable>
      </View>
    );
  }`,
      bug: {
        line: 'onPressIn={() => remove(episode.id)}',
        why: '`onPressIn` runs when the finger goes **down**. It doesn’t wait to see if the person really taps, or only scrolls.',
        miss: 'That line is fine. Ask: when exactly does each button do its job?',
        missAt: {
          'hitSlop={12}': 'Good idea, in fact: 24 + 12 + 12 = 48. It does make the bug worse, because more fingers land here. But another line is the cause.',
          'play(episode.id)': 'Playing waits for a full tap. That is right.',
          'style={styles.title}': 'Only the look of the title. It can’t delete anything.',
        },
      },
      questions: [
        {
          ask: 'Who gets hurt first?',
          right: 0,
          options: [
            ['People who scroll the list and start with a finger on the bin', 'The finger goes down, and the download is gone before the list even moves.'],
            ['People who tap the bin twice', 'The row is already gone after the first touch. The problem starts earlier than that.'],
            ['Nobody. A touch on the bin means “delete”', 'Not yet. It can also be the start of a scroll, or a finger that slides away because the person changed their mind.'],
          ],
        },
        {
          ask: 'The button should still feel fast. What is the best fix?',
          right: 2,
          options: [
            ['Keep `onPressIn`, and wait 200 ms before deleting', 'A slow scroll still deletes. And now it is slower too.'],
            ['Use `onLongPress`', 'It is safer, but nobody will guess that they must hold the bin.'],
            ['Go back to `onPress`, and show `pressed` in the style', 'People feel the button right away, because it changes its look. The deleting waits for a real tap.'],
          ],
        },
      ],
      takeaway: 'when you see `onPressIn`, ask: **is it OK if this runs by accident?** For a look or a sound, yes. For deleting, paying or sending, no.',
    },
  ],
  recap: {
    points: [
      '`onPress` runs when the finger comes **up**, still on the button. `onPressIn` runs when it goes down.',
      'Make every button at least 48 by 48 for a finger. `hitSlop` adds room on every side, but only inside the parent.',
      'Turn the button off **before** you wait: `setBusy(true)` first, then `await`.',
      'Only one part gets a touch: the innermost one. A list can take the touch over when it starts to scroll.',
      'Show `pressed`, so people feel that the app noticed them.',
    ],
    explain: {
      ask: 'Support says: “some people paid twice”. The button has `disabled={busy}`. Where do you look?',
      answer:
        'I look at when busy becomes true. If there is an await before setBusy(true), the button stays on for that time, and a fast second tap starts a second payment. So setBusy(true) must be the very first line. I also check finally, so that the button comes back when the payment fails. And the server should refuse the same payment twice, because a phone can lose its connection and try again.',
    },
    sources: [
      { title: 'React Native docs: Pressable', url: 'https://reactnative.dev/docs/pressable' },
      { title: 'React Native docs: Gesture responder system, who gets a touch', url: 'https://reactnative.dev/docs/gesture-responder-system' },
      { title: 'React Native docs: Handling touches', url: 'https://reactnative.dev/docs/handling-touches' },
      { title: 'Apple: Buttons, at least 44 by 44 pt', url: 'https://developer.apple.com/design/human-interface-guidelines/buttons' },
      { title: 'Google: Touch target size, at least 48 by 48 dp', url: 'https://support.google.com/accessibility/android/answer/7101858' },
    ],
    versions: 'Checked with React Native 0.89.',
  },
};
