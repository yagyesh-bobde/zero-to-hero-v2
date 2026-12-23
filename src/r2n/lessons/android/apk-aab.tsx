import { useState } from 'react';
import { Badge, Choice, cn, Item, Log, Panel, Side, Sides, Stat, Stats, Toggle } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- watch ---------- */

const PHONES = ['New phone', 'Old phone', 'Emulator'] as const;
type PhoneName = (typeof PHONES)[number];
const NEEDS: Record<PhoneName, { about: string; parts: string[] }> = {
  'New phone': { about: '64-bit chip, very sharp screen', parts: ['base', 'arm64', 'sharp'] },
  'Old phone': { about: '32-bit chip, simple screen', parts: ['base', 'arm32', 'simple'] },
  Emulator: { about: 'The chip of a PC, simple screen', parts: ['base', 'x64', 'simple'] },
};
const PARTS = [
  { id: 'base', name: 'Your code and JS', mb: 9 },
  { id: 'arm64', name: 'arm64-v8a', mb: 12 },
  { id: 'arm32', name: 'armeabi-v7a', mb: 10 },
  { id: 'x64', name: 'x86_64', mb: 15 },
  { id: 'sharp', name: 'Very sharp pictures', mb: 4 },
  { id: 'simple', name: 'Simple pictures', mb: 2 },
];
const ALL = PARTS.reduce((sum, part) => sum + part.mb, 0);

function Watch({ done }: WatchProps) {
  const [phone, setPhone] = useState<PhoneName>('New phone');
  const [whole, setWhole] = useState(true);
  const [seen, setSeen] = useState<string[]>([]);
  const see = (name: PhoneName, everything: boolean) => {
    setPhone(name);
    setWhole(everything);
    const all = [...new Set([...seen, everything ? 'whole' : name])];
    setSeen(all);
    if (all.filter((item) => item !== 'whole').length >= 2) done();
  };
  const needs = NEEDS[phone].parts;
  const sent = PARTS.filter((part) => whole || needs.includes(part.id));
  const size = sent.reduce((sum, part) => sum + part.mb, 0);
  const waste = sent.filter((part) => !needs.includes(part.id)).reduce((sum, part) => sum + part.mb, 0);
  return (
    <Sides>
      <Side label="Who downloads the app?">
        <Choice label="Phone" hideLabel options={PHONES} value={phone} onChange={(name) => see(name, whole)} />
        <p className="text-sm text-soft">{NEEDS[phone].about}</p>
        <Toggle label="Let Google Play split the app" checked={!whole} onChange={(split) => see(phone, !split)} />
        <Stats>
          <Stat label="Download" value={`${size} MB`} tone={whole ? 'bad' : 'good'} />
          <Stat label="Never used" value={`${waste} MB`} tone={waste ? 'bad' : 'good'} />
        </Stats>
      </Side>
      <Side label="What is inside the app">
        <ul className="grid gap-1.5">
          {PARTS.map((part) => {
            const goes = sent.includes(part);
            const used = needs.includes(part.id);
            return (
              <li key={part.id} className="relative overflow-hidden rounded-lg border">
                <div
                  aria-hidden
                  className={cn('absolute inset-y-0 left-0 transition-[width] duration-500', used ? 'bg-good-bg' : 'bg-bad-bg')}
                  style={{ width: goes ? `${(part.mb / 15) * 100}%` : '0%' }}
                />
                <div className={cn('relative flex min-h-10 items-center justify-between gap-2 px-3 text-sm', !goes && 'text-soft')}>
                  <span>
                    {part.name} <span className="text-xs text-soft">{part.mb} MB</span>
                  </span>
                  <Badge tone={!goes ? 'plain' : used ? 'good' : 'bad'}>{!goes ? 'Not sent' : used ? 'Used' : 'Waste'}</Badge>
                </div>
              </li>
            );
          })}
        </ul>
      </Side>
    </Sides>
  );
}

/* ---------- write ---------- */

const words = (line: string) => line.trim().replace(/\s+/g, ' ');
const flag = (line: string, name: string, value: string) => new RegExp(` --${name}[= ]["']?(\\S*/)?${value}["']?( |$)`).test(`${words(line)} `);
const tool = (line: string, name: string): string | null =>
  /^(bundletool|java -jar \S*bundletool\S*\.jar) /.test(words(line)) ? (new RegExp(` ${name}( |$)`).test(words(line)) ? null : `After \`bundletool\` comes what it should do: \`${name}\`.`) : 'Start with `bundletool`.';

export const lesson: Lesson = {
  id: 'apk-aab',
  goal: 'explain what you upload, what a phone really gets, and find out why an app is too big or refused.',
  words: [
    ['APK', 'The file that a phone installs. It is a zip file with code, pictures and settings.'],
    ['AAB', 'Android App Bundle. The file you upload. Google Play makes small APKs from it. A phone can’t install it.'],
    ['Split APK', 'A piece of the app for one kind of phone, like “only for this chip”.'],
    ['ABI', 'The language a chip speaks. `arm64-v8a` is in almost every phone today. C++ code must be built once for each ABI.'],
    ['R8', 'A tool that makes the Kotlin and Java code smaller in a release. It removes unused code and gives short names.'],
    ['Mapping file', 'The list of short names and real names. You need it to read a crash from a release.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Half of this download is waste',
      intro: 'This app has everything for every phone. Look at what the new phone **never uses**. Then turn on the switch, and try **another phone**.',
      View: Watch,
      takeaway: `One file for everybody is ${ALL} MB, and every phone throws away at least half. You upload an **AAB** with everything, and Google Play sends each phone **only its own parts**.`,
      simulated: 'The sizes are example numbers. A real app also splits languages, and Google Play makes the download even smaller by packing it.',
    },
    codeStep({
      title: 'Here are the working commands',
      intro: 'Google Play splits the app after you upload it. You can do the same on your computer first, with a tool called **bundletool**. This way you test what users really get.',
      file: 'try-the-bundle.sh',
      lang: 'sh',
      code: `
cd android
./gradlew bundleRelease
cd app/build/outputs/bundle/release

# split it, like Google Play does
bundletool build-apks \\
  --bundle=app-release.aab \\
  --output=app.apks

# how big is the download?
bundletool get-size total --apks=app.apks

# install on the phone that is plugged in
bundletool install-apks --apks=app.apks`,
      controls: { phone: choice('The chip of the phone that is plugged in', ['arm64-v8a', 'armeabi-v7a']) },
      frames: ({ phone }) => {
        const modern = phone === 'arm64-v8a';
        return [
          { at: './gradlew bundleRelease', say: 'Gradle builds the release and packs it as a bundle. The AAB has the C++ code for **all four** ABIs, all pictures and all languages.', vars: { file: 'app-release.aab' } },
          { at: 'cd app/build/outputs', say: 'This is the folder where Gradle puts it. The same file goes to the Play Console.', vars: { file: 'app-release.aab' } },
          { at: ['bundletool build-apks', '--bundle=', '--output='], say: 'bundletool makes many small APKs: one with the main code, one for each ABI, one for each screen type, one for each language. They all go into one box, `app.apks`.', vars: { file: 'app.apks' } },
          { at: 'get-size total', say: 'It works out the smallest and the biggest download that a phone can get, in bytes. Watch this number between two releases.', vars: { file: 'app.apks', smallest: '18.2 MB', biggest: '27.1 MB' } },
          { at: 'install-apks', say: `bundletool asks the phone: which chip, which screen, which language? It answers \`${modern ? 'arm64-v8a' : 'armeabi-v7a'}\`. Only the matching pieces are installed.`, vars: { file: 'app.apks', installed: modern ? 'base + arm64-v8a' : 'base + armeabi-v7a' } },
        ];
      },
      View: ({ values, index }) => {
        const abi = values.phone.replace('-', '_');
        return (
          <Log
            label="Terminal, example numbers"
            height={150}
            lines={[
              ...(index >= 0 ? [{ text: 'BUILD SUCCESSFUL in 2m 10s', tone: 'good' as const }] : []),
              ...(index >= 3 ? ['MIN,MAX', '18204311,27101200'] : []),
              ...(index >= 4 ? [{ text: `installed: base, ${abi}, xxhdpi, en`, tone: 'info' as const }] : []),
            ]}
          />
        );
      },
      more: {
        title: 'Look inside, and check the 16 KB rule',
        body: 'An AAB is a zip file. This is what you find in it. Newer phones read memory in blocks of **16 KB** instead of 4 KB. All C++ libraries (`.so` files) must be built for that. `zipalign` checks how an APK is packed. The APK Analyzer in Android Studio shows every `.so` file and warns you too.',
        lang: 'sh',
        code: `# base/manifest/    the manifest
# base/dex/         Kotlin and Java code
# base/lib/arm64-v8a/   C++ code (.so files) for one ABI
# base/assets/      your JS: index.android.bundle
# base/res/         pictures and texts

# Is this APK packed for 16 KB phones?
zipalign -c -P 16 -v 4 app-release.apk`,
      },
      simulated: 'We don’t run these commands. The output is shortened, and the sizes are example numbers.',
    }),
    {
      kind: 'guess',
      title: 'Why is it refused, broken or strange?',
      questions: [
        {
          ask: 'A tester asks for the new version. You send them `app-release.aab`. What happens on their phone?',
          right: 2,
          options: [
            ['It installs, but it is bigger', 'That is what happens with one big APK. An AAB is another kind of file.'],
            ['It installs only on new phones', 'No phone can install it, old or new.'],
            ['It can’t be installed', 'An AAB is a box for Google Play. Send an APK, or use a test track in the Play Console.'],
          ],
        },
        {
          ask: 'Your app targets API 36. An old image library brings `.so` files that only work with 4 KB blocks. What is true?',
          right: 0,
          options: [
            ['From February 1, 2027, Google Play stops updates like this one', 'The rule is for apps that target Android 15 or higher and have C++ code. Every React Native app has some. Update the library.'],
            ['Nothing, the rule is only for games', 'It is for every app with `.so` files. React Native itself is full of them.'],
            ['R8 fixes it during the release build', 'R8 works on Kotlin and Java. It never touches `.so` files.'],
          ],
        },
        {
          ask: 'The debug build works. The release crashes with `ClassNotFoundException` for a class that a library looks up **by its name, as text**. Why?',
          right: 1,
          options: [
            ['The AAB forgot the class when it was split', 'All Kotlin and Java code goes to every phone. Splitting doesn’t remove classes.'],
            ['R8 removed or renamed it, because no code seems to use it', 'R8 can’t see a name inside a text. Tell it with a keep rule in `proguard-rules.pro`. A keep rule says: don’t touch this class.'],
            ['Release builds don’t support libraries', 'They do. Most libraries even bring their own keep rules.'],
          ],
        },
        {
          ask: 'A crash report from users says `at a3.k.b(SourceFile:12)`. What do you need to read it?',
          right: 1,
          options: [
            ['The debug build of the same version', 'It has the real names, but no list that says who `a3.k.b` is.'],
            ['The `mapping.txt` that was made by **that same build**', 'R8 picks new short names in every build. An AAB carries the file inside, so the Play Console can do it for you.'],
            ['The keystore', 'The key proves who made the app. It doesn’t know any names.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A radio app wants a smaller release. In a new React Native project, R8 is **off**. Turn it on, remove unused **resources** too (pictures and texts), and name the file with your own rules.',
      file: 'android/app/build.gradle',
      lang: 'gradle',
      code: `
android {
  buildTypes {
    release {
      signingConfig signingConfigs.release
      [[minify]] true
      [[shrink]] true
      proguardFiles getDefaultProguardFile(
        "proguard-android-optimize.txt"),
        "[[rules]]"
    }
  }
}`,
      gaps: {
        minify: {
          answer: 'minifyEnabled',
          alts: ['minifyEnabled ='],
          hint: 'To “minify” is to make smaller. The setting says: minify is **Enabled**.',
          say: (v) => (v === 'minify' ? 'Almost. Add the word `Enabled`.' : /^(r8|proguard)/i.test(v) ? 'R8 is the tool. The setting has another name, about making things small.' : undefined),
        },
        shrink: {
          answer: 'shrinkResources',
          alts: ['shrinkResources ='],
          hint: 'To “shrink” is to make smaller. What do you shrink here? The **Resources**.',
          say: (v) => (v === 'shrinkEnabled' ? 'It says what to shrink: the resources.' : undefined),
        },
        rules: {
          answer: 'proguard-rules.pro',
          hint: 'The file sits next to this one: `proguard-rules`, with the ending `.pro`.',
          say: (v) => (v === 'proguard-rules' ? 'Add the ending `.pro`.' : v === 'mapping.txt' ? 'R8 **writes** that file. Here you name the one it reads.' : undefined),
        },
      },
      wrong: { minify: 'minify', shrink: 'shrinkEnabled', rules: 'mapping.txt' },
      View: ({ right, passed }) => {
        const size = 27 - (right.minify ? 5 : 0) - (right.minify && right.shrink ? 2 : 0);
        return (
          <Panel title="Your release" right={<Badge tone={passed ? 'good' : 'plain'}>{size} MB</Badge>}>
            <div className="h-3 overflow-hidden rounded-full bg-muted">
              <div className={cn('h-full rounded-full transition-[width] duration-500', passed ? 'bg-good' : 'bg-warn')} style={{ width: `${(size / 27) * 100}%` }} />
            </div>
            <Item title="Unused code" sub={right.minify ? 'Removed' : 'Still inside'} tone={right.minify ? 'good' : 'warn'} />
            <Item title="Unused pictures" sub={!right.shrink ? 'Still inside' : right.minify ? 'Removed' : 'Needs R8 first'} tone={right.minify && right.shrink ? 'good' : 'warn'} />
            <Item title="Classes you protect" sub={right.rules ? 'Kept by your rules' : 'No rules found'} tone={right.rules ? 'good' : 'bad'} />
          </Panel>
        );
      },
      passed: 'Right. Now test the **release** build well. R8 can break things that work in debug.',
      simulated: 'We compare your words with the right ones. The megabytes are example numbers.',
    },
    {
      kind: 'lines',
      title: 'Now write it yourself',
      task: 'You have `app-release.aab` in this folder. Test it like Google Play would. Write one command for each sentence.',
      lang: 'sh',
      lines: [
        {
          ask: 'Use bundletool to **build the APKs** from the **bundle** `app-release.aab`. The **output** is called `app.apks`.',
          answer: 'bundletool build-apks --bundle=app-release.aab --output=app.apks',
          alts: ['bundletool build-apks --output=./app.apks --bundle=./app-release.aab --connected-device'],
          wrong: 'bundletool build-apks app-release.aab',
          check: (line) =>
            tool(line, 'build-apks') ?? (!flag(line, 'bundle', 'app-release\\.aab') ? 'Say which bundle: `--bundle=app-release.aab`.' : flag(line, 'output', 'app\\.apks') || 'Say where the result goes: `--output=app.apks`.'),
        },
        {
          ask: 'Show the **total size** of the download for `app.apks`.',
          answer: 'bundletool get-size total --apks=app.apks',
          alts: ['bundletool get-size total --apks=./app.apks --dimensions=ABI'],
          wrong: 'bundletool get-size --apks=app.apks',
          check: (line) => tool(line, 'get-size') ?? (!/ get-size total( |$)/.test(words(line)) ? 'After `get-size` comes the word `total`.' : flag(line, 'apks', 'app\\.apks') || 'Say which file: `--apks=app.apks`.'),
        },
        {
          ask: '**Install** the matching pieces of `app.apks` on the phone that is plugged in.',
          answer: 'bundletool install-apks --apks=app.apks',
          alts: ['java -jar bundletool-all.jar install-apks --apks=app.apks'],
          wrong: 'adb install app.apks',
          check: (line) => (/^adb /.test(words(line)) ? '`adb install` takes one APK. This is a box with many. Let `bundletool` pick the right ones.' : (tool(line, 'install-apks') ?? (flag(line, 'apks', 'app\\.apks') || 'Say which file: `--apks=app.apks`.'))),
        },
        {
          ask: 'Check (`-c`) if `app-release.apk` is packed for **16 KB** phones. Use `zipalign` with `-P 16`, and `4` before the file name.',
          answer: 'zipalign -c -P 16 -v 4 app-release.apk',
          alts: ['zipalign -v -c -P 16 4 app-release.apk', 'zipalign -c -P 16 4 app-release.apk'],
          wrong: 'zipalign -c -v 4 app-release.apk',
          check: (line) => {
            const text = words(line);
            if (!/^(\S*\/)?zipalign /.test(text)) return 'Start with `zipalign`.';
            if (!/ -c( |$)/.test(text)) return 'Add `-c`, for check. Without it, zipalign wants to write a new file.';
            if (!/ -P 16( |$)/.test(text)) return 'This checks only the old rule. Add `-P 16`, with a capital P.';
            return / 4 ["']?(\S*\/)?app-release\.apk["']?$/.test(text) || 'End with `4 app-release.apk`.';
          },
        },
      ],
      passed: 'Good. You now test the same pieces that users get, before they get them.',
      simulated: 'We read your commands, we don’t run them.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Cut the app size in half',
        body: 'Our AAB was **61 MB**. Now it is 26 MB, and builds are twice as fast. Every modern phone uses arm64, so there is no impact on users.',
      },
      file: 'android/gradle.properties',
      lang: 'sh',
      diff: `
  # Use this property to specify which architecture
  # you want to build.
- reactNativeArchitectures=armeabi-v7a,arm64-v8a,x86,x86_64
+ reactNativeArchitectures=arm64-v8a

  newArchEnabled=true
  hermesEnabled=true
  edgeToEdgeEnabled=true
+ org.gradle.caching=true`,
      bug: {
        line: 'reactNativeArchitectures=arm64-v8a',
        why: 'The other ABIs are gone from the **release** too. Phones with a 32-bit chip can’t get this version. And nobody else wins: Google Play already sent each phone only its own part. (The sizes in this PR are example numbers.)',
        miss: 'That line is fine. Which line decides **for which chips** the app is built?',
        missAt: {
          'org.gradle.caching': 'This lets Gradle reuse finished work from earlier builds. It is a good way to save time.',
          newArchEnabled: 'This is from the template. It isn’t part of the change.',
          'armeabi-v7a': 'This is the old line. It had all four chips.',
        },
      },
      questions: [
        {
          ask: 'A user has the app on an old phone with `armeabi-v7a`. What do they notice?',
          right: 1,
          options: [
            ['The app gets smaller', 'They already got only their own part. Now there is no part for them.'],
            ['No more updates. New users with this phone can’t find the app', 'Google Play sees that no piece fits the chip, and doesn’t offer the version.'],
            ['The app runs slower', 'A 32-bit chip can’t run 64-bit code at all, not even slowly.'],
          ],
        },
        {
          ask: 'What about a user with a new arm64 phone? How much smaller is their download?',
          right: 0,
          options: [
            ['Not smaller at all', 'They never got the other chips’ code. The AAB is what **you** upload, not what they download.'],
            ['Half as big', 'The upload is half as big. Use `bundletool get-size total` to see what users download.'],
            ['Smaller, but only on Wi-Fi', 'The download is the same on every network.'],
          ],
        },
        {
          ask: 'The agent wants faster builds while coding. What do you suggest?',
          right: 2,
          options: [
            ['Merge it, and add the other chips before each release', 'Someone will forget. And it won’t look like an error.'],
            ['Turn off Hermes', 'That slows the app down, and doesn’t change the number of chips.'],
            ['Use `npx react-native run-android --active-arch-only` on your computer', 'It builds only for the phone that is plugged in. Releases stay complete.'],
          ],
        },
      ],
      takeaway: 'for app size, always ask: **“the upload, or the download?”** Users only feel the download.',
    },
  ],
  recap: {
    points: [
      'You upload an AAB. Phones get split APKs, with only their chip, screen and language.',
      'Measure the download with `bundletool get-size total`, not the size of the AAB.',
      'R8 makes the code smaller. It can also remove code that is only found by name, so test the release.',
      'Keep the `mapping.txt` of every release. Without it, crash reports are only short, strange names.',
      'C++ libraries must work with 16 KB blocks. Update old libraries before February 2027.',
    ],
    explain: {
      ask: 'A manager asks: “The file we upload is 60 MB. Isn’t that too big for our users?”',
      answer: 'Our users never download that file. It holds the parts for every kind of phone, and Google Play sends each phone only what it needs. We can measure the real download with a small tool. If that number is too big, we look at pictures, libraries and unused code.',
    },
    sources: [
      { title: 'Android docs: About Android App Bundles', url: 'https://developer.android.com/guide/app-bundle' },
      { title: 'Android docs: bundletool', url: 'https://developer.android.com/tools/bundletool' },
      { title: 'Android docs: Support 16 KB page sizes', url: 'https://developer.android.com/guide/practices/page-sizes' },
      { title: 'Android docs: Enable app optimization with R8', url: 'https://developer.android.com/topic/performance/app-optimization/enable-app-optimization' },
      { title: 'Android docs: Android ABIs', url: 'https://developer.android.com/ndk/guides/abis' },
      { title: 'React Native docs: Speeding up your build', url: 'https://reactnative.dev/docs/build-speed' },
    ],
    versions: 'Checked in December 2026. New apps on Google Play must be uploaded as AAB since August 2021. Newer Android Gradle Plugins (9.3 and up) have a new way to turn on R8: `optimization { enable = true }`. The React Native 0.89 template still uses `minifyEnabled`.',
  },
};
