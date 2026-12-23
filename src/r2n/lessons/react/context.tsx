import { createContext, memo, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Btn, cn, Item, Phone, Row, Side } from '../../kit';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

type Lang = 'en' | 'fr';
const WORDS = { en: { hello: 'Hello', buy: 'Buy' }, fr: { hello: 'Bonjour', buy: 'Acheter' } };
/** Left gives a new object on every draw. Right gives plain text. */
const LangContext = createContext<Lang | { lang: Lang }>('en');

/** Counts draws after the first one, and lights up. It runs after each draw, so it never causes one. */
function Redraws() {
  const count = useRef(0);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    count.current += 1;
    const el = box.current;
    if (!el) return;
    el.textContent = `redraws: ${count.current}`;
    el.classList.remove('animate-flash');
    void el.offsetWidth;
    el.classList.add('animate-flash');
  });
  useEffect(() => {
    count.current = 0;
    if (box.current) box.current.textContent = 'redraws: 0';
  }, []);
  return <span ref={box} className="shrink-0 rounded-full border bg-card px-2 py-0.5 text-xs font-medium whitespace-nowrap text-foreground tabular-nums" />;
}
function Box({ name, note, reads, children }: { name: string; note?: string; reads?: boolean; children?: ReactNode }) {
  return (
    <div className={cn('grid min-w-0 gap-2 rounded-xl border p-2.5', reads ? 'border-info-line bg-info-bg text-info' : 'bg-card')}>
      <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:justify-between">
        <span className="min-w-0 text-sm">
          <span className="font-medium">{name}</span>
          {note && <span className="block text-xs opacity-85">{note}</span>}
        </span>
        <Redraws />
      </div>
      {children}
    </div>
  );
}
function Reader({ word }: { word: 'hello' | 'buy' }) {
  const value = useContext(LangContext);
  const lang = typeof value === 'string' ? value : value.lang;
  return <Box name={`“${WORDS[lang][word]}”`} note="Reads it" reads />;
}
/** `memo`: only draw again if a prop changes. Its props never change, so it never does. */
const Middle = memo(function Middle({ name, word }: { name: string; word: 'hello' | 'buy' }) {
  return (
    <Box name={name}>
      <Reader word={word} />
    </Box>
  );
});
const Page = () => (
  <>
    <Middle name="Header" word="hello" />
    <Middle name="Shop" word="buy" />
  </>
);

function Watch({ done }: WatchProps) {
  const [lang, setLang] = useState<Lang>('en');
  const [minute, setMinute] = useState(41);
  const [changed, setChanged] = useState(false);
  const clock = `9:${minute}`;
  return (
    <>
      <Row>
        <Btn
          variant={changed ? 'outline' : 'primary'}
          onClick={() => {
            setLang(lang === 'en' ? 'fr' : 'en');
            setChanged(true);
            if (minute > 42) done();
          }}
        >
          Change language
        </Btn>
        <Btn
          variant={changed ? 'primary' : 'outline'}
          onClick={() => {
            setMinute(minute + 1);
            if (changed && minute > 41) done();
          }}
        >
          Wait a minute
        </Btn>
      </Row>
      <div className="grid grid-cols-2 gap-3 sm:gap-6">
        <Side label="New object" tone="bad">
          <code className="font-mono text-[13px]">{'value={{ lang }}'}</code>
          <div className="grid gap-2 rounded-2xl border bg-muted/60 p-2">
            <span className="px-1 text-sm font-medium">App, {clock}</span>
            <LangContext value={{ lang }}>
              <Page />
            </LangContext>
          </div>
        </Side>
        <Side label="Plain text" tone="good">
          <code className="font-mono text-[13px]">{'value={lang}'}</code>
          <div className="grid gap-2 rounded-2xl border bg-muted/60 p-2">
            <span className="px-1 text-sm font-medium">App, {clock}</span>
            <LangContext value={lang}>
              <Page />
            </LangContext>
          </div>
        </Side>
      </div>
    </>
  );
}

function HelloView({ values, index, isLast }: CodeViewProps<{ follow: string }>) {
  const alone = values.follow === 'Hello alone';
  const tap = values.follow === 'Español';
  const word = alone ? 'Hello' : tap && isLast ? 'Hola' : 'Bonjour';
  const shown = tap || isLast;
  return (
    <Phone title={alone ? undefined : 'Travel'} label="Travel app" height={170}>
      {shown ? <Item title={word} sub={alone ? 'From the default value' : 'From the closest provider'} tone={isLast ? 'good' : undefined} /> : <p className="text-soft">{index === 0 ? 'Nothing drawn yet' : 'Drawing…'}</p>}
    </Phone>
  );
}

export const lesson: Lesson = {
  id: 'context',
  goal: 'share a value with components far below, and say exactly who draws again when it changes.',
  words: [
    ['Context', 'A named channel. A component high up puts a value in, and any component below can read it.'],
    ['Provider', 'The tag that puts the value in, like `<LangContext value={lang}>`.'],
    ['Default value', 'What readers get when there is no provider above them.'],
    ['Reader', 'A component that calls `useContext`. It draws again when the value changes.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Who draws again?',
      intro: 'An app shares its language with the blue boxes, deep inside. Press **Change language**. Then press **Wait a minute** a few times. The clock has nothing to do with the language, so watch the blue boxes.',
      View: Watch,
      takeaway: 'Context skips the middle: only the readers draw again. But on the left they also draw every minute, for nothing. `{{ lang }}` makes a **new object** on each draw, and React sees a new object as a new value.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A travel app says hello in your language. `Page` sits in the middle and knows nothing about languages. No prop is passed through it.',
      file: 'Travel.jsx',
      lang: 'jsx',
      code: `
const HELLO = { en: 'Hello', fr: 'Bonjour', es: 'Hola' };
const LangContext = createContext('en');

export default function App() {
  const [lang, setLang] = useState('fr');
  return (
    <LangContext value={lang}>
      <Page />
      <button onClick={() => setLang('es')}>Español</button>
    </LangContext>
  );
}

function Page() {
  return <Hello />;
}

function Hello() {
  const lang = useContext(LangContext);
  return <h1>{HELLO[lang]}</h1>;
}`,
      controls: { follow: choice('What to follow', ['First draw', 'Español', 'Hello alone']) },
      frames: ({ follow }) => {
        if (follow === 'Hello alone') {
          return [
            { at: "createContext('en')", say: 'This time we draw only `Hello`, for example in a test. There is no `App` around it. The channel still has its **default value**: `en`.', vars: { 'provider above': 'none' } },
            { at: 'useContext(LangContext)', say: '`Hello` looks up for a provider. There is none. So it gets the default value from `createContext`.', vars: { 'provider above': 'none', lang: "'en'" } },
            { at: '<h1>{HELLO[lang]}', say: 'It says “Hello”. A good default means a component doesn’t break when it is used alone.', vars: { 'provider above': 'none', lang: "'en'" } },
          ];
        }
        if (follow === 'Español') {
          return [
            { at: "setLang('es')", say: 'You tap **Español**. This is normal state. Context doesn’t store anything by itself, it only passes the value on.', vars: { 'lang in App': "'fr'" } },
            { at: "useState('fr')", say: '`App` draws again with the new state.', vars: { 'lang in App': "'es'" } },
            { at: '<LangContext value={lang}>', say: 'The provider gets a different value than last time. So React marks every reader below: **draw this again**.', vars: { 'lang in App': "'es'", 'value changed': 'yes' } },
            { at: 'return <Hello />', say: '`Page` draws because its parent drew. It has no idea that the language changed, and it doesn’t need to.', vars: { 'lang in App': "'es'" } },
            { at: 'useContext(LangContext)', say: '`Hello` reads the channel and gets the new value.', vars: { 'lang in App': "'es'", 'lang in Hello': "'es'" } },
            { at: '<h1>{HELLO[lang]}', say: 'The person now reads “Hola”.', vars: { 'lang in Hello': "'es'" } },
          ];
        }
        return [
          { at: "createContext('en')", say: 'We make the channel once, outside every component. `en` is only for readers that have no provider above them.', vars: { default: "'en'" } },
          { at: "useState('fr')", say: 'The language lives in normal state, high up in `App`.', vars: { default: "'en'", 'lang in App': "'fr'" } },
          { at: '<LangContext value={lang}>', say: 'This tag is the **provider**. Everything inside it can read the value `fr`, no matter how deep it is.', vars: { 'lang in App': "'fr'" } },
          { at: 'return <Hello />', say: '`Page` draws `Hello`. Look: it passes nothing.', vars: { 'lang in App': "'fr'" } },
          { at: 'useContext(LangContext)', say: '`Hello` looks up, finds the **closest** provider above it, and takes its value.', vars: { 'lang in App': "'fr'", 'lang in Hello': "'fr'" } },
          { at: '<h1>{HELLO[lang]}', say: 'The person reads “Bonjour”.', vars: { 'lang in Hello': "'fr'" } },
        ];
      },
      View: HelloView,
      more: {
        title: 'Older code looks a bit different',
        body: 'Before React 19 the provider was written as `<LangContext.Provider value={lang}>`. It does the same, and it still works. You will see it in a lot of code. In React 19 the short form is enough.',
        code: `// before React 19
<LangContext.Provider value={lang}>
  <Page />
</LangContext.Provider>`,
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: '`Label` shows the colour it reads with `useContext(Color)`.',
      code: `
const Color = createContext('grey');

function App() {
  return (
    <div>
      <Color value="green">
        <Label />
        <Color value="blue">
          <Label />
        </Color>
      </Color>
      <Label />
    </div>
  );
}`,
      questions: [
        {
          ask: 'What do the three labels say, from top to bottom?',
          right: 1,
          options: [
            ['green, green, green', 'Each label takes the **closest** provider above it. The second one has a closer one, and the third has none.'],
            ['green, blue, grey', 'The closest provider wins. Outside every provider you get the default value.'],
            ['green, blue, green', 'The last label comes after the closing tag, so it is outside. It gets the default.'],
          ],
        },
        {
          ask: 'Someone deletes `value="green"` but leaves the `<Color>` tag. What does the first label say?',
          right: 2,
          options: [
            ['grey, the default', 'The default is only for readers with **no provider at all**. Here there is one, and it gives nothing.'],
            ['blue, from the other provider', 'Readers look up, not down. The blue one is not above the first label.'],
            ['Nothing, because the value is `undefined`', 'A provider without `value` gives `undefined`. It doesn’t fall back to the default.'],
          ],
        },
        {
          ask: '`Label` is wrapped in `memo`, which skips a draw when the props are the same. The colour changes from green to red. What happens?',
          right: 0,
          options: [
            ['The label draws again and turns red', '`memo` only looks at props. A changed context value always reaches its readers.'],
            ['The label stays green, `memo` blocks it', '`memo` can’t block context. Otherwise the screen would show old values.'],
            ['Every component inside the provider draws again', 'Only the readers have to. The ones in between can be skipped.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A running app shows distances in kilometres or miles. `Run` reads the unit from context. Fill the gaps, then tap **Use miles** in the preview.',
      file: 'Runs.jsx',
      lang: 'jsx',
      code: `
import { createContext, useContext, useState } from 'react';

const UnitContext = [[make]]('km');

function Run({ km }) {
  const unit = [[read]](UnitContext);
  const far = unit === 'km' ? km : (km * 0.62).toFixed(1);
  return <li>{far} {unit}</li>;
}

export default function Runs() {
  const [unit, setUnit] = useState('km');
  return (
    <UnitContext value={[[value]]}>
      <ul>
        <Run km={5} />
        <Run km={10} />
      </ul>
      <button onClick={() => setUnit('miles')}>Use miles</button>
    </UnitContext>
  );
}`,
      gaps: {
        make: {
          answer: 'createContext',
          hint: 'Which function makes a new channel? Look at the import line.',
          say: (v) => (v === 'useContext' ? 'That one **reads** a channel. Here we make one.' : undefined),
        },
        read: {
          answer: 'useContext',
          alts: ['React.use'],
          hint: 'Which hook reads a channel?',
          say: (v) => (v === 'createContext' ? 'That one **makes** a channel. Here we read it.' : undefined),
        },
        value: {
          answer: 'unit',
          hint: 'What should the readers get? The unit from the state.',
          say: (v) =>
            /^["'`]/.test(v)
              ? 'That is always the same text, so the button would change nothing. Give the value from the state.'
              : /^\{/.test(v)
                ? 'That is an object. The readers expect the unit itself.'
                : undefined,
        },
      },
      wrong: { make: 'createContext', read: 'useContext', value: "'km'" },
      run: {
        env: 'web',
        checks: [
          {
            name: 'It starts in kilometres',
            run: async (t) => {
              await t.render();
              const rows = await t.texts('li');
              t.expect(rows.join(' | ') === '5 km | 10 km', `The rows say “${rows.join('” and “')}”. They should say “5 km” and “10 km”.`);
            },
          },
          {
            name: 'The button changes every row',
            run: async (t) => {
              await t.render();
              await t.click('Use miles');
              const rows = await t.texts('li');
              t.expect(rows.join(' | ') === '3.1 miles | 6.2 miles', `After tapping, the rows say “${rows.join('” and “')}”. They should say “3.1 miles” and “6.2 miles”.`);
            },
          },
        ],
      },
      passed: 'It works. The button changes one state, and every reader follows. No row got a `unit` prop.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'A museum guide talks to you. Make `VoiceContext` with the default value `quiet`. `App` keeps the voice in state, starting at `normal`, and gives it to everything inside. The button **Louder** makes it `loud`. `Volume` reads the context and shows `Voice: normal`. Don’t pass any props to `Room`.',
      file: 'Museum.jsx',
      starter: `import { createContext, useContext, useState } from 'react';

// 1. make VoiceContext

export function Volume() {
  // 2. read the voice
  return <p>Voice: ?</p>;
}

function Room() {
  return <Volume />;
}

export default function App() {
  // 3. remember the voice, and put a provider around everything
  return (
    <div>
      <Room />
      <button>Louder</button>
    </div>
  );
}
`,
      answer: `import { createContext, useContext, useState } from 'react';

const VoiceContext = createContext('quiet');

export function Volume() {
  const voice = useContext(VoiceContext);
  return <p>Voice: {voice}</p>;
}

function Room() {
  return <Volume />;
}

export default function App() {
  const [voice, setVoice] = useState('normal');
  return (
    <VoiceContext value={voice}>
      <Room />
      <button onClick={() => setVoice('loud')}>Louder</button>
    </VoiceContext>
  );
}
`,
      alts: [
        `import * as React from 'react';
const VoiceContext = React.createContext('quiet');
const Volume = () => <p>{\`Voice: \${React.use(VoiceContext)}\`}</p>;
const Room = () => <section><Volume /></section>;
export default function App() {
  const [isLoud, setIsLoud] = React.useState(false);
  return (
    <div>
      <VoiceContext.Provider value={isLoud ? 'loud' : 'normal'}><Room /></VoiceContext.Provider>
      <button onClick={() => setIsLoud(true)}>Louder</button>
    </div>
  );
}`,
      ],
      wrong: [
        `import { createContext, useContext, useState } from 'react';
const VoiceContext = createContext('quiet');
function Volume() {
  const voice = useContext(VoiceContext);
  return <p>Voice: {voice}</p>;
}
function Room() { return <Volume />; }
export default function App() {
  const [voice, setVoice] = useState('normal');
  return (
    <div>
      <Room />
      <button onClick={() => setVoice('loud')}>Louder</button>
    </div>
  );
}`,
        `import { createContext, useContext, useState } from 'react';
const VoiceContext = createContext();
function Volume() {
  const voice = useContext(VoiceContext);
  return <p>Voice: {voice}</p>;
}
function Room() { return <Volume />; }
export default function App() {
  const [voice, setVoice] = useState('normal');
  return (
    <VoiceContext value={voice}>
      <Room />
      <button onClick={() => setVoice('loud')}>Louder</button>
    </VoiceContext>
  );
}`,
      ],
      hints: [
        'Make the channel outside every component: `const VoiceContext = createContext(\'quiet\');`',
        'In `Volume`, read it with `const voice = useContext(VoiceContext);` and show `{voice}`.',
        'In `App`, add `const [voice, setVoice] = useState(\'normal\');` and call `setVoice(\'loud\')` in the button.',
        'Replace the outer `<div>` in `App` with `<VoiceContext value={voice}>`, and close it with `</VoiceContext>`.',
      ],
      run: {
        env: 'web',
        checks: [
          {
            name: 'Volume shows the voice from App',
            run: async (t) => {
              await t.render();
              const text = await t.text('p');
              t.expect(text !== 'Voice: quiet', 'It says “Voice: quiet”. That is the default, so Volume found no provider above it. Put the provider around Room.');
              t.expect(text === 'Voice: normal', `It says “${text}”. It should say “Voice: normal”.`);
            },
          },
          {
            name: 'Louder makes it loud',
            run: async (t) => {
              await t.render();
              await t.click('Louder');
              const text = await t.text('p');
              t.expect(text === 'Voice: loud', `After tapping Louder it says “${text}”. It should say “Voice: loud”.`);
            },
          },
          {
            name: 'Alone, without App, Volume says quiet',
            run: async (t) => {
              await t.render('Volume');
              const text = await t.text('p');
              t.expect(text === 'Voice: quiet', `We drew Volume without App. It says “${text}”. With the right default value it says “Voice: quiet”.`);
            },
          },
        ],
      },
      passed: 'All checks pass. `Room` never heard about the voice, and it still ends up in the right place.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Share the user through context', body: 'No more passing `user` through every layer. The product rows are wrapped in `memo`, so typing in the search field **stays fast**.' },
      file: 'Shop.jsx',
      lang: 'jsx',
      diff: `
+ const UserContext = createContext(null);

  export default function Shop({ user, signOut }) {
    const [search, setSearch] = useState('');
    return (
-     <div>
+     <UserContext value={{ user, signOut }}>
        <Search text={search} onChange={setSearch} />
-       <Products user={user} />
+       <Products />
-     </div>
+     </UserContext>
    );
  }

+ const Row = memo(function Row({ product }) {
+   const { user } = useContext(UserContext);
+   return <Price product={product} member={user.isMember} />;
+ });`,
      bug: {
        line: 'value={{ user, signOut }}',
        why: '`{ user, signOut }` is written inside the draw, so every draw makes a **new object**. For React that is a new value, and all readers draw again.',
        miss: 'That line is fine. Think about what happens when someone types one letter: `Shop` draws again. What is new each time?',
        missAt: {
          'createContext(null)': '`null` is a normal default when there is no good one. And it is made only once, outside the component.',
          'memo(function Row': '`memo` is written correctly. But it only looks at props. What else can make `Row` draw?',
          'useContext(UserContext)': 'Reading context here is fine. Look at **what** the provider hands out.',
          'useState(': 'This state was already there. It makes `Shop` draw on every letter, and that matters. Which new line suffers from it?',
        },
      },
      questions: [
        {
          ask: 'The shop shows 200 rows. Someone types “milk” in the search field. What happens?',
          right: 2,
          options: [
            ['Nothing special, `memo` skips the rows', '`memo` compares props. These rows get their news from context, and `memo` can’t stop that.'],
            ['The rows draw once, when they stop typing', 'Each letter changes `search`, so `Shop` draws four times. Each time it makes a new object.'],
            ['All 200 rows draw again for each letter, and typing can feel slow', 'Four letters, four new objects, 800 row draws. On an older phone the letters appear late.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 0,
          options: [
            ['Keep the same object with `useMemo(() => ({ user, signOut }), [user, signOut])`', 'Now the object only changes when one of the two changes. Typing leaves it alone.'],
            ['Wrap `Products` in `memo` too', 'The rows would still draw. They read the context themselves.'],
            ['Move `{ user, signOut }` to a variable on the line above', 'It would still be made again on every draw. Where you write it inside the component doesn’t matter.'],
          ],
        },
      ],
      takeaway: 'look at `value={...}` and ask: **“is this a new object on every draw?”** Two curly brackets in a row are a good clue. If the project uses the React Compiler, it can keep the object for you.',
    },
  ],
  recap: {
    points: [
      '`createContext` makes the channel, `<Context value={...}>` puts a value in, `useContext` reads it.',
      'A reader takes the **closest** provider above it. With no provider at all, it gets the default value.',
      'When the value changes, all readers draw again. `memo` can’t stop that.',
      'A new object on every draw counts as a new value. Keep it with `useMemo`, or share a plain value.',
      'Context only passes a value on. The value itself lives in normal state.',
    ],
    explain: {
      ask: 'A teammate asks: “We use memo everywhere. Why does the whole list still draw when I type?” What do you say?',
      answer:
        'memo only compares props. Our rows also read a context, and a changed context value always gets through. The provider writes its object inside the component, so each letter you type makes a new object, and React thinks the value changed. If we keep the same object with useMemo, the rows stay quiet until the user really changes.',
    },
    sources: [
      { title: 'React docs: useContext', url: 'https://react.dev/reference/react/useContext' },
      { title: 'React docs: createContext', url: 'https://react.dev/reference/react/createContext' },
      { title: 'React docs: Passing data deeply with context', url: 'https://react.dev/learn/passing-data-deeply-with-context' },
    ],
    versions: '`<LangContext value={...}>` works since React 19. In React 18 and older, write `<LangContext.Provider value={...}>`.',
  },
};
