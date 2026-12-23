import { useState } from 'react';
import { Badge, Btn, cn, Log, Phone, Row, Side, Sides, useTimeouts, type LogLine } from '../../kit';
import { choice, codeStep, type CodeViewProps, type FillViewProps, type Lesson, type WatchProps } from '../../types';

/* ---------- Watch: the JS arrived, the native part didn't ---------- */

type Parts = { js: boolean; native: boolean };

function Where({ name, parts }: { name: string; parts: Parts }) {
  const cell = (label: string, there: boolean) => (
    <li className={cn('flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[13px] transition-colors', there ? 'border-good-line bg-good-bg text-good' : 'bg-card text-soft')}>
      <span>{label}</span>
      <span className="text-xs font-medium">{there ? 'here' : 'missing'}</span>
    </li>
  );
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <span className="text-xs font-medium text-soft">{name}</span>
      <ul className="grid gap-1.5">
        {cell('JS part', parts.js)}
        {cell('Native part', parts.native)}
      </ul>
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [computer, setComputer] = useState<Parts>({ js: false, native: false });
  const [phone, setPhone] = useState<Parts>({ js: false, native: false });
  const [busy, setBusy] = useState<string | null>(null);
  const [call, setCall] = useState<{ text: string; at: 'js' | 'native' } | null>(null);
  const [light, setLight] = useState(false);
  const [log, setLog] = useState<LogLine[]>([]);
  const { after } = useTimeouts();
  const say = (...lines: LogLine[]) => setLog((old) => [...old, ...lines]);
  const broken = phone.js && !phone.native;

  const add = () => {
    setComputer({ js: true, native: true });
    setLog([{ text: 'Your project has the package now. The phone doesn’t know yet.', tone: 'info' }]);
  };
  const reload = () => {
    setBusy('Loading JS…');
    after(500, () => {
      setBusy(null);
      setPhone((old) => ({ ...old, js: true }));
      say(phone.native ? 'The JS was sent again. Everything still works.' : { text: '“Torch” could not be found. The JS asks for native code that this app doesn’t have.', tone: 'bad' });
    });
  };
  const build = () => {
    setBusy('Building…');
    say('Kotlin and Swift are compiled into a new app. This can take minutes.');
    after(1100, () => {
      setBusy(null);
      setPhone({ js: true, native: true });
      say({ text: 'The new app is installed, with the Torch code inside.', tone: 'good' });
    });
  };
  const tap = () => {
    const next = !light;
    setBusy('');
    setCall({ text: `turn(${next})`, at: 'js' });
    after(60, () => setCall({ text: `turn(${next})`, at: 'native' }));
    after(700, () => {
      setLight(next);
      setCall({ text: 'done', at: 'native' });
    });
    after(760, () => setCall({ text: 'done', at: 'js' }));
    after(1350, () => {
      setBusy(null);
      done();
    });
  };
  const again = () => {
    setComputer({ js: false, native: false });
    setPhone({ js: false, native: false });
    setCall(null);
    setLight(false);
    setLog([]);
  };

  const step = !computer.js ? 'add' : !phone.js ? 'reload' : !phone.native ? 'build' : 'tap';
  const waiting = busy !== null;
  return (
    <Sides>
      <Side label="The flashlight app">
        <Phone label="Flashlight app" height={236} title="Flashlight">
          {broken && !busy ? (
            <div className="grid flex-1 content-center gap-2 rounded-xl border border-bad-line bg-bad-bg p-3 text-bad">
              <strong className="text-[13px]">Error</strong>
              <span className="font-mono text-xs">‘Torch’ could not be found</span>
            </div>
          ) : (
            <div className="grid flex-1 place-content-center justify-items-center gap-3">
              <div
                role="img"
                aria-label={light ? 'The light is on' : 'The light is off'}
                className={cn('grid size-16 place-items-center rounded-full border text-xs font-medium transition-colors', light ? 'border-warn-line bg-warn-bg text-warn' : 'bg-muted text-soft')}
              >
                {light ? 'On' : 'Off'}
              </div>
              {busy ? (
                <span className="flex h-9 items-center text-[13px] text-soft">{busy}</span>
              ) : phone.native ? (
                <Btn size="sm" variant="primary" disabled={waiting} onClick={tap}>
                  {light ? 'Light off' : 'Light on'}
                </Btn>
              ) : (
                <span className="flex h-9 items-center text-[13px] text-soft">No light button yet</span>
              )}
            </div>
          )}
        </Phone>
        <Row className="justify-center">
          {step === 'tap' ? (
            <Btn variant="ghost" onClick={again} disabled={waiting}>
              Start over
            </Btn>
          ) : (
            <Btn variant="primary" disabled={waiting} onClick={step === 'add' ? add : step === 'reload' ? reload : build}>
              {step === 'add' ? '1. Add the torch package' : step === 'reload' ? '2. Reload the JS' : '3. Build the app again'}
            </Btn>
          )}
        </Row>
      </Side>
      <Side label="Which part is where">
        <div className="grid grid-cols-2 gap-3">
          <Where name="On your computer" parts={computer} />
          <Where name="In the app on the phone" parts={phone} />
        </div>
        <div className="relative h-11 overflow-hidden rounded-xl border bg-muted/50" role="group" aria-label="Calls between JS and native">
          <span className="absolute inset-y-0 left-3 flex items-center text-xs text-soft">JS</span>
          <span className="absolute inset-y-0 right-3 flex items-center text-xs text-soft">Native</span>
          {call && (
            <span
              className={cn('absolute top-2 rounded-lg border px-2 py-0.5 font-mono text-xs transition-[left] duration-500', call.text === 'done' ? 'border-good-line bg-good-bg text-good' : 'border-info-line bg-info-bg text-info')}
              style={{ left: call.at === 'js' ? '36px' : 'calc(100% - 150px)' }}
            >
              {call.text}
            </span>
          )}
        </div>
        <Log label="What happened" lines={log} empty="Add the package to start." height={118} />
      </Side>
    </Sides>
  );
}

/* ---------- See the code: who reads the spec ---------- */

const BUILD = 'You build';
const RUN = 'The app runs';
const GONE = 'Torch is missing';

const KOTLIN = [
  { from: 3, text: 'fun hasLight(): Boolean' },
  { from: 4, text: 'fun turn(on: Boolean, promise: Promise)' },
  { from: 5, text: 'emitOnTooHot(45.0)' },
];

function Other({ values, index, isLast }: CodeViewProps<{ when: string }>) {
  if (values.when === BUILD) {
    return (
      <section className="grid min-w-0 gap-2 rounded-xl border bg-card p-4">
        <span className="text-sm text-soft">What the Kotlin side gets</span>
        <ul className="grid gap-1.5 font-mono text-[12.5px]">
          {KOTLIN.map((line) => (
            <li key={line.text} className={cn('rounded-lg border px-2.5 py-1.5 transition-colors [overflow-wrap:anywhere]', index >= line.from ? 'border-good-line bg-good-bg text-good' : 'text-soft/70')}>
              {line.text}
            </li>
          ))}
        </ul>
      </section>
    );
  }
  const missing = values.when === GONE;
  return (
    <section className="grid min-w-0 gap-2 rounded-xl border bg-card p-4">
      <span className="text-sm text-soft">What your screen gets</span>
      <div className={cn('rounded-lg border px-3 py-2.5 font-mono text-[12.5px] [overflow-wrap:anywhere]', !isLast ? 'text-soft' : missing ? 'border-bad-line bg-bad-bg text-bad' : 'border-good-line bg-good-bg text-good')}>
        {!isLast ? 'nothing yet' : missing ? 'Error: ‘Torch’ could not be found' : '{ hasLight, turn, onTooHot }'}
      </div>
    </section>
  );
}

/* ---------- Fill ---------- */

function ScannerView({ values, right }: FillViewProps) {
  const rows = [
    {
      ask: 'Is it ready?',
      ok: right.quick,
      text: right.quick ? 'true or false, at once' : 'no type yet',
    },
    {
      ask: 'Scan a ticket',
      ok: right.slow,
      text: right.slow ? 'the text comes later, the app stays awake' : !values.slow ? 'no type yet' : 'Codegen doesn’t know this type',
    },
    {
      ask: 'A tablet without a scanner',
      ok: right.find,
      text: right.find ? 'gets null, and can hide the button' : values.find === 'getEnforcing' ? 'red error as soon as the file loads' : 'nobody knows yet',
    },
  ];
  return (
    <section aria-label="What your app gets" className="grid min-w-0 gap-2 rounded-xl border bg-card p-4">
      <span className="text-sm font-medium">What your app gets</span>
      <ul className="grid gap-2">
        {rows.map((row) => (
          <li key={row.ask} className={cn('grid gap-0.5 rounded-lg border px-3 py-2 transition-colors', row.ok ? 'border-good-line bg-good-bg text-good' : row.text.startsWith('red') ? 'border-bad-line bg-bad-bg text-bad' : '')}>
            <span className="text-[13px] font-medium">{row.ask}</span>
            <span className={cn('text-[13px]', !row.ok && !row.text.startsWith('red') && 'text-soft')}>{row.text}</span>
          </li>
        ))}
      </ul>
      <span>
        <Badge tone={right.find && right.slow && right.quick ? 'good' : 'plain'}>{Object.values(right).filter(Boolean).length} of 3 right</Badge>
      </span>
    </section>
  );
}

/* ---------- Write: a fake step counter ---------- */

const STEPS = `
const steps = {
  asks: [],
  listeners: new Set(),
  walk(total) { [...steps.listeners].forEach((entry) => entry.fn(total)); },
};
const fakeSteps = {
  count: () => new Promise((resolve, reject) => { steps.asks.push({ resolve, reject }); }),
  onStep(fn) {
    if (typeof fn !== 'function') throw new Error('onStep needs a function. It calls that function with the new total.');
    const entry = { fn };
    steps.listeners.add(entry);
    return { remove() { steps.listeners.delete(entry); } };
  },
};
defineModule('./NativeSteps', { default: fakeSteps });
const phoneWithoutCounter = () => { require('./NativeSteps').default = null; };
`;

export const lesson: Lesson = {
  id: 'native-modules',
  goal: 'read a native module’s spec, use it safely in a component, and know when the app must be built again.',
  words: [
    ['Native module', 'A piece of Kotlin or Swift that your JS can call. For example, to switch on the light.'],
    ['TypeScript', 'JavaScript with extra notes about what each value is. The notes are removed before the app runs.'],
    ['Type', 'One such note. `boolean` means true or false, `number` a number, `string` a text.'],
    ['Interface', 'A list of what something can do, written in TypeScript.'],
    ['Spec', 'The interface of a native module. JS and native both follow it.'],
    ['Codegen', 'A tool that reads the spec while you build, and writes the connecting native code.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The reload that isn’t enough',
      intro: 'A flashlight app needs the phone’s light. JS can’t switch it on by itself, so you add a package with a **native module**. Go through the three steps, then press **Light on** in the app.',
      View: Watch,
      takeaway: 'A package like this has two parts. A reload sends only the **JS part**. The Kotlin or Swift part gets into the app only when you **build it again**. If only one part is there, you see “could not be found”.',
      simulated: 'This is a model. The error text is shorter than the real one, and a real build takes longer.',
    },
    codeStep({
      title: 'Here is the spec',
      intro: 'This file is the contract between JS and native. It is **TypeScript**: JavaScript with notes about what each value is. Two readers use it at different times. Switch between them.',
      file: 'specs/NativeTorch.ts',
      lang: 'ts',
      code: `
import type { CodegenTypes } from 'react-native';
import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  hasLight(): boolean;
  turn(on: boolean): Promise<number>;
  readonly onTooHot: CodegenTypes.EventEmitter<number>;
}

const Torch =
  TurboModuleRegistry.getEnforcing<Spec>('Torch');

export default Torch;`,
      controls: { when: choice('What happens now', [BUILD, RUN, GONE]) },
      frames: ({ when }) => {
        if (when === BUILD) {
          return [
            { at: ['import type { CodegenTypes }', 'import type { TurboModule }'], say: 'While you build, **Codegen** reads this file. It finds it because the name starts with `Native`. `import type` means “I only need this for the notes”.' },
            { at: 'export interface Spec', say: 'An `interface` is a list of what something can do. `extends TurboModule` means: it is a native module, and it can also do the things below.' },
            { at: 'export interface Spec', say: 'Now Codegen goes through the list. For each line it writes a matching one for Android and for iOS.' },
            { at: 'hasLight()', say: '`: boolean` says what comes back: true or false. There is no promise, so JS **waits** for the answer. That is fine for a quick question.' },
            { at: 'turn(on: boolean)', say: '`on: boolean` is what goes in. `Promise<number>` means: a number comes back, but later. JS doesn’t wait. In Kotlin, the promise is a box to put the answer in.' },
            { at: 'readonly onTooHot', say: 'This is an **event**: native calls you, and sends a number, like the heat. `readonly` means you can’t put something else there. Codegen makes a function to send it.' },
            { at: 'getEnforcing', say: 'The name `Torch` must be exactly the same in Kotlin and in Objective-C++. If the Kotlin code doesn’t match the list above, the build stops with an error. Good: you see it before anyone else.' },
          ];
        }
        const gone = when === GONE;
        return [
          { at: ['import type { CodegenTypes }', 'import type { TurboModule }', 'export interface Spec', 'hasLight()', 'turn(on: boolean)', 'readonly onTooHot'], say: 'On the phone, all of this is gone. TypeScript’s notes are removed before the app runs. Nobody checks types here.' },
          { at: 'import { TurboModuleRegistry }', say: 'This line stays. The registry is like a phone book: you give it a name, and it finds the native module.' },
          gone
            ? { at: 'getEnforcing', say: 'This app has no `Torch`, maybe because it wasn’t built again. “Enforcing” means “it must be there”. So this line **throws an error**, as soon as the file is loaded.' }
            : { at: 'getEnforcing', say: 'The app looks for `Torch` and finds it. The module is made now, the first time somebody asks. `<Spec>` was only a note for your editor.' },
          gone
            ? { at: 'export default Torch', say: 'We never get here. No screen that imports this file can work. If a module may be missing, use `get`. It gives you `null` and you can decide.' }
            : { at: 'export default Torch', say: 'Now any screen can `import Torch` and call `await Torch.turn(true)`.' },
        ];
      },
      View: Other,
      more: {
        title: 'How does Codegen find my file? And who writes the Kotlin?',
        body: 'You add this to `package.json`. `jsSrcsDir` is the folder with your specs. Codegen writes only the connection. The real work, like switching on the light, is a class that you (or your agent) write: in Kotlin or Java for Android, and in Objective-C++ for iOS. That file can call Swift. A package from npm already has all of this inside.',
        code: `
{
  "codegenConfig": {
    "name": "TorchSpec",
    "type": "modules",
    "jsSrcsDir": "specs",
    "android": { "javaPackageName": "com.lights" },
    "ios": {
      "modulesProvider": { "Torch": "RCTTorch" }
    }
  }
}`,
        lang: 'json',
      },
      simulated: 'The Kotlin lines are made shorter. This page doesn’t run Codegen.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'An agent added a package that reads heart rate from a watch. The app reloads and shows “could not be found”. What do you do first?',
          right: 1,
          options: [
            ['Reload again, and clear Metro’s cache', 'Metro only sends JS. The JS is already there. It is the native part that is missing.'],
            ['Build and install the app again', 'Kotlin and Swift get into the app only during a build. On iOS you also install the pods first, if the app uses CocoaPods.'],
            ['Change `getEnforcing` to `get`', 'Then the error goes away, but so does the heart rate. The code would only get `null`.'],
          ],
        },
        {
          ask: 'This runs on a phone where the app has no `Compass` module. What is in `compass`?',
          code: `const compass = TurboModuleRegistry.get<Spec>('Compass');`,
          lang: 'ts',
          right: 2,
          options: [
            ['Nothing, because this line throws an error', 'That is `getEnforcing`. The short `get` is the polite one.'],
            ['An empty object, `{}`', 'Then `compass.read()` would fail with a strange message. You get something clearer.'],
            ['`null`', 'So you can write `if (compass === null)` and show the screen without a compass.'],
          ],
        },
        {
          ask: 'The spec says `turn(on: boolean)`. In a plain `.js` file, an agent writes `Torch.turn(\'yes\')`. When do you find out?',
          right: 2,
          options: [
            ['While you type, in the editor', 'Only in TypeScript files, or if your editor is set up to check JS as well. This is a plain `.js` file.'],
            ['When you build the app', 'Codegen checks the **spec** and the native code. It never looks at who calls the module.'],
            ['When somebody taps the button', 'The notes are gone on the phone. On Android the call then throws an error. An iPhone may take the wrong value without a word, and that is harder to find.'],
          ],
        },
        {
          ask: 'A native function turns 200 photos into one PDF. That takes 4 seconds. Which line belongs in the spec?',
          right: 0,
          options: [
            ['`makePdf(album: string): Promise<string>`', 'The app keeps working, and the file’s path arrives when the PDF is ready.'],
            ['`makePdf(album: string): string`', 'JS would stand still for 4 seconds. No button would answer.'],
            ['`makePdf(album: string): void`', '`void` means nothing comes back. You would never learn where the PDF is, or that it failed.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A theatre app scans tickets. `isReady` is a quick question with a yes or no answer. `scan` takes a few seconds and gives back a text. Some tablets have **no scanner**, and the app must still open there.',
      file: 'specs/NativeScanner.ts',
      lang: 'ts',
      code: `
import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  isReady(): [[quick]];
  scan(): [[slow]]<string>;
}

export default TurboModuleRegistry
  .[[find]]<Spec>('Scanner');`,
      gaps: {
        quick: {
          answer: 'boolean',
          hint: 'What is the type for “true or false”?',
          say: (v) => (/^bool$/i.test(v) || v === 'Boolean' ? 'Close. TypeScript wants the whole word, in small letters.' : v === 'string' ? 'That is for text. The answer here is yes or no.' : /^Promise/.test(v) ? 'It is a quick question, so it can answer at once.' : undefined),
        },
        slow: {
          answer: 'Promise',
          hint: 'The text comes **later**. What do async functions give back?',
          say: (v) => (v === 'promise' ? 'With a capital P.' : v === 'Array' ? 'That would be a list of texts. We want one text, later.' : undefined),
        },
        find: {
          answer: 'get',
          hint: 'Two functions look up a module. One throws an error when it is missing. Take the other one.',
          say: (v) => (v === 'getEnforcing' ? 'On a tablet without a scanner, this throws an error and the app doesn’t open. You need the one that gives `null`.' : undefined),
        },
      },
      wrong: { quick: 'boolean', slow: 'Promise', find: 'getEnforcing' },
      View: ScannerView,
      passed: 'Quick question: a direct answer. Slow work: a promise. Maybe missing: `get`, and then a check for `null`.',
      simulated: 'We read your text and show what it means. This page can’t run Codegen or a real scanner.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write `StepsToday()` for a walking app. `NativeSteps` is given to you. `NativeSteps.count()` returns a promise with a number. `NativeSteps.onStep(fn)` calls `fn(total)` after every step, and returns an object with `remove()`. Show **Loading** first, then for example **4200 steps**, and keep that number up to date. If `count()` fails, show **Could not count steps**. On some phones `NativeSteps` is `null`: show **No step counter on this phone**. Stop listening when the screen closes.',
      file: 'StepsToday.jsx',
      starter: `import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import NativeSteps from './NativeSteps'; // can be null

export default function StepsToday() {
  // 1. state for the number, and for an error

  // 2. an effect: ask once, then listen, then clean up

  return (
    <View style={{ padding: 24, paddingTop: 72 }}>
      <Text style={{ fontSize: 24 }}>Loading</Text>
    </View>
  );
}
`,
      answer: `import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import NativeSteps from './NativeSteps'; // can be null

export default function StepsToday() {
  const [total, setTotal] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (NativeSteps === null) return;
    NativeSteps.count()
      .then(setTotal)
      .catch(() => setFailed(true));
    const listener = NativeSteps.onStep(setTotal);
    return () => listener.remove();
  }, []);

  let text = 'Loading';
  if (NativeSteps === null) text = 'No step counter on this phone';
  else if (total !== null) text = total + ' steps';
  else if (failed) text = 'Could not count steps';

  return (
    <View style={{ padding: 24, paddingTop: 72 }}>
      <Text style={{ fontSize: 24 }}>{text}</Text>
    </View>
  );
}
`,
      alts: [
        `import * as React from 'react';
import { Text } from 'react-native';
import NativeSteps from './NativeSteps';

const Counter = () => {
  const [state, setState] = React.useState({ kind: 'loading' });
  React.useEffect(() => {
    let open = true;
    const load = async () => {
      try {
        const steps = await NativeSteps.count();
        if (open) setState({ kind: 'ok', steps });
      } catch {
        if (open) setState({ kind: 'error' });
      }
    };
    load();
    const sub = NativeSteps.onStep((steps) => setState({ kind: 'ok', steps }));
    return () => {
      open = false;
      sub.remove();
    };
  }, []);
  if (state.kind === 'loading') return <Text>Loading</Text>;
  if (state.kind === 'error') return <Text>Could not count steps</Text>;
  return <Text>{state.steps} steps</Text>;
};

export default function StepsToday() {
  if (!NativeSteps) return <Text>No step counter on this phone</Text>;
  return <Counter />;
}`,
        // Starts to listen only after the first number is here.
        `import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import NativeSteps from './NativeSteps';
export default function StepsToday() {
  const [text, setText] = useState(NativeSteps ? 'Loading' : 'No step counter on this phone');
  useEffect(() => {
    if (!NativeSteps) return;
    let closed = false;
    let listener;
    const show = (total) => setText(total + ' steps');
    async function start() {
      try {
        const total = await NativeSteps.count();
        if (closed) return;
        show(total);
        listener = NativeSteps.onStep(show);
      } catch {
        setText('Could not count steps');
      }
    }
    start();
    return () => {
      closed = true;
      listener?.remove();
    };
  }, []);
  return <Text>{text}</Text>;
}`,
      ],
      wrong: [
        `import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import NativeSteps from './NativeSteps';
export default function StepsToday() {
  const [total, setTotal] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    NativeSteps.count().then(setTotal).catch(() => setFailed(true));
    const listener = NativeSteps.onStep(setTotal);
    return () => listener.remove();
  }, []);
  if (NativeSteps === null) return <Text>No step counter on this phone</Text>;
  if (failed) return <Text>Could not count steps</Text>;
  return <Text>{total === null ? 'Loading' : total + ' steps'}</Text>;
}`,
        `import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import NativeSteps from './NativeSteps';
export default function StepsToday() {
  const [total, setTotal] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!NativeSteps) return;
    NativeSteps.count().then(setTotal).catch(() => setFailed(true));
    NativeSteps.onStep(setTotal);
  }, []);
  if (!NativeSteps) return <Text>No step counter on this phone</Text>;
  if (failed) return <Text>Could not count steps</Text>;
  return <Text>{total === null ? 'Loading' : total + ' steps'}</Text>;
}`,
        `import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import NativeSteps from './NativeSteps';
export default function StepsToday() {
  const [total, setTotal] = useState(null);
  useEffect(() => {
    if (!NativeSteps) return;
    NativeSteps.count().then(setTotal).catch(() => {});
    const listener = NativeSteps.onStep(setTotal);
    return () => listener.remove();
  }, []);
  if (!NativeSteps) return <Text>No step counter on this phone</Text>;
  return <Text>{total === null ? 'Loading' : total + ' steps'}</Text>;
}`,
      ],
      hints: [
        'Start with `useState(null)` for the number and `useState(false)` for the error. `null` can mean “not here yet”.',
        'In the effect, first write `if (NativeSteps === null) return;`. Then call `count()` with `.then` and `.catch`.',
        'Keep what `onStep` gives you: `const listener = NativeSteps.onStep(setTotal);`. The effect returns `() => listener.remove()`.',
        'At the end, choose the text: no module, a number, an error, or **Loading**.',
      ],
      run: {
        env: 'rn',
        support: STEPS,
        preview: `
import { Pressable, Text, View } from 'react-native';
let walked = 4200;
function Preview() {
  const [has, setHas] = React.useState(() => {
    fakeSteps.count = () => new Promise((resolve) => { setTimeout(() => resolve(walked), 900); });
    return true;
  });
  const button = { backgroundColor: '#e4e4e7', borderRadius: 8, padding: 11 };
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>{typeof StepsToday === 'function' ? <StepsToday key={String(has)} /> : null}</View>
      <View style={{ padding: 16, gap: 8 }}>
        <Pressable accessibilityRole="button" style={button} onPress={() => { walked += 10; steps.walk(walked); }}><Text>Walk 10 steps</Text></Pressable>
        <Pressable accessibilityRole="button" style={button} onPress={() => { require('./NativeSteps').default = has ? null : fakeSteps; setHas(!has); }}>
          <Text>{has ? 'Try a phone without a counter' : 'Try a phone with a counter'}</Text>
        </Pressable>
      </View>
    </View>
  );
}`,
        checks: [
          {
            name: 'Shows Loading, then the number',
            run: async (t) => {
              await t.render();
              const first = await t.text();
              t.expect(first.includes('Loading'), `Before the number is here, the screen should say “Loading”. It says “${first}”.`);
              const asks = await t.eval('steps.asks.length');
              t.expect(asks !== 0, 'Nobody called `NativeSteps.count()`. Call it in an effect.');
              await t.eval('steps.asks.forEach((ask) => ask.resolve(4200))');
              const text = await t.text();
              t.expect(text.includes('4200 steps'), `The phone counted 4200. The screen says “${text}”. It should say “4200 steps”.`);
            },
          },
          {
            name: 'Follows every new step',
            run: async (t) => {
              await t.render();
              await t.eval('steps.asks.forEach((ask) => ask.resolve(4200))');
              await t.eval('steps.walk(4201)');
              await t.eval('steps.walk(4202)');
              const text = await t.text();
              t.expect(text.includes('4202 steps'), `Two more steps, so 4202. The screen says “${text}”. Do you listen with \`onStep\`?`);
            },
          },
          {
            name: 'Says so when counting fails',
            run: async (t) => {
              await t.render();
              await t.eval("steps.asks.forEach((ask) => ask.reject(new Error('The sensor is busy')))");
              const text = await t.text();
              t.expect(text.includes('Could not count steps'), `\`count()\` failed. The screen says “${text}”. It should say “Could not count steps”.`);
            },
          },
          {
            name: 'Works on a phone without the module',
            run: async (t) => {
              await t.eval('phoneWithoutCounter()');
              await t.render();
              const text = await t.text();
              t.expect(text.includes('No step counter on this phone'), `\`NativeSteps\` is \`null\` here. The screen says “${text}”. It should say “No step counter on this phone”.`);
            },
          },
          {
            name: 'Stops listening when the screen closes',
            run: async (t) => {
              await t.render();
              await t.eval('steps.asks.forEach((ask) => ask.resolve(4200))');
              const open = await t.eval('steps.listeners.size');
              t.expect(open === 1, `While the screen is open there should be 1 listener. There are ${open}.`);
              await t.unmount();
              const left = await t.eval('steps.listeners.size');
              t.expect(left === 0, `The screen is closed, but ${left} listener is still there. Native keeps calling it. Use \`remove()\`.`);
            },
          },
        ],
      },
      passed: 'It counts, it follows, and it stays calm when the phone can’t do it. That is all a screen needs from a native module.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Clean up the types of the home screen widgets', body: 'The module could be `null`, so TypeScript complained in many places. With `getEnforcing` the type is always there. **iOS only**, and the `?.` keeps Android safe.' },
      file: 'specs/NativeWidgets.ts',
      lang: 'ts',
      diff: `
  import type { TurboModule } from 'react-native';
  import { TurboModuleRegistry } from 'react-native';

  export interface Spec extends TurboModule {
    refresh(): void;
  }

  const Widgets = TurboModuleRegistry
-   .get<Spec>('Widgets');
+   .getEnforcing<Spec>('Widgets');

+ // iOS only
+ export const refreshWidgets = () => Widgets?.refresh();
- export default Widgets;`,
      bug: {
        line: '.getEnforcing<Spec>',
        why: 'Android has no `Widgets` module, so this line **throws an error** there. It runs as soon as any file imports this one.',
        miss: 'That line does no harm. Which line runs first on Android, where there is no `Widgets`?',
        missAt: {
          'Widgets?.refresh()': 'The `?.` would help if `Widgets` were `null`. But on Android the app never gets this far.',
          'refresh(): void;': '`void` means nothing comes back. That is fine for “please refresh”.',
          '// iOS only': 'It is true, but a comment doesn’t stop anything from running on Android.',
        },
      },
      questions: [
        {
          ask: 'The home screen imports `refreshWidgets`. What do Android people see after this update?',
          right: 0,
          options: [
            ['The app breaks when it opens', 'The home screen is loaded at the start, and it loads this file. The error comes before anything can be shown.'],
            ['Everything works, only the widgets don’t refresh', 'That was the **old** code: `get` gave `null`, and nothing else happened.'],
            ['An error when they tap a refresh button', 'It is much earlier. The module is looked up when the file loads, not when the function is called.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 1,
          options: [
            ['Put `try` and `catch` around `Widgets?.refresh()`', 'The error happens in another line, before this one. The `catch` never sees it.'],
            ['Go back to `.get<Spec>(\'Widgets\')`', 'Now `Widgets` is `null` on Android, and the `?.` in the new function does its job.'],
            ['Add `if (Platform.OS === \'ios\')` in the home screen', 'The import at the top of the home screen still loads this file on Android.'],
          ],
        },
      ],
      takeaway: 'when you see `getEnforcing`, ask: **“is this module in every app we ship, on Android and on iOS?”** If not, it must be `get`.',
    },
  ],
  recap: {
    points: [
      'A native module has a JS part and a native part. New native code needs a **new build**, not a reload.',
      'The **spec** lists what native can do. Codegen reads it and writes the connection.',
      'Quick answers can come directly. Slow work gives back a `Promise`.',
      '`getEnforcing` throws an error when the module is missing. `get` gives `null`.',
      'A listener on a native event needs `remove()` when the screen closes.',
    ],
    explain: {
      ask: 'A teammate added a package and sees “could not be found” in the app. What do you say?',
      answer:
        'The package has JavaScript and also Kotlin or Swift inside. Metro sent the JavaScript to your phone, but the app on it was built before you added the package. So the native half is missing. Build and install the app again, and it will be there. If it is still missing, check that the name in the spec is the same as in the native code.',
    },
    sources: [
      { title: 'React Native docs: Native Modules', url: 'https://reactnative.dev/docs/turbo-native-modules-introduction' },
      { title: 'React Native docs: Swift in Native Modules', url: 'https://reactnative.dev/docs/the-new-architecture/turbo-modules-with-swift' },
      { title: 'React Native docs: Events in Native Modules', url: 'https://reactnative.dev/docs/the-new-architecture/native-modules-custom-events' },
      { title: 'React Native docs: Using Codegen', url: 'https://reactnative.dev/docs/the-new-architecture/using-codegen' },
      { title: 'React Native docs: Which types Codegen knows', url: 'https://reactnative.dev/docs/appendix' },
    ],
    versions: 'This is the Turbo Module way, checked with React Native 0.89. Old tutorials use `NativeModules.Torch` and `@ReactMethod` without a spec. Use a spec for new code.',
  },
};
