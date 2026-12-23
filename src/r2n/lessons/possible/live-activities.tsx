import { CakeSlice, Ship, TrainFront } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Badge, Btn, Choice, cn, Row, Side, Sides } from '../../kit';
import { choice, codeStep, toggle, type Lesson, type WatchProps } from '../../types';

/* ---------- a phone with room for live things at the top ---------- */

type LivePhoneProps = {
  label: string;
  os?: 'ios' | 'android';
  /** What sits in the Dynamic Island, or in the chip on Android. */
  live?: ReactNode;
  /** A big island, after someone holds it down. */
  big?: ReactNode;
  /** A second app’s small island. */
  other?: ReactNode;
  height?: number;
  children?: ReactNode;
};
const NIGHT = 'bg-(--pic-night) text-(--pic-on-night)';

function LivePhone({ label, os = 'ios', live, big, other, height = 250, children }: LivePhoneProps) {
  return (
    <div role="group" aria-label={label} className="mx-auto w-full max-w-[230px] rounded-[30px] border border-strong bg-muted p-1.5 shadow-sm">
      <div className="relative flex flex-col overflow-hidden rounded-[24px] border bg-surface text-sm" style={{ height }}>
        {os === 'ios' ? (
          <div className="flex min-h-9 shrink-0 items-start justify-center gap-1 px-2 pt-1.5">
            {big ? (
              <div className={cn('w-full animate-rise rounded-[20px] px-3 pt-1 pb-3', NIGHT)}>{big}</div>
            ) : (
              <div className={cn('flex h-6 items-center justify-between rounded-full text-xs font-semibold transition-[width] duration-300', NIGHT, live ? 'w-[118px] px-2' : 'w-14')}>{live}</div>
            )}
            {other && <div className={cn('grid size-6 place-items-center rounded-full text-xs font-semibold', NIGHT)}>{other}</div>}
          </div>
        ) : (
          <div className="flex h-9 shrink-0 items-center gap-1.5 px-3 text-xs font-medium text-soft">
            <span>9:41</span>
            {live && <span className="flex h-6 animate-rise items-center gap-1 rounded-full border border-info-line bg-info-bg px-2 text-info">{live}</span>}
          </div>
        )}
        <div className="flex min-h-0 flex-1 flex-col gap-1.5 p-2">{children}</div>
      </div>
    </div>
  );
}

const Clock = () => (
  <div aria-hidden className="pt-0.5 pb-1.5 text-center text-2xl leading-none font-semibold tabular-nums">9:41</div>
);
const Bar = ({ percent }: { percent: number }) => (
  <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-border">
    <div className="h-full rounded-full bg-(--pic-green) transition-[width] duration-500" style={{ width: `${percent}%` }} />
  </div>
);
const Message = ({ title, sub }: { title: string; sub?: string }) => (
  <div className="animate-rise rounded-xl border bg-card px-2.5 py-1.5 leading-tight">
    <div className="text-[13px] font-medium">{title}</div>
    {sub && <div className="text-xs text-soft">{sub}</div>}
  </div>
);
/** Another app, so there is something to look at while the live thing stays at the top. */
const OtherApp = () => (
  <div className="grid flex-1 content-start gap-2 pt-1">
    <span className="text-[13px] font-semibold">Recipes</span>
    {[0, 1, 2].map((i) => (
      <div key={i} aria-hidden className="h-12 rounded-xl bg-muted" />
    ))}
  </div>
);

/* ---------- 1. watch ---------- */

const NEWS = [
  { title: 'In the oven', time: '30 min', percent: 15 },
  { title: 'On the bike', time: '12 min', percent: 55 },
  { title: 'In your street', time: '2 min', percent: 90 },
  { title: 'Delivered', time: 'Enjoy!', percent: 100 },
];
const PLACES = ['Lock screen', 'Another app'] as const;

function Watch({ done }: WatchProps) {
  const [at, setAt] = useState(0);
  const [place, setPlace] = useState<(typeof PLACES)[number]>('Lock screen');
  const [seen, setSeen] = useState<string[]>(['Lock screen']);
  const now = NEWS[at];
  const last = at === NEWS.length - 1;
  const locked = place === 'Lock screen';

  const check = (places: string[], step: number) => {
    if (places.includes('Another app') && step === NEWS.length - 1) done();
  };
  const next = () => {
    const step = last ? 0 : at + 1;
    setAt(step);
    check(seen, step);
  };
  const look = (to: (typeof PLACES)[number]) => {
    const places = [...seen, to];
    setPlace(to);
    setSeen(places);
    check(places, at);
  };

  return (
    <div className="grid min-w-0 gap-5">
      <div className="mx-auto grid w-full max-w-[540px] grid-cols-2 gap-3 sm:gap-8">
        <div className="grid min-w-0 content-start gap-2 text-center">
          <span>
            <Badge tone="warn">Normal messages</Badge>
          </span>
          <LivePhone label="Phone with normal messages">
            {locked ? (
              <>
                <Clock />
                {NEWS.slice(0, at + 1)
                  .reverse()
                  .map((news) => (
                    <Message key={news.title} title={news.title} />
                  ))}
              </>
            ) : (
              <OtherApp />
            )}
          </LivePhone>
        </div>
        <div className="grid min-w-0 content-start gap-2 text-center">
          <span>
            <Badge tone="good">Live Activity</Badge>
          </span>
          <LivePhone
            label="Phone with a Live Activity"
            live={
              !locked && !last ? (
                <>
                  <CakeSlice aria-hidden className="size-3.5" />
                  <span>{now.time}</span>
                </>
              ) : undefined
            }
          >
            {locked ? (
              <>
                <Clock />
                <div className="grid gap-2 rounded-xl border bg-card p-2.5">
                  <CakeSlice aria-hidden className="mx-auto size-5 text-good" />
                  <div key={now.title} className="animate-rise leading-tight">
                    <div className="text-[13px] font-medium">{now.title}</div>
                    <div className="text-lg font-semibold tabular-nums">{now.time}</div>
                  </div>
                  <Bar percent={now.percent} />
                </div>
              </>
            ) : (
              <OtherApp />
            )}
          </LivePhone>
        </div>
      </div>
      <p aria-live="polite" className="mx-auto min-h-12 max-w-[52ch] text-center text-sm text-soft">
        {locked
          ? `Left: ${at + 1} ${at ? 'messages' : 'message'} about one cake. Right: one card, and it always shows the newest news.`
          : last
            ? 'The cake is here, so the app ended the Live Activity. It left the top of the screen.'
            : 'Left: you would have to go and look. Right: the time stays at the top, also in another app.'}
      </p>
      <div className="mx-auto grid w-full max-w-sm gap-3">
        <Row className="justify-center">
          <Btn variant="primary" onClick={next}>
            {last ? 'Order another cake' : 'Next news'}
          </Btn>
        </Row>
        <Choice label="The person looks at" options={PLACES} value={place} onChange={look} />
      </div>
    </div>
  );
}

/* ---------- 2. code ---------- */

const LOOKS = ['Lock screen', 'Top, small', 'Top, held down', 'Two apps live'] as const;
type Look = (typeof LOOKS)[number];

function FerryView({ look, old, ready }: { look: Look; old: boolean; ready: boolean }) {
  const card = (
    <div className="flex items-center justify-between gap-2">
      <Ship aria-hidden className="size-5 shrink-0" />
      <div className="min-w-0 flex-1 leading-tight">
        <div className="text-[13px] font-medium">Ferry to Gull Bay</div>
        <div className="text-xs opacity-80">{old ? 'No news for a while' : 'Leaves in 12 min'}</div>
      </div>
    </div>
  );
  const small = old ? '?' : '12 min';
  return (
    <LivePhone
      label="iPhone of a traveller"
      height={210}
      live={
        ready && look === 'Top, small' ? (
          <>
            <Ship aria-hidden className="size-3.5" />
            <span>{small}</span>
          </>
        ) : ready && look === 'Two apps live' ? (
          <span className="w-full text-center">{old ? '?' : '12'}</span>
        ) : undefined
      }
      other={ready && look === 'Two apps live' ? <CakeSlice aria-label="Another app" className="size-3.5" /> : undefined}
      big={ready && look === 'Top, held down' ? <div className="pt-4">{card}</div> : undefined}
    >
      {look === 'Lock screen' ? (
        <>
          <Clock />
          {ready && <div className="animate-rise rounded-xl border bg-card p-2.5">{card}</div>}
        </>
      ) : (
        <OtherApp />
      )}
    </LivePhone>
  );
}

/* ---------- 5. write: a stand-in for the native side ---------- */

const support = `
const live = {
  cards: [],
  lost: '',
  watchers: new Set(),
  tell() { live.watchers.forEach((fn) => fn()); },
  async start(data) {
    const card = { id: 'card-' + (live.cards.length + 1), text: data.text, ended: false, ends: 0 };
    live.cards.push(card);
    live.tell();
    return card.id;
  },
  find(id) {
    const card = live.cards.find((one) => one.id === id);
    if (!card) {
      live.lost = 'There is no Live Activity with the id “' + String(id) + '”. Did you wait for live.start with await?';
      throw new Error(live.lost);
    }
    return card;
  },
  async update(id, data) {
    const card = live.find(id);
    if (!card.ended) card.text = data.text;
    live.tell();
  },
  async end(id, data) {
    const card = live.find(id);
    card.ends += 1;
    if (!card.ended && data) card.text = data.text;
    card.ended = true;
    live.tell();
  },
};
const walks = [];
function newWalk() {
  const listeners = new Set();
  const walk = {
    listeners,
    onNews(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    send(news) { [...listeners].forEach((fn) => fn(news)); },
  };
  walk.finished = new Promise((resolve, reject) => {
    walk.finish = () => resolve();
    walk.fail = () => reject(new Error('The connection broke'));
  });
  walk.finished.catch(() => {});
  walks.push(walk);
  return walk;
}
`;
const BEGIN = 'void Promise.resolve(trackWalk(newWalk())).catch(() => {})';

export const lesson: Lesson = {
  id: 'live-activities',
  goal: 'say when a live card on the lock screen is a good idea, what keeps it fresh, and what happens when nobody ends it.',
  words: [
    ['Live Activity', 'Apple’s name for one card that shows something happening now. It sits on the lock screen and at the top of the screen.'],
    ['Dynamic Island', 'The black area around the front camera on many iPhones. Live things can use it.'],
    ['Live update', 'Android’s name for the same idea: a notification that Android lifts to the top.'],
    ['Widget extension', 'A small second program inside your iOS app. It draws widgets and Live Activities, in SwiftUI, Apple’s way to draw screens.'],
    ['Stale', 'Too old to trust. You choose the time when that happens.'],
    ['Push token', 'An address your server can send to. Every Live Activity can get its **own** one.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'One cake, how many messages?',
      intro: 'A bakery brings a cake by bike. Press **Next news** until the cake is there. Then look from **Another app** too, and follow a second cake.',
      View: Watch,
      takeaway:
        'One thing that goes on for a while needs **one card that changes**, not a pile of messages. iPhones call it a **Live Activity** (iOS 16.1 and newer). Android calls it a **live update** (Android 16 and newer). It has a clear end, and then it goes away.',
      simulated: 'These are drawings, and the times are example numbers. iPhones without a Dynamic Island show the card on the lock screen, and as a short banner for important news.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A ferry app. On an iPhone, this Swift file draws the card. An agent can write it, but you should be able to read it. Pick **where the person looks**.',
      file: 'FerryActivity.swift',
      lang: 'swift',
      code: `
struct FerryAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var minutes: Int
  }
  var port: String
}

struct FerryActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: FerryAttributes.self) { now in
      FerryCard(now: now)
    } dynamicIsland: { now in
      DynamicIsland {
        DynamicIslandExpandedRegion(.bottom) {
          FerryCard(now: now)
        }
      } compactLeading: {
        Image(systemName: "ferry")
      } compactTrailing: {
        Text(now.isStale ? "?" : "\\(now.state.minutes) min")
      } minimal: {
        Text(now.isStale ? "?" : "\\(now.state.minutes)")
      }
    }
  }
}`,
      controls: {
        look: choice('Where the person looks', LOOKS),
        old: toggle('No update came for a long time', false),
      },
      frames: ({ look, old }) => {
        const vars = { port: 'Gull Bay', minutes: '12', isStale: old ? 'true' : 'false' };
        const place = {
          'Lock screen': {
            at: '    ActivityConfiguration(for',
            say: 'The phone is locked. This first block draws the card on the lock screen. `FerryCard` is our own small view. It gets `now`, which holds both kinds of data.',
          },
          'Top, small': {
            at: ['compactLeading', 'Image(systemName', 'compactTrailing', '"\\(now.state.minutes) min"'],
            say: 'The person is in another app, and only our card is live. iOS uses the **compact** look: one tiny thing on the left of the camera, and one on the right.',
          },
          'Top, held down': {
            at: ['DynamicIslandExpandedRegion', '          FerryCard(now: now)'],
            say: 'The person holds the island down. iOS opens the **expanded** look, with more room. We show the same card again.',
          },
          'Two apps live': {
            at: ['minimal', '"\\(now.state.minutes)")'],
            say: 'A second app is live too. On most iPhones, each one now gets the **minimal** look. There is room for about two letters.',
          },
        }[look];
        return [
          { at: 'struct FerryAttributes', say: 'First, the data. Everything together must fit in **4 KB**. So send words and numbers, never pictures.', vars: { port: 'Gull Bay' } },
          { at: 'var port', say: '`port` is **fixed**. You give it at the start, and it never changes during the trip.', vars: { port: 'Gull Bay' } },
          { at: ['struct ContentState', 'var minutes'], say: 'Inside `ContentState` is what **changes**. An update sends only this part. It can come from your app or, by push, from your server.', vars: { port: 'Gull Bay', minutes: '12' } },
          { at: 'struct FerryActivity: Widget', say: 'Now the picture. It runs in the **widget extension**, not in your app. No React and no internet here. It only draws the data it was given.', vars },
          { ...place, vars },
          old
            ? { at: 'isStale', say: 'No news came, and the time you set has passed. iOS makes `isStale` true, and nothing else. **You** must show it. Our code hides the old number, so nobody misses the ferry.', vars }
            : { at: 'isStale', say: 'With each update you can set a time when the data is too old. It isn’t reached yet, so `isStale` is false and people see the number.', vars },
        ];
      },
      View: ({ values, index }) => <FerryView look={values.look} old={values.old} ready={index >= 4} />,
      more: {
        title: 'What do I write in React Native?',
        body: 'Two maintained libraries let you draw the card in JSX, so you don’t write Swift. **Voltra** works with Expo and with plain React Native, and it can also post Android live updates. **expo-widgets** needs the `expo` package, and its Live Activities are for iOS only. The older `expo-live-activity` is deprecated, which means nobody looks after it now. The other way is a small native module of your own. This is expo-widgets:',
        lang: 'jsx',
        code: `// The app must be open to start one
const trip = Ferry.start({ port: 'Gull Bay', minutes: 12 });

await trip.update({ port: 'Gull Bay', minutes: 5 });
await trip.end('default', { port: 'Gull Bay', minutes: 0 });

// The address for your server
const token = await trip.getPushToken();`,
      },
      simulated: 'Swift can’t run in a browser. We show the parts in an order that is easy to follow, and `FerryCard` is not in this file.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'Your app starts the card while it is open. After that, your app often sleeps. So most updates come from **your server**, as a push.',
      questions: [
        {
          ask: 'A server crashes at 6 in the evening, right after a food order. Nobody ever ends the Live Activity. What does the customer see?',
          right: 1,
          options: [
            ['The card is gone after a few minutes', 'iOS doesn’t know that something is wrong. The card stays.'],
            ['An old card, maybe until the next morning', 'A Live Activity can be active for up to 8 hours. After that it can stay on the lock screen for up to 4 more. So 12 hours in total, if the person doesn’t remove it.'],
            ['The card stays until the phone restarts', 'There is a limit, so it doesn’t stay forever. But it is a long one.'],
          ],
        },
        {
          ask: 'The person locks the phone, and iOS pauses your app. The driver is now 5 minutes late. How does the card find out?',
          right: 2,
          options: [
            ['A `setInterval` in your JavaScript asks the server', 'Your JavaScript is paused with the app. It works on your desk, while the app is open, and fails in a pocket.'],
            ['The card loads the new time by itself', 'A Live Activity can’t use the internet. It only shows what it gets.'],
            ['Your server sends a push to the token of this Live Activity', 'iOS takes the push and draws the card again. Your app doesn’t have to run. Every push also carries its **time**, so old news that arrives late can’t replace newer news.'],
          ],
        },
        {
          ask: '40,000 fans follow the same handball match. A goal falls. What is the best way to update all the cards?',
          right: 0,
          options: [
            ['Send one push to a **channel** that all the cards listen to', 'Apple calls this a broadcast. It works on iOS 18 and newer, and each card must pick its channel when it starts.'],
            ['Send 40,000 pushes, one for each token', 'That works, and older iPhones need it. But it is slow, and the goal is old news for the last fans.'],
            ['Let each phone ask your server every second', 'The cards can’t use the internet, and the apps are asleep.'],
          ],
        },
        {
          ask: 'Your team has three ideas for a live card. Which one follows the rules of Apple **and** Google?',
          right: 1,
          options: [
            ['“Weekend sale: 20% off everything”', 'Both say no to ads. People will turn off live cards for your whole app.'],
            ['A parking timer that the driver started', 'It happens now, it has an end, and the person asked for it. People want to look at it often.'],
            ['A new chat message', 'That is one moment, not something that goes on. A normal notification is right.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro:
        'Now Android 16 and newer. A tram app wants its notification at the top, with a small label next to the clock, called a **chip**. Two lines ask for that. The notification must be **ongoing** (still going on). And you must request to be **promoted** (lifted to the top). Tram 7 was already shown with `notify(7, …)`. Change that one, don’t add a second.',
      file: 'TramNotifier.kt',
      lang: 'kotlin',
      code: `
val bar = ProgressStyle().setProgress(60)

val note = Builder(context, "trams")
  .setSmallIcon(R.drawable.ic_tram)
  .setContentTitle("Tram 7 to the zoo")
  .setContentText("4 minutes away")
  .setStyle(bar)
  .set[[stay]](true)
  .setRequest[[lift]]Ongoing(true)
  .setShortCriticalText("4 min")
  .build()

manager.notify([[id]], note)`,
      gaps: {
        stay: {
          answer: 'Ongoing',
          hint: 'The word for “still going on”. It is in the text above. Start it with a capital letter.',
          say: (v) => (v === 'ongoing' ? 'Right word. In the middle of a name it needs a capital letter: `setOngoing`.' : /^set/.test(v) ? '`set` is already there. Write only the word after it.' : v === 'Promoted' ? 'That is the other wish. First say that the ride is still going on.' : undefined),
        },
        lift: {
          answer: 'Promoted',
          hint: 'The word for “lifted to the top”. It is in the text above. Start it with a capital letter.',
          say: (v) => (v === 'promoted' ? 'Right word. Give it a capital letter.' : v === 'Ongoing' ? 'That word already comes right after this gap. What do you ask for?' : /^promot(e|ion)$/i.test(v) ? 'Almost. We ask to **be** lifted up, so the word ends in “ed”.' : undefined),
        },
        id: {
          answer: '7',
          hint: 'Which number did the first message for this tram use? The same number means: replace it.',
          say: (v) => (/^\d+$/.test(v) ? 'Another number makes a **second** notification. The first message used a different number.' : /^["']/.test(v) ? 'It is a number, so it needs no quotes.' : undefined),
        },
      },
      wrong: { stay: 'Ongoing', lift: 'Promoted', id: '8' },
      View: ({ right }) => {
        const top = right.stay && right.lift;
        const old = !right.id && <Message title="Tram 7 to the zoo" sub="9 minutes away" />;
        return (
          <div className="grid grid-cols-2 gap-3">
            <Side label="Android 16 and newer" tone={top && right.id ? 'good' : 'plain'}>
              <LivePhone
                os="android"
                label="Newer Android phone"
                height={210}
                live={
                  top ? (
                    <>
                      <TrainFront aria-hidden className="size-3.5" />4 min
                    </>
                  ) : undefined
                }
              >
                <div className={cn('grid gap-2 rounded-xl border bg-card px-2.5 py-2 leading-tight', top && 'border-info-line')}>
                  <div>
                    <div className="text-[13px] font-medium">Tram 7 to the zoo</div>
                    <div className="text-xs text-soft">4 minutes away</div>
                  </div>
                  <Bar percent={60} />
                </div>
                {old}
              </LivePhone>
            </Side>
            <Side label="Older Android">
              <LivePhone os="android" label="Older Android phone" height={210}>
                <div className="grid gap-2 rounded-xl border bg-card px-2.5 py-2 leading-tight">
                  <div>
                    <div className="text-[13px] font-medium">Tram 7 to the zoo</div>
                    <div className="text-xs text-soft">4 minutes away</div>
                  </div>
                  <Bar percent={60} />
                </div>
                {old}
              </LivePhone>
            </Side>
          </div>
        );
      },
      passed:
        'The chip is there. Older phones show a normal notification with a plain bar, and that is fine. Two more things: the manifest needs `POST_PROMOTED_NOTIFICATIONS`, and people must allow notifications, as always. A layout you drew yourself is never promoted.',
      simulated: 'We compare your words with the right ones. No notification is sent. `Builder` and `ProgressStyle` are parts of `NotificationCompat`. Phone makers can add their own rules for who gets the chip.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'A dog walker takes Rex out, and the owner follows on the lock screen. Write `trackWalk(walk)`. Start with `live.start({ text: \'Walk starts\' })`. For each news, call `live.update(id, { text: news.text })`. News can arrive **late**: skip it if its `news.time` is smaller than the newest one you have shown. When the walk is finished, end the card with the text `Rex is home`. If the walk **fails**, end it with `The walk was stopped`. In both cases, stop listening.',
      file: 'trackWalk.js',
      starter: `// Given to you:
// live.start(data)       promise: the id
// live.update(id, data)
// live.end(id, data)     data is the last text
// walk.onNews(fn)
//   calls fn({ time, text }) for each news,
//   and gives back a stop function
// walk.finished
//   a promise. It can also fail.

export async function trackWalk(walk) {
  const id = await live.start({ text: 'Walk starts' });

  walk.onNews((news) => {
    live.update(id, { text: news.text });
  });
}
`,
      answer: `export async function trackWalk(walk) {
  const id = await live.start({ text: 'Walk starts' });
  let newest = 0;

  const stop = walk.onNews((news) => {
    if (news.time < newest) return;
    newest = news.time;
    live.update(id, { text: news.text });
  });

  let last = 'Rex is home';
  try {
    await walk.finished;
  } catch {
    last = 'The walk was stopped';
  } finally {
    stop();
    await live.end(id, { text: last });
  }
}
`,
      alts: [
        `export const trackWalk = (walk) =>
  live.start({ text: 'Walk starts' }).then((id) => {
    const shown = [];
    const off = walk.onNews(({ time, text }) => {
      if (shown.some((other) => other > time)) return;
      shown.push(time);
      live.update(id, { text });
    });
    const finish = (text) => {
      off();
      return live.end(id, { text });
    };
    return walk.finished.then(
      () => finish('Rex is home'),
      () => finish('The walk was stopped'),
    );
  });`,
      ],
      wrong: [
        `export async function trackWalk(walk) {
  const id = await live.start({ text: 'Walk starts' });
  let newest = 0;
  const stop = walk.onNews((news) => {
    if (news.time < newest) return;
    newest = news.time;
    live.update(id, { text: news.text });
  });
  try {
    await walk.finished;
  } catch {
    await live.end(id, { text: 'The walk was stopped' });
  } finally {
    stop();
    await live.end(id, { text: 'Rex is home' });
  }
}`,
        `export async function trackWalk(walk) {
  const id = await live.start({ text: 'Walk starts' });
  let newest = 0;
  const stop = walk.onNews((news) => {
    if (news.time < newest) return;
    newest = news.time;
    live.update(id, { text: news.text });
  });
  await walk.finished;
  stop();
  await live.end(id, { text: 'Rex is home' });
}`,
        `export async function trackWalk(walk) {
  const id = await live.start({ text: 'Walk starts' });
  const stop = walk.onNews((news) => live.update(id, { text: news.text }));
  try {
    await walk.finished;
    await live.end(id, { text: 'Rex is home' });
  } catch {
    await live.end(id, { text: 'The walk was stopped' });
  }
  stop();
}`,
        `export async function trackWalk(walk) {
  const id = await live.start({ text: 'Walk starts' });
  let newest = 0;
  walk.onNews((news) => {
    if (news.time < newest) return;
    newest = news.time;
    live.update(id, { text: news.text });
  });
  try {
    await walk.finished;
    await live.end(id, { text: 'Rex is home' });
  } catch {
    await live.end(id, { text: 'The walk was stopped' });
  }
}`,
      ],
      hints: [
        'Remember the newest time: `let newest = 0;` before you listen. In the function, `if (news.time < newest) return;` and then `newest = news.time;`.',
        'Keep the stop function: `const stop = walk.onNews((news) => { ... });`',
        'Wait for the end with `try { await walk.finished; } catch { ... }`. The `catch` part runs when the walk fails.',
        'Use a variable for the last text. Start with “Rex is home”, and change it in `catch`. In `finally`, call `stop()` and then `await live.end(id, { text: last })`.',
      ],
      run: {
        env: 'rn',
        support,
        preview: `
import * as RN from 'react-native';
const STORY = ['In the park', 'Playing with a ball', 'On the way home'];
function Preview() {
  const [, draw] = React.useState(0);
  const [sent, setSent] = React.useState(0);
  React.useEffect(() => {
    const fn = () => draw((n) => n + 1);
    live.watchers.add(fn);
    return () => { live.watchers.delete(fn); };
  }, []);
  const begin = () => {
    setSent(0);
    if (typeof trackWalk === 'function') Promise.resolve(trackWalk(newWalk())).catch(() => {});
  };
  React.useEffect(begin, []);
  const card = live.cards.at(-1);
  const walk = walks.at(-1);
  const over = !card || card.ended;
  const Try = ({ label, onPress, off }) => (
    <RN.Pressable disabled={off} onPress={onPress} style={{ backgroundColor: '#e8eefc', borderRadius: 12, padding: 11, opacity: off ? 0.45 : 1 }}>
      <RN.Text style={{ textAlign: 'center', color: '#1d3f8f' }}>{label}</RN.Text>
    </RN.Pressable>
  );
  return (
    <RN.View style={{ flex: 1, backgroundColor: '#f1f2f6' }}>
      <RN.View style={{ flex: 1, paddingTop: 34, paddingHorizontal: 14, gap: 12 }}>
        <RN.Text style={{ textAlign: 'center', fontSize: 40, fontWeight: '600', color: '#26304f' }}>9:41</RN.Text>
        {card ? (
          <RN.View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 14, gap: 2 }}>
            <RN.Text style={{ color: '#5d5d66', fontSize: 13 }}>{card.ended ? 'Rex’s walk, ended' : 'Rex’s walk, live'}</RN.Text>
            <RN.Text style={{ fontSize: 18, fontWeight: '600', color: '#18181b' }}>{card.text}</RN.Text>
          </RN.View>
        ) : null}
      </RN.View>
      <RN.View style={{ padding: 14, paddingBottom: 26, gap: 7 }}>
        <Try off={over} label="Send news" onPress={() => { walk.send({ time: (sent + 1) * 10, text: STORY[sent % 3] }); setSent(sent + 1); }} />
        <Try off={over || sent < 1} label="Old news arrives late" onPress={() => walk.send({ time: 1, text: 'Leaving the house' })} />
        <Try off={over} label="The walk is finished" onPress={() => walk.finish()} />
        <Try off={over} label="The walk fails" onPress={() => walk.fail()} />
        <Try label="Start a new walk" onPress={begin} />
      </RN.View>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'News changes the one card',
            run: async (t) => {
              await t.eval(BEGIN);
              await t.advance(0);
              t.expect((await t.eval('live.cards.length')) === 1, `One walk needs one card, but there are ${String(await t.eval('live.cards.length'))}. Call \`live.start\` one time.`);
              t.expect((await t.eval('live.cards[0].ended')) === false, 'The card ended right after the start. Wait for the end of the walk first: `await walk.finished`, without brackets.');
              t.expect((await t.eval('live.cards[0].text')) === 'Walk starts', `At the start the card says “${String(await t.eval('live.cards[0].text'))}”. It should say “Walk starts”.`);
              await t.eval("walks[0].send({ time: 10, text: 'In the park' })");
              await t.advance(0);
              await t.eval("walks[0].send({ time: 20, text: 'Playing with a ball' })");
              await t.advance(0);
              const lost = String(await t.eval('live.lost'));
              t.expect(!lost, lost);
              const text = String(await t.eval('live.cards[0].text'));
              t.expect(text === 'Playing with a ball', `The newest news is “Playing with a ball”, but the card says “${text}”.`);
              t.expect((await t.eval('live.cards.length')) === 1, 'News made a second card. Use `live.update` with the id of the first one.');
            },
          },
          {
            name: 'Old news that arrives late is skipped',
            run: async (t) => {
              await t.eval(BEGIN);
              await t.advance(0);
              await t.eval("walks[0].send({ time: 20, text: 'On the way home' })");
              await t.eval("walks[0].send({ time: 10, text: 'In the park' })");
              await t.advance(0);
              const text = String(await t.eval('live.cards[0].text'));
              t.expect(text === 'On the way home', `Rex is on the way home (time 20). Then old news from time 10 arrived, and the card says “${text}”. Skip news that is older than the newest.`);
              await t.eval("walks[0].send({ time: 30, text: 'In your street' })");
              await t.advance(0);
              const next = String(await t.eval('live.cards[0].text'));
              t.expect(next === 'In your street', `After the old news, fresh news from time 30 arrived. The card says “${next}”. It should say “In your street”.`);
            },
          },
          {
            name: 'A finished walk ends the card',
            run: async (t) => {
              await t.eval(BEGIN);
              await t.advance(0);
              t.expect((await t.eval('live.cards[0].ended')) === false, 'Rex is still outside, but the card has already ended.');
              await t.eval('walks[0].finish()');
              await t.advance(0);
              t.expect(await t.eval('live.cards[0].ended'), 'The walk is finished, but the card is still live. It could stay on the lock screen for hours. Call `live.end`.');
              const text = String(await t.eval('live.cards[0].text'));
              t.expect(text === 'Rex is home', `The card ended with “${text}”. Give \`live.end\` the last text: “Rex is home”.`);
            },
          },
          {
            name: 'A walk that fails ends the card too',
            run: async (t) => {
              await t.eval(BEGIN);
              await t.advance(0);
              await t.eval('walks[0].fail()');
              await t.advance(0);
              t.expect(await t.eval('live.cards[0].ended'), 'The walk failed, and the card is still live. The owner looks at old news for hours. End it in `catch` or `finally`.');
              const text = String(await t.eval('live.cards[0].text'));
              t.expect(text === 'The walk was stopped', `The walk failed, but the card says “${text}”. It should say “The walk was stopped”.`);
              t.expect((await t.eval('live.cards[0].ends')) === 1, 'The walk failed, and you ended the card two times, with two different texts. Call `live.end` one time.');
            },
          },
          {
            name: 'It stops listening at the end',
            run: async (t) => {
              await t.eval(BEGIN);
              await t.advance(0);
              t.expect(Number(await t.eval('walks[0].listeners.size')) > 0, 'Nobody listens for news yet. Call `walk.onNews`.');
              for (const [i, how] of ['finish', 'fail'].entries()) {
                if (i) await t.eval(BEGIN);
                await t.advance(0);
                await t.eval(`walks[${i}].${how}()`);
                await t.advance(0);
                const left = Number(await t.eval(`walks[${i}].listeners.size`));
                t.expect(left === 0, `The walk ${i ? 'failed' : 'is finished'}, but ${left} listener still waits for news. Call the stop function that \`walk.onNews\` gave you.`);
              }
            },
          },
        ],
      },
      passed:
        'All checks pass. The card is always true, and it always ends. The real systems think the same way: every push for a Live Activity carries a `timestamp`, so iOS can always show the newest one.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Count down in the app, send fewer pushes',
        body: 'The server sent a push every minute, only to count down. Now the app counts by itself. The server still sends a push when the order is ready. I watched it for 15 minutes with the app open, and **every minute was right**.',
      },
      file: 'followOrder.js',
      lang: 'js',
      diff: `
  export async function followOrder(order) {
    const id = await live.start({ minutes: order.minutes });
    const token = await live.getPushToken(id);
-   await server.sendEveryMinute(order.id, token);
+   await server.sendWhenReady(order.id, token);
+
+   let left = order.minutes;
+   setInterval(() => {
+     left = Math.max(0, left - 1);
+     live.update(id, { minutes: left });
+   }, 60_000);
  }`,
      bug: {
        line: ['setInterval(() => {', '60_000'],
        why: 'This timer lives in your JavaScript. When the person locks the phone, iOS soon pauses the app, and the timer stops. But that is the moment when people look at the card.',
        miss: 'That line does its job. Think about **where** this code runs, and what happens there when the phone goes into a pocket.',
        missAt: {
          'server.sendEveryMinute': 'That line is gone now. Fewer pushes can be fine, if something else keeps the card right. Look at what does that job now.',
          'server.sendWhenReady': 'A push when the order is ready is good. It works even when the app sleeps.',
          'Math.max(0': 'Good: it never shows minus one. But will this line run at all in a pocket?',
          'live.update(id': 'The call is right. The question is who makes it run every minute.',
        },
      },
      questions: [
        {
          ask: 'A customer orders, locks the phone, and looks again after 10 minutes. The order said 20 minutes. What is on the card?',
          right: 0,
          options: [
            ['About 20 minutes', 'The timer stopped soon after the lock. The card looks alive, but the number is old.'],
            ['10 minutes', 'That is what the agent saw, because the app was open the whole time.'],
            ['Nothing, the card is gone', 'The card stays. It doesn’t need the app to be open. Only the updates do.'],
          ],
        },
        {
          ask: 'The team still wants fewer pushes. What is a good fix?',
          right: 2,
          options: [
            ['Ask people to keep the app open', 'Then nobody needs a card on the lock screen.'],
            ['Run the timer every second, so it is more exact', 'It stops in the same moment, only with more work before.'],
            ['Send the **time when it is ready**, and let the phone draw the countdown', 'SwiftUI has a text that counts by itself, `Text(timerInterval:)`. Android’s chip can count to a time too. You send a push only when the time changes.'],
          ],
        },
      ],
      takeaway: 'when someone says “it updates live”, ask: **who updates it when the app is asleep?** A test with the app open proves nothing here.',
    },
  ],
  recap: {
    points: [
      'Use it for something that happens **now**, that has an end, and that the person asked for. Never for ads.',
      'iPhone: a widget extension draws it. You must make all four looks. Fixed data and changing data together fit in 4 KB.',
      'Normally your app can start it only while it is open. From iOS 17.2 a push can start it too, and from iOS 26 your app can plan one for later. Updates mostly come from your server.',
      'Always end it, also after an error. If nobody does, an old card can stay for up to 12 hours. Set a stale time, and show that the news is old.',
      'Android 16 and newer: an ongoing notification that asks to be promoted. Older phones show a normal notification with a plain bar.',
      'People can switch live cards off for your app. So the app must work without them.',
    ],
    explain: {
      ask: 'A teammate asks: “Can’t we put our summer sale in the Dynamic Island? Everybody would see it!”',
      answer:
        'We could build it, but we shouldn’t. Apple and Google both say that live cards are not for ads. They are for something the person started and wants to watch, like a delivery or a timer. If we use it for a sale, people switch live cards off for our app. Then the delivery card, which they really like, is gone too. A sale can be a normal notification, for people who asked for offers.',
    },
    sources: [
      { title: 'Apple: Displaying live data with Live Activities', url: 'https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities' },
      { title: 'Apple: Live Activities with push notifications', url: 'https://developer.apple.com/documentation/activitykit/starting-and-updating-live-activities-with-activitykit-push-notifications' },
      { title: 'Apple’s design guide: Live Activities', url: 'https://developer.apple.com/design/human-interface-guidelines/live-activities' },
      { title: 'Android docs: Live updates', url: 'https://developer.android.com/develop/ui/views/notifications/live-update' },
      { title: 'Expo docs: expo-widgets', url: 'https://docs.expo.dev/versions/latest/sdk/widgets/' },
      { title: 'Voltra docs', url: 'https://use-voltra.dev/' },
    ],
    versions:
      'Checked in December 2026. Live Activities: iOS 16.1. Stale time: iOS 16.2. Start by push: iOS 17.2. Channels: iOS 18. Planned start: iOS 26. Android live updates: Android 16, with `androidx.core` 1.17 or newer. The docs list the request and its permission only from Android 16’s update 36.1. They don’t say what a phone without that update shows, so test it. expo-widgets (version 58) needs iOS 16.4. Voltra is at version 2.9.',
  },
};
