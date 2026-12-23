import { useState } from 'react';
import { Badge, Btn, cn, Note, Phone, Rich, useTimeouts } from '../../kit';
import type { Driver } from '../../engine/driver';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

/* ---------- watch ---------- */

const LONG = 'Meet at the lake at 8. Bring water and a warm jacket, it gets windy. The bus back leaves at 5.';
const SHORT = 'Lake at 8. Bring water and a jacket. Bus back at 5.'.split(' ');

type Scene = { id: string; button: string; story: string };
const SCENES: Scene[] = [
  { id: 'ready', button: 'A phone with AI, all ready', story: 'Both apps work, and both look the same. This is the phone on the developer’s desk. That is why the problem is easy to miss.' },
  { id: 'loading', button: 'A new phone, AI still loading', story: 'The system is still downloading its AI. The left app only says that something went wrong. The right app tells the truth, waits, and then works.' },
  { id: 'none', button: 'A phone without this AI', story: 'Many phones are like this. The left app has a button that never works. The right app doesn’t show the button, and nobody misses anything.' },
];

type Screen = { button: boolean; line: string; tone: 'plain' | 'bad' | 'info'; words: number };
const EMPTY: Screen = { button: true, line: '', tone: 'plain', words: 0 };

function HikeApp({ name, badge, tone, screen }: { name: string; badge: string; tone: 'bad' | 'good'; screen: Screen }) {
  return (
    <div className="grid min-w-0 content-start justify-items-center gap-2">
      <Badge tone={tone}>{badge}</Badge>
      <Phone label={name} title="Hike" height={300}>
        <p className="text-[13px] leading-snug">{LONG}</p>
        {screen.button && <span className="rounded-lg bg-foreground px-2 py-1.5 text-center text-[13px] font-medium text-background">Make it short</span>}
        {screen.line && <p className={cn('text-[13px] leading-snug font-medium', screen.tone === 'bad' ? 'text-bad' : 'text-info')}>{screen.line}</p>}
        {screen.words > 0 && <p className="rounded-lg bg-good-bg p-2 text-[13px] leading-snug text-good">{SHORT.slice(0, screen.words).join(' ')}</p>}
      </Phone>
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [scene, setScene] = useState<Scene | null>(null);
  const [running, setRunning] = useState(false);
  const [left, setLeft] = useState<Screen>(EMPTY);
  const [right, setRight] = useState<Screen>(EMPTY);
  const [seen, setSeen] = useState<string[]>([]);
  const { after, clear } = useTimeouts();

  const start = (next: Scene) => {
    clear();
    setScene(next);
    setRunning(true);
    setLeft(EMPTY);
    setRight(next.id === 'none' ? { ...EMPTY, button: false } : EMPTY);
    const stream = (set: (screen: Screen) => void, from: number) => SHORT.forEach((_, i) => after(from + i * 130, () => set({ ...EMPTY, words: i + 1 })));
    const failed: Screen = { ...EMPTY, line: 'Something went wrong.', tone: 'bad' };
    let end = 500 + SHORT.length * 130;
    if (next.id === 'ready') {
      stream(setLeft, 400);
      stream(setRight, 400);
    }
    if (next.id === 'loading') {
      after(500, () => setLeft(failed));
      [20, 50, 80, 100].forEach((part, i) => after(300 + i * 450, () => setRight({ ...EMPTY, button: false, line: `Getting ready: ${part}%`, tone: 'info' })));
      stream(setRight, 2200);
      end += 1800;
    }
    if (next.id === 'none') {
      after(500, () => setLeft(failed));
      end = 1300;
    }
    after(end, () => {
      setRunning(false);
      const all = [...new Set([...seen, next.id])];
      setSeen(all);
      if (all.length === SCENES.length) done();
    });
  };

  return (
    <div className="grid items-center gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="grid grid-cols-2 gap-2.5">
        <HikeApp name="The app that never checks" badge="never checks" tone="bad" screen={left} />
        <HikeApp name="The app that checks first" badge="checks first" tone="good" screen={right} />
      </div>
      <div className="grid min-w-0 gap-3">
        {SCENES.map((one) => (
          <Btn key={one.id} variant={scene?.id === one.id ? 'soft' : 'outline'} onClick={() => start(one)} disabled={running}>
            {one.button}
          </Btn>
        ))}
        <div className="min-h-[122px]">
          <Note live>
            <Rich>{!scene ? 'Two versions of one hiking app. Pick a phone, and we tap “Make it short” in both.' : running ? 'Watch both phones.' : scene.story}</Rich>
          </Note>
        </div>
      </div>
    </div>
  );
}

/* ---------- code picture ---------- */

const PHONES = ['iPhone 17', 'iPhone 15', 'iPhone 13, iOS 18'] as const;
function Answer({ values, frame, isLast }: CodeViewProps<{ phone: (typeof PHONES)[number] }>) {
  const words = isLast ? SHORT.length : Number(frame.vars?.words ?? 0);
  const local = values.phone === 'iPhone 17';
  return (
    <div className="grid justify-items-center gap-2">
      <Phone label="The hiking app" title="Hike" height={250}>
        <p className="text-[13px] leading-snug">{LONG}</p>
        {words > 0 ? <p className="rounded-lg bg-good-bg p-2 text-[13px] leading-snug text-good">{SHORT.slice(0, words).join(' ')}</p> : <p className="text-[13px] text-soft">One moment…</p>}
      </Phone>
      {words > 0 && <Badge tone={local ? 'good' : 'info'}>{local ? 'made on the phone' : 'made on our server'}</Badge>}
    </div>
  );
}

/* ---------- stand-ins for the exercises ---------- */

const ANDROID_AI = `
import * as RN from 'react-native';
const phone = { state: 'available', downloads: 0, finish: null, breaks: false };
const android = () => ({
  prepare: ({ onProgress } = {}) => {
    phone.downloads += 1;
    onProgress?.({ phase: 'downloading', bytesDownloaded: 0, bytesToDownload: 100 });
    return new Promise((resolve) => { phone.finish = () => { phone.state = 'available'; resolve(); }; });
  },
});
android.getModelInfo = () => (phone.breaks ? Promise.reject(new Error('No AICore on this phone')) : Promise.resolve({ availability: phone.state }));
defineModule('@react-native-ai/android', { android });
`;

const WRITERS = `
const lab = { state: 'available', jobs: [], onJob: null };
function startJob(who, note, onText, signal) {
  return new Promise((resolve, reject) => {
    const job = { who, note, text: '', stopped: false, open: true };
    const close = (then) => { if (job.open) { job.open = false; then(); } };
    job.say = (words) => { if (job.open) { job.text += words; onText(job.text); } };
    job.end = () => close(resolve);
    job.fail = () => close(() => reject(new Error('The writer broke')));
    const stop = () => close(() => { job.stopped = true; reject(new Error('Aborted')); });
    lab.jobs.push(job);
    if (signal?.aborted) return stop();
    signal?.addEventListener('abort', stop);
    if (who === 'phone' && lab.state !== 'available') return job.fail();
    lab.onJob?.(job);
  });
}
const model = {
  check: () => Promise.resolve(lab.state),
  write: (note, onText, signal) => startJob('phone', note, onText, signal),
};
const server = {
  write: (note, onText, signal) => startJob('server', note, onText, signal),
};
`;

/** Without this, a check on an unfinished answer talks about “undefined” instead of the real problem. */
async function writing(t: Driver) {
  t.expect(Number(await t.eval('lab.jobs.length')) > 0, 'The button was pressed, but nobody started to write. Call `write` in `start`.');
}

export const lesson: Lesson = {
  id: 'on-device-ai',
  goal: 'plan a feature with AI on the phone that is also good on phones without it.',
  words: [
    ['On-device AI', 'A model that runs on the phone itself. It needs no server, and the text stays on the phone.'],
    ['Model', 'A very big file of numbers that can continue a text. The phone needs the file and enough memory to use it.'],
    ['Token', 'A piece of a word. Apple says: about 3 to 4 letters in English.'],
    ['Context window', 'How many tokens fit into one talk with the model: your rules, the question **and** the answer together.'],
    ['Streaming', 'Showing the answer piece by piece while it is still being written.'],
    ['Fallback', 'What the app does when the first way is not possible.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Same app, three phones',
      intro: 'Some new phones have a small AI built in. An app can use it for free, even in a plane. But **many phones don’t have it**. Here are two versions of one app. Try them on three phones.',
      View: Watch,
      takeaway: 'Always in this order: **check** if the AI is there, **offer** the feature only then, and have a **plan B**. Plan B can be your server, or no button at all.',
      simulated: 'The phones and the times are made up. The three situations are real, on Android and on iOS.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'The hiking app makes a note short. On iPhones it uses Apple’s own model, through the library `@react-native-ai/apple` and the AI SDK (`ai`). This needs **iOS 26** and a phone with Apple Intelligence. Change the phone.',
      file: 'shorten.js',
      lang: 'js',
      code: `
import { apple } from '@react-native-ai/apple';
import { streamText } from 'ai';

export async function shorten(note, show, signal) {
  const info = await apple.getModelInfo().catch(() => null);
  if (info?.availability !== 'available') {
    return askServer(note, show, signal);
  }
  const result = streamText({
    model: apple(),
    instructions: 'Write one short sentence. Add nothing new.',
    prompt: note,
    abortSignal: signal,
    onError: () => show('That did not work.'),
  });
  let text = '';
  for await (const piece of result.textStream) {
    text += piece;
    show(text);
  }
}`,
      controls: { phone: choice('Phone', PHONES) },
      frames: ({ phone }) => {
        const check = {
          at: 'apple.getModelInfo()',
          say:
            phone === 'iPhone 17'
              ? 'First we ask the phone. This one has Apple Intelligence, and its model is ready.'
              : phone === 'iPhone 15'
                ? 'First we ask the phone. The iPhone 15 **Pro** can do it, but this is the normal one. It never can.'
                : 'This phone has iOS 18. The model needs iOS 26, so the question itself **fails**. Our `catch` turns that into `null`.',
          vars: { info: phone === 'iPhone 17' ? "availability: 'available'" : phone === 'iPhone 15' ? "availability: 'deviceNotEligible'" : 'null' },
        };
        if (phone !== 'iPhone 17') {
          return [
            check,
            { at: "!== 'available'", say: 'Everything that is not `\'available\'` goes to plan B. That also covers “still downloading” and, on iOS 26, “turned off in the settings”.', vars: { 'plan B': 'yes' } },
            { at: 'askServer(', say: 'Our own server does the work. The person gets the same feature. But now the note **leaves the phone**, so the app must say that.', vars: { 'plan B': 'yes', words: '6' } },
          ];
        }
        return [
          check,
          { at: "!== 'available'", say: 'It is `\'available\'`, so we go on. No server is needed.', vars: { 'plan B': 'no' } },
          { at: 'instructions:', say: 'Small models need small, clear jobs. “Make this shorter” works well. Hard maths or facts about the world don’t.', vars: { words: '0' } },
          { at: 'abortSignal: signal', say: 'The signal comes from a `new AbortController()`. A **Stop** button calls its `abort()`, and the work ends. Without it, the phone goes on writing, and that costs battery.', vars: { words: '0' } },
          { at: 'onError:', say: 'The model can break in the middle. `textStream` doesn’t throw an error then, it only ends. So without this line, nobody would know.', vars: { words: '0' } },
          { at: 'text += piece', say: 'The answer comes in small pieces. We add each one to the text we already have.', vars: { words: '3', piece: ' 8.' } },
          { at: 'show(text)', say: 'The person can start to read right away. That feels much faster than waiting for the full answer.', vars: { words: '8' } },
        ];
      },
      View: Answer,
      more: {
        title: 'And on Android?',
        body: 'The model there is **Gemini Nano**. It lives in a system part called AICore, and only some newer phones have it, mostly the pricier ones. The sister library is `@react-native-ai/android`. It needs **Android 8**, so your app can’t run on Android 7 any more. It has other states, like `\'downloadable\'`: then your app may start the download with `prepare()`. The model is made for apps that are **in front**, and it can say “busy” or “enough for today”. The part for free questions (once called the Prompt API) is finished. Google still calls the ready-made one for summaries a beta.',
        code: `import { android } from '@react-native-ai/android';

const info = await android.getModelInfo();
if (info.availability === 'downloadable') {
  await android().prepare({ onProgress: showProgress });
}`,
      },
      simulated: 'Your browser doesn’t run the model here. `askServer` stands for your own server code. The library also needs a few helper files called “polyfills”, see its start page.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'An app for receipts must read the **printed text** on a photo. It should work on nearly every phone, without internet. What do you pick?',
          right: 2,
          options: [
            ['The big language model of the phone', 'Only some new phones have it. And it is made for writing, not for exact numbers.'],
            ['Our own model with 800 MB', 'It could work, but people would wait for a huge download, only to read a receipt.'],
            ['A small ready-made tool: ML Kit on Android, Vision on iOS', 'Reading text is an old, solved job. ML Kit adds about 4 MB and also runs on old phones. Vision is already part of iOS.'],
          ],
        },
        {
          ask: 'You want the **same** model on Android and iOS, so you ship your own with `react-native-executorch`. The file has about 810 MB. What does that mean for people?',
          right: 0,
          options: [
            ['One long download, then it works offline', 'Ask before you start it, best on Wi-Fi. The model also needs a lot of memory while it runs, so test on a cheap phone. This library needs iOS 17 or Android 8.'],
            ['Nothing, the file comes with the phone', 'That is true for the models from Apple and Google. Your own file must be downloaded first.'],
            ['Each question downloads a part of it', 'The whole file must be on the phone before the first question. After that it stays there.'],
          ],
        },
        {
          ask: 'A diary app puts **a whole year** of entries into one question for the phone’s model. What happens?',
          right: 1,
          options: [
            ['It takes longer, but it works', 'There is a hard limit, not only a slow answer.'],
            ['An error: it doesn’t fit', 'With iOS 26, and on many Android phones, only about 4,000 tokens fit, the answer included. Newer iPhones with iOS 27 can take about 8,000, still far too few for a year. Ask for one week at a time.'],
            ['The model reads only the last part', 'It doesn’t cut the text for you. You get an error and must cut it yourself.'],
          ],
        },
        {
          ask: 'The model turns “Meet at 8, **not** at 9” into “Meet at 9”. The app shows it as a fact. What is the best answer to that?',
          right: 1,
          options: [
            ['Add “never make mistakes” to the rules', 'It helps a little at most. Every language model sometimes writes wrong things, and small ones do it more often.'],
            ['Keep the real note in view, and mark the short text as made by AI', 'Then a person can check. Never let such a text decide about money, health or a door.'],
            ['Send all notes to a bigger model', 'Bigger models make mistakes too. And the notes would leave the phone.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A swap app for neighbours can make a message friendlier, on **Android** phones with Gemini Nano. The model can be `\'available\'`, `\'downloadable\'`, `\'downloading\'` or `\'unavailable\'`. Show the right thing for each. Without a model, show **nothing**.',
      file: 'FriendlyButton.jsx',
      lang: 'jsx',
      code: `
import { useEffect, useState } from 'react';
import { Button, Text } from 'react-native';
import { android } from '@react-native-ai/android';

export default function FriendlyButton({ onPress }) {
  const [state, setState] = useState('unavailable');

  useEffect(() => {
    android.getModelInfo()
      .then((info) => setState([[state]]))
      .catch(() => setState('unavailable'));
  }, []);

  async function download() {
    setState('downloading');
    await android().prepare();
    setState([[after]]);
  }

  if (state === [[offer]]) {
    return <Button title="Get the writing helper" onPress={download} />;
  }
  if (state === 'downloading') {
    return <Text>Getting the helper ready…</Text>;
  }
  if (state === 'available') {
    return <Button title="Make it friendlier" onPress={onPress} />;
  }
  return [[nothing]];
}`,
      gaps: {
        state: {
          answer: 'info.availability',
          alts: ['info?.availability'],
          hint: '`info` is an object. The word you need was in the code of the last steps: `info?.…`',
          say: (v) => (v === 'info' ? 'That is the whole object. You need the one text inside it.' : v === 'availability' ? 'Nearly. It is a part of `info`, so say that first.' : v.includes('available') && !v.includes('.') ? 'Then every phone would look the same. Use what the phone answered.' : undefined),
        },
        after: {
          answer: "'available'",
          hint: 'The download is done. Which of the four words is true now?',
          say: (v) => (v === 'available' ? 'It is a text, so it needs quotes.' : undefined),
        },
        offer: {
          answer: "'downloadable'",
          hint: 'The phone can have the model, but the file is not there yet.',
          say: (v) => (/downloading/.test(v) ? '`\'downloading\'` means it has already started. Then nobody needs a button.' : v === 'downloadable' ? 'It is a text, so it needs quotes.' : undefined),
        },
        nothing: {
          answer: 'null',
          alts: ['undefined', 'false', '<></>'],
          hint: 'What does a component return when it wants to show nothing?',
          say: (v) => (/<\w/.test(v) ? 'That still puts something on the screen. This phone can never do it, so show nothing at all.' : /^['"]/.test(v) ? 'That is a text. Give back the usual word for “show nothing”: four letters, without quotes.' : undefined),
        },
      },
      wrong: { state: "'available'", after: "'downloadable'", offer: "'downloading'", nothing: '<Text>Error</Text>' },
      run: {
        env: 'rn',
        support: ANDROID_AI,
        preview: `
import * as RN from 'react-native';
const KINDS = [['Model is ready', 'available'], ['Can be loaded', 'downloadable'], ['No model', 'unavailable']];
function Preview() {
  const [kind, setKind] = React.useState(null);
  const [text, setText] = React.useState('Give me my ladder back.');
  const pick = (next) => { phone.state = next; setText('Give me my ladder back.'); setKind(next); };
  React.useEffect(() => {
    const timer = setInterval(() => { if (phone.finish) { const end = phone.finish; phone.finish = null; setTimeout(end, 1600); } }, 200);
    return () => clearInterval(timer);
  }, []);
  return (
    <RN.View style={{ flex: 1, backgroundColor: '#f4f4f5', paddingTop: 54, paddingHorizontal: 14, gap: 8 }}>
      <RN.Text style={{ fontWeight: '600' }}>Which phone is it?</RN.Text>
      {KINDS.map(([name, id]) => (
        <RN.Pressable key={id} accessibilityRole="button" onPress={() => pick(id)} style={{ padding: 9, borderRadius: 10, backgroundColor: kind === id ? '#18181b' : '#fff' }}>
          <RN.Text style={{ color: kind === id ? '#fff' : '#18181b' }}>{name}</RN.Text>
        </RN.Pressable>
      ))}
      <RN.View style={{ marginTop: 12, backgroundColor: '#fff', borderRadius: 14, padding: 14, gap: 12, minHeight: 130 }}>
        <RN.Text style={{ fontSize: 16 }}>{text}</RN.Text>
        {kind && typeof FriendlyButton === 'function' ? <FriendlyButton key={kind} onPress={() => setText('Hi! Could I have my ladder back this week? Thank you!')} /> : null}
      </RN.View>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'A phone with the model shows “Make it friendlier”',
            run: async (t) => {
              await t.eval("phone.state = 'available'");
              await t.render('default', {});
              await t.advance(20);
              const text = await t.text();
              t.expect(text.includes('Make it friendlier'), `The model is there, but the screen shows “${text || 'nothing'}”.`);
            },
          },
          {
            name: 'A phone without the model shows nothing',
            run: async (t) => {
              await t.eval("phone.state = 'unavailable'");
              await t.render('default', {});
              await t.advance(20);
              const text = await t.text();
              t.expect(text === '', `This phone can never do it. The screen should be empty, but it shows “${text}”.`);
            },
          },
          {
            name: 'If the model is not there yet, the person can get it',
            run: async (t) => {
              await t.eval("phone.state = 'downloadable'");
              await t.render('default', {});
              await t.advance(20);
              const first = await t.text();
              t.expect(first.includes('Get the writing helper'), `The model can be downloaded, but the screen shows “${first || 'nothing'}”.`);
              await t.click('Get the writing helper');
              const during = await t.text();
              t.expect(during.includes('Getting the helper ready'), 'During the download the screen should say so.');
              await t.eval('phone.finish()');
              await t.advance(20);
              const last = await t.text();
              t.expect(last.includes('Make it friendlier'), `The download is done, but the screen shows “${last || 'nothing'}”.`);
            },
          },
        ],
      },
      passed: 'Four states, four honest screens. The download starts only after a tap, because it is big and it is the person’s data plan.',
      simulated: 'The library is a small stand-in. The names and the states are the real ones. There is a fifth one, `\'unknown\'`: the phone gave no answer. Then this button stays away too. A real app also handles a download that fails.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write `start` and `stop`. First `await model.check()`. If it says `\'available\'`, the phone writes: `model.write(note, onText, signal)`. For **any other** answer: `server.write(note, onText, signal)`. Both call `onText` with the **whole text so far**. Show it as it grows. While the work runs, the button says **Stop**, and then **Make it short** again. After Stop, the words **stay**. If the work breaks, show **That did not work.**',
      file: 'ShortNote.jsx',
      starter: `import { useRef, useState } from 'react';
import { Button, Text, View } from 'react-native';

export default function ShortNote({ note }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const stopper = useRef(null);

  async function start() {
    // job = new AbortController()
    // write(...) wants job.signal
    // job.abort() ends the work:
    // await throws an error, and
    // job.signal.aborted is true
  }

  function stop() {
  }

  return (
    <View style={{ gap: 12 }}>
      <Text>{text}</Text>
      <Button title={busy ? 'Stop' : 'Make it short'} onPress={busy ? stop : start} />
    </View>
  );
}
`,
      answer: `import { useRef, useState } from 'react';
import { Button, Text, View } from 'react-native';

export default function ShortNote({ note }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const stopper = useRef(null);

  async function start() {
    stopper.current = new AbortController();
    const { signal } = stopper.current;
    setText('');
    setBusy(true);
    try {
      const state = await model.check();
      const writer = state === 'available' ? model : server;
      await writer.write(note, setText, signal);
    } catch {
      if (!signal.aborted) setText('That did not work.');
    }
    setBusy(false);
  }

  function stop() {
    stopper.current.abort();
  }

  return (
    <View style={{ gap: 12 }}>
      <Text>{text}</Text>
      <Button title={busy ? 'Stop' : 'Make it short'} onPress={busy ? stop : start} />
    </View>
  );
}
`,
      alts: [
        `import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
const ShortNote = ({ note }) => {
  const [text, setText] = useState('');
  const [job, setJob] = useState(null);
  const start = () => {
    const mine = new AbortController();
    setJob(mine);
    setText('');
    model.check()
      .then((state) => (state === 'available' ? model.write(note, (t) => setText(t), mine.signal) : server.write(note, (t) => setText(t), mine.signal)))
      .catch(() => { if (!mine.signal.aborted) setText('That did not work.'); })
      .finally(() => setJob(null));
  };
  return (
    <View>
      {job
        ? <Pressable onPress={() => job.abort()}><Text>Stop</Text></Pressable>
        : <Pressable onPress={start}><Text>Make it short</Text></Pressable>}
      <Text>{text}</Text>
    </View>
  );
};
export default ShortNote;`,
      ],
      wrong: [
        `import { useRef, useState } from 'react';
import { Button, Text, View } from 'react-native';
export default function ShortNote({ note }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const stopper = useRef(null);
  async function start() {
    stopper.current = new AbortController();
    setBusy(true);
    try {
      await model.write(note, setText, stopper.current.signal);
    } catch {
      if (!stopper.current.signal.aborted) setText('That did not work.');
    }
    setBusy(false);
  }
  return <View><Text>{text}</Text><Button title={busy ? 'Stop' : 'Make it short'} onPress={busy ? () => stopper.current.abort() : start} /></View>;
}`,
        `import { useRef, useState } from 'react';
import { Button, Text, View } from 'react-native';
export default function ShortNote({ note }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const stopper = useRef(new AbortController());
  async function start() {
    setBusy(true);
    const signal = stopper.current.signal;
    try {
      const state = await model.check();
      await (state === 'available' ? model : server).write(note, setText, signal);
    } catch {
      if (!signal.aborted) setText('That did not work.');
    }
    setBusy(false);
  }
  return <View><Text>{text}</Text><Button title={busy ? 'Stop' : 'Make it short'} onPress={busy ? () => stopper.current.abort() : start} /></View>;
}`,
        `import { useState } from 'react';
import { Button, Text, View } from 'react-native';
export default function ShortNote({ note }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  async function start() {
    setBusy(true);
    try {
      const state = await model.check();
      await (state === 'available' ? model : server).write(note, setText);
    } catch {
      setText('That did not work.');
    }
    setBusy(false);
  }
  return <View><Text>{text}</Text><Button title={busy ? 'Stop' : 'Make it short'} onPress={busy ? () => setBusy(false) : start} /></View>;
}`,
        `import { useRef, useState } from 'react';
import { Button, Text, View } from 'react-native';
export default function ShortNote({ note }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const stopper = useRef(null);
  async function start() {
    stopper.current = new AbortController();
    setBusy(true);
    try {
      const state = await model.check();
      await (state === 'available' ? model : server).write(note, setText, stopper.current.signal);
    } catch {
      setText('That did not work.');
    }
    setBusy(false);
  }
  return <View><Text>{text}</Text><Button title={busy ? 'Stop' : 'Make it short'} onPress={busy ? () => stopper.current.abort() : start} /></View>;
}`,
        `import { useRef, useState } from 'react';
import { Button, Text, View } from 'react-native';
export default function ShortNote({ note }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const stopper = useRef(null);
  async function start() {
    stopper.current = new AbortController();
    const { signal } = stopper.current;
    let all = '';
    setBusy(true);
    try {
      const state = await model.check();
      await (state === 'available' ? model : server).write(note, (t) => { all = t; }, signal);
      setText(all);
    } catch {
      if (!signal.aborted) setText('That did not work.');
    }
    setBusy(false);
  }
  return <View><Text>{text}</Text><Button title={busy ? 'Stop' : 'Make it short'} onPress={busy ? () => stopper.current.abort() : start} /></View>;
}`,
      ],
      hints: [
        'Start with the order: make a **new** `AbortController`, clear the old text, `setBusy(true)`, check, write, `setBusy(false)`.',
        'Both writers want the same three things, so you can pick one first: `const writer = state === \'available\' ? model : server;`. As `onText` you can pass `setText` itself.',
        '`stop` is one line: `stopper.current.abort()`. Then the `await` in `start` throws an error. You need `try` and `catch`.',
        'In `catch`, ask **why** it ended. If `signal.aborted` is true, the person pressed Stop, and that is no failure. Only otherwise show the message.',
      ],
      run: {
        env: 'rn',
        support: WRITERS,
        preview: `
import * as RN from 'react-native';
const NOTE = '${LONG}';
const SAY = { phone: 'Lake at 8. Bring water and a warm jacket. The bus back is at 5.', server: 'Lake at 8, with water and a jacket. Bus back at 5.' };
function Preview() {
  const [state, setState] = React.useState('available');
  const [who, setWho] = React.useState('');
  React.useEffect(() => {
    lab.onJob = (job) => {
      setWho(job.who);
      const words = SAY[job.who].split(' ');
      words.forEach((word, i) => setTimeout(() => job.say((i ? ' ' : '') + word), 300 + i * 220));
      setTimeout(job.end, 400 + words.length * 220);
    };
    return () => { lab.onJob = null; };
  }, []);
  const pick = (next) => { lab.state = next; setState(next); setWho(''); };
  return (
    <RN.View style={{ flex: 1, backgroundColor: '#f4f4f5', paddingTop: 54, paddingHorizontal: 14, gap: 8 }}>
      <RN.View style={{ flexDirection: 'row', gap: 6 }}>
        {[['AI phone', 'available'], ['Other phone', 'unavailable']].map(([name, id]) => (
          <RN.Pressable key={id} accessibilityRole="button" onPress={() => pick(id)} style={{ flex: 1, padding: 9, borderRadius: 10, alignItems: 'center', backgroundColor: state === id ? '#18181b' : '#fff' }}>
            <RN.Text style={{ color: state === id ? '#fff' : '#18181b' }}>{name}</RN.Text>
          </RN.Pressable>
        ))}
      </RN.View>
      <RN.View style={{ marginTop: 6, backgroundColor: '#fff', borderRadius: 14, padding: 14, gap: 12 }}>
        <RN.Text style={{ color: '#52525b' }}>{NOTE}</RN.Text>
        {typeof ShortNote === 'function' ? <ShortNote key={state} note={NOTE} /> : null}
      </RN.View>
      <RN.Text style={{ fontSize: 13, color: '#52525b' }}>{who === 'phone' ? 'Writer: the phone' : who === 'server' ? 'Writer: the server' : ''}</RN.Text>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'On a phone with AI, the phone writes',
            run: async (t) => {
              await t.render('default', { note: 'A long note' });
              await t.click('Make it short');
              await t.advance(20);
              const jobs = (await t.eval('lab.jobs.map((j) => [j.who, j.note])')) as [string, string][];
              t.expect(jobs.length === 1, `After one press, ${jobs.length} writers were started. It should be 1.`);
              t.expect(jobs[0][0] === 'phone', 'The phone has a model that is ready, but the server got the work. Did you `await` the check?');
              t.expect(jobs[0][1] === 'A long note', 'The writer didn’t get the `note` from the props.');
            },
          },
          {
            name: 'The words appear one after another',
            run: async (t) => {
              await t.render('default', { note: 'A long note' });
              await t.click('Make it short');
              await t.advance(20);
              await writing(t);
              const during = await t.text();
              t.expect(!during.includes('did not work'), 'The writer broke at once. Look at the three things you give to `write`: the note, a function, and the `signal` (not the whole controller).');
              t.expect(during.includes('Stop'), 'The writer is still working, but the button doesn’t say “Stop”. Set `busy` first, and `await` the `write`.');
              await t.eval("lab.jobs[0].say('Lake')");
              const one = await t.text();
              t.expect(one.includes('Lake'), 'The first word is there, but the screen doesn’t show it yet. Show the text while it grows.');
              await t.eval("lab.jobs[0].say(' at 8')");
              const two = await t.text();
              t.expect(two.includes('Lake at 8') && !two.includes('LakeLake'), 'After the second piece the screen should show “Lake at 8”. `onText` already gives you the whole text so far.');
              await t.eval('lab.jobs[0].end()');
              await t.advance(20);
              const end = await t.text();
              t.expect(end.includes('Make it short') && end.includes('Lake at 8'), 'When the work is done, the text should stay, and the button should say “Make it short” again.');
            },
          },
          {
            name: 'Every other phone gets plan B',
            run: async (t) => {
              for (const state of ['unavailable', 'downloading']) {
                await t.eval(`(lab.state = '${state}', lab.jobs.length = 0)`);
                await t.unmount();
                await t.render('default', { note: 'A long note' });
                await t.click('Make it short');
                await t.advance(20);
                const who = (await t.eval('lab.jobs.map((j) => j.who)')) as string[];
                t.expect(who.join() === 'server', `The model said “${state}”. Then only the server should write. Started: ${who.join(', ') || 'nobody'}.`);
              }
            },
          },
          {
            name: 'Stop really stops, and the words stay',
            run: async (t) => {
              await t.render('default', { note: 'A long note' });
              await t.click('Make it short');
              await t.advance(20);
              await writing(t);
              await t.eval("lab.jobs[0].say('Lake at 8')");
              await t.click('Stop');
              await t.advance(20);
              t.expect(Boolean(await t.eval('lab.jobs[0].stopped')), 'The button was pressed, but the writer is still working and uses battery. Pass the `signal`, and call `abort()`.');
              const text = await t.text();
              t.expect(!text.includes('did not work'), 'The person pressed Stop. That is not a failure, so don’t show “That did not work.”');
              t.expect(text.includes('Lake at 8'), 'The words that were already there are gone. Keep them.');
              t.expect(text.includes('Make it short'), 'After Stop, the button should say “Make it short” again.');
            },
          },
          {
            name: 'It can start again after Stop',
            run: async (t) => {
              await t.render('default', { note: 'A long note' });
              await t.click('Make it short');
              await t.advance(20);
              await writing(t);
              await t.click('Stop');
              await t.advance(20);
              await t.click('Make it short');
              await t.advance(20);
              t.expect(Boolean(await t.eval('lab.jobs.length === 2 && lab.jobs[1].open')), 'The second try ended at once. An `AbortController` can be used only one time. Make a new one for each start.');
            },
          },
          {
            name: 'A real failure is said out loud',
            run: async (t) => {
              await t.render('default', { note: 'A long note' });
              await t.click('Make it short');
              await t.advance(20);
              await writing(t);
              await t.eval('lab.jobs[0].fail()');
              await t.advance(20);
              const text = await t.text();
              t.expect(text.includes('That did not work.'), 'The writer broke, but the screen doesn’t say “That did not work.”');
              t.expect(text.includes('Make it short'), 'After a failure, the person must be able to try again. The button still says “Stop”.');
            },
          },
        ],
      },
      passed: 'It checks, it streams, it stops, and it has a plan B. That is the whole shape of a good AI feature. In a real app, also stop the work when the screen closes.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Have the summary ready earlier',
        body: 'People had to wait while the diary wrote its summary with Gemini Nano. Now it is made **when they leave the app**, so it is ready when they come back. If it fails, we show the full entry as before.',
      },
      file: 'DiaryEntry.android.jsx',
      lang: 'jsx',
      diff: `
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
-     if (next === 'active' && !entry.summary) {
+     if (next === 'background' && !entry.summary) {
        summarize(entry.text)
          .then((text) => save(entry.id, text))
+         .catch(() => showFullEntry(entry.id));
      }
    });
    return () => sub.remove();
  }, [entry]);`,
      bug: {
        line: "if (next === 'background' && !entry.summary) {",
        why: 'Gemini Nano is for the app that is **in front**. Google says: a call from the background may be blocked, with the error `BACKGROUND_USE_BLOCKED`. So this code asks at the worst moment.',
        miss: 'That line is fine. Think about **when** this code runs now, and who is allowed to use the model at that moment.',
        missAt: {
          '.catch(() => showFullEntry(entry.id));': 'A plan B is good. But it also hides the problem: nobody sees how often it fails.',
          'return () => sub.remove();': 'This cleans up the listener. It is right.',
        },
      },
      questions: [
        {
          ask: 'The phone blocks the call. What do people see after this update?',
          right: 1,
          options: [
            ['The app crashes when they leave it', 'The `catch` takes the error. Nothing crashes.'],
            ['Never a summary, only the full entry', 'Each try fails in silence. It looks like a phone without AI, so nobody reports it.'],
            ['The summary, but a bit later', 'It is not late. The call is refused, and no later try is planned.'],
          ],
        },
        {
          ask: 'The wait was a real problem. What is a better way to make it feel short?',
          right: 0,
          options: [
            ['Start when the entry opens, show the words as they come, and save the result', 'The first words are there soon, and the next time nothing must be written at all.'],
            ['Ask the model again and again in the background', 'It can be blocked each time. That only costs battery.'],
            ['Show an empty screen until the summary is ready', 'Then the wait feels longer. The full entry is already there, so show it.'],
          ],
        },
      ],
      takeaway: 'for AI on the phone, ask three things: **is it there, is my app in front, and what if it says no?**',
    },
  ],
  recap: {
    points: [
      'Check first, offer the feature only when it works, and always have a plan B.',
      'Apple’s model needs iOS 26 and a phone with Apple Intelligence. Gemini Nano needs one of the newer Android phones on Google’s list, and your app in front.',
      'Not much text fits, often only about 4,000 tokens with the answer. Give small, clear jobs.',
      'Show the words as they come, and let people press Stop.',
      'Text that stays on the phone is private. If plan B is a server, say so. And keep the original in view, because models make mistakes.',
    ],
    explain: {
      ask: 'Your boss says: “AI on the phone is free. Let’s move the whole AI feature there and turn off the server.” What do you say?',
      answer:
        'It is free for us and private for people, but many of our users have phones without it. For them the feature would be gone. The model on the phone is also small: short texts work, long documents and hard questions don’t. I would use the phone when it can, and keep the server for the others. First we should measure how many of our users have such a phone.',
    },
    sources: [
      { title: 'Apple: Foundation Models', url: 'https://developer.apple.com/documentation/foundationmodels' },
      { title: 'Apple: Detecting available models', url: 'https://developer.apple.com/documentation/foundationmodels/detecting-available-apple-foundation-models' },
      { title: 'Google: ML Kit GenAI APIs', url: 'https://developers.google.com/ml-kit/genai' },
      { title: 'Google: Direct model access, get started', url: 'https://developers.google.com/ml-kit/genai/prompt/android/get-started' },
      { title: 'Google: ML Kit text recognition', url: 'https://developers.google.com/ml-kit/vision/text-recognition/v2' },
      { title: 'React Native AI: Apple', url: 'https://react-native-ai.dev/docs/apple/getting-started' },
      { title: 'React Native AI: Android', url: 'https://react-native-ai.dev/docs/android/getting-started' },
      { title: 'React Native AI: Errors', url: 'https://react-native-ai.dev/docs/apple/errors' },
      { title: 'AI SDK: Generating text', url: 'https://ai-sdk.dev/docs/ai-sdk-core/generating-text' },
      { title: 'React Native ExecuTorch', url: 'https://docs.swmansion.com/react-native-executorch/docs/fundamentals/getting-started' },
      { title: 'React Native ExecuTorch: Benchmarks', url: 'https://docs.swmansion.com/react-native-executorch/docs/benchmarks' },
    ],
    versions:
      'Checked in December 2026 with version 0.13 of both `@react-native-ai` libraries and AI SDK 7. In AI SDK 6, `instructions` was called `system`. Phone lists and limits change often. On iOS 26 a talk has 4,096 tokens. Most iPhones with this AI get about 8,000 from iOS 27.2, so read `contextSize` in the app and don’t write the number into your code. The ExecuTorch page shows measured memory for many models, but only as a guide. Version 1.0 of that library needs a helper (`react-native-worklets` below 0.14) that doesn’t list React Native 0.89 yet.',
  },
};
