import { Check } from 'lucide-react';
import { useState } from 'react';
import { Badge, cn, CodeLines, FileTree, Flow, Item, Note, Phone, Rich, Side, Sides, SystemDialog, type FileNode } from '../../kit';
import { balanced, blockOf, noComments } from '../../kit/text';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

const TREE: FileNode[] = [
  {
    name: 'android',
    note: 'The whole Android project. Android Studio opens this folder.',
    children: [
      { name: 'settings.gradle', note: 'Lists the parts of the project, and links your native npm packages by itself.' },
      { name: 'build.gradle', note: 'Versions for the whole project: the Android SDK, Kotlin and build tools. Your app’s own version is in the other `build.gradle`.' },
      { name: 'gradle.properties', note: 'Switches for the build, like how much memory it may use.' },
      { name: 'app/build.gradle', note: 'Your app’s own build file: its ID, its version, and how it is signed.' },
      {
        name: 'app/src/main',
        note: 'Everything that goes into the app: code, pictures, texts.',
        children: [
          { name: 'AndroidManifest.xml', note: 'The form Android reads before it runs your app. Permissions are listed here.' },
          {
            name: 'java/com/gardenclub',
            note: 'Your Kotlin code. The folder is called `java`, but Kotlin files live here too.',
            children: [
              { name: 'MainApplication.kt', note: 'Runs first, once. It gets React Native ready. No screen yet.' },
              { name: 'MainActivity.kt', note: 'The window your app lives in. It says which JS component to show.' },
            ],
          },
          { name: 'res/values/strings.xml', note: 'Texts that Android itself shows, like the name under the icon.' },
        ],
      },
    ],
  },
];
const APP = 'android/app';
const JOBS = [
  { path: `${APP}/src/main/res/values/strings.xml`, job: 'Change the name under the icon', now: 'HelloWorld', next: 'Garden Club' },
  { path: `${APP}/build.gradle`, job: 'Raise the version for the store', now: '1.0', next: '1.1' },
  { path: `${APP}/src/main/AndroidManifest.xml`, job: 'Ask for the camera', now: 'not listed', next: 'listed' },
  { path: `${APP}/src/main/java/com/gardenclub/MainActivity.kt`, job: 'Choose which JS app it shows', now: 'HelloWorld', next: 'GardenClub' },
];

function Watch({ done }: WatchProps) {
  const [picked, setPicked] = useState<{ path: string; node: FileNode } | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const has = (i: number) => seen.includes(JOBS[i].path);
  const job = JOBS.find((one) => one.path === picked?.path);
  const pick = (path: string, node: FileNode) => {
    const next = [...new Set([...seen, path])];
    setPicked({ path, node });
    setSeen(next);
    if (JOBS.every((one) => next.includes(one.path))) done();
  };
  return (
    <Sides>
      <Side label="Four small jobs">
        <ul className="grid gap-1.5">
          {JOBS.map((one, i) => (
            <li key={one.path} className={cn('flex min-h-12 items-center gap-3 rounded-xl border px-3 py-1.5 transition-colors', has(i) ? 'border-good-line bg-good-bg text-good' : 'bg-card')}>
              <span className={cn('grid size-5 shrink-0 place-items-center rounded-full border', has(i) ? 'border-good-line' : 'border-strong')}>{has(i) && <Check aria-label="Done" className="size-3.5" />}</span>
              <span className="min-w-0 flex-1 text-sm font-medium">{one.job}</span>
              <span className="shrink-0 font-mono text-xs">{has(i) ? one.next : one.now}</span>
            </li>
          ))}
        </ul>
        <div className="hidden sm:block">
          <Phone os="android" label="Home screen with your app" height={230}>
            <div className="grid flex-1 place-content-center justify-items-center gap-2">
              <div className="size-14 rounded-2xl border border-good-line bg-good-bg" />
              <span className="font-medium">{has(0) ? 'Garden Club' : 'HelloWorld'}</span>
              <span className="text-xs text-soft">Version {has(1) ? '1.1' : '1.0'}</span>
            </div>
          </Phone>
        </div>
      </Side>
      <Side label="The android folder">
        <Note live tone={job ? 'good' : 'plain'} className="min-h-[104px] sm:min-h-[84px]">
          {picked ? (
            <>
              <strong className="font-mono text-sm">{picked.node.name}</strong>
              <br />
              <Rich>{picked.node.note ?? ''}</Rich>
            </>
          ) : (
            'Tap a file. If it is the right place for a job, the job turns green.'
          )}
        </Note>
        <FileTree root={TREE} selected={picked?.path} seen={seen} onSelect={pick} open={['android', `${APP}/src/main`, `${APP}/src/main/java/com/gardenclub`]} />
      </Side>
    </Sides>
  );
}

const clean = (text: string) => noComments(text);
const FUN = /(override\s+)?fun\s+getMainComponentName\s*\(\s*\)\s*(?::\s*String\??)?\s*(?:=|\{\s*return)\s*"([^"]*)"/;

export const lesson: Lesson = {
  id: 'project-layout',
  goal: 'find the right file in the `android` folder, and explain how a tap on the icon ends up in your `App.tsx`.',
  words: [
    ['Gradle', 'The tool that builds the Android app. Files that end in `.gradle` tell it what to do.'],
    ['Kotlin', 'The language most new Android code is written in. Its files end in `.kt`.'],
    ['Activity', 'One window of an Android app. A React Native app usually has one: `MainActivity`.'],
    ['AppRegistry', 'React Native’s list of apps written in JS. Each one has a name.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Find the right file',
      intro: 'You have four small jobs. Tap files in the folder until every job is **green**. Each file tells you what it is for.',
      View: Watch,
      takeaway: 'Almost everything you change is inside `android/app`. Texts and pictures are in `res`, permissions are in the manifest, the version is in `app/build.gradle`, and `MainActivity.kt` picks the JS to show.',
      simulated: 'This is the folder of a new React Native 0.89 app, without a few helper files. Nothing is built here.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'This is all of `MainActivity.kt` in a garden club app. Follow what happens **after a tap on the icon**. One name has to match on both sides.',
      file: 'MainActivity.kt',
      lang: 'kotlin',
      code: `
package com.gardenclub

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  override fun getMainComponentName(): String =
      "GardenClub"

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName)
}`,
      controls: { name: choice('The `name` in `app.json`', ['GardenClub', 'Garden']) },
      frames: ({ name }) => {
        const same = name === 'GardenClub';
        return [
          { at: 'package com.gardenclub', say: 'You tap the icon. Android starts the app and first runs `MainApplication.kt`. It loads React Native. There is no window yet. (This `package` line is the folder `java/com/gardenclub`, with dots.)', vars: { running: 'MainApplication' } },
          { at: 'class MainActivity', say: 'Now Android opens the window: `MainActivity`. The `:` means “is a kind of”. `ReactActivity` is a window that knows how to show JS.', vars: { running: 'MainActivity' } },
          { at: 'DefaultReactActivityDelegate(this', say: 'The window gets a helper, called a **delegate**. It does the React Native work for the window.', vars: { running: 'MainActivity' } },
          { at: ['getMainComponentName', '"GardenClub"'], say: 'The helper asks: which JS app do I show? The answer is a plain text: `"GardenClub"`. `override` means: use my version, not the parent’s.', vars: { running: 'MainActivity', 'native asks for': 'GardenClub' } },
          {
            at: ['getMainComponentName', '"GardenClub"'],
            say: same
              ? '`index.js` has registered an app with the same name. So React Native draws your `App`.'
              : '`index.js` has registered `Garden`, not `GardenClub`. React Native can’t find it, and stops with an error.',
            vars: { running: 'index.js', 'native asks for': 'GardenClub', 'JS registered': name },
          },
        ];
      },
      View: ({ values, isLast }) => {
        const same = values.name === 'GardenClub';
        return (
          <>
            <CodeLines
              file="index.js"
              lang="js"
              numbers={false}
              code={`import { name as appName } from './app.json';
// appName is '${values.name}'
AppRegistry.registerComponent(appName, () => App);`}
            />
            <Phone os="android" title={isLast && same ? 'Garden Club' : undefined} label="Garden club app" height={232}>
              {!isLast && <div className="grid flex-1 place-items-center text-soft">Starting…</div>}
              {isLast && same && (
                <>
                  <Item title="Water the tomatoes" sub="Today" />
                  <Item title="Seed swap" sub="Saturday" />
                </>
              )}
              {isLast && !same && <div className="flex-1 rounded-xl border border-bad-line bg-bad-bg p-3 text-[13px] text-bad">“GardenClub” has not been registered.</div>}
            </Phone>
          </>
        );
      },
      more: {
        title: 'What is inside MainApplication.kt?',
        body: 'It runs **once**, before any window. `loadReactNative` starts the engine. `PackageList` holds the native packages from npm that were linked for you. You open this file mostly to add a native package by hand.',
        code: `
class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // add(MyReactNativePackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
  }
}`,
      },
      simulated: 'Kotlin can’t run in a browser. We show the lines in the order they matter. The error text is a shorter version of the real one.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'You change `getMainComponentName` to `"Garden"`, and nothing else. What do people see?',
          right: 2,
          options: [
            ['The new name under the icon', 'That name comes from `strings.xml`. This one is only used to find the JS app.'],
            ['Nothing changes', 'Native would now ask for a name that JS never registered.'],
            ['An error instead of the first screen', 'JS registered `GardenClub`, native asks for `Garden`. Nobody answers to that name.'],
          ],
        },
        {
          ask: 'There are two files called `build.gradle`. You want to go from version 1.0 to 1.1. Which one do you open?',
          right: 0,
          options: [
            ['`android/app/build.gradle`', 'The `app` one is about your app: its ID, its version, its signing.'],
            ['`android/build.gradle`', 'That one is about the whole project: SDK and Kotlin versions.'],
            ['Both, and they must match', 'The app version is written in one place only.'],
          ],
        },
        {
          ask: 'You edit `MainActivity.kt`, then press `r` in Metro to reload. What happens?',
          right: 1,
          options: [
            ['The change shows up, like with any file', 'Reload only fetches new **JavaScript**. Kotlin is already packed inside the installed app.'],
            ['Nothing. You must build and install the app again', 'Kotlin is turned into the app file when you build. Run `npx react-native run-android` to see it.'],
            ['Metro shows a Kotlin error', 'Metro is for JS files. It never reads `.kt` files.'],
          ],
        },
        {
          ask: 'Which file runs **first** when someone taps the icon?',
          right: 1,
          options: [
            ['`index.js`', 'JS can’t run before native code has started the JS engine.'],
            ['`MainApplication.kt`', 'Android makes the application first, then the window, and then the JS takes over.'],
            ['`MainActivity.kt`', 'Close. The window comes second. The application is made before it.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A library app called Book Shelf has three small files that must work together. Fill in the missing words so that the app gets **from the icon to the first screen**.',
      file: 'three files, one app',
      lang: 'kotlin',
      code: `
// app.json
{ "name": "BookShelf" }

// MainApplication.kt
class MainApplication : Application(), ReactApplication {
  override fun onCreate() {
    super.onCreate()
    [[load]](this)
  }
}

// MainActivity.kt
class MainActivity : [[parent]]() {
  override fun getMainComponentName(): String =
    [[name]]
}`,
      gaps: {
        load: {
          answer: 'loadReactNative',
          hint: 'The application gets the engine ready. The function’s name says it: load, React, Native. No spaces.',
          say: (v) => (v.toLowerCase() === 'loadreactnative' ? 'Right name. Check the capital letters: Kotlin cares about them.' : undefined),
        },
        parent: {
          answer: 'ReactActivity',
          hint: 'What kind of window knows how to show JS?',
          say: (v) => (v === 'Activity' ? 'That is a plain Android window. It doesn’t know about React Native. Which one does?' : v === 'ReactApplication' ? 'That one belongs to the application, above. Here we make a window.' : undefined),
        },
        name: {
          answer: '"BookShelf"',
          hint: 'It must be the same text as `name` in `app.json`. Text in Kotlin needs double quotes.',
          say: (v) =>
            v === 'BookShelf' ? 'Right word. In Kotlin, text needs double quotes around it.' : v.startsWith("'") ? 'Kotlin uses double quotes for text. Single quotes are for one letter only.' : /book\s*shelf/i.test(v) ? 'Almost. Copy it letter by letter from `app.json`: capitals and spaces count.' : undefined,
        },
      },
      wrong: { load: 'loadReactNative', parent: 'ReactActivity', name: '"Book Shelf"' },
      View: ({ right, passed }) => {
        const at = !right.load ? 'icon' : !right.parent ? 'app' : !right.name ? 'window' : 'js';
        const steps = [
          { id: 'icon', title: 'Tap', tone: 'info' as const },
          { id: 'app', title: 'Engine', tone: 'info' as const },
          { id: 'window', title: 'Window', tone: 'info' as const },
          { id: 'js', title: 'Your JS', tone: 'good' as const },
        ];
        return (
          <div className="grid gap-4">
            <Phone os="android" title={passed ? 'Book Shelf' : undefined} label="Library app" height={232}>
              {passed ? (
                <>
                  <Item title="Your books" sub="3 on loan" tone="good" />
                  <Item title="Back by Friday" sub="1 book" />
                </>
              ) : (
                <div className="grid flex-1 place-items-center text-center text-soft">{right.load ? (right.parent ? 'The window is open, but it can’t find the JS app.' : 'React Native is loaded. There is no window for it yet.') : 'Nothing has started.'}</div>
              )}
            </Phone>
            <Flow nodes={steps} active={at} label="How far the app gets" />
          </div>
        );
      },
      passed: 'That is the whole path: the application loads React Native, the window opens, and the name finds your JS.',
      simulated: 'We compare your words with the right ones. Kotlin doesn’t run here.',
    },
    {
      kind: 'text',
      title: 'Now write it yourself',
      task: 'Write the smallest `MainActivity.kt` for a travel app. Its Kotlin files live in `java/com/tripplanner`. The `name` in its `app.json` is `TripPlanner`. You need the `package` line, one `import` for `com.facebook.react.ReactActivity`, and the class with `getMainComponentName`. You can leave out the delegate.',
      file: 'MainActivity.kt',
      lang: 'kotlin',
      starter: `// 1. which package is this file in?

// 2. import ReactActivity

// 3. the class, and the name of the JS app
`,
      answer: `package com.tripplanner

import com.facebook.react.ReactActivity

class MainActivity : ReactActivity() {
  override fun getMainComponentName(): String = "TripPlanner"
}
`,
      alts: [
        `package com.tripplanner;
import com.facebook.react.*

class MainActivity: ReactActivity()
{
    override fun getMainComponentName(): String? {
        return "TripPlanner"
    }
}`,
      ],
      wrong: [
        `package com.tripplanner

import com.facebook.react.ReactActivity

class MainActivity : ReactActivity() {
  override fun getMainComponentName(): String = "tripplanner"
}`,
        `package com.tripplanner

import com.facebook.react.ReactActivity

class MainActivity {
  fun getMainComponentName(): String = "TripPlanner"
}`,
        `package com.tripplanner

import com.facebook.react.ReactActivity

class MainActivity : ReactActivity() {
}
override fun getMainComponentName(): String = "TripPlanner"`,
      ],
      hints: [
        'The package is the folder path with dots: `java/com/tripplanner` becomes `com.tripplanner`.',
        'The class starts like this: `class MainActivity : ReactActivity() {`',
        'Inside it, one line is enough: `override fun getMainComponentName(): String = "..."` with the name from `app.json`.',
      ],
      checks: [
        {
          name: 'The package matches the folder',
          test: (text) => {
            const found = /^\s*package\s+([\w.]+)/.exec(clean(text))?.[1];
            if (!found) return 'Start the file with a `package` line. It must come before everything else.';
            return found === 'com.tripplanner' || `The package is \`${found}\`. The folder is \`com/tripplanner\`, so it should be \`com.tripplanner\`.`;
          },
        },
        {
          name: 'ReactActivity is imported',
          test: (text) => /^\s*import\s+com\.facebook\.react\.(ReactActivity|\*)\s*;?\s*$/m.test(clean(text)) || 'Add `import com.facebook.react.ReactActivity` near the top.',
        },
        {
          name: 'MainActivity is a ReactActivity',
          test: (text) => {
            const code = clean(text);
            if (!/class\s+MainActivity\b/.test(code)) return 'Write `class MainActivity`.';
            if (!/class\s+MainActivity\s*(\(\s*\))?\s*:\s*ReactActivity\b/.test(code)) return 'Say that it is a kind of `ReactActivity`. Use a `:` after the class name.';
            if (!/:\s*ReactActivity\s*\(\s*\)/.test(code)) return 'Add `()` after `ReactActivity`. Kotlin needs it to build the parent.';
            return balanced(code) || 'A `{` or `(` has no partner.';
          },
        },
        {
          name: 'It asks for the right JS app',
          test: (text) => {
            const code = clean(text);
            const found = FUN.exec(code);
            if (!found) return 'Write `override fun getMainComponentName(): String = "..."`.';
            if (!FUN.test(blockOf(code, /class\s+MainActivity\b/) ?? '')) return 'The function is outside the class. Move it between the `{` and `}` of `MainActivity`.';
            if (!found[1]) return 'Put `override` before `fun`. It means “use my version”. Kotlin refuses to build without it.';
            return found[2] === 'TripPlanner' || `Native would ask for “${found[2]}”. JS registered “TripPlanner”. They must be the same, capitals too.`;
          },
        },
      ],
      View: ({ done, passed }) => (
        <Phone
          os="android"
          title={done ? 'Trip Planner' : undefined}
          label="Travel app"
          height={232}
          overlay={passed.length === 3 && !passed.includes('It asks for the right JS app') ? <SystemDialog title="Red screen" body="This JS app has not been registered." /> : undefined}
        >
          {done ? (
            <>
              <Item title="Lisbon" sub="4 days" tone="good" right={<Badge tone="good">Next</Badge>} />
              <Item title="Oslo" sub="In May" />
            </>
          ) : (
            <div className="grid flex-1 place-items-center text-center text-soft">The app can’t start yet.</div>
          )}
        </Phone>
      ),
      passed: 'That is a complete `MainActivity`. The one in a new project has two more lines for the delegate, and now you can read those too.',
      simulated: 'We read your Kotlin and look for the right parts. We don’t compile it.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Rename the app to Park Easy', body: 'Marketing picked a new name. I updated it everywhere people can see it, and cleaned up the old name in `app.json` too.' },
      file: '3 files changed',
      lang: 'json',
      diff: `
  // app.json
  {
-   "name": "ParkingHelper",
-   "displayName": "Parking Helper"
+   "name": "ParkEasy",
+   "displayName": "Park Easy"
  }

  // android/app/src/main/res/values/strings.xml
- <string name="app_name">Parking Helper</string>
+ <string name="app_name">Park Easy</string>

  // android/app/build.gradle
- versionCode 41
- versionName "3.2"
+ versionCode 42
+ versionName "3.3"`,
      bug: {
        line: '"name": "ParkEasy"',
        why: '`name` is not for people. `index.js` registers your app under it, and `MainActivity.kt` still asks for `ParkingHelper`.',
        miss: 'That change is safe. Look for a name that native code uses to find your JS.',
        missAt: {
          'app_name">Park Easy': 'This is the right place for the name under the icon. Which other name is used by code?',
          '"displayName": "Park Easy"': 'No native code looks for this one. Look at its neighbour.',
          'versionCode 42': 'A new release needs a higher number, so this is good. Look at the names.',
        },
      },
      questions: [
        {
          ask: 'The team merges this and builds the app. What happens?',
          right: 0,
          options: [
            ['The app opens and stops with an error', 'Native asks for `ParkingHelper`. JS only knows `ParkEasy`.'],
            ['The old name shows under the icon', 'That name comes from `strings.xml`, and it was changed correctly.'],
            ['Only new users have a problem', 'It breaks on every phone that gets this build, because the names are inside the app.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 2,
          options: [
            ['Rename the folder `java/com/parkinghelper`', 'The folder is the Kotlin package. It has nothing to do with this name.'],
            ['Register the app two times in `index.js`', 'It would work, but it hides the mistake. The next reader won’t know which name is real.'],
            ['Put `name` back to `ParkingHelper`', 'Nobody ever sees that name. Leave it alone and there is nothing to break.'],
          ],
        },
      ],
      takeaway: 'when a PR touches `name` in `app.json`, look for the same change in `getMainComponentName`. **Do both sides still use the same name?**',
    },
  ],
  recap: {
    points: [
      'Most Android work happens in `android/app`: the manifest, `build.gradle`, Kotlin files and `res`.',
      'The order is: `MainApplication`, then `MainActivity`, then `index.js`, then your `App`.',
      '`getMainComponentName` must be exactly the name that `AppRegistry` got in `index.js`.',
      'The name under the icon is a different thing. It lives in `strings.xml`.',
      'After a change in the `android` folder, build and install again. A JS reload is not enough.',
    ],
    explain: {
      ask: 'A new teammate asks: “How does Android know that it should run my App.tsx?”',
      answer:
        'Android doesn’t know about App.tsx at all. It opens MainActivity, because the manifest says so. MainActivity is a React Native window, and it asks for a JS app by name. In index.js we register App under that same name, which comes from app.json. When the two names match, React Native draws App inside the window. If they don’t match, you get an error that says the app has not been registered.',
    },
    sources: [
      { title: 'React Native docs: AppRegistry', url: 'https://reactnative.dev/docs/appregistry' },
      { title: 'React Native docs: Integration with existing apps', url: 'https://reactnative.dev/docs/integration-with-existing-apps' },
      { title: 'Android docs: Configure your build', url: 'https://developer.android.com/build' },
      { title: 'Android docs: String resources', url: 'https://developer.android.com/guide/topics/resources/string-resource' },
    ],
    versions: 'The files are from the React Native 0.89 template. Older projects have a longer `MainApplication`, but the path from icon to `App` is the same.',
  },
};
