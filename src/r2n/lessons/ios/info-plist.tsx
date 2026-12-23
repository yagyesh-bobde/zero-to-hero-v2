import { useState } from 'react';
import { Btn, CodeLines, Field, Item, Log, Phone, Row, Side, Sides, SystemDialog, Toggle, type LogLine } from '../../kit';
import { parseXml, plistValue, type PlistValue } from '../../kit/text';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

type Screen = 'app' | 'ask' | 'closed' | 'recording' | 'off';

function Watch({ done }: WatchProps) {
  const [hasKey, setHasKey] = useState(false);
  const [text, setText] = useState('Record bird songs for your diary.');
  const [screen, setScreen] = useState<Screen>('app');
  const [log, setLog] = useState<LogLine[]>([]);
  const [seen, setSeen] = useState<Screen[]>([]);
  /** iOS asks once, then it remembers. A change in the file starts over. */
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null);
  const blank = text.trim() === '';
  const go = (next: Screen, ...lines: LogLine[]) => {
    setScreen(next);
    setLog([...log, ...lines]);
    const all = [...seen, next];
    setSeen(all);
    if (all.includes('closed') && all.includes('ask')) done();
  };
  const record = () => {
    if (hasKey && !blank) {
      if (answer === 'yes') return go('recording', { text: 'iOS remembers the yes. No question.', tone: 'good' });
      if (answer === 'no') return go('off', { text: 'iOS remembers the no. It asks only once.', tone: 'bad' });
      return go('ask', 'Your text is on the screen');
    }
    go('closed', { text: 'The app was closed by iOS. It must contain NSMicrophoneUsageDescription, with a text for the user.', tone: 'bad' });
  };
  return (
    <Sides>
      <Side label="The phone">
        <Phone
          title={screen === 'closed' ? undefined : 'Bird diary'}
          label="Bird diary app"
          height={290}
          overlay={
            screen === 'ask' && (
              <SystemDialog title="“Bird diary” would like to use the microphone" body={text}>
                <Btn size="sm" onClick={() => { setAnswer('no'); go('off', 'Answer: no'); }}>
                  Don’t Allow
                </Btn>
                <Btn size="sm" onClick={() => { setAnswer('yes'); go('recording', { text: 'Answer: yes', tone: 'good' }); }}>
                  Allow
                </Btn>
              </SystemDialog>
            )
          }
        >
          {screen === 'closed' ? (
            <>
              <div className="grid flex-1 grid-cols-4 content-center gap-3">
                {Array.from({ length: 8 }, (_, i) => (
                  <div key={i} className="aspect-square rounded-xl bg-muted" />
                ))}
              </div>
              <Btn variant="primary" onClick={() => go('app', '# You open the app again')}>
                Open the app again
              </Btn>
            </>
          ) : (
            <>
              <Item title="Robin" sub="Seen this morning" />
              <Item title="Song" sub={screen === 'recording' ? 'Recording…' : screen === 'off' ? 'Microphone is off' : 'Not recorded'} tone={screen === 'recording' ? 'good' : undefined} />
              <Btn variant="primary" className="mt-auto" onClick={record} disabled={screen === 'ask'}>
                Record the song
              </Btn>
            </>
          )}
        </Phone>
      </Side>
      <Side label="Info.plist">
        <Toggle
          label="Add the microphone line"
          checked={hasKey}
          onChange={(next) => {
            setHasKey(next);
            setAnswer(null);
            setScreen('app');
          }}
        />
        {hasKey && <Field label="The text people will read" value={text} onChange={(next) => { setText(next); setAnswer(null); setScreen('app'); }} />}
        <CodeLines
          lang="xml"
          code={`<key>CFBundleDisplayName</key>\n<string>Bird diary</string>${hasKey ? `\n<key>NSMicrophoneUsageDescription</key>\n<string>${text}</string>` : ''}`}
        />
        <Log label="What iOS says" lines={log} empty="Tap “Record the song” in the phone." height={110} />
      </Side>
    </Sides>
  );
}

type Dict = Record<string, PlistValue>;
const isDict = (value: PlistValue | undefined): value is Dict => typeof value === 'object' && !Array.isArray(value);
const read = (text: string): Dict | null => {
  const parsed = parseXml(text);
  if (!parsed.ok) return null;
  const value = plistValue(parsed.root);
  return isDict(value) ? value : null;
};
const BROKEN = 'Fix the tags first. Then we can read this line.';
const usage = (key: string, without: string) => (text: string) => {
  const plist = read(text);
  if (!plist) return BROKEN;
  const value = plist[key];
  if (value === undefined) {
    const near = Object.keys(plist).find((other) => other.toLowerCase() === key.toLowerCase());
    if (near) return `Close: you wrote \`${near}\`. Capital letters count.`;
    return new RegExp(`<key>\\s*${key}\\s*</key>`).test(text) ? 'The key is there, but it has no value. Put a `<string>` right after it.' : `${without} Add the key \`${key}\` and a \`<string>\`.`;
  }
  if (typeof value !== 'string') return 'The value must be a `<string>`, because people will read it.';
  if (!value) return 'The text is empty. Say why the app needs it.';
  return value.split(/\s+/).length >= 4 || 'That is very short. Write one full sentence: what do people get from it?';
};

export const lesson: Lesson = {
  id: 'info-plist',
  goal: 'read and edit `Info.plist`, and know which missing line closes the app.',
  words: [
    ['Info.plist', 'A list of facts about your app. iOS reads it, even before your code runs.'],
    ['Key and value', 'A name, and what belongs to it. Like `name: value` in a JS object.'],
    ['Bundle ID', 'The one name of your app in the whole world, such as `com.example.birds`.'],
    ['Usage description', 'The sentence that iOS shows when your app asks for the camera, the microphone and so on.'],
    ['ATS', 'App Transport Security. An iOS rule: apps talk to servers with `https`, not `http`.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'One line is missing',
      intro: 'A bird app wants to record a song. Tap **Record the song**. Then add the microphone line to `Info.plist`, open the app again, and record once more.',
      View: Watch,
      takeaway: 'Without the usage text, iOS **closes the app** the moment it touches the microphone. With it, your text appears in the question. A person decides based on that sentence.',
      simulated: 'This is a model. On a real phone you must build and install the app again after changing `Info.plist`. There, iOS asks only once. Here, a change in the file starts over.',
    },
    codeStep({
      title: 'Here is the working file',
      intro: 'A plist is a list of pairs: first a `<key>`, then its value. That is all. Different parts of the system read different lines. Pick **who is reading**.',
      file: 'Info.plist',
      lang: 'xml',
      code: `
<dict>
  <key>CFBundleDisplayName</key>
  <string>Bird diary</string>
  <key>CFBundleIdentifier</key>
  <string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>
  <key>CFBundleShortVersionString</key>
  <string>2.1.0</string>
  <key>CFBundleVersion</key>
  <string>57</string>
  <key>NSCameraUsageDescription</key>
  <string>Take photos of birds for your diary.</string>
  <key>NSAppTransportSecurity</key>
  <dict>
    <key>NSAllowsArbitraryLoads</key>
    <false/>
  </dict>
</dict>`,
      controls: { reader: choice('Who is reading?', ['Home screen', 'App Store', 'Camera', 'Network']) },
      frames: ({ reader }) => {
        if (reader === 'Home screen') {
          return [
            { at: 'CFBundleDisplayName', say: 'The phone installs the app. It looks for the name to write under the icon. `CF` is an old Apple prefix. You can ignore it.' },
            { at: 'Bird diary', say: 'The value is on the next line. People see “Bird diary” under the icon. `app.json` has nothing to do with it.', vars: { 'under the icon': 'Bird diary' } },
            { at: 'CFBundleIdentifier', say: 'Is this app already on the phone? iOS compares the **bundle ID**. Same ID: it is an update. New ID: it is a different app.' },
            { at: 'PRODUCT_BUNDLE_IDENTIFIER', say: '`$(...)` is a blank that Xcode fills in while building. The real value is in the **build settings** of your target. So change it there.', vars: { 'becomes': 'com.example.birds' } },
          ];
        }
        if (reader === 'App Store') {
          return [
            { at: 'PRODUCT_BUNDLE_IDENTIFIER', say: 'You upload a build. Apple first asks: which app is this? The bundle ID answers that.', vars: { app: 'com.example.birds' } },
            { at: 'CFBundleShortVersionString', say: 'Next: which **version**? This is the number people see in the App Store.', vars: { app: 'com.example.birds', version: '2.1.0' } },
            { at: 'CFBundleVersion', say: 'Last: which **build**? People don’t see this one in the store. It tells two uploads apart, so raise it for every upload.', vars: { app: 'com.example.birds', version: '2.1.0', build: '57' } },
          ];
        }
        if (reader === 'Camera') {
          return [
            { at: 'NSCameraUsageDescription', say: 'Your app touches the camera for the first time. iOS stops and looks for this key. No key? Then it closes the app.' },
            { at: 'Take photos of birds', say: 'It is here, so iOS shows its question with your sentence in it. Say what the person gets, in plain words.', vars: { 'in the question': 'Take photos of birds for your diary.' } },
          ];
        }
        return [
          { at: 'NSAppTransportSecurity', say: 'Your app calls `fetch`. iOS has a rule called App Transport Security: use `https`, so nobody on the way can read it. This part can bend that rule.' },
          { at: 'NSAllowsArbitraryLoads', say: '“Arbitrary loads” means: allow any address, also unsafe ones.' },
          { at: '<false/>', say: 'It is `false`, so the rule stays on. `https://` works. `http://` is blocked before anything is sent. In plist, yes and no are written `<true/>` and `<false/>`.', vars: { 'https://': 'works', 'http://': 'blocked' } },
        ];
      },
      View: ({ values, isLast }) => (
        <Phone title={values.reader === 'Home screen' ? undefined : values.reader === 'App Store' ? 'Store' : 'Bird diary'} label="Phone" height={210}>
          {values.reader === 'Home screen' && (
            <div className="m-auto grid justify-items-center gap-1.5">
              <div className="size-16 rounded-2xl border border-info-line bg-info-bg" />
              <span>{isLast ? 'Bird diary' : '…'}</span>
            </div>
          )}
          {values.reader === 'App Store' && <Item title="Bird diary" sub={isLast ? 'Version 2.1.0' : 'Checking…'} tone={isLast ? 'good' : undefined} />}
          {values.reader === 'Camera' && <Item className="[&_.truncate]:whitespace-normal" title={isLast ? 'Would like to use the camera' : 'Opening the camera…'} sub={isLast ? 'Take photos of birds for your diary.' : undefined} />}
          {values.reader === 'Network' && (
            <>
              <Item title="https:// photo" sub={isLast ? 'Shown' : 'Loading…'} tone={isLast ? 'good' : undefined} />
              <Item title="http:// photo" sub={isLast ? 'Blocked by iOS' : 'Loading…'} tone={isLast ? 'bad' : undefined} />
            </>
          )}
        </Phone>
      ),
      more: {
        title: 'What does a new React Native app have in there?',
        body: 'The version lines use blanks too: `$(MARKETING_VERSION)` and `$(CURRENT_PROJECT_VERSION)`. You change those in Xcode, on the General tab of your target. The network part also has `NSAllowsLocalNetworking`, set to true. It lets your phone talk to Metro on your own Mac. And `UIApplicationSceneManifest` names the class that makes your window.',
        lang: 'xml',
        code: `<key>CFBundleShortVersionString</key>
<string>$(MARKETING_VERSION)</string>
<key>CFBundleVersion</key>
<string>$(CURRENT_PROJECT_VERSION)</string>`,
      },
      simulated: 'We show which lines each reader looks at. The exact order inside iOS is Apple’s business.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'An agent adds a “scan a receipt” button that opens the camera. It doesn’t touch `Info.plist`. A person taps the button. What do they see?',
          right: 1,
          options: [
            ['A question from iOS, without a reason in it', 'iOS doesn’t show an empty question. It wants the text first.'],
            ['The app disappears', 'The app touched the camera without a usage text. iOS closes it at once.'],
            ['A black camera picture', 'That can happen after someone says no. Here the app doesn’t get that far.'],
          ],
        },
        {
          ask: 'You uploaded version `3.0.0`, build `12`. You find a typo, fix it and upload again without changing any number. What happens?',
          right: 2,
          options: [
            ['The new build replaces the old one', 'Apple doesn’t replace a build. Each upload needs its own number.'],
            ['Both builds show up with the same number', 'Then nobody could tell them apart. The number must be different.'],
            ['The upload is refused, because build `12` exists already', 'Raise `CFBundleVersion` to `13` and upload again. The version can stay `3.0.0`.'],
          ],
        },
        {
          ask: 'You change the bundle ID from `com.example.gym` to `com.example.gym2` and install it on your phone. What is on the phone now?',
          right: 0,
          options: [
            ['Two apps: the old one and the new one', 'The bundle ID is the identity. A new ID means a new app, with its own empty storage.'],
            ['One app, updated', 'An update must have the same bundle ID. This one looks like a stranger to iOS.'],
            ['One app, but all its data is gone', 'The old app is still there, with its data. The new one starts empty next to it.'],
          ],
        },
        {
          ask: 'The picture `http://photos.example/cat.jpg` opens in the browser on your Mac. In your iPhone app it stays empty. What is the best fix?',
          right: 1,
          options: [
            ['Set `NSAllowsArbitraryLoads` to true', 'That opens the door for every address in the app, and Apple asks you to explain it.'],
            ['Serve the picture with `https`', 'It fixes the real problem, and works on every phone without an exception.'],
            ['Add `NSPhotoLibraryUsageDescription`', 'That is for photos saved on the phone. This picture comes from the internet.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A parking app scans tickets with the camera. It goes to the App Store as version 1.4.0. Type the missing names and the missing value.',
      file: 'Info.plist',
      lang: 'xml',
      code: `
<dict>
  <key>CFBundleDisplayName</key>
  <string>Park Easy</string>
  <key>[[version]]</key>
  <string>1.4.0</string>
  <key>CFBundleVersion</key>
  <string>31</string>
  <key>[[camera]]</key>
  <string>Scan the code on your parking ticket.</string>
  <key>NSAppTransportSecurity</key>
  <dict>
    <key>NSAllowsArbitraryLoads</key>
    <[[loads]]/>
  </dict>
</dict>`,
      gaps: {
        version: {
          answer: 'CFBundleShortVersionString',
          hint: 'The number people see in the store. It starts with `CFBundle` and has the word “Short” in it.',
          say: (v) => (v === 'CFBundleVersion' ? 'That is the **build** number, a few lines below. People see the other one, with “Short” in its name.' : v.toLowerCase() === 'cfbundleshortversionstring' ? 'Right name. Check the capital letters.' : undefined),
        },
        camera: {
          answer: 'NSCameraUsageDescription',
          hint: 'These keys start with `NS`, then the thing, then `UsageDescription`.',
          say: (v) => (v === 'CameraUsageDescription' ? 'Almost. All of these keys start with `NS`.' : /^NS.*Camera/.test(v) ? 'Close. The ending is `UsageDescription`.' : undefined),
        },
        loads: {
          answer: 'false',
          hint: 'We want to keep the `https` rule. Should any address be allowed?',
          say: (v) => (v === 'true' ? 'That would allow unsafe `http` everywhere. The app doesn’t need it.' : /^no$/i.test(v) ? 'Right idea. A plist writes it as `true` or `false`.' : undefined),
        },
      },
      wrong: { version: 'CFBundleVersion', camera: 'NSCameraUsageDescription', loads: 'true' },
      View: ({ right }) => (
        <Phone title="Park Easy" label="Parking app" height={286}>
          <Item title="In the store" sub={right.version ? 'Version 1.4.0' : 'Version unknown'} tone={right.version ? 'good' : 'bad'} />
          <Item title="Scan a ticket" sub={right.camera ? 'iOS asks, with your text' : 'The app closes'} tone={right.camera ? 'good' : 'bad'} />
          <Item title="Unsafe http" sub={right.loads ? 'Blocked' : 'Not decided yet'} tone={right.loads ? 'good' : 'bad'} />
        </Phone>
      ),
      passed: 'Right. A version for people, a reason for the camera, and the `https` rule stays on.',
      simulated: 'We compare your words with the right ones. No app is built here.',
    },
    {
      kind: 'text',
      title: 'Now write it yourself',
      task: 'Get this trail app ready for an upload. **1.** Raise the **build** number from 7 to `8`. Leave the version alone. **2.** The app records sounds: add the **microphone** text. **3.** It shows where you are while you use it: add the text for `NSLocationWhenInUseUsageDescription`. Write a full sentence for both.',
      file: 'Info.plist',
      lang: 'xml',
      starter: `<plist version="1.0">
<dict>
  <key>CFBundleDisplayName</key>
  <string>Trail Notes</string>
  <key>CFBundleShortVersionString</key>
  <string>1.2.0</string>
  <key>CFBundleVersion</key>
  <string>7</string>

</dict>
</plist>
`,
      answer: `<plist version="1.0">
<dict>
  <key>CFBundleDisplayName</key>
  <string>Trail Notes</string>
  <key>CFBundleShortVersionString</key>
  <string>1.2.0</string>
  <key>CFBundleVersion</key>
  <string>8</string>
  <key>NSMicrophoneUsageDescription</key>
  <string>Record sounds you hear on the trail.</string>
  <key>NSLocationWhenInUseUsageDescription</key>
  <string>Show where you are on the trail map.</string>
</dict>
</plist>
`,
      alts: [
        `<?xml version="1.0" encoding="UTF-8"?>
<plist version='1.0'><dict>
  <!-- why we ask -->
  <key>NSLocationWhenInUseUsageDescription</key> <string>We mark your place on the map while you walk.</string>
  <key>NSMicrophoneUsageDescription</key>
  <string>
    Add a voice note to your trail diary.
  </string>
  <key>CFBundleVersion</key><string>8</string>
  <key>CFBundleShortVersionString</key><string>1.2.0</string>
  <key>CFBundleDisplayName</key><string>Trail Notes</string>
</dict></plist>`,
      ],
      wrong: [
        `<plist version="1.0">
<dict>
  <key>CFBundleShortVersionString</key>
  <string>1.2.8</string>
  <key>CFBundleVersion</key>
  <string>7</string>
  <key>NSMicrophoneUsageDescription</key>
  <string>Record sounds you hear on the trail.</string>
  <key>NSLocationWhenInUseUsageDescription</key>
  <string>Show where you are on the trail map.</string>
</dict>
</plist>`,
        `<plist version="1.0">
<dict>
  <key>CFBundleShortVersionString</key>
  <string>1.2.0</string>
  <key>CFBundleVersion</key>
  <string>8</string>
  <key>NSMicrophoneUsageDescription</key>
  <string></string>
  <key>NSLocationWhenInUseUsageDescription</key>
  <true/>
</dict>
</plist>`,
      ],
      hints: [
        'The build number is `CFBundleVersion`. The version people see is the one with “Short” in its name.',
        'Every new fact needs two lines: `<key>...</key>` and right below it `<string>...</string>`.',
        'The microphone key is `NSMicrophoneUsageDescription`. It follows the same pattern as the camera key.',
      ],
      checks: [
        {
          name: 'The file can be read',
          test: (text) => {
            const parsed = parseXml(text);
            if (!parsed.ok) return parsed.message;
            return read(text) !== null || 'Keep one `<dict>` around all the pairs.';
          },
        },
        {
          name: 'The build number is 8, the version is still 1.2.0',
          test: (text) => {
            const plist = read(text);
            if (!plist) return BROKEN;
            if (plist.CFBundleShortVersionString !== '1.2.0') return `The version people see is now “${String(plist.CFBundleShortVersionString ?? 'missing')}”. Leave it at 1.2.0. The build number is \`CFBundleVersion\`.`;
            return plist.CFBundleVersion === '8' || (plist.CFBundleVersion === 8 ? 'Use `<string>8</string>`. This key wants text.' : `The build number is “${String(plist.CFBundleVersion ?? 'missing')}”. It should be 8.`);
          },
        },
        { name: 'It says why it needs the microphone', test: usage('NSMicrophoneUsageDescription', 'iOS closes the app when it touches the microphone.') },
        { name: 'It says why it needs your location', test: usage('NSLocationWhenInUseUsageDescription', 'Without a reason, the app never gets a location.') },
      ],
      View: ({ text, passed }) => {
        const plist = read(text);
        const mic = plist?.NSMicrophoneUsageDescription;
        const place = plist?.NSLocationWhenInUseUsageDescription;
        const micOk = passed.includes('It says why it needs the microphone');
        const placeOk = passed.includes('It says why it needs your location');
        return (
          <Phone title="Trail Notes" label="Trail app" height={300}>
            <Item className="[&_.truncate]:whitespace-normal" title="Use the microphone?" sub={micOk ? String(mic) : 'No text: the app closes'} tone={micOk ? 'good' : 'bad'} />
            <Item className="[&_.truncate]:whitespace-normal" title="Use your location?" sub={placeOk ? String(place) : 'No text: it can’t ask'} tone={placeOk ? 'good' : 'bad'} />
          </Phone>
        );
      },
      passed: 'Your plist is ready. You raised the right number, and both questions now have a reason.',
      simulated: 'We really read your plist, the way iOS reads keys and values. We don’t build or upload an app.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Fix missing recipe photos on iPhone', body: 'Some old photos are still on an `http` server, and iOS blocked them. They load now. I raised the version for the release too.' },
      file: 'Info.plist',
      lang: 'xml',
      diff: `
    <key>CFBundleShortVersionString</key>
-   <string>3.1.0</string>
+   <string>3.1.1</string>
    <key>CFBundleVersion</key>
-   <string>41</string>
+   <string>42</string>
    <key>NSPhotoLibraryAddUsageDescription</key>
    <string>Save recipe cards to your photos.</string>
    <key>NSAppTransportSecurity</key>
    <dict>
      <key>NSAllowsArbitraryLoads</key>
-     <false/>
+     <true/>
    </dict>`,
      bug: {
        line: '<true/>',
        why: 'This turns the `https` rule off for **every** address in the app, not only for the old photos.',
        miss: 'That line is fine. Look for a change that is much bigger than the problem.',
        missAt: {
          '3.1.1': 'Raising the version for a release is normal. Look further down.',
          '<string>42</string>': 'A new upload needs a new build number, so this is right.',
          'NSAllowsArbitraryLoads': 'You are very close. This key was there before. Which line changes what it does?',
        },
      },
      questions: [
        {
          ask: 'What can happen to someone who uses this app on café Wi-Fi?',
          right: 2,
          options: [
            ['Nothing, only photos use `http`', 'Today, maybe. But any part of the app may now use `http`, and iOS won’t warn you.'],
            ['The photos load slower', 'The speed is about the same. The problem is who can read along.'],
            ['Someone on the same network can read or change what is sent over `http`', '`http` is like a postcard. The rule was there to stop that, and now it is off for the whole app.'],
          ],
        },
        {
          ask: 'The photo server can’t use `https` this month. What is the smallest safe change?',
          right: 0,
          options: [
            ['Allow `http` for that one server only, under `NSExceptionDomains`', 'One door opens for one address. The rule stays on for all the others.'],
            ['Keep `<true/>`, and remember to turn it off later', '“Later” often never comes. And Apple asks for a reason when you turn the rule off.'],
            ['Delete the whole `NSAppTransportSecurity` part', 'Then the normal rule applies, and the old photos are blocked again.'],
          ],
        },
      ],
      takeaway: 'when `Info.plist` changes, ask: **“does this open one door, or all of them?”** And check that every new camera or microphone feature brings its text.',
    },
  ],
  recap: {
    points: [
      '`Info.plist` is a list of keys and values that iOS reads about your app.',
      'Touch the camera, microphone or photos without a usage text, and iOS closes the app.',
      'The version (`CFBundleShortVersionString`) is for people. The build number (`CFBundleVersion`) goes up with every upload.',
      'The bundle ID is the identity of your app. A new one means a new app.',
      'Keep the `https` rule on. If you must bend it, do it for one server.',
    ],
    explain: {
      ask: 'A tester says: “The app closes as soon as I tap the camera button. No error, nothing.” What is your first guess?',
      answer:
        'My first guess is a missing line in Info.plist. Before an app may use the camera, iOS wants a sentence that tells people why. The key is called NSCameraUsageDescription. If it isn’t there, iOS doesn’t show a question. It closes the app. I would add the key with a clear sentence, build again and install it. The device log would confirm it, because iOS names the missing key there.',
    },
    sources: [
      { title: 'Apple: Information Property List', url: 'https://developer.apple.com/documentation/bundleresources/information-property-list' },
      { title: 'Apple: Requesting access to protected resources', url: 'https://developer.apple.com/documentation/uikit/requesting-access-to-protected-resources' },
      { title: 'Apple: Preventing insecure network connections', url: 'https://developer.apple.com/documentation/security/preventing-insecure-network-connections' },
      { title: 'Apple: Managing your app’s information property list values', url: 'https://developer.apple.com/documentation/bundleresources/managing-your-app-s-information-property-list' },
      { title: 'App Store Connect: Upload builds', url: 'https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds' },
    ],
    versions: 'Checked with the React Native 0.89 template and the iOS 27 SDK. In pure Swift projects Xcode often makes this file from build settings, so you may not see it there. React Native apps have a real `Info.plist`.',
  },
};
