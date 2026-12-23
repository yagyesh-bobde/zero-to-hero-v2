import { useState } from 'react';
import { Badge, Btn, Item, Lanes, Note, Phone, Rich, Row, Side, Sides, SystemDialog, useTimeouts, type Block } from '../../kit';
import { balanced, noComments } from '../../kit/text';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

type Where = 'main' | 'js' | 'background';
const SPAN = 8000;
const TAP = 1000;
const JOB = { at: 400, len: 6600 };
const PLACES: { id: Where; name: string }[] = [
  { id: 'main', name: 'On the main thread' },
  { id: 'js', name: 'On the JS thread' },
  { id: 'background', name: 'On a background thread' },
];

function lanesFor(where: Where | null) {
  const job: Block = { at: JOB.at, len: JOB.len, text: 'Make the video', tone: where === 'main' ? 'bad' : where === 'js' ? 'warn' : 'info' };
  const end = JOB.at + JOB.len;
  const main: Block[] = where === 'main' ? [job] : where ? [{ at: 0, len: SPAN, text: 'Draws and scrolls', tone: 'good' }] : [];
  const js: Block[] = where === 'js' ? [job, { at: end, len: 1000, text: 'Like', tone: 'good' }] : where === 'background' ? [{ at: TAP, len: 1000, text: 'Like', tone: 'good' }] : [];
  return [
    { name: 'Main thread: draws, takes touches', blocks: main },
    { name: 'JS thread: your React code', blocks: js },
    { name: 'Background thread', blocks: where === 'background' ? [job] : [] },
  ];
}

function Watch({ done }: WatchProps) {
  const [where, setWhere] = useState<Where | null>(null);
  const [now, setNow] = useState(0);
  const [seen, setSeen] = useState<Where[]>([]);
  const { after, clear } = useTimeouts();
  const end = where === 'main' ? TAP + 5000 : SPAN;
  const busy = where !== null && now < end;
  const start = (next: Where) => {
    clear();
    setWhere(next);
    setNow(0);
    const stop = next === 'main' ? TAP + 5000 : SPAN;
    const ticks = stop / 250;
    for (let i = 1; i <= ticks; i += 1) after(i * 110, () => setNow(i * 250));
    after(ticks * 110 + 20, () => {
      const all = [...new Set([...seen, next])];
      setSeen(all);
      if (all.includes('main') && all.length >= 2) done();
    });
  };
  const tapped = where !== null && now >= TAP;
  const jobRuns = now >= JOB.at && now < JOB.at + JOB.len;
  const frozen = where === 'main' && jobRuns;
  const anr = where === 'main' && now >= TAP + 5000;
  const liked = tapped && (where === 'background' ? now >= TAP + 250 : where === 'js' && now >= JOB.at + JOB.len);
  const says = !where
    ? 'Making a video takes almost 7 seconds. **Who should do that work?** Pick one.'
    : anr
      ? '**Android asks the user to close your app.** A tap waited for 5 seconds, and the main thread never answered.'
      : !busy
        ? where === 'js'
          ? 'Scrolling worked, but the **Like** waited for 6 seconds. No warning from Android, only an annoyed user.'
          : 'Scrolling worked, and the Like was there at once. The video was made on the side.'
        : tapped
          ? 'The user has tapped **Like** and is scrolling…'
          : 'The work starts…';
  return (
    <Sides>
      <Side label="The app">
        <Phone
          os="android"
          title="Holiday"
          label="Video app"
          height={230}
          overlay={
            anr ? (
              <SystemDialog title="Holiday isn’t responding">
                <span className="rounded-lg border py-1.5 text-[13px]">Close app</span>
                <span className="rounded-lg border py-1.5 text-[13px]">Wait</span>
              </SystemDialog>
            ) : undefined
          }
        >
          <Item title="Scrolling" sub={!where ? 'Works' : frozen ? 'Frozen' : 'Smooth'} tone={!where ? undefined : frozen ? 'bad' : 'good'} />
          <Item title="Like" sub={!tapped ? 'Not tapped' : liked ? 'Liked' : 'Tapped, no answer yet'} tone={!tapped ? undefined : liked ? 'good' : 'warn'} />
        </Phone>
        <Row className="justify-center">
          {PLACES.map((place) => (
            <Btn key={place.id} size="sm" variant={where === place.id ? 'primary' : 'outline'} disabled={busy} onClick={() => start(place.id)}>
              {place.name}
            </Btn>
          ))}
        </Row>
      </Side>
      <Side label="Who is doing what">
        <Note live tone={anr ? 'bad' : where && !busy ? (where === 'js' ? 'warn' : 'good') : 'plain'} className="min-h-[104px]">
          <Rich>{says}</Rich>
        </Note>
        <Lanes lanes={lanesFor(where)} span={SPAN} now={where ? now : 0} label="Three threads over eight seconds" />
      </Side>
    </Sides>
  );
}

type Thread = 'main' | 'background';
/** Which thread does the call at `target` run on? Follows the blocks around it, from outside to inside. */
function threadOf(source: string, target: RegExp): Thread | null {
  const text = noComments(source);
  const m = target.exec(text);
  if (!m) return null;
  const stack: Thread[] = ['main'];
  for (let i = 0; i < m.index; i += 1) {
    if (text[i] === '{') {
      const before = text.slice(0, i);
      const pool = /(?:launch|withContext|async)\s*\(\s*(?:context\s*=\s*)?Dispatchers\s*\.\s*(\w+)[^(){}]*\)\s*$/.exec(before)?.[1] ?? /CoroutineScope\s*\(\s*Dispatchers\s*\.\s*(\w+)[^(){}]*\)\s*\.\s*launch\s*$/.exec(before)?.[1];
      const next: Thread | undefined = pool ? (/^Main/.test(pool) ? 'main' : 'background') : /\bthread\s*(\([^(){}]*\))?\s*$/.test(before) ? 'background' : /(runOnUiThread|\.\s*post)\s*$/.test(before) ? 'main' : undefined;
      stack.push(next ?? stack.at(-1)!);
    }
    if (text[i] === '}' && stack.length > 1) stack.pop();
  }
  return stack.at(-1)!;
}
/** Where the outer `launch { ... }` around this call begins. -1 when it is in none. */
function launchOf(source: string, target: RegExp): number {
  const text = noComments(source);
  const m = target.exec(text);
  const stack: number[] = [];
  for (let i = 0; m && i < m.index; i += 1) {
    if (text[i] === '{') stack.push(/\blaunch\s*(\([^{}]*\))?\s*$/.test(text.slice(0, i)) ? i : -1);
    if (text[i] === '}') stack.pop();
  }
  return stack.find((at) => at >= 0) ?? -1;
}
const READ = /store\s*\.\s*readAll\s*\(\s*\)/;
const SHOW = /list\s*\.\s*show\s*\(/;
/** `launch` doesn't wait. A `show` after its block runs before the tickets are there. */
const tooEarly = (text: string) => launchOf(text, READ) >= 0 && (launchOf(text, SHOW) < 0 || (launchOf(text, SHOW) !== launchOf(text, READ) && !/\.\s*await\s*\(/.test(noComments(text))));

export const lesson: Lesson = {
  id: 'main-thread',
  goal: 'say which thread is busy when an app freezes, keep slow work off the main thread, and read the first lines of an ANR.',
  words: [
    ['Thread', 'One worker inside your app. It does one thing at a time.'],
    ['Main thread', 'The worker that draws the screen and takes every touch. Also called the UI thread.'],
    ['Frame', 'One picture on the screen. Smooth means 60 of them each second, or more.'],
    ['ANR', '“App not responding”. Android shows a window that offers to close your app.'],
    ['Coroutine', 'Kotlin’s way to wait without blocking, a bit like `async` and `await`.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Who should do the slow work?',
      intro: 'An app makes a video from your photos. One second in, the user taps **Like** and scrolls. Let the **main thread** do the work first. Then try another one.',
      View: Watch,
      takeaway: 'The main thread draws and listens. If it is busy, everything freezes, and after 5 seconds without an answer to a touch Android steps in. If only the **JS thread** is busy, scrolling still works, but your buttons are late.',
      simulated: 'A model with example numbers, played faster than real time. The 5 seconds for a touch are real on normal Android. Some phone makers change them.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A photo app makes a picture smaller, in Kotlin. The slow part goes to a background thread. **Only the drawing** comes back to the main thread.',
      file: 'PhotoScreen.kt',
      lang: 'kotlin',
      code: `
class PhotoScreen(private val scope: CoroutineScope) {

  fun onSaveTap(photo: Photo) {
    spinner.show()

    scope.launch(Dispatchers.Default) {
      val small = shrink(photo)

      withContext(Dispatchers.Main) {
        spinner.hide()
        preview.show(small)
      }
    }
  }
}`,
      controls: { time: choice('`shrink` takes', ['10 ms', '300 ms', '6000 ms']) },
      frames: ({ time }) => {
        const ms = Number.parseInt(time, 10);
        const missed = Math.floor(ms / 16);
        const bad = ms < 16 ? 'On the main thread it would fit in one frame, but only just.' : ms < 5000 ? `On the main thread, the screen would stand still for about ${missed} frames.` : 'On the main thread, one touch would be enough for an ANR.';
        return [
          { at: 'fun onSaveTap', say: 'The user taps. Every touch arrives on the **main thread**, so this function runs there.', vars: { 'this line runs on': 'main' } },
          { at: 'spinner.show()', say: 'Only the main thread may change views, so this is the right place. It must stay quick: a new frame is due every 16 ms.', vars: { 'this line runs on': 'main', 'time for a frame': '16 ms' } },
          { at: 'scope.launch(Dispatchers.Default)', say: '`launch` starts a **coroutine**. `scope` is its owner: when the owner ends, the work stops. `Dispatchers.Default` sends it to a background worker. The main thread doesn’t wait. It goes back to drawing.', vars: { 'this line runs on': 'main', 'main is': 'free again' } },
          { at: 'val small = shrink', say: `The slow part takes ${ms} ms, far away from the screen. ${bad}`, vars: { 'this line runs on': 'background', 'main is': 'drawing' } },
          { at: 'withContext(Dispatchers.Main)', say: 'The result is ready. We want to change views, so we go back to the main thread.', vars: { 'this line runs on': 'main' } },
          { at: ['spinner.hide()', 'preview.show(small)'], say: 'Two quick changes, and the new picture is there.', vars: { 'this line runs on': 'main' } },
        ];
      },
      View: ({ values, index }) => {
        const ms = Number.parseInt(values.time, 10);
        const span = ms < 16 ? 48 : ms < 5000 ? 500 : 9000;
        const tap = span * 0.16;
        const now = [0, tap, tap, tap + ms * 0.6, tap + ms, tap + ms + span * 0.16][index];
        const quick = span * 0.16;
        return (
          <div className="rounded-2xl border bg-card p-4">
            <Lanes
              label="Two threads"
              span={span}
              now={now}
              lanes={[
                { name: 'Main thread', blocks: [{ at: 0, len: tap, text: 'Draw', tone: 'good' }, { at: tap, len: ms, text: 'Free', tone: 'good' }, { at: tap + ms, len: quick, text: 'Show', tone: 'info' }] },
                { name: 'Background thread', blocks: [{ at: tap, len: ms, text: 'shrink', tone: 'info' }] },
              ]}
            />
          </div>
        );
      },
      more: {
        title: 'Where is the JS thread in this picture?',
        body: 'It is a third worker. Your components, your `onPress` functions and your API answers run there. The main thread hands touches over to it. So there are two ways to be slow. **JS is busy:** scrolling works, buttons are late. **Main is busy:** nothing works at all. An endless loop in JS makes your buttons dead, but Android may not show an ANR for it, because the main thread still answers.',
      },
      simulated: 'Kotlin can’t run in a browser. The times are example numbers. A screen with 120 frames each second gives you only 8 ms for one frame.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'The list scrolls smoothly, but a tap on a row does nothing for two seconds. Which thread is busy?',
          right: 1,
          options: [
            ['The main thread', 'Then the list could not scroll. The main thread moves it.'],
            ['The JS thread', 'Native scrolling goes on without JS. Your `onPress` has to wait until JS is free.'],
            ['A background thread', 'That is what background threads are for. They can be busy without anybody noticing.'],
          ],
        },
        {
          ask: 'A function on the main thread takes 50 ms. What does the user notice?',
          right: 0,
          options: [
            ['A small hiccup: about three frames are missing', 'A frame is due every 16 ms. For 50 ms the picture stands still.'],
            ['Nothing, 50 ms is very fast', 'It is fast for a person, but slow for an animation. You can see it while scrolling.'],
            ['The “isn’t responding” window', 'That needs about 5 seconds without an answer to a touch.'],
          ],
        },
        {
          ask: 'This is the top of an ANR report. Where do you look first?',
          code: `ANR in com.parking.app (com.parking.app/.MainActivity)
Reason: Input dispatching timed out

"main" prio=5 tid=1 Runnable
  at com.parking.TicketStore.readAll(TicketStore.kt:42)
  at com.parking.ParkingModule.getTickets(ParkingModule.kt:18)

"mqt_v_js" prio=5 tid=31 Native
  at ...`,
          lang: 'log',
          right: 2,
          options: [
            ['`mqt_v_js`, because the app is written in JS', 'That is the JS thread. An ANR is always about the thread called `main`.'],
            ['`MainActivity`, because it is in the first line', 'That is only the window that was open. It doesn’t say what the thread was doing.'],
            ['`TicketStore.kt`, line 42', 'Find `"main"`, then the first line with your own code. That is what it was doing.'],
          ],
        },
        {
          ask: 'The user is **not** touching the phone. The main thread is blocked for 6 seconds. What about the 5 second rule?',
          right: 1,
          options: [
            ['The window shows after exactly 5 seconds', 'The clock for touches starts with a touch. There was none.'],
            ['No touch is waiting, so this rule doesn’t start', 'You were lucky. The screen was frozen, and the next user will tap. Other timers, for example for work in the background, have their own rules.'],
            ['Android makes the thread faster', 'Android can’t speed up your work. It can only offer to close the app.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A library app reads a whole book from **disk** and then shows it. `Dispatchers.IO` is the pool of background workers for waiting: files and network. Fill the gaps, and watch the main thread.',
      file: 'BookScreen.kt',
      lang: 'kotlin',
      code: `
fun openBook(id: String) {
  title.text = "Opening…"

  scope.[[start]](Dispatchers.[[pool]]) {
    val pages = disk.readBook(id)

    withContext(Dispatchers.[[screen]]) {
      reader.show(pages)
    }
  }
}`,
      gaps: {
        start: {
          answer: 'launch',
          hint: 'Which word starts a coroutine and doesn’t wait for it? Rockets do it too.',
          say: (v) => (v === 'runBlocking' ? 'That one **blocks** the thread until the work is done. It is the opposite of what we want.' : v === 'async' ? 'That is for when you want an answer back later. Here we only start something.' : undefined),
        },
        pool: {
          answer: 'IO',
          hint: 'Reading a file is input and output. Two capital letters.',
          say: (v) => (v === 'Main' ? 'Then the main thread reads the disk, and the app freezes.' : v === 'Default' ? 'It would not freeze. But `Default` is for calculating. For files there is a better pool.' : v.toUpperCase() === 'IO' ? 'Yes, with two capital letters.' : undefined),
        },
        screen: {
          answer: 'Main',
          hint: 'Only one thread may change what is on the screen.',
          say: (v) => (v === 'IO' ? 'A background thread may not touch views. The app would crash with an error.' : v === 'main' ? 'Yes, with a capital letter.' : v === 'UI' ? 'People do call it the UI thread. In Kotlin the name is `Main`.' : undefined),
        },
      },
      wrong: { start: 'launch', pool: 'Main', screen: 'Main' },
      View: ({ right, values, passed }) => {
        const off = right.start && right.pool;
        const typed = Boolean(values.start?.trim() && values.pool?.trim());
        const work: Block = { at: 100, len: 1800, text: 'readBook', tone: off ? 'info' : 'bad' };
        return (
          <div className="grid gap-4 rounded-2xl border bg-card p-4">
            <Item title="While the book opens" sub={off ? 'You can still scroll' : typed ? 'The screen is frozen' : 'Nobody reads the book yet'} tone={off ? 'good' : typed ? 'bad' : undefined} />
            <Lanes
              label="Two threads while a book opens"
              span={2400}
              lanes={[
                { name: 'Main thread', blocks: [...(off ? [{ at: 0, len: 1900, text: 'Free to draw', tone: 'good' as const }] : typed ? [work] : []), ...(passed ? [{ at: 1900, len: 400, text: 'show', tone: 'info' as const }] : [])] },
                { name: 'Background thread', blocks: off ? [work] : [] },
              ]}
            />
          </div>
        );
      },
      passed: 'The slow reading is on the side. The main thread only gets the short job at the end.',
      simulated: 'We compare your words with the right ones. The times in the picture are example numbers.',
    },
    {
      kind: 'text',
      title: 'Now write it yourself',
      task: 'A parking app freezes when it opens the ticket list. `loadTickets()` is called on the **main thread**. Rewrite it with `scope.launch`: read with `store.readAll()` on a **background** thread, then show the result with `list.show(tickets)` on the **main** thread. `scope`, `store` and `list` are given to you.',
      file: 'TicketScreen.kt',
      lang: 'kotlin',
      starter: `fun loadTickets() {
  val tickets = store.readAll()
  list.show(tickets)
}
`,
      answer: `fun loadTickets() {
  scope.launch(Dispatchers.IO) {
    val tickets = store.readAll()

    withContext(Dispatchers.Main) {
      list.show(tickets)
    }
  }
}
`,
      alts: [
        `fun loadTickets() {
  scope.launch(Dispatchers.Main) {
    val tickets = withContext(Dispatchers.IO) { store.readAll() }
    list.show(tickets)
  }
}`,
        `fun loadTickets()
{
  scope.launch(Dispatchers.Default) {
    val all = store.readAll()
    // back to the screen
    launch(Dispatchers.Main) { list.show(all) }
  }
}`,
        `fun loadTickets() {
  scope.launch {
    list.show(withContext(Dispatchers.IO) { store.readAll() })
  }
}`,
      ],
      wrong: [
        `fun loadTickets() {
  scope.launch(Dispatchers.IO) {
    val tickets = store.readAll()
    list.show(tickets)
  }
}`,
        `fun loadTickets() {
  scope.launch(Dispatchers.Main) {
    val tickets = store.readAll()
    list.show(tickets)
  }
}`,
        `fun loadTickets() {
  scope.launch(Dispatchers.IO) {
    val tickets = store.readAll()
  }
  list.show(tickets)
}`,
        `fun loadTickets() {
  val tickets = runBlocking(Dispatchers.IO) { store.readAll() }
  scope.launch(Dispatchers.Main) { list.show(tickets) }
}`,
      ],
      hints: [
        'Put everything inside `scope.launch(Dispatchers.IO) { ... }`. Now the reading is on a background thread.',
        'Showing the list must go back to the main thread. That is what `withContext(Dispatchers.Main) { ... }` is for.',
        'So: `launch` on `IO`, then `val tickets = store.readAll()`, then `withContext` on `Main` with `list.show(tickets)` inside.',
      ],
      checks: [
        {
          name: 'The brackets match',
          test: (text) => balanced(noComments(text)) || 'Not complete yet. A `{` or `(` has no partner.',
        },
        {
          name: 'The reading is off the main thread',
          test: (text) => {
            const code = noComments(text);
            if (!READ.test(code)) return 'Read the tickets with `store.readAll()`.';
            if (/runBlocking/.test(code)) return '`runBlocking` makes the main thread wait until the work is done. The app still freezes. Use `scope.launch`.';
            if (!/\blaunch\b/.test(code)) return '`store.readAll()` still runs on the main thread. Start a coroutine with `scope.launch(Dispatchers.IO) { ... }`.';
            return threadOf(text, READ) === 'background' || 'There is a coroutine, but `store.readAll()` is still on the main thread. Which dispatcher is for files?';
          },
        },
        {
          name: 'The list is shown on the main thread',
          test: (text) => {
            const code = noComments(text);
            if (!SHOW.test(code)) return 'Show the result with `list.show(tickets)`.';
            if (threadOf(text, SHOW) !== 'main') return '`list.show` runs on a background thread. Only the main thread may change views. Go back with `withContext(Dispatchers.Main) { ... }`.';
            if (tooEarly(text)) return '`list.show` is outside the `launch` block that reads. `launch` doesn’t wait, so there are no tickets yet at that line. Move it inside the block.';
            return threadOf(text, READ) === 'background' || 'It is on the main thread now. Move the reading away first.';
          },
        },
      ],
      View: ({ text, done }) => {
        const read = threadOf(text, READ);
        const show = threadOf(text, SHOW);
        const blocking = /runBlocking/.test(noComments(text));
        const frozen = read === 'main' || blocking;
        const work: Block = { at: 200, len: 5200, text: 'readAll', tone: frozen ? 'bad' : 'info' };
        const early = read === 'background' && show !== null && tooEarly(text);
        const last: Block = { at: early ? 200 : 5400, len: 1100, text: 'show', tone: show === 'main' && !early ? 'good' : 'bad' };
        return (
          <div className="grid gap-4 rounded-2xl border bg-card p-4">
            <Item
              title="Tickets"
              sub={read === null ? 'Nobody reads them' : frozen ? 'Frozen while loading' : show === 'background' ? 'Crash: wrong thread' : early ? 'Shown before they are read' : 'Smooth while loading'}
              tone={read === null ? undefined : done ? 'good' : 'bad'}
              right={done ? <Badge tone="good">Fixed</Badge> : undefined}
            />
            <Lanes
              label="Your code on two threads"
              span={7000}
              lanes={[
                { name: 'Main thread', blocks: [...(read && frozen ? [work] : []), ...(show === 'main' ? [last] : [])] },
                { name: 'Background thread', blocks: [...(read && !frozen ? [work] : []), ...(show === 'background' ? [last] : [])] },
              ]}
            />
          </div>
        );
      },
      passed: 'The picture shows it: the long block moved to the background, and the main thread is free.',
      simulated: 'We read your Kotlin and work out which thread each call is on. Nothing runs. The times are example numbers.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Load the settings before the first screen', body: 'The app needs the newest settings from our server at the start. I load them with a **coroutine** on `Dispatchers.IO`, so the main thread is not blocked.' },
      file: 'MainActivity.kt',
      lang: 'kotlin',
      diff: `
  class MainActivity : ReactActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
      super.onCreate(savedInstanceState)
+
+     // Get the newest settings from the server
+     val settings = runBlocking {
+       withContext(Dispatchers.IO) {
+         settingsApi.download()
+       }
+     }
+     SettingsStore.save(settings)
    }
  }`,
      bug: {
        line: 'runBlocking {',
        why: '`onCreate` runs on the main thread, and `runBlocking` makes that thread **wait** until the download is done. The work is on another thread, but the main thread stands still anyway.',
        miss: 'That line is not the problem. Which line makes the main thread stand still until everything is done?',
        missAt: {
          'withContext(Dispatchers.IO)': 'This does move the download to a background worker. But who is waiting for it?',
          'settingsApi.download()': 'A download is slow, that is normal. The question is who has to wait.',
          'SettingsStore.save(settings)': 'It runs after the wait. Look for the wait itself.',
        },
      },
      questions: [
        {
          ask: 'Who gets hurt most?',
          right: 0,
          options: [
            ['People with a slow connection', 'The first screen waits for the server. They tap, nothing answers, and after 5 seconds Android offers to close the app.'],
            ['Nobody, because it uses `Dispatchers.IO`', 'The download is on `IO`. But the main thread waits next to it.'],
            ['Only people with an old Android version', 'It is the same on every version. It depends on the network.'],
          ],
        },
        {
          ask: 'What is the best small fix?',
          right: 1,
          options: [
            ['Change `Dispatchers.IO` to `Dispatchers.Default`', 'That is another pool of workers. The main thread would still wait.'],
            ['Start it with `lifecycleScope.launch`, and use the saved settings until it is done', 'The app opens at once with what it has. The new settings come in later. `lifecycleScope` belongs to the window and ends with it.'],
            ['Add a timeout of 10 seconds', 'Android already steps in after 5. And 4 frozen seconds are bad too.'],
          ],
        },
      ],
      takeaway: 'the word “coroutine” proves nothing. Ask: **is anyone on the main thread waiting for this?** Search for `runBlocking`, `.get()` and `Thread.sleep`.',
    },
  ],
  recap: {
    points: [
      'The main thread draws and takes touches. It has about 16 ms for each frame.',
      'If it doesn’t answer a touch within 5 seconds, Android shows the ANR window.',
      'JS busy: scrolling works, buttons are late. Main busy: everything is frozen.',
      'Do slow work with `launch` on `Dispatchers.IO` or `Default`. Come back to `Main` for the screen.',
      'In an ANR report, find the thread called `"main"`, then the first line of your own code.',
    ],
    explain: {
      ask: 'A user says: “your app froze, and then Android asked me to close it”. What happened, and where do you start?',
      answer:
        'That window is called an ANR, app not responding. It means that the user touched the screen, and our main thread didn’t answer for 5 seconds. The main thread draws the screen, so everything stood still. I would open the ANR report, look for the thread called main, and find the first line with our own code. That tells me what it was doing. Often it reads a big file or waits for the network. Then I move that work to a background thread.',
    },
    sources: [
      { title: 'Android docs: ANRs', url: 'https://developer.android.com/topic/performance/issues/anr' },
      { title: 'Android docs: Diagnose and fix ANRs', url: 'https://developer.android.com/topic/performance/anrs/diagnose-and-fix-anrs' },
      { title: 'Android docs: Slow rendering', url: 'https://developer.android.com/topic/performance/issues/render' },
      { title: 'Android docs: Kotlin coroutines', url: 'https://developer.android.com/kotlin/coroutines' },
      { title: 'React Native docs: Performance', url: 'https://reactnative.dev/docs/performance' },
    ],
    versions: 'Checked with Android 17 (API 37) and React Native 0.89. The JS thread is called `mqt_v_js` in reports of apps with the New Architecture.',
  },
};
