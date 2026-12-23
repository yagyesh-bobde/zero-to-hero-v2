import { useRef, useState } from 'react';
import { Badge, Btn, Choice, Item, Phone, Side, Sides, useTimeouts, type Tone } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- watch ---------- */

const EVENTS = ['Close the app, open it again', 'Install an update', 'Delete the app, install it again'] as const;
type Event = (typeof EVENTS)[number];
const PHONES = ['iPhone', 'Android'] as const;
type Os = (typeof PHONES)[number];
type Kept = { memory: boolean; storage: boolean; secret: boolean };
const FULL: Kept = { memory: true, storage: true, secret: true };

function after(event: Event, os: Os): Kept {
  if (event === EVENTS[2]) return { memory: false, storage: false, secret: os === 'iPhone' };
  return { memory: false, storage: true, secret: true };
}

function Place({ title, sub, value, kept }: { title: string; sub: string; value: string; kept: boolean }) {
  const tone: Tone = kept ? 'good' : 'bad';
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2">
      <span className="min-w-0">
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-soft">{sub}</span>
      </span>
      <Badge tone={tone}>{kept ? value : 'empty'}</Badge>
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [os, setOs] = useState<Os>('iPhone');
  const [kept, setKept] = useState<Kept>(FULL);
  const [last, setLast] = useState<Event | null>(null);
  const [closed, setClosed] = useState(false);
  const seen = useRef(new Set<Event>());
  const { after: wait, clear } = useTimeouts();

  const run = (event: Event) => {
    clear();
    setClosed(true);
    setLast(event);
    wait(700, () => {
      setKept(after(event, os));
      setClosed(false);
      seen.current.add(event);
      if (seen.current.size === EVENTS.length) done();
    });
  };
  const reset = () => {
    clear();
    setClosed(false);
    setKept(FULL);
    setLast(null);
  };

  return (
    <Sides>
      <Side label="You are the user">
        <Phone os={os === 'iPhone' ? 'ios' : 'android'} title={closed ? undefined : 'Travel diary'} label="Travel diary app" height={292}>
          {closed ? (
            <div className="grid flex-1 place-items-center text-sm text-soft">{last === EVENTS[2] ? 'The app is gone…' : 'The app is closed…'}</div>
          ) : (
            <>
              <Item title="Half-written note" sub={kept.memory ? '“Today we saw a…”' : 'Empty'} tone={kept.memory ? undefined : 'bad'} />
              <Item title="Text size" sub={kept.storage ? 'Large (you chose it)' : 'Normal (the default)'} tone={kept.storage ? undefined : 'bad'} />
              <Item title="Account" sub={kept.secret ? 'Signed in as Mia' : 'Signed out'} tone={kept.secret ? (last === EVENTS[2] ? 'warn' : undefined) : 'bad'} />
            </>
          )}
        </Phone>
        {last && !closed ? (
          <Btn variant="primary" onClick={reset}>
            Fill it up and try another
          </Btn>
        ) : (
          <div className="grid gap-2">
            {EVENTS.map((event) => (
              <Btn key={event} disabled={closed} onClick={() => run(event)}>
                {event}
              </Btn>
            ))}
          </div>
        )}
      </Side>
      <Side label="Where the app keeps things">
        <Choice
          label="Which phone?"
          options={PHONES}
          value={os}
          onChange={(next) => {
            setOs(next);
            reset();
          }}
        />
        <div className="grid gap-1.5">
          <Place title="Memory" sub="useState, variables" value="the note" kept={kept.memory} />
          <Place title="App storage" sub="AsyncStorage, MMKV" value="text size" kept={kept.storage} />
          <Place title={os === 'iPhone' ? 'Keychain' : 'Locked with the Keystore'} sub="The safe place for secrets" value="login token" kept={kept.secret} />
        </div>
      </Side>
    </Sides>
  );
}

/* ---------- exercises ---------- */

const PARKING = `
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f4f4f5', paddingTop: 60, paddingHorizontal: 16, gap: 12 },
  title: { fontSize: 22, fontWeight: '700' },
  text: { fontSize: 16, color: '#3f3f46' },
  button: { backgroundColor: '#18181b', borderRadius: 12, padding: 14, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
// Keeps the text you give it, even when that text is useless. The check then shows it.
defineModule('@react-native-async-storage/async-storage', {
  default: {
    getItem: async (key) => phone.storage.get(key) ?? null,
    setItem: async (key, value) => void phone.storage.set(key, String(value)),
  },
});
`;

export const lesson: Lesson = {
  id: 'storage',
  goal: 'pick the right place to save something, and read old data without breaking the app.',
  words: [
    ['AsyncStorage', 'A small library that saves text on the phone under a name. You wait for it with `await`.'],
    ['MMKV', 'Another storage library. It is very fast, and you don’t have to wait for it.'],
    ['Keychain and Keystore', 'Safe places made by the phone. The Keychain (iPhone) holds secrets. The Keystore (Android) holds the keys that lock them.'],
    ['Token', 'A long secret text that proves you are signed in. Whoever has it can act as you.'],
    ['Version number', 'A number you save with your data, so newer code knows how old data looks.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'What is still there tomorrow?',
      intro: 'This travel diary keeps three things in three places. Try **all three** buttons, and see what is left each time.',
      View: Watch,
      takeaway: 'Memory is empty after every restart. App storage lives as long as the app is installed. The iPhone Keychain can even **stay after the app is deleted**, so a “new” install may still be signed in.',
      simulated: 'This is a model. Apple doesn’t promise that Keychain data stays after a delete, so never count on it. On Android, saved files can also come back if the app allows system backups.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A reading app saves its settings. Version 1 of the app saved `dark: true`. Version 2 saves `theme: "dark"`. People who update still have the **old shape** on their phone.',
      file: 'settings.js',
      lang: 'js',
      code: `
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'settings';
const DEFAULTS = { version: 2, theme: 'light', size: 16 };

export async function saveSettings(settings) {
  await AsyncStorage.setItem(KEY, JSON.stringify(settings));
}

export async function loadSettings() {
  const text = await AsyncStorage.getItem(KEY);
  if (text === null) return DEFAULTS;

  const saved = JSON.parse(text);
  if (saved.version === 1) {
    return { ...DEFAULTS, theme: saved.dark ? 'dark' : 'light' };
  }
  return saved;
}`,
      controls: { found: choice('What is on the phone', ['Nothing', 'Version 1 data', 'Version 2 data']) },
      frames: ({ found }) => {
        const start = { at: 'export async function loadSettings', say: 'The app starts and calls `loadSettings`. It is `async`: it gives a promise, because reading from the phone takes a moment.', vars: { text: '?' } };
        if (found === 'Nothing') {
          return [
            start,
            { at: 'await AsyncStorage.getItem(KEY)', say: 'We ask for the text saved under the name `settings`. A new user has never saved anything, so we get `null`.', vars: { text: 'null' } },
            { at: 'if (text === null)', say: '`null` means “nothing here”. We give back the defaults. The screen always gets a complete object.', vars: { text: 'null', result: 'theme light, size 16' } },
          ];
        }
        const old = found === 'Version 1 data';
        const text = old ? '{"version":1,"dark":true}' : '{"version":2,"theme":"dark","size":20}';
        const read = [
          start,
          { at: 'await AsyncStorage.getItem(KEY)', say: 'We ask for the text saved under the name `settings`. AsyncStorage can only save **text**, so this is one long text.', vars: { text } },
          { at: 'JSON.parse(text)', say: '`JSON.parse` turns the text back into an object. When we saved it, `JSON.stringify` did the opposite.', vars: { text, 'saved.version': old ? '1' : '2' } },
        ];
        return old
          ? [
              ...read,
              { at: 'if (saved.version === 1)', say: 'The number says: this was written by the old app. It has no `theme` and no `size`. Without this check, the new screen would get `undefined`.', vars: { 'saved.theme': 'undefined', 'saved.dark': 'true' } },
              { at: '{ ...DEFAULTS, theme:', say: 'We build the new shape from the old one. The person still has their dark theme after the update.', vars: { result: 'theme dark, size 16' } },
            ]
          : [
              ...read,
              { at: 'if (saved.version === 1)', say: 'It was written by this version of the app, so nothing needs to change.', vars: { 'saved.version': '2' } },
              { at: 'return saved;', say: 'We give it back as it is.', vars: { result: 'theme dark, size 20' } },
            ];
      },
      more: {
        title: 'MMKV and the Keychain, side by side',
        body: 'MMKV works without `await`, so the first screen can use the value right away. With AsyncStorage the first draw comes **before** the value, and people may see a flash of the light theme. Secrets go in neither of them. For a token, use a library that talks to the Keychain and the Keystore, such as `react-native-keychain`.',
        code: `const storage = createMMKV();                 // react-native-mmkv
storage.set('theme', 'dark');                 // no await
const theme = storage.getString('theme');

// react-native-keychain, for secrets
await Keychain.setGenericPassword('session', token);
const found = await Keychain.getGenericPassword();
const saved = found ? found.password : null;`,
      },
      simulated: 'The lines are shown in the order they would run. In the next steps, your own code really runs with a small stand-in for AsyncStorage.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'You saved the number of cups with `setItem("cups", String(5))`. Now this runs. What is `next`?',
          code: `
const cups = await AsyncStorage.getItem('cups');
const next = cups + 1;`,
          lang: 'js',
          right: 1,
          options: [
            ['6', 'It would be 6 if `cups` were a number. But storage gives back text.'],
            ['"51"', '`cups` is the text “5”. Text plus 1 glues them together. Use `Number(cups) + 1`.'],
            ['An error', 'JS doesn’t complain. It makes a wrong value, quietly.'],
          ],
        },
        {
          ask: 'Version 2 of an app reads `saved.address.city`. Version 1 never saved an `address`. A person who has used the app for a year installs the update. What happens?',
          right: 2,
          options: [
            ['Nothing. The update cleans the old data', 'An update replaces the code and leaves the saved data alone. That is what people want.'],
            ['The app asks them to sign in again', 'Nobody told the app to do that. It reads the old data and trusts it.'],
            ['The app crashes at each start, until they delete it', '`saved.address` is `undefined`, so `.city` fails. You never see it on your own phone if you always start fresh.'],
          ],
        },
        {
          ask: 'Where should the login token go?',
          right: 0,
          options: [
            ['In the Keychain on iPhone, and locked with the Keystore on Android', 'These are made for small secrets. A library like `react-native-keychain` does both.'],
            ['In AsyncStorage, because other apps can’t read it', 'Other apps can’t, but the file is plain text. Someone with a hacked phone or a copy of the data can read it.'],
            ['In MMKV, with the password written in the code', 'MMKV can lock its file. But a password in your code can be read by anyone who opens the app package.'],
          ],
        },
        {
          ask: 'A tester deletes the iPhone app and installs it again. The app opens already signed in as the old user. Why?',
          right: 1,
          options: [
            ['AsyncStorage survived', 'App storage is deleted together with the app.'],
            ['The token was still in the Keychain', 'iOS usually keeps Keychain data when an app is deleted. If you don’t want that, clear the token at the first start after an install.'],
            ['The server remembers the phone', 'The app sent a valid token, and that token came from the phone.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'This app remembers where you parked. Tap **Save spot**, then press **Restart the app** in the preview. The spot must still be there. A spot is an object, but storage only takes text.',
      file: 'Parking.jsx',
      lang: 'jsx',
      code: `
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Parking() {
  const [spot, setSpot] = useState(null);

  useEffect(() => {
    async function load() {
      const text = [[wait]] AsyncStorage.getItem('spot');
      if (text !== null) {
        setSpot([[read]](text));
      }
    }
    load();
  }, []);

  function save() {
    const next = { floor: 2, place: 'B14' };
    setSpot(next);
    const text = [[write]](next);
    AsyncStorage.setItem('spot', text);
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Where is my car?</Text>
      <Text style={styles.text}>
        {spot ? 'Floor ' + spot.floor + ', place ' + spot.place : 'No spot saved'}
      </Text>
      <Pressable style={styles.button} onPress={save}>
        <Text style={styles.buttonText}>Save spot</Text>
      </Pressable>
    </View>
  );
}`,
      gaps: {
        wait: { answer: 'await', hint: '`getItem` gives a promise. Which word waits for it?', say: (v) => (v === 'async' ? '`async` marks the function. Inside it, you wait with another word.' : undefined) },
        read: {
          answer: 'JSON.parse',
          hint: 'Storage gave us text. What turns text back into an object?',
          say: (v) => (v === 'JSON.stringify' ? 'That makes text out of an object. Here we go the other way.' : v === 'parse' ? 'Almost. It lives inside `JSON`.' : undefined),
        },
        write: {
          answer: 'JSON.stringify',
          hint: 'Storage only takes text. What turns an object into text?',
          say: (v) => (v === 'String' || v === 'toString' ? 'That gives the text “[object Object]”, and the spot is lost.' : v === 'JSON.parse' ? 'That reads text. Here we need to make text.' : undefined),
        },
      },
      wrong: { wait: 'await', read: 'JSON.parse', write: 'String' },
      run: {
        env: 'rn',
        support: PARKING,
        preview: `
import { Pressable, Text, View } from 'react-native';
function Preview() {
  const [run, setRun] = React.useState(1);
  return (
    <View style={{ flex: 1, backgroundColor: '#f4f4f5' }}>
      <View key={run} style={{ flex: 1 }}>{typeof Parking === 'function' ? <Parking /> : null}</View>
      <Pressable accessibilityRole="button" onPress={() => setRun(run + 1)} style={{ margin: 16, marginBottom: 24, borderWidth: 1, borderColor: '#d4d4d8', borderRadius: 12, padding: 13, alignItems: 'center', backgroundColor: '#fff' }}>
        <Text style={{ fontWeight: '600' }}>Restart the app</Text>
      </Pressable>
    </View>
  );
}`,
        checks: [
          {
            name: 'Saving shows the spot',
            run: async (t) => {
              await t.render();
              await t.click('Save spot');
              const text = await t.text();
              t.expect(text.includes('Floor 2, place B14'), `After **Save spot** the screen says “${text}”.`);
            },
          },
          {
            name: 'The phone holds the whole spot, as text',
            run: async (t) => {
              await t.render();
              await t.click('Save spot');
              const saved = await t.eval("phone.storage.get('spot') ?? null");
              t.expect(saved !== null, 'Nothing was saved on the phone.');
              t.expect(String(saved).includes('B14'), `The phone holds this text: ${String(saved)}. The floor and the place are lost.`);
            },
          },
          {
            name: 'After a restart the spot is still there',
            run: async (t) => {
              await t.eval(`(phone.storage.set('spot', '{"floor":5,"place":"C3"}'), 0)`);
              await t.render();
              const text = await t.text();
              t.expect(text.includes('Floor 5, place C3'), `The phone holds floor 5, place C3 from last time. The screen says “${text}”.`);
            },
          },
        ],
      },
      passed: 'All three fit. Text goes in, text comes out, and `JSON` does the work on both sides.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'A piano app saves lesson settings under the key `piano`. Write `loadPiano()`. It gives back an object with `version`, `speed` and `sound`. **Nothing saved:** give `{ version: 2, speed: 100, sound: true }`. **Version 1** looks like `{ version: 1, slow: true }`: make `speed` 60 when `slow` is true, else 100, with `sound: true` and `version: 2`. **Version 2:** give it back as it is.',
      file: 'loadPiano.js',
      starter: `import AsyncStorage from '@react-native-async-storage/async-storage';

const DEFAULTS = { version: 2, speed: 100, sound: true };

export default async function loadPiano() {
  // 1. read the text saved under 'piano'

  // 2. nothing there? give the defaults

  // 3. old version? build the new shape

  // 4. give back what was saved
}
`,
      answer: `import AsyncStorage from '@react-native-async-storage/async-storage';

const DEFAULTS = { version: 2, speed: 100, sound: true };

export default async function loadPiano() {
  const text = await AsyncStorage.getItem('piano');
  if (text === null) return DEFAULTS;

  const saved = JSON.parse(text);
  if (saved.version === 1) {
    return { ...DEFAULTS, speed: saved.slow ? 60 : 100 };
  }
  return saved;
}
`,
      alts: [
        `import AsyncStorage from '@react-native-async-storage/async-storage';
const upgrade = {
  1: ({ slow }) => ({ version: 2, sound: true, speed: slow ? 60 : 100 }),
  2: (same) => same,
};
const loadPiano = () =>
  AsyncStorage.getItem('piano').then((raw) => {
    const data = JSON.parse(raw ?? '{"version":2,"speed":100,"sound":true}');
    return upgrade[data.version](data);
  });
export default loadPiano;`,
      ],
      wrong: [
        `import AsyncStorage from '@react-native-async-storage/async-storage';
const DEFAULTS = { version: 2, speed: 100, sound: true };
export default async function loadPiano() {
  const text = await AsyncStorage.getItem('piano');
  return text ? JSON.parse(text) : DEFAULTS;
}`,
        `import AsyncStorage from '@react-native-async-storage/async-storage';
const DEFAULTS = { version: 2, speed: 100, sound: true };
export default async function loadPiano() {
  const text = await AsyncStorage.getItem('piano');
  const saved = JSON.parse(text);
  if (saved.version === 1) return DEFAULTS;
  return saved;
}`,
      ],
      hints: [
        'Read first: `const text = await AsyncStorage.getItem("piano");` It is `null` when nothing was saved.',
        'Then `const saved = JSON.parse(text);` and look at `saved.version`.',
        'For version 1: `return { ...DEFAULTS, speed: saved.slow ? 60 : 100 };`',
      ],
      run: {
        env: 'rn',
        preview: `
import { Text, View } from 'react-native';
const CASES = [
  ['New user', null],
  ['Version 1, slow', { version: 1, slow: true }],
  ['Version 2', { version: 2, speed: 80, sound: false }],
];
function Preview() {
  const [rows, setRows] = React.useState([]);
  React.useEffect(() => {
    let active = true;
    (async () => {
      const next = [];
      for (const [name, data] of CASES) {
        if (data) phone.storage.set('piano', JSON.stringify(data));
        else phone.storage.delete('piano');
        let got;
        try { got = await loadPiano(); } catch (error) { got = { failed: error.message }; }
        next.push([name, got]);
      }
      if (active) setRows(next);
    })();
    return () => { active = false; };
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: '#f4f4f5', paddingTop: 56, paddingHorizontal: 14, gap: 10 }}>
      <Text style={{ fontSize: 22, fontWeight: '700' }}>Piano settings</Text>
      {rows.map(([name, got]) => {
        const ok = got && got.version === 2 && typeof got.speed === 'number';
        return (
          <View key={name} style={{ backgroundColor: '#fff', borderRadius: 14, padding: 12, gap: 3 }}>
            <Text style={{ color: '#71717a' }}>{name}</Text>
            <Text style={{ fontSize: 16, fontWeight: '600', color: ok ? '#18181b' : '#b91c1c' }}>
              {ok ? 'Speed ' + got.speed + ', sound ' + (got.sound ? 'on' : 'off') : got?.failed ? 'It crashed' : 'No usable settings yet'}
            </Text>
          </View>
        );
      })}
    </View>
  );
}`,
        checks: [
          {
            name: 'A new user gets the defaults',
            run: async (t) => {
              const got = (await t.call('loadPiano')) as Record<string, unknown> | undefined;
              t.expect(got, '`loadPiano` gives nothing back yet. Use `return`.');
              t.expect(got?.version === 2 && got.speed === 100 && got.sound === true, `Nothing was saved, and we got ${JSON.stringify(got)}. It should be version 2, speed 100, sound true.`);
            },
          },
          {
            name: 'Old settings are changed to the new shape',
            run: async (t) => {
              for (const slow of [true, false]) {
                await t.eval(`(phone.storage.set('piano', '{"version":1,"slow":${slow}}'), 0)`);
                const got = (await t.call('loadPiano')) as Record<string, unknown> | undefined;
                const want = slow ? 60 : 100;
                t.expect(got?.speed === want, `Someone updates from version 1 with \`slow: ${slow}\`. Their \`speed\` is ${String(got?.speed)}, and it should be ${want}.`);
                t.expect(got?.version === 2 && got.sound === true, `The old settings became ${JSON.stringify(got)}. They also need \`version: 2\` and \`sound: true\`.`);
              }
            },
          },
          {
            name: 'New settings stay as they are',
            run: async (t) => {
              await t.eval(`(phone.storage.set('piano', '{"version":2,"speed":80,"sound":false}'), 0)`);
              const got = (await t.call('loadPiano')) as Record<string, unknown> | undefined;
              t.expect(got?.speed === 80 && got.sound === false, `The phone holds speed 80 with the sound off. We got ${JSON.stringify(got)}.`);
            },
          },
        ],
      },
      passed: 'New users, old users and current users all get settings that work. That is what makes an update safe.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Stay signed in after a restart', body: 'People had to sign in each time they opened the app. We now **save the session** on the phone and read it at the start. The language is remembered too.' },
      file: 'session.js',
      lang: 'js',
      diff: `
  import AsyncStorage from '@react-native-async-storage/async-storage';

  export async function signIn(email, password) {
    const { user, token } = await api.signIn(email, password);
    api.useToken(token);
+   await AsyncStorage.setItem('language', user.language);
+   await AsyncStorage.setItem('token', token);
    return user;
  }

  export async function signOut() {
    api.useToken(null);
+   await AsyncStorage.removeItem('token');
  }`,
      bug: {
        line: "setItem('token', token)",
        why: 'A token is a secret, and AsyncStorage keeps it as **plain text** in a file. Whoever gets that file can act as this user, without a password.',
        miss: 'That line is fine. Ask for each thing that is saved: what could a thief do with it?',
        missAt: {
          "setItem('language'": 'A language is no secret, and it is already text. AsyncStorage is a good place for it.',
          "removeItem('token')": 'Cleaning up when someone signs out is right. The question is where the token was in the first place.',
          'const { user, token }': 'The app needs the token to talk to the server. Follow it: where does it go next?',
        },
      },
      questions: [
        {
          ask: 'Who can get hurt?',
          right: 2,
          options: [
            ['Nobody, because each app has its own private folder', 'Normally other apps can’t look inside. But on a hacked phone, or in a copy of the data on a computer, the file is easy to read.'],
            ['People with an old phone, because it gets slower', 'Saving one short text is quick. This is about safety, not speed.'],
            ['A user whose phone or phone backup falls into the wrong hands', 'The token is there to read. A thief can use the account from another computer until the token ends.'],
          ],
        },
        {
          ask: 'What is the best small fix?',
          right: 0,
          options: [
            ['Save the token with `react-native-keychain`, and leave the language where it is', 'The phone’s own safe place is made for this. Normal settings don’t need it.'],
            ['Turn the token around before saving it', 'Anyone who can read the app’s code can turn it back. That is hiding, not locking.'],
            ['Save the email and password instead of the token', 'That is worse. A token can be cancelled by the server. People use a password in many places.'],
          ],
        },
      ],
      takeaway: 'stop at every `setItem` and ask: **“would I mind if a stranger read this?”** If yes, it belongs in the Keychain or behind the Keystore.',
    },
  ],
  recap: {
    points: [
      'Memory is gone after a restart. App storage stays through restarts and updates, and goes when the app is deleted.',
      'AsyncStorage takes **text** and makes you wait. `JSON.stringify` on the way in, `JSON.parse` on the way out.',
      'MMKV is fast and needs no `await`, so the first screen can use the value.',
      'Save a version number. After an update, new code meets old data.',
      'Tokens and passwords go in the Keychain, or are locked with the Android Keystore. Never in plain storage.',
    ],
    explain: {
      ask: 'A teammate says: “The new version works on my phone, but some users crash right at the start. We can’t make it happen.” What do you say?',
      answer:
        'Maybe their phones still hold data that an older version saved. An update changes our code, but not the saved data. We always test with a fresh install, so we never see the old shape. I would install the old version, use it, then update to the new one. The fix is to save a version number with the data, and to change old data into the new shape when we read it.',
    },
    sources: [
      { title: 'React Native docs: Security (storing sensitive info)', url: 'https://reactnative.dev/docs/security' },
      { title: 'Async Storage docs', url: 'https://react-native-async-storage.github.io/latest/' },
      { title: 'react-native-mmkv', url: 'https://github.com/mrousavy/react-native-mmkv' },
      { title: 'react-native-keychain docs', url: 'https://oblador.github.io/react-native-keychain/' },
      { title: 'Expo SecureStore: what stays after an uninstall', url: 'https://docs.expo.dev/versions/latest/sdk/securestore/' },
      { title: 'Android docs: Auto Backup', url: 'https://developer.android.com/identity/data/autobackup' },
    ],
    versions: 'Checked with Async Storage 3.2, react-native-mmkv 4.3 and react-native-keychain 11. In Async Storage 3 you can also make a separate storage with `createAsyncStorage("name")`. The default import used here still works. The React Native template turns Android backups off with `allowBackup="false"`.',
  },
};
