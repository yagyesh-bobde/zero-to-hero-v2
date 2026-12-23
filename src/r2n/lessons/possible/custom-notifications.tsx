import { ChevronDown, WashingMachine, Waves } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Badge, Btn, cn, Item, Panel, Phone, Rich, Row, Side, Sides } from '../../kit';
import { balanced, blockOf, noComments } from '../../kit/text';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- a notification, drawn the same way in every step ---------- */

type CardProps = { app: string; dark?: boolean; open?: boolean; bare?: boolean; icon?: typeof Waves; children: ReactNode };
/** The header is Android's frame. The dashed box is the part an app may draw. */
function NoteCard({ app, dark, open, bare, icon: Icon = WashingMachine, children }: CardProps) {
  return (
    <div className={cn('rounded-2xl border p-2.5 transition-colors', dark ? 'border-transparent bg-(--pic-night) text-(--pic-on-night)' : 'bg-(--pic-on) text-(--pic-night)')}>
      <div className="mb-1.5 flex items-center gap-1.5 text-xs">
        <span className="grid size-5 shrink-0 place-items-center rounded-full bg-(--pic-blue) text-(--pic-on)">
          <Icon aria-hidden className="size-3" />
        </span>
        <span className="min-w-0 truncate font-medium">{app}</span>
        <span className="opacity-75">now</span>
        <ChevronDown aria-hidden className={cn('ml-auto size-4 shrink-0 transition-transform', open && 'rotate-180')} />
      </div>
      <div className={cn('overflow-hidden rounded-lg', !bare && 'border border-dashed border-(--pic-blue) px-2')}>{children}</div>
    </div>
  );
}

const STEPS = ['Wash', 'Rinse', 'Spin', 'Dry'];
/** Four small steps with the first `at` of them filled. */
const Steps = ({ at, big }: { at: number; big?: boolean }) => (
  <div className="grid grid-cols-4 gap-1 pb-1.5" style={{ fontSize: big ? 14 : 12 }}>
    {STEPS.map((name, i) => (
      <span key={name} className="grid gap-1">
        <span className={cn('h-1.5 rounded-full', i < at ? 'bg-(--pic-blue)' : 'bg-(--pic-blue) opacity-25')} />
        <span className="truncate">{name}</span>
      </span>
    ))}
  </div>
);

/* ---------- 1. watch ---------- */

const LOOKS = {
  open: { on: 'Close it', off: 'Open it' },
  dark: { on: 'Light mode', off: 'Dark mode' },
  big: { on: 'Normal text', off: 'Big text' },
} as const;
type Look = keyof typeof LOOKS;
const SAID: Record<Look, string> = {
  open: 'Now both cards show their **second layout**, the big one. Your app made both before. It isn’t asked again when someone taps the arrow.',
  dark: 'The first try has a fixed dark text colour. On a dark card you can’t read it. The fixed one uses Android’s own text style, and that **changes with the card**.',
  big: 'The first try squeezed three lines into a small space. With big text, the end is cut off. The fixed one shows **one thing** when it is small.',
};

function Watch({ done }: WatchProps) {
  const [on, setOn] = useState<Record<Look, boolean>>({ open: false, dark: false, big: false });
  const [seen, setSeen] = useState<Look[]>([]);
  const last = seen.at(-1);

  const press = (look: Look) => {
    // Dark and big one at a time, so each problem can be seen alone.
    setOn(look === 'open' ? { ...on, open: !on.open } : { open: on.open, dark: false, big: false, [look]: !on[look] });
    const all = [...seen, look];
    setSeen(all);
    if (new Set(all).size === 3) done();
  };
  const size = (px: number) => ({ fontSize: on.big ? px * 1.35 : px, lineHeight: 1.25 });

  return (
    <Sides>
      <Side label="The shade, on Android">
        <Phone os="android" label="Phone with two notifications" height={408}>
          <div className="-m-3 grid flex-1 content-start gap-1.5 bg-muted p-3">
            <span className="text-xs font-medium text-soft">First try</span>
            <NoteCard app="Wash room" dark={on.dark} open={on.open}>
              <div className="text-(--pic-night)" style={{ height: on.open ? 84 : 48 }}>
                <div className="font-semibold" style={size(13)}>
                  Ready in 12 min
                </div>
                <div style={size(12)}>Machine 4, cellar</div>
                <div style={size(12)}>Bring a basket</div>
                {on.open && <Steps at={3} big={on.big} />}
              </div>
            </NoteCard>
            <span className="mt-1 text-xs font-medium text-soft">Fixed</span>
            <NoteCard app="Wash room" dark={on.dark} open={on.open}>
              <div className="grid content-center" style={{ minHeight: on.open ? 84 : 48 }}>
                <div className="font-semibold" style={size(14)}>
                  Ready in 12 min
                </div>
                {on.open && (
                  <>
                    <div className="pb-1.5" style={size(12)}>
                      Machine 4, cellar
                    </div>
                    <Steps at={3} big={on.big} />
                  </>
                )}
              </div>
            </NoteCard>
          </div>
        </Phone>
        <Row className="justify-center">
          {(Object.keys(LOOKS) as Look[]).map((look) => (
            <Btn key={look} size="sm" aria-label={LOOKS[look].off} aria-pressed={on[look]} variant={seen.includes(look) ? 'outline' : 'primary'} onClick={() => press(look)}>
              {on[look] ? LOOKS[look].on : LOOKS[look].off}
            </Btn>
          ))}
        </Row>
      </Side>
      <Side label="What is going on?">
        <p aria-live="polite" className="min-h-24 text-[15px] leading-relaxed">
          <Rich>{last ? SAID[last] : 'Both cards come from the same app. The **dashed box** is the only part the app draws itself.'}</Rich>
        </p>
        <Panel title="Who draws what?">
          <Item title="Android" sub="Icon, app name, time, arrow" tone="info" />
          <Item title="You" sub="Only inside the dashed box" />
        </Panel>
        <Panel title="How much room do you get?">
          <Item title="Small" sub="It can be only 48 dp high" right={<Badge>{on.open ? 'before' : 'now'}</Badge>} />
          <Item title="Opened" sub="It can be only 252 dp high" right={<Badge>{on.open ? 'now' : 'after the arrow'}</Badge>} />
        </Panel>
      </Side>
    </Sides>
  );
}

/* ---------- 4. fill: stand-ins for Firebase and the Kotlin module ---------- */

const support = `
const cloud = {
  handler: null,
  state: 'waiting',
  push(message) {
    cloud.state = 'running';
    Promise.resolve()
      .then(() => cloud.handler(message))
      .then(() => { cloud.state = 'finished'; }, (error) => { cloud.state = 'failed: ' + error.message; note.tell(); });
  },
};
const note = {
  shown: null,
  watchers: new Set(),
  tell() { note.watchers.forEach((fn) => fn()); },
};
defineModule('@react-native-firebase/messaging', {
  getMessaging: () => ({ name: 'messaging' }),
  setBackgroundMessageHandler: (messaging, fn) => { cloud.handler = fn; },
});
defineModule('./specs/NativeQueueNote', {
  default: {
    show(place, doctor) {
      if (typeof place !== 'number' || Number.isNaN(place)) {
        return Promise.reject(new Error('place must be a number, but it was ' + (typeof place === 'string' ? 'the text "' + place + '"' : String(place))));
      }
      return new Promise((resolve) => setTimeout(() => { note.shown = { place, doctor }; note.tell(); resolve(); }, 200));
    },
  },
});`;

/* ---------- 5. write: reading Kotlin ---------- */

const ARGS = String.raw`\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)`;
/** Comments out, and values like `val words = "..."` or `val name = context.packageName` put where they are used. */
const clean = (text: string) => {
  const code = noComments(text);
  return [...code.matchAll(/\bva[lr]\s+(\w+)\s*(?::\s*String\s*)?=\s*([^\n;]+)/g)]
    .filter(([, , value]) => /["'`]|ackageName/.test(value) && !/RemoteViews|Builder/.test(value))
    .reduce((now, [, name, value]) => now.replace(new RegExp(`([(,]\\s*)${name}(?=\\s*[,)])`, 'g'), (_, before: string) => before + value.trim()), code);
};
/** Splits at a sign, but not inside quotes or brackets. */
const splitAt = (text: string, sign: ',' | '+') => {
  const parts = [''];
  let depth = 0;
  let quoted = false;
  for (const char of text) {
    if (char === '"') quoted = !quoted;
    if (!quoted && char === '(') depth += 1;
    if (!quoted && char === ')') depth -= 1;
    if (char === sign && !quoted && depth === 0) parts.push('');
    else parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim());
};
const layoutOf = (text: string, name: string) => {
  const m = new RegExp(`\\bva[lr]\\s+${name}\\s*(?::\\s*RemoteViews\\s*)?=\\s*RemoteViews\\s*${ARGS}`).exec(clean(text));
  if (!m) return null;
  const [pack = '', layout = ''] = splitAt(m[1], ',');
  return { pack, layout };
};
/** What is passed to `small.setTextViewText(...)`, also inside `.apply { }`, `.also { }`, `with(small) { }` or a loop over both. */
const argsOf = (text: string, name: string, method: string): string[] | null => {
  const code = clean(text);
  const direct = new RegExp(`\\b${name}\\s*\\.\\s*${method}\\s*${ARGS}`).exec(code);
  if (direct) return splitAt(direct[1], ',');
  const both = String.raw`(?:listOf|arrayOf|setOf)\s*\([^()]*\b${name}\b[^()]*\)`;
  const places = [
    `\\bva[lr]\\s+${name}\\s*(?::\\s*RemoteViews\\s*)?=\\s*RemoteViews\\s*${ARGS}\\s*\\.\\s*(?:apply|also)\\s*(?=\\{)`,
    `\\b${name}\\s*\\.\\s*(?:apply|also|run|let)\\s*(?=\\{)`,
    `\\bwith\\s*\\(\\s*${name}\\s*\\)\\s*(?=\\{)`,
    `\\bfor\\s*\\(\\s*\\w+\\s+in\\s+${both}\\s*\\)\\s*(?=\\{)`,
    `${both}\\s*\\.\\s*forEach\\s*(?=\\{)`,
  ];
  for (const place of places) {
    const m = new RegExp(`\\b${method}\\s*${ARGS}`).exec(blockOf(code, new RegExp(place)) ?? '');
    if (m) return splitAt(m[1], ',');
  }
  return null;
};
const inBuilder = (text: string, method: string) => {
  const chain = /NotificationCompat\s*\.\s*Builder[\s\S]*?\.\s*build\s*\(\s*\)/.exec(clean(text))?.[0] ?? '';
  return new RegExp(`\\.\\s*${method}\\s*${ARGS}`).exec(chain)?.[1].trim() ?? null;
};
/** Reads `"$free lanes free"` and other ways to build the same text. */
const checkWords = (name: string, [id, value = '']: string[]): true | string => {
  if (id !== 'R.id.title') return `First say which text you mean in \`${name}\`: \`R.id.title\`.`;
  if (/^['`]/.test(value)) return 'A text in Kotlin needs double quotes, like `"$free lanes free"`.';
  const parts = splitAt(value.replace(/^"%d([^"]*)"\s*\.\s*format\s*\(\s*free\s*\)$/, '"$free$1"'), '+');
  if (parts.length > 1 && parts[0] === 'free') return 'Kotlin can’t add a text to a number. Put it inside the text: `"$free lanes free"`.';
  const said = parts.map((part) => (/^(free(\.toString\(\))?|String\.valueOf\(free\))$/.test(part) ? '#' : part.replace(/^"|"$/g, '').replace(/\$free\b|\$\{\s*free(\.toString\(\))?\s*\}/g, '#'))).join('');
  if (said.includes('# lanes free')) return true;
  if (/\bfree lanes free/.test(said)) return `\`${name}\` would show the word “free”, not the number. Put a \`$\` in front: \`"$free lanes free"\`.`;
  return `The text of \`${name}\` should use \`free\` and end with “ lanes free”, like \`"$free lanes free"\`.`;
};

const LAYOUTS = 'It makes both layouts';
const FILLED = 'It fills in the words and the bar';
const FRAME = 'It puts them inside Android’s frame';
const TAP = 'A tap does something';

export const lesson: Lesson = {
  id: 'custom-notifications',
  goal: 'ask for a notification with your own drawing in it, and say what Android and the iPhone will never let you change.',
  words: [
    ['Shade', 'The list of notifications that you pull down from the top of the screen.'],
    ['RemoteViews', 'A layout that your app describes and **another** program draws. Notifications and Android widgets use it.'],
    ['dp', 'Android’s unit for sizes. It looks about the same on every screen. A button for a finger is about 48 dp high.'],
    ['Data message', 'A push with only your own values. Android shows nothing by itself. Your code decides.'],
    ['Headless JS', 'JavaScript that runs on Android while no screen of your app is open.'],
    ['Notification content extension', 'A small extra program for iPhone. It draws the big view after a long press on a notification.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Your drawing, in a strict frame',
      intro:
        'On Android, an app can draw the inside of a notification. A laundry room shows how far the machine is. The same idea was built two times. Press **all three** buttons and compare the cards.',
      View: Watch,
      takeaway:
        'You draw a small box, Android draws the frame around it. Your box must work small and opened, in light and dark, and with big text. **iPhone:** your own drawing shows only after a **long press**. The normal banner can’t be changed.',
      simulated: 'This is a drawing. The dashed line doesn’t exist on a phone. The sizes in dp are the smallest ones in Android’s docs. A real phone may give more room.',
    },
    codeStep({
      title: 'Here is the working code',
      intro:
        'No React component can be drawn in the shade. So an agent writes two layout files in XML, and a Kotlin function like this one. You should be able to read it.',
      file: 'WashNotifier.kt',
      lang: 'kotlin',
      code: `
fun showWash(context: Context, minutes: Int, step: Int) {
  val small = RemoteViews(context.packageName, R.layout.wash_small)
  small.setTextViewText(R.id.title, "Ready in $minutes min")

  val big = RemoteViews(context.packageName, R.layout.wash_big)
  big.setTextViewText(R.id.title, "Ready in $minutes min")
  big.setProgressBar(R.id.bar, 4, step, false)

  val open = Intent(Intent.ACTION_VIEW, "wash://now".toUri())
  val tap = PendingIntent.getActivity(
    context, 0, open, PendingIntent.FLAG_IMMUTABLE)

  val note = NotificationCompat.Builder(context, "washes")
    .setSmallIcon(R.drawable.ic_machine)
    .setStyle(NotificationCompat.DecoratedCustomViewStyle())
    .setCustomContentView(small)
    .setCustomBigContentView(big)
    .setContentIntent(tap)
    .build()
  NotificationManagerCompat.from(context).notify(7, note)
}`,
      controls: { person: choice('What does the person do?', ['Looks at it', 'Taps the arrow', 'Taps the card']) },
      frames: ({ person }) => [
        { at: 'fun showWash', say: 'Our JS calls this function with two numbers: 12 minutes left, and step 3 of 4.', vars: { minutes: '12', step: '3' } },
        { at: 'val small', say: '`RemoteViews` is a **description** of a layout, not the layout itself. Another program draws the shade, so our app can only send a list of wishes. This one uses the file `wash_small.xml`.', vars: { small: 'wash_small.xml' } },
        { at: 'small.setTextViewText', say: 'A wish: “find the text called `title` and put these words in it”. We can’t touch the view directly, because it lives in another program.', vars: { small: '“Ready in 12 min”' } },
        { at: 'val big', say: 'A second layout, for the opened card. For apps made for Android 12 and newer, **every** notification can be opened. So make both.', vars: { small: '“Ready in 12 min”', big: 'wash_big.xml' } },
        { at: 'big.setProgressBar', say: 'The bar goes to 4, and now it is at 3. `false` means: we know how far it is, so don’t show an endless animation.', vars: { small: '“Ready in 12 min”', big: 'text, bar 3 of 4' } },
        { at: 'val tap', say: 'You know this one: a **PendingIntent** is a note for later. “When someone taps, open this link.”', vars: { small: 'ready', big: 'ready', tap: 'wash://now' } },
        { at: '.setSmallIcon', say: 'This icon is for the thin bar at the top of the screen. On the card you may see it too, or your **app icon**. That depends on the Android version and the phone. Look at real phones.', vars: { small: 'ready', big: 'ready', tap: 'wash://now' } },
        { at: '.setStyle', say: '“Decorated” means: keep Android’s frame, and use our layout only inside. From Android 12 the system does that anyway. This line gives older phones the same look.', vars: { small: 'ready', big: 'ready', tap: 'wash://now' } },
        { at: ['.setCustomContentView', '.setCustomBigContentView'], say: 'Here we hand over both layouts: the small one and the opened one.', vars: { small: 'handed over', big: 'handed over', tap: 'wash://now' } },
        { at: '.setContentIntent', say: 'And here the tap. Forget it, and the card looks great but a tap does nothing.', vars: { small: 'handed over', big: 'handed over', tap: 'handed over' } },
        { at: '.notify(7, note)', say: 'Show it. 7 is its number. Call `notify` with 7 again five minutes later, and the **same card** changes. With another number, a second card appears.', vars: { 'in the shade': 'the small layout' } },
        ...(person === 'Taps the arrow'
          ? [{ at: '.setCustomBigContentView', say: 'Someone taps the arrow. Android already has the big layout, so it shows it at once. **None of our code runs.**', vars: { 'in the shade': 'the big layout' } }]
          : person === 'Taps the card'
            ? [{ at: '.setContentIntent', say: 'Someone taps the card. Android opens our note: `wash://now`. The app starts, and our JS gets the link.', vars: { 'on the screen': 'our app, wash://now' } }]
            : []),
      ],
      View: ({ values, index, isLast }) => {
        const opened = values.person === 'Taps the arrow' && isLast;
        const inApp = values.person === 'Taps the card' && isLast;
        const shown = index >= 10;
        return (
          <Phone os="android" title={inApp ? 'Wash room' : undefined} label="Phone of the person" height={190}>
            {inApp ? (
              <Item title="Machine 4" sub="Ready in 12 min" tone="good" />
            ) : shown ? (
              <div className="-m-3 flex-1 bg-muted p-3">
                <NoteCard app="Wash room" open={opened} bare>
                  <div className="pb-1 text-sm font-semibold">Ready in 12 min</div>
                  {opened && <div className="h-2 overflow-hidden rounded-full bg-(--pic-blue)/25"><div className="h-full w-3/4 bg-(--pic-blue)" /></div>}
                </NoteCard>
              </div>
            ) : (
              <div className="grid flex-1 place-items-center text-center text-soft">Nothing in the shade yet</div>
            )}
          </Phone>
        );
      },
      more: {
        title: 'How does a push get to this function?',
        body: 'The push must be a **data message**: only `data`, no `notification`, and `priority: "high"` for Android. Then your JS runs, even if the app was closed: Android starts JS **without a screen**, and that is called Headless JS. This handler belongs in `index.js`, outside every component. It has about a minute. `NativeWash` is a small native module that calls `showWash`. An agent has to write it, because the known library `react-native-notify-kit` has no setting for your own layout.',
        lang: 'js',
        code: `// index.js
setBackgroundMessageHandler(getMessaging(), async (message) => {
  const { minutes, step } = message.data;
  await NativeWash.show(Number(minutes), Number(step));
});`,
      },
      simulated: 'Kotlin can’t run in a browser. We show the lines in the order they run on a phone. Two things are left out, because you know them: making the channel, and asking if notifications are allowed.',
    }),
    {
      kind: 'guess',
      title: 'Is it possible?',
      intro: 'Four wishes from a team. What would you tell them?',
      questions: [
        {
          ask: 'Someone closed the app by swiping it away from the recent apps. Now your server sends a **data message** with high priority. Normally, what happens on Android?',
          right: 1,
          options: [
            ['Nothing, because the app is closed', 'A swipe closes the screen. Android can still start your JS for a push. But if someone presses **Force stop** in Settings, nothing comes until they open the app again.'],
            ['JS starts without a screen, calls Kotlin, and your card appears', 'That is Headless JS. Some phones are stricter with closed apps to save battery, so test this on several real ones.'],
            ['The app opens and shows your card', 'No screen opens. The person only sees the new card in the shade.'],
          ],
        },
        {
          ask: '“Put a text field and a list of our React components in the card.” Which part works?',
          right: 2,
          options: [
            ['The React components, if they are simple', 'Another program draws the shade. It knows only Android’s own layouts, not React.'],
            ['The text field', '`EditText`, Android’s text field, isn’t on the list for RemoteViews. Android has its own reply field for notifications. That is the next lesson.'],
            ['Neither. But texts, pictures, buttons and a progress bar work', 'RemoteViews allows a short list, like `TextView`, `ImageView`, `Button`, `ProgressBar` and `LinearLayout`.'],
          ],
        },
        {
          ask: '“Make it look the same on iPhone.” What is the honest answer?',
          right: 0,
          options: [
            ['Only after a long press, and it is a second project in Swift', 'It is called a notification content extension. It is a separate **target**, a small program inside your app. The push must carry the `category` that belongs to it.'],
            ['Yes, iOS can use the same XML layout', 'XML layouts are only for Android. On iPhone it is a new screen, written in Swift.'],
            ['Yes, and iOS even lets you change the banner', 'The banner always looks like Apple’s. You can only add to the big view that opens after a long press.'],
          ],
        },
        {
          ask: '“Android 16 has Live Updates, the cards that stay on top. Let’s use our own layout there.” What happens?',
          right: 1,
          options: [
            ['It works, Live Updates are for custom layouts', 'It is the other way around. Android wants all Live Updates to look alike.'],
            ['It stays a normal notification', 'A Live Update must **not** have a custom layout. That is a rule in the docs. Use the ready style with a progress bar for it.'],
            ['The app crashes', 'Nothing crashes. Your card is only not moved up. That makes it hard to notice.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro:
        'Now the JS side. A doctor’s app tells you how many people are before you. The server sends `{ data: { place: "3", doctor: "Dr. Bloom" } }`. The Kotlin module wants `place` as a **number**. Fill the gaps, then press **Send a push** in the phone.',
      file: 'index.js',
      lang: 'js',
      code: `
import {
  getMessaging,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import NativeQueueNote from './specs/NativeQueueNote';

setBackgroundMessageHandler(getMessaging(), async (message) => {
  const { place, doctor } = message.[[part]];
  [[wait]] NativeQueueNote.show([[convert]](place), doctor);
});`,
      gaps: {
        part: {
          answer: 'data',
          hint: 'Which part of the push holds your own values? Its name is also in “… message”.',
          say: (v) => (v === 'notification' ? 'With a `notification` part, Android would draw a plain card itself. Your own values are in the other part.' : undefined),
        },
        wait: {
          answer: 'await',
          alts: ['return'],
          hint: '`show` gives a promise. When this function ends, Android may stop JS. Which word makes it stay until the card is there?',
          say: (v) => (v === 'async' ? '`async` marks a function. To wait for a promise, you need its partner.' : undefined),
        },
        convert: {
          answer: 'Number',
          alts: ['parseInt', '+', 'parseFloat'],
          hint: 'Values in a push are always **text**, even `"3"`. Which JS function turns text into a number?',
          say: (v) => (v === 'String' ? 'It already is text. Kotlin wants a number.' : v === 'Int' || v === 'int' ? 'That is the Kotlin word. JS has only one kind of number, and the function has its name.' : undefined),
        },
      },
      wrong: { part: 'data', wait: 'await', convert: 'String' },
      run: {
        env: 'rn',
        support,
        preview: `
import * as RN from 'react-native';
function Preview() {
  const [, draw] = React.useState(0);
  const [place, setPlace] = React.useState(3);
  React.useEffect(() => {
    const again = () => draw((n) => n + 1);
    note.watchers.add(again);
    return () => { note.watchers.delete(again); };
  }, []);
  const failed = cloud.state.startsWith('failed');
  return (
    <RN.View style={{ flex: 1, paddingTop: 52, paddingHorizontal: 14, backgroundColor: '#dfe5f2' }}>
      <RN.Text style={{ color: '#4a5570', marginBottom: 8 }}>The app is closed</RN.Text>
      {note.shown ? (
        <RN.View style={{ backgroundColor: '#fff', borderRadius: 18, padding: 14, gap: 8 }}>
          <RN.Text style={{ fontSize: 13, color: '#4a5570' }}>Waiting room · now</RN.Text>
          <RN.Text style={{ fontSize: 17, fontWeight: '600', color: '#1c2440' }}>{note.shown.place} people before you</RN.Text>
          <RN.View style={{ flexDirection: 'row', gap: 6 }}>
            {[1, 2, 3, 4].map((i) => (
              <RN.View key={i} style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: i <= note.shown.place ? '#2f6fed' : '#dbe2f0' }} />
            ))}
          </RN.View>
          <RN.Text style={{ color: '#4a5570' }}>{note.shown.doctor}</RN.Text>
        </RN.View>
      ) : (
        <RN.Text style={{ color: '#4a5570' }}>No notifications</RN.Text>
      )}
      {failed ? <RN.Text style={{ color: '#b3261e', marginTop: 10 }}>{cloud.state}</RN.Text> : null}
      <RN.View style={{ flex: 1 }} />
      <RN.Pressable
        onPress={() => { cloud.push({ data: { place: String(place), doctor: 'Dr. Bloom' } }); setPlace(place > 1 ? place - 1 : 3); }}
        style={{ backgroundColor: '#1c2440', borderRadius: 12, padding: 14, marginBottom: 30 }}
      >
        <RN.Text style={{ color: '#fff', textAlign: 'center' }}>Send a push</RN.Text>
      </RN.Pressable>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'The push reaches the Kotlin module',
            run: async (t) => {
              await t.eval("void cloud.push({ data: { place: '3', doctor: 'Dr. Bloom' } })");
              await t.advance(300);
              const state = String(await t.eval('cloud.state'));
              t.expect(!state.startsWith('failed'), `The handler stopped with an error, and no card was shown: ${state.replace('failed: ', '')}.`);
              const shown = await t.eval('note.shown && `${note.shown.place}, ${note.shown.doctor}`');
              t.expect(shown === '3, Dr. Bloom', `The card should show 3 and Dr. Bloom. It got: ${String(shown ?? 'nothing')}.`);
            },
          },
          {
            name: 'It waits until the card is shown',
            run: async (t) => {
              await t.eval("void cloud.push({ data: { place: '2', doctor: 'Dr. Bloom' } })");
              await t.advance(50);
              t.expect((await t.eval('cloud.state')) !== 'finished', 'Your function ended before the card was shown. Android may stop JS then, and the card never comes.');
            },
          },
        ],
      },
      passed: 'Right. The push has only `data`, the text became a number, and the function stays awake until the card is there.',
    },
    {
      kind: 'text',
      title: 'Now write it yourself',
      task:
        'A swimming pool shows how many of its 8 lanes are free. Make two layouts called `small` (from `R.layout.pool_small`) and `big` (from `R.layout.pool_big`). In **both**, the text `R.id.title` says for example “3 lanes free”. In `big`, the bar `R.id.bar` goes to 8 and shows `free`. Then finish the builder: Android’s frame with `DecoratedCustomViewStyle`, both layouts, and `tap` for a tap.',
      file: 'PoolNotifier.kt',
      lang: 'kotlin',
      starter: `fun showPool(context: Context, free: Int, tap: PendingIntent) {
  // 1. the small layout, with its text


  // 2. the big layout, with its text and its bar


  val note = NotificationCompat.Builder(context, "pool")
    .setSmallIcon(R.drawable.ic_wave)
    // 3. the frame, both layouts, the tap

    .build()
  NotificationManagerCompat.from(context).notify(4, note)
}
`,
      answer: `fun showPool(context: Context, free: Int, tap: PendingIntent) {
  val small = RemoteViews(context.packageName, R.layout.pool_small)
  small.setTextViewText(R.id.title, "$free lanes free")

  val big = RemoteViews(context.packageName, R.layout.pool_big)
  big.setTextViewText(R.id.title, "$free lanes free")
  big.setProgressBar(R.id.bar, 8, free, false)

  val note = NotificationCompat.Builder(context, "pool")
    .setSmallIcon(R.drawable.ic_wave)
    .setStyle(NotificationCompat.DecoratedCustomViewStyle())
    .setCustomContentView(small)
    .setCustomBigContentView(big)
    .setContentIntent(tap)
    .build()
  NotificationManagerCompat.from(context).notify(4, note)
}
`,
      alts: [
        `fun showPool(context: Context, free: Int, tap: PendingIntent) {
  val words = "\${free} lanes free"
  val big = RemoteViews(context.packageName, R.layout.pool_big).apply {
    setProgressBar(R.id.bar, 8, free, false)
    setTextViewText(R.id.title, words)
  }
  val small: RemoteViews = RemoteViews(context.getPackageName(), R.layout.pool_small).apply {
    setTextViewText(R.id.title, words)
  }
  val note = NotificationCompat.Builder(context, "pool")
    .setContentIntent(tap)
    .setCustomBigContentView(big).setCustomContentView(small)
    .setStyle(NotificationCompat.DecoratedCustomViewStyle())
    .setSmallIcon(R.drawable.ic_wave)
    .build()
  NotificationManagerCompat.from(context).notify(4, note)
}`,
        `fun showPool(context: Context, free: Int, tap: PendingIntent) {
  val small = RemoteViews(context.packageName, R.layout.pool_small)
  val big = RemoteViews(context.packageName, R.layout.pool_big)
  small.setTextViewText(R.id.title, free.toString() + " lanes free")
  big.setTextViewText(R.id.title, free.toString() + " lanes free")
  big.setProgressBar(R.id.bar, 8, free, false)
  val note = NotificationCompat.Builder(context, "pool")
    .setSmallIcon(R.drawable.ic_wave)
    .setStyle(NotificationCompat.DecoratedCustomViewStyle())
    .setCustomContentView(small)
    .setCustomBigContentView(big)
    .setContentIntent(tap)
    .build()
  NotificationManagerCompat.from(context).notify(4, note)
}`,
        `fun showPool(context: Context, free: Int, tap: PendingIntent) {
  val app = context.packageName
  val words = free.toString() + " lanes free"
  val small = RemoteViews(app, R.layout.pool_small)
  val big = RemoteViews(app, R.layout.pool_big)
  for (layout in listOf(small, big)) {
    layout.setTextViewText(R.id.title, words)
  }
  with(big) { setProgressBar(R.id.bar, 8, free, false) }
  val note = NotificationCompat.Builder(context, "pool")
    .setSmallIcon(R.drawable.ic_wave)
    .setStyle(NotificationCompat.DecoratedCustomViewStyle())
    .setCustomContentView(small)
    .setCustomBigContentView(big)
    .setContentIntent(tap)
    .build()
  NotificationManagerCompat.from(context).notify(4, note)
}`,
      ],
      wrong: [
        `fun showPool(context: Context, free: Int, tap: PendingIntent) {
  val small = RemoteViews(context.packageName, R.layout.pool_small)
  small.setTextViewText(R.id.title, "free lanes free")
  val big = RemoteViews(context.packageName, R.layout.pool_big)
  big.setTextViewText(R.id.title, "free lanes free")
  big.setProgressBar(R.id.bar, 8, free, false)
  val note = NotificationCompat.Builder(context, "pool")
    .setSmallIcon(R.drawable.ic_wave)
    .setStyle(NotificationCompat.DecoratedCustomViewStyle())
    .setCustomContentView(small)
    .setCustomBigContentView(big)
    .setContentIntent(tap)
    .build()
  NotificationManagerCompat.from(context).notify(4, note)
}`,
        `fun showPool(context: Context, free: Int, tap: PendingIntent) {
  val small = RemoteViews(context.packageName, R.layout.pool_small)
  small.setTextViewText(R.id.title, "$free lanes free")
  val big = RemoteViews(context.packageName, R.layout.pool_big)
  big.setTextViewText(R.id.title, "$free lanes free")
  big.setProgressBar(R.id.bar, free, 8, false)
  val note = NotificationCompat.Builder(context, "pool")
    .setSmallIcon(R.drawable.ic_wave)
    .setStyle(NotificationCompat.DecoratedCustomViewStyle())
    .setCustomContentView(small)
    .setCustomBigContentView(big)
    .setContentIntent(tap)
    .build()
  NotificationManagerCompat.from(context).notify(4, note)
}`,
        `fun showPool(context: Context, free: Int, tap: PendingIntent) {
  val small = RemoteViews(context.packageName, R.layout.pool_small)
  small.setTextViewText(R.id.title, "$free lanes free")
  val big = RemoteViews(context.packageName, R.layout.pool_big)
  big.setTextViewText(R.id.title, "$free lanes free")
  big.setProgressBar(R.id.bar, 8, free, false)
  val note = NotificationCompat.Builder(context, "pool")
    .setSmallIcon(R.drawable.ic_wave)
    .setCustomContentView(small)
    .setCustomBigContentView(big)
    .build()
  NotificationManagerCompat.from(context).notify(4, note)
}`,
      ],
      hints: [
        'A layout is made like this: `val small = RemoteViews(context.packageName, R.layout.pool_small)`. Do the same for `big`.',
        'Words: `small.setTextViewText(R.id.title, "$free lanes free")`. The bar: `big.setProgressBar(R.id.bar, 8, free, false)`. The highest number comes first.',
        'In the builder: `.setStyle(NotificationCompat.DecoratedCustomViewStyle())`, then `.setCustomContentView(small)` and `.setCustomBigContentView(big)`.',
        'The last line of the builder is `.setContentIntent(tap)`.',
      ],
      checks: [
        { name: 'The brackets match', test: (text) => balanced(noComments(text)) || 'Not complete yet. A `{` or `(` has no partner.' },
        {
          name: LAYOUTS,
          test: (text) => {
            for (const name of ['small', 'big']) {
              const made = layoutOf(text, name);
              if (!made) return `Make the layout \`${name}\`: \`val ${name} = RemoteViews(…, …)\`.`;
              if (made.layout !== `R.layout.pool_${name}`) return `\`${name}\` uses \`${made.layout || 'no layout'}\`. It should use \`R.layout.pool_${name}\`.`;
              if (!/^context\s*\.\s*(packageName|getPackageName\s*\(\s*\))$/.test(made.pack)) return '`RemoteViews` first wants the name of your app: `context.packageName`.';
            }
            return true;
          },
        },
        {
          name: FILLED,
          test: (text) => {
            for (const name of ['small', 'big']) {
              const words = argsOf(text, name, 'setTextViewText');
              if (!words) return `\`${name}\` has no words yet. Use \`setTextViewText(R.id.title, …)\` on it.`;
              const said = checkWords(name, words);
              if (said !== true) return said;
            }
            const bar = argsOf(text, 'big', 'setProgressBar');
            if (!bar) return 'The bar is missing in `big`. Use `setProgressBar(R.id.bar, …)`.';
            if (bar[0] !== 'R.id.bar') return 'First say which bar you mean: `R.id.bar`.';
            if (bar[1] === 'free' && bar[2] === '8') return 'The order is turned around. First the highest number, 8, then where it is now, `free`.';
            if (bar[1] !== '8' || bar[2] !== 'free') return 'The bar should go to 8 and stand at `free`.';
            return bar[3] === 'false' || 'The last value is `false`: we know how far the bar is, so no endless animation.';
          },
        },
        {
          name: FRAME,
          test: (text) => {
            const [small, big, style] = [inBuilder(text, 'setCustomContentView'), inBuilder(text, 'setCustomBigContentView'), inBuilder(text, 'setStyle')];
            if (small === 'big' || big === 'small') return 'They are swapped. `setCustomContentView` is for the small one, `setCustomBigContentView` for the opened one.';
            if (small !== 'small') return 'Hand over the small layout in the builder, above `.build()`: `.setCustomContentView(small)`.';
            if (big !== 'big') return 'Hand over the big layout too: `.setCustomBigContentView(big)`.';
            return /^(NotificationCompat\s*\.\s*)?DecoratedCustomViewStyle\s*\(\s*\)$/.test(style ?? '') || 'Ask for Android’s frame with `.setStyle(NotificationCompat.DecoratedCustomViewStyle())`. Without it, phones older than Android 12 show your layout with no header.';
          },
        },
        { name: TAP, test: (text) => inBuilder(text, 'setContentIntent') === 'tap' || 'A tap does nothing yet. Add `.setContentIntent(tap)` to the builder.' },
      ],
      View: ({ passed }) => {
        const has = (name: string) => passed.includes(name);
        return (
          <Phone os="android" label="Phone with the pool notification" height={215}>
            <div className="-m-3 grid flex-1 content-start gap-3 bg-muted p-3">
              <NoteCard app={has(FRAME) ? 'City pool' : 'No frame yet'} icon={Waves} open bare>
                {has(LAYOUTS) && has(FILLED) ? (
                  <>
                    <div className="pb-1.5 text-sm font-semibold">3 lanes free</div>
                    <div className="h-2 overflow-hidden rounded-full bg-(--pic-blue)/25">
                      <div className="h-full w-3/8 bg-(--pic-blue)" />
                    </div>
                  </>
                ) : (
                  <div className="py-1 text-sm opacity-75">{has(LAYOUTS) ? 'Two empty layouts' : 'Nothing to show'}</div>
                )}
              </NoteCard>
              <div className="text-center">
                <Badge tone={has(TAP) ? 'good' : 'warn'}>{has(TAP) ? 'A tap opens the pool' : 'A tap does nothing'}</Badge>
              </div>
            </div>
          </Phone>
        );
      },
      passed: 'You wrote the whole Kotlin part of a custom notification. When an agent sends you one, look for these: two layouts, the frame, and the tap.',
      simulated: 'We read your Kotlin and look for the right parts. We don’t compile it. The two XML files are not shown.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Show ferry news on iPhones too',
        body: 'Our own ferry card is only for Android, so iPhones showed **nothing**. I added a title and a text to the push. Tested on an iPhone with the app closed: the banner is there.',
      },
      file: 'server/ferryNews.js',
      lang: 'js',
      diff: `
  export async function sendFerryNews(token, ferry) {
    await getMessaging().send({
      token,
+     notification: {
+       title: 'Harbour ferry',
+       body: \`Leaves in \${ferry.minutes} min\`,
+     },
      data: {
        boat: ferry.boat,
        minutes: String(ferry.minutes),
      },
      android: { priority: 'high' },
    });
  }`,
      bug: {
        line: ['notification: {', "title: 'Harbour ferry'", 'Leaves in $'],
        ask: 'Think about an **Android** phone with the app closed. Which new line causes trouble there?',
        why: 'This part goes to **every** phone. On Android it means: “system, draw a plain card yourself”. Your own code runs as well and draws the ferry card.',
        miss: 'That line was there before, and it works. Which new part does Android also read?',
        missAt: {
          'minutes: String(ferry.minutes)': 'This is right. Values in `data` must be text.',
          "priority: 'high'": 'This is needed. It lets the push wake a sleeping phone, so your card comes in time.',
        },
      },
      questions: [
        {
          ask: 'What do people with Android and a closed app see now?',
          right: 2,
          options: [
            ['Only the plain card', 'Android draws the plain one. But React Native Firebase also runs your background handler, and that draws your own.'],
            ['Only the ferry card, as before', 'The new part tells Android to draw a card too. It doesn’t know that you already do that.'],
            ['Two cards for the same ferry', 'One from Android, and one from your code. People think two ferries are leaving.'],
          ],
        },
        {
          ask: 'Why didn’t the agent notice?',
          right: 0,
          options: [
            ['It tested only on an iPhone', 'There is no ferry card on iPhone, so one banner is all you see there.'],
            ['Two cards show up only on old Androids', 'It happens on every version, when the app isn’t open.'],
            ['Firebase needs a day to change the format', 'A push has no memory. The next one already uses the new format.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 1,
          options: [
            ['Remove `data`', 'Then your ferry card has no minutes and no boat.'],
            ['Put the title and the text in `apns.payload.aps.alert`', '`apns` is read only for Apple phones. Android sees the same data message as before.'],
            ['Let the Kotlin code delete the plain card', 'People may already have seen and heard both. It is better not to send it.'],
          ],
        },
      ],
      takeaway: 'a push for a custom card must stay a **pure data message** on Android. When you see `notification` at the top level, ask: **“who draws the card now?”**',
    },
  ],
  recap: {
    points: [
      'On Android you can draw the inside of a notification. Since Android 12 the frame always belongs to the system.',
      'You need two layouts: small (sometimes only 48 dp high) and opened. Ask for Android’s own text styles (the names start with `TextAppearance.Compat`), so the text can be read in dark mode too.',
      'On iPhone, your own drawing shows only after a long press. It is a separate program: a notification content extension.',
      'The push must have only `data` on Android, with high priority. Then your JS runs, even with a closed app, and calls Kotlin.',
      'First ask if a ready style is enough: big picture, long text, progress bar, chat. Those look right on every phone. And Live Updates refuse your own layout.',
    ],
    explain: {
      ask: 'A designer shows you a colourful notification, full of buttons, edge to edge. “Can we build this?” What do you say?',
      answer:
        'Partly. On Android we can draw our own content, but the system keeps its frame with the icon, the app name and the arrow, and it gives us little height. On iPhone the banner stays Apple’s, and our drawing shows only after a long press. That means Kotlin, Swift, and testing on many phones. I would first try a ready style, because it looks right everywhere. If we really need our own, let’s design one small box with one message in it.',
    },
    sources: [
      { title: 'Android docs: Custom notification layouts', url: 'https://developer.android.com/develop/ui/views/notifications/custom-notification' },
      { title: 'Android docs: Changes in Android 12', url: 'https://developer.android.com/about/versions/12/behavior-changes-12' },
      { title: 'Android docs: RemoteViews and what it allows', url: 'https://developer.android.com/reference/android/widget/RemoteViews' },
      { title: 'Android docs: Rules for Live Updates', url: 'https://developer.android.com/develop/ui/views/notifications/live-update' },
      { title: 'Apple docs: Customizing notifications', url: 'https://developer.apple.com/documentation/usernotificationsui/customizing-the-appearance-of-notifications' },
      { title: 'React Native Firebase: Background messages', url: 'https://rnfirebase.io/messaging/usage' },
    ],
    versions:
      'Checked in December 2026 with Android 17 and iOS 27. **The icon on the card:** the docs call it the “app icon”. Android 17 has a new wish, `EXTRA_PREFER_SMALL_ICON`, for “the small icon instead of the launcher app icon”. The docs don’t list which phone shows which one, and phone makers change the shade. So make both icons good, and look at several real phones.',
  },
};
