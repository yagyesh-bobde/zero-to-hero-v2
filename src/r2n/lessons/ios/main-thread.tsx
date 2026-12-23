import { useEffect, useState } from 'react';
import { Btn, Choice, Item, Lanes, Phone, Rich, Side, Sides, type Block } from '../../kit';
import { balanced, noComments } from '../../kit/text';
import { choice, codeStep, toggle, type Lesson, type WatchProps } from '../../types';

const PLACES = ['Main', 'JavaScript', 'Background'] as const;
type Place = (typeof PLACES)[number];
const LENGTHS = ['2 s', '8 s', '30 s'] as const;
type Length = (typeof LENGTHS)[number];
/** Example number: how long iOS waits for a stuck main thread in this model. */
const LIMIT = 20;
const START = 1;
const SONGS = ['Blue boat', 'Rain song', 'Two foxes', 'Long road', 'Paper moon', 'Old train', 'Warm bread', 'Last bus', 'Snow day', 'Little fire'];

function Watch({ done }: WatchProps) {
  const [place, setPlace] = useState<Place>('Main');
  const [length, setLength] = useState<Length>('8 s');
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const [killed, setKilled] = useState(false);
  const work = Number(length.split(' ')[0]);
  const span = work + 4;
  const now = progress * span;
  const dies = place === 'Main' && work > LIMIT;
  const end = START + (dies ? LIMIT : work);
  const over = now >= span || (dies && now >= end);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setProgress((p) => Math.min(p + 0.02, 1)), 60);
    return () => window.clearInterval(id);
  }, [running]);
  useEffect(() => {
    if (!running || !over) return;
    setRunning(false);
    if (dies) setKilled(true);
    else if (killed && place === 'Background') done();
  }, [running, over, dies, killed, place, done]);
  const start = (nextPlace: Place, nextLength: Length) => {
    setPlace(nextPlace);
    setLength(nextLength);
    setProgress(0);
    setRunning(true);
  };

  const working = now >= START && now < end;
  const closed = dies && now >= end;
  /** The seconds in which this thread was free. */
  const free = (blocked: boolean) => (blocked && now > START ? (now < end ? START : now - (end - START)) : now);
  const scrolled = free(place === 'Main');
  const taps = Math.floor(place === 'Background' ? now : now < START ? now : now < end ? START : now);
  const ms = (seconds: number) => seconds * 1000;
  const lane = (blocked: boolean, text: string): Block[] =>
    blocked
      ? [
          { at: 0, len: ms(START), text: '', tone: 'good' },
          { at: ms(START), len: ms(end - START), text: 'Reads the songs', tone: 'bad' },
          ...(dies ? [] : [{ at: ms(end), len: ms(span - end), text, tone: 'good' as const }]),
        ]
      : [{ at: 0, len: ms(dies ? end : span), text, tone: 'good' }];
  const said = closed
    ? 'iOS waited, then **closed the app**. The crash report has the code `0x8badf00d`. Say it out loud: “ate bad food”.'
    : !working
      ? now >= span
        ? place === 'Background'
          ? 'The songs are there, and nobody noticed the work.'
          : 'The songs are there. The person waited with a stuck app.'
        : 'A finger scrolls the list and taps the heart once per second.'
      : place === 'Main'
        ? '**Everything is stuck.** No scrolling, no taps.'
        : place === 'JavaScript'
          ? 'It scrolls. But the heart doesn’t count, because your JS is busy.'
          : 'It scrolls **and** the heart counts.';
  return (
    <Sides>
      <Side label="The phone">
        <Phone title={closed ? undefined : 'My songs'} label="Song app" height={250}>
          {closed ? (
            <div className="grid flex-1 grid-cols-4 content-center gap-3">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="aspect-square rounded-xl bg-muted" />
              ))}
            </div>
          ) : (
            <>
              <div className="min-h-0 flex-1 overflow-hidden">
                <div className="grid gap-1.5" style={{ transform: `translateY(-${(scrolled / span) * 240}px)` }}>
                  {SONGS.map((song) => (
                    <div key={song} className="flex h-9 shrink-0 items-center rounded-lg border bg-card px-3">
                      {song}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted px-3 py-2">
                <span>Hearts</span>
                <span className="font-semibold tabular-nums">♥ {taps}</span>
              </div>
            </>
          )}
        </Phone>
        <p className="min-h-[4.5em] text-center text-[15px] sm:min-h-[3em]">
          <Rich>{said}</Rich>
        </p>
      </Side>
      <Side label="The work: read the songs">
        <fieldset disabled={running} className="grid min-w-0 gap-3 disabled:opacity-60">
          <Choice label="Which thread does it?" options={PLACES} value={place} onChange={(next) => start(next as Place, length)} />
          <Choice label="How long does it take?" options={LENGTHS} value={length} onChange={(next) => start(place, next as Length)} />
          <Btn variant="primary" onClick={() => start(place, length)} disabled={running}>
            Read the songs
          </Btn>
        </fieldset>
        <Lanes
          span={ms(span)}
          now={ms(Math.min(now, dies ? end : span))}
          label="What each thread does"
          lanes={[
            { name: 'Main thread: draws, scrolls, feels taps', blocks: lane(place === 'Main', 'Scrolls') },
            { name: 'JavaScript thread: your React code', blocks: lane(place === 'JavaScript', 'Counts hearts') },
            { name: 'Background thread', blocks: place === 'Background' ? [{ at: ms(START), len: ms(work), text: 'Reads the songs', tone: 'info' }] : [] },
          ]}
        />
      </Side>
    </Sides>
  );
}

/* Where each line of the code step stands on the time line, in ms. */
const AT: Record<string, number> = {
  'func importSongs': 60,
  'spinner.startAnimating': 120,
  'DispatchQueue.global': 200,
  'title = "Importing': 260,
  'self.readSongs()': 700,
  'let songs': 1200,
  'DispatchQueue.main': 1560,
  'self.spinner.stop': 1680,
  'self.list.show': 1900,
};

type Where = 'main' | 'background' | 'main-sync' | 'background-sync' | 'task' | 'caller';
/** Finds out on which thread the first `call` in this Swift text runs. */
function whereAt(source: string, index: number): Where {
  const queues = [...source.matchAll(/(?:let|var)\s+(\w+)\s*(?::\s*DispatchQueue\s*)?=\s*DispatchQueue\s*(?:\(|\.\s*global)/g)].map((m) => m[1]);
  const open: number[] = [];
  for (let i = 0; i < index; i += 1) {
    if (source[i] === '{') open.push(i);
    if (source[i] === '}') open.pop();
  }
  for (const at of open.reverse()) {
    const from = Math.max(source.lastIndexOf('{', at - 1), source.lastIndexOf('}', at - 1), source.lastIndexOf(';', at - 1)) + 1;
    const head = source.slice(from, at).replace(/\s+/g, '').replace(/\((?:execute|deadline):[^{]*$|\($/, '');
    const m = /(DispatchQueue\.main|DispatchQueue\.global\([^)]*\)|\w+)\.(async|asyncAfter|sync)$/.exec(head);
    if (m) {
      const main = m[1] === 'DispatchQueue.main';
      if (!main && !m[1].startsWith('DispatchQueue.global') && !queues.includes(m[1])) continue;
      return `${main ? 'main' : 'background'}${m[2] === 'sync' ? '-sync' : ''}` as Where;
    }
    if (/MainActor\.run$/.test(head)) return 'main';
    if (/Task(\.detached)?(\([^)]*\))?$/.test(head)) {
      if (/^\s*@MainActor\b/.test(source.slice(at + 1))) return 'main';
      return /Task\.detached/.test(head) ? 'background' : 'task';
    }
  }
  return 'caller';
}
/** Looks at every call. One call in the wrong place is enough to answer with that place. */
function whereRuns(source: string, call: RegExp, good: Where): Where | null {
  const places = [...source.matchAll(new RegExp(call.source, 'g'))].map((m) => whereAt(source, m.index));
  return places.find((place) => place !== good) ?? places[0] ?? null;
}
/** True when the code goes on after the block that reads, without waiting for the result. */
function leavesBlock(between: string): boolean {
  let depth = 0;
  for (const char of between) {
    if (char === '{') depth += 1;
    if (char === '}' && --depth < 0) return !/\.\s*value\b/.test(between);
  }
  return false;
}
const READ = /(?<!func\s)\breadSpots\s*\(/;
const SHOW = /\bmapView\s*\.\s*show\s*\(/;

export const lesson: Lesson = {
  id: 'main-thread',
  goal: 'find the work that freezes an iPhone app, and move it to another thread.',
  words: [
    ['Thread', 'One worker that does one thing after another. An app has several of them.'],
    ['Main thread', 'The worker that draws the screen and feels every tap. There is only one.'],
    ['Hang', 'The main thread is busy, so the screen doesn’t react for a moment.'],
    ['Watchdog', 'A guard in iOS. It closes apps whose main thread is stuck for too long.'],
    ['DispatchQueue', 'A waiting line for work. You put a block of code in, and a thread picks it up.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Who does the slow work?',
      intro: 'A finger scrolls a list and taps a heart. Then the app must read all songs. Press **Read the songs**. Next, try **30 s** on the main thread, and then the **Background** thread.',
      View: Watch,
      takeaway: 'The work takes just as long on every thread. What changes is **who can’t do their job meanwhile**. Slow work on the main thread stops the whole screen, and in the end iOS closes the app.',
      simulated: 'This is a model with example numbers. Apple doesn’t promise how many seconds you get, and it can differ per phone.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'Two jumps: **away** from the main thread for the slow part, and **back** to it for the screen. Watch the order of the lines. It is not from top to bottom.',
      file: 'SongImporter.swift',
      lang: 'swift',
      code: `
func importSongs() {
  spinner.startAnimating()

  DispatchQueue.global(qos: .userInitiated).async {
    let songs = self.readSongs()

    DispatchQueue.main.async {
      self.spinner.stopAnimating()
      self.list.show(songs)
    }
  }

  title = "Importing…"
}`,
      controls: {
        count: choice('How many songs?', ['10', '5,000']),
        scroll: toggle('The person scrolls meanwhile'),
      },
      frames: ({ count, scroll }) => {
        const main = 'main';
        const back = 'background';
        return [
          { at: 'func importSongs', say: 'The person taps **Import**. This native code starts on the main thread, like all code that reacts to a tap in UIKit, Apple’s screen library.', vars: { thread: main } },
          { at: 'spinner.startAnimating', say: 'The spinner is part of the screen. So the main thread must do this. We are on it, good.', vars: { thread: main } },
          { at: 'DispatchQueue.global', say: 'Put the block in a waiting line of the **background** threads. `async` means: don’t wait for it. `qos` says how urgent it is. `.userInitiated` means a person is waiting.', vars: { thread: main } },
          { at: 'title = "Importing', say: 'The main thread jumps over the block and goes on here **right away**. Then it is free again.', vars: { thread: main } },
          { at: 'self.readSongs()', say: count === '10' ? 'Meanwhile a background thread reads the songs. With 10 songs you would not notice it anywhere.' : 'Meanwhile a background thread reads 5,000 songs. That takes 3 seconds in this example. On the main thread, that would be a 3 second hang.', vars: { thread: back, 'main thread': 'free' } },
          ...(scroll ? [{ at: 'let songs', say: 'The person scrolls right now. It feels smooth, because the main thread has nothing else to do.', vars: { thread: back, 'main thread': 'scrolls' } }] : []),
          { at: 'DispatchQueue.main', say: 'The songs are read. Now we want to change the screen, and only the main thread may do that. So put the last part in **its** waiting line.', vars: { thread: back, 'main thread': 'free' } },
          { at: 'self.spinner.stop', say: 'Back on the main thread. The spinner stops.', vars: { thread: main } },
          { at: 'self.list.show', say: `And ${count} songs appear. This part is short, so nobody feels it.`, vars: { thread: main, songs: count } },
        ];
      },
      View: ({ values, frame }) => {
        const now = AT[String(frame.at)] ?? 0;
        return (
          <Lanes
            span={2000}
            now={now}
            label="Which thread is working"
            lanes={[
              {
                name: 'Main thread',
                blocks: [
                  { at: 40, len: 260, text: 'Start', tone: 'good' },
                  ...(values.scroll ? [{ at: 800, len: 600, text: 'Scrolls', tone: 'good' as const }] : []),
                  { at: 1600, len: 320, text: 'Show', tone: 'good' },
                ],
              },
              { name: 'Background thread', blocks: [{ at: 320, len: 1260, text: 'Reads the songs' }] },
            ]}
          />
        );
      },
      more: {
        title: 'And what does this mean for React Native?',
        body: 'Your React code runs on its own JavaScript thread. So a slow loop in JS doesn’t stop native scrolling, but buttons stop reacting. When JS calls a function of a native module, that function normally runs on a **background** queue, not on main. So a native module that touches the screen must jump to main first. Newer Swift code often uses `Task` and `await` for these jumps. `@MainActor` in front of something means: this runs on the main thread.',
        lang: 'swift',
        code: `Task.detached {
  let songs = await reader.readSongs()
  await MainActor.run {
    list.show(songs)
  }
}`,
      },
      simulated: 'We show the order that this code runs in. The lengths in the picture are not to scale.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'In a React Native recipe app, a tap starts a JS loop that runs for 3 seconds. The recipe on screen is a normal `ScrollView`. What does the person feel?',
          right: 1,
          options: [
            ['Nothing moves for 3 seconds', 'That happens when the **main** thread is busy. This loop keeps the JS thread busy.'],
            ['It still scrolls, but the buttons don’t react', 'Scrolling is native. The buttons need your JS, and that is stuck in the loop.'],
            ['Nothing, JS runs in the background', 'It is not the main thread, but your buttons still wait for it.'],
          ],
        },
        {
          ask: 'You get this crash report from a gym app. What happened?',
          lang: 'log',
          code: `Exception Type: EXC_CRASH (SIGKILL)
Termination Reason: Namespace SPRINGBOARD,
                    Code 0x8badf00d
scene-create watchdog transgression`,
          right: 2,
          options: [
            ['The app used too much memory', 'That gives another report. The code `0x8badf00d` always means: too slow.'],
            ['A value was `nil` and somebody used `!`', 'Then you would see “Fatal error” and a line of code. Here iOS closed the app from outside.'],
            ['The first screen took too long, so iOS closed the app', '“Scene-create” is the start of the app. The main thread was stuck there.'],
          ],
        },
        {
          ask: 'A download ends on a background thread. The code there sets `label.text = "Done"` directly. What happens?',
          right: 0,
          options: [
            ['Nobody knows: it can show late, look wrong or crash', 'Only the main thread may change the screen. A test may look fine, and it still breaks for someone.'],
            ['It works, a label is a small thing', 'The size doesn’t matter. Two threads touching the screen can get in each other’s way.'],
            ['iOS moves it to the main thread for you', 'It doesn’t. You must do that jump yourself.'],
          ],
        },
        {
          ask: 'An agent fixes a freeze with `DispatchQueue.global().sync { readSongs() }`. This line runs on the main thread. Is the freeze gone?',
          right: 1,
          options: [
            ['Yes, the work is on another queue now', 'It may be. But look at the last word before the block.'],
            ['No, the main thread waits until it is finished', '`sync` means: stand here until it is done. Waiting is as bad as working. It must be `async`.'],
            ['Yes, but only for small files', 'Small files are quick anyway. For the big ones, the main thread still stands and waits.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A photo app makes a picture sharper. That takes 2 seconds. Do the slow part in the background, then show the result. Type the missing words.',
      file: 'PhotoEditor.swift',
      lang: 'swift',
      code: `
func sharpen(_ photo: UIImage) {
  button.isEnabled = false

  DispatchQueue.[[away]](qos: .userInitiated).async {
    let result = self.filter.run(photo)

    DispatchQueue.[[back]].[[how]] {
      self.imageView.image = result
      self.button.isEnabled = true
    }
  }
}`,
      gaps: {
        away: {
          answer: 'global',
          hint: 'These queues belong to the whole app, not to the screen. The word means “for the whole world”.',
          say: (v) => (v === 'main' ? 'Then the slow filter runs on the main thread, and the app is stuck for 2 seconds.' : v === 'background' ? 'Right idea. But the queue has another name. “Background” is one of the values for `qos`.' : undefined),
        },
        back: {
          answer: 'main',
          hint: 'Who is allowed to change the picture on the screen?',
          say: (v) => (/^global/.test(v) ? 'The picture is part of the screen. A background thread must not touch it.' : v === 'ui' ? 'Right idea. Apple gives this thread another name.' : undefined),
        },
        how: {
          answer: 'async',
          hint: 'Put it in the line, and don’t stand there waiting.',
          say: (v) => (v === 'sync' ? 'That makes the background thread wait for the main thread. When both wait for each other, the app is stuck forever. Don’t wait.' : undefined),
        },
      },
      wrong: { away: 'main', back: 'global()', how: 'sync' },
      View: ({ right }) => (
        <div className="grid gap-4">
          <Lanes
            span={3000}
            label="Which thread does the filter"
            lanes={[
              { name: 'Main thread', blocks: right.away ? (right.back ? [{ at: 2300, len: 500, text: 'Show it', tone: 'good' }] : []) : [{ at: 300, len: 2000, text: 'Filter: stuck', tone: 'bad' }] },
              { name: 'Background thread', blocks: right.away ? [{ at: 300, len: 2000, text: 'Filter' }, ...(right.back ? [] : [{ at: 2300, len: 500, text: 'Show?', tone: 'bad' as const }])] : [] },
            ]}
          />
          <Item title="While the filter works" sub={right.away ? 'The app still scrolls' : 'The app is stuck'} tone={right.away ? 'good' : 'bad'} />
          <Item title="The sharp photo" sub={right.away && right.back && right.how ? 'Appears on the screen' : 'Not safe to show yet'} tone={right.away && right.back && right.how ? 'good' : 'bad'} />
        </div>
      ),
      passed: 'Right. `global` for the slow part, `main` for the screen, and `async` so nobody stands and waits.',
      simulated: 'We compare your words with the right ones. The times are example numbers.',
    },
    {
      kind: 'text',
      title: 'Now write it yourself',
      task: 'This parking map freezes for 4 seconds, because `readSpots()` is slow. Change `loadSpots()`: run `readSpots()` on a **background** thread, then call `mapView.show(spots)` on the **main** thread. Nothing may wait with `sync`.',
      file: 'SpotLoader.swift',
      lang: 'swift',
      starter: `class SpotLoader {
  let mapView = SpotMap()

  func loadSpots() {
    let spots = readSpots()
    mapView.show(spots)
  }
}
`,
      answer: `class SpotLoader {
  let mapView = SpotMap()

  func loadSpots() {
    DispatchQueue.global(qos: .userInitiated).async {
      let spots = self.readSpots()
      DispatchQueue.main.async {
        self.mapView.show(spots)
      }
    }
  }
}
`,
      alts: [
        `class SpotLoader {
  let mapView = SpotMap()

  func loadSpots() {
    Task.detached(priority: .userInitiated) {
      let spots = await self.readSpots()
      await MainActor.run { self.mapView.show(spots) }
    }
  }
}`,
        `class SpotLoader {
  let mapView = SpotMap()
  private let queue = DispatchQueue(label: "spots")

  func loadSpots() {
    queue.async { [weak self] in
      guard let self else { return }
      let spots = self.readSpots()
      DispatchQueue.main
        .async { self.mapView.show(spots) }
    }
  }
}`,
        `class SpotLoader {
  let mapView = SpotMap()

  func loadSpots() {
    DispatchQueue.global().async {
      let spots = self.readSpots()
      Task { @MainActor in
        self.mapView.show(spots)
      }
    }
  }
}`,
        `class SpotLoader {
  let mapView = SpotMap()

  func loadSpots() {
    Task { @MainActor in
      let spots = await Task.detached { self.readSpots() }.value
      self.mapView.show(spots)
    }
  }
}`,
      ],
      wrong: [
        `class SpotLoader {
  let mapView = SpotMap()

  func loadSpots() {
    DispatchQueue.main.async {
      let spots = self.readSpots()
      self.mapView.show(spots)
    }
  }
}`,
        `class SpotLoader {
  let mapView = SpotMap()

  func loadSpots() {
    DispatchQueue.global().async {
      let spots = self.readSpots()
      self.mapView.show(spots)
    }
  }
}`,
        `class SpotLoader {
  let mapView = SpotMap()

  func loadSpots() {
    var spots: [Spot] = []
    DispatchQueue.global().sync {
      spots = self.readSpots()
    }
    mapView.show(spots)
  }
}`,
        `class SpotLoader {
  let mapView = SpotMap()

  func loadSpots() {
    DispatchQueue.global().async {
      let spots = self.readSpots()
      DispatchQueue.main.async { self.mapView.show(spots) }
    }
    let spots = readSpots()
    mapView.show(spots)
  }
}`,
        `class SpotLoader {
  let mapView = SpotMap()

  func loadSpots() {
    var spots: [Spot] = []
    DispatchQueue.global().async {
      spots = self.readSpots()
    }
    DispatchQueue.main.async {
      self.mapView.show(spots)
    }
  }
}`,
      ],
      hints: [
        'You need two blocks, one inside the other. The outer one is for the slow part.',
        'The outer block starts with `DispatchQueue.global().async {`. Inside a block, write `self.` before `readSpots()` and `mapView`.',
        'The inner block is `DispatchQueue.main.async { self.mapView.show(spots) }`. It goes right after the line that reads.',
      ],
      checks: [
        { name: 'The brackets match', test: (text) => balanced(noComments(text)) || 'Not complete yet. A `{` or `(` has no partner.' },
        {
          name: 'readSpots() runs in the background',
          test: (text) => {
            const where = whereRuns(noComments(text), READ, 'background');
            if (where === null) return 'Nobody calls `readSpots()` now. The map would stay empty.';
            if (where === 'background') return true;
            if (where === 'background-sync') return '`sync` makes the main thread wait for 4 seconds. That is the same freeze. Use `async`.';
            if (where === 'task') return 'A plain `Task` can start on the main thread. Use `Task.detached` or `DispatchQueue.global().async`.';
            return where === 'caller' ? '`readSpots()` still runs on the main thread. The map is stuck for 4 seconds.' : 'You put `readSpots()` in the line of the **main** thread. It runs a moment later, but the freeze is the same.';
          },
        },
        {
          name: 'The map changes on the main thread',
          test: (text) => {
            const source = noComments(text);
            const where = whereRuns(source, SHOW, 'main');
            const read = whereRuns(source, READ, 'background');
            if (where === null) return 'Nobody calls `mapView.show(spots)` now.';
            if (where === 'main' && (read === 'background' || read === 'task')) {
              const [from, to] = [READ.exec(source)?.index ?? 0, SHOW.exec(source)?.index ?? 0];
              if (to < from) return 'The map is told to show the spots before they are read.';
              return !leavesBlock(source.slice(from, to)) || 'The jump to main stands next to the background block, so it doesn’t wait for the spots. Put it inside, right after the line that reads.';
            }
            if (where === 'main-sync') return 'The jump goes to main, but with `sync`. Use `async`, so no thread has to wait.';
            if (where === 'background' || where === 'background-sync') return 'You change the map from a background thread. Only the main thread may touch the screen.';
            if (where === 'task') return 'A plain `Task` here doesn’t say which thread it uses. Write `DispatchQueue.main.async`, or `Task { @MainActor in`.';
            return read === 'background' ? 'A `mapView.show(spots)` stands outside of your blocks. It belongs inside `DispatchQueue.main.async { ... }`, after the reading.' : 'First move the reading away. Then jump back to main for this line.';
          },
        },
      ],
      View: ({ passed }) => {
        const read = passed.includes('readSpots() runs in the background');
        const show = passed.includes('The map changes on the main thread');
        return (
          <div className="grid gap-4">
            <Lanes
              span={5000}
              label="Which thread reads the spots"
              lanes={[
                { name: 'Main thread', blocks: read ? (show ? [{ at: 4100, len: 700, text: 'Map', tone: 'good' }] : []) : [{ at: 100, len: 4000, text: 'Reads: stuck', tone: 'bad' }] },
                { name: 'Background thread', blocks: read ? [{ at: 100, len: 4000, text: 'Reads the spots' }, ...(show ? [] : [{ at: 4100, len: 700, text: 'Map?', tone: 'bad' as const }])] : [] },
              ]}
            />
            <Item title="Moving the map meanwhile" sub={read ? 'Works' : 'Stuck for 4 seconds'} tone={read ? 'good' : 'bad'} />
            <Item title="Free parking spots" sub={read && show ? 'Appear on the map' : 'Not safe yet'} tone={read && show ? 'good' : 'bad'} />
          </div>
        );
      },
      passed: 'People can move the map while the spots load. Away for the slow part, back for the screen.',
      simulated: 'We read your Swift and find out which thread each call would use. We don’t run it. 4 seconds is an example.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Always start with fresh settings', body: 'The trail app sometimes started with old map settings. Now it gets them from our server first, and then starts React Native. The file is tiny (2 KB), so it takes no time.' },
      file: 'SceneDelegate.swift',
      lang: 'swift',
      diff: `
  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options: UIScene.ConnectionOptions
  ) {
+   let file = "https://trails.example/settings.json"
+   if let url = URL(string: file),
+      let data = try? Data(contentsOf: url) {
+     settings.load(data)
+   }
    startReactNative(in: scene)
  }`,
      bug: {
        line: 'Data(contentsOf: url)',
        why: 'This one call goes to the internet and **waits for the answer**, on the main thread, before anything is on the screen.',
        miss: 'That line is quick. Which one has to wait for something far away?',
        missAt: {
          'settings.json': 'This is only a text with an address. Nothing is loaded here yet.',
          'URL(string: file)': 'This turns the text into an address. It doesn’t go to the internet.',
          'settings.load(data)': 'Reading 2 KB that are already here is quick. How did they get here?',
          'startReactNative(in: scene)': 'This was here before, and it works. But what must be finished before we get here?',
        },
      },
      questions: [
        {
          ask: 'Who gets hurt, and how?',
          right: 2,
          options: [
            ['Nobody, 2 KB is tiny', 'The size is not the problem. Finding the server and waiting for it is.'],
            ['People with an old phone: it uses too much memory', '2 KB is nothing for memory. Think about the network.'],
            ['A hiker with a weak signal: the app hangs at the start, and iOS may close it', 'On office Wi-Fi it takes a blink. On a mountain it can take half a minute.'],
          ],
        },
        {
          ask: 'What is a good small fix?',
          right: 0,
          options: [
            ['Start with the settings saved last time, and get new ones with `URLSession` meanwhile', '`URLSession` doesn’t block the main thread. The app opens at once, also without a signal.'],
            ['Put the lines in `DispatchQueue.main.async`', 'Then the main thread does the same waiting, only a moment later.'],
            ['Move the lines below `startReactNative`', 'They still run on the main thread. The first screen would freeze instead.'],
          ],
        },
      ],
      takeaway: 'when native code reads a file or calls a server, ask: **“which thread waits for this?”** At the start of the app, the answer must never be the main thread.',
    },
  ],
  recap: {
    points: [
      'The main thread draws, scrolls and feels taps. While it works or waits, the screen is stuck.',
      'If it is stuck for too long, iOS closes the app. The crash report says `0x8badf00d`.',
      '`DispatchQueue.global().async` for slow work. `DispatchQueue.main.async` to change the screen.',
      '`sync` makes the current thread wait. Don’t use it on the main thread.',
      'Your JS has its own thread. When JS is busy, native scrolling works, but your buttons don’t.',
    ],
    explain: {
      ask: 'A teammate shows you a crash report with `0x8badf00d` and asks: “Which line crashed?”',
      answer:
        'No line crashed. iOS closed the app from outside, because the main thread was stuck for too long. That code is the watchdog. The report says when: scene-create means the app was starting, scene-update means it was already open. I would look at what the main thread was doing in the report. Often it waits for a file or the network. Then I move that work to a background thread and jump back to main only to show the result.',
    },
    sources: [
      { title: 'Apple: Addressing watchdog terminations', url: 'https://developer.apple.com/documentation/xcode/addressing-watchdog-terminations' },
      { title: 'Apple: Understanding hangs in your app', url: 'https://developer.apple.com/documentation/xcode/understanding-hangs-in-your-app' },
      { title: 'Apple: Improving app responsiveness', url: 'https://developer.apple.com/documentation/xcode/improving-app-responsiveness' },
      { title: 'Apple: DispatchQueue', url: 'https://developer.apple.com/documentation/dispatch/dispatchqueue' },
      { title: 'React Native: Threading model (older page, the threads are the same)', url: 'https://reactnative.dev/architecture/threading-model' },
    ],
    versions: 'Checked with React Native 0.89 and Xcode 27. In very new Swift projects the compiler can put your code on the main thread by default. The rule stays the same: slow work must leave it.',
  },
};
