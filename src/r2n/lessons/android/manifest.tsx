import { useState } from 'react';
import { Badge, Choice, CodeLines, Item, Note, Phone, Rich, Side, Sides, SystemDialog } from '../../kit';
import { findAll, parseXml, type XmlNode } from '../../kit/text';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

const LINES = ['None', 'INTERNET', 'LAUNCHER', 'exported'] as const;
type Line = (typeof LINES)[number];
const SNIPPET: { text: string; line?: Line }[] = [
  { text: '<manifest>' },
  { text: '  <uses-permission android:name="…INTERNET" />', line: 'INTERNET' },
  { text: '  <activity' },
  { text: '    android:exported="true"', line: 'exported' },
  { text: '    android:name=".MainActivity">' },
  { text: '    <intent-filter>' },
  { text: '      <action android:name="…MAIN" />' },
  { text: '      <category android:name="…LAUNCHER" />', line: 'LAUNCHER' },
  { text: '    </intent-filter>' },
  { text: '  </activity>' },
  { text: '</manifest>' },
];
const SAYS: Record<Line, string> = {
  None: 'Every line is there. The app installs, has an icon, and can load data.',
  INTERNET: '**The app opens, but every request fails.** Android doesn’t let it use the network.',
  LAUNCHER: '**The app is installed, but it has no icon.** Nothing tells Android which screen is the front door.',
  exported: '**The app can’t be installed.** A screen with an intent filter must say if others may open it. This one says nothing.',
};

function Watch({ done }: WatchProps) {
  const [gone, setGone] = useState<Line>('None');
  const [seen, setSeen] = useState<Line[]>([]);
  const remove = (line: Line) => {
    const all = [...new Set([...seen, line])];
    setGone(line);
    setSeen(all);
    if (LINES.every((one) => one === 'None' || all.includes(one))) done();
  };
  const inApp = gone === 'None' || gone === 'INTERNET';
  return (
    <Sides>
      <Side label="The phone, after a new install">
        <Phone
          os="android"
          title={inApp ? 'Recipes' : undefined}
          label="Android phone"
          height={225}
          overlay={gone === 'exported' ? <SystemDialog title="App not installed" body="Recipes could not be installed." /> : undefined}
        >
          {gone === 'None' && (
            <>
              <Item title="Tomato soup" sub="20 minutes" />
              <Item title="Lemon cake" sub="1 hour" />
            </>
          )}
          {gone === 'INTERNET' && <Item title="Can’t load recipes" sub="Network request failed" tone="bad" />}
          {!inApp && (
            <div className="grid flex-1 grid-cols-3 content-center justify-items-center gap-3">
              {['Clock', 'Notes', 'Maps', 'Music', 'Mail'].map((name) => (
                <div key={name} className="grid justify-items-center gap-1 text-xs text-soft">
                  <div className="size-11 rounded-2xl bg-muted" />
                  {name}
                </div>
              ))}
              <div className="grid justify-items-center gap-1 text-xs text-bad">
                <div className="grid size-11 place-items-center rounded-2xl border-2 border-dashed border-bad-line text-base">?</div>
                Recipes
              </div>
            </div>
          )}
        </Phone>
        <Note live tone={gone === 'None' ? 'good' : 'bad'} className="min-h-[104px] sm:min-h-[84px]">
          <Rich>{SAYS[gone]}</Rich>
        </Note>
      </Side>
      <Side label="AndroidManifest.xml">
        <Choice label="Which line do we remove?" options={LINES} value={gone} onChange={remove} />
        <CodeLines
          lang="xml"
          numbers={false}
          code={SNIPPET.map((one) => one.text).join('\n')}
          renderLine={(line, i) => (SNIPPET[i].line === gone ? <span className="bg-bad-bg text-bad line-through">{line}</span> : undefined)}
        />
      </Side>
    </Sides>
  );
}

const NAME = 'android:name';
const short = (value = '') => value.split('.').at(-1);
/** What we can read from a manifest, however it is laid out. */
function read(text: string) {
  const xml = parseXml(text);
  if (!xml.ok) return { ok: false as const, message: xml.message };
  const { root } = xml;
  if (!root.attrs['xmlns:android']) return { ok: false as const, message: 'Keep `xmlns:android="..."` in the first tag. Without it, Android doesn’t know what `android:` means.' };
  const app = root.children.find((node) => node.tag === 'application');
  const activity = app?.children.find((node) => node.tag === 'activity' && short(node.attrs[NAME]) === 'MainActivity');
  const has = (filter: XmlNode, tag: string, name: string) => filter.children.some((node) => node.tag === tag && node.attrs[NAME] === name);
  const filters = activity?.children.filter((node) => node.tag === 'intent-filter') ?? [];
  const front = filters.some((filter) => has(filter, 'action', 'android.intent.action.MAIN') && has(filter, 'category', 'android.intent.category.LAUNCHER'));
  return { ok: true as const, root, activity, filters, front };
}
const inManifest = (text: string, check: (found: Extract<ReturnType<typeof read>, { ok: true }>) => true | string) => {
  const found = read(text);
  return found.ok ? check(found) : found.message;
};

export const lesson: Lesson = {
  id: 'manifest',
  goal: 'read an `AndroidManifest.xml` line by line, and spot a line that breaks the app or opens a door to strangers.',
  words: [
    ['Manifest', 'The file `AndroidManifest.xml`. Android reads it before it runs any of your code.'],
    ['Permission', 'Something the app must ask for, like the internet or the microphone.'],
    ['Intent', 'A message that says “somebody wants to do this”. A tap on your icon sends one.'],
    ['Intent filter', 'The list of messages a screen wants to receive.'],
    ['Exported', 'Other apps, and Android’s home screen, may open this screen.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Remove a line, break the app',
      intro: 'The manifest is a form that you hand to Android. Remove **one line at a time** and look at the phone. Try all three.',
      View: Watch,
      takeaway: 'Android trusts the manifest, not your code. No line for the internet means no internet. No `LAUNCHER` means no icon. And a screen with an intent filter must say whether others may open it.',
      simulated: 'This is a model, and the manifest is shortened. A real app shows its own error text. `exported` must be written for apps that target Android 12 or higher. New build tools check it too, so usually the build stops first.',
    },
    codeStep({
      title: 'Here is the working file',
      intro: 'This is the manifest of a recipe app, a little shorter than the one in a new React Native project. Pick a moment and see **which lines Android looks at**.',
      file: 'AndroidManifest.xml',
      lang: 'xml',
      code: `
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

  <uses-permission android:name="android.permission.INTERNET" />

  <application
    android:name=".MainApplication"
    android:label="@string/app_name"
    android:usesCleartextTraffic="\${usesCleartextTraffic}">

    <activity
      android:name=".MainActivity"
      android:launchMode="singleTask"
      android:exported="true">

      <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
      </intent-filter>
    </activity>
  </application>
</manifest>`,
      controls: { moment: choice('What happens on the phone', ['The app is installed', 'The icon is tapped', 'A picture loads from http://']) },
      frames: ({ moment }) => {
        if (moment === 'The app is installed') {
          return [
            { at: '<manifest', say: 'Android opens the file. The long `xmlns` part only says what the short word `android:` means.' },
            { at: '<uses-permission', say: 'The app wants the internet. That is a small permission: Android gives it without asking the user. The camera also needs a line here, **and** a question later.', vars: { internet: 'allowed' } },
            { at: 'android:label', say: 'The name for people. `@string/app_name` means: look in `strings.xml` for `app_name`.', vars: { internet: 'allowed', name: 'Recipes' } },
            { at: ['android.intent.action.MAIN', 'android.intent.category.LAUNCHER'], say: 'These two belong together. `MAIN` means “this is a starting point”. `LAUNCHER` means “show it on the home screen”. So the app gets an icon.', vars: { internet: 'allowed', name: 'Recipes', icon: 'yes' } },
          ];
        }
        if (moment === 'The icon is tapped') {
          return [
            { at: 'android.intent.category.LAUNCHER', say: 'The home screen sends a message: “open the front door of Recipes”. This filter accepts it, so its activity is chosen.' },
            { at: 'android:exported="true"', say: 'The home screen is another app. It may only open this screen because `exported` is true.', vars: { 'may others open it?': 'yes' } },
            { at: '".MainApplication"', say: 'First Android makes the application. The dot means “inside my own package”, so this is `com.recipes.MainApplication`.', vars: { 'may others open it?': 'yes', class: 'MainApplication' } },
            { at: 'android:launchMode', say: 'Is there already a `MainActivity`? With `singleTask`, Android goes back to that one. It doesn’t stack a second copy on top.', vars: { 'may others open it?': 'yes', class: 'MainActivity' } },
          ];
        }
        return [
          { at: '<uses-permission', say: 'The app may use the internet, so far so good.', vars: { internet: 'allowed' } },
          { at: 'usesCleartextTraffic', say: 'But the address starts with `http://`, without the s. That is **cleartext**: anyone on the same Wi-Fi can read it. This line decides if it is allowed.', vars: { internet: 'allowed' } },
          { at: 'usesCleartextTraffic', say: 'React Native fills in the `${...}` part when it builds. Debug build: `true`, because Metro on your computer uses http. Release build: `false`.', vars: { internet: 'allowed', debug: 'loads', release: 'blocked' } },
        ];
      },
      more: {
        title: 'What about the other lines in my manifest?',
        body: '`android:configChanges` lists changes, like rotating the phone, that the activity handles without starting over. `android:windowSoftInputMode="adjustResize"` makes room for the keyboard. `android:allowBackup="false"` keeps the app’s data out of backups. Libraries bring their own manifests too: the build merges them all into one.',
      },
      simulated: 'We show the lines in the order that matters. Android reads the whole file at once when it installs the app.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'Pictures from `http://old-server.example` work on your computer, but not for people who got the app from the store. Why?',
          right: 1,
          options: [
            ['The store removes the internet permission', 'The store doesn’t change your permissions. Other requests would fail too.'],
            ['The release build blocks `http://`', '`usesCleartextTraffic` is true for debug and false for release. Use `https://`.'],
            ['Their phones are too old', 'It is the newer rule that blocks it. Old Android versions were less strict.'],
          ],
        },
        {
          ask: 'You add `<uses-permission android:name="android.permission.CAMERA" />`. Can the app take a picture now?',
          right: 2,
          options: [
            ['Yes, the line is enough', 'It is for small permissions like the internet. The camera is private, so people must agree.'],
            ['No, the store has to approve it first', 'The store may check your app, but the phone decides here. It asks the user.'],
            ['No, the app must also ask while it runs', 'The line only means “I may want to ask”. The user still has to say yes.'],
          ],
        },
        {
          ask: 'You change the manifest, and press `r` in Metro. What changes on the phone?',
          right: 0,
          options: [
            ['Nothing, until you build and install again', 'Android read the manifest when the app was installed. A JS reload doesn’t touch it.'],
            ['The new permission works right away', 'Permissions come from the installed app, and that one is still the old build.'],
            ['Android asks you to approve the new manifest', 'There is no such question. The manifest is part of the app file.'],
          ],
        },
        {
          ask: 'An activity has **no** intent filter and says nothing about `exported`. Can another app open it?',
          right: 1,
          options: [
            ['Yes, screens are open by default', 'Without a filter the default is false. That is the safe choice.'],
            ['No, it is private by default', 'With no filter and no `exported`, only your own app can open it.'],
            ['Only when both apps come from the same store', 'The store doesn’t matter. Android looks at `exported`.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A gym app scans a code at the door, so it needs the **camera**. It also needs an icon on the home screen. Fill in the four missing words.',
      file: 'AndroidManifest.xml',
      lang: 'xml',
      code: `
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

  <[[tag]] android:name="android.permission.CAMERA" />

  <application android:label="Gym">
    <activity
      android:name=".MainActivity"
      android:[[door]]="true">
      <intent-filter>
        <action android:name=
          "android.intent.action.[[action]]" />
        <category android:name=
          "android.intent.category.[[icon]]" />
      </intent-filter>
    </activity>
  </application>
</manifest>`,
      gaps: {
        tag: {
          answer: 'uses-permission',
          hint: 'The tag says: this app **uses** a **permission**. Two words with a `-` between them.',
          say: (v) => (v === 'permission' ? 'That tag invents a new permission of your own. We want to **use** one that exists.' : /uses[_ ]?permission/i.test(v) ? 'Right words. Write them in small letters, with a `-` between them.' : undefined),
        },
        door: {
          answer: 'exported',
          hint: 'The home screen is another app. Which word lets others open this screen?',
          say: (v) => (v === 'enabled' ? '`enabled` turns the screen on or off for everyone. Which word is about **other apps**?' : undefined),
        },
        action: {
          answer: 'MAIN',
          hint: 'The front door of the app is its main entry. Capital letters.',
          say: (v) => (v === 'VIEW' ? '`VIEW` is for opening links. This is the front door.' : v.toLowerCase() === 'main' ? 'Yes, but in capital letters.' : undefined),
        },
        icon: {
          answer: 'LAUNCHER',
          hint: 'Another word for the home screen app, the place where you launch things. Capital letters.',
          say: (v) => (v.toLowerCase() === 'launcher' ? 'Yes, but in capital letters.' : v === 'DEFAULT' ? '`DEFAULT` is used with links. Which one puts an icon on the home screen?' : undefined),
        },
      },
      wrong: { tag: 'permission', door: 'exported', action: 'MAIN', icon: 'DEFAULT' },
      View: ({ right }) => {
        const installed = right.door;
        const icon = right.action && right.icon;
        return (
          <Phone os="android" label="Phone with the gym app" height={252}>
            <Item title="Install" sub={installed ? 'Installed' : 'exported is missing'} tone={installed ? 'good' : 'bad'} />
            <Item title="Icon on the home screen" sub={icon ? 'There it is' : 'No front door yet'} tone={icon ? 'good' : 'bad'} />
            <Item title="Camera" sub={right.tag ? 'May ask the user' : 'Can’t even ask'} tone={right.tag ? 'good' : 'bad'} />
          </Phone>
        );
      },
      passed: 'The gym app installs, has an icon, and is allowed to ask for the camera.',
      simulated: 'We compare your words with the right ones. The phone is a drawing.',
    },
    {
      kind: 'text',
      title: 'Now write it yourself',
      task: 'Finish the manifest of a voice note app. **1.** It needs the permission `android.permission.RECORD_AUDIO`. **2.** `MainActivity` needs an icon on the home screen: an intent filter with `MAIN` and `LAUNCHER`. **3.** The home screen must be able to open it. **4.** A second tap on the icon must go back to the same activity: give it the launch mode `singleTask`.',
      file: 'AndroidManifest.xml',
      lang: 'xml',
      starter: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">

  <uses-permission android:name="android.permission.INTERNET" />

  <application
    android:name=".MainApplication"
    android:label="@string/app_name">

    <activity android:name=".MainActivity">

    </activity>
  </application>
</manifest>
`,
      answer: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">

  <uses-permission android:name="android.permission.INTERNET" />
  <uses-permission android:name="android.permission.RECORD_AUDIO" />

  <application
    android:name=".MainApplication"
    android:label="@string/app_name">

    <activity
      android:name=".MainActivity"
      android:launchMode="singleTask"
      android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
      </intent-filter>
    </activity>
  </application>
</manifest>
`,
      alts: [
        `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android='http://schemas.android.com/apk/res/android'>
  <application android:name=".MainApplication" android:label="@string/app_name">
    <activity android:exported='true' android:name="com.voicenotes.MainActivity" android:launchMode='singleTask'>
      <intent-filter>
        <category android:name="android.intent.category.LAUNCHER"></category>
        <action android:name="android.intent.action.MAIN"></action>
      </intent-filter>
    </activity>
  </application>
  <uses-permission android:name="android.permission.RECORD_AUDIO"/>
  <uses-permission android:name="android.permission.INTERNET"/>
</manifest>`,
      ],
      wrong: [
        `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <uses-permission android:name="android.permission.INTERNET" />
  <application android:name=".MainApplication" android:label="@string/app_name">
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <activity android:name=".MainActivity" android:launchMode="singleTask" android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
      </intent-filter>
    </activity>
  </application>
</manifest>`,
        `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <uses-permission android:name="android.permission.RECORD_AUDIO" />
  <application android:name=".MainApplication" android:label="@string/app_name">
    <activity android:name=".MainActivity" android:launchMode="singleTask">
      <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
      </intent-filter>
    </activity>
  </application>
</manifest>`,
      ],
      hints: [
        'The permission is one line, right under the `INTERNET` one. Copy it and change the last word.',
        'Inside `<activity>`, before its closing `>`, add `android:launchMode="singleTask"` and `android:exported="true"`.',
        'Between `<activity ...>` and `</activity>` goes `<intent-filter>` with two lines: an `<action>` with `android.intent.action.MAIN`, and a `<category>` with `android.intent.category.LAUNCHER`.',
      ],
      checks: [
        {
          name: 'It may ask for the microphone',
          test: (text) =>
            inManifest(text, ({ root }) => {
              const name = 'android.permission.RECORD_AUDIO';
              if (root.children.some((node) => node.tag === 'uses-permission' && node.attrs[NAME] === name)) return true;
              if (findAll(root, 'uses-permission').some((node) => node.attrs[NAME] === name)) return 'The line is there, but inside another tag. Permissions go directly inside `<manifest>`, next to `<application>`.';
              if (root.children.some((node) => node.tag === 'uses-permission' && node.attrs[NAME] === 'RECORD_AUDIO')) return 'Write the full name: `android.permission.RECORD_AUDIO`.';
              return 'Add a `<uses-permission>` line for `android.permission.RECORD_AUDIO`.';
            }),
        },
        {
          name: 'It has an icon on the home screen',
          test: (text) =>
            inManifest(text, ({ activity, filters, front }) => {
              if (!activity) return 'Keep the activity called `.MainActivity` inside `<application>`.';
              if (front) return true;
              if (filters.length === 0) return 'Add an `<intent-filter>` between `<activity ...>` and `</activity>`.';
              return 'The filter needs both: the action `android.intent.action.MAIN` and the category `android.intent.category.LAUNCHER`.';
            }),
        },
        {
          name: 'The home screen may open it',
          test: (text) =>
            inManifest(text, ({ activity }) => {
              const value = activity?.attrs['android:exported'];
              if (value === undefined) return 'Add `android:exported` to the activity. With a filter, Android wants an answer.';
              return value === 'true' || `\`exported\` is “${value}”. The home screen is another app, so it must be “true”.`;
            }),
        },
        {
          name: 'A second tap goes back to the same activity',
          test: (text) =>
            inManifest(text, ({ activity }) => {
              const value = activity?.attrs['android:launchMode'];
              if (value === undefined) return 'Add `android:launchMode="singleTask"` to the activity.';
              return value === 'singleTask' || `The launch mode is “${value}”. The task asks for “singleTask”.`;
            }),
        },
      ],
      View: ({ passed, done }) => {
        const icon = passed.includes('It has an icon on the home screen') && passed.includes('The home screen may open it');
        const mic = passed.includes('It may ask for the microphone');
        return (
          <Phone os="android" title={done ? 'Voice notes' : undefined} label="Voice note app" height={232}>
            <Item title="Icon" sub={icon ? 'On the home screen' : 'Not on the home screen'} tone={icon ? 'good' : 'bad'} />
            <Item title="Microphone" sub={mic ? 'The app may ask' : 'The app can’t ask'} tone={mic ? 'good' : 'bad'} right={done ? <Badge tone="good">Ready</Badge> : undefined} />
          </Phone>
        );
      },
      passed: 'A real, working manifest. Every line you added answers one question that Android asks before it runs your code.',
      simulated: 'We really read your XML and check its parts. The full build also checks things we don’t look at.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Fix the manifest for new Android versions', body: 'Android 12 and higher want `exported` on activities, so I added it to all of them. I also added the permission for notifications.' },
      file: 'AndroidManifest.xml',
      lang: 'xml',
      diff: `
    <uses-permission android:name="android.permission.INTERNET" />
+   <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <application android:name=".MainApplication">
      <activity
        android:name=".MainActivity"
+       android:exported="true"
        android:launchMode="singleTask">
        <intent-filter>
          <action android:name="android.intent.action.MAIN" />
          <category android:name="android.intent.category.LAUNCHER" />
        </intent-filter>
      </activity>
-     <activity android:name=".DeleteAccountActivity" />
+     <activity
+       android:name=".DeleteAccountActivity"
+       android:exported="true" />
    </application>`,
      bug: {
        line: 'android:exported="true" />',
        why: 'This screen has no intent filter, so it was private. Now any app on the phone can open **Delete account** directly.',
        miss: 'That line is fine. Look for a screen that no other app should ever open.',
        missAt: {
          '".DeleteAccountActivity"': 'You found the right screen. Which line changes who may open it?',
          '".MainActivity"': 'This is the front door. The home screen has to open it, so `exported="true"` is right.',
          POST_NOTIFICATIONS: 'This only lets the app ask later. Look at the activities.',
        },
      },
      questions: [
        {
          ask: 'What can go wrong for a user?',
          right: 2,
          options: [
            ['The app can’t be installed', 'It installs fine. `exported` is written everywhere, so Android is happy.'],
            ['A second icon shows up on the home screen', 'An icon needs a `LAUNCHER` filter. This activity has none.'],
            ['A bad app can jump straight to the delete screen', 'It skips your menus, and whatever checks you do on the way there.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 0,
          options: [
            ['Set it to `false` for `DeleteAccountActivity`', 'Your own app can still open it. Nobody else can.'],
            ['Remove `exported` from both activities', '`MainActivity` has an intent filter. Without `exported` the app can’t be installed on Android 12 and higher.'],
            ['Add an intent filter to `DeleteAccountActivity`', 'That invites even more messages from outside. We want fewer.'],
          ],
        },
      ],
      takeaway: 'every `exported="true"` is a door in your app. **Who is supposed to come in here?** If there is no answer, make it `false`.',
    },
  ],
  recap: {
    points: [
      'Android reads the manifest before your code. What is not in it can’t happen.',
      '`MAIN` plus `LAUNCHER` in an intent filter makes the icon on the home screen.',
      '`exported="true"` means other apps can open this screen. Use it only for real doors.',
      'Private things, like the camera, need a line here **and** a question while the app runs.',
      '`http://` works in debug builds and is blocked in release builds. Use `https://`.',
    ],
    explain: {
      ask: 'A teammate says: “the images load in my debug app, but not in the release app”. What could it be?',
      answer:
        'I would first look at the address of the images. If it starts with http, without the s, Android blocks it in release builds. In the manifest there is a setting called usesCleartextTraffic. React Native sets it to true for debug builds, because Metro uses http, and to false for release builds. The right fix is to load the images over https, not to switch the setting on for everyone.',
    },
    sources: [
      { title: 'Android docs: App manifest overview', url: 'https://developer.android.com/guide/topics/manifest/manifest-intro' },
      { title: 'Android docs: the activity element', url: 'https://developer.android.com/guide/topics/manifest/activity-element' },
      { title: 'Android docs: the application element', url: 'https://developer.android.com/guide/topics/manifest/application-element' },
      { title: 'Android docs: Network security configuration', url: 'https://developer.android.com/privacy-and-security/security-config' },
    ],
    versions: 'Checked with Android 17 (API 37) and the React Native 0.89 template. `usesCleartextTraffic` is on its way out: apps that target API 38 or higher will need a network security configuration file instead.',
  },
};
