import { useState } from 'react';
import { Badge, Btn, cn, Lanes, Note, Phone, Rich, useTimeouts, type Block } from '../../kit';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

/* ---------- watch ---------- */

type Fate = 'looked' | 'kept' | 'dropped';
type Mode = { id: string; button: string; fate: (picture: number) => Fate; story: string };

const PICTURES = 12;
const MODES: Mode[] = [
  {
    id: 'quick',
    button: 'Quick work: 10 ms',
    fate: () => 'looked',
    story: 'The work is done long before the next picture comes. The app looks at **every** picture, and the frame stays on the butterfly.',
  },
  {
    id: 'slow',
    button: 'Slow work: 90 ms',
    fate: (n) => (n % 3 === 0 ? 'looked' : 'dropped'),
    story: 'While the app works on one picture, the next two arrive. Nobody has time for them, so they are **dropped**. The frame is always a bit late.',
  },
  {
    id: 'kept',
    button: 'Quick, but never let go',
    fate: (n) => (n < 3 ? 'kept' : 'dropped'),
    story: 'The app kept the first pictures and never gave them back. Now the camera has no empty place for a new one. The frame is **stuck**, and there is no error on the screen.',
  },
];
const LOOK: Record<Fate, string> = {
  looked: 'border-good-line bg-good-bg text-good',
  kept: 'border-warn-line bg-warn-bg text-warn',
  dropped: 'border-dashed border-strong text-soft',
};
const placeOf = (picture: number) => ({ left: 8 + picture * 6.2, top: 34 + Math.sin(picture / 1.8) * 22 });

function Watch({ done }: WatchProps) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [now, setNow] = useState(0);
  const [running, setRunning] = useState(false);
  const [seen, setSeen] = useState<string[]>([]);
  const { after, clear } = useTimeouts();

  const start = (next: Mode) => {
    clear();
    setMode(next);
    setNow(0);
    setRunning(true);
    for (let i = 1; i < PICTURES; i += 1) after(i * 280, () => setNow(i));
    after(PICTURES * 280, () => {
      setRunning(false);
      const all = [...new Set([...seen, next.id])];
      setSeen(all);
      if (all.length === MODES.length) done();
    });
  };

  const fates = Array.from({ length: PICTURES }, (_, i) => mode?.fate(i));
  const lastLook = fates.reduce<number>((last, fate, i) => (i <= now && fate && fate !== 'dropped' ? i : last), 0);
  const butterfly = placeOf(now);
  const box = placeOf(lastLook);
  const onTarget = lastLook === now;
  return (
    <div className="grid items-center gap-5 sm:grid-cols-[250px_minmax(0,1fr)]">
      <Phone label="Butterfly finder app" height={236}>
        <div className="relative -m-3 flex-1 overflow-hidden bg-info-bg">
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 border-t border-good-line bg-good-bg" />
          <span aria-hidden className="absolute text-3xl transition-all duration-200 ease-linear" style={{ left: `${butterfly.left}%`, top: `${butterfly.top}%` }}>
            🦋
          </span>
          {mode && (
            <span
              className={cn('absolute -mt-1.5 -ml-1.5 h-12 w-12 rounded-lg border-[3px] transition-all duration-200 ease-linear', onTarget ? 'border-good' : 'border-bad')}
              style={{ left: `${box.left}%`, top: `${box.top}%` }}
            />
          )}
          <span className="absolute inset-x-0 bottom-2 text-center text-[13px] font-medium">{mode ? (onTarget ? 'Found it' : 'The frame is behind') : 'Butterfly finder'}</span>
        </div>
      </Phone>
      <div className="grid min-w-0 gap-3">
        <div className="grid gap-2">
          {MODES.map((one) => (
            <Btn key={one.id} variant={mode?.id === one.id ? 'soft' : 'outline'} onClick={() => start(one)} disabled={running}>
              {one.button}
            </Btn>
          ))}
        </div>
        <div className="grid gap-1.5">
          <span className="text-xs font-medium text-soft">Pictures from the camera, one every 33 ms</span>
          <ol aria-label="Pictures from the camera" className="grid grid-cols-12 gap-1">
            {fates.map((fate, i) => (
              <li key={i} className={cn('h-8 rounded border', mode && i <= now && fate ? LOOK[fate] : 'border-border bg-muted/50')}>
                <span className="sr-only">{mode && i <= now ? fate : 'not here yet'}</span>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="good">looked at</Badge>
            <Badge tone="warn">kept</Badge>
            <Badge className="border-dashed border-strong bg-card text-soft">dropped</Badge>
          </div>
        </div>
        <div className="min-h-[122px]">
          <Note live>
            <Rich>{mode && !running ? mode.story : mode ? 'Watch the frame around the butterfly.' : 'Pick how long the app works on each picture.'}</Rich>
          </Note>
        </div>
      </div>
    </div>
  );
}

/* ---------- code picture ---------- */

const SPAN = 100;
function Threads({ values, index, isLast }: CodeViewProps<{ picture: '7' | '9'; sees: 'a code' | 'a white wall' }>) {
  const looks = values.picture === '9';
  const found = looks && values.sees === 'a code';
  const camera: Block[] = [
    { at: 2, len: looks ? 24 : 5, text: looks ? 'find code' : '', tone: looks ? 'info' : 'plain' },
    { at: 35, len: 5, text: '', tone: 'plain' },
    { at: 68, len: 5, text: '', tone: 'plain' },
  ];
  const now = isLast ? SPAN : Math.min(26, 2 + index * 5);
  return (
    <Lanes
      label="Which thread works when"
      span={SPAN}
      now={now}
      lanes={[
        { name: 'Camera thread: three pictures', blocks: camera },
        { name: 'JS thread: your React code', blocks: found ? [{ at: 28, len: 20, text: 'setCode', tone: 'good' }] : [] },
      ]}
    />
  );
}

/* ---------- stand-ins for the exercises ---------- */

// A pretend camera: 30 pictures a second, and only three places to keep them.
const CAMERA = `
import * as RN from 'react-native';
const cam = { sent: 0, dropped: 0, looked: 0, crossed: 0, held: 0, on: false, scene: () => (cam.sent % 90 < 45 ? 'Oak' : 'Maple') };
function takePicture(outputs) {
  cam.sent += 1;
  if (cam.held >= 3) { cam.dropped += 1; return; }
  let mine = true;
  cam.held += 1;
  const frame = { leaf: cam.scene(), dispose() { if (mine) { mine = false; cam.held -= 1; } } };
  outputs.forEach((output) => output.onFrame(frame));
}
function findLeaf(frame) {
  cam.looked += 1;
  return frame.leaf;
}
function Camera({ style, isActive, outputs = [] }) {
  const latest = React.useRef(outputs);
  latest.current = outputs;
  const [, draw] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => {
    cam.on = Boolean(isActive);
    if (!isActive) return undefined;
    const timer = setInterval(() => {
      const before = cam.scene();
      takePicture(latest.current);
      if (cam.scene() !== before || cam.sent === 1) draw();
    }, 33);
    return () => { cam.on = false; clearInterval(timer); };
  }, [isActive]);
  const oak = cam.scene() === 'Oak';
  return (
    <RN.View style={[{ backgroundColor: isActive ? '#dcefdc' : '#27272a', alignItems: 'center', justifyContent: 'center' }, style]}>
      <RN.Text style={{ fontSize: 84 }}>{isActive ? (oak ? '🍂' : '🍁') : ''}</RN.Text>
      {isActive ? null : <RN.Text style={{ color: '#fff' }}>The camera is off</RN.Text>}
    </RN.View>
  );
}
defineModule('react-native-vision-camera', { Camera, useFrameOutput: (options) => options });
defineModule('react-native-worklets', {
  createSynchronizable: (first) => {
    let value = first;
    return { getDirty: () => value, setDirty: (next) => { value = next; }, getBlocking: () => value, setBlocking: (next) => { value = typeof next === 'function' ? next(value) : next; } };
  },
  scheduleOnRN: (fn, ...args) => { cam.crossed += 1; fn(...args); },
});
`;

export const lesson: Lesson = {
  id: 'camera-frames',
  goal: 'ask for an app that understands what the camera sees, and spot the code that makes it slow, stuck or hot.',
  words: [
    ['Frame', 'One picture from the running camera. A phone often sends 30 of them every second.'],
    ['Frame output', 'The place where VisionCamera gives you each frame. Before version 5 it was called a “frame processor”.'],
    ['Worklet', 'A small JavaScript function that can run on another thread. The word `\'worklet\'` in its first line marks it.'],
    ['Dropped frame', 'A picture that nobody looked at, because the app was still busy.'],
    ['Dispose', 'To give a frame back, so the camera can use its memory again.'],
    ['Synchronizable', 'A small box with a value that every thread can read and change.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Keep up with the camera',
      intro: 'An app can look at what the camera sees **while it is running**: find a code, a face, a plant. But a new picture comes every 33 milliseconds. Press each button and watch the frame around the butterfly.',
      View: Watch,
      takeaway: 'You have about **33 ms** for each picture. If you need more, pictures are dropped. That is fine, as long as you **give each picture back**. If you don’t, everything stops.',
      simulated: 'This is a slow-motion model with example times. Real cameras keep a few pictures too, but the exact number differs from phone to phone.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A museum app reads the QR code next to a painting. It uses `react-native-vision-camera` version 5, which works on **Android and iOS**. The screen opens only after the person has said yes to the camera.',
      file: 'PaintingScanner.jsx',
      lang: 'jsx',
      code: `
const count = createSynchronizable(0, { fixedType: true });
export default function PaintingScanner({ isOpen, setCode }) {
  const reader = useBarcodeScanner({ barcodeFormats: ['qr-code'] });
  const frames = useFrameOutput({
    onFrame(frame) {
      'worklet';
      try {
        const n = count.getDirty() + 1;
        count.setDirty(n);
        if (n % 3 !== 0) return;
        const [code] = reader.scanCodes(frame);
        if (code) scheduleOnRN(setCode, code.rawValue);
      } finally {
        frame.dispose();
      }
    },
  });
  return (
    <Camera style={{ flex: 1 }} device="back"
      isActive={isOpen} outputs={[frames]} />
  );
}`,
      controls: {
        picture: choice('This is picture number', ['9', '7']),
        sees: choice('The camera sees', ['a code', 'a white wall']),
      },
      frames: ({ picture, sees }) => {
        const start = [
          { at: 'isActive={isOpen}', say: 'The camera runs only while this screen is open. Each new picture goes to `frames`.', vars: { thread: 'JS', picture } },
          { at: "'worklet';", say: 'This word sends `onFrame` to the **camera’s own thread**. Your React code and your taps don’t have to wait for it.', vars: { thread: 'camera', picture } },
          { at: 'count.setDirty(n)', say: 'We count the pictures. A normal variable would not do: each thread has its own copy. This box is **shared**.', vars: { thread: 'camera', n: picture } },
        ];
        const end = {
          at: 'frame.dispose()',
          say: '`finally` runs **always**, also after a `return` or an error. We give the picture back, and the camera can use its memory again.',
          vars: { thread: 'camera', picture: 'given back' },
        };
        if (picture === '7') {
          return [...start, { at: 'if (n % 3 !== 0) return', say: '7 can’t be divided by 3, so we skip this one. We look at every **third** picture. That is still 10 looks a second, with a third of the work.', vars: { thread: 'camera', n: '7' } }, end];
        }
        return [
          ...start,
          { at: 'if (n % 3 !== 0) return', say: '9 can be divided by 3, so we look at this one.', vars: { thread: 'camera', n: '9' } },
          {
            at: 'reader.scanCodes(frame)',
            say: sees === 'a code' ? 'The heavy work is done by **native code**, not by JavaScript. It gives back a short list with one code in it.' : 'The native code looks at the whole picture. There is no code on a white wall, so the list is empty.',
            vars: { thread: 'camera', code: sees === 'a code' ? 'painting-12' : 'undefined' },
          },
          {
            at: 'scheduleOnRN(setCode',
            say: sees === 'a code' ? 'We send only a **short text** to React, never the picture. The same text again doesn’t change the state, so the screen stays calm.' : 'Nothing was found, so nothing is sent. React doesn’t even know that this picture existed.',
            vars: { thread: 'camera', 'sent to React': sees === 'a code' ? 'painting-12' : 'nothing' },
          },
          end,
        ];
      },
      View: Threads,
      more: {
        title: 'Do I need my own frame code at all?',
        body: 'Often not. For one single scan, `react-native-data-scanner` opens the scanner that comes with the system. On Android that needs Google Play services, but no camera permission. On iPhone it needs iOS 16. The library is small and new (2026). For codes in your own design, `useBarcodeScannerOutput` does the frame part for you. Write your own `onFrame` for faces, plants, hands or text, and let a native library do the looking. Is the work slower than 33 ms? Ask for an **async runner**: it says “busy” and you drop that picture.',
        code: `const runner = useAsyncRunner();
// inside onFrame:
const taken = runner.runAsync(() => {
  'worklet';
  findPlant(frame);
  frame.dispose();
});
if (!taken) frame.dispose();`,
      },
      simulated: 'The times in the drawing are examples. Your browser doesn’t open a camera here.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'The camera sends 30 pictures a second. Your `onFrame` needs **100 ms** for each one. What do you get, with the normal settings?',
          right: 1,
          options: [
            ['All 30, but a little later', 'Then the waiting line would grow and grow, until the memory is full. By default VisionCamera doesn’t make a line.'],
            ['About 10 looks a second. The other pictures are dropped', 'One look takes as long as three pictures. New pictures that come while you work are thrown away.'],
            ['An error, because 100 is more than 33', 'Being slow is allowed. The person only sees a box or an answer that comes late.'],
          ],
        },
        {
          ask: 'This runs for every picture, and the camera looks at an empty desk. How often does the screen draw?',
          code: `
const codes = reader.scanCodes(frame);
scheduleOnRN(setCodes, codes.map((c) => c.rawValue));`,
          lang: 'js',
          right: 2,
          options: [
            ['Never, the list is always empty', 'It is always empty, but it is a **new** empty list each time. React compares lists by identity, not by what is inside.'],
            ['Once', 'That would be true for a text like `\'\'`. A new array is always “different” for React.'],
            ['Up to 30 times a second', 'Every picture makes a new array, so React draws again, for nothing. Send a short text, and only when it is new.'],
          ],
        },
        {
          ask: 'A visitor scans a code, and the page of the painting opens **on top of** the scanner. The scanner still has `isActive={true}`. What happens?',
          right: 0,
          options: [
            ['The camera keeps running, and the phone gets warm', 'The scanner is still alive under the new page. It uses the battery, and the phone’s green “camera in use” dot stays on. People find that scary.'],
            ['The camera stops, because nobody can see it', 'It doesn’t know that. You must tell it, for example with `isActive={isFocused}`.'],
            ['The scanner is closed and starts from zero later', 'In a stack, the lower screen stays alive. So does everything in it.'],
          ],
        },
        {
          ask: 'A gym app needs **one** QR code, one time, to open a door. No own design. What do you ask the agent for?',
          right: 1,
          options: [
            ['VisionCamera with my own `onFrame`', 'It works, but it is a lot of code to look after, for one scan.'],
            ['The scanner of the system, for example with `react-native-data-scanner`', 'It opens, reads one code and closes. On Android the app doesn’t even need the camera permission. iPhones need iOS 16 for it, so plan something for older ones.'],
            ['A photo that we send to our server', 'Slow, needs internet, and a photo can show things that are private.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A walking app names the leaf in front of the camera. `findLeaf(frame)` is given to you. Look at every **10th** picture, send the name to React, and give **every** picture back. Then try it in the preview.',
      file: 'LeafFinder.jsx',
      lang: 'jsx',
      code: `
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Camera, useFrameOutput } from 'react-native-vision-camera';
import { createSynchronizable, scheduleOnRN } from 'react-native-worklets';

const count = createSynchronizable(0, { fixedType: true });

export default function LeafFinder({ isOpen }) {
  const [name, setName] = useState('Point at a leaf');
  const frames = useFrameOutput({
    onFrame(frame) {
      'worklet';
      const n = count.getDirty() + 1;
      count.setDirty(n);
      if ([[every]]) {
        const leaf = findLeaf(frame);
        [[send]](setName, leaf);
      }
      [[free]];
    },
  });

  return (
    <View style={{ flex: 1 }}>
      <Camera
        style={{ flex: 1 }}
        device="back"
        isActive={[[when]]}
        outputs={[frames]}
      />
      <Text style={{ padding: 20, fontSize: 20 }}>{name}</Text>
    </View>
  );
}`,
      gaps: {
        every: {
          answer: 'n % 10 === 0',
          alts: ['n % 10 == 0', '!(n % 10)'],
          hint: '`%` gives what is left after dividing. For 10, 20 and 30, nothing is left.',
          say: (v) => (/%\s*10\s*!==?\s*0/.test(v) ? 'That is the other way round: it looks at 9 of 10 pictures and skips one.' : /^\(?n\s*%\s*10\)?$/.test(v) ? 'That is only what is left over: 1, 2, 3 and so on. Compare it with 0.' : /^n\s*={2,3}\s*10$/.test(v) ? 'That is true only once, for picture number 10. It must also work for 20, 30 and so on.' : undefined),
        },
        send: {
          answer: 'scheduleOnRN',
          hint: '`setName` lives on the JS thread, and this code doesn’t. One of the two imported helpers carries a call over to React Native (RN).',
          say: (v) => (/runOnJS/.test(v) ? 'That is the old name. Look at the import at the top.' : /^setName/.test(v) ? 'On a phone, `setName` belongs to another thread. You need a helper that calls it over there.' : undefined),
        },
        free: {
          answer: 'frame.dispose()',
          hint: 'Give the picture back to the camera. You saw the word in step 2, inside `finally`.',
          say: (v) => (v === 'frame.dispose' ? 'Almost. Call it with `()`.' : undefined),
        },
        when: {
          answer: 'isOpen',
          hint: 'The camera should run only while this screen is open. Which prop tells you that?',
          say: (v) => (v === 'true' ? 'Then the camera runs all the time, also when nobody looks at it.' : undefined),
        },
      },
      wrong: { every: 'n % 10 === 0', send: 'scheduleOnRN', free: 'n', when: 'true' },
      run: {
        env: 'rn',
        support: CAMERA,
        preview: `
import * as RN from 'react-native';
function Preview() {
  const [isOpen, setIsOpen] = React.useState(true);
  return (
    <RN.View style={{ flex: 1, backgroundColor: '#fff' }}>
      {typeof LeafFinder === 'function' ? <LeafFinder isOpen={isOpen} /> : null}
      <RN.Pressable accessibilityRole="button" onPress={() => setIsOpen(!isOpen)} style={{ margin: 16, marginTop: 0, marginBottom: 30, backgroundColor: '#18181b', borderRadius: 12, padding: 14, alignItems: 'center' }}>
        <RN.Text style={{ color: '#fff', fontWeight: '600' }}>{isOpen ? 'Leave the screen' : 'Come back'}</RN.Text>
      </RN.Pressable>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'It shows the name of the leaf',
            run: async (t) => {
              await t.render('default', { isOpen: true });
              await t.advance(900);
              const text = await t.text();
              t.expect(text.includes('Oak'), 'The camera sees an oak leaf for almost a second, but the word “Oak” is not on the screen.');
              t.expect(Number(await t.eval('cam.crossed')) > 0, '`onFrame` runs on the camera’s thread. Use `scheduleOnRN` to call `setName`.');
            },
          },
          {
            name: 'It looks at every 10th picture',
            run: async (t) => {
              await t.render('default', { isOpen: true });
              await t.advance(3310);
              const looked = Number(await t.eval('cam.looked'));
              t.expect(looked >= 9 && looked <= 11, `After 100 pictures, the app looked at ${looked}. It should be 10.`);
            },
          },
          {
            name: 'It never gets stuck',
            run: async (t) => {
              await t.render('default', { isOpen: true });
              await t.advance(3310);
              const dropped = Number(await t.eval('cam.dropped'));
              t.expect(dropped === 0, `${dropped} pictures were dropped, because the camera had no empty place. Give every picture back, not only some.`);
              const text = await t.text();
              t.expect(text.includes('Oak') || text.includes('Maple'), 'No leaf name is on the screen.');
            },
          },
          {
            name: 'The camera is off when the screen is closed',
            run: async (t) => {
              await t.render('default', { isOpen: false });
              await t.advance(500);
              const sent = Number(await t.eval('cam.sent'));
              t.expect(sent === 0, 'The screen is closed, but the camera is still taking pictures.');
            },
          },
        ],
      },
      passed: 'Three looks a second are plenty for a leaf. The camera never waits, and it sleeps when nobody needs it.',
      simulated: 'The camera and `findLeaf` are small stand-ins, and here everything runs on one thread. The names are the real ones from VisionCamera 5 and Worklets.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Cameras make mistakes: one blurry picture can give a wrong code. Write the hook `useSteadyCode(onCode)`. It gives back a function. The scanner looks 3 times a second. It calls that function after **every look**, with a text, or with `null` when it saw nothing. Call `onCode(code)` only when the **same code came 3 times in a row**. And never report the same code **twice in a row**, no matter how long it stays in view. Remember things in refs, not in state: a look must not draw the screen again. A ref is a box from `useRef` that keeps its value between draws. You read and change it with `.current`.',
      file: 'useSteadyCode.js',
      starter: `import { useRef } from 'react';

export default function useSteadyCode(onCode) {
  // 1. remember the code of the last look, and how often it came in a row
  // 2. remember the code you reported last

  return function see(code) {
    // 3. count, and call onCode when it is time
  };
}
`,
      answer: `import { useRef } from 'react';

export default function useSteadyCode(onCode) {
  const seen = useRef(null);
  const times = useRef(0);
  const reported = useRef(null);

  return function see(code) {
    times.current = code === seen.current ? times.current + 1 : 1;
    seen.current = code;

    if (code === null || times.current < 3) return;
    if (code === reported.current) return;

    reported.current = code;
    onCode(code);
  };
}
`,
      alts: [
        `import { useCallback, useRef } from 'react';
const useSteadyCode = (onCode) => {
  const memory = useRef({ looks: [], sent: undefined });
  return useCallback((code) => {
    const m = memory.current;
    m.looks = [...m.looks, code].slice(-3);
    const steady = m.looks.length === 3 && m.looks.every((one) => one && one === code);
    if (steady && m.sent !== code) {
      m.sent = code;
      onCode(code);
    }
  }, [onCode]);
};
export default useSteadyCode;`,
      ],
      wrong: [
        `import { useRef } from 'react';
export default function useSteadyCode(onCode) {
  const reported = useRef(null);
  return function see(code) {
    if (code === null || code === reported.current) return;
    reported.current = code;
    onCode(code);
  };
}`,
        `import { useRef } from 'react';
export default function useSteadyCode(onCode) {
  const seen = useRef(null);
  const times = useRef(0);
  return function see(code) {
    times.current = code === seen.current ? times.current + 1 : 1;
    seen.current = code;
    if (code !== null && times.current >= 3) onCode(code);
  };
}`,
        `import { useRef } from 'react';
export default function useSteadyCode(onCode) {
  const counts = useRef({});
  const reported = useRef(null);
  return function see(code) {
    if (code === null) return;
    counts.current[code] = (counts.current[code] ?? 0) + 1;
    if (counts.current[code] >= 3 && reported.current !== code) {
      reported.current = code;
      onCode(code);
    }
  };
}`,
        `export default function useSteadyCode(onCode) {
  let seen = null;
  let times = 0;
  let reported = null;
  return function see(code) {
    times = code === seen ? times + 1 : 1;
    seen = code;
    if (code === null || times < 3 || code === reported) return;
    reported = code;
    onCode(code);
  };
}`,
        `import { useState } from 'react';
export default function useSteadyCode(onCode) {
  const [looks, setLooks] = useState([]);
  const [reported, setReported] = useState(null);
  return function see(code) {
    const next = [...looks, code].slice(-3);
    setLooks(next);
    if (code && next.length === 3 && next.every((one) => one === code) && code !== reported) {
      setReported(code);
      onCode(code);
    }
  };
}`,
      ],
      hints: [
        'You need three refs: `seen` (the code of the last look), `times` (how often in a row) and `reported` (what you sent last).',
        'Counting in a row: if `code` is the same as `seen.current`, add 1. If not, start again at 1. Then save `code` in `seen.current`.',
        'Stop early with `return` when `code` is `null`, when `times.current` is less than 3, or when `code` equals `reported.current`.',
        'Only after all that: save the code in `reported.current`, and call `onCode(code)`.',
      ],
      run: {
        env: 'rn',
        preview: `
import * as RN from 'react-native';
const scan = { see: null, draws: 0, got: [], draw: null };
function Probe() {
  const [, draw] = React.useReducer((n) => n + 1, 0);
  scan.draw = draw;
  scan.draws += 1;
  scan.see = useSteadyCode((code) => scan.got.push(code));
  return <RN.Text>Scanner</RN.Text>;
}
async function looks(list) {
  if (typeof scan.see !== 'function') throw new Error('useSteadyCode gave back nothing to call. End it with: return function see(code) { … }');
  for (const code of list) scan.see(code);
}
const THINGS = [
  { name: 'Door sign', code: 'ROOM-4' },
  { name: 'Painting', code: 'ART-12' },
  { name: 'White wall', code: null },
];
function Preview() {
  const [thing, setThing] = React.useState(THINGS[2]);
  const [looksDone, setLooksDone] = React.useState([]);
  const [got, setGot] = React.useState([]);
  const see = useSteadyCode((code) => setGot((old) => [...old, code]));
  const latest = React.useRef(see);
  latest.current = see;
  React.useEffect(() => {
    let n = 0;
    const timer = setInterval(() => {
      n += 1;
      const code = thing.code && n % 6 === 2 ? thing.code.replace(/.$/, '7') : thing.code;
      setLooksDone((old) => [...old, code ?? 'nothing'].slice(-5));
      if (typeof latest.current === 'function') latest.current(code);
    }, 420);
    return () => clearInterval(timer);
  }, [thing]);
  const title = { fontWeight: '600', marginTop: 16, marginBottom: 6 };
  return (
    <RN.View style={{ flex: 1, backgroundColor: '#f4f4f5', paddingTop: 54, paddingHorizontal: 14 }}>
      <RN.Text style={{ fontSize: 20, fontWeight: '700', marginBottom: 10 }}>Point the camera at</RN.Text>
      <RN.View style={{ gap: 6 }}>
        {THINGS.map((one) => (
          <RN.Pressable key={one.name} accessibilityRole="button" onPress={() => setThing(one)} style={{ padding: 10, borderRadius: 10, backgroundColor: one === thing ? '#18181b' : '#fff' }}>
            <RN.Text style={{ fontWeight: '600', color: one === thing ? '#fff' : '#18181b' }}>{one.name}</RN.Text>
          </RN.Pressable>
        ))}
      </RN.View>
      <RN.Text style={title}>The last looks</RN.Text>
      <RN.View style={{ height: 66, overflow: 'hidden', flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
        {looksDone.map((one, i) => (
          <RN.Text key={i} style={{ fontSize: 12, backgroundColor: '#fff', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 4, alignSelf: 'flex-start', color: '#52525b' }}>{one}</RN.Text>
        ))}
      </RN.View>
      <RN.Text style={{ ...title, marginTop: 8 }}>Reported by your hook</RN.Text>
      <RN.Text style={{ fontSize: 16, color: got.length ? '#15703a' : '#71717a' }}>{got.length ? got.slice(-4).join(', ') : 'Nothing yet'}</RN.Text>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'Two looks are not enough',
            run: async (t) => {
              await t.render('Probe');
              await t.eval("looks(['ART-12', 'ART-12'])");
              const got = (await t.eval('scan.got')) as string[];
              t.expect(got.length === 0, 'The code came only 2 times, but `onCode` was already called. Wait for the third.');
            },
          },
          {
            name: 'The third look in a row reports the code',
            run: async (t) => {
              await t.render('Probe');
              await t.eval("looks(['ART-12', 'ART-12', 'ART-12'])");
              const got = (await t.eval('scan.got')) as string[];
              t.expect(got.length > 0, 'The same code came 3 times in a row, but `onCode` was not called.');
              t.expect(got.join() === 'ART-12', `\`onCode\` got ${JSON.stringify(got)}. It should get “ART-12” once.`);
            },
          },
          {
            name: 'It must be in a row',
            run: async (t) => {
              await t.render('Probe');
              await t.eval("looks(['ART-12', 'ART-72', 'ART-12', 'ART-12', null, 'ART-12', 'ART-12'])");
              const got = (await t.eval('scan.got')) as string[];
              t.expect(got.length === 0, `There was always another look in between, never 3 the same in a row. But \`onCode\` got ${JSON.stringify(got)}.`);
            },
          },
          {
            name: 'A code that stays in view is reported once',
            run: async (t) => {
              await t.render('Probe');
              await t.eval("looks(Array(30).fill('ART-12'))");
              const got = (await t.eval('scan.got')) as string[];
              t.expect(got.length === 1, `The camera saw the same code for 30 looks. \`onCode\` was called ${got.length} times. It should be 1.`);
              await t.eval("looks([null, 'ART-12', 'ART-12', 'ART-12'])");
              const again = (await t.eval('scan.got')) as string[];
              t.expect(again.length === 1, 'After one empty look, the same code was reported again. It is still the last code you reported, so stay quiet.');
            },
          },
          {
            name: 'A new code is reported too, but “nothing” never is',
            run: async (t) => {
              await t.render('Probe');
              await t.eval("looks(['A', 'A', 'A', null, null, null, null, 'B', 'B', 'B', 'A', 'A', 'A'])");
              const got = (await t.eval('scan.got')) as (string | null)[];
              t.expect(!got.includes(null), '`onCode` was called with `null`. Seeing nothing is not a code.');
              t.expect(got.join() === 'A,B,A', `The camera saw A, then B, then A again. \`onCode\` got ${got.join(', ') || 'nothing'}. It should be A, B, A.`);
            },
          },
          {
            name: 'It still remembers after the screen draws again',
            run: async (t) => {
              await t.render('Probe');
              await t.eval("looks(['A', 'A'])");
              await t.eval('scan.draw()');
              await t.eval("looks(['A'])");
              const got = (await t.eval('scan.got')) as string[];
              t.expect(got.join() === 'A', 'The screen was drawn again after the second look. Then the third look must still report the code, but it didn’t. A normal variable starts again at each draw. A ref doesn’t.');
              await t.eval('scan.draw()');
              await t.eval("looks(['A', 'A', 'A'])");
              t.expect(((await t.eval('scan.got')) as string[]).length === 1, 'After another draw, the same code was reported again. Keep the reported code in a ref too.');
            },
          },
          {
            name: 'A look doesn’t draw the screen',
            run: async (t) => {
              await t.render('Probe');
              const before = Number(await t.eval('scan.draws'));
              for (const code of ['A', 'B', 'C']) await t.eval(`looks(['${code}'])`);
              const extra = Number(await t.eval('scan.draws')) - before;
              t.expect(extra === 0, `3 looks drew the screen ${extra} more times. With a camera that would never stop. Use refs, not state.`);
            },
          },
        ],
      },
      passed: 'The scanner looks again and again. Your app hears about each code once. That is how a good scanner feels calm.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Skip pictures without a code', body: 'The return desk of the library now **leaves early** when no code is in view. That saves work on most pictures. I also switched to `yuv`, the format VisionCamera suggests. Tested with a book in front of the camera, and it scans right away.' },
      file: 'ReturnDesk.jsx',
      lang: 'jsx',
      diff: `
  const frames = useFrameOutput({
+   pixelFormat: 'yuv',
    onFrame(frame) {
      'worklet';
      const [code] = reader.scanCodes(frame);
-     if (code) scheduleOnRN(onBook, code.rawValue);
+     if (!code) return;
+     scheduleOnRN(onBook, code.rawValue);
      frame.dispose();
    },
  });`,
      bug: {
        line: 'if (!code) return;',
        why: 'This `return` jumps over `frame.dispose()`. Every picture **without** a code is kept for good. After a few of them, the camera has no empty place, and no new picture comes.',
        miss: 'That line does its job. Follow one picture without a code from top to bottom. Which lines does it never reach?',
        missAt: {
          "pixelFormat: 'yuv'": 'This one is good. `yuv` is close to what the camera makes itself, so it costs less than `rgb`.',
          'frame.dispose();': 'The line is right. The question is: does every picture get here?',
          'scheduleOnRN(onBook, code.rawValue);': 'It sends a short text to React. That is what you want.',
        },
      },
      questions: [
        {
          ask: 'Who runs into this?',
          right: 2,
          options: [
            ['Nobody, the first scan always works', 'It works if a code is there from the first moment. That is how the agent tested it.'],
            ['People with a slow phone', 'It has nothing to do with speed. The newest phone gets stuck too.'],
            ['Everybody who opens the scanner before holding up a book', 'The camera sees the desk first. After a few empty pictures it stops, and then no book is read.'],
          ],
        },
        {
          ask: 'What is the smallest safe fix?',
          right: 0,
          options: [
            ['Put the work in `try` and `frame.dispose()` in `finally`', '`finally` always runs, whatever way the function ends. Nobody can break it with the next early `return`.'],
            ['Close and open the camera every few seconds', 'People would see a black flash again and again. The leak would still be there.'],
            ['Set `dropFramesWhileBusy` to `false`', 'Then pictures wait in a line instead of being dropped. That needs even more memory.'],
          ],
        },
      ],
      takeaway: 'in every `onFrame`, put your finger on each `return` and ask: **“was this picture given back?”**',
    },
  ],
  recap: {
    points: [
      'At 30 pictures a second you have about 33 ms for each. The work runs on the camera’s thread, not on the JS thread.',
      'Too slow means dropped pictures. Look at every 3rd or 10th one. People don’t notice.',
      'Give **every** picture back with `frame.dispose()`, best in a `finally`. If you forget, an iPhone may write `Frame Dropped!` in the log. On Android, VisionCamera 5.2 says nothing.',
      'Send only small results to React, and only when the answer is new and steady.',
      'Ask for permission first, turn the camera off when the screen is not in front, and ask for no more pictures or detail than you need. A running camera makes a phone warm and empties the battery.',
    ],
    explain: {
      ask: 'A tester says: “The scanner works when I hold the ticket up first. If I open it and wait, it never scans anything.” What do you look for?',
      answer:
        'It sounds like the camera ran out of places for new pictures. While no ticket is in view, our code probably leaves early and forgets to give the picture back. After a few pictures the camera has to stop sending. I would open the `onFrame` function and check that `frame.dispose()` runs on every path, also when nothing was found. The safest way is a `finally` block.',
    },
    sources: [
      { title: 'VisionCamera: The Frame Output', url: 'https://visioncamera.margelo.com/docs/frame-output' },
      { title: 'VisionCamera: Async Frame Processing', url: 'https://visioncamera.margelo.com/docs/async-frame-processing' },
      { title: 'VisionCamera: Performance', url: 'https://visioncamera.margelo.com/docs/performance' },
      { title: 'VisionCamera: The Barcode Scanner', url: 'https://visioncamera.margelo.com/docs/barcode-scanner' },
      { title: 'VisionCamera vs Data Scanner', url: 'https://visioncamera.margelo.com/docs/visioncamera-vs-data-scanner' },
      { title: 'Worklets: scheduleOnRN', url: 'https://docs.swmansion.com/react-native-worklets/docs/threading/scheduleOnRN/' },
      { title: 'Worklets: createSynchronizable', url: 'https://docs.swmansion.com/react-native-worklets/docs/memory/createSynchronizable/' },
    ],
    versions:
      'Checked with VisionCamera 5.2. In versions 1 to 4 this was `useFrameProcessor`, and older posts and agents still write that. Version 5 needs `react-native-vision-camera-worklets` and `react-native-worklets` for frames, and `react-native-vision-camera-barcode-scanner` for codes. That scanner needs iOS 15.5 (React Native 0.89 itself starts at 15.1), and its docs say that it has no version for the iOS Simulator: test on a real iPhone. The docs show no ready switch for “every Nth picture”, so we count ourselves.',
  },
};
