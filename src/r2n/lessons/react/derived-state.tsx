import { useState } from 'react';
import { code } from '../../engine/driver';
import { Btn, cn, CodeLines, Item, Phone, Side, Sides } from '../../kit';
import { codeStep, choice, toggle, type Lesson, type WatchProps } from '../../types';

const FOOD = [
  { name: 'Bread', price: 2 },
  { name: 'Cheese', price: 5 },
  { name: 'Grapes', price: 3 },
];
const BASKET_CODE = `
function add(item) {
  setItems([...items, item]);
  setTotal(total + item.price);
}

function remove(item) {
  setItems(items.filter((i) => i !== item));
}

const sum = addUp(items);`;

function Watch({ done }: WatchProps) {
  const [items, setItems] = useState(FOOD.slice(0, 2));
  const [total, setTotal] = useState(7);
  const [ran, setRan] = useState<number[]>([]);
  const [presses, setPresses] = useState(0);
  const sum = items.reduce((all, item) => all + item.price, 0);

  const press = (nextItems: typeof FOOD, nextTotal: number, lines: number[]) => {
    setItems(nextItems);
    setTotal(nextTotal);
    setRan(lines);
    setPresses(presses + 1);
    const nextSum = nextItems.reduce((all, item) => all + item.price, 0);
    if (presses >= 1 && nextSum !== nextTotal) done();
  };
  const isWrong = total !== sum;
  return (
    <Sides>
      <Side label="What a shopper sees">
        <Phone title="Basket" label="Shop app" height={330}>
          <div className="grid gap-1.5">
            {FOOD.map((item) => {
              const isIn = items.includes(item);
              return (
                <Item
                  key={item.name}
                  title={item.name}
                  sub={`${item.price} coins`}
                  className={cn('py-1.5', !isIn && 'border-dashed')}
                  right={
                    <Btn
                      size="sm"
                      className="w-[84px]"
                      variant={isIn ? 'outline' : 'primary'}
                      aria-label={`${isIn ? 'Remove' : 'Add'} ${item.name}`}
                      onClick={() => (isIn ? press(items.filter((i) => i !== item), total, [6, 9]) : press([...items, item], total + item.price, [1, 2, 9]))}
                    >
                      {isIn ? 'Remove' : 'Add'}
                    </Btn>
                  }
                />
              );
            })}
          </div>
          <div className="mt-auto grid grid-cols-2 gap-2 text-center">
            <div key={`t${total}`} className={cn('rounded-xl border px-2 py-1.5', isWrong ? 'border-bad-line bg-bad-bg text-bad' : 'bg-card', presses > 0 && 'animate-flash')}>
              <div className="text-xs">Saved total</div>
              <div className="text-lg font-semibold tabular-nums">{total}</div>
            </div>
            <div key={`s${sum}`} className={cn('rounded-xl border border-good-line bg-good-bg px-2 py-1.5 text-good', presses > 0 && 'animate-flash')}>
              <div className="text-xs">Worked out</div>
              <div className="text-lg font-semibold tabular-nums">{sum}</div>
            </div>
          </div>
        </Phone>
      </Side>
      <Side label="The code that ran">
        <CodeLines code={BASKET_CODE} lang="jsx" numbers={false} active={ran} />
        <p aria-live="polite" className={cn('min-h-12 text-[15px]', isWrong ? 'font-medium text-bad' : 'text-soft')}>
          {isWrong
            ? `${items.length === 0 ? 'The basket is empty, and the shopper still pays' : 'The shopper pays'} ${total}, not ${sum}. Somebody forgot setTotal in remove.`
            : presses === 0
              ? 'Remove something and compare the two totals.'
              : 'Both totals agree, for now.'}
        </p>
      </Side>
    </Sides>
  );
}

export const lesson: Lesson = {
  id: 'derived-state',
  goal: 'spot values that shouldn’t be state, and work them out while drawing, so they are never out of date.',
  words: [
    ['Derived', 'Worked out from something else. Your age is derived from your birthday.'],
    ['Stale', 'Old, and no longer true. A stale copy still shows yesterday’s value.'],
    ['Start value', 'What you give to `useState`. React uses it in the first draw only, and ignores it after that.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Paying for an empty basket',
      intro: 'This basket shows its total in two ways. **Remove** everything, and add something back. Watch the two totals, and the code that runs.',
      View: Watch,
      takeaway: 'The saved total has to be updated in **every** place that changes the basket. Forget one, and it is wrong from then on. The other total is worked out fresh in each draw. There is nothing to forget.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A sports club shows its classes. People can switch to **free ones only**, and the server can send new classes. Only one thing here is state.',
      file: 'Classes.jsx',
      lang: 'jsx',
      code: `
export default function Classes({ classes }) {
  const [onlyFree, setOnlyFree] = useState(false);

  const shown = onlyFree
    ? classes.filter((c) => c.price === 0)
    : classes;
  const title = \`\${shown.length} classes\`;

  return (
    <div>
      <h2>{title}</h2>
      <button onClick={() => setOnlyFree(!onlyFree)}>
        Free only: {onlyFree ? 'yes' : 'no'}
      </button>
      {shown.map((c) => <p key={c.id}>{c.name}</p>)}
    </div>
  );
}`,
      controls: {
        free: toggle('Someone turns on “Free only”'),
        server: choice('The server sent', ['3 classes', '4 classes']),
      },
      frames: ({ free, server }) => {
        const all = server === '3 classes' ? ['Yoga', 'Boxing', 'Running'] : ['Yoga', 'Boxing', 'Running', 'Chess'];
        const shown = free ? all.filter((name) => name !== 'Boxing') : all;
        return [
          { at: 'function Classes', say: `React draws. \`classes\` is a prop, so we get the newest list: ${all.length} classes. We don’t save a copy of it.`, vars: { classes: `${all.length}` } },
          { at: 'useState(false)', say: `The one thing we have to **remember** is what the person chose. We can’t work that out from anything else. Now it is ${free}.`, vars: { classes: `${all.length}`, onlyFree: `${free}` } },
          free
            ? { at: '? classes.filter', say: '“Free only” is on, so we pick the free classes. This happens here, during the draw. It is a normal variable.', vars: { classes: `${all.length}`, onlyFree: 'true', shown: shown.join(', ') } }
            : { at: ': classes;', say: '“Free only” is off, so we show them all. This is decided again in every draw. It is a normal variable.', vars: { classes: `${all.length}`, onlyFree: 'false', shown: shown.join(', ') } },
          { at: 'const title', say: `The title is worked out from \`shown\`. It says ${shown.length} classes, and it can’t be anything else.`, vars: { shown: shown.join(', '), title: `${shown.length} classes` } },
          { at: ['<h2>{title}', 'shown.map'], say: 'The title and the list come from the same values, in the same draw. So they always agree.', vars: { title: `${shown.length} classes` } },
        ];
      },
      View: ({ values, index }) => {
        const all = values.server === '3 classes' ? ['Yoga', 'Boxing', 'Running'] : ['Yoga', 'Boxing', 'Running', 'Chess'];
        const shown = values.free ? all.filter((name) => name !== 'Boxing') : all;
        return (
          <div className={cn('grid min-h-[216px] gap-1.5 rounded-2xl border bg-card p-4', index < 4 ? 'content-center' : 'content-start')}>
            {index < 4 ? (
              <p className="text-center text-sm text-soft">Still working it out. The screen comes last.</p>
            ) : (
              <div className="grid animate-rise gap-1.5">
                <span className="text-lg font-semibold">{shown.length} classes</span>
                <span className="w-fit rounded-lg bg-primary px-3 py-1 text-sm text-on-primary">Free only: {values.free ? 'yes' : 'no'}</span>
                {shown.map((name) => (
                  <span key={name} className="text-[15px]">
                    {name} <span className="text-sm text-soft">{name === 'Boxing' ? '8 coins' : 'free'}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      },
      more: {
        title: 'Isn’t it slow to work it out every time?',
        body: 'Almost never. Going through a few hundred things takes far less than a millisecond. If you measured that something is really slow, `useMemo` can remember the answer until its input changes. The React Compiler can do that for you. The answer is still worked out, not stored by hand.',
        code: `const shown = useMemo(
  () => slowFilter(classes, onlyFree),
  [classes, onlyFree],
);`,
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'The parent shows Ada, and then switches to Bo. What does this component say?',
          code: `function Hello({ user }) {
  const [name] = useState(user.name);
  return <h1>Hello {name}</h1>;
}`,
          right: 2,
          options: [
            ['Hello Bo', 'That would need `{user.name}`. The start value of `useState` is only used in the first draw.'],
            ['Hello, and then nothing', 'The state isn’t empty. It still holds what it got at the start.'],
            ['Hello Ada', '`useState` took a copy at the start and ignores the new prop. The copy is stale now.'],
          ],
        },
        {
          ask: 'You have `firstName` and `lastName` in state. How do you show the full name?',
          right: 0,
          options: [
            ['`const fullName = firstName + \' \' + lastName;`', 'It is worked out in each draw. Whatever changes, the full name is right.'],
            ['A third state, `fullName`, set whenever one of them changes', 'It works until somebody adds a new way to change a name, and forgets the third one.'],
            ['`useState(firstName + \' \' + lastName)`', 'That is the name from the first draw. It never changes when someone types.'],
          ],
        },
        {
          ask: 'You keep the chosen song as `useState(song)`, a copy of the whole object. Then its title is corrected in the list. What do people see?',
          right: 1,
          options: [
            ['The new title everywhere', 'The list was updated with a new object. The chosen song still points to the old one.'],
            ['The new title in the list, the old one in the player', 'Two copies of one song. Save only the **id**, and look the song up while drawing.'],
            ['The song is no longer chosen', 'The old copy is still there. It looks fine, and that makes it hard to notice.'],
          ],
        },
        {
          ask: 'Which of these really has to be state?',
          right: 2,
          options: [
            ['The number of unread messages, when you have the messages', 'Count them while drawing. Then the number and the list always agree.'],
            ['If a form is complete, when you have all its fields', 'Check the fields while drawing. A saved “complete” can be wrong after the next letter.'],
            ['The text someone is typing in a search field', 'You can’t work out what a person types. That has to be remembered.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'Three days of flute practice. `days` is the only state: a list with `true` for each day you did it. Work out the other two values from it.',
      file: 'Practice.jsx',
      lang: 'jsx',
      code: `
import { useState } from 'react';

export default function Practice() {
  const [days, setDays] = useState([false, false, false]);
  const count = days
    .filter((d) => [[test]]).length;
  const isPerfect =
    [[perfect]];

  function tick(i) {
    setDays(days.map((d, j) => (j === i ? !d : d)));
  }

  return (
    <div>
      {days.map((d, i) => (
        <button key={i} onClick={() => tick(i)}>
          Day {i + 1} {d ? '✓' : '○'}
        </button>
      ))}
      <p>{count} of {days.length} days</p>
      {isPerfect && <strong>Perfect!</strong>}
    </div>
  );
}`,
      gaps: {
        test: {
          answer: 'd',
          alts: ['d === true'],
          hint: '`filter` keeps the days for which this is true. And `d` is already `true` or `false`.',
          say: (v) => (v === '!d' ? 'That counts the days you did **not** practise.' : v === 'days' ? '`days` is the whole list. Look at one day: `d`.' : undefined),
        },
        perfect: {
          answer: 'count === days.length',
          alts: ['count === 3', 'days.every((d) => d)'],
          hint: 'It is perfect when you did as many days as there are. Compare two numbers.',
          say: (v) => (/useState/.test(v) ? 'Then you would have to update it by hand. Work it out from `count`.' : /^(true|false)$/.test(v) ? 'That never changes. Is it perfect when you did one day, or when you did all of them?' : /^[^=]*[^=!<>]=[^=>]/.test(v) ? 'One `=` changes something. To compare, use `===`.' : undefined),
        },
      },
      wrong: { test: 'd', perfect: 'useState(count === 3)[0]' },
      run: {
        env: 'web',
        checks: [
          {
            name: 'It counts the days you did',
            run: async (t) => {
              await t.render();
              await t.click('css:button:nth-of-type(1)');
              await t.click('css:button:nth-of-type(3)');
              const text = await t.text('p');
              t.expect(text === '2 of 3 days', `Days 1 and 3 are ticked. The text says “${text}”. It should say “2 of 3 days”.`);
            },
          },
          {
            name: 'Three days are perfect',
            run: async (t) => {
              await t.render();
              t.expect(!(await t.text()).includes('Perfect!'), 'It says “Perfect!” before any day is ticked.');
              for (const n of [1, 2, 3]) await t.click(`css:button:nth-of-type(${n})`);
              t.expect((await t.text()).includes('Perfect!'), 'All three days are ticked, but “Perfect!” doesn’t show up.');
            },
          },
          {
            name: 'It notices when you untick a day',
            run: async (t) => {
              await t.render();
              for (const n of [1, 2, 3, 2]) await t.click(`css:button:nth-of-type(${n})`);
              const text = await t.text();
              t.expect(text.includes('2 of 3 days') && !text.includes('Perfect!'), 'We unticked day 2. It should say “2 of 3 days”, without “Perfect!”.');
            },
          },
        ],
      },
      passed: 'One state, two answers worked out from it. Nobody has to remember to keep them up to date.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write `Library`. It gets `books`, a list like `{ id: 1, title: "Dune" }`. Show a button with the title for each book. Below, show `Reading: nothing`, or `Reading: Dune` after someone taps that book. The library can **rename** or **remove** books later: then the text shows the new title, or `Reading: nothing` again.',
      file: 'Library.jsx',
      starter: `import { useState } from 'react';

export default function Library({ books }) {
  // 1. what is the smallest thing you have to remember?
  // 2. work out the rest from it

  return (
    <div>
      <p>Reading: nothing</p>
    </div>
  );
}
`,
      answer: `import { useState } from 'react';

export default function Library({ books }) {
  const [pickedId, setPickedId] = useState(null);
  const picked = books.find((book) => book.id === pickedId);

  return (
    <div>
      {books.map((book) => (
        <button key={book.id} onClick={() => setPickedId(book.id)}>
          {book.title}
        </button>
      ))}
      <p>Reading: {picked ? picked.title : 'nothing'}</p>
    </div>
  );
}
`,
      alts: [
        `import { useState } from 'react';
const Library = (props) => {
  const [id, setId] = useState();
  let title = 'nothing';
  for (const b of props.books) if (b.id === id) title = b.title;
  return (
    <section>
      <h2>{\`Reading: \${title}\`}</h2>
      <ul>{props.books.map((b) => <li key={b.id}><button onClick={() => setId(b.id)}>{b.title}</button></li>)}</ul>
    </section>
  );
};
export default Library;`,
      ],
      wrong: [
        `import { useState } from 'react';
export default function Library({ books }) {
  const [picked, setPicked] = useState(null);
  return (
    <div>
      {books.map((book) => <button key={book.id} onClick={() => setPicked(book)}>{book.title}</button>)}
      <p>Reading: {picked ? picked.title : 'nothing'}</p>
    </div>
  );
}`,
        `import { useState } from 'react';
export default function Library({ books }) {
  const [list] = useState(books);
  const [id, setId] = useState(null);
  const picked = list.find((b) => b.id === id);
  return (
    <div>
      {list.map((b) => <button key={b.id} onClick={() => setId(b.id)}>{b.title}</button>)}
      <p>Reading: {picked ? picked.title : 'nothing'}</p>
    </div>
  );
}`,
      ],
      hints: [
        'Titles can change, but an id doesn’t. So remember only the id: `const [pickedId, setPickedId] = useState(null);`',
        'Look the book up while drawing: `const picked = books.find((book) => book.id === pickedId);`',
        '`find` gives `undefined` when the book is gone. So show `{picked ? picked.title : \'nothing\'}`.',
      ],
      run: {
        env: 'web',
        preview: `
const shelf = [{ id: 1, title: 'Dune' }, { id: 2, title: 'Emma' }, { id: 3, title: 'Heidi' }];
function Preview() {
  const [books, setBooks] = React.useState(shelf);
  if (typeof Library !== 'function') return null;
  return (
    <div>
      <div className="card"><Library books={books} /></div>
      <p className="soft">The library changes something:</p>
      <button onClick={() => setBooks(books.map((b) => (b.id === 1 ? { ...b, title: 'Dune, part 1' } : b)))}>Rename Dune</button>
      <button onClick={() => setBooks(books.filter((b) => b.id !== 1))}>Remove Dune</button>
      <button onClick={() => setBooks(shelf)}>Undo</button>
    </div>
  );
}`,
        support: `const shelfA = [{ id: 1, title: 'Dune' }, { id: 2, title: 'Emma' }];
const shelfRenamed = [{ id: 1, title: 'Dune, part 1' }, { id: 2, title: 'Emma' }];
const shelfWithout = [{ id: 2, title: 'Emma' }];`,
        checks: [
          {
            name: 'It shows the book you tap',
            run: async (t) => {
              await t.render('default', { books: code('shelfA') });
              t.expect((await t.text()).includes('Reading: nothing'), 'Before any tap we looked for “Reading: nothing”.');
              await t.click('Emma');
              t.expect((await t.text()).includes('Reading: Emma'), 'We tapped “Emma”, but we don’t see “Reading: Emma”.');
            },
          },
          {
            name: 'A new title shows up everywhere',
            run: async (t) => {
              await t.render('default', { books: code('shelfA') });
              await t.click('Dune');
              await t.render('default', { books: code('shelfRenamed') });
              const text = await t.text();
              t.expect((await t.texts('button')).includes('Dune, part 1'), 'The library renamed the book, but the button still has the old title. Read `books` straight from the props.');
              t.expect(text.includes('Reading: Dune, part 1'), 'The book is now called “Dune, part 1”, but the text below still shows the old title. You kept a copy of the book. Remember only its id.');
            },
          },
          {
            name: 'A removed book is no longer read',
            run: async (t) => {
              await t.render('default', { books: code('shelfA') });
              await t.click('Dune');
              await t.render('default', { books: code('shelfWithout') });
              t.expect((await t.text()).includes('Reading: nothing'), 'The library removed “Dune”. We looked for “Reading: nothing”, but the old book is still there.');
            },
          },
        ],
      },
      passed: 'All checks pass. You remember one small id, and work out the rest. Renames and removals take care of themselves.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Turn off booking when a show is sold out', body: 'The button is now switched off when no seats are left. `seatsLeft` is updated live by the server, so people always see the right thing.' },
      file: 'BookButton.jsx',
      lang: 'jsx',
      diff: `
  // seatsLeft: comes from the server, changes live
  function BookButton({ seatsLeft, onBook }) {
+   const [isSoldOut] = useState(seatsLeft === 0);
+
    return (
      <div>
        <p>{seatsLeft} seats left</p>
-       <button onClick={onBook}>Book</button>
+       <button onClick={onBook} disabled={isSoldOut}>
+         {isSoldOut ? 'Sold out' : 'Book'}
+       </button>
      </div>
    );
  }`,
      bug: {
        line: 'useState(seatsLeft === 0)',
        why: '`useState` looks at `seatsLeft` **once**, in the first draw. When the server later says 0, `isSoldOut` still has the old answer.',
        miss: 'That line shows or uses a value, and it does that right. Which line decides the value, and when does it do that?',
        missAt: {
          'disabled={isSoldOut}': 'Switching the button off like this is right. But is `isSoldOut` still true or false at the right moment?',
          "'Sold out' : 'Book'": 'The text follows `isSoldOut`, which is fine. Where does `isSoldOut` get its value?',
          'seats left</p>': 'This reads the prop in every draw, so it is always up to date. Compare it with the new code.',
        },
      },
      questions: [
        {
          ask: 'Someone has the page open with 2 seats left. Other people buy both. What do they see?',
          right: 0,
          options: [
            ['“0 seats left”, with a Book button that still works', 'The text follows the prop. The button follows a copy from when the page opened. They tap, and booking fails.'],
            ['“0 seats left” and “Sold out”', 'That is what the PR promises. But `isSoldOut` was decided when there were 2 seats.'],
            ['“2 seats left”, because the page is old', 'The prop does change, and the text shows it. Only the copy in state is old.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 2,
          options: [
            ['Add `setIsSoldOut`, and call it when the number changes', 'It can work, but it draws twice and somebody can forget it. There is a way with nothing to forget.'],
            ['Start with `useState(seatsLeft < 1)`', 'The same copy, with another way to compare. It is still decided only once.'],
            ['`const isSoldOut = seatsLeft === 0;`', 'Without `useState` it is worked out in every draw, from the newest number.'],
          ],
        },
      ],
      takeaway: 'when you see **a prop inside `useState( )`**, stop. It is a copy from the first draw. Ask if it should follow the prop.',
    },
  ],
  recap: {
    points: [
      'If you can work a value out from props or state, don’t save it. Use a normal variable while drawing.',
      'A saved copy has to be updated in every place, and one day somebody forgets.',
      '`useState(prop)` copies the prop **once**. Later changes are ignored.',
      'For a chosen item, save its **id** and look the item up in the newest list.',
      'State is for things you can’t work out: what people typed, tapped or chose.',
    ],
    explain: {
      ask: 'A teammate asks: “Why did you delete my `total` state? It worked.” What do you say?',
      answer:
        'It worked as long as every place that changes the basket also remembered to change the total. The basket already tells us the total, so we can add up the prices while drawing. Then there is one truth, the list, and the total can’t be wrong. It is also less code. Adding up a small list is so fast that nobody will notice.',
    },
    sources: [
      { title: 'React docs: Choosing the state structure', url: 'https://react.dev/learn/choosing-the-state-structure' },
      { title: 'React docs: You might not need an effect', url: 'https://react.dev/learn/you-might-not-need-an-effect' },
      { title: 'React docs: useState', url: 'https://react.dev/reference/react/useState' },
    ],
  },
};
