import { useState } from 'react';
import { spy, type Driver } from '../../engine/driver';
import { Btn, cn, Item, Log, Note, Phone, Rich, Row, Side, Sides, Toggle, type LogLine } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

type Layers = { sheet: boolean; recipe: boolean; open: boolean };
const FULL: Layers = { sheet: true, recipe: true, open: true };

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

function Watch({ done }: WatchProps) {
  const [now, setNow] = useState<Layers>(FULL);
  const [returnsTrue, setReturnsTrue] = useState(false);
  const [log, setLog] = useState<LogLine[]>([]);
  const [note, setNote] = useState<{ text: string; tone: 'plain' | 'good' | 'bad' }>({ text: 'A photo is open on top of a recipe. Press **Back**. Only the photo should close.', tone: 'plain' });
  const [seen, setSeen] = useState<string[]>([]);
  const back = () => {
    const next = { ...now };
    const lines: LogLine[] = [{ text: '# Back', tone: 'info' }];
    let handled = false;
    if (now.sheet) {
      next.sheet = false;
      handled = returnsTrue;
      lines.push(returnsTrue ? { text: 'photo: closes, true. Stop.', tone: 'good' } : { text: 'photo: closes, returns nothing', tone: 'warn' });
    }
    if (!handled && now.recipe) {
      next.recipe = false;
      handled = true;
      lines.push({ text: 'recipe: goes to the list, true. Stop.', tone: now.sheet ? 'bad' : 'good' });
    }
    if (!handled) {
      next.open = false;
      lines.push('nobody: Android leaves the app');
    }
    setNow(next);
    setLog([...log, ...lines]);
    if (now.sheet) {
      const all = [...new Set([...seen, returnsTrue ? 'one' : 'two'])];
      setSeen(all);
      setNote(
        returnsTrue
          ? { text: 'One press, **one step**. The photo said “I did it”, so nobody else was asked.', tone: 'good' }
          : { text: 'One press, **two steps**. The photo closed, but it didn’t say “I did it”. So the recipe closed too. Turn on the switch and open both again.', tone: 'bad' },
      );
      if (all.length === 2) done();
    } else setNote(now.recipe ? { text: 'The recipe closed, and the list is back.', tone: 'plain' } : { text: 'Nobody in the app wanted this press. Android puts the app away.', tone: 'plain' });
  };
  return (
    <Sides>
      <Side label="The phone">
        <Phone os="android" title={!now.open ? undefined : now.recipe ? 'Tomato soup' : 'All recipes'} label="Recipe app" height={225}>
          {!now.open ? (
            <div className="grid flex-1 grid-cols-3 content-center gap-3">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="aspect-square rounded-2xl bg-muted" />
              ))}
            </div>
          ) : now.recipe ? (
            <div className="relative grid flex-1 content-start gap-2">
              <Item title="4 tomatoes" />
              <Item title="1 onion" />
              {now.sheet && <div className="absolute inset-0 grid place-items-center rounded-xl border border-info-line bg-info-bg font-medium text-info">Photo</div>}
            </div>
          ) : (
            <>
              <Item title="Tomato soup" sub="20 minutes" />
              <Item title="Lemon cake" sub="1 hour" />
            </>
          )}
        </Phone>
        <Row className="justify-center">
          <Btn variant="primary" onClick={back} disabled={!now.open}>
            Back
          </Btn>
          <Btn onClick={() => { setNow(FULL); setLog([]); setNote({ text: 'Both are open again. Press **Back** once.', tone: 'plain' }); }} disabled={now.sheet}>
            Open both again
          </Btn>
        </Row>
        <Toggle label="The photo returns `true`" checked={returnsTrue} onChange={setReturnsTrue} />
      </Side>
      <Side label="Who is asked, in order">
        <Note live tone={note.tone} className="min-h-[104px]">
          <Rich>{note.text}</Rich>
        </Note>
        <ol aria-label="Listeners, newest first" className="grid gap-1.5">
          {[
            { name: 'Photo', sub: 'added last, asked first', on: now.sheet },
            { name: 'Recipe', sub: 'added before that', on: now.recipe },
            { name: 'Android', sub: 'only if nobody returned true', on: now.open },
          ].map((one, i) => (
            <li key={one.name} className={cn('flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-sm', one.on ? 'bg-card' : 'bg-muted/50 text-soft opacity-60')}>
              <span className="font-medium">{i + 1}. {one.name}</span>
              <span className="text-xs text-soft">{one.on ? one.sub : 'gone'}</span>
            </li>
          ))}
        </ol>
        <Log label="Answers" lines={log} empty="No press yet." height={104} />
      </Side>
    </Sides>
  );
}

const BACK_PREVIEW = (component: string, props: string) => `
import { View, Text, Pressable } from 'react-native';
function Preview() {
  const [line, setLine] = React.useState('');
  const [, redraw] = React.useState(0);
  const Screen = typeof ${component} === 'function' ? ${component} : null;
  const box = phone.alerts().at(-1);
  const [closed, setClosed] = React.useState(0);
  const showBox = box && phone.alerts().length > closed;
  return (
    <View style={{ flex: 1, paddingTop: 47 }}>
      <View style={{ flex: 1 }}>{Screen ? <Screen ${props} /> : null}</View>
      {showBox && (
        <View style={{ margin: 12, padding: 14, borderRadius: 14, backgroundColor: '#eee', gap: 8 }}>
          <Text style={{ fontWeight: 'bold', textAlign: 'center' }}>{box.title}</Text>
          {(box.buttons ?? []).map((label) => (
            <Pressable key={label} accessibilityRole="button" onPress={() => { setClosed(phone.alerts().length); phone.tapAlert(label); }} style={{ padding: 8, borderRadius: 8, backgroundColor: 'white' }}>
              <Text style={{ textAlign: 'center' }}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <Text style={{ textAlign: 'center', padding: 6, color: '#555' }}>{line}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => { setLine(phone.back() ? 'Your app handled it' : 'Nobody handled it: Android leaves the app'); redraw((n) => n + 1); }}
        style={{ backgroundColor: '#333', margin: 12, marginTop: 0, padding: 12, borderRadius: 10 }}
      >
        <Text style={{ color: 'white', textAlign: 'center' }}>Android back</Text>
      </Pressable>
    </View>
  );
}`;

export const lesson: Lesson = {
  id: 'back',
  goal: 'explain who gets the Android back gesture, in which order, and write a listener that never traps the user.',
  words: [
    ['Back gesture', 'A swipe from the edge of an Android screen. Some phones have a back button. For your code it is the same.'],
    ['BackHandler', 'The part of React Native that tells your JS about a back press. It only does something on Android.'],
    ['Listener', 'A function that waits for something, here a back press.'],
    ['Predictive back', 'While you swipe slowly, Android shows where you will end up. You can still change your mind.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'One press, two steps',
      intro: 'A photo is open on top of a recipe. Press **Back** once and watch what closes. Then turn on the switch, open both again, and compare.',
      View: Watch,
      takeaway: 'Android asks your listeners one by one, **the newest first**. The first one that returns `true` ends the round. If nobody does, Android puts the app away.',
      simulated: 'This is a model of three listeners. The order and the rule of `true` are the same in React Native.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A photo that covers the screen. Back should close **the photo**, not the screen behind it. It listens only while the photo is open.',
      file: 'BigPhoto.jsx',
      lang: 'jsx',
      code: `
function BigPhoto({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return;

    const sub = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        onClose();
        return true;
      },
    );
    return () => sub.remove();
  }, [isOpen, onClose]);

  return isOpen ? <Photo /> : null;
}`,
      controls: { photo: choice('The user presses back while', ['the photo is open', 'the photo is closed']) },
      frames: ({ photo }) => {
        if (photo === 'the photo is open') {
          return [
            { at: 'if (!isOpen)', say: 'The photo has just opened, so the effect goes on.', vars: { isOpen: 'true', listeners: 'navigation' } },
            { at: 'BackHandler.addEventListener', say: 'Now we listen. Our listener is the newest one, so it is asked first.', vars: { isOpen: 'true', listeners: 'navigation, photo' } },
            { at: 'onClose()', say: 'The user swipes back. Our function runs and closes the photo.', vars: { isOpen: 'true', listeners: 'navigation, photo' } },
            { at: 'return true', say: '`true` means: **I did it, don’t ask anyone else.** So the screen behind the photo stays.', vars: { isOpen: 'true', 'asks navigation?': 'no' } },
            { at: 'sub.remove()', say: 'The photo is closed, so React runs the cleanup. Our listener is gone. The next press goes to the navigation again.', vars: { isOpen: 'false', listeners: 'navigation' } },
          ];
        }
        return [
          { at: 'if (!isOpen)', say: 'The photo is closed. We stop right here and don’t listen at all.', vars: { isOpen: 'false', listeners: 'navigation' } },
          { at: 'return isOpen', say: 'There is nothing to draw. The user swipes back, and only the navigation is asked. It goes to the last screen.', vars: { isOpen: 'false', 'asks navigation?': 'yes' } },
          { at: 'if (!isOpen)', say: 'If we did listen here and returned `true`, the press would vanish. The user would think the phone is stuck.', vars: { isOpen: 'false', listeners: 'navigation' } },
        ];
      },
      View: ({ values, index, isLast }) => {
        const open = values.photo === 'the photo is open' && !isLast;
        return (
          <Phone os="android" title={values.photo === 'the photo is closed' && index > 0 ? 'All recipes' : 'Tomato soup'} label="Recipe app" height={196}>
            {open ? <div className="grid flex-1 place-items-center rounded-xl border border-info-line bg-info-bg font-medium text-info">Photo</div> : values.photo === 'the photo is closed' && index > 0 ? <Item title="Tomato soup" /> : <><Item title="4 tomatoes" /><Item title="1 onion" /></>}
          </Phone>
        );
      },
      more: {
        title: 'What happened to back in Android 16?',
        body: 'For apps that target Android 16 or higher, **predictive back** is on by default, and Android no longer calls the old function `onBackPressed`. React Native 0.89 handles this for you: `ReactActivity` registers the new kind of callback and passes the press on to `BackHandler`. Your JS stays the same. One effect: that callback is always on, so when you swipe out of the app, the animation that shows the home screen early doesn’t play. This is the Kotlin idea, in short.',
        lang: 'kotlin',
        code: `
val callback = object : OnBackPressedCallback(true) {
  override fun handleOnBackPressed() {
    // ask the JS listeners first
  }
}
onBackPressedDispatcher.addCallback(this, callback)`,
      },
      simulated: 'The code is real React Native code. Here we show its path step by step.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'The app adds a listener at the start. Later, a chat screen adds another one. The user presses back. Which one is asked first?',
          right: 2,
          options: [
            ['The one from the start of the app', 'It is the other way round. The oldest one is asked last.'],
            ['Both at the same time', 'They are asked one after another, so that one of them can say stop.'],
            ['The one from the chat screen', 'The newest listener belongs to what is on top. That is what the user wants to close.'],
          ],
        },
        {
          ask: 'A React Native `<Modal>` is open. The user presses back. Does your `BackHandler` listener run?',
          right: 1,
          options: [
            ['Yes, it is the newest listener', 'While a `Modal` is open, `BackHandler` gets no events at all.'],
            ['No. The modal calls its own `onRequestClose`', 'Close the modal in that function. If you leave it empty, back does nothing.'],
            ['No, and the app closes', 'The modal catches the press. It tells you with `onRequestClose`.'],
          ],
        },
        {
          ask: 'The user is on the first screen and swipes back. No listener returns `true`. The phone has Android 17. What happens to the app?',
          right: 0,
          options: [
            ['It goes to the background, like after pressing Home', 'Since Android 12 the first screen is kept, so coming back is fast.'],
            ['Android ends the whole process at once', 'It may do that later, when it needs memory. Not because of a back press.'],
            ['It restarts from the first screen', 'Nothing restarts. The app is only hidden.'],
          ],
        },
        {
          ask: 'You opt out of the new back animations in the manifest: `enableOnBackInvokedCallback` is `false`. What happens to `BackHandler`?',
          right: 1,
          options: [
            ['It stops working', 'The flag turns off the animations of the system. React Native’s callback still runs.'],
            ['It keeps working', 'React Native uses the AndroidX callback, and that one runs with or without the flag.'],
            ['It is called two times', 'There is one press and one callback, so your listeners are asked once.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A photo app can **select** pictures. While it is selecting, back should end the selection. Otherwise back should do what it always does. Fill the gaps, then use **Android back** in the preview.',
      file: 'Gallery.jsx',
      lang: 'jsx',
      code: `
import { useEffect, useState } from 'react';
import { BackHandler, Pressable, Text, View } from 'react-native';

export default function Gallery() {
  const [selecting, setSelecting] = useState(false);

  useEffect(() => {
    if (![[when]]) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setSelecting(false);
      return [[answer]];
    });
    return () => sub.[[stop]]();
  }, [selecting]);

  return (
    <View style={{ padding: 20, gap: 16 }}>
      <Text style={{ fontSize: 22 }}>{selecting ? 'Pick photos' : 'All photos'}</Text>
      <Pressable accessibilityRole="button" onPress={() => setSelecting(true)}>
        <Text style={{ fontSize: 18, color: 'blue' }}>Select</Text>
      </Pressable>
    </View>
  );
}`,
      gaps: {
        when: { answer: 'selecting', hint: 'We only listen while the user is picking photos. Which state tells us that?', say: (v) => (v === 'true' ? 'Then we would listen all the time, and back would never leave this screen.' : undefined) },
        answer: { answer: 'true', hint: 'We handled this press. How do we say “don’t ask anyone else”?', say: (v) => (v === 'false' ? 'That means “not me, ask the next one”. Then the whole screen closes too.' : undefined) },
        stop: { answer: 'remove', hint: 'The subscription has one function that takes the listener away.', say: (v) => (/^(off|stop|removeListener|unsubscribe|close)$/.test(v) ? 'Right idea. Here the function is called “remove”.' : undefined) },
      },
      wrong: { when: 'selecting', answer: 'false', stop: 'remove' },
      run: {
        env: 'rn',
        preview: BACK_PREVIEW('Gallery', ''),
        checks: [
          {
            name: 'Back ends the selection, and nothing else',
            run: async (t) => {
              await t.render();
              await t.click('Select');
              const handled = await t.eval('phone.back()');
              t.expect((await t.text()).includes('All photos'), 'Back was pressed while picking, but the selection is still on.');
              t.expect(handled === true, 'The selection ended, but the press also went on to the next listener. The screen would close too.');
            },
          },
          {
            name: 'Without a selection, back is not ours',
            run: async (t) => {
              await t.render();
              t.expect((await t.eval('phone.back()')) === false, 'Nothing is selected, but your listener keeps the press. The user can’t leave.');
            },
          },
          {
            name: 'After the selection, nobody listens any more',
            run: async (t) => {
              await t.render();
              await t.click('Select');
              await t.eval('phone.back()');
              t.expect(Number(await t.eval('phone.listenerCount()')) === 0, 'The selection is over, but the listener is still there.');
              t.expect((await t.eval('phone.back()')) === false, 'A second press should leave the screen.');
            },
          },
        ],
      },
      passed: 'First press: the selection ends. Second press: the user leaves. That is what people expect.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Protect a half-written diary page. The field is labelled **Diary**. If it has text and the user presses back, stay, and show an `Alert` with the title `Throw away your text?` and two buttons: **Keep writing** does nothing, **Throw away** calls `onLeave`. If the field is empty, don’t handle back at all. Clean up when the screen goes away.',
      file: 'DiaryScreen.jsx',
      starter: `import { useEffect, useState } from 'react';
import { Alert, BackHandler, TextInput, View } from 'react-native';

export default function DiaryScreen({ onLeave }) {
  const [text, setText] = useState('');

  // listen for back while there is text

  return (
    <View style={{ padding: 16 }}>
      <TextInput
        accessibilityLabel="Diary"
        placeholder="Dear diary…"
        value={text}
        onChangeText={setText}
        multiline
        style={{ borderWidth: 1, borderRadius: 8, padding: 10, height: 90 }}
      />
    </View>
  );
}
`,
      answer: `import { useEffect, useState } from 'react';
import { Alert, BackHandler, TextInput, View } from 'react-native';

export default function DiaryScreen({ onLeave }) {
  const [text, setText] = useState('');

  useEffect(() => {
    if (text === '') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      Alert.alert('Throw away your text?', 'You have not saved it.', [
        { text: 'Keep writing' },
        { text: 'Throw away', onPress: onLeave },
      ]);
      return true;
    });
    return () => sub.remove();
  }, [text, onLeave]);

  return (
    <View style={{ padding: 16 }}>
      <TextInput
        accessibilityLabel="Diary"
        placeholder="Dear diary…"
        value={text}
        onChangeText={setText}
        multiline
        style={{ borderWidth: 1, borderRadius: 8, padding: 10, height: 90 }}
      />
    </View>
  );
}
`,
      alts: [
        `import * as React from 'react';
import { Alert, BackHandler, TextInput } from 'react-native';

export default function DiaryScreen(props) {
  const [text, setText] = React.useState('');
  const latest = React.useRef();
  latest.current = { text, props };
  React.useEffect(() => {
    const onBack = () => {
      const { text, props } = latest.current;
      if (!text.trim()) return false;
      Alert.alert('Throw away your text?', undefined, [
        { text: 'Throw away', style: 'destructive', onPress: () => props.onLeave() },
        { text: 'Keep writing', style: 'cancel', onPress: () => {} },
      ]);
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => sub.remove();
  }, []);
  return <TextInput accessibilityLabel="Diary" value={text} onChangeText={setText} />;
}`,
      ],
      wrong: [
        `import { useEffect, useState } from 'react';
import { Alert, BackHandler, TextInput } from 'react-native';
export default function DiaryScreen({ onLeave }) {
  const [text, setText] = useState('');
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (text) Alert.alert('Throw away your text?', '', [{ text: 'Keep writing' }, { text: 'Throw away', onPress: onLeave }]);
      return true;
    });
    return () => sub.remove();
  }, [text, onLeave]);
  return <TextInput accessibilityLabel="Diary" value={text} onChangeText={setText} />;
}`,
        `import { useEffect, useState } from 'react';
import { Alert, BackHandler, TextInput } from 'react-native';
export default function DiaryScreen({ onLeave }) {
  const [text, setText] = useState('');
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!text) return false;
      Alert.alert('Throw away your text?', '', [{ text: 'Keep writing' }, { text: 'Throw away', onPress: onLeave }]);
      return true;
    });
    return () => sub.remove();
  }, []);
  return <TextInput accessibilityLabel="Diary" value={text} onChangeText={setText} />;
}`,
      ],
      hints: [
        'Use a `useEffect` that depends on `text`. If there is no text, `return` before you add a listener.',
        'In the listener, call `Alert.alert(title, message, buttons)` and then `return true;`. The buttons are a list: `[{ text: \'Keep writing\' }, { text: \'Throw away\', onPress: onLeave }]`.',
        'End the effect with `return () => sub.remove();` and list what it uses: `[text, onLeave]`.',
      ],
      run: {
        env: 'rn',
        preview: BACK_PREVIEW('DiaryScreen', "onLeave={() => setLine('You left the diary')}"),
        checks: [
          {
            name: 'An empty page: back works as always',
            run: async (t) => {
              await t.render('default', { onLeave: spy('leave') });
              const handled = await t.eval('phone.back()');
              t.expect(handled === false, 'The field is empty, but your listener keeps the press. The user can’t leave the screen.');
              t.expect(((await t.eval('phone.alerts()')) as unknown[]).length === 0, 'The field is empty, so there is nothing to ask.');
            },
          },
          {
            name: 'With text: it stays and asks',
            run: async (t) => {
              await t.render('default', { onLeave: spy('leave') });
              await typeInto(t, 'Diary', 'Today it rained');
              const handled = await t.eval('phone.back()');
              const alerts = (await t.eval('phone.alerts()')) as { title: string; buttons?: string[] }[];
              t.expect(alerts.length === 1, `There is text in the field and back was pressed. I expected 1 alert, but saw ${alerts.length}.`);
              t.expect(handled === true, 'The alert shows, but the press also goes on. The screen would close behind the alert. Return true.');
              t.expect(alerts[0].title === 'Throw away your text?', `The title is “${alerts[0].title}”. It should be “Throw away your text?”.`);
              for (const label of ['Keep writing', 'Throw away']) t.expect(alerts[0].buttons?.includes(label), `The alert has no button “${label}”.`);
              t.expect((await t.calls('leave')).length === 0, '`onLeave` was called before the user chose anything.');
            },
          },
          {
            name: 'Only Throw away leaves',
            run: async (t) => {
              await t.render('default', { onLeave: spy('leave') });
              await typeInto(t, 'Diary', 'Today it rained');
              await t.eval('phone.back()');
              await t.eval(`phone.tapAlert('Keep writing')`);
              t.expect((await t.calls('leave')).length === 0, 'I tapped “Keep writing”, but `onLeave` was called.');
              t.expect((await t.value('Diary')) === 'Today it rained', 'I tapped “Keep writing”, but the text is gone.');
              await t.eval('phone.back()');
              await t.eval(`phone.tapAlert('Throw away')`);
              const left = (await t.calls('leave')).length;
              t.expect(left === 1, `I tapped “Throw away”. \`onLeave\` was called ${left} times, it should be once.`);
            },
          },
          {
            name: 'It stops listening at the end',
            run: async (t) => {
              await t.render('default', { onLeave: spy('leave') });
              await typeInto(t, 'Diary', 'Today it rained');
              await t.unmount();
              t.expect(Number(await t.eval('phone.listenerCount()')) === 0, 'The screen is gone, but its listener still catches back. Return a cleanup with `sub.remove()`.');
            },
          },
        ],
      },
      passed: 'You keep the press only when there is something to lose. The rest of the time, back belongs to the user.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Back goes to the previous question', body: 'In the quiz, Android back used to close everything. Now it goes one question back. It also cleans up its listener.' },
      file: 'Quiz.jsx',
      lang: 'jsx',
      diff: `
  export default function Quiz({ questions }) {
    const [page, setPage] = useState(0);

+   useEffect(() => {
+     const sub = BackHandler.addEventListener(
+       'hardwareBackPress',
+       () => {
+         if (page > 0) setPage(page - 1);
+         return true;
+       },
+     );
+     return () => sub.remove();
+   }, [page]);

    return <Question item={questions[page]} />;
  }`,
      bug: {
        line: 'return true;',
        why: 'It says “I did it” on **every** press, also on the first question, where it did nothing.',
        miss: 'That line is fine. Think about the very first question: what does this code do there, and what does it say to Android?',
        missAt: {
          'if (page > 0)': 'This check is good. But what happens after it when `page` is 0?',
          'sub.remove()': 'The cleanup is right. Look at what the listener answers.',
          '[page]': 'It must be there, or the listener would only know the first `page`. Look inside the listener.',
        },
      },
      questions: [
        {
          ask: 'Someone opens the quiz by accident and swipes back. What happens?',
          right: 1,
          options: [
            ['The quiz closes', 'It would, if the listener let the press go on. It always keeps it.'],
            ['Nothing. They are stuck in the quiz', 'The listener returns `true`, so no one else is asked, and the page is already 0.'],
            ['The app crashes, because there is no page before 0', '`page > 0` protects against that. The problem is silent.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 2,
          options: [
            ['Always return `false`', 'Then back would go to the previous question **and** close the quiz.'],
            ['Call `BackHandler.exitApp()` when `page` is 0', 'That skips the navigation and leaves the whole app. They only wanted to leave the quiz.'],
            ['When `page` is 0, return `false`', 'We did nothing, so we let the next listener decide.'],
          ],
        },
      ],
      takeaway: 'find every `return true` in a back listener. **Did we really do something in this case?** If not, return `false`, or you trap the user.',
    },
  ],
  recap: {
    points: [
      'Back listeners are asked one by one, the newest first.',
      'Return `true` only when you did something. It means “stop asking”.',
      'If nobody returns `true`, Android puts the app in the background.',
      'Listen only while you need it, and remove the listener in the cleanup.',
      'An open `<Modal>` doesn’t use `BackHandler`. It calls `onRequestClose`.',
      'Predictive back is on for apps that target Android 16 or higher. React Native 0.89 passes it on to `BackHandler`.',
    ],
    explain: {
      ask: 'A user writes: “I can’t get out of your app with the back gesture”. How could that happen in a React Native app?',
      answer:
        'Every back gesture first goes to our JavaScript. Our listeners are asked one by one, and if one of them returns true, Android thinks we took care of it. I would look for a listener that always returns true, also when it has nothing to do. Another cause is a listener that was never removed, from a screen that is already gone. The fix is to return true only when we really closed or changed something, and to remove the listener in the cleanup.',
    },
    sources: [
      { title: 'React Native docs: BackHandler', url: 'https://reactnative.dev/docs/backhandler' },
      { title: 'React Native docs: Modal', url: 'https://reactnative.dev/docs/modal' },
      { title: 'Android docs: Predictive back', url: 'https://developer.android.com/guide/navigation/custom-back/predictive-back-gesture' },
      { title: 'Android 16: behavior changes', url: 'https://developer.android.com/about/versions/16/behavior-changes-16' },
      { title: 'Android docs: Tasks and the back stack', url: 'https://developer.android.com/guide/components/activities/tasks-and-back-stack' },
    ],
    versions: 'Checked with Android 17 (API 37) and the source code of React Native 0.89.1. Navigation libraries add their own listeners, and can draw their own back animations.',
  },
};
