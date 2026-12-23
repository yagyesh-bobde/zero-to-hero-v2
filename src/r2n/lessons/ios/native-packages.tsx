import { useState } from 'react';
import { Btn, DataTable, Item, Log, Phone, Row, cn, type LogLine } from '../../kit';
import { noComments } from '../../kit/text';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

const BARS = [35, 60, 45, 80, 65];
type Shown = 'old' | 'broken' | 'works';

function PlantPhone({ label, shown, native }: { label: string; shown: Shown; native: boolean }) {
  return (
    <div className="grid min-w-0 content-start gap-2">
      <div className="text-center text-sm font-medium">{label}</div>
      <Phone title="Plants" label={label} height={214}>
        <Item title="Fern" sub="Water it today" />
        {shown === 'old' && <div className="grid flex-1 place-items-center rounded-xl border border-dashed text-center text-xs text-soft">No chart yet</div>}
        {shown === 'broken' && <div className="grid flex-1 place-items-center rounded-xl border border-bad-line bg-bad-bg p-2 text-center text-xs text-bad">Can’t find the native chart</div>}
        {shown === 'works' && (
          <div role="img" aria-label="A chart with five bars" className="flex flex-1 items-end gap-1.5 rounded-xl border border-good-line bg-good-bg p-2">
            {BARS.map((bar, i) => (
              <span key={i} className="flex-1 rounded-sm bg-good" style={{ height: `${bar}%` }} />
            ))}
          </div>
        )}
      </Phone>
      <div className={cn('text-center text-xs', native ? 'text-good' : 'text-soft')}>{native ? 'Native part: ready' : 'Native part: not there'}</div>
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [npm, setNpm] = useState(false);
  const [pods, setPods] = useState(false);
  const [built, setBuilt] = useState<{ pods: Shown; spm: Shown }>({ pods: 'old', spm: 'old' });
  const [log, setLog] = useState<LogLine[]>([]);
  const say = (...lines: LogLine[]) => setLog((old) => [...old, ...lines]);
  const install = () => {
    setNpm(true);
    say('$ npm install react-native-charts', 'Both apps have the JS part now.');
  };
  const podInstall = () => {
    if (npm) setPods(true);
    say('$ pod install', npm ? 'CocoaPods app: native chart added to the project.' : 'Nothing new to add.');
  };
  const build = () => {
    say('$ npx react-native run-ios');
    if (!npm) return say('Same app as before.');
    setBuilt({ pods: pods ? 'works' : 'broken', spm: 'works' });
    say('Swift packages app: the build added the native chart by itself.', pods ? { text: 'CocoaPods app: the chart is in.', tone: 'good' } : { text: 'CocoaPods app: built without the native chart.', tone: 'bad' });
    if (pods && built.pods === 'broken') done();
  };
  const reset = () => {
    setNpm(false);
    setPods(false);
    setBuilt({ pods: 'old', spm: 'old' });
    setLog([]);
  };
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-4">
      <div className="grid grid-cols-2 gap-3">
        <PlantPhone label="CocoaPods" shown={built.pods} native={pods} />
        <PlantPhone label="Swift packages" shown={built.spm} native={built.spm === 'works'} />
      </div>
      <Row className="justify-center">
        <Btn variant={npm ? 'outline' : 'primary'} onClick={install} disabled={npm}>
          npm install
        </Btn>
        <Btn variant={npm ? 'primary' : 'outline'} onClick={build}>
          Build and run
        </Btn>
        <Btn onClick={podInstall} disabled={pods}>
          pod install
        </Btn>
        {built.pods === 'works' && (
          <Btn variant="ghost" onClick={reset}>
            Start over
          </Btn>
        )}
      </Row>
      <Log label="Terminal" lines={log} empty="Press “npm install” first." height={120} />
    </div>
  );
}

const COMMANDS = ['First install', 'Install later', 'Update one', 'Update all'] as const;
const TYPED = { 'First install': 'pod install', 'Install later': 'pod install', 'Update one': 'pod update PlantCharts', 'Update all': 'pod update' };
type Cmd = (typeof COMMANDS)[number];
const BEFORE = { charts: '2.1.0', soil: '1.0.0' };
const AFTER: Record<Cmd, { charts: string; soil: string }> = {
  'First install': { charts: '2.1.0', soil: '1.0.0' },
  'Install later': { charts: '2.1.0', soil: '1.0.0' },
  'Update one': { charts: '2.3.0', soil: '1.0.0' },
  'Update all': { charts: '2.3.0', soil: '1.4.0' },
};

/** Turns "bundle exec pod   install" and "cd ios && pod install" into plain words. */
const words = (line: string) =>
  noComments(line, 'hash')
    .trim()
    .replace(/^\$\s*/, '')
    .replace(/^cd\s+(\.\/)?ios\/?\s*(&&|;)\s*/, '')
    .replace(/^bundle\s+exec\s+/, '')
    .replace(/;$/, '')
    .trim()
    .split(/\s+/);
/** The words after `npx react-native spm`, or null when it is another command. */
const spm = (line: string) => {
  const list = words(line).filter((word) => word !== '--yes' && word !== '-y');
  return /^(npx|yarn|pnpm|bunx)$/.test(list[0]) && list[1] === 'react-native' && list[2] === 'spm' ? list.slice(3) : null;
};

export const lesson: Lesson = {
  id: 'native-packages',
  goal: 'add a library with native code to an iPhone app, and know when to run which command.',
  words: [
    ['Native code', 'Code in Swift, Objective-C or C++. It must be built into the app. Metro can’t send it later.'],
    ['CocoaPods', 'A tool that fetches native libraries for iOS. Each library is called a **pod**.'],
    ['Swift Package Manager', 'Apple’s own tool for the same job, built into Xcode. Short: SwiftPM, or `spm` in commands.'],
    ['Podfile', 'The list of pods you want. `Podfile.lock` is the list of exact versions you got.'],
    ['Autolinking', 'React Native reads your `package.json` and adds the native part of each library for you.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Half of the library is missing',
      intro: 'Two plant apps want the same chart library. One uses CocoaPods, one uses Swift packages. Press **npm install**, then **Build and run**. One app breaks. Can you fix it?',
      View: Watch,
      takeaway: 'A library like this has **two halves**: JS and native. `npm install` brings both to your Mac, but a CocoaPods app needs `pod install` to put the native half in the project. With Swift packages, the React Native build command does that for you.',
      simulated: 'This is a model. The real error text differs per library, and a real build takes minutes.',
    },
    codeStep({
      title: 'Here is a working Podfile',
      intro: 'Most older React Native apps have this file. It says **what you want**. `Podfile.lock` remembers **what you got**. Pick a command and watch the lock. (We left out the first lines, which load React Native’s helpers.)',
      file: 'ios/Podfile',
      lang: 'ruby',
      code: `
platform :ios, min_ios_version_supported
prepare_react_native_project!

target 'PlantCare' do
  config = use_native_modules!

  use_react_native!(
    :path => config[:reactNativePath]
  )

  pod 'PlantCharts', '~> 2.1'
  pod 'SoilKit', '~> 1.0'

  post_install do |installer|
    react_native_post_install(installer)
  end
end`,
      controls: { command: choice('What do you do?', COMMANDS) },
      frames: ({ command }) => {
        const first = command === 'First install';
        return [
          { at: 'platform :ios', say: 'CocoaPods reads the file from the top. This line says which iPhones the app supports. React Native picks the oldest iOS version it can run on.' },
          { at: "target 'PlantCare'", say: 'A **target** is one thing Xcode builds. Here it is the app. Everything until the last `end` belongs to it.' },
          { at: 'use_native_modules!', say: 'This is **autolinking**. It looks in `package.json`, finds each library with native code, and adds its pod. So you don’t write those pods here yourself.' },
          { at: 'use_react_native!', say: 'React Native has native code too. This adds it, from your `node_modules` folder.' },
          first
            ? { at: "pod 'PlantCharts'", say: 'A pod that you add by hand. `~> 2.1` means: 2.1 or newer, but not 3.0. There is no lock yet, so CocoaPods takes the newest that fits: 2.1.0.', vars: { PlantCharts: '2.1.0' } }
            : command === 'Install later'
              ? { at: "pod 'PlantCharts'", say: '2.3.0 is out now, and it would fit. But the lock says 2.1.0, and `pod install` **listens to the lock**. Nothing moves.', vars: { PlantCharts: '2.1.0 (locked)' } }
              : { at: "pod 'PlantCharts'", say: '`pod update` **ignores the lock** for this pod. It takes the newest that fits: 2.3.0. Version 3.0.0 is out too, but `~> 2.1` stops before 3.0.', vars: { PlantCharts: '2.1.0 → 2.3.0' } },
          first
            ? { at: "pod 'SoilKit'", say: 'The same for the second pod. 1.0.0 is the newest one today.', vars: { SoilKit: '1.0.0' } }
            : command === 'Update all'
              ? { at: "pod 'SoilKit'", say: 'You gave no name, so **every** pod may move. This one jumps to 1.4.0. Did you want that?', vars: { SoilKit: '1.0.0 → 1.4.0' } }
              : { at: "pod 'SoilKit'", say: command === 'Update one' ? 'You only named PlantCharts. So this pod stays where the lock put it.' : 'Also locked. Your teammate gets the same version on their Mac, and so does the build server.', vars: { SoilKit: '1.0.0 (locked)' } },
          { at: 'post_install do', say: 'The pods are downloaded. Now React Native changes a few build settings in them.' },
          { at: 'react_native_post_install', say: first ? 'Then CocoaPods writes `Podfile.lock`. **Commit that file.** It is how everyone gets the same versions.' : 'Then CocoaPods writes `Podfile.lock` again. Look at that file in every PR: it shows what really moved.' },
        ];
      },
      View: ({ values, index }) => {
        const first = values.command === 'First install';
        const next = AFTER[values.command];
        const charts = index >= 4 ? next.charts : first ? 'empty' : BEFORE.charts;
        const soil = index >= 5 ? next.soil : first ? 'empty' : BEFORE.soil;
        const cell = (now: string, before: string) => <span className={cn('tabular-nums', now === 'empty' ? 'text-soft' : now !== before && !first && 'font-semibold text-warn')}>{now}</span>;
        return (
          <div className="grid gap-2">
            <p className="text-sm text-soft">
              You type <code className="font-mono text-foreground">{TYPED[values.command]}</code>
              {values.command === 'First install' ? '' : ', a month later'}
            </p>
            <DataTable
              label="The two pods and their versions"
              head={['Pod', 'You want', 'Newest', 'Lock']}
              rows={[
                ['PlantCharts', '~> 2.1', first ? '2.1.0' : '2.3.0', cell(charts, BEFORE.charts)],
                ['SoilKit', '~> 1.0', first ? '1.0.0' : '1.4.0', cell(soil, BEFORE.soil)],
              ]}
            />
          </div>
        );
      },
      more: {
        title: 'And how does it work with Swift packages?',
        body: 'New apps in React Native 0.89 use these. `run-ios` and `build-ios` look at `package.json` and add the native parts before they build. If you build with the Run button in Xcode after a fresh clone, run `npx react-native spm` once first. Careful: a new app **still has a `Podfile`**. So look for `Podfile.lock` instead. If it is there, the project most likely uses CocoaPods. An app that moved to Swift packages can still have an old one. The sure sign of Swift packages is a hidden file inside the `.xcodeproj`, called `.spm-injected.json`. If a library has no `Package.swift`, the build stops and tells you. Then `npx react-native spm scaffold` makes one.',
        lang: 'sh',
        code: `# add or refresh the packages
npx react-native spm
# move an app from CocoaPods to Swift packages
npx react-native spm add --deintegrate
# and back again
npx react-native spm deinit
cd ios && pod install`,
      },
      simulated: 'PlantCharts and SoilKit are made up. CocoaPods first reads the whole file and then picks versions. We show the version at the line it belongs to.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'The `Podfile` says `~> 2.1`. The committed `Podfile.lock` says 2.1.0. Version 2.3.0 came out last week. A new teammate clones the app and runs `pod install`. Which version do they get?',
          right: 0,
          options: [
            ['2.1.0', 'The lock wins. That is its whole job: the same versions for everyone.'],
            ['2.3.0', '`~> 2.1` would allow it. But `pod install` looks in the lock first.'],
            ['An error, because the lock is old', 'An old lock is normal. It stays valid until someone updates a pod.'],
          ],
        },
        {
          ask: 'A teammate added a camera library to your CocoaPods app. You pull, run `npm install` and reload the JS. The camera screen shows an error about a missing native module. What helps?',
          right: 2,
          options: [
            ['Restart Metro with an empty cache', 'Metro only sends JS. The missing half is native code.'],
            ['Delete `node_modules` and install again', 'The files are there already. The app on your phone was built without them.'],
            ['Run `pod install`, then build the app again', 'First the native half goes into the project. Then a new build puts it into the app.'],
          ],
        },
        {
          ask: 'In an `ios` folder you see a `Podfile` and an `.xcodeproj`. There is no `Podfile.lock`, no `Pods` folder and no `.xcworkspace`. The app builds fine on the build server. What does it most likely use?',
          right: 1,
          options: [
            ['CocoaPods, because there is a `Podfile`', 'A new React Native app keeps that file, even when it doesn’t use it.'],
            ['Swift packages', 'CocoaPods would leave a `Podfile.lock`, which teams commit. A `Podfile` alone proves nothing.'],
            ['No native libraries at all', 'React Native itself is native code. Something must bring it in.'],
          ],
        },
        {
          ask: 'Your app uses Swift packages. An agent adds a library with native code and tells you to run `pod install`. What happens if you do?',
          right: 1,
          options: [
            ['It works, both tools share the job', 'A React Native app uses one of the two for its native parts, not both.'],
            ['It stops with an error', 'React Native sees that the project uses Swift packages. You only had to build again with `run-ios`.'],
            ['The library is added two times', 'It doesn’t get that far. The command stops first.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'Two apps, two tools. The recipe app has a `Podfile.lock`. The gym app uses Swift packages, and you want to press Run in Xcode. Type the missing words.',
      file: 'Terminal',
      lang: 'sh',
      code: `
# Recipe app: add a timer library
npm install react-native-timer
cd ios
pod [[install]]
# keep the exact versions for your team
git add [[lock]]

# Gym app: you just cloned it
npm install
npx react-native [[spm]]
# now press Run in Xcode`,
      gaps: {
        install: {
          answer: 'install',
          hint: 'You want the new pod, and all the others should stay the same.',
          say: (v) => (v === 'update' ? '`pod update` also moves all your other pods to newer versions. You only want the new one.' : v === 'add' ? 'CocoaPods has no `add`. The word is the same as in the `npm` line.' : undefined),
        },
        lock: {
          answer: 'Podfile.lock',
          alts: ['./Podfile.lock'],
          hint: 'The file that remembers what you got. It sits next to the `Podfile`.',
          say: (v) => (v === 'Podfile' ? 'That is what you **want**. Autolinking found the timer, so this file didn’t change. Which file has the exact versions?' : /^\.?\/?Pods\/?$/.test(v) ? 'That folder is big and can be made again at any time. Git ignores it.' : v.toLowerCase() === 'podfile.lock' ? 'Right file. It starts with a capital `P`.' : undefined),
        },
        spm: {
          answer: 'spm',
          hint: 'Three letters, short for Swift Package Manager.',
          say: (v) => (/^pod/.test(v) ? 'This app has no pods. What is the short name for Swift Package Manager?' : v === 'swiftpm' ? 'Right tool. The command uses the shorter name with three letters.' : v === 'run-ios' ? 'That would build the app too. Here you want to build with Xcode, so only add the packages.' : undefined),
        },
      },
      wrong: { install: 'update', lock: 'Podfile', spm: 'pod' },
      View: ({ right }) => (
        <div className="grid gap-2">
          <Item title="Recipe app" sub={right.install ? 'The timer works' : 'The timer is missing'} tone={right.install ? 'good' : 'bad'} />
          <Item title="Your teammate’s Mac" sub={right.install && right.lock ? 'Same versions as you' : 'Could get other versions'} tone={right.install && right.lock ? 'good' : 'bad'} />
          <Item title="Gym app" sub={right.spm ? 'Xcode finds every package' : 'Xcode can’t find the packages'} tone={right.spm ? 'good' : 'bad'} />
        </div>
      ),
      passed: 'Right. One new pod, one lock file for the team, and one command for the app with Swift packages.',
      simulated: 'We compare your words with the right ones. Nothing is installed here.',
    },
    {
      kind: 'lines',
      title: 'Now type the commands',
      task: 'Four jobs, four commands. For the `pod` commands you are already in the `ios` folder. For the others you are in the main folder of the app.',
      lang: 'sh',
      lines: [
        {
          ask: 'A parking app uses CocoaPods. You ran `npm install` for a map library. Now add its **native part**.',
          answer: 'pod install',
          alts: ['bundle exec pod install', 'cd ios && pod install', 'pod install --repo-update', 'npx pod-install'],
          wrong: 'pod update',
          check: (line) => {
            const [tool, verb, name] = words(line);
            if (tool === 'npx' && verb === 'pod-install') return true;
            if (tool === 'npm') return 'That brings the files to your Mac. The native part still has to go into the project. Which tool does that here?';
            if (tool !== 'pod') return 'The command starts with `pod`.';
            if (verb === 'update') return 'That moves pods to newer versions. You only want to add what is new.';
            if (verb !== 'install') return 'After `pod` comes the same word that `npm` uses.';
            return name === undefined || name.startsWith('-') || 'This command takes no name. It reads the `Podfile`.';
          },
        },
        {
          ask: 'Same app. The pod `MapTools` has a bug fix. Move **only that pod** to its newest allowed version.',
          answer: 'pod update MapTools',
          alts: ['bundle exec pod update MapTools', "pod update 'MapTools'"],
          wrong: 'pod update',
          check: (line) => {
            const [tool, verb, ...names] = words(line);
            const pods = names.filter((name) => !name.startsWith('-')).map((name) => name.replace(/["']/g, ''));
            if (tool !== 'pod') return 'The command starts with `pod`.';
            if (verb === 'install') return '`pod install` listens to the lock, so MapTools would stay where it is.';
            if (verb !== 'update') return 'After `pod` comes the word for “get a newer version”.';
            if (pods.length === 0) return 'Without a name, **every** pod may move. Add the name of the one you want.';
            return (pods.length === 1 && pods[0] === 'MapTools') || (pods[0].toLowerCase() === 'maptools' ? 'Check the capital letters: `MapTools`.' : 'Name only one pod: `MapTools`.');
          },
        },
        {
          ask: 'A music app uses Swift packages. You just cloned it and want to build it **in Xcode**. Add the packages to the project.',
          answer: 'npx react-native spm',
          alts: ['npx react-native spm add', 'yarn react-native spm', 'npx react-native spm update'],
          wrong: 'pod install',
          check: (line) => {
            const rest = spm(line);
            if (words(line)[0] === 'pod') return 'This app doesn’t use CocoaPods. The command would stop with an error.';
            if (!rest) return 'It starts with `npx react-native`. Then the short name for Swift Package Manager.';
            return rest.length === 0 || ((rest[0] === 'add' || rest[0] === 'update') && rest.length === 1) || `You don’t need \`${rest.join(' ')}\` here.`;
          },
        },
        {
          ask: 'An old library app uses CocoaPods. **Move it** to Swift packages. Use `spm add`, plus the flag that takes CocoaPods apart: `--deintegrate`.',
          answer: 'npx react-native spm add --deintegrate',
          alts: ['npx react-native  spm add  --deintegrate', 'yarn react-native spm add --deintegrate'],
          wrong: 'npx react-native spm add',
          check: (line) => {
            const rest = spm(line);
            if (words(line)[0] === 'pod') return 'This command runs `pod deintegrate` for you. Start with `npx react-native`.';
            if (!rest) return 'It starts with `npx react-native spm`.';
            if (!rest.includes('add')) return 'After `spm` comes `add`.';
            return rest.includes('--deintegrate') || 'Without the flag it stops, because the project still belongs to CocoaPods. Add `--deintegrate`.';
          },
        },
      ],
      passed: 'All four are right. You may also see `bundle exec pod install`. It does the same, with the CocoaPods version that the project asks for.',
      simulated: 'We read your command. We don’t run it.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Scan a book’s barcode', body: 'Adds BarcodeKit to the library app, so people can find a book with the camera. Scanning works on my test phone. I refreshed the pods, so everything is up to date.' },
      file: 'ios/Podfile.lock',
      lang: 'text',
      diff: `
  PODS:
+   - BarcodeKit (1.2.0)
-   - BookReader (4.1.0)
+   - BookReader (4.6.2)
    - PageTurner (2.0.3)

  DEPENDENCIES:
+   - BarcodeKit (~> 1.2)
    - BookReader (~> 4.1)
    - PageTurner (~> 2.0)

  COCOAPODS: 1.16.2`,
      bug: {
        line: 'BookReader (4.6.2)',
        why: 'This PR is about a scanner. But the part that shows the books moved to a new version too. The agent ran `pod update` without a name.',
        miss: 'That line is fine. Which line has nothing to do with scanning a barcode?',
        missAt: {
          'BarcodeKit (1.2.0)': 'This is the new pod. The PR is about it, so it should be here.',
          'BarcodeKit (~> 1.2)': 'This is the wish from the `Podfile`. It belongs to the new pod.',
          'BookReader (~> 4.1)': 'Very close. This is what the app **wants**, and it didn’t change. Which line shows what it **got**?',
        },
      },
      questions: [
        {
          ask: 'Who could get hurt by this?',
          right: 1,
          options: [
            ['Nobody, 4.6.2 is allowed by `~> 4.1`', 'Allowed doesn’t mean tested. Five versions of changes came in, and nobody looked.'],
            ['People who read books and never scan anything', 'Their reading screen now runs other code. The PR doesn’t say so, so nobody tests it.'],
            ['Only people without a camera', 'The scanner is the part that was tested. The surprise is in the other pod.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 2,
          options: [
            ['Delete `Podfile.lock` and run `pod install`', 'Without a lock, every pod gets its newest version. That makes it worse.'],
            ['Write `BookReader` with an exact version in the `Podfile`', 'That would hold it, but now you must change the file for each bug fix. The lock does this job already.'],
            ['Take `Podfile.lock` from main again, then run `pod install`', 'The old versions come back, and only the new pod is added.'],
          ],
        },
      ],
      takeaway: 'when `Podfile.lock` changes, ask: **“did only the pod from this PR move?”** Every other changed version is a change that nobody described.',
    },
  ],
  recap: {
    points: [
      'A library with native code has two halves. `npm install` alone doesn’t put the native half in a CocoaPods app.',
      '`pod install` listens to `Podfile.lock`. `pod update` moves versions, and without a name it moves all of them.',
      'Commit `Podfile.lock`, so everyone gets the same versions.',
      'New React Native 0.89 apps use Swift packages. `run-ios` adds the native parts by itself.',
      'New native code always needs a new build. Reloading the JS is not enough.',
    ],
    explain: {
      ask: 'A teammate asks: “I installed the library with npm, and the app says the native module is missing. Why?”',
      answer:
        'The library has a JS half and a native half. Metro can send you new JS at any time. The native half must be built into the app. So first I look at which tool the project uses. If there is a Podfile.lock, it is CocoaPods: I run pod install in the ios folder and build again. If it uses Swift packages, I build again with run-ios, and it adds the library for me. I don’t use pod update for this, because that can change the versions of other libraries too.',
    },
    sources: [
      { title: 'React Native 0.89: Swift Package Manager by default', url: 'https://reactnative.dev/blog/2026/12/09/react-native-0.89' },
      { title: 'CocoaPods: pod install vs. pod update', url: 'https://guides.cocoapods.org/using/pod-install-vs-update.html' },
      { title: 'CocoaPods: The Podfile', url: 'https://guides.cocoapods.org/using/the-podfile.html' },
      { title: 'React Native: Linking libraries', url: 'https://reactnative.dev/docs/linking-libraries-ios' },
      { title: 'Apple: Swift packages', url: 'https://developer.apple.com/documentation/xcode/swift-packages' },
    ],
    versions: 'Swift packages are the default for new apps since React Native 0.89. Before that, apps used CocoaPods, and most existing apps still do. It keeps working in 0.89, but `pod install` prints a note that React Native is moving away from it.',
  },
};
