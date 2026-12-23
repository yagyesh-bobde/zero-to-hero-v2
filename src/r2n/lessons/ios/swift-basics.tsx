import { useState } from 'react';
import { Badge, Choice, CodeLines, Item, Panel, Phone, Rich, Side, Sides, cn } from '../../kit';
import { balanced, blockOf, noComments } from '../../kit/text';
import { choice, codeStep, toggle, type Lesson, type WatchProps } from '../../types';

const WAYS = ['name!', 'name ?? "friend"', 'if let name', 'name?.count'] as const;
type Way = (typeof WAYS)[number];
const CODE: Record<Way, string> = {
  'name!': 'text = "Hi, " + name!',
  'name ?? "friend"': 'text = "Hi, " + (name ?? "friend")',
  'if let name': 'if let name {\n  text = "Hi, " + name\n} else {\n  text = "Please sign in"\n}',
  'name?.count': 'letters = name?.count',
};
const SAID: Record<Way, { full: string; empty: string | null; why: string }> = {
  'name!': { full: 'Hi, Sam', empty: null, why: '`!` means “I promise it is not empty”. A broken promise closes the app.' },
  'name ?? "friend"': { full: 'Hi, Sam', empty: 'Hi, friend', why: 'Empty box? Then use the spare value.' },
  'if let name': { full: 'Hi, Sam', empty: 'Please sign in', why: 'Look first. Only use it when something is inside.' },
  'name?.count': { full: '3 letters', empty: 'nil letters', why: 'Empty box? Then stop here. The result is empty too.' },
};

function Watch({ done }: WatchProps) {
  const [box, setBox] = useState<'Sam' | 'nil'>('Sam');
  const [way, setWay] = useState<Way>('name!');
  const [crashed, setCrashed] = useState(false);
  const empty = box === 'nil';
  const result = empty ? SAID[way].empty : SAID[way].full;
  const run = (nextBox: typeof box, nextWay: Way) => {
    setBox(nextBox);
    setWay(nextWay);
    if (nextBox !== 'nil') return;
    if (SAID[nextWay].empty === null) setCrashed(true);
    else if (crashed) done();
  };
  return (
    <Sides>
      <Side label="The code">
        <Choice label="What is in the box?" options={['Sam', 'nil']} value={box} onChange={(next) => run(next as typeof box, way)} />
        <div className={cn('flex items-center justify-between gap-3 rounded-xl border-2 border-dashed px-4 py-3', empty ? 'border-strong' : 'border-info-line bg-info-bg')}>
          <code className="font-mono text-sm">var name: String?</code>
          <Badge tone={empty ? 'plain' : 'info'}>{empty ? 'empty' : '"Sam"'}</Badge>
        </div>
        <Choice label="How do you open it?" options={WAYS} value={way} onChange={(next) => run(box, next as Way)} />
        <div className="sm:min-h-[128px]">
          <CodeLines code={CODE[way]} lang="swift" />
        </div>
      </Side>
      <Side label="What a person sees">
        <Phone label="Greeting app" title={result === null ? undefined : 'Welcome'} height={190}>
          {result === null ? <Item className="my-auto [&_.truncate]:whitespace-normal" title="The app closed" sub="Fatal error: Unexpectedly found nil while unwrapping an Optional value" tone="bad" /> : <Item className="my-auto" title={result} tone="good" />}
        </Phone>
        <p className="min-h-[3em] text-center text-[15px] text-soft">
          <Rich>{SAID[way].why}</Rich>
        </p>
      </Side>
    </Sides>
  );
}

/** The same idea in JS, for each line we stop at. */
const JS: Record<string, string> = {
  'let city': "const city = 'Oslo';",
  'var title': "let title = 'Loading';",
  'screen.show(': "screen.show(dune, 'Ada');",
  'func show(': 'function show(book, reader) {\n  // ...\n}',
  'guard let book': 'if (book == null) {\n  title = `No book for ${reader}`;\n  return;\n}',
  'title = "No book': 'if (book == null) {\n  title = `No book for ${reader}`;\n  return;\n}',
  'book.subtitle ??': 'title = book.subtitle ?? book.name;',
  'store.save(book)': 'store.save(book, (saved) => {\n  // runs later\n});',
  'self?.title': "this.title = saved\n  ? 'Saved' : 'Try again';",
};

const code = (text: string) => noComments(text);
const SIGNATURE = /func\s+label\s*\(\s*for\s+(\w+)\s*:\s*String\s*\?\s*,\s*floor(?:\s+(\w+))?\s*:\s*Int\s*\)\s*->\s*String/;
/** Reads a learner's label(for:floor:) and finds out what each path gives back. */
function readLabel(text: string) {
  const source = code(text);
  const sig = SIGNATURE.exec(source);
  const body = blockOf(source, SIGNATURE);
  if (!sig || body === null) return null;
  const [, spot, floor = 'floor'] = sig;
  const open = new RegExp(`\\b(guard|if)\\s+let\\s+(\\w+)(?:\\s*=\\s*(\\w+))?`).exec(body);
  const unwraps = open && (open[3] ?? open[2]) === spot ? { kind: open[1], name: open[2] } : null;
  const inside = unwraps ? blockOf(body, unwraps.kind === 'guard' ? /guard\s+let[^{]*else\s*/ : /if\s+let[^{]*/) : null;
  const outside = inside === null ? body : body.replace(inside, '');
  const empty = unwraps?.kind === 'if' ? outside : inside;
  const full = unwraps?.kind === 'if' ? inside : outside;
  // Swift 5.9: when one if/else is the whole body, its two texts are the answer, without `return`.
  const bare = unwraps?.kind === 'if' && !/\breturn\b/.test(body) && /^\s*if\b[\s\S]*\}\s*else\s*\{[\s\S]*\}\s*$/.test(body);
  return { body, floor, unwraps, bare, empty: empty ?? '', full: full ?? '' };
}

export const lesson: Lesson = {
  id: 'swift-basics',
  goal: 'read the Swift in your `ios` folder, and spot the line that can crash.',
  words: [
    ['Swift', 'Apple’s language for iPhone apps. It is checked by the compiler before it runs.'],
    ['nil', 'Swift’s word for “nothing here”. Like `null` in JS.'],
    ['Optional', 'A value that may be `nil`. You see it by the `?` after the type, as in `String?`.'],
    ['Closure', 'A function without a name that you pass to someone else. Like an arrow function.'],
    ['self', 'The object this code belongs to. Like `this` in JS.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'A box that may be empty',
      intro: 'In Swift, `String?` is a **box**: there is a text inside, or it is empty (`nil`). You must open the box first. Now empty it: press **nil**. Then try the other ways to open it.',
      View: Watch,
      takeaway: 'Three ways handle an empty box. Only `!` doesn’t: it **closes the app**. That one sign is the first thing to look for in Swift code.',
      simulated: 'This is a model. We know the result of each line. No Swift runs here.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A library app shows a book and saves it. This one class has nearly everything you need to read Swift. Next to it you see **the same line in JS**.',
      file: 'LibraryScreen.swift',
      lang: 'swift',
      code: `
class LibraryScreen {
  let city: String
  var title = "Loading"

  init(city: String) { self.city = city }

  func show(_ book: Book?, for reader: String) {
    guard let book else {
      title = "No book for \\(reader)"
      return
    }
    title = book.subtitle ?? book.name
    store.save(book) { [weak self] saved in
      self?.title = saved ? "Saved" : "Try again"
    }
  }
}

let screen = LibraryScreen(city: "Oslo")
screen.show(dune, for: "Ada")`,
      controls: {
        book: choice('The book', ['Has a subtitle', 'No subtitle', 'nil']),
        left: toggle('The person leaves before the save is done'),
      },
      frames: ({ book, left }) => {
        const start = [
          { at: 'let city', say: '`let` makes a value that never changes. Careful: that is `const` in JS, not `let`! After the `:` comes the type, here text.' },
          { at: 'var title', say: '`var` makes a value that can change. Swift sees the text and works out the type by itself.', vars: { title: 'Loading' } },
          { at: 'screen.show(', say: 'Now somebody calls the function. The first value has no name, the second one is called `for`. These names are **argument labels**.', vars: { title: 'Loading' } },
          { at: 'func show(', say: 'The `_` means: no label when you call it. `for reader` has two names: callers write `for`, the code inside says `reader`. `Book?` may be `nil`.', vars: { title: 'Loading', reader: 'Ada' } },
        ];
        if (book === 'nil') {
          return [
            ...start,
            { at: 'guard let book', say: '`guard` is a check at the door. Is there a book in the box? No, it is `nil`. So the `else` part runs.', vars: { title: 'Loading', book: 'nil' } },
            { at: 'title = "No book', say: '`\\(reader)` puts a value into a text, like `${}` in JS. Then `return` leaves. The code below never sees an empty box.', vars: { title: 'No book for Ada', book: 'nil' } },
          ];
        }
        const title = book === 'Has a subtitle' ? 'A desert planet' : 'Dune';
        return [
          ...start,
          { at: 'guard let book', say: '`guard` is a check at the door. There is a book, so we pass. From here on `book` is a normal value, no box around it.', vars: { title: 'Loading', book: 'Dune' } },
          { at: 'book.subtitle ??', say: book === 'Has a subtitle' ? 'The book has a subtitle, so we use it. `??` works like in JS.' : 'The subtitle is `nil`, so `??` takes the spare value: the name.', vars: { title, book: 'Dune' } },
          { at: 'store.save(book)', say: 'Save it. The part in `{ }` is a **closure**: it runs later, when the save is done. `saved in` names its input, like `(saved) =>`.', vars: { title, book: 'Dune' } },
          left
            ? { at: 'self?.title', say: 'The person has left, and the screen is gone from memory. `[weak self]` allowed that. So `self` is `nil`, and `?.` skips the line. No crash.', vars: { self: 'nil', book: 'Dune' } }
            : { at: 'self?.title', say: 'The save is done and the screen is still there. `self` is this screen, so its title changes.', vars: { title: 'Saved', self: 'LibraryScreen' } },
        ];
      },
      View: ({ frame }) => (
        <Panel title="The same in JS" className="min-h-[170px]">
          <CodeLines code={JS[[frame.at].flat()[0]] ?? ''} lang="js" />
        </Panel>
      ),
      more: {
        title: 'Why does Swift need “weak self”?',
        body: 'Swift keeps an object in memory as long as someone holds on to it. A closure holds on to everything it uses. So a closure that uses `self` can keep a whole screen alive after it was closed. If the screen also holds on to the closure, neither is ever freed: a **memory leak**. `weak` means “I know it, but I don’t hold on to it”. JS cleans up such circles by itself. Swift doesn’t.',
        lang: 'swift',
        code: `// holds on to the screen
timer.onTick = { self.refresh() }

// doesn't hold on to the screen
timer.onTick = { [weak self] in self?.refresh() }`,
      },
      simulated: 'Swift can’t run in a browser. We show the lines in the order Swift would run them.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'What happens with this code?',
          code: 'let score = 10\nscore = 11',
          lang: 'swift',
          right: 2,
          options: [
            ['`score` becomes 11', 'In JS it would. In Swift, `let` means it never changes.'],
            ['It runs, and `score` stays 10', 'Swift doesn’t ignore the line. It stops you much earlier.'],
            ['It doesn’t build', 'The compiler sees that a `let` is changed and refuses. Write `var` if it must change.'],
          ],
        },
        {
          ask: 'How do you call this function?',
          code: 'func book(_ seat: String, on day: String) { }',
          lang: 'swift',
          right: 0,
          options: [
            ['`book("4A", on: "Monday")`', 'The `_` means no label for the first value. The second is called with `on`.'],
            ['`book("4A", "Monday")`', 'The second value has a label, and you must write it. Swift won’t build without it.'],
            ['`book(seat: "4A", day: "Monday")`', '`seat` and `day` are the names used inside the function. Callers see `_` and `on`.'],
          ],
        },
        {
          ask: 'A guest has no account, so `user` is `nil`. What does the label show?',
          code: 'label.text = user?.name ?? "Guest"',
          lang: 'swift',
          right: 1,
          options: [
            ['Nothing, the app closes', '`?.` is the safe way. It stops quietly at an empty box. Only `!` would close the app.'],
            ['Guest', '`user?.name` gives `nil`, and `??` replaces that with “Guest”.'],
            ['nil', '`user?.name` is `nil`, but the line isn’t finished. `??` still has a spare value.'],
          ],
        },
        {
          ask: 'The server sends a wrong address and `URL(string:)` gives back `nil`. What does a person see?',
          code: 'let url = URL(string: address)!',
          lang: 'swift',
          right: 1,
          options: [
            ['An empty picture', 'That would need code that handles the empty box. `!` doesn’t handle it.'],
            ['The app closes', 'The `!` promised a value, and there was none. Data from outside is never a safe promise.'],
            ['An error message, and the app goes on', 'This is not an error you can catch. The whole app stops.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A music app loads a song. Three things can go wrong: the title must be able to change, the person can leave early, and some songs have **no title**.',
      file: 'PlayerScreen.swift',
      lang: 'swift',
      code: `
class PlayerScreen {
  [[kind]] title = "Loading"

  func load(id: Int) {
    api.fetchSong(id) { [[[weak]] self] song in
      guard let self else { return }
      self.title = song.title [[spare]] "No title"
    }
  }
}`,
      gaps: {
        kind: {
          answer: 'var',
          hint: 'The title changes later. Which word allows that: `let` or `var`?',
          say: (v) => (v === 'let' ? 'In Swift, `let` never changes. It is like `const` in JS.' : v === 'const' ? 'That is JS. Swift has `let` and `var`.' : undefined),
        },
        weak: {
          answer: 'weak',
          hint: 'The closure should know the screen, but not hold on to it. One word.',
          say: (v) => (v === 'strong' ? 'That is what happens anyway. We want the opposite.' : v === 'unowned' ? '`unowned` is a promise that the screen is still there. If it isn’t, the app closes.' : undefined),
        },
        spare: {
          answer: '??',
          hint: 'Two signs that mean “or else use this”. The same as in JS.',
          say: (v) => (v === '||' ? 'In Swift, `||` is only for true and false. For an empty box use two question marks.' : v === '!' || v === '?' ? 'We want: “if it is empty, use the text on the right”.' : undefined),
        },
      },
      wrong: { kind: 'let', weak: 'weak', spare: '||' },
      View: ({ right }) => (
        <Phone title="Player" label="Music app" height={286}>
          <Item title="Song loaded" sub={right.kind ? 'The title changes' : 'Stuck: doesn’t build'} tone={right.kind ? 'good' : 'bad'} />
          <Item title="You leave early" sub={right.weak ? 'The screen is freed' : 'The screen stays in memory'} tone={right.weak ? 'good' : 'bad'} />
          <Item title="Song without a title" sub={right.kind && right.spare ? 'No title' : 'Nothing to show'} tone={right.kind && right.spare ? 'good' : 'bad'} />
        </Phone>
      ),
      passed: 'All three are right. `guard let self` also works for a weak `self`: is the screen still there? If not, leave.',
      simulated: 'We compare your words with the right ones. Swift doesn’t run here.',
    },
    {
      kind: 'text',
      title: 'Now write it yourself',
      task: 'A parking app shows where your car is. Write the inside of `label`. If `spot` is `nil`, return `"Not parked"`. If not, return a text like `"Floor 2, spot B7"`, made from both values. Open the box safely, **without** `!`.',
      file: 'ParkingLabel.swift',
      lang: 'swift',
      starter: `// label(for: "B7", floor: 2)  gives  "Floor 2, spot B7"
// label(for: nil, floor: 2)   gives  "Not parked"

func label(for spot: String?, floor: Int) -> String {

}
`,
      answer: `// label(for: "B7", floor: 2)  gives  "Floor 2, spot B7"
// label(for: nil, floor: 2)   gives  "Not parked"

func label(for spot: String?, floor: Int) -> String {
  guard let spot else {
    return "Not parked"
  }
  return "Floor \\(floor), spot \\(spot)"
}
`,
      alts: [
        `func label(for spot: String?, floor: Int) -> String {
  if let place = spot {
    return "Floor \\(floor), spot \\(place)"
  } else {
    return "Not parked"
  }
}`,
        `func label(for spot: String?, floor: Int) -> String {
  guard let spot = spot else { return "Not parked" }
  return "Floor " + String(floor) + ", spot " + spot
}`,
        `func label(for spot: String?, floor: Int) -> String {
  if let spot { return "Floor \\(floor), spot \\(spot)" }
  return "Not parked"
}`,
        `func label(for spot: String?, floor: Int) -> String {
  if let spot {
    "Floor \\(floor), spot \\(spot)"
  } else {
    "Not parked"
  }
}`,
        `func label(for spot: String?, floor: Int) -> String {
  guard let spot else { return "Not parked" }
  let text = "Floor \\(floor), spot \\(spot)"
  return text
}`,
      ],
      wrong: [
        `func label(for spot: String?, floor: Int) -> String {
  return "Floor \\(floor), spot \\(spot!)"
}`,
        `func label(for spot: String?, floor: Int) -> String {
  if spot == nil { return "Not parked" }
  return "Floor \\(floor), spot \\(spot)"
}`,
        `func label(for spot: String?, floor: Int) -> String {
  guard let spot else {
    return "Not parked"
  }
  return "Floor {floor}, spot {spot}"
}`,
        `func label(for spot: String?, floor: Int) -> String {
  guard let spot else { "Not parked" }
  return "Floor \\(floor), spot \\(spot)"
}`,
      ],
      hints: [
        'Start with the empty box. `guard let spot else { ... }` runs its part when `spot` is `nil`.',
        'Inside the `else` part: `return "Not parked"`.',
        'After the guard, `spot` is a normal text. Put values into a text with `\\(floor)` and `\\(spot)`.',
      ],
      checks: [
        { name: 'The brackets match', test: (text) => balanced(code(text)) || 'Not complete yet. A `{` or `(` has no partner.' },
        {
          name: 'It opens the box safely',
          test: (text) => {
            const got = readLabel(text);
            if (!got) return 'Keep the first line: `func label(for spot: String?, floor: Int) -> String {`.';
            if (/[\w)\]]!(?!=)/.test(got.body.replace(/"(?:[^"\\]|\\\([^)]*\)|\\.)*"/g, (s) => (/\w!\s*\)/.test(s) ? s : '""')))) return 'There is a `!`. With no spot, the app would close.';
            if (got.unwraps) return true;
            return /spot\s*[!=]=\s*nil/.test(got.body) ? 'You looked, but the box is still closed. The text would say `Optional("B7")`. Use `guard let spot else`.' : 'Use `guard let spot else { ... }` or `if let spot { ... }`.';
          },
        },
        {
          name: 'Without a spot it says “Not parked”',
          test: (text) => {
            const got = readLabel(text);
            if (!got?.unwraps) return 'First open the box with `guard let` or `if let`.';
            if (/"Not parked"/.test(got.empty)) return got.bare || /\breturn\b/.test(got.empty) || 'Add `return` before the text.';
            return /"Not parked"/.test(got.full) ? 'It says “Not parked” when there **is** a spot. Swap the two parts.' : 'When `spot` is `nil`, return exactly `"Not parked"`.';
          },
        },
        {
          name: 'With a spot it says “Floor 2, spot B7”',
          test: (text) => {
            const got = readLabel(text);
            if (!got?.unwraps) return 'First open the box with `guard let` or `if let`.';
            // Put real values in, then glue pieces that are joined with +.
            const given = (/\breturn\s+([^\n;]+)/.exec(got.full.replace(/return\s+"Not parked"/, ''))?.[1] ?? (got.bare ? got.full : '')).trim();
            // `let text = "..."` first, and `return text` later, is fine too.
            const line = /^\w+$/.test(given) ? (new RegExp(`\\b(?:let|var)\\s+${given}\\s*(?::\\s*String\\s*)?=\\s*([^\\n;]+)`).exec(got.full)?.[1] ?? given) : given;
            if (!line) return 'Return the text for a parked car.';
            const made = line
              .replace(/String\(\s*(\w+)\s*\)/g, '"\\($1)"')
              .replace(new RegExp(`\\\\\\(\\s*${got.floor}\\s*\\)`, 'g'), '2')
              .replace(new RegExp(`\\\\\\(\\s*${got.unwraps.name}\\s*\\)`, 'g'), 'B7')
              .replace(new RegExp(`\\+\\s*${got.unwraps.name}\\b`, 'g'), '+ "B7"')
              .replace(/"\s*\+\s*"/g, '')
              .replace(/\s*\}\s*$/, '')
              .trim();
            return made === '"Floor 2, spot B7"' || `For floor 2 and spot B7 your text is ${made.replace(/`/g, '')}. It should be “Floor 2, spot B7”. Values go in like this: \`\\(floor)\`.`;
          },
        },
      ],
      View: ({ passed }) => (
        <Phone title="My car" label="Parking app" height={226}>
          <Item title={passed.includes('With a spot it says “Floor 2, spot B7”') ? 'Floor 2, spot B7' : '…'} sub="Your car is parked" tone={passed.includes('With a spot it says “Floor 2, spot B7”') ? 'good' : undefined} />
          <Item title={passed.includes('Without a spot it says “Not parked”') ? 'Not parked' : '…'} sub="You drove home" tone={passed.includes('Without a spot it says “Not parked”') ? 'good' : undefined} />
        </Phone>
      ),
      passed: 'That works for both cars. You opened the box safely, and the compiler would be happy too.',
      simulated: 'We read your Swift and follow both paths. We don’t compile it, so unusual but correct answers may not be understood.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Show “member since” on the profile card', body: 'Adds the year a member joined. I also cleaned up the photo line: every test account has a photo, so the fallback was never used.' },
      file: 'ProfileCard.swift',
      lang: 'swift',
      diff: `
  class ProfileCard: UIView {
    let nameLabel = UILabel()
+   let sinceLabel = UILabel()
    let photo = PhotoView()

    func show(_ member: Member) {
      nameLabel.text = member.name
+     sinceLabel.text = "Since \\(member.year)"
-     photo.load(member.photoURL ?? defaultPhoto)
+     photo.load(member.photoURL!)
    }
  }`,
      bug: {
        line: 'member.photoURL!',
        why: '`photoURL` may be `nil`. The `!` promises that it never is, so a member without a photo closes the app.',
        miss: 'That line is safe. Look for a promise that real people can break.',
        missAt: {
          'member.photoURL ??': 'The old line was safe: it had a spare photo. Look at what replaced it.',
          'member.year': '`\\(...)` only puts the year into the text. That can’t crash here.',
          'let sinceLabel': '`let` is fine. The label stays the same one, only its text changes.',
        },
      },
      questions: [
        {
          ask: 'Who gets hurt by this?',
          right: 0,
          options: [
            ['Members without a photo: their profile closes the app', 'It is `nil` for them, and `!` stops the app. New members often have no photo yet.'],
            ['Everyone: the app doesn’t start', 'The line runs only when a profile card is shown, and only an empty photo breaks it.'],
            ['Nobody, the default photo is still used', 'The default photo was removed in this very change.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 1,
          options: [
            ['Give every test account no photo', 'That helps you find the bug. It doesn’t fix it for real members.'],
            ['Bring back `?? defaultPhoto`', 'An empty box gets a spare value again. No promise, no crash.'],
            ['Wrap the line in `do { } catch { }`', 'A broken `!` is not an error that can be caught. The app still closes.'],
          ],
        },
      ],
      takeaway: 'search Swift changes for a `!` right after a value and ask: **“who promised that this is never empty?”**',
    },
  ],
  recap: {
    points: [
      'Swift’s `let` is JS’s `const`. Swift’s `var` can change.',
      'A `?` after a type means it may be `nil`. You must open it before you use it.',
      '`guard let`, `if let`, `?.` and `??` are safe. A `!` closes the app when the value is `nil`.',
      'Functions have argument labels: `show(dune, for: "Ada")`. A `_` means no label.',
      'A closure is like an arrow function. `[weak self]` stops it from keeping a closed screen in memory.',
    ],
    explain: {
      ask: 'A teammate asks: “What is the difference between `user?.name` and `user!.name`? Both compile.”',
      answer:
        'Both are for a user that may be nil, so for a box that may be empty. With the question mark, Swift looks first. If the box is empty, it stops there and gives back nil, and the app goes on. With the exclamation mark, you promise that the box is never empty. If it is empty one day, the whole app closes. So I use the question mark, or guard let, for anything that comes from a server or a person.',
    },
    sources: [
      { title: 'The Swift Programming Language: The Basics', url: 'https://docs.swift.org/swift-book/documentation/the-swift-programming-language/thebasics/' },
      { title: 'The Swift Programming Language: Functions', url: 'https://docs.swift.org/swift-book/documentation/the-swift-programming-language/functions/' },
      { title: 'The Swift Programming Language: Closures', url: 'https://docs.swift.org/swift-book/documentation/the-swift-programming-language/closures/' },
      { title: 'The Swift Programming Language: Automatic Reference Counting', url: 'https://docs.swift.org/swift-book/documentation/the-swift-programming-language/automaticreferencecounting/' },
    ],
    versions: 'The short form `guard let book else` needs Swift 5.7 or newer. In older files you will see `guard let book = book else`. It means the same.',
  },
};
