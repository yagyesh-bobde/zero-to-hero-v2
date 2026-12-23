import { useState } from 'react';
import { Btn, CodeLines, Item, Log, Phone, Row, cn, type LogLine } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

type Place = 'closed' | 'list' | 'lake' | 'forest';
const PLACE = { lake: 'Lake walk', forest: 'Forest walk' };

function TrailPhone({ label, place, wrong }: { label: string; place: Place; wrong: boolean }) {
  return (
    <div className="grid min-w-0 content-start gap-2">
      <div className="text-center text-sm font-medium">{label}</div>
      <Phone title={place === 'closed' ? undefined : place === 'list' ? 'Trails' : 'Trail'} label={label} height={190}>
        {place === 'closed' ? (
          <div className="grid flex-1 place-items-center text-center text-soft">App is closed</div>
        ) : place === 'list' ? (
          <Item title="All trails" sub="12 trails" />
        ) : (
          <div className={cn('grid flex-1 place-items-center rounded-xl border p-2 text-center font-medium', wrong ? 'border-bad-line bg-bad-bg text-bad' : 'border-good-line bg-good-bg text-good')}>{PLACE[place]}</div>
        )}
      </Phone>
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [link, setLink] = useState<'lake' | 'forest' | null>(null);
  const [first, setFirst] = useState<Place>('closed');
  const [lost, setLost] = useState(false);
  const [log, setLog] = useState<LogLine[]>([]);
  const running = first !== 'closed';
  const tap = (next: 'lake' | 'forest') => {
    setLink(next);
    if (!running) {
      setFirst(next);
      setLog([...log, `# trails://${next}, the app was closed`, 'iOS starts the app with the link.', { text: 'Both: getInitialURL() gives the link.', tone: 'good' }]);
      if (lost) done();
      return;
    }
    const missed = next !== first;
    if (missed) setLost(true);
    setLog([
      ...log,
      `# trails://${next}, the app was running`,
      'iOS tells the running app about the link.',
      { text: 'App 1: nobody listens. The link is lost.', tone: 'bad' },
      { text: 'App 2: the “url” event brings the link.', tone: 'good' },
    ]);
  };
  const close = () => {
    setFirst('closed');
    setLink(null);
    setLog([...log, '# You close both apps']);
  };
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-4">
      <div className="rounded-xl border bg-muted/50 p-3">
        <p className="mb-2 text-sm">
          <strong>Ana:</strong> Which walk do you like more?
        </p>
        <Row>
          <Btn size="sm" variant="primary" className="font-mono" onClick={() => tap('lake')}>
            trails://lake
          </Btn>
          <Btn size="sm" variant="primary" className="font-mono" onClick={() => tap('forest')}>
            trails://forest
          </Btn>
          <Btn size="sm" onClick={close} disabled={!running}>
            Close the apps
          </Btn>
        </Row>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <TrailPhone label="1. Asks at the start" place={first} wrong={first !== link} />
        <TrailPhone label="2. Also listens" place={link ?? 'closed'} wrong={false} />
      </div>
      <Log label="The way of the link" lines={log} empty="Tap a link in the message." height={125} />
    </div>
  );
}

const NATIVE = {
  plist: {
    label: 'Info.plist',
    lang: 'xml' as const,
    code: `<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>trails</string>
    </array>
  </dict>
</array>`,
  },
  start: {
    label: 'SceneDelegate.swift, at the start',
    lang: 'swift' as const,
    code: `reactNativeFactory?.startReactNative(
  withModuleName: "Trails",
  in: window,
  connectionOptions: connectionOptions
)`,
  },
  open: {
    label: 'SceneDelegate.swift, while running',
    lang: 'swift' as const,
    code: `func scene(
  _ scene: UIScene,
  openURLContexts URLContexts:
    Set<UIOpenURLContext>
) {
  RCTLinkingManager.scene(
    scene, openURLContexts: URLContexts)
}`,
  },
};

const HEAD = `import { useEffect, useState } from 'react';
import { Linking, Text, View } from 'react-native';
`;

export const lesson: Lesson = {
  id: 'url-schemes',
  goal: 'open the right screen from a link like `trails://lake`, and know why such a link is not safe for secrets.',
  words: [
    ['URL scheme', 'The part of a link before `://`. An app can pick its own, like `trails://`.'],
    ['Deep link', 'A link that opens one certain screen in an app, not only the app.'],
    ['Cold start', 'The app was not running. The link starts it.'],
    ['Warm start', 'The app was already running, maybe behind another app. The link brings it to the front.'],
    ['RCTLinkingManager', 'The native part of React Native that hands links to `Linking` in your JS.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The second link gets lost',
      intro: 'Two trail apps get the same links. Tap **trails://lake**, then **trails://forest**. Look at both phones. After that, close the apps and tap a link again.',
      View: Watch,
      takeaway: 'A link comes in **two ways**. If the app was closed, you must **ask** for the link at the start. If the app is running, you must **listen** for it. An app that does only one of them looks fine in half of your tests.',
      simulated: 'This is a model with two copies of the app side by side. A real iPhone would open one app per scheme.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'The JS is short. But the link passes through **two native files** before it gets here. We show you the right one at each line. Pick how the app was before the tap.',
      file: 'App.jsx',
      lang: 'jsx',
      code: `
export default function App() {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    Linking.getInitialURL().then(setUrl);

    const sub = Linking.addEventListener('url', (event) => {
      setUrl(event.url);
    });
    return () => sub.remove();
  }, []);

  if (url === null) return <AllTrails />;

  const place = url.split('://')[1];
  return <Trail name={place} />;
}`,
      controls: { app: choice('Before the tap, the app was', ['Closed', 'Running']) },
      frames: ({ app }) =>
        app === 'Closed'
          ? [
              { at: 'function App()', say: 'Somebody taps `trails://lake`. iOS looks for an app with `trails` in its `Info.plist`. It finds ours and starts it.', vars: { url: 'null' } },
              { at: 'if (url === null)', say: 'Your component draws for the first time. It doesn’t know the link yet, so it shows the list.', vars: { url: 'null' } },
              { at: 'getInitialURL()', say: 'Now we **ask**: which link started this app? The answer comes from the `connectionOptions` that iOS gave to the SceneDelegate.', vars: { url: 'null' } },
              { at: "addEventListener('url'", say: 'And we start to listen, for all links that come later. Nothing comes now.', vars: { url: 'null' } },
              { at: "url.split('://')", say: 'The answer is here, and the component draws again. We cut the link at `://` and keep the second part.', vars: { url: "'trails://lake'", place: "'lake'" } },
              { at: '<Trail name', say: 'The person sees the lake trail. If you started the app from its icon, `getInitialURL()` gives `null`, and the list stays.', vars: { url: "'trails://lake'", place: "'lake'" } },
            ]
          : [
              { at: 'function App()', say: 'The app is running and shows the list. Somebody taps `trails://lake` in a message. iOS finds `trails` in our `Info.plist`.', vars: { url: 'null' } },
              { at: "addEventListener('url'", say: 'iOS calls `openURLContexts` in the SceneDelegate. It hands the link to React Native, and that calls our listener. If those native lines are missing, JS hears **nothing**.', vars: { url: 'null' } },
              { at: 'setUrl(event.url)', say: 'The link is in `event.url`. We put it into the state.', vars: { url: "'trails://lake'" } },
              { at: "url.split('://')", say: 'The component draws again. `getInitialURL()` is not called now, because the effect runs only at the start.', vars: { url: "'trails://lake'", place: "'lake'" } },
              { at: '<Trail name', say: 'The person sees the lake trail.', vars: { url: "'trails://lake'", place: "'lake'" } },
            ],
      View: ({ frame }) => {
        const at = String(frame.at);
        const now = at.includes('function App') ? NATIVE.plist : at.includes('getInitialURL') ? NATIVE.start : at.includes('addEventListener') || at.includes('event.url') ? NATIVE.open : null;
        return (
          <div className="grid min-w-0 content-start gap-2 sm:min-h-[240px]">
            {now ? (
              <>
                <div className="text-sm text-soft">Native side: {now.label}</div>
                <CodeLines code={now.code} lang={now.lang} />
              </>
            ) : (
              <Phone title={at.includes('<Trail') ? 'Trail' : 'Trails'} label="Trail app" height={190}>
                <Item title={at.includes('<Trail') ? 'Lake' : 'All trails'} sub={at.includes('<Trail') ? '4 km, easy' : '12 trails'} tone={at.includes('<Trail') ? 'good' : undefined} />
              </Phone>
            )}
          </div>
        );
      },
      more: {
        title: 'How do I open another app from mine?',
        body: 'Call `Linking.openURL(link)`. If no app can open it, the promise fails, so catch that. There is also `canOpenURL`, which asks first. On iOS it only works for schemes that you list in `Info.plist` under `LSApplicationQueriesSchemes`. In iOS 27, Apple marks it as old and says: try to open the link and handle the failure.',
        lang: 'jsx',
        code: `try {
  await Linking.openURL('mapbuddy://lake');
} catch {
  await Linking.openURL('https://maps.example.com/lake');
}`,
      },
      simulated: 'The Swift lines are from the React Native 0.89 template, with other line breaks. We don’t run them.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'A music app has only the `getInitialURL()` part. It is open behind your messages. You tap `mytunes://song/9`. What do you see?',
          right: 1,
          options: [
            ['Song 9', 'For that, the app must listen for the `url` event. It was not started by this link.'],
            ['The music app, on the screen where you left it', 'iOS brings the app to the front, and the link gets lost. It looks as if the link was broken.'],
            ['An error from iOS', 'iOS is happy: it found the app and told it about the link. Only the JS doesn’t listen.'],
          ],
        },
        {
          ask: 'Two apps on your phone both have the scheme `notes`. You tap `notes://today`. Which one opens?',
          right: 2,
          options: [
            ['The one you installed first', 'Many people think so. Apple promises no order.'],
            ['iOS asks you which one you want', 'It doesn’t. One of them opens.'],
            ['Nobody can say', 'Apple doesn’t define it. Anyone can use any scheme, and nobody checks who was first.'],
          ],
        },
        {
          ask: 'Your app calls `Linking.canOpenURL("mapbuddy://")`. The Map Buddy app **is** installed. `Info.plist` has no `LSApplicationQueriesSchemes`. What happens?',
          right: 0,
          options: [
            ['It fails, although the app is there', 'iOS doesn’t tell you which apps a person has, unless you listed the scheme. Better: call `openURL` and catch the failure.'],
            ['It says true', 'That needs `mapbuddy` in the list. This rule stops apps from finding out what else is on your phone.'],
            ['It opens Map Buddy', '`canOpenURL` only asks. `openURL` opens.'],
          ],
        },
        {
          ask: 'You send `trails://lake` to a friend who doesn’t have the app. They tap it. What happens?',
          right: 1,
          options: [
            ['The App Store opens on your app', 'iOS doesn’t know which app belongs to a scheme that nobody on this phone uses.'],
            ['It doesn’t open anything useful', 'No app knows `trails`. A universal link (`https://…`) would open your website instead.'],
            ['Your website opens', 'The link has no website in it. That works with `https://` links only.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A library app wants links like `mylibrary://book/7`. Tell iOS about it in `Info.plist`. Type two key names and the scheme.',
      file: 'Info.plist',
      lang: 'xml',
      code: `
<key>[[types]]</key>
<array>
  <dict>
    <key>CFBundleURLName</key>
    <string>com.example.library</string>
    <key>[[schemes]]</key>
    <array>
      <string>[[scheme]]</string>
    </array>
  </dict>
</array>`,
      gaps: {
        types: {
          answer: 'CFBundleURLTypes',
          hint: 'The list of all kinds of links this app opens. It starts with `CFBundleURL` and ends with “Types”.',
          say: (v) => (v === 'CFBundleURLSchemes' ? 'That is the inner list. The outer one has “Types” in its name.' : v === 'LSApplicationQueriesSchemes' ? 'That list is for **other** apps you want to ask about. This is about your own links.' : v.toLowerCase() === 'cfbundleurltypes' ? 'Right name. Check the capital letters.' : undefined),
        },
        schemes: {
          answer: 'CFBundleURLSchemes',
          hint: 'The list of schemes. It starts with `CFBundleURL` too.',
          say: (v) => (v === 'CFBundleURLScheme' ? 'Almost. It is a list, so the name ends with an “s”.' : v === 'CFBundleURLTypes' ? 'That is the outer list. The inner one has “Schemes” in its name.' : v.toLowerCase() === 'cfbundleurlschemes' ? 'Right name. Check the capital letters.' : undefined),
        },
        scheme: {
          answer: 'mylibrary',
          hint: 'Only the part of the link before `://`.',
          say: (v) => (/^mylibrary:/.test(v) ? 'Without the `:` and the `//`. Only the word itself.' : v.toLowerCase() === 'mylibrary' ? 'Write it as in the link, in small letters.' : /^https?$/.test(v) ? 'That one belongs to the browser. Use your own word from the link.' : undefined),
        },
      },
      wrong: { types: 'LSApplicationQueriesSchemes', schemes: 'CFBundleURLScheme', scheme: 'mylibrary://' },
      View: ({ right, passed }) => (
        <Phone title="Messages" label="Phone with a message" height={226}>
          <div className="rounded-xl bg-muted p-3 text-[13px]">
            Read this one! <span className="font-mono text-xs text-info underline">mylibrary://book/7</span>
          </div>
          <Item
            className="mt-auto [&_.truncate]:whitespace-normal"
            title={passed ? 'The library app opens' : 'No app opens'}
            sub={passed ? 'iOS found your scheme' : right.types && right.schemes ? 'The scheme doesn’t match the link' : 'iOS can’t find your list of schemes'}
            tone={passed ? 'good' : 'bad'}
          />
        </Phone>
      ),
      passed: 'Right. iOS reads this when the app is installed. After you change it, you must build and install the app again.',
      simulated: 'We compare your words with the right ones. No app is installed here.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write the JS side of the library app. For the link `mylibrary://book/7`, show “Book 7”. Without a link, or with any other link, show “All books”. It must work when the link **starts** the app, and when the app is **already running**. Stop listening when the component goes away.',
      file: 'App.jsx',
      starter: `${HEAD}
export default function App() {
  const [url, setUrl] = useState(null);

  // ask for the first link, and listen for the next ones

  return (
    <View style={{ padding: 24, paddingTop: 60 }}>
      <Text>All books</Text>
    </View>
  );
}
`,
      answer: `${HEAD}
const BOOK = 'mylibrary://book/';

export default function App() {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    Linking.getInitialURL().then(setUrl);
    const sub = Linking.addEventListener('url', (event) => {
      setUrl(event.url);
    });
    return () => sub.remove();
  }, []);

  const isBook = url !== null && url.startsWith(BOOK);

  return (
    <View style={{ padding: 24, paddingTop: 60 }}>
      <Text>{isBook ? 'Book ' + url.slice(BOOK.length) : 'All books'}</Text>
    </View>
  );
}
`,
      alts: [
        `import * as React from 'react';
import { Linking, Text } from 'react-native';

function useBook() {
  const [book, setBook] = React.useState();
  React.useEffect(() => {
    let gone = false;
    const open = (link) => {
      if (gone) return;
      const match = /^mylibrary:\\/\\/book\\/(\\w+)$/.exec(link ?? '');
      setBook(match ? match[1] : undefined);
    };
    const listener = Linking.addEventListener('url', ({ url }) => open(url));
    (async () => open(await Linking.getInitialURL()))();
    return () => {
      gone = true;
      listener.remove();
    };
  }, []);
  return book;
}

export default function App() {
  const book = useBook();
  if (book) return <Text>{\`Book \${book}\`}</Text>;
  return <Text>All books</Text>;
}
`,
      ],
      wrong: [
        `${HEAD}
export default function App() {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    Linking.getInitialURL().then(setUrl);
  }, []);
  return <Text>{url && url.startsWith('mylibrary://book/') ? 'Book ' + url.split('/').pop() : 'All books'}</Text>;
}
`,
        `${HEAD}
export default function App() {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    const sub = Linking.addEventListener('url', (event) => setUrl(event.url));
    return () => sub.remove();
  }, []);
  return <Text>{url && url.startsWith('mylibrary://book/') ? 'Book ' + url.split('/').pop() : 'All books'}</Text>;
}
`,
        `${HEAD}
export default function App() {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    Linking.getInitialURL().then(setUrl);
    Linking.addEventListener('url', (event) => setUrl(event.url));
  }, []);
  return <Text>{url ? 'Book ' + url.split('/').pop() : 'All books'}</Text>;
}
`,
      ],
      hints: [
        'You need one `useEffect` with `[]`. Inside, do both: ask once, and start to listen.',
        '`Linking.getInitialURL()` gives a promise: `.then(setUrl)`. `Linking.addEventListener("url", ...)` calls you with an object. The link is in `event.url`.',
        '`addEventListener` gives something back that has a `remove()` function. Call it in the cleanup: `return () => sub.remove()`.',
        'Check the link with `url.startsWith("mylibrary://book/")`. The text after that is the number of the book.',
      ],
      run: {
        env: 'rn',
        preview: `
import { Pressable, Text, View } from 'react-native';
function Preview() {
  const [round, setRound] = React.useState(0);
  const restart = (url) => { phone.setInitialUrl(url); setRound((n) => n + 1); };
  const actions = [
    ['Tap mylibrary://book/7', () => phone.openUrl('mylibrary://book/7')],
    ['Tap mylibrary://book/12', () => phone.openUrl('mylibrary://book/12')],
    ['Close the app, then tap book 7', () => restart('mylibrary://book/7')],
    ['Close the app, then tap its icon', () => restart(null)],
  ];
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={{ height: 130, overflow: 'hidden' }}>{typeof App === 'function' ? <App key={round} /> : null}</View>
      <View style={{ paddingHorizontal: 18, gap: 8 }}>
        {actions.map(([label, run]) => (
          <Pressable key={label} onPress={run} style={{ borderWidth: 1, borderColor: '#d4d4d8', borderRadius: 12, padding: 11 }}>
            <Text style={{ fontSize: 13 }}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}`,
        checks: [
          {
            name: 'Without a link, it shows all books',
            run: async (t) => {
              await t.render('default');
              await t.advance(10);
              t.expect((await t.text()).includes('All books'), 'The app was opened from its icon. It should show “All books”.');
              await t.eval("phone.openUrl('mylibrary://book/3')");
              await t.advance(10);
              t.expect((await t.text()).includes('Book 3'), 'The app was running and got `mylibrary://book/3`. It should show “Book 3”.');
            },
          },
          {
            name: 'A link can start the app',
            run: async (t) => {
              await t.eval("phone.setInitialUrl('mylibrary://book/7')");
              await t.render('default');
              await t.advance(10);
              const text = await t.text();
              t.expect(text.includes('Book 7'), `The app was closed, and the link for book 7 started it. The screen says “${text}”.`);
            },
          },
          {
            name: 'A new link changes the screen while the app runs',
            run: async (t) => {
              await t.eval("phone.setInitialUrl('mylibrary://book/7')");
              await t.render('default');
              await t.advance(10);
              await t.eval("phone.openUrl('mylibrary://book/12')");
              await t.advance(10);
              const text = await t.text();
              t.expect(text.includes('Book 12'), `Book 7 was open, and then somebody tapped the link for book 12. The screen says “${text}”.`);
            },
          },
          {
            name: 'A strange link shows all books',
            run: async (t) => {
              await t.eval("phone.setInitialUrl('mylibrary://party/7')");
              await t.render('default');
              await t.advance(10);
              const text = await t.text();
              t.expect(text.includes('All books'), `The link was \`mylibrary://party/7\`. That is not a book, but the screen says “${text}”.`);
            },
          },
          {
            name: 'It stops listening when it goes away',
            run: async (t) => {
              await t.render('default');
              await t.advance(10);
              t.expect((await t.eval('phone.listenerCount()')) !== 0, 'Nobody listens for new links yet.');
              await t.unmount();
              const left = await t.eval('phone.listenerCount()');
              t.expect(left === 0, 'The component is gone, but its listener is still there. Call `remove()` in the cleanup of the effect.');
            },
          },
        ],
      },
      passed: 'Cold or warm, the right book opens. And a strange link can’t confuse your app.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Sign in with one tap', body: 'Typing a code was annoying. Now the email has a link that opens the gym app and signs people in. I tested it with the app closed and with the app running. Both work.' },
      file: 'server/loginEmail.js',
      lang: 'js',
      diff: `
- export function loginEmail(user, code) {
+ export function loginEmail(user, token) {
+   const link = \`mygym://login?token=\${token}\`;
    return {
      to: user.email,
      subject: 'Sign in to My Gym',
-     text: \`Type this code in the app: \${code}\`,
+     text: \`Tap to sign in: \${link}\`,
    };
  }`,
      bug: {
        line: 'mygym://login',
        why: 'The token is a key to the account. Here it travels in a link with its own scheme, and **any other app** can also say “I open `mygym` links”.',
        miss: 'That line is fine. Which line decides who will get the secret token?',
        missAt: {
          'loginEmail(user, token)': 'Making a token for one person is normal. The question is how it travels.',
          'Tap to sign in': 'This only puts the link into the email. Look at the link itself.',
          'to: user.email': 'It goes to the right person. But which app opens the link on their phone?',
        },
      },
      questions: [
        {
          ask: 'What could go wrong for a member of the gym?',
          right: 0,
          options: [
            ['Another app on their phone opens the link and signs in as them', 'Nobody checks who may use a scheme. That app gets the whole link, with the token in it.'],
            ['The link is too long for iOS', 'The length is no problem. Think about who may open it.'],
            ['It only works when the app is closed', 'The agent tested both ways, and both work. That is why it looks fine.'],
          ],
        },
        {
          ask: 'How can people still sign in with one tap?',
          right: 2,
          options: [
            ['Use a longer scheme that is hard to guess', 'The scheme is in every copy of your app, in `Info.plist`. Anyone can read it there.'],
            ['Hide the token by turning it into strange letters', 'The other app gets the same letters, and can send them to your server just like you.'],
            ['Use a universal link, a normal `https://` link to your website', 'Your website lists which app may open it. No other app can claim it. And let the token work only once, for a few minutes.'],
          ],
        },
      ],
      takeaway: 'when a link carries a token, ask: **“who else could open this link?”** With your own scheme, the answer is: any app.',
    },
  ],
  recap: {
    points: [
      'You choose a URL scheme in `Info.plist`, under `CFBundleURLTypes`. Write it without `://`.',
      'App closed: `getInitialURL()`. App running: the `url` event. You need both.',
      'The SceneDelegate must pass the link on: `connectionOptions` at the start, `openURLContexts` later.',
      'Any app can use the same scheme. Never put a secret in such a link, and check what comes in.',
      'To open another app, call `openURL` and handle the failure.',
    ],
    explain: {
      ask: 'A tester says: “The link opens our app, but it stays on the old screen. When I close the app first, it works.” What is wrong?',
      answer:
        'When the app is closed, the link starts it, and our JS gets it from getInitialURL. That part works. When the app is already running, iOS gives the link in another way. It calls openURLContexts in the SceneDelegate, React Native passes it on, and JS gets a url event. So one of two things is missing. Either our JS doesn’t listen with Linking.addEventListener, or the SceneDelegate doesn’t hand the link to RCTLinkingManager. I would check the JS first, and then the Swift file.',
    },
    sources: [
      { title: 'React Native: Linking', url: 'https://reactnative.dev/docs/linking' },
      { title: 'Apple: Defining a custom URL scheme for your app', url: 'https://developer.apple.com/documentation/xcode/defining-a-custom-url-scheme-for-your-app' },
      { title: 'Apple: UISceneDelegate', url: 'https://developer.apple.com/documentation/uikit/uiscenedelegate' },
      { title: 'Apple: canOpenURL', url: 'https://developer.apple.com/documentation/uikit/uiapplication/canopenurl(_:)' },
      { title: 'React Native template: SceneDelegate.swift', url: 'https://github.com/react-native-community/template' },
    ],
    versions: 'The Swift lines are for apps with a SceneDelegate, as in new React Native 0.89 apps. Older apps pass the link on in `AppDelegate`, in `application(_:open:options:)`. That function is not used any more once an app has scenes. `canOpenURL` is marked as old since iOS 27.',
  },
};
