import { useState } from 'react';
import { Badge, Btn, DataTable, Flow, Item, Rich, Row, Side, Sides, useTimeouts, type Tone } from '../../kit';
import { parseXml, plistValue, type PlistValue } from '../../kit/text';
import { choice, codeStep, toggle, type Lesson, type WatchProps } from '../../types';

/* ---------- 1. watch ---------- */

type State = 'Processing' | 'Ready' | 'In beta review' | 'Testing' | 'Expired';
const TONE: Record<State, Tone> = { Processing: 'warn', Ready: 'info', 'In beta review': 'warn', Testing: 'good', Expired: 'bad' };

function Watch({ done }: WatchProps) {
  const [number, setNumber] = useState(41);
  const [build, setBuild] = useState<{ number: number; state: State } | null>(null);
  const [says, setSays] = useState('Build 41 is already there from last week. You fixed a bug, and now you want to send the app again.');
  const [bad, setBad] = useState(false);
  const { after, clear } = useTimeouts();
  const busy = build?.state === 'Processing' || build?.state === 'In beta review';

  const tell = (text: string, wrong = false) => {
    setSays(text);
    setBad(wrong);
  };
  const upload = () => {
    if (number === 41 || number === build?.number) {
      tell(`**Rejected.** Build ${number} was already used for version 2.1.0. Every upload needs a new number.`, true);
      return;
    }
    clear();
    setBuild({ number, state: 'Processing' });
    tell(`Build ${number} is uploaded. Apple is now **processing** it. Nobody can install it yet. In real life this takes minutes, sometimes longer.`);
    after(1100, () => {
      setBuild({ number, state: 'Ready' });
      tell(`Processing is done. **Sam** is in your team, so he can test right away. **Mia** is not. Give her the build too.`);
    });
  };
  const give = () => {
    if (!build) return;
    setBuild({ ...build, state: 'In beta review' });
    tell('Mia is an **external** tester. The first build of a version for people like her is checked by Apple. This is called beta review. In real life you wait longer, and Apple promises no time.');
    after(1100, () => {
      setBuild({ ...build, state: 'Testing' });
      tell('Apple said yes. Now Mia can install it too.');
      done();
    });
  };
  const wait = () => {
    if (!build) return;
    setBuild({ ...build, state: 'Expired' });
    tell('A TestFlight build works for **90 days**. Then it doesn’t open any more. Upload a new one before that.', true);
  };

  const sam = build && build.state !== 'Processing';
  const mia = build && (build.state === 'Testing' || build.state === 'Expired');
  const gone = build?.state === 'Expired';
  return (
    <Sides>
      <Side label="You">
        <Row>
          <Btn variant="primary" onClick={upload} disabled={busy}>
            Upload the app
          </Btn>
          <Btn onClick={() => setNumber(number + 1)} disabled={busy}>
            Raise the build number
          </Btn>
        </Row>
        <p className="text-sm">
          Version 2.1.0, build <b className="tabular-nums">{number}</b>
        </p>
        <div aria-live="polite" className={`min-h-28 rounded-xl border p-3 text-sm ${bad ? 'border-bad-line bg-bad-bg text-bad' : 'bg-muted/50'}`}>
          <Rich>{says}</Rich>
        </div>
        <Row>
          <Btn onClick={give} disabled={build?.state !== 'Ready'}>
            Give it to Mia
          </Btn>
          <Btn onClick={wait} disabled={build?.state !== 'Testing'}>
            Wait 90 days
          </Btn>
        </Row>
      </Side>
      <Side label="App Store Connect">
        <DataTable
          label="Builds of version 2.1.0"
          head={['Build', 'State']}
          rows={[
            ...(build ? [[String(build.number), <Badge key="b" tone={TONE[build.state]}>{build.state}</Badge>]] : []),
            ['41', <Badge key="a">Old, with the bug</Badge>],
          ]}
        />
        <Item title="Sam, works in your team" sub={gone ? 'The app doesn’t open' : sam ? `Can install build ${build.number}` : 'Still has build 41'} tone={gone ? 'bad' : sam ? 'good' : undefined} />
        <Item title="Mia, a customer who helps" sub={gone ? 'The app doesn’t open' : mia ? `Can install build ${build.number}` : 'Has nothing yet'} tone={gone ? 'bad' : mia ? 'good' : undefined} />
      </Side>
    </Sides>
  );
}

/* ---------- 5. write ---------- */

type Dict = { [key: string]: PlistValue };
const ENCRYPTION = 'ITSAppUsesNonExemptEncryption';
function readPlist(text: string): { ok: true; dict: Dict } | { ok: false; message: string } {
  const xml = parseXml(text);
  if (!xml.ok) return xml;
  const value = plistValue(xml.root);
  return typeof value === 'object' && !Array.isArray(value) ? { ok: true, dict: value } : { ok: false, message: 'Everything goes inside one `<dict>`.' };
}
const isBuild = (value: PlistValue | undefined): value is string => typeof value === 'string' && /^\d+(\.\d+){0,2}$/.test(value);
const higher = (build: string, than: number) => {
  const [first, ...rest] = build.split('.').map(Number);
  return first > than || (first === than && rest.some((part) => part > 0));
};
const show = (value: PlistValue | undefined) => (value === undefined ? 'missing' : String(value));
const LATER = 'We can check this once the file can be read.';

const NODES = [
  { id: 'archive', title: '.xcarchive', sub: 'the finished build' },
  { id: 'export', title: '.ipa', sub: 'one file to send' },
  { id: 'check', title: 'Checked', sub: 'Apple’s rules' },
  { id: 'apple', title: 'Uploaded', sub: 'processing starts' },
];

export const lesson: Lesson = {
  id: 'testflight',
  goal: 'bring a build from your Mac to your testers, and know what it is waiting for.',
  words: [
    ['TestFlight', 'Apple’s app for testing. People install your app there before it is in the App Store.'],
    ['App Store Connect', 'Apple’s website where you manage your app, its builds and its testers.'],
    ['Version', 'The number people see, like 2.1.0.'],
    ['Build number', 'Counts your uploads. Many builds can belong to one version, and each one needs its own number.'],
    ['Internal tester', 'Someone from your team in App Store Connect. External testers are everyone else.'],
    ['Beta review', 'A check by Apple before external testers get your build.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'From your Mac to a tester',
      intro: 'Press **Upload the app** and read what Apple says. Fix the problem. Then get the build to both testers: Sam and Mia.',
      View: Watch,
      takeaway: 'A build goes through gates: a **new build number**, then processing, then your team, then beta review, then everyone else. When a tester has nothing, ask at which gate the build is waiting.',
      simulated: 'This is a model, and time runs much faster here. The wording in App Store Connect is a bit different.',
    },
    codeStep({
      title: 'Three lines that decide',
      intro: 'Every upload is judged by a few lines in `Info.plist`. Pick what is already on App Store Connect, and see if this build gets in.',
      file: 'Info.plist (shortened)',
      lang: 'xml',
      code: `
<dict>
  <key>CFBundleIdentifier</key>
  <string>com.example.recipes</string>

  <key>CFBundleShortVersionString</key>
  <string>2.1.0</string>

  <key>CFBundleVersion</key>
  <string>42</string>

  <key>ITSAppUsesNonExemptEncryption</key>
  <false/>
</dict>`,
      controls: { there: choice('The newest build there is', ['2.1.0 (41)', '2.1.0 (42)', '2.0.0 (57)']), missing: toggle('Imagine the last key isn’t there') },
      frames: ({ there, missing }) => {
        const vars = { 'on Apple’s side': there, ours: '2.1.0 (42)' };
        return [
          { at: 'com.example.recipes', say: 'First Apple looks at the bundle ID. It says to which app this build belongs.', vars },
          { at: '<string>2.1.0</string>', say: 'This long name means **version**. It is the number that people see in the App Store. Builds are sorted by it.', vars },
          there === '2.1.0 (42)'
            ? { at: '<string>42</string>', say: 'And this one is the **build number**. Version 2.1.0 already has a build 42. So the upload is rejected. Write 43 and build again.', vars: { ...vars, result: 'rejected' } }
            : there === '2.0.0 (57)'
              ? { at: '<string>42</string>', say: 'And this one is the **build number**. 42 is less than 57, but that was another version. On iOS, each new version may start counting again. It’s fine.', vars }
              : { at: '<string>42</string>', say: 'And this one is the **build number**. The last one for 2.1.0 was 41, and 42 is new and higher. Good.', vars },
          ...(there === '2.1.0 (42)'
            ? []
            : missing
              ? [{ at: 'ITSAppUsesNonExemptEncryption', say: 'Without this key, the build waits with a warning: “Missing Compliance”. Someone must answer Apple’s questions about encryption, for **every** build. Until then, it doesn’t go on to your testers.', vars: { ...vars, result: 'waits for an answer' } }]
              : [{ at: '<false/>', say: '**Encryption** means making data secret. Some countries have rules about it. An app that only uses normal `https` from iOS can say `false` here. Then Apple doesn’t ask, and the build goes on.', vars: { ...vars, result: 'testers can have it' } }]),
        ];
      },
      View: ({ frame, isLast, values }) => {
        const result = isLast ? (frame.vars?.result ?? '') : '';
        const tone: Tone = result === 'rejected' ? 'bad' : result.startsWith('waits') ? 'warn' : result ? 'good' : 'plain';
        return (
          <DataTable
            label="App Store Connect"
            head={['Build', 'State']}
            rows={[['2.1.0 (42)', <Badge key="n" tone={tone}>{result === 'rejected' ? 'Rejected' : result.startsWith('waits') ? 'Missing Compliance' : result ? 'Ready to test' : 'Checking'}</Badge>], [values.there, <Badge key="o">Older upload</Badge>]]}
          />
        );
      },
      more: {
        title: 'Why does my file say $(MARKETING_VERSION)?',
        body: 'That is normal in a React Native app. `Info.plist` holds `$(MARKETING_VERSION)` and `$(CURRENT_PROJECT_VERSION)`, and Xcode fills them in. You find both numbers in Xcode, under General, as Version and Build. A build server can give the number in the command. If you upload with Xcode’s own window, Xcode can also raise the number for you. Does your app use CocoaPods? Then write `-workspace ios/Recipes.xcworkspace` instead of `-project`.',
        lang: 'sh',
        code: `xcodebuild -project ios/Recipes.xcodeproj \\
  -scheme Recipes \\
  -archivePath build/Recipes.xcarchive \\
  CURRENT_PROJECT_VERSION=43 \\
  archive`,
      },
      simulated: 'We follow Apple’s rules by hand. Nothing is uploaded. If your app does its own encryption, the answer can be different. Read Apple’s page first.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'A language app has a team of four, and 200 external testers.',
      questions: [
        {
          ask: 'Version 3.0.0 is new. You upload its first build on Friday evening and give it to **everyone**. Who can test on Friday night?',
          right: 1,
          options: [
            ['Everyone, right after the upload', 'First comes processing. And the external testers wait for beta review.'],
            ['The team of four, when processing is done', 'Internal testers don’t need a review. The other 200 wait until Apple has checked the first build of this version.'],
            ['Nobody before Monday', 'The team doesn’t have to wait for a review.'],
          ],
        },
        {
          ask: 'Your last build was 2.9.0 (57). Now you upload 3.0.0 with build number 1. What does Apple say?',
          right: 0,
          options: [
            ['It’s fine', 'On iOS, the build number only has to be new inside its own version. Many teams still count up forever, because it is easier to talk about.'],
            ['Rejected, because 1 is less than 57', 'That is the rule for Mac apps. For iOS it counts inside one version.'],
            ['Rejected, because the version jumped', 'You can go from 2.9.0 to 3.0.0. It only has to be higher.'],
          ],
        },
        {
          ask: 'Your build server still has Xcode 16. The archive works. What happens with the upload in December 2026?',
          right: 2,
          options: [
            ['It works, but with a warning', 'There was a time for warnings. It is over.'],
            ['It works for TestFlight, but not for the App Store', 'Both use the same upload, so both have the same rule.'],
            ['Apple rejects it', 'Since April 28, 2026, uploads must be built with Xcode 26 and the iOS 26 SDK or newer. Update Xcode on the server.'],
          ],
        },
        {
          ask: 'A tester installed your build in spring and never updated. In autumn she opens it. What does she see?',
          right: 1,
          options: [
            ['The app, like always', 'Not from TestFlight. A test build has an end date.'],
            ['A message that this beta has expired', 'A build works for 90 days. She needs a newer build, or the app from the App Store.'],
            ['The newest version, by itself', 'Only if there is a newer build, and TestFlight could install it.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A build server has no hands to click in Xcode. It uses commands. For a bakery app it does four things: it makes the archive, turns it into one `.ipa` file, checks that file, and uploads it. Three words are missing.',
      file: 'release.sh',
      lang: 'sh',
      code: `
# 1. Build the app for other people
xcodebuild -project ios/Bakery.xcodeproj \\
  -scheme Bakery \\
  -archivePath build/Bakery.xcarchive \\
  [[archive]]

# 2. Make one file that Apple can read
xcodebuild -[[export]] \\
  -archivePath build/Bakery.xcarchive \\
  -exportOptionsPlist ExportOptions.plist \\
  -exportPath build

# 3. Check it. The upload comes last.
xcrun altool --[[validate]] build/Bakery.ipa $LOGIN
xcrun altool --upload-app -f build/Bakery.ipa $LOGIN`,
      gaps: {
        archive: {
          answer: 'archive',
          hint: 'The last word says what to do. Look at the name of the file it makes.',
          say: (v) => (/^build$/i.test(v) ? '`build` only builds for you. We want the kind you can send to people.' : /^-archive$/i.test(v) ? 'No minus in front. This one is an action, not an option.' : undefined),
        },
        export: { answer: 'exportArchive', hint: 'It **exports** the **archive**. Two words written as one, and the second starts with a capital letter.', say: (v) => (/^export$/i.test(v) ? 'Export what? Add the second word.' : undefined) },
        validate: { answer: 'validate-app', hint: 'To check something is also called “to validate”. Look how the upload line ends its word.', say: (v) => (/^(validate|check-app)$/i.test(v) ? 'Nearly. Compare it with `upload-app`.' : undefined) },
      },
      wrong: { archive: 'build', export: 'exportArchive', validate: 'check' },
      View: ({ right }) => {
        const ready = [right.archive, right.archive && right.export, right.archive && right.export && right.validate];
        const active = NODES.filter((_, i) => (i < 3 ? ready[i] : ready[2])).map((node) => node.id);
        return <Flow label="What the script makes" nodes={NODES.map((node) => ({ ...node, tone: 'good' as const }))} active={active} />;
      },
      passed: 'That is a whole release without one click. If the check fails, stop there. It is faster than waiting for Apple.',
      simulated: 'We compare your words with the right ones. No command runs. `$LOGIN` stands for the options with your Apple key.',
    },
    {
      kind: 'text',
      title: 'Now write it yourself',
      task: 'A museum app: App Store Connect already has version `3.0.0` with build `7`. You fixed a typo and want to upload **the same version** again. Write the three keys into the `<dict>`: `CFBundleShortVersionString`, `CFBundleVersion` with a number that works, and `ITSAppUsesNonExemptEncryption`. The app only uses normal `https`.',
      file: 'Info.plist',
      lang: 'xml',
      starter: `<plist version="1.0">
<dict>
  <key>CFBundleIdentifier</key>
  <string>com.example.museum</string>

</dict>
</plist>
`,
      answer: `<plist version="1.0">
<dict>
  <key>CFBundleIdentifier</key>
  <string>com.example.museum</string>
  <key>CFBundleShortVersionString</key>
  <string>3.0.0</string>
  <key>CFBundleVersion</key>
  <string>8</string>
  <key>ITSAppUsesNonExemptEncryption</key>
  <false/>
</dict>
</plist>
`,
      alts: [
        `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>ITSAppUsesNonExemptEncryption</key><false></false>
<key>CFBundleVersion</key><string>12</string>
<!-- same version as before -->
<key>CFBundleShortVersionString</key><string>3.0.0</string>
<key>CFBundleIdentifier</key><string>com.example.museum</string>
</dict></plist>`,
        `<dict>
  <key>CFBundleIdentifier</key>
  <string>com.example.museum</string>
  <key>CFBundleShortVersionString</key>
  <string>3.0.0</string>
  <key>CFBundleVersion</key>
  <string>7.1</string>
  <key>ITSAppUsesNonExemptEncryption</key>
  <false/>
</dict>`,
      ],
      wrong: [
        `<plist version="1.0"><dict>
  <key>CFBundleIdentifier</key><string>com.example.museum</string>
  <key>CFBundleShortVersionString</key><string>3.0.0</string>
  <key>CFBundleVersion</key><string>7</string>
  <key>ITSAppUsesNonExemptEncryption</key><false/>
</dict></plist>`,
        `<plist version="1.0"><dict>
  <key>CFBundleIdentifier</key><string>com.example.museum</string>
  <key>CFBundleShortVersionString</key><string>3.0.1</string>
  <key>CFBundleVersion</key><string>8</string>
  <key>ITSAppUsesNonExemptEncryption</key><string>false</string>
</dict></plist>`,
      ],
      hints: [
        'Each setting is a pair: `<key>Name</key>` and then its value, for example `<string>3.0.0</string>`.',
        'The version stays `3.0.0`. Only the build number goes up. Build 7 is taken.',
        'Yes and no are special in this file. Write `<true/>` or `<false/>`, without quotes and without `<string>`.',
        'The app has no encryption of its own, so: `<key>ITSAppUsesNonExemptEncryption</key>` and `<false/>`.',
      ],
      checks: [
        {
          name: 'The file can be read',
          test: (text) => {
            const plist = readPlist(text);
            return plist.ok || plist.message;
          },
        },
        {
          name: 'The version is still 3.0.0',
          test: (text) => {
            const plist = readPlist(text);
            if (!plist.ok) return LATER;
            const version = plist.dict.CFBundleShortVersionString;
            if (version === '3.0.0') return true;
            return version === undefined ? 'Add the key `CFBundleShortVersionString` and its value.' : `The version is \`${show(version)}\`. We want to upload **the same** version again, so it should be \`3.0.0\` in a \`<string>\`.`;
          },
        },
        {
          name: 'The build number is new and higher',
          test: (text) => {
            const plist = readPlist(text);
            if (!plist.ok) return LATER;
            const build = plist.dict.CFBundleVersion;
            if (build === undefined) return 'Add the key `CFBundleVersion` and its value.';
            if (typeof build === 'number') return 'Right idea, but Apple wants this number inside a `<string>`.';
            if (!isBuild(build)) return `\`${show(build)}\` is not a build number. Use only digits, like \`8\`.`;
            return higher(build, 7) || `Build \`${build}\` doesn’t work. Build 7 is already there, so the next one must be higher.`;
          },
        },
        {
          name: 'It answers the encryption question',
          test: (text) => {
            const plist = readPlist(text);
            if (!plist.ok) return LATER;
            const value = plist.dict[ENCRYPTION];
            if (value === false) return true;
            if (value === undefined) return `Add the key \`${ENCRYPTION}\`. Without it, someone must answer the question for every build.`;
            if (value === true) return '`true` means that the app has special encryption. Then Apple asks for papers. This app only uses `https`.';
            return 'Write `<false/>`. A `<string>` with the word false is only text.';
          },
        },
      ],
      View: ({ text, done }) => {
        const plist = readPlist(text);
        const version = plist.ok ? plist.dict.CFBundleShortVersionString : undefined;
        const build = plist.ok ? plist.dict.CFBundleVersion : undefined;
        const taken = version === '3.0.0' && build === '7';
        const waits = plist.ok && isBuild(build) && plist.dict[ENCRYPTION] !== false;
        return (
          <DataTable
            label="App Store Connect"
            head={['Build', 'State']}
            rows={[
              [`${version === undefined ? '?' : show(version)} (${build === undefined ? '?' : show(build)})`, done ? <Badge key="n" tone="good">Ready to test</Badge> : taken ? <Badge key="n" tone="bad">Already used</Badge> : waits ? <Badge key="n" tone="warn">Missing Compliance</Badge> : <Badge key="n">Your upload</Badge>],
              ['3.0.0 (7)', <Badge key="o">Has the typo</Badge>],
            ]}
          />
        );
      },
      passed: 'Same version, new build, and no question to answer. This one goes straight to your team.',
      simulated: 'We really read your file. But nothing is uploaded.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'No more build number by hand',
        body: 'We had to change `build-number.txt` before each upload, and people forgot it. Now the script takes the number from **today’s date**. I uploaded a build yesterday and one today. Both worked.',
      },
      file: 'scripts/testflight.sh',
      lang: 'sh',
      diff: `
  set -e
- BUILD=$(cat build-number.txt)
+ # The day of the month, for example 14
+ BUILD=$(date +%d)
+ echo "Uploading build $BUILD"

  xcodebuild -project ios/Museum.xcodeproj \\
    -scheme Museum \\
    -archivePath build/Museum.xcarchive \\
    CURRENT_PROJECT_VERSION=$BUILD \\
    archive

  ./scripts/export-and-upload.sh`,
      bug: {
        line: 'BUILD=$(date +%d)',
        why: 'Two uploads on the **same day** get the same number, so Apple rejects the second one. And on the first day of a new month, the number falls from 31 to 1.',
        miss: 'That line does its job. Ask where the number comes from, and what it will be next time.',
        missAt: {
          'CURRENT_PROJECT_VERSION=$BUILD': 'This is the right way to hand the number to Xcode. But look at how the number is made.',
          'The day of the month': 'The comment is honest. Now tap the line of **code** under it.',
        },
      },
      questions: [
        {
          ask: 'When will the team notice?',
          right: 0,
          options: [
            ['On the day they need a second build, maybe for an urgent fix', 'That is the worst moment. The agent uploaded once a day, so the test looked fine.'],
            ['Right at the next upload', 'If it is on another day of the same month, it works. That is why this bug hides so well.'],
            ['Never, Apple changes the number', 'Xcode’s own upload window can do that. This script uses its own commands.'],
          ],
        },
        {
          ask: 'Which number is better?',
          right: 2,
          options: [
            ['A random number', 'It can be lower than the last one, or the same.'],
            ['The hour and the minute', 'At 09:15 it would be lower than yesterday at 17:40.'],
            ['The run number of the build server, which goes up by one each time', 'It is always new and always higher. The number of commits, `git rev-list --count HEAD`, also works if every upload has a new commit.'],
          ],
        },
      ],
      takeaway: 'when a script makes a build number, ask: **is it higher every single time, also twice a day, and next month?**',
    },
  ],
  recap: {
    points: [
      'Version is what people see. The build number must be new for every upload of a version.',
      'After the upload comes processing. Then your team can test.',
      'External testers wait for beta review, at least for the first build of a version.',
      'A TestFlight build works for 90 days.',
      'Answer the encryption question once, in `Info.plist`.',
    ],
    explain: {
      ask: 'A product manager asks: “you uploaded the build an hour ago, why can’t our customers test it?”',
      answer:
        'An upload is only the first gate. After it, Apple processes the build, and that takes a while. Then our own team can test it. Customers are external testers, and for them Apple checks the first build of each version. Apple promises no time for that. So I look in App Store Connect to see what it is waiting for. If it says Missing Compliance, it waits for us, and I answer the question about encryption. For the next build of the same version it is often much faster.',
    },
    sources: [
      { title: 'Apple help: TestFlight overview', url: 'https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/' },
      { title: 'Apple help: Upload builds', url: 'https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds/' },
      { title: 'Apple TN2420: Version numbers and build numbers', url: 'https://developer.apple.com/library/archive/technotes/tn2420/_index.html' },
      { title: 'Apple docs: Complying with encryption export regulations', url: 'https://developer.apple.com/documentation/security/complying-with-encryption-export-regulations' },
      { title: 'Apple: Upcoming requirements', url: 'https://developer.apple.com/news/upcoming-requirements/' },
    ],
    versions: 'The commands use `-project`, as in new React Native 0.89 apps. An app with CocoaPods needs `-workspace` and its `.xcworkspace` file. Checked in December 2026. Uploads must be built with Xcode 26 and the iOS 26 SDK or newer. Apple raises this about once a year, so look at the “Upcoming requirements” page.',
  },
};
