import { useState } from 'react';
import { Badge, Btn, Item, Panel, Phone, Row, Side, Sides } from '../../kit';
import { choice, codeStep, toggle, type Lesson, type WatchProps } from '../../types';

/* ---------- watch ---------- */

type Channel = { id: string; level: 'LOW' | 'HIGH' };
const VERSIONS: { name: string; channel: Channel; note: string }[] = [
  { name: 'Version 1', channel: { id: 'parcels', level: 'LOW' }, note: 'The first version. Quiet on purpose.' },
  { name: 'Version 2', channel: { id: 'parcels', level: 'HIGH' }, note: 'Same id, but now it says HIGH.' },
  { name: 'Version 3', channel: { id: 'parcels_loud', level: 'HIGH' }, note: 'A new id, and HIGH.' },
];

function HomeGrid() {
  return (
    <div className="grid flex-1 grid-cols-4 content-end gap-2.5">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="aspect-square rounded-xl bg-muted" />
      ))}
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [version, setVersion] = useState(0);
  const [saved, setSaved] = useState<Channel[]>([VERSIONS[0].channel]);
  const [sent, setSent] = useState<Channel | null>(null);
  const [tried, setTried] = useState<number[]>([]);
  const now = VERSIONS[version];
  const used = saved.find((channel) => channel.id === now.channel.id) ?? now.channel;

  const ship = () => {
    const next = VERSIONS[version + 1];
    setVersion(version + 1);
    setSent(null);
    // Android keeps the first settings it got for an id.
    if (!saved.some((channel) => channel.id === next.channel.id)) setSaved([...saved, next.channel]);
  };
  const send = () => {
    const seen = [...tried, version];
    setTried(seen);
    setSent(used);
    if (seen.includes(1) && seen.includes(2)) done();
  };

  return (
    <Sides>
      <Side label="The user’s phone">
        <Phone os="android" label="Phone with the parcel app" height={205}>
          {sent?.level === 'HIGH' && <Item className="animate-rise" title="Your parcel is here" sub="Parcel app" tone="good" right={<Badge tone="good">Ding!</Badge>} />}
          <HomeGrid />
          {sent?.level === 'LOW' && (
            <div className="animate-rise rounded-lg border border-warn-line bg-warn-bg px-3 py-1.5 text-center text-xs text-warn">1 silent notification, hidden in the drawer</div>
          )}
        </Phone>
        <Row className="justify-center">
          <Btn variant={tried.includes(version) ? 'outline' : 'primary'} onClick={send}>
            Send a message
          </Btn>
          <Btn variant={tried.includes(version) ? 'primary' : 'outline'} disabled={version === 2} onClick={ship}>
            Ship an update
          </Btn>
        </Row>
      </Side>
      <Side label="Who decides?">
        <Panel title="Your code says" right={<Badge tone="info">{now.name}</Badge>}>
          <Item title={now.channel.id} sub={now.note} right={<Badge tone={now.channel.level === 'HIGH' ? 'good' : 'warn'}>{now.channel.level}</Badge>} />
        </Panel>
        <Panel title="Android remembers">
          {saved.map((channel) => (
            <Item
              key={channel.id}
              title={channel.id}
              sub={channel.id === used.id ? 'This one is used now' : 'Old channel'}
              tone={channel.id === used.id ? 'info' : undefined}
              right={<Badge tone={channel.level === 'HIGH' ? 'good' : 'warn'}>{channel.level}</Badge>}
            />
          ))}
        </Panel>
      </Side>
    </Sides>
  );
}

/* ---------- write: a stand-in for Firebase ---------- */

const support = `
const fcm = {
  first: null,
  listeners: [],
  tap(message) { [...fcm.listeners].forEach((fn) => fn(message)); },
};
const need = (messaging, name) => {
  if (!messaging) throw new Error(name + ' needs messaging as its first value. Get it with getMessaging().');
};
defineModule('@react-native-firebase/messaging', {
  getMessaging: () => ({ name: 'messaging' }),
  getInitialNotification: async (messaging) => {
    need(messaging, 'getInitialNotification');
    return fcm.first;
  },
  onNotificationOpenedApp: (messaging, fn) => {
    need(messaging, 'onNotificationOpenedApp');
    fcm.listeners.push(fn);
    return () => { fcm.listeners = fcm.listeners.filter((other) => other !== fn); };
  },
});`;

export const lesson: Lesson = {
  id: 'notifications',
  goal: 'explain why a notification was silent, missing, or opened the wrong screen, and fix it.',
  words: [
    ['Notification', 'A small message outside your app: on the lock screen, at the top of the screen, or in the drawer you pull down.'],
    ['Channel', 'A named group of notifications, like “Parcel news”. The user can change or silence each one.'],
    ['Importance', 'How much a channel may disturb people: from hidden, to silent, to a pop-up with sound.'],
    ['FCM', 'Firebase Cloud Messaging. Google’s service that carries a message from your server to a phone.'],
    ['PendingIntent', 'A note you give to Android: “when they tap this, open that”.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The notification that stays silent',
      intro:
        'A parcel app sends quiet messages. The team wants them loud. Press **Send a message**, then **Ship an update**, and send again. Do this until you reach version 3.',
      View: Watch,
      takeaway:
        'Android saves a channel the first time your app creates it. After that, your code **can’t make it louder**. Only the user can. If you need another importance, make a channel with a **new id**.',
      simulated: 'This is a model of Android’s channel list. The rule is the real one for Android 8 and newer.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'This Kotlin function shows one notification. Libraries do the same work for you, so you will meet these words in their docs and in logs.',
      file: 'ParcelNotifier.kt',
      lang: 'kotlin',
      code: `
fun showParcel(context: Context, id: Int) {
  val manager = NotificationManagerCompat.from(context)
  if (!manager.areNotificationsEnabled()) return

  val channel = NotificationChannelCompat
    .Builder("parcels", NotificationManagerCompat.IMPORTANCE_HIGH)
    .setName("Parcel news")
    .build()
  manager.createNotificationChannel(channel)

  val open = Intent(Intent.ACTION_VIEW, "parcels://$id".toUri())
  val tap = PendingIntent.getActivity(
    context, id, open, PendingIntent.FLAG_IMMUTABLE)

  val note = NotificationCompat.Builder(context, "parcels")
    .setSmallIcon(R.drawable.ic_stat_box)
    .setContentTitle("Your parcel is here")
    .setContentIntent(tap)
    .build()
  manager.notify(id, note)
}`,
      controls: {
        answer: choice('When the app asked for permission, the user tapped', ['Allow', 'Don’t allow']),
        silenced: toggle('Last week the user made “Parcel news” silent', false),
      },
      frames: ({ answer, silenced }) => {
        const start = [
          { at: 'fun showParcel', say: 'Parcel 12 has arrived, so our code calls `showParcel` with `id` 12. The `context` is our link to the Android system.', vars: { id: '12' } },
          { at: 'NotificationManagerCompat.from', say: 'We get the manager. It is the helper that talks to Android about notifications.', vars: { id: '12' } },
        ];
        if (answer === 'Don’t allow') {
          return [
            ...start,
            { at: 'areNotificationsEnabled', say: 'Since Android 13, a new app may not show notifications until the user says yes. This user said no. So we stop here, and nothing is shown.', vars: { id: '12', allowed: 'no' } },
          ];
        }
        return [
          ...start,
          { at: 'areNotificationsEnabled', say: 'Since Android 13, the user must say yes first. This user did, so we go on.', vars: { id: '12', allowed: 'yes' } },
          { at: '.Builder("parcels"', say: 'We describe a channel. `parcels` is its id, for the code. “Parcel news” is the name people see in Settings. High importance means: pop up, with sound.', vars: { id: '12', 'we ask for': 'HIGH' } },
          {
            at: 'createNotificationChannel',
            say: silenced
              ? 'The channel is already there, and the user made it silent. Android **keeps the user’s choice** and ignores our importance.'
              : 'The first time, Android saves the channel. Every time after that, this line changes nothing about its importance. So it is safe to run it often.',
            vars: { id: '12', 'we ask for': 'HIGH', 'Android uses': silenced ? 'silent' : 'HIGH' },
          },
          { at: 'val open', say: 'What should a tap open? An Intent is a message that says it. This one is a link to parcel 12.', vars: { id: '12', 'Android uses': silenced ? 'silent' : 'HIGH', open: 'parcels://12' } },
          { at: 'val tap', say: 'Our app may be closed when the user taps. So we wrap the Intent in a PendingIntent: Android keeps it and sends it later. “Immutable” means nobody can change it.', vars: { 'Android uses': silenced ? 'silent' : 'HIGH', open: 'parcels://12' } },
          { at: 'NotificationCompat.Builder', say: 'Now the notification itself. It names its channel. With a channel id that doesn’t exist, **nothing shows up**, and you only see an error in the log.', vars: { 'Android uses': silenced ? 'silent' : 'HIGH', open: 'parcels://12' } },
          { at: '.setSmallIcon', say: 'The small icon is the one thing you can’t leave out. Android uses only its shape. Use a white drawing on a see-through background, or you get a plain blob.', vars: { 'Android uses': silenced ? 'silent' : 'HIGH', open: 'parcels://12' } },
          { at: '.setContentIntent', say: 'We attach the tap. Forget this line, and a tap does nothing.', vars: { 'Android uses': silenced ? 'silent' : 'HIGH', open: 'parcels://12' } },
          { at: 'manager.notify', say: silenced ? 'Show it. It lands in the drawer without a sound, because the user wanted that.' : 'Show it. It pops up with a sound. A tap opens parcel 12.', vars: { 'Android uses': silenced ? 'silent' : 'HIGH', open: 'parcels://12' } },
        ];
      },
      View: ({ values, isLast }) => {
        const blocked = values.answer === 'Don’t allow';
        const shown = isLast && !blocked;
        return (
          <Phone os="android" label="Phone of the user" height={170}>
            {shown && !values.silenced && <Item title="Your parcel is here" sub="Tap opens parcel 12" tone="good" right={<Badge tone="good">Ding!</Badge>} />}
            {shown && values.silenced && <Item title="Your parcel is here" sub="In the drawer, no sound" tone="warn" />}
            {!shown && <div className="grid flex-1 place-items-center text-center text-soft">{isLast ? 'Nothing is shown. Permission is off.' : 'Nothing yet'}</div>}
          </Phone>
        );
      },
      more: {
        title: 'Who asks for the permission?',
        body: 'The manifest must list `POST_NOTIFICATIONS`. Then your app has to ask while it runs, on Android 13 (API 33) and newer. In React Native you can do it with `PermissionsAndroid`. Ask at a moment that makes sense, like right after someone orders a parcel.',
        lang: 'jsx',
        code: `if (Platform.OS === 'android' && Platform.Version >= 33) {
  await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
  );
}`,
      },
      simulated: 'Kotlin can’t run in a browser. We show the lines in the order Android would run them.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro:
        'Messages from FCM come in two kinds. A **notification message** has a title and text, and Android can show it for you. A **data message** has only your own values, and your code must decide what to do with them.',
      questions: [
        {
          ask: 'Your server sends a normal **notification message**. The user has your app **open on the screen**. What do they see?',
          right: 2,
          options: [
            ['The usual pop-up at the top', 'That happens when your app is in the background. When it is open, FCM hands the message to your code instead.'],
            ['Nothing, because the message is lost', 'It isn’t lost. It arrives in your code, and your code can show it.'],
            ['Nothing by itself. Your code gets the message and must show something', 'In the foreground the message goes to `onMessage` in JS. Many “it works only when the app is closed” bugs come from this.'],
          ],
        },
        {
          ask: 'Someone installs your app fresh on an Android 17 phone. Your code never asks for permission. Your server sends a notification message. What happens?',
          right: 0,
          options: [
            ['Nothing is shown', 'On Android 13 and newer, notifications are off for a new app until the user says yes.'],
            ['Android asks the user when the message arrives', 'Your app has to ask, while it is open. A message can’t open the question.'],
            ['It is shown, but without sound', 'Silent is a channel setting. Without permission, nothing is shown at all.'],
          ],
        },
        {
          ask: 'The status bar shows a plain white square instead of your logo. What is the likely reason?',
          right: 1,
          options: [
            ['The image is too small', 'A small image would look blurry, not like a full square.'],
            ['The small icon is a full-colour picture without see-through parts', 'Android looks only at the shape and paints it in one colour. A picture with no see-through parts has the shape of a square.'],
            ['The user blocked the channel', 'Then you would see no notification and no icon at all.'],
          ],
        },
        {
          ask: 'A user made your “Offers” channel silent. Your update calls `createNotificationChannel` for it again, with high importance. What do they hear?',
          right: 1,
          options: [
            ['A sound, because the newest code wins', 'For importance, the first creation and the user win. Your newest code is ignored.'],
            ['Still nothing', 'The user’s choice stays. That is the whole point of channels.'],
            ['Nothing, because the app crashes', 'Creating the same channel again is safe. It changes nothing.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro:
        'Now the server side. A restaurant tells a guest that the table is ready. The guest’s phone is locked in a pocket. Android should show the message **by itself**, **right now**, and a tap should open booking 42.',
      file: 'message.json',
      lang: 'json',
      code: `
{
  "message": {
    "token": "TOKEN_OF_ONE_PHONE",
    "[[kind]]": {
      "title": "Your table is ready",
      "body": "Please come to the desk"
    },
    "[[extra]]": {
      "screen": "Booking",
      "bookingId": "42"
    },
    "android": {
      "priority": "[[speed]]",
      "notification": { "channel_id": "tables" }
    }
  }
}`,
      gaps: {
        kind: {
          answer: 'notification',
          hint: 'Which kind of message can Android show for you, with a title and a body?',
          say: (v) => (v === 'data' ? 'With only `data`, Android shows nothing by itself. Your own code would have to wake up and do it.' : v === 'notifications' ? 'Close. The key has no s at the end.' : undefined),
        },
        extra: {
          answer: 'data',
          hint: 'Your own values, like the screen to open, travel in the other kind of block.',
          say: (v) => (v === 'notification' ? 'That block is for the title and the text. Your own values go somewhere else.' : undefined),
        },
        speed: {
          answer: 'high',
          alts: ['HIGH'],
          hint: 'A sleeping phone may hold back `normal` messages. Which word means “wake the phone”?',
          say: (v) => (v === 'normal' ? 'A `normal` message may wait until the phone wakes up. The table could be gone by then.' : /^(urgent|max)$/i.test(v) ? 'FCM knows only two words here: `normal` and the opposite of low.' : undefined),
        },
      },
      wrong: { kind: 'data', extra: 'data', speed: 'high' },
      View: ({ right }) => (
        <Phone os="android" label="Guest’s phone" height={230}>
          {right.kind ? (
            <Item title="Your table is ready" sub={right.speed ? 'Arrives now' : 'May arrive when the phone wakes'} tone={right.speed ? 'good' : 'warn'} />
          ) : (
            <Item title="Dark screen" sub="Nothing is shown" />
          )}
          <Item title="After a tap" sub={!right.kind ? 'There is nothing to tap' : right.extra ? 'The app gets: open booking 42' : 'The app opens. Which booking?'} tone={right.kind && right.extra ? 'good' : undefined} />
        </Phone>
      ),
      passed: 'Right. `notification` is what people read. `data` is what your code reads after the tap. `high` is for things that can’t wait.',
      simulated: 'We compare your words with the right ones. No message is sent.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task:
        'A bike shop sends “Your bike is ready”. A tap must open the right repair. Show `All repairs` at first. When a tapped message has `data.repairId`, show `Repair 12` (with its number). There are **two ways in**. If the app was closed, `getInitialNotification(messaging)` gives a promise with the message, or `null`. If the app was in the background, `onNotificationOpenedApp(messaging, fn)` calls `fn(message)`, and it gives back a function that stops listening. Stop listening when the component goes away.',
      file: 'RepairApp.jsx',
      starter: `import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import {
  getMessaging,
  getInitialNotification,
  onNotificationOpenedApp,
} from '@react-native-firebase/messaging';

export default function RepairApp() {
  const [repairId, setRepairId] = useState(null);

  useEffect(() => {
    const messaging = getMessaging();
    // 1. the app was closed
    // 2. the app was in the background
    // 3. stop listening at the end
  }, []);

  return (
    <View style={{ flex: 1, paddingTop: 70, alignItems: 'center' }}>
      <Text style={{ fontSize: 24 }}>All repairs</Text>
    </View>
  );
}
`,
      answer: `import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import {
  getMessaging,
  getInitialNotification,
  onNotificationOpenedApp,
} from '@react-native-firebase/messaging';

export default function RepairApp() {
  const [repairId, setRepairId] = useState(null);

  useEffect(() => {
    const messaging = getMessaging();
    const open = (message) => {
      const id = message?.data?.repairId;
      if (id) setRepairId(id);
    };
    getInitialNotification(messaging).then(open);
    const stop = onNotificationOpenedApp(messaging, open);
    return stop;
  }, []);

  return (
    <View style={{ flex: 1, paddingTop: 70, alignItems: 'center' }}>
      <Text style={{ fontSize: 24 }}>
        {repairId ? \`Repair \${repairId}\` : 'All repairs'}
      </Text>
    </View>
  );
}
`,
      alts: [
        `import React from 'react';
import { Text } from 'react-native';
import * as fire from '@react-native-firebase/messaging';

function RepairApp() {
  const [message, setMessage] = React.useState(null);
  React.useEffect(() => {
    let alive = true;
    async function first() {
      const m = await fire.getInitialNotification(fire.getMessaging());
      if (alive && m) setMessage(m);
    }
    first();
    const off = fire.onNotificationOpenedApp(fire.getMessaging(), (m) => setMessage(m));
    return () => { alive = false; off(); };
  }, []);
  const id = message && message.data ? message.data.repairId : undefined;
  if (!id) return <Text>All repairs</Text>;
  return <Text>Repair {id}</Text>;
}
export default RepairApp;`,
      ],
      wrong: [
        `import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { getMessaging, onNotificationOpenedApp } from '@react-native-firebase/messaging';
export default function RepairApp() {
  const [repairId, setRepairId] = useState(null);
  useEffect(() => onNotificationOpenedApp(getMessaging(), (m) => setRepairId(m.data.repairId)), []);
  return <Text>{repairId ? \`Repair \${repairId}\` : 'All repairs'}</Text>;
}`,
        `import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { getMessaging, getInitialNotification, onNotificationOpenedApp } from '@react-native-firebase/messaging';
export default function RepairApp() {
  const [repairId, setRepairId] = useState(null);
  useEffect(() => {
    getInitialNotification(getMessaging()).then((m) => m && setRepairId(m.data.repairId));
    onNotificationOpenedApp(getMessaging(), (m) => setRepairId(m.data.repairId));
  }, []);
  return <Text>{repairId ? \`Repair \${repairId}\` : 'All repairs'}</Text>;
}`,
      ],
      hints: [
        'Both ways end the same. Write one function first: `const open = (message) => { ... }`. It reads `message?.data?.repairId` and puts it in state.',
        'The app was closed: `getInitialNotification(messaging).then(open);` The message can be `null`, so `open` must be ready for that.',
        'The app was in the background: `const stop = onNotificationOpenedApp(messaging, open);` Then `return stop;` at the end of the effect.',
        'On the screen: if there is a `repairId`, show “Repair” and the number. If not, show “All repairs”.',
      ],
      run: {
        env: 'rn',
        support,
        preview: `
import * as RN from 'react-native';
const Try = ({ label, onPress }) => (
  <RN.Pressable onPress={onPress} style={{ backgroundColor: '#e8eefc', borderRadius: 12, padding: 12 }}>
    <RN.Text style={{ textAlign: 'center', color: '#1d3f8f' }}>{label}</RN.Text>
  </RN.Pressable>
);
function Preview() {
  const [round, setRound] = React.useState(0);
  const Shop = typeof RepairApp === 'function' ? RepairApp : null;
  return (
    <RN.View style={{ flex: 1 }}>
      <RN.View style={{ flex: 1 }}>{Shop ? <Shop key={round} /> : null}</RN.View>
      <RN.View style={{ padding: 14, paddingBottom: 26, gap: 8 }}>
        <Try label="Tap a message while in the background" onPress={() => fcm.tap({ data: { repairId: '7' } })} />
        <Try label="Close the app, then tap a message" onPress={() => { fcm.first = { data: { repairId: '12' } }; setRound(round + 1); }} />
        <Try label="Open the app normally" onPress={() => { fcm.first = null; setRound(round + 1); }} />
      </RN.View>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'A normal start shows all repairs',
            run: async (t) => {
              await t.render('default');
              const text = await t.text();
              t.expect(text === 'All repairs', `Nobody tapped a message, but the screen says “${text}”. It should say “All repairs”.`);
            },
          },
          {
            name: 'A tap opens the repair when the app was closed',
            run: async (t) => {
              await t.eval("fcm.first = { data: { repairId: '12' } }");
              await t.render('default');
              await t.advance(0);
              const text = await t.text();
              t.expect(text === 'Repair 12', `The app was closed, and a tap on repair 12 started it. The screen says “${text}”. Use \`getInitialNotification\`.`);
            },
          },
          {
            name: 'A tap opens the repair when the app was in the background',
            run: async (t) => {
              await t.render('default');
              await t.eval("fcm.tap({ data: { repairId: '7' } })");
              await t.advance(0);
              const text = await t.text();
              t.expect(text === 'Repair 7', `The app was in the background, and someone tapped repair 7. The screen says “${text}”. Use \`onNotificationOpenedApp\`.`);
            },
          },
          {
            name: 'It stops listening when it goes away',
            run: async (t) => {
              await t.render('default');
              const before = Number(await t.eval('fcm.listeners.length'));
              t.expect(before > 0, 'Nobody listens for taps yet. Call `onNotificationOpenedApp` inside the effect.');
              await t.unmount();
              const left = Number(await t.eval('fcm.listeners.length'));
              t.expect(left === 0, `The component is gone, but ${left} listener still waits. Return the stop function from the effect.`);
            },
          },
        ],
      },
      passed: 'All checks pass. Closed and background are two different doors into your app. You opened both.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Make medicine reminders pop up',
        body: 'Users say they miss reminders, because they are silent. I raised the importance to high. Tested on a **fresh emulator**: it pops up with sound.',
      },
      file: 'ReminderChannel.kt',
      lang: 'kotlin',
      diff: `
  fun createReminderChannel(context: Context) {
    val channel = NotificationChannelCompat
-     .Builder("reminders", IMPORTANCE_LOW)
+     .Builder("reminders", IMPORTANCE_HIGH)
      .setName("Medicine reminders")
+     .setDescription("Tells you when to take your medicine")
      .build()

    NotificationManagerCompat.from(context)
      .createNotificationChannel(channel)
  }`,
      bug: {
        line: '.Builder("reminders", IMPORTANCE_HIGH)',
        why: 'The importance is new, but the id is old. Phones that already have the channel `reminders` keep it silent.',
        miss: 'That line does its job. Ask what Android already remembers on the phone of an old user.',
        missAt: {
          '.setDescription(': 'A name and a description **can** be changed later. That line works for everyone.',
          '.createNotificationChannel(channel)': 'This call is needed, and it is safe to repeat. But what does it do when the id already exists?',
          'IMPORTANCE_LOW': 'That is the old line, and it is gone. Look at what took its place.',
        },
      },
      questions: [
        {
          ask: 'Why did it work for the agent?',
          right: 1,
          options: [
            ['Emulators ignore channels', 'Emulators follow the same rules as real phones.'],
            ['A fresh emulator never had the old channel', 'The channel was created for the first time there, so high importance was used. Old users are in another situation.'],
            ['The agent turned the sound up', 'The volume doesn’t change the importance of a channel.'],
          ],
        },
        {
          ask: 'Who still misses their medicine after this update?',
          right: 0,
          options: [
            ['Everybody who had the app before', 'Their phones keep the silent channel. These are the same people who complained.'],
            ['Only new users', 'New users get the loud channel. It is the other way around.'],
            ['Nobody', 'It looks fixed only on phones where the app is new.'],
          ],
        },
        {
          ask: 'What is a good fix?',
          right: 2,
          options: [
            ['Call `createNotificationChannel` two times', 'The second call changes nothing either.'],
            ['Delete the channel and make it again with the same id', 'Android remembers a deleted channel. With the same id, the old settings come back.'],
            ['Use a new id, like `reminders_v2`, send to it, and delete the old channel', 'A new id is a new channel, so high importance counts. The users who chose silence can do that again.'],
          ],
        },
      ],
      takeaway: 'when a channel changes, look at its id. **Same id with a new importance only works for people who never had the app.**',
    },
  ],
  recap: {
    points: [
      'Every notification needs a channel. The first creation decides the importance. After that your code can’t raise it. Only the user can.',
      'On Android 13 and newer, a new app shows nothing until the user allows notifications.',
      'In the background, Android shows a notification message for you. When your app is open, your code gets it and must act.',
      'A tap has two doors: the app was closed, or it was in the background. Handle both.',
      'The small icon is only a shape. Draw it in white on a see-through background.',
    ],
    explain: {
      ask: 'A tester says: “I get the notification when the app is closed, but never when it’s open. Is push broken?”',
      answer:
        'Push works. When our app is in the background, Android shows the message for us. When our app is open, Firebase gives the message to our code instead, and shows nothing. So we have to listen for messages while the app is open, and show something ourselves, like a small bar at the top of the screen.',
    },
    sources: [
      { title: 'Android docs: Notification channels', url: 'https://developer.android.com/develop/ui/views/notifications/channels' },
      { title: 'Android docs: Notification permission', url: 'https://developer.android.com/develop/ui/views/notifications/notification-permission' },
      { title: 'Firebase docs: Receive messages on Android', url: 'https://firebase.google.com/docs/cloud-messaging/android/receive-messages' },
      { title: 'React Native Firebase: Notifications', url: 'https://rnfirebase.io/messaging/notifications' },
    ],
    versions:
      'Checked in December 2026 with Android 17 and React Native Firebase’s current functions. Firebase is testing a new message format, `android_v2`. It splits messages into “show this now” and “sync later”, and it can show a notification while your app is open. It is still a preview, so this lesson teaches the format most apps use.',
  },
};
