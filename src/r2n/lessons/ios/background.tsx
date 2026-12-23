import { useEffect, useRef, useState } from 'react';
import { Badge, Btn, Item, Log, Panel, Phone, Rich, Row, Side, Sides, type LogLine, type Tone } from '../../kit';
import { blockOf, noComments, squash } from '../../kit/text';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- 1. watch ---------- */

const UPLOAD = 16; // pretend seconds
const FREEZE = 5;

const Bar = ({ value, tone }: { value: number; tone: Tone }) => (
  <div className="h-2.5 overflow-hidden rounded-full bg-muted">
    <div className={`h-full rounded-full transition-[width] duration-150 ${{ good: 'bg-good', bad: 'bg-bad', warn: 'bg-warn', info: 'bg-info', plain: 'bg-foreground' }[tone]}`} style={{ width: `${value * 100}%` }} />
  </div>
);

function Watch({ done }: WatchProps) {
  const [sec, setSec] = useState(0);
  const [running, setRunning] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [back, setBack] = useState(false);
  const seen = useRef(false);

  const frozenAt = left === null ? null : left + FREEZE;
  const frozen = frozenAt !== null && sec >= frozenAt && frozenAt < UPLOAD;
  const plain = Math.min(sec, frozenAt ?? UPLOAD, UPLOAD) / UPLOAD;
  const asks = Math.min(sec, UPLOAD) / UPLOAD;
  const finished = sec >= UPLOAD;

  useEffect(() => {
    if (!running) return;
    if (sec >= UPLOAD) {
      setRunning(false);
      return;
    }
    const id = window.setTimeout(() => setSec(sec + 1), 150);
    return () => window.clearTimeout(id);
  }, [running, sec]);
  useEffect(() => {
    if (frozen && finished && !seen.current) {
      seen.current = true;
      done();
    }
  }, [frozen, finished, done]);

  const start = () => {
    setSec(0);
    setLeft(null);
    setBack(false);
    setRunning(true);
  };
  const home = left !== null && !back;
  const state = (value: number, isFrozen: boolean): [string, Tone] =>
    value >= 1 ? ['Sent', 'good'] : isFrozen ? (back ? ['Broken off', 'bad'] : ['Frozen', 'bad']) : value > 0 ? (home ? ['Still working', 'warn'] : ['Sending', 'info']) : ['Ready', 'plain'];
  const rows: { name: string; value: number; frozen: boolean; note: string }[] = [
    {
      name: 'App 1 doesn’t ask for time',
      value: plain,
      frozen,
      note: frozen ? (back ? 'The app woke up, but the server hung up long ago. The photo must start again.' : 'iOS stopped the app in the middle. No code runs. No error, no log.') : 'It sends the photo, and that’s it.',
    },
    { name: 'App 2 asks iOS for more time', value: asks, frozen: false, note: finished ? 'The photo is safe. The app told iOS “I’m done”, and now it sleeps too.' : 'Before it starts, it says: “please let me finish this”.' },
  ];

  return (
    <Sides>
      <Side label="Your iPhone">
        <Phone title={home ? undefined : 'Garden diary'} label="iPhone" height={214}>
          {home ? (
            <div className="mt-auto grid grid-cols-4 gap-2.5">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="aspect-square rounded-xl bg-muted" />
              ))}
            </div>
          ) : (
            <Item title="Photo of the roses" sub={back ? (frozen ? 'Only App 2 sent it' : 'Both apps sent it') : sec === 0 ? 'Not sent yet' : 'Sending to your diary'} />
          )}
        </Phone>
        <Row className="justify-center">
          {left === null ? (
            sec > 0 && !finished ? (
              <Btn variant="primary" onClick={() => setLeft(sec)}>
                Go to the home screen
              </Btn>
            ) : (
              <Btn variant="primary" onClick={start}>
                {finished ? 'Send it again' : 'Send the photo'}
              </Btn>
            )
          ) : back ? (
            <Btn onClick={start}>Send it again</Btn>
          ) : (
            <Btn variant="primary" disabled={!finished} onClick={() => setBack(true)}>
              Open the app again
            </Btn>
          )}
        </Row>
      </Side>
      <Side label="The same photo, in two apps">
        {rows.map((row) => {
          const [text, tone] = state(row.value, row.frozen);
          return (
            <Panel key={row.name} title={row.name} right={<Badge tone={tone}>{text}</Badge>}>
              <Bar value={row.value} tone={tone} />
              <p className="min-h-10 text-sm text-soft">{row.note}</p>
            </Panel>
          );
        })}
        <p className="text-sm text-soft" aria-live="polite">
          {left === null ? (finished ? 'You stayed in the app, so both photos were sent. Try again, and leave while it sends.' : 'Example numbers: the photo needs 16 seconds.') : `Seconds since you left the app: ${Math.max(0, sec - left)}`}
        </p>
      </Side>
    </Sides>
  );
}

/* ---------- 5. write ---------- */

const bodyOf = (text: string) => blockOf(noComments(text, 'c'), /func\s+refreshWeather\s*\(/) ?? '';
/** The name of the task: `let work = Task {` */
const taskName = (body: string) => /(?:let|var)\s+(\w+)\s*(?::[^=\n]+)?=\s*Task\b/.exec(body)?.[1];
const taskBlock = (body: string) => blockOf(body, /\bTask(?:\.detached)?\s*(?:\([^)]*\)\s*)?(?=\{)/) ?? '';

const PLAN = 'It plans the next refresh';
const LOAD = 'It loads the weather in a Task';
const DONE = 'It tells iOS when it is done';
const STOP = 'It stops when the time is up';

export const lesson: Lesson = {
  id: 'background',
  goal: 'say what an iPhone lets your app do after the user leaves it, and what it never promises.',
  words: [
    ['Background', 'Your app is not on the screen, but its code may still run for a short time.'],
    ['Suspended', 'Your app is frozen. It is still in memory, but none of its code runs, also not your JavaScript.'],
    ['Background mode', 'A line in `Info.plist` that says why your app may run in the background, for example to play music.'],
    ['BGTaskScheduler', 'The part of iOS where your app asks: “please wake me up later for some work”.'],
    ['App switcher', 'The view with all your open apps. Swiping an app up there closes it completely.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'What happens after you leave?',
      intro: 'You send a photo in a garden app. It takes a moment. Press **Send the photo**, and while it is sending, press **Go to the home screen**. Watch both apps.',
      View: Watch,
      takeaway: 'After you leave, an app has **about 5 seconds**. Then iOS freezes it. Work that must finish has to ask for more time, **before** it starts.',
      simulated: 'This is a model. The clock is faster than real life. How much extra time an app gets is up to iOS.',
    },
    codeStep({
      title: 'Ask iOS to wake you up later',
      intro: 'A news app wants fresh news before you open it. It can’t run all the time. But it can **ask** iOS to wake it for a moment. This is Swift, Apple’s language. Pick what iOS does with the wish.',
      file: 'NewsRefresh.swift',
      lang: 'swift',
      code: `
let id = "com.example.news.refresh"

func start() {  // while the app starts
  BGTaskScheduler.shared.register(
    forTaskWithIdentifier: id, using: nil
  ) { task in refresh(task) }
}

func planRefresh() {  // when the user leaves
  let wish = BGAppRefreshTaskRequest(identifier: id)
  wish.earliestBeginDate = Date.now + 15 * 60
  try? BGTaskScheduler.shared.submit(wish)
}

func refresh(_ task: BGTask) {  // iOS calls this
  planRefresh()
  let work = Task {
    await news.load()
    task.setTaskCompleted(success: !Task.isCancelled)
  }
  task.expirationHandler = { work.cancel() }
}`,
      controls: { day: choice('What happens later?', ['iOS wakes the app', 'Time runs out', 'Mia swipes the app away']) },
      frames: ({ day }) => [
        { at: 'BGTaskScheduler.shared.register', say: 'The app starts. It tells iOS: “for the job with this name, call `refresh`”. This must happen **while the app starts**, every time, because iOS may start the app only for this job.', vars: { time: '08:00' } },
        { at: 'BGAppRefreshTaskRequest', say: 'Mia leaves the app. Now we make a wish: a short refresh. The name must also be in `Info.plist`, or iOS says no.', vars: { time: '08:05' } },
        { at: 'wish.earliestBeginDate', say: '15 times 60 seconds is 15 minutes. But read the name: **earliest**. It means “not before 08:20”. It doesn’t mean “at 08:20”.', vars: { time: '08:05', 'not before': '08:20' } },
        { at: 'BGTaskScheduler.shared.submit', say: 'We hand in the wish. (`try?` means: if this fails, go on without an error.) From here on, iOS decides. It looks at the battery, the network and how often Mia uses the app.', vars: { time: '08:05', 'not before': '08:20' } },
        ...(day === 'Mia swipes the app away'
          ? [{ at: 'func refresh', say: 'Mia swiped the app away in the app switcher. For iOS that means “I don’t want this app now”. Don’t count on this function before she opens the app again.', vars: { time: 'the next day', refresh: 'didn’t run' } }]
          : [
              { at: '  planRefresh()', say: 'It is 11:40, more than three hours later. iOS wakes the app and calls `refresh`. One wish is good for **one** time, so we make the next wish first.', vars: { time: '11:40' } },
              { at: 'await news.load()', say: 'Now the real work. We have up to **30 seconds**. A `Task` is a piece of work that runs on its own, like an async function in JS.', vars: { time: '11:40' } },
              ...(day === 'Time runs out'
                ? [
                    { at: 'task.expirationHandler', say: 'The network is slow, and the time is up. iOS calls this handler: “stop now”. We cancel the work.', vars: { time: '11:41', work: 'cancelled' } },
                    { at: 'task.setTaskCompleted', say: 'The work stops, and we report `success: false`. An app that doesn’t answer in time gets ended by iOS.', vars: { time: '11:41', success: 'false' } },
                  ]
                : [{ at: 'task.setTaskCompleted', say: 'The news is saved. We tell iOS “I’m done”, and the app is frozen again. When Mia opens it at lunch, the news is already there.', vars: { time: '11:40', success: 'true' } }]),
            ]),
      ],
      View: ({ values: { day }, index }) => {
        const lines: [number, LogLine][] = [
          [0, '08:00  app starts'],
          [1, '08:05  Mia leaves the app'],
          [3, '08:05  wish: not before 08:20'],
          ...(day === 'Mia swipes the app away'
            ? ([[4, { text: '08:06  swiped away' }], [4, { text: 'no refresh today', tone: 'bad' }]] as [number, LogLine][])
            : ([
                [4, { text: '11:40  iOS wakes the app', tone: 'info' }],
                [4, 'the next wish is in'],
                [6, day === 'Time runs out' ? { text: '11:41  iOS: time is up', tone: 'warn' } : { text: '11:40  done, news is fresh', tone: 'good' }],
                [7, { text: '11:41  stopped, no fresh news', tone: 'warn' }],
              ] as [number, LogLine][])),
        ];
        return <Log label="Mia’s day (example times)" height={172} lines={lines.filter(([at]) => at <= index).map(([, line]) => line)} />;
      },
      more: {
        title: 'What goes in Info.plist? And which modes exist?',
        body: 'A refresh needs the mode `fetch` and the name of the job. There is a second kind, `BGProcessingTask` (mode `processing`). It can run for minutes, but only while nobody uses the phone. Other modes are for special apps: `audio` plays music, `location` follows a run, `voip` is for calls. Don’t take a mode you don’t need. Apple looks at this when it reviews your app.',
        lang: 'xml',
        code: `<key>UIBackgroundModes</key>
<array>
  <string>fetch</string>
</array>
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
  <string>com.example.news.refresh</string>
</array>`,
      },
      simulated: 'The code is not running here, and the times are examples. On a real phone, nobody can tell you the time before it happens.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'Think of a real phone in someone’s pocket.',
      questions: [
        {
          ask: 'A quiz app starts `setInterval` in JavaScript, and it ticks every second. The user goes to the home screen and comes back after 10 minutes. How many ticks happened while they were away?',
          right: 1,
          options: [
            ['About 600', 'That would need 10 minutes of running code. iOS froze the app after a few seconds, and JavaScript froze with it.'],
            ['Only a few', 'The app ran for some seconds and was then frozen. To know how long someone was away, save the start time and compare.'],
            ['None, and the app starts from zero', 'Frozen is not closed. The app is still in memory, so it goes on where it stopped.'],
          ],
        },
        {
          ask: 'A diary app sets `earliestBeginDate` to 03:00 for a backup. When does the backup run?',
          right: 2,
          options: [
            ['At 03:00', '`earliest` means “not before”. It is not an alarm clock.'],
            ['Between 03:00 and 03:15', 'There is no such window. Nobody promises an end time.'],
            ['Some time after 03:00, or not at all that night', 'iOS picks a good moment. It can be many hours later.'],
          ],
        },
        {
          ask: 'An app asks for more time with `beginBackgroundTask`, finishes its upload, and forgets to say “I’m done”. What happens when the time is over?',
          right: 0,
          options: [
            ['iOS ends the app', 'Every begin needs an end. The next time the user opens the app, it starts from the beginning.'],
            ['Nothing, the upload was finished', 'iOS can’t know that. It only sees an app that asked for time and never gave it back.'],
            ['iOS gives it more time', 'The time has a limit, and iOS sets it.'],
          ],
        },
        {
          ask: 'A user says: “your app never refreshes in the background”. Which of these can be the reason, with no bug in your code?',
          right: 1,
          options: [
            ['They have too many photos', 'Storage has nothing to do with waking apps.'],
            ['Low Power Mode is on, or they swipe the app away every time', 'Both stop background refresh. You can’t change that, so the app must be fine without it.'],
            ['They opened the app too often', 'It is the other way round. Apps that people use a lot have better chances.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A food diary sends a photo. Maybe the user leaves right after pressing Send. So the app asks for a little more time first, and gives it back at the end. iOS gives you a **ticket** (an identifier) when you ask. You need that ticket to give the time back.',
      file: 'PhotoSender.swift',
      lang: 'swift',
      code: `
func send(_ photo: Data) {
  let app = UIApplication.shared
  var ticket = UIBackgroundTaskIdentifier.invalid

  // 1. Ask for more time, before the work starts
  ticket = app.[[begin]](withName: "Photo") {
    // Time is up. Give it back now.
    app.endBackgroundTask(ticket)
    ticket = .invalid
  }

  // 2. The real work
  server.upload(photo) {
    // 3. Done. Give the time back.
    app.[[end]]([[ticket]])
    ticket = .invalid
  }
}`,
      gaps: {
        begin: {
          answer: 'beginBackgroundTask',
          hint: 'It is the opposite of `endBackgroundTask`, which you can see a few lines below.',
          say: (v) => (/^startBackgroundTask$/i.test(v) ? 'Good idea, but Apple’s word is not “start”.' : /^beginbackgroundtask$/i.test(v) ? 'Right words. Check the capital letters.' : undefined),
        },
        end: { answer: 'endBackgroundTask', hint: 'The same call is used above, for when the time is up.', say: (v) => (v === 'beginBackgroundTask' ? 'That asks for even more time. Here we want to give it back.' : undefined) },
        ticket: { answer: 'ticket', hint: 'Which time do you give back? iOS wants the thing it gave you.', say: (v) => (v === 'photo' ? 'iOS doesn’t care about the photo. It wants its ticket.' : v === '.invalid' ? '`.invalid` means “no ticket”. Then iOS doesn’t know what you give back.' : undefined) },
      },
      wrong: { begin: 'beginBackgroundTask', end: 'stop', ticket: 'photo' },
      View: ({ right }) => (
        <Phone title="After the user leaves" label="What happens" height={284}>
          <Item title="First 5 seconds" sub="The photo is sending" tone="info" />
          <Item title="After that" sub={right.begin ? 'iOS lets it finish' : 'Frozen. Half a photo.'} tone={right.begin ? 'good' : 'bad'} />
          <Item
            title="When it is done"
            sub={!right.begin ? 'It never gets there' : right.end && right.ticket ? 'The app sleeps' : 'iOS waits, then ends the app'}
            tone={right.begin && right.end && right.ticket ? 'good' : 'bad'}
          />
        </Phone>
      ),
      passed: 'Ask, work, give back. The time also goes back when it runs out, so there is no way to forget it.',
      simulated: 'We compare your words with the right ones. Swift doesn’t run here.',
    },
    {
      kind: 'text',
      title: 'Now write the wake-up job',
      task: 'A weather app gets woken up by iOS, and iOS calls `refreshWeather`. Write what is inside. First plan the next one with `planNextRefresh()`. Then load the weather in a `Task`, with `await weather.load()`. When that is finished, tell iOS with `task.setTaskCompleted(success: true)`. And if the time runs out (`task.expirationHandler`), cancel your work.',
      file: 'WeatherRefresh.swift',
      lang: 'swift',
      starter: `func refreshWeather(_ task: BGTask) {
  // plan the next one

  // load, then say you are done

  // the time is up: cancel

}
`,
      answer: `func refreshWeather(_ task: BGTask) {
  planNextRefresh()

  let work = Task {
    await weather.load()
    task.setTaskCompleted(success: true)
  }

  task.expirationHandler = {
    work.cancel()
  }
}
`,
      alts: [
        `func refreshWeather(_ task: BGTask) {
  let job = Task {
    defer { task.setTaskCompleted(success: !Task.isCancelled) }
    await weather.load()
  }
  task.expirationHandler = { job.cancel() }
  planNextRefresh()
}`,
        `func refreshWeather(_ task: BGTask) {
  var loading: Task<Void, Never>?
  task.expirationHandler = {
    loading?.cancel()
  }
  loading = Task { @MainActor in
    await self.weather.load()
    let ok = !Task.isCancelled
    task.setTaskCompleted(success: ok)
  }
  self.planNextRefresh()
}`,
        `func refreshWeather(_ task: BGTask) {
  planNextRefresh()
  let work = Task.detached(priority: .background) {
    await weather.load()
    task.setTaskCompleted(success: true)
  }
  task.expirationHandler = work.cancel
}`,
      ],
      wrong: [
        `func refreshWeather(_ task: BGTask) {
  planNextRefresh()
  let work = Task {
    await weather.load()
  }
  task.setTaskCompleted(success: true)
  task.expirationHandler = { work.cancel() }
}`,
        `func refreshWeather(_ task: BGTask) {
  let work = Task {
    await weather.load()
    task.setTaskCompleted(success: true)
  }
  task.expirationHandler = { work.cancel() }
}`,
        `func refreshWeather(_ task: BGTask) {
  planNextRefresh()
  Task {
    await weather.load()
    task.setTaskCompleted(success: true)
  }
  task.expirationHandler = { print("too slow") }
}`,
        `func refreshWeather(_ task: BGTask) {
  planNextRefresh()
  task.expirationHandler = { work.cancel() }
  let work = Task {
    await weather.load()
    task.setTaskCompleted(success: true)
  }
}`,
      ],
      hints: [
        'The first line inside is `planNextRefresh()`. One wish is only good for one time.',
        'Give the work a name, so you can cancel it later: `let work = Task { ... }`. Inside, write `await weather.load()`.',
        'The line `task.setTaskCompleted(success: true)` goes **inside** the `Task`, after the `await`. Outside, it would run before the weather is there.',
        'At the end: `task.expirationHandler = { work.cancel() }`',
      ],
      checks: [
        { name: PLAN, test: (text) => /\bplanNextRefresh\s*\(\s*\)/.test(bodyOf(text)) || 'Call `planNextRefresh()` inside the function. Without it, iOS wakes the app once and never again.' },
        {
          name: LOAD,
          test: (text) => {
            const body = bodyOf(text);
            if (!/\bTask\b/.test(body.replace(/BGTask/g, ''))) return 'Start a `Task { }`. `await` needs one, because this function itself can’t wait.';
            if (!/weather\.load\s*\(\s*\)/.test(taskBlock(body))) return 'Call `weather.load()` inside the braces of the `Task`.';
            return /await\s+(?:self\.)?weather\.load/.test(taskBlock(body)) || 'Put `await` before `weather.load()`. Then the next line waits until the weather is there.';
          },
        },
        {
          name: DONE,
          test: (text) => {
            const body = bodyOf(text);
            const inside = taskBlock(body);
            if (!/setTaskCompleted\s*\(\s*success\s*:/.test(body)) return 'iOS waits for an answer. Call `task.setTaskCompleted(success: true)` when the weather is loaded.';
            const at = inside.search(/setTaskCompleted\s*\(\s*success\s*:/);
            if (at < 0) return '`setTaskCompleted` is outside the `Task`. So it runs right away, iOS freezes the app, and the weather never arrives. Move it inside, after the `await`.';
            if (!/setTaskCompleted\s*\(\s*success\s*:\s*(?!false\b)/.test(inside)) return 'You always say `success: false`. When the weather is loaded, say `true`.';
            const later = /defer\s*\{[^}]*setTaskCompleted/.test(inside);
            return later || at > inside.search(/weather\.load/) || 'You say “done” before the weather is loaded. Move it after the `await` line.';
          },
        },
        {
          name: STOP,
          test: (text) => {
            const body = bodyOf(text);
            const start = body.search(/expirationHandler\s*=/);
            // `= work.cancel` without braces is fine Swift too
            const short = /expirationHandler\s*=\s*(\w+\.cancel)\s*$/m.exec(body)?.[1];
            const handler = short ? `${short}()` : blockOf(body, /expirationHandler\s*=\s*(?=\{)/);
            if (handler === null) return 'Set `task.expirationHandler = { ... }`. iOS calls it when the time is up.';
            const name = taskName(body) ?? /(\w+)\s*=\s*Task\b/.exec(body)?.[1];
            if (!name) return 'Give your `Task` a name, like `let work = Task { ... }`. Then you can cancel it.';
            if (body.search(new RegExp(`\\b(?:let|var)\\s+${name}\\b`)) > start) return `The handler uses \`${name}\` before it exists, and Swift doesn’t build that. Put the handler **after** the \`Task\`.`;
            return new RegExp(`\\b${name}\\??\\.cancel\\(\\)`).test(squash(handler)) || `In the handler, stop the work with \`${name}.cancel()\`.`;
          },
        },
      ],
      View: ({ passed }) => {
        const has = (name: string) => passed.includes(name);
        const lines: LogLine[] = [
          { text: '07:10  iOS wakes the app', tone: 'info' },
          has(LOAD) ? '07:10  loading the weather' : { text: '07:10  nothing is loaded', tone: 'bad' },
          has(DONE) ? { text: '07:10  app: “I’m done”', tone: 'good' } : { text: '07:11  no good answer, iOS ends it', tone: 'bad' },
          has(PLAN) ? { text: '10:45  iOS wakes the app again', tone: 'info' } : { text: 'no second time: nothing was planned', tone: 'bad' },
          has(STOP) ? { text: '10:46  slow network: work stops', tone: 'good' } : { text: '10:46  slow network: iOS ends the app', tone: 'bad' },
        ];
        return <Log label="One day with your code (example times)" height={176} lines={lines} />;
      },
      passed: 'That is a polite background job: it plans, works, reports, and stops when asked.',
      simulated: 'We read your Swift, but we don’t run it. The day in the log is a made-up example.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Keep bus times fresh in the background',
        body: 'Riders saw old bus times when they opened the app. Now we load new times every 15 minutes, also when the app is in the background. I tested it: I left the app for a few seconds, and it **kept working**.',
      },
      file: 'BusTimes.jsx',
      lang: 'jsx',
      diff: `
  function BusTimes({ stop }) {
    const [times, setTimes] = useState([]);

    useEffect(() => {
+     const load = () => api.times(stop).then(setTimes);
-     api.times(stop).then(setTimes);
+     load();
+     // Also runs while the app is in the background
+     const id = setInterval(load, 15 * 60 * 1000);
+     return () => clearInterval(id);
    }, [stop]);

    return <TimesList times={times} />;
  }`,
      bug: {
        line: 'setInterval(load, 15 * 60 * 1000)',
        why: 'A few seconds after the rider leaves, iOS **freezes** the app, and the timer with it. When they come back after an hour, they first see bus times from an hour ago.',
        miss: 'That line does its job. Look for a promise that iOS doesn’t keep.',
        missAt: {
          'clearInterval(id)': 'Cleaning up the timer is right. The question is if the timer ever runs when it matters.',
          'Also runs while': 'Yes, this comment is wrong. Now tap the line of **code** it talks about.',
          'load = () => api.times(stop)': 'The loading itself is fine. Look at **when** it is called again.',
        },
      },
      questions: [
        {
          ask: 'Why did the agent’s test pass?',
          right: 0,
          options: [
            ['It only left the app for a few seconds', 'In the first seconds the app still runs. The freeze comes right after that.'],
            ['Timers work better on a simulator', 'Even if that is so, the real problem is the short test.'],
            ['The 15 minutes were already over', 'Then the timer would have run in front of the user. That says nothing about the background.'],
          ],
        },
        {
          ask: 'What is the smallest good fix?',
          right: 2,
          options: [
            ['Make it every minute, so it runs more often', 'A frozen app runs nothing, no matter how short the time is.'],
            ['Add the `audio` background mode, so the app stays awake', 'That is for apps that play sound. Apple can reject the app, and it eats the battery.'],
            ['Load again when the app comes back to the screen', 'React Native’s `AppState` says `active` at that moment. The rider sees fresh times right when they look. `BGAppRefreshTask` can help on top, as a bonus.'],
          ],
        },
      ],
      takeaway: 'when a PR says “in the background”, ask: **what if iOS never runs this?** The app must still be right when the user opens it.',
    },
  ],
  recap: {
    points: [
      'After the user leaves, an app has about 5 seconds. Then it is frozen, and JavaScript too.',
      'To finish something important, call `beginBackgroundTask` before the work, and `endBackgroundTask` after it.',
      'To work later, ask `BGTaskScheduler`. You can say “not before”, but never “at this time”.',
      'If the user swipes the app away, don’t count on any background work.',
      'Always refresh when the app comes back. Background work is a bonus.',
    ],
    explain: {
      ask: 'Your product manager asks: “can our iPhone app sync every 15 minutes in the background?”',
      answer:
        'No, not as a promise. iOS freezes our app a few seconds after someone leaves it. We can ask iOS to wake us for up to 30 seconds, and we can say “not before 15 minutes”. But iOS picks the time. It can be hours, and in Low Power Mode it doesn’t happen at all. So we do two things. We load fresh data every time the app opens, so what people see is right. And we ask for a background refresh, so it often feels faster. If something must reach the user at an exact time, our server sends a visible push.',
    },
    sources: [
      { title: 'Apple docs: Extending your app’s background execution time', url: 'https://developer.apple.com/documentation/uikit/extending-your-app-s-background-execution-time' },
      { title: 'Apple docs: Using background tasks to update your app', url: 'https://developer.apple.com/documentation/uikit/using-background-tasks-to-update-your-app' },
      { title: 'Apple docs: Choosing background strategies for your app', url: 'https://developer.apple.com/documentation/backgroundtasks/choosing-background-strategies-for-your-app' },
      { title: 'Apple docs: earliestBeginDate', url: 'https://developer.apple.com/documentation/backgroundtasks/bgtaskrequest/earliestbegindate' },
      { title: 'React Native docs: AppState', url: 'https://reactnative.dev/docs/appstate' },
    ],
    versions: 'Since iOS 26 there is also `BGContinuedProcessingTask`. It is for work the user starts with a tap, like exporting a video. It goes on after they leave, and iOS shows the progress. The rule about swiping an app away is written in Apple’s docs for pushes, and it is safe to expect the same for all background work.',
  },
};
