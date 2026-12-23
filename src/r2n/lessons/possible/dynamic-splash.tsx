import { CookingPot, ImageOff } from 'lucide-react';
import { useState } from 'react';
import { Badge, Btn, Choice, cn, Lanes, Rich, Row, Side, Sides, Toggle, useTimeouts, type Block } from '../../kit';
import { choice, codeStep, toggle, type Lesson, type WatchProps } from '../../types';

/* ---------- a phone that shows one moment of the start ---------- */

/** `system` is the picture the phone draws. `second` is our own splash. `jump` is a second splash that doesn’t match. */
type Scene = 'icons' | 'system' | 'second' | 'jump' | 'home';
type StartPhoneProps = { label: string; scene: Scene; winter?: boolean; picture?: boolean; turn?: number; height?: number };

const SNOW = [
  [14, 20], [32, 11], [58, 17], [80, 9], [88, 30], [10, 46], [90, 56], [24, 84], [66, 86], [46, 93], [86, 88], [8, 92],
];
const Logo = ({ className, turn = 0 }: { className?: string; turn?: number }) => (
  <span className={cn('grid place-items-center rounded-2xl', className)} style={{ transform: `rotate(${turn}deg)` }}>
    <CookingPot aria-hidden className="size-3/5" />
  </span>
);

function StartPhone({ label, scene, winter, picture, turn = 0, height = 230 }: StartPhoneProps) {
  const purple = scene === 'system' || scene === 'second';
  return (
    <div role="group" aria-label={label} className="mx-auto w-full max-w-[190px] rounded-[28px] border border-strong bg-muted p-1.5 shadow-sm">
      <div className={cn('relative overflow-hidden rounded-[22px] border text-sm', purple ? 'bg-(--pic-violet) text-(--pic-on)' : 'bg-card')} style={{ height }}>
        {scene === 'icons' && (
          <div className="grid h-full grid-cols-3 content-center gap-3 p-4">
            {Array.from({ length: 9 }, (_, i) =>
              i === 4 ? <Logo key={i} className="aspect-square w-full bg-(--pic-violet) text-(--pic-on)" /> : <span key={i} aria-hidden className="aspect-square rounded-2xl bg-muted" />,
            )}
          </div>
        )}
        {purple && (
          <>
            {scene === 'second' && winter && (
              <div aria-hidden className="absolute inset-0 animate-rise">
                {SNOW.map(([x, y]) => (
                  <span key={`${x}-${y}`} className="absolute size-2 rounded-full bg-(--pic-on)" style={{ left: `${x}%`, top: `${y}%` }} />
                ))}
              </div>
            )}
            <div className="absolute inset-0 grid place-items-center">
              <Logo turn={turn} className="size-16 bg-(--pic-on) text-(--pic-violet)" />
            </div>
            {scene === 'second' && <div className="absolute inset-x-2 top-[68%] animate-rise text-center text-[15px] font-semibold">{winter ? 'Happy winter' : 'Hello'}</div>}
          </>
        )}
        {scene === 'jump' && (
          <div className="grid h-full content-start justify-items-center gap-3 p-4 pt-6">
            <Logo className="size-10 bg-(--pic-violet) text-(--pic-on)" />
            {picture ? (
              <div className="grid h-24 w-full animate-rise place-items-center rounded-xl bg-(--pic-sky) text-[13px] font-semibold text-(--pic-night)">Winter picture</div>
            ) : (
              <div className="grid h-24 w-full place-content-center justify-items-center gap-1 rounded-xl border border-dashed border-strong text-xs text-soft">
                <ImageOff aria-hidden className="size-5" />
                Not here yet
              </div>
            )}
          </div>
        )}
        {scene === 'home' && (
          <div className="grid content-start gap-2 p-3 pt-5 text-left">
            <span className="text-[15px] font-semibold">Dinner ideas</span>
            {['Soup', 'Pancakes', 'Curry'].map((name) => (
              <div key={name} className="rounded-xl border bg-surface px-3 py-2 text-[13px]">{name}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- 1. watch: the first two seconds, two ways ---------- */

// Example numbers, in milliseconds.
const SPAN = 2600;
const NATIVE = 600;
const JS = 1000;
const SMOOTH_HOME = 1700;
const PICTURE = 2000;
const JUMP_HOME = 2400;
const PHONES = ['Android', 'iPhone'] as const;
type Os = (typeof PHONES)[number];
/** Always on the page, so nobody has to read against the clock. The one that is happening now lights up. */
const PHASES: { name: string; from: number; to: number; text: Record<Os, string> }[] = [
  {
    name: '1. The system',
    from: 0,
    to: NATIVE,
    text: {
      Android: 'It shows a picture from inside your app. None of your code runs yet. Android can move the icon by itself.',
      iPhone: 'It shows a picture from inside your app. None of your code runs yet. On an iPhone, this picture stands still.',
    },
  },
  {
    name: '2. Your native code',
    from: NATIVE,
    to: JS,
    text: {
      Android: 'It can keep the splash there, and choose how it goes away.',
      iPhone: 'It starts, but people still see the same still picture.',
    },
  },
  {
    name: '3. Your JavaScript',
    from: JS,
    to: SPAN,
    text: {
      Android: 'Left: a flash, a jump, and a wait for a picture from the internet. Right: it begins exactly like the first picture.',
      iPhone: 'Left: a flash, a jump, and a wait for a picture from the internet. Right: it begins exactly like the first picture.',
    },
  },
];

function Watch({ done }: WatchProps) {
  const [os, setOs] = useState<Os>('Android');
  const [saved, setSaved] = useState(true);
  const [now, setNow] = useState<number | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const { after, clear } = useTimeouts();

  const change = (fn: () => void) => {
    clear();
    setNow(null);
    fn();
  };
  const start = () => {
    clear();
    setNow(0);
    for (let i = 1; i <= 52; i += 1) after(i * 50, () => setNow((i / 52) * SPAN));
    // By now both second splashes are on the screen, and the difference is clear.
    after(1450, () => {
      const next = [...seen, os];
      setSeen(next);
      if (PHONES.every((name) => next.includes(name))) done();
    });
  };

  const at = now ?? 0;
  const scene = (second: Scene, home: number): Scene => (now === null ? 'icons' : at < JS ? 'system' : at < home ? second : 'home');
  const blocks = (list: Block[]) => (now === null ? [] : list);
  const turn = os === 'Android' && at < JS ? Math.round((at / JS) * 360) : 0;
  const ended = at >= SPAN;

  return (
    <Sides>
      <Side label="What people see">
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-2 text-center">
            <span>
              <Badge tone="bad">Two pictures</Badge>
            </span>
            <StartPhone label="Start with two different pictures" scene={scene('jump', JUMP_HOME)} picture={at >= PICTURE} turn={turn} />
          </div>
          <div className="grid gap-2 text-center">
            <span>
              <Badge tone="good">One smooth start</Badge>
            </span>
            <StartPhone label="One smooth start" scene={scene('second', SMOOTH_HOME)} winter={saved} turn={turn} />
          </div>
        </div>
        <Row className="justify-center">
          <Btn variant="primary" onClick={start}>
            Start the app
          </Btn>
        </Row>
      </Side>
      <Side label="Who draws?">
        <ol className="grid gap-1.5">
          {PHASES.map(({ name, from, to, text }) => {
            const active = now !== null && !ended && at >= from && at < to;
            return (
              <li key={name} aria-current={active ? 'step' : undefined} className={cn('rounded-xl border px-3 py-2 text-sm leading-relaxed', active ? 'border-info-line bg-info-bg' : 'bg-surface')}>
                <b className="font-semibold">{name}</b>
                <span className="block">{text[os]}</span>
              </li>
            );
          })}
        </ol>
        <Choice label="The phone" options={PHONES} value={os} onChange={(next) => change(() => setOs(next))} />
        <Toggle label="The winter look was saved on the last visit" checked={saved} onChange={(next) => change(() => setSaved(next))} />
        <Lanes
          label="The first seconds"
          span={SPAN}
          now={at}
          lanes={[
            { name: '1. The system', blocks: blocks([{ at: 0, len: NATIVE, text: 'first picture', tone: 'info' }]) },
            { name: '2. Your native code', blocks: blocks([{ at: NATIVE, len: JS - NATIVE, text: 'starts', tone: 'plain' }]) },
            {
              name: '3. Your JavaScript (the smooth start)',
              blocks: blocks([
                { at: JS, len: SMOOTH_HOME - JS, text: 'your splash', tone: 'good' },
                { at: SMOOTH_HOME, len: SPAN - SMOOTH_HOME, text: 'home', tone: 'plain' },
              ]),
            },
          ]}
        />
      </Side>
    </Sides>
  );
}

/* ---------- 5. write: a stand-in for the splash library and the server ---------- */

const support = `
const boot = { hides: 0, watchers: new Set() };
const BootSplash = {
  hide: async () => { boot.hides += 1; boot.watchers.forEach((fn) => fn()); },
  isVisible: () => boot.hides === 0,
};
defineModule('react-native-bootsplash', { default: BootSplash, ...BootSplash });
const shelf = { calls: [], onCall: null };
function loadShelf() {
  return new Promise((resolve, reject) => {
    const call = { resolve: () => resolve(['Dune', 'Emma']), reject: () => reject(new Error('No internet')) };
    shelf.calls.push(call);
    shelf.onCall?.(call);
  });
}
`;

export const lesson: Lesson = {
  id: 'dynamic-splash',
  goal: 'say what can move or change in the first second of your app, and build a second splash that nobody notices is a second one.',
  words: [
    ['Splash screen', 'The first picture when an app starts from zero. Apple calls it the **launch screen**. If the app is still open in the background, there is no splash.'],
    ['Native code', 'The Kotlin or Swift part of your app. It starts before your JavaScript.'],
    ['Theme', 'On Android, a named list of looks in a file inside your app: colours, the splash icon and more.'],
    ['Animated vector', 'An Android drawing that can move. It is an XML file, not a video.'],
    ['Second splash', 'A screen you draw yourself, right after the first picture. It can do anything.'],
    ['Reduce motion', 'A phone setting for people who get sick or dizzy from moving pictures.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Who draws the first second?',
      intro: 'A recipe app wants a winter look at the start. Two teams built it. Press **Start the app** and compare. Then do it on the other **phone** too.',
      View: Watch,
      takeaway:
        'There are **three phases**. First the system draws a picture that was packed into your app. Then your native code can run. Then your JavaScript draws. Your own ideas belong in phase three, in a second splash that **starts exactly like the first picture**.',
      simulated: 'This is a slow-motion model with example numbers. Good starts are much shorter. The moving icon needs Android 12 or newer.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'The recipe app again. `BootSplash` is the library **react-native-bootsplash**. It holds the first picture on top of your app until you call `hide`. `SecondSplash` is our own screen. It begins with the same colour, and the same logo in the same place.',
      file: 'App.jsx',
      lang: 'jsx',
      code: `
export default function App() {
  const [look, setLook] = useState('plain');
  const [step, setStep] = useState('wait');

  useEffect(() => {
    const limit = new Promise((go) => setTimeout(go, 3000));
    const work = Promise.allSettled([
      AsyncStorage.getItem('look').then((v) => setLook(v ?? 'plain')),
      loadRecipes(),
    ]);
    Promise.race([work, limit])
      .then(() => BootSplash.hide())
      .then(() => setStep('play'));
  }, []);

  if (step === 'done') return <Home />;
  return (
    <SecondSplash look={look} play={step === 'play'}
      onEnd={() => setStep('done')} />
  );
}`,
      controls: {
        recipes: choice('The recipes from the server', ['Arrive fast', 'Fail', 'Never answer']),
        winter: toggle('A winter look was saved last time', true),
      },
      frames: ({ recipes, winter }) => {
        const look = winter ? 'winter' : 'plain';
        const hangs = recipes === 'Never answer';
        return [
          { at: "useState('wait')", say: 'The person tapped the icon a moment ago. The system’s picture is on the screen. Now JavaScript starts, and only now can we decide anything.', vars: { look: 'plain', step: 'wait' } },
          { at: ['<SecondSplash', 'onEnd={'], say: 'We draw our own splash. Nobody sees it yet, because the first picture is still **on top**. That is good: ours has time to get ready.', vars: { look: 'plain', step: 'wait' } },
          { at: 'const limit', say: 'A promise that is done after 3 seconds. It is our promise to the person: you never look at a logo longer than this. Shorter is even better.', vars: { look: 'plain', step: 'wait' } },
          {
            at: "getItem('look')",
            say: winter ? 'We read the look that we **saved on the last visit**. It is on the phone, so it is fast and works without internet.' : 'Nothing was saved. This is what happens on the very first start. So we use the plain look, and nobody misses anything.',
            vars: { look, step: 'wait' },
          },
          {
            at: 'loadRecipes()',
            say: hangs ? 'The server never answers. No error, no data, nothing.' : recipes === 'Fail' ? 'No internet, so this fails.' : 'The recipes arrive after half a second.',
            vars: { look, step: 'wait', recipes: hangs ? 'waiting' : recipes === 'Fail' ? 'failed' : 'here' },
          },
          {
            at: hangs ? 'Promise.race' : 'Promise.allSettled',
            say: hangs
              ? '`race` goes on with whoever is first. The work never finishes, so the **limit** wins after 3 seconds. Without it, this app would show a logo forever.'
              : recipes === 'Fail'
                ? '`allSettled` waits until every job is over. A failed job counts as **over** too. With `Promise.all` and no `catch`, the splash would stay forever.'
                : '`allSettled` waits until every job is over. Both are, so `race` goes on. We don’t wait for the 3 seconds.',
            vars: { look, step: 'wait', waited: hangs ? '3 s' : '0.5 s' },
          },
          { at: 'BootSplash.hide()', say: 'The first picture goes away. Under it is our splash, and it looks **the same**. So the person sees no change at all.', vars: { look, step: 'wait' } },
          { at: "setStep('play')", say: 'Now our splash may move. Keep it short. If **Reduce motion** is on, skip the movement. You can ask with `AccessibilityInfo.isReduceMotionEnabled()`.', vars: { look, step: 'play' } },
          { at: "setStep('done')", say: recipes === 'Arrive fast' ? 'The movement is over. Home takes its place, with the recipes.' : 'The movement is over, and Home opens. Home must say that the recipes are missing. The splash is not the place for that.', vars: { look, step: 'done' } },
        ];
      },
      View: ({ values, frame }) => {
        const step = frame.vars?.step;
        const scene: Scene = step === 'done' ? 'home' : step === 'play' ? 'second' : 'system';
        return <StartPhone label="Phone of the person" scene={scene} winter={values.winter} />;
      },
      more: {
        title: 'How does the first picture get a moving icon, or a dark version?',
        body: 'Android 12 and newer can play an animated vector as the splash icon. You name it in the splash theme. Google’s advice is at most 1,000 ms. The splash doesn’t wait for the end of it, so it must look fine when it is cut off. This theme is for Google’s helper library, which `expo-splash-screen` uses too. **bootsplash** has its own theme and soon puts a **still** copy on top, so there the icon moves only for a moment. A second theme in the folder `values-night` is used when the phone is dark. An iPhone can’t move anything here. Its launch screen is a fixed layout without any code, but its colours and pictures can have a dark version.',
        lang: 'xml',
        code: `<style name="Splash" parent="Theme.SplashScreen">
  <item name="windowSplashScreenBackground">
    @color/plum
  </item>
  <item name="windowSplashScreenAnimatedIcon">
    @drawable/pot_moves
  </item>
  <item name="windowSplashScreenAnimationDuration">
    800
  </item>
  <item name="postSplashScreenTheme">
    @style/AppTheme
  </item>
</style>`,
      },
      simulated: 'The code is real JavaScript, but here we only walk through it. The times are example numbers.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'The designer wants the logo to **spin from the very first moment** on an iPhone. What do you answer?',
          right: 2,
          options: [
            ['“Easy, I put a GIF in the launch screen.”', 'The launch screen is a fixed layout. It can show a still picture, but it can’t play anything.'],
            ['“I start the spin in Swift, before JavaScript.”', 'Swift code of your app can’t run in the launch screen either. iOS shows it before your app is ready.'],
            ['“The first picture stands still. The spin can start a moment later, in our own splash.”', 'Right. If our splash begins with the same picture, it looks like the logo starts to spin.'],
          ],
        },
        {
          ask: 'You put a holiday picture on your server this morning. Someone installs the app today and opens it for the **first time**. What can the splash show?',
          right: 0,
          options: [
            ['Only what was packed into the app', 'Nothing was saved on this phone yet. Show the plain look, load the picture later, and use it on the next start.'],
            ['The holiday picture, because the server has it', 'It would have to be downloaded first. Until then, there is a hole.'],
            ['Nothing, the app must wait for the picture', 'Then the first thing a new person does in your app is wait.'],
          ],
        },
        {
          ask: 'Someone opens this app in a plane, without internet. What do they see?',
          code: `loadUser().then(() => BootSplash.hide());`,
          lang: 'js',
          right: 1,
          options: [
            ['The home screen with an error', 'They would, if the splash went away. But who hides it?'],
            ['The splash, forever', '`then` runs only when it works. The request fails, so `hide` is never called. The app isn’t broken, but nobody can get in.'],
            ['A crash', 'A failed promise doesn’t close the app. It only stays on the logo.'],
          ],
        },
        {
          ask: 'Your animated Android icon needs 4 seconds. On a fast phone, the app calls `hide` after half a second. What happens?',
          right: 1,
          options: [
            ['Android waits until the animation is over', 'The length you write in the theme doesn’t hold the splash. Your app decides when it goes.'],
            ['The animation is cut off', 'So it must look fine at every moment. Google’s advice is one second at most.'],
            ['The animation goes on over the home screen', 'The icon belongs to the splash. When the splash goes, the icon goes too.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro:
        'Android has one more trick. While the app is open, you can pick another splash theme for the **next** start, with `setSplashScreenTheme`. Android remembers it. This works from Android 12, and in code that is API number **31**. The special id `ID_NULL` means “no choice”: then the normal theme from the manifest is back.',
      file: 'WinterSplash.kt',
      lang: 'kotlin',
      code: `
fun setWinterSplash(activity: Activity, on: Boolean) {
  if (Build.VERSION.SDK_INT < [[since]]) return

  val theme =
    if (on) R.style.Splash_Winter
    else Resources.[[normal]]

  activity.splashScreen.[[choose]](theme)
}`,
      gaps: {
        since: {
          answer: '31',
          alts: ['Build.VERSION_CODES.S', 'VERSION_CODES.S'],
          hint: 'The code wants the API number of Android 12, not the name.',
          say: (v) => (v === '12' ? 'Android 12 is the name for people. The code compares API numbers.' : v === '33' || v === '32' ? 'That number came a bit later. Android 12 started with a smaller one. It is in the text above.' : undefined),
        },
        normal: {
          answer: 'ID_NULL',
          hint: 'The special id for “no choice”. It is in the text above.',
          say: (v) => (/^Resources\./.test(v) ? '`Resources.` is already there. Write only the part after the dot.' : v === 'null' || v === '0' ? 'The function wants a number with a name. Look for the special id in the text above.' : v.toUpperCase() === 'ID_NULL' ? 'Right name. It is written in capital letters.' : undefined),
        },
        choose: {
          answer: 'setSplashScreenTheme',
          hint: 'The function from the text above. It sets the theme of the splash screen.',
          say: (v) => (v === 'setTheme' ? '`setTheme` changes the screen that is open now. We want the **splash** of the next start.' : /\(/.test(v) ? 'The brackets are already there. Write only the name.' : v.toLowerCase() === 'setsplashscreentheme' ? 'Right name. Check the capital letters.' : undefined),
        },
      },
      wrong: { since: '12', normal: 'ID_NULL', choose: 'setSplashScreenTheme' },
      View: ({ passed }) => (
        <div className="grid grid-cols-2 gap-3">
          <Side label="This start">
            <StartPhone label="This start" scene="system" height={190} />
          </Side>
          <Side label="Next start" tone={passed ? 'good' : 'plain'}>
            <div className="relative">
              <StartPhone label="Next start" scene="system" height={190} />
              {passed && (
                <div aria-hidden className="absolute inset-x-0 bottom-5 flex animate-rise justify-center gap-2">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <span key={i} className={cn('size-2.5 rounded-full bg-(--pic-on)', i % 2 && '-translate-y-3')} />
                  ))}
                </div>
              )}
            </div>
          </Side>
        </div>
      ),
      passed:
        'The next start is winter, from the very first moment. Two limits: the theme must already be **in the app**, so you can’t download one. And never rename it. Android saves its name, and after an update it wouldn’t find it. **bootsplash** needs one more step: its `init` line in `MainActivity.kt` must get the same theme, or the normal look jumps in after the winter one. On an iPhone, your app can’t change its launch screen.',
      simulated: 'We compare your words with the right ones. Kotlin doesn’t run here. The snow stands for whatever is in your winter theme.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'A library app. Read the saved look with `AsyncStorage.getItem(\'look\')`. If it is `winter`, show the text **Happy winter**. If not, show **Welcome**. `loadShelf()` is given to you. It gets the books, and it can **fail** or **never answer**. Call `BootSplash.hide()` when both jobs are over, also after an error. After **2 seconds**, hide it anyway. Call `hide` only **one time**.',
      file: 'App.jsx',
      starter: `import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BootSplash from 'react-native-bootsplash';

export default function App() {
  const [look, setLook] = useState(null);

  useEffect(() => {
    // Too early: nothing is ready yet.
    // Two jobs: read the look, load the shelf.
    // Then a limit, and only then hide.
    BootSplash.hide();
  }, []);

  return (
    <View style={{ flex: 1, alignItems: 'center', paddingTop: 90 }}>
      <Text style={{ fontSize: 24 }}>Welcome</Text>
    </View>
  );
}
`,
      answer: `import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BootSplash from 'react-native-bootsplash';

export default function App() {
  const [look, setLook] = useState(null);

  useEffect(() => {
    const limit = new Promise((go) => setTimeout(go, 2000));
    const work = Promise.allSettled([
      AsyncStorage.getItem('look').then(setLook),
      loadShelf(),
    ]);
    Promise.race([work, limit]).then(() => BootSplash.hide());
  }, []);

  return (
    <View style={{ flex: 1, alignItems: 'center', paddingTop: 90 }}>
      <Text style={{ fontSize: 24 }}>
        {look === 'winter' ? 'Happy winter' : 'Welcome'}
      </Text>
    </View>
  );
}
`,
      alts: [
        `import React from 'react';
import { Text } from 'react-native';
import Storage from '@react-native-async-storage/async-storage';
import { hide } from 'react-native-bootsplash';

function App() {
  const [winter, setWinter] = React.useState(false);
  React.useEffect(() => {
    let hidden = false;
    const open = () => {
      if (hidden) return;
      hidden = true;
      clearTimeout(timer);
      hide({ fade: true });
    };
    const timer = setTimeout(open, 2000);
    async function prepare() {
      try {
        const saved = await Storage.getItem('look');
        setWinter(saved === 'winter');
        await loadShelf();
      } catch (error) {
        console.log('We open without the shelf');
      } finally {
        open();
      }
    }
    prepare();
    return () => clearTimeout(timer);
  }, []);
  return winter ? <Text>Happy winter</Text> : <Text>Welcome</Text>;
}
export default App;`,
        `import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BootSplash from 'react-native-bootsplash';
export default function App() {
  const [look, setLook] = useState('plain');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 2000);
    const saved = AsyncStorage.getItem('look').then((v) => setLook(v)).catch(() => {});
    const books = loadShelf().catch(() => {});
    Promise.all([saved, books]).then(() => setReady(true));
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (ready) BootSplash.hide();
  }, [ready]);
  return <Text>{look === 'winter' ? 'Happy winter' : 'Welcome'}</Text>;
}`,
      ],
      wrong: [
        `import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BootSplash from 'react-native-bootsplash';
export default function App() {
  const [look, setLook] = useState(null);
  useEffect(() => {
    const limit = new Promise((go) => setTimeout(go, 2000));
    const work = Promise.allSettled([AsyncStorage.getItem('look').then(setLook), loadShelf()]);
    Promise.race([work, limit]).then(() => BootSplash.hide());
  });
  return <Text>{look === 'winter' ? 'Happy winter' : 'Welcome'}</Text>;
}`,
        `import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BootSplash from 'react-native-bootsplash';
export default function App() {
  const [look, setLook] = useState(null);
  useEffect(() => {
    Promise.allSettled([AsyncStorage.getItem('look').then(setLook), loadShelf()]).then(() => BootSplash.hide());
  }, []);
  return <Text>{look === 'winter' ? 'Happy winter' : 'Welcome'}</Text>;
}`,
        `import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BootSplash from 'react-native-bootsplash';
export default function App() {
  const [look, setLook] = useState(null);
  useEffect(() => {
    AsyncStorage.getItem('look').then(setLook);
    loadShelf().catch(() => {}).then(() => BootSplash.hide());
    setTimeout(() => BootSplash.hide(), 2000);
  }, []);
  return <Text>{look === 'winter' ? 'Happy winter' : 'Welcome'}</Text>;
}`,
        `import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BootSplash from 'react-native-bootsplash';
export default function App() {
  const [look, setLook] = useState(null);
  useEffect(() => {
    AsyncStorage.getItem('look').then(setLook);
    loadShelf().catch(() => {});
    BootSplash.hide();
  }, []);
  return <Text>{look === 'winter' ? 'Happy winter' : 'Welcome'}</Text>;
}`,
      ],
      hints: [
        'Two jobs, one group: `const work = Promise.allSettled([ ... ]);` It is done when every job is over, also after an error.',
        'The first job: `AsyncStorage.getItem(\'look\').then(setLook)`. The second job: `loadShelf()`.',
        'The limit: `const limit = new Promise((go) => setTimeout(go, 2000));`',
        'Whoever is first: `Promise.race([work, limit]).then(() => BootSplash.hide());` A promise goes on only once, so `hide` is called only once.',
      ],
      run: {
        env: 'rn',
        support,
        preview: `
import * as RN from 'react-native';
function Preview() {
  const [round, setRound] = React.useState(0);
  const [hidden, setHidden] = React.useState(false);
  const [winter, setWinter] = React.useState(false);
  const Mine = typeof App === 'function' ? App : null;
  React.useEffect(() => {
    const fn = () => setHidden(true);
    boot.watchers.add(fn);
    return () => { boot.watchers.delete(fn); };
  }, []);
  const start = (mode) => {
    shelf.onCall = (call) => {
      if (mode === 'good') setTimeout(call.resolve, 900);
      if (mode === 'bad') setTimeout(call.reject, 900);
    };
    setHidden(false);
    setRound(round + 1);
  };
  const Try = ({ label, onPress }) => (
    <RN.Pressable onPress={onPress} style={{ backgroundColor: '#eee8fb', borderRadius: 12, padding: 11 }}>
      <RN.Text style={{ textAlign: 'center', color: '#4b2a9c' }}>{label}</RN.Text>
    </RN.Pressable>
  );
  return (
    <RN.View style={{ flex: 1 }}>
      <RN.View style={{ flex: 1 }}>
        {Mine && round > 0 ? <Mine key={round} /> : null}
        {!hidden ? (
          <RN.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#7c4ddb', alignItems: 'center', justifyContent: 'center' }}>
            <RN.View style={{ width: 64, height: 64, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
              <RN.Text style={{ fontSize: 30, fontWeight: '700', color: '#7c4ddb' }}>L</RN.Text>
            </RN.View>
            <RN.Text style={{ color: '#fff', marginTop: 10 }}>{round ? 'Splash' : 'Pick a start below'}</RN.Text>
          </RN.View>
        ) : null}
      </RN.View>
      <RN.View style={{ padding: 14, paddingBottom: 26, gap: 7 }}>
        <Try label="Start: the server answers" onPress={() => start('good')} />
        <Try label="Start: no internet" onPress={() => start('bad')} />
        <Try label="Start: the server never answers" onPress={() => start('never')} />
        <Try label={winter ? 'Forget the winter look' : 'Save the winter look'} onPress={() => {
          if (winter) phone.storage.delete('look'); else phone.storage.set('look', 'winter');
          setWinter(!winter);
        }} />
      </RN.View>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'It hides the splash when the books are there',
            run: async (t) => {
              await t.render('default');
              await t.advance(300);
              t.expect((await t.eval('shelf.calls.length')) === 1, `\`loadShelf()\` was called ${String(await t.eval('shelf.calls.length'))} times. Call it one time, inside the effect.`);
              t.expect((await t.eval('boot.hides')) === 0, 'The books are not there yet, but the splash is already gone. Wait for `loadShelf()`. And look at your `then`: it needs `() =>` before `BootSplash.hide()`, or `hide` runs at once.');
              await t.eval('shelf.calls[0].resolve()');
              await t.advance(50);
              t.expect((await t.eval('boot.hides')) === 1, 'Both jobs are over, but the splash is still there. Don’t make people wait for the limit.');
              const text = await t.text();
              t.expect(text.includes('Welcome'), `No look was saved, so the screen should say “Welcome”. It says “${text}”.`);
            },
          },
          {
            name: 'It uses the look from last time',
            run: async (t) => {
              await t.eval("void phone.storage.set('look', 'winter')");
              await t.render('default');
              await t.advance(0);
              await t.eval('shelf.calls[0]?.resolve()');
              await t.advance(50);
              const text = await t.text();
              t.expect(text.includes('Happy winter') && !text.includes('Welcome'), `The look \`winter\` was saved last time. The screen says “${text}”. It should say “Happy winter”.`);
            },
          },
          {
            name: 'It hides the splash after an error',
            run: async (t) => {
              await t.render('default');
              await t.advance(0);
              await t.eval('shelf.calls[0]?.reject()');
              await t.advance(50);
              t.expect((await t.eval('boot.hides')) === 1, 'There is no internet, and `loadShelf()` failed. The splash is still there. An error is also an end, so hide it.');
            },
          },
          {
            name: 'It hides the splash after 2 seconds',
            run: async (t) => {
              await t.render('default');
              await t.advance(1800);
              t.expect((await t.eval('boot.hides')) === 0, 'The server is slow, and the splash was gone before 2 seconds were over.');
              await t.advance(400);
              if ((await t.eval('boot.hides')) === 0) {
                await t.advance(8000);
                t.fail(
                  Number(await t.eval('boot.hides')) > 0
                    ? 'The server never answers. Your limit works, but it comes later than 2 seconds. 2 seconds are `2000` milliseconds.'
                    : 'The server never answers. More than 2 seconds are over, and people still look at the splash. Add a limit.',
                );
              }
            },
          },
          {
            name: 'It hides the splash only one time',
            run: async (t) => {
              await t.render('default');
              await t.advance(2200);
              await t.eval('shelf.calls[0]?.resolve()');
              await t.advance(3000);
              const late = Number(await t.eval('boot.hides'));
              t.expect(late === 1, `The limit was over first, and the books came later. \`hide\` was called ${late} times. It should be 1.`);
              await t.unmount();
              // With a saved look the screen draws again, so an effect without [] starts everything twice.
              await t.eval("void (boot.hides = 0, shelf.calls = [], phone.storage.set('look', 'winter'))");
              await t.render('default');
              await t.advance(100);
              const loads = Number(await t.eval('shelf.calls.length'));
              t.expect(loads <= 1, `One start should load the shelf one time. It was loaded ${loads} times. Is the \`[]\` at the end of \`useEffect\` missing?`);
              await t.eval('shelf.calls.at(-1)?.resolve()');
              await t.advance(3000);
              const early = Number(await t.eval('boot.hides'));
              t.expect(early === 1, `The books came first, and then the 2 seconds were over. \`hide\` was called ${early} times. It should be 1.`);
            },
          },
        ],
      },
      passed: 'All checks pass. Good internet, no internet, or a server that sleeps: people always get in. And the look from the last visit works without internet. In a real app, ask one more question: must people wait for the books at all? Often it is better to open at once and show grey shapes until they come.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Fresh splash picture every day',
        body: 'Until now, a new picture showed up one visit late, because we saved it first. Now the splash always shows **today’s** picture, and marketing can change it at any time. I tested it on the office Wi-Fi, and it was there every time.',
      },
      file: 'SecondSplash.jsx',
      lang: 'jsx',
      diff: `
  export function SecondSplash({ saved, play, onEnd }) {
    const move = useSplashMove({ play, onEnd });
    return (
      <View style={[styles.fill, { backgroundColor: PLUM }]}>
        <Animated.Image source={LOGO} style={[styles.logo, move]} />
-       {saved && <Image source={saved.file} style={styles.art} />}
+       <Text style={styles.hello}>Hello again</Text>
+       <Image source={{ uri: TODAY_URL }} style={styles.art} />
      </View>
    );
  }`,
      bug: {
        line: 'source={{ uri: TODAY_URL }}',
        why: 'This picture comes from the internet **while the splash is on the screen**. The splash is there for about a second. On a slow phone line, people see a hole, and maybe the picture pops in just before it all goes away.',
        miss: 'That line works without internet. Look for the one that needs something the phone may not have yet.',
        missAt: {
          'backgroundColor: PLUM': 'Good. It is the same colour as the system’s first picture, so there is no flash.',
          'Animated.Image source={LOGO}': 'The logo is packed into the app, so it is always there.',
          'Hello again': 'A text needs no internet. In our own splash it is fine. Apple says no only for text in the launch screen itself.',
        },
      },
      questions: [
        {
          ask: 'Who gets hurt?',
          right: 1,
          options: [
            ['Nobody, the picture is loaded in no time', 'On office Wi-Fi it is. In a train or a basement, it isn’t.'],
            ['Everyone with slow or no internet, and everyone on their first start', 'They see an empty place in the first second of your app.'],
            ['Only people with old phones', 'The newest phone has no signal in a tunnel either.'],
          ],
        },
        {
          ask: 'What is the best fix?',
          right: 2,
          options: [
            ['Keep the splash open until the picture has loaded', 'Now people wait for a picture they didn’t ask for. Without internet, they wait forever.'],
            ['Show a loading spinner in the hole', 'It is honest, but now your app starts with a spinner.'],
            ['Download it **after** the app is open, save the file, and show it on the next start', 'That is what the old code did. One visit late is the price for a splash that always works.'],
          ],
        },
      ],
      takeaway: 'for everything on a splash, ask: **is it already on this phone?** If not, it is for the next start.',
    },
  ],
  recap: {
    points: [
      'Three phases: the system draws, then native code can run, then JavaScript draws.',
      'iPhone: the first picture is a fixed layout. No code, no movement. It can have a light and a dark version. Apple wants it to look like the first screen of your app, without text or adverts.',
      'Android 12 and newer: the first icon can move. Your app can also pick another theme, but it counts for the **next** start.',
      'Everything else goes into a second splash. Same colour, same logo, same place, or people see a flash.',
      'Hide the splash when you are ready, after an error, **and** after a time limit.',
      'Google’s advice: hold the splash only for small things that are already on the phone. For things from the internet, open the app and show grey shapes.',
      'Is a second splash a good idea? Google would rather have only one. Apple allows one after the start. So use it to fill time that people wait anyway, keep it short, and respect Reduce motion.',
    ],
    explain: {
      ask: 'A teammate says: “Let’s show the new logo animation for three full seconds. It looks so good!”',
      answer:
        'It looks good the first time. But people start our app again and again, and each time they would wait three seconds for nothing. Apple even says that the launch screen is not a place for branding. Let’s play a short version while the app is loading anyway. When the app is ready, we stop it. And if someone has Reduce motion on, we don’t play it at all.',
    },
    sources: [
      { title: 'Android docs: Splash screens', url: 'https://developer.android.com/develop/ui/views/launch/splash-screen' },
      { title: 'Android docs: One splash, not two', url: 'https://developer.android.com/develop/ui/views/launch/splash-screen/migrate' },
      { title: 'Android reference: setSplashScreenTheme', url: 'https://developer.android.com/reference/android/window/SplashScreen' },
      { title: 'Apple: Specifying your app’s launch screen', url: 'https://developer.apple.com/documentation/xcode/specifying-your-apps-launch-screen' },
      { title: 'Apple’s design guide: Launching', url: 'https://developer.apple.com/design/human-interface-guidelines/launching' },
      { title: 'react-native-bootsplash', url: 'https://github.com/zoontek/react-native-bootsplash' },
      { title: 'Expo docs: expo-splash-screen', url: 'https://docs.expo.dev/versions/latest/sdk/splash-screen/' },
    ],
    versions:
      'Checked in December 2026 with react-native-bootsplash 7.4 and expo-splash-screen 58. Use only one of the two. The Expo one needs the `expo` package. In bootsplash, `useHideAnimation` helps you place your second splash exactly over the first, and its tool makes dark pictures only with a paid key. What we say about its still copy and its `init` line comes from its code, not from its docs. On Android 11 and older, Google’s helper library shows the same splash, but the icon stands still.',
  },
};
