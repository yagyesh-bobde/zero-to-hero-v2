import { useState } from 'react';
import { Badge, Btn, Item, Panel, Phone, Side, Sides, Skeleton, StateMap, useTimeouts } from '../../kit';
import { balanced, blockOf, noComments } from '../../kit/text';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- watch ---------- */

type Answer = 'resolve' | 'reject' | 'forget';
const CASES: { id: Answer; button: string }[] = [
  { id: 'resolve', button: 'Kotlin finds the number' },
  { id: 'reject', button: 'Kotlin has a problem' },
  { id: 'forget', button: 'Kotlin forgets to answer' },
];
function Watch({ done }: WatchProps) {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [step, setStep] = useState(-1);
  const [seen, setSeen] = useState<Answer[]>([]);
  const { after, clear } = useTimeouts();
  const last = answer === 'forget' ? 2 : 3;
  const busy = answer !== null && step < last;
  const run = (next: Answer) => {
    clear();
    setAnswer(next);
    setStep(0);
    const end = next === 'forget' ? 2 : 3;
    for (let i = 1; i <= end; i += 1) after(i * 420, () => setStep(i));
    after(end * 420 + 20, () => {
      const all = [...new Set([...seen, next])];
      setSeen(all);
      if (all.length === 3) done();
    });
  };
  const settled = step === 3;
  return (
    <Sides>
      <Side label="The app">
        <Phone os="android" title="Flashlight" label="Flashlight app" height={175}>
          {answer === null ? (
            <Item title="Battery" sub="Not asked yet" />
          ) : settled && answer === 'resolve' ? (
            <Item title="Battery: 72%" sub="Light for about 3 hours" tone="good" />
          ) : settled ? (
            <Item title="Battery unknown" sub="The light still works" tone="warn" />
          ) : (
            <>
              <Skeleton rows={1} />
              <p className="text-center text-[13px] text-soft">{answer === 'forget' && step === 2 ? 'Still loading. No error, no end.' : 'Loading…'}</p>
            </>
          )}
        </Phone>
        <div className="mx-auto grid w-full max-w-[290px] gap-2">
          {CASES.map((item) => (
            <Btn key={item.id} disabled={busy} variant={seen.includes(item.id) ? 'outline' : seen.length === CASES.indexOf(item) ? 'primary' : 'outline'} onClick={() => run(item.id)}>
              {item.button}
            </Btn>
          ))}
        </div>
      </Side>
      <Side label="Where the call is">
        <StateMap
          label="The way of one call"
          current={['js', 'spec', 'kotlin', 'promise'][step] ?? ''}
          seen={['js', 'spec', 'kotlin', 'promise'].slice(0, Math.max(0, step))}
          states={[
            { id: 'js', title: 'Your JS', sub: 'await NativeBattery.getLevel()' },
            { id: 'spec', title: 'The spec', sub: 'Is there a getLevel? Which types?' },
            { id: 'kotlin', title: 'The Kotlin function', sub: 'Asks Android for the battery', tone: answer === 'forget' ? 'bad' : 'info' },
            { id: 'promise', title: 'The promise', sub: answer === 'reject' ? 'reject: JS goes to catch' : 'resolve: JS goes on after await', tone: answer === 'reject' ? 'warn' : 'good' },
          ]}
        />
      </Side>
    </Sides>
  );
}

/* ---------- write ---------- */

const clean = (text: string) => noComments(text);
/** Puts the text of `val X = "..."` in the places that use X. */
const inlined = (text: string) =>
  [...clean(text).matchAll(/\bval\s+(\w+)\s*(?::\s*String\s*)?=\s*("[^"\n]*")/g)].reduce(
    (code, [, name, value]) => code.replace(new RegExp(`(?:\\bNativeStepsModule\\s*\\.\\s*)?\\b${name}\\b(?!\\s*(?::\\s*String\\s*)?=)`, 'g'), () => value),
    clean(text),
  );
const body = (text: string) => {
  const code = inlined(text);
  const block = blockOf(code, /fun\s+getToday\s*\([^)]*\)\s*(:\s*Unit\s*)?(?=\{)/);
  return block ?? /fun\s+getToday\s*\([^)]*\)\s*=\s*([\s\S]*)/.exec(code)?.[1] ?? null;
};
const SPEC = 'It follows the spec';
const NAME = 'JS can find it by name';
const YES = 'It answers with the steps';
const NO = 'It says no when there is no sensor';

export const lesson: Lesson = {
  id: 'kotlin-module',
  goal: 'read a Kotlin native module, follow one call from JS to Kotlin and back, and spot a promise that never answers.',
  words: [
    ['Native module', 'Kotlin code that your JS can call, for things JS can’t do alone, like reading the battery.'],
    ['Turbo Module', 'The modern kind of native module in React Native. It is loaded only when JS asks for it.'],
    ['Spec', 'A small TypeScript file that lists the functions and their types. JS and Kotlin both follow it.'],
    ['Codegen', 'A tool that runs during the build. It reads the spec and writes the class that connects both sides.'],
    ['Package', 'A small Kotlin class that tells React Native: these modules exist, and this is how to make them.'],
    ['Settle', 'To finish a promise: `resolve` with a value, or `reject` with an error. It happens one time.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'One question, three endings',
      intro: 'A flashlight app asks Kotlin for the battery level. Press **all three** buttons and follow the call. Which ending is the worst for the user?',
      View: Watch,
      takeaway: 'Kotlin gets a **promise** and must answer it. `resolve` brings a value, `reject` brings an error. If Kotlin does **neither**, JS waits forever, and there is no error to find.',
      simulated: 'This is a slow model. A real call takes far less than a second.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'This is the Kotlin side. The spec for it is one line of TypeScript: `getLevel(): Promise<number>`. You will often read such files, even if you never write one.',
      file: 'NativeBatteryModule.kt',
      lang: 'kotlin',
      code: `
class NativeBatteryModule(context: ReactApplicationContext) :
  NativeBatterySpec(context) {

  override fun getName() = NAME

  override fun getLevel(promise: Promise) {
    val battery = reactApplicationContext
      .getSystemService(BatteryManager::class.java)
    val level = battery.getIntProperty(
      BatteryManager.BATTERY_PROPERTY_CAPACITY)

    if (level in 0..100) {
      promise.resolve(level.toDouble())
    } else {
      promise.reject("E_BATTERY", "Battery level unknown")
    }
  }

  companion object { const val NAME = "NativeBattery" }
}`,
      controls: { phone: choice('Android answers', ['72', 'no useful number']) },
      frames: ({ phone }) => {
        const ok = phone === '72';
        const level = ok ? '72' : '-2147483648';
        return [
          { at: 'const val NAME', say: 'JS asks: “give me the module `NativeBattery`”. This name must be **exactly** the same on both sides. A `companion object` holds things that belong to the class itself.', vars: { thread: 'JS' } },
          { at: 'class NativeBatteryModule', say: 'React Native makes the module now, the first time JS needs it. `context` is the link to Android.', vars: { thread: 'JS' } },
          { at: 'NativeBatterySpec(context)', say: 'After the `:` comes the class it builds on. Nobody wrote `NativeBatterySpec` by hand. Codegen made it from the TypeScript spec.', vars: { thread: 'JS' } },
          { at: 'override fun getLevel', say: 'JS called `getLevel()` and already goes on. `override` means: the spec promised this function, and here it is. Kotlin gets a `promise` to answer with.', vars: { thread: 'native modules' } },
          { at: '.getSystemService', say: 'Android has a service for almost everything. We ask for the one that knows the battery.', vars: { thread: 'native modules' } },
          { at: 'val level = battery', say: `We ask for the level in percent. Android says ${ok ? '72' : 'a huge negative number. That is its way to say “I don’t know”'}.`, vars: { thread: 'native modules', level } },
          { at: 'if (level in 0..100)', say: `Is it between 0 and 100? ${ok ? 'Yes.' : 'No, so we must not show it to the user.'}`, vars: { thread: 'native modules', level } },
          ok
            ? { at: 'promise.resolve', say: 'JS numbers are always `Double` in Kotlin, so we change the whole number. In JS, `await` now gives `72`.', vars: { thread: 'native modules', level, promise: 'resolved with 72' } }
            : { at: 'promise.reject', say: 'We say no, with a code for the program and a text for people. In JS, `await` throws, and `catch` can read `error.code`.', vars: { thread: 'native modules', level, promise: 'rejected, E_BATTERY' } },
        ];
      },
      View: ({ values, isLast }) => (
        <Phone os="android" title="Flashlight" label="Flashlight app" height={165}>
          {!isLast ? <Skeleton rows={1} /> : values.phone === '72' ? <Item title="Battery: 72%" sub="From Kotlin" tone="good" /> : <Item title="Battery unknown" sub="JS caught E_BATTERY" tone="warn" />}
        </Phone>
      ),
      more: {
        title: 'The spec, and what Codegen does with it',
        body: 'The build does this: read `specs/NativeBattery.ts`, write the class `NativeBatterySpec`, then compile your Kotlin class against it. So a missing function or a wrong type stops **the build**, not the user. The command is `./gradlew generateCodegenArtifactsFromSchema`, and every normal build runs it too. In `package.json`, `codegenConfig` says where the specs are.',
        lang: 'ts',
        code: `// specs/NativeBattery.ts
import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  getLevel(): Promise<number>;
}

export default
  TurboModuleRegistry.getEnforcing<Spec>('NativeBattery');`,
      },
      simulated: 'Kotlin can’t run in a browser. We show the lines in the order they run on a phone.',
    }),
    {
      kind: 'guess',
      title: 'What happens on the phone?',
      questions: [
        {
          ask: 'JS says `getEnforcing(\'NativeBattery\')`. Somebody renames the Kotlin side to `const val NAME = "Battery"`. What happens?',
          right: 1,
          options: [
            ['Nothing, the file name still matches', 'React Native never looks at file names on the phone. Only the name in the code counts.'],
            ['An error: `NativeBattery` could not be found', '`getEnforcing` means: I must have it. The message also asks you to check the registered name.'],
            ['`getLevel()` gives `undefined`', 'It doesn’t get that far. There is no module to call.'],
          ],
        },
        {
          ask: 'You add `isCharging(): Promise<boolean>` to the TypeScript spec and press reload in Metro. Your JS calls it. Does it work?',
          right: 2,
          options: [
            ['Yes, reload sends the new spec to the phone', 'Reload sends only JS. The Kotlin class on the phone is still the old one.'],
            ['Yes, Codegen writes the Kotlin function for you', 'It writes only the connection. What the function does is your job.'],
            ['No. You need the Kotlin function, and a new build', 'Codegen runs during the build. It will even stop the build until Kotlin has `isCharging`.'],
          ],
        },
        {
          ask: 'A module function changes a view: `label.text = "Done"`. It crashes. Why?',
          right: 0,
          options: [
            ['Module functions with a promise don’t run on the main thread', 'Only the main thread may touch views. Send that part there, with `UiThreadUtil.runOnUiThread { }`.'],
            ['Kotlin can’t change text in a React Native app', 'It can. It must be on the right thread.'],
            ['The promise wasn’t resolved first', 'The order doesn’t matter to the view. The thread does.'],
          ],
        },
        {
          ask: 'A spec has `getModel(): string`, without a promise. JS calls it inside a list, for each of 500 rows. What is the danger?',
          right: 1,
          options: [
            ['The rows get the wrong text', 'The value is right. The question is what it costs.'],
            ['JS stands still during each call, so the list can feel slow', 'Without a promise, the function runs on the JS thread, and JS waits for it. Call it once and keep the value.'],
            ['Codegen refuses functions without a promise', 'They are allowed. They are good for small, quick answers.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A camping app has a module that turns the lamp on: `NativeTorchModule`. React Native doesn’t know about it yet. A **package** offers the module, and `MainApplication.kt` **adds** the package.',
      file: 'TorchPackage.kt and MainApplication.kt',
      lang: 'kotlin',
      code: `
class TorchPackage : [[base]]() {
  override fun getModule(
    name: String, context: ReactApplicationContext
  ): NativeModule? =
    if (name == NativeTorchModule.[[name]])
      NativeTorchModule(context)
    else null

  // also needed: getReactModuleInfoProvider()
}

// MainApplication.kt
PackageList(this).packages.apply {
  [[add]](TorchPackage())
}`,
      gaps: {
        base: {
          answer: 'BaseReactPackage',
          hint: 'React Native’s basic class for packages: **Base**, **React**, **Package**, in one word.',
          say: (v) => (v === 'ReactPackage' ? 'That is the older, more general one. The one for Turbo Modules has `Base` in front.' : v === 'TurboReactPackage' ? 'That was its old name. Now it starts with `Base`.' : undefined),
        },
        name: {
          answer: 'NAME',
          hint: 'The constant in the module that holds the name for JS. In step 2 it was in the `companion object`.',
          say: (v) => (v === 'name' || v === 'Name' ? 'Constants are written in capital letters.' : v === 'getName()' ? 'That needs a finished module. Here there is none yet, so use the constant.' : undefined),
        },
        add: {
          answer: 'add',
          hint: 'It is a list. How do you put one more thing into a list?',
          say: (v) => (v === 'push' ? 'That is JavaScript. In Kotlin it is another short word.' : undefined),
        },
      },
      wrong: { base: 'ReactPackage', name: 'name', add: 'push' },
      View: ({ right, passed }) => (
        <Panel title="JS asks for NativeTorch" right={<Badge tone={passed ? 'good' : 'bad'}>{passed ? 'Found' : 'Not found'}</Badge>}>
          <Item title="1. The app’s list" sub={right.add ? 'TorchPackage is in it' : 'TorchPackage is missing'} tone={right.add ? 'good' : 'bad'} />
          <Item title="2. The package" sub={right.base ? 'React Native can ask it' : 'Not a real package yet'} tone={right.base ? 'good' : 'bad'} />
          <Item title="3. The name" sub={right.name ? 'NativeTorch, the same as in JS' : 'Compared with what?'} tone={right.name ? 'good' : 'bad'} />
        </Panel>
      ),
      passed: 'Right. The app’s list has the package, the package has the module, the module has the name. Libraries from npm do this too, and autolinking adds them.',
      simulated: 'We compare your words with the right ones. The part with `getReactModuleInfoProvider` is left out to keep it short.',
    },
    {
      kind: 'text',
      title: 'Now write it yourself',
      task: 'A walking app counts steps. The spec is `getToday(): Promise<number>`, and Codegen made `NativeStepsSpec`. Finish the class: build on `NativeStepsSpec(context)`, give the name `"NativeSteps"`, and write `getToday`. `counter.today()` gives a whole number, or `null` when the phone has no step sensor. Resolve with the steps **as a Double**. For `null`, reject with the code `"E_STEPS"` and a message.',
      file: 'NativeStepsModule.kt',
      lang: 'kotlin',
      starter: `class NativeStepsModule(context: ReactApplicationContext) {

  private val counter = StepCounter(context)

  // 1. the name for JS

  // 2. the function getToday

}
`,
      answer: `class NativeStepsModule(context: ReactApplicationContext) :
  NativeStepsSpec(context) {

  private val counter = StepCounter(context)

  override fun getName() = "NativeSteps"

  override fun getToday(promise: Promise) {
    val steps = counter.today()
    if (steps == null) {
      promise.reject("E_STEPS", "No step sensor")
    } else {
      promise.resolve(steps.toDouble())
    }
  }
}
`,
      alts: [
        `class NativeStepsModule(context: ReactApplicationContext) : NativeStepsSpec(context) {
  private val counter = StepCounter(context)
  override fun getName(): String { return NAME }
  override fun getToday(promise: Promise) {
    val steps = counter.today()
      ?: return promise.reject("E_STEPS", "This phone can't count steps")
    promise.resolve(steps.toDouble())
  }
  companion object { const val NAME = "NativeSteps" }
}`,
        `class NativeStepsModule(ctx: ReactApplicationContext) : NativeStepsSpec(ctx) {
  private val counter = StepCounter(ctx)
  override fun getName(): String = "NativeSteps"
  override fun getToday(p: Promise) {
    val steps: Int? = counter.today()
    if (steps != null) {
      p.resolve(steps * 1.0)
      return
    }
    p.reject("E_STEPS", "no sensor")
  }
}`,
        `class NativeStepsModule(context: ReactApplicationContext) : NativeStepsSpec(context) {
  private val counter = StepCounter(context)
  override fun getName(): String {
    return NativeStepsModule.NAME
  }
  override fun getToday(promise: Promise) {
    when (val steps = counter.today()) {
      null -> promise.reject(NO_SENSOR, "No step sensor")
      else -> promise.resolve(steps.toDouble())
    }
  }
  companion object {
    const val NAME = "NativeSteps"
    private const val NO_SENSOR = "E_STEPS"
  }
}`,
        `class NativeStepsModule(context: ReactApplicationContext) : NativeStepsSpec(context) {
  private val counter = StepCounter(context)
  override fun getName() = "NativeSteps"
  override fun getToday(promise: Promise) {
    val steps = counter.today()
    if (steps != null) { promise.resolve(steps.toDouble()) }
    if (steps == null) { promise.reject("E_STEPS", "No step sensor") }
  }
}`,
      ],
      wrong: [
        `class NativeStepsModule(context: ReactApplicationContext) : NativeStepsSpec(context) {
  private val counter = StepCounter(context)
  override fun getName() = "NativeSteps"
  override fun getToday(promise: Promise) {
    val steps = counter.today() ?: return
    promise.resolve(steps.toDouble())
  }
}`,
        `class NativeStepsModule(context: ReactApplicationContext) : NativeStepsSpec(context) {
  private val counter = StepCounter(context)
  override fun getName() = "NativeSteps"
  override fun getToday(promise: Promise) {
    val steps = counter.today()
    if (steps == null) {
      promise.reject("E_STEPS", "No step sensor")
    }
    promise.resolve(steps!!.toDouble())
  }
}`,
        `class NativeStepsModule(context: ReactApplicationContext) {
  private val counter = StepCounter(context)
  fun getName() = "Steps"
  fun getToday(): Double {
    return counter.today()!!.toDouble()
  }
}`,
      ],
      hints: [
        'The first line needs the class it builds on. After the closing `)` write `: NativeStepsSpec(context)`, then the `{`.',
        'The name is one line: `override fun getName() = "NativeSteps"`.',
        'The function gets the promise: `override fun getToday(promise: Promise) { ... }`. Inside, start with `val steps = counter.today()`.',
        'Two endings: `if (steps == null) { promise.reject("E_STEPS", "No step sensor") } else { promise.resolve(steps.toDouble()) }`.',
      ],
      checks: [
        { name: 'The brackets match', test: (text) => balanced(clean(text)) || 'Not complete yet. A `{` or `(` has no partner.' },
        {
          name: SPEC,
          test: (text) => {
            const code = clean(text);
            if (!/class\s+NativeStepsModule\s*\([^)]*\)\s*:\s*NativeStepsSpec\s*\(\s*\w+\s*\)/.test(code)) return 'The class must build on the generated one. After `)` write `: NativeStepsSpec(context)`.';
            if (!/fun\s+getToday\s*\(/.test(code)) return 'The spec promises a function `getToday`. Kotlin doesn’t have it yet.';
            if (!/fun\s+getToday\s*\(\s*\w+\s*:\s*Promise\s*\)/.test(code)) return '`getToday` must take the promise: `getToday(promise: Promise)`.';
            return /override\s+fun\s+getToday/.test(code) || 'Write `override` before `fun getToday`. It comes from the spec.';
          },
        },
        {
          name: NAME,
          test: (text) => {
            // Without a NAME of its own, the class uses the one Codegen put into NativeStepsSpec. That works too.
            const found = /override\s+fun\s+getName\s*\(\s*\)\s*(?::\s*String\s*)?(?:=|\{\s*return\b)\s*(?:"([^"]*)"|(?:NativeStepsSpec\s*\.\s*)?NAME\b)/.exec(inlined(text));
            const name = found && (found[1] ?? 'NativeSteps');
            if (name === null) return 'Tell React Native the name: `override fun getName() = "NativeSteps"`.';
            return name === 'NativeSteps' || `Kotlin says \`${name}\`, but JS asks for \`NativeSteps\`. They must be the same.`;
          },
        },
        {
          name: YES,
          test: (text) => {
            const code = body(text);
            if (code === null) return 'Write the function `getToday` first.';
            const value = /\.\s*resolve\s*\(([\s\S]*?)\)\s*(?:\n|\}|;|$)/.exec(code)?.[1];
            if (value === undefined) return /return\s+(counter|steps)/.test(code) ? 'A plain `return` doesn’t reach JS here. Answer with `promise.resolve(...)`.' : 'Send the steps to JS with `promise.resolve(...)`.';
            return /toDouble\s*\(|\*\s*1\.0|1\.0\s*\*/.test(value) || /toDouble\s*\(/.test(code) || 'JS numbers are `Double` in Kotlin. Use `steps.toDouble()`.';
          },
        },
        {
          name: NO,
          test: (text) => {
            const code = body(text);
            if (code === null) return 'Write the function `getToday` first.';
            const no = code.search(/\.\s*reject\s*\(/);
            if (no < 0) return 'On a phone without a sensor, nobody answers, and JS waits forever. Add `promise.reject("E_STEPS", "...")`.';
            if (!/\.\s*reject\s*\(\s*(code\s*=\s*)?"E_STEPS"\s*,/.test(code)) return 'Reject with the code first, then a message: `promise.reject("E_STEPS", "No step sensor")`.';
            const yes = code.search(/\.\s*resolve\s*\(/);
            if (yes < 0) return true;
            const between = code.slice(Math.min(no, yes), Math.max(no, yes));
            const before = code.slice(0, no);
            if (/!=\s*null\s*\)\s*\{?\s*\w+\s*\.\s*reject/.test(code)) return 'Turn it around. You reject when there **is** a number.';
            if (!/\bnull\b|\?:|\?\.|\bcatch\b/.test(code)) return 'Check for `null` before you choose between the two answers.';
            return /\breturn\b|\belse\b|\bcatch\b|\bif\s*\(|->|\?:/.test(between) || /return\s+\w+\s*$/.test(before) || 'After the reject, the code goes on to `resolve`. Add `else`, or `return` after the first answer. A promise gets one answer.';
          },
        },
      ],
      View: ({ passed }) => (
        <div className="grid gap-3">
          <Phone os="android" title="My walk" label="Walking app" height={220}>
            <Item
              title="Phone with a sensor"
              sub={passed.includes(SPEC) && passed.includes(NAME) ? (passed.includes(YES) ? '6,412 steps today' : 'Loading…') : 'Module not found'}
              tone={passed.includes(SPEC) && passed.includes(NAME) ? (passed.includes(YES) ? 'good' : 'warn') : 'bad'}
            />
            <Item
              title="Phone without one"
              sub={passed.includes(SPEC) && passed.includes(NAME) ? (passed.includes(NO) ? 'Can’t count steps here' : 'Loading, forever') : 'Module not found'}
              tone={passed.includes(SPEC) && passed.includes(NAME) && passed.includes(NO) ? 'good' : 'bad'}
            />
          </Phone>
        </div>
      ),
      passed: 'Good. Two kinds of phones, two clear answers, and nobody looks at a spinner forever.',
      simulated: 'We read your Kotlin and look for the right parts. We don’t compile it. `StepCounter` is a made-up helper class.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Shorter code in the running module',
        body: 'Same behavior, fewer lines. I used Kotlin’s `?:` instead of a long `if`, and gave the distance a clear name. Tested: my last run shows **5.2 km**.',
      },
      file: 'NativeRunsModule.kt',
      lang: 'kotlin',
      diff: `
  override fun getLastRun(promise: Promise) {
-   val run = store.lastRun()
-   if (run == null) {
-     promise.reject("E_NO_RUN", "No run saved yet")
-     return
-   }
-   promise.resolve(run.meters / 1000.0)
+   val run = store.lastRun() ?: return
+   val km = run.meters / 1000.0
+   promise.resolve(km)
  }`,
      bug: {
        line: '?: return',
        why: '`?: return` means: if there is no run, leave now. The function ends **without an answer**. The promise never settles, so JS waits forever.',
        miss: 'That line is fine. Follow a user who has **no run yet**. Where does the code go?',
        missAt: {
          'promise.resolve(km)': 'This answer is right, for people who have a run. What about the others?',
          'val km =': 'The dot in `1000.0` makes it a Double. That is what JS wants.',
          'promise.reject(': 'This is an old line. It was the answer for people without a run. Who gives that answer now?',
        },
      },
      questions: [
        {
          ask: 'Who sees the problem?',
          right: 1,
          options: [
            ['Everybody with a saved run', 'For them, the promise is resolved. The agent tested exactly this.'],
            ['New users, on the first day. The screen loads and never stops', 'They have no run yet. It is the worst moment for a broken screen.'],
            ['Nobody, JS gets `undefined`', 'JS gets nothing at all, not even `undefined`. The line after `await` never runs.'],
          ],
        },
        {
          ask: 'What do you find in the log?',
          right: 0,
          options: [
            ['Nothing', 'No crash, no exception, no warning. That is why you must see it in the review.'],
            ['`E_NO_RUN`', 'That code was in the lines that were removed.'],
            ['A `NullPointerException`', 'The `?: return` avoids it. The code leaves quietly instead.'],
          ],
        },
        {
          ask: 'What is the smallest fix that keeps the short style?',
          right: 2,
          options: [
            ['Remove `?: return`', 'Then `run` can be `null`, and Kotlin doesn’t compile `run.meters`.'],
            ['Add a timeout in JS', 'That hides it, and every new user waits for the timeout.'],
            ['`?: return promise.reject("E_NO_RUN", "No run saved yet")`', 'It leaves early **and** answers. Every way out of the function settles the promise.'],
          ],
        },
      ],
      takeaway: 'in a function with a promise, follow **every way out**. Each one needs a `resolve` or a `reject`.',
    },
  ],
  recap: {
    points: [
      'The way of a call: JS, the spec, the Kotlin function, the promise, back to JS.',
      'The spec is the contract. Codegen turns it into a class that your Kotlin builds on, and the build fails if you don’t follow it.',
      'The name in Kotlin and the name in JS must be the same, and the package must be in the app’s list.',
      'Every way out of the function settles the promise, one time.',
      'New native code needs a new build. A reload only brings new JS.',
    ],
    explain: {
      ask: 'A teammate asks: “The screen only shows a spinner. There is no error anywhere. What could it be?”',
      answer: 'Maybe JS is waiting for a promise that nobody answers. I’d look at the native function it calls, and follow every way out of it. If one of them leaves without resolve or reject, JS waits forever, and nothing is logged. A `return` or an empty `catch` is a typical place for that.',
    },
    sources: [
      { title: 'React Native docs: Turbo Native Modules', url: 'https://reactnative.dev/docs/turbo-native-modules-introduction' },
      { title: 'React Native docs: Turbo Native Modules, Android', url: 'https://reactnative.dev/docs/turbo-native-modules-android' },
      { title: 'React Native docs: What is Codegen?', url: 'https://reactnative.dev/docs/the-new-architecture/what-is-codegen' },
      { title: 'React Native docs: Types for Codegen', url: 'https://reactnative.dev/docs/appendix' },
      { title: 'Android docs: BatteryManager', url: 'https://developer.android.com/reference/android/os/BatteryManager' },
    ],
    versions: 'Checked with React Native 0.89. Older code has `@ReactMethod` and `ReactContextBaseJavaModule`, without a spec. That is the old kind of module. The ideas about names and promises are the same.',
  },
};
