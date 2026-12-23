import { useState } from 'react';
import { Badge, Btn, Choice, Flow, Item, Note, Panel, Phone, Rich, Side, Sides, Toggle } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

const LINKS = ['https://soup.example/recipe/12', 'soup://recipe/12'] as const;
type Result = { to: 'app' | 'browser'; cold: boolean; own: boolean } | null;

function Watch({ done }: WatchProps) {
  const [link, setLink] = useState<(typeof LINKS)[number]>(LINKS[0]);
  const [verified, setVerified] = useState(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<Result>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const change = (run: () => void) => {
    run();
    setResult(null);
  };
  const tap = () => {
    const own = link === LINKS[1];
    const to = own || verified ? 'app' : 'browser';
    setResult({ to, cold: !running, own });
    const all = [...new Set([...seen, to])];
    setSeen(all);
    if (all.length === 2) done();
  };
  const nodes = [
    { id: 'link', title: 'Link', sub: 'tapped' },
    { id: 'android', title: 'Android', sub: 'who wants it?' },
    { id: 'end', title: result?.to === 'browser' ? 'Browser' : 'Soup app', sub: result ? (result.to === 'browser' ? 'shows the website' : 'shows recipe 12') : 'maybe', tone: result?.to === 'browser' ? ('warn' as const) : ('good' as const) },
  ];
  const says = !result
    ? 'Tap the link in the message.'
    : result.to === 'browser'
      ? 'The **browser** opened. Your app wants this link too, but nobody has proved that the website is yours. Turn on the proof and tap again.'
      : `The **app** opened. ${result.own ? 'Only this app knows `soup://`, so Android has one choice.' : 'The website says that this app belongs to it.'} ${result.cold ? 'It was closed, so JS finds the link with `getInitialURL()`.' : 'It was already running, so JS gets a `url` event.'}`;
  return (
    <Sides>
      <Side label="A message from a friend">
        <Phone os="android" title={!result ? 'Messages' : result.to === 'browser' ? 'Browser' : 'Soup'} label="Android phone" height={210}>
          {!result && (
            <div className="grid gap-2 rounded-2xl border bg-muted p-3">
              <span>Try this one!</span>
              <button type="button" onClick={tap} className="min-h-11 rounded-lg border border-info-line bg-info-bg px-2 text-left text-[13px] text-info underline [overflow-wrap:anywhere]">
                {link}
              </button>
            </div>
          )}
          {result?.to === 'browser' && (
            <>
              <div className="truncate rounded-full border px-3 py-1 text-xs text-soft">soup.example/recipe/12</div>
              <Item title="Tomato soup" sub="Website" />
              <Item title="Accept cookies?" sub="Yes / No" tone="warn" />
            </>
          )}
          {result?.to === 'app' && <Item title="Tomato soup" sub="Recipe 12, saved offline" tone="good" right={<Badge tone="good">App</Badge>} />}
        </Phone>
        <div className="flex min-h-10 justify-center">{result && <Btn onClick={() => setResult(null)}>Back to the message</Btn>}</div>
      </Side>
      <Side label="What Android does">
        <Note live tone={!result ? 'plain' : result.to === 'app' ? 'good' : 'warn'} className="min-h-[108px]">
          <Rich>{says}</Rich>
        </Note>
        <Panel>
          <Choice label="The link" options={LINKS} value={link} onChange={(next) => change(() => setLink(next))} />
          <Toggle label="The website proves it knows the app (`assetlinks.json`)" checked={verified} onChange={(next) => change(() => setVerified(next))} />
          <Toggle label="The app is already running" checked={running} onChange={(next) => change(() => setRunning(next))} />
        </Panel>
        <div className="hidden sm:block">
          <Flow nodes={nodes} active={result ? ['link', 'android', 'end'] : 'link'} label="The way of the link" />
        </div>
      </Side>
    </Sides>
  );
}

export const lesson: Lesson = {
  id: 'intents',
  goal: 'explain why a link opens your app or the browser, and catch the link in JS both when the app was closed and when it was running.',
  words: [
    ['Intent', 'A message to Android: “somebody wants to do this”. Opening a screen or a link always starts with one.'],
    ['Deep link', 'A link that opens a certain screen inside an app.'],
    ['Scheme', 'The part of a link before `://`. An app can invent its own, like `soup://`.'],
    ['App Link', 'A normal `https` link that Android opens in your app, because your website proved that the app is yours.'],
    ['Cold start', 'The app was closed, and starts from zero. The opposite is a **warm** start.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'One link, two endings',
      intro: 'Tap the link in the phone. See who opens it. Then change one thing in **What Android does**, and tap again. Make the link open **the app**.',
      View: Watch,
      takeaway: 'A tap on a link is an **intent**. Android looks for somebody who can handle it. An `https` link goes to the browser, unless your website proves that your app may have it.',
      simulated: 'This is a model of Android 12 and higher, with one browser and one app that knows `soup://`. Users can change the choice in Settings.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'The link has arrived at the app. Now JS must catch it. There are **two doors**: one for an app that was closed, one for an app that is running.',
      file: 'App.jsx',
      lang: 'jsx',
      code: `
export default function App() {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    Linking.getInitialURL().then((first) => {
      if (first) setUrl(first);
    });

    const sub = Linking.addEventListener('url', (event) => {
      setUrl(event.url);
    });
    return () => sub.remove();
  }, []);

  return url ? <Recipe url={url} /> : <Home />;
}`,
      controls: { start: choice('How it starts', ['A link, app was closed', 'A link, app is running', 'The icon, no link']) },
      frames: ({ start }) => {
        const link = 'soup://recipe/12';
        if (start === 'A link, app is running') {
          return [
            { at: 'addEventListener', say: 'The app started a while ago, and since then it **listens**. It is in the background now.', vars: { url: 'null', screen: 'Home' } },
            { at: 'addEventListener', say: 'The user taps a link in another app. The manifest says `launchMode="singleTask"`, so Android goes back to the running `MainActivity` and hands it the new intent.', vars: { url: 'null', intent: link } },
            { at: 'setUrl(event.url)', say: 'React Native turns that into a `url` event. Our function runs, and the link goes into state.', vars: { url: link } },
            { at: 'return url ?', say: 'React draws again. Now there is a link, so the recipe shows.', vars: { url: link, screen: 'Recipe 12' } },
          ];
        }
        const cold = start === 'A link, app was closed';
        return [
          { at: 'useState(null)', say: cold ? 'The user taps a link, and the app starts from zero. JS doesn’t know about the link yet.' : 'The user taps the icon. That is an intent too, but there is no link in it.', vars: { url: 'null', screen: 'Home' } },
          { at: 'getInitialURL()', say: 'We ask: **which link started the app?** The answer comes a moment later, so it is a promise.', vars: { url: 'null', screen: 'Home' } },
          { at: 'addEventListener', say: 'We also start to listen, for links that come later. Without this line, only the first link would ever work.', vars: { url: 'null', listening: 'yes' } },
          cold
            ? { at: 'if (first)', say: 'There was a link. It goes into state.', vars: { first: link, url: link } }
            : { at: 'if (first)', say: 'No link started the app, so `first` is null and we do nothing.', vars: { first: 'null', url: 'null' } },
          { at: 'return url ?', say: cold ? 'React draws again, and the user sees the recipe.' : 'The user sees the home screen, as they should.', vars: { url: cold ? link : 'null', screen: cold ? 'Recipe 12' : 'Home' } },
        ];
      },
      View: ({ frame }) => (
        <Phone os="android" title="Soup" label="Recipe app" height={200}>
          {frame.vars?.screen === 'Recipe 12' ? <Item title="Tomato soup" sub="Recipe 12" tone="good" /> : <><Item title="All recipes" /><Item title="My shopping list" /></>}
        </Phone>
      ),
      more: {
        title: 'What does an intent look like in Kotlin?',
        body: 'There are two kinds. An **explicit** intent names the exact screen. You use it inside your own app. An **implicit** intent only says what you want, and Android finds an app for it. `Linking.openURL(url)` sends the second kind for you.',
        lang: 'kotlin',
        code: `
// explicit: open exactly this screen
startActivity(Intent(this, PlayerActivity::class.java))

// implicit: whoever can show this link
startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://soup.example")))`,
      },
      simulated: 'The code is real React Native code. Here we show its path step by step.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'An app only uses `getInitialURL()`, and never listens for `url` events. When does a link **not** work?',
          right: 1,
          options: [
            ['When the app was closed', 'That is the one case that works. The link started the app, so it is the initial URL.'],
            ['When the app is already running', 'No new start, so nobody asks again. The app comes to the front and shows the old screen.'],
            ['Only on the first day after installing', 'Time doesn’t matter. It is about closed or running.'],
          ],
        },
        {
          ask: 'You remove `launchMode="singleTask"` from the manifest. A link arrives while the app is running. What can happen?',
          right: 0,
          options: [
            ['Android opens a second copy of your window', 'The normal mode makes a new Activity for a new intent. Now there are two, and back goes from one to the other.'],
            ['The link opens in the browser', 'Who gets the link is decided by the intent filter: the list in the manifest of what a screen accepts. The launch mode comes after that.'],
            ['Nothing, it is only for speed', 'It decides if an existing window is used again. That changes what the user sees.'],
          ],
        },
        {
          ask: '`canOpenURL(\'taxi://ride\')` says no, but the taxi app **is** installed. Your app targets a new Android version. What is missing?',
          right: 2,
          options: [
            ['A permission from the user', 'There is no question to the user for this. It is about the manifest.'],
            ['The `assetlinks.json` file', 'That is for `https` links to **your own** app. Here you want to look at another app.'],
            ['The scheme `taxi` inside `<queries>` in your manifest', 'Since Android 11 your app can’t see most other apps. `<queries>` lists what you want to look for.'],
          ],
        },
        {
          ask: 'Your App Link works in the debug app, but the store version opens the browser. What do you check first?',
          right: 1,
          options: [
            ['If the link starts with `soup://`', 'Then it would not be an App Link. Those are always `https`.'],
            ['If `assetlinks.json` has the fingerprint of the key that signs the **store** version', 'A fingerprint is a short code made from a key. Debug and store builds are signed with different keys. The file must list both.'],
            ['If the user has a new phone', 'App Links have worked since Android 6. The phone is not the problem.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A museum wants `https` links to open its app. First the manifest: this intent filter says “I can show links from `museum.example`, and please **check** that the website is mine”.',
      file: 'AndroidManifest.xml',
      lang: 'xml',
      code: `
<activity
  android:name=".MainActivity"
  android:launchMode="singleTask"
  android:exported="true">
  <intent-filter android:[[check]]="true">
    <action android:name=
      "android.intent.action.[[action]]" />
    <category android:name=
      "android.intent.category.DEFAULT" />
    <category android:name=
      "android.intent.category.[[from]]" />
    <data android:scheme="http" />
    <data android:scheme="https" />
    <data android:host="[[host]]" />
  </intent-filter>
</activity>`,
      gaps: {
        check: {
          answer: 'autoVerify',
          hint: 'Android should **verify** it **auto**matically. Put the two together, the second one with a capital letter.',
          say: (v) => (v.toLowerCase() === 'autoverify' ? 'Right word. Check the capital letter in the middle.' : v === 'verify' ? 'Almost. It happens by itself, so there is a word in front.' : undefined),
        },
        action: {
          answer: 'VIEW',
          hint: 'What does somebody want to do with a link? Look at it. One word in capital letters.',
          say: (v) => (v === 'MAIN' ? '`MAIN` is for the icon on the home screen. A link asks to **view** something.' : v.toUpperCase() === 'VIEW' ? 'Yes, but in capital letters.' : undefined),
        },
        from: {
          answer: 'BROWSABLE',
          hint: 'It means: this may be opened from a **browser**. The word ends in ABLE.',
          say: (v) => (v === 'LAUNCHER' ? 'That one makes an icon on the home screen. Here the tap comes from a web page.' : v.toUpperCase() === 'BROWSABLE' ? 'Yes, but in capital letters.' : undefined),
        },
        host: {
          answer: 'museum.example',
          hint: 'Only the name of the website, without `https://` and without a path.',
          say: (v) => (v.includes('://') ? 'Leave out the `https://`. The scheme has its own lines above.' : v.includes('/') ? 'Only the name of the website, no path.' : undefined),
        },
      },
      wrong: { check: 'autoVerify', action: 'MAIN', from: 'BROWSABLE', host: 'museum.example' },
      View: ({ right }) => {
        const wants = right.action && right.from && right.host;
        const app = wants && right.check;
        return (
          <Phone os="android" title={app ? 'Museum' : 'Browser'} label="Phone after a tap on a museum link" height={292}>
            <Item title="Link" sub="https://museum.example/art/5" />
            <Item title="The app wants this link" sub={wants ? 'Yes' : 'Not yet'} tone={wants ? 'good' : undefined} />
            <Item title={app ? 'Opens in the app' : 'Opens in the browser'} sub={app ? 'If the website agrees' : wants ? 'Nobody checked the website' : 'Nobody else wants it'} tone={app ? 'good' : 'warn'} />
          </Phone>
        );
      },
      passed: 'That is your half. The other half is the file `assetlinks.json` on the website. It names the app’s ID and the fingerprint of its signing key.',
      simulated: 'We compare your words with the right ones. The real check happens when the app is installed, and it needs the file on the website.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'A gym app gets links like `gym://class/7`. Show `Class 7` for such a link, with the number from the link. It must work when the link **starts** the app, and when a link arrives while the app is **running**. Without a link, or with any other link such as `gym://help`, show `All classes`. Stop listening when the component goes away.',
      file: 'App.jsx',
      starter: `import { useEffect, useState } from 'react';
import { Linking, Text, View } from 'react-native';

export default function App() {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    // 1. which link started the app?

    // 2. listen for links that come later, and clean up
  }, []);

  // 3. 'gym://class/7' → Class 7, everything else → All classes
  return (
    <View style={{ padding: 20, paddingTop: 60 }}>
      <Text style={{ fontSize: 24 }}>All classes</Text>
    </View>
  );
}
`,
      answer: `import { useEffect, useState } from 'react';
import { Linking, Text, View } from 'react-native';

export default function App() {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    Linking.getInitialURL().then((first) => {
      if (first) setUrl(first);
    });
    const sub = Linking.addEventListener('url', (event) => {
      setUrl(event.url);
    });
    return () => sub.remove();
  }, []);

  const start = 'gym://class/';
  const title = url && url.startsWith(start)
    ? 'Class ' + url.slice(start.length)
    : 'All classes';

  return (
    <View style={{ padding: 20, paddingTop: 60 }}>
      <Text style={{ fontSize: 24 }}>{title}</Text>
    </View>
  );
}
`,
      alts: [
        `import * as React from 'react';
import { Linking, Text } from 'react-native';

function useLink() {
  const [id, setId] = React.useState();
  React.useEffect(() => {
    let alive = true;
    const open = ({ url }) => alive && setId(/^gym:\\/\\/class\\/(\\d+)/.exec(url ?? '')?.[1]);
    const sub = Linking.addEventListener('url', open);
    (async () => {
      const url = await Linking.getInitialURL();
      open({ url });
    })();
    return () => { alive = false; sub.remove(); };
  }, []);
  return id;
}
export default function App() {
  const id = useLink();
  return id ? <Text>{\`Class \${id}\`}</Text> : <Text>All classes</Text>;
}`,
      ],
      wrong: [
        `import { useEffect, useState } from 'react';
import { Linking, Text } from 'react-native';
export default function App() {
  const [url, setUrl] = useState(null);
  useEffect(() => { Linking.getInitialURL().then(setUrl); }, []);
  return <Text>{url && url.includes('class/') ? 'Class ' + url.split('/').pop() : 'All classes'}</Text>;
}`,
        `import { useEffect, useState } from 'react';
import { Linking, Text } from 'react-native';
export default function App() {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    Linking.getInitialURL().then(setUrl);
    Linking.addEventListener('url', (event) => setUrl(event.url));
  }, []);
  return <Text>{url && url.includes('class/') ? 'Class ' + url.split('/').pop() : 'All classes'}</Text>;
}`,
      ],
      hints: [
        'The first door: `Linking.getInitialURL().then((first) => { if (first) setUrl(first); });`',
        'The second door: `const sub = Linking.addEventListener(\'url\', (event) => setUrl(event.url));` and at the end of the effect `return () => sub.remove();`',
        'For the title: `url.startsWith(\'gym://class/\')` tells you if it is a class link. `url.split(\'/\').pop()` gives the part after the last slash.',
      ],
      run: {
        env: 'rn',
        preview: `
import { View, Text, Pressable } from 'react-native';
function Preview() {
  const [life, setLife] = React.useState(1);
  const Screen = typeof App === 'function' ? App : null;
  const buttons = [
    ['Start with gym://class/7', () => { phone.setInitialUrl('gym://class/7'); setLife(life + 1); }],
    ['Start with the icon', () => { phone.setInitialUrl(null); setLife(life + 1); }],
    ['While running: gym://class/3', () => phone.openUrl('gym://class/3')],
    ['While running: gym://help', () => phone.openUrl('gym://help')],
  ];
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>{Screen ? <Screen key={life} /> : null}</View>
      <View style={{ padding: 10, gap: 6, backgroundColor: '#eee' }}>
        {buttons.map(([label, run]) => (
          <Pressable key={label} accessibilityRole="button" onPress={run} style={{ padding: 9, borderRadius: 8, backgroundColor: '#333' }}>
            <Text style={{ textAlign: 'center', color: 'white' }}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}`,
        checks: [
          {
            name: 'The icon opens All classes',
            run: async (t) => {
              await t.render();
              const text = await t.text();
              t.expect(text.includes('All classes'), `No link started the app. It shows “${text}”, but it should show “All classes”.`);
            },
          },
          {
            name: 'A link starts the app',
            run: async (t) => {
              await t.eval(`phone.setInitialUrl('gym://class/7')`);
              await t.render();
              const text = await t.text();
              t.expect(text.includes('Class 7'), `The app was closed, and \`gym://class/7\` started it. It shows “${text}”, but it should show “Class 7”.`);
            },
          },
          {
            name: 'A link arrives while the app is running',
            run: async (t) => {
              await t.render();
              await t.eval(`phone.openUrl('gym://class/31')`);
              let text = await t.text();
              t.expect(text.includes('Class 31'), `The app was running when \`gym://class/31\` came in. It shows “${text}”, but it should show “Class 31”.`);
              await t.eval(`phone.openUrl('gym://class/4')`);
              text = await t.text();
              t.expect(text.includes('Class 4'), `A second link came in, \`gym://class/4\`. It shows “${text}”.`);
            },
          },
          {
            name: 'Other links show All classes',
            run: async (t) => {
              await t.render();
              await t.eval(`phone.openUrl('gym://help')`);
              const text = await t.text();
              t.expect(text.includes('All classes'), `For \`gym://help\` it shows “${text}”. That is not a class, so show “All classes”.`);
            },
          },
          {
            name: 'It stops listening at the end',
            run: async (t) => {
              await t.render();
              const during = Number(await t.eval('phone.listenerCount()'));
              t.expect(during > 0, 'Nobody is listening for links yet.');
              await t.unmount();
              const after = Number(await t.eval('phone.listenerCount()'));
              t.expect(after === 0, 'The component is gone, but its listener is still there. Return a cleanup with `sub.remove()`.');
            },
          },
        ],
      },
      passed: 'Both doors are open. Try all four buttons in the preview: cold, warm, right and wrong links.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Support soup:// links', body: 'Our `https` links already open the app. The team also wants short `soup://` links for the poster. I added the scheme to the filter we already have, so there is less XML.' },
      file: 'AndroidManifest.xml',
      lang: 'xml',
      diff: `
    <activity
      android:name=".MainActivity"
      android:launchMode="singleTask"
      android:exported="true">
+     <!-- Links from the website and from the poster -->
      <intent-filter android:autoVerify="true">
        <action android:name="android.intent.action.VIEW" />
        <category android:name="android.intent.category.DEFAULT" />
        <category android:name="android.intent.category.BROWSABLE" />
        <data android:scheme="http" />
        <data android:scheme="https" />
+       <data android:scheme="soup" />
        <data android:host="soup.example" />
      </intent-filter>
    </activity>`,
      bug: {
        line: 'android:scheme="soup"',
        why: 'This filter is the one Android **verifies** against the website. Only `http` and `https` belong in it. Another scheme in here prevents the check.',
        miss: 'That line was fine before this PR, and it still is. Which new line changes what this filter means?',
        missAt: {
          'Links from the website': 'Comments are ignored. Look at what was added inside the filter.',
          autoVerify: 'This line is right, and important. What was put into the filter that Android can’t verify?',
        },
      },
      questions: [
        {
          ask: 'What happens to the `https` links that worked before?',
          right: 2,
          options: [
            ['Nothing, the lines for them didn’t change', 'All `data` lines in one filter are mixed together. A new one changes the whole filter.'],
            ['They open the app two times', 'There is still one activity, and it is `singleTask`.'],
            ['They can open in the browser again', 'If the check doesn’t pass, Android treats them as normal web links.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 0,
          options: [
            ['Give `soup://` its own `<intent-filter>`, without `autoVerify`', 'Two filters, two promises. The website check only sees `http` and `https`.'],
            ['Remove `autoVerify="true"`', 'Then no `https` link is ever checked, and they all go to the browser.'],
            ['Remove the `https` line', 'That throws away the links that worked.'],
          ],
        },
      ],
      takeaway: 'all `<data>` lines in one filter are mixed. **One kind of link, one filter.** After a change, test an `https` link again.',
    },
  ],
  recap: {
    points: [
      'An intent is a message. Explicit means “this screen”, implicit means “whoever can do this”.',
      '`https` links open the browser, unless `autoVerify` and `assetlinks.json` prove that the app is yours.',
      'App was closed: `Linking.getInitialURL()`. App is running: the `url` event. You need both.',
      '`singleTask` sends a new link to the running `MainActivity` instead of making a second one.',
      'To ask if another app is there with `canOpenURL`, list its scheme in `<queries>`. `openURL` works without it.',
    ],
    explain: {
      ask: 'A tester says: “the link in the email opens the app, but always on the home screen”. What questions do you ask?',
      answer:
        'First I ask if the app was already open. If it only goes wrong when the app is running, we probably forgot to listen for the url event, and only look at the link that started the app. If it goes wrong when the app was closed, I check that we call getInitialURL and use its answer. The good news is that Android already sends the link to our app. So the manifest works, and the problem is in our JavaScript.',
    },
    sources: [
      { title: 'React Native docs: Linking', url: 'https://reactnative.dev/docs/linking' },
      { title: 'Android docs: Create deep links', url: 'https://developer.android.com/training/app-links/create-deeplinks' },
      { title: 'Android docs: Add App Links', url: 'https://developer.android.com/training/app-links/add-applinks' },
      { title: 'Android docs: Website associations', url: 'https://developer.android.com/training/app-links/configure-assetlinks' },
      { title: 'Android docs: Package visibility', url: 'https://developer.android.com/training/package-visibility' },
    ],
    versions: 'Unverified web links go to the browser since Android 12. `<queries>` is needed since Android 11. Checked with Android 17 and React Native 0.89.',
  },
};
