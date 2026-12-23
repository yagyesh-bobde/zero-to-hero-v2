import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Badge, Btn, Choice, DataTable, Item, Phone, Rich, Row, Side, Sides, useTimeouts } from '../../kit';
import { choice, codeStep, toggle, type Lesson, type WatchProps } from '../../types';

/* ---------- 1. watch ---------- */

const BUILDS = ['Xcode', 'TestFlight'] as const;
const PLACES = ['On the screen', 'In the background'] as const;
const STOPS = [
  { id: 'server', name: 'Your server' },
  { id: 'apple', name: 'Apple’s APNs' },
  { id: 'phone', name: 'iPhone' },
];
type Stage = 'idle' | 'server' | 'apple' | 'refused' | 'phone';

const AppIcons = ({ badge }: { badge?: string }) => (
  <div className="mt-auto grid grid-cols-4 gap-2.5">
    {Array.from({ length: 4 }, (_, i) => (
      <div key={i} className="relative aspect-square rounded-xl bg-muted">
        {i === 0 && badge && <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full border border-bad-line bg-bad-bg text-xs font-semibold text-bad">{badge}</span>}
      </div>
    ))}
  </div>
);

function Watch({ done }: WatchProps) {
  const [build, setBuild] = useState<(typeof BUILDS)[number]>('Xcode');
  const [place, setPlace] = useState<(typeof PLACES)[number]>('On the screen');
  const [stage, setStage] = useState<Stage>('idle');
  const [seen, setSeen] = useState<string[]>([]);
  const { after, clear } = useTimeouts();
  const fits = build === 'TestFlight';
  const front = place === 'On the screen';

  const change = (fn: () => void) => {
    clear();
    setStage('idle');
    fn();
  };
  const send = () => {
    clear();
    setStage('server');
    after(450, () => setStage('apple'));
    after(950, () => {
      setStage(fits ? 'phone' : 'refused');
      const next = [...seen, fits ? 'arrived' : 'refused'];
      setSeen(next);
      if (next.includes('arrived') && next.includes('refused')) done();
    });
  };
  const result = {
    idle: 'Press **Send a push**.',
    server: 'Your server sends the text and the token to Apple.',
    apple: 'Apple checks the token.',
    refused: 'Apple says **400 BadDeviceToken**. This token comes from a build made by Xcode. It belongs to Apple’s test server, and your server asked the real one.',
    phone: front
      ? 'It arrived, but there is **no banner**. The app is on the screen, so iOS asks the app what to do. This app has no answer, so nothing is shown.'
      : 'It arrived. The app is in the background, so iOS shows the banner by itself. Your code didn’t even run.',
  }[stage];

  return (
    <Sides>
      <Side label="Mia’s iPhone">
        <Phone title={front ? 'Parking' : undefined} label="iPhone" height={236}>
          {!front && stage === 'phone' && <Item title="Parking" sub="5 minutes left" tone="info" />}
          {front ? <Item title="Garage North" sub="Your car is parked here" /> : <AppIcons badge={stage === 'phone' ? '1' : undefined} />}
        </Phone>
      </Side>
      <Side label="Your server">
        <Row>
          <Btn variant="primary" onClick={send}>
            Send a push
          </Btn>
        </Row>
        <ol aria-label="The way of a push" className="flex items-center gap-1.5">
          {STOPS.map((stop, i) => (
            <li key={stop.id} className="flex items-center gap-1.5">
              {i > 0 && <ChevronRight aria-hidden className="size-4 text-soft" />}
              <Badge tone={stage === 'refused' && stop.id === 'apple' ? 'bad' : stage === stop.id ? (stop.id === 'phone' ? 'good' : 'info') : undefined}>{stop.name}</Badge>
            </li>
          ))}
        </ol>
        <p aria-live="polite" className="min-h-24 text-sm">
          <Rich>{result}</Rich>
        </p>
        <Choice label="The app was installed by" options={BUILDS} value={build} onChange={(next) => change(() => setBuild(next))} />
        <Choice label="The app is" options={PLACES} value={place} onChange={(next) => change(() => setPlace(next))} />
      </Side>
    </Sides>
  );
}

/* ---------- 5. write ---------- */

const support = `
const push = {
  answer: 'granted',
  token: 'token-A',
  asked: 0,
  listeners: new Set(),
  async askPermission() { push.asked += 1; return push.answer; },
  async getToken() { return push.token; },
  onNewToken(fn) { push.listeners.add(fn); return () => { push.listeners.delete(fn); }; },
  change(token) { push.token = token; push.listeners.forEach((fn) => fn(token)); },
};
const server = {
  tokens: [],
  watchers: new Set(),
  async saveToken(token) { server.tokens.push(token); server.watchers.forEach((fn) => fn()); },
};
`;

export const lesson: Lesson = {
  id: 'push',
  goal: 'follow a push from your server to an iPhone, and say why one doesn’t show up.',
  words: [
    ['APNs', 'Apple Push Notification service. Apple’s servers. Every push to an iPhone goes through them.'],
    ['Device token', 'The address of one app on one device. Your server needs it to send a push.'],
    ['Sandbox', 'Apple’s push server for test builds. App Store and TestFlight builds use the other one, called production.'],
    ['Payload', 'The JSON that travels with a push. The part under `aps` is for iOS.'],
    ['Silent push', 'A push that shows nothing. It asks iOS to wake your app for a moment.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Where did the push go?',
      intro: 'A parking app wants to say “5 minutes left”. Its server sends to Apple’s **real** push server. Press **Send a push**. Then change how the app was installed and where it is, and send again.',
      View: Watch,
      takeaway: 'A push needs two things. The token must fit the Apple server you send to. And when the app is on the screen, **your app** decides if a banner shows.',
      simulated: 'This is a model. No push is sent. The answer `BadDeviceToken` is the real one from Apple.',
    },
    codeStep({
      title: 'Get the token to your server',
      intro: 'A library app reminds you when a book is due. `push` stands for the push library in your app, and `server` for your own server. Real libraries use other names for the same steps. Pick what the reader does.',
      file: 'BookReminder.jsx',
      lang: 'jsx',
      code: `
export function BookReminder({ userId }) {
  const [state, setState] = useState('off');

  useEffect(() => {
    return push.onNewToken((token) => {
      server.saveToken(userId, token);
    });
  }, [userId]);

  async function remindMe() {
    const answer = await push.askPermission();
    if (answer !== 'granted') {
      setState('denied');
      return;
    }
    const token = await push.getToken();
    await server.saveToken(userId, token);
    setState('on');
  }

  return <Button title="Remind me" onPress={remindMe} />;
}`,
      controls: { answer: choice('iOS asks: allow notifications?', ['Allow', 'Don’t Allow']), later: toggle('Later, the token changes') },
      frames: ({ answer, later }) => [
        { at: 'push.onNewToken', say: 'The screen opens. We don’t ask for anything yet. We only listen, because Apple can give this app a **new token** at any time.', vars: { state: 'off' } },
        { at: 'push.askPermission', say: 'Mia presses “Remind me”. Now she knows why we ask. That matters: iOS shows its question **only once**. After a “no”, only the Settings app can change it.', vars: { state: 'off' } },
        ...(answer === 'Allow'
          ? [
              { at: 'push.getToken', say: 'She said yes. The app asks Apple for its **device token**: the address of this app on this phone.', vars: { answer: 'granted' } },
              { at: 'await server.saveToken', say: 'The token goes to your server, next to the user. Your server is the one who sends pushes, so it needs the address. One user can have two devices, so keep a **list**.', vars: { token: 'token-A' } },
              { at: "setState('on')", say: 'Now the app can honestly say that reminders are on.', vars: { token: 'token-A', state: 'on' } },
            ]
          : [
              { at: "answer !== 'granted'", say: 'She said no. Nothing we send can show a banner now.', vars: { answer: 'denied' } },
              { at: "setState('denied')", say: 'So we remember that, and the screen can say: “You can turn this on in Settings”. The app must still work without pushes.', vars: { state: 'denied' } },
            ]),
        ...(later ? [{ at: '  server.saveToken(userId, token);', say: 'Weeks later Mia restores her phone, and the app gets a new token. Our listener runs, and the server gets the new address. Without this line, pushes stop and nobody knows why.', vars: { token: 'token-B' } }] : []),
      ],
      View: ({ values, index }) => {
        const allowed = values.answer === 'Allow';
        const rows = [...(allowed && index >= 3 ? ['token-A'] : []), ...(values.later && index >= (allowed ? 5 : 4) ? ['token-B'] : [])];
        return <DataTable label="What the server knows" head={['User', 'Tokens on the server']} rows={[['Mia', rows.length ? rows.join(', ') : 'none yet']]} />;
      },
      more: {
        title: 'What happens on the native side?',
        body: 'In Xcode you add the capability **Push Notifications**. It gives the app an entitlement (a special right) called `aps-environment`, which is `development` or `production`. Then the app calls `registerForRemoteNotifications()`, and iOS answers in `AppDelegate`. Most push libraries write this code for you, but it helps to recognise it.',
        lang: 'swift',
        code: `// 1. Apple gave us a token
func application(_ application: UIApplication,
  didRegisterForRemoteNotificationsWithDeviceToken
  deviceToken: Data) {
  // hand it to JS or to your push library
}

// 2. A push came while the app is on the screen
func userNotificationCenter(
  _ center: UNUserNotificationCenter,
  willPresent notification: UNNotification,
  withCompletionHandler finish:
    @escaping (UNNotificationPresentationOptions) -> Void
) {
  finish([.banner, .sound])  // finish([]) shows nothing
}

// 3. Someone tapped a notification
func userNotificationCenter(
  _ center: UNUserNotificationCenter,
  didReceive response: UNNotificationResponse,
  withCompletionHandler finish: @escaping () -> Void
) {
  // open the right screen, then
  finish()
}`,
      },
      simulated: 'The code is real JavaScript, but no phone and no Apple server are used here. The tokens are made up. Real ones are much longer.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'A football club has an app. It sends a push when the team scores.',
      questions: [
        {
          ask: 'On your phone, with a build from Xcode, pushes work. Testers with TestFlight get none, and the server log says `BadDeviceToken`. What is wrong?',
          right: 1,
          options: [
            ['The testers said no to notifications', 'Then Apple would still accept the token. `BadDeviceToken` is about the address, not about permission.'],
            ['The server still sends to Apple’s sandbox', 'Tokens from TestFlight belong to production. The server must use `api.push.apple.com` for them, and the sandbox only for builds from Xcode.'],
            ['TestFlight apps can’t get pushes', 'They can. They work like App Store apps.'],
          ],
        },
        {
          ask: 'Tom pressed “Don’t Allow”. The team scores and the server sends a push with a title. What does Tom see?',
          right: 2,
          options: [
            ['The question again, so he can change his mind', 'iOS asks once. After that, only Settings can change it.'],
            ['An error inside the app', 'Nobody tells the app or the user that something was hidden.'],
            ['Nothing', 'He can still have a token, and Apple still takes the push. But iOS shows no banner, no sound and no badge.'],
          ],
        },
        {
          ask: 'You send a silent push every 10 minutes to keep the scores fresh. What happens on real phones?',
          right: 0,
          options: [
            ['Many of them never wake the app', 'Apple calls them low priority and promises nothing. Its advice is at most two or three per hour. If you send more, iOS can hold them back.'],
            ['The app wakes up every 10 minutes', 'That can happen while you test on a charger. It is not a promise.'],
            ['Users see an empty banner', 'A silent push has no text, so nothing is ever shown.'],
          ],
        },
        {
          ask: 'Ada closed the app by swiping it away in the app switcher. Now a silent push arrives. What does iOS do?',
          right: 1,
          options: [
            ['It starts the app in the background', 'Not after a swipe. For iOS that means “I don’t want this app to run”.'],
            ['It doesn’t start the app', 'The app stays closed until Ada opens it or restarts the phone. A **visible** push would still show, because iOS draws it without the app.'],
            ['It waits, and starts the app at night', 'There is no such rule. Don’t build on it.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A bakery tells you that your bread is ready. This is the **payload**, the JSON your server sends to Apple. Everything iOS shows goes under one special key. Your own data, like `orderId`, goes next to it. The red number on the app icon should be 1.',
      file: 'payload.json',
      lang: 'json',
      code: `
{
  "[[aps]]": {
    "alert": {
      "title": "Corner Bakery",
      "[[body]]": "Your bread is ready."
    },
    "[[badge]]": 1,
    "sound": "default"
  },
  "orderId": "31"
}`,
      gaps: {
        aps: {
          answer: 'aps',
          hint: 'Three letters: Apple Push Service. It is almost the name of Apple’s push servers.',
          say: (v) => (/^apns$/i.test(v) ? 'So close. The **servers** are called APNs. The key in the JSON has no n.' : /^aps$/i.test(v) ? 'Right word, but in small letters.' : undefined),
        },
        body: {
          answer: 'body',
          hint: 'First comes the title, then the text under it. Think of a letter: it has a title and a…',
          say: (v) => (/^(text|message|subtitle)$/i.test(v) ? `iOS doesn’t show \`${v}\` as the main text. The key is another word.` : undefined),
        },
        badge: { answer: 'badge', hint: 'It is what the red number on an app icon is called.', say: (v) => (/^(count|number)$/i.test(v) ? 'Good idea, but iOS has its own word for the red number.' : undefined) },
      },
      wrong: { aps: 'apns', body: 'text', badge: 'count' },
      View: ({ right }) => (
        <Phone label="What the customer sees" height={210}>
          {right.aps ? (
            <Item title="Corner Bakery" sub={right.body ? 'Your bread is ready.' : 'no text'} tone={right.body ? 'info' : 'warn'} />
          ) : (
            <p className="rounded-xl border border-dashed p-3 text-center text-sm text-soft">Nothing. iOS found no part called <code>aps</code>.</p>
          )}
          <AppIcons badge={right.aps && right.badge ? '1' : undefined} />
        </Phone>
      ),
      passed: 'iOS can draw this without starting your app. When someone taps it, your code gets `orderId` and can open the right order.',
      simulated: 'We compare your words with the right ones. No push is sent.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'A plant app reminds you to water. Write `PlantReminder` with a button called **Remind me**. Ask for permission **only** after a press. If the answer is `granted`, get the token, save it, and show `Reminders are on`. If not, save nothing and show `Allow notifications in Settings`. When a new token comes later, save that too. Stop listening when the component goes away. `push` and `server` are given to you. The comments at the top say what they can do.',
      file: 'PlantReminder.jsx',
      starter: `import { useEffect, useState } from 'react';
import { Button, Text, View } from 'react-native';

// Given to you:
// push.askPermission()
//   promise: 'granted' or 'denied'
// push.getToken()
//   promise: the token
// push.onNewToken(fn)
//   calls fn(token) later, and
//   gives back a stop function
// server.saveToken(token)
//   promise: it is saved

export default function PlantReminder() {
  const [message, setMessage] = useState('');

  async function remindMe() {
    // ask, get the token, save it
  }

  return (
    <View style={{ flex: 1, paddingTop: 70, paddingHorizontal: 20 }}>
      <Button title="Remind me" onPress={remindMe} />
      <Text>{message}</Text>
    </View>
  );
}
`,
      answer: `import { useEffect, useState } from 'react';
import { Button, Text, View } from 'react-native';

export default function PlantReminder() {
  const [message, setMessage] = useState('');

  useEffect(() => {
    return push.onNewToken((token) => {
      server.saveToken(token);
    });
  }, []);

  async function remindMe() {
    const answer = await push.askPermission();
    if (answer !== 'granted') {
      setMessage('Allow notifications in Settings');
      return;
    }
    const token = await push.getToken();
    await server.saveToken(token);
    setMessage('Reminders are on');
  }

  return (
    <View style={{ flex: 1, paddingTop: 70, paddingHorizontal: 20 }}>
      <Button title="Remind me" onPress={remindMe} />
      <Text>{message}</Text>
    </View>
  );
}
`,
      alts: [
        `import React from 'react';
import { Pressable, Text } from 'react-native';

const PlantReminder = () => {
  const [answer, setAnswer] = React.useState(null);
  const on = answer === 'granted';
  React.useEffect(() => {
    if (!on) return;
    push.getToken().then(server.saveToken);
    const stop = push.onNewToken(server.saveToken);
    return () => stop();
  }, [on]);
  return (
    <>
      <Pressable onPress={() => push.askPermission().then(setAnswer)}><Text>Remind me</Text></Pressable>
      {on && <Text>Reminders are on</Text>}
      {answer && !on ? <Text>Allow notifications in Settings</Text> : null}
    </>
  );
};
export default PlantReminder;`,
      ],
      wrong: [
        `import { useEffect, useState } from 'react';
import { Button, Text, View } from 'react-native';
export default function PlantReminder() {
  const [message, setMessage] = useState('');
  async function remindMe() {
    const answer = await push.askPermission();
    if (answer !== 'granted') return setMessage('Allow notifications in Settings');
    await server.saveToken(await push.getToken());
    setMessage('Reminders are on');
  }
  useEffect(() => { remindMe(); return push.onNewToken((token) => { server.saveToken(token); }); }, []);
  return <View><Button title="Remind me" onPress={remindMe} /><Text>{message}</Text></View>;
}`,
        `import { useState } from 'react';
import { Button, Text, View } from 'react-native';
export default function PlantReminder() {
  const [message, setMessage] = useState('');
  async function remindMe() {
    await push.askPermission();
    await server.saveToken(await push.getToken());
    setMessage('Reminders are on');
  }
  return <View><Button title="Remind me" onPress={remindMe} /><Text>{message}</Text></View>;
}`,
        `import { useEffect, useState } from 'react';
import { Button, Text, View } from 'react-native';
export default function PlantReminder() {
  const [message, setMessage] = useState('');
  useEffect(() => { push.onNewToken((token) => { server.saveToken(token); }); }, []);
  async function remindMe() {
    const answer = await push.askPermission();
    if (answer !== 'granted') return setMessage('Allow notifications in Settings');
    await server.saveToken(await push.getToken());
    setMessage('Reminders are on');
  }
  return <View><Button title="Remind me" onPress={remindMe} /><Text>{message}</Text></View>;
}`,
      ],
      hints: [
        'Start with the press. `const answer = await push.askPermission();` Then look at the answer with an `if`.',
        'If it is not `granted`: `setMessage(\'Allow notifications in Settings\')` and `return`, so nothing else runs.',
        'If it is `granted`: `const token = await push.getToken();` then `await server.saveToken(token);` then change the message.',
        'New tokens: `useEffect(() => { return push.onNewToken((token) => { server.saveToken(token); }); }, []);` The `return` hands the stop function to React.',
      ],
      run: {
        env: 'rn',
        support,
        preview: `
import * as RN from 'react-native';
function Preview() {
  const [, draw] = React.useState(0);
  const [round, setRound] = React.useState(0);
  React.useEffect(() => { const fn = () => draw((n) => n + 1); server.watchers.add(fn); return () => { server.watchers.delete(fn); }; }, []);
  const Mine = typeof PlantReminder === 'function' ? PlantReminder : null;
  const Try = ({ label, onPress }) => (
    <RN.Pressable onPress={onPress} style={{ backgroundColor: '#e8eefc', borderRadius: 12, padding: 11 }}>
      <RN.Text style={{ textAlign: 'center', color: '#1d3f8f' }}>{label}</RN.Text>
    </RN.Pressable>
  );
  return (
    <RN.View style={{ flex: 1 }}>
      <RN.View style={{ flex: 1 }}>{Mine ? <Mine key={round} /> : null}</RN.View>
      <RN.View style={{ padding: 14, paddingBottom: 26, gap: 8 }}>
        <RN.Text style={{ textAlign: 'center', color: '#666' }}>On the server: {server.tokens.join(', ') || 'no tokens'}</RN.Text>
        <Try label="Apple gives a new token" onPress={() => push.change('token-B')} />
        <Try label={push.answer === 'granted' ? 'Start again, and say no' : 'Start again, and say yes'} onPress={() => {
          push.answer = push.answer === 'granted' ? 'denied' : 'granted';
          push.token = 'token-A'; server.tokens = []; setRound(round + 1);
        }} />
      </RN.View>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'It doesn’t ask when the screen opens',
            run: async (t) => {
              await t.render('default');
              await t.advance(0);
              const asked = Number(await t.eval('push.asked'));
              t.expect(asked === 0, 'The screen opened, and iOS asked for permission right away. Ask only when someone presses “Remind me”.');
              await t.click('Remind me');
              await t.advance(0);
              t.expect(Number(await t.eval('push.asked')) === 1, 'Someone pressed “Remind me”, but iOS didn’t ask for permission. Call `push.askPermission()`.');
            },
          },
          {
            name: 'After “Allow”, the token is saved',
            run: async (t) => {
              await t.render('default');
              await t.click('Remind me');
              await t.advance(0);
              const tokens = (await t.eval('server.tokens')) as string[];
              t.expect(tokens.includes('token-A'), `The user said yes. The server should have “token-A”, but it has ${tokens.length ? tokens.join(', ') : 'nothing'}.`);
              const text = await t.text();
              t.expect(text.includes('Reminders are on'), `The token is saved, but the screen says “${text}”. It should say “Reminders are on”.`);
            },
          },
          {
            name: 'After “Don’t Allow”, it points to Settings',
            run: async (t) => {
              await t.eval("push.answer = 'denied'");
              await t.render('default');
              await t.click('Remind me');
              await t.advance(0);
              const text = await t.text();
              t.expect(!text.includes('Reminders are on'), 'The user said no, but the screen says “Reminders are on”. Look at the answer before you go on.');
              t.expect(text.includes('Allow notifications in Settings'), `The user said no. The screen should say “Allow notifications in Settings”, but it says “${text}”.`);
              const tokens = (await t.eval('server.tokens')) as string[];
              t.expect(tokens.length === 0, 'The user said no, but a token was saved anyway.');
            },
          },
          {
            name: 'A new token is saved too',
            run: async (t) => {
              await t.render('default');
              await t.click('Remind me');
              await t.advance(0);
              await t.eval("push.change('token-B')");
              await t.advance(0);
              const tokens = (await t.eval('server.tokens')) as string[];
              t.expect(tokens.includes('token-B'), `Apple gave the app “token-B”, but the server only has ${tokens.join(', ') || 'nothing'}. Listen with \`push.onNewToken\`.`);
            },
          },
          {
            name: 'It stops listening when it goes away',
            run: async (t) => {
              await t.render('default');
              await t.click('Remind me');
              await t.advance(0);
              t.expect(Number(await t.eval('push.listeners.size')) > 0, 'Nobody listens for new tokens yet.');
              await t.unmount();
              const left = Number(await t.eval('push.listeners.size'));
              t.expect(left === 0, `The component is gone, but ${left} listener still waits. Return the stop function from the effect.`);
            },
          },
        ],
      },
      passed: 'All checks pass. You ask at the right moment, a “no” is handled, and the server always has the newest address.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Smarter laundry alerts',
        body: 'Before, the server sent the text “Your laundry is done”. Now it sends a silent push. It wakes the app, and the app makes the alert in the user’s own language. Tested on my phone: it works **every time**.',
      },
      file: 'server/laundryDone.js',
      lang: 'js',
      diff: `
  async function laundryDone(user, machine) {
    const payload = {
-     aps: {
-       alert: { title: 'Laundry', body: 'Your laundry is done' },
-       sound: 'default',
-     },
+     // The app wakes up and shows the alert
+     aps: { 'content-available': 1 },
+     machine: machine.id,
    };
    for (const token of user.tokens) {
      await apns.send(token, payload);
    }
  }`,
      bug: {
        line: "'content-available': 1",
        why: 'This makes the push **silent**. iOS may bring it late, or never. And if the user swiped the app away, it doesn’t start at all. An alert people wait for can’t depend on that.',
        miss: 'That line does its job. Look for the line that decides if the user sees something **without** the app’s help.',
        missAt: {
          'machine: machine.id': 'Own data next to `aps` is fine. That is where it belongs.',
          'of user.tokens': 'Good: a user can have more than one device.',
        },
      },
      questions: [
        {
          ask: 'Who gets hurt?',
          right: 2,
          options: [
            ['Only people with an old iPhone', 'The rule is the same on every iPhone.'],
            ['Nobody, it was tested and it works', 'It was tested with a phone that is charged, and an app that was used a minute ago. That is the best case.'],
            ['People who swiped the app away, or whose phone saves power', 'Their laundry is done, and they hear nothing. No error shows up anywhere.'],
          ],
        },
        {
          ask: 'The PR wants the user’s own language. What is a safe way?',
          right: 0,
          options: [
            ['Send a visible `alert`, and use `loc-key` so iOS picks the text from the app', 'iOS finds the right language by itself, and the app doesn’t need to run.'],
            ['Send the silent push five times', 'Then iOS trusts it even less. It limits apps that send many.'],
            ['Ask users not to close the app', 'You can’t build a feature on that.'],
          ],
        },
      ],
      takeaway: 'when a push matters to the user, ask: **does it still show if our app never runs?** If not, it needs an `alert`.',
    },
  ],
  recap: {
    points: [
      'Your server sends to Apple, and Apple sends to the phone. The address is the device token.',
      'Builds from Xcode use the sandbox. TestFlight and the App Store use production. A mix gives `BadDeviceToken`.',
      'Ask for permission when the user understands why. iOS asks only once.',
      'If the app is on the screen, your app decides if a banner shows.',
      'Silent pushes are a wish, not a promise. Tokens change, so save new ones.',
    ],
    explain: {
      ask: 'A user says: “I don’t get any notifications”. How do you find out why?',
      answer:
        'I follow the way of the push. First the phone: did they allow notifications, and is the app maybe open on the screen? Then our server: do we have a token for this user, and is it a new one? Then Apple’s answer: BadDeviceToken means we used the wrong server, sandbox instead of production, and Unregistered means the token is dead and we should delete it. If Apple said yes, I look at the payload. If it only has content-available, it is a silent push, and those can get lost.',
    },
    sources: [
      { title: 'Apple docs: Registering your app with APNs', url: 'https://developer.apple.com/documentation/usernotifications/registering-your-app-with-apns' },
      { title: 'Apple docs: Generating a remote notification', url: 'https://developer.apple.com/documentation/usernotifications/generating-a-remote-notification' },
      { title: 'Apple docs: Pushing background updates to your app', url: 'https://developer.apple.com/documentation/usernotifications/pushing-background-updates-to-your-app' },
      { title: 'Apple docs: Asking permission to use notifications', url: 'https://developer.apple.com/documentation/usernotifications/asking-permission-to-use-notifications' },
      { title: 'React Native Firebase: Cloud Messaging', url: 'https://rnfirebase.io/messaging/usage' },
    ],
    versions: 'React Native’s own `PushNotificationIOS` is deprecated, so use a push library. Many apps send through Firebase (FCM). Then your server saves an address from Firebase, and Firebase talks to Apple for you. The newest React Native Firebase calls its old FCM tokens deprecated and moves to installation IDs, so check its docs for your version.',
  },
};
