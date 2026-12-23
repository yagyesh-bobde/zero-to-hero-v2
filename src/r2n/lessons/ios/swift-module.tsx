import { useEffect, useRef, useState } from 'react';
import { Badge, Btn, CodeLines, DataTable, Item, Phone, Row, Side, Sides, useTimeouts, type Tone } from '../../kit';
import { blockOf, noComments } from '../../kit/text';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- 1. watch ---------- */

type Screen = 'ready' | 'waiting' | 'open' | 'wrong';
const MODULES = [
  { name: 'Module A', answers: false, code: 'if code == right {\n  resolve(true)\n}' },
  { name: 'Module B', answers: true, code: 'if code == right {\n  resolve(true)\n} else {\n  reject("wrong_code", …)\n}' },
];
const LOOK: Record<Screen, { title: string; sub: string; tone?: Tone }> = {
  ready: { title: 'Door is closed', sub: 'Enter your code' },
  waiting: { title: 'Checking your code…', sub: 'Please wait', tone: 'warn' },
  open: { title: 'Welcome in', sub: 'The door is open', tone: 'good' },
  wrong: { title: 'That code is wrong', sub: 'Try again', tone: 'info' },
};

function Watch({ done }: WatchProps) {
  const [code, setCode] = useState<'right' | 'wrong' | null>(null);
  const [seconds, setSeconds] = useState(0);
  const { after, clear } = useTimeouts();
  const finished = useRef(false);
  const press = (next: 'right' | 'wrong') => {
    clear();
    setCode(next);
    setSeconds(0);
    for (let s = 1; s <= 30; s += 1) after(s * 400, () => setSeconds(s));
  };
  useEffect(() => {
    if (code === 'wrong' && seconds >= 3 && !finished.current) {
      finished.current = true;
      done();
    }
  }, [code, seconds, done]);
  const screen = (answers: boolean): Screen => (code === null ? 'ready' : seconds < 2 ? 'waiting' : code === 'right' ? 'open' : answers ? 'wrong' : 'waiting');

  return (
    <div className="grid gap-4">
      <Row>
        <Btn variant="primary" onClick={() => press('right')}>
          Enter the right code
        </Btn>
        <Btn onClick={() => press('wrong')}>Enter a wrong code</Btn>
      </Row>
      <Sides>
        {MODULES.map((module) => {
          const now = screen(module.answers);
          const stuck = now === 'waiting' && seconds >= 2;
          return (
            <Side key={module.name} label={`The app with ${module.name}`}>
              <Item title={LOOK[now].title} sub={stuck ? `Waiting for ${seconds} seconds` : LOOK[now].sub} tone={stuck ? 'bad' : LOOK[now].tone} />
              <CodeLines code={module.code} lang="swift" />
            </Side>
          );
        })}
      </Sides>
    </div>
  );
}

/* ---------- 5. write: follow the Swift like iOS would ---------- */

type Call = { name: 'resolve' | 'reject'; args: string };
const swiftOf = (text: string) => blockOf(noComments(text, 'c'), /func\s+batteryLevel\s*\([\s\S]*?\)\s*(?=\{)/) ?? '';
const onMain = (body: string) =>
  blockOf(body, /DispatchQueue\.main\.a?sync\s*(?:\([^)]*\)\s*)?(?=\{)/) ?? blockOf(body, /\bMainActor\.run\s*(?=\{)/) ?? blockOf(body, /\bTask(?:\.detached)?\s*(?:\([^)]*\)\s*)?(?=\{\s*@MainActor)/);

/** Index just after the bracket that closes the one at `open`. */
function closeOf(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if ('({'.includes(text[i])) depth += 1;
    if (')}'.includes(text[i]) && --depth === 0) return i + 1;
  }
  return text.length;
}
/** Is "the level is known" true or false in this condition? */
function holds(condition: string, known: boolean): boolean {
  const level = known ? 0.8 : -1;
  const side = (text: string) => (/^-?\d+(\.\d+)?$/.test(text) ? Number(text) : level);
  const one = (text: string): boolean => {
    if (text.startsWith('!')) return !one(text.slice(1));
    const m = /^(.+?)(<=|>=|==|!=|<|>)(.+)$/.exec(text.replace(/^\(+|\)+$/g, ''));
    if (!m) return known;
    if (m[3] === '.unknown') return (m[2] === '==') !== known;
    const [a, b] = [side(m[1]), side(m[3])];
    return { '<': a < b, '>': a > b, '<=': a <= b, '>=': a >= b, '==': a === b, '!=': a !== b }[m[2]] ?? known;
  };
  return condition
    .replace(/\s+/g, '')
    .split('||')
    .some((part) => part.split(/&&|,/).every(one));
}
/** Turns `test ? reject(…) : resolve(…)` into an `if` with an `else`, so there is only one shape to follow. */
function plain(code: string): string {
  const m = /([^\n;{}?]+?)\?\s*(?=(?:resolve|reject)\s*\()/.exec(code);
  if (!m) return code;
  const start = m.index + m[0].length;
  const middle = closeOf(code, code.indexOf('(', start));
  const colon = /^\s*:\s*(?=(?:resolve|reject)\s*\()/.exec(code.slice(middle));
  if (!colon) return code;
  const second = middle + colon[0].length;
  const end = closeOf(code, code.indexOf('(', second));
  return `${code.slice(0, m.index)}\nif ${m[1].replace(/^\s*return\b/, '')} { ${code.slice(start, middle)} } else { ${code.slice(second, end)} }${plain(code.slice(end))}`;
}
function follow(code: string, known: boolean): { calls: Call[]; returned: boolean } {
  const calls: Call[] = [];
  const next = /\bguard\b([^{]*?)\belse\s*\{|\bif\b([^{]*)\{|\breturn\b(?!\s+(?:resolve|reject)\b)|\b(resolve|reject)\s*\(/g;
  let m = next.exec(code);
  while (m) {
    if (m[3]) {
      const open = m.index + m[0].length - 1;
      const end = closeOf(code, open);
      calls.push({ name: m[3] as Call['name'], args: code.slice(open + 1, end - 1).trim() });
      if (/\breturn\s+$/.test(code.slice(0, m.index))) return { calls, returned: true };
      next.lastIndex = end;
    } else if (m[1] !== undefined || m[2] !== undefined) {
      const open = m.index + m[0].length - 1;
      let end = closeOf(code, open);
      const first = code.slice(open + 1, end - 1);
      let branch: string | null = null;
      if (m[1] !== undefined) branch = holds(m[1], known) ? null : first;
      else {
        const other = /^\s*else\s*\{/.exec(code.slice(end));
        let second: string | null = null;
        if (other) {
          const start = end + other[0].length - 1;
          end = closeOf(code, start);
          second = code.slice(start + 1, end - 1);
        }
        branch = holds(m[2], known) ? first : second;
      }
      if (branch !== null) {
        const inner = follow(branch, known);
        calls.push(...inner.calls);
        if (inner.returned) return { calls, returned: true };
      }
      next.lastIndex = end;
    } else return { calls, returned: true };
    m = next.exec(code);
  }
  return { calls, returned: false };
}
/** `let unknown = level < 0` and then `if unknown`: put the test where its name is used. */
const inline = (code: string) =>
  [...code.matchAll(/\blet\s+(\w+)(?:\s*:\s*Bool)?\s*=\s*([^\n;?{]*(?:[<>]|[=!]=)[^\n;?{]*)/g)].reduce((all, [whole, name, test]) => {
    const [before, after] = all.split(whole);
    return `${before}${(after ?? '').replace(new RegExp(`\\b${name}\\b`, 'g'), () => `(${test.trim()})`)}`;
  }, code);
function answers(text: string, known: boolean): Call[] {
  const body = plain(inline(swiftOf(text)));
  const main = onMain(body);
  if (main === null) return follow(body, known).calls;
  // An answer outside the main thread block counts too
  return [...follow(body.replace(main, ''), known).calls, ...follow(main, known).calls];
}
const says = (calls: Call[]): [string, Tone] =>
  calls.length === 0 ? ['Waits forever', 'bad'] : calls.length > 1 ? ['Two answers', 'bad'] : calls[0].name === 'resolve' ? ['Gets a number', 'good'] : ['Gets an error', 'info'];

const MAIN = 'It asks for the battery on the main thread';
const KNOWN = 'A known level is sent to JS';
const UNKNOWN = 'An unknown level becomes an error';

export const lesson: Lesson = {
  id: 'swift-module',
  goal: 'read a native module written in Swift, and check that it always answers JavaScript.',
  words: [
    ['Native module', 'Swift code that your JavaScript can call. In the New Architecture it is called a TurboModule.'],
    ['Spec', 'A small TypeScript file that lists the functions. Both sides must follow it.'],
    ['Codegen', 'A tool of React Native. It reads the spec and writes the connecting code for you.'],
    ['Glue', 'A thin file in Objective-C++ (an older Apple language mixed with C++). It passes each call on to Swift.'],
    ['resolve and reject', 'The two ways to answer a promise: “here is the result” and “it went wrong”.'],
    ['Main thread', 'The one line of work that may touch the screen.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The module that forgot to answer',
      intro: 'A gym opens its door with a code. The check is written in Swift. Here are two versions. Press **Enter the right code** first. Then press **Enter a wrong code**, and compare the two apps.',
      View: Watch,
      takeaway: 'JavaScript waits for an answer. If Swift calls neither `resolve` nor `reject`, it waits **forever**. No error, no log. Every path in the Swift code needs exactly one answer.',
      simulated: 'This is a model of two modules. No Swift runs here, and the seconds go by faster.',
    },
    codeStep({
      title: 'One call, three files',
      intro: 'JavaScript calls `await Door.unlock(code)`. The call goes through three files: the **spec**, the **glue** and the **Swift class**. They are shown here under each other, shortened. Pick a code and follow it. The right one is 2468.',
      file: 'Three files, one call',
      lang: 'swift',
      code: `
// 1. NativeDoor.ts, inside the Spec
unlock(code: string): Promise<boolean>;

// 2. RCTNativeDoor.mm, the glue
- (void)unlock:(NSString *)code
       resolve:(RCTPromiseResolveBlock)resolve
        reject:(RCTPromiseRejectBlock)reject {
  [door unlockWithCode:code resolve:resolve reject:reject];
}

// 3. Door.swift
@objcMembers public class Door: NSObject {
  public func unlock(code: String,
      resolve: RCTPromiseResolveBlock,
      reject: RCTPromiseRejectBlock) {
    guard code == "2468" else {
      reject("wrong_code", "That code is wrong", nil)
      return
    }
    resolve(true)
  }
}`,
      controls: { code: choice('JavaScript calls', ['Door.unlock("2468")', 'Door.unlock("1111")']) },
      frames: ({ code }) => {
        const right = code.includes('2468');
        const typed = right ? '"2468"' : '"1111"';
        return [
          { at: 'Promise<boolean>', say: 'The **spec** is the promise between both sides: `unlock` takes a text and gives back a promise. Codegen reads this line and writes the connecting code.', vars: { code: typed } },
          { at: '- (void)unlock', say: 'The **glue**. React Native creates this object and calls it. A promise in the spec becomes two extra values here: `resolve` and `reject`.', vars: { code: typed } },
          { at: '[door unlockWithCode', say: 'The glue does no work of its own. It only passes everything on to Swift. `door` is one object of our Swift class.', vars: { code: typed } },
          { at: '@objcMembers', say: 'Now Swift. The glue is written in Objective-C, and it can’t see Swift code by itself. `@objcMembers`, `public` and `NSObject` make this class visible to it.', vars: { code: typed } },
          { at: 'guard code', say: right ? '`guard` means: this must be true, or else you leave. The code is right, so we go on.' : '`guard` means: this must be true, or else you leave. The code is wrong, so we go into the braces.', vars: { code: typed, 'code is right': right ? 'yes' : 'no' } },
          ...(right
            ? [{ at: 'resolve(true)', say: 'We answer with `true`. In JavaScript, `await Door.unlock(…)` is finished, and the door can open.', vars: { 'JS gets': 'true' } }]
            : [
                { at: 'reject("wrong_code"', say: 'We answer with an error: a short code for the program, and a text for people. In JavaScript, `await` throws, and `catch` gets it.', vars: { 'JS gets': 'an error, wrong_code' } },
                { at: '      return', say: 'And now leave. Without `return`, Swift would not even build this, because a `guard` must always leave.', vars: { 'JS gets': 'an error, wrong_code' } },
              ]),
        ];
      },
      View: ({ frame, isLast, values }) => {
        const got = frame.vars?.['JS gets'];
        const right = values.code.includes('2468');
        return (
          <Phone title="Gym door" label="What the user sees" height={160}>
            <Item {...LOOK[got || isLast ? (right ? 'open' : 'wrong') : 'waiting']} />
          </Phone>
        );
      },
      more: {
        title: 'How does React Native find this module?',
        body: 'In `package.json`. `modulesProvider` says: when JavaScript asks for `NativeDoor`, make an object of the class `RCTNativeDoor`. The glue file has two more functions, `getTurboModule` and `moduleName`, and you copy them from the docs. It also imports `YourApp-Swift.h`, a file that Xcode writes, so the glue can see your Swift class. After you change the spec, codegen must run again. With Swift packages that is `npx react-native spm update`, and with CocoaPods it is `pod install`.',
        lang: 'json',
        code: `"codegenConfig": {
  "name": "AppSpecs",
  "type": "modules",
  "jsSrcsDir": "specs",
  "ios": {
    "modulesProvider": {
      "NativeDoor": "RCTNativeDoor"
    }
  }
}`,
      },
      simulated: 'We follow the call by hand. A real door would not keep its code inside the app, because people can read it there.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'A bike rental app has its own Swift module.',
      questions: [
        {
          ask: 'You change a text in the Swift file and press `r` in the terminal to reload. What do you see in the app?',
          right: 2,
          options: [
            ['The new text, like with JavaScript', '`r` loads the JavaScript again. The Swift code is baked into the app.'],
            ['An error, because the files don’t fit any more', 'The old app is still complete, so nothing breaks.'],
            ['The old text', 'You must build the app again. It is the same for each change in a `.swift` or `.mm` file.'],
          ],
        },
        {
          ask: 'A Swift function in the module changes the screen brightness right away, without switching threads. What can happen?',
          right: 0,
          options: [
            ['It may do nothing, warn, or crash, and not always the same way', 'Functions of a module normally run on a background thread. Everything about the screen belongs on the main thread: `DispatchQueue.main.async { }`.'],
            ['It always works, React Native switches for you', 'It doesn’t. By default, module calls run on a shared background line of work.'],
            ['Swift never builds it', 'Sometimes it warns you, but you can’t count on it.'],
          ],
        },
        {
          ask: 'Swift calls `reject("no_bikes", "All bikes are gone", nil)`. What does this JavaScript show?',
          code: `try {
  await Bikes.rent();
} catch (error) {
  console.log(error.code);
}`,
          lang: 'js',
          right: 1,
          options: [
            ['`All bikes are gone`', 'That is `error.message`. This code prints something else.'],
            ['`no_bikes`', 'The first value becomes `error.code`. Use it in your `if`. The text is for people and may change.'],
            ['`undefined`', 'That happens with normal JS errors. Errors from a native `reject` have a code.'],
          ],
        },
        {
          ask: 'You add `lock()` to the spec and to the Swift class. But you don’t touch the glue, and codegen doesn’t run. JavaScript calls `Bikes.lock()`. What happens?',
          right: 1,
          options: [
            ['It works, Swift has the function', 'JavaScript never talks to Swift directly. It only knows what codegen wrote down.'],
            ['An error: `lock` is not a function', 'TypeScript is happy, because the spec has it. But the app was built with the old connecting code. Run codegen, add it to the glue, and build again.'],
            ['TypeScript shows the error first', 'It reads the spec, and there `lock` exists.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'You cook from a recipe, and the phone goes dark. So the recipes app gets a module that keeps the screen awake. The glue is ready. Finish the Swift class: the glue must **see** it, the change must happen on the **main thread**, and JavaScript needs an **answer**.',
      file: 'Awake.swift',
      lang: 'swift',
      code: `
import UIKit

@[[members]] public class Awake: NSObject {

  public func keepAwake(on: Bool,
      resolve: @escaping RCTPromiseResolveBlock) {
    DispatchQueue.[[queue]].async {
      UIApplication.shared.isIdleTimerDisabled = on
      [[answer]](on)
    }
  }
}`,
      gaps: {
        members: {
          answer: 'objcMembers',
          hint: 'It makes all functions of the class visible to Objective-C. You saw it above `class Door`.',
          say: (v) => (/^objc$/i.test(v) ? 'On a class, `@objc` shows only the class, not its functions. There is a longer word that shows all of them.' : /^objcmembers$/i.test(v) ? 'Right word. Check the capital letter in the middle.' : undefined),
        },
        queue: { answer: 'main', hint: 'Which thread may touch the screen?', say: (v) => (/^global(\(\))?$/i.test(v) ? 'That is a background line of work. The screen needs the other one.' : undefined) },
        answer: { answer: 'resolve', hint: 'It worked. How do you say “here is the result” to a promise?', say: (v) => (v === 'return' ? 'JavaScript doesn’t get a `return` value here. It waits for the promise.' : v === 'reject' ? 'That says “it went wrong”. But it worked.' : undefined) },
      },
      wrong: { members: 'objc', queue: 'main', answer: 'return' },
      View: ({ right }) => {
        const seen = right.members;
        return (
          <DataTable
            label="What works"
            head={['Step', 'Result']}
            rows={[
              ['The glue finds it', <Badge key="a" tone={seen ? 'good' : 'bad'}>{seen ? 'Yes' : 'Doesn’t build'}</Badge>],
              ['The screen stays on', <Badge key="b" tone={!seen ? undefined : right.queue ? 'good' : 'bad'}>{!seen ? 'Not yet' : right.queue ? 'Yes' : 'Wrong thread'}</Badge>],
              ['JavaScript goes on', <Badge key="c" tone={!seen ? undefined : right.answer ? 'good' : 'bad'}>{!seen ? 'Not yet' : right.answer ? 'Yes' : 'Waits forever'}</Badge>],
            ]}
          />
        );
      },
      passed: 'Visible, on the main thread, and with an answer. `@escaping` means that Swift may call `resolve` later, after the function has ended.',
      simulated: 'We compare your words with the right ones. Swift doesn’t run here.',
    },
    {
      kind: 'text',
      title: 'Now write the Swift part',
      task: 'A hiking app wants to know how full the battery is. Everything happens on the **main thread**. Switch it on with `UIDevice.current.isBatteryMonitoringEnabled = true`. Then read `UIDevice.current.batteryLevel`. It is a number from 0 to 1, or `-1` if iOS doesn’t know. If it is below 0, answer with `reject("no_battery", "Battery level is unknown", nil)`. If not, answer with `resolve` and the level. Give only **one** answer.',
      file: 'Battery.swift',
      lang: 'swift',
      starter: `import UIKit

@objcMembers public class Battery: NSObject {

  public func batteryLevel(
    resolve: @escaping RCTPromiseResolveBlock,
    reject: @escaping RCTPromiseRejectBlock) {

  }
}
`,
      answer: `import UIKit

@objcMembers public class Battery: NSObject {

  public func batteryLevel(
    resolve: @escaping RCTPromiseResolveBlock,
    reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      UIDevice.current.isBatteryMonitoringEnabled = true
      let level = UIDevice.current.batteryLevel
      guard level >= 0 else {
        reject("no_battery", "Battery level is unknown", nil)
        return
      }
      resolve(level)
    }
  }
}
`,
      alts: [
        `import UIKit
@objcMembers public class Battery: NSObject {
  public func batteryLevel(resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    Task { @MainActor in
      let device = UIDevice.current
      device.isBatteryMonitoringEnabled = true
      if device.batteryLevel < 0 {
        reject("no_battery", "Battery level is unknown", nil)
      } else {
        resolve(device.batteryLevel)
      }
    }
  }
}`,
        `import UIKit
@objcMembers public class Battery: NSObject {
  public func batteryLevel(
    resolve: @escaping RCTPromiseResolveBlock,
    reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      UIDevice.current.isBatteryMonitoringEnabled = true
      let level = UIDevice.current.batteryLevel
      if level == -1 {
        // iOS doesn't know
        return reject("no_battery", "Battery level is unknown", nil)
      }
      resolve(NSNumber(value: level))
    }
  }
}`,
        `import UIKit
@objcMembers public class Battery: NSObject {
  public func batteryLevel(resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      UIDevice.current.isBatteryMonitoringEnabled = true
      let level = UIDevice.current.batteryLevel
      level < 0 ? reject("no_battery", "Battery level is unknown", nil) : resolve(level)
    }
  }
}`,
        `import UIKit
@objcMembers public class Battery: NSObject {
  public func batteryLevel(resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    Task {
      await MainActor.run {
        UIDevice.current.isBatteryMonitoringEnabled = true
        let level = UIDevice.current.batteryLevel
        if -1 != level {
          resolve(level)
          return
        }
        reject("no_battery", "Battery level is unknown", nil)
      }
    }
  }
}`,
      ],
      wrong: [
        `import UIKit
@objcMembers public class Battery: NSObject {
  public func batteryLevel(resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      UIDevice.current.isBatteryMonitoringEnabled = true
      let level = UIDevice.current.batteryLevel
      if level < 0 {
        reject("no_battery", "Battery level is unknown", nil)
      }
      resolve(level)
    }
  }
}`,
        `import UIKit
@objcMembers public class Battery: NSObject {
  public func batteryLevel(resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    UIDevice.current.isBatteryMonitoringEnabled = true
    let level = UIDevice.current.batteryLevel
    guard level >= 0 else {
      reject("no_battery", "Battery level is unknown", nil)
      return
    }
    resolve(level)
  }
}`,
        `import UIKit
@objcMembers public class Battery: NSObject {
  public func batteryLevel(resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      UIDevice.current.isBatteryMonitoringEnabled = true
      let level = UIDevice.current.batteryLevel
      guard level >= 0 else { return }
      resolve(level)
    }
  }
}`,
        `import UIKit
@objcMembers public class Battery: NSObject {
  public func batteryLevel(resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      UIDevice.current.isBatteryMonitoringEnabled = true
      let level = UIDevice.current.batteryLevel
      level >= 0 ? reject("no_battery", "Battery level is unknown", nil) : resolve(level)
    }
  }
}`,
        `import UIKit
@objcMembers public class Battery: NSObject {
  public func batteryLevel(resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.main.async {
      UIDevice.current.isBatteryMonitoringEnabled = true
      let level = UIDevice.current.batteryLevel
      guard level >= 0 else {
        reject("no_battery", "Battery level is unknown", nil)
        return
      }
      resolve(level)
    }
    resolve(1)
  }
}`,
      ],
      hints: [
        'Start with the main thread: `DispatchQueue.main.async { }`. Everything else goes inside the braces.',
        'Two lines: switch it on, then read it: `let level = UIDevice.current.batteryLevel`',
        'Use a guard: `guard level >= 0 else { reject(…); return }`. The `return` stops the function, so there is only one answer.',
        'The last line, after the guard: `resolve(level)`',
      ],
      checks: [
        {
          name: MAIN,
          test: (text) => {
            const body = swiftOf(text);
            if (!/\.batteryLevel\b/.test(body)) return 'Read `UIDevice.current.batteryLevel` inside the function.';
            const main = onMain(body);
            if (main === null) return 'The function runs on a background thread. Put your code inside `DispatchQueue.main.async { }`.';
            return /\.batteryLevel\b/.test(main) || 'You read the battery outside the `DispatchQueue.main.async` braces. Move it inside.';
          },
        },
        {
          name: 'It switches battery monitoring on first',
          test: (text) => {
            const body = swiftOf(text);
            const on = body.search(/isBatteryMonitoringEnabled\s*=\s*true/);
            if (on < 0) return 'Set `isBatteryMonitoringEnabled = true`. Without it, iOS always says -1.';
            const main = onMain(body);
            if (main !== null && !main.includes('isBatteryMonitoringEnabled')) return 'You switch monitoring on outside the main thread braces. Move it inside.';
            return on < body.search(/\.batteryLevel\b/) || 'Switch monitoring on **before** you read the level.';
          },
        },
        {
          name: KNOWN,
          test: (text) => {
            const calls = answers(text, true);
            if (calls.length === 0) return 'The battery is at 80 percent, but nobody calls `resolve`. JavaScript waits forever.';
            if (calls.length > 1) return 'The battery is at 80 percent, and JavaScript gets two answers. Only one may run.';
            if (calls[0].name === 'reject') return 'The battery is at 80 percent, but your code calls `reject`. Look at your condition.';
            return !/^(nil|true|false|)$/.test(calls[0].args) || 'Give the level to `resolve`, like `resolve(level)`.';
          },
        },
        {
          name: UNKNOWN,
          test: (text) => {
            const calls = answers(text, false);
            if (calls.length === 0) return swiftOf(text).trim() ? 'The level is -1, and nobody answers. JavaScript waits forever. Call `reject(…)`.' : 'Nothing happens yet. The level can be -1. Then call `reject(…)`.';
            if (calls.length > 1) return 'The level is -1, and both `reject` and `resolve` run. Put a `return` after `reject`, or use `else`.';
            if (calls[0].name === 'resolve') return 'The level is -1, and JavaScript gets it like a normal number. The app would show “-100 percent”. Use `reject`.';
            return /^"no_battery"\s*,/.test(calls[0].args) || 'The first value in `reject` is the code: `"no_battery"`.';
          },
        },
      ],
      View: ({ text }) => {
        const [real, realTone] = says(answers(text, true));
        const [none, noneTone] = says(answers(text, false));
        return (
          <DataTable
            label="What JavaScript gets"
            head={['Battery', 'JavaScript']}
            rows={[
              ['80 percent', <Badge key="r" tone={realTone}>{real}</Badge>],
              ['Unknown (-1)', <Badge key="n" tone={none === 'Gets a number' ? 'bad' : noneTone}>{none === 'Gets a number' ? 'Gets -1' : none}</Badge>],
            ]}
          />
        );
      },
      passed: 'Two paths, one answer on each. Now JavaScript can show the number, or say honestly that it doesn’t know.',
      simulated: 'We read your Swift and follow both paths by hand. It doesn’t run on a phone here.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Smaller photos in the profile picker',
        body: 'Profile photos were too big to upload. Now Swift makes them smaller first. I also made the code **shorter**. Picking a photo works, I tried it five times.',
      },
      file: 'ios/PhotoPicker.swift',
      lang: 'swift',
      diff: `
  // JS: const path = await PhotoPicker.pick();
  public func picker(_ picker: PHPickerViewController,
      didFinishPicking results: [PHPickerResult]) {
    picker.dismiss(animated: true)

-   guard let photo = results.first else {
-     reject?("cancelled", "No photo picked", nil)
-     return
-   }
-   save(photo) { path in
+   guard let photo = results.first else { return }
+   let size = CGSize(width: 800, height: 800)
+   save(photo, size: size) { path in
      self.resolve?(path)
    }
  }`,
      bug: {
        line: 'else { return }',
        why: 'If the user closes the picker **without** a photo, the list is empty. The function now leaves without an answer, and `await PhotoPicker.pick()` waits forever.',
        miss: 'That line does its job. Follow the path where the user changes their mind.',
        missAt: {
          'self.resolve?(path)': 'This is the answer when there is a photo. Which path has no answer at all?',
          'save(photo, size: size)': 'Making it smaller before saving is what the PR promised.',
          'picker.dismiss': 'It closes the picker in both cases. That’s right, and it was there before.',
        },
      },
      questions: [
        {
          ask: 'What does the user see?',
          right: 0,
          options: [
            ['After closing the picker, the button stays on “Choosing…” and can’t be pressed again', 'JavaScript is still waiting. Only a restart of the app helps. The agent always picked a photo, so it never saw this.'],
            ['The app crashes', 'It would be easier to find. Here nothing happens at all.'],
            ['An error message that says “cancelled”', 'That was the old code. It is gone now.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 2,
          options: [
            ['Add a timer in JavaScript that gives up after a minute', 'Then people who take their time to choose get an error.'],
            ['Call `resolve` before `picker.dismiss`', 'At that point there is no photo yet.'],
            ['Bring back `reject?("cancelled", …)` before the `return`', 'Then JavaScript can catch it, look at `error.code`, and go back to normal.'],
          ],
        },
      ],
      takeaway: 'in native code with a promise, look at each `return` and ask: **did someone call `resolve` or `reject` before we leave?**',
    },
  ],
  recap: {
    points: [
      'A call goes from the spec to the glue, and from the glue to Swift. The answer comes back through a promise.',
      'Swift must call `resolve` or `reject` exactly once, on every path.',
      'Code for the screen goes into `DispatchQueue.main.async { }`.',
      '`@objcMembers`, `public` and `NSObject` make a Swift class visible to the glue.',
      'New spec: run codegen and build again. Reloading JavaScript is not enough.',
    ],
    explain: {
      ask: 'A teammate asks: “why do we need an Objective-C file, if our module is written in Swift?”',
      answer:
        'React Native’s core is C++, and Swift and C++ don’t work together so well yet. So the docs use a thin file in the middle. Codegen reads our TypeScript spec and makes a list of functions. The glue file promises to have them, and it passes each call on to our Swift class. There is no logic in it. When I review a module, I read the Swift file carefully: is every path answered, and is screen code on the main thread? In the glue I only check that the names and the order of the values fit.',
    },
    sources: [
      { title: 'React Native docs: Using Swift in your native modules', url: 'https://reactnative.dev/docs/the-new-architecture/turbo-modules-with-swift' },
      { title: 'React Native docs: Native Modules', url: 'https://reactnative.dev/docs/turbo-native-modules-introduction' },
      { title: 'React Native docs: Which types codegen knows', url: 'https://reactnative.dev/docs/appendix' },
      { title: 'Apple docs: UIDevice batteryLevel', url: 'https://developer.apple.com/documentation/uikit/uidevice/batterylevel' },
      { title: 'Swift book: Error handling, guard and more', url: 'https://docs.swift.org/swift-book/documentation/the-swift-programming-language/errorhandling/' },
    ],
    versions: 'This is the way the React Native 0.89 docs show it. Older modules use `RCT_EXPORT_METHOD` and `RCT_EXTERN_MODULE`. You will still see those in libraries. To use `RCTPromiseResolveBlock` in Swift, your bridging header (the file that shows Objective-C code to Swift) imports `React/RCTBridgeModule.h`.',
  },
};
