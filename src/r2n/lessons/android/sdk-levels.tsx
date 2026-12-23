import { useState, type ReactNode } from 'react';
import { Badge, Choice, cn, Item, Log, Panel, Phone } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- watch ---------- */

function Promise3({ title, to, children }: { title: string; to: string; children: ReactNode }) {
  return (
    <Panel title={title} right={<Badge>{to}</Badge>} className="h-full">
      {children}
    </Panel>
  );
}
/** The top of a phone. With the new rules, the app draws behind the clock. */
function TopOfPhone({ edge }: { edge: boolean }) {
  return (
    <div role="img" aria-label={edge ? 'The title sits behind the clock' : 'The title sits below the clock'} className="overflow-hidden rounded-t-3xl border border-b-0 text-sm">
      <div className={cn('flex h-7 items-center justify-between px-4 text-xs', edge ? 'bg-info-bg text-info' : 'bg-muted text-soft')}>
        <span className="relative">
          9:41
          {edge && <span className="absolute top-[3px] left-1 font-semibold whitespace-nowrap">My recipes</span>}
        </span>
        <span aria-hidden className="size-2.5 rounded-full bg-current" />
      </div>
      <div className="flex h-9 items-center bg-info-bg px-4 font-semibold text-info">{edge ? '' : 'My recipes'}</div>
      <div className="grid gap-1.5 bg-card p-3">
        <div className="h-3 w-3/4 rounded bg-muted" />
        <div className="h-3 w-1/2 rounded bg-muted" />
      </div>
    </div>
  );
}
function Watch({ done }: WatchProps) {
  const [min, setMin] = useState<'24' | '29'>('24');
  const [target, setTarget] = useState<'34' | '36'>('34');
  const [compile, setCompile] = useState<'36' | '37'>('36');
  const [moved, setMoved] = useState<string[]>([]);
  const move = (name: string, change: () => void) => {
    change();
    const all = [...new Set([...moved, name])];
    setMoved(all);
    if (all.length === 3) done();
  };
  return (
    <div className="grid min-w-0 gap-4 sm:grid-cols-3">
      <Promise3 title="minSdk" to="to old phones">
        <Choice label="minSdk" hideLabel options={['24', '29']} value={min} onChange={(next) => move('min', () => setMin(next))} />
        <p className="text-sm leading-snug text-soft">Grandma’s phone has Android 8.1. That is API 27.</p>
        <Item title={min === '24' ? 'Install' : 'Not available'} sub={min === '24' ? '27 is enough' : '27 is too low'} tone={min === '24' ? 'good' : 'bad'} />
      </Promise3>
      <Promise3 title="targetSdk" to="to new phones">
        <Choice label="targetSdk" hideLabel options={['34', '36']} value={target} onChange={(next) => move('target', () => setTarget(next))} />
        <TopOfPhone edge={target === '36'} />
        <p className="min-h-10 text-sm leading-snug text-soft">{target === '36' ? 'New rules: the app draws behind the clock. Your code must leave room.' : 'Old rules: Android keeps the top free for you.'}</p>
        <Item title="Google Play" sub={target === '36' ? 'Update accepted' : 'Update refused, too old'} tone={target === '36' ? 'good' : 'bad'} />
      </Promise3>
      <Promise3 title="compileSdk" to="to your computer">
        <Choice label="compileSdk" hideLabel options={['36', '37']} value={compile} onChange={(next) => move('compile', () => setCompile(next))} />
        <p className="text-sm leading-snug text-soft">Your Kotlin code uses a function that is new in API 37.</p>
        <Log
          label="Build"
          height={72}
          lines={compile === '37' ? [{ text: 'BUILD SUCCESSFUL', tone: 'good' }, 'Phones notice nothing.'] : [{ text: 'e: Unresolved reference', tone: 'bad' }, 'API 36 doesn’t know that name.']}
        />
      </Promise3>
    </div>
  );
}

/* ---------- write ---------- */

const support = `
import * as RealRN from 'react-native';
const testPhone = { os: 'android', version: 37 };
defineModule('react-native', {
  ...RealRN,
  Platform: {
    get OS() { return testPhone.os; },
    get Version() { return testPhone.version; },
    select: (options) => options[testPhone.os] ?? options.native ?? options.default,
  },
});`;

export const lesson: Lesson = {
  id: 'sdk-levels',
  goal: 'say what `minSdk`, `targetSdk`, `compileSdk`, `versionCode` and `versionName` do, and change the right one.',
  words: [
    ['API level', 'A whole number for each Android version. Android 17 is 37, Android 16 is 36, Android 7 is 24.'],
    ['minSdk', 'The oldest Android version that can install your app.'],
    ['targetSdk', 'The newest Android version whose rules you have tested. Android treats your app by those rules.'],
    ['compileSdk', 'The Android version your code is built against. It decides which Android functions your code can name.'],
    ['versionCode', 'A whole number for computers. Every upload to Google Play needs a bigger one.'],
    ['versionName', 'The version that people read, like 2.8.0.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Three numbers, three promises',
      intro: 'They look alike, but each one talks to somebody else. Change **every number** once, and see who notices.',
      View: Watch,
      takeaway: '**minSdk** decides who can install. **targetSdk** decides which rules Android uses for your app. **compileSdk** decides what your code can name while building. Users never notice that last one.',
      simulated: 'This is a model. The drawing shows one of the new rules: since Android 15, apps that target 35 or higher draw from edge to edge.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A user wants to install version 41 of a recipe app. Follow what their phone checks. In a React Native project, three of these numbers sit in `android/build.gradle`. Here we write them all in one place.',
      file: 'android/app/build.gradle',
      lang: 'gradle',
      code: `
android {
  namespace "com.recipebox"
  compileSdk 37

  defaultConfig {
    applicationId "com.recipebox"

    minSdkVersion 24
    targetSdkVersion 36

    versionCode 41
    versionName "2.8.0"
  }
}`,
      controls: {
        phone: choice('The phone has', ['Android 6 (API 23)', 'Android 8 (API 26)', 'Android 17 (API 37)'], 'Android 17 (API 37)'),
        old: choice('Already installed', ['Nothing', 'versionCode 40', 'versionCode 42']),
      },
      frames: ({ phone, old }) => {
        const api = Number(/API (\d+)/.exec(phone)![1]);
        const before = Number(/\d+/.exec(old)?.[0] ?? 0);
        const start = [
          { at: 'compileSdk 37', say: 'This was used on your computer, when you built the app. It let your code name every function up to API 37. The phone doesn’t care about it.', vars: { phone: `API ${api}`, result: 'checking' } },
          { at: 'applicationId', say: before ? 'The phone looks for this id. It finds the app, so this is an **update**.' : 'The phone looks for this id. It isn’t there yet, so this is a **new app**.', vars: { phone: `API ${api}`, result: 'checking' } },
        ];
        if (api < 24) {
          return [...start, { at: 'minSdkVersion', say: `The phone has API ${api}. The app wants 24 or higher. The phone says no, and Google Play doesn’t offer this version to it. **It stops here.**`, vars: { phone: `API ${api}`, result: 'not compatible' } }];
        }
        const min = { at: 'minSdkVersion', say: `The phone has API ${api}. The app wants 24 or higher. Fine.`, vars: { phone: `API ${api}`, result: 'checking' } };
        if (before > 41) {
          return [...start, min, { at: 'versionCode', say: `The phone already has ${before}, and this app says 41. Going back isn’t allowed, because the old app may not understand the new data. **It stops here.**`, vars: { phone: `API ${api}`, installed: `${before}`, result: 'refused' } }];
        }
        return [
          ...start,
          min,
          { at: 'versionCode', say: before ? `The phone has ${before}. 41 is bigger, so the update goes in and the user’s data stays.` : 'There is no older version to compare with. The phone saves 41 for next time.', vars: { phone: `API ${api}`, result: 'installed' } },
          {
            at: 'targetSdkVersion',
            say: api > 36 ? 'The app starts. The phone is newer than our target. Rules that are new for apps that target 37 stay **off** for us, until we raise this number.' : `The app starts. The phone is older than our target. It can’t use rules from the future, so it follows its own, from API ${api}.`,
            vars: { phone: `API ${api}`, result: 'running' },
          },
          { at: 'versionName', say: 'The user opens the app’s info page and reads “2.8.0”. Android never compares this text. It is only for people.', vars: { phone: `API ${api}`, result: 'running' } },
        ];
      },
      View: ({ frame, isLast }) => {
        const result = frame.vars?.result;
        const bad = result === 'refused' || result === 'not compatible';
        return (
          <Phone os="android" label="The user’s phone" height={150}>
            <Item
              title="Recipe Box"
              sub={bad ? (result === 'refused' ? 'App not installed' : 'Not made for this phone') : isLast ? 'Version 2.8.0' : result === 'checking' ? 'Checking…' : 'Installed'}
              tone={bad ? 'bad' : result === 'checking' ? undefined : 'good'}
            />
          </Phone>
        );
      },
      more: {
        title: 'New functions on old phones',
        body: 'With `minSdk 24` and `compileSdk 37`, your code can name functions that old phones don’t have. The build is happy, and the old phone crashes. So ask for the version first. In Kotlin: `if (Build.VERSION.SDK_INT >= 31)`. In JavaScript it looks like this. On iOS, `Platform.Version` is a text like `27.3`, so always check `Platform.OS` too.',
        lang: 'js',
        code: `import { Platform } from 'react-native';

const canDoIt =
  Platform.OS === 'android' && Platform.Version >= 31;`,
      },
      simulated: 'A model of the checks a phone makes. Real phones check more, like the signature. That is the next lesson.',
    }),
    {
      kind: 'guess',
      title: 'Which number is it?',
      questions: [
        {
          ask: 'It is December 2026. You fix one typo and upload an update with `targetSdk 35`. What does Google Play do?',
          right: 1,
          options: [
            ['It takes it, because only a typo changed', 'The rule looks at the number, not at the size of the change.'],
            ['It refuses it. Updates must target 36 or higher', 'This is the rule since August 31, 2026. Raise the number, and test the app with the new rules first.'],
            ['It takes it, but hides the app on Android 17', 'That happens to old apps that nobody updates, when they target 34 or lower. An update must follow the stricter rule.'],
          ],
        },
        {
          ask: '`minSdk` is 24. Your Kotlin code calls a function that was added in API 31, without an `if`. The build passes. Who has a problem?',
          right: 2,
          options: [
            ['Nobody, the build would have failed', 'The build knows all functions up to `compileSdk`. Android Studio shows a warning, but it is easy to miss.'],
            ['People with Android 17', 'Their phone has the function. It is older phones that don’t.'],
            ['People with Android 11 and older. The app crashes there', 'Their phone doesn’t know the function. Check `Build.VERSION.SDK_INT` before you call it.'],
          ],
        },
        {
          ask: 'Version 52 is out, and it is broken. You want everybody to have the old code again. What do you upload?',
          right: 0,
          options: [
            ['The old code, with `versionCode 53`', 'For Android only the number counts. A bigger number is an update, even if the code inside is older.'],
            ['The file of version 51 again', 'Google Play never takes the same number twice. And phones with 52 don’t go back.'],
            ['The old code with `versionCode 52` and a new `versionName`', '52 is already used. The name is only text for people.'],
          ],
        },
        {
          ask: 'You raise `compileSdk` from 36 to 37 and change nothing else. What do users see?',
          right: 1,
          options: [
            ['The new look of Android 17', 'New rules come with `targetSdk`. That number is the same as before.'],
            ['Nothing new', 'It only changes what your code can name on your computer. That is why it is the safest one to raise.'],
            ['People with old phones can’t install any more', 'That is decided by `minSdk`.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'It is December 2026, and a bus app gets an update. Build with API **37**. The oldest phones have Android 8, that is API **26**. Target the **lowest number Google Play accepts today**. The last upload had versionCode **118**.',
      file: 'android/app/build.gradle',
      lang: 'gradle',
      code: `
android {
  compileSdk [[compile]]

  defaultConfig {
    applicationId "com.busboard"
    [[min]] 26
    targetSdkVersion [[target]]
    versionCode [[code]]
    versionName "3.1.0"
  }
}`,
      gaps: {
        compile: { answer: '37', hint: 'The task says it: build with API 37.' },
        min: {
          answer: 'minSdkVersion',
          alts: ['minSdk', 'minSdk =', 'minSdkVersion ='],
          hint: 'The oldest phone that can install the app. In this file the names end with `Version`.',
          say: (v) => (/^max/i.test(v) ? 'That would keep **new** phones out.' : v.toLowerCase() === 'minsdkversion' ? 'Right word. Check the capital letters: `minSdkVersion`.' : undefined),
        },
        target: {
          answer: '36',
          hint: 'The rule changed on August 31, 2026. It was 35 before.',
          say: (v) => (v === '35' ? 'That was enough until August 2026. Now it is one more.' : v === '37' ? 'Google Play takes 37 too. But the task wants the lowest number it accepts.' : v === '26' ? 'That is the oldest phone. The target is about the newest rules you tested.' : undefined),
        },
        code: {
          answer: '119',
          hint: 'The next whole number after the last upload.',
          say: (v) => (v === '118' ? 'Google Play already has 118. It wants a bigger number.' : Number(v) > 119 ? 'Google Play would take it. But keep it simple: use the next one.' : v.includes('.') ? 'Only a whole number, no dots. The dots belong in `versionName`.' : undefined),
        },
      },
      wrong: { compile: '37', min: 'maxSdkVersion', target: '35', code: '118' },
      View: ({ right, values }) => (
        <Panel title="Google Play, new release">
          <Item title="Build" sub={right.compile ? 'Made with API 37' : 'No file yet'} tone={right.compile ? 'good' : undefined} />
          <Item title="Phones" sub={right.min ? 'Android 8 and newer' : 'Which phones?'} tone={right.min ? 'good' : 'warn'} />
          <Item title="Target" sub={Number(values.target) >= 36 ? 'New enough' : 'Must be 36 or higher'} tone={Number(values.target) >= 36 ? 'good' : 'bad'} />
          <Item title="Version number" sub={Number(values.code) > 118 ? `${values.code.trim()} comes after 118` : 'Must be bigger than 118'} tone={Number(values.code) > 118 ? 'good' : 'bad'} />
        </Panel>
      ),
      passed: 'Right. Built with the newest, tested with the rules of 36, open for phones back to Android 8.',
      simulated: 'We compare your words and numbers. This is not the real Play Console.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Android 12 (API **31**) can take colors from the user’s wallpaper. Finish `ThemeSettings`. Always show `Dark mode`. Show `Match my wallpaper` only on **Android with API 31 or higher**. iPhones never show it, whatever version they have. Read `Platform` **inside** the component, because our checks change the phone.',
      file: 'ThemeSettings.jsx',
      starter: `import { Platform, Text, View } from 'react-native';

export default function ThemeSettings() {
  // can this phone do it?

  return (
    <View style={{ padding: 20, paddingTop: 70, gap: 16 }}>
      <Text style={{ fontSize: 18 }}>Dark mode</Text>
      <Text style={{ fontSize: 18 }}>Match my wallpaper</Text>
    </View>
  );
}
`,
      answer: `import { Platform, Text, View } from 'react-native';

export default function ThemeSettings() {
  const canMatch =
    Platform.OS === 'android' && Platform.Version >= 31;

  return (
    <View style={{ padding: 20, paddingTop: 70, gap: 16 }}>
      <Text style={{ fontSize: 18 }}>Dark mode</Text>
      {canMatch && (
        <Text style={{ fontSize: 18 }}>Match my wallpaper</Text>
      )}
    </View>
  );
}
`,
      alts: [
        `import * as RN from 'react-native';
const hasWallpaperColors = () => RN.Platform.select({ android: RN.Platform.Version > 30, default: false });
function ThemeSettings() {
  const rows = ['Dark mode'];
  if (hasWallpaperColors()) rows.push('Match my wallpaper');
  return <RN.View>{rows.map((row) => <RN.Text key={row}>{row}</RN.Text>)}</RN.View>;
}
export default ThemeSettings;`,
      ],
      wrong: [
        `import { Platform, Text, View } from 'react-native';
export default function ThemeSettings() {
  return <View><Text>Dark mode</Text>{Platform.OS === 'android' && <Text>Match my wallpaper</Text>}</View>;
}`,
        `import { Platform, Text, View } from 'react-native';
export default function ThemeSettings() {
  return <View><Text>Dark mode</Text>{Platform.Version >= 31 && <Text>Match my wallpaper</Text>}</View>;
}`,
        `import { Platform, Text, View } from 'react-native';
export default function ThemeSettings() {
  return <View><Text>Dark mode</Text>{Platform.OS === 'android' && Platform.Version > 31 && <Text>Match my wallpaper</Text>}</View>;
}`,
      ],
      hints: [
        'You need two answers from `Platform`: which system (`Platform.OS`), and which version (`Platform.Version`).',
        'On Android, `Platform.Version` is the API level, a number. “31 or higher” is `>= 31`.',
        'Put both together: `const canMatch = Platform.OS === \'android\' && Platform.Version >= 31;`',
        'In the JSX, write `{canMatch && (<Text>Match my wallpaper</Text>)}`.',
      ],
      run: {
        env: 'rn',
        support,
        preview: `
import * as RN from 'react-native';
const phones = [
  ['Android 17', 'android', 37],
  ['Android 11', 'android', 30],
  ['iPhone', 'ios', '27.3'],
];
function Preview() {
  const [at, setAt] = React.useState(0);
  testPhone.os = phones[at][1];
  testPhone.version = phones[at][2];
  return (
    <RN.View style={{ flex: 1 }}>
      <RN.View style={{ flex: 1 }}><ThemeSettings key={at} /></RN.View>
      <RN.View style={{ padding: 14, paddingBottom: 26, gap: 8 }}>
        {phones.map(([name], i) => (
          <RN.Pressable key={name} onPress={() => setAt(i)} style={{ backgroundColor: i === at ? '#1d3f8f' : '#e8eefc', borderRadius: 12, padding: 12 }}>
            <RN.Text style={{ textAlign: 'center', color: i === at ? '#ffffff' : '#1d3f8f' }}>{name}</RN.Text>
          </RN.Pressable>
        ))}
      </RN.View>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'A new Android phone shows both rows',
            run: async (t) => {
              await t.render('default');
              const text = await t.text();
              t.expect(text.includes('Dark mode'), 'The row “Dark mode” is missing. Every phone shows it.');
              t.expect(text.includes('Match my wallpaper'), 'This phone has Android 17 (API 37), but “Match my wallpaper” is missing.');
            },
          },
          {
            name: 'API 31 is enough, API 30 is not',
            run: async (t) => {
              await t.eval('(testPhone.version = 31)');
              await t.render('default');
              t.expect((await t.text()).includes('Match my wallpaper'), 'A phone with exactly API 31 can do it, but the row is missing. “31 or higher” includes 31.');
              await t.unmount();
              await t.eval('(testPhone.version = 30)');
              await t.render('default');
              const text = await t.text();
              t.expect(!text.includes('Match my wallpaper'), 'This phone has Android 11 (API 30). It can’t do this, but it shows “Match my wallpaper”.');
              t.expect(text.includes('Dark mode'), 'On Android 11 the row “Dark mode” is gone. Every phone shows it.');
            },
          },
          {
            name: 'iPhones never show it',
            run: async (t) => {
              await t.eval("(testPhone.os = 'ios', testPhone.version = '33.0')");
              await t.render('default');
              const text = await t.text();
              t.expect(!text.includes('Match my wallpaper'), 'An iPhone with a future iOS 33 shows the row. The number alone isn’t enough. Check `Platform.OS` too.');
              t.expect(text.includes('Dark mode'), 'On an iPhone the row “Dark mode” is gone. Every phone shows it.');
            },
          },
        ],
      },
      passed: 'Good. Old phones keep a working screen, and new phones get the extra. Nobody is locked out.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Get ready for the Google Play API 36 rule',
        body: 'Google Play now asks for **API 36**. I raised our SDK numbers to match, and the new release got the next version number. Tested on my phone with Android 17.',
      },
      file: 'android/build.gradle',
      lang: 'gradle',
      diff: `
  buildscript {
    ext {
      buildToolsVersion = "37.0.0"
-     minSdkVersion = 24
+     minSdkVersion = 36
      compileSdkVersion = 37
-     targetSdkVersion = 35
+     targetSdkVersion = 36
      ndkVersion = "28.2.13676358"
      kotlinVersion = "2.3.21"
    }
  }`,
      bug: {
        line: 'minSdkVersion = 36',
        why: 'Google Play’s rule is about the **target**. `minSdk 36` says: only Android 16 and newer may install this app. Most of your users just lost their updates.',
        miss: 'That line is fine. Which number decides **who can install** the app?',
        missAt: {
          'targetSdkVersion = 36': 'This is exactly what Google Play asks for. The app still needs a test with the new rules.',
          'compileSdkVersion = 37': 'It is higher than the target, and that is fine. Users don’t notice it.',
          'minSdkVersion = 24': 'That is the old line, and it was good. What happened to it?',
        },
      },
      questions: [
        {
          ask: 'A user has the app on Android 13 (API 33). What happens after this release?',
          right: 0,
          options: [
            ['They keep the old version and get no more updates', 'The app doesn’t vanish. It gets old. Your next bug fix will never reach them.'],
            ['The app disappears from their phone', 'Google Play doesn’t remove installed apps for this. It only stops offering new versions.'],
            ['They get the update, but it crashes', 'Google Play sees that the phone is too old, and doesn’t offer the update at all.'],
          ],
        },
        {
          ask: 'Why did the agent’s test look fine?',
          right: 2,
          options: [
            ['A debug build ignores `minSdk`', 'It counts for every build. An old phone refuses the debug build too.'],
            ['`minSdk` only works in Google Play', 'The phone itself checks it at every install.'],
            ['The test phone has API 37, so 36 is no problem there', 'A new phone can’t show this bug. Test on the oldest version you promise.'],
          ],
        },
        {
          ask: 'What is the smallest good fix?',
          right: 1,
          options: [
            ['Set both numbers to 35', 'Then old phones are still out, and Google Play refuses the upload.'],
            ['Put `minSdkVersion` back to 24, keep `targetSdkVersion = 36`', 'Old phones stay in, and Google Play is happy.'],
            ['Lower `compileSdkVersion` to 24', 'Then your code and your libraries can’t find newer functions, and the build fails.'],
          ],
        },
      ],
      takeaway: 'when `minSdk` goes up, ask: **“how many of our users have an older phone?”** The Play Console can tell you.',
    },
  ],
  recap: {
    points: [
      '`minSdk`: who can install. Raise it only when you mean to leave old phones behind.',
      '`targetSdk`: whose rules you follow. Raise it every year, and test the app each time.',
      '`compileSdk`: what your code can name. It must be at least as high as the target.',
      '`versionCode` must grow with every upload. `versionName` is only for people.',
      'New function, old phone? Ask for the version first.',
    ],
    explain: {
      ask: 'A manager asks: “Google wants API 36. Does that mean people with old phones can’t use our app?”',
      answer: 'No. That rule is about the target: we promise that the app follows the rules of Android 16. Who can install it is another number, the minimum, and we leave it at Android 7. So old phones stay. We need some time to test, because the new rules can change how the app looks on new phones.',
    },
    sources: [
      { title: 'Google Play: Target API level requirement', url: 'https://developer.android.com/google/play/requirements/target-sdk' },
      { title: 'Android docs: uses-sdk', url: 'https://developer.android.com/guide/topics/manifest/uses-sdk-element' },
      { title: 'Android docs: Version your app', url: 'https://developer.android.com/studio/publish/versioning' },
      { title: 'Android 15: Behavior changes for apps that target it', url: 'https://developer.android.com/about/versions/15/behavior-changes-15' },
      { title: 'Android docs: Dynamic colors', url: 'https://developer.android.com/develop/ui/views/theming/dynamic-colors' },
    ],
    versions: 'Checked in December 2026. Since August 31, 2026, new apps and updates must target API 36. Apps that nobody updates must target 35 to stay visible for new users with newer phones. The React Native 0.89 template uses min 24, target 37 and compile 37.',
  },
};
