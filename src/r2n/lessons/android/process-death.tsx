import { useState } from 'react';
import { spy, type Driver } from '../../engine/driver';
import { Btn, cn, Item, Note, Phone, Rich, Row, Side, Sides, Toggle } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

type Where = 'app' | 'away' | 'killed';
const DRAFT = 'The tap in the kitchen is dripping';

/** Types into a field without focusing it. The hidden sandbox may not take the focus. */
async function typeInto(t: Driver, label: string, text: string) {
  await t.value(label);
  await t.eval(`(() => {
    const field = document.querySelector('[aria-label="${label}"]');
    const kind = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
    Object.getOwnPropertyDescriptor(kind.prototype, 'value').set.call(field, ${JSON.stringify(text)});
    field.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
}

function Shelf({ name, sub, value, dead }: { name: string; sub: string; value: string; dead?: boolean }) {
  return (
    <div className={cn('rounded-xl border px-3.5 py-2.5 transition-colors', dead ? 'border-bad-line bg-bad-bg text-bad' : value ? 'border-good-line bg-good-bg text-good' : 'bg-card')}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="text-sm font-medium">{name}</span>
        <span className="text-xs opacity-85">{sub}</span>
      </div>
      <div className="mt-1 min-h-5 truncate font-mono text-[13px]">{dead ? 'gone' : value || 'empty'}</div>
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [save, setSave] = useState(false);
  const [where, setWhere] = useState<Where>('app');
  const [memory, setMemory] = useState('');
  const [disk, setDisk] = useState('');
  const [note, setNote] = useState('Type a message first.');
  const [seen, setSeen] = useState<string[]>([]);
  const type = () => {
    setMemory(DRAFT);
    if (save) setDisk(DRAFT);
    setNote('The message is in the app’s memory. Now go to another app.');
  };
  const back = () => {
    const wasKilled = where === 'killed';
    setWhere('app');
    if (!wasKilled) {
      setNote('The app was still in memory. Everything is as you left it.');
      return;
    }
    setMemory(disk);
    const all = [...new Set([...seen, disk ? 'kept' : 'lost'])];
    setSeen(all);
    setNote(disk ? 'The app started from zero, but it read the draft from disk. The user notices **nothing**.' : 'The app started from zero. The message is **gone**, and the user never closed the app. Turn on the switch and try again.');
    if (all.length === 2) done();
  };
  const buttons = {
    app: [memory ? { name: 'Go to another app', run: () => { setWhere('away'); setNote('The app is hidden, but still in memory. Now let Android run out of memory.'); } } : { name: 'Type a message', run: type }],
    away: [
      { name: 'Android needs memory', run: () => { setWhere('killed'); setMemory(''); setNote('Android ended the whole app. No crash, no message. In the list of recent apps it **still looks open**.'); } },
      { name: 'Come back', run: back },
    ],
    killed: [{ name: 'Come back', run: back }],
  }[where];
  return (
    <Sides>
      <Side label="What the user sees">
        <Phone os="android" title={where === 'app' ? 'Message to landlord' : 'Recent apps'} label="Android phone" height={240}>
          {where === 'app' ? (
            <>
              <div className={cn('min-h-20 flex-1 rounded-xl border p-3', !memory && 'text-soft')}>{memory || 'Write your message…'}</div>
              <div className="rounded-lg bg-muted py-1.5 text-center text-soft">Send</div>
            </>
          ) : (
            <>
              <Item title="Camera" sub="You are here now" tone="info" />
              <Item title="Message to landlord" sub="Looks open" />
            </>
          )}
        </Phone>
        <Row className="justify-center">
          {buttons.map((button, i) => (
            <Btn key={button.name} variant={i === 0 ? 'primary' : 'outline'} onClick={button.run}>
              {button.name}
            </Btn>
          ))}
        </Row>
      </Side>
      <Side label="Where the text lives">
        <Note live tone={note.includes('gone') ? 'bad' : note.includes('nothing') ? 'good' : 'plain'} className="min-h-[104px]">
          <Rich>{note}</Rich>
        </Note>
        <Shelf name="Memory" sub="useState and all other JS" value={memory} dead={where === 'killed'} />
        <Shelf name="Disk" sub="AsyncStorage" value={disk} />
        <Toggle
          label="Save every change to disk"
          checked={save}
          onChange={(next) => {
            setSave(next);
            setDisk(next && where !== 'killed' ? memory : '');
          }}
        />
      </Side>
    </Sides>
  );
}

const KILL_PREVIEW = (component: string, props = '') => `
import { View, Text, Pressable } from 'react-native';
function Preview() {
  const [life, setLife] = React.useState(1);
  const [line, setLine] = React.useState('');
  const Screen = typeof ${component} === 'function' ? ${component} : null;
  return (
    <View style={{ flex: 1, paddingTop: 47 }}>
      <View style={{ flex: 1 }}>{Screen ? <Screen key={life} ${props} /> : null}</View>
      <Text style={{ textAlign: 'center', padding: 6, color: '#555' }}>{line}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => { setLife(life + 1); setLine('The app started again, time ' + (life + 1)); }}
        style={{ backgroundColor: '#333', margin: 12, marginTop: 0, padding: 12, borderRadius: 10 }}
      >
        <Text style={{ color: 'white', textAlign: 'center' }}>Kill the app and come back</Text>
      </Pressable>
    </View>
  );
}`;

export const lesson: Lesson = {
  id: 'process-death',
  goal: 'explain why a user loses their text after coming back to the app, build a draft that survives, and test it.',
  words: [
    ['Process', 'Your running app: all its memory, native code and JS together.'],
    ['Process death', 'Android ends the process of a hidden app to free memory. The user didn’t close it.'],
    ['Saved state', 'A small note Android keeps for a window while the app is dead. Your JS state is **not** in it.'],
    ['Draft', 'Something the user started and has not sent yet.'],
    ['AsyncStorage', 'A small store on the phone’s disk. It keeps texts under a key, and survives a restart.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The app that closed in secret',
      intro: 'Type a message, go to another app, and let **Android need memory**. Then come back. After that, turn on the switch and do it once more.',
      View: Watch,
      takeaway: 'Android may end a hidden app at any time. All of your JS starts from zero: `useState`, refs, variables, the current screen. Only what is on **disk** comes back. The user thinks the app was open all the time.',
      simulated: 'On a real phone you can’t see when this happens. It depends on the memory, the phone, and the other apps.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A recipe app has a note field. Each change is saved to disk, and the screen **reads the disk first** when it starts.',
      file: 'NoteScreen.jsx',
      lang: 'jsx',
      code: `
export default function NoteScreen() {
  const [text, setText] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('note').then((saved) => {
      setText(saved ?? '');
      setReady(true);
    });
  }, []);

  function change(next) {
    setText(next);
    AsyncStorage.setItem('note', next);
  }

  if (!ready) return <Text>One moment…</Text>;
  return <TextInput value={text} onChangeText={change} />;
}`,
      controls: { before: choice('What happened before', ['Very first start', 'Typed “Less salt”, then Android ended the app']) },
      frames: ({ before }) => {
        const saved = before === 'Very first start' ? null : 'Less salt';
        const disk = saved ?? 'empty';
        return [
          { at: 'useState(\'\')', say: 'The app starts. A new process means new JS, so `text` begins as empty text. It remembers nothing by itself.', vars: { text: '(empty)', ready: 'false', disk } },
          { at: 'if (!ready)', say: 'We have not looked at the disk yet. So we don’t show the field. If we did, someone could type, and then our loading would wipe it.', vars: { text: '(empty)', ready: 'false', disk } },
          { at: 'getItem(\'note\')', say: saved ? 'Now we ask the disk. It still has the text from before the app was ended.' : 'Now we ask the disk. There is nothing under this key, so we get `null`.', vars: { saved: saved ?? 'null', ready: 'false', disk } },
          { at: ['setText(saved', 'setReady(true)'], say: saved ? 'The old text goes back into state, and the screen may show.' : '`?? \'\'` turns null into empty text. The screen may show.', vars: { text: saved ?? '(empty)', ready: 'true', disk } },
          { at: 'return <TextInput', say: saved ? 'The user sees “Less salt”, as if nothing happened.' : 'The user sees an empty field.', vars: { text: saved ?? '(empty)', ready: 'true', disk } },
          { at: ['setText(next)', 'setItem(\'note\''], say: 'The user types “Add lemon”. We change the state for the screen, and the disk for later. Both, every time.', vars: { text: 'Add lemon', ready: 'true', disk: 'Add lemon' } },
        ];
      },
      View: ({ frame }) => (
        <Phone os="android" title="Tomato soup" label="Recipe app" height={170}>
          {frame.vars?.ready === 'true' ? (
            <div className="flex-1 rounded-xl border p-3">{frame.vars.text === '(empty)' ? <span className="text-soft">Your note</span> : frame.vars.text}</div>
          ) : (
            <span className="text-soft">One moment…</span>
          )}
        </Phone>
      ),
      more: {
        title: 'How do I test this on my own phone?',
        body: 'Open the app and type something. Press **Home**. Run the first command: it ends the app the same way Android does, and it only works while the app is hidden. Then come back through the list of recent apps. Don’t test with a swipe out of Recents: that means “the user closed it”. There is also **Don’t keep activities** in the developer options. It only removes the window. The process and your JS variables often stay, so it is a weaker test.',
        lang: 'sh',
        code: `
# end the hidden app, like Android does
adb shell am kill com.recipes

# see if it is still running (prints a number, or nothing)
adb shell pidof com.recipes`,
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'A quiz keeps the score in a normal variable outside the component: `let score = 7`. Android ends the hidden app, and the user comes back. What is `score`?',
          right: 1,
          options: [
            ['7, because it is not inside a component', 'It survives a closed **screen**, but not a closed **process**. All JS memory is gone.'],
            ['The value it starts with in the code', 'The whole JS file runs again from the top.'],
            ['`undefined`', 'The file runs again, so the variable gets its first value again.'],
          ],
        },
        {
          ask: 'You save a draft in the cleanup of `useEffect`, so when the screen goes away. Android ends the hidden app. Is the draft saved?',
          right: 2,
          options: [
            ['Yes, cleanup always runs at the end', 'Cleanup runs when React removes the screen. Here nobody tells React anything.'],
            ['Yes, but a bit later', 'There is no later. The process is gone.'],
            ['No, the cleanup never runs', 'The process is stopped at once. No JS runs, and `onDestroy` isn’t called either.'],
          ],
        },
        {
          ask: 'The user **swipes the app away** in the list of recent apps, then opens it again. What do they expect?',
          right: 0,
          options: [
            ['A fresh start on the first screen', 'They closed it on purpose. A half-written message is still nice to have, but not the same screen.'],
            ['The exact same screen, scrolled to the same place', 'That is what they expect when they only **switched** apps. This time they closed it.'],
            ['An error message', 'Nothing went wrong. Closing an app is normal.'],
          ],
        },
        {
          ask: 'Android has its own **saved state** for windows. Why can’t you find your `useState` values in it?',
          right: 1,
          options: [
            ['Because it is only for tablets', 'Every Android window can use it. The size of the phone doesn’t matter.'],
            ['Because Android only knows about native windows, not about your JS', 'React Native doesn’t put your state in there. You have to save what matters yourself.'],
            ['Because it is deleted when the app is hidden', 'It is the opposite: it is made at that moment, to help after a restart.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A story app for children remembers the **page number**. After Android ended the app, the child must land on the same page. Fill the gaps, turn two pages, then kill the app in the preview.',
      file: 'Story.jsx',
      lang: 'jsx',
      code: `
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Story() {
  const [page, setPage] = useState(1);

  useEffect(() => {
    AsyncStorage.[[read]]('page').then((saved) => {
      if (saved) setPage(Number(saved));
    });
  }, []);

  function turn() {
    const next = page + 1;
    setPage(next);
    AsyncStorage.[[write]]('page', [[what]]);
  }

  return (
    <View style={{ padding: 20, gap: 20 }}>
      <Text style={{ fontSize: 24 }}>Page {page}</Text>
      <Pressable accessibilityRole="button" onPress={turn}>
        <Text style={{ fontSize: 18, color: 'blue' }}>Next page</Text>
      </Pressable>
    </View>
  );
}`,
      gaps: {
        read: { answer: 'getItem', hint: 'We want to **get** something from the disk. The other half of the word is `Item`.', say: (v) => (v === 'get' ? 'Almost. The full name is `get` plus `Item`.' : v === 'setItem' ? 'That one writes. Here we read.' : undefined) },
        write: { answer: 'setItem', hint: 'Now we **set** something on the disk. It is the partner of the first gap.', say: (v) => (v === 'set' ? 'Almost. The full name is `set` plus `Item`.' : v === 'getItem' ? 'That one reads. Here we write.' : undefined) },
        what: {
          answer: 'String(next)',
          alts: ['`${next}`', 'next.toString()', 'JSON.stringify(next)'],
          hint: 'AsyncStorage only takes text. Turn the **new** number into text with `String(...)`.',
          say: (v) => (v === 'next' ? 'Right value, wrong kind. AsyncStorage only takes text, so turn it into text first.' : /page/.test(v) ? '`page` is still the old number here. The child would land one page too early.' : undefined),
        },
      },
      wrong: { read: 'getItem', write: 'setItem', what: 'String(page)' },
      run: {
        env: 'rn',
        preview: KILL_PREVIEW('Story'),
        checks: [
          {
            name: 'A new reader starts on page 1',
            run: async (t) => {
              await t.render();
              t.expect((await t.text()).includes('Page 1'), 'On the very first start it should show “Page 1”.');
            },
          },
          {
            name: 'After two taps, page 3 is on disk',
            run: async (t) => {
              await t.render();
              await t.click('Next page');
              await t.click('Next page');
              const saved = await t.eval(`phone.storage.get('page')`);
              t.expect(saved !== undefined, 'Nothing is on disk after two taps.');
              t.expect(Number(saved) === 3, `The screen is on page 3, but the disk says ${String(saved)}. Save the new number, not the old one.`);
            },
          },
          {
            name: 'After a kill, the child is on the same page',
            run: async (t) => {
              await t.eval(`phone.storage.set('page', '8')`);
              await t.render();
              const text = await t.text();
              t.expect(text.includes('Page 8'), `The disk says page 8, but the screen says “${text.replace('Next page', '').trim()}”.`);
            },
          },
        ],
      },
      passed: 'The page number lives in two places: in state for the screen, and on disk for later.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Build the report screen of a city app. A field labelled **What happened** holds the text. Keep it on disk under the key `report`, so it is still there after Android ended the app. The **Send** button calls `onSend` with the text, then empties the field **and** removes the text from disk.',
      file: 'ReportScreen.jsx',
      starter: `import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function ReportScreen({ onSend }) {
  const [text, setText] = useState('');

  // 1. when the screen starts, read 'report' from disk

  // 2. save every change

  function send() {
    // 3. send it, then forget it: on screen and on disk
  }

  return (
    <View style={{ padding: 16, gap: 12 }}>
      <TextInput
        accessibilityLabel="What happened"
        placeholder="What happened?"
        value={text}
        onChangeText={setText}
        multiline
        style={{ borderWidth: 1, borderRadius: 8, padding: 10, height: 110 }}
      />
      <Pressable accessibilityRole="button" onPress={send}>
        <Text style={{ fontSize: 18, color: 'blue' }}>Send</Text>
      </Pressable>
    </View>
  );
}
`,
      answer: `import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function ReportScreen({ onSend }) {
  const [text, setText] = useState('');

  useEffect(() => {
    AsyncStorage.getItem('report').then((saved) => {
      if (saved) setText(saved);
    });
  }, []);

  function change(next) {
    setText(next);
    AsyncStorage.setItem('report', next);
  }

  function send() {
    onSend(text);
    setText('');
    AsyncStorage.removeItem('report');
  }

  return (
    <View style={{ padding: 16, gap: 12 }}>
      <TextInput
        accessibilityLabel="What happened"
        placeholder="What happened?"
        value={text}
        onChangeText={change}
        multiline
        style={{ borderWidth: 1, borderRadius: 8, padding: 10, height: 110 }}
      />
      <Pressable accessibilityRole="button" onPress={send}>
        <Text style={{ fontSize: 18, color: 'blue' }}>Send</Text>
      </Pressable>
    </View>
  );
}
`,
      alts: [
        `import * as React from 'react';
import { Button, TextInput, View, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function ReportScreen({ onSend }) {
  const [draft, setDraft] = React.useState(null);
  React.useEffect(() => {
    (async () => setDraft((await AsyncStorage.getItem('report')) || ''))();
  }, []);
  React.useEffect(() => {
    if (draft === null) return;
    const id = setTimeout(() => {
      if (draft) AsyncStorage.setItem('report', draft);
      else AsyncStorage.removeItem('report');
    }, 300);
    return () => clearTimeout(id);
  }, [draft]);
  if (draft === null) return null;
  return (
    <View>
      <TextInput accessibilityLabel="What happened" value={draft} onChangeText={setDraft} />
      <Button title="Send" onPress={() => { onSend(draft); setDraft(''); }} />
    </View>
  );
}`,
        `import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function ReportScreen({ onSend }) {
  const [text, setText] = useState('');
  const latest = useRef('');
  latest.current = text;
  useEffect(() => {
    AsyncStorage.getItem('report').then((saved) => setText(saved ?? ''));
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') AsyncStorage.setItem('report', latest.current);
    });
    return () => sub.remove();
  }, []);
  const send = async () => {
    onSend(text);
    setText('');
    await AsyncStorage.removeItem('report');
  };
  return (
    <View>
      <TextInput accessibilityLabel="What happened" value={text} onChangeText={setText} />
      <Pressable onPress={send}><Text>Send</Text></Pressable>
    </View>
  );
}`,
      ],
      wrong: [
        `import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
let draft = '';
export default function ReportScreen({ onSend }) {
  const [text, setText] = useState(draft);
  const change = (next) => { draft = next; setText(next); };
  const send = () => { onSend(text); change(''); };
  return (
    <View>
      <TextInput accessibilityLabel="What happened" value={text} onChangeText={change} />
      <Pressable onPress={send}><Text>Send</Text></Pressable>
    </View>
  );
}`,
        `import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
export default function ReportScreen({ onSend }) {
  const [text, setText] = useState('');
  useEffect(() => { AsyncStorage.getItem('report').then((saved) => setText(saved ?? '')); }, []);
  const change = (next) => { setText(next); AsyncStorage.setItem('report', next); };
  const send = () => { onSend(text); setText(''); };
  return (
    <View>
      <TextInput accessibilityLabel="What happened" value={text} onChangeText={change} />
      <Pressable onPress={send}><Text>Send</Text></Pressable>
    </View>
  );
}`,
      ],
      hints: [
        'Reading goes in a `useEffect` with `[]`: `AsyncStorage.getItem(\'report\').then((saved) => { ... })`. On the first start `saved` is null.',
        'Make a function `change(next)` that does two things: `setText(next)` and `AsyncStorage.setItem(\'report\', next)`. Give it to `onChangeText`.',
        'In `send`: call `onSend(text)`, then `setText(\'\')`, then `AsyncStorage.removeItem(\'report\')`.',
      ],
      run: {
        env: 'rn',
        preview: KILL_PREVIEW('ReportScreen', "onSend={(text) => setLine('Sent: ' + text)}"),
        checks: [
          {
            name: 'What you type is saved to disk',
            run: async (t) => {
              await t.render('default', { onSend: spy('send') });
              await typeInto(t, 'What happened', 'Lamp is broken');
              await t.advance(1000);
              await t.eval(`phone.setAppState('background')`);
              await t.advance(0);
              const saved = await t.eval(`phone.storage.get('report')`);
              t.expect(saved !== undefined, 'I typed “Lamp is broken” and went to another app. Nothing is on disk under the key `report`.');
              t.expect(saved === 'Lamp is broken', `The disk has “${String(saved)}”. It should have the text from the field, “Lamp is broken”.`);
            },
          },
          {
            name: 'After a kill, the text is back',
            run: async (t) => {
              await t.eval(`phone.storage.set('report', 'Big hole in the road')`);
              await t.render('default', { onSend: spy('send') });
              await t.advance(1000);
              const shown = await t.value('What happened');
              t.expect(shown === 'Big hole in the road', `The disk has “Big hole in the road”, but the field shows “${shown}”. Read the disk when the screen starts.`);
            },
          },
          {
            name: 'Send gives the text to onSend, and empties the field',
            run: async (t) => {
              await t.render('default', { onSend: spy('send') });
              await typeInto(t, 'What happened', 'Lamp is broken');
              await t.click('Send');
              const calls = await t.calls('send');
              t.expect(calls.length === 1, `\`onSend\` was called ${calls.length} times. It should be called once.`);
              t.expect(calls[0][0] === 'Lamp is broken', `\`onSend\` got “${String(calls[0][0])}”. It should get “Lamp is broken”.`);
              const shown = await t.value('What happened');
              t.expect(shown === '', `After Send the field still shows “${shown}”. It should be empty.`);
            },
          },
          {
            name: 'A sent text doesn’t come back',
            run: async (t) => {
              await t.render('default', { onSend: spy('send') });
              await typeInto(t, 'What happened', 'Lamp is broken');
              await t.advance(1000);
              await t.click('Send');
              await t.advance(1000);
              const saved = await t.eval(`phone.storage.get('report')`);
              t.expect(!saved, `The text was sent, but “${String(saved)}” is still on disk. Next time the user would send it again.`);
            },
          },
        ],
      },
      passed: 'The report survives a kill, and disappears once it is sent. Both halves matter.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Never lose a half-written review', body: 'We now save the text when the user leaves the screen, and load it when they come back. It only writes once, so it is fast. I tested it by going back and opening the screen again.' },
      file: 'WriteReview.jsx',
      lang: 'jsx',
      diff: `
  export default function WriteReview() {
    const [text, setText] = useState('');
+   const latest = useRef('');
+   latest.current = text;

+   useEffect(() => {
+     AsyncStorage.getItem('review').then((saved) => {
+       if (saved) setText(saved);
+     });
+     return () => {
+       AsyncStorage.setItem('review', latest.current);
+     };
+   }, []);

    return <TextInput value={text} onChangeText={setText} />;
  }`,
      bug: {
        line: 'setItem(\'review\', latest.current)',
        ask: 'Which line saves too late?',
        why: 'This line is in the cleanup, so it runs only when React removes the screen. When Android ends the app, React gets no chance to do anything.',
        miss: 'That line is fine. Ask yourself **when** each line runs, and if it runs at all when Android ends the app.',
        missAt: {
          'latest.current = text': 'This is a common way to keep the newest text. Look for the moment it is saved.',
          'getItem(\'review\')': 'Loading at the start is right. But is there something to load?',
          'return () => {': 'You are very close. This starts the cleanup. Which line inside it does the saving?',
        },
      },
      questions: [
        {
          ask: 'The agent’s test passed. Why didn’t it find the bug?',
          right: 0,
          options: [
            ['Going back removes the screen, so the cleanup runs', 'That is a normal exit. In a kill, nothing in JS runs.'],
            ['The test phone was too fast', 'Speed doesn’t matter. The cleanup is never called in a kill.'],
            ['AsyncStorage doesn’t work in debug builds', 'It works the same in debug and release builds.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 1,
          options: [
            ['Also save in a `beforeunload` listener', 'That exists in browsers. An Android app gets no such warning before a kill.'],
            ['Save in `onChangeText`, each time the text changes', 'Then the disk is always up to date, whatever happens next.'],
            ['Ask the user to press a Save button', 'It moves the problem to the user. People forget, and phones don’t.'],
          ],
        },
      ],
      takeaway: 'for every “save when leaving”, ask: **does this still run if the app is ended right now?** Cleanup and `onDestroy` don’t.',
    },
  ],
  recap: {
    points: [
      'Android may end a hidden app to free memory. It gives no warning and shows no crash.',
      'All JS memory is lost: state, refs, variables, stores, and which screen you were on.',
      'Save what the user made as they make it, not when they leave.',
      'Read it back at the start. Remove it when the job is finished.',
      'Test it: press Home, run `adb shell am kill` with your app’s ID, then come back through Recents.',
    ],
    explain: {
      ask: 'A tester says: “I answered a phone call, came back, and my text was gone. But I can’t make it happen again.” What do you say?',
      answer:
        'I think Android ended our app while they were on the phone. When memory is low, it stops hidden apps. The app still shows in the list of recent apps, so it looks like it never closed, but our JavaScript starts from zero. It is hard to repeat, because it depends on memory. I can force it: I press Home, run “adb shell am kill” for our app, and open it again. The fix is to save the text to disk while they type, and to read it when the screen starts.',
    },
    sources: [
      { title: 'Android docs: Processes and app lifecycle', url: 'https://developer.android.com/guide/components/activities/process-lifecycle' },
      { title: 'Android docs: Save UI states', url: 'https://developer.android.com/topic/libraries/architecture/saving-states' },
      { title: 'Android docs: adb and the am command', url: 'https://developer.android.com/tools/adb' },
      { title: 'Android docs: Developer options', url: 'https://developer.android.com/studio/debug/dev-options' },
    ],
    versions: 'Checked with Android 17 (API 37) and React Native 0.89. Your navigation library may be able to save the current screen for you. Look for “state persistence” in its docs.',
  },
};
