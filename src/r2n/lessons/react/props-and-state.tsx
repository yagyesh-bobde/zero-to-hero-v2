import { useState } from 'react';
import { spy } from '../../engine/driver';
import { Btn, cn, Item, Log, Phone, Side, Sides, type LogLine } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

function Watch({ done }: WatchProps) {
  const [goal, setGoal] = useState(8);
  const [plain, setPlain] = useState(0); // what the variable holds, not what is on screen
  const [state, setState] = useState(0);
  const [log, setLog] = useState<LogLine[]>([]);
  const [seen, setSeen] = useState<string[]>([]);
  const note = (what: string, ...lines: LogLine[]) => {
    const next = [...seen, what];
    setSeen(next);
    setLog((old) => [...old, ...lines].slice(-12));
    if (['plain', 'state', 'goal'].every((name) => next.includes(name))) done();
  };
  const card = (name: string, how: string, shown: number, held: number, tap: () => void) => (
    <div className="grid gap-2 rounded-2xl border p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">{name}</span>
        <span className="font-mono text-xs text-soft">{how}</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span key={`${shown}/${goal}`} className={cn('-ml-1 rounded px-1 text-lg font-semibold tabular-nums', seen.length > 0 && 'animate-flash')}>
          {shown} of {goal}
        </span>
        <Btn size="sm" variant="primary" aria-label={`Drink, ${name}`} onClick={tap}>
          Drink
        </Btn>
      </div>
      <span className={cn('text-xs', held === shown ? 'text-soft' : 'font-medium text-bad')}>In memory: {held}</span>
    </div>
  );
  return (
    <Sides>
      <Side label="What a person sees">
        <Phone title="Water today" label="Water app" height={330}>
          {card('Ana', 'let glasses', 0, plain, () => {
            setPlain(plain + 1);
            note('plain', `Ana: glasses is ${plain + 1} now`, { text: 'Nobody told React. The screen stays.', tone: 'bad' });
          })}
          {card('Ben', 'useState', state, state, () => {
            setState(state + 1);
            note('state', `Ben: setGlasses(${state + 1})`, { text: `React draws Ben again: ${state + 1}`, tone: 'good' });
          })}
        </Phone>
      </Side>
      <Side label="What the parent does">
        <Btn
          className="w-full"
          onClick={() => {
            const next = goal === 8 ? 10 : 8;
            setGoal(next);
            note(
              'goal',
              { text: `Parent sends goal = ${next} to both`, tone: 'info' },
              plain > 0 ? { text: `Ana draws again. let glasses = 0: ${plain} forgotten`, tone: 'bad' } : 'Ana draws again.',
              { text: `Ben draws again and still has ${state}`, tone: 'good' },
            );
            setPlain(0);
          }}
        >
          Change the goal to {goal === 8 ? 10 : 8}
        </Btn>
        <Log label="What happened" lines={log} empty="Tap Drink for Ana, then for Ben. Then change the goal." height={214} />
      </Side>
    </Sides>
  );
}

export const lesson: Lesson = {
  id: 'props-and-state',
  goal: 'tell what a component is given from what it remembers, and pick the right one.',
  words: [
    ['Props', 'Values a component gets from its parent, the way a function gets arguments. The child only reads them.'],
    ['State', 'A value one component remembers between draws. Changing it makes React draw that component again.'],
    ['Parent', 'The component that puts another one on the screen. The other one is its child.'],
    ['Hook', 'A React function that starts with `use`, like `useState`. It gives a component an extra power.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The glass that nobody counted',
      intro: 'Two cards count glasses of water. Tap **Drink** for Ana, then for Ben. Then **change the goal** and see who forgets.',
      View: Watch,
      takeaway: 'The goal is a **prop**: it comes from the parent, and both cards show the new one. The glasses are **state**: only `useState` keeps them, and only a set call updates the screen. A normal variable does neither.',
      simulated: 'React can’t show us a normal variable, so this picture keeps track of Ana’s number for you.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A pizza screen uses the same `Topping` twice. Each copy is **given** a name and a price, and **remembers** its own amount.',
      file: 'Pizza.jsx',
      lang: 'jsx',
      code: `
function Topping({ name, price }) {
  const [amount, setAmount] = useState(0);

  return (
    <button onClick={() => setAmount(amount + 1)}>
      {name}: {amount} ({amount * price} coins)
    </button>
  );
}

export default function Pizza() {
  return (
    <div>
      <Topping name="Olives" price={2} />
      <Topping name="Cheese" price={3} />
    </div>
  );
}`,
      controls: { tapped: choice('Which one do you tap?', ['Olives', 'Cheese']) },
      frames: ({ tapped }) => {
        const price = tapped === 'Olives' ? 2 : 3;
        const other = tapped === 'Olives' ? 'Cheese' : 'Olives';
        const before = { 'Olives amount': '0', 'Cheese amount': '0' };
        const after = { ...before, [`${tapped} amount`]: '1' };
        return [
          { at: ['name="Olives"', 'name="Cheese"'], say: 'The parent puts two toppings on the screen. What it writes here, like `price={3}`, are the **props**.' },
          { at: 'function Topping', say: 'React calls `Topping` once for each copy. Same function, different props.' },
          { at: 'useState(0)', say: 'Each copy asks for its own **state**. React keeps two separate boxes, and both start at 0.', vars: before },
          { at: 'onClick', say: `You tap ${tapped}. Its handler asks React to put 1 in **its own** box.`, vars: before },
          { at: 'useState(0)', say: `React draws ${tapped} again. The 0 is only the start value, so it is ignored now. The box says 1. ${other} is not even called.`, vars: after },
          { at: '{amount * price}', say: `State and props work together: 1 × ${price} = ${price} coins. The amount is remembered, the price was given.`, vars: { ...after, price: `${price}` } },
        ];
      },
      View: ({ values, index }) => {
        const tapped = index >= 4 ? values.tapped : '';
        return (
          <div className="grid gap-2 rounded-2xl border bg-card p-4">
            <span className="text-sm font-medium text-soft">On the screen</span>
            {[['Olives', 2] as const, ['Cheese', 3] as const].map(([name, price]) => {
              const amount = tapped === name ? 1 : 0;
              return <Item key={name} title={`${name}: ${amount} (${amount * price} coins)`} sub={`given: ${price} coins each · remembers: ${amount}`} tone={amount ? 'good' : undefined} />;
            })}
          </div>
        );
      },
      more: {
        title: 'How do I choose between the two?',
        body: 'Ask: “who knows this first?” If the parent already knows it, pass it as a prop. If it starts in this component, because someone taps, types or opens something here, make it state. And if you can work it out from what you have, like `amount * price`, it needs neither.',
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      code: `
function Seat({ row, price }) {
  const [isTaken, setIsTaken] = useState(false);

  function makeFree() {
    price = 0;
  }

  return (
    <div>
      <button onClick={() => setIsTaken(true)}>
        Row {row}: {isTaken ? 'taken' : 'free'}
      </button>
      <button onClick={makeFree}>{price} coins</button>
    </div>
  );
}`,
      questions: [
        {
          ask: 'The parent shows three seats. You tap the first one. How many seats say “taken”?',
          right: 0,
          options: [
            ['One', 'Each copy has its own state. The others don’t know about it.'],
            ['Three, because they use the same function', 'They share the code, not the memory. React keeps a separate box for each copy.'],
            ['None, the parent has to do it', 'This state belongs to the seat itself. It can change it without asking anyone.'],
          ],
        },
        {
          ask: 'The price is 12 and you tap the price button. What does it show after the tap?',
          right: 1,
          options: [
            ['0 coins', '`price = 0` changes a name inside this one call. No state was set, so React doesn’t draw again.'],
            ['12 coins', 'Nothing told React to draw again. And in the next draw, the parent gives 12 again anyway.'],
            ['An empty button', 'The button keeps the text from the last draw, and that says 12.'],
          ],
        },
        {
          ask: 'A seat is taken. Then the parent sends a new price: 9 instead of 12. What does the seat show?',
          right: 2,
          options: [
            ['Free, 9 coins, because it starts again', 'New props cause a new draw, not a new start. The state is kept.'],
            ['Taken, 12 coins, because the seat remembers', 'It only remembers its state. Props are read fresh in every draw.'],
            ['Taken, 9 coins', 'New props come in, and the state stays. That is what we want.'],
          ],
        },
        {
          ask: 'The seat wants the **parent** to know it was taken. What is the normal way?',
          right: 1,
          options: [
            ['Change a prop, and the parent will see it', 'Props go one way: down. The parent never looks at what a child does to them.'],
            ['The parent passes a function as a prop, and the seat calls it', 'Data goes down as props. News goes up by calling a function you were given.'],
            ['The parent reads the seat’s state', 'State is private. Not even the parent can look inside.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A plant card is **given** a name and a function. It **remembers** if you watered it. When you do, it tells the parent. Three pieces are missing.',
      file: 'Plant.jsx',
      lang: 'jsx',
      code: `
import { useState } from 'react';

export default function Plant({
  [[given]],
  onWater,
}) {
  const [isWet, setIsWet] = [[memory]](false);

  function water() {
    setIsWet(true);
    [[tell]](name);
  }

  return (
    <button onClick={water}>
      {name}: {isWet ? 'happy' : 'thirsty'}
    </button>
  );
}`,
      gaps: {
        given: {
          answer: 'name',
          hint: 'The button shows a value that comes from the parent. Look at the last lines: which one is it?',
          say: (v) => (v === 'props' ? 'Inside `{ }` you write the names of single props, not the word `props`.' : v === 'isWet' ? '`isWet` is what the plant remembers itself. What does the parent have to give?' : undefined),
        },
        memory: {
          answer: 'useState',
          alts: ['React.useState'],
          hint: 'Which hook makes a value that React remembers? It is imported at the top.',
          say: (v) => (/^usestate$/i.test(v) ? 'Right word. Check the capital letters: `useState`.' : undefined),
        },
        tell: {
          answer: 'onWater',
          hint: 'The parent passed a function so the plant can say “I got water”. Call that one.',
          say: (v) => (v === 'setIsWet' ? 'That is the plant’s own memory. Now tell the **parent**.' : /^water$/.test(v) ? '`water` is the function you are in. It would call itself forever.' : undefined),
        },
      },
      wrong: { given: 'name', memory: 'useState', tell: 'setIsWet' },
      run: {
        env: 'web',
        preview: `
function Preview() {
  const [last, setLast] = React.useState('nobody yet');
  return (
    <div>
      <Plant name="Fern" onWater={(name) => setLast(name)} />
      <Plant name="Cactus" onWater={(name) => setLast(name)} />
      <p className="soft">The parent heard from: {last}</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'It shows the name it was given',
            run: async (t) => {
              await t.render('default', { name: 'Fern', onWater: spy('water') });
              const text = await t.text();
              t.expect(text === 'Fern: thirsty', `The button says “${text}”. It should say “Fern: thirsty”.`);
            },
          },
          {
            name: 'It remembers that it got water',
            run: async (t) => {
              await t.render('default', { name: 'Fern', onWater: spy('water') });
              await t.click('button');
              const text = await t.text();
              t.expect(text === 'Fern: happy', `After a tap the button says “${text}”. It should say “Fern: happy”.`);
            },
          },
          {
            name: 'It tells the parent which plant',
            run: async (t) => {
              await t.render('default', { name: 'Cactus', onWater: spy('water') });
              await t.click('button');
              const calls = await t.calls('water');
              t.expect(calls.length === 1, `The parent heard from the plant ${calls.length} times. It should hear once.`);
              t.expect(calls[0][0] === 'Cactus', `The parent heard “${String(calls[0][0])}”. It should hear “Cactus”.`);
            },
          },
        ],
      },
      passed: 'All three fit. A value comes in, a memory stays inside, and the news goes back up through a function.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write `Tickets` for a puppet show. It is given `show` (a name) and `max` (a number), and remembers how many tickets you picked. It shows `Hansel: 0 of 4`, and an **Add** button. The button is `disabled` when you have `max` tickets.',
      file: 'Tickets.jsx',
      starter: `import { useState } from 'react';

export default function Tickets() {
  // 1. what is given? 2. what does it remember?

  return (
    <div>
      <p>Hansel: 0 of 4</p>
      <button>Add</button>
    </div>
  );
}
`,
      answer: `import { useState } from 'react';

export default function Tickets({ show, max }) {
  const [count, setCount] = useState(0);

  return (
    <div>
      <p>
        {show}: {count} of {max}
      </p>
      <button disabled={count >= max} onClick={() => setCount(count + 1)}>
        Add
      </button>
    </div>
  );
}
`,
      alts: [
        `import { useState } from 'react';
const Tickets = (props) => {
  const [picked, setPicked] = useState(0);
  const isFull = picked === props.max;
  const add = () => { if (!isFull) setPicked((old) => old + 1); };
  return <section><span>{\`\${props.show}: \${picked} of \${props.max}\`}</span><button onClick={add} disabled={isFull}>Add</button></section>;
};
export default Tickets;`,
      ],
      wrong: [
        `export default function Tickets({ show, max }) {
  let count = 0;
  return (
    <div>
      <p>{show}: {count} of {max}</p>
      <button disabled={count >= max} onClick={() => { count = count + 1; }}>Add</button>
    </div>
  );
}`,
        `import { useState } from 'react';
export default function Tickets(props) {
  const [count, setCount] = useState(0);
  const [max] = useState(props.max);
  return (
    <div>
      <p>{props.show}: {count} of {max}</p>
      <button disabled={count >= max} onClick={() => setCount(count + 1)}>Add</button>
    </div>
  );
}`,
      ],
      hints: [
        'Given from outside means props: `function Tickets({ show, max })`.',
        'The number of tickets changes when someone taps, so it is state: `const [count, setCount] = useState(0);`',
        'Read `max` straight from the props, also for the button: `disabled={count >= max}`.',
      ],
      run: {
        env: 'web',
        preview: `
function Preview() {
  const [max, setMax] = React.useState(4);
  if (typeof Tickets !== 'function') return null;
  return (
    <div>
      <div className="card"><Tickets show="Hansel" max={max} /></div>
      <div className="card"><Tickets show="Gretel" max={2} /></div>
      <button onClick={() => setMax(max === 4 ? 6 : 4)}>Parent: Hansel max {max === 4 ? 6 : 4}</button>
    </div>
  );
}`,
        checks: [
          {
            name: 'It shows what it is given',
            run: async (t) => {
              await t.render('default', { show: 'Pinocchio', max: 3 });
              const text = await t.text();
              t.expect(text.includes('Pinocchio: 0 of 3'), `We gave it “Pinocchio” and 3. It shows “${text}”. We looked for “Pinocchio: 0 of 3”.`);
            },
          },
          {
            name: 'It remembers the tickets you add',
            run: async (t) => {
              await t.render('default', { show: 'Hansel', max: 4 });
              await t.click('Add');
              await t.click('Add');
              const text = await t.text();
              t.expect(text.includes('Hansel: 2 of 4'), `After two taps it shows “${text}”. We looked for “Hansel: 2 of 4”. A number that changes on a tap has to be state.`);
            },
          },
          {
            name: 'Add stops at the maximum',
            run: async (t) => {
              await t.render('default', { show: 'Hansel', max: 2 });
              t.expect(!(await t.attr('Add', 'disabled')), 'The button is already disabled with 0 of 2 tickets. It should still work.');
              await t.click('Add');
              await t.click('Add');
              t.expect(await t.attr('Add', 'disabled'), 'With 2 of 2 tickets, the Add button still works. Give it `disabled` when the count reaches `max`.');
            },
          },
          {
            name: 'It follows a new max and keeps your tickets',
            run: async (t) => {
              await t.render('default', { show: 'Hansel', max: 2 });
              await t.click('Add');
              await t.render('default', { show: 'Hansel', max: 5 });
              const text = await t.text();
              t.expect(text.includes('1 of 5'), `You picked 1, then the parent changed max from 2 to 5. It shows “${text}”. We looked for “1 of 5”. Read \`max\` straight from the props.`);
            },
          },
        ],
      },
      passed: 'All checks pass. You read what is given, remember what changes here, and never mix the two.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Show sale prices in the shop', body: 'During the sale every toy is 10% cheaper. `ToyCard` now takes the discount off **before** it shows the price. Tested by opening the shop: prices are correct.' },
      file: 'ToyCard.jsx',
      lang: 'jsx',
      diff: `
  function ToyCard({ toy, isSale }) {
    const [isOpen, setIsOpen] = useState(false);
+   if (isSale) {
+     toy.price = toy.price * 0.9;
+   }

    return (
      <div>
        <h2>{toy.name}</h2>
-       <p>{toy.price} coins</p>
+       <p>{toy.price.toFixed(2)} coins</p>
        <button onClick={() => setIsOpen(!isOpen)}>More</button>
        {isOpen && <p>{toy.text}</p>}
      </div>
    );
  }`,
      bug: {
        line: 'toy.price = toy.price * 0.9;',
        why: '`toy` is a prop. It belongs to the parent, and this line changes the parent’s own object. It also runs in **every draw**, so each draw takes off another 10%.',
        miss: 'That line only reads values or changes this card’s own state. Which line writes to something the card was given?',
        missAt: {
          'toy.price.toFixed(2)': 'This only shows the number with two digits. It is the number itself that goes wrong, a few lines higher.',
          'setIsOpen(!isOpen)': 'This is the card’s own state, so it may change it. But remember: it does cause a new draw. What happens in that draw?',
          'if (isSale)': 'Asking is fine. What happens inside the `if`?',
        },
      },
      questions: [
        {
          ask: 'A toy costs 100. A shopper opens and closes **More** a few times. What do they see?',
          right: 2,
          options: [
            ['90.00 every time', 'That is what the agent saw, because it opened the shop once. The next draw starts from 90, not from 100.'],
            ['An error, because props can’t be changed', '`toy` itself can’t be replaced, but JS lets you change what is inside the object. No error, no warning.'],
            ['90.00, then 81.00, then 72.90, and lower', 'Each tap draws the card again, and each draw takes 10% off the price that is already lower.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 1,
          options: [
            ['Put `toy` in `useState`', 'It would still be the same object, and each draw would still change it.'],
            ['Work out a new value: `const price = isSale ? toy.price * 0.9 : toy.price`', 'It reads the prop and makes a new number. `toy` stays as it was, so every draw gives the same answer.'],
            ['Only do it when `isOpen` is false', 'Then it happens a bit less often. The parent’s price is still being changed.'],
          ],
        },
      ],
      takeaway: 'search for `=` with a prop on the left side, like `toy.price = `. A component may **read** what it is given. It never writes to it.',
    },
  ],
  recap: {
    points: [
      '**Props** come from the parent. The child reads them and never changes them.',
      '**State** is a component’s own memory. A set call changes it and makes React draw again.',
      'A normal variable starts over in every draw, and changing it doesn’t update the screen.',
      'Two copies of one component share code, not state.',
      'Data goes down as props. News goes up by calling a function the parent passed.',
    ],
    explain: {
      ask: 'A teammate asks: “Should this be a prop or state?” What do you say?',
      answer:
        'Ask who knows it first. If the parent already has the value, pass it down as a prop, and the child only reads it. If the value starts here, because someone taps or types in this component, make it state. If you can work it out from the props and state you already have, it is neither: calculate it while drawing. And when a child needs to change something the parent owns, the parent passes a function and the child calls it.',
    },
    sources: [
      { title: 'React docs: Passing props to a component', url: 'https://react.dev/learn/passing-props-to-a-component' },
      { title: 'React docs: State, a component’s memory', url: 'https://react.dev/learn/state-a-components-memory' },
      { title: 'React docs: useState', url: 'https://react.dev/reference/react/useState' },
    ],
  },
};
