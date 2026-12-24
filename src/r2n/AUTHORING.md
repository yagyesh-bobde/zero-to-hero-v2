# Writing lessons for React to Native

There are two kinds of page: **lessons** (most of this file) and **the map** of what phones can do (the last section).

One lesson is one file: `lessons/<part>/<id>.tsx`, exporting `lesson: Lesson`. Titles and order live in `curriculum.ts`.
Read these two before you write anything, and match their quality:

- `lessons/react/state-snapshot.tsx` (code that really runs)
- `lessons/android/activity-lifecycle.tsx` (a model, plus checked text)

Then read `types.ts`, `kit/index.tsx`, `kit/text.ts` and `engine/driver.ts`. They are short, and they are the API.

## Who it is for

Someone who knows basic JS and basic React, ships React Native code with AI agents, and wants to explain, debug and review it.
They do **not** know TypeScript, Kotlin, Swift, Gradle or Xcode.

- Write as if you teach a 12 year old. Short sentences. Common words. One idea per sentence.
- Explain every new term the first time it appears in a lesson, right there, in half a sentence.
- Say what a **person using the app** sees, not only what the code does.
- No jokes at the reader's cost, no "simply", "just", "obviously". No hype. No long dashes (the tests reject them).
- Use curly quotes and apostrophes in text (“ ” ’). Rich text allows only `code` and **bold**.
- Made-up examples only (podcasts, recipes, parking, a library, a gym...). Vary them inside a lesson and between lessons.
  Never name a real company's product as an example app, and never use anything from an employer.

## The teaching flow (always six steps, plus an automatic recap)

The answer is shown and explained **before** any practice.

1. **watch**: the reader presses something and sees behaviour, usually broken next to fixed. It must show the *problem*, not a slogan.
   Interactive and specific to this topic. Call `done()` when they have seen the point, after 2 to 12 presses. Never on mount.
   A pile of cards that reveal text is not good enough: something must *behave*.
2. **code**: the working answer, 8 to 22 lines, stepped line by line with `codeStep`. At least one control changes the path or the values.
   `frames(values)` must be true to what the real runtime does, in the real order. `say` explains why, not just what.
   Add `vars` and/or a `View` when it helps to see the result.
3. **guess**: 3 or 4 questions. Predict a result, not recall a definition. Wrong options are mistakes real people make, and each
   `why` explains that exact mistake. Move the right answer around.
4. **fill**: 2 to 4 gaps, on the parts that carry the idea. A different example than step 2.
   JS and React: give `run` with real checks. Anything else: give a `View` that changes while typing, when a picture makes sense.
   `say` answers likely wrong values. `alts` lists other right spellings.
5. **write**: from memory, 5 to 25 lines. JS and React and React Native: `kind: 'write'`, real behaviour checks, live preview.
   Kotlin, Swift, XML, plist, Gradle: `kind: 'text'`. Commands or several one-liners: `kind: 'lines'`.
   The task must be possible using what steps 1 to 4 taught, and it must say every name, label and text the checks look for.
6. **review**: a small, believable PR from an agent, with a real bug that this lesson teaches you to see. The PR text sounds confident.
   The reader taps the guilty line, then answers 2 or 3 questions: who gets hurt, and the smallest fix.
   `missAt` answers the tempting wrong lines.

Recap: 3 to 5 points, one “explain it to a teammate” question with a good spoken answer, words, and official sources.

## Checks must be fair

- Test what the code **does**. Never look for exact source text in a `write` step. Any correct solution must pass.
  Prove it: `alts` needs at least one answer written in a clearly different style. `wrong` needs the typical mistakes.
- Every failed check says what happened and what was expected, in plain words, using the value it got.
- The task names what the checks rely on. If a check clicks “Save”, the task says the button is called **Save**.
- For `text` steps: parse with `parseXml`, `plistValue`, `blockOf`, `noComments`, `squash`. Accept any order, spacing and quotes that really work.
  Give a specific message for each common mistake.
- Checks run on a **fake clock**: `setTimeout`, `setInterval`, `Date` and `requestAnimationFrame` only move with `t.advance(ms)`.
- Put a controllable fake server in `support`, for example:

```js
const api = { calls: [], get(id) { return new Promise((resolve, reject) => { api.calls.push({ id, resolve, reject }); }); } };
```
  Then drive it: `await t.eval("api.calls[0].resolve({ name: 'Ada' })")`. For the live preview it also needs to answer by itself:
  in `preview`, wrap it or define `Preview` that makes it work with real timers. `preview` code also runs during the
  checks, so swap a fake inside `Preview`, never at the top level.
- `support` runs first and its names are visible to the learner's code. Say so in the task (“`api.get(id)` is given to you”).
- Renders: `t.render('default', props)` uses the default export. `spy('name')` makes a function prop you can read with `t.calls('name')`.
- `t.render` drops nothing between calls: calling it again re-renders with new props. That is how you test a prop change.

## React Native exercises

`run: { env: 'rn', ... }` runs real React Native code through react-native-web, inside a phone. `import { View, Text } from 'react-native'` works, and so do
`react-native-safe-area-context`, `@react-native-async-storage/async-storage` and `@react-native-community/netinfo` (small stand-ins).
Need another module (navigation, a native module)? In `support`: `defineModule('@react-navigation/native', { useNavigation: () => nav })`.

Drive the phone from checks with `t.eval(...)`, or from `preview` code, through the global `phone`:
`phone.setAppState('background')`, `phone.back()` (true if handled), `phone.openUrl(url)`, `phone.setInitialUrl(url)`, `phone.setOnline(false)`, `phone.setOS('android')`,
`phone.setInsets({ top: 60 })`, `phone.showKeyboard(300)`, `phone.hideKeyboard()`, `phone.setPermission('denied')`, `phone.storage.get(key)`, `phone.listenerCount()`,
`phone.opened()`, `phone.alerts()`, `phone.tapAlert('OK')`. All of these reset before every check.
Give a `Pressable` or `TextInput` an `accessibilityLabel`, or visible text, so checks (and people) can find it.
The phone preview is 440px tall. In `Preview`, leave room at the top (about 47px) or use the safe area hook.

What a browser cannot show (real native lists, threads, gestures, performance numbers) must be a `watch` or `View` model with a `simulated` note.

## Being honest

- Every Android and iOS step that models something needs `simulated`: one or two plain sentences on what is not real here.
- React Native `watch` models that fake threads, frames or a device also need `simulated`.
- Numbers you made up (milliseconds, megabytes) are “example numbers”. Say so.

## Facts

Check every platform fact against **current official docs** before you write it. Don't trust memory: a lot changed. Put the pages you used in `recap.sources`
(react.dev, reactnative.dev, developer.android.com, developer.apple.com, kotlinlang.org, docs.swift.org, or a library's own docs) and open each URL to make sure it loads.
If versions differ, say which one you teach in `recap.versions`.

What this course teaches (December 2026):

- **React 19.3**. React Compiler 1.0 is stable. `<Context>` works as a provider. `use`, `<Activity>`, `useEffectEvent` are stable.
- **React Native 0.89** (December 9, 2026). New Architecture only since 0.82: `newArchEnabled=false` does nothing. Hermes V1 is the default engine since 0.84.
  The Shared Animation Backend is on by default in 0.89, so `Animated` with `useNativeDriver: true` can also animate layout props (width, height, margin...).
  `useAppState()` is new in 0.89. `StyleSheet.absoluteFillObject` is gone. `SafeAreaView` from `react-native` is deprecated: use `react-native-safe-area-context`.
  The debugger is React Native DevTools (press `j`). Android is edge-to-edge.
- **iOS in React Native 0.89**: new apps use **Swift Package Manager** by default. CocoaPods still works and most existing apps use it.
  New apps start from `SceneDelegate.swift`, because apps built with the **iOS 27 SDK (Xcode 27)** must use the UIScene lifecycle or they don't launch.
  App Store uploads need Xcode 26 / iOS 26 SDK or later (since April 28, 2026).
- **Android**: the template has `minSdk 24`, `compileSdk 37`, `targetSdk 37` (Android 17), Kotlin 2.3, Android Gradle Plugin 9.
  Google Play: new apps and updates must target API 36 or higher since August 31, 2026.

## Pictures

Use the kit (`Phone`, `Sides`, `Panel`, `Log`, `Flow`, `StateMap`, `Lanes`, `FileTree`, `Stats`, `DataTable`, `usePlayer`, `useTimeouts`...). Tailwind classes are fine for small things.
Colours only through tokens: `bg-card`, `bg-muted`, `text-soft`, `border`, and the tones `good`, `bad`, `warn`, `info` (`bg-good-bg text-good border-good-line`). Never raw colours, so dark mode works.

- Must work at 390px wide and at 1440px. Nothing may stick out. Text is never under 12px.
- One main action at a time. Say what to press in `intro`. A phone's content must fit its height.
- Keep it short enough that, on a phone, the button and the thing it changes are close together.
- Clean up timers (`useTimeouts` does it). No layout jumps when text changes.
- Code lines at most 60 characters where you can, 84 at the very most. Long lines hide on a phone.
- No `any`. No `eslint-disable`. Components you define in a lesson file stay in that file.

## Before you call a lesson done

```sh
npx tsc -b                                                          # no errors in your files
R2N=react/render npx vitest run tests/r2n/lessons-react.test.ts     # your lesson
node scripts/r2n-play.mjs --only react/render --shots /tmp/x/phone --workers 2                  # plays every step
node scripts/r2n-play.mjs --only react/render --size laptop --shots /tmp/x/laptop --workers 2
```

The player needs the dev server (`npx vite --port 5199 --strictPort`). It must end with “0 problems”.
Then **look at the pictures**, every step at both sizes. Is there one clear thing to look at? Is anything cramped, cut off, empty or ugly? Would a 12 year old know what to press?

## Notes from writing the lessons

- The player (`scripts/r2n-play.mjs`) solves `watch` by pressing the least-used button. Give each path its own button. A design with
  "pick an option, then press Run" can trap it.
- While checking, focus is pretended: `focus()` fires the events and `t.focused()` follows, but the cursor stays in the editor.
- `t.type`, `t.enter` and `t.value` accept the label of a field. `t.text()` also sees modals.
- Two buttons on one screen need different names. Use `aria-label`.
- `Note` text and the names in `words` may use `code` marks and bold.

## The part “What phones can do” (`lessons/possible/`)

These lessons follow all the rules above. A few things are special:

- The aim is **knowing it exists and what it costs**, then how it works. Step 1 shows the real thing working, in a drawn phone.
- Most of the native code is written by an agent. Teach the reader to read it and to ask for the right thing, not to learn all of Kotlin or Swift.
- Say early what works on Android, what works on iOS, from which version, and where they differ.
- Say when it is a **bad idea**, or annoys people.
- Every lesson here except `finding-new` needs at least one thing on the map with `lesson: 'possible/<id>'`.
- To link an older lesson to a new one, add it in `related.ts`. Don't change the older lesson.

## The map (`#/map`)

One page with everything a phone lets a React Native app do. The data is in `map/ideas/<area>.tsx`: one `Idea` per thing. Read `map/types.ts`
(every field is explained there), `map/areas.ts` and `map/pic.tsx` (the drawing kit) first.

**What goes in.** Things a person can see or feel, that a developer could ask an agent for. One thing per entry: if two things have different
versions, limits or work, they are two entries. Leave out dead things. Leave out what every React developer already knows (a list, a text field).

The area **Parts most apps use** (`patterns`) is the one exception to “what every developer knows”: it holds the screens and parts you see in
the big apps every day (bottom tabs, a row you swipe, stories, a paywall, a map with a sheet). They go in when building them well on a phone is
different from the web: gestures, the keyboard, native parts, store rules. Its entries live in `ideas/patterns/moving.tsx` (things that move:
tabs, sheets, swipes) and `ideas/patterns/screens.tsx` (whole screens).

**Add a thing in four steps.** (1) Copy an entry in the right `ideas/<area>.tsx` file and give it a new `id`. (2) Fill the words below, with
`apps` and, when there are real versions, `variants`. (3) Draw the picture. (4) Run the checks at the end of this section.
**Add an area in two steps.** A row in `map/areas.ts` (id, name, about, a `lucide-react` icon) and a file `ideas/<id>.tsx` that exports `ideas`.
The file name is the area id: `map/index.ts` finds it by itself.

**The words.** The same simple words as in lessons. Limits: `name` 44 characters, `what` and `use` 150, `gap` 180, `how` and `trap` 260, `makers` and `unsure` 240.

- `name`: what a person sees, not the API name (“Answer from the notification”, not “RemoteInput”). API names go in `words`, so search finds them.
- `use`: a made-up app, with a detail that makes you think “oh, nice”. Every entry a different app.
- `since`: the lowest version where it works, exactly as the docs say. Write `Any version` when every phone React Native 0.89 runs on has it
  (Android 7 and up, and check the template for iOS). Put “better from Android 16” in `note`.
- `on`: the real device when it isn't a phone (“Mac”, “Apple Watch”).
- `effort`: the work for a typical React Native app today. `library` only if a **maintained** library really does it on that platform:
  look at its last release and whether it supports the New Architecture. Otherwise it is `native` or `target`.
- `how`: name the library or the files. If you name a library, you checked it this month: `npm view <name> time` (the date of its last real version, not `time.modified`).
  Notes that fit many entries (Expo versions, CocoaPods) are added by `fits()` in `map/Details.tsx`.
- `trap`: the thing that will bite. Limits, permissions, store rules, battery, or that people hate it.
- `makers`: only what a source says. One phone doing something odd is not a rule.
- `unsure`: be honest. If the docs don't say it, or two pages disagree, write what you could not confirm. It is shown to the reader.
- `docs`: the official page first. Open every link.
- `hidden: true`: only when most React Native developers don't know it exists. About a third of an area at most.
- `apps`: one to four kinds from `appKinds` in `map/areas.ts`, where you really see this in popular apps today. Not “every app”. Pick the
  kinds a reader would think of first: a bottom sheet with a map is `rides` and `food`; a Live Activity is `food`, `rides`, `travel`.
- `variants`: two to five common versions a reader picks between: sizes, styles, places, or behaviours (“Small square”, “Inbox style”,
  “Swipe from both sides”). Only real ones from the docs or that big apps ship. Set `only: 'android'` or `'ios'` when one platform has it.
  `name` 40 characters, `about` 140: what is different and when to pick it. Leave `variants` out when there is only one way.
- `seenIn`: one to five popular real apps that ship it today, by their plain name (“Uber”, “Duolingo”). Only apps you saw do it, in a
  source or in the app itself. Text only: no logos or screenshots of them. Every new thing needs it.
- `refs`: one to four pages where the idea comes from or is shown well: Apple Design Awards, Google Play “Best of”, Material Design or
  Apple design pages that aren't API docs, design blogs, talks, case studies, galleries. Open every link. Not the same links as `docs`,
  and no tracking bits like `utm_`. Every new thing needs it.
- `id` is saved in people's browsers. Never change one that is live.

**The picture is the main point.** Someone who reads nothing must still get it.

- `draw(beat)` returns SVG for a 280 by 180 picture. Beat 0 is before, then something happens, and the end is clear. 3 to 5 beats is normal.
- Show what the **person** sees: the finger (`Tap`), then what the phone does. Not boxes and arrows about code.
- Wrap what moves in `Move` and keep the same elements in every beat, so they glide and don't jump. Hide with `show`, don't remove.
- `still` is the beat that explains it best. It is what people see on the page before it plays.
- Use `<Phone view="top">` (big, upper 105 units) for most things, `bottom` for things at the bottom, `whole` for two phones or whole screens.
  Inside a phone you draw in screen units (120 wide, 250 high). Use both halves of the picture: a second phone or a `Tag` can stand beside it.
- Few words, big shapes. Real words at size 6.5 or more inside a `top` or `bottom` phone, 10 or more inside a `whole` phone, 8.5 or more outside. The rest is grey `Lines`.
- Colours only through `C`. Text on a strong colour is `C.on`. On a dark wallpaper it is `C.onNight`.
- Neighbours on the page should not all look the same: change the phone, the colour, the side, the moment.
- No logos of real companies. Draw a plain shape.

**Check it.**

```sh
npx tsc -b
AREA=sensors npx vitest run tests/r2n/map.test.tsx
node scripts/r2n-map.mjs --area sensors --shots /tmp/x/phone                     # phone, dark
node scripts/r2n-map.mjs --area sensors --shots /tmp/x/laptop --size laptop      # laptop, light
```

Then **look** at `pics-1.png` (every beat of every picture in one sheet, the `still` one has a blue frame), `map.png`, and a few `open-<id>.png`.
Cover the title with your hand: can you still tell what it is? Does anything overlap by accident, touch an edge, or leave the screen?
