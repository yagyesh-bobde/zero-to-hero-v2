import type { LessonMeta, Part } from './types';

/** The whole course at a glance. Each id has a file: lessons/<part>/<id>.tsx */
export const parts: Part[] = [
  {
    id: 'react',
    name: 'React',
    short: 'React',
    about: 'How a component thinks: when it draws, what it remembers, and why it goes wrong.',
    chapters: [
      {
        title: 'Drawing and remembering',
        lessons: [
          { id: 'render', title: 'What a render really is', blurb: 'React calls your function again to find out what changed.', minutes: 10 },
          { id: 'props-and-state', title: 'Props and state', blurb: 'What comes from outside, and what a component remembers.', minutes: 10 },
          { id: 'state-snapshot', title: 'State is a snapshot', blurb: 'Why the number is still old on the next line.', minutes: 10 },
          { id: 'batching', title: 'Batching and updater functions', blurb: 'Three taps in one go, and how to count all three.', minutes: 10 },
          { id: 'immutable-updates', title: 'Changing lists and objects', blurb: 'Make a copy, or React won’t notice.', minutes: 12 },
        ],
      },
      {
        title: 'Shaping a screen',
        lessons: [
          { id: 'lists-and-keys', title: 'Lists and keys', blurb: 'Why text jumps to the wrong row.', minutes: 10 },
          { id: 'lifting-state', title: 'Lifting state up', blurb: 'Two parts of a screen, one shared truth.', minutes: 10 },
          { id: 'derived-state', title: 'Derived state', blurb: 'If you can work it out, don’t save it.', minutes: 10 },
          { id: 'reducers', title: 'Reducers', blurb: 'Put all the ways state can change in one place.', minutes: 12 },
          { id: 'context', title: 'Context', blurb: 'Share a value without passing it through every layer.', minutes: 11 },
        ],
      },
      {
        title: 'Talking to the outside',
        lessons: [
          { id: 'effects', title: 'Effects and cleanup', blurb: 'Start something, then always stop it.', minutes: 12 },
          { id: 'no-effect', title: 'When you don’t need an effect', blurb: 'A plain line or a tap handler is often enough.', minutes: 11 },
          { id: 'refs', title: 'Refs', blurb: 'A box React doesn’t watch.', minutes: 10 },
          { id: 'stale-closures', title: 'Stale closures', blurb: 'A function that remembers an old world.', minutes: 12 },
          { id: 'fetch-races', title: 'Race conditions when fetching', blurb: 'The slow answer that arrives last and wins.', minutes: 12 },
          { id: 'custom-hooks', title: 'Custom hooks', blurb: 'Give a piece of behaviour a name and use it twice.', minutes: 11 },
        ],
      },
      {
        title: 'Fast and safe',
        lessons: [
          { id: 'memo', title: 'Memoisation', blurb: 'Skip work when nothing it needs has changed.', minutes: 12 },
          { id: 'react-compiler', title: 'The React Compiler', blurb: 'Memoisation done for you, if you follow the rules.', minutes: 10 },
          { id: 'suspense', title: 'Suspense', blurb: 'Show something calm while a part is loading.', minutes: 11 },
          { id: 'error-boundaries', title: 'Error boundaries', blurb: 'One broken card shouldn’t kill the whole screen.', minutes: 10 },
          { id: 'transitions', title: 'Transitions', blurb: 'Keep typing smooth while a big list catches up.', minutes: 11 },
        ],
      },
    ],
  },
  {
    id: 'rn',
    name: 'React Native',
    short: 'React Native',
    about: 'The same React, but it drives real phone views. Layout, lists, data, motion and the engine under it.',
    chapters: [
      {
        title: 'Building screens',
        lessons: [
          { id: 'not-the-web', title: 'How it differs from the web', blurb: 'No HTML, no CSS files, real native views.', minutes: 10 },
          { id: 'core-components', title: 'Core components', blurb: 'View, Text, Image and friends, and their rules.', minutes: 11 },
          { id: 'flexbox', title: 'Flexbox and layout', blurb: 'Who gets the space, and in which direction.', minutes: 12 },
          { id: 'touch', title: 'Touch', blurb: 'Presses, hit areas, and who wins a gesture.', minutes: 10 },
          { id: 'keyboard', title: 'The keyboard', blurb: 'Keep the text field visible when the keyboard comes up.', minutes: 11 },
          { id: 'safe-areas', title: 'Safe areas', blurb: 'Stay clear of the notch and the home bar.', minutes: 10 },
        ],
      },
      {
        title: 'Lists and moving around',
        lessons: [
          { id: 'long-lists', title: 'Long lists', blurb: 'Only build the rows people can see.', minutes: 11 },
          { id: 'list-performance', title: 'Making lists fast', blurb: 'Find the row that does too much work.', minutes: 12 },
          { id: 'navigation', title: 'Navigation', blurb: 'A stack of screens, and which ones are still alive.', minutes: 12 },
        ],
      },
      {
        title: 'Data and the real world',
        lessons: [
          { id: 'storage', title: 'Saving on the phone', blurb: 'What survives a restart, and what must be secret.', minutes: 11 },
          { id: 'networking', title: 'Networking', blurb: 'Status codes, timeouts and calls that hang.', minutes: 12 },
          { id: 'offline', title: 'Working offline', blurb: 'Show saved data, queue changes, send them later.', minutes: 12 },
          { id: 'app-state', title: 'App state', blurb: 'What happens when someone leaves and comes back.', minutes: 10 },
        ],
      },
      {
        title: 'Motion and the engine',
        lessons: [
          { id: 'animation', title: 'Animation and the UI thread', blurb: 'Why one animation freezes and the other glides.', minutes: 12 },
          { id: 'metro-hermes', title: 'Metro and Hermes', blurb: 'From your files to code the phone can run.', minutes: 11 },
          { id: 'new-architecture', title: 'The New Architecture', blurb: 'JSI, Fabric and Turbo Modules, without the fog.', minutes: 12 },
          { id: 'native-modules', title: 'Native modules', blurb: 'Call Kotlin and Swift from JavaScript.', minutes: 12 },
        ],
      },
      {
        title: 'When it goes wrong',
        lessons: [
          { id: 'debugging', title: 'Debugging', blurb: 'Which side broke, and which tool shows it.', minutes: 11 },
          { id: 'startup', title: 'Startup time', blurb: 'What happens between the tap and the first screen.', minutes: 11 },
          { id: 'memory', title: 'Memory and leaks', blurb: 'Things that stay alive after the screen is gone.', minutes: 11 },
        ],
      },
    ],
  },
  {
    id: 'android',
    name: 'Android for React Native devs',
    short: 'Android',
    about: 'What lives in the android folder, how the system treats your app, and how to read it when it breaks.',
    chapters: [
      {
        title: 'The project',
        lessons: [
          { id: 'project-layout', title: 'The android folder', blurb: 'Which file does what, and how your JS gets started.', minutes: 11 },
          { id: 'manifest', title: 'The manifest', blurb: 'The form you hand to Android before it runs your app.', minutes: 11 },
          { id: 'kotlin-basics', title: 'Enough Kotlin to read', blurb: 'val, fun, ?. and lambdas, next to the JS you know.', minutes: 12 },
        ],
      },
      {
        title: 'How Android runs your app',
        lessons: [
          { id: 'activity-lifecycle', title: 'Activity and its lifecycle', blurb: 'Drive an Activity through every state.', minutes: 12 },
          { id: 'process-death', title: 'Process death', blurb: 'Android closed your app, but the user doesn’t know.', minutes: 11 },
          { id: 'main-thread', title: 'The main thread and ANRs', blurb: 'One worker draws and listens. Don’t block it.', minutes: 11 },
          { id: 'permissions', title: 'Permissions', blurb: 'Ask at the right time, and handle “no”.', minutes: 11 },
          { id: 'intents', title: 'Intents and deep links', blurb: 'Messages that open screens, from inside and outside.', minutes: 12 },
          { id: 'back', title: 'Back handling', blurb: 'Who gets the back gesture, and in what order.', minutes: 10 },
          { id: 'notifications', title: 'Notifications', blurb: 'Channels, permission, and what a tap opens.', minutes: 11 },
          { id: 'background', title: 'Background limits', blurb: 'What your app may do when nobody is looking.', minutes: 11 },
        ],
      },
      {
        title: 'Building and shipping',
        lessons: [
          { id: 'gradle', title: 'Gradle', blurb: 'The tool that turns folders into an app.', minutes: 11 },
          { id: 'build-variants', title: 'Build variants', blurb: 'Debug, release, staging: one project, many apps.', minutes: 11 },
          { id: 'sdk-levels', title: 'Versions and SDK levels', blurb: 'min, target and compile are three different promises.', minutes: 11 },
          { id: 'signing', title: 'Signing', blurb: 'The key that proves an update is really yours.', minutes: 11 },
          { id: 'apk-aab', title: 'APK and AAB', blurb: 'What you upload, and what the phone gets.', minutes: 10 },
        ],
      },
      {
        title: 'Reading what broke',
        lessons: [
          { id: 'logcat', title: 'Logcat and reading a crash', blurb: 'Find the one line that matters in a wall of text.', minutes: 12 },
          { id: 'kotlin-module', title: 'Reading a Kotlin native module', blurb: 'Follow a call from JS to Kotlin and back.', minutes: 12 },
        ],
      },
    ],
  },
  {
    id: 'ios',
    name: 'iOS for React Native devs',
    short: 'iOS',
    about: 'What Xcode wants from you, how iOS treats your app, and how to get a build onto a phone.',
    chapters: [
      {
        title: 'The project',
        lessons: [
          { id: 'project-layout', title: 'The ios folder', blurb: 'Projects, targets, and how your JS gets started.', minutes: 11 },
          { id: 'info-plist', title: 'Info.plist', blurb: 'The app’s ID card, and why a missing line crashes it.', minutes: 11 },
          { id: 'swift-basics', title: 'Enough Swift to read', blurb: 'let, optionals, guard and closures, next to JS.', minutes: 12 },
          { id: 'native-packages', title: 'CocoaPods and Swift packages', blurb: 'Two ways native code gets into your app.', minutes: 12 },
        ],
      },
      {
        title: 'How iOS runs your app',
        lessons: [
          { id: 'app-lifecycle', title: 'App and scene lifecycle', blurb: 'Active, inactive, background, suspended. Drive it.', minutes: 12 },
          { id: 'main-thread', title: 'The main thread and hangs', blurb: 'Why iOS closes an app that stops answering.', minutes: 11 },
          { id: 'permissions', title: 'Permissions', blurb: 'You get one real chance to ask.', minutes: 11 },
          { id: 'url-schemes', title: 'URL schemes', blurb: 'Open your app with myapp://', minutes: 10 },
          { id: 'universal-links', title: 'Universal links', blurb: 'A normal web link that opens your app.', minutes: 12 },
          { id: 'push', title: 'Push notifications', blurb: 'From your server to Apple to the phone.', minutes: 12 },
          { id: 'background', title: 'Background limits', blurb: 'A few seconds, and then iOS freezes you.', minutes: 11 },
        ],
      },
      {
        title: 'Building and shipping',
        lessons: [
          { id: 'schemes-configurations', title: 'Schemes and configurations', blurb: 'What to build, and with which settings.', minutes: 11 },
          { id: 'code-signing', title: 'Certificates and provisioning', blurb: 'Who built it, which app, which phones.', minutes: 12 },
          { id: 'testflight', title: 'Archive and TestFlight', blurb: 'From Xcode to a tester’s phone.', minutes: 11 },
        ],
      },
      {
        title: 'Reading what broke',
        lessons: [
          { id: 'crash-reports', title: 'Reading a crash and dSYMs', blurb: 'Turn numbers back into names and lines.', minutes: 12 },
          { id: 'swift-module', title: 'Reading a Swift native module', blurb: 'Follow a call from JS to Swift and back.', minutes: 12 },
        ],
      },
    ],
  },
  {
    id: 'possible',
    name: 'What phones can do',
    short: 'What’s possible',
    about: 'Things you may not know a React Native app can do. The map shows them all. These lessons take the best ones apart.',
    chapters: [
      {
        title: 'Notifications that do more',
        lessons: [
          { id: 'custom-notifications', title: 'Custom notifications', blurb: 'Draw your own layout in the shade, inside a strict frame.', minutes: 12 },
          { id: 'conversations', title: 'Faces, replies and buttons', blurb: 'Answer a message without opening the app.', minutes: 12 },
          { id: 'live-activities', title: 'Live Activities and live updates', blurb: 'One notification that keeps itself up to date.', minutes: 12 },
        ],
      },
      {
        title: 'Before and around your app',
        lessons: [
          { id: 'dynamic-splash', title: 'A splash screen that moves', blurb: 'What can change in the first second, and what can’t.', minutes: 12 },
          { id: 'widgets', title: 'Widgets', blurb: 'Your app on the home screen, while it is closed.', minutes: 12 },
          { id: 'extensions', title: 'Small programs next to your app', blurb: 'How “Share to…” opens you without opening your app.', minutes: 12 },
          { id: 'app-intents', title: 'Siri, shortcuts and search', blurb: 'Tell the phone what your app can do.', minutes: 11 },
        ],
      },
      {
        title: 'New powers inside',
        lessons: [
          { id: 'camera-frames', title: 'Reading the camera live', blurb: 'Thirty pictures a second, and almost no time for each.', minutes: 12 },
          { id: 'on-device-ai', title: 'AI that runs on the phone', blurb: 'No server and no internet, but not on every phone.', minutes: 12 },
          { id: 'shaders', title: 'Drawing with the graphics chip', blurb: 'One tiny function that runs for every dot.', minutes: 11 },
        ],
      },
      {
        title: 'Find the next one yourself',
        lessons: [{ id: 'finding-new', title: 'Is this possible?', blurb: 'Where new things are announced, and how to check before you ask an agent.', minutes: 9 }],
      },
    ],
  },
];

export type LessonRef = LessonMeta & { key: string; number: number; index: number };

/** Every lesson in course order. `key` is "part/id" and is what the URL and saved progress use. */
export const lessons: LessonRef[] = parts
  .flatMap((part) =>
    part.chapters
      .flatMap((chapter) => chapter.lessons)
      .map((lesson, i) => ({ ...lesson, part: part.id, key: `${part.id}/${lesson.id}`, number: i + 1 })),
  )
  .map((lesson, index) => ({ ...lesson, index }));

export const findLesson = (key: string) => lessons.find((lesson) => lesson.key === key);
export const lessonsOf = (part: string) => lessons.filter((lesson) => lesson.part === part);
export const partOf = (id: string) => parts.find((part) => part.id === id)!;
