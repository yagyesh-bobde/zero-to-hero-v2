import { useState } from 'react';
import { Badge, cn, Item, Note, Panel, Toggle } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- watch ---------- */

type Entry = { level: 'D' | 'I' | 'W' | 'E'; tag: string; text: string; own?: boolean; say?: string; found?: boolean };
const LOG: Entry[] = [
  { level: 'I', tag: 'ActivityTaskManager', text: 'START u0 {cmp=com.movieclub/.TicketActivity}' },
  { level: 'D', tag: 'WifiService', text: 'getWifiEnabledState' },
  { level: 'I', tag: 'ReactNativeJS', text: 'Opening ticket 81', own: true },
  { level: 'E', tag: 'WeatherWidget', text: 'No location, trying again in 60 s' },
  { level: 'W', tag: 'AudioTrack', text: 'Use of stream types is deprecated' },
  { level: 'D', tag: 'Tickets', text: 'loaded 3 tickets', own: true },
  { level: 'E', tag: 'BluetoothGatt', text: 'Connection lost, status 8' },
  { level: 'E', tag: 'AndroidRuntime', text: 'FATAL EXCEPTION: main', own: true, say: 'This is where the crash starts. Good first stop! But it only says **that** the app crashed. Read on.' },
  { level: 'E', tag: 'AndroidRuntime', text: 'Process: com.movieclub, PID: 8123', own: true, say: 'It tells you **which app** crashed. Yes, it is ours. Now find the place.' },
  { level: 'E', tag: 'AndroidRuntime', text: 'java.lang.RuntimeException: Unable to start activity', own: true, say: 'This is what Android noticed: the screen didn’t open. The real reason is further down, after “Caused by”.' },
  { level: 'E', tag: 'AndroidRuntime', text: '  at android.app.ActivityThread.performLaunchActivity(ActivityThread.java:4048)', own: true, say: 'It starts with `android.app`. That is Android’s code, not yours. You can’t fix anything there.' },
  { level: 'E', tag: 'AndroidRuntime', text: 'Caused by: java.lang.NullPointerException: seat must not be null', own: true, say: 'Very close. This is the real reason: there was no seat. Now, **where** in your code?' },
  { level: 'E', tag: 'AndroidRuntime', text: '  at com.movieclub.TicketActivity.showSeat(TicketActivity.kt:42)', own: true, found: true },
  { level: 'E', tag: 'AndroidRuntime', text: '  at com.movieclub.TicketActivity.onCreate(TicketActivity.kt:21)', own: true, say: 'Your code, yes. But this line only **called** the one above it. The problem happened one line higher.' },
  { level: 'E', tag: 'AndroidRuntime', text: '  at android.app.Activity.performCreate(Activity.java:8595)', own: true, say: 'That is Android’s code again. It called your screen.' },
  { level: 'I', tag: 'ActivityManager', text: 'Process com.movieclub (pid 8123) has died' },
  { level: 'D', tag: 'WifiService', text: 'getWifiEnabledState' },
];
const LEVEL = { D: 'text-soft', I: 'text-info', W: 'text-warn', E: 'text-bad' };

function Watch({ done }: WatchProps) {
  const [errors, setErrors] = useState(false);
  const [mine, setMine] = useState(false);
  const [picked, setPicked] = useState<Entry | null>(null);
  const shown = LOG.filter((entry) => (!errors || entry.level === 'E') && (!mine || entry.own));
  const ready = errors && mine;
  const pick = (entry: Entry) => {
    setPicked(entry);
    if (entry.found) done();
  };
  const filter = (change: (next: boolean) => void) => (next: boolean) => {
    change(next);
    setPicked(null);
  };
  return (
    <div className="grid min-w-0 gap-3">
      <div className="grid gap-x-6 sm:grid-cols-2">
        <Toggle label="Only errors" checked={errors} onChange={filter(setErrors)} />
        <Toggle label="Only my app, `com.movieclub`" checked={mine} onChange={filter(setMine)} />
      </div>
      <Note tone={picked ? (picked.found ? 'good' : 'info') : 'plain'} live className="min-h-[92px] items-start sm:min-h-[52px]">
        {picked?.found ? (
          'Found it. File TicketActivity.kt, line 42. It is the first line after “Caused by” that has your app’s name.'
        ) : picked?.say ? (
          <NoteText text={picked.say} />
        ) : ready ? (
          'Much better. Now tap the line that says where YOUR code broke.'
        ) : (
          `${shown.length} lines, and a real log has thousands. Turn on both filters.`
        )}
      </Note>
      <div role="group" aria-label="Log" className="h-[380px] overflow-auto sm:h-[300px] rounded-xl border bg-code py-1.5">
        {shown.map((entry, i) => (
          <button
            key={`${entry.tag}${entry.text}${i}`}
            type="button"
            disabled={!ready}
            onClick={() => pick(entry)}
            className={cn(
              'flex w-full gap-2 border-l-[3px] border-transparent px-2.5 py-1 text-left font-mono text-[12.5px] leading-5 enabled:hover:bg-muted',
              picked === entry && (entry.found ? 'border-good bg-good-bg' : 'border-info bg-info-bg'),
            )}
          >
            <span className={cn('shrink-0 font-semibold', LEVEL[entry.level])}>{entry.level}</span>
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {!ready && <span className="text-soft">{entry.tag}: </span>}
              {entry.text.trim()}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
const NoteText = ({ text }: { text: string }) => (
  <>
    {text.split(/\*\*|`/).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
  </>
);

/* ---------- write ---------- */

/** `adb -d`, `adb -s PHONE` and `adb shell logcat` read the same log. */
const words = (line: string) =>
  line
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/["']/g, '')
    .replace(/^adb (?:(?:-[de]|-s \S+|shell) )+logcat/, 'adb logcat');

export const lesson: Lesson = {
  id: 'logcat',
  goal: 'open the log of a phone, throw away the noise, and point to the line in your code that crashed.',
  words: [
    ['Logcat', 'The diary of an Android phone. All apps and Android itself write into it, all the time.'],
    ['Tag', 'A short name in front of each message. It says who wrote it, like `ReactNativeJS`.'],
    ['Level', 'How serious a message is: V, D, I, W, E, F. From “tiny detail” to “fatal”.'],
    ['Stack trace', 'The list of functions that were running when it broke. The newest one is at the top.'],
    ['Caused by', 'The words before the real reason. If there are several, the last one is the first problem that happened.'],
    ['ANR', '“App Not Responding”. The app is stuck, and Android asks the user if it should be closed.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Find the one line that matters',
      intro: 'A cinema app crashed when somebody opened a ticket. This is the phone’s log. First turn on **both filters**. Then **tap the line** that says where your code broke.',
      View: Watch,
      takeaway: 'Filter first. Go to **FATAL EXCEPTION**, then down to the last **Caused by**. Below it, stop at the **first line with your app’s name**. That is the file and the line number.',
      simulated: 'This log is made up, but it has the real shape. Dates and process numbers are left out, and real traces are longer.',
    },
    codeStep({
      title: 'How to read a crash',
      intro: 'A garden app saves the height of a plant. One user typed `12,5` and the app closed. Pick a question, and see where the answer is.',
      file: 'crash.txt',
      lang: 'log',
      code: `
FATAL EXCEPTION: main
Process: com.gardenclub, PID: 9120
java.lang.RuntimeException: Unable to start activity
  at android.app.ActivityThread.performLaunchActivity(ActivityThread.java:4048)
  at android.os.Looper.loop(Looper.java:288)
Caused by: java.lang.NumberFormatException: For input string: "12,5"
  at java.lang.Integer.parseInt(Integer.java:668)
  at com.gardenclub.PlantActivity.readHeight(PlantActivity.kt:31)
  at com.gardenclub.PlantActivity.onCreate(PlantActivity.kt:18)
  at android.app.Activity.performCreate(Activity.java:8595)
  ... 11 more`,
      controls: { ask: choice('Your question', ['What went wrong?', 'Where do I look?', 'How did we get there?']) },
      frames: ({ ask }) => {
        if (ask === 'What went wrong?') {
          return [
            { at: 'FATAL EXCEPTION', say: 'An exception is an error that stops the code. `FATAL` means nobody caught it, so Android closed the app. `main` is the thread that draws the screen.' },
            { at: 'Process:', say: 'Is it our app? Yes, `com.gardenclub`. Always check this, because other apps crash too.' },
            { at: 'java.lang.RuntimeException', say: 'The first error is often only a wrapper. “Unable to start activity” means: the screen didn’t open. It doesn’t say why.' },
            { at: 'Caused by:', say: 'Here is the real reason. The code wanted a whole number, and got the text `12,5`. A comma isn’t part of a whole number.', vars: { reason: 'NumberFormatException' } },
          ];
        }
        if (ask === 'Where do I look?') {
          return [
            { at: 'Caused by:', say: 'Start here, not at the top of the log.', vars: { reason: 'NumberFormatException' } },
            { at: 'Integer.parseInt', say: 'The error happened inside `parseInt`. The name starts with `java.lang`, so it is part of the language. It isn’t broken. Someone gave it bad input.', vars: { reason: 'NumberFormatException' } },
            { at: 'readHeight', say: 'The first line with **our** name. In the function `readHeight`, file `PlantActivity.kt`, line **31**. Open this one.', vars: { reason: 'NumberFormatException', open: 'PlantActivity.kt:31' } },
          ];
        }
        return [
          { at: 'performCreate', say: 'To see the story, read from the **bottom to the top**. Android wanted to create the screen.' },
          { at: 'onCreate', say: 'Our `onCreate` started, and in line 18 it called the next function.', vars: { step: '1' } },
          { at: 'readHeight', say: '`readHeight` took the saved text, and in line 31 it asked for a number.', vars: { step: '2' } },
          { at: 'Integer.parseInt', say: '`parseInt` got `12,5` and gave up. Nobody caught the error, so it went all the way back down, and the app closed.', vars: { step: '3' } },
        ];
      },
      more: {
        title: 'Three other ways an app can die',
        body: '**A JS error in a release**: the exception is `JavascriptException`, and the lines look like `index.android.bundle` or `PlantRow@1:4821`. **A native crash** in C++: it says `Fatal signal 11 (SIGSEGV)`, then `backtrace:` and `.so` files. **An ANR**: no exception at all, but `ANR in com.gardenclub`. The main thread was busy, and a tap waited more than 5 seconds. These are the commands to look for them.',
        lang: 'sh',
        code: `adb logcat -c                  # empty the log, then repeat the bug
adb logcat "*:E"               # all apps, errors only
adb logcat -b crash            # only crashes
adb logcat "*:S" ReactNativeJS:V   # only console.log from JS
retrace mapping.txt trace.txt  # short names back to real names`,
      },
      simulated: 'This crash is made up. We highlight the lines in the order a person should read them.',
    }),
    {
      kind: 'guess',
      title: 'What kind of crash is it?',
      intro: 'Say the answer in your head before you tap. These logs are made up and shortened, but they have the real shape.',
      questions: [
        {
          ask: 'Users of a release build report this. Where do you look?',
          lang: 'log',
          code: `FATAL EXCEPTION: mqt_v_native
Process: com.movieclub, PID: 7711
com.facebook.react.common.JavascriptException:
  TypeError: Cannot read property 'title' of undefined, stack:
MovieRow@1:48211
renderItem@1:51902`,
          right: 0,
          options: [
            ['In your JavaScript, in the component `MovieRow`', '`JavascriptException` says it. In a release, an error that nobody catches in JS closes the app. To turn `1:48211` into a real line, you need the source map of this release: a file that leads from the packed JS back to your code.'],
            ['In the Kotlin code, because it says `FATAL EXCEPTION`', 'Kotlin only delivered the bad news. The error and its lines come from JS.'],
            ['In React Native itself, because of `com.facebook.react`', 'React Native only wrapped your error. Look at what is inside.'],
          ],
        },
        {
          ask: 'And this one?',
          lang: 'log',
          code: `Fatal signal 11 (SIGSEGV), code 1 (SEGV_MAPERR), fault addr 0x0
pid: 7802, tid: 7844, name: decoder  >>> com.movieclub <<<
backtrace:
  #00 pc 0004f1c8  .../lib/arm64/libposterdecoder.so
  #01 pc 0004ee10  .../lib/arm64/libposterdecoder.so`,
          right: 2,
          options: [
            ['A JS error in an image component', 'JS can’t cause a signal by itself. There is no JS name and no `JavascriptException` here.'],
            ['The phone has no internet', 'That gives an error your code can catch. A signal means that memory was used in a wrong way.'],
            ['A crash in C++ code, inside the library `libposterdecoder.so`', 'The `.so` name is the best clue. Look for a newer version of the library, or a known bug.'],
          ],
        },
        {
          ask: 'There is no exception, but users see “MovieClub isn’t responding”. The log says this. What happened?',
          lang: 'log',
          code: `ActivityManager: ANR in com.movieclub (com.movieclub/.MainActivity)
ActivityManager: Reason: Input dispatching timed out`,
          right: 1,
          options: [
            ['The server answered too slowly', 'Waiting for a server is fine, as long as the main thread is free. Taps still work then.'],
            ['The main thread was busy, and a tap waited more than 5 seconds', 'Somebody did heavy work there, or it waited for something. Look at what the `main` thread was doing.'],
            ['The app used too much memory', 'Then Android closes the app without asking. This is about time.'],
          ],
        },
        {
          ask: 'The trace of your release says `at a3.k.b(SourceFile:12)`. What is the next step?',
          right: 1,
          options: [
            ['Search the project for a file called `a3`', 'There is none. R8 made these short names during the release build.'],
            ['Run `retrace` with the `mapping.txt` of that same release', 'It turns `a3.k.b` back into real names and lines. A mapping file from another build gives wrong names.'],
            ['Ask the user to send a longer log', 'It would have the same short names. The missing part is on your side.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A pottery class app crashed when a student pressed “Next pot”. Read the trace, and fill in the **note for the team** at the bottom.',
      file: 'crash.txt',
      lang: 'log',
      code: `
FATAL EXCEPTION: main
Process: com.potteryclass, PID: 5120
java.lang.IllegalStateException: Could not execute method
  at android.view.View.performClick(View.java:7506)
Caused by: java.lang.IndexOutOfBoundsException: Index 3, length 3
  at java.util.ArrayList.get(ArrayList.java:437)
  at com.potteryclass.KilnActivity.nextPot(KilnActivity.kt:57)
  at com.potteryclass.KilnActivity.onNext(KilnActivity.kt:49)

NOTE FOR THE TEAM
  real error: [[error]]
  open file:  [[file]]
  at line:    [[line]]`,
      gaps: {
        error: {
          answer: 'IndexOutOfBoundsException',
          alts: ['java.lang.IndexOutOfBoundsException'],
          hint: 'The real reason comes after “Caused by”. Write the name that ends with `Exception`.',
          say: (v) => (v.includes('IllegalState') ? 'That is the wrapper on top. Look after “Caused by”.' : v === 'FATAL EXCEPTION' ? 'That only says that it crashed. Which error was it?' : undefined),
        },
        file: {
          answer: 'KilnActivity.kt',
          alts: ['KilnActivity'],
          hint: 'Look for the first line with `com.potteryclass`. The file is inside the brackets.',
          say: (v) => (/ArrayList|View/.test(v) ? 'That file belongs to Java or Android. Find the first line with your app’s name.' : undefined),
        },
        line: {
          answer: '57',
          hint: 'The number after the file name, in the first line of your own code.',
          say: (v) => (v === '437' ? 'That is a line inside `ArrayList`. It only got a bad number.' : v === '49' ? 'That line called `nextPot`. The problem happened one step later, in the line above.' : undefined),
        },
      },
      wrong: { error: 'IllegalStateException', file: 'ArrayList.java', line: '437' },
      View: ({ right, passed }) => (
        <Panel title="Bug ticket" right={<Badge tone={passed ? 'good' : 'warn'}>{passed ? 'Ready to fix' : 'Needs work'}</Badge>}>
          <Item title="What" sub={right.error ? 'Asked for pot 4 of 3' : 'It crashed. Why?'} tone={right.error ? 'good' : undefined} />
          <Item title="Where" sub={right.file && right.line ? 'KilnActivity.kt, line 57' : right.file ? 'KilnActivity.kt, but which line?' : 'Somewhere'} tone={right.file && right.line ? 'good' : right.file ? 'warn' : undefined} />
          <Item title="Who can fix it" sub={passed ? 'Anybody, in minutes' : 'Nobody yet'} tone={passed ? 'good' : undefined} />
        </Panel>
      ),
      passed: 'Right. The list has 3 pots, with the numbers 0, 1 and 2. The code asked for number 3. With this note, anybody can fix it.',
      simulated: 'The crash is made up. It has the real shape.',
    },
    {
      kind: 'lines',
      title: 'Now write it yourself',
      task: 'A phone is plugged in. `adb` is the tool that talks to it. Write one command for each sentence.',
      lang: 'sh',
      lines: [
        {
          ask: '**Clear** the old log, so you see only what comes next.',
          answer: 'adb logcat -c',
          alts: ['adb logcat --clear', 'adb logcat -b all -c', 'adb -s emulator-5554 logcat -c'],
          wrong: 'adb clear',
          check: (line) => {
            const text = words(line);
            if (!/^adb logcat/.test(text)) return 'Start with `adb logcat`.';
            return / (-c|--clear)( |$)/.test(text) || 'Add `-c`, for clear.';
          },
        },
        {
          ask: 'Show messages from **all tags**, but only **errors** and worse.',
          answer: 'adb logcat "*:E"',
          alts: ["adb logcat '*:E'", 'adb logcat *:E', 'adb -d logcat "*:E"'],
          wrong: 'adb logcat -E',
          check: (line) => {
            const text = words(line);
            if (!/^adb logcat /.test(text)) return 'Start with `adb logcat`, then a filter.';
            if (/\*:[VDIW]( |$)/i.test(text)) return 'The star is right, but this level is lower. Errors have the letter `E`.';
            return / \*:E( |$)/i.test(text) || 'A filter is a tag, a colon and a level. The star means every tag: `"*:E"`.';
          },
        },
        {
          ask: 'Make all tags **silent** (`S`), and show only `ReactNativeJS`, with all levels (`V`).',
          answer: 'adb logcat "*:S" ReactNativeJS:V',
          alts: ["adb logcat ReactNativeJS:V '*:S'", 'adb logcat "*:S" ReactNative:V ReactNativeJS:V', 'adb logcat -s ReactNativeJS:V'],
          wrong: 'adb logcat ReactNativeJS:V',
          check: (line) => {
            const text = words(line);
            if (!/^adb logcat /.test(text)) return 'Start with `adb logcat`, then the filters.';
            if (!/ ReactNativeJS(:[Vv]|:\*)?( |$)/.test(text)) return 'Add the tag and the level: `ReactNativeJS:V`.';
            return / (\*:[Ss]|-s)( |$)/.test(text) || 'All other tags still show up. Add `"*:S"` to make them silent.';
          },
        },
        {
          ask: 'Android keeps **crashes** in their own list, a **buffer**. Show only that one.',
          answer: 'adb logcat -b crash',
          alts: ['adb logcat --buffer=crash', 'adb logcat -d -b crash'],
          wrong: 'adb logcat crash',
          check: (line) => {
            const text = words(line);
            if (!/^adb logcat /.test(text)) return 'Start with `adb logcat`.';
            return / (-b ?|--buffer[= ])crash( |$)/.test(text) || 'Say that it is a buffer: `-b crash`.';
          },
        },
        {
          ask: 'You saved a crash from a release in `trace.txt`. Turn the short names back with `retrace` and `mapping.txt`.',
          answer: 'retrace mapping.txt trace.txt',
          alts: ['retrace ./mapping.txt ./trace.txt', 'retrace mapping.txt < trace.txt'],
          wrong: 'retrace trace.txt mapping.txt',
          check: (line) => {
            const text = words(line);
            if (!/^(\S*\/)?retrace /.test(text)) return 'Start with `retrace`.';
            if (/trace\.txt \S*mapping\.txt/.test(text)) return 'Turn them around. The mapping file comes first.';
            return / \S*mapping\.txt (< ?)?\S*trace\.txt( |$)/.test(text) || 'It needs two files: first `mapping.txt`, then `trace.txt`.';
          },
        },
      ],
      passed: 'Good. Clear, repeat the bug, then look at the errors. That is the whole routine.',
      simulated: 'We read your commands, we don’t run them. Quotes around `*` stop your terminal from changing it.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Fix the crash when saving a plant',
        body: 'The log showed a `NumberFormatException` for `12,5`. The app is now **100% crash free** on this screen. I also added a friendly message after saving.',
      },
      file: 'PlantActivity.kt',
      lang: 'kotlin',
      diff: `
  fun savePlant(name: String, text: String) {
-   val height = text.toInt()
+   val height = try {
+     text.toInt()
+   } catch (e: Exception) {
+     0
+   }
    db.save(Plant(name, height))
+   showMessage("Plant saved")
  }`,
      bug: {
        line: ['catch (e: Exception)', '    0'],
        why: 'The error is swallowed. The user types `12,5`, and the app saves **0** and says “Plant saved”. There is no crash, and also no log, so nobody finds out.',
        miss: 'That line is fine. Ask: what does the app do now when the text is `12,5`?',
        missAt: {
          'showMessage(': 'A message is nice. The problem is that it isn’t true. Which lines make it a lie?',
          'val height = try': '`try` can give back a value in Kotlin, so this is allowed. What value comes out when it fails?',
          'db.save(': 'It saves what it gets. Who gives it a wrong number?',
        },
      },
      questions: [
        {
          ask: 'What does the user find the next day?',
          right: 0,
          options: [
            ['A plant with the height 0', 'Wrong data is often worse than a crash. They trusted the message.'],
            ['The plant with the height 12', 'Nothing here cuts off the part after the comma.'],
            ['No plant at all', 'It was saved. With a wrong number.'],
          ],
        },
        {
          ask: 'Six months later, 400 plants have the height 0. What do you see in the log or the crash reports?',
          right: 2,
          options: [
            ['400 crashes with `NumberFormatException`', 'The error was caught, so there is no crash and no report.'],
            ['400 warnings from Android', 'Android doesn’t know that something went wrong. The code said it was fine.'],
            ['Nothing', 'The `catch` block threw the error away without writing a word.'],
          ],
        },
        {
          ask: 'What is a better fix?',
          right: 1,
          options: [
            ['Catch only `NumberFormatException`, and still save 0', 'A smaller net is good style, but the user still gets a wrong number.'],
            ['If the text is no number, save nothing and show “Please type a number like 12”', 'The user can correct it. `toIntOrNull()` gives `null` for bad text, so you don’t even need `catch`.'],
            ['Put `try` around the whole function', 'Then the plant isn’t saved, and nobody tells the user.'],
          ],
        },
      ],
      takeaway: 'when you see `catch`, ask: **“who finds out now?”** If the answer is nobody, it hides a bug.',
    },
  ],
  recap: {
    points: [
      'Clear the log, repeat the bug, filter for errors and for your app.',
      'FATAL EXCEPTION, then the last “Caused by”, then the first line with your app’s name.',
      '`JavascriptException` means JS. `SIGSEGV` and `.so` mean C++. `ANR` means that the main thread was stuck.',
      'Short names like `a3.k.b`? Use `retrace` with the mapping file of the same build.',
      'Don’t hide a crash. An empty `catch` turns a loud bug into a silent one.',
    ],
    explain: {
      ask: 'A tester sends 3,000 lines of log and writes: “It crashed.” How do you start?',
      answer: 'I search for “FATAL EXCEPTION” and check that it is our app. Then I go down to the last “Caused by”, because that is the real reason. Below it, I look for the first line with our app’s name. It gives me a file and a line number. All that takes less than a minute, and I ignore the other lines.',
    },
    sources: [
      { title: 'Android docs: Logcat command-line tool', url: 'https://developer.android.com/tools/logcat' },
      { title: 'Android docs: View logs with Logcat', url: 'https://developer.android.com/studio/debug/logcat' },
      { title: 'Android docs: Crashes', url: 'https://developer.android.com/topic/performance/issues/crash' },
      { title: 'Android docs: ANRs', url: 'https://developer.android.com/topic/performance/issues/anr' },
      { title: 'Android docs: R8 retrace', url: 'https://developer.android.com/tools/retrace' },
      { title: 'React Native docs: Debugging native code', url: 'https://reactnative.dev/docs/debugging-native-code' },
    ],
    versions: 'Checked in December 2026 with React Native 0.89. In Android Studio, the search box of Logcat understands `package:mine level:ERROR` and `is:crash`. In a debug build, a JS error shows a red screen instead of closing the app.',
  },
};
