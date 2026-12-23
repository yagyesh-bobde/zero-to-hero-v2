import { useState } from 'react';
import { Badge, Btn, cn, Item, Note, Phone, Side, Sides } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

const START = ['Socks', 'Torch'];
const MORE = ['Hat', 'Soap', 'Map'];
const SAY = {
  push: { tone: 'bad', text: 'Still the same box. React thinks nothing changed, so it doesn’t draw.' },
  copy: { tone: 'good', text: 'A new box. React sees the difference and draws the list.' },
  copyLate: { tone: 'warn', text: 'A new box, so React draws. And look: what you pushed before shows up too.' },
  star: { tone: 'plain', text: 'The star changed, so React drew the screen. Nothing was waiting in the box.' },
  starLate: { tone: 'warn', text: 'You only tapped a star! But React drew the screen again, and found what was already in the box.' },
} as const;

function Watch({ done }: WatchProps) {
  // `memory` is what the list really holds. `screen` is what React drew last.
  const [memory, setMemory] = useState(START);
  const [screen, setScreen] = useState(START);
  const [box, setBox] = useState(1);
  const [starred, setStarred] = useState(false);
  const [last, setLast] = useState<keyof typeof SAY | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const hidden = memory.length - screen.length;
  const isFull = memory.length === START.length + MORE.length;

  const act = (what: 'push' | 'copy' | 'star') => {
    const next = [...seen, what, ...(what !== 'push' && hidden > 0 ? ['surprise'] : [])];
    setSeen(next);
    setLast(what !== 'push' && hidden > 0 ? `${what}Late` : what);
    if (['push', 'surprise', 'copy'].every((name) => next.includes(name))) done();
  };
  const add = (how: 'push' | 'copy') => {
    const next = [...memory, MORE[memory.length - START.length]];
    setMemory(next);
    if (how === 'copy') {
      setBox(box + 1);
      setScreen(next);
    }
    act(how);
  };
  return (
    <Sides>
      <Side label="What a person sees">
        <Phone title="Packing list" label="Packing app" height={262}>
          <div className="grid grid-cols-2 gap-1.5">
            {screen.map((name) => (
              <Item key={name} title={name} className={cn('animate-rise py-1.5', last && 'animate-flash')} />
            ))}
          </div>
          <Btn
            size="sm"
            className="mt-auto w-full"
            aria-pressed={starred}
            onClick={() => {
              setStarred(!starred);
              setScreen(memory);
              act('star');
            }}
          >
            {starred ? '★ Favourite trip' : '☆ Star this trip'}
          </Btn>
        </Phone>
      </Side>
      <Side label="What the code does">
        <div className="grid grid-cols-2 gap-2">
          <Btn variant="primary" disabled={isFull} onClick={() => add('push')}>
            Add with push
          </Btn>
          <Btn disabled={isFull} onClick={() => add('copy')}>
            Add with a copy
          </Btn>
        </div>
        <div className="grid gap-2 rounded-xl border-2 border-dashed p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">In memory: box {box}</span>
            <span className="text-xs text-soft">{memory.length} things</span>
          </div>
          <div className="flex min-h-16 flex-wrap content-start gap-1.5">
            {memory.map((name) => (
              <Badge key={name} tone={screen.includes(name) ? 'plain' : 'bad'}>
                {name}
                {screen.includes(name) ? '' : ' (not on screen)'}
              </Badge>
            ))}
          </div>
        </div>
        <Note live tone={last ? SAY[last].tone : 'plain'} className="min-h-[92px]">
          {last ? SAY[last].text : 'React compares boxes, not what is inside. Try it.'}
        </Note>
        <Btn
          variant="ghost"
          size="sm"
          disabled={last === null}
          onClick={() => {
            setMemory(START);
            setScreen(START);
            setBox(1);
            setLast(null);
          }}
        >
          Unpack and start again
        </Btn>
      </Side>
    </Sides>
  );
}

export const lesson: Lesson = {
  id: 'immutable-updates',
  goal: 'change a list or an object in state so that React always notices, also when it is nested.',
  words: [
    ['Mutate', 'To change a list or object from the inside, like `list.push(x)`. It stays the same list.'],
    ['Immutable update', 'Leave the old one alone. Make a new one that has the change, and give that to React.'],
    ['Reference', 'The address of a list or object in memory. Think of it as the number on a box.'],
    ['Spread', 'The three dots `...`. They put everything from an old list or object in a new one.'],
    ['Shallow copy', 'A copy of the outer box only. The boxes inside it are still shared with the old one.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The hat that shows up later',
      intro: 'Tap **Add with push** and look at the phone. Then tap the **star** in the app. Last, try **Add with a copy**.',
      View: Watch,
      takeaway: 'React looks at the box, not inside it. `push` changes what is in the **same box**, so React notices nothing. The hat pops up later, when something else causes a draw. A **copy** is a new box, so React draws right away.',
      simulated: 'We draw memory as numbered boxes. React compares real addresses in the same way.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'Tap a thing to tick it off. We need a new list, **and** a new object for the one that changes. The others can stay as they are.',
      file: 'Packing.jsx',
      lang: 'jsx',
      code: `
const start = [
  { id: 1, name: 'Tent', packed: false },
  { id: 2, name: 'Rope', packed: false },
];

export default function Packing() {
  const [items, setItems] = useState(start);

  function toggle(id) {
    const next = items.map((item) => {
      if (item.id !== id) return item;
      return { ...item, packed: !item.packed };
    });
    setItems(next);
  }

  return items.map((item) => (
    <button key={item.id} onClick={() => toggle(item.id)}>
      {item.packed ? '✓' : '○'} {item.name}
    </button>
  ));
}`,
      controls: { tapped: choice('Which one do you tap?', ['Tent', 'Rope']) },
      frames: ({ tapped }) => {
        const id = tapped === 'Tent' ? 1 : 2;
        const visit = (name: string) =>
          name === tapped
            ? { at: 'return { ...item', say: `${name}: this is the one. \`...item\` puts id and name in a **new object**, and then \`packed\` gets the opposite value.` }
            : { at: 'if (item.id !== id)', say: `${name}: not the one we tapped. We give back the same object. Nothing changed in it, so sharing it is fine.` };
        return [
          { at: 'toggle(item.id)', say: `You tap ${tapped}. \`toggle\` gets its id: ${id}.`, vars: { id: `${id}` } },
          { at: 'items.map((item) => {', say: '`map` always makes a **new list**. It visits every item and asks: what should be in this place?', vars: { id: `${id}` } },
          { ...visit('Tent'), vars: { id: `${id}`, item: 'Tent' } },
          { ...visit('Rope'), vars: { id: `${id}`, item: 'Rope' } },
          { at: 'setItems(next)', say: 'We give React the new list. It compares: is this the same box as before? No. So it draws again.', vars: { 'items === next': 'false' } },
          { at: "item.packed ? '✓'", say: `The screen shows a tick for ${tapped}. The old list still says “not packed”, and that is right: it is the past.`, vars: { [tapped]: 'packed' } },
        ];
      },
      View: ({ values, index }) => {
        const made = (name: string) => index >= (name === 'Tent' ? 2 : 3);
        return (
          <div className="grid grid-cols-2 gap-3 rounded-2xl border bg-card p-4">
            <div className="grid content-start gap-2">
              <span className="text-sm font-medium text-soft">Old list</span>
              {['Tent', 'Rope'].map((name, i) => (
                <Item key={name} title={`○ ${name}`} sub={`object ${'AB'[i]}`} />
              ))}
            </div>
            <div className="grid content-start gap-2">
              <span className="text-sm font-medium text-soft">New list</span>
              {['Tent', 'Rope'].map((name, i) =>
                !made(name) ? (
                  <div key={name} className="h-[54px] rounded-xl border border-dashed" />
                ) : name === values.tapped ? (
                  <Item key={name} title={`✓ ${name}`} sub="object C, new" tone="good" className="animate-rise" />
                ) : (
                  <Item key={name} title={`○ ${name}`} sub={`object ${'AB'[i]}, shared`} className="animate-rise" />
                ),
              )}
            </div>
          </div>
        );
      },
      more: {
        title: 'Add, remove, change, sort: the four you need',
        body: 'Each line makes a new list. `sort` and `reverse` change the list you call them on, so copy first.',
        lang: 'js',
        code: `setItems([...items, newItem]);               // add
setItems(items.filter((x) => x.id !== id));  // remove
setItems(items.map((x) =>                    // change one
  x.id === id ? { ...x, done: true } : x));
setItems([...items].sort(byName));           // sort a copy`,
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'A **Sort** button in a phone book. What does a person see after tapping it?',
          code: `// names is ['Zoe', 'Ali', 'Mia']
function sortNames() {
  setNames(names.sort());
}`,
          right: 1,
          options: [
            ['Ali, Mia, Zoe', 'The list in memory is sorted. But `sort` gives back the **same** list, so React sees no change.'],
            ['Still Zoe, Ali, Mia', '`sort` changes the list from the inside and gives back the same box. React skips the draw.'],
            ['An error, because state is read-only', 'JS doesn’t stop you. You get no error and no warning, only a button that seems dead.'],
          ],
        },
        {
          ask: 'What does the last line print?',
          code: `const old = { name: 'Mia', home: { city: 'Oslo' } };
const next = { ...old };
next.home.city = 'Rome';

console.log(old.home.city);`,
          right: 2,
          options: [
            ['Oslo, because `next` is a copy', 'Only the outer object was copied. `home` is one object that both of them share.'],
            ['undefined', '`old` still has its `home`. The question is what is written inside it.'],
            ['Rome', 'The dots copy one level. `old.home` and `next.home` are the same box, so both say Rome.'],
          ],
        },
        {
          ask: 'You want to remove the song with id 7 from `songs`. Which line is right?',
          right: 0,
          options: [
            ['`setSongs(songs.filter((s) => s.id !== 7))`', '`filter` makes a new list with everything that passes the test. The old list stays whole.'],
            ['`setSongs(songs.splice(7, 1))`', '`splice` cuts into the old list, and gives back the piece it **cut out**. The 7 is also a position here, not an id.'],
            ['`delete songs[7]; setSongs(songs)`', 'This leaves a hole in the old list and passes the same box. React notices nothing.'],
          ],
        },
        {
          ask: 'A **like** is added with `likes.push(me); setLikes(likes)`. The tester says: “it works, but only after I open the menu”. Why?',
          right: 1,
          options: [
            ['The phone is slow', 'Waiting longer wouldn’t help. Without a new box, React never plans a draw for this tap.'],
            ['Opening the menu is a real state change, so React draws and finds the like', 'The like was in memory all along. Any other draw brings it to light.'],
            ['The menu also saves the like', 'The menu knows nothing about likes. It only happens to cause a new draw.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A pizza order has an address **inside** it. The customer moved to another street. Copy every level you touch: the order, and the address in it.',
      file: 'Order.jsx',
      lang: 'jsx',
      code: `
import { useState } from 'react';

export default function Order() {
  const [order, setOrder] = useState(firstOrder);

  function move() {
    setOrder({
      [[outer]],
      address: { [[inner]], street: 'Elm 9' },
    });
  }

  return (
    <div>
      <p>{order.pizza}</p>
      <p>{order.address.street}, {order.address.city}</p>
      <button onClick={move}>I moved</button>
    </div>
  );
}`,
      gaps: {
        outer: {
          answer: '...order',
          hint: 'Put everything from the old order in the new one. Three dots, then the name.',
          say: (v) => (v === 'order' ? 'That puts the old order in a field called `order`. You need the three dots, to spread out what is in it.' : v.startsWith('pizza') ? 'That keeps the pizza, but what if the order gets more fields later? Spread them all with `...`.' : undefined),
        },
        inner: {
          answer: '...order.address',
          hint: 'The new address starts as a copy of the old **address**. Where is that one?',
          say: (v) => (v === '...order' ? 'That copies the whole order into the address, and the city gets lost. Copy only the address.' : v === '...address' ? 'There is no variable called `address`. It lives inside `order`.' : undefined),
        },
      },
      wrong: { outer: '...order', inner: '...order' },
      run: {
        env: 'web',
        support: `const firstOrder = { pizza: 'Mushroom', address: { street: 'Oak 1', city: 'Oslo' } };`,
        checks: [
          {
            name: 'The new street is on the screen',
            run: async (t) => {
              await t.render();
              await t.click('I moved');
              const text = await t.text();
              t.expect(text.includes('Elm 9'), 'After a tap we don’t see “Elm 9” on the screen.');
            },
          },
          {
            name: 'The pizza and the city are still there',
            run: async (t) => {
              // Another order than in the preview, so typing “Oslo” by hand isn't enough.
              await t.eval("Object.assign(firstOrder, { pizza: 'Olive', address: { street: 'Oak 1', city: 'Rome' } })");
              await t.render();
              await t.click('I moved');
              const text = await t.text();
              t.expect(text.includes('Olive'), 'We tried it with an Olive pizza. After the move, “Olive” is gone. Copy the rest of the old order.');
              t.expect(text.includes('Elm 9, Rome'), 'We tried it with a customer in Rome. After the move we don’t see “Elm 9, Rome”. Copy the rest of the old address.');
            },
          },
          {
            name: 'The old order didn’t change',
            run: async (t) => {
              await t.render();
              await t.click('I moved');
              const street = String(await t.eval('firstOrder.address.street'));
              t.expect(street === 'Oak 1', `The old order now says “${street}”. It should still say “Oak 1”.`);
            },
          },
        ],
      },
      passed: 'Two levels, two copies. From the thing you change, copy every box on the way up.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: "A kitchen screen. `startOrders` is given to you: a list like `{ id: 1, dish: 'Soup', count: 1 }`. Show each order in an `li` as `Soup x1`, with two buttons: `More Soup` adds one to that order, and `Done Soup` removes it. Don’t change `startOrders` itself.",
      file: 'Kitchen.jsx',
      starter: `import { useState } from 'react';

export default function Kitchen() {
  const [orders, setOrders] = useState(startOrders);

  function more(id) {
    // 1. a new list, with a new object for this order
  }

  function done(id) {
    // 2. a new list, without this order
  }

  return (
    <ul>
      {orders.map((order) => (
        <li key={order.id}>
          {order.dish} x{order.count}
          {/* 3. the two buttons */}
        </li>
      ))}
    </ul>
  );
}
`,
      answer: `import { useState } from 'react';

export default function Kitchen() {
  const [orders, setOrders] = useState(startOrders);

  function more(id) {
    const next = orders.map((o) =>
      o.id === id ? { ...o, count: o.count + 1 } : o,
    );
    setOrders(next);
  }

  function done(id) {
    setOrders(orders.filter((o) => o.id !== id));
  }

  return (
    <ul>
      {orders.map((order) => (
        <li key={order.id}>
          {order.dish} x{order.count}{' '}
          <button onClick={() => more(order.id)}>More {order.dish}</button>
          <button onClick={() => done(order.id)}>Done {order.dish}</button>
        </li>
      ))}
    </ul>
  );
}
`,
      alts: [
        `import { useState } from 'react';
export default function Kitchen() {
  const [list, setList] = useState(startOrders);
  const more = (i) => {
    const next = list.slice();
    next[i] = Object.assign({}, next[i], { count: next[i].count + 1 });
    setList(next);
  };
  const done = (i) => setList((old) => [...old.slice(0, i), ...old.slice(i + 1)]);
  return (
    <ol>
      {list.map((o, i) => (
        <li key={o.id}>
          <b>{\`\${o.dish} x\${o.count}\`}</b>
          <button onClick={() => done(i)}>{'Done ' + o.dish}</button>
          <button onClick={() => more(i)}>{'More ' + o.dish}</button>
        </li>
      ))}
    </ol>
  );
}`,
      ],
      wrong: [
        `import { useState } from 'react';
export default function Kitchen() {
  const [orders, setOrders] = useState(startOrders);
  function more(id) {
    const order = orders.find((o) => o.id === id);
    order.count += 1;
    setOrders(orders);
  }
  function done(id) {
    orders.splice(orders.findIndex((o) => o.id === id), 1);
    setOrders(orders);
  }
  return <ul>{orders.map((o) => <li key={o.id}>{o.dish} x{o.count} <button onClick={() => more(o.id)}>More {o.dish}</button><button onClick={() => done(o.id)}>Done {o.dish}</button></li>)}</ul>;
}`,
        `import { useState } from 'react';
export default function Kitchen() {
  const [orders, setOrders] = useState(startOrders);
  function more(id) {
    const next = [...orders];
    next.find((o) => o.id === id).count += 1;
    setOrders(next);
  }
  return <ul>{orders.map((o) => <li key={o.id}>{o.dish} x{o.count} <button onClick={() => more(o.id)}>More {o.dish}</button><button onClick={() => setOrders(orders.filter((x) => x !== o))}>Done {o.dish}</button></li>)}</ul>;
}`,
      ],
      hints: [
        'Changing one: `orders.map((order) => order.id === id ? { ...order, count: order.count + 1 } : order)`.',
        'Removing one: `orders.filter((order) => order.id !== id)` keeps all the others.',
        'A button looks like `<button onClick={() => more(order.id)}>More {order.dish}</button>`.',
      ],
      run: {
        env: 'web',
        support: `const startOrders = [
  { id: 1, dish: 'Soup', count: 1 },
  { id: 2, dish: 'Rice', count: 2 },
  { id: 3, dish: 'Cake', count: 1 },
];`,
        preview: `
function Preview() {
  if (typeof Kitchen !== 'function') return null;
  return (
    <div>
      <style>{'ul, ol { list-style: none; padding: 0; } li { margin-bottom: 8px; }'}</style>
      <Kitchen />
    </div>
  );
}`,
        checks: [
          {
            name: 'More adds one to the right order',
            run: async (t) => {
              await t.render();
              await t.click('More Rice');
              const rows = await t.texts('li');
              t.expect(rows.some((row) => row.includes('Rice x3')), `We tapped “More Rice” once. The rows start with ${rows.map((row) => `“${row.slice(0, 7)}”`).join(', ')}. Rice should be “Rice x3”. Is it a new list?`);
              t.expect(rows.some((row) => row.includes('Soup x1')), 'Soup changed too. Only Rice should change.');
            },
          },
          {
            name: 'Done removes the right order',
            run: async (t) => {
              await t.render();
              await t.click('Done Rice');
              const rows = await t.texts('li');
              t.expect(rows.length === 2, `We tapped “Done Rice”. There are ${rows.length} orders on the screen, and there should be 2.`);
              t.expect(!rows.some((row) => row.includes('Rice x')), 'We tapped “Done Rice”. An order is gone, but not the rice.');
            },
          },
          {
            name: 'The first list didn’t change',
            run: async (t) => {
              await t.render();
              await t.click('More Soup');
              await t.click('Done Cake');
              const count = await t.eval('startOrders[0].count');
              t.expect(count === 1, `The screen can look right, but \`startOrders\` now says there are ${String(count)} soups. You changed the old object. Make a new one with \`{ ...order }\`.`);
              t.expect((await t.eval('startOrders.length')) === 3, 'An order was removed from `startOrders` itself. Use `filter`, which makes a new list.');
            },
          },
        ],
      },
      passed: 'All checks pass. `map` to change one, `filter` to remove one, and `{ ...x }` for the object you touch.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Mark a message as read when you open it', body: 'Opening a message now removes its blue dot. We copy the list first, so React sees the change. Rows use `memo`, so only the row that changed draws again.' },
      file: 'Inbox.jsx',
      lang: 'jsx',
      diff: `
  // memo: skip Row if its message is the same object
  const Row = memo(function Row({ message }) {
    const dot = message.isRead ? '' : '●';
    return <p>{dot} {message.title}</p>;
  });

  // inside the Inbox component
  function openMessage(id) {
-   showMessage(id);
+   const next = [...messages];
+   const message = next.find((m) => m.id === id);
+   message.isRead = true;
+   setMessages(next);
+   showMessage(id);
  }

  return messages.map((m) => (
    <button key={m.id} onClick={() => openMessage(m.id)}>
      <Row message={m} />
    </button>
  ));`,
      bug: {
        line: 'message.isRead = true;',
        why: 'The **list** is a new box, but the message inside it is still the old one. This line changes that old object. The row gets the same object as before, so `memo` skips it.',
        miss: 'That line is fine. The list is copied. Which line changes something that was **not** copied?',
        missAt: {
          'const next = [...messages];': 'This copy is right, but it only copies the outer list. The messages inside are still the same objects. Who changes one of them?',
          'setMessages(next);': 'This is right: `next` is a new list, so the list does draw again. But what do the rows get?',
          'next.find(': 'Looking for the message is fine. What happens to it on the next line?',
        },
      },
      questions: [
        {
          ask: 'Someone opens a message and goes back to the inbox. What do they see?',
          right: 0,
          options: [
            ['The blue dot is still there', 'The row is skipped, because its `message` is the same object. It looks like the app forgot.'],
            ['The dot is gone, all good', 'It would be, if the row drew again. But `memo` compares objects, and this one is the same.'],
            ['The message is gone', 'Nothing was removed from the list. Only the dot is wrong.'],
          ],
        },
        {
          ask: 'What is the best small fix?',
          right: 2,
          options: [
            ['Remove `memo` from the row', 'The dot would go away, but every row draws again each time. And the old object is still being changed.'],
            ['Copy the list two times', 'However often you copy the list, the messages inside stay the same objects.'],
            ['Use `map`, and give back `{ ...m, isRead: true }` for that message', 'Now the changed message is a new object. The row sees it, and the other rows can still be skipped.'],
          ],
        },
      ],
      takeaway: 'after a copy like `[...list]`, look for a line with **`something.field = `**. That “something” was probably not copied.',
    },
  ],
  recap: {
    points: [
      'React asks one thing: is this the same box as before? If it is, it skips the draw.',
      '`push`, `splice`, `sort` and `x.name = …` change the old box. React doesn’t notice, and the change shows up later, by accident.',
      'Add with `[...list, item]`, remove with `filter`, change one with `map`.',
      'Dots copy **one level**. For something nested, copy every level from the top down to the change.',
    ],
    explain: {
      ask: 'A teammate asks: “Why all this copying? Can’t I push to the list and call setItems?” What do you say?',
      answer:
        'React checks quickly if something changed: it looks if you gave it the same list or a different one. It doesn’t look inside. After a push it is still the same list, so React does nothing, and the new item shows up only when something else causes a draw. With a copy, React sees a new list and draws right away. The old list also stays correct, and that matters for things like undo and for skipping rows that didn’t change.',
    },
    sources: [
      { title: 'React docs: Updating arrays in state', url: 'https://react.dev/learn/updating-arrays-in-state' },
      { title: 'React docs: Updating objects in state', url: 'https://react.dev/learn/updating-objects-in-state' },
      { title: 'React docs: useState, “the screen doesn’t update”', url: 'https://react.dev/reference/react/useState#ive-updated-the-state-but-the-screen-doesnt-update' },
    ],
  },
};
