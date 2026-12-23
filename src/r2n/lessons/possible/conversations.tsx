import { LoaderCircle } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Badge, Btn, Phone, Rich, Row, Side, Sides, StateMap, useTimeouts } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- a chat notification, drawn the same way in every step ---------- */

type Field = { text: string; busy?: boolean } | null;
function ChatNote({ letter, name, where, lines, field }: { letter: string; name: string; where: string; lines: ReactNode[]; field?: Field }) {
  return (
    <div className="grid gap-2 rounded-2xl border bg-card p-2.5">
      <div className="flex min-w-0 gap-2.5">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-(--pic-violet) font-semibold text-(--pic-on)">
          {letter}
        </span>
        <div className="grid min-w-0 gap-0.5">
          <div className="truncate text-xs text-soft">
            <span className="font-semibold text-foreground">{name}</span> · {where}
          </div>
          {lines.map((line, i) => (
            <div key={i} className="text-[13px] leading-snug">
              {line}
            </div>
          ))}
        </div>
      </div>
      {field && (
        <div className="flex items-center justify-between gap-2 rounded-full bg-muted py-1.5 pr-2 pl-3 text-[13px]">
          <span className="truncate">{field.text}</span>
          {field.busy && <LoaderCircle role="img" aria-label="Still sending" className="size-4 shrink-0 animate-spin text-warn" />}
        </div>
      )}
    </div>
  );
}

/* ---------- 1. watch ---------- */

type Version = 1 | 2;
const STAGES = ['phone', 'js', 'server', 'again'];

function Watch({ done }: WatchProps) {
  const [version, setVersion] = useState<Version | null>(null);
  const [stage, setStage] = useState(-1);
  const [seen, setSeen] = useState<Version[]>([]);
  const { after, clear } = useTimeouts();
  const last = version === 1 ? 2 : 3;
  const busy = version !== null && stage < last;

  const send = (next: Version) => {
    clear();
    setVersion(next);
    setStage(0);
    const end = next === 1 ? 2 : 3;
    for (let i = 1; i <= end; i += 1) after(i * 650, () => setStage(i));
    after(end * 650 + 30, () => {
      const all = [...new Set([...seen, next])];
      setSeen(all);
      if (all.length === 2) done();
    });
  };
  const updated = stage === 3;
  const stuck = version === 1 && stage === 2;
  const said =
    version === null
      ? 'Noor asks something in the hiking group. Mia is on another screen. She answers right there.'
      : stuck
        ? 'Noor **has** the answer. But on Mia’s phone it still turns, and it will not stop. She thinks it failed, and sends it again.'
        : updated
          ? 'The spinner is gone, and Mia sees her own words. She never opened the app.'
          : 'Mia pressed Send. Android shows a spinner by itself.';

  return (
    <Sides>
      <Side label="Mia’s phone">
        <Phone os="android" label="Mia’s phone" height={236}>
          <div className="-m-3 grid flex-1 content-start gap-2 bg-muted p-3">
            <ChatNote
              letter="N"
              name="Noor"
              where="Hiking group"
              lines={['Train at 9 tomorrow?', ...(updated ? [<><strong key="you">You:</strong> Yes, see you there</>] : [])]}
              field={updated ? { text: 'Reply' } : { text: version === null ? 'Reply' : 'Yes, see you there', busy: stage >= 0 }}
            />
            {(stuck || updated) && (
              <div className="text-center">
                <Badge tone={stuck ? 'bad' : 'good'}>{stuck ? 'Still turning…' : 'Sent'}</Badge>
              </div>
            )}
          </div>
        </Phone>
        <Row className="justify-center">
          {([1, 2] as const).map((v) => (
            <Btn key={v} size="sm" disabled={busy} variant={!seen.includes(v) && (v === 1 || seen.includes(1)) ? 'primary' : 'outline'} onClick={() => send(v)}>
              Answer in version {v}
            </Btn>
          ))}
        </Row>
      </Side>
      <Side label="Behind the glass">
        <StateMap
          label="The way of the answer"
          current={STAGES[stage] ?? ''}
          seen={STAGES.slice(0, Math.max(0, stage))}
          states={[
            { id: 'phone', title: 'Android takes the text', sub: 'No screen of the app is open' },
            { id: 'js', title: 'Your JS starts', sub: 'Without a screen' },
            { id: 'server', title: 'The server gets the answer', sub: 'Noor can read it', tone: stuck ? 'warn' : 'info' },
            { id: 'again', title: 'JS shows the notification again', sub: version === 1 ? 'Version 1 forgot this' : 'With Mia’s answer in it', tone: 'good' },
          ]}
        />
        <p aria-live="polite" className="min-h-18 text-[15px] leading-relaxed">
          <Rich>{said}</Rich>
        </p>
      </Side>
    </Sides>
  );
}

/* ---------- 4. fill: a stand-in for the library ---------- */

const styles = `{ BIGPICTURE: 0, BIGTEXT: 1, INBOX: 2, MESSAGING: 3 }`;
const fillSupport = `
const shade = {
  notes: new Map(),
  categories: [],
  watchers: new Set(),
  tell() { shade.watchers.forEach((fn) => fn()); },
};
defineModule('react-native-notify-kit', {
  AndroidStyle: ${styles},
  default: {
    async setNotificationCategories(list) { shade.categories = list; },
    async displayNotification(note) {
      const id = note.id == null ? 'new-' + shade.notes.size : String(note.id);
      shade.notes.set(id, note);
      shade.tell();
      return id;
    },
  },
});
const first = () => [...shade.notes.values()][0];`;

/* ---------- 5. write: a phone, a server and the library ---------- */

const support = `
const api = {
  online: true,
  loseAnswer: false,
  messages: [],
  tickets: new Set(),
  // The server keeps only one message for each ticket.
  send(groupId, text, ticket) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (!api.online) { reject(new Error('No internet')); return; }
        if (ticket === undefined || !api.tickets.has(ticket)) {
          api.tickets.add(ticket);
          api.messages.push({ groupId, text, ticket });
        }
        if (api.loseAnswer) { reject(new Error('Connection lost')); return; }
        resolve();
      }, 400);
    });
  },
};
const fresh = () => ({
  id: 'choir-7',
  title: 'Ines, choir',
  body: 'Are you coming on Friday?',
  data: { groupId: '7', ticket: 'ticket-51' },
  android: {
    channelId: 'choir',
    actions: [{ title: 'Reply', pressAction: { id: 'reply' }, input: true }],
  },
});
const shade = {
  handler: null,
  notes: new Map([['choir-7', fresh()]]),
  spinning: false,
  run: 'idle',
  watchers: new Set(),
  tell() { shade.watchers.forEach((fn) => fn()); },
  fire(type, pressAction, input) {
    if (typeof shade.handler !== 'function') { shade.run = 'failed: nobody listens'; shade.tell(); return; }
    shade.run = 'running';
    const notification = shade.notes.get('choir-7');
    Promise.resolve()
      .then(() => shade.handler({ type, detail: { notification, pressAction, input } }))
      .then(() => { shade.run = 'finished'; }, (error) => { shade.run = 'failed: ' + (error && error.message); })
      .then(shade.tell);
  },
  reply(text) { shade.spinning = true; shade.tell(); shade.fire(2, { id: 'reply' }, text); },
};
defineModule('react-native-notify-kit', {
  EventType: { DISMISSED: 0, PRESS: 1, ACTION_PRESS: 2, DELIVERED: 3 },
  default: {
    onBackgroundEvent(fn) { shade.handler = fn; },
    onForegroundEvent() { return () => {}; },
    async displayNotification(note) {
      const id = note.id == null ? 'new-' + shade.notes.size : String(note.id);
      shade.notes.set(id, note);
      if (id === 'choir-7') shade.spinning = false;
      shade.tell();
      return id;
    },
    async cancelNotification(id) {
      shade.notes.delete(id);
      if (id === 'choir-7') shade.spinning = false;
      shade.tell();
    },
  },
});
const card = () => shade.notes.get('choir-7');`;

type Note = { body?: string; data?: { ticket?: string }; android?: { channelId?: string; actions?: { pressAction?: { id?: string } }[] } } | undefined;
const canReply = (note: Note) => !!note?.android?.actions?.some((action) => action.pressAction?.id === 'reply');

export const lesson: Lesson = {
  id: 'conversations',
  goal: 'let people answer a message without opening your app, and make sure the answer is never lost or sent twice.',
  words: [
    ['Messaging style', 'Android’s ready look for chats: a face, a name, and the last messages.'],
    ['Action', 'A button on a notification, like **Reply** or **Mark as read**.'],
    ['Pending state', 'The time after someone presses Send. Android shows a spinner until your code shows the notification again.'],
    ['Ticket', 'A name for one answer. If the same ticket comes twice, the server keeps only the first. Engineers say “idempotency key”.'],
    ['Conversation shortcut', 'A small entry that tells Android: “this chat with this person exists”. It opens the door to the Conversations section.'],
    ['Communication notification', 'Apple’s name for a notification that shows the face of the person who wrote.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The spinner that never stops',
      intro:
        'Android and iPhone both let people type an answer right in the notification. A hiking app built it two times. Press **Answer in version 1**, wait, and then try **version 2**. Your app stays closed all the time.',
      View: Watch,
      takeaway:
        'Sending the answer is only half of the job. On Android the spinner turns until your code **shows the same notification again**. And your code does all this without any screen.',
      simulated: 'This is a model and much slower than a phone. The rule is the real one: Android’s docs say you must update the notification after a reply.',
    },
    codeStep({
      title: 'Here is the working code',
      intro:
        'This uses `react-native-notify-kit`, the maintained follow-up of Notifee. Mia answers her neighbours, and the app is closed. `api`, `drawChat` and `drawNotSent` are our own helpers. Choose what the internet does.',
      file: 'index.js',
      lang: 'js',
      code: `
// at the top level, outside every component
notifee.onBackgroundEvent(async ({ type, detail }) => {
  const { notification, pressAction, input } = detail;
  if (type !== EventType.ACTION_PRESS) return;
  if (pressAction.id !== 'reply') return;

  const { chatId, ticket } = notification.data;
  try {
    await api.send(chatId, input, ticket);
    await drawChat(chatId, { mine: input });
  } catch {
    await drawNotSent(notification, input);
  }
});`,
      controls: { net: choice('The internet', ['works', 'is gone', 'breaks after sending']) },
      frames: ({ net }) => {
        const start = [
          { at: 'at the top level', say: 'Mia pressed Send. The app is closed, so Android starts our JS **without a screen**. It runs `index.js` from the top. A handler inside a component would not exist now.', vars: { spinner: 'on', 'the server has': '0 messages' } },
          { at: 'const { notification', say: '`detail` tells us everything: which notification it was, which button, and in `input` the words Mia typed.', vars: { spinner: 'on', input: 'I have a ladder', 'the server has': '0 messages' } },
          { at: 'EventType.ACTION_PRESS', say: 'Swiping a notification away is an event too. We want only the presses on buttons.', vars: { spinner: 'on', input: 'I have a ladder', 'the server has': '0 messages' } },
          { at: "pressAction.id !== 'reply'", say: 'Which button? “Mark as read” would come here as well, with another id.', vars: { spinner: 'on', input: 'I have a ladder', 'the server has': '0 messages' } },
          { at: 'const { chatId, ticket }', say: 'When we showed the notification, we put two values in its `data`: the chat, and a **ticket**. They come back now. There is no other memory: no screen and no state.', vars: { spinner: 'on', ticket: 'T-51', 'the server has': '0 messages' } },
        ];
        if (net === 'works') {
          return [
            ...start,
            { at: 'await api.send', say: 'We send the answer, with its ticket. `await` matters: when this function ends, Android may put JS to sleep.', vars: { spinner: 'on', ticket: 'T-51', 'the server has': '1 message' } },
            { at: 'await drawChat', say: 'We show the notification again with the **same id**. The spinner stops, and Mia sees her words. `drawChat` also puts a **new ticket** in it, so she can write a second answer.', vars: { spinner: 'off', ticket: 'T-52', 'the server has': '1 message' } },
          ];
        }
        const kept = net === 'is gone' ? '0 messages' : '1 message';
        return [
          ...start,
          net === 'is gone'
            ? { at: 'await api.send', say: 'There is no internet, so `send` throws an error. JS jumps to `catch`.', vars: { spinner: 'on', ticket: 'T-51', 'the server has': kept } }
            : { at: 'await api.send', say: 'The server **gets** the answer. Then the connection breaks, before it can say “OK”. For our code this looks like a failure, so it jumps to `catch`.', vars: { spinner: 'on', ticket: 'T-51', 'the server has': kept } },
          { at: 'await drawNotSent', say: 'We show the notification again here too. It says “Not sent” with Mia’s words, so nothing is lost. The **old ticket** stays in it.', vars: { spinner: 'off', ticket: 'T-51', 'the server has': kept } },
          {
            at: 'await api.send',
            say: net === 'is gone' ? 'Later Mia sends it again. The server has never seen ticket T-51, so it keeps the message.' : 'Mia sends it again, with the same ticket. The server says: “T-51? I have that one already.” It keeps **one** message, not two.',
            vars: { spinner: 'on', ticket: 'T-51', 'the server has': '1 message' },
          },
          { at: 'await drawChat', say: 'Now all is well. Look back: **every way** through this function ends by showing the notification again.', vars: { spinner: 'off', ticket: 'T-52', 'the server has': '1 message' } },
        ];
      },
      View: ({ frame, isLast }) => {
        const spin = frame.vars?.spinner === 'on';
        const failed = !spin && !isLast;
        return (
          <Phone os="android" label="Mia’s phone" height={196}>
            <div className="-m-3 flex-1 bg-muted p-3">
              <ChatNote
                letter="T"
                name="Tom"
                where="Neighbours"
                lines={['Has anybody a ladder?', ...(spin ? [] : [<span key="mine" className={failed ? 'text-bad' : undefined}>{failed ? 'Not sent: I have a ladder' : 'You: I have a ladder'}</span>])]}
                field={{ text: spin ? 'I have a ladder' : 'Reply', busy: spin }}
              />
            </div>
          </Phone>
        );
      },
      more: {
        title: 'What does the library do in Kotlin?',
        body: 'A **RemoteInput** is the text field. The **PendingIntent** is the note “when they press Send, wake up this part of my app”. Android writes the typed words **into** that note. So this one must be **mutable**, which means: it may be changed. For almost everything else, use `FLAG_IMMUTABLE`. The number must be different for each chat, or an answer can land in the wrong chat.',
        lang: 'kotlin',
        code: `val field = RemoteInput.Builder("answer")
  .setLabel("Reply")
  .build()

val send = PendingIntent.getBroadcast(
  context,
  chat.number, // another number for each chat
  Intent(context, ReplyReceiver::class.java)
    .putExtra("chatId", chat.id),
  FLAG_UPDATE_CURRENT or FLAG_MUTABLE)

val reply = NotificationCompat.Action
  .Builder(R.drawable.ic_reply, "Reply", send)
  .addRemoteInput(field)
  .build()`,
      },
      simulated: 'The lines run in the real order. The server and the internet are pretend.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'The same neighbour app, a week later.',
      questions: [
        {
          ask: 'The login screen puts the user in a variable: `let me = null`. The reply handler sends `me.name` along. The app was closed, and Mia answers from the notification. What happens?',
          right: 1,
          options: [
            ['It works, because Mia is logged in', 'The server may know her. But this JS started a moment ago, and `me` is `null` again.'],
            ['An error: `me` is still `null`', 'No screen was drawn, so nobody filled `me`. Read such things from storage, or from the `data` of the notification.'],
            ['Android opens the login screen first', 'No screen opens. That is the whole point of answering from the notification.'],
          ],
        },
        {
          ask: 'An agent changed one thing: each time someone presses Send, the code makes a new ticket with `Date.now()`. The answer reaches the server, but the “OK” gets lost. Mia presses Send again. What does Tom see?',
          right: 2,
          options: [
            ['One message, because the text is the same', 'The server can’t go by the text. People do write “Yes” two times and mean it.'],
            ['Nothing, because both tries failed', 'The first try reached the server. Only the way back was broken.'],
            ['The same message two times', 'Two tickets mean two messages. The ticket must be made **before** the first try, and stay the same.'],
          ],
        },
        {
          ask: 'The message has a face and the messaging style. But on Android 17 it isn’t in the **Conversations** section at the top of the shade. What is missing?',
          right: 0,
          options: [
            ['A long-lived shortcut for this chat', 'Since Android 11, the notification must point to a shortcut that describes the chat. `react-native-notify-kit` 10.11 has no setting for it, so an agent adds some Kotlin.'],
            ['A channel with high importance', 'That decides about sound and pop-ups, not about this section.'],
            ['A permission from the user', 'There is no such question. But people can move a chat out of the section again.'],
          ],
        },
        {
          ask: 'On iPhone, a normal push shows your app’s icon, not Tom’s face. The link to his photo is in the push. What do you need?',
          right: 1,
          options: [
            ['An extra line in the JS handler', 'iOS draws the banner before your JS could change it.'],
            ['A small extra program that runs before the banner shows', 'It is a **notification service extension**. It tells iOS who wrote and gives it the photo. The app also needs the capability “Communication Notifications”, and the push must say `mutable-content: 1`, or this program never runs. Works from iOS 15.'],
            ['Nothing. iOS finds the photo by itself', 'iOS doesn’t guess what your values mean.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro:
        'Before anyone can answer, you must show the message well. A book club app does it here. Each **chat** has one notification, with a face and a **Reply** button that opens a text field. For iPhone, the buttons are registered once, under a name. Fill the gaps and press the buttons in the phone.',
      file: 'showMessage.js',
      lang: 'js',
      code: `
import notifee, { AndroidStyle } from 'react-native-notify-kit';

// iPhone: one time, when the app starts
notifee.setNotificationCategories([
  {
    id: 'message',
    actions: [{ id: 'reply', title: 'Reply', input: true }],
  },
]);

export async function showMessage(message) {
  const { chatId, name, face, text, ticket } = message;
  await notifee.displayNotification({
    id: [[id]],
    title: name,
    body: text,
    data: { chatId, ticket },
    ios: { categoryId: [[category]] },
    android: {
      channelId: 'messages',
      style: {
        type: AndroidStyle.[[style]],
        person: { name: 'You' },
        messages: [{
          text,
          timestamp: Date.now(),
          person: { name, icon: face },
        }],
      },
      actions: [
        {
          title: 'Reply',
          pressAction: { id: 'reply' },
          [[field]]: true,
        },
        { title: 'Mark as read', pressAction: { id: 'read' } },
      ],
    },
  });
}`,
      gaps: {
        id: {
          answer: 'chatId',
          hint: 'Two messages from the same chat should share **one** card. Which value is the same for both?',
          say: (v) => (v === 'ticket' || v === 'text' ? 'That is new for every message. Ten messages would make ten cards.' : v === 'name' ? 'The same person can be in two chats. Which value belongs to one chat only?' : undefined),
        },
        category: {
          answer: "'message'",
          hint: 'It must be the same name as the `id` in the list at the top, with quotes.',
          say: (v) => (v === 'message' ? 'Nearly. It is a text, so it needs quotes.' : /reply/.test(v) ? 'That is the id of the button. We need the id of the whole group, one line higher.' : undefined),
        },
        style: {
          answer: 'MESSAGING',
          hint: 'The style for chats, in capital letters. It comes from the word “message”.',
          say: (v) => (v === 'BIGTEXT' || v === 'INBOX' ? 'That style shows only lines of text, without a face.' : /^messaging$/i.test(v) ? 'Right word. This one is written in capital letters.' : undefined),
        },
        field: {
          answer: 'input',
          hint: 'The iPhone button at the top has the same setting. What is it called there?',
          say: (v) => (/^(reply|text|textInput)$/.test(v) ? 'The library uses another word. Look at the button for iPhone at the top.' : undefined),
        },
      },
      wrong: { id: 'ticket', category: "'message'", style: 'MESSAGING', field: 'input' },
      run: {
        env: 'rn',
        support: fillSupport,
        preview: `
import * as RN from 'react-native';
const TALK = {
  Lea: ['Who has chapter 4?', 'I am at page 90', 'What an ending!'],
  Omar: ['Can we meet on Monday?', 'I bring cake', 'Bus or bike?'],
};
let count = 0;
const say = (who) => {
  count += 1;
  Promise.resolve(showMessage({ chatId: 'chat-' + who, name: who, face: who[0], text: TALK[who][count % 3], ticket: 'T-' + count })).catch(() => {});
};
const Press = ({ label, onPress, dark }) => (
  <RN.Pressable onPress={onPress} style={{ flex: 1, backgroundColor: dark ? '#1c2440' : '#e8eefc', borderRadius: 12, padding: 12 }}>
    <RN.Text style={{ textAlign: 'center', color: dark ? '#fff' : '#1d3f8f' }}>{label}</RN.Text>
  </RN.Pressable>
);
function Card({ note }) {
  const chat = note.android.style.type === 3;
  const who = note.android.style.messages[0].person;
  const [open, setOpen] = React.useState(false);
  return (
    <RN.View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 12, gap: 8 }}>
      <RN.View style={{ flexDirection: 'row', gap: 10 }}>
        {chat ? (
          <RN.View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#7c4ddb', alignItems: 'center', justifyContent: 'center' }}>
            <RN.Text style={{ color: '#fff', fontWeight: '600' }}>{who.icon}</RN.Text>
          </RN.View>
        ) : null}
        <RN.View style={{ flex: 1 }}>
          <RN.Text style={{ fontWeight: '600', color: '#1c2440' }}>{note.title}</RN.Text>
          <RN.Text style={{ color: '#1c2440' }}>{note.body}</RN.Text>
        </RN.View>
      </RN.View>
      {open ? <RN.TextInput accessibilityLabel="Your answer" placeholder="Type an answer" style={{ backgroundColor: '#eef1f8', borderRadius: 16, padding: 8 }} /> : null}
      <RN.View style={{ flexDirection: 'row', gap: 18 }}>
        {note.android.actions.map((action) => (
          <RN.Pressable key={action.title} onPress={() => setOpen(action.input === true && !open)}>
            <RN.Text style={{ color: '#1d4ed8', fontWeight: '500' }}>{action.title}</RN.Text>
          </RN.Pressable>
        ))}
      </RN.View>
    </RN.View>
  );
}
function Preview() {
  const [, draw] = React.useState(0);
  React.useEffect(() => {
    const again = () => draw((n) => n + 1);
    shade.watchers.add(again);
    return () => { shade.watchers.delete(again); };
  }, []);
  return (
    <RN.View style={{ flex: 1, paddingTop: 50, paddingHorizontal: 12, backgroundColor: '#dfe5f2' }}>
      <RN.ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 8 }}>
        {shade.notes.size === 0 ? <RN.Text style={{ color: '#4a5570', textAlign: 'center' }}>No notifications yet</RN.Text> : null}
        {[...shade.notes].reverse().map(([id, note]) => <Card key={id} note={note} />)}
      </RN.ScrollView>
      <RN.View style={{ flexDirection: 'row', gap: 8, paddingTop: 8, paddingBottom: 28 }}>
        <Press label="Lea writes" dark onPress={() => say('Lea')} />
        <Press label="Omar writes" onPress={() => say('Omar')} />
      </RN.View>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'One card for each chat',
            run: async (t) => {
              await t.call('showMessage', { chatId: 'a', name: 'Lea', face: 'L', text: 'Hi', ticket: 'T-1' });
              await t.call('showMessage', { chatId: 'a', name: 'Lea', face: 'L', text: 'Anybody?', ticket: 'T-2' });
              const one = Number(await t.eval('shade.notes.size'));
              t.expect(one === 1, `Lea wrote two times in one chat, and there are ${one} cards now. It should be one card that changes.`);
              await t.call('showMessage', { chatId: 'b', name: 'Lea', face: 'L', text: 'Hello', ticket: 'T-3' });
              const two = Number(await t.eval('shade.notes.size'));
              t.expect(two === 2, `Lea wrote in a second chat, but there is only ${two} card. Two chats must not share a card.`);
            },
          },
          {
            name: 'It looks like a chat, with a face',
            run: async (t) => {
              await t.call('showMessage', { chatId: 'a', name: 'Lea', face: 'L', text: 'Hi', ticket: 'T-1' });
              t.expect((await t.eval('first().android.style.type')) === 3, 'Android doesn’t know that this is a chat, so there is no face. Use the style for messages.');
            },
          },
          {
            name: 'Reply opens a text field',
            run: async (t) => {
              await t.call('showMessage', { chatId: 'a', name: 'Lea', face: 'L', text: 'Hi', ticket: 'T-1' });
              t.expect(await t.eval('first().android.actions[0].input === true'), 'On Android, Reply is a normal button now. Nobody can type. Which setting asks for a text field?');
            },
          },
          {
            name: 'The iPhone finds its buttons',
            run: async (t) => {
              await t.call('showMessage', { chatId: 'a', name: 'Lea', face: 'L', text: 'Hi', ticket: 'T-1' });
              const found = await t.eval('shade.categories.some((group) => group.id === first().ios.categoryId)');
              t.expect(found, 'The iPhone looks for a group with this name and finds none. So the notification has no Reply button.');
            },
          },
        ],
      },
      passed: 'Right. One card for each chat, a face, and a text field. The `ticket` travels in `data` and waits there for the answer.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task:
        'Ines from the choir asks: “Are you coming on Friday?” Write the handler with `notifee.onBackgroundEvent`. When someone uses the button `reply`, call `api.send(groupId, text, ticket)`. `groupId` and `ticket` are in the `data` of the notification. **It worked?** Show the same notification (same `id`) with the body `You: ` plus the text. One answer is enough, so give it `android: { channelId: "choir" }`, without buttons. **It failed?** Show the same notification with the body `Not sent: ` plus the text, and keep its buttons and `data`, so people can try again. Do nothing for other events and other buttons.',
      file: 'index.js',
      starter: `import notifee, { EventType } from 'react-native-notify-kit';

// Given to you:
// api.send(groupId, text, ticket)
//   a promise. It throws when it fails.
//   One ticket = one message on the server.

notifee.onBackgroundEvent(async ({ type, detail }) => {
  const { notification, pressAction, input } = detail;

  // 1. only the reply button

  // 2. send it, then show the notification again

  // 3. show it again when sending failed, too
});
`,
      answer: `import notifee, { EventType } from 'react-native-notify-kit';

notifee.onBackgroundEvent(async ({ type, detail }) => {
  const { notification, pressAction, input } = detail;
  if (type !== EventType.ACTION_PRESS) return;
  if (pressAction.id !== 'reply') return;

  const { groupId, ticket } = notification.data;
  try {
    await api.send(groupId, input, ticket);
    await notifee.displayNotification({
      ...notification,
      body: \`You: \${input}\`,
      android: { channelId: 'choir' },
    });
  } catch {
    await notifee.displayNotification({
      ...notification,
      body: \`Not sent: \${input}\`,
    });
  }
});
`,
      alts: [
        `import * as kit from 'react-native-notify-kit';
const notifee = kit.default;

function onEvent(event) {
  const note = event.detail.notification;
  const button = event.detail.pressAction;
  if (event.type === kit.EventType.ACTION_PRESS && button && button.id === 'reply') {
    const words = event.detail.input;
    return api.send(note.data.groupId, words, note.data.ticket).then(
      () => notifee.displayNotification({ id: note.id, title: note.title, body: 'You: ' + words, data: note.data, android: { channelId: 'choir' } }),
      () => notifee.displayNotification(Object.assign({}, note, { body: 'Not sent: ' + words })),
    );
  }
  return Promise.resolve();
}
notifee.onBackgroundEvent(onEvent);`,
        `import notifee, { EventType } from 'react-native-notify-kit';
notifee.onBackgroundEvent(async ({ type, detail: { notification: n, pressAction, input } }) => {
  switch (type) {
    case EventType.ACTION_PRESS: {
      if (pressAction?.id !== 'reply') break;
      let ok = true;
      try { await api.send(n.data.groupId, input, n.data.ticket); } catch (error) { ok = false; }
      const android = ok ? { channelId: 'choir', actions: [] } : n.android;
      await notifee.displayNotification({ ...n, android, body: (ok ? 'You: ' : 'Not sent: ') + input });
      break;
    }
  }
});`,
      ],
      wrong: [
        `import notifee, { EventType } from 'react-native-notify-kit';
notifee.onBackgroundEvent(async ({ type, detail }) => {
  const { notification, pressAction, input } = detail;
  if (type !== EventType.ACTION_PRESS || pressAction.id !== 'reply') return;
  await api.send(notification.data.groupId, input, notification.data.ticket);
  await notifee.displayNotification({ ...notification, body: \`You: \${input}\`, android: { channelId: 'choir' } });
});`,
        `import notifee, { EventType } from 'react-native-notify-kit';
notifee.onBackgroundEvent(async ({ type, detail }) => {
  const { notification, pressAction, input } = detail;
  if (type !== EventType.ACTION_PRESS || pressAction.id !== 'reply') return;
  const ticket = String(Date.now());
  try {
    await api.send(notification.data.groupId, input, ticket);
    await notifee.displayNotification({ ...notification, body: \`You: \${input}\`, android: { channelId: 'choir' } });
  } catch {
    await notifee.displayNotification({ ...notification, body: \`Not sent: \${input}\` });
  }
});`,
        `import notifee, { EventType } from 'react-native-notify-kit';
notifee.onBackgroundEvent(async ({ type, detail }) => {
  const { notification, pressAction, input } = detail;
  if (type !== EventType.ACTION_PRESS || pressAction.id !== 'reply') return;
  const { groupId, ticket } = notification.data;
  api.send(groupId, input, ticket)
    .then(() => notifee.displayNotification({ ...notification, body: \`You: \${input}\`, android: { channelId: 'choir' } }))
    .catch(() => notifee.displayNotification({ ...notification, body: \`Not sent: \${input}\` }));
});`,
        `import notifee from 'react-native-notify-kit';
notifee.onBackgroundEvent(async ({ detail }) => {
  const { notification, input } = detail;
  try {
    await api.send(notification.data.groupId, input, notification.data.ticket);
    await notifee.displayNotification({ ...notification, body: \`You: \${input}\`, android: { channelId: 'choir' } });
  } catch {
    await notifee.displayNotification({ ...notification, body: \`Not sent: \${input}\` });
  }
});`,
      ],
      hints: [
        'Two early exits: `if (type !== EventType.ACTION_PRESS) return;` and `if (pressAction.id !== \'reply\') return;`',
        'The values: `const { groupId, ticket } = notification.data;` Then, inside `try`: `await api.send(groupId, input, ticket);`',
        'Showing it again: `await notifee.displayNotification({ ...notification, body: \'You: \' + input, android: { channelId: \'choir\' } });` The three dots copy everything else, also the `id`.',
        'In `catch`, show it again too: `{ ...notification, body: \'Not sent: \' + input }`. The buttons and the ticket stay, because you copied them.',
      ],
      run: {
        env: 'rn',
        support,
        preview: `
import * as RN from 'react-native';
const Small = ({ label, onPress }) => (
  <RN.Pressable onPress={onPress} style={{ flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 11 }}>
    <RN.Text style={{ textAlign: 'center', color: '#1d3f8f', fontSize: 13 }}>{label}</RN.Text>
  </RN.Pressable>
);
function Preview() {
  const [, draw] = React.useState(0);
  const [words, setWords] = React.useState('Count me in');
  const again = () => draw((n) => n + 1);
  React.useEffect(() => {
    shade.watchers.add(again);
    return () => { shade.watchers.delete(again); };
  }, []);
  const note = card();
  const buttons = (note && note.android && note.android.actions) || [];
  return (
    <RN.View style={{ flex: 1, paddingTop: 50, paddingHorizontal: 12, gap: 10, backgroundColor: '#dfe5f2' }}>
      <RN.Text style={{ color: '#4a5570', fontSize: 13 }}>The app is closed</RN.Text>
      {note ? (
        <RN.View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 12, gap: 10 }}>
          <RN.View style={{ flexDirection: 'row', gap: 10 }}>
            <RN.View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#1f9d5b', alignItems: 'center', justifyContent: 'center' }}>
              <RN.Text style={{ color: '#fff', fontWeight: '600' }}>I</RN.Text>
            </RN.View>
            <RN.View style={{ flex: 1 }}>
              <RN.Text style={{ fontWeight: '600', color: '#1c2440' }}>{note.title}</RN.Text>
              <RN.Text style={{ color: '#1c2440' }}>{note.body}</RN.Text>
            </RN.View>
          </RN.View>
          {buttons.length ? (
            <RN.View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <RN.TextInput accessibilityLabel="Your answer" value={words} onChangeText={setWords} style={{ flex: 1, minWidth: 0, backgroundColor: '#eef1f8', borderRadius: 16, padding: 9, color: '#1c2440' }} />
              {shade.spinning ? (
                <RN.ActivityIndicator color="#8a5300" />
              ) : (
                <RN.Pressable onPress={() => shade.reply(words)}><RN.Text style={{ color: '#1d4ed8', fontWeight: '600' }}>Send</RN.Text></RN.Pressable>
              )}
            </RN.View>
          ) : null}
        </RN.View>
      ) : (
        <RN.Text style={{ color: '#4a5570' }}>The notification is gone</RN.Text>
      )}
      <RN.Text style={{ color: '#4a5570', fontSize: 13 }}>
        Ines gets: {api.messages.length ? api.messages.map((m) => String(m.text)).join(', ') : 'nothing yet'}
      </RN.Text>
      <RN.View style={{ flex: 1 }} />
      <RN.View style={{ flexDirection: 'row', gap: 8, paddingBottom: 28 }}>
        <Small label={api.online ? 'Internet is on' : 'Internet is off'} onPress={() => { api.online = !api.online; again(); }} />
        <Small
          label="Start again"
          onPress={() => { api.messages = []; api.tickets.clear(); api.online = true; shade.spinning = false; shade.notes = new Map([['choir-7', fresh()]]); again(); }}
        />
      </RN.View>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'The answer reaches the choir',
            run: async (t) => {
              await t.eval("shade.reply('Count me in')");
              await t.advance(500);
              const run = String(await t.eval('shade.run'));
              t.expect(run !== 'failed: nobody listens', 'Nobody listens for the answer yet. Call `notifee.onBackgroundEvent(…)` at the top level.');
              t.expect(!run.startsWith('failed'), `Your handler stopped with an error: ${run.replace('failed: ', '')}.`);
              const sent = (await t.eval('api.messages')) as { groupId?: string; text?: string; ticket?: string }[];
              const said = String(((await t.eval('card()')) as Note)?.body);
              t.expect(sent.length > 0 || !said.startsWith('Not sent'), 'The internet works, but your code jumped to `catch` before the server got anything. So a line inside `try` has an error. Do `groupId` and `ticket` come from `notification.data`?');
              t.expect(sent.length > 0, 'Someone typed “Count me in”, but the server got nothing. Call `api.send`.');
              t.expect(sent[0].groupId === '7' && sent[0].text === 'Count me in', `The server got the group “${sent[0].groupId}” and the text “${sent[0].text}”. It should be group “7” and “Count me in”.`);
            },
          },
          {
            name: 'The spinner stops, and the same card shows the answer',
            run: async (t) => {
              await t.eval("shade.reply('Count me in')");
              await t.advance(500);
              t.expect(await t.eval('!!card()'), 'The notification is gone. People can’t see if it worked. Show it again, don’t remove it.');
              t.expect(!(await t.eval('shade.spinning')), 'The spinner still turns. Show the notification again, with the same `id`.');
              const note = (await t.eval('card()')) as Note;
              t.expect(note?.body === 'You: Count me in', `The notification says “${note?.body}”. It should say “You: Count me in”.`);
              t.expect(!canReply(note), 'The answer was sent, but the Reply button is still there. Use `android: { channelId: \'choir\' }`.');
              t.expect(note?.android?.channelId === 'choir', 'On Android a notification needs its channel. Keep `channelId: \'choir\'`.');
            },
          },
          {
            name: 'JS stays awake until everything is done',
            run: async (t) => {
              await t.eval("shade.reply('Count me in')");
              await t.advance(100);
              t.expect((await t.eval('shade.run')) !== 'finished', 'Your function ended while the answer was still on its way. Android may put JS to sleep then. Use `await`, or give back the promise.');
            },
          },
          {
            name: 'Without internet it says “Not sent”',
            run: async (t) => {
              await t.eval('void (api.online = false)');
              await t.eval("shade.reply('Count me in')");
              await t.advance(500);
              t.expect(!(await t.eval('shade.spinning')), 'Sending failed, and the spinner turns forever. Catch the error, and show the notification again there too.');
              const note = (await t.eval('card()')) as Note;
              t.expect(note?.body === 'Not sent: Count me in', `Sending failed, but the notification says “${note?.body ?? 'nothing'}”. It should say “Not sent: Count me in”.`);
              t.expect(canReply(note), 'It failed, and the Reply button is gone. Keep `android` as it was, so people can try again.');
              t.expect(note?.data?.ticket === 'ticket-51', 'It failed, and the ticket is no longer in `data`. Without it, a second try can’t work. Copy `data` from the old notification.');
            },
          },
          {
            name: 'A second try doesn’t send it twice',
            run: async (t) => {
              await t.eval('void (api.loseAnswer = true)');
              await t.eval("shade.reply('Count me in')");
              await t.advance(500);
              await t.eval('void (api.loseAnswer = false)');
              await t.advance(1000);
              await t.eval("shade.reply('Count me in')");
              await t.advance(500);
              const count = Number(await t.eval('api.messages.length'));
              t.expect(count === 1, count === 0 ? 'The server got nothing at all.' : `The first try reached the server, but its “OK” got lost. After the second try, Ines has ${count} messages. Send the ticket from \`notification.data\`, and keep it when you show “Not sent”.`);
              const note = (await t.eval('card()')) as Note;
              t.expect(note?.body === 'You: Count me in', `The second try worked, but the notification says “${note?.body}”.`);
            },
          },
          {
            name: 'Other events do nothing',
            run: async (t) => {
              await t.eval('shade.fire(0, undefined, undefined)');
              await t.advance(500);
              t.expect(Number(await t.eval('api.messages.length')) === 0, 'Someone swiped the notification away, and your code sent a message. Look at `type` first.');
              const state = String(await t.eval('shade.run'));
              t.expect(!state.startsWith('failed'), `Someone swiped the notification away, and your handler stopped with an error: ${state.replace('failed: ', '')}. A swipe has no button, so look at \`type\` first.`);
              await t.eval("shade.fire(2, { id: 'read' }, undefined)");
              await t.advance(500);
              t.expect(Number(await t.eval('api.messages.length')) === 0, 'Someone pressed another button, “Mark as read”, and your code sent a message. Look at `pressAction.id`.');
              const note = (await t.eval('card()')) as Note;
              t.expect(note?.body === 'Are you coming on Friday?', `Nobody answered, but the notification changed to “${note?.body ?? 'nothing'}”.`);
            },
          },
        ],
      },
      passed: 'All checks pass. It works with no screen, with bad internet, and with an impatient thumb. When the app is **open**, the event comes to `onForegroundEvent`, so use the same function there too.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Security: lock all PendingIntents',
        body: 'A scanner warned about **mutable** PendingIntents: other apps could change them. I made all of them immutable. The app builds, and the scanner is happy.',
      },
      file: 'ChatIntents.kt',
      lang: 'kotlin',
      diff: `
  class ChatIntents(private val context: Context) {

    // a tap on the notification
    fun open(chat: Chat) = PendingIntent.getActivity(
      context, chat.number,
-     openIntent(chat), FLAG_MUTABLE or FLAG_UPDATE_CURRENT)
+     openIntent(chat), FLAG_IMMUTABLE or FLAG_UPDATE_CURRENT)

    // the text field on the notification
    fun reply(chat: Chat) = PendingIntent.getBroadcast(
      context, chat.number,
-     replyIntent(chat), FLAG_MUTABLE or FLAG_UPDATE_CURRENT)
+     replyIntent(chat), FLAG_IMMUTABLE or FLAG_UPDATE_CURRENT)

    private fun replyIntent(chat: Chat) =
      Intent(context, ReplyReceiver::class.java)
        .putExtra("chatId", chat.id)
  }`,
      bug: {
        line: 'replyIntent(chat), FLAG_IMMUTABLE or FLAG_UPDATE_CURRENT)',
        why: 'Android must write the typed words **into** this one. If it is locked, that isn’t possible.',
        miss: 'That line is fine. Which of the two must Android be able to change?',
        missAt: {
          'openIntent(chat), FLAG_IMMUTABLE or FLAG_UPDATE_CURRENT)': 'This change is good. A tap only opens a chat, and nobody has to add anything to it.',
          'Intent(context, ReplyReceiver::class.java)': 'This line is good, and important: it names exactly one receiver, in your own app.',
          'replyIntent(chat), FLAG_MUTABLE or FLAG_UPDATE_CURRENT)': 'That is the old line, and it is gone. Look at what took its place.',
        },
      },
      questions: [
        {
          ask: 'A new message arrives, with a Reply button. What do people see?',
          right: 1,
          options: [
            ['The message. Only the reply button is grey', 'Android doesn’t repair it like that.'],
            ['No notification at all', 'We looked in the code of Android 15 and 16: `notify` throws the error “Not posted”. If nobody catches it, the app can even crash. The docs say it too: a direct reply needs a mutable one.'],
            ['Everything works, but slower', 'Speed has nothing to do with it. The words have no place to go.'],
          ],
        },
        {
          ask: 'What is the right fix?',
          right: 2,
          options: [
            ['Go back to the old file', 'Then `open` is mutable again without a reason. Half of this PR is good.'],
            ['Remove the text field', 'Then the scanner is happy, but nobody can answer.'],
            ['Use `FLAG_MUTABLE` again, only in `reply`', 'It is the one place that needs it. Write a comment there, so the next agent doesn’t lock it again.'],
          ],
        },
        {
          ask: 'What keeps the mutable one safe?',
          right: 0,
          options: [
            ['Its Intent names one receiver in our own app', 'So it can’t be sent to another app. For apps made for Android 14 and newer, Android even refuses a mutable one that names nobody.'],
            ['The typed text is secret', 'The text isn’t the danger. The question is who can receive the Intent.'],
            ['Nothing, but it is worth the risk', 'There is a rule, and this code follows it.'],
          ],
        },
      ],
      takeaway: 'immutable is the normal choice, and a **reply** is the famous exception. When someone changes these flags everywhere at once, look for the text field.',
    },
  ],
  recap: {
    points: [
      'On Android and iPhone, people can answer from the notification. Your JS runs, but no screen, no state and no hooks are there.',
      'On Android, always show the notification again after a reply: when it worked **and** when it failed. That stops the spinner.',
      'Put a ticket in the `data` of the notification. The server keeps each ticket once, so a second try is safe.',
      'Android: messaging style gives the face. A long-lived shortcut brings the chat into the Conversations section, from Android 11. With that, a chat can also become a **bubble** that floats over other apps.',
      'iPhone: buttons come from a **category** that you register at the start. A face needs iOS 15, a notification service extension and the capability “Communication Notifications”. In the library, look for `communicationInfo`.',
      'Use the chat style only for real talks between people. For news or offers it annoys, and people turn all your notifications off.',
    ],
    explain: {
      ask: 'A tester says: “I answered from the notification. It keeps loading, but my friend got the message.” What is wrong?',
      answer:
        'The answer was sent, but our code forgot the last step. When someone presses Send, Android shows a spinner on the notification. It can’t know when we are done. We tell it by showing the same notification again, with the same id. I would check that every way through the reply code does this, also when sending fails. If not, people send again, and their friend gets it twice.',
    },
    sources: [
      { title: 'Android docs: Direct reply', url: 'https://developer.android.com/develop/ui/views/notifications/build-notification' },
      { title: 'Android docs: People and conversations', url: 'https://developer.android.com/develop/ui/views/notifications/conversations' },
      { title: 'Android docs: When a PendingIntent must be mutable', url: 'https://developer.android.com/guide/components/intents-filters' },
      { title: 'Apple docs: Buttons on notifications', url: 'https://developer.apple.com/documentation/usernotifications/declaring-your-actionable-notification-types' },
      { title: 'Apple docs: Communication notifications', url: 'https://developer.apple.com/documentation/usernotifications/implementing-communication-notifications' },
      { title: 'Apple docs: Notification service extension', url: 'https://developer.apple.com/documentation/usernotifications/modifying-content-in-newly-delivered-notifications' },
      { title: 'Notify Kit: Buttons and text input', url: 'https://docs.page/marcocrupi/react-native-notify-kit/react-native/android/interaction' },
      { title: 'Notify Kit: Events', url: 'https://docs.page/marcocrupi/react-native-notify-kit/react-native/events' },
      { title: 'React Native docs: Headless JS', url: 'https://reactnative.dev/docs/headless-js-android' },
    ],
    versions:
      'Checked in December 2026 with Android 17, iOS 27 and `react-native-notify-kit` 10.11 (a maintained copy of Notifee, New Architecture only). Its team lists React Native 0.88 as the newest version it tested, so try it well with 0.89. On iOS it needs CocoaPods, and new 0.89 apps start with Swift Package Manager instead. `@notifee/react-native` itself is archived. On iPhone the system starts your app hidden in the background for a reply, so your first component may run there too. Android’s docs say chats look and act differently on “many phones”, so not on all of them.',
  },
};
