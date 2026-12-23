import { useState } from 'react';
import { Badge, Btn, cn, Item, Phone, Side, Sides, useTimeouts, type Tone } from '../../kit';
import { balanced, noComments } from '../../kit/text';
import { choice, codeStep, toggle, type Lesson, type WatchProps } from '../../types';

/* ---------- watch ---------- */

const END = 120;
const PLAN = 45;
const DOZE = 25;
const WINDOW = 75;
type Tool = { id: string; name: string; rings: number; why: string; tone: Tone };
const TOOLS: Tool[] = [
  { id: 'js', name: 'setTimeout in JS', rings: 120, why: 'Your JS was paused. It only went on when you opened the app.', tone: 'bad' },
  { id: 'work', name: 'WorkManager', rings: 75, why: 'Android waited for a short wake-up. Fine for a sync, too late for this.', tone: 'warn' },
  { id: 'alarm', name: 'Exact alarm', rings: 45, why: 'Android woke the phone for it.', tone: 'good' },
];
const at = (minute: number) => `${(minute / END) * 100}%`;

function Track({ tool, now, ran }: { tool: Tool; now: number | null; ran: boolean }) {
  const shown = now ?? (ran ? END : 0);
  return (
    <div className="relative h-8 overflow-hidden rounded-lg border bg-muted/50" role="img" aria-label={ran ? `${tool.name} rang after ${tool.rings} minutes` : `${tool.name}, not tried yet`}>
      <div className="absolute inset-y-0 bg-border/80" style={{ left: at(DOZE), width: at(WINDOW - DOZE) }} />
      <div className="absolute inset-y-0 bg-border/80" style={{ left: at(WINDOW + 5), width: at(END - WINDOW - 5) }} />
      <div className="absolute inset-y-0 border-l-2 border-dashed border-foreground/70" style={{ left: at(PLAN) }} />
      {shown >= tool.rings && (
        <span
          className={cn('absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card', tool.tone === 'good' ? 'bg-good' : tool.tone === 'bad' ? 'bg-bad' : 'bg-warn')}
          style={{ left: `clamp(8px, ${at(tool.rings)}, calc(100% - 8px))` }}
        />
      )}
      {now !== null && <div className="absolute inset-y-0 w-0.5 bg-foreground" style={{ left: `min(${at(now)}, calc(100% - 2px))` }} />}
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [active, setActive] = useState<Tool | null>(null);
  const [now, setNow] = useState(0);
  const [ran, setRan] = useState<string[]>([]);
  const { after, clear } = useTimeouts();
  const busy = active !== null && now < END;
  const next = TOOLS.find((tool) => !ran.includes(tool.id));

  const run = (tool: Tool) => {
    clear();
    setActive(tool);
    setNow(0);
    for (let minute = 5; minute <= END; minute += 5) after(minute * 24, () => setNow(minute));
    after(END * 24 + 30, () => {
      const all = [...new Set([...ran, tool.id])];
      setRan(all);
      if (all.length === TOOLS.length) done();
    });
  };

  const rang = active !== null && now >= active.rings;
  const state = active === null ? 'On the table' : now >= END ? 'You open the app' : now < DOZE ? 'Screen off' : now >= WINDOW && now < WINDOW + 5 ? 'Short wake-up' : 'Deep sleep';
  return (
    <Sides>
      <Side label="Your phone, lying on a table">
        <Phone os="android" label="Phone on the table" height={220}>
          <div className="text-center">
            <div className="text-3xl font-semibold tabular-nums">{now} min</div>
            <div className="text-xs text-soft">{active ? 'since you locked it' : 'Parking ends in 50 minutes'}</div>
          </div>
          <div className="text-center">
            <Badge tone={state === 'Deep sleep' ? 'plain' : 'info'}>{state}</Badge>
          </div>
          {rang && active && (
            <Item
              className="animate-rise"
              title={active.id === 'alarm' ? '5 minutes left!' : `Your parking ended`}
              sub={active.id === 'alarm' ? 'Right on time' : `${active.rings - 50} minutes ago`}
              tone={active.id === 'alarm' ? 'good' : 'bad'}
            />
          )}
        </Phone>
      </Side>
      <Side label="Who reminds you after 45 minutes?">
        {TOOLS.map((tool) => (
          <div key={tool.id} className="grid gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] font-medium">{tool.name}</span>
              <Btn size="sm" variant={!busy && next?.id === tool.id ? 'primary' : 'outline'} disabled={busy} onClick={() => run(tool)} aria-label={`Wait two hours with ${tool.name}`}>
                {active?.id === tool.id && busy ? 'Waiting…' : 'Wait 2 hours'}
              </Btn>
            </div>
            <Track tool={tool} now={active?.id === tool.id && busy ? now : null} ran={ran.includes(tool.id)} />
            <p className="min-h-10 text-[13px] leading-snug text-soft">{ran.includes(tool.id) ? tool.why : 'Not tried yet.'}</p>
          </div>
        ))}
        <p className="text-[13px] leading-snug text-soft">Grey is deep sleep. The dashed line is when you wanted the reminder. The dot is when it came.</p>
      </Side>
    </Sides>
  );
}

/* ---------- write ---------- */

const clean = (text: string) => noComments(text);
const REPEATS = 'It repeats every 6 hours';
const NET = 'It waits for internet';
const ONCE = 'There is only one copy of the job';

export const lesson: Lesson = {
  id: 'background',
  goal: 'say what your app may do when nobody is looking, and pick the right tool for it.',
  words: [
    ['Background', 'Your app is in the background when no part of it is on the screen.'],
    ['Doze', 'Deep sleep for the phone. It starts when the phone lies still, unplugged, with the screen off.'],
    ['App standby', 'Android’s list of how often you use each app. Apps you rarely open may do less.'],
    ['WorkManager', 'Google’s library for jobs that must get done, even later, even after a restart.'],
    ['Foreground service', 'Work that goes on now while the app is hidden. It must show a notification.'],
    ['Exact alarm', 'A wake-up call at one precise time. For things like alarm clocks and calendars.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Put the phone down',
      intro: 'You parked your car, and you want a reminder in **45 minutes**. You lock the phone and put it on a table for two hours. Try all three tools. When does the reminder come?',
      View: Watch,
      takeaway: 'When nobody looks, Android saves battery. A **JS timer stops**. **WorkManager** gets the job done, but Android picks the moment. Only an **exact alarm** rings at an exact time.',
      simulated: 'This is a model with example numbers. Real phones enter deep sleep at different times, and each maker has its own rules.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A notes app must send notes to the server, even if the user closes the app. This is a job for **WorkManager**. The bottom function plans the job. The class at the top is the job.',
      file: 'SyncNotes.kt',
      lang: 'kotlin',
      code: `
class SyncNotesWorker(context: Context, params: WorkerParameters) :
  CoroutineWorker(context, params) {

  override suspend fun doWork(): Result {
    val sent = NotesApi.sendWaiting()
    return if (sent) Result.success() else Result.retry()
  }
}

fun syncLater(context: Context) {
  val needs = Constraints.Builder()
    .setRequiredNetworkType(NetworkType.CONNECTED)
    .build()

  val work = OneTimeWorkRequestBuilder<SyncNotesWorker>()
    .setConstraints(needs)
    .build()

  WorkManager.getInstance(context).enqueueUniqueWork(
    "sync-notes", ExistingWorkPolicy.KEEP, work)
}`,
      controls: {
        net: choice('Internet', ['Works', 'Off for an hour']),
        restart: toggle('The phone restarts while the job waits', false),
      },
      frames: ({ net, restart }) => {
        const off = net !== 'Works';
        return [
          { at: 'fun syncLater', say: 'The user saves a note. Our app calls `syncLater`. Nothing is sent yet. We only make a plan.', vars: { job: 'not planned' } },
          { at: '.setRequiredNetworkType', say: 'A constraint is a rule: “only start when this is true”. Ours says: there must be internet.', vars: { job: 'not planned', needs: 'internet' } },
          { at: 'OneTimeWorkRequestBuilder', say: 'We ask for one run of `SyncNotesWorker`, with that rule. `<...>` is where Kotlin wants the name of the class.', vars: { job: 'not planned', needs: 'internet' } },
          { at: 'WorkManager.getInstance', say: 'We hand the plan to WorkManager. It writes it **in a small database on the phone**. From now on, the job doesn’t need our app to stay open.', vars: { job: 'saved', needs: 'internet' } },
          { at: 'ExistingWorkPolicy.KEEP', say: 'The name `sync-notes` stops doubles. `KEEP` means: if this job is already waiting, keep that one and ignore the new one.', vars: { job: 'saved', needs: 'internet' } },
          ...(off ? [{ at: '.setRequiredNetworkType', say: 'There is no internet, so the job waits. We wrote no loop and no timer. Android watches the network for us.', vars: { job: 'waiting', needs: 'internet' } }] : []),
          ...(restart ? [{ at: 'WorkManager.getInstance', say: 'The phone restarts. Our app isn’t running at all. But the plan is in the database, so WorkManager picks it up again.', vars: { job: 'waiting, after a restart', needs: 'internet' } }] : []),
          { at: 'fun doWork', say: `${off ? 'The internet is back.' : 'There is internet.'} When Android finds a good moment, it starts our app in the background if needed, and calls \`doWork\`. No screen opens.`, vars: { job: 'running' } },
          { at: 'NotesApi.sendWaiting', say: 'Now the real work: send the notes. `suspend` lets the function wait for the server without blocking the main thread.', vars: { job: 'running', sent: 'true' } },
          { at: 'Result.success()', say: 'We tell WorkManager how it went. `success` means done. `retry` means: try again later, and wait a bit longer each time.', vars: { job: 'done', sent: 'true' } },
        ];
      },
      more: {
        title: 'A job that repeats, and how JS joins in',
        body: 'For a job that repeats, use `PeriodicWorkRequestBuilder` and `enqueueUniquePeriodicWork`. The shortest repeat is **15 minutes**, and Android may be late. In React Native, a library or a small native module does the planning. Your JS can run without a screen as a “Headless JS” task.',
        code: `val work = PeriodicWorkRequestBuilder<WeatherWorker>(
  1, TimeUnit.HOURS)
  .setConstraints(needs)
  .build()

WorkManager.getInstance(context).enqueueUniquePeriodicWork(
  "weather", ExistingPeriodicWorkPolicy.KEEP, work)`,
      },
      simulated: 'Kotlin can’t run in a browser. We show the steps in the order they happen on a phone.',
    }),
    {
      kind: 'guess',
      title: 'Pick the right tool',
      intro:
        'Four tools cover almost everything. **WorkManager**: it must get done, the time isn’t exact. **Foreground service**: the user knows it is going on right now, like music. **Exact alarm**: one exact time matters. **A push message**: the server knows when.',
      questions: [
        {
          ask: 'A meditation app plays a 40-minute sound. The user locks the phone and listens. What keeps the sound going?',
          right: 2,
          options: [
            ['WorkManager', 'It runs a job when the moment is good for the phone. The sound must play now, without a break.'],
            ['An exact alarm', 'An alarm wakes the phone at one moment. It doesn’t keep anything running for 40 minutes.'],
            ['A foreground service of the type `mediaPlayback`', 'The user hears it and wants it now. The service shows a notification with a pause button, so nobody is surprised.'],
          ],
        },
        {
          ask: 'You plan a `PeriodicWorkRequest` that repeats every **5 minutes**. How often does it run?',
          right: 0,
          options: [
            ['Every 15 minutes at best', 'That is the shortest repeat. Android raises your 5 to 15, and it can run later than that.'],
            ['Every 5 minutes', 'That would drain the battery. Android doesn’t allow it.'],
            ['Never, the app crashes', 'It doesn’t crash. You only see a warning in the log, which makes this one easy to miss.'],
          ],
        },
        {
          ask: 'Your app is in the background. A timer in your code tries to start a foreground service to upload a video. What happens on Android 12 and newer?',
          right: 1,
          options: [
            ['It starts, and the user sees a notification', 'That works while your app is on the screen. From the background, it isn’t allowed.'],
            ['Android refuses, with `ForegroundServiceStartNotAllowedException`', 'An app that nobody sees can’t begin one, with a few exceptions. Start it while the user is in your app.'],
            ['It starts one minute later', 'Android doesn’t save it for later. It says no right away, with an error.'],
          ],
        },
        {
          ask: 'A React Native screen runs `setInterval` every second and adds 1 to `seconds`. The user leaves for 10 minutes and comes back. What does the screen say?',
          right: 1,
          options: [
            ['About 600 more than before', 'That needs the timer to tick in the background. On Android, React Native pauses JS timers there.'],
            ['Almost the same number as before', 'Nothing ticked while the app was hidden. Save the start time, and work out the difference when the user is back.'],
            ['Zero', 'The state is still there if the app wasn’t closed. It only stopped growing.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro:
        'A running app draws your route while the phone is in your pocket. The user started it and wants it now, so it is a **foreground service**. Since Android 14, the manifest must say **what kind** of work it does, and ask for the matching permission.',
      file: 'AndroidManifest.xml',
      lang: 'xml',
      code: `
<uses-permission android:name=
  "android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name=
  "android.permission.[[perm]]" />

<application>
  <service
    android:name=".RouteService"
    android:[[attr]]=
      "[[type]]"
    android:exported="false" />
</application>`,
      gaps: {
        perm: {
          answer: 'FOREGROUND_SERVICE_LOCATION',
          hint: 'Start like the line above: `FOREGROUND_SERVICE`. Then add `_` and the kind of work. This service follows where you are, so it needs your **location**.',
          say: (v) =>
            /DATA_?SYNC/i.test(v)
              ? 'Data sync is for uploads and downloads. This service follows where you are.'
              : /^ACCESS_/.test(v)
                ? 'The app needs that one too, to read the location. But this line is about the **service**. Start with `FOREGROUND_SERVICE`.'
                : v === 'FOREGROUND_SERVICE'
                  ? 'That is the line above. Add `_` and the kind of work.'
                  : v === 'LOCATION'
                    ? 'Right kind. Now put `FOREGROUND_SERVICE_` in front.'
                    : /[a-z]/.test(v)
                      ? 'Permission names are written in capital letters.'
                      : undefined,
        },
        attr: {
          answer: 'foregroundServiceType',
          hint: 'The attribute says: which **type** of **foreground service**. Join the three words, and start with a small letter.',
          say: (v) => (v.toLowerCase() === 'foregroundservicetype' ? 'The words are right. Check the capital letters: `foreground`, then `Service`, then `Type`.' : v === 'type' ? 'Android needs the long name: a type of what?' : undefined),
        },
        type: {
          answer: 'location',
          hint: 'The last word of the permission, but in small letters.',
          say: (v) => (v === 'LOCATION' ? 'Here the word is in small letters.' : v === 'dataSync' ? 'That type is for uploads and downloads, and Android stops it after 6 hours a day in the background.' : undefined),
        },
      },
      wrong: { perm: 'FOREGROUND_SERVICE_DATA_SYNC', attr: 'foregroundServiceType', type: 'dataSync' },
      View: ({ right, passed }) => (
        <Phone os="android" label="Locked phone in a pocket" height={215}>
          <Item title={passed ? 'Recording your run' : 'No notification'} sub={passed ? 'The user can always see it' : 'The service can’t start yet'} tone={passed ? 'good' : 'bad'} />
          <div className="grid flex-1 place-items-center">
            <svg viewBox="0 0 200 70" className="w-full" role="img" aria-label={passed ? 'The whole route' : 'The route stops early'}>
              <path d="M10 55 C 40 10, 60 60, 90 30 S 140 10, 190 40" fill="none" stroke="var(--border)" strokeWidth="6" strokeLinecap="round" />
              <path
                d="M10 55 C 40 10, 60 60, 90 30 S 140 10, 190 40"
                fill="none"
                stroke={passed ? 'var(--good)' : 'var(--warn)'}
                strokeWidth="6"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray={`${passed ? 100 : 12 + Object.values(right).filter(Boolean).length * 8} 200`}
              />
            </svg>
          </div>
        </Phone>
      ),
      passed: 'Right. Type and permission belong together. If one is missing, Android stops the app with an error when the service starts.',
      simulated: 'We compare your words with the right ones. The app must also ask the user for the location permission.',
    },
    {
      kind: 'text',
      title: 'Now write it yourself',
      task: 'A library app keeps the return dates of your books fresh. Finish `scheduleRefresh`. Run `RefreshBooksWorker` every **6 hours**, only when there is **internet** (`NetworkType.CONNECTED`). The app calls this function at every start, so use a **unique** periodic job called `refresh-books`, and `KEEP` the one that already waits.',
      file: 'RefreshBooks.kt',
      lang: 'kotlin',
      starter: `fun scheduleRefresh(context: Context) {
  // 1. the rule: only with internet

  // 2. the job: every 6 hours, with that rule

  // 3. hand it over, one copy only

}
`,
      answer: `fun scheduleRefresh(context: Context) {
  val needs = Constraints.Builder()
    .setRequiredNetworkType(NetworkType.CONNECTED)
    .build()

  val work = PeriodicWorkRequestBuilder<RefreshBooksWorker>(
    6, TimeUnit.HOURS)
    .setConstraints(needs)
    .build()

  WorkManager.getInstance(context).enqueueUniquePeriodicWork(
    "refresh-books", ExistingPeriodicWorkPolicy.KEEP, work)
}
`,
      alts: [
        `fun scheduleRefresh(context: Context) {
  val manager = WorkManager.getInstance(context)
  val job = PeriodicWorkRequest.Builder(RefreshBooksWorker::class.java, 360, TimeUnit.MINUTES)
    .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
    .build()
  manager.enqueueUniquePeriodicWork("refresh-books", ExistingPeriodicWorkPolicy.KEEP, job)
}`,
        `fun scheduleRefresh(context: Context) {
  val rule = Constraints(requiredNetworkType = NetworkType.CONNECTED)
  WorkManager.getInstance(context).enqueueUniquePeriodicWork(
    uniqueWorkName = "refresh-books",
    existingPeriodicWorkPolicy = ExistingPeriodicWorkPolicy.KEEP,
    request = PeriodicWorkRequestBuilder<RefreshBooksWorker>(Duration.ofHours(6)).setConstraints(rule).build()
  )
}`,
      ],
      wrong: [
        `fun scheduleRefresh(context: Context) {
  val needs = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
  val work = PeriodicWorkRequestBuilder<RefreshBooksWorker>(6, TimeUnit.HOURS).setConstraints(needs).build()
  WorkManager.getInstance(context).enqueue(work)
}`,
        `fun scheduleRefresh(context: Context) {
  val needs = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
  val work = PeriodicWorkRequestBuilder<RefreshBooksWorker>(6, TimeUnit.HOURS).build()
  WorkManager.getInstance(context).enqueueUniquePeriodicWork(
    "refresh-books", ExistingPeriodicWorkPolicy.KEEP, work)
}`,
        `fun scheduleRefresh(context: Context) {
  val needs = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
  val work = OneTimeWorkRequestBuilder<RefreshBooksWorker>().setConstraints(needs).build()
  WorkManager.getInstance(context).enqueueUniqueWork("refresh-books", ExistingWorkPolicy.KEEP, work)
}`,
      ],
      hints: [
        'The rule is the same as in step 2: `Constraints.Builder()`, then `.setRequiredNetworkType(NetworkType.CONNECTED)`, then `.build()`.',
        'A job that repeats starts with `PeriodicWorkRequestBuilder<RefreshBooksWorker>(6, TimeUnit.HOURS)`. Add the rule with `.setConstraints(needs)`, then `.build()`.',
        'Hand it over with `WorkManager.getInstance(context).enqueueUniquePeriodicWork(...)`. It wants three things: the name, `ExistingPeriodicWorkPolicy.KEEP`, and your job.',
      ],
      checks: [
        { name: 'The brackets match', test: (text) => balanced(clean(text)) || 'Not complete yet. A `{` or `(` has no partner.' },
        {
          name: NET,
          test: (text) => {
            const code = clean(text);
            if (!/requiredNetworkType\s*[(=]\s*NetworkType\s*\.\s*CONNECTED/i.test(code)) return /NetworkType\s*\.\s*UNMETERED/.test(code) ? '`UNMETERED` means Wi-Fi without limits. The task asks for any internet: `CONNECTED`.' : 'Make a rule with `Constraints.Builder()` and `.setRequiredNetworkType(NetworkType.CONNECTED)`.';
            return /\.\s*setConstraints\s*\(/.test(code) || 'You made the rule, but the job doesn’t use it. Add `.setConstraints(...)` to the job.';
          },
        },
        {
          name: REPEATS,
          test: (text) => {
            const code = clean(text);
            if (/OneTimeWorkRequest/.test(code)) return '`OneTimeWorkRequest` runs once. You want the one that repeats: `PeriodicWorkRequestBuilder`.';
            const job = /PeriodicWorkRequestBuilder\s*<\s*RefreshBooksWorker\s*>\s*\(([\s\S]*?\w\s*\)?)\s*\)|PeriodicWorkRequest\s*\.\s*Builder\s*\(\s*RefreshBooksWorker::class\.java\s*,([\s\S]*?)\)/.exec(code);
            if (!job) return 'Make the job with `PeriodicWorkRequestBuilder<RefreshBooksWorker>(...)`.';
            const time = job[0];
            return /\b6L?\s*,\s*(repeatIntervalTimeUnit\s*=\s*)?(java\.util\.concurrent\.)?TimeUnit\s*\.\s*HOURS|\b360L?\s*,\s*(repeatIntervalTimeUnit\s*=\s*)?(java\.util\.concurrent\.)?TimeUnit\s*\.\s*MINUTES|ofHours\s*\(\s*6L?\s*\)|ofMinutes\s*\(\s*360L?\s*\)|\b6\s*\.\s*hours\b/.test(time) || 'The job must repeat every 6 hours: `(6, TimeUnit.HOURS)`.';
          },
        },
        {
          name: ONCE,
          test: (text) => {
            const code = clean(text);
            if (!/enqueueUniquePeriodicWork\s*\(/.test(code)) return /\.\s*enqueue\s*\(/.test(code) ? 'Plain `enqueue` adds one more job at every app start. After a week there are many. Use `enqueueUniquePeriodicWork`.' : 'Hand the job over with `enqueueUniquePeriodicWork(...)`.';
            if (!/"refresh-books"/.test(code)) return 'Call the job `"refresh-books"`.';
            return /ExistingPeriodicWorkPolicy\s*\.\s*KEEP/.test(code) || 'Add `ExistingPeriodicWorkPolicy.KEEP`, so the waiting job stays.';
          },
        },
      ],
      View: ({ passed }) => (
        <Phone os="android" title="My books" label="Library app" height={215}>
          <Item title="Return dates" sub={!passed.includes(REPEATS) ? 'Updated 3 days ago' : passed.includes(NET) ? 'Updated today' : 'Sometimes: “no internet”'} tone={passed.includes(REPEATS) && passed.includes(NET) ? 'good' : 'warn'} />
          <Item title="Waiting jobs" sub={passed.includes(ONCE) ? 'One, also after 30 app starts' : passed.includes(REPEATS) ? 'One more at every app start' : 'None'} tone={passed.includes(ONCE) ? 'good' : passed.includes(REPEATS) ? 'bad' : undefined} />
        </Phone>
      ),
      passed: 'Good. A rule, a job, one copy. Android now chooses quiet moments, and the dates stay fresh.',
      simulated: 'We read your Kotlin and look for the right parts. We don’t compile it, so a small typo elsewhere can slip through.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Remove the native alarm code',
        body: 'We had a whole native module only to say “your laundry is done”. A timer does the same in **one line**. I tested it with a 1-minute wash: works great.',
      },
      file: 'useWashingMachine.js',
      lang: 'js',
      diff: `
  export async function startWash(minutes) {
    const endsAt = Date.now() + minutes * 60 * 1000;
    await saveWash({ endsAt });

-   await ExactAlarm.set(endsAt, 'Your laundry is done');
+   setTimeout(() => {
+     showNotification('Your laundry is done');
+   }, minutes * 60 * 1000);

    return endsAt;
  }`,
      bug: {
        line: 'setTimeout(() => {',
        why: 'A wash takes an hour. Nobody keeps the app open that long. In the background, React Native pauses JS timers on Android, so this one doesn’t fire.',
        miss: 'That line is fine. Ask which line still works when the app is **not** on the screen.',
        missAt: {
          'showNotification(': 'Showing it is fine. The question is **when** this line gets its turn.',
          'await saveWash(': 'Saving the end time is a good habit. It lets the app work out the time left later.',
          'ExactAlarm.set': 'This is the old line, and it worked. What does the new code do differently?',
        },
      },
      questions: [
        {
          ask: 'A user starts a 60-minute wash and locks the phone. When do they read “Your laundry is done”?',
          right: 2,
          options: [
            ['After 60 minutes', 'Only if the app stays open on the screen the whole time.'],
            ['After about 75 minutes, when the phone wakes up for a moment', 'A short wake-up helps planned jobs and alarms. A paused JS timer isn’t one of them.'],
            ['When they open the app again, or never', 'The timer goes on when the app is back. If Android closed the app, the timer is gone.'],
          ],
        },
        {
          ask: 'Why did the agent’s test pass?',
          right: 0,
          options: [
            ['The app was open during the short test', 'With the app on the screen, timers work. A real wash is long, and the phone is locked.'],
            ['Timers under 5 minutes always work', 'Length isn’t the rule. A 1-minute timer also stops when you leave the app.'],
            ['The test phone was charging', 'Charging changes some battery rules, but it doesn’t keep JS timers going.'],
          ],
        },
        {
          ask: 'What would you ask for?',
          right: 1,
          options: [
            ['Use `setInterval` and check the time every second', 'That is a JS timer too. It stops at the same moment.'],
            ['Keep the alarm, or let the server send a push when the wash ends', 'Both work while the app is hidden. The clock then lives outside your JS.'],
            ['Start a foreground service for the whole hour', 'It could work, but a service that only waits wastes battery and annoys people.'],
          ],
        },
      ],
      takeaway: 'when you see a timer, ask: **“does this still work when the phone is locked?”** Then test it that way.',
    },
  ],
  recap: {
    points: [
      'In the background, JS timers stop on Android. Save a time, not a count.',
      'Must get done, but not at an exact moment? WorkManager. It survives restarts. The shortest repeat is 15 minutes.',
      'Going on right now, and the user knows? A foreground service, with a type and a notification.',
      'An exact time that people wait for? An exact alarm. On newer Android versions it needs a special permission.',
      'Doze and app standby can delay jobs. The less someone uses your app, the longer the wait.',
    ],
    explain: {
      ask: 'A product manager asks: “Can the app check the server every minute in the background?”',
      answer:
        'Not every minute. When nobody uses the app, Android limits it to save battery. The shortest repeating job is every 15 minutes, and it can be later when the phone sleeps. If we want fast news, the server should send a push message when something changes. That is faster, and it uses less battery.',
    },
    sources: [
      { title: 'Android docs: Background tasks overview', url: 'https://developer.android.com/develop/background-work/background-tasks' },
      { title: 'Android docs: Doze and App Standby', url: 'https://developer.android.com/training/monitoring-device-state/doze-standby' },
      { title: 'Android docs: Foreground service types', url: 'https://developer.android.com/develop/background-work/services/fgs/service-types' },
      { title: 'Android docs: Schedule alarms', url: 'https://developer.android.com/develop/background-work/services/alarms' },
      { title: 'React Native docs: Headless JS', url: 'https://reactnative.dev/docs/headless-js-android' },
    ],
    versions:
      'Checked with Android 17 (API 37) and React Native 0.89. Exact alarms: calendar and alarm apps can declare `USE_EXACT_ALARM`. Other apps need `SCHEDULE_EXACT_ALARM`, and since Android 14 it is off for new installs until the user turns it on. A `dataSync` service may run 6 hours a day in the background since Android 15. React Native is testing a setting that keeps JS timers going in the background. In 0.89 it is off.',
  },
};
