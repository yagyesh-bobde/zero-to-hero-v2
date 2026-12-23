import { useState } from 'react';
import { Btn, Item, Log, Note, Phone, Rich, Row, Side, Sides, SystemDialog, Toggle, type LogLine } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

type Grant = 'none' | 'while' | 'once' | 'never';

function Watch({ done }: WatchProps) {
  const [grant, setGrant] = useState<Grant>('none');
  const [denials, setDenials] = useState(0);
  const [asking, setAsking] = useState(false);
  const [helps, setHelps] = useState(false);
  const [stuck, setStuck] = useState(false);
  const [log, setLog] = useState<LogLine[]>([]);
  const add = (text: string, tone?: 'good' | 'bad' | 'warn') => setLog((old) => [...old, { text, tone }]);
  const ask = () => {
    if (grant === 'never') {
      add('request() → never_ask_again', 'bad');
      setStuck(true);
      done();
      return;
    }
    setAsking(true);
  };
  const answer = (next: 'while' | 'once' | 'deny') => {
    setAsking(false);
    if (next !== 'deny') {
      setGrant(next);
      add('request() → granted', 'good');
      return;
    }
    const count = denials + 1;
    setDenials(count);
    if (count === 2) {
      setGrant('never');
      add('request() → never_ask_again', 'bad');
    } else add('request() → denied', 'warn');
  };
  const reset = () => {
    setGrant('none');
    setDenials(0);
    setAsking(false);
    setStuck(false);
    setLog([]);
  };
  const has = grant === 'while' || grant === 'once';
  const says = has
    ? 'It works. Now reinstall the app, and be a user who says **no**.'
    : grant === 'never'
      ? stuck
        ? helps
          ? 'Android shows no question, but the app shows a way out.'
          : 'Android shows **no question** any more. The button looks broken. Turn on the switch to help the user.'
        : 'Two times no means: don’t ask again. Press **Scan ticket** once more.'
      : denials === 1
        ? 'One no is not the end. Android lets you ask **one more time**. Say no again.'
        : 'Press **Scan ticket** and say no.';
  return (
    <Sides>
      <Side label="You are the user">
        <Phone
          os="android"
          title="Parking"
          label="Parking app"
          height={300}
          overlay={
            asking ? (
              <SystemDialog title="Allow Parking to take pictures and record video?">
                <Btn size="sm" onClick={() => answer('while')}>While using the app</Btn>
                <Btn size="sm" onClick={() => answer('once')}>Only this time</Btn>
                <Btn size="sm" onClick={() => answer('deny')} aria-label={denials === 1 ? 'Don’t allow, second time' : 'Don’t allow'}>Don’t allow</Btn>
              </SystemDialog>
            ) : undefined
          }
        >
          <Item title="Ticket" sub={has ? 'Camera is open' : 'Not scanned yet'} tone={has ? 'good' : undefined} />
          <Btn variant="primary" onClick={ask} disabled={has || asking}>Scan ticket</Btn>
          {helps && grant === 'never' && <Item title="The camera is off" sub="Turn it on in Settings" tone="info" />}
          {helps && denials > 0 && !has && <p className="text-center text-[13px] text-soft">Or type the ticket number</p>}
        </Phone>
        <Row className="justify-center">
          <Btn onClick={reset} disabled={!has && !stuck}>Reinstall the app</Btn>
        </Row>
      </Side>
      <Side label="What your code gets">
        <Note live tone={stuck && !helps ? 'bad' : has ? 'good' : 'plain'} className="min-h-[84px]">
          <Rich>{says}</Rich>
        </Note>
        <Log label="Answers from Android" lines={log} empty="Nobody asked yet." height={110} />
        <Toggle label="The app helps after a “no”" checked={helps} onChange={setHelps} />
      </Side>
    </Sides>
  );
}

/** Records what the learner's code asks for. The stand-in object is shared, so keep the first version. */
const SUPPORT = `
import { PermissionsAndroid } from 'react-native';
const asked = [];
if (!PermissionsAndroid.first) PermissionsAndroid.first = PermissionsAndroid.request;
PermissionsAndroid.request = async (permission, why) => {
  asked.push(permission);
  return PermissionsAndroid.first(permission, why);
};
`;
const PREVIEW = (component: string) => `
import { View, Text, Pressable } from 'react-native';
function Preview() {
  const [answer, setAnswer] = React.useState('granted');
  const [settings, setSettings] = React.useState(0);
  const Screen = typeof ${component} === 'function' ? ${component} : null;
  React.useEffect(() => {
    const id = setInterval(() => setSettings(phone.opened().length), 300);
    return () => clearInterval(id);
  }, []);
  return (
    <View style={{ flex: 1, paddingTop: 47 }}>
      <View style={{ flex: 1 }}>{Screen ? <Screen key={answer} /> : null}</View>
      <View style={{ padding: 10, gap: 6, backgroundColor: '#eee' }}>
        <Text style={{ textAlign: 'center' }}>{settings ? 'Settings opened' : 'The user will say:'}</Text>
        {[['granted', 'Allow'], ['denied', 'Don’t allow'], ['never_ask_again', 'Never ask me again']].map(([value, label]) => (
          <Pressable key={value} accessibilityRole="button" onPress={() => { phone.setPermission(value); setAnswer(value); }}
            style={{ padding: 7, borderRadius: 8, backgroundColor: answer === value ? '#333' : 'white' }}>
            <Text style={{ textAlign: 'center', color: answer === value ? 'white' : 'black' }}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}`;

export const lesson: Lesson = {
  id: 'permissions',
  goal: 'ask for a permission at the right moment, and build a screen that still works after every possible answer.',
  words: [
    ['Permission', 'Something private that the app may only use when the user agrees, like the camera.'],
    ['Runtime request', 'The question Android shows while the app is running.'],
    ['Rationale', 'A short reason, shown before the question: “we need the camera to scan your ticket”.'],
    ['Approximate location', 'A rough place, a neighbourhood. The user can give you that instead of the exact spot.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Say no two times',
      intro: 'You are a user who doesn’t trust this parking app. Press **Scan ticket** and choose **Don’t allow**. Do it again. Then press the button a third time.',
      View: Watch,
      takeaway: 'You get about **two chances**. After the second no, Android doesn’t show the question any more, and your code gets `never_ask_again`. If the app says nothing then, its button looks broken.',
      simulated: 'The dialog is a drawing. The rule of two is real since Android 11. The text in the dialog differs per phone and permission.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'The parking app asks **when the user taps Scan**, not when the app starts. Then it has a plan for each of the three answers.',
      file: 'scanTicket.js',
      lang: 'js',
      code: `
async function scanTicket() {
  const { PERMISSIONS, RESULTS } = PermissionsAndroid;

  const answer = await PermissionsAndroid.request(
    PERMISSIONS.CAMERA,
    {
      title: 'Scan your ticket',
      message: 'We use the camera to read the code.',
      buttonPositive: 'OK',
    },
  );

  if (answer === RESULTS.GRANTED) {
    openCamera();
  } else if (answer === RESULTS.NEVER_ASK_AGAIN) {
    showSettingsButton();
  } else {
    showNumberField();
  }
}`,
      controls: { user: choice('The user says', ['yes', 'no', 'no, then yes', 'no, two times']) },
      frames: ({ user }) => {
        const answer = user === 'no' ? 'denied' : user === 'no, two times' ? 'never_ask_again' : 'granted';
        const start = { at: 'async function', say: 'The user tapped **Scan ticket**. So they know why the camera is needed. This is the best moment to ask.', vars: { before: user.startsWith('no,') ? 'said no' : 'never asked' } };
        const middle =
          user === 'no, then yes'
            ? [
                { at: ['title:', 'message:', 'buttonPositive:'], say: 'They said no last time. So React Native first shows **your reason** in a small window. This is the rationale.', vars: { before: 'said no', 'on screen': 'your reason' } },
                { at: 'PermissionsAndroid.request(', say: 'They tap OK. Now Android shows its own question, and they agree this time.', vars: { before: 'said no', 'on screen': 'Android’s question' } },
              ]
            : user === 'no, two times'
              ? [{ at: 'PermissionsAndroid.request(', say: 'Android remembers two times no. It shows **nothing**, and answers at once.', vars: { before: 'said no, twice', 'on screen': 'nothing' } }]
              : [{ at: 'PermissionsAndroid.request(', say: 'Android shows its question on top of your app. Your code waits at `await`. The reason is skipped, because this is the first time.', vars: { before: 'never asked', 'on screen': 'Android’s question' } }];
        const end =
          answer === 'granted'
            ? { at: ['RESULTS.GRANTED', 'openCamera()'], say: 'Yes. Open the camera.' }
            : answer === 'denied'
              ? { at: 'showNumberField()', say: 'No, for now. The user can still **type** the ticket number. The app stays useful.' }
              : { at: ['RESULTS.NEVER_ASK_AGAIN', 'showSettingsButton()'], say: 'We can’t ask any more. Only the user can change it, in Settings. So we explain it and offer a button that goes there.' };
        return [start, ...middle, { at: 'const answer', say: `The answer is a plain text: \`${answer}\`.`, vars: { answer } }, { ...end, vars: { answer } }];
      },
      View: ({ values, isLast }) => (
        <Phone os="android" title="Parking" label="Parking app" height={210}>
          {!isLast ? (
            <Item title="Ticket" sub="Not scanned yet" />
          ) : values.user === 'no' ? (
            <>
              <Item title="Ticket number" sub="Type it here" tone="info" />
              <Item title="Try the camera again" />
            </>
          ) : values.user === 'no, two times' ? (
            <>
              <Item title="The camera is off" sub="Parking can’t scan" tone="warn" />
              <Item title="Open Settings" />
            </>
          ) : (
            <Item title="Camera is open" sub="Point it at the code" tone="good" />
          )}
        </Phone>
      ),
      more: {
        title: 'What about location?',
        body: 'Since Android 12 the user picks **Precise** or **Approximate**. Ask for both permissions in one go. If they pick approximate, only `ACCESS_COARSE_LOCATION` is granted. Check that one too, and keep working with the rough place. Both lines must be in the manifest.',
        lang: 'js',
        code: `
const FINE = PERMISSIONS.ACCESS_FINE_LOCATION;
const COARSE = PERMISSIONS.ACCESS_COARSE_LOCATION;

const answers = await PermissionsAndroid.requestMultiple([FINE, COARSE]);

if (answers[FINE] === 'granted') showExactSpot();
else if (answers[COARSE] === 'granted') showNeighbourhood();
else askForAnAddress();`,
      },
      simulated: 'The code is real React Native code. Here we show its path step by step, and the phone is a drawing.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'You call `request` for the camera, but forgot the line in `AndroidManifest.xml`. What does the user see?',
          right: 2,
          options: [
            ['The normal question', 'Android only asks for things that are listed in the manifest.'],
            ['A crash', 'Asking doesn’t crash. It is quieter than that, so it is easy to miss.'],
            ['Nothing. The answer is not `granted`', 'No line in the manifest means no question. Always check both places.'],
          ],
        },
        {
          ask: 'An app asks for camera, location and notifications **as soon as it opens** for the first time. What is the risk?',
          right: 0,
          options: [
            ['Users say no to all three, and you have used up chances', 'They don’t know yet what they are for. After the second no you can’t ask again.'],
            ['Android only shows the first question', 'It shows them one after another. That is what makes people annoyed.'],
            ['The store refuses every app that does this', 'It is allowed. It is only a bad idea.'],
          ],
        },
        {
          ask: 'The user picks **Only this time** for the microphone. They come back the next day and tap Record. What should your code do?',
          right: 1,
          options: [
            ['Use the microphone, because it was granted yesterday', 'That permission ended soon after they left the app. Never save “granted” yourself.'],
            ['Call `request` again, like always', 'If it is still granted, you get `granted` at once. If not, Android asks again.'],
            ['Send them to Settings', 'That is only for `never_ask_again`. Here Android can ask normally.'],
          ],
        },
        {
          ask: 'You ask for precise and approximate location together. The user picks **Approximate**. What do you get?',
          right: 1,
          options: [
            ['`denied` for both', 'They did share something: a rough place.'],
            ['`COARSE` is granted, and `FINE` is not', 'Your app knows the neighbourhood. That is enough for a weather app, or for shops nearby.'],
            ['`granted` for both, but the numbers are wrong', 'Android tells you honestly which one you have.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A language app lets people practise speaking. It needs the **microphone**. If the answer is no, the lesson goes on with reading. Change the answer in the preview to see both.',
      file: 'SpeakButton.jsx',
      lang: 'jsx',
      code: `
import { useState } from 'react';
import { PermissionsAndroid, Pressable, Text, View } from 'react-native';

export default function SpeakButton() {
  const [mode, setMode] = useState('Tap to start');

  async function start() {
    const { PERMISSIONS, RESULTS } = PermissionsAndroid;
    const answer = [[wait]] PermissionsAndroid.request(
      PERMISSIONS.[[what]],
    );
    setMode(
      answer === RESULTS.[[yes]]
        ? 'Listening…'
        : 'Read it instead',
    );
  }

  return (
    <View style={{ padding: 20, gap: 16 }}>
      <Text style={{ fontSize: 22 }}>{mode}</Text>
      <Pressable accessibilityRole="button" onPress={start}>
        <Text style={{ fontSize: 18, color: 'blue' }}>Speak</Text>
      </Pressable>
    </View>
  );
}`,
      gaps: {
        wait: { answer: 'await', hint: 'The user needs time to answer. Which word makes the code wait for a promise?', say: (v) => (v === 'async' ? '`async` goes before `function`. The word for waiting is its partner.' : undefined) },
        what: { answer: 'RECORD_AUDIO', hint: 'Android calls it “record audio”. Capital letters, with a `_` between the words.', say: (v) => (/MICRO/i.test(v) ? 'That is how iOS calls it. Android’s name is “record audio”, in capitals.' : v.toUpperCase().replace(/\W/g, '_') === 'RECORD_AUDIO' ? 'Right words. Use capital letters and a `_`.' : undefined) },
        yes: { answer: 'GRANTED', hint: 'The good answer. It is not `ALLOWED`: Android says a permission is **granted**.', say: (v) => (v === 'DENIED' ? 'That is the no. Then the app would listen exactly when it may not.' : v.toUpperCase() === 'GRANTED' ? 'Yes, but in capital letters.' : undefined) },
      },
      wrong: { wait: 'await', what: 'RECORD_AUDIO', yes: 'DENIED' },
      run: {
        env: 'rn',
        support: SUPPORT,
        preview: PREVIEW('SpeakButton'),
        checks: [
          {
            name: 'It asks for the microphone, after the tap',
            run: async (t) => {
              await t.render();
              t.expect(Number(await t.eval('asked.length')) === 0, 'It asks before anyone tapped.');
              await t.click('Speak');
              const asked = await t.eval('asked[0]');
              t.expect(asked === 'android.permission.RECORD_AUDIO', asked ? `It asked for ${String(asked)}, not for the microphone.` : 'There is no such name in `PERMISSIONS`. Android calls it “record audio”.');
            },
          },
          {
            name: 'After a yes it listens',
            run: async (t) => {
              await t.eval(`phone.setPermission('granted')`);
              await t.render();
              await t.click('Speak');
              t.expect((await t.text()).includes('Listening…'), 'The user said yes, but the app doesn’t listen.');
            },
          },
          {
            name: 'After a no it goes on without sound',
            run: async (t) => {
              await t.eval(`phone.setPermission('denied')`);
              await t.render();
              await t.click('Speak');
              t.expect((await t.text()).includes('Read it instead'), 'The user said no. The text should be “Read it instead”.');
            },
          },
        ],
      },
      passed: 'It asks after the tap, waits for the answer, and has something to offer in both cases.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Finish the check-in button of a swimming pool app. A tap on **Scan card** asks for the **camera**. Then show one of three things: `Camera is open` after a yes, `Type your card number` after a no, and a button **Open settings** when Android won’t ask any more. That button calls `Linking.openSettings()`. Don’t ask before the tap.',
      file: 'CheckIn.jsx',
      starter: `import { useState } from 'react';
import { Linking, PermissionsAndroid, Pressable, Text, View } from 'react-native';

export default function CheckIn() {
  const [answer, setAnswer] = useState(null);

  async function scan() {
    // 1. ask for the camera, and remember the answer
  }

  return (
    <View style={{ padding: 20, gap: 16 }}>
      <Pressable accessibilityRole="button" onPress={scan}>
        <Text style={{ fontSize: 18, color: 'blue' }}>Scan card</Text>
      </Pressable>
      {/* 2. show something for each of the three answers */}
    </View>
  );
}
`,
      answer: `import { useState } from 'react';
import { Linking, PermissionsAndroid, Pressable, Text, View } from 'react-native';

export default function CheckIn() {
  const [answer, setAnswer] = useState(null);

  async function scan() {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CAMERA,
    );
    setAnswer(result);
  }

  return (
    <View style={{ padding: 20, gap: 16 }}>
      <Pressable accessibilityRole="button" onPress={scan}>
        <Text style={{ fontSize: 18, color: 'blue' }}>Scan card</Text>
      </Pressable>
      {answer === 'granted' && <Text>Camera is open</Text>}
      {answer === 'denied' && <Text>Type your card number</Text>}
      {answer === 'never_ask_again' && (
        <Pressable accessibilityRole="button" onPress={() => Linking.openSettings()}>
          <Text style={{ fontSize: 18, color: 'blue' }}>Open settings</Text>
        </Pressable>
      )}
    </View>
  );
}
`,
      alts: [
        `import { useState } from 'react';
import { Linking, PermissionsAndroid, Pressable, Text, View } from 'react-native';
export default function CheckIn() {
  const [answer, setAnswer] = useState(null);
  async function scan() {
    const { PERMISSIONS, RESULTS } = PermissionsAndroid;
    if (await PermissionsAndroid.check(PERMISSIONS.CAMERA)) {
      setAnswer(RESULTS.GRANTED);
      return;
    }
    setAnswer(await PermissionsAndroid.request(PERMISSIONS.CAMERA));
  }
  let body = null;
  if (answer === 'granted') body = <Text>Camera is open</Text>;
  else if (answer === 'never_ask_again') body = <Pressable onPress={() => Linking.openSettings()}><Text>Open settings</Text></Pressable>;
  else if (answer) body = <Text>Type your card number</Text>;
  return <View><Pressable onPress={scan}><Text>Scan card</Text></Pressable>{body}</View>;
}`,
        `import * as React from 'react';
import { Button, Linking, PermissionsAndroid as P, Text, View } from 'react-native';

const views = {
  [P.RESULTS.GRANTED]: () => <Text>Camera is open</Text>,
  [P.RESULTS.DENIED]: () => <Text>Type your card number</Text>,
  [P.RESULTS.NEVER_ASK_AGAIN]: () => <Button title="Open settings" onPress={Linking.openSettings} />,
};
export default class CheckIn extends React.Component {
  state = { result: '' };
  scan = () =>
    P.request('android.permission.CAMERA', { title: 'Camera', message: 'To scan your card', buttonPositive: 'OK' })
      .then((result) => this.setState({ result }));
  render() {
    const Now = views[this.state.result];
    return (
      <View>
        <Button title="Scan card" onPress={this.scan} />
        {Now ? <Now /> : null}
      </View>
    );
  }
}`,
      ],
      wrong: [
        `import { useState } from 'react';
import { PermissionsAndroid, Pressable, Text, View } from 'react-native';
export default function CheckIn() {
  const [ok, setOk] = useState(null);
  async function scan() {
    const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
    setOk(result === 'granted');
  }
  return (
    <View>
      <Pressable onPress={scan}><Text>Scan card</Text></Pressable>
      {ok === true && <Text>Camera is open</Text>}
      {ok === false && <Text>Type your card number</Text>}
    </View>
  );
}`,
        `import { useEffect, useState } from 'react';
import { Linking, PermissionsAndroid, Pressable, Text, View } from 'react-native';
export default function CheckIn() {
  const [answer, setAnswer] = useState(null);
  const scan = () => PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA).then(setAnswer);
  useEffect(() => { scan(); }, []);
  return (
    <View>
      <Pressable onPress={scan}><Text>Scan card</Text></Pressable>
      {answer === 'granted' && <Text>Camera is open</Text>}
      {answer === 'denied' && <Text>Type your card number</Text>}
      {answer === 'never_ask_again' && <Pressable onPress={() => Linking.openSettings()}><Text>Open settings</Text></Pressable>}
    </View>
  );
}`,
      ],
      hints: [
        'In `scan`: `const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);` and then `setAnswer(result);`',
        'The three answers are the texts `granted`, `denied` and `never_ask_again`.',
        'For each one, add a line like `{answer === \'granted\' && <Text>Camera is open</Text>}`. The last one is a `Pressable` with `onPress={() => Linking.openSettings()}`.',
      ],
      run: {
        env: 'rn',
        support: SUPPORT,
        preview: PREVIEW('CheckIn'),
        checks: [
          {
            name: 'It asks for the camera, only after the tap',
            run: async (t) => {
              // Not granted yet, so code that calls check() first must still ask.
              await t.eval(`phone.setPermission('denied')`);
              await t.render();
              t.expect(Number(await t.eval('asked.length')) === 0, 'It asks as soon as the screen opens. Wait for the tap on **Scan card**.');
              await t.click('Scan card');
              const asked = (await t.eval('asked')) as string[];
              t.expect(asked.length > 0, 'I tapped “Scan card”, but nothing was asked. Call PermissionsAndroid.request.');
              t.expect(asked[0] === 'android.permission.CAMERA', `It asked for ${String(asked[0])}. It should ask for the camera.`);
            },
          },
          {
            name: 'Yes: the camera opens',
            run: async (t) => {
              await t.eval(`phone.setPermission('granted')`);
              await t.render();
              await t.click('Scan card');
              t.expect((await t.text()).includes('Camera is open'), `The user said yes. The screen says “${await t.text()}”, but not “Camera is open”.`);
            },
          },
          {
            name: 'No: they can type the number',
            run: async (t) => {
              await t.eval(`phone.setPermission('denied')`);
              await t.render();
              await t.click('Scan card');
              const text = await t.text();
              t.expect(text.includes('Type your card number'), `The user said no. The screen says “${text}”, but not “Type your card number”.`);
              t.expect(!text.includes('Open settings'), 'After one no, Android can still ask again. Show “Open settings” only for never_ask_again.');
            },
          },
          {
            name: 'Never ask again: a button opens Settings',
            run: async (t) => {
              await t.eval(`phone.setPermission('never_ask_again')`);
              await t.render();
              await t.click('Scan card');
              const text = await t.text();
              t.expect(text.includes('Open settings'), `Android won’t ask any more. The screen says “${text}”. It should show a button “Open settings”.`);
              await t.click('Open settings');
              t.expect(((await t.eval('phone.opened()')) as string[]).includes('settings'), 'I tapped “Open settings”, but the Settings app didn’t open. Call Linking.openSettings().');
            },
          },
        ],
      },
      passed: 'Three answers, three plans. Nobody gets stuck at the door of the pool.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Show bus stops near you', body: 'Android 12 wants both location permissions in one question, so I ask for them together. If the user refuses, we say that location is needed.' },
      file: 'NearbyStops.jsx',
      lang: 'jsx',
      diff: `
  const { PERMISSIONS, RESULTS } = PermissionsAndroid;
+ const FINE = PERMISSIONS.ACCESS_FINE_LOCATION;
+ const COARSE = PERMISSIONS.ACCESS_COARSE_LOCATION;

  async function findStops() {
+   const answers = await PermissionsAndroid.requestMultiple([
+     FINE,
+     COARSE,
+   ]);
+   if (answers[FINE] !== RESULTS.GRANTED) {
+     setMessage('We can’t work without your location.');
+     return;
+   }
    const place = await getPosition();
    setStops(await api.stopsNear(place));
  }`,
      bug: {
        line: 'answers[FINE] !== RESULTS.GRANTED',
        why: 'It only looks at the precise permission. Someone who picked **Approximate** did share a location, but gets the refusal message.',
        miss: 'That line is fine. Think about a user who picks “Approximate” in the dialog.',
        missAt: {
          'requestMultiple([': 'Asking for both together is right. What does the code do with the two answers?',
          'We can’t work without': 'The text is a bit harsh, but look one line higher: who gets to see it?',
        },
      },
      questions: [
        {
          ask: 'A user picks **Approximate** and **While using the app**. What do they see?',
          right: 1,
          options: [
            ['Bus stops in their neighbourhood', 'The app could do that, but it stops before it asks for the place.'],
            ['“We can’t work without your location”', '`COARSE` is granted, `FINE` is not. The code treats that as a no.'],
            ['The question again', 'Nothing in this code asks a second time.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 2,
          options: [
            ['Ask only for `ACCESS_FINE_LOCATION`', 'Android may ignore that request. It wants both together.'],
            ['Show the question again until they pick Precise', 'That is nagging. After two refusals Android stops showing it.'],
            ['Go on when **either** one is granted', 'A rough place is enough to find bus stops nearby.'],
          ],
        },
      ],
      takeaway: 'for every permission, walk through **all** answers: yes, no, never again, only this time, approximate. **Does each one lead somewhere useful?**',
    },
  ],
  recap: {
    points: [
      'Private things need two steps: a line in the manifest, and a question while the app runs.',
      'Ask when the user taps the thing that needs it. Then they understand why.',
      'There are three answers: `granted`, `denied` and `never_ask_again`. Have a plan for each.',
      'After two times no, only Settings can turn it on. Offer `Linking.openSettings()`.',
      'Don’t remember “granted” yourself. It can end, so ask Android every time you need it.',
    ],
    explain: {
      ask: 'Support writes: “some users say the scan button does nothing”. What could it be, and how do you check?',
      answer:
        'I think they said no to the camera two times. After that, Android doesn’t show the question any more, and our request comes back with never_ask_again right away. If our code only handles yes and no, nothing happens on the screen. I can repeat it on my phone by choosing “Don’t allow” twice. The fix is to show a short text and a button that opens Settings, and to let them type the code by hand.',
    },
    sources: [
      { title: 'React Native docs: PermissionsAndroid', url: 'https://reactnative.dev/docs/permissionsandroid' },
      { title: 'Android docs: Request runtime permissions', url: 'https://developer.android.com/training/permissions/requesting' },
      { title: 'Android docs: Request location at runtime', url: 'https://developer.android.com/develop/sensors-and-location/location/permissions/runtime' },
      { title: 'React Native docs: Linking', url: 'https://reactnative.dev/docs/linking' },
    ],
    versions: '“Only this time” and the rule of two came with Android 11, approximate location with Android 12. Checked with Android 17 and React Native 0.89.',
  },
};
