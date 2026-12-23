import { useState } from 'react';
import { Btn, Item, Log, Phone, Side, Sides, StateMap, SystemDialog, Toggle, type LogLine } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

type Memory = 'new' | 'no' | 'yes';
type Screen = 'app' | 'ask' | 'nothing' | 'recording';

function Watch({ done }: WatchProps) {
  const [memory, setMemory] = useState<Memory>('new');
  const [screen, setScreen] = useState<Screen>('app');
  const [silent, setSilent] = useState(false);
  const [log, setLog] = useState<LogLine[]>([]);
  const say = (...lines: LogLine[]) => setLog((old) => [...old, ...lines]);
  const record = () => {
    if (memory === 'new') {
      setScreen('ask');
      return say('# The app asks for the microphone', { text: 'iOS shows its question.', tone: 'good' });
    }
    if (memory === 'yes') {
      setScreen('recording');
      return say('# The app asks for the microphone', { text: 'iOS says yes. No question needed.', tone: 'good' });
    }
    setScreen('nothing');
    setSilent(true);
    say('# The app asks for the microphone', { text: 'iOS says no. It shows nothing.', tone: 'bad' });
  };
  const answer = (next: Memory) => {
    setMemory(next);
    setScreen(next === 'yes' ? 'recording' : 'app');
    say(next === 'yes' ? 'The person taps Allow.' : 'The person taps Don’t Allow.');
    if (next === 'yes' && silent) done();
  };
  return (
    <Sides>
      <Side label="The phone">
        <Phone
          title="Voice notes"
          label="Voice notes app"
          height={262}
          overlay={
            screen === 'ask' && (
              <SystemDialog title="“Voice notes” would like to use the microphone" body="Record your voice notes.">
                <Btn size="sm" onClick={() => answer('no')}>
                  Don’t Allow
                </Btn>
                <Btn size="sm" onClick={() => answer('yes')}>
                  Allow
                </Btn>
              </SystemDialog>
            )
          }
        >
          <Item title="Shopping" sub="12 seconds" />
          <Item
            title="New note"
            sub={screen === 'recording' ? 'Recording…' : screen === 'nothing' ? 'Nothing happens' : 'Not recorded yet'}
            tone={screen === 'recording' ? 'good' : screen === 'nothing' ? 'bad' : undefined}
          />
          <Btn variant="primary" className="mt-auto" onClick={record} disabled={screen === 'ask'}>
            Record
          </Btn>
        </Phone>
      </Side>
      <Side label="What iOS remembers">
        <StateMap
          label="The answer iOS has saved"
          current={memory}
          states={[
            { id: 'new', title: 'Not asked yet', sub: 'The next request shows the question' },
            { id: 'no', title: 'No', sub: 'Requests fail without a question', tone: 'bad' },
            { id: 'yes', title: 'Yes', sub: 'Requests work without a question', tone: 'good' },
          ]}
        />
        {memory === 'new' ? (
          <p className="flex min-h-11 items-center text-sm text-soft">In the iOS Settings, there is no switch for this app yet.</p>
        ) : (
          <Toggle
            label="iOS Settings: microphone for this app"
            checked={memory === 'yes'}
            onChange={(next) => {
              setMemory(next ? 'yes' : 'no');
              setScreen('app');
              say(`# In iOS Settings: ${next ? 'on. Now tap Record.' : 'off'}`);
              if (next && silent) done();
            }}
          />
        )}
        {silent && (
          <Btn
            disabled={memory === 'new'}
            onClick={() => {
              setMemory('new');
              setScreen('app');
              say('# App deleted and installed again', 'iOS forgot the answer.');
            }}
          >
            Delete the app and install it again
          </Btn>
        )}
        <Log label="What happens" lines={log} empty="Tap “Record” in the phone." height={110} />
      </Side>
    </Sides>
  );
}

const CASES = ['Says yes', 'Says no', 'Said no before', 'Back from Settings'] as const;

/** A stand-in for the real library. `camera` is the memory of iOS. The preview adds its own question on screen. */
const LIBRARY = `
import * as ReactNative from 'react-native';
const camera = { status: 'denied', answer: 'granted', asked: 0, settings: 0, ask: null, open: null };
camera.toSettings = () => {
  camera.settings += 1;
  if (camera.open) camera.open();
};
defineModule('react-native-permissions', {
  PERMISSIONS: { IOS: { CAMERA: 'ios.permission.CAMERA', PHOTO_LIBRARY: 'ios.permission.PHOTO_LIBRARY', MICROPHONE: 'ios.permission.MICROPHONE' } },
  RESULTS: { UNAVAILABLE: 'unavailable', BLOCKED: 'blocked', DENIED: 'denied', GRANTED: 'granted', LIMITED: 'limited' },
  check: async () => camera.status,
  request: async () => {
    if (camera.status !== 'denied') return camera.status;
    camera.asked += 1;
    camera.status = camera.ask ? await camera.ask() : camera.answer;
    return camera.status;
  },
  openSettings: async () => camera.toSettings(),
});
// React Native has its own way to the Settings. It is just as good.
defineModule('react-native', { ...ReactNative, Linking: { ...ReactNative.Linking, openSettings: async () => camera.toSettings() } });`;

/** Draws the iOS question and a small Settings page around the learner's screen. */
const preview = (component: string, thing: string, answers: [string, string][]) => `
import { Pressable, Text, View } from 'react-native';
const line = { borderWidth: 1, borderColor: '#d4d4d8', borderRadius: 12, padding: 11, alignItems: 'center' };
function Preview() {
  const [question, setQuestion] = React.useState(null);
  const [settings, setSettings] = React.useState(false);
  const [round, setRound] = React.useState(0);
  camera.ask = () => new Promise((resolve) => setQuestion(() => resolve));
  camera.open = () => { phone.setAppState('background'); setSettings(true); };
  const reply = (status) => { setQuestion(null); question(status); };
  const back = (status) => { camera.status = status; setSettings(false); phone.setAppState('active'); };
  const Screen = typeof ${component} === 'function' ? ${component} : null;
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={{ flex: 1, paddingTop: 47, paddingHorizontal: 10 }}>{Screen ? <Screen key={round} /> : null}</View>
      <Pressable style={{ alignItems: 'center', paddingBottom: 28 }} onPress={() => { camera.status = 'denied'; setRound(round + 1); }}>
        <Text style={{ color: '#52525b', fontSize: 13 }}>Install the app again</Text>
      </Pressable>
      {question ? (
        <View style={{ position: 'absolute', inset: 0, backgroundColor: '#0008', justifyContent: 'center', padding: 28 }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 16, gap: 8 }}>
            <Text style={{ fontWeight: '600', textAlign: 'center', marginBottom: 6 }}>iOS asks: may this app use ${thing}?</Text>
            ${answers.map(([label, status]) => `<Pressable style={line} onPress={() => reply('${status}')}><Text>${label}</Text></Pressable>`).join('\n            ')}
          </View>
        </View>
      ) : null}
      {settings ? (
        <View style={{ position: 'absolute', inset: 0, backgroundColor: '#f4f4f5', paddingTop: 60, paddingHorizontal: 20, gap: 10 }}>
          <Text style={{ fontSize: 22, fontWeight: '700' }}>iOS Settings</Text>
          <Pressable style={{ ...line, backgroundColor: '#fff' }} onPress={() => back('granted')}><Text>Turn it on and go back</Text></Pressable>
          <Pressable style={{ ...line, backgroundColor: '#fff' }} onPress={() => back('blocked')}><Text>Leave it off and go back</Text></Pressable>
        </View>
      ) : null}
    </View>
  );
}`;

const HEAD = `import { useEffect, useState } from 'react';
import { Button, Text, View, useAppState } from 'react-native';
import {
  PERMISSIONS, RESULTS, check, openSettings, request,
} from 'react-native-permissions';

const CAMERA = PERMISSIONS.IOS.CAMERA;
`;

export const lesson: Lesson = {
  id: 'permissions',
  goal: 'ask for the camera or the photos at the right moment, and help people who said no.',
  words: [
    ['Permission', 'The person’s “yes” that your app needs before it can use the camera, the photos and so on.'],
    ['System prompt', 'The question that iOS draws itself. You choose one sentence in it, not the buttons.'],
    ['Blocked', 'The person said no. iOS will not show the question again.'],
    ['Limited', 'The person said yes, but only for some things, such as five chosen photos.'],
    ['Usage description', 'The sentence in `Info.plist` that says why you ask. Without it, the app closes.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The question that comes only once',
      intro: 'Tap **Record** and answer **Don’t Allow**. Then tap **Record** again. Where is the question? Now find a way to make the recording work.',
      View: Watch,
      takeaway: 'iOS asks **one time** and remembers the answer. After a no, your app can ask as often as it likes: nobody sees a question. Only the person can change it, in the iOS Settings.',
      simulated: 'This is a model of the microphone. Real apps ask through a library or native code. Location has an extra answer, “Allow Once”.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'Many React Native apps use the library `react-native-permissions`. This parking app scans tickets. It has **one screen for each answer**. Pick what the person does.',
      file: 'ScanTicket.jsx',
      lang: 'jsx',
      code: `
export default function ScanTicket() {
  const appState = useAppState();
  const [camera, setCamera] = useState(null);

  useEffect(() => {
    if (appState === 'active') check(CAMERA).then(setCamera);
  }, [appState]);

  if (camera === RESULTS.GRANTED) return <Scanner />;

  if (camera === RESULTS.DENIED) {
    const ask = () => request(CAMERA).then(setCamera);
    return <WhyWeAsk onContinue={ask} />;
  }

  if (camera === RESULTS.BLOCKED) {
    return <CameraIsOff onFix={() => openSettings()} />;
  }
  return null;
}`,
      controls: { past: choice('The person…', CASES) },
      frames: ({ past }) => {
        const look = { at: 'check(CAMERA)', say: '`check` only **looks** at what iOS remembers. It never shows a question. So it is safe to call it at the start.' };
        if (past === 'Says yes' || past === 'Says no') {
          const yes = past === 'Says yes';
          return [
            { ...look, vars: { camera: 'null' } },
            { at: 'camera === RESULTS.DENIED', say: 'The library says `denied`. The word is confusing: here it means **not yes yet, but you may ask**.', vars: { camera: "'denied'" } },
            { at: '<WhyWeAsk', say: 'First our own screen. It says why we need the camera, with one button: **Continue**. iOS has not asked anything yet.', vars: { camera: "'denied'" } },
            { at: 'request(CAMERA)', say: 'The person taps Continue. Now `request` makes iOS show its question. This is our one chance.', vars: { camera: "'denied'" } },
            yes
              ? { at: 'camera === RESULTS.GRANTED', say: 'They tap Allow. The answer goes into the state, the screen draws again, and the scanner opens.', vars: { camera: "'granted'" } }
              : { at: 'camera === RESULTS.BLOCKED', say: 'They tap Don’t Allow. From now on it is `blocked`. We don’t ask again, because nobody would see it.', vars: { camera: "'blocked'" } },
            ...(yes ? [] : [{ at: '<CameraIsOff', say: 'So we say what is off, and offer a button to the iOS Settings. The rest of the app keeps working.', vars: { camera: "'blocked'" } }]),
          ];
        }
        if (past === 'Said no before') {
          return [
            { ...look, vars: { camera: 'null' } },
            { at: 'camera === RESULTS.BLOCKED', say: 'iOS remembers the no from last week. We know it without asking.', vars: { camera: "'blocked'" } },
            { at: '<CameraIsOff', say: 'A clear message is better than a button that does nothing. `openSettings()` opens the page of this app in the iOS Settings.', vars: { camera: "'blocked'" } },
          ];
        }
        return [
          { at: 'useAppState()', say: 'The person was in the iOS Settings and comes back. `appState` changes to `active`, so this component runs again.', vars: { appState: "'active'", camera: "'blocked'" } },
          { at: '[appState]', say: 'This list says: run the effect again when `appState` changes. It just did.', vars: { appState: "'active'", camera: "'blocked'" } },
          { ...look, say: 'So we look again. Without this line, the screen would still say “Camera is off”.', vars: { appState: "'active'", camera: "'blocked'" } },
          { at: 'camera === RESULTS.GRANTED', say: 'Now it is `granted`. The scanner opens by itself, without another tap.', vars: { appState: "'active'", camera: "'granted'" } },
        ];
      },
      View: ({ frame, values }) => {
        const at = String(frame.at);
        const text = at.includes('GRANTED') ? 'scan' : at.includes('WhyWeAsk') || at === 'request(CAMERA)' ? 'why' : at.includes('CameraIsOff') || values.past === 'Back from Settings' ? 'off' : 'empty';
        return (
          <Phone
            title="Scan a ticket"
            label="Parking app"
            height={226}
            overlay={
              at === 'request(CAMERA)' && (
                <SystemDialog title="“Park Easy” would like to use the camera" body="Scan the code on your ticket.">
                  <span className="rounded-lg border px-3 py-1.5 text-sm">Don’t Allow</span>
                  <span className="rounded-lg border px-3 py-1.5 text-sm">Allow</span>
                </SystemDialog>
              )
            }
          >
            {text === 'scan' && <div className="grid flex-1 place-items-center rounded-xl border border-good-line bg-good-bg text-good">Point at the ticket</div>}
            {text === 'empty' && <div className="grid flex-1 place-items-center text-soft">…</div>}
            {text === 'why' && (
              <>
                <p>We use the camera to read the code on your ticket.</p>
                <span className="mt-auto rounded-lg bg-primary px-3 py-2 text-center text-primary-foreground">Continue</span>
              </>
            )}
            {text === 'off' && (
              <>
                <p>Camera is off. You can turn it on in Settings.</p>
                <span className="mt-auto rounded-lg border px-3 py-2 text-center">Open Settings</span>
              </>
            )}
          </Phone>
        );
      },
      more: {
        title: 'Do I need the permission at all?',
        body: 'Sometimes not. If a person only picks one photo for a profile, use the photo picker that is built into iOS. It runs outside your app and hands over only the chosen photo, so iOS asks nothing. Before you ask for a permission, check if there is a picker for it. The best question is the one you don’t need.',
      },
      simulated: 'We show the lines that matter. The iOS question also makes the app inactive for a moment, so `check` runs one more time after it. It gets the same answer.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'A gym app asks for the camera, the location and the contacts as soon as it opens. A person taps “Don’t Allow” three times. A week later they tap “Scan my card”. The app calls `request` for the camera. What do they see?',
          right: 2,
          options: [
            ['The iOS question, because a week has passed', 'iOS doesn’t forget after a while. The answer stays.'],
            ['The iOS question, because now they tapped a button', 'The reason doesn’t matter to iOS. The one question was used at the start.'],
            ['No question at all', '`request` comes back with `blocked` right away. The one chance was wasted when nobody knew why.'],
          ],
        },
        {
          ask: 'A recipe app shows photos only with `if (status === "granted")`. For everything else it says “No access”. A person allows **3 chosen photos**. What do they see?',
          right: 0,
          options: [
            ['“No access”', 'The status is `limited`, not `granted`. They said yes, and the app acts as if they said no.'],
            ['Their 3 photos', 'That would be right. But this code doesn’t know the word `limited`.'],
            ['All their photos', 'iOS never gives more than what the person picked.'],
          ],
        },
        {
          ask: 'You make your own screen that explains the camera, before the iOS question. What should it have as a button?',
          right: 1,
          options: [
            ['One button: “Allow”', 'It looks like the real question. People think they are done, and then the next one comes. Apple says: don’t.'],
            ['One button: “Continue”', 'It promises nothing. It leads to the real question, where the person decides.'],
            ['Two buttons: “Allow” and “Not now”', 'Apple wants no way out here. The iOS question comes next, and it already has a no.'],
          ],
        },
        {
          ask: 'An app calls `check` one time, in an effect with `[]`. The person sees “Camera is off”, opens the iOS Settings, turns it on and comes back. The app was not closed. What do they see?',
          right: 1,
          options: [
            ['The scanner', 'For that, the app would have to look again. With `[]` it looks only once.'],
            ['Still “Camera is off”', 'The answer in the state is old. Check again each time the app becomes active.'],
            ['The iOS question', 'iOS knows the answer already. It has no reason to ask.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A plant diary shows your photos. A person can allow **all** photos, only **some**, or none. Type the missing words. `PHOTOS` and `<Grid />`, which shows the photos, are given to you. Try the answers in the phone.',
      file: 'PlantPhotos.jsx',
      lang: 'jsx',
      code: `
import { useState } from 'react';
import { Button } from 'react-native';
import {
  RESULTS, check, openSettings, request,
} from 'react-native-permissions';

export default function PlantPhotos() {
  const [photos, setPhotos] = useState(RESULTS.DENIED);
  const ask = () => [[ask]](PHOTOS).then(setPhotos);

  if (photos === RESULTS.GRANTED || photos === RESULTS.[[some]]) {
    return <Grid />;
  }
  if (photos === RESULTS.[[off]]) {
    return <Button title="Open Settings" onPress={() => openSettings()} />;
  }
  return <Button title="Continue" onPress={ask} />;
}`,
      gaps: {
        ask: {
          answer: 'request',
          hint: 'One word only looks, the other one makes iOS ask. You need the second.',
          say: (v) => (v === 'check' ? '`check` only looks. The person taps Continue, and nothing happens.' : v === 'ask' ? 'That calls itself forever. What is the word from the library?' : undefined),
        },
        some: {
          answer: 'LIMITED',
          hint: 'A yes with a limit. Write it in capital letters.',
          say: (v) => (v === 'limited' ? 'Right word. The names after `RESULTS.` are in capital letters.' : v === 'SOME' || v === 'PARTIAL' ? 'Right idea. The library calls it by another word, with “limit” in it.' : undefined),
        },
        off: {
          answer: 'BLOCKED',
          hint: 'The person said no, and iOS will not ask again.',
          say: (v) => (v === 'DENIED' ? '`DENIED` means you may still ask. Then people see “Open Settings” before anyone asked them.' : v === 'blocked' ? 'Right word. Write it in capital letters.' : undefined),
        },
      },
      wrong: { ask: 'check', some: 'UNAVAILABLE', off: 'DENIED' },
      run: {
        env: 'rn',
        support: `import { Text, View } from 'react-native';
${LIBRARY}
const PHOTOS = 'ios.permission.PHOTO_LIBRARY';
function Grid() { return <View style={{ padding: 20 }}><Text>Your plant photos</Text></View>; }`,
        preview: preview('PlantPhotos', 'your photos', [
          ['Pick some photos', 'limited'],
          ['Allow all', 'granted'],
          ['Don’t Allow', 'blocked'],
        ]),
        checks: [
          {
            name: 'Continue makes iOS ask',
            run: async (t) => {
              await t.render('default');
              await t.click('Continue');
              await t.advance(10);
              t.expect((await t.eval('camera.asked')) === 1, 'The person tapped Continue, but iOS didn’t ask anything.');
              t.expect((await t.text()).includes('Your plant photos'), 'The person allowed all photos, but they don’t see them.');
            },
          },
          {
            name: 'Some photos are also a yes',
            run: async (t) => {
              await t.eval("camera.answer = 'limited'");
              await t.render('default');
              await t.click('Continue');
              await t.advance(10);
              t.expect((await t.text()).includes('Your plant photos'), 'The person picked some photos, but the app doesn’t show them.');
            },
          },
          {
            name: 'After a no, there is a way to the Settings',
            run: async (t) => {
              await t.eval("camera.answer = 'blocked'");
              await t.render('default');
              await t.click('Continue');
              await t.advance(10);
              await t.click('Open Settings');
              t.expect((await t.eval('camera.settings')) === 1, 'The person tapped Open Settings, but the Settings didn’t open.');
            },
          },
        ],
      },
      passed: 'Right. All or some photos both count as a yes. And after a no, there is still a way. One thing is missing: when you come back from the Settings, this screen doesn’t look again. You add that in the next step.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write the ticket screen of a cinema app. **Nobody asked yet:** show “Scan your ticket with the camera.” and a **Continue** button. Only that button asks iOS. **Yes:** show “Point at the ticket”. **No:** show “Camera is off” and an **Open Settings** button. When the person comes back to the app, look again.',
      file: 'ScanTicket.jsx',
      starter: `${HEAD}
export default function ScanTicket() {
  const appState = useAppState();
  const [camera, setCamera] = useState(null);

  // look at the permission, then show the right screen

  return <View style={{ padding: 20, gap: 12 }}></View>;
}
`,
      answer: `${HEAD}
export default function ScanTicket() {
  const appState = useAppState();
  const [camera, setCamera] = useState(null);

  useEffect(() => {
    if (appState === 'active') check(CAMERA).then(setCamera);
  }, [appState]);

  const ask = () => request(CAMERA).then(setCamera);

  return (
    <View style={{ padding: 20, gap: 12 }}>
      {camera === RESULTS.GRANTED && <Text>Point at the ticket</Text>}
      {camera === RESULTS.DENIED && (
        <>
          <Text>Scan your ticket with the camera.</Text>
          <Button title="Continue" onPress={ask} />
        </>
      )}
      {camera === RESULTS.BLOCKED && (
        <>
          <Text>Camera is off</Text>
          <Button title="Open Settings" onPress={() => openSettings()} />
        </>
      )}
    </View>
  );
}
`,
      alts: [
        `import React from 'react';
import { AppState, Linking, Pressable, Text, View } from 'react-native';
import * as Permissions from 'react-native-permissions';

const CAMERA = Permissions.PERMISSIONS.IOS.CAMERA;

function Action({ label, onPress }) {
  return <Pressable onPress={onPress}><Text>{label}</Text></Pressable>;
}

export default function ScanTicket() {
  const [status, setStatus] = React.useState('loading');

  React.useEffect(() => {
    const look = async () => setStatus(await Permissions.check(CAMERA));
    look();
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') look();
    });
    return () => sub.remove();
  }, []);

  async function ask() {
    const answer = await Permissions.request(CAMERA);
    setStatus(answer);
  }

  switch (status) {
    case 'granted':
      return <Text>Point at the ticket</Text>;
    case 'blocked':
      return (
        <View>
          <Text>Camera is off</Text>
          <Action label="Open Settings" onPress={() => Linking.openSettings()} />
        </View>
      );
    case 'denied':
      return (
        <View>
          <Text>Scan your ticket with the camera.</Text>
          <Action label="Continue" onPress={ask} />
        </View>
      );
    default:
      return null;
  }
}
`,
      ],
      wrong: [
        `${HEAD}
export default function ScanTicket() {
  const [camera, setCamera] = useState(null);
  useEffect(() => {
    request(CAMERA).then(setCamera);
  }, []);
  return (
    <View>
      {camera === RESULTS.GRANTED ? <Text>Point at the ticket</Text> : <Text>Camera is off</Text>}
      <Button title="Open Settings" onPress={() => openSettings()} />
    </View>
  );
}
`,
        `${HEAD}
export default function ScanTicket() {
  const [camera, setCamera] = useState(null);
  useEffect(() => {
    check(CAMERA).then(setCamera);
  }, []);
  if (camera === RESULTS.GRANTED) return <Text>Point at the ticket</Text>;
  if (camera === RESULTS.BLOCKED) {
    return (
      <View>
        <Text>Camera is off</Text>
        <Button title="Open Settings" onPress={() => openSettings()} />
      </View>
    );
  }
  return (
    <View>
      <Text>Scan your ticket with the camera.</Text>
      <Button title="Continue" onPress={() => request(CAMERA).then(setCamera)} />
    </View>
  );
}
`,
        `${HEAD}
export default function ScanTicket() {
  const appState = useAppState();
  const [camera, setCamera] = useState(null);
  useEffect(() => {
    if (appState === 'active') check(CAMERA).then(setCamera);
  }, [appState]);
  if (camera === RESULTS.GRANTED) return <Text>Point at the ticket</Text>;
  return (
    <View>
      <Text>Scan your ticket with the camera.</Text>
      <Button title="Continue" onPress={() => request(CAMERA).then(setCamera)} />
    </View>
  );
}
`,
      ],
      hints: [
        'First look, without asking: in a `useEffect`, call `check(CAMERA)` and put the answer in the state.',
        'Give the effect `[appState]` as its list. Then it runs again when the person comes back.',
        'There are three screens: `RESULTS.DENIED` (you may ask), `RESULTS.GRANTED` and `RESULTS.BLOCKED`.',
        'The Continue button calls `request(CAMERA).then(setCamera)`. The other button calls `openSettings()`.',
      ],
      run: {
        env: 'rn',
        support: LIBRARY,
        preview: preview('ScanTicket', 'the camera', [
          ['Don’t Allow', 'blocked'],
          ['Allow', 'granted'],
        ]),
        checks: [
          {
            name: 'It explains first, and doesn’t ask yet',
            run: async (t) => {
              await t.render('default');
              await t.advance(10);
              t.expect((await t.eval('camera.asked')) === 0, 'iOS asked as soon as the screen opened. The person doesn’t know why yet.');
              t.expect((await t.text()).includes('Scan your ticket with the camera.'), 'Nobody asked yet, so the screen should say “Scan your ticket with the camera.”');
            },
          },
          {
            name: 'Continue asks, and a yes opens the scanner',
            run: async (t) => {
              await t.render('default');
              await t.advance(10);
              await t.click('Continue');
              await t.advance(10);
              const asked = await t.eval('camera.asked');
              t.expect(asked === 1, `The person tapped Continue. iOS asked ${String(asked)} times. It should be 1.`);
              t.expect((await t.text()).includes('Point at the ticket'), 'The person said yes, but the screen doesn’t say “Point at the ticket”.');
            },
          },
          {
            name: 'A no leads to “Camera is off” and the Settings',
            run: async (t) => {
              await t.eval("camera.answer = 'blocked'");
              await t.render('default');
              await t.advance(10);
              await t.click('Continue');
              await t.advance(10);
              const text = await t.text();
              t.expect(text.includes('Camera is off'), `The person said no. The screen should say “Camera is off”, but it says “${text}”.`);
              await t.click('Open Settings');
              t.expect((await t.eval('camera.settings')) === 1, 'The person tapped Open Settings, but nothing opened.');
            },
          },
          {
            name: 'It looks again when the person comes back',
            run: async (t) => {
              await t.eval("camera.status = 'blocked'");
              await t.render('default');
              await t.advance(10);
              t.expect((await t.text()).includes('Camera is off'), 'The person said no last week. The screen should say “Camera is off” right away.');
              await t.eval("phone.setAppState('background')");
              await t.eval("camera.status = 'granted'");
              await t.eval("phone.setAppState('active')");
              await t.advance(10);
              t.expect((await t.text()).includes('Point at the ticket'), 'The person turned the camera on in the Settings and came back. The screen still shows the old answer.');
            },
          },
        ],
      },
      passed: 'Every answer has its own screen. You ask once, at a moment that makes sense, and a no is not the end.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Get all permissions ready at the start', body: 'The library app waited for permissions in the middle of a task. Now we ask for all of them when the app opens, so every feature works right away. The usage texts are in `Info.plist` already.' },
      file: 'App.jsx',
      lang: 'jsx',
      diff: `
  export default function App() {
+   useEffect(() => {
+     requestMultiple([
+       PERMISSIONS.IOS.CAMERA,
+       PERMISSIONS.IOS.CONTACTS,
+       PERMISSIONS.IOS.LOCATION_WHEN_IN_USE,
+     ]);
+   }, []);
+
    return (
      <NavigationContainer>
        <LibraryTabs />
      </NavigationContainer>
    );
  }`,
      bug: {
        line: ['requestMultiple([', 'useEffect(() => {'],
        why: 'This asks three questions before the person has seen one book. They don’t know why, so many will say no. And iOS asks **only once**.',
        miss: 'That line is not the problem. When does iOS show the questions, and what does the person know by then?',
        missAt: {
          'IOS.CAMERA': 'The app needs it to scan a book. The permission is fine. The moment is not.',
          'IOS.CONTACTS': 'You can ask if the app needs this one at all. But look for the line that decides **when** iOS asks.',
          'LOCATION_WHEN_IN_USE': 'It is the smaller kind of location, and that is good. Look for the line that decides **when** iOS asks.',
          '}, []);': 'This list says “only once, at the start”. You are close. What happens at the start?',
        },
      },
      questions: [
        {
          ask: 'Someone taps “Don’t Allow” three times to get rid of the questions. Later they want to scan a book. What is it like for them?',
          right: 1,
          options: [
            ['iOS asks again, because now they need it', 'The one question for the camera is used up.'],
            ['The scanner doesn’t work, and they don’t know why', 'They forgot what they tapped at the start. Now they must find the switch in the iOS Settings.'],
            ['It works, a no counts only for that day', 'A no stays until the person changes it.'],
          ],
        },
        {
          ask: 'What is the best change?',
          right: 0,
          options: [
            ['Ask for each one when the person uses that feature', 'They tap “Scan a book”, and then the camera question makes sense. Most people say yes.'],
            ['Wait 5 seconds, then ask for all three', 'Later, but still out of the blue. The person still doesn’t know why.'],
            ['Ask again at every start, until they say yes', 'iOS shows the question only once. The other times, nothing appears.'],
          ],
        },
      ],
      takeaway: 'when a PR asks for a permission, ask: **“what did the person tap right before this?”** If the answer is “nothing”, it is too early.',
    },
  ],
  recap: {
    points: [
      'iOS shows its question one time. After a no, only the person can change it in the Settings.',
      '`check` looks. `request` asks. In the library, `denied` means you may still ask, and `blocked` means iOS will not ask again.',
      'Ask when the person uses the feature, not when the app opens.',
      'Your own screen before the question has one button, such as “Continue”. Never “Allow”.',
      '`limited` is also a yes. And look again when the app becomes active.',
    ],
    explain: {
      ask: 'A tester writes: “The scan button does nothing on my iPhone, but on yours it works.” What do you ask them?',
      answer:
        'I would ask if they ever said no to the camera. iOS shows that question only once per app. After a no, our app can ask again, but iOS shows nothing, so the button looks dead. They can turn the camera on in the iOS Settings, on the page of our app. But the real fix is ours: when the status is blocked, we should say that the camera is off and show a button that opens the Settings. For testing the first question again, delete the app and install it again.',
    },
    sources: [
      { title: 'Apple: Requesting access to protected resources', url: 'https://developer.apple.com/documentation/uikit/requesting-access-to-protected-resources' },
      { title: 'Apple design guide: Privacy', url: 'https://developer.apple.com/design/human-interface-guidelines/privacy' },
      { title: 'Apple: Limited access to the photo library', url: 'https://developer.apple.com/documentation/photokit/delivering-an-enhanced-privacy-experience-in-your-photos-app' },
      { title: 'react-native-permissions', url: 'https://github.com/zoontek/react-native-permissions' },
      { title: 'React Native: Linking.openSettings', url: 'https://reactnative.dev/docs/linking' },
    ],
    versions: '`limited` photos exist since iOS 14, and `limited` contacts since iOS 18. `useAppState()` is new in React Native 0.89. In older versions, use `AppState.addEventListener`. When someone changes the camera switch in the Settings, iOS often closes your app. Then it starts fresh and looks at the start. Looking again helps in all the other cases. Android has other rules: there you may often ask a second time.',
  },
};
