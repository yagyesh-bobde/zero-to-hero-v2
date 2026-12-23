import { useEffect, useState } from 'react';
import { Btn, Item, Log, Phone, Row, Side, Sides, StateMap, type LogLine } from '../../kit';
import { balanced, blockOf, noComments } from '../../kit/text';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

type AppMode = 'gone' | 'active' | 'inactive' | 'background' | 'suspended';
const MODES = [
  { id: 'active', title: 'Active', sub: 'On screen, and you can tap it', tone: 'good' as const },
  { id: 'inactive', title: 'Inactive', sub: 'You see it, but something is in front', tone: 'warn' as const },
  { id: 'background', title: 'Background', sub: 'Not on screen. Code runs a little longer', tone: 'info' as const },
  { id: 'suspended', title: 'Suspended', sub: 'Frozen in memory. No code runs', tone: 'warn' as const },
  { id: 'gone', title: 'Terminated', sub: 'Not running, not in memory', tone: 'bad' as const },
];
type Move = { label: string; to: AppMode; calls: LogLine[] };
const NOTHING = { text: '(iOS calls nothing)', tone: 'warn' as const };
const RETURN: Move = { label: 'Open the app again', to: 'active', calls: ['sceneWillEnterForeground', 'sceneDidBecomeActive'] };
const MOVES: Record<AppMode, Move[]> = {
  gone: [{ label: 'Open the app', to: 'active', calls: ['scene(willConnectTo:)', 'sceneWillEnterForeground', 'sceneDidBecomeActive'] }],
  active: [
    { label: 'Pull down notifications', to: 'inactive', calls: ['sceneWillResignActive'] },
    { label: 'Go to the home screen', to: 'background', calls: ['sceneWillResignActive', 'sceneDidEnterBackground'] },
  ],
  inactive: [{ label: 'Push them back up', to: 'active', calls: ['sceneDidBecomeActive'] }],
  background: [{ label: 'Wait a few seconds', to: 'suspended', calls: [NOTHING] }, RETURN],
  suspended: [RETURN, { label: 'iOS needs the memory', to: 'gone', calls: [NOTHING] }],
};

const HomeScreen = ({ app }: { app: string }) => (
  <div className="grid flex-1 grid-cols-4 content-center gap-x-3 gap-y-2">
    {Array.from({ length: 8 }, (_, i) => (
      <div key={i} className={i === 5 ? 'aspect-square rounded-xl border border-info-line bg-info-bg' : 'aspect-square rounded-xl bg-muted'} title={i === 5 ? app : undefined} />
    ))}
  </div>
);

function Watch({ done }: WatchProps) {
  const [mode, setMode] = useState<AppMode>('gone');
  const [seen, setSeen] = useState<AppMode[]>([]);
  const [log, setLog] = useState<LogLine[]>([]);
  const [count, setCount] = useState(0);
  const alive = mode === 'active' || mode === 'inactive' || mode === 'background';
  useEffect(() => {
    if (!alive) return;
    const id = window.setInterval(() => setCount((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, [alive]);
  const go = (move: Move) => {
    const all = [...seen, move.to];
    setMode(move.to);
    setSeen(all);
    setLog([...log, `# ${move.label}`, ...move.calls]);
    if (move.to === 'gone') setCount(0);
    if (all.includes('inactive') && all.includes('suspended')) done();
  };
  const onScreen = mode === 'active' || mode === 'inactive';
  return (
    <Sides>
      <Side label="The phone">
        <Phone title={onScreen ? 'Tea timer' : undefined} label="Tea timer app" height={220}>
          {onScreen ? (
            <div className="relative flex-1">
              <div className="grid h-full place-items-center text-4xl font-semibold tabular-nums">{count}</div>
              {mode === 'inactive' && (
                <div className="absolute -inset-3 grid content-start gap-2 bg-muted p-3">
                  <Item title="Mia" sub="Is the tea ready?" />
                  <Item title="Calendar" sub="Swimming at five" />
                </div>
              )}
            </div>
          ) : (
            <HomeScreen app="Tea timer" />
          )}
        </Phone>
        <Row className="min-h-11 justify-center">
          {MOVES[mode].map((move, i) => (
            <Btn key={move.label} variant={i === 0 ? 'primary' : 'outline'} onClick={() => go(move)}>
              {move.label}
            </Btn>
          ))}
        </Row>
        <p className="text-center text-sm text-soft tabular-nums">
          {mode === 'gone' ? 'The timer in your JS: gone' : `The timer in your JS: ${count} seconds, ${alive ? 'still counting' : 'frozen'}`}
        </p>
      </Side>
      <Side label="What iOS thinks">
        <StateMap states={MODES} current={mode} seen={seen} label="States of the app" />
        <Log label="What iOS calls in your code" lines={log} empty="Open the app first." height={120} />
      </Side>
    </Sides>
  );
}

const CALLBACK = (name: string) => new RegExp(`func\\s+${name}\\s*\\(\\s*_(?:\\s+\\w+)?\\s*:\\s*UIScene\\s*\\)`);
const NAMES = ['sceneDidBecomeActive', 'sceneWillResignActive', 'sceneDidEnterBackground', 'sceneWillEnterForeground'];
const calls = (text: string, name: string, method: string) => new RegExp(`\\bworkout\\s*\\.\\s*${method}\\s*\\(\\s*\\)`).test(blockOf(noComments(text), CALLBACK(name)) ?? '');
/** Checks that `workout.method()` stands in the function that iOS calls at the right moment. */
const inside = (name: string, method: string, others: Record<string, string>) => (text: string) => {
  if (calls(text, name, method)) return true;
  const source = noComments(text);
  const other = NAMES.find((one) => one !== name && calls(text, one, method));
  if (other) return others[other] ?? `\`workout.${method}()\` is in \`${other}\`. That is another moment.`;
  if (/func\s+application(Did|Will)/.test(source)) return 'Functions that start with `application` are not called in an app with scenes. Use the ones that start with `scene`.';
  if (new RegExp(`func\\s+${name}\\b`).test(source) && !CALLBACK(name).test(source)) return `iOS only finds \`${name}\` when it looks like this: \`func ${name}(_ scene: UIScene)\`.`;
  if (CALLBACK(name).test(source)) return `\`${name}\` is there, but \`workout.${method}()\` is not in it yet.`;
  return `Nothing calls \`workout.${method}()\` at the right moment yet.`;
};

export const lesson: Lesson = {
  id: 'app-lifecycle',
  goal: 'say what iOS does with your app when people leave it, and save their work in time.',
  words: [
    ['Scene', 'One copy of your app’s screen. iPhone apps normally have one.'],
    ['SceneDelegate', 'A class in your app. iOS calls its functions when the scene appears, hides or goes away.'],
    ['Callback', 'A function that you write and somebody else calls. Here, iOS does.'],
    ['Suspended', 'The app is still in memory, but frozen. None of your code runs.'],
    ['App switcher', 'The row of app cards you see when you swipe up from the bottom and hold.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The timer that stops counting',
      intro: 'This tea timer counts in JavaScript. Press **Open the app**. Then pull down the notifications, go to the home screen and wait. Watch the timer, and what iOS calls.',
      View: Watch,
      takeaway: 'Behind the home screen, your app gets a few more seconds. Then iOS **freezes it**. It calls nothing when it freezes the app, and nothing when it removes it. So save when the app goes to the background. There may be no later moment.',
      simulated: 'This is a model. On a real phone iOS decides when to freeze an app, and when to remove it from memory.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A diary app does two things. It **hides the page** when you stop using it, and it **saves** when you leave. Pick what the person does.',
      file: 'SceneDelegate.swift',
      lang: 'swift',
      code: `
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?
  let cover = PrivacyCover()
  let draft = DiaryDraft()

  func sceneWillResignActive(_ scene: UIScene) {
    window?.addSubview(cover)
  }

  func sceneDidEnterBackground(_ scene: UIScene) {
    draft.save()
  }

  func sceneWillEnterForeground(_ scene: UIScene) {
    draft.refreshDate()
  }

  func sceneDidBecomeActive(_ scene: UIScene) {
    cover.removeFromSuperview()
  }
}`,
      controls: { what: choice('What does the person do?', ['Pulls down notifications', 'Goes home', 'Comes back']) },
      frames: ({ what }) => {
        if (what === 'Comes back') {
          return [
            { at: 'func sceneWillEnterForeground', say: 'The person taps the icon. First iOS says: you **will** be on screen soon. The old cover is still there.', vars: { 'AppState in JS': 'background' } },
            { at: 'draft.refreshDate()', say: 'A good place to refresh what got old. Maybe it is tomorrow now.', vars: { 'AppState in JS': 'background' } },
            { at: 'func sceneDidBecomeActive', say: 'Now the app is on screen and people can tap it. In JS, `AppState` changes to `active`.', vars: { 'AppState in JS': 'active' } },
            { at: 'cover.removeFromSuperview()', say: '“Superview” is Apple’s word for the parent. So this takes the cover away. The diary page is back.', vars: { 'AppState in JS': 'active' } },
          ];
        }
        const first = [
          { at: 'func sceneWillResignActive', say: '“Resign active” means: you **stop** being the app that people tap. iOS calls this first, whatever comes next.', vars: { 'AppState in JS': 'inactive' } },
          { at: 'window?.addSubview(cover)', say: 'Put a plain cover on top of everything. Nobody next to you can read the diary now.', vars: { 'AppState in JS': 'inactive' } },
        ];
        if (what === 'Pulls down notifications') {
          return [
            ...first,
            { at: 'func sceneDidEnterBackground', say: 'iOS does **not** call this one. The app is still there, behind the notifications.', vars: { 'AppState in JS': 'inactive' } },
            { at: 'cover.removeFromSuperview()', say: 'The person pushes the notifications up again. The app is active, and the cover goes away. No “enter foreground”, because it never left.', vars: { 'AppState in JS': 'active' } },
          ];
        }
        return [
          ...first,
          { at: 'func sceneDidEnterBackground', say: 'The app is off the screen. You have a few seconds. After this, iOS takes a picture of your app for the app switcher. The cover is on it, not the diary.', vars: { 'AppState in JS': 'background' } },
          { at: 'draft.save()', say: 'Save **now**. Next, iOS freezes the app. Later it may remove it, and it won’t tell you.', vars: { 'AppState in JS': 'background', draft: 'saved' } },
        ];
      },
      View: ({ values, index }) => {
        const covered = values.what === 'Comes back' ? index < 3 : values.what === 'Goes home' ? index >= 1 : index === 1 || index === 2;
        return (
          <Phone title={covered ? undefined : 'My diary'} label="Diary app" height={190}>
            {covered ? (
              <div className="grid flex-1 place-items-center rounded-xl bg-muted text-soft">Diary is hidden</div>
            ) : (
              <Item className="[&_.truncate]:whitespace-normal" title={values.what === 'Comes back' ? 'Welcome back' : 'Today'} sub="I was scared of the test, but it went well." />
            )}
          </Phone>
        );
      },
      more: {
        title: 'How do I see this in JavaScript?',
        body: 'React Native listens to the same moments and gives you `AppState`. “Will resign active” becomes `inactive`. “Did enter background” becomes `background`. “Did become active” becomes `active`. There is no word for suspended, because no JS runs then. New in React Native 0.89: the `useAppState()` hook. Before that you wrote `AppState.addEventListener`.',
        lang: 'jsx',
        code: `const state = useAppState();

useEffect(() => {
  if (state === 'background') saveDraft();
}, [state]);`,
      },
      simulated: '`PrivacyCover` and `DiaryDraft` are our own made-up classes. A real SceneDelegate also has the function that starts React Native.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'A gym app counts a break with `setInterval`, one step per second. The person goes to the home screen for 5 minutes and comes back. iOS didn’t remove the app. What does the counter show?',
          right: 1,
          options: [
            ['About 300 seconds', 'That is how much time passed. But the timer was frozen for most of it.'],
            ['Only a few seconds more than before', 'The app was soon suspended, so the timer stood still. Save the **start time** instead, and count from there.'],
            ['0, it starts again', 'That happens after iOS removed the app from memory. This time it was only frozen.'],
          ],
        },
        {
          ask: 'A video app pauses when `AppState` is not `active`. A person pulls down the notifications to read a message. What happens to the video?',
          right: 0,
          options: [
            ['It pauses', 'The state becomes `inactive`, and that is not `active`.'],
            ['It plays on, because the app is still on screen', 'You can still see it, but it is not active. This code only checks for `active`.'],
            ['It stops and the app goes to the background', 'The app doesn’t leave. It is only behind something for a moment.'],
          ],
        },
        {
          ask: 'An agent saves the shopping list in `applicationWillTerminate`, “right before the app ends”. A person writes a list, goes home and plays a big game. iOS removes the app. Is the list saved?',
          right: 2,
          options: [
            ['Yes, iOS calls it before it removes an app', 'The app was frozen when iOS removed it. Frozen code can’t be called.'],
            ['Yes, but only on new iPhones', 'It is the same on all of them. A suspended app gets no last call.'],
            ['No', 'iOS removes a suspended app without calling anything. Save when the app goes to the background.'],
          ],
        },
        {
          ask: 'An old app makes its window in `AppDelegate` and has no scene setup. You build it with Xcode 27 (the iOS 27 SDK) and start it on an iPhone with iOS 27. What happens?',
          right: 2,
          options: [
            ['It runs as before', 'That was true with older SDKs. The rule came with this one.'],
            ['It runs, but `AppState` is wrong', 'It doesn’t get far enough to run your JS.'],
            ['It doesn’t start', 'Apps built with this SDK must use scenes. React Native’s new template already does.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'The same diary, now in JavaScript. Hide the text whenever the app is **not active**. Save the draft when the app is in the **background**, and only then. `saveDraft()` is given to you. Try the three buttons in the phone.',
      file: 'Diary.jsx',
      lang: 'jsx',
      code: `
import { useEffect } from 'react';
import { Text, View, useAppState } from 'react-native';

export default function Diary() {
  const state = useAppState();
  const hidden = state [[compare]] '[[shown]]';

  useEffect(() => {
    if (state === '[[away]]') saveDraft();
  }, [state]);

  return (
    <View style={{ padding: 24, paddingTop: 60 }}>
      <Text>{hidden ? 'Hidden' : 'I saw a fox today'}</Text>
    </View>
  );
}`,
      gaps: {
        compare: {
          answer: '!==',
          alts: ['!='],
          hint: 'It should be hidden when the state is **not** this word.',
          say: (v) => (/^={2,3}$/.test(v) ? 'This hides the text while people read it, and shows it when they leave. Turn it around.' : undefined),
        },
        shown: {
          answer: 'active',
          hint: 'The word for “on screen, and people can tap it”.',
          say: (v) => (v === 'inactive' ? 'Then the text is hidden while people use the app. Which word means they are using it?' : v === 'background' ? 'Then it is only shown in the background, where nobody sees it.' : v === 'foreground' ? 'Makes sense, but `AppState` has another word for it.' : undefined),
        },
        away: {
          answer: 'background',
          hint: 'The person went to the home screen or to another app.',
          say: (v) => (v === 'inactive' ? 'That also happens when someone only pulls down the notifications. Which word means the app is off the screen?' : v === 'suspended' ? 'JS never sees that. No code runs then. Take the state right before it.' : undefined),
        },
      },
      wrong: { compare: '===', shown: 'inactive', away: 'inactive' },
      run: {
        env: 'rn',
        support: 'const saves = [];\nfunction saveDraft() { saves.push("draft"); }',
        preview: `
import { Pressable, Text, View } from 'react-native';
const MOMENTS = [['active', 'Use the app'], ['inactive', 'Pull down notifications'], ['background', 'Go home']];
function Preview() {
  const [now, setNow] = React.useState('active');
  const go = (next) => {
    phone.setAppState(next);
    setNow(next);
  };
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={{ height: 150 }}>{typeof Diary === 'function' ? <Diary /> : null}</View>
      <View style={{ paddingHorizontal: 20, gap: 8 }}>
        <Text style={{ color: '#52525b' }}>AppState: {now}</Text>
        {MOMENTS.map(([id, label]) => (
          <Pressable key={id} onPress={() => go(id)} style={{ borderWidth: 1, borderColor: id === now ? '#2563eb' : '#d4d4d8', borderRadius: 12, padding: 12 }}>
            <Text>{label}</Text>
          </Pressable>
        ))}
        <Text style={{ color: '#52525b' }}>Drafts saved: <Saved now={now} /></Text>
      </View>
    </View>
  );
}
function Saved({ now }) {
  const [count, setCount] = React.useState(0);
  React.useEffect(() => {
    const id = setTimeout(() => setCount(saves.length), 50);
    return () => clearTimeout(id);
  }, [now]);
  return count;
}`,
        checks: [
          {
            name: 'You can read the diary while you use the app',
            run: async (t) => {
              await t.render('default');
              t.expect((await t.text()).includes('fox'), 'The app is active, but the diary text is hidden.');
            },
          },
          {
            name: 'The text is hidden behind the notifications',
            run: async (t) => {
              await t.render('default');
              await t.eval("phone.setAppState('inactive')");
              t.expect(!(await t.text()).includes('fox'), 'The app is inactive, and everyone can still read the diary.');
              t.expect((await t.eval('saves.length')) === 0, 'The draft was saved while the app was only `inactive`. We want that in the background.');
            },
          },
          {
            name: 'The draft is saved in the background',
            run: async (t) => {
              await t.render('default');
              await t.eval("phone.setAppState('inactive')");
              await t.eval("phone.setAppState('background')");
              const saves = await t.eval('saves.length');
              t.expect(saves === 1, `The app went to the background, and the draft was saved ${String(saves)} times. It should be 1.`);
              await t.eval("phone.setAppState('active')");
              t.expect((await t.text()).includes('fox'), 'The person came back, but the diary is still hidden.');
            },
          },
        ],
      },
      passed: 'Right. One word decides who can read the diary, another one decides when it is safe on the phone.',
    },
    {
      kind: 'text',
      title: 'Now write it yourself',
      task: 'A workout app has a `workout` object. Write three functions in the SceneDelegate. Each gets `(_ scene: UIScene)`. **1.** The app stops being active: call `workout.pause()`. **2.** The app is active: call `workout.resume()`. **3.** The app is in the background: call `workout.save()`.',
      file: 'SceneDelegate.swift',
      lang: 'swift',
      starter: `class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?
  let workout = Workout()

  // your three functions

}
`,
      answer: `class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?
  let workout = Workout()

  func sceneWillResignActive(_ scene: UIScene) {
    workout.pause()
  }

  func sceneDidBecomeActive(_ scene: UIScene) {
    workout.resume()
  }

  func sceneDidEnterBackground(_ scene: UIScene) {
    workout.save()
  }
}
`,
      alts: [
        `class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?
  let workout = Workout()

  // runs last
  func sceneDidEnterBackground(_ s: UIScene) { self.workout.save() }
  func sceneDidBecomeActive( _ s: UIScene )
  {
    print("hello")
    self.workout.resume()
  }
  func sceneWillResignActive(_: UIScene) {
    workout.pause()
    workout.save()
  }
}`,
      ],
      wrong: [
        `class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  let workout = Workout()

  func sceneDidEnterBackground(_ scene: UIScene) {
    workout.pause()
    workout.save()
  }

  func sceneWillEnterForeground(_ scene: UIScene) {
    workout.resume()
  }
}`,
        `class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  let workout = Workout()

  func applicationWillResignActive(_ application: UIApplication) {
    workout.pause()
  }
  func applicationDidBecomeActive(_ application: UIApplication) {
    workout.resume()
  }
  func applicationDidEnterBackground(_ application: UIApplication) {
    workout.save()
  }
}`,
        `class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  let workout = Workout()

  func sceneWillResignActive(_ scene: UIScene) {
    workout.pause()
  }
  func sceneDidBecomeActive() {
    workout.resume()
  }
  func sceneDidEnterBackground(_ scene: UIScene) {
    // workout.save()
  }
}`,
      ],
      hints: [
        'All three names start with `scene`. One has “Will” in it, two have “Did”.',
        'The names are `sceneWillResignActive`, `sceneDidBecomeActive` and `sceneDidEnterBackground`.',
        'One of them looks like this: `func sceneDidBecomeActive(_ scene: UIScene) { workout.resume() }`.',
      ],
      checks: [
        { name: 'The brackets match', test: (text) => balanced(noComments(text)) || 'Not complete yet. A `{` or `(` has no partner.' },
        {
          name: 'The workout pauses when the app stops being active',
          test: inside('sceneWillResignActive', 'pause', {
            sceneDidEnterBackground: 'You pause in the background. When someone only pulls down the notifications, the workout runs on. Which moment comes earlier?',
            sceneDidBecomeActive: 'You pause when the person starts using the app. Turn it around.',
          }),
        },
        {
          name: 'It goes on when the app is active again',
          test: inside('sceneDidBecomeActive', 'resume', {
            sceneWillEnterForeground: 'You go on when the app comes back from the background. After the notifications, that is not called, so the workout would stay paused.',
          }),
        },
        {
          name: 'It is saved in the background',
          test: inside('sceneDidEnterBackground', 'save', {
            sceneWillResignActive: 'You save when the app stops being active. The task asks for the moment when it is in the background.',
            sceneWillEnterForeground: 'You save when the person comes back. By then, iOS may have removed the app and the workout.',
          }),
        },
      ],
      View: ({ passed }) => {
        const [pause, resume, save] = ['The workout pauses when the app stops being active', 'It goes on when the app is active again', 'It is saved in the background'].map((name) => passed.includes(name));
        return (
          <div className="grid gap-2">
            <Item title="Pulls down notifications" sub={pause ? 'The workout pauses' : 'The workout runs on'} tone={pause ? 'good' : 'bad'} />
            <Item title="Pushes them up again" sub={resume ? 'The workout goes on' : 'Nothing starts it again'} tone={resume ? 'good' : 'bad'} />
            <Item title="Goes home, iOS removes the app" sub={save ? 'The workout is saved' : 'The workout is lost'} tone={save ? 'good' : 'bad'} />
          </div>
        );
      },
      passed: 'Three moments, three functions. The workout pauses, goes on, and is safe when iOS removes the app.',
      simulated: 'We read your Swift and look at what stands in each function. We don’t run it.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Remember the song queue', body: 'People lost their song queue when iOS closed the app. We now save it when the app goes to the background, and load it at the start. `SceneDelegate.swift` didn’t need any change.' },
      file: 'AppDelegate.swift',
      lang: 'swift',
      diff: `
  class AppDelegate: UIResponder, UIApplicationDelegate {
+   let queue = SongQueue.shared

    func application(
      _ application: UIApplication,
      didFinishLaunchingWithOptions
        options: [UIApplication.LaunchOptionsKey: Any]?
    ) -> Bool {
+     queue.load()
      return true
    }

+   func applicationDidEnterBackground(_ app: UIApplication) {
+     queue.save()
+   }
  }`,
      bug: {
        line: ['applicationDidEnterBackground', 'queue.save()'],
        why: 'This app has a SceneDelegate. So iOS tells the **scene** about the background, and never calls this function. The queue is never saved.',
        miss: 'That line works. Which function will iOS never call in an app with scenes?',
        missAt: {
          'queue.load()': 'This one is called at the start of the app, also with scenes. But is there anything to load?',
          'SongQueue.shared': '“Shared” means the whole app uses the same queue. That is fine.',
          'didFinishLaunchingWithOptions': 'iOS still calls this one in the AppDelegate. It is about the app, not about a screen.',
        },
      },
      questions: [
        {
          ask: 'What does a person notice after this PR?',
          right: 0,
          options: [
            ['Nothing got better: the queue is still lost', 'There is no error and no crash. The function is there, but nobody calls it.'],
            ['The app closes when they go home', 'An extra function that nobody calls doesn’t crash. That makes this bug so quiet.'],
            ['The queue is saved, but a bit late', 'It is not saved at all. iOS talks to the SceneDelegate now.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 1,
          options: [
            ['Rename it to `applicationWillTerminate`', 'iOS removes a frozen app without calling that.'],
            ['Move the save to `sceneDidEnterBackground` in `SceneDelegate.swift`', 'That is the function iOS really calls when the app goes to the background.'],
            ['Remove the SceneDelegate', 'Then an app built with the iOS 27 SDK doesn’t start any more.'],
          ],
        },
      ],
      takeaway: 'when code should run as people leave or come back, ask: **“who does iOS call in this app?”** With a SceneDelegate, the function name starts with `scene`.',
    },
  ],
  recap: {
    points: [
      'Active, inactive, background, suspended, terminated: that is the way out of your app.',
      'Save when the app enters the background. iOS doesn’t call you when it freezes or removes the app.',
      'With a SceneDelegate, iOS calls the functions that start with `scene`, not the old ones in AppDelegate.',
      'Apps built with the iOS 27 SDK must use scenes, or they don’t start.',
      'In JS you see `active`, `inactive` and `background` through `AppState`. Timers stand still while the app is suspended.',
    ],
    explain: {
      ask: 'A teammate asks: “Our timer is wrong after people leave the app for a while. Is `setInterval` broken?”',
      answer:
        'No, the app was frozen. When someone goes to the home screen, iOS gives our app a few more seconds. Then it suspends it, and no code runs, so the timer stands still. I would save the time when the timer started. When the app is active again, I take the time now minus the start time. I would also save that start time when the app goes to the background, because iOS can remove a frozen app without telling us.',
    },
    sources: [
      { title: 'Apple: Managing your app’s life cycle', url: 'https://developer.apple.com/documentation/uikit/managing-your-app-s-life-cycle' },
      { title: 'Apple: UISceneDelegate', url: 'https://developer.apple.com/documentation/uikit/uiscenedelegate' },
      { title: 'Apple TN3187: Moving to the scene-based life cycle', url: 'https://developer.apple.com/documentation/technotes/tn3187-migrating-to-the-uikit-scene-based-life-cycle' },
      { title: 'Apple: Preparing your UI to run in the background', url: 'https://developer.apple.com/documentation/uikit/preparing-your-ui-to-run-in-the-background' },
      { title: 'React Native: AppState', url: 'https://reactnative.dev/docs/appstate' },
    ],
    versions: 'React Native supports scenes since 0.88, and new 0.89 apps start with a `SceneDelegate.swift`. `useAppState()` is new in 0.89. Older apps without scenes still get the calls that start with `application`.',
  },
};
