import { useState, type ReactNode } from 'react';
import { Btn, cn, DataTable, Item, Note, Panel, Phone, Rich, Row, Sides, type Tone } from '../../kit';
import type { Driver } from '../../engine/driver';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- small pictures ---------- */

/** A widget on a home screen. */
function Tile({ name, big, small, tone, className }: { name: string; big: ReactNode; small?: ReactNode; tone?: Tone; className?: string }) {
  return (
    <div className={cn('grid gap-1', className)}>
      <div className={cn('grid content-center gap-0.5 rounded-2xl border px-3.5 py-2.5 shadow-sm', tone === 'bad' ? 'border-bad-line bg-bad-bg' : tone === 'good' ? 'border-good-line bg-good-bg' : 'bg-card')}>
        <span className="text-base leading-tight font-semibold">{big}</span>
        {small && <span className="text-xs text-soft">{small}</span>}
      </div>
      <span className="text-center text-xs text-soft">{name}</span>
    </div>
  );
}
const Icons = ({ rows = 1 }: { rows?: number }) => (
  <div aria-hidden className="mt-auto grid grid-cols-4 gap-3 px-1 pb-1">
    {Array.from({ length: rows * 4 }, (_, i) => (
      <div key={i} className="aspect-square rounded-xl bg-muted" />
    ))}
  </div>
);

/* ---------- watch ---------- */

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const EVERY = 3;
/** The day the first pictures were made for. */
const FIRST = 1;
const plan = (left: number) => (left <= 0 ? 'Water today' : left === 1 ? 'Water tomorrow' : `Water in ${left} days`);

function Watch({ done }: WatchProps) {
  const [day, setDay] = useState(0);
  const [open, setOpen] = useState(false);
  const [waited, setWaited] = useState(false);
  const [due, setDue] = useState(FIRST);
  const watered = due !== FIRST;
  const today = DAYS[day % 7];

  const wait = () => {
    setDay(day + 1);
    setWaited(true);
    if (watered) done();
  };
  const toggle = () => {
    if (open) {
      setOpen(false);
      if (waited) done();
      return;
    }
    setOpen(true);
    setDue(day + EVERY);
  };

  const story = open
    ? 'You watered the fern. The app saves it. Then it tells **only the second widget**: “please redraw”. Go home and compare.'
    : watered
      ? 'Same app, same fern. The first widget still shows a picture from **before** you watered. Nobody told it. The second one got new pictures.'
      : waited
        ? 'A day went by and the text changed. But the app is **closed**. The phone had a picture ready for each day, and it swapped them.'
        : 'Two widgets of one plant app. The app itself is closed. Let a day pass, and watch the widgets.';

  return (
    <Sides>
      <div className="grid min-w-0 content-start gap-3">
        <Phone label="Phone" height={318} title={open ? 'Plants' : undefined}>
          {open ? (
            <>
              <Item title="Fern" sub="Watered just now" tone="good" />
              <Item title="Next time" sub={DAYS[(day + EVERY) % 7]} />
            </>
          ) : (
            <>
              <div className="text-center text-base font-semibold">{today}</div>
              <Tile name="1. Nobody tells it" big={plan(FIRST - day)} small="Fern" tone={watered ? 'bad' : undefined} />
              <Tile name="2. The app tells it" big={plan(due - day)} small="Fern" tone={watered ? 'good' : undefined} />
              <Icons />
            </>
          )}
        </Phone>
        <Row className="justify-center">
          <Btn variant={waited ? 'outline' : 'primary'} onClick={wait} disabled={open}>
            Let a day pass
          </Btn>
          <Btn variant={waited ? 'primary' : 'outline'} onClick={toggle}>
            {open ? 'Go to the home screen' : 'Water it in the app'}
          </Btn>
        </Row>
      </div>
      <div className="grid min-w-0 content-start gap-4">
        <Note live tone={watered && !open ? 'warn' : 'plain'} className="min-h-[122px]">
          <Rich>{`**The app is ${open ? 'open' : 'closed'}.** ${story}`}</Rich>
        </Note>
        <DataTable
          label="What works where"
          head={['', 'iPhone', 'Android']}
          rows={[
            [<b key="a" className="font-medium">Home screen</b>, 'Yes', 'Yes'],
            [<b key="b" className="font-medium">Lock screen</b>, 'iOS 16 and up', 'Some tablets and phones'],
            [<b key="c" className="font-medium">Buttons</b>, 'iOS 17 and up', 'Yes'],
            [<b key="d" className="font-medium">Made with</b>, 'SwiftUI', 'RemoteViews or Glance'],
          ]}
        />
      </div>
    </Sides>
  );
}

/* ---------- write ---------- */

const BOX = `
// The shared box, and the button "please redraw". On a phone this is a small native module.
const box = {
  card: null,
  shown: null,
  redraws: 0,
  onRedraw: null,
  read() { return box.card ? { ...box.card } : null; },
  write(card) { box.card = { ...card }; },
  redraw() {
    box.redraws += 1;
    box.shown = box.read();
    if (box.onRedraw) box.onRedraw();
  },
};
`;

type Card = { title?: string; link?: string } | null;
const ADA = { name: 'Ada' };
const BOOKS = [
  { id: 4, title: 'The Tall Ship', daysLeft: 9 },
  { id: 7, title: 'Bees at Night', daysLeft: 2 },
  { id: 9, title: 'Soup for Six', daysLeft: 5 },
];
const shown = async (t: Driver) => (await t.eval('box.shown')) as Card;
const wants = async (t: Driver, title: string, link: string, when: string) => {
  const card = await shown(t);
  if (!card) {
    const saved = (await t.eval('box.card')) as Card;
    t.fail(saved ? `${when} You saved a card, but nobody asked for a new picture. Call \`box.redraw()\`.` : `${when} The box is still empty.`);
  }
  t.expect(card?.title === title, `${when} The widget should say “${title}”. It says “${String(card?.title)}”.`);
  t.expect(card?.link === link, `${when} A tap should open “${link}”. It opens “${String(card?.link)}”.`);
};

/* ---------- lesson ---------- */

const FERRIES = ['9:00', '9:40', '10:20'];
const FROM = ['now', '9:00', '9:40'];

export const lesson: Lesson = {
  id: 'widgets',
  goal: 'explain what runs in a widget and what doesn’t, and keep its picture fresh, private and useful.',
  words: [
    ['Widget', 'A small picture of your app on the home screen or lock screen. The phone shows it, not your app.'],
    ['Extension', 'A small extra program that is shipped inside your app. An iPhone widget is one.'],
    ['Timeline', 'iPhone: a list of ready-made pictures, each with the time when it should appear.'],
    ['App Group', 'iPhone: a shared box. Your app and its extensions can both read and write it.'],
    ['RemoteViews', 'Android: a description of a small screen that your app sends to the home screen. **Glance** is a newer way to write one.'],
    ['Reload budget', 'How often per day iOS lets your widget make new pictures.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'A picture, not a tiny app',
      intro: 'This home screen has two widgets of the same plant app. Press **Let a day pass**. Then **water it in the app**, and go back to the home screen.',
      View: Watch,
      takeaway: 'A widget is a **picture that the phone shows**. Your React app isn’t running in it. You prepare the pictures, and when something changes, your app must say: “please redraw”.',
      simulated: 'This is a model. On a real phone the system decides the exact moment of a change. Android has no list of pictures for later: there, your app sends one new picture at a time.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'The iPhone part of a ferry widget. It is Swift, and an agent will usually write it. You should be able to **read** it. It is 8:30, and the app is closed.',
      file: 'FerryWidget.swift',
      lang: 'swift',
      code: `
struct FerryProvider: TimelineProvider {
  func getTimeline(in context: Context,
      completion: @escaping (Timeline<FerryEntry>) -> Void) {
    let box = UserDefaults(suiteName: "group.com.example.ferry")
    let all = box?.array(forKey: "ferries") as? [Date] ?? []
    let next = all.filter { $0 > .now }

    if next.isEmpty {
      let hello = FerryEntry(date: .now, ferry: nil)
      completion(Timeline(entries: [hello], policy: .never))
      return
    }

    var entries: [FerryEntry] = []
    var showFrom = Date.now
    for ferry in next {
      entries.append(FerryEntry(date: showFrom, ferry: ferry))
      showFrom = ferry
    }
    completion(Timeline(entries: entries, policy: .after(showFrom)))
  }
}`,
      controls: { box: choice('What is in the shared box?', ['Three ferries', 'Nothing yet']) },
      frames: ({ box }) => {
        const start = [
          { at: 'func getTimeline', say: 'iOS starts our small widget program for a moment and asks: “Which pictures should I show, and when?”', vars: { app: 'closed', pictures: '0' } },
          { at: 'UserDefaults(suiteName', say: 'We open the **shared box**, the App Group. The widget is a separate program, so it can’t see the normal storage of the app. The app put the ferries here.', vars: { app: 'closed', pictures: '0' } },
        ];
        if (box === 'Nothing yet')
          return [
            ...start,
            { at: 'let all = box?', say: 'The box is empty. Maybe the person opened the app once, but never picked a ferry. `?? []` means: then use an empty list.', vars: { all: 'empty', pictures: '0' } },
            { at: 'if next.isEmpty', say: 'No ferries. This is the **empty state**, and many people see it first. So it needs its own picture.', vars: { next: 'empty', pictures: '0' } },
            { at: 'let hello', say: 'One picture without a ferry. The drawing code turns it into “Open the app to pick a ferry”.', vars: { next: 'empty', pictures: '1' } },
            { at: 'policy: .never', say: '`.never` means: don’t ask again by yourself. Our app will say “please redraw” when there is something to show.', vars: { pictures: '1', 'asks again': 'when the app says so' } },
          ];
        return [
          ...start,
          { at: 'let next = all.filter', say: 'We keep only the ferries that haven’t left yet. All three are still to come.', vars: { next: '9:00, 9:40, 10:20', pictures: '0' } },
          { at: 'entries.append', say: 'The first picture says “9:00”. Its `date` is the moment it should **appear**, and that is now.', vars: { picture: '9:00', 'show from': 'now', pictures: '1' } },
          { at: 'showFrom = ferry', say: 'The next picture should appear when this ferry has left. So we remember 9:00.', vars: { showFrom: '9:00', pictures: '1' } },
          { at: 'entries.append', say: 'The loop goes on: “9:40” appears at 9:00, and “10:20” appears at 9:40.', vars: { pictures: '3' } },
          { at: 'policy: .after(showFrom)', say: 'We hand over all three. iOS swaps them on time, with no code of ours running. `.after` says: ask me again after 10:20.', vars: { pictures: '3', 'asks again': 'after 10:20' } },
        ];
      },
      View: ({ values, index, frame }) => {
        const count = values.box === 'Nothing yet' ? (index >= 4 ? 1 : 0) : Number(frame.vars?.pictures ?? 0);
        return (
          <Panel title="Pictures iOS keeps">
            <div className="grid min-h-[142px] content-start gap-2">
              {count === 0 && <span className="text-sm text-soft">None yet.</span>}
              {values.box === 'Nothing yet'
                ? count > 0 && <Item title="Open the app to pick a ferry" sub="From now on" tone="info" />
                : FERRIES.slice(0, count).map((time, i) => <Item key={time} title={`Next ferry ${time}`} sub={`Show it from ${FROM[i]}`} tone={i === 0 ? 'good' : undefined} />)}
            </div>
          </Panel>
        );
      },
      more: {
        title: 'Can I do this without Swift and Kotlin?',
        body: 'Mostly, yes. These libraries were all updated in 2026. **expo-widgets** (iPhone, and Android if you turn it on; it needs the `expo` package) and **voltra** (both, also without Expo) let you write the layout in JSX and make real native widgets from it. You use their special parts, not `View` and `Text`. **react-native-android-widget** draws your layout as an image and shows that. **@bacons/apple-targets** is for Expo projects: it adds the iPhone program, and you still write the Swift. Below is the same list of pictures with expo-widgets. Lists for later work only on iPhone there. On Android you send one picture with `updateSnapshot`.',
        lang: 'js',
        code: `FerryWidget.updateTimeline([
  { date: new Date(), props: { ferry: '9:00' } },
  { date: at('9:00'), props: { ferry: '9:40' } },
  { date: at('9:40'), props: { ferry: '10:20' } },
]);`,
      },
      simulated: 'Swift can’t run in a browser. We show the lines in the order they would run. Two short functions, for the preview and the grey first picture, are left out.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'A football app wants its iPhone widget to load the score **every minute**, all day, while the app is closed. What happens?',
          right: 1,
          options: [
            ['It works, but it needs a fast server', 'The server isn’t the problem. iOS decides how often a widget may run.'],
            ['After a while iOS stops saying yes, and the score gets old', 'A widget that people look at often gets about 40 to 70 reloads a day. That is one every 15 to 60 minutes. For a live score, use a Live Activity.'],
            ['iOS closes the app', 'Your app isn’t even running. Only the widget has to wait.'],
          ],
        },
        {
          ask: 'On Android an agent writes `updatePeriodMillis="60000"`. That is one minute. How often does Android ask for a new picture?',
          right: 2,
          options: [
            ['Every minute', 'Android doesn’t accept such a small number. It would empty the battery.'],
            ['Never, the app won’t build', 'It builds. The number is quietly not respected, so you only notice on the phone.'],
            ['At most every 30 minutes', 'That is the smallest step here. **WorkManager**, Android’s tool for background jobs, can go down to about 15 minutes.'],
          ],
        },
        {
          ask: 'An iPhone widget has a round button, “Done”. The app is closed. The person taps the button. What happens?',
          right: 0,
          options: [
            ['A small piece of Swift runs, and the widget gets a new picture', 'It is called an **App Intent**, and works in widgets since iOS 17. The app doesn’t open. React isn’t started, so your JS learns about it later, from the shared box.'],
            ['Your `onPress` function runs in React', 'React isn’t running. The widget is a picture with a button that the system knows.'],
            ['Nothing. Widgets can’t have buttons', 'That was true before iOS 17. Then a tap could only open the app.'],
          ],
        },
        {
          ask: 'A pizza widget shows “ready in 12:41” and counts down every second. How is that possible, with so few reloads?',
          right: 1,
          options: [
            ['It makes one picture for every second', 'Apple asks for about 5 minutes between two pictures. Seconds are far too close.'],
            ['You give the phone the end time, and the phone counts', 'SwiftUI has a special text for times. It keeps moving in a widget while your code sleeps.'],
            ['It uses `setInterval`', 'No JS keeps running in the widget, so nothing could count.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'An Android widget is described in a small XML file. This one shows which **pill** to take. People may stretch it to the side **and** down. Android should ask for a new picture every **30 minutes**. And it is private, so it must **not** appear on the lock screen: that word is the Android name for the lock screen, `keyguard`, with `not_` in front.',
      file: 'res/xml-v36/pill_widget.xml',
      lang: 'xml',
      code: `
<appwidget-provider
  xmlns:android="http://schemas.android.com/apk/res/android"
  android:minWidth="180dp"
  android:minHeight="110dp"
  android:targetCellWidth="3"
  android:targetCellHeight="2"
  android:resizeMode="horizontal|[[resize]]"
  android:updatePeriodMillis="[[period]]"
  android:initialLayout="@layout/pill_loading"
  android:widgetCategory="home_screen|[[place]]" />`,
      gaps: {
        resize: {
          answer: 'vertical',
          hint: '`horizontal` means to the side. What is the word for up and down?',
          say: (v) => (v !== 'vertical' && v.toLowerCase() === 'vertical' ? 'Right word. Android wants small letters.' : /^(up|down|both|height)$/i.test(v) ? 'Good idea, but Android has its own word. It is the opposite of `horizontal`.' : v === 'horizontal' ? 'That one is already there. Which way is still missing?' : undefined),
        },
        period: {
          answer: '1800000',
          hint: 'The name ends with “Millis”. 30 minutes, times 60 seconds, times 1000.',
          say: (v) => (v === '30' ? 'That is 30 milliseconds, less than a blink. Count in thousandths of a second.' : v === '1800' ? 'Those are seconds. Android wants milliseconds, so three more zeros.' : /[*x×]/.test(v) ? 'Right idea, but this file can’t calculate. Write the result.' : v === '180000' ? 'Almost. That is 3 minutes, so one zero is missing.' : /_|,/.test(v) ? 'Only digits here, nothing between them.' : v === '60000' ? 'That is one minute. Android would ignore it. Take 30 minutes.' : undefined),
        },
        place: {
          answer: 'not_keyguard',
          hint: 'The word for “never on the lock screen”: `not_` and then Android’s name for the lock screen.',
          say: (v) => (v !== 'not_keyguard' && /^not[-_ ]?keyguard$/i.test(v) ? 'Right word. Write it in small letters, with a `_` in the middle.' : v === 'keyguard' ? 'That says **yes** to the lock screen. Everybody who picks up the phone could read the pill.' : /lock/i.test(v) ? 'Android calls the lock screen `keyguard`.' : undefined),
        },
      },
      wrong: { resize: 'vertical', period: '1800', place: 'keyguard' },
      View: ({ right }) => (
        <Phone os="android" label="Android home screen" height={292}>
          <div className="h-[104px]">
            <Tile name="Pills" big="Blue pill, 8:00" small={right.period ? 'New picture every 30 min' : 'When does it change?'} className={right.resize ? 'w-full' : 'w-[150px]'} tone={right.period && right.resize ? 'good' : undefined} />
          </div>
          <Item title="Stretch it" sub={right.resize ? 'To the side and down' : 'Only to the side'} tone={right.resize ? 'good' : undefined} />
          <Item title="On the lock screen" sub={right.place ? 'Never' : 'Anybody could read it'} tone={right.place ? 'good' : 'bad'} />
        </Phone>
      ),
      passed: 'Right. On phones with lock screen widgets, people can put **any** widget there, unless it says no. Older versions don’t know the word `not_keyguard`. So this file goes in `xml-v36`, and a copy without that word goes in `xml`. And 30 minutes is the fastest you can ask for. Google’s advice is once an hour or less, to save battery.',
      simulated: 'We compare your words with the right ones. The home screen is a drawing.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'The JS side of a library widget. The app calls `updateWidget(user, books)` after every change. Pick one card `{ title, link }` with the rules in the comments. Save it with `box.write(card)`, then call `box.redraw()`. `box.read()` gives you the last card, or `null`. If the card is **the same as before, don’t redraw**: redraws are limited.',
      file: 'updateWidget.js',
      starter: `// user is null when nobody is logged in.
// A book looks like this: { id: 7, title: 'Bees', daysLeft: 2 }

export function updateWidget(user, books) {
  // Nobody logged in:
  //   'Log in to see your books', 'mybooks://login'
  // No books:
  //   'Nothing to bring back', 'mybooks://home'
  // Else, the book with the fewest days left:
  //   its title, 'mybooks://book/' and its id

}
`,
      answer: `function pickCard(user, books) {
  if (!user) {
    return {
      title: 'Log in to see your books',
      link: 'mybooks://login',
    };
  }
  if (books.length === 0) {
    return {
      title: 'Nothing to bring back',
      link: 'mybooks://home',
    };
  }
  const byDays = (a, b) => a.daysLeft - b.daysLeft;
  const [first] = [...books].sort(byDays);
  return {
    title: first.title,
    link: 'mybooks://book/' + first.id,
  };
}

export function updateWidget(user, books) {
  const card = pickCard(user, books);
  const old = box.read();
  const same =
    old?.title === card.title && old?.link === card.link;
  if (same) return;

  box.write(card);
  box.redraw();
}
`,
      alts: [
        `export const updateWidget = (user, books) => {
  let title = 'Log in to see your books';
  let link = 'mybooks://login';
  if (user && !books.length) {
    title = 'Nothing to bring back';
    link = 'mybooks://home';
  } else if (user) {
    let soon = books[0];
    for (const book of books) if (book.daysLeft < soon.daysLeft) soon = book;
    title = soon.title;
    link = \`mybooks://book/\${soon.id}\`;
  }
  const next = { title, link };
  if (JSON.stringify(box.read()) !== JSON.stringify(next)) {
    box.write(next);
    box.redraw();
  }
};`,
      ],
      wrong: [
        `export function updateWidget(user, books) {
  if (!user) return;
  const [first] = [...books].sort((a, b) => a.daysLeft - b.daysLeft);
  const card = first
    ? { title: first.title, link: 'mybooks://book/' + first.id }
    : { title: 'Nothing to bring back', link: 'mybooks://home' };
  if (box.read()?.link === card.link) return;
  box.write(card);
  box.redraw();
}`,
        `export function updateWidget(user, books) {
  let card = { title: 'Log in to see your books', link: 'mybooks://login' };
  if (user) {
    const [first] = [...books].sort((a, b) => a.daysLeft - b.daysLeft);
    card = first
      ? { title: first.title, link: 'mybooks://book/' + first.id }
      : { title: 'Nothing to bring back', link: 'mybooks://home' };
  }
  box.write(card);
  box.redraw();
}`,
        `export function updateWidget(user, books) {
  const card = !user
    ? { title: 'Log in to see your books', link: 'mybooks://login' }
    : books.length
      ? { title: books[0].title, link: 'mybooks://book/' + books[0].id }
      : { title: 'Nothing to bring back', link: 'mybooks://home' };
  if (box.read()?.title === card.title) return;
  box.redraw();
  box.write(card);
}`,
      ],
      hints: [
        'Do it in two parts. First decide which card it is. Then compare it with `box.read()`.',
        'The book with the fewest days left: `[...books].sort((a, b) => a.daysLeft - b.daysLeft)[0]`',
        'Compare the title and the link of both cards. `box.read()` can be `null`, so check that first.',
        'If they are the same: `return`. If not: first `box.write(card)`, then `box.redraw()`.',
      ],
      run: {
        env: 'rn',
        support: BOX,
        preview: `
import * as RN from 'react-native';
const SHELF = [
  { id: 4, title: 'The Tall Ship', daysLeft: 9 },
  { id: 7, title: 'Bees at Night', daysLeft: 2 },
  { id: 9, title: 'Soup for Six', daysLeft: 5 },
];
function Preview() {
  const [user, setUser] = React.useState({ name: 'Ada' });
  const [books, setBooks] = React.useState(SHELF);
  const [, draw] = React.useReducer((n) => n + 1, 0);
  const [opened, setOpened] = React.useState('');
  React.useEffect(() => {
    box.onRedraw = draw;
    if (typeof updateWidget === 'function') updateWidget(user, books);
    return () => { box.onRedraw = null; };
  }, [user, books]);
  const soonest = [...books].sort((a, b) => a.daysLeft - b.daysLeft)[0];
  const actions = [
    [user ? 'Bring back the next book' : 'Log in as Ada', () => {
      if (!user) setUser({ name: 'Ada' });
      else setBooks(books.length ? books.filter((b) => b !== soonest) : SHELF);
    }],
    ['Open the app, change nothing', () => setBooks([...books])],
    ['Log out', () => setUser(null)],
  ];
  return (
    <RN.View style={{ flex: 1, backgroundColor: '#dbe4ea', paddingTop: 54, paddingHorizontal: 16, paddingBottom: 26 }}>
      <RN.Pressable accessibilityRole="button" onPress={() => setOpened(box.shown ? box.shown.link : '')} style={{ backgroundColor: '#fff', borderRadius: 22, padding: 16, height: 112, justifyContent: 'center' }}>
        <RN.Text style={{ fontSize: 12, color: '#52525b' }}>My books</RN.Text>
        <RN.Text style={{ fontSize: 18, fontWeight: '700', marginTop: 4, color: box.shown ? '#18181b' : '#71717a' }}>
          {box.shown ? String(box.shown.title) : 'No picture yet'}
        </RN.Text>
      </RN.Pressable>
      <RN.Text style={{ textAlign: 'center', fontSize: 12, marginTop: 8, color: '#3f3f46' }}>
        {opened ? 'Opens ' + opened : 'Tap the widget to see what it opens'}
      </RN.Text>
      <RN.Text style={{ textAlign: 'center', fontSize: 12, marginTop: 4, color: '#3f3f46' }}>
        {'New pictures so far: ' + box.redraws}
      </RN.Text>
      <RN.View style={{ flex: 1 }} />
      <RN.View style={{ gap: 8 }}>
        {actions.map(([label, run]) => (
          <RN.Pressable key={label} accessibilityRole="button" onPress={() => { setOpened(''); run(); }} style={{ backgroundColor: '#18181b', borderRadius: 12, padding: 12, alignItems: 'center' }}>
            <RN.Text style={{ color: '#fff', fontWeight: '600', fontSize: 13 }}>{label}</RN.Text>
          </RN.Pressable>
        ))}
      </RN.View>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'It shows the book with the fewest days left',
            run: async (t) => {
              await t.call('updateWidget', ADA, BOOKS);
              await wants(t, 'Bees at Night', 'mybooks://book/7', 'Ada has three books. “Bees at Night” has 2 days left.');
            },
          },
          {
            name: 'After logging out, no book is left in the widget',
            run: async (t) => {
              await t.call('updateWidget', ADA, BOOKS);
              await t.call('updateWidget', null, []);
              await wants(t, 'Log in to see your books', 'mybooks://login', 'Ada logged out.');
            },
          },
          {
            name: 'It has something to say when there are no books',
            run: async (t) => {
              await t.call('updateWidget', ADA, []);
              await wants(t, 'Nothing to bring back', 'mybooks://home', 'Ada has no books.');
            },
          },
          {
            name: 'The same card doesn’t cost a redraw',
            run: async (t) => {
              await t.call('updateWidget', ADA, BOOKS);
              const first = Number(await t.eval('box.redraws'));
              t.expect(first > 0, 'The widget never got its first picture.');
              t.expect(first === 1, `One change should cost one redraw. It cost ${first}.`);
              await t.call('updateWidget', ADA, [...BOOKS].reverse());
              const again = Number(await t.eval('box.redraws'));
              t.expect(again === first, 'The card is the same as before, but you asked for a new picture. Compare the title and the link with `box.read()` first. Two objects are never `===`, even when they look the same.');
            },
          },
          {
            name: 'A new card does get a new picture',
            run: async (t) => {
              await t.call('updateWidget', ADA, BOOKS);
              await t.call('updateWidget', ADA, [BOOKS[0], BOOKS[2]]);
              await wants(t, 'Soup for Six', 'mybooks://book/9', 'Ada brought “Bees at Night” back.');
            },
          },
        ],
      },
      passed: 'Fresh when it matters, quiet when it doesn’t, and empty after logging out. Try the buttons in the preview, and tap the widget.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Show the real next class in the iPhone widget',
        body: 'The gym widget showed a fixed example. Now it reads `nextClass`, which the app saves when somebody books. If there is no class, it says so. No crash, and the preview in Xcode looks great.',
      },
      file: 'ClassWidget.swift',
      lang: 'swift',
      diff: `
  func getTimeline(in context: Context,
      completion: @escaping (Timeline<ClassEntry>) -> Void) {
-   let entry = ClassEntry(date: .now, name: "Yoga, 18:00")
-   completion(Timeline(entries: [entry], policy: .never))
+   let box = UserDefaults.standard
+   let name = box.string(forKey: "nextClass")
+   let entry = ClassEntry(date: .now,
+                          name: name ?? "No class booked")
+   let later = Date.now.addingTimeInterval(60 * 60)
+   completion(Timeline(entries: [entry], policy: .after(later)))
  }`,
      bug: {
        line: 'UserDefaults.standard',
        why: '`UserDefaults.standard` is the **widget’s own** small storage. The app saves in a different place. The two programs never meet, so `nextClass` is always missing.',
        miss: 'That line does its job. Ask yourself **where** the widget looks, and who writes there.',
        missAt: {
          'forKey: "nextClass"': 'The name of the key is right. But in which box does it look for that key?',
          'name ?? "No class booked"': 'A good empty state. The problem is that people see it when they **do** have a class.',
          'addingTimeInterval(60 * 60)': 'Once an hour is a modest wish. It fits in the budget.',
          'policy: .after(later)': 'Asking again in an hour is fine. It would read the same empty place again, though.',
        },
      },
      questions: [
        {
          ask: 'Mia has booked yoga at 18:00. What does her widget say?',
          right: 2,
          options: [
            ['“Yoga, 18:00”', 'Only if both programs look in the same box. They don’t.'],
            ['Nothing, the widget crashes', '`??` catches the missing text. So nothing breaks, and nobody gets an error report.'],
            ['“No class booked”', 'And Mia may miss her class, because she trusts it. A quiet wrong answer is worse than an error.'],
          ],
        },
        {
          ask: 'What is the right fix?',
          right: 0,
          options: [
            ['Use `UserDefaults(suiteName: "group.com.example.gym")` in the widget, and save there in the app too', 'That is the shared box. Both programs also need this App Group in their signing settings.'],
            ['Reload the widget every minute', 'It would find nothing 1,440 times a day, and use up the budget.'],
            ['Read the value with AsyncStorage in the widget', 'AsyncStorage belongs to the app’s JS. The widget is a Swift program and can’t reach it.'],
          ],
        },
        {
          ask: 'The box is shared now. Mia books a class in the app, but her widget changes only an hour later. What is missing?',
          right: 1,
          options: [
            ['A faster phone', 'The widget isn’t slow. It doesn’t know that something changed.'],
            ['After saving, the app must call `reloadTimelines`', 'That is “please redraw” on iPhone. While the app is open, it doesn’t even count against the budget.'],
            ['`policy: .never` in the widget', 'Then it would never look again by itself. The app still has to tell it.'],
          ],
        },
      ],
      takeaway: 'for every widget ask: **which box does it read, who fills that box, and who says “please redraw”?**',
    },
  ],
  recap: {
    points: [
      'A widget is a picture that the phone shows. Your React app isn’t running in it.',
      'The app puts data in a **shared box** (an App Group on iPhone, the app’s own storage on Android), and then says “please redraw”.',
      'New pictures are limited: about 40 to 70 a day on iPhone, and every 30 minutes at most with `updatePeriodMillis` on Android.',
      'Plan the sad moments: when nothing is picked yet, after logging out, and with no internet.',
      'Think of the lock screen. Hide private things: `.privacySensitive()` on iPhone, `not_keyguard` on Android 16 and up.',
      'A tap must open the screen that fits the picture, with a deep link.',
      'A bad idea: a widget that is only an advert or a big logo. People remove it.',
    ],
    explain: {
      ask: 'The boss asks: “Can our widget show the live score, second by second?” What do you say?',
      answer:
        'Not a normal widget. It is a picture that the phone shows while our app is closed, and the phone lets us make a new one only every 15 to 60 minutes or so. That is good for “next match: Saturday”. For a live match there is something better: a Live Activity on iPhone and a live update on Android. They are made for one event with a start and an end. I would do both: the widget for the plan, the live one during the match.',
    },
    sources: [
      { title: 'Apple: Keeping a widget up to date', url: 'https://developer.apple.com/documentation/widgetkit/keeping-a-widget-up-to-date' },
      { title: 'Apple: Creating a widget extension', url: 'https://developer.apple.com/documentation/widgetkit/creating-a-widget-extension' },
      { title: 'Apple: Adding interactivity to widgets', url: 'https://developer.apple.com/documentation/widgetkit/adding-interactivity-to-widgets-and-live-activities' },
      { title: 'Apple: Configuring app groups', url: 'https://developer.apple.com/documentation/xcode/configuring-app-groups' },
      { title: 'Android: Create an app widget with Glance', url: 'https://developer.android.com/develop/ui/compose/glance/create-app-widget' },
      { title: 'Android: When to update widgets', url: 'https://developer.android.com/develop/ui/compose/glance/glance-app-widget' },
      { title: 'Android blog: Widgets on lock screen', url: 'https://android-developers.googleblog.com/2025/03/widgets-on-lock-screen-faq.html' },
      { title: 'Expo: expo-widgets', url: 'https://docs.expo.dev/versions/latest/sdk/widgets/' },
      { title: 'Voltra', url: 'https://use-voltra.dev/getting-started/react-native-cli' },
      { title: 'react-native-android-widget', url: 'https://saleksovski.github.io/react-native-android-widget/docs' },
    ],
    versions:
      'Checked in December 2026. iPhone: home screen since iOS 14, lock screen since iOS 16, buttons since iOS 17. Android: lock screen widgets came to Pixel tablets first. Google wrote that phones can have them with an update after Android 16. Press reports say that Pixel phones got them with an Android 16 update (QPR2), switched off at first. Google’s own pages don’t give a list of phones, and other makers decide for themselves. `expo-widgets` 58 belongs to Expo SDK 58, which uses React Native 0.88. For 0.89, wait for SDK 59.',
  },
};
