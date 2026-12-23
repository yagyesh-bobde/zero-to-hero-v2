import { useState } from 'react';
import { code, spy, type Driver } from '../../engine/driver';
import { Badge, Btn, cn, Phone, Rich, Row, type Tone } from '../../kit';
import { choice, codeStep, toggle, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

/* ---------- pictures ---------- */

/** A drawn keyboard that sits on the bottom of a kit Phone. */
function Keys({ height, up, small }: { height: number; up: boolean; small?: boolean }) {
  const tall = small ? 'h-3.5' : 'h-5';
  return (
    <div aria-hidden className={cn('absolute inset-x-0 bottom-0 z-10 grid content-center gap-1 border-t bg-muted px-2 transition-transform duration-300', up ? 'translate-y-0' : 'translate-y-full')} style={{ height }}>
      {[10, 9, 7].map((keys) => (
        <div key={keys} className="flex justify-center gap-1">
          {Array.from({ length: keys }, (_, i) => (
            <span key={i} className={cn(tall, 'w-[8%] rounded-[4px] border bg-card')} />
          ))}
        </div>
      ))}
      <div className={cn(tall, 'mx-auto w-1/2 rounded-[4px] border bg-card')} />
    </div>
  );
}

function Bubbles({ texts = ['Is the pool open?', 'Yes, until eight', 'Who is coming?'] }: { texts?: string[] }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-end gap-1.5 overflow-hidden">
      {texts.map((text, i) => (
        <span key={text} className={cn('w-fit max-w-[88%] shrink-0 rounded-xl border px-2.5 py-1 text-[13px] leading-snug', i === 1 && 'self-end border-info-line bg-info-bg text-info')}>
          {text}
        </span>
      ))}
    </div>
  );
}

function ChatPhone({ label, tone, room, up, text }: { label: string; tone: Tone; room: number; up: boolean; text: string }) {
  return (
    <div className="grid min-w-0 content-start gap-2">
      <div className="text-center">
        <Badge tone={tone}>{label}</Badge>
      </div>
      <Phone title="Swim club" label={label} height={222}>
        <Bubbles texts={['Swimming?', 'Yes! At six']} />
        <span className={cn('shrink-0 rounded-lg border px-2.5 py-1.5', up && 'border-strong', !text && 'text-soft')}>{text || 'Message'}</span>
        <div className="shrink-0 transition-[height] duration-300" style={{ height: up ? room : 0 }} />
        <Keys height={94} up={up} small />
      </Phone>
    </div>
  );
}

/* ---------- 1. watch ---------- */

const MOMENTS = [
  { press: 'Tap the field', say: 'Both look the same. The text field is at the bottom.' },
  { press: 'Type “Hi”', say: 'The keyboard is **over** the app. On the left, the field is gone.' },
  { press: 'Close the keyboard', say: 'You typed “Hi” in both. On the left you can’t see what you type.' },
  { press: 'Start again', say: 'The “Hi” was there all the time. On the left nobody could see it.' },
];

function Watch({ done }: WatchProps) {
  const [at, setAt] = useState(0);
  const up = at === 1 || at === 2;
  const text = at >= 2 ? 'Hi' : '';
  return (
    <>
      <Row className="justify-center">
        <Btn
          variant={at === 3 ? 'outline' : 'primary'}
          onClick={() => {
            const next = (at + 1) % MOMENTS.length;
            setAt(next);
            if (next === 3) done();
          }}
        >
          {MOMENTS[at].press}
        </Btn>
      </Row>
      <p className="mx-auto min-h-12 max-w-[46ch] text-center text-[15px] text-soft"><Rich>{MOMENTS[at].say}</Rich></p>
      <div className="mx-auto grid w-full max-w-[540px] grid-cols-2 gap-3 sm:gap-8">
        <ChatPhone label="Nobody makes room" tone="bad" room={0} up={up} text={text} />
        <ChatPhone label="The app makes room" tone="good" room={66} up={up} text={text} />
      </div>
    </>
  );
}

/* ---------- 2. code ---------- */

function CommentPicture({ values, index, isLast }: CodeViewProps<{ system: 'iPhone' | 'Android'; offset: boolean }>) {
  const up = index >= 1;
  const room = index < 3 ? 0 : values.offset ? 104 : 64;
  return (
    <Phone title="Comments" label="Comments screen" height={320} os={values.system === 'iPhone' ? 'ios' : 'android'}>
      <Bubbles />
      <span className={cn('shrink-0 rounded-lg border px-2.5 py-1.5', up && 'border-strong', (isLast || !up) && 'text-soft')}>{up && !isLast ? 'See you there' : 'Write a comment'}</span>
      <div className="shrink-0 transition-[height] duration-300" style={{ height: room }} />
      <Keys height={120} up={up} />
    </Phone>
  );
}

/* ---------- 4 and 5 ---------- */

/**
 * A browser has no on-screen keyboard, and react-native-web ignores these props. So we rebuild the
 * rules of a phone: who listens to which event, who eats the first tap, and what Enter does.
 */
const KEYBOARD = `
const RN = require('react-native');
const KEYS = 190;
const isKeyboardOpen = () => RN.Keyboard.isVisible();
const Keyboard = {
  ...RN.Keyboard,
  dismiss() {
    document.activeElement?.blur?.();
    phone.hideKeyboard();
  },
};
window.r2nKeyboardOff?.();
const isField = (el) => Boolean(el.closest?.('input,textarea'));
const onFocus = (event) => { if (isField(event.target) && !isKeyboardOpen()) phone.showKeyboard(KEYS); };
const onBlur = (event) => { if (isField(event.target) && isKeyboardOpen()) phone.hideKeyboard(); };
const onDown = (event) => { if (isKeyboardOpen() && !isField(event.target)) event.preventDefault(); };
document.addEventListener('focusin', onFocus);
document.addEventListener('focusout', onBlur);
document.addEventListener('mousedown', onDown, true);
window.r2nKeyboardOff = () => {
  document.removeEventListener('focusin', onFocus);
  document.removeEventListener('focusout', onBlur);
  document.removeEventListener('mousedown', onDown, true);
};
function KeyboardAvoidingView({ behavior, keyboardVerticalOffset = 0, style, contentContainerStyle, children, ...rest }) {
  const [height, setHeight] = React.useState(0);
  React.useEffect(() => {
    const when = RN.Platform.OS === 'ios' ? 'Will' : 'Did';
    const up = RN.Keyboard.addListener('keyboard' + when + 'Show', (event) => setHeight(event.endCoordinates.height));
    const down = RN.Keyboard.addListener('keyboard' + when + 'Hide', () => setHeight(0));
    return () => { up.remove(); down.remove(); };
  }, []);
  const room = height > 0 && ['padding', 'height', 'position'].includes(behavior) ? height + keyboardVerticalOffset : 0;
  const extra = behavior === 'height' ? { marginBottom: room } : behavior === 'padding' ? { paddingBottom: room } : null;
  return (
    <RN.View {...rest} dataSet={{ room }} style={[style, extra]}>
      {behavior === 'position' ? <RN.View style={[contentContainerStyle, { bottom: room }]}>{children}</RN.View> : children}
    </RN.View>
  );
}
function ScrollView({ keyboardShouldPersistTaps = 'never', style, ...rest }) {
  const onTap = (event) => {
    if (!isKeyboardOpen() || isField(event.target) || keyboardShouldPersistTaps === 'always') return;
    if (keyboardShouldPersistTaps === 'handled' && event.target.closest('[tabindex],button,a')) return;
    event.preventDefault();
    event.stopPropagation();
    Keyboard.dismiss();
  };
  return (
    <div onClickCapture={onTap} style={{ display: 'flex', flexDirection: 'column', flex: '1 1 0%', minHeight: 0 }}>
      <RN.ScrollView {...rest} style={[{ flex: 1 }, style]} />
    </div>
  );
}
function TextInput({ submitBehavior, onSubmitEditing, multiline = false, ...rest }) {
  const wanted = submitBehavior ?? (multiline ? 'newline' : 'blurAndSubmit');
  const mode = wanted === 'newline' && !multiline ? 'blurAndSubmit' : wanted;
  const onSubmit = (event) => {
    onSubmitEditing?.(event);
    if (mode !== 'submit') Keyboard.dismiss();
  };
  return <RN.TextInput {...rest} multiline={multiline} submitBehavior={mode === 'newline' ? 'newline' : 'submit'} onSubmitEditing={onSubmit} />;
}
defineModule('react-native', { ...RN, Keyboard, KeyboardAvoidingView, ScrollView, TextInput });
function KeyboardPicture() {
  const [up, setUp] = React.useState(false);
  React.useEffect(() => {
    const show = RN.Keyboard.addListener('keyboardDidShow', () => setUp(true));
    const hide = RN.Keyboard.addListener('keyboardDidHide', () => setUp(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  if (!up) return null;
  const key = { height: 30, borderRadius: 5, backgroundColor: '#fff' };
  return (
    <RN.View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: KEYS, backgroundColor: '#d1d5db', paddingTop: 10, gap: 8 }}>
      {['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((row) => (
        <RN.View key={row} style={{ flexDirection: 'row', justifyContent: 'center', gap: 4 }}>
          {[...row].map((letter) => <RN.View key={letter} style={[key, { width: 22, alignItems: 'center', justifyContent: 'center' }]}><RN.Text style={{ fontSize: 13 }}>{letter}</RN.Text></RN.View>)}
        </RN.View>
      ))}
      <RN.View style={[key, { width: 130, alignSelf: 'center' }]} />
    </RN.View>
  );
}
const field = { borderWidth: 1, borderColor: '#a1a1aa', borderRadius: 10, padding: 12, fontSize: 16, backgroundColor: '#fff' };`;

/** A tap on the field. While checking, the focus is only pretended, but the events are real. */
const openKeyboard = (t: Driver, placeholder: string) =>
  t.eval(`(() => {
    const field = document.querySelector('[placeholder="${placeholder}"]');
    if (!field) throw new Error('R2N_NOTFOUND ${placeholder}');
    field.focus();
  })()`);
const typeIn = (t: Driver, placeholder: string, value: string) =>
  t.eval(`(() => {
    const field = document.querySelector('[placeholder="${placeholder}"]');
    if (!field) throw new Error('R2N_NOTFOUND ${placeholder}');
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, ${JSON.stringify(value)});
    field.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
/** How much room the learner's KeyboardAvoidingView makes. */
const roomMade = async (t: Driver) => Number(await t.eval("Math.max(0, ...[...document.querySelectorAll('#app [data-room]')].map((el) => Number(el.dataset.room)))"));

const MESSAGES = [
  { id: 'a', text: 'Saw an owl today!' },
  { id: 'b', text: 'Bring your binoculars' },
];

export const lesson: Lesson = {
  id: 'keyboard',
  goal: 'keep the text field visible when the keyboard comes up, and make buttons work on the first tap.',
  words: [
    ['KeyboardAvoidingView', 'A `View` that makes room at the bottom while the keyboard is open.'],
    ['behavior', 'How that view makes room: `padding` adds empty space, `height` makes the view shorter, `position` moves it up.'],
    ['Submit', 'To press the Enter key (it may say “Send” or “Done”) while you type.'],
    ['Keyboard.dismiss()', 'Closes the keyboard from your code.'],
    ['Edge to edge', 'The app draws on the whole screen, also behind the system bars. Android apps work this way now.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Where did the text field go?',
      intro: 'Two chats with the same text field at the bottom. Press the button **three** times and keep your eye on that field.',
      View: Watch,
      takeaway: 'The keyboard lies **on top** of your app. It doesn’t push anything up by itself. If the app makes no room, the field is behind the keyboard, and people type blind.',
      simulated: 'These phones and keyboards are drawings.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A screen with comments and a text field. Above it is a header (the bar with the title). Turn the header height off, and see what goes wrong.',
      file: 'CommentScreen.jsx',
      lang: 'jsx',
      code: `
export default function CommentScreen({ send }) {
  const [text, setText] = useState('');
  const headerHeight = useHeaderHeight();
  const submit = () => { send(text); setText(''); };
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={headerHeight}
    >
      <ScrollView keyboardShouldPersistTaps="handled">
        <Comments />
      </ScrollView>
      <TextInput
        value={text}
        onChangeText={setText}
        onSubmitEditing={submit}
        submitBehavior="submit"
      />
    </KeyboardAvoidingView>
  );
}`,
      controls: { system: choice('Phone', ['iPhone', 'Android']), offset: toggle('Pass the header height', true) },
      frames: ({ system, offset }) => {
        const ios = system === 'iPhone';
        const room = offset ? '300' : '200';
        return [
          { at: 'behavior=', say: `\`behavior\` says **how** to make room. On ${ios ? 'an iPhone we use `padding`: empty space at the bottom' : 'Android we use `height`: the view gets shorter'}. Without a \`behavior\` this view does nothing at all.`, vars: { behavior: ios ? "'padding'" : "'height'", room: '0' } },
          { at: '<TextInput', say: `You tap the field. The keyboard comes up and covers the lowest 300 of the screen. ${ios ? 'iOS tells the app **before** it moves, so both can move together.' : 'Android tells the app **after** the keyboard is there, so the room comes a little later.'}`, vars: { keyboard: '300', room: '0' } },
          offset
            ? { at: 'keyboardVerticalOffset', say: 'The view can’t see that a header of 100 sits above it. It thinks it starts at the very top. We tell it, so it counts 200 + 100 = 300.', vars: { keyboard: '300', header: '100', room: '0' } }
            : { at: 'keyboardVerticalOffset', say: 'Say we forgot this line. The view can’t see that a header of 100 sits above it. So it thinks its end is 100 higher than it really is.', vars: { keyboard: '300', header: '100, not passed', room: '0' } },
          offset
            ? { at: 'behavior=', say: `Now it makes 300 of room: ${ios ? 'padding at the bottom' : 'it gets 300 shorter'}. The field sits right on top of the keyboard.`, vars: { keyboard: '300', room } }
            : { at: 'behavior=', say: 'It makes only 200 of room, and the keyboard is 300 tall. The field is still hidden. This is a very common bug: “it works, but not on the screen with a header”.', vars: { keyboard: '300', room } },
          { at: 'keyboardShouldPersistTaps', say: 'A heart sits next to each comment. With `handled`, one tap on it works while the keyboard is open. Without it, the first tap would only close the keyboard.', vars: { keyboard: '300', room } },
          { at: 'submitBehavior', say: 'You press Enter, and `submit` sends the text. `submitBehavior="submit"` keeps the keyboard open, so you can write the next one.', vars: { keyboard: '300, still open', room, text: "''" } },
        ];
      },
      View: CommentPicture,
      more: {
        title: 'Doesn’t Android make room by itself?',
        body: 'It used to. The setting is called `adjustResize`, and it made the whole app shorter. But Android apps now draw **edge to edge**, and then the app has to make the room. React Native 0.86 fixed `KeyboardAvoidingView` for this. So today: set a `behavior` on **both** systems. `useHeaderHeight` comes from React Navigation. If you have no header, leave the offset out.',
      },
      simulated: 'The picture is a drawing, and 300 and 100 are example numbers. The way the room is counted is the real one.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'The keyboard is open. The form is in a plain `ScrollView`. Someone taps **Save** once. What happens?',
          code: `
<ScrollView>
  <TextInput value={name} onChangeText={setName} />
  <Pressable onPress={save}>
    <Text>Save</Text>
  </Pressable>
</ScrollView>`,
          lang: 'jsx',
          right: 2,
          options: [
            ['It saves, and the keyboard closes', 'That is what everyone hopes for. The list eats this first tap.'],
            ['It saves, and the keyboard stays open', 'You get this with `keyboardShouldPersistTaps="handled"`. It is not the default.'],
            ['Only the keyboard closes. Nothing is saved', 'The default is `never`: the first tap closes the keyboard and goes nowhere else. People tap Save again, and think your app is slow.'],
          ],
        },
        {
          ask: 'An agent writes this, with no other props. The keyboard opens. What does the view do?',
          code: `
<KeyboardAvoidingView style={{ flex: 1 }}>
  <Chat />
</KeyboardAvoidingView>`,
          lang: 'jsx',
          right: 0,
          options: [
            ['Nothing', 'Without `behavior` it is an ordinary `View`. There is no error and no warning.'],
            ['It adds padding, because that is the default', 'There is no default. You must choose one.'],
            ['It picks the best way for each phone', 'A nice idea, but no. That is why people write `Platform.OS === \'ios\' ? ... : ...`.'],
          ],
        },
        {
          ask: 'An old chat has `blurOnSubmit={false}` on its one-line field, so the keyboard stayed open after Enter. You update to React Native 0.89. What do people notice?',
          right: 1,
          options: [
            ['Nothing, it works as before', '`blurOnSubmit` was removed in 0.89. The prop is ignored now.'],
            ['The keyboard closes after every message', 'The old prop is ignored, so the default is back: `blurAndSubmit`. Write `submitBehavior="submit"` instead.'],
            ['The app crashes when they press Enter', 'An unknown prop doesn’t crash anything. It fails quietly, and that is harder to notice.'],
          ],
        },
        {
          ask: 'A field with `multiline` (many lines). Someone presses Enter. What happens by default?',
          right: 1,
          options: [
            ['`onSubmitEditing` runs, and the keyboard closes', 'That is the default for a field with **one** line.'],
            ['They get a new line, and nothing is sent', 'For many lines the default is `newline`. If Enter should send, set `submitBehavior="submit"`.'],
            ['Both: a new line, and it is sent', 'It is one or the other. You choose with `submitBehavior`.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A chat for people who watch birds. The field must stay visible, **Like** must work on the first tap, and after Enter the keyboard must **stay open**. `Message`, the style `field` and the keyboard are given to you. The keyboard is a model that follows the rules of a phone.',
      file: 'BirdChat.jsx',
      lang: 'jsx',
      code: `
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, TextInput } from 'react-native';

export default function BirdChat({ messages, send }) {
  const [text, setText] = useState('');
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior="[[how]]"
    >
      <ScrollView
        keyboardShouldPersistTaps="[[taps]]"
      >
        {messages.map((m) => (
          <Message key={m.id} text={m.text} />
        ))}
      </ScrollView>
      <TextInput
        placeholder="Say something"
        value={text}
        onChangeText={setText}
        onSubmitEditing={() => { send(text); setText(''); }}
        submitBehavior="[[enter]]"
        style={field}
      />
    </KeyboardAvoidingView>
  );
}`,
      gaps: {
        how: {
          answer: 'padding',
          alts: ['height'],
          hint: 'Empty space at the bottom. It is also a word from styles.',
          say: (v) => (v === 'position' ? 'That moves the whole screen up, also the messages at the top. Use the one that adds empty space.' : undefined),
        },
        taps: {
          answer: 'handled',
          alts: ['always'],
          hint: 'If a button takes care of the tap, let it. The word means “somebody took care of it”.',
          say: (v) => (v === 'never' ? 'That is the default. The first tap only closes the keyboard.' : v === 'true' ? '`true` and `false` don’t work any more since React Native 0.87. It wants a word.' : undefined),
        },
        enter: {
          answer: 'submit',
          hint: 'Only send. Don’t close the keyboard, and don’t start a new line.',
          say: (v) => (v === 'blurAndSubmit' ? '“blur” means: leave the field. Then the keyboard closes.' : v === 'newline' ? 'That is for fields with many lines. We want Enter to send.' : undefined),
        },
      },
      wrong: { how: 'padding', taps: 'never', enter: 'blurAndSubmit' },
      run: {
        env: 'rn',
        support: `${KEYBOARD}
field.marginBottom = 14;
function Message({ text }) {
  const [likes, setLikes] = React.useState(0);
  return (
    <RN.View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8, paddingLeft: 12, borderRadius: 12, backgroundColor: '#f4f4f5' }}>
      <RN.Text style={{ flex: 1, fontSize: 15 }}>{text}</RN.Text>
      <RN.Pressable accessibilityLabel={'Like ' + text} onPress={() => setLikes((n) => n + 1)} style={{ minHeight: 48, minWidth: 64, alignItems: 'center', justifyContent: 'center' }}>
        <RN.Text style={{ fontWeight: '600', color: '#be185d' }}>{'Like ' + likes}</RN.Text>
      </RN.Pressable>
    </RN.View>
  );
}`,
        preview: `
import { View, Text } from 'react-native';
function Preview() {
  const [messages, setMessages] = React.useState(${JSON.stringify(MESSAGES)});
  const send = (text) => setMessages((old) => [...old, { id: String(old.length), text }]);
  return (
    <View style={{ flex: 1, paddingTop: 50, backgroundColor: '#fff' }}>
      <Text style={{ fontSize: 22, fontWeight: '700', paddingHorizontal: 16, marginBottom: 10 }}>Bird club</Text>
      <View style={{ flex: 1, paddingHorizontal: 16 }}>
        {typeof BirdChat === 'function' ? <BirdChat messages={messages} send={send} /> : null}
      </View>
      <KeyboardPicture />
    </View>
  );
}`,
        checks: [
          {
            name: 'The field stays above the keyboard',
            run: async (t) => {
              for (const os of ['ios', 'android']) {
                await t.unmount();
                await t.eval(`phone.hideKeyboard(), phone.setOS('${os}')`);
                await t.render('default', { messages: MESSAGES, send: spy('send') });
                await openKeyboard(t, 'Say something');
                t.expect((await roomMade(t)) >= 190, `The keyboard is open on ${os === 'ios' ? 'an iPhone' : 'Android'}, and the view made no room. The field is behind it.`);
              }
            },
          },
          {
            name: 'One tap on Like is enough',
            run: async (t) => {
              await t.render('default', { messages: MESSAGES, send: spy('send') });
              await openKeyboard(t, 'Say something');
              await t.click('Like Saw an owl today!');
              t.expect((await t.text()).includes('Like 1'), 'The keyboard was open. The tap on “Like” only closed it, and nothing was liked.');
            },
          },
          {
            name: 'Enter sends, and the keyboard stays',
            run: async (t) => {
              await t.render('default', { messages: MESSAGES, send: spy('send') });
              await openKeyboard(t, 'Say something');
              await typeIn(t, 'Say something', 'Hello');
              await t.enter('Say something');
              const sent = await t.calls('send');
              t.expect(sent.length === 1 && sent[0][0] === 'Hello', 'Enter should send the text once.');
              t.expect(await t.eval('isKeyboardOpen()'), 'The text was sent, but the keyboard closed. People must tap the field again for the next message.');
            },
          },
        ],
      },
      passed: 'It feels like a real chat now: you see what you type, one tap is enough, and the keyboard stays.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'A museum asks for feedback. Finish `Feedback({ send })`. The text field has the placeholder `Your message`, and the button says `Send`. One tap on Send, **while the keyboard is open**, calls `send` with the text, empties the field, and closes the keyboard. The view must make room for the keyboard on iPhone **and** Android. `field`, `button` and `form` are styles we give you. The keyboard is a model that follows the rules of a phone.',
      file: 'Feedback.jsx',
      starter: `import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput } from 'react-native';

export default function Feedback({ send }) {
  const [text, setText] = useState('');

  return (
    <KeyboardAvoidingView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={form}>
        <TextInput
          placeholder="Your message"
          value={text}
          onChangeText={setText}
          style={field}
        />
        {/* the Send button */}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
`,
      answer: `import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput } from 'react-native';

export default function Feedback({ send }) {
  const [text, setText] = useState('');
  const submit = () => {
    send(text);
    setText('');
    Keyboard.dismiss();
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView
        contentContainerStyle={form}
        keyboardShouldPersistTaps="handled"
      >
        <TextInput
          placeholder="Your message"
          value={text}
          onChangeText={setText}
          style={field}
        />
        <Pressable onPress={submit} style={button}>
          <Text>Send</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
`,
      alts: [
        `import * as React from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
const Feedback = (props) => {
  const [message, setMessage] = React.useState('');
  function onSend() {
    Keyboard.dismiss();
    props.send(message);
    setMessage('');
  }
  return (
    <View style={{ flex: 1 }}>
      <KeyboardAvoidingView behavior={Platform.select({ ios: 'padding', android: 'height' })} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="always">
          <TextInput onChange={(e) => setMessage(e.nativeEvent.text)} value={message} placeholder="Your message" onSubmitEditing={onSend} />
          <Pressable accessibilityLabel="Send" onPress={onSend}><Text>Send</Text></Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};
export default Feedback;`,
      ],
      wrong: [
        `import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput } from 'react-native';
export default function Feedback({ send }) {
  const [text, setText] = useState('');
  const submit = () => { send(text); setText(''); Keyboard.dismiss(); };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView contentContainerStyle={form}>
        <TextInput placeholder="Your message" value={text} onChangeText={setText} style={field} />
        <Pressable onPress={submit} style={button}><Text>Send</Text></Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}`,
        `import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput } from 'react-native';
export default function Feedback({ send }) {
  const [text, setText] = useState('');
  const submit = () => { send(text); setText(''); Keyboard.dismiss(); };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={form} keyboardShouldPersistTaps="handled">
        <TextInput placeholder="Your message" value={text} onChangeText={setText} style={field} />
        <Pressable onPress={submit} style={button}><Text>Send</Text></Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}`,
      ],
      hints: [
        'The button: `<Pressable onPress={submit} style={button}><Text>Send</Text></Pressable>`',
        '`submit` does three things: `send(text)`, then `setText(\'\')`, then `Keyboard.dismiss()`.',
        'The view makes no room until you tell it how: `behavior="padding"`.',
        'If the first tap on Send only closes the keyboard, the `ScrollView` needs `keyboardShouldPersistTaps="handled"`.',
      ],
      run: {
        env: 'rn',
        support: `${KEYBOARD}
const button = { minHeight: 48, borderRadius: 10, backgroundColor: '#fde68a', alignItems: 'center', justifyContent: 'center' };
const form = { flexGrow: 1, justifyContent: 'flex-end', gap: 10, paddingBottom: 16 };`,
        preview: `
import { View, Text } from 'react-native';
function Preview() {
  const [sent, setSent] = React.useState([]);
  return (
    <View style={{ flex: 1, paddingTop: 50, backgroundColor: '#fff' }}>
      <View style={{ paddingHorizontal: 16, gap: 4 }}>
        <Text style={{ fontSize: 22, fontWeight: '700' }}>How was it?</Text>
        <Text style={{ fontSize: 14, color: '#52525b' }} numberOfLines={1}>{sent.length ? 'Sent: ' + sent.join(', ') : 'Nothing sent yet'}</Text>
      </View>
      <View style={{ flex: 1, paddingHorizontal: 16 }}>
        {typeof Feedback === 'function' ? <Feedback send={(text) => setSent((old) => [...old, String(text)])} /> : null}
      </View>
      <KeyboardPicture />
    </View>
  );
}`,
        checks: [
          {
            name: 'It makes room on an iPhone',
            run: async (t) => {
              await t.render('default', { send: spy('send') });
              await openKeyboard(t, 'Your message');
              t.expect((await roomMade(t)) >= 190, 'The keyboard is open, and the view made no room. A `KeyboardAvoidingView` needs a `behavior`.');
            },
          },
          {
            name: 'It makes room on Android',
            run: async (t) => {
              await t.eval("phone.setOS('android')");
              await t.render('default', { send: spy('send') });
              await openKeyboard(t, 'Your message');
              t.expect((await roomMade(t)) >= 190, 'On Android the view made no room. Set a `behavior` there too.');
            },
          },
          {
            name: 'One tap on Send is enough',
            run: async (t) => {
              await t.render('default', { send: spy('send') });
              await openKeyboard(t, 'Your message');
              await typeIn(t, 'Your message', 'Great whales');
              await t.click('Send');
              const calls = await t.calls('send');
              t.expect(calls.length > 0, 'The keyboard was open. The first tap on “Send” didn’t call `send`.');
              t.expect(calls.length === 1 && calls[0][0] === 'Great whales', `\`send\` should be called once, with “Great whales”. It was called ${calls.length} times, with ${JSON.stringify(calls[0][0])}.`);
            },
          },
          {
            name: 'After that, the field is empty and the keyboard is closed',
            run: async (t) => {
              await t.render('default', { send: code('() => undefined') });
              await openKeyboard(t, 'Your message');
              await typeIn(t, 'Your message', 'Great whales');
              await t.click('Send');
              const left = await t.eval(`document.querySelector('[placeholder="Your message"]').value`);
              t.expect(left === '', `After “Send” the field still says “${String(left)}”.`);
              t.expect(!(await t.eval('isKeyboardOpen()')), 'After “Send” the keyboard is still open. Close it with `Keyboard.dismiss()`.');
            },
          },
        ],
      },
      passed: 'All checks pass. The field stays in sight on both phones, and one tap sends the message.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Fix jumping screen on Android', body: 'On Android the note screen moved a little when the keyboard opened. Android makes the app shorter **by itself** (`adjustResize`), so we don’t need our own room there. Tested on my iPhone.' },
      file: 'NoteScreen.jsx',
      lang: 'jsx',
      diff: `
  export default function NoteScreen({ note, setNote }) {
    const headerHeight = useHeaderHeight();
    return (
      <KeyboardAvoidingView
        style={{ flex: 1 }}
-       behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
+       behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={headerHeight}
      >
-       <ScrollView>
+       <ScrollView keyboardShouldPersistTaps="handled">
          <Tags />
        </ScrollView>
        <TextInput value={note} onChangeText={setNote} multiline />
      </KeyboardAvoidingView>
    );
  }`,
      bug: {
        line: "'padding' : undefined}",
        why: 'Without a `behavior` the view does nothing. And an Android app that draws edge to edge is not made shorter by the system any more.',
        miss: 'That line is fine. Ask: who makes the room on an iPhone, and who on Android?',
        missAt: {
          'keyboardShouldPersistTaps': 'That is a good change. Now one tap on a tag works while the keyboard is open.',
          'keyboardVerticalOffset': 'That is right. There is a header above this view, so it must know the height.',
          'multiline': 'Many lines are fine for a note. Enter starts a new line.',
        },
      },
      questions: [
        {
          ask: 'What do people see after this update?',
          right: 1,
          options: [
            ['On iPhones the field is behind the keyboard', 'On iPhones nothing changed. It is still `padding`.'],
            ['On Android the field is behind the keyboard', 'The view makes no room, and the system doesn’t either. The author only tested on an iPhone.'],
            ['The app crashes on Android', '`undefined` is allowed. It quietly means “do nothing”.'],
          ],
        },
        {
          ask: 'What would you ask for?',
          right: 0,
          options: [
            ['Set a `behavior` on both systems, and test on a new Android phone', 'The React Native docs recommend a `behavior` on both. If it still jumps, find out why, on a real Android phone.'],
            ['Remove `KeyboardAvoidingView`, and add 300 of padding at the bottom', 'Keyboards have different heights. And the empty space would stay when the keyboard is closed.'],
            ['Turn edge to edge off', 'Apps built for Android 16 or newer can’t turn it off any more.'],
          ],
        },
      ],
      takeaway: 'when you see `behavior={... : undefined}`, ask: **who makes the room on Android?** Old answers on the internet say “the system does”. That is no longer true.',
    },
  ],
  recap: {
    points: [
      'The keyboard lies on top of your app. The app must make the room.',
      '`KeyboardAvoidingView` does nothing without a `behavior`. Set one on iPhone **and** Android.',
      'Is there a header above it? Pass its height as `keyboardVerticalOffset`.',
      '`keyboardShouldPersistTaps="handled"`: buttons in a `ScrollView` work on the first tap.',
      '`submitBehavior="submit"` keeps the keyboard open after Enter. `Keyboard.dismiss()` closes it.',
    ],
    explain: {
      ask: 'A tester says: “I have to tap Save twice”. It only happens right after typing. What do you say?',
      answer:
        'The Save button is inside a ScrollView, and the keyboard is open. By default a ScrollView uses the first tap only to close the keyboard. The button never hears about it. The second tap works, because the keyboard is gone. The fix is keyboardShouldPersistTaps="handled" on the ScrollView. Then a button gets the tap right away, and a tap next to a button still closes the keyboard.',
    },
    sources: [
      { title: 'React Native docs: KeyboardAvoidingView', url: 'https://reactnative.dev/docs/keyboardavoidingview' },
      { title: 'React Native docs: ScrollView, keyboardShouldPersistTaps', url: 'https://reactnative.dev/docs/scrollview' },
      { title: 'React Native docs: TextInput, submitBehavior', url: 'https://reactnative.dev/docs/textinput' },
      { title: 'React Native docs: Keyboard', url: 'https://reactnative.dev/docs/keyboard' },
      { title: 'Android docs: Edge to edge', url: 'https://developer.android.com/develop/ui/views/layout/edge-to-edge' },
    ],
    versions: 'Checked with React Native 0.89. `blurOnSubmit` was removed in 0.89, and `true` or `false` for `keyboardShouldPersistTaps` in 0.87. `KeyboardAvoidingView` works with edge to edge on Android 15 and newer since 0.86.',
  },
};
