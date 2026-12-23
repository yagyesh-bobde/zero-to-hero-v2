import { useEffect, useState } from 'react';
import { Badge, Btn, Item, Log, Phone, Row, Side, Sides, StateMap, type LogLine } from '../../kit';
import { balanced, blockOf, noComments } from '../../kit/text';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

type Place = 'none' | 'front' | 'behind' | 'hidden';
const STATES = [
  { id: 'front', title: 'Resumed', sub: 'On screen. Taps go to you.', tone: 'good' as const },
  { id: 'behind', title: 'Paused', sub: 'Maybe still visible, but something is in front.', tone: 'warn' as const },
  { id: 'hidden', title: 'Stopped', sub: 'Not visible at all.', tone: 'warn' as const },
  { id: 'none', title: 'Destroyed, or not made yet', sub: 'There is no Activity.', tone: 'bad' as const },
];
const MOVES: { name: string; from: Place; to: Place; calls: string[] }[] = [
  { name: 'Open the app', from: 'none', to: 'front', calls: ['onCreate', 'onStart', 'onResume'] },
  { name: 'Go to the home screen', from: 'front', to: 'hidden', calls: ['onPause', 'onStop'] },
  { name: 'A see-through screen opens on top', from: 'front', to: 'behind', calls: ['onPause'] },
  { name: 'Close it', from: 'behind', to: 'front', calls: ['onResume'] },
  { name: 'Come back to the app', from: 'hidden', to: 'front', calls: ['onRestart', 'onStart', 'onResume'] },
  { name: 'Swipe it away from Recents', from: 'hidden', to: 'none', calls: ['onDestroy'] },
];

function Watch({ done }: WatchProps) {
  const [place, setPlace] = useState<Place>('none');
  const [seen, setSeen] = useState<Place[]>([]);
  const [log, setLog] = useState<LogLine[]>([]);
  const visited = new Set(seen);
  useEffect(() => {
    if (visited.has('front') && visited.has('behind') && visited.has('hidden')) done();
  });
  return (
    <Sides>
      <Side label="You are the user">
        <Phone os="android" title={place === 'front' || place === 'behind' ? 'Podcasts' : undefined} label="Android phone" height={230}>
          {place === 'front' && <Item title="Episode 12" sub="Playing" right={<Badge tone="good">Live</Badge>} />}
          {place === 'behind' && (
            <div className="relative grid flex-1 place-items-center">
              <div className="absolute inset-x-0 top-0 opacity-40">
                <Item title="Episode 12" sub="Playing" />
              </div>
              <div className="relative mt-16 rounded-xl bg-card">
                <Item title="Pay for Premium" sub="Another app’s screen" tone="info" />
              </div>
            </div>
          )}
          {(place === 'hidden' || place === 'none') && (
            <div className="grid flex-1 grid-cols-3 content-center gap-3">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="aspect-square rounded-2xl bg-muted" />
              ))}
            </div>
          )}
        </Phone>
        <Row className="justify-center">
          {MOVES.filter((move) => move.from === place).map((move, i) => (
            <Btn
              key={move.name}
              variant={i === 0 ? 'primary' : 'outline'}
              onClick={() => {
                setPlace(move.to);
                setSeen([...seen, move.to]);
                setLog([...log, { text: `# ${move.name}`, tone: 'info' }, ...move.calls.map((call) => `${call}()`)]);
              }}
            >
              {move.name}
            </Btn>
          ))}
        </Row>
      </Side>
      <Side label="What Android does">
        <StateMap states={STATES} current={place} seen={seen} label="Activity states" />
        <Log label="Functions Android calls" lines={log} empty="Open the app to start." height={140} />
      </Side>
    </Sides>
  );
}

const clean = (text: string) => noComments(text);
const inClass = (text: string) => blockOf(clean(text), /class\s+MainActivity\b/) ?? clean(text);
const head = (name: string) => new RegExp(`override\\s+fun\\s+${name}\\s*\\(\\s*\\)`);
const body = (text: string, name: string) => blockOf(inClass(text), head(name));
const outside = (text: string, name: string) => head(name).test(clean(text)) && !head(name).test(inClass(text));

export const lesson: Lesson = {
  id: 'activity-lifecycle',
  goal: 'say which lifecycle function Android calls, and put start and stop code in the right pair.',
  words: [
    ['Activity', 'One window of an Android app. A React Native app usually has just one, called `MainActivity`.'],
    ['Lifecycle', 'The states an Activity goes through, from made to destroyed.'],
    ['Callback', 'A function you write, and somebody else calls. Here, Android calls it.'],
    ['override', 'Kotlin’s word for “use my version of this function”.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Drive an Activity',
      intro: 'An **Activity** is the window your app lives in. Android tells it when things change. Do what a user does, and visit **Resumed**, **Paused** and **Stopped**.',
      View: Watch,
      takeaway: 'Android calls these functions, not you. **Paused** means something is in front. **Stopped** means nobody can see you. Work you start in one function needs its partner to stop it.',
      simulated: 'This is a model of one Activity. Real phones follow the same order. Android can also remove a stopped app without calling `onDestroy`.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A podcast app listens to the phone’s motion sensor, so a shake skips a song. The sensor uses battery. So it runs **only while the app can be seen**.',
      file: 'MainActivity.kt',
      lang: 'kotlin',
      code: `
class MainActivity : ReactActivity() {
  private val shake = ShakeSensor()

  override fun onStart() {
    super.onStart()
    shake.start()
  }

  override fun onStop() {
    shake.stop()
    super.onStop()
  }
}`,
      controls: { event: choice('What the user does', ['Opens the app', 'Goes home', 'Gets a see-through pop-up']) },
      frames: ({ event }) => {
        if (event === 'Opens the app') {
          return [
            { at: 'class MainActivity', say: 'Android makes the Activity. The `:` means “is a kind of”. So `MainActivity` is a `ReactActivity`, which knows how to show your JS.', vars: { state: 'Created', sensor: 'off' } },
            { at: 'fun onStart', say: 'The window is about to be seen, so Android calls `onStart`. `override` means: run my version.', vars: { state: 'Started', sensor: 'off' } },
            { at: 'super.onStart()', say: 'First, let the parent do its own work. If you skip this line, Android stops the app with an error.', vars: { state: 'Started', sensor: 'off' } },
            { at: 'shake.start()', say: 'Now our work: turn the sensor on.', vars: { state: 'Started', sensor: 'on' } },
          ];
        }
        if (event === 'Goes home') {
          return [
            { at: 'class MainActivity', say: 'The user goes to the home screen. Android calls `onPause` first. We didn’t write one, so the parent’s version runs.', vars: { state: 'Paused', sensor: 'on' } },
            { at: 'fun onStop', say: 'Now nobody can see the window. Android calls `onStop`.', vars: { state: 'Stopped', sensor: 'on' } },
            { at: 'shake.stop()', say: 'We turn the sensor off. No battery is used while the app is hidden.', vars: { state: 'Stopped', sensor: 'off' } },
            { at: 'super.onStop()', say: 'Then the parent cleans up too. If the user comes back, `onStart` runs again and the sensor is on again.', vars: { state: 'Stopped', sensor: 'off' } },
          ];
        }
        return [
          { at: 'class MainActivity', say: 'A see-through window opens on top. Android calls `onPause`, and nothing else.', vars: { state: 'Paused', sensor: 'on' } },
          { at: 'fun onStop', say: '`onStop` does **not** run, because the app can still be seen behind the pop-up. The sensor stays on.', vars: { state: 'Paused', sensor: 'on' } },
        ];
      },
      more: {
        title: 'Where does JavaScript come in?',
        body: 'You rarely write these functions in a React Native app. React Native listens to them for you and tells your JS through `AppState`: `active` after a resume, `background` after a pause. You need this lesson to read `MainActivity.kt`, to review native code, and to understand logs.',
        lang: 'jsx',
        code: `AppState.addEventListener('change', (state) => {
  // 'active' or 'background' on Android
  console.log(state);
});`,
      },
      simulated: 'Kotlin can’t run in a browser. We show the lines in the order Android would run them.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'The user presses Home. Which functions does Android call, in order?',
          right: 1,
          options: [
            ['`onStop`, then `onPause`', 'It goes step by step: first you lose the front place, then you are hidden.'],
            ['`onPause`, then `onStop`', 'First the app is no longer in front. Then nobody can see it.'],
            ['`onDestroy`', 'Going home doesn’t destroy the Activity. It waits, stopped, so coming back is fast.'],
          ],
        },
        {
          ask: 'A video must keep playing while a see-through payment window is on top. Where should you stop the video?',
          right: 2,
          options: [
            ['In `onPause`', 'That runs as soon as the payment window opens, while the video can still be seen.'],
            ['In `onDestroy`', 'Too late. The video would keep playing after the user goes home. And `onDestroy` is not promised to run.'],
            ['In `onStop`', 'It runs only when the app can’t be seen any more. That is what we want.'],
          ],
        },
        {
          ask: 'You save a draft only in `onDestroy`. What can go wrong?',
          right: 0,
          options: [
            ['Android may remove the app without calling it, and the draft is lost', 'When memory is low, Android can end the whole app while it is stopped. Save earlier.'],
            ['The draft is saved two times', '`onDestroy` runs at most once for one Activity.'],
            ['Nothing, it always runs at the end', 'It often runs, but not always. Android’s docs say so clearly.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A map screen shows where you are. It should follow you **only while the app is in front**, and stop as soon as anything covers it.',
      file: 'MainActivity.kt',
      lang: 'kotlin',
      code: `
override fun [[on]]() {
  super.onResume()
  location.start()
}

override fun onPause() {
  location.[[off]]()
  super.[[parent]]()
}`,
      gaps: {
        on: {
          answer: 'onResume',
          hint: 'Which function runs when the app is in front? Its partner below is `onPause`.',
          say: (v) => (v === 'onStart' ? 'Close. `onStart` means “can be seen”. We want “in front”, the partner of `onPause`.' : v.toLowerCase() === 'onresume' ? 'Right name. Check the capital letters: Kotlin cares about them.' : undefined),
        },
        off: { answer: 'stop', hint: 'We called `start()` above. What is the opposite?' },
        parent: {
          answer: 'onPause',
          hint: 'Always call the parent’s version of the **same** function.',
          say: (v) => (v === 'onStop' || v === 'onResume' ? 'Call the parent’s version of the function you are in. Look at its name two lines up.' : undefined),
        },
      },
      wrong: { on: 'onStart', off: 'stop', parent: 'onPause' },
      View: ({ right, passed }) => {
        const inFront = right.on && right.off;
        return (
          <Phone os="android" title="Map" label="Map app" height={220}>
            <Item title="Your place" sub={passed ? 'Follows you only in front' : right.on ? 'Follows you' : 'Not moving'} tone={right.on ? 'good' : undefined} />
            <Item title="Battery" sub={inFront ? 'Saved while covered' : 'Used even when covered'} tone={inFront ? 'good' : 'bad'} />
          </Phone>
        );
      },
      passed: 'All three are right. `onResume` and `onPause` are partners: start in one, stop in the other.',
      simulated: 'We compare your words with the right ones. Kotlin doesn’t run here.',
    },
    {
      kind: 'text',
      title: 'Now write it yourself',
      task: 'A chat app shows “typing…” using a live connection called `chat`. Connect with `chat.connect()` when the app **becomes visible**. Disconnect with `chat.disconnect()` when it is **no longer visible**. Call the parent’s version in both.',
      file: 'MainActivity.kt',
      lang: 'kotlin',
      starter: `class MainActivity : ReactActivity() {
  private val chat = ChatConnection()

  // connect when the app becomes visible


  // disconnect when it is no longer visible

}
`,
      answer: `class MainActivity : ReactActivity() {
  private val chat = ChatConnection()

  override fun onStart() {
    super.onStart()
    chat.connect()
  }

  override fun onStop() {
    chat.disconnect()
    super.onStop()
  }
}
`,
      alts: [
        `class MainActivity : ReactActivity() {
  private val chat = ChatConnection()
  override fun onStop() {
    super.onStop()
    chat.disconnect()
  }
  override fun onStart()
  {
    super.onStart(); chat.connect()
  }
}`,
      ],
      wrong: [
        `class MainActivity : ReactActivity() {
  private val chat = ChatConnection()
  override fun onStart() {
    super.onStart()
    chat.connect()
  }
  override fun onDestroy() {
    chat.disconnect()
    super.onDestroy()
  }
}`,
        `class MainActivity : ReactActivity() {
  private val chat = ChatConnection()
  override fun onStart() { chat.connect() }
  override fun onStop() { chat.disconnect() }
}`,
      ],
      hints: [
        '“Becomes visible” is `onStart`. “No longer visible” is `onStop`.',
        'Each one looks like this: `override fun onStart() { ... }`',
        'Inside `onStart`: first `super.onStart()`, then `chat.connect()`. Do the same with the other pair.',
      ],
      checks: [
        {
          name: 'The brackets match',
          test: (text) => balanced(clean(text)) || 'Not complete yet. A `{` or `(` has no partner.',
        },
        {
          name: 'It connects when the app becomes visible',
          test: (text) => {
            const start = body(text, 'onStart');
            if (outside(text, 'onStart')) return '`onStart` is outside the class. Move it above the last `}` of `MainActivity`.';
            if (start === null) return /chat\.connect/.test(body(text, 'onResume') ?? '') ? '`onResume` runs when the app is in front. For “visible”, use the one before it.' : 'Write `override fun onStart() { ... }`.';
            return /chat\s*\.\s*connect\s*\(\s*\)/.test(start) || 'Call `chat.connect()` inside `onStart`.';
          },
        },
        {
          name: 'It disconnects when nobody can see it',
          test: (text) => {
            const stop = body(text, 'onStop');
            if (outside(text, 'onStop')) return '`onStop` is outside the class. Move it above the last `}` of `MainActivity`.';
            if (stop === null) {
              if (/disconnect/.test(body(text, 'onDestroy') ?? '')) return '`onDestroy` is too late, and Android may never call it. Use the partner of `onStart`.';
              if (/disconnect/.test(body(text, 'onPause') ?? '')) return '`onPause` also runs when the app is only covered, but still visible. Use the next one.';
              return 'Write `override fun onStop() { ... }`.';
            }
            return /chat\s*\.\s*disconnect\s*\(\s*\)/.test(stop) || 'Call `chat.disconnect()` inside `onStop`.';
          },
        },
        {
          name: 'Both call the parent’s version',
          test: (text) =>
            ['onStart', 'onStop'].every((name) => new RegExp(`super\\s*\\.\\s*${name}\\s*\\(\\s*\\)`).test(body(text, name) ?? '')) ||
            'Add `super.onStart()` and `super.onStop()`. Without them Android stops the app with an error.',
        },
      ],
      View: ({ passed }) => (
        <Phone os="android" title="Chat" label="Chat app" height={225}>
          <Item title="Sam" sub={passed.includes('It connects when the app becomes visible') ? 'typing…' : 'last seen today'} tone={passed.includes('It connects when the app becomes visible') ? 'good' : undefined} />
          <Item title="After you go home" sub={passed.includes('It disconnects when nobody can see it') ? 'Connection closed' : 'Connection still open'} tone={passed.includes('It disconnects when nobody can see it') ? 'good' : 'bad'} />
        </Phone>
      ),
      passed: 'You wrote a matching pair. Reviewers look for exactly this: every start has its stop.',
      simulated: 'We read your Kotlin and look for the right parts. We don’t compile it, so a small typo elsewhere can slip through.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Keep the camera light on while scanning', body: 'The scanner needs light. We turn the torch on when the app is in front, and off when the app closes.' },
      file: 'MainActivity.kt',
      lang: 'kotlin',
      diff: `
  class MainActivity : ReactActivity() {
    private val torch = Torch(this)

+   override fun onResume() {
+     super.onResume()
+     torch.on()
+   }
+
+   override fun onDestroy() {
+     torch.off()
+     super.onDestroy()
+   }
  }`,
      bug: {
        line: 'fun onDestroy()',
        why: 'The light goes on in `onResume`, but goes off only in `onDestroy`. Those two are not partners.',
        miss: 'That line is fine by itself. Match each “on” with the moment it goes “off”.',
        missAt: {
          'torch.off()': 'The call is right. Look at **when** it runs: which function is it in?',
          'fun onResume()': 'Turning it on when the app is in front makes sense. When does it go off again?',
        },
      },
      questions: [
        {
          ask: 'Someone scans a code, then goes to the home screen. What happens?',
          right: 1,
          options: [
            ['The light goes off, because the app closed', 'Going home doesn’t destroy the Activity. It is only stopped.'],
            ['The light stays on in their pocket and eats the battery', 'Only `onPause` and `onStop` run. `onDestroy` may come much later, or never.'],
            ['The app crashes', 'Nothing crashes. The bug is quiet, and that makes it worse.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 0,
          options: [
            ['Move `torch.off()` into `onPause`', '`onPause` is the partner of `onResume`. The light is on only while the app is in front.'],
            ['Move `torch.on()` into `onCreate`', 'Then it comes on once and still never goes off in time.'],
            ['Call `torch.off()` in both `onDestroy` and `onCreate`', 'Neither one runs when the user goes home.'],
          ],
        },
      ],
      takeaway: 'check the pairs: `onCreate` with `onDestroy`, `onStart` with `onStop`, `onResume` with `onPause`. **Is every start stopped by its own partner?**',
    },
  ],
  recap: {
    points: [
      'Android calls the lifecycle functions. You only fill them in.',
      '`onResume` and `onPause`: in front, or not. `onStart` and `onStop`: visible, or not.',
      'Stop things in the partner of the function that started them.',
      'Never count on `onDestroy`. Android can remove a hidden app without calling it.',
    ],
    explain: {
      ask: 'A tester says: “the app drains my battery when it’s closed”. How could the lifecycle explain that?',
      answer:
        'When you leave an app, Android usually doesn’t close it. It calls onPause and onStop, and the app waits in the background. If we start something in onResume, like a sensor or the camera light, and stop it only in onDestroy, it keeps running while nobody sees the app. I would look for things that start in one function and don’t stop in its partner.',
    },
    sources: [
      { title: 'Android docs: The activity lifecycle', url: 'https://developer.android.com/guide/components/activities/activity-lifecycle' },
      { title: 'React Native docs: AppState', url: 'https://reactnative.dev/docs/appstate' },
    ],
    versions: 'These functions have worked this way for many Android versions. Checked with Android 17 (API 37) and React Native 0.89.',
  },
};
