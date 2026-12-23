import { useState } from 'react';
import { Badge, Btn, cn, Log, Phone, Row, Side, Sides, useTimeouts, type LogLine } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

const TITLES = ['Onion soup', 'Red onion soup', 'Best onion soup', 'Easy onion soup'];
const STOPS = [
  { id: 'file', title: 'Your file', sub: 'Soup.jsx' },
  { id: 'metro', title: 'Metro', sub: 'packs files' },
  { id: 'hermes', title: 'Hermes', sub: 'compiles' },
  { id: 'app', title: 'Phone', sub: 'runs it' },
] as const;
type Stop = (typeof STOPS)[number]['id'];

function Path({ at }: { at: Stop | null }) {
  return (
    <ol aria-label="The way from your file to the phone" className="grid grid-cols-4 gap-1.5">
      {STOPS.map((stop) => (
        <li
          key={stop.id}
          aria-current={stop.id === at ? 'step' : undefined}
          className={cn('rounded-xl border px-1 py-2 text-center transition-colors', stop.id === at ? 'border-info-line bg-info-bg text-info' : 'bg-card text-soft')}
        >
          <div className="text-[13px] font-medium">{stop.title}</div>
          <div className="text-xs">{stop.sub}</div>
        </li>
      ))}
    </ol>
  );
}

function SoupApp({ name, title, servings, onAdd, dev }: { name: string; title: string; servings: number; onAdd: () => void; dev: boolean }) {
  return (
    <div className="grid min-w-0 content-start gap-2 text-center">
      <span>
        <Badge tone={dev ? 'warn' : 'info'}>{name}</Badge>
      </span>
      <Phone label={`${name} app`} height={210}>
        <div className="text-[15px] font-semibold">{title}</div>
        <div className="rounded-xl bg-muted px-2 py-2 text-[13px]">
          For <strong className="tabular-nums">{servings}</strong> people
        </div>
        <Btn size="sm" onClick={onAdd} aria-label={`One more person, ${name.toLowerCase()} app`}>
          One more
        </Btn>
        <div className="mt-auto text-xs text-soft">{dev ? '__DEV__ is true' : '__DEV__ is false'}</div>
      </Phone>
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [saved, setSaved] = useState(0);
  const [debug, setDebug] = useState({ title: 0, servings: 2 });
  const [release, setRelease] = useState({ title: 0, servings: 2 });
  const [at, setAt] = useState<Stop | null>(null);
  const [log, setLog] = useState<LogLine[]>([]);
  const { after, clear } = useTimeouts();
  const say = (...lines: LogLine[]) => setLog((old) => [...old, ...lines]);

  const save = () => {
    clear();
    const next = saved + 1;
    setSaved(next);
    setAt('file');
    setLog([{ text: `# You saved the title “${TITLES[next % TITLES.length]}”`, tone: 'info' }]);
    after(450, () => {
      setAt('metro');
      say('Metro: 1 file changed. The other 842 come from the cache.');
    });
    after(900, () => {
      setAt('app');
      setDebug((old) => ({ ...old, title: next }));
      say({ text: 'Debug app: got the new file. The number of people stays.', tone: 'good' }, { text: 'Release app: hears nothing. It still has the old title.', tone: 'bad' });
    });
  };
  const build = () => {
    clear();
    setDebug((old) => ({ ...old, title: saved }));
    setAt('metro');
    setLog([{ text: '# You build a release', tone: 'info' }, 'Metro: packs all 843 files into one bundle.']);
    after(450, () => {
      setAt('hermes');
      say('Hermes: turns the bundle into bytecode, here on the computer.');
    });
    after(900, () => {
      setAt('app');
      setRelease({ title: saved, servings: 2 });
      say({ text: 'Release app: the new version is installed and starts fresh.', tone: 'good' });
      if (saved > 0) done();
    });
  };
  const behind = saved !== release.title;

  return (
    <Sides>
      <Side label="Two phones, one project">
        <div className="grid grid-cols-2 gap-2">
          <SoupApp dev name="Debug" title={TITLES[debug.title % TITLES.length]} servings={debug.servings} onAdd={() => setDebug((old) => ({ ...old, servings: old.servings + 1 }))} />
          <SoupApp dev={false} name="Release" title={TITLES[release.title % TITLES.length]} servings={release.servings} onAdd={() => setRelease((old) => ({ ...old, servings: old.servings + 1 }))} />
        </div>
        <Row className="justify-center">
          <Btn variant={behind ? 'outline' : 'primary'} onClick={save}>
            Save a new title
          </Btn>
          <Btn variant={behind ? 'primary' : 'outline'} onClick={build}>
            Build a release
          </Btn>
        </Row>
      </Side>
      <Side label="What happens on your computer">
        <Path at={at} />
        <Log label="The tools" lines={log} empty="Save a new title to start." height={170} />
      </Side>
    </Sides>
  );
}

/** A tiny copy of Metro's module system. The real one calls these __d and __r. */
const MINI_METRO = `
const files = new Map();
const running = [];
const order = [];
const circles = [];
function define(name, body) {
  files.set(name, { body, exports: {}, state: 'waiting' });
}
function run(name) {
  const file = files.get(name);
  if (!file) throw new Error('There is no file called ' + name + ' yet.');
  if (file.state === 'running') {
    const circle = [...running.slice(running.indexOf(name)), name].join(' -> ');
    circles.push(circle);
    console.warn('Require cycle: ' + circle);
  }
  if (file.state === 'waiting') {
    file.state = 'running';
    running.push(name);
    order.push(name);
    file.body(run, file.exports);
    running.pop();
    file.state = 'done';
  }
  return file.exports;
}
`;

export const lesson: Lesson = {
  id: 'metro-hermes',
  goal: 'explain how your files become code a phone can run, and fix a value that is `undefined` because two files need each other.',
  words: [
    ['Metro', 'The tool that packs all your JS files into one file. While you work, it also sends your changes to the app.'],
    ['Bundle', 'That one big JS file.'],
    ['Module', 'One file inside the bundle.'],
    ['Hermes', 'The engine inside your app that runs JavaScript.'],
    ['Bytecode', 'Your JS, already translated into short steps that Hermes can run straight away.'],
    ['Debug and release', 'A debug build is for you, with extra checks and tools. A release build is what people get from the store.'],
    ['Source map', 'A list that turns a place in the packed code back into your file and line.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'You saved it, but one phone is still old',
      intro: 'Both phones run the same recipe app. The left one is a **debug** build, made for you while you work. The right one is a **release** build, like the one in the store. Press **Save a new title**, look at both, then **Build a release**.',
      View: Watch,
      takeaway: 'A debug app gets its JS from **Metro**, so a saved file shows up in a second. A release app carries its JS inside, as **bytecode**. It changes only when someone installs a new build.',
      simulated: 'This is a model. The file counts and the speed are examples. Real Metro and Hermes run on your computer, not on this page.',
    },
    codeStep({
      title: 'What Metro makes from your files',
      intro: 'Metro wraps each file in a function and puts them all in one bundle. Here are three small files after Metro. Watch the order: a file runs only when somebody asks for it.',
      file: 'index.bundle (made shorter)',
      lang: 'js',
      code: `
define('index.js', (require) => {
  const { total } = require('cart.js');
  if (__DEV__) console.log('Test mode');
  console.log(total(2));
});

define('cart.js', (require, exports) => {
  const { PRICE } = require('price.js');
  exports.total = (count) => count * PRICE;
});

define('price.js', (require, exports) => {
  exports.PRICE = 5;
});

run('index.js');`,
      controls: { build: choice('Which build', ['Debug', 'Release']) },
      frames: ({ build }) => {
        const dev = build === 'Debug';
        return [
          { at: ["define('index.js'", "define('cart.js'", "define('price.js'"], say: '`define` only puts a file on the shelf, under its name. Nothing inside the three files runs yet.', vars: { 'index.js': 'waiting', 'cart.js': 'waiting', 'price.js': 'waiting' } },
          { at: "run('index.js')", say: 'The last line starts the first file. In a React Native app that is `index.js`.', vars: { 'index.js': 'running', 'cart.js': 'waiting', 'price.js': 'waiting' } },
          { at: "require('cart.js')", say: '`require` means “I need that file”. An `import` in your code turns into this. `index.js` stops here and waits for `cart.js`.', vars: { 'index.js': 'paused', 'cart.js': 'running', 'price.js': 'waiting' } },
          { at: "require('price.js')", say: '`cart.js` needs `price.js`, so it stops too. The deepest file finishes first.', vars: { 'index.js': 'paused', 'cart.js': 'paused', 'price.js': 'running' } },
          { at: 'exports.PRICE = 5', say: '`exports` is the box a file fills for others. `price.js` puts `PRICE` in its box, and it is done.', vars: { 'index.js': 'paused', 'cart.js': 'paused', 'price.js': 'done: PRICE = 5' } },
          { at: 'exports.total', say: 'Back in `cart.js`. `PRICE` is 5 now, so `total` can use it. Later, anyone else who asks for `price.js` gets the same box. The file doesn’t run again.', vars: { 'index.js': 'paused', 'cart.js': 'done: total', 'price.js': 'done: PRICE = 5' } },
          dev
            ? { at: 'if (__DEV__)', say: '`__DEV__` is a value every file can read. This is a debug build, so it is `true` and the message shows.', vars: { __DEV__: 'true', printed: 'Test mode' } }
            : { at: 'if (__DEV__)', say: 'This is a release build, so `__DEV__` is `false` and the line does nothing. A release build that is also made small (minified) doesn’t even contain it.', vars: { __DEV__: 'false', printed: 'nothing' } },
          { at: 'console.log(total(2))', say: 'All the boxes are full, so `total(2)` gives 10.', vars: { __DEV__: String(dev), printed: dev ? 'Test mode, 10' : '10' } },
          dev
            ? { at: "run('index.js')", say: 'In debug, the phone downloads this text from Metro, and Hermes has to read it all first. That is one reason a debug app starts slowly.', vars: { 'the phone gets': 'JS text, from Metro' } }
            : { at: "run('index.js')", say: 'For a release, Hermes translates this text into bytecode on your computer. The phone doesn’t have to read JS text, so the app starts faster.', vars: { 'the phone gets': 'bytecode, inside the app' } },
        ];
      },
      more: {
        title: 'Metro shows old code. What now?',
        body: 'Metro remembers every file it has already changed. That memory is the **cache**. It is why the second start is so fast. Metro makes a file again when its text or your Metro settings change. If the app still shows old code, for example after you changed the Babel settings or a package, clear the cache once. If you need this every day, something else is wrong.',
        lang: 'sh',
        code: 'npx react-native start --reset-cache',
      },
      simulated: 'We made the bundle easy to read. In a real one, `define` is called `__d`, `run` is called `__r`, and files have numbers instead of names.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'You typed half a form in the **debug** app. Now you change the colour of the button in that component and save. What happens to the form?',
          right: 1,
          options: [
            ['The app restarts and the form is empty', 'That is a full reload. For a file that only exports components, React Native does something softer.'],
            ['The button changes colour and your text is still there', 'This is Fast Refresh. It swaps the code of that component and keeps its state when that is safe.'],
            ['Nothing, until you build again', 'You only need a new build when native code changes, or for a release app.'],
          ],
        },
        {
          ask: '`colors.js` runs first. What is `cardStyle.color`?',
          code: `
// colors.js
import { cardStyle } from './Card';
export const samples = [cardStyle];
export const brand = 'teal';

// Card.js
import { brand } from './colors';
export const cardStyle = { color: brand };`,
          lang: 'js',
          right: 2,
          options: [
            ['`teal`, because `brand` is a constant', 'It is a constant, but its line hasn’t run yet when `Card.js` reads it.'],
            ['The bundle can’t be built, because of the circle', 'Metro allows a circle. In debug it only prints a warning: “Require cycle”.'],
            ['`undefined`', '`colors.js` stops at its first use of `Card.js`. `Card.js` then reads `brand` from a box that is still empty.'],
          ],
        },
        {
          ask: 'A teammate wrote `if (__DEV__) { checkTicket(code); }`. What happens in the store app?',
          right: 0,
          options: [
            ['Tickets are never checked', '`__DEV__` is `false` in a release build, so the check is skipped. Only put things there that real people don’t need.'],
            ['Tickets are checked, only without logs', '`__DEV__` controls everything inside the `if`, not only logs.'],
            ['The app crashes, because `__DEV__` doesn’t exist there', 'It exists in every build. In a release build its value is `false`.'],
          ],
        },
        {
          ask: 'A crash report from the store app says `p@1:132161`. What turns that into a file and a line?',
          right: 1,
          options: [
            ['Clearing the Metro cache', 'The cache only makes building faster. It knows nothing about this crash.'],
            ['The source map from **exactly that build**', 'It links each place in the packed code to your code. A map from another build points to wrong lines.'],
            ['Opening the bundle and going to line 1', 'The whole bundle can be one line. `132161` is a place inside it, not something you can read.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A library app has a settings screen. In a **debug** build it talks to a test server and has a button that adds fake books. People with the **release** build must never see either. Use the preview to switch between both builds.',
      file: 'Settings.jsx',
      lang: 'jsx',
      code: `
const TEST = 'http://localhost:3000';
const REAL = 'https://api.library.example';

export default function Settings() {
  const server = [[flag]]
    ? [[first]]
    : REAL;

  return (
    <div>
      <p>Server: {server}</p>
      {[[when]] && (
        <button>Add fake books</button>
      )}
    </div>
  );
}`,
      gaps: {
        flag: {
          answer: '__DEV__',
          hint: 'Which value is `true` in a debug build and `false` in a release? It has two underscores on each side.',
          say: (v) => (v === 'true' ? 'Then **everybody** gets the test server, also people with the store app.' : v === 'false' ? 'Then you use the real server while you test.' : /^_*dev_*$/i.test(v) ? 'Almost. Capital letters, and two underscores before and after.' : undefined),
        },
        first: {
          answer: 'TEST',
          hint: 'The part after `?` is used when the first part is true. So: which server do you want in a debug build?',
          say: (v) => (v === 'REAL' ? 'Then both builds use the real server. Your tests would change real data.' : undefined),
        },
        when: {
          answer: '__DEV__',
          hint: 'The button has the same rule as the server: debug builds only.',
          say: (v) => (v === 'true' ? 'Then people with the store app can add fake books too.' : undefined),
        },
      },
      wrong: { flag: '__DEV__', first: 'TEST', when: 'true' },
      run: {
        env: 'web',
        support: 'globalThis.__DEV__ = true;',
        preview: `
function Preview() {
  const [dev, setDev] = React.useState(true);
  globalThis.__DEV__ = dev;
  return (
    <div>
      <p className="soft">This is the {dev ? 'debug' : 'release'} build.</p>
      <div className="card">{typeof Settings === 'function' ? <Settings key={String(dev)} /> : null}</div>
      <button onClick={() => setDev(!dev)}>Switch to {dev ? 'release' : 'debug'}</button>
    </div>
  );
}`,
        checks: [
          {
            name: 'A debug build uses the test server and has the button',
            run: async (t) => {
              await t.render();
              const text = await t.text();
              t.expect(text.includes('localhost'), `In a debug build the screen says “${text}”. It should use the test server.`);
              t.expect((await t.count('css:button')) === 1, 'The “Add fake books” button is missing in the debug build.');
            },
          },
          {
            name: 'A release build uses the real server and has no button',
            run: async (t) => {
              await t.eval('globalThis.__DEV__ = false');
              await t.render();
              const text = await t.text();
              t.expect(text.includes('api.library.example'), `In a release build the screen says “${text}”. It should use the real server.`);
              t.expect((await t.count('css:button')) === 0, 'In a release build people can see the “Add fake books” button.');
            },
          },
        ],
      },
      passed: 'Both builds are right. One value, `__DEV__`, decides, so nobody has to remember to change a line before a release.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself: break the circle',
      task: 'A museum app shows the price of 2 tickets as `undefined 6`. `cart.js` needs `label.js`, and `label.js` needs `cart.js`. Fix it with a third file, `money.js`, that holds `CURRENCY`. Then `run(\'cart.js\').total(2)` must give `€ 6`, no file may need a file that is waiting for it, and `money.js` must be the only file that sets the `€`.',
      file: 'index.bundle (three small files)',
      starter: `// define(name, body) puts a file in the bundle.
// Inside it, require(name) asks for another file.

define('cart.js', (require, exports) => {
  const label = require('label.js');
  exports.CURRENCY = '€';
  exports.total = (count) => label.PREFIX + count * 3;
});

define('label.js', (require, exports) => {
  const cart = require('cart.js');
  exports.PREFIX = cart.CURRENCY + ' ';
});
`,
      answer: `define('money.js', (require, exports) => {
  exports.CURRENCY = '€';
});

define('label.js', (require, exports) => {
  const money = require('money.js');
  exports.PREFIX = money.CURRENCY + ' ';
});

define('cart.js', (require, exports) => {
  const label = require('label.js');
  exports.total = (count) => label.PREFIX + count * 3;
});
`,
      alts: [
        `define('cart.js', function (require, exports) {
  exports.total = function (count) {
    const { PREFIX } = require('label.js');
    return \`\${PREFIX}\${count * 3}\`;
  };
});
define('label.js', function (require, exports) {
  const { CURRENCY } = require('money.js');
  exports.PREFIX = \`\${CURRENCY} \`;
});
define('money.js', function (require, exports) {
  exports.CURRENCY = '€';
});`,
      ],
      wrong: [
        // Only moves a line. It works from one side, and the circle is still there.
        `define('cart.js', (require, exports) => {
  exports.CURRENCY = '€';
  const label = require('label.js');
  exports.total = (count) => label.PREFIX + count * 3;
});
define('label.js', (require, exports) => {
  const cart = require('cart.js');
  exports.PREFIX = cart.CURRENCY + ' ';
});`,
        // Types the sign two times.
        `define('money.js', (require, exports) => {
  exports.CURRENCY = '€';
});
define('cart.js', (require, exports) => {
  const label = require('label.js');
  exports.total = (count) => label.PREFIX + count * 3;
});
define('label.js', (require, exports) => {
  exports.PREFIX = '€ ';
});`,
      ],
      hints: [
        'Look at who needs what: `label.js` only needs `CURRENCY`. It doesn’t need the rest of `cart.js`.',
        'Make the new file: `define(\'money.js\', (require, exports) => { exports.CURRENCY = \'€\'; });`',
        'In `label.js`, ask for `money.js` instead of `cart.js`. Then remove `CURRENCY` from `cart.js`.',
      ],
      run: {
        env: 'web',
        support: MINI_METRO,
        preview: `
function Preview() {
  let price;
  try {
    price = String(run('cart.js').total(2));
  } catch (error) {
    price = error.message;
  }
  return (
    <div>
      <div className="card">2 museum tickets: <strong>{price}</strong></div>
      <p className="soft">Files started in this order: {order.join(', ')}</p>
      {circles.length
        ? <p className="bad">Require cycle: {circles[0]}</p>
        : <p className="good">No circle.</p>}
    </div>
  );
}`,
        checks: [
          {
            name: 'Two tickets cost “€ 6”',
            run: async (t) => {
              const price = await t.eval("run('cart.js').total(2)");
              t.expect(!String(price).includes('undefined'), `The price is “${price}”. When \`label.js\` asks for \`CURRENCY\`, that line in \`cart.js\` hasn’t run yet.`);
              t.expect(price === '€ 6', `The price is “${price}”. It should be “€ 6”.`);
            },
          },
          {
            name: 'No file needs a file that is waiting for it',
            run: async (t) => {
              await t.eval("run('cart.js').total(1)");
              const circles = (await t.eval('circles')) as string[];
              t.expect(circles.length === 0, `There is still a circle: ${circles[0]}. It may work today and break when the order changes.`);
            },
          },
          {
            name: 'It also works when label.js starts first',
            run: async (t) => {
              await t.eval("run('label.js')");
              const price = await t.eval("run('cart.js').total(2)");
              t.expect(price === '€ 6', `When another screen asks for label.js first, the price is “${price}”. It should be “€ 6”.`);
            },
          },
          {
            name: 'Only money.js decides the currency',
            run: async (t) => {
              const sign = await t.eval("run('money.js').CURRENCY");
              t.expect(sign === '€', `\`CURRENCY\` in money.js is “${String(sign)}”. It should be “€”.`);
              await t.eval("(run('money.js').CURRENCY = '£')");
              const price = await t.eval("run('cart.js').total(2)");
              t.expect(price === '£ 6', `We changed money.js to “£”, but the price is “${price}”. Another file still has its own “€”.`);
            },
          },
        ],
      },
      passed: 'The circle is gone. In your real files this is `export const CURRENCY` in `money.js`, and `import { CURRENCY } from \'./money\'` where you need it.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Show when a draft is saved', body: 'It was hard to see if drafts were saved while testing. Now we log it. The log is wrapped in `__DEV__`, so the store app stays quiet. **Tested on my phone, works.**' },
      file: 'NoteScreen.jsx',
      lang: 'jsx',
      diff: `
  export default function NoteScreen({ goBack }) {
    const [text, setText] = useState('');

    async function close() {
-     await saveDraft(text);
+     if (__DEV__) {
+       const id = await saveDraft(text);
+       console.log('Draft saved', id);
+     }
      goBack();
    }

    return <Editor text={text} onChange={setText} onClose={close} />;
  }`,
      bug: {
        line: ['const id = await saveDraft(text);', 'if (__DEV__) {'],
        why: 'The **saving** moved inside the `__DEV__` block, together with the log. In a release build that whole block is skipped.',
        miss: 'That line does the same in every build. Which work is now done only in a debug build?',
        missAt: {
          "console.log('Draft saved', id)": 'A log inside `__DEV__` is fine. What else is in that block?',
          'goBack();': 'Going back still happens in both builds. Look at what should happen before it.',
        },
      },
      questions: [
        {
          ask: 'Who gets hurt?',
          right: 2,
          options: [
            ['The team: their debug app gets slower', 'One extra log is nothing. And in debug everything still works.'],
            ['Nobody, because it was tested on a phone', 'It was tested with a debug build. That is the one build where this code works.'],
            ['Everyone with the store app: their notes are gone after they close the screen', 'In a release build `saveDraft` never runs. There is no error, so nobody notices until people complain.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 0,
          options: [
            ['Save first, always. Put only the `console.log` inside `if (__DEV__)`', 'Real work stays outside. Only the extra for developers goes inside.'],
            ['Set `__DEV__ = true` in the release build', 'That turns on slow developer checks for everybody. And React Native decides this value, not you.'],
            ['Call `saveDraft(text)` again after `goBack()`', 'Then debug saves two times, and the release save races with a closing screen.'],
          ],
        },
      ],
      takeaway: 'read every line inside `if (__DEV__)` and ask: **“is the app still right without this?”** Then try the change once in a release build.',
    },
  ],
  recap: {
    points: [
      'Metro follows your imports from `index.js`, changes each file into plain JS, and packs them into one bundle.',
      'In debug, the app gets JS from Metro, and Fast Refresh swaps what you change. In release, the app carries Hermes bytecode made at build time.',
      '`__DEV__` is `true` in debug and `false` in release. Never put real work behind it.',
      'When two files need each other, one of them sees an empty box. Move the shared value to a third file.',
      'Keep the source map of every release. Without it a crash report is only numbers.',
    ],
    explain: {
      ask: 'A tester says: “You fixed the text yesterday and I see it on your phone, but not on mine.” What do you say?',
      answer:
        'My phone runs a debug build. It gets its code from Metro on my computer, so it sees a change right after I save. Your phone runs a release build. Its code was turned into bytecode when we made that build, and it is packed inside the app. So your app can’t know about the fix. You need the next build, and then you will see it too.',
    },
    sources: [
      { title: 'Metro docs: Concepts', url: 'https://metrobundler.dev/docs/concepts' },
      { title: 'Metro docs: Bundling', url: 'https://metrobundler.dev/docs/bundling' },
      { title: 'Metro docs: Caching', url: 'https://metrobundler.dev/docs/caching' },
      { title: 'React Native docs: Using Hermes', url: 'https://reactnative.dev/docs/hermes' },
      { title: 'React Native docs: Fast Refresh', url: 'https://reactnative.dev/docs/fast-refresh' },
      { title: 'React Native docs: Debugging release builds', url: 'https://reactnative.dev/docs/debugging-release-builds' },
      { title: 'Hermes', url: 'https://hermesengine.dev/' },
    ],
    versions: 'Checked with React Native 0.89 and Metro 0.88. The newer Hermes V1 is the default engine since React Native 0.84.',
  },
};
