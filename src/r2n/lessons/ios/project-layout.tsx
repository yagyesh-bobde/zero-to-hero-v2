import { useState } from 'react';
import { Badge, Choice, FileTree, Item, Panel, Phone, Rich, Side, Sides, type FileNode } from '../../kit';
import { balanced, blockOf, noComments } from '../../kit/text';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

const KINDS = ['Swift packages', 'CocoaPods'] as const;
type Kind = (typeof KINDS)[number];

const tree = (kind: Kind): FileNode[] => [
  { name: 'app.json', note: 'Holds the app’s `name`. `index.js` reads it.' },
  { name: 'index.js', note: 'The first JavaScript that runs. It registers your `App` under a name.' },
  {
    name: 'ios',
    note: 'Everything Apple’s tools need. Your React code is outside of it.',
    children: [
      {
        name: 'Recipes',
        note: 'The native files of your app.',
        children: [
          { name: 'AppDelegate.swift', note: 'The first native code that runs. In new apps it is almost empty.' },
          { name: 'Images.xcassets', note: 'The app icon and other native pictures.' },
          { name: 'Info.plist', note: 'The app’s ID card. iOS reads it before your code runs.' },
          { name: 'LaunchScreen.storyboard', note: 'The picture people see while the app starts.' },
          { name: 'SceneDelegate.swift', note: 'Makes the window and starts React Native in it.' },
        ],
      },
      { name: 'Podfile', note: kind === 'CocoaPods' ? 'The shopping list for CocoaPods.' : 'New apps still have this file, but nothing uses it here. So a `Podfile` alone doesn’t prove an app uses CocoaPods.' },
      ...(kind === 'CocoaPods' ? [{ name: 'Pods', note: 'The downloaded native libraries, with their own project. Never edit files in here.' }] : []),
      { name: 'Recipes.xcodeproj' },
      ...(kind === 'CocoaPods' ? [{ name: 'Recipes.xcworkspace' }] : []),
    ],
  },
];

function Watch({ done }: WatchProps) {
  const [kind, setKind] = useState<Kind>('Swift packages');
  const [picked, setPicked] = useState<{ path: string; node: FileNode } | null>(null);
  const [opened, setOpened] = useState<string[]>([]);
  const isProject = picked?.path.endsWith('.xcodeproj');
  const isWorkspace = picked?.path.endsWith('.xcworkspace');
  const works = isWorkspace || (isProject && kind === 'Swift packages');
  return (
    <Sides>
      <Side label="The project folder">
        <Choice
          label="Native libraries come from"
          options={KINDS}
          value={kind}
          onChange={(next) => {
            setKind(next as Kind);
            setPicked(null);
          }}
        />
        <FileTree
          key={kind}
          root={tree(kind)}
          open={['ios']}
          selected={picked?.path}
          seen={opened}
          onSelect={(path, node) => {
            setPicked({ path, node });
            const good = path.endsWith('.xcworkspace') || (path.endsWith('.xcodeproj') && kind === 'Swift packages');
            const next = [...new Set([...opened, path])];
            setOpened(next);
            if (good && opened.some((old) => old !== path && /\.xc(odeproj|workspace)$/.test(old))) done();
          }}
        />
      </Side>
      <Side label="What happens">
        <Panel title={picked ? picked.path.split('/').at(-1) : 'Nothing open'} className="min-h-[236px]">
          {!picked && <p className="text-[15px] text-soft">Tap a file to see its job. The two that Xcode can open also build the app.</p>}
          {picked && !isProject && !isWorkspace && (
            <p className="text-[15px]">
              <Rich>{picked.node.note ?? ''}</Rich>
            </p>
          )}
          {(isProject || isWorkspace) && (
            <>
              <Item title="Your app" sub="AppDelegate, SceneDelegate" right={<Badge tone="good">Found</Badge>} />
              <Item title="Native libraries" sub={kind === 'CocoaPods' ? 'They live in the Pods project' : 'Listed inside this project'} right={<Badge tone={works ? 'good' : 'bad'}>{works ? 'Found' : 'Missing'}</Badge>} />
              <Item title={works ? 'Build finished' : 'Build failed'} sub={works ? 'The app opens on the phone' : 'The app can’t find its libraries'} tone={works ? 'good' : 'bad'} />
            </>
          )}
        </Panel>
      </Side>
    </Sides>
  );
}

const flat = (text: string) => noComments(text).replace(/\s+/g, '');
const startCall = (text: string) => /startReactNative\(((?:[^()]|\([^()]*\))*)\)/.exec(flat(text))?.[1] ?? null;
type Source = 'metro' | 'file' | null;
/** The place that this piece of code asks first. */
function sourceIn(part: string): Source {
  const code = flat(part);
  const metro = code.search(/(RCTBundleURLProvider\.sharedSettings\(\)|\b\w+)\.jsBundleURL\(forBundleRoot:"index"(,[^)]*)?\)/);
  const file = code.search(/Bundle\.main\.url\(forResource:("main",withExtension:"jsbundle"|"main\.jsbundle",withExtension:nil)\)/);
  if (metro < 0 && file < 0) return null;
  return file < 0 || (metro >= 0 && metro < file) ? 'metro' : 'file';
}
/** What bundleURL gives back in a Debug build and in every other build. */
function branches(text: string): { debug: Source; release: Source } | null {
  const body = blockOf(noComments(text), /override\s+func\s+bundleURL\s*\(\s*\)\s*->\s*URL\s*\?/);
  if (body === null) return null;
  const m = /^([\s\S]*?)#if\s+(!?)\s*DEBUG\b([\s\S]*?)(?:#else\b([\s\S]*?))?#endif([\s\S]*)$/.exec(body);
  // Without #else, the first part must return. If not, the code below it runs too.
  if (!m || (m[4] === undefined && !/\breturn\b/.test(m[3]))) return { debug: sourceIn(body), release: sourceIn(body) };
  const around = sourceIn(m[1] + m[5]);
  const [first, second] = [sourceIn(m[3]) ?? around, sourceIn(m[4] ?? '') ?? around];
  return m[2] ? { debug: second, release: first } : { debug: first, release: second };
}

export const lesson: Lesson = {
  id: 'project-layout',
  goal: 'open the right file in Xcode, and explain how your JavaScript gets on the screen of an iPhone.',
  words: [
    ['Xcode', 'Apple’s app for building iPhone apps. It runs only on a Mac.'],
    ['Project', 'The `.xcodeproj` file. It lists your native files and how to build them.'],
    ['Workspace', 'The `.xcworkspace` file. It opens several projects together.'],
    ['Target', 'One thing Xcode can build, such as your app. A widget would be a second target.'],
    ['Metro', 'The program on your computer that packs your JavaScript and serves it while you work.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Open the right one',
      intro: 'This is the `ios` folder of a recipe app. Tap files and folders to see their jobs. Then find the one to **open in Xcode**. Switch to **CocoaPods** and find it again.',
      View: Watch,
      takeaway: 'With **Swift packages**, open the `.xcodeproj`. With **CocoaPods**, open the `.xcworkspace`, because the libraries live in a second project. Is there a workspace? Then open the workspace.',
      simulated: 'This is a model of the folder. Nothing is really built here.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'This is the heart of `SceneDelegate.swift` in a new React Native 0.89 app. It makes a window, starts React Native, and says **where the JavaScript is**.',
      file: 'SceneDelegate.swift',
      lang: 'swift',
      code: `
func scene(_ scene: UIScene,
           willConnectTo session: UISceneSession,
           options: UIScene.ConnectionOptions) {
  guard let windowScene = scene as? UIWindowScene else { return }
  window = UIWindow(windowScene: windowScene)
  reactNativeFactory = RCTReactNativeFactory(delegate: self)
  reactNativeFactory?.startReactNative(
    withModuleName: "Recipes",
    in: window,
    connectionOptions: options
  )
}

override func bundleURL() -> URL? {
  #if DEBUG
  RCTBundleURLProvider.sharedSettings()
    .jsBundleURL(forBundleRoot: "index")
  #else
  Bundle.main.url(forResource: "main", withExtension: "jsbundle")
  #endif
}`,
      controls: {
        build: choice('Kind of build', ['Debug', 'Release']),
        name: choice('`name` in `app.json`', ['Recipes', 'Cookbook']),
      },
      frames: ({ build, name }) => {
        const debug = build === 'Debug';
        const from = debug ? 'Metro' : 'main.jsbundle';
        return [
          { at: 'func scene(', say: 'The app opens. iOS makes a **scene**, which is one copy of your app’s screen. It calls this function and hands the scene over.' },
          { at: 'guard let windowScene', say: 'Is it a normal window scene? `guard` is a check at the door: if the answer is no, leave right now.' },
          { at: 'window = UIWindow', say: 'Make a window. Everything a person sees will be inside it.' },
          { at: 'RCTReactNativeFactory(', say: 'Make the object that knows how to start React Native. `self` means: “ask me when you have questions”.' },
          { at: 'startReactNative(', say: 'Start React Native. It needs JavaScript to run, so it asks us where that is.' },
          { at: 'func bundleURL', say: 'The answer comes from here. It is one address: the place of your packed JavaScript.', vars: { build } },
          debug
            ? { at: ['RCTBundleURLProvider', '.jsBundleURL'], say: 'This is a **Debug** build, so the address points to Metro on your Mac. That is why a saved file shows up right away.', vars: { build, 'JavaScript from': from } }
            : { at: 'Bundle.main.url', say: 'This is a **Release** build. The JavaScript was packed into one file, `main.jsbundle`, and sits inside the app. No Mac needed.', vars: { build, 'JavaScript from': from } },
          name === 'Recipes'
            ? { at: 'withModuleName', say: '`index.js` ran and registered your app as `Recipes`. Swift asks for `Recipes`. The names match, so your screen appears.', vars: { 'JavaScript from': from, 'JS registered': name, 'Swift asks for': 'Recipes' } }
            : { at: 'withModuleName', say: `\`index.js\` registered \`Cookbook\`, but Swift asks for \`Recipes\`. React Native can’t find it. ${debug ? 'You get a red error screen.' : 'People see the app close at start.'}`, vars: { 'JavaScript from': from, 'JS registered': name, 'Swift asks for': 'Recipes' } },
        ];
      },
      View: ({ values, isLast }) => (
        <Phone title={isLast && values.name === 'Recipes' ? 'Recipes' : undefined} label="Recipe app" height={200}>
          {!isLast && <p className="m-auto text-soft">Starting…</p>}
          {isLast && values.name === 'Recipes' && <Item title="Tomato soup" sub="25 minutes" />}
          {isLast && values.name !== 'Recipes' && <Item className="[&_.truncate]:whitespace-normal" title={values.build === 'Debug' ? 'Error' : 'The app closed'} sub={values.build === 'Debug' ? '"Recipes" has not been registered.' : 'Back on the home screen'} tone="bad" />}
        </Phone>
      ),
      more: {
        title: 'What do the other files do at the start?',
        body: '`AppDelegate.swift` is marked with `@main`, so iOS starts there. In a new app it only answers “ready”. Then iOS reads `Info.plist`, finds the name `SceneDelegate`, and calls it. Older apps start React Native in `AppDelegate.swift` instead. On the JS side, this is where the name comes from.',
        lang: 'jsx',
        code: `// index.js
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);`,
      },
      simulated: 'Swift can’t run in a browser. We show the lines in the order iOS would run them. We left out the developer menu and the library setup.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'You put a **Release** build on your phone. Then you change a text in `App.tsx` and save. What does the phone show?',
          right: 2,
          options: [
            ['The new text, right away', 'That is how a Debug build works. A Release build never talks to Metro.'],
            ['The new text, after you close and open the app', 'Opening it again reads the same packed file, with the old text in it.'],
            ['The old text, until you build and install again', 'The JavaScript was packed into `main.jsbundle` when you built the app. A new text needs a new build.'],
          ],
        },
        {
          ask: 'The `ios` folder has `Parking.xcodeproj`, `Parking.xcworkspace` and a `Pods` folder. Which one do you open in Xcode?',
          right: 0,
          options: [
            ['`Parking.xcworkspace`', 'It opens your app and the Pods project together, so the build can find the libraries.'],
            ['`Parking.xcodeproj`', 'That shows only your own app. The build fails, because the libraries are in the Pods project.'],
            ['Either one, they are the same', 'They look alike in Finder. But only the workspace knows about the Pods project.'],
          ],
        },
        {
          ask: 'An agent renames the app: it changes `name` in `app.json`, and nothing else. You start a Debug build on the iPhone simulator. What do you see?',
          right: 1,
          options: [
            ['The app, with a new name under its icon', 'The name under the icon comes from `Info.plist`, not from `app.json`.'],
            ['A red screen: the old name “has not been registered”', 'JavaScript registers the new name. Swift still asks for the old one in `withModuleName`.'],
            ['Nothing changes, `name` is only a label', '`index.js` uses it to register your app. Swift must ask for the same name.'],
          ],
        },
        {
          ask: 'Metro is not running. You start a **Debug** build in the simulator. What happens?',
          right: 1,
          options: [
            ['The app opens with the last version you saved', 'The simulator’s Debug build doesn’t pack the JavaScript. There is no saved copy to use.'],
            ['A red screen says it can’t get the JavaScript', 'Debug asks Metro for it, and Metro isn’t there. Start it with `npm start`.'],
            ['Xcode refuses to build', 'The native part builds fine. The problem shows up only when the app asks for its JavaScript.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A parking app won’t start. Its `app.json` says `"name": "ParkNow"`. Connect the two worlds: the right name, and the right place for the JavaScript.',
      file: 'SceneDelegate.swift',
      lang: 'swift',
      code: `
reactNativeFactory?.startReactNative(
  withModuleName: "[[name]]",
  in: window,
  connectionOptions: connectionOptions
)

override func bundleURL() -> URL? {
  #if [[flag]]
  RCTBundleURLProvider.sharedSettings()
    .jsBundleURL(forBundleRoot: "index")
  #else
  Bundle.main.url(
    forResource: "[[file]]",
    withExtension: "jsbundle"
  )
  #endif
}`,
      gaps: {
        name: {
          answer: 'ParkNow',
          hint: 'Swift must ask for the same name that `index.js` registers. It comes from `app.json`.',
          say: (v) => (v.toLowerCase() === 'parknow' ? 'Right word. But capital letters count: it must be exactly the same.' : v === 'App' ? '`App` is your component. Swift needs the name it was registered under.' : v === 'index' ? '`index` is the file. Swift needs the name from `app.json`.' : undefined),
        },
        flag: {
          answer: 'DEBUG',
          hint: 'The first part asks Metro. In which kind of build do we want that?',
          say: (v) => (v.toUpperCase() === 'RELEASE' ? 'Then the App Store build would ask Metro, and your own build would not. Metro runs on your Mac. Which build is for you?' : v.toUpperCase() === 'DEBUG' ? 'Right word. Swift wants it in capital letters.' : undefined),
        },
        file: {
          answer: 'main',
          hint: 'The packed file is called `main.jsbundle`. The part after the dot is already there.',
          say: (v) => (v === 'main.jsbundle' ? 'The ending is already on the next line. Only the first part goes here.' : v === 'index' ? '`index` is what Metro starts from. The packed file has another name.' : undefined),
        },
      },
      wrong: { name: 'App', flag: 'DEBUG', file: 'main' },
      View: ({ right }) => (
        <Phone title={right.name ? 'ParkNow' : undefined} label="Parking app" height={286}>
          <Item title="First screen" sub={right.name ? 'Spot B7 is free' : 'Name not registered'} tone={right.name ? 'good' : 'bad'} />
          <Item title="On your desk" sub={right.flag ? 'Loads from Metro' : 'Doesn’t know where to look'} tone={right.flag ? 'good' : 'bad'} />
          <Item title="From the App Store" sub={right.flag && right.file ? 'Uses the packed file' : 'No JavaScript found'} tone={right.flag && right.file ? 'good' : 'bad'} />
        </Phone>
      ),
      passed: 'All three are right. The names match, you get Metro, and everyone else gets the packed file.',
      simulated: 'We compare your words with the right ones. Swift doesn’t run here.',
    },
    {
      kind: 'text',
      title: 'Now write it yourself',
      task: 'Finish this file for a gym app. `index.js` registers it as `GymLog`. **1.** Call `startReactNative` with that name, the `window` and the `connectionOptions`. **2.** In `bundleURL`, use Metro (`RCTBundleURLProvider`, root `index`) in Debug, and the packed `main.jsbundle` in every other build.',
      file: 'SceneDelegate.swift',
      lang: 'swift',
      starter: `class SceneDelegate: RCTDefaultReactNativeFactoryDelegate,
  UIWindowSceneDelegate {
  var window: UIWindow?
  var reactNativeFactory: RCTReactNativeFactory?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene else { return }
    window = UIWindow(windowScene: windowScene)
    reactNativeFactory = RCTReactNativeFactory(delegate: self)

    // 1. start React Native

  }

  override func bundleURL() -> URL? {
    // 2. say where the JavaScript is

  }
}
`,
      answer: `class SceneDelegate: RCTDefaultReactNativeFactoryDelegate,
  UIWindowSceneDelegate {
  var window: UIWindow?
  var reactNativeFactory: RCTReactNativeFactory?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene else { return }
    window = UIWindow(windowScene: windowScene)
    reactNativeFactory = RCTReactNativeFactory(delegate: self)

    reactNativeFactory?.startReactNative(
      withModuleName: "GymLog",
      in: window,
      connectionOptions: connectionOptions
    )
  }

  override func bundleURL() -> URL? {
    #if DEBUG
    RCTBundleURLProvider.sharedSettings()
      .jsBundleURL(forBundleRoot: "index")
    #else
    Bundle.main.url(forResource: "main", withExtension: "jsbundle")
    #endif
  }
}
`,
      alts: [
        `class SceneDelegate: RCTDefaultReactNativeFactoryDelegate, UIWindowSceneDelegate {
  var window: UIWindow?
  var reactNativeFactory: RCTReactNativeFactory?
  override func bundleURL() -> URL? {
#if !DEBUG
    return Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#else
    return RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
#endif
  }
  func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
    guard let windowScene = scene as? UIWindowScene else { return }
    window = UIWindow(windowScene: windowScene)
    reactNativeFactory = RCTReactNativeFactory(delegate: self)
    reactNativeFactory!.startReactNative(withModuleName: "GymLog", in: window, connectionOptions: connectionOptions)
  }
}`,
        `class SceneDelegate: RCTDefaultReactNativeFactoryDelegate, UIWindowSceneDelegate {
  var window: UIWindow?
  var reactNativeFactory: RCTReactNativeFactory?
  func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
    guard let windowScene = scene as? UIWindowScene else { return }
    window = UIWindow(windowScene: windowScene)
    reactNativeFactory = RCTReactNativeFactory(delegate: self)
    reactNativeFactory?.startReactNative(withModuleName: "GymLog", in: window!, connectionOptions: connectionOptions)
  }
  override func bundleURL() -> URL? {
    #if DEBUG
    let settings = RCTBundleURLProvider.sharedSettings()
    return settings.jsBundleURL(forBundleRoot: "index")
    #endif
    return Bundle.main.url(forResource: "main", withExtension: "jsbundle")
  }
}`,
      ],
      wrong: [
        `class SceneDelegate: RCTDefaultReactNativeFactoryDelegate, UIWindowSceneDelegate {
  func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
    reactNativeFactory?.startReactNative(withModuleName: "App", in: window, connectionOptions: connectionOptions)
  }
  override func bundleURL() -> URL? {
    #if DEBUG
    RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
    #else
    Bundle.main.url(forResource: "main", withExtension: "jsbundle")
    #endif
  }
}`,
        `class SceneDelegate: RCTDefaultReactNativeFactoryDelegate, UIWindowSceneDelegate {
  func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
    reactNativeFactory?.startReactNative(withModuleName: "GymLog", in: window, connectionOptions: connectionOptions)
  }
  override func bundleURL() -> URL? {
    RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
  }
}`,
        `class SceneDelegate: RCTDefaultReactNativeFactoryDelegate, UIWindowSceneDelegate {
  func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
    reactNativeFactory?.startReactNative(withModuleName: "GymLog", in: window, connectionOptions: connectionOptions)
  }
  override func bundleURL() -> URL? {
    #if !DEBUG
    return RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
    #endif
    return Bundle.main.url(forResource: "main", withExtension: "jsbundle")
  }
}`,
      ],
      hints: [
        'Part 1 has three labels: `withModuleName:`, `in:` and `connectionOptions:`. Each one gets a value.',
        'Part 2 has this shape: `#if DEBUG`, then Metro, then `#else`, then the packed file, then `#endif`.',
        'Metro is `RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")`.',
        'The packed file is `Bundle.main.url(forResource: "main", withExtension: "jsbundle")`.',
      ],
      checks: [
        { name: 'The brackets match', test: (text) => balanced(noComments(text)) || 'Not complete yet. A `{` or `(` has no partner.' },
        {
          name: 'Swift asks for the registered name',
          test: (text) => {
            const args = startCall(text);
            if (args === null) return 'Call `reactNativeFactory?.startReactNative(...)` inside `scene`.';
            const name = /withModuleName:"([^"]*)"/.exec(args)?.[1];
            if (name === undefined) return 'Add `withModuleName:` with the name in double quotes.';
            return name === 'GymLog' || `Swift asks for “${name}”, but \`index.js\` registered “GymLog”. They must be exactly the same.`;
          },
        },
        {
          name: 'It gets the window and the start options',
          test: (text) => {
            const args = startCall(text) ?? '';
            if (!/(^|,)in:(self\.)?window!?(,|$)/.test(args)) return 'Tell it where to draw: `in: window`.';
            return /connectionOptions:connectionOptions/.test(args) || 'Pass `connectionOptions: connectionOptions`. Without it, a link that opens the app gets lost.';
          },
        },
        {
          name: 'Debug loads from Metro',
          test: (text) => {
            const got = branches(text);
            if (!got) return 'Keep the function `override func bundleURL() -> URL?`.';
            if (got.debug === 'metro') return true;
            return got.debug === 'file' ? 'Your Debug build uses the packed file. Then a saved change never shows up.' : 'In Debug, use `RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")`.';
          },
        },
        {
          name: 'Everyone else gets the packed file',
          test: (text) => {
            const got = branches(text);
            if (!got) return 'Keep the function `override func bundleURL() -> URL?`.';
            if (got.release === 'metro') return 'The App Store build asks Metro too. But Metro runs only on your Mac. Use `#if DEBUG` and `#else`.';
            return got.release === 'file' || 'After `#else`, use `Bundle.main.url(forResource: "main", withExtension: "jsbundle")`.';
          },
        },
      ],
      View: ({ passed }) => (
        <Phone title={passed.includes('Swift asks for the registered name') ? 'Gym log' : undefined} label="Gym app" height={286}>
          <Item title="First screen" sub={passed.includes('Swift asks for the registered name') ? 'Leg day, 5 sets' : 'Nothing to show yet'} tone={passed.includes('Swift asks for the registered name') ? 'good' : 'bad'} />
          <Item title="On your desk" sub={passed.includes('Debug loads from Metro') ? 'Loads from Metro' : 'No JavaScript yet'} tone={passed.includes('Debug loads from Metro') ? 'good' : 'bad'} />
          <Item title="From the App Store" sub={passed.includes('Everyone else gets the packed file') ? 'Uses the packed file' : 'No JavaScript found'} tone={passed.includes('Everyone else gets the packed file') ? 'good' : 'bad'} />
        </Phone>
      ),
      passed: 'You wrote the part that connects Swift and JavaScript. When an app starts with a blank or red screen, look here first.',
      simulated: 'We read your Swift and look for the right parts. We don’t compile it, so a small typo elsewhere can slip through.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Add a Staging build for testers', body: 'Testers now get their own build called **Staging**. It always loads my newest JavaScript, so I don’t have to send a new build for every change. It works great on my phone.' },
      file: 'SceneDelegate.swift',
      lang: 'swift',
      diff: `
      reactNativeFactory?.startReactNative(
        withModuleName: "PlantCare",
        in: window,
        connectionOptions: connectionOptions
      )
    }

    override func bundleURL() -> URL? {
      #if DEBUG
      RCTBundleURLProvider.sharedSettings()
        .jsBundleURL(forBundleRoot: "index")
+     #elseif STAGING
+     URL(string: "http://192.168.1.20:8081/index.bundle?platform=ios")
      #else
      Bundle.main.url(forResource: "main", withExtension: "jsbundle")
      #endif
    }`,
      bug: {
        line: ['URL(string:', '#elseif STAGING'],
        why: 'The numbers `192.168.1.20` are the address of the developer’s Mac, and they only work in the same Wi-Fi. The testers’ build looks for Metro there. At home, nobody answers.',
        miss: 'That line is fine and didn’t change. Ask where each build finds its JavaScript.',
        missAt: {
          '#if DEBUG': 'This is your own build, and it didn’t change. Which build is new?',
          '.jsBundleURL(': 'This is still only for your own Debug build. Look at the new lines.',
          'withModuleName': 'The name didn’t change, so it still matches. Look at the function below.',
          'Bundle.main.url': 'This is right for people without your Mac. But does the testers’ build still get here?',
        },
      },
      questions: [
        {
          ask: 'A tester installs the Staging build at home and opens it. What do they see?',
          right: 1,
          options: [
            ['The app, a bit slower than normal', 'There is no slow way to reach that Mac from their home. The JavaScript never arrives.'],
            ['No app. It can’t get its JavaScript', 'It looks for a Mac that isn’t there. The developer doesn’t notice, because their phone is in the same Wi-Fi as their Mac.'],
            ['The app, with an old version of the screens', 'There is an older copy, packed inside the app. But this code never asks for it.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 2,
          options: [
            ['Ask testers to install Metro', 'Testers have phones, not your project. An app must work by itself.'],
            ['Use the address of a faster Mac', 'It is still a Mac that the testers can’t reach. The app must bring its own JavaScript.'],
            ['Delete the two new lines', 'Then Staging goes to `#else` and uses the packed file. Only your own build uses Metro.'],
          ],
        },
      ],
      takeaway: 'when a PR touches `bundleURL`, ask: **“does this build work on a phone that has never met my Mac?”**',
    },
  ],
  recap: {
    points: [
      'Is there an `.xcworkspace`? Open that one. If not, open the `.xcodeproj`.',
      '`SceneDelegate.swift` makes the window and starts React Native in new apps. Older apps do it in `AppDelegate.swift`.',
      'The name in `withModuleName` must be exactly the name that `index.js` registers.',
      'Debug gets its JavaScript from Metro. Release uses `main.jsbundle`, packed inside the app.',
    ],
    explain: {
      ask: 'A teammate says: “I changed the text, but the app on my phone still shows the old one. Metro is running!” What do you ask?',
      answer:
        'I would ask which kind of build is on the phone. A Debug build gets its JavaScript from Metro, so a saved change shows up right away. A Release build has the JavaScript packed inside the app, in a file called main.jsbundle. It never talks to Metro. If it is a Release build, you need to build and install it again to see the new text.',
    },
    sources: [
      { title: 'React Native 0.88: SceneDelegate support', url: 'https://reactnative.dev/blog/2026/10/19/react-native-0.88' },
      { title: 'React Native docs: Publishing to the App Store', url: 'https://reactnative.dev/docs/publishing-to-app-store' },
      { title: 'React Native app template', url: 'https://github.com/react-native-community/template' },
      { title: 'Apple: Configuring a new target', url: 'https://developer.apple.com/documentation/xcode/configuring-a-new-target-in-your-project' },
      { title: 'CocoaPods guides: Using CocoaPods', url: 'https://guides.cocoapods.org/using/using-cocoapods.html' },
    ],
    versions: 'This is the React Native 0.89 template. Apps built with the iOS 27 SDK (Xcode 27) must use scenes. Many older apps still start React Native in `AppDelegate.swift`, and a few still in `AppDelegate.mm`.',
  },
};
