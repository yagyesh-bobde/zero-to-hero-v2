import { useState } from 'react';
import { Badge, Btn, cn, Log, Rich, Row, Side, Sides } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- 1. watch ---------- */

type Frame = { image: string; raw: string; name: string; reply: string; right?: boolean };
const FRAMES: Frame[] = [
  { image: 'libswiftCore', raw: '_assertionFailure', name: '_assertionFailure', reply: 'This is Swift itself. It noticed something impossible and stopped the app. It is only the messenger. Look one line down: **who** called it?' },
  { image: 'Gym', raw: '0x104a3c1f0', name: 'PlanParser.firstExercise(in:)  PlanParser.swift:18', reply: 'Found it. File `PlanParser.swift`, line 18.', right: true },
  { image: 'Gym', raw: '0x104a3b0a4', name: 'PlanScreen.open(_:)  PlanScreen.swift:42', reply: 'Your code too, but this line only called the next one. The crash happened deeper, one line **up**.' },
  { image: 'UIKitCore', raw: '-[UIApplication sendAction:]', name: '-[UIApplication sendAction:]', reply: 'This is Apple’s code for a tap on a button. It tells you what the user did: they tapped something.' },
];
const BUILDS = [40, 41, 42] as const;

function Watch({ done }: WatchProps) {
  const [tried, setTried] = useState<number | null>(null);
  const [named, setNamed] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const use = (build: number) => {
    setTried(build);
    if (build === 41) setNamed(true);
  };
  const pick = (i: number) => {
    setPicked(i);
    if (FRAMES[i].right) done();
  };
  const message =
    picked !== null
      ? FRAMES[picked].reply
      : named
        ? 'The IDs are the same, so the numbers became names. Read from the top. Which line is **your** code, closest to the crash? Tap it.'
        : tried
          ? `This file belongs to build ${tried}. Its ID is another one, so it can’t explain this crash. The numbers stay numbers.`
          : 'Two lines are from your app, but you only see numbers. Which dSYM file can turn them into names?';

  return (
    <Sides>
      <Side label="The crash report">
        <div className="overflow-hidden rounded-xl border bg-code font-mono text-[12.5px]">
          <div className="grid gap-0.5 border-b px-3 py-2 leading-5">
            <span>Version: 41 (2.1.0)</span>
            <span>Exception Type: EXC_BREAKPOINT</span>
            <span>Gym build ID: AAAA-0041</span>
          </div>
          <div className="border-b px-3 py-1.5 text-soft">Thread 0 Crashed:</div>
          {FRAMES.map((frame, i) => (
            <button
              key={frame.raw}
              type="button"
              disabled={!named}
              onClick={() => pick(i)}
              className={cn(
                'grid min-h-11 w-full grid-cols-[1.25rem_minmax(0,1fr)] gap-x-2 border-b px-3 py-2 text-left leading-5 last:border-0',
                picked !== i && 'enabled:hover:bg-muted',
                picked === i && (frame.right ? 'bg-good-bg text-good' : 'bg-warn-bg text-warn'),
              )}
            >
              <span className="text-soft">{i}</span>
              <span className="[overflow-wrap:anywhere]">
                <span className="text-soft">{frame.image} </span>
                {named ? frame.name : frame.raw}
              </span>
            </button>
          ))}
        </div>
        <div aria-live="polite" className={cn('min-h-24 rounded-xl border p-3 text-sm', picked !== null && FRAMES[picked].right && 'border-good-line bg-good-bg text-good')}>
          <Rich>{message}</Rich>
        </div>
      </Side>
      <Side label="Your dSYM files">
        <div className="grid gap-2">
          {BUILDS.map((build) => (
            <div key={build} className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2">
              <div className="min-w-0">
                <div className="text-sm font-medium">Build {build}</div>
                <div className="font-mono text-xs text-soft">ID: AAAA-00{build}</div>
              </div>
              <Row>
                {tried === build && !named && <Badge tone="bad">Wrong ID</Badge>}
                {named && build === 41 && <Badge tone="good">Fits</Badge>}
                <Btn size="sm" disabled={named} onClick={() => use(build)}>
                  Use build {build}
                </Btn>
              </Row>
            </div>
          ))}
        </div>
      </Side>
    </Sides>
  );
}

/* ---------- 5. write ---------- */

const report = {
  procName: 'Gym',
  faultingThread: 1,
  usedImages: [{ name: 'libswiftCore.dylib' }, { name: 'Gym' }, { name: 'UIKitCore' }],
  threads: [
    { frames: [{ imageIndex: 1, symbol: 'HomeScreen.draw()' }, { imageIndex: 2, symbol: 'runLoop' }] },
    { frames: [{ imageIndex: 0, symbol: '_assertionFailure' }, { imageIndex: 1, symbol: 'PlanParser.first(in:)' }, { imageIndex: 1, symbol: 'PlanScreen.open(_:)' }] },
  ],
};
const noNames = { ...report, threads: [report.threads[0], { frames: [{ imageIndex: 0, symbol: '_assertionFailure' }, { imageIndex: 1, imageOffset: 246256 }, { imageIndex: 1, imageOffset: 241828 }] }] };
const notOurs = { ...report, threads: [report.threads[0], { frames: [{ imageIndex: 2, symbol: 'drawText' }, { imageIndex: 0, symbol: 'swift_retain' }] }] };
const parking = {
  procName: 'Parking',
  faultingThread: 0,
  usedImages: [{ name: 'Parking' }, { name: 'MapKit' }],
  threads: [{ frames: [{ imageIndex: 1, symbol: 'MKMapView.add' }, { imageIndex: 0, symbol: 'GarageMap.addPins()' }] }, { frames: [{ imageIndex: 0, symbol: 'Timer.tick()' }] }],
};
const say = (value: unknown) => (value === undefined ? 'nothing (`undefined`)' : `\`${JSON.stringify(value)}\``);

export const lesson: Lesson = {
  id: 'crash-reports',
  goal: 'open a crash report from an iPhone and find the line of code that broke.',
  words: [
    ['Crash report', 'A text file that iOS writes when an app dies. The file name ends in `.ips`.'],
    ['Thread', 'One line of work inside the app. An app has many at once. One of them crashed.'],
    ['Backtrace', 'The list of functions that were running. The newest one is on top. Each line is called a frame.'],
    ['dSYM', 'A file made with each build. It knows which number belongs to which function and line.'],
    ['Symbolicate', 'To turn the numbers into names, with the help of a dSYM.'],
    ['UUID', 'A long ID that every build gets. The app and its dSYM have the same one.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Find the line that broke',
      intro: 'A gym app crashed on Mia’s phone, and you got the report. First pick a **dSYM** file to turn numbers into names. Then tap the line in the report where **your code** broke.',
      View: Watch,
      takeaway: 'Two moves. **Match the ID**, so numbers become names. Then read the crashed thread from the top, down to the **first line of your own app**.',
      simulated: 'This is a made-up report, and it is much shorter than a real one. The IDs are invented. Real ones are long codes.',
    },
    codeStep({
      title: 'Read a report from top to bottom',
      intro: 'This is the same kind of report, for a recipes app, with its most useful parts. Pick which dSYM file you have. The report itself never changes. The names appear next to it.',
      file: 'Recipes.ips, made readable',
      lang: 'log',
      code: `
Process:             Recipes [4211]
Identifier:          com.example.recipes
Version:             41 (2.1.0)
OS Version:          iPhone OS 26.1

Exception Type:      EXC_BREAKPOINT (SIGTRAP)
Triggered by Thread: 0

Thread 0 Crashed:
0  libswiftCore.dylib  _assertionFailure
1  Recipes  0x104a3c1f0  0x104a00000 + 246256
2  Recipes  0x104a3b0a4  0x104a00000 + 241828
3  UIKitCore  -[UIApplication sendAction:]

Thread 1:
0  hermesvm  0x107d00a10  0x107c00000 + 1051152

Binary Images:
0x104a00000  Recipes  arm64  <AAAA-0041>`,
      controls: { dsym: choice('The dSYM you have', ['Build 41', 'Build 42']) },
      frames: ({ dsym }) => {
        const ok = dsym === 'Build 41';
        return [
          { at: 'Version:', say: 'Start here: **which build** was it? Build 41 of version 2.1.0. You need the dSYM of exactly this build. The iOS version is there too.' },
          { at: 'EXC_BREAKPOINT', say: 'Then: **what kind** of crash? `EXC_BREAKPOINT` in a Swift app mostly means that Swift stopped on purpose. For example, a value was `nil` (nothing) but the code used `!` on it.' },
          { at: 'Triggered by Thread: 0', say: 'Then: **which thread**? An app has many. Only this one matters for the crash. Thread 0 is the main thread, the one that draws the screen.' },
          { at: '_assertionFailure', say: 'Now read that thread from the top. The top line is Swift itself. It is not our code, so go down.' },
          { at: '0x104a3c1f0', say: 'The first line from **our app**. But it is only a number. It says: the function sits 246256 steps after the start of the app in memory.', vars: { start: '0x104a00000', offset: '246256' } },
          { at: '<AAAA-0041>', say: 'At the bottom, each part of the app has its ID, the **UUID**. The dSYM must have the same ID.', vars: { report: 'AAAA-0041', dSYM: ok ? 'AAAA-0041' : 'AAAA-0042' } },
          ok
            ? { at: ['0x104a3c1f0', '0x104a3b0a4'], say: 'The IDs are the same. Now both numbers have a name, a file and a line. Open `RecipeParser.swift` at line 18, and look for the `!`.', vars: { found: 'RecipeParser.swift:18' } }
            : { at: ['0x104a3c1f0', '0x104a3b0a4'], say: 'The IDs are different, so this dSYM can’t help. Find the archive of build 41. If you build the same code again, you can get a **new** ID, and that doesn’t fit either.', vars: { found: 'nothing' } },
        ];
      },
      View: ({ values: { dsym }, isLast }) => (
        <Log
          label="Thread 0, after symbolication"
          height={180}
          lines={
            isLast && dsym === 'Build 41'
              ? ['0  _assertionFailure', { text: '1  RecipeParser.firstStep(in:)  RecipeParser.swift:18', tone: 'good' }, '2  RecipeScreen.open(_:)  RecipeScreen.swift:42', '3  -[UIApplication sendAction:]']
              : ['0  _assertionFailure', { text: '1  0x104a3c1f0', tone: isLast ? 'bad' : undefined }, { text: '2  0x104a3b0a4', tone: isLast ? 'bad' : undefined }, '3  -[UIApplication sendAction:]']
          }
        />
      ),
      more: {
        title: 'Which crash types will I meet most?',
        body: 'The name tells you where to look first. With `SIGABRT`, look for a part called **Last Exception Backtrace**. It shows who threw the error, and that is more useful than the crashed thread. The codes with `0x` stand in the line `Termination Reason`. Then iOS itself ended the app.',
        lang: 'text',
        code: `EXC_BREAKPOINT (SIGTRAP)
  Swift stopped: nil with "!", or a bad list index
EXC_BAD_ACCESS (SIGSEGV or SIGBUS)
  the code used memory that isn't there
EXC_CRASH (SIGABRT)
  someone threw an error, and nobody caught it
EXC_CRASH (SIGKILL), 0x8badf00d
  the app was stuck for too long ("ate bad food")
EXC_CRASH (SIGKILL), 0xdead10cc
  the app went to sleep and still held a file`,
      },
      simulated: 'The report is made up and shortened. Xcode does the last step for you when it finds the right dSYM.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happened',
      intro: 'You are on call for a cinema app. Reports come in.',
      questions: [
        {
          ask: 'The report says this. What did the user see?',
          code: `Exception Type:     EXC_CRASH (SIGKILL)
Termination Reason: Namespace SPRINGBOARD, Code 0x8badf00d`,
          lang: 'log',
          right: 2,
          options: [
            ['The app closed the moment they tapped a button', 'That fits an error in the code. Here iOS ended the app because it waited too long.'],
            ['A message that the phone is out of memory', 'iOS shows no message for that. And too little memory gives another kind of report.'],
            ['The app hung, for example at the start, and then closed', 'The code is read as “ate bad food”. The main thread was stuck, and iOS gave up on the app. Look for slow work on the main thread.'],
          ],
        },
        {
          ask: 'Another report has this line. Which file helps you find the bug?',
          code: `Exception Type: EXC_CRASH (SIGABRT)
RCTFatalException: Unhandled JS Exception:
  TypeError: undefined is not a function`,
          lang: 'log',
          right: 0,
          options: [
            ['The JavaScript source map of this build', 'The bug is in JavaScript. React Native only closed the app because of it. The source map does for JS what the dSYM does for Swift.'],
            ['The dSYM of this build', 'It gives you names in React Native’s own native code. That is only the messenger here.'],
            ['No file, look at Thread 0', 'Thread 0 shows native code. The JavaScript error happened somewhere else.'],
          ],
        },
        {
          ask: 'You lost the dSYM of build 41. A teammate says: “check out the same commit and build it again”. Does it work?',
          right: 1,
          options: [
            ['Yes, same code means same dSYM', 'The ID belongs to the build, not to the code.'],
            ['You can’t count on it, because the new build can get a new ID', 'Another Xcode or another setting is enough for a new ID. Only the build that made the app also made its sure partner. So keep your archives, or upload each dSYM.'],
            ['Yes, if you use the same Mac', 'Even on the same Mac, two builds can differ.'],
          ],
        },
        {
          ask: 'Users write: “the app freezes and then closes”. In Xcode, the list of crashes is empty. Why?',
          right: 1,
          options: [
            ['The users are wrong', 'If several people write the same thing, believe them.'],
            ['That list doesn’t show apps that iOS ended for hanging', 'Apple’s crash list leaves out this kind. Ask a user for the report from Settings, Privacy & Security, Analytics & Improvements, Analytics Data, or use a crash tool.'],
            ['Reports come once a year', 'They come much faster. TestFlight testers always share them, and App Store users only if they agreed.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'Sometimes Xcode doesn’t find the dSYM, and you do it by hand. First check the ID. Then ask for the name of one address. This line is from the report of a parking app: `3  Parking  0x1023f4a10  0x102300000 + 1002000`. The first number is the **address** we want. The second is where the app **starts** in memory.',
      file: 'Terminal',
      lang: 'sh',
      code: `
# 1. Which ID does this dSYM have?
dwarfdump --[[uuid]] Parking.app.dSYM

# 2. Which function is at our address?
#    -l is where the app starts (l for load)
atos -arch arm64 \\
  -o Parking.app.dSYM/Contents/Resources/DWARF/Parking \\
  -l [[start]] \\
  [[address]]`,
      gaps: {
        uuid: { answer: 'uuid', hint: 'What is the long ID of a build called? Four letters.', say: (v) => (/^id$/i.test(v) ? 'The right idea. The full word has four letters.' : v === 'UUID' ? 'Right word. In this command it is written small.' : undefined) },
        start: {
          answer: '0x102300000',
          hint: 'In the report line, it is the number before the plus sign.',
          say: (v) => (v === '0x1023f4a10' ? 'That is the address we want to know about. It goes at the end.' : v === '1002000' ? 'That is the distance. The tool wants the start, and works out the distance itself.' : undefined),
        },
        address: {
          answer: '0x1023f4a10',
          hint: 'In the report line, it is the first long number.',
          say: (v) => (v === '0x102300000' ? 'That is where the app starts. It belongs after `-l`.' : v === '1002000' ? 'That is only the distance from the start. We need the full address.' : undefined),
        },
      },
      wrong: { uuid: 'uuid', start: '0x1023f4a10', address: '0x102300000' },
      View: ({ right }) => (
        <Log
          label="Terminal"
          height={132}
          empty="Waiting for a command."
          lines={[
            ...(right.uuid ? [{ text: 'UUID: AAAA-0017 (arm64) Parking', tone: 'info' as const }] : []),
            ...(right.start && right.address ? [{ text: 'GarageMap.addPins() (in Parking) (GarageMap.swift:57)', tone: 'good' as const }] : right.start || right.address ? [{ text: '0x1023f4a10', tone: 'warn' as const }] : []),
          ]}
        />
      ),
      passed: 'From a number to a file and a line. If `atos` only gives you the number back, the ID or the start address is wrong.',
      simulated: 'We compare your words with the right ones. The answers in the terminal are made up.',
    },
    {
      kind: 'write',
      title: 'Now write a tiny crash reader',
      task: "Inside, an `.ips` file is JSON. Write `blame(report)`. Take the crashed thread, `report.threads[report.faultingThread]`. Go through its `frames` from the top. Find the first one from **our app**: `report.usedImages[frame.imageIndex].name` is the same as `report.procName`. Give back its `symbol`. If that frame has no `symbol`, give back `'needs a dSYM'`. If no frame is ours, give back `'not our code'`.",
      file: 'blame.js',
      starter: `// report = {
//   procName: 'Gym',
//   faultingThread: 1,
//   usedImages: [{ name: 'Gym' }, ...],
//   threads: [
//     { frames: [
//       { imageIndex: 0, symbol: 'a()' },
//     ] },
//   ],
// }

function blame(report) {

}
`,
      answer: `function blame(report) {
  const thread = report.threads[report.faultingThread];
  const ours = thread.frames.find((frame) =>
    report.usedImages[frame.imageIndex].name === report.procName
  );
  if (!ours) return 'not our code';
  return ours.symbol ?? 'needs a dSYM';
}
`,
      alts: [
        `const blame = ({ procName, faultingThread, usedImages, threads }) => {
  for (const { imageIndex, symbol } of threads[faultingThread].frames) {
    if (usedImages[imageIndex].name !== procName) continue;
    return symbol ? symbol : 'needs a dSYM';
  }
  return 'not our code';
};`,
        `function blame(report) {
  const me = report.usedImages.findIndex((image) => image.name === report.procName);
  const mine = report.threads[report.faultingThread].frames.filter((f) => f.imageIndex === me);
  if (mine.length === 0) return 'not our code';
  return mine[0].symbol || 'needs a dSYM';
}`,
      ],
      wrong: [
        `function blame(report) {
  const ours = report.threads[0].frames.find((f) => report.usedImages[f.imageIndex].name === report.procName);
  if (!ours) return 'not our code';
  return ours.symbol ?? 'needs a dSYM';
}`,
        `function blame(report) {
  const top = report.threads[report.faultingThread].frames[0];
  return top.symbol ?? 'needs a dSYM';
}`,
        `function blame(report) {
  const ours = report.threads[report.faultingThread].frames.find((f) => f.symbol && report.usedImages[f.imageIndex].name === report.procName);
  return ours ? ours.symbol : 'not our code';
}`,
      ],
      hints: [
        'First line: `const thread = report.threads[report.faultingThread];`',
        '`find` gives you the first frame that fits: `thread.frames.find((frame) => ...)`. If nothing fits, you get `undefined`.',
        'The test inside: `report.usedImages[frame.imageIndex].name === report.procName`',
        'Then: `if (!ours) return \'not our code\';` and at the end `return ours.symbol ?? \'needs a dSYM\';`. The `??` means “if there is nothing, take this”.',
      ],
      run: {
        env: 'web',
        preview: `
function Preview() {
  const images = [{ name: 'libswiftCore.dylib' }, { name: 'Gym' }, { name: 'UIKitCore' }];
  const make = (frames) => ({ procName: 'Gym', faultingThread: 0, usedImages: images, threads: [{ frames }] });
  const cases = [
    ['Crash on Monday', make([{ imageIndex: 0, symbol: '_assertionFailure' }, { imageIndex: 1, symbol: 'PlanParser.first(in:)' }])],
    ['Crash on Tuesday', make([{ imageIndex: 0, symbol: '_assertionFailure' }, { imageIndex: 1, imageOffset: 246256 }])],
    ['Crash on Friday', make([{ imageIndex: 2, symbol: 'drawText' }])],
  ];
  const ask = (r) => {
    try { const got = blame(r); return got === undefined ? 'no answer yet' : String(got); }
    catch (error) { return 'error: ' + error.message; }
  };
  return (
    <div>
      {cases.map(([name, r]) => (
        <p key={name} style={{ margin: '10px 0' }}><span>{name}</span><br /><b>{ask(r)}</b></p>
      ))}
    </div>
  );
}`,
        checks: [
          {
            name: 'It finds our first line in the crashed thread',
            run: async (t) => {
              const got = await t.call('blame', report);
              t.expect(got === 'PlanParser.first(in:)', `Thread 1 crashed. The first line of our app there is \`PlanParser.first(in:)\`. We got ${say(got)}.${got === 'HomeScreen.draw()' ? ' That is from thread 0.' : ''}`);
            },
          },
          {
            name: 'It works for another app too',
            run: async (t) => {
              const got = await t.call('blame', parking);
              t.expect(got === 'GarageMap.addPins()', `The parking app crashed in \`GarageMap.addPins()\`. We got ${say(got)}. Use \`report.procName\` to know which app is ours.`);
            },
          },
          {
            name: 'It says when a dSYM is missing',
            run: async (t) => {
              const got = await t.call('blame', noNames);
              t.expect(got === 'needs a dSYM', `Our first frame has no \`symbol\`, only a number. We expected \`"needs a dSYM"\` and got ${say(got)}.`);
            },
          },
          {
            name: 'It says when none of the lines are ours',
            run: async (t) => {
              const got = await t.call('blame', notOurs);
              t.expect(got === 'not our code', `No frame in the crashed thread is from our app. We expected \`"not our code"\` and got ${say(got)}.`);
            },
          },
        ],
      },
      passed: 'All checks pass. Real crash tools start in the same way: right thread, first own line, right dSYM.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Release builds are 40 seconds faster',
        body: 'Our release builds were slow. I changed two settings that only make extra files. The app itself is **exactly the same**, and all tests pass.',
      },
      file: 'ios/Release.xcconfig',
      lang: 'swift',
      diff: `
  #include "Base.xcconfig"

  SWIFT_COMPILATION_MODE = wholemodule
  SWIFT_OPTIMIZATION_LEVEL = -O
- DEBUG_INFORMATION_FORMAT = dwarf-with-dsym
+ DEBUG_INFORMATION_FORMAT = dwarf // no extra files
+ COMPILER_INDEX_STORE_ENABLE = NO`,
      bug: {
        line: 'dwarf // no extra files',
        why: 'This turns off the **dSYM** file. The app works the same, but from now on every crash report shows only numbers for your code.',
        miss: 'That line is fine. Which “extra file” will you miss on the day the app crashes?',
        missAt: {
          'COMPILER_INDEX_STORE_ENABLE = NO': 'The index helps Xcode to search in your code. A build server doesn’t need it, so this one is a good idea.',
          'SWIFT_OPTIMIZATION_LEVEL = -O': 'That was there before, and it makes the app fast. Good for release.',
        },
      },
      questions: [
        {
          ask: 'When will the team notice?',
          right: 1,
          options: [
            ['At the next build, it fails', 'It is green, and even faster.'],
            ['At the first crash after the release', 'And then it is too late for this build. A new build with a dSYM has a new ID and doesn’t fit the old crashes.'],
            ['When users complain that the app is slow', 'The app is as fast as before.'],
          ],
        },
        {
          ask: 'What do you ask the agent to do?',
          right: 0,
          options: [
            ['Keep `dwarf-with-dsym` for Release, and use the faster setting only for Debug', 'On your own Mac you have the debugger, so you don’t need the file. For a release you do.'],
            ['Save the source code of every release', 'You have that in Git already. The code alone can’t explain the numbers.'],
            ['Remove the crash tool, because it shows only numbers', 'Then you know even less.'],
          ],
        },
      ],
      takeaway: 'when a PR changes release settings, ask: **do we still get a dSYM for each build, and does it still go to our crash tool?**',
    },
  ],
  recap: {
    points: [
      'Read in this order: which build, what kind of crash, which thread, first line of your own app.',
      'Numbers become names with the dSYM. Its UUID must be the same as in the report.',
      'Keep the archive of every release, and upload each dSYM to your crash tool.',
      '`0x8badf00d` means the app was stuck, and iOS ended it.',
      'For a JavaScript error you need the source map, not the dSYM.',
    ],
    explain: {
      ask: 'A teammate sends you a crash report and says: “it’s only numbers, I can’t do anything with it”. What do you say?',
      answer:
        'We can. The numbers are places in memory, and the dSYM of that build knows their names. First I look at the version in the report, for example build 41. Then I take the dSYM of build 41 from our archive, and I check that both have the same UUID. Xcode or atos then gives me the function and the line. I read the thread that crashed, from the top, until I see the first line from our app. If the report says Unhandled JS Exception, I do the same thing with the JavaScript source map.',
    },
    sources: [
      { title: 'Apple docs: Examining the fields in a crash report', url: 'https://developer.apple.com/documentation/xcode/examining-the-fields-in-a-crash-report' },
      { title: 'Apple docs: Adding symbol names to a crash report', url: 'https://developer.apple.com/documentation/xcode/adding-identifiable-symbol-names-to-a-crash-report' },
      { title: 'Apple docs: Understanding the exception types', url: 'https://developer.apple.com/documentation/xcode/understanding-the-exception-types-in-a-crash-report' },
      { title: 'Apple docs: The JSON format of a crash report', url: 'https://developer.apple.com/documentation/xcode/interpreting-the-json-format-of-a-crash-report' },
      { title: 'React Native docs: Symbolicating a stack trace', url: 'https://reactnative.dev/docs/symbolication' },
      { title: 'React Native docs: Source maps', url: 'https://reactnative.dev/docs/sourcemaps' },
    ],
    versions: 'In a release build for iOS, React Native doesn’t save the source map by itself. You turn it on with `SOURCEMAP_FILE` in the build phase “Bundle React Native code and images”. In the `.ips` file, the first line is a small JSON of its own. The report starts on the second line.',
  },
};
