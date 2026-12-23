import { useState } from 'react';
import { Badge, Btn, cn, Flow, Item, Log, Panel, Row, Side, Sides, useTimeouts, type LogLine, type Tone } from '../../kit';
import { choice, codeStep, toggle, type Lesson, type WatchProps } from '../../types';

/* ---------- watch ---------- */

type Result = 'waiting' | 'done' | 'same' | 'failed';
const TASKS = [
  { name: 'bundle the JS', seconds: 20 },
  { name: 'check the libraries', seconds: 1 },
  { name: 'compile the Kotlin', seconds: 30 },
  { name: 'pack the app', seconds: 9 },
];
const BROKEN = 1;
const RESULTS: Record<Result, [string, Tone]> = {
  waiting: ['Not run', 'plain'],
  done: ['Done', 'good'],
  same: ['UP-TO-DATE', 'info'],
  failed: ['FAILED', 'bad'],
};
const FAILURE: LogLine[] = [
  'FAILURE: Build failed with an exception.',
  { text: '* What went wrong:', tone: 'warn' },
  "Execution failed for task ':app:checkReleaseAarMetadata'.",
  { text: '> Could not find com.example:maps:9.9.9.', tone: 'bad' },
];

function Watch({ done }: WatchProps) {
  const [fixed, setFixed] = useState(false);
  const [saved, setSaved] = useState<boolean[]>([true, false, false, false]);
  const [results, setResults] = useState<Result[]>(['waiting', 'waiting', 'waiting', 'waiting']);
  const [log, setLog] = useState<LogLine[]>([]);
  const [cleaned, setCleaned] = useState(false);
  const [failedAgain, setFailedAgain] = useState(false);
  const [busy, setBusy] = useState(false);
  const { after, clear } = useTimeouts();

  const build = () => {
    clear();
    setBusy(true);
    setLog(['$ ./gradlew assembleRelease']);
    setResults(['waiting', 'waiting', 'waiting', 'waiting']);
    const stop = fixed ? TASKS.length : BROKEN;
    const outcome = TASKS.map((_, i): Result => (i > stop ? 'waiting' : i === stop ? 'failed' : saved[i] ? 'same' : 'done'));
    const seconds = TASKS.reduce((sum, task, i) => sum + (outcome[i] === 'done' || outcome[i] === 'failed' ? task.seconds : 0), 0);
    const count = Math.min(stop + 1, TASKS.length);
    for (let i = 0; i < count; i += 1) after((i + 1) * 220, () => setResults(outcome.map((result, j) => (j <= i ? result : 'waiting'))));
    after(count * 220 + 40, () => {
      setBusy(false);
      setSaved(saved.map((old, i) => old || outcome[i] === 'done'));
      if (fixed) setLog(['$ ./gradlew assembleRelease', { text: `BUILD SUCCESSFUL in ${Math.max(1, seconds)}s`, tone: 'good' }]);
      else {
        setLog(['$ ./gradlew assembleRelease', ...FAILURE, { text: `BUILD FAILED in ${seconds}s`, tone: 'bad' }]);
        if (cleaned) setFailedAgain(true);
      }
      if (fixed && outcome.every((result) => result === 'same')) done();
    });
  };
  const clean = () => {
    setCleaned(true);
    setSaved([false, false, false, false]);
    setResults(['waiting', 'waiting', 'waiting', 'waiting']);
    setLog(['$ ./gradlew clean', 'BUILD SUCCESSFUL in 1s', 'All finished work was deleted.']);
  };

  return (
    <Sides>
      <Side label="What Gradle does">
        <Row>
          <Btn variant="primary" disabled={busy} onClick={build}>
            Build the app
          </Btn>
          <Btn disabled={busy || fixed} onClick={clean}>
            Clean
          </Btn>
        </Row>
        <ol className="grid gap-1.5">
          {TASKS.map((task, i) => (
            <li key={task.name} className={cn('flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2', results[i] === 'waiting' && 'text-soft')}>
              <span className="text-sm">{task.name}</span>
              <Badge tone={RESULTS[results[i]][1]}>{RESULTS[results[i]][0]}</Badge>
            </li>
          ))}
        </ol>
        <Item
          title={<span className="font-mono text-[13px]">maps:{fixed ? '2.4.0' : '9.9.9'}</span>}
          sub={fixed ? 'This version exists' : 'A library you need'}
          tone={fixed ? 'good' : undefined}
          right={
            <Btn size="sm" disabled={busy || fixed || !failedAgain} onClick={() => setFixed(true)}>
              {fixed ? 'Fixed' : 'Fix the version'}
            </Btn>
          }
        />
      </Side>
      <Side label="What Gradle prints">
        <Log label="Terminal" lines={log} height={200} empty="Press “Build the app”." />
      </Side>
    </Sides>
  );
}

/* ---------- write ---------- */

/** On Windows, `.\gradlew` is the same command. */
const words = (line: string) => line.trim().replace(/\s+/g, ' ').replace(/^(\.\\gradlew(\.bat)?|gradlew\.bat)(?= )/, './gradlew');
/** Says what is wrong with the start of the command, or null when it is fine. */
const start = (line: string): string | null => {
  const text = words(line);
  if (/^gradlew\b/.test(text)) return 'Start with `./`. It means: the file in this folder.';
  if (/^gradle\b/.test(text)) return '`gradle` is the one installed on your computer. Use the project’s own: `./gradlew`.';
  return text.startsWith('./gradlew ') ? null : 'Start with `./gradlew`, then a space.';
};
const runs = (line: string, task: string) => new RegExp(`^\\./gradlew (.* )?:?(app:)?${task}( |$)`).test(words(line));

export const lesson: Lesson = {
  id: 'gradle',
  goal: 'read the Gradle files in an Android project, run the right command, and find the real reason a build failed.',
  words: [
    ['Gradle', 'The build tool of Android. It turns your code, pictures and libraries into one app file.'],
    ['Task', 'One small job in a build, like “compile the Kotlin”. A build is a chain of tasks.'],
    ['Plugin', 'An add-on that teaches Gradle new tasks. The Android plugin knows how to pack an app.'],
    ['Module', 'A part of the project that Gradle builds. Your app is the module called `app`.'],
    ['Dependency', 'A library your app needs. It has a group, a name and a version, with `:` between them.'],
    ['Autolinking', 'React Native finds the native libraries in `node_modules` and adds them to the build for you.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Clean is not magic',
      intro: 'This build is broken. Press **Build the app** and read the red line. Then try what many people do: **Clean**, and build again. Did it help? Now fix the version, and build **two times**.',
      View: Watch,
      takeaway: '**Clean only deletes finished work.** The mistake was still in the file, so the build failed again, and it took longer. After the fix, Gradle skipped everything that hadn’t changed: **UP-TO-DATE**.',
      simulated: 'A model with example times. A real build has hundreds of tasks, and some run at the same time. What Gradle prints is made up and shortened.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'This is the build file of the app module. It has the same parts as in a new React Native project. The language is **Groovy**. Read it as a list of settings, not as a program.',
      file: 'android/app/build.gradle',
      lang: 'gradle',
      code: `
apply plugin: "com.android.application"
apply plugin: "org.jetbrains.kotlin.android"
apply plugin: "com.facebook.react"

react {
  autolinkLibrariesWithApp()
}

android {
  namespace "com.gymlog"
  compileSdk rootProject.ext.compileSdkVersion

  defaultConfig {
    applicationId "com.gymlog"
    minSdkVersion rootProject.ext.minSdkVersion
    versionCode 12
    versionName "1.4"
  }
}

dependencies {
  implementation("com.facebook.react:react-android")
}`,
      controls: {
        command: choice('You type `./gradlew …`', ['assembleDebug', 'assembleRelease', 'bundleRelease']),
        lib: toggle('Someone added a camera library with npm', false),
      },
      frames: ({ command, lib }) => {
        const release = command !== 'assembleDebug';
        const phase = (name: string, app: string) => ({ phase: name, 'the app': app });
        return [
          { at: 'com.android.application', say: 'First, Gradle read `settings.gradle` and learned: there is one module, `app`. Now it opens this file. The first plugin teaches it to build Android apps.', vars: phase('reading files', 'not built') },
          { at: 'com.facebook.react"', say: 'React Native’s plugin. It adds a task that packs your JavaScript, and it picks the matching React Native version.', vars: phase('reading files', 'not built') },
          { at: 'autolinkLibrariesWithApp()', say: lib ? 'Autolinking looks in `node_modules`. It finds the new camera library and adds its Kotlin code to this build. That is why you must **build again** after `npm install`.' : 'Autolinking looks in `node_modules` for libraries with native code. It adds them here, so you don’t list them by hand.', vars: { ...phase('reading files', 'not built'), 'found libraries': lib ? 'camera' : 'none' } },
          { at: 'compileSdk rootProject', say: 'The number isn’t here. `rootProject.ext` points to the file one folder up: `android/build.gradle`. All modules share the numbers from there.', vars: phase('reading files', 'not built') },
          { at: 'applicationId', say: 'The name of your app for Android and Google Play. It must be unique in the world, and you can’t change it after the first release.', vars: phase('reading files', 'not built') },
          { at: 'implementation(', say: 'A library this app needs. There is no version here, because React Native’s plugin fills it in. Gradle downloads it from the internet, and keeps a copy.', vars: phase('reading files', 'not built') },
          { at: 'com.android.application', say: `All files are read. Now the work starts. You asked for \`${command}\`, so Gradle runs that task, and every task it needs before it.`, vars: phase('running tasks', 'building') },
          {
            at: 'com.facebook.react"',
            say: release ? 'This is a release, so one task packs all your JavaScript **into the app**. It is called `createBundleReleaseJsAndAssets`.' : 'This is a debug build, so the JavaScript is **not** packed. The app will load it from Metro on your computer.',
            vars: phase('running tasks', 'building'),
          },
          {
            at: 'com.android.application',
            say: command === 'bundleRelease' ? 'Done. `bundle` makes an **AAB** file. That is what you upload to Google Play.' : `Done. \`assemble\` makes an **APK** file. ${release ? 'You can install this one on a phone.' : 'It is the one you use while coding.'}`,
            vars: phase('finished', command === 'bundleRelease' ? 'app-release.aab' : release ? 'app-release.apk' : 'app-debug.apk'),
          },
        ];
      },
      View: ({ frame, isLast }) => (
        <Flow
          label="The three parts of a build"
          active={isLast || frame.vars?.phase === 'running tasks' ? 'run' : 'read'}
          nodes={[
            { id: 'find', title: 'Find', sub: 'settings.gradle' },
            { id: 'read', title: 'Read', sub: 'build.gradle files' },
            { id: 'run', title: 'Run', sub: isLast ? 'finished' : 'the tasks', tone: isLast ? 'good' : 'info' },
          ]}
        />
      ),
      more: {
        title: 'The commands you need',
        body: 'Go to the `android` folder first. `./gradlew` is a small script inside your project. It downloads the exact Gradle version this project wants, so everybody uses the same one. A `:` picks a module: `:app:dependencies` means “the task `dependencies` in `app`”.',
        lang: 'sh',
        code: `./gradlew tasks                          # list what it can do
./gradlew assembleRelease                # make an APK
./gradlew bundleRelease                  # make an AAB
./gradlew assembleRelease --stacktrace   # say more about an error
./gradlew :app:dependencies              # which libraries, and why
./gradlew clean                          # delete finished work`,
      },
      simulated: 'Gradle can’t run in a browser. We show its three phases in the right order, and only the parts that matter here.',
    }),
    {
      kind: 'guess',
      title: 'What is wrong with this build?',
      intro: 'Say the answer in your head before you tap. The log in question 1 is made up and shortened, but it has the shape of a real one.',
      questions: [
        {
          ask: 'What is the reason this build failed?',
          lang: 'log',
          code: `> Task :app:checkReleaseAarMetadata FAILED

FAILURE: Build failed with an exception.

* What went wrong:
Execution failed for task ':app:checkReleaseAarMetadata'.
> Could not find com.example:charts:4.1.0.
  Required by:
      project :app`,
          right: 0,
          options: [
            ['The app asks for version 4.1.0 of a library, and Gradle can’t find it', 'The last `>` line under “What went wrong” holds the reason. Check the version, and the place it is downloaded from.'],
            ['The task `checkReleaseAarMetadata` has a bug', 'The task only stopped because something it needs is missing. The task name says **where** it stopped, not why.'],
            ['An old build is in the way, so run `clean`', 'Clean deletes your own finished work. It doesn’t change which versions exist on the internet.'],
          ],
        },
        {
          ask: 'You add a maps library with `npm install`. Metro is running, and you press reload. The app says the native module can’t be found. What now?',
          right: 1,
          options: [
            ['Restart Metro', 'Metro only sends JavaScript. The library’s Kotlin code isn’t inside the installed app yet.'],
            ['Build and install the app again', 'Autolinking runs during a build. Only a new build puts the Kotlin code into the app.'],
            ['Add the library to `settings.gradle` by hand', 'That was needed years ago. Autolinking does it now, but only when you build.'],
          ],
        },
        {
          ask: 'The app file says `minSdkVersion rootProject.ext.minSdkVersion`. You need to change the number. Where?',
          right: 2,
          options: [
            ['In `gradle-wrapper.properties`', 'That file holds the version of Gradle itself.'],
            ['In `settings.gradle`', 'That file lists the modules, and where plugins come from.'],
            ['In `android/build.gradle`, inside `ext { }`', '`rootProject` is the `android` folder. Its `build.gradle` holds the shared numbers.'],
          ],
        },
        {
          ask: 'It builds on your computer. Your teammate types `gradle assembleDebug` and gets strange errors. What do you say?',
          right: 1,
          options: [
            ['“Delete `node_modules` and install again.”', 'That costs minutes and doesn’t touch the difference between you: the command.'],
            ['“Use `./gradlew`. Yours may be another version of Gradle.”', '`gradle` is whatever is installed on that computer. `./gradlew` always takes the version the project asks for.'],
            ['“Use `bundleRelease`.”', 'That makes another kind of file. It would run with the same wrong Gradle.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A plant app wants to remind people to water their plants. It needs the library **`androidx.work:work-runtime`**, version **2.12.0**. The shared numbers live one folder up, like in step 2.',
      file: 'android/app/build.gradle',
      lang: 'gradle',
      code: `
apply plugin: "com.android.application"
apply plugin: "[[react]]"

android {
  compileSdk rootProject.[[ext]].compileSdkVersion
}

dependencies {
  implementation("com.facebook.react:react-android")
  [[impl]](
  "androidx.work:work-runtime:[[version]]")
}`,
      gaps: {
        react: {
          answer: 'com.facebook.react',
          hint: 'React Native’s plugin. It is the third line of the file in step 2.',
          say: (v) => (/react-native/.test(v) ? 'That is the npm name. The Gradle plugin starts with `com.facebook`.' : v.includes('react-android') ? 'That is the library. The plugin has a shorter name.' : undefined),
        },
        ext: {
          answer: 'ext',
          hint: 'Three letters, short for “extra”. The shared numbers sit in a block with this name.',
          say: (v) => (v === 'text' || v === 'extra' ? 'Close. Only three letters.' : undefined),
        },
        impl: {
          answer: 'implementation',
          hint: 'The same word as on the line above. It says: my app needs this library.',
          say: (v) => (v === 'compile' ? 'That is the old word. It was removed from Gradle.' : v === 'import' ? '`import` belongs in Kotlin and JS files. Look at the line above.' : undefined),
        },
        version: {
          answer: '2.12.0',
          hint: 'The task names the version. Write the whole number.',
          say: (v) => (v.includes('+') ? 'With a `+`, the version can change from one day to the next. Write the exact one.' : undefined),
        },
      },
      wrong: { react: 'react-native', ext: 'ext', impl: 'compile', version: '2.+' },
      View: ({ right }) => (
        <Panel title="What Gradle knows so far">
          <Item title="Your JavaScript" sub={right.react ? 'It goes into the release' : 'Nobody packs it'} tone={right.react ? 'good' : 'bad'} />
          <Item title="Android version" sub={right.ext ? '37, from android/build.gradle' : 'Number not found'} tone={right.ext ? 'good' : 'bad'} />
          <Item title="Work library" sub={right.impl && right.version ? '2.12.0, today and tomorrow' : right.impl ? 'Which version?' : 'Not in the app'} tone={right.impl && right.version ? 'good' : right.impl ? 'warn' : 'bad'} />
        </Panel>
      ),
      passed: 'Right. You will see this plugin and these shared numbers in every React Native project. The new library has an exact version.',
      simulated: 'We compare your words with the right ones. Nothing is downloaded.',
    },
    {
      kind: 'lines',
      title: 'Now write it yourself',
      task: 'You are in the `android` folder of a React Native app. Write one command for each sentence.',
      lang: 'sh',
      lines: [
        {
          ask: 'List the **tasks** this project knows.',
          answer: './gradlew tasks',
          alts: ['./gradlew tasks --all', './gradlew :app:tasks', '.\\gradlew tasks'],
          wrong: 'gradle tasks',
          check: (line) => start(line) ?? (runs(line, 'tasks') || 'The task has the most boring name there is: `tasks`.'),
        },
        {
          ask: 'Make a **release APK**, to put on a test phone.',
          answer: './gradlew assembleRelease',
          alts: ['./gradlew :app:assembleRelease', './gradlew app:assembleRelease --console=plain'],
          wrong: './gradlew bundleRelease',
          check: (line) =>
            start(line) ?? (runs(line, 'assembleRelease') || (/bundle/i.test(line) ? '`bundle` makes an AAB. A phone can’t install that. You want the word for an APK.' : /debug/i.test(line) ? 'That is the debug one. The task asks for a release.' : 'The word for an APK is `assemble`. Add `Release`, with a capital R.')),
        },
        {
          ask: 'Make the **release AAB** that you upload to Google Play.',
          answer: './gradlew bundleRelease',
          alts: ['./gradlew :app:bundleRelease'],
          wrong: './gradlew assembleRelease',
          check: (line) => start(line) ?? (runs(line, 'bundleRelease') || (/assemble/i.test(line) ? '`assemble` makes an APK. Google Play wants a bundle.' : 'The B in AAB stands for bundle: `bundle`, then `Release`.')),
        },
        {
          ask: 'The release APK failed. Build it again, and ask for the full **stack trace** of the error.',
          answer: './gradlew assembleRelease --stacktrace',
          alts: ['./gradlew --stacktrace :app:assembleRelease', './gradlew assembleRelease -s'],
          wrong: './gradlew assembleRelease',
          check: (line) => start(line) ?? (!runs(line, 'assembleRelease') ? 'Use the same task as before: `assembleRelease`.' : / (--stacktrace|--full-stacktrace|-s|-S)( |$)/.test(words(line)) || 'Add two dashes and one word: `--stacktrace`.'),
        },
        {
          ask: 'Two libraries want different versions of a third one. Show all **dependencies** of the `app` module.',
          answer: './gradlew :app:dependencies',
          alts: ['./gradlew app:dependencies', './gradlew :app:dependencies --configuration releaseRuntimeClasspath'],
          wrong: './gradlew dependencies',
          check: (line) => start(line) ?? (/^\.\/gradlew (.* )?:?app:dependencies( |$)/.test(words(line)) || (/dependencies/.test(line) ? 'This asks the outer project, which has almost none. Put the module in front: `:app:`.' : 'Module first, then the task: `:app:dependencies`.')),
        },
      ],
      passed: 'Good. With these five you can build, upload and search for the reason a build fails.',
      simulated: 'We read your commands, we don’t run them. On Windows you type `.\\gradlew`, and that is fine here too.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Never fall behind on library updates',
        body: 'We were 3 versions behind on maps. I updated both libraries, and maps now stays **up to date by itself**. The build is green.',
      },
      file: 'android/app/build.gradle',
      lang: 'gradle',
      diff: `
  dependencies {
    implementation("com.facebook.react:react-android")
-   implementation("com.example:charts:3.0.1")
+   implementation("com.example:charts:3.0.2")
-   implementation("com.example:maps:4.2.0")
+   implementation("com.example:maps:+")

    if (hermesEnabled.toBoolean()) {
      implementation("com.facebook.react:hermes-android")
    }
  }`,
      bug: {
        line: 'com.example:maps:+',
        why: 'The `+` means “the newest version, whatever it is”. The same code can give a different app next week, and nobody changed anything in Git.',
        miss: 'That line is fine. Look for a line that can mean something else tomorrow.',
        missAt: {
          'charts:3.0.2': 'This is a normal update. An exact version, and you can see it in the diff.',
          'react-android': 'No version here is right. React Native’s plugin fills in the one that fits.',
          'hermes-android': 'This is from the template. The plugin fills in the version here too.',
        },
      },
      questions: [
        {
          ask: 'Two weeks later, the maps team releases version 5.0, with changes that break old code. What happens to you?',
          right: 1,
          options: [
            ['Nothing, until somebody updates the file', 'That is how exact versions work. The `+` takes the new one by itself.'],
            ['A build fails or the map breaks, and Git shows no change', 'You search for hours in your own code. The change came from outside.'],
            ['Google Play stops the update', 'Google Play doesn’t check which library versions you use this way.'],
          ],
        },
        {
          ask: 'An urgent fix must go out today. You build version 1.4 again from the same commit. Is it the same app?',
          right: 2,
          options: [
            ['Yes, the same commit gives the same app', 'Only when every version is exact. One line here says “newest”.'],
            ['Yes, Gradle remembers the version in Git', 'Gradle keeps its choice on that computer for a day or so. Nothing is written to Git by default.'],
            ['Maybe not. It can contain another version of maps', 'And your testers never saw that version.'],
          ],
        },
        {
          ask: 'What is the smallest good fix?',
          right: 0,
          options: [
            ['Write the exact new version, like `4.5.0`', 'You still get the update. And the next one is a small PR that people can see and test.'],
            ['Write `4.+`', 'Better, but it still moves by itself. Small updates can also break things.'],
            ['Run `./gradlew clean` before every release', 'Clean removes your finished work. It doesn’t choose versions.'],
          ],
        },
      ],
      takeaway: 'in build files, ask: **“will this line mean the same thing next month?”** A `+` or `latest` won’t.',
    },
  ],
  recap: {
    points: [
      '`settings.gradle` lists the modules. `android/build.gradle` holds shared numbers. `app/build.gradle` describes your app.',
      'Use `./gradlew`. `assemble…` makes an APK, `bundle…` makes an AAB.',
      'When a build fails, go to **What went wrong** and read down to the last `>` line.',
      'New native code from npm needs a new build. A reload isn’t enough.',
      'Clean deletes finished work. It helps only when that old work is the problem.',
    ],
    explain: {
      ask: 'A teammate says: “The build failed. I ran clean three times, and it still fails. Is my computer broken?”',
      answer: 'Probably not. Clean only throws away finished work, so Gradle does it all again and hits the same problem. Scroll to “What went wrong” and read the last line there. It often names a library, a file or a line number. Fix that one thing, and then build again.',
    },
    sources: [
      { title: 'Android docs: Gradle build overview', url: 'https://developer.android.com/build/gradle-build-overview' },
      { title: 'Android docs: Build your app from the command line', url: 'https://developer.android.com/build/building-cmdline' },
      { title: 'React Native docs: React Native Gradle Plugin', url: 'https://reactnative.dev/docs/react-native-gradle-plugin' },
      { title: 'Gradle docs: Gradle Wrapper', url: 'https://docs.gradle.org/current/userguide/gradle_wrapper.html' },
      { title: 'Gradle docs: Incremental build', url: 'https://docs.gradle.org/current/userguide/incremental_build.html' },
      { title: 'React Native Community CLI: Autolinking', url: 'https://github.com/react-native-community/cli/blob/main/docs/autolinking.md' },
    ],
    versions: 'Checked with the React Native 0.89 template (December 2026). Its files are written in Groovy (`build.gradle`). Many Android examples use Kotlin instead (`build.gradle.kts`). The ideas are the same, but there you write `minSdk = 24` with an equals sign.',
  },
};
