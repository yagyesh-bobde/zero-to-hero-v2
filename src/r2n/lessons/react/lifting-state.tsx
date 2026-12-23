import { useState } from 'react';
import { spy } from '../../engine/driver';
import { Btn, Choice, cn, Phone, Side, Sides } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

const PLACES = ['In each part', 'In the parent'] as const;
type Place = (typeof PLACES)[number];

function Watch({ done }: WatchProps) {
  const [place, setPlace] = useState<Place>('In each part');
  const [big, setBig] = useState(false);
  const [small, setSmall] = useState(false);
  const [seen, setSeen] = useState<Place[]>([]);
  const isShared = place === 'In the parent';
  const disagree = big !== small;

  const press = (part: 'big' | 'small') => {
    const now = part === 'big' ? big : small;
    if (isShared || part === 'big') setBig(!now);
    if (isShared || part === 'small') setSmall(!now);
    const next = [...seen, place];
    setSeen(next);
    if (PLACES.every((p) => next.includes(p))) done();
  };
  const box = (name: string, value: boolean | null, tone: string, note: string) => (
    <div className={cn('grid min-h-[74px] content-center rounded-xl border px-3 py-2 text-center transition-colors', tone)}>
      <span className="text-sm font-medium">{name}</span>
      <span className="font-mono text-[13px]">{value === null ? 'no state' : `isPlaying: ${value}`}</span>
      <span className="text-xs opacity-85">{note}</span>
    </div>
  );
  const own = disagree ? 'border-bad-line bg-bad-bg text-bad' : 'border-warn-line bg-warn-bg text-warn';
  const given = 'border-info-line bg-info-bg text-info';
  return (
    <Sides>
      <Side label="What a listener sees">
        <Phone title="Night radio" label="Radio app" height={258}>
          <div className="grid flex-1 place-items-center content-center gap-2 rounded-xl bg-muted">
            <span className="text-sm font-medium">{big ? '♪ Playing' : 'Silent'}</span>
            <Btn variant="primary" aria-label={`Big player: ${big ? 'Pause' : 'Play'}`} onClick={() => press('big')}>
              {big ? 'Pause' : 'Play'}
            </Btn>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5">
            <span className="min-w-0">
              <span className="block text-[13px] font-medium">Mini player</span>
              <span className="block text-xs text-soft">{small ? '♪ Playing' : 'Silent'}</span>
            </span>
            <Btn size="sm" aria-label={`Mini player: ${small ? 'Pause' : 'Play'}`} onClick={() => press('small')}>
              {small ? 'Pause' : 'Play'}
            </Btn>
          </div>
        </Phone>
      </Side>
      <Side label="Who remembers what">
        <Choice
          label="Where does `isPlaying` live?"
          options={PLACES}
          value={place}
          onChange={(next) => {
            setPlace(next);
            setBig(false);
            setSmall(false);
          }}
        />
        {box('Screen (the parent)', isShared ? big : null, isShared ? 'border-good-line bg-good-bg text-good' : 'border-dashed text-soft', isShared ? 'the only copy' : 'knows nothing')}
        <p className="text-center text-sm text-soft">{isShared ? '↓ passes the value down, ↑ hears about taps' : 'nothing goes up or down'}</p>
        <div className="grid grid-cols-2 gap-2">
          {box('Big player', big, isShared ? given : own, isShared ? 'given' : 'its own copy')}
          {box('Mini player', small, isShared ? given : own, isShared ? 'given' : 'its own copy')}
        </div>
        <p aria-live="polite" className={cn('min-h-12 text-[15px]', disagree ? 'font-medium text-bad' : 'text-soft')}>
          {disagree ? 'Is the radio on or off? The two players don’t agree.' : isShared ? 'One value, so the two players can’t disagree.' : 'Tap one of the two Play buttons.'}
        </p>
      </Side>
    </Sides>
  );
}

export const lesson: Lesson = {
  id: 'lifting-state',
  goal: 'keep one shared value in the right component, so two parts of a screen never disagree.',
  words: [
    ['Lifting state up', 'Moving state from a child to its parent, so more than one child can use it.'],
    ['One source of truth', 'For each value, there is exactly one place that owns it. Everyone else gets it from there.'],
    ['Controlled', 'A component that doesn’t keep its own copy. It shows the value it is given, and reports what people do.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Two players, one radio',
      intro: 'Tap **Play** in one of the players and look at the other one. Then move the state to **the parent**, and try again.',
      View: Watch,
      takeaway: 'Two copies of one fact will disagree sooner or later. So keep it **once**, in the parent of both. The parent passes the value down, and the children call a function when someone taps. This is called **lifting state up**.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'Two friends split a bill. The text field changes the amount, and another part needs it too. So neither of them owns it: the parent does.',
      file: 'SplitBill.jsx',
      lang: 'jsx',
      code: `
function Amount({ value, onChange }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function Share({ amount }) {
  return <p>Each pays {Number(amount) / 2} coins</p>;
}

export default function SplitBill() {
  const [amount, setAmount] = useState('');
  return (
    <div>
      <Amount value={amount} onChange={setAmount} />
      <Share amount={amount} />
    </div>
  );
}`,
      controls: { typed: choice('Someone types', ['4', '7', '8']) },
      frames: ({ typed }) => {
        const half = Number(typed) / 2;
        const before = { "amount (in the parent)": "''" };
        const after = { "amount (in the parent)": `'${typed}'` };
        return [
          { at: "useState('')", say: 'The amount lives in the parent, because **two** children need it. This is the only copy.', vars: before },
          { at: ['<Amount value', '<Share amount'], say: 'The parent gives the value to both. `Amount` also gets a function to call when the text should change.', vars: before },
          { at: 'value={value}', say: 'The field shows what it is given. A field with a `value` is called **controlled**: it can’t show anything else.', vars: before },
          { at: 'onChange={(e)', say: `Someone types ${typed}. The field doesn’t keep it. It calls \`onChange\` and tells the parent: “they want ${typed}”.`, vars: { ...before, 'e.target.value': `'${typed}'` } },
          { at: "useState('')", say: `That function is \`setAmount\`. So the parent’s state is now “${typed}”, and the parent draws again.`, vars: after },
          { at: ['value={value}', 'Each pays'], say: `Both children get the new value in the same draw. The field shows ${typed}, and the text says ${half} coins each.`, vars: after },
        ];
      },
      View: ({ values, index }) => {
        const shown = index >= 5 ? values.typed : '';
        return (
          <div className="grid gap-2.5 rounded-2xl border bg-card p-4">
            <span className="text-sm font-medium text-soft">On the screen</span>
            <div key={`field${shown}`} className={cn('flex min-h-10 items-center rounded-lg border px-3 font-mono text-sm', shown && 'animate-flash')}>
              {shown || <span className="text-soft">(empty)</span>}
            </div>
            <p key={`text${shown}`} className={cn('-ml-1 w-fit rounded px-1 text-[15px]', shown && 'animate-flash')}>
              Each pays {Number(shown) / 2} coins
            </p>
          </div>
        );
      },
      more: {
        title: 'How high should I lift it?',
        body: 'To the closest parent of everyone who needs the value, and no higher. If only one component needs it, leave it there. State that sits too high makes a big part of the screen draw again for every small change, and it makes the code harder to follow.',
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'What happens when someone types in this field?',
          code: `function NameField() {
  const [name, setName] = useState('Ada');
  return <input value={name} />;
}`,
          right: 1,
          options: [
            ['It works, and `name` changes by itself', 'React never changes state for you. Something has to call `setName`.'],
            ['Nothing. The field keeps saying “Ada”', '`value` says: always show `name`. Nobody changes `name`, so the letters don’t stay. React also warns about this while you develop.'],
            ['The text changes, but `name` stays “Ada”', 'That is how a field works when you leave out `value`. With `value`, React puts “Ada” back.'],
          ],
        },
        {
          ask: 'A search field and a list of results sit next to each other in `Screen`. The list must follow the text. Where do you keep the text?',
          right: 2,
          options: [
            ['In the search field, because people type there', 'Then the list can’t see it. State is private, also for the component next door.'],
            ['In both, and copy it over when it changes', 'Now there are two copies. One day somebody forgets the copying, and they disagree.'],
            ['In `Screen`', 'It is the closest parent of both. It passes the text to the field and to the list.'],
          ],
        },
        {
          ask: 'A menu button remembers if its menu is open. Nothing else on the screen cares. What should you do?',
          right: 0,
          options: [
            ['Leave the state in the button', 'Lift state only when somebody else needs it. Close by is easier to read.'],
            ['Lift it to the top of the app, to be safe', 'Then the whole app draws again each time a menu opens, and every layer has to pass it down.'],
            ['Give the button and its parent both a copy', 'Two copies of one fact is the problem we want to avoid.'],
          ],
        },
        {
          ask: '`Amount` is the text field from the last step. You type 5 in this one. What happens?',
          code: `<Amount
  value={amount}
  onChange={(text) => setAmount('9')}
/>`,
          right: 1,
          options: [
            ['The field shows 5, and the parent has 9', 'The field has no copy of its own. It can only show what the parent gives it.'],
            ['The field and the parent both say 9', 'The parent decides. That is the power of a controlled field: you can fix or refuse what is typed.'],
            ['An error, because 5 isn’t 9', 'The parent may ignore what the child reports. That is allowed, and sometimes useful.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'One lamp on the stairs, two switches: one upstairs, one downstairs. Both must work, and both must show the same thing. The lamp’s state is in the parent already.',
      file: 'Stairs.jsx',
      lang: 'jsx',
      code: `
import { useState } from 'react';

function Switch({ place, isOn, onToggle }) {
  return (
    <button onClick={[[report]]}>
      {place}: {isOn ? 'on' : 'off'}
    </button>
  );
}

export default function Stairs() {
  const [isOn, setIsOn] = useState(false);
  const toggle = () => setIsOn(!isOn);
  return (
    <div>
      <Switch place="Up" isOn={isOn} onToggle={toggle} />
      <Switch
        place="Down"
        isOn={[[value]]}
        onToggle={[[news]]}
      />
    </div>
  );
}`,
      gaps: {
        report: {
          answer: 'onToggle',
          alts: ['() => onToggle()'],
          hint: 'The switch owns nothing. On a tap, it uses the function it was given.',
          say: (v) =>
            v === 'onToggle()'
              ? 'With `()` it runs while React draws, not on a tap. That changes the state, which draws again, and so on forever. Hand over the function itself.'
              : /setIsOn|^toggle/.test(v)
                ? '`Switch` can’t see that. It only knows its three props.'
                : undefined,
        },
        value: {
          answer: 'isOn',
          hint: 'Both switches show the same lamp. What does the first one get?',
          say: (v) => (/^(true|false)$/.test(v) ? 'Then this switch always says the same. Give it the real value from the parent.' : undefined),
        },
        news: {
          answer: 'toggle',
          alts: ['() => setIsOn(!isOn)', '() => toggle()'],
          hint: 'What should run when someone taps the switch downstairs? The first switch has it too.',
          say: (v) => (v === 'setIsOn' ? 'Close. But `setIsOn` needs the new value, and the switch doesn’t send one. `toggle` works it out.' : v === 'toggle()' ? 'With `()` you call it right away, while drawing. Pass the function itself.' : undefined),
        },
      },
      wrong: { report: 'onToggle', value: 'false', news: 'toggle' },
      run: {
        env: 'web',
        checks: [
          {
            name: 'The switch upstairs changes both',
            run: async (t) => {
              await t.render();
              await t.click('css:button:nth-of-type(1)');
              const text = (await t.texts('button')).join(', ');
              t.expect(text === 'Up: on, Down: on', `After a tap upstairs the switches say “${text}”. Both should be on.`);
            },
          },
          {
            name: 'The switch downstairs changes both',
            run: async (t) => {
              await t.render();
              await t.click('css:button:nth-of-type(1)');
              await t.click('css:button:nth-of-type(2)');
              const text = (await t.texts('button')).join(', ');
              t.expect(text === 'Up: off, Down: off', `On upstairs, then a tap downstairs. The switches say “${text}”. Both should be off.`);
            },
          },
        ],
      },
      passed: 'One lamp, one state, two switches. The value goes down, and the taps go up.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Book a table. Write `Stepper`, which gets `label`, `value` and `onChange`. It shows `Kids: 0` and a button **Add Kids**, which calls `onChange` with the new number. It keeps **no state**. Then write `Booking`: one stepper for `Adults` (starts at 1), one for `Kids` (starts at 0), the text `People: 1`, and a **Reset** button that brings the start values back.',
      file: 'Booking.jsx',
      starter: `import { useState } from 'react';

function Stepper({ label, value, onChange }) {
  // 1. show the value, and report a new one
}

export default function Booking() {
  // 2. own both numbers

  return (
    <div>
      {/* 3. two steppers, the total, and Reset */}
    </div>
  );
}
`,
      answer: `import { useState } from 'react';

function Stepper({ label, value, onChange }) {
  return (
    <p>
      {label}: {value}{' '}
      <button onClick={() => onChange(value + 1)}>Add {label}</button>
    </p>
  );
}

export default function Booking() {
  const [adults, setAdults] = useState(1);
  const [kids, setKids] = useState(0);

  return (
    <div>
      <Stepper label="Adults" value={adults} onChange={setAdults} />
      <Stepper label="Kids" value={kids} onChange={setKids} />
      <h2>People: {adults + kids}</h2>
      <button onClick={() => { setAdults(1); setKids(0); }}>
        Reset
      </button>
    </div>
  );
}
`,
      alts: [
        `import { useState } from 'react';
const start = { Adults: 1, Kids: 0 };
const Stepper = (props) => (
  <div>
    <button onClick={() => { const next = props.value + 1; props.onChange(next); }}>{'Add ' + props.label}</button>
    <span>{\`\${props.label}: \${props.value}\`}</span>
  </div>
);
const Booking = () => {
  const [people, setPeople] = useState(start);
  return (
    <main>
      <strong>{\`People: \${people.Adults + people.Kids}\`}</strong>
      {Object.keys(people).map((who) => (
        <Stepper key={who} label={who} value={people[who]} onChange={(n) => setPeople({ ...people, [who]: n })} />
      ))}
      <button onClick={() => setPeople(start)}>Reset</button>
    </main>
  );
};
export default Booking;`,
      ],
      wrong: [
        `import { useState } from 'react';
function Stepper({ label, value, onChange }) {
  return <p>{label}: {value} <button onClick={() => onChange(value + 1)}>Add {label}</button></p>;
}
export default function Booking() {
  const [adults, setAdults] = useState(1);
  const [kids, setKids] = useState(0);
  return (
    <div>
      <Stepper label="Adults" value={adults} onChange={setAdults} />
      <Stepper label="Kids" value={kids} onChange={setKids} />
      <h2>People: {adults + kids}</h2>
      <button onClick={() => setKids(0)}>Reset</button>
    </div>
  );
}`,
        `import { useState } from 'react';
function Stepper({ label, value, onChange }) {
  const [count, setCount] = useState(value);
  return <p>{label}: {count} <button onClick={() => { setCount(count + 1); onChange(count + 1); }}>Add {label}</button></p>;
}
export default function Booking() {
  const [adults, setAdults] = useState(1);
  const [kids, setKids] = useState(0);
  return (
    <div>
      <Stepper label="Adults" value={adults} onChange={setAdults} />
      <Stepper label="Kids" value={kids} onChange={setKids} />
      <h2>People: {adults + kids}</h2>
      <button onClick={() => { setAdults(1); setKids(0); }}>Reset</button>
    </div>
  );
}`,
        `import { useState } from 'react';
function Stepper({ label, value }) {
  const [count, setCount] = useState(value);
  return <p>{label}: {count} <button onClick={() => setCount(count + 1)}>Add {label}</button></p>;
}
export default function Booking() {
  return (
    <div>
      <Stepper label="Adults" value={1} />
      <Stepper label="Kids" value={0} />
      <h2>People: 1</h2>
      <button>Reset</button>
    </div>
  );
}`,
      ],
      hints: [
        'The button in `Stepper` reports the new number: `onClick={() => onChange(value + 1)}`. No `useState` in there.',
        '`Booking` owns both: `const [adults, setAdults] = useState(1);` and `const [kids, setKids] = useState(0);`',
        'Connect them: `<Stepper label="Kids" value={kids} onChange={setKids} />`. The total is `{adults + kids}`.',
      ],
      run: {
        env: 'web',
        checks: [
          {
            name: 'Stepper reports, and keeps nothing itself',
            run: async (t) => {
              await t.render('Stepper', { label: 'Dogs', value: 4, onChange: spy('change') });
              t.expect((await t.text()).includes('Dogs: 4'), `We gave Stepper the label “Dogs” and the value 4. It shows “${await t.text()}”. We looked for “Dogs: 4”.`);
              await t.click('Add Dogs');
              const calls = await t.calls('change');
              t.expect(calls.length === 1 && calls[0][0] === 5, calls.length ? `After a tap, \`onChange\` got ${JSON.stringify(calls[0][0])}. It should get 5, the new number.` : 'After a tap, `onChange` was not called.');
              t.expect((await t.text()).includes('Dogs: 4'), 'We didn’t give Stepper a new value, but it changed its number anyway. It keeps its own copy. Show `value` only.');
            },
          },
          {
            name: 'The total follows both steppers',
            run: async (t) => {
              await t.render();
              t.expect((await t.text()).includes('People: 1'), 'At the start we looked for “People: 1”: one adult and no kids.');
              await t.click('Add Kids');
              await t.click('Add Kids');
              await t.click('Add Adults');
              const text = await t.text();
              t.expect(text.includes('Kids: 2') && text.includes('Adults: 2'), `We added 2 kids and 1 adult. The screen says “${text}”. We looked for “Kids: 2” and “Adults: 2”.`);
              t.expect(text.includes('People: 4'), 'There are 2 adults and 2 kids, but we don’t see “People: 4”.');
            },
          },
          {
            name: 'Reset changes what the steppers show',
            run: async (t) => {
              await t.render();
              await t.click('Add Kids');
              await t.click('Add Adults');
              await t.click('Reset');
              const text = await t.text();
              t.expect(text.includes('Adults: 1') && text.includes('Kids: 0') && text.includes('People: 1'), `We added a kid and an adult, then tapped Reset. The screen says “${text}”. We looked for “Adults: 1”, “Kids: 0” and “People: 1”. A stepper with its own copy doesn’t hear about the reset.`);
            },
          },
        ],
      },
      passed: 'All checks pass. The parent owns the numbers, so the total and the reset need no extra work.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Add a Save button to the recipe page', body: 'People can now save a recipe while they read it, not only from the list. The button switches right away. The counter at the top comes from the shared `savedIds`.' },
      file: 'RecipePage.jsx',
      lang: 'jsx',
      diff: `
  // the parent also shows a list with hearts, from savedIds
  function RecipePage({ recipe, savedIds, onToggleSave }) {
+   const [isSaved, setIsSaved] = useState(false);
+
    return (
      <div>
        <p>Saved recipes: {savedIds.length}</p>
        <h1>{recipe.name}</h1>
+       <button onClick={() => setIsSaved(!isSaved)}>
+         {isSaved ? 'Saved' : 'Save'}
+       </button>
        <p>{recipe.text}</p>
      </div>
    );
  }`,
      bug: {
        line: 'useState(false)',
        why: 'The parent already knows which recipes are saved. This line makes a **second copy** of that fact. It always starts at “not saved”, and nobody else hears when it changes.',
        miss: 'That line is fine. Look for a place where one fact gets a second home.',
        missAt: {
          'setIsSaved(!isSaved)': 'You are close. This only changes the private copy. Which line made that private copy?',
          'savedIds.length': 'This one uses the shared list, so it is right. That makes it a good clue: what does the new button use?',
          "isSaved ? 'Saved'": 'Showing the value is fine. Where does that value come from?',
        },
      },
      questions: [
        {
          ask: 'Someone taps **Save**, reads on, and goes back to the list. What do they see?',
          right: 1,
          options: [
            ['The recipe has a heart, and the counter went up', 'That needs the parent to know. The button never told it.'],
            ['No heart, and the counter is the same as before', 'The button said “Saved”, but only the page itself knew. When the page closes, that is gone too.'],
            ['Two hearts', 'Nothing was added twice. It was not added at all.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 0,
          options: [
            ['`const isSaved = savedIds.includes(recipe.id)`, and call `onToggleSave(recipe.id)` on a tap', 'It reads the one real list and reports the tap. No second copy, nothing to keep in step.'],
            ['Start with `useState(savedIds.includes(recipe.id))`', 'The first look is right now. But a tap still changes only the copy, so the list never hears about it.'],
            ['Call `onToggleSave` too, and keep the state', 'Better, but now two copies must stay the same forever. When the list changes somewhere else, this one is wrong.'],
          ],
        },
      ],
      takeaway: 'when a PR adds a `useState`, ask: **“does somebody else already know this?”** If a prop has the answer, use the prop.',
    },
  ],
  recap: {
    points: [
      'If two components need the same value, keep it in their closest parent.',
      'The value goes **down** as a prop. The news goes **up** by calling a function.',
      'Each fact has one owner. Two copies will disagree one day.',
      'A field with `value` is controlled: it needs an `onChange`, or nobody can type in it.',
      'If only one component needs the value, leave it there.',
    ],
    explain: {
      ask: 'A teammate asks: “Why can’t the search field keep its own text? It worked fine until we added the list.” What do you say?',
      answer:
        'As long as only the field needed the text, that was fine. Now the list needs it too, and it can’t look inside the field, because state is private. So we move the text to the closest parent of both. The parent gives the text to the field and to the list. When someone types, the field calls a function from the parent. There is one copy, so they always agree.',
    },
    sources: [
      { title: 'React docs: Sharing state between components', url: 'https://react.dev/learn/sharing-state-between-components' },
      { title: 'React docs: Choosing the state structure', url: 'https://react.dev/learn/choosing-the-state-structure' },
      { title: 'React docs: Controlled inputs', url: 'https://react.dev/reference/react-dom/components/input' },
    ],
  },
};
