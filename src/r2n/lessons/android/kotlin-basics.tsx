import { useState } from 'react';
import { Choice, CodeLines, Item, Note, Panel, Phone, Rich, Side, Sides, SystemDialog, Toggle } from '../../kit';
import { balanced, noComments, squash } from '../../kit/text';
import { choice, codeStep, toggle, type Lesson, type LineTask, type WatchProps } from '../../types';

const WAYS = ['.', '?.', '?: ""', '!!'] as const;
type Way = (typeof WAYS)[number];
const CODE: Record<Way, { kotlin: string; js: string }> = {
  '.': { kotlin: 'val text = nickname.uppercase()', js: 'const text = nickname.toUpperCase();' },
  '?.': { kotlin: 'val text = nickname?.uppercase()', js: 'const text = nickname?.toUpperCase();' },
  '?: ""': { kotlin: 'val text = nickname?.uppercase() ?: "GUEST"', js: "const text = nickname?.toUpperCase() ?? 'GUEST';" },
  '!!': { kotlin: 'val text = nickname!!.uppercase()', js: '// JS has no such thing' },
};

function Watch({ done }: WatchProps) {
  const [hasName, setHasName] = useState(true);
  const [way, setWay] = useState<Way>('!!');
  const [seen, setSeen] = useState<string[]>([]);
  const outcome = way === '.' ? 'build' : hasName ? 'name' : way === '?.' ? 'null' : way === '!!' ? 'crash' : 'guest';
  const move = (nextName: boolean, nextWay: Way) => {
    setHasName(nextName);
    setWay(nextWay);
    const all = [...new Set([...seen, nextWay, ...(!nextName && nextWay !== '.' ? [`empty ${nextWay}`] : [])])];
    setSeen(all);
    if (all.includes('empty !!') && (all.includes('empty ?.') || all.includes('empty ?: ""'))) done();
  };
  const says = {
    build: '**The app is never built.** Kotlin sees the `?` in `String?` and says: this can be null, so a plain dot is not allowed.',
    name: 'There is a nickname, so this works. Now try somebody **without** one.',
    null: '**No crash.** `?.` gives up quietly, so `text` is null. The screen has nothing to show.',
    crash: '**The app crashes.** `!!` is a promise: “trust me, this is never null”. The promise was wrong. In the log it is called `NullPointerException`.',
    guest: '**No crash, and something to show.** `?:` means “or else use this”.',
  };
  return (
    <Sides>
      <Side label="The code">
        <Panel>
          <Toggle label="This player has a nickname" checked={hasName} onChange={(next) => move(next, way)} />
          <Choice label="How the code reads it" options={WAYS} value={way} onChange={(next) => move(hasName, next)} />
        </Panel>
        <CodeLines file="Kotlin" lang="kotlin" numbers={false} code={`// this time, nickname is ${hasName ? '"Rocket"' : 'null'}\nfun show(nickname: String?) {\n  ${CODE[way].kotlin}\n}`} />
        <CodeLines file="The same idea in JS" lang="js" numbers={false} code={CODE[way].js} />
      </Side>
      <Side label="The app">
        <Phone
          os="android"
          title={outcome === 'build' ? undefined : 'High scores'}
          label="Game app"
          height={230}
          overlay={outcome === 'crash' ? <SystemDialog title="Game keeps stopping" body="NullPointerException" /> : undefined}
        >
          {outcome === 'build' ? (
            <div className="grid flex-1 place-items-center text-center text-bad">Build failed. There is no app.</div>
          ) : (
            <>
              <Item title={outcome === 'name' ? 'ROCKET' : outcome === 'guest' ? 'GUEST' : outcome === 'null' ? <span className="text-soft">(empty)</span> : '…'} sub="1200 points" tone={outcome === 'name' || outcome === 'guest' ? 'good' : outcome === 'null' ? 'warn' : undefined} />
              <Item title="LUNA" sub="900 points" />
            </>
          )}
        </Phone>
        <Note live tone={outcome === 'crash' || outcome === 'build' ? 'bad' : outcome === 'null' ? 'warn' : outcome === 'guest' ? 'good' : 'plain'} className="min-h-[104px]">
          <Rich>{says[outcome]}</Rich>
        </Note>
      </Side>
    </Sides>
  );
}

const tidy = (line: string) => squash(noComments(line)).replace(/;$/, '');
const usesJs = (line: string) => (/\blet\b|\bconst\b(?!\s+val\b)/.test(line) ? 'That is JavaScript. Kotlin uses `val` for “never changes” and `var` for “can change”.' : null);
const LINES: LineTask[] = [
  {
    ask: 'JS says `const city = \'Rome\'`. Say the same in Kotlin.',
    answer: 'val city = "Rome"',
    alts: ['val city: String = "Rome";', 'const val city = "Rome"'],
    wrong: 'var city = "Rome"',
    check: (line) => {
      if (usesJs(line)) return usesJs(line)!;
      if (/'/.test(line)) return 'Kotlin text needs double quotes. Single quotes are for one letter.';
      if (/^\s*var\b/.test(line)) return '`var` can change later, like `let`. Which word is like `const`?';
      return /^(const )?val city(:String)?="Rome"$/.test(tidy(line)) || 'Start with `val city =` and put Rome in double quotes.';
    },
  },
  {
    ask: 'JS says `let count = 0`. Say the same in Kotlin.',
    answer: 'var count = 0',
    alts: ['var count: Int = 0'],
    wrong: 'val count = 0',
    check: (line) => {
      if (usesJs(line)) return usesJs(line)!;
      if (/^\s*val\b/.test(line)) return '`val` can never change again. A count has to. Use the other word.';
      return /^var count(:Int)?=0$/.test(tidy(line)) || 'Start with `var count =` and the number.';
    },
  },
  {
    ask: 'Write a function `double`. It takes a whole number called `n`, and gives back a whole number that is two times bigger.',
    answer: 'fun double(n: Int): Int = n * 2',
    alts: ['fun double(n: Int): Int { return 2 * n }', 'fun double(n: Int) = n + n', 'fun double(n: Int): Int { return (n * 2) }'],
    wrong: 'fun double(n): Int = n * 2',
    check: (line) => {
      const text = tidy(line);
      if (/^function\b/.test(text)) return 'Kotlin says it shorter: `fun`.';
      if (!/^fun double\(/.test(text)) return 'Start with `fun double(`.';
      if (/^fun double\(\w+:Int\)/.test(text) && !/^fun double\(n:/.test(text)) return 'The number should be called `n`.';
      if (!/^fun double\(n:Int\)/.test(text)) return 'Every parameter needs a type after a `:`. A whole number is `Int`.';
      if (/^fun double\(n:Int\)\{return/.test(text)) return 'With `{ return ... }` you must also say what comes back: `: Int` before the `{`.';
      return /^fun double\(n:Int\)(:Int)?=\(?(n\*2|2\*n|n\+n)\)?$|^fun double\(n:Int\):Int\{return ?\(?(n\*2|2\*n|n\+n)\)?;?\}$/.test(text) || 'After `(n: Int)` write `: Int = ` and then the calculation.';
    },
  },
  {
    ask: '`user` can be null. Read its `email`, without a crash and without a promise. One short expression.',
    answer: 'user?.email',
    alts: ['val email = user?.email'],
    wrong: 'user!!.email',
    check: (line) => {
      if (/!!/.test(line)) return '`!!` crashes when `user` is null. Use the careful dot.';
      if (/user\s*\.\s*email/.test(line)) return 'A plain dot doesn’t build, because `user` can be null. Add one sign before the dot.';
      return /^(val \w+(:String\?)?=)?user\?\.email$/.test(tidy(line)) || 'Put the careful dot between `user` and `email`.';
    },
  },
  {
    ask: '`nick` can be null. Put it in a `val` called `shown`. When it is null, use `"Guest"`.',
    answer: 'val shown = nick ?: "Guest"',
    alts: ['val shown: String = nick ?: "Guest"', 'val shown = if (nick != null) nick else "Guest"', 'val shown = if (nick == null) "Guest" else nick', 'val shown = if (nick != null) { nick } else { "Guest" }'],
    wrong: 'val shown = nick ?? "Guest"',
    check: (line) => {
      const text = tidy(line);
      if (/\?\?/.test(line) || /\|\|/.test(line)) return 'That is how JS says it. In Kotlin, “or else” is written `?:`.';
      if (!/^val shown(:String)?=/.test(text)) return 'Start with `val shown =`.';
      return /^val shown(:String)?=(nick\?:"Guest"|if\(nick!=null\) ?nick else ?"Guest"|if\(nick==null\) ?"Guest" ?else nick|if\(nick!=null\)\{nick\}else\{"Guest"\}|if\(nick==null\)\{"Guest"\}else\{nick\})$/.test(text) || 'Write `nick`, then “or else”, then `"Guest"`.';
    },
  },
  {
    ask: '`names` is a list. Print each one with `println`. Use `forEach` and a lambda.',
    answer: 'names.forEach { println(it) }',
    alts: ['names.forEach { name -> println(name) }', 'names.forEach({ n: String -> println(n) })', 'names.forEach() { println(it) }', 'names.forEach { println("$it") }'],
    wrong: 'names.forEach((name) => println(name))',
    check: (line) => {
      if (/=>/.test(line)) return 'Kotlin puts the whole lambda in `{ }`, and its arrow is `->`.';
      const m = /^names\.forEach(?:\(\))?\(?\{(?:(\w+)(?::String)?->)?println\((?:"\$\{?)?(\w+)(?:\}?")?\);?\}\)?$/.exec(tidy(line));
      if (!balanced(line)) return 'A `{` or `(` has no partner.';
      if (!m) return 'It looks like this: `names.forEach { ... }`, with `println(...)` inside the braces.';
      const given = m[1] ?? 'it';
      return m[2] === given || (m[1] ? `The lambda calls it \`${m[1]}\`, but you print \`${m[2]}\`.` : 'When you give no name, the value is called `it`.');
    },
  },
];

export const lesson: Lesson = {
  id: 'kotlin-basics',
  goal: 'read a Kotlin file from top to bottom and say what each line does, using the JS you already know.',
  words: [
    ['Type', 'What kind of value it is. `String` is text, `Int` is a whole number, `Boolean` is true or false.'],
    ['Nullable', 'A value that may be missing. Kotlin marks it with a `?` after the type, like `String?`.'],
    ['Lambda', 'A small function without a name. JS calls it an arrow function.'],
    ['Build', 'Turning the code into an app. Kotlin finds many mistakes at this moment, before anyone runs the app.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The value that may be missing',
      intro: 'In Kotlin, `String?` means “text, or null”. Take the nickname **away**, then try the four ways to read it. Find the one that crashes.',
      View: Watch,
      takeaway: '`?.` is the careful dot, the same as in JS. `?:` means “or else”, like `??` in JS. `!!` crashes the app when the value is null. When you see `!!` in a review, stop and ask why.',
      simulated: 'We work out the result ourselves. No Kotlin runs in this page.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'This prints a receipt for bus tickets. It has nearly all the Kotlin you meet in a React Native app. Look at **the JS twin** next to it.',
      file: 'Receipt.kt',
      lang: 'kotlin',
      code: `
class Ticket(
  val zone: Int,
  val name: String?,
)

fun price(zone: Int): Int = when (zone) {
  1 -> 3
  2 -> 5
  else -> 8
}

fun receipt(tickets: List<Ticket>): String {
  var total = 0
  tickets.forEach { ticket ->
    total += price(ticket.zone)
  }
  val buyer = tickets.first().name ?: "Guest"
  return "$buyer pays $total euro"
}`,
      controls: { zone: choice('Zone of the ticket', ['1', '2', '5']), named: toggle('The buyer gave a name', false) },
      frames: ({ zone, named }) => {
        const cost = zone === '1' ? 3 : zone === '2' ? 5 : 8;
        const buyer = named ? 'Mia' : 'Guest';
        const pass = zone === '5' ? 'else -> 8' : `${zone} -> ${cost}`;
        return [
          { at: ['class Ticket', 'val zone', 'val name'], say: '`class Ticket(...)` describes a ticket. It keeps a zone and a name. The `?` says that the name may be missing. In Kotlin you make one **without** `new`.', vars: { ticket: `Ticket(${zone}, ${named ? '"Mia"' : 'null'})` } },
          { at: 'fun receipt', say: '`fun` is a function. After each name comes a `:` and the type. The last `: String` says what comes back.', vars: { tickets: '1 ticket' } },
          { at: 'var total', say: '`var` can change later, like `let`. We didn’t write a type. Kotlin sees the 0 and knows it is an `Int`.', vars: { total: '0' } },
          { at: 'tickets.forEach', say: 'The `{ ticket -> ... }` part is a **lambda**, a small function. It runs once for each ticket. The braces are the function.', vars: { total: '0', 'ticket.zone': zone } },
          { at: ['fun price', pass], say: `\`when\` looks for the first line that fits, like \`switch\` without \`break\`. ${zone === '5' ? 'No line has a 5, so `else` is used' : `The line for ${zone} fits`}: ${cost}.`, vars: { total: '0', price: `${cost}` } },
          { at: 'total += price', say: 'Back in the lambda, the price is added.', vars: { total: `${cost}` } },
          { at: 'val buyer', say: `\`val\` never changes, like \`const\`. ${named ? 'There is a name, so the part after `?:` is skipped.' : 'The name is null, so `?:` picks `"Guest"`.'}`, vars: { total: `${cost}`, buyer } },
          { at: 'return "$buyer', say: '`$buyer` puts the value inside the text, like `${buyer}` between backticks in JS.', vars: { result: `${buyer} pays ${cost} euro` } },
        ];
      },
      View: () => (
        <CodeLines
          file="The same in JS"
          lang="js"
          numbers={false}
          code={`function price(zone) {
  switch (zone) {
    case 1: return 3;
    case 2: return 5;
    default: return 8;
  }
}

function receipt(tickets) {
  let total = 0;
  tickets.forEach((ticket) => {
    total += price(ticket.zone);
  });
  const buyer = tickets[0].name ?? 'Guest';
  return \`\${buyer} pays \${total} euro\`;
}`}
        />
      ),
      more: {
        title: 'What does the : after a class name mean?',
        body: 'After a class name, `:` means “is a kind of”. With `()` it is the parent class. Without `()` it is an **interface**: a list of functions this class promises to have. `override` means “my own version of a function from the parent”.',
        code: `
class MainApplication : Application(), ReactApplication {
  override fun onCreate() {
    super.onCreate()
  }
}`,
      },
      simulated: 'Kotlin can’t run in a browser. We show the lines in the order they would run.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'What happens with this code?',
          code: `val lives = 3
lives = lives - 1`,
          lang: 'kotlin',
          right: 1,
          options: [
            ['`lives` becomes 2', 'That needs `var`. A `val` gets a value once and keeps it.'],
            ['The app can’t be built', '`val` is like `const`. Kotlin finds the second `=` before anyone runs the app.'],
            ['It crashes when someone loses a life', 'It never gets that far. Kotlin already says no when you build.'],
          ],
        },
        {
          ask: '`note` is null. What is in `size`?',
          code: `val size = note?.length ?: 0`,
          lang: 'kotlin',
          right: 2,
          options: [
            ['null', 'That would be true without the last part. `?: 0` catches the null.'],
            ['Nothing, it crashes', '`?.` never crashes. It gives null, and then `?:` takes over.'],
            ['0', '`?.` gives null, and `?:` says “or else 0”.'],
          ],
        },
        {
          ask: 'What does the word `it` mean here?',
          code: `val cheap = prices.filter { it < 10 }`,
          lang: 'kotlin',
          right: 0,
          options: [
            ['The price we are looking at now', 'A lambda with one value may skip the name. Then the value is called `it`.'],
            ['The whole list `prices`', '`filter` runs the lambda for one price at a time, not for the whole list.'],
            ['A variable that is missing', 'It looks like that, but `it` is built into Kotlin.'],
          ],
        },
        {
          ask: 'You read `class ScanActivity : ReactActivity(), ScanListener`. What is true?',
          right: 1,
          options: [
            ['It has two parents', 'A Kotlin class has at most one parent class. Only one name here has `()`.'],
            ['`ReactActivity` is its parent, and it promises to have the functions of `ScanListener`', 'The one with `()` is the parent. The other is an interface, a promise.'],
            ['`ScanListener` is a parameter', 'Parameters go inside the `()` right after the class name. This comes after the `:`.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A gym shows a welcome text. A visitor can come **without** a coach, so `coach` may be null. The text must never crash, and it must always say something.',
      file: 'Welcome.kt',
      lang: 'kotlin',
      code: `
class Visitor(val name: String, val coach: Coach?)

fun welcome(visitor: Visitor): String {
  [[keep]] coach =
    visitor.coach[[dot]]name [[orelse]] "nobody yet"
  return "Hi \${visitor.name}, your coach is $coach"
}

fun greetAll(visitors: List<Visitor>) {
  visitors.forEach { visitor [[arrow]]
    println(welcome(visitor))
  }
}`,
      gaps: {
        keep: {
          answer: 'val',
          hint: 'It never changes after this line. Which word is like `const`?',
          say: (v) => (v === 'const' ? 'In JS, yes. Kotlin has its own short word for it.' : v === 'var' ? 'It would work, but `var` says “this will change”. It never does. Use the other one.' : v === 'let' ? 'That is JS. Kotlin has `val` and `var`.' : undefined),
        },
        dot: {
          answer: '?.',
          hint: '`coach` may be null. Use the careful dot.',
          say: (v) => (v === '.' ? 'This doesn’t build. `coach` can be null, so a plain dot is not allowed.' : v.startsWith('!!') ? 'That crashes for every visitor without a coach.' : undefined),
        },
        orelse: {
          answer: '?:',
          hint: 'The “or else” sign: a question mark and a colon.',
          say: (v) => (v === '??' ? 'That is JS. Kotlin’s “or else” looks like a face with a curl: a `?` and a `:`.' : v === '||' ? 'In Kotlin `||` is only for true and false. Use the “or else” sign.' : undefined),
        },
        arrow: {
          answer: '->',
          hint: 'The arrow of a lambda. It is thinner than the one in JS.',
          say: (v) => (v === '=>' ? 'That is the JS arrow. Kotlin’s has a `-`.' : undefined),
        },
      },
      wrong: { keep: 'val', dot: '!!.', orelse: '?:', arrow: '->' },
      View: ({ values, right }) => {
        const crash = (values.dot ?? '').trim().startsWith('!!');
        const ready = right.dot && right.orelse;
        return (
          <Phone os="android" title="Gym" label="Gym app" height={220} overlay={crash ? <SystemDialog title="Gym keeps stopping" body="Leo has no coach." /> : undefined}>
            <Item title="Hi Ana" sub={right.dot ? 'Your coach is Kim' : 'Can’t read the coach yet'} tone={right.dot ? 'good' : undefined} />
            <Item title="Hi Leo" sub={ready ? 'Your coach is nobody yet' : right.dot ? 'Your coach is null' : 'Can’t read the coach yet'} tone={ready ? 'good' : right.dot ? 'warn' : undefined} />
          </Phone>
        );
      },
      passed: 'Ana sees Kim, and Leo sees “nobody yet”. No visitor can crash this screen.',
      simulated: 'We compare your words with the right ones. Kotlin doesn’t run here.',
    },
    {
      kind: 'lines',
      title: 'Now write it yourself',
      task: 'Write six lines of Kotlin, one for each question. Small differences in spacing are fine.',
      lang: 'kotlin',
      lines: LINES,
      passed: 'All six are right. With these, you can read most of the Kotlin in a React Native project.',
      simulated: 'We read each line and compare it with the ways that would work. Kotlin doesn’t run here.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Open the right song from a widget', body: 'A tap on the widget now starts the app with a song ID. We read the ID when the window opens. Tested by tapping the widget.' },
      file: 'MainActivity.kt',
      lang: 'kotlin',
      diff: `
  class MainActivity : ReactActivity() {
+   private var songId: String? = null
+
    override fun onCreate(savedInstanceState: Bundle?) {
      super.onCreate(savedInstanceState)
+     // The widget puts the song ID in the start message.
+     val id = intent
+       .getStringExtra("songId")!!
+     songId = id.trim()
+     Log.d("Widget", "Opening song $id")
    }
  }`,
      bug: {
        line: 'getStringExtra("songId")!!',
        why: '`getStringExtra` gives back `null` when there is no song ID. The `!!` turns that into a crash.',
        miss: 'That line can’t crash by itself. Look for a promise that is not always true.',
        missAt: {
          'val id = intent': 'Very close. This is one instruction on two lines. Which half can crash?',
          'songId: String? = null': 'This is honest code: it says that there may be no song. Where does somebody pretend there always is one?',
          'songId = id.trim()': 'A plain dot is fine if `id` is never null. Who promised that?',
        },
      },
      questions: [
        {
          ask: 'Who gets the crash?',
          right: 2,
          options: [
            ['People who tap the widget', 'They are the lucky ones. The widget sends a song ID.'],
            ['Nobody, it was tested', 'It was tested with the widget only. That is one of two ways to start the app.'],
            ['Everyone who opens the app with its icon', 'The icon sends no song ID, so the value is null and `!!` crashes at once.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 0,
          options: [
            ['`songId = intent.getStringExtra("songId")?.trim()`', 'No song? Then `songId` stays null, and the app opens as usual.'],
            ['Change `val id` to `var id`', 'That only lets it change later. The crash is in the `!!`.'],
            ['Remove the `Log.d` line', 'The log is harmless. The crash happens before it.'],
          ],
        },
      ],
      takeaway: 'search the PR for `!!`. For each one ask: **“when could this be null?”** If you find a case, that is your crash.',
    },
  ],
  recap: {
    points: [
      '`val` is `const`, `var` is `let`, `fun` is `function`.',
      'Types come after the name: `name: String`. A `?` after the type means “or null”.',
      '`?.` is the careful dot. `?:` means “or else”, like `??` in JS.',
      '`!!` crashes when the value is null. Treat it as a warning sign.',
      '`{ x -> ... }` is a small function. With one value and no name, it is called `it`.',
    ],
    explain: {
      ask: 'In a review you ask to remove a `!!`. The author says: “but the value is always there”. What do you answer?',
      answer:
        'If it is always there, the type should say so, and then we don’t need the two exclamation marks. Kotlin put a question mark on this type because it can be null in some case. The two exclamation marks say “trust me”, and when that is wrong, the whole app crashes. I would use the careful dot with an “or else” value, or show an empty state. That costs one line, and nobody gets a crash.',
    },
    sources: [
      { title: 'Kotlin docs: Basic syntax', url: 'https://kotlinlang.org/docs/basic-syntax.html' },
      { title: 'Kotlin docs: Null safety', url: 'https://kotlinlang.org/docs/null-safety.html' },
      { title: 'Kotlin docs: Conditions and loops', url: 'https://kotlinlang.org/docs/control-flow.html' },
      { title: 'Kotlin docs: Higher-order functions and lambdas', url: 'https://kotlinlang.org/docs/lambdas.html' },
    ],
    versions: 'React Native 0.89 uses Kotlin 2.3. Everything in this lesson works the same in older Kotlin versions.',
  },
};
