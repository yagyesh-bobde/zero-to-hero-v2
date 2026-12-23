import { useState } from 'react';
import { spy } from '../../engine/driver';
import { Btn, Item, Panel, Phone, Row, Side } from '../../kit';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

function Watch({ done }: WatchProps) {
  const [open, setOpen] = useState(true);
  const [paid, setPaid] = useState(false);
  const [left, setLeft] = useState(0);
  const [right, setRight] = useState(0);

  const pay = () => {
    setPaid(true);
    setLeft(left + 1); // the effect sees paid === true
    setRight(right + 1); // the tap handler sends it
  };
  const back = () => {
    setOpen(true);
    setLeft(left + 1); // the screen appears, paid is true, so the effect runs again
    if (left >= 2) done();
  };
  const phone = (label: string) => (
    <Phone title={open ? 'Your order' : 'Home'} label={label} height={190}>
      {open ? (
        <>
          <Item title="Pizza" />
          <Item title={paid ? 'Paid' : 'Not paid'} tone={paid ? 'good' : undefined} />
        </>
      ) : (
        <>
          <Item title="Menu" />
          <Item title="Your order" />
        </>
      )}
    </Phone>
  );
  const inbox = (count: number) => (
    <Panel title={`Emails: ${count}`}>
      <div className="grid min-h-[148px] content-start gap-1.5">
        {count === 0 && <p className="text-sm text-soft">Nothing yet</p>}
        {Array.from({ length: Math.min(count, 4) }, (_, i) => (
          <div key={i} className={`animate-rise truncate rounded-lg border px-2.5 py-1 text-[13px] ${i ? 'border-bad-line bg-bad-bg text-bad' : 'bg-card'}`}>
            {i === 3 && count > 4 ? `and ${count - 3} more` : 'Receipt: 12 €'}
          </div>
        ))}
      </div>
    </Panel>
  );
  return (
    <div className="mx-auto grid w-full min-w-0 max-w-[540px] gap-5">
      <Row>
        {!paid ? (
          <Btn variant="primary" onClick={pay}>
            Pay for the pizza
          </Btn>
        ) : open ? (
          <Btn variant="primary" onClick={() => setOpen(false)}>
            Go to the home screen
          </Btn>
        ) : (
          <Btn variant="primary" onClick={back}>
            Look at your order again
          </Btn>
        )}
      </Row>
      <div className="grid grid-cols-2 gap-3 sm:gap-6">
        <Side label="Email in an effect" tone="bad">
          {phone('App that emails in an effect')}
          {inbox(left)}
        </Side>
        <Side label="Email in the tap" tone="good">
          {phone('App that emails in the tap handler')}
          {inbox(right)}
        </Side>
      </div>
    </div>
  );
}

const PLUS = 'One more';
const SEND = 'Order';
const SWITCH = 'New cake';
function CakeView({ values, isLast }: CodeViewProps<{ event: string }>) {
  const other = values.event === SWITCH;
  const count = values.event === PLUS ? (isLast ? 3 : 2) : other ? (isLast ? 1 : 3) : 3;
  // The screen changes only when the draw is finished: never “3 x Lemon”.
  const lemon = other && isLast;
  const price = lemon ? 5 : 4;
  return (
    <Phone title="Cakes" label="Cake shop" height={200}>
      <Item title={`${count} x ${lemon ? 'Lemon' : 'Apple'}`} sub={`${price} euros each`} />
      <Item title={`Order for ${count * price}`} tone={isLast ? 'good' : undefined} />
      {values.event === SEND && isLast && <p className="text-center text-[13px] text-good">Order sent, one time</p>}
    </Phone>
  );
}

export const lesson: Lesson = {
  id: 'no-effect',
  goal: 'look at an effect and say whether it should be a plain line, a tap handler, or a `key`.',
  words: [
    ['Effect', 'Code that runs after React has drawn. It is meant for things outside React, like a server or a timer.'],
    ['Derived value', 'A value you can work out from props and state. You don’t need to store it.'],
    ['Event handler', 'The function that runs when a person does something, like a tap.'],
    ['Key', 'A name tag for a component. A new key means: throw the old one away and start fresh.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'One pizza, many receipts',
      intro: 'Both apps email a receipt after you pay. Press **Pay for the pizza**. Then go home, and look at your order again, two times. Watch the emails.',
      View: Watch,
      takeaway: 'You paid once. But the left app sends the email in an effect, and the effect runs each time the screen appears with a paid order. If something happens **because of a tap**, it belongs in the tap handler.',
      simulated: 'No email is sent. We count what each version of the code would send.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A cake shop has three jobs that agents love to put in effects: a total, an order, and a reset. Here is all of it with **zero effects**.',
      file: 'CakeShop.jsx',
      lang: 'jsx',
      code: `
export default function CakeShop({ cake }) {
  return <OrderForm key={cake.id} cake={cake} />;
}

function OrderForm({ cake }) {
  const [count, setCount] = useState(1);
  const total = count * cake.price;

  function order() {
    sendOrder(cake.id, count);
  }

  return (
    <div>
      <p>{count} x {cake.name}</p>
      <button onClick={() => setCount(count + 1)}>One more</button>
      <button onClick={order}>Order for {total}</button>
    </div>
  );
}`,
      controls: { event: choice('What the person does', [PLUS, SEND, SWITCH]) },
      frames: ({ event }) => {
        if (event === PLUS) {
          return [
            { at: 'setCount(count + 1)', say: 'Two cakes are picked. A tap on **One more** asks React for 3.', vars: { count: '2', total: '8' } },
            { at: 'useState(1)', say: 'React draws `OrderForm` again. Now `count` is 3.', vars: { count: '3' } },
            { at: 'const total', say: '**Job 1, a total.** It is worked out right here, on every draw. It can never be old, because nobody stores it.', vars: { count: '3', total: '12' } },
            { at: 'Order for {total}', say: 'One draw, and count and total agree. An effect would draw a wrong total first, and then fix it with a second draw.', vars: { count: '3', total: '12', draws: '1' } },
          ];
        }
        if (event === SEND) {
          return [
            { at: 'onClick={order}', say: 'The person taps **Order**. That tap is the reason to send something.', vars: { count: '3', 'orders sent': '0' } },
            { at: 'sendOrder(cake.id, count)', say: '**Job 2, an order.** So the tap handler sends it. One tap, one order.', vars: { count: '3', 'orders sent': '1' } },
            { at: 'function order()', say: 'Nothing else can start this function. Opening the screen again, or drawing again, won’t send a second order.', vars: { count: '3', 'orders sent': '1' } },
          ];
        }
        return [
          { at: 'function CakeShop', say: 'The form says 3 apple cakes. Now the person picks a lemon cake, so `CakeShop` gets a new `cake`.', vars: { 'cake.id': "'lemon'", count: '3' } },
          { at: 'key={cake.id}', say: '**Job 3, a reset.** The `key` was `apple` and is now `lemon`. For React that is a different form, not the same one with new props.', vars: { 'old key': "'apple'", 'new key': "'lemon'" } },
          { at: 'useState(1)', say: 'React throws the old form away and starts a fresh one. **All** its state starts over, also state that someone adds next month.', vars: { count: '1' } },
          { at: 'const total', say: 'One lemon cake for 5. The person never sees the old count next to the new cake.', vars: { count: '1', total: '5' } },
        ];
      },
      View: CakeView,
      more: {
        title: 'The same jobs with effects',
        body: 'This is what you often get from an agent. It looks tidy, and all three are worse. The total is wrong for one draw. The order is sent again whenever the effect runs again. The reset forgets every state that isn’t on its list.',
        code: `useEffect(() => {
  setTotal(count * cake.price);
}, [count, cake.price]);

useEffect(() => {
  if (ordered) sendOrder(cake.id, count);
}, [ordered, cake.id, count]);

useEffect(() => {
  setCount(1);
}, [cake.id]);`,
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'The number of guests goes from 2 to 3. What does the screen show?',
          code: `
const [seats, setSeats] = useState(0);
useEffect(() => {
  setSeats(guests + 1);
}, [guests]);

return <p>{guests} guests, {seats} seats</p>;`,
          right: 1,
          options: [
            ['“3 guests, 4 seats”, in one draw', 'The effect runs **after** the draw. So the first draw still has the old number of seats.'],
            ['First “3 guests, 3 seats”, then “3 guests, 4 seats”', 'The first draw uses the old seats. Then the effect runs and causes a second draw.'],
            ['“3 guests, 3 seats”, and it stays like that', 'The effect does run, because `guests` is in the list. It is only late.'],
          ],
        },
        {
          ask: 'You typed “Call mum” on Monday’s page. Then you tap **Tuesday**. What is in the field?',
          code: `
function Diary({ day }) {
  return <Page key={day} day={day} />;
}

function Page({ day }) {
  const [text, setText] = useState('');
  return <input value={text}
    onChange={(e) => setText(e.target.value)} />;
}`,
          right: 2,
          options: [
            ['“Call mum”', 'That happens **without** the key. React would keep the same page and only change its `day`.'],
            ['“Call mum”, but it is saved for Tuesday', 'Nothing is copied. The new key makes a new page with its own state.'],
            ['Nothing, the field is empty', 'A new key means a new `Page`. Its state starts from the beginning.'],
          ],
        },
        {
          ask: 'An agent wants to remove all effects from a chat app. For which job is the effect **needed**?',
          right: 0,
          options: [
            ['Stay connected to the chat server while the screen is open', 'The server is outside React, and the reason is “the screen is there”, not a tap. That is a real effect.'],
            ['Show how many messages are unread', 'Count them while drawing: `messages.filter((m) => !m.read).length`.'],
            ['Send a message when someone taps **Send**', 'The tap is the reason, so the tap handler sends it.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'You write postcards to friends. The card counts the letters you have left. A new friend gets an empty card. Fill three gaps, with no effect anywhere. `post(friend, text)` is given to you.',
      file: 'Postcards.jsx',
      lang: 'jsx',
      code: `
import { useState } from 'react';

export default function Postcards({ friend }) {
  return <Card key={[[key]]} friend={friend} />;
}

function Card({ friend }) {
  const [text, setText] = useState('');
  const left = [[left]];

  function send() {
    [[send]];
  }

  return (
    <div>
      <input placeholder="Your text" value={text}
        onChange={(e) => setText(e.target.value)} />
      <p>{left} letters left</p>
      <button onClick={send}>Send to {friend}</button>
    </div>
  );
}`,
      gaps: {
        key: {
          answer: 'friend',
          hint: 'The card must start fresh when something changes. What changes?',
          say: (v) => (/^["'`\d]/.test(v) && !v.includes('${') ? 'This key never changes, so React keeps the old card and the old text. Use something that is different for each friend.' : v === 'text' ? '`text` lives inside the card. Up here you only have the prop.' : undefined),
        },
        left: {
          answer: '50 - text.length',
          hint: 'A card has room for 50 letters. Take away the length of the text.',
          say: (v) => (v === '50' ? 'That is right for an empty card only. Take away the letters that are already there.' : /useState|useEffect/.test(v) ? 'No need to store it. Work it out from `text`.' : v === 'text.length' ? 'That counts the letters you used. How many of the 50 are left?' : undefined),
        },
        send: {
          answer: 'post(friend, text)',
          hint: 'The tap is the reason to send. Call `post` right here, with the friend and the text.',
          say: (v) => (v === 'post' ? 'That only names the function. Call it with two values.' : v === 'post(text)' ? '`post` needs two things: the friend first, then the text.' : undefined),
        },
      },
      wrong: { key: "'card'", left: '50 - text.length', send: 'post(friend, text)' },
      run: {
        env: 'web',
        support: `
const posted = [];
const post = (friend, text) => { posted.push(friend + ': ' + text); };`,
        preview: `
function Preview() {
  const [friend, setFriend] = React.useState('Ana');
  const [, look] = React.useState(0);
  return (
    <div onClick={() => setTimeout(() => look((n) => n + 1), 0)}>
      <button onClick={() => setFriend('Ana')}>Ana</button>
      <button onClick={() => setFriend('Ben')}>Ben</button>
      <Postcards friend={friend} />
      <p className="soft">Sent: {posted.length ? posted.join(' | ') : 'nothing'}</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'It counts the letters that are left',
            run: async (t) => {
              await t.render('default', { friend: 'Ana' });
              await t.type('Your text', 'Hello');
              const text = await t.text('p');
              t.expect(text === '45 letters left', `With “Hello” on the card it says “${text}”. It should say “45 letters left”.`);
            },
          },
          {
            name: 'One tap sends one card',
            run: async (t) => {
              await t.render('default', { friend: 'Ana' });
              await t.type('Your text', 'Hello');
              await t.click('Send to Ana');
              const posted = (await t.eval('posted')) as string[];
              t.expect(posted.length > 0, 'We tapped Send, but nothing was sent. Call post inside the function.');
              t.expect(posted.join() === 'Ana: Hello', `This was sent: “${posted.join('” and “')}”. It should be “Ana: Hello”, one time.`);
            },
          },
          {
            name: 'Another friend gets an empty card',
            run: async (t) => {
              await t.render('default', { friend: 'Ana' });
              await t.type('Your text', 'I love you');
              await t.render('default', { friend: 'Ben' });
              const value = await t.value('Your text');
              t.expect(value === '', `We switched to Ben, and his card already says “${value}”. That was for Ana! Give the card a key that changes with the friend.`);
            },
          },
        ],
      },
      passed: 'Three jobs, no effects. And Ben never sees what you wrote to Ana.',
    },
    {
      kind: 'write',
      title: 'Now clean it up yourself',
      task: 'An agent wrote this hotel form with three effects. It shows a wrong total for a moment, and it can book twice. Rewrite it **without effects**. Keep the buttons, `<Total>` and `onBook(nights)`. One tap on **Book** calls `onBook` once. A new `room` starts again at 1 night.',
      file: 'Hotel.jsx',
      starter: `import { useEffect, useState } from 'react';

export default function Hotel({ room, onBook }) {
  const [nights, setNights] = useState(1);
  const [total, setTotal] = useState(0);
  const [booked, setBooked] = useState(false);

  useEffect(() => {
    setTotal(nights * room.price);
  }, [nights, room.price]);

  useEffect(() => {
    if (booked) onBook(nights);
  }, [booked, nights]);

  useEffect(() => {
    setNights(1);
  }, [room.id]);

  return (
    <div>
      <p>{room.name}, nights: {nights}</p>
      <Total value={total} />
      <button onClick={() => setNights(nights + 1)}>One more night</button>
      <button onClick={() => setBooked(true)}>Book</button>
    </div>
  );
}
`,
      answer: `import { useState } from 'react';

export default function Hotel({ room, onBook }) {
  return <Form key={room.id} room={room} onBook={onBook} />;
}

function Form({ room, onBook }) {
  const [nights, setNights] = useState(1);
  const total = nights * room.price;

  return (
    <div>
      <p>{room.name}, nights: {nights}</p>
      <Total value={total} />
      <button onClick={() => setNights(nights + 1)}>One more night</button>
      <button onClick={() => onBook(nights)}>Book</button>
    </div>
  );
}
`,
      alts: [
        `import * as React from 'react';
export default function Hotel({ room, onBook }) {
  const [pick, setPick] = React.useState({ id: room.id, nights: 1 });
  const nights = pick.id === room.id ? pick.nights : 1;
  const more = () => setPick({ id: room.id, nights: nights + 1 });
  const book = () => { onBook(nights); };
  return (
    <section>
      <p>{room.name}, nights: {nights}</p>
      <Total value={room.price * nights} />
      <button onClick={more}>One more night</button>
      <button onClick={book}>Book</button>
    </section>
  );
}`,
        `import { useState } from 'react';
export default function Hotel({ room, onBook }) {
  const [nights, setNights] = useState(1);
  const [oldId, setOldId] = useState(room.id);
  if (room.id !== oldId) {
    setOldId(room.id);
    setNights(1);
  }
  return (
    <div>
      <p>{room.name}, nights: {nights}</p>
      <Total value={nights * room.price} />
      <button onClick={() => setNights((n) => n + 1)}>One more night</button>
      <button onClick={() => onBook(nights)}>Book</button>
    </div>
  );
}`,
      ],
      wrong: [
        `import { useEffect, useState } from 'react';
export default function Hotel({ room, onBook }) {
  return <Form key={room.id} room={room} onBook={onBook} />;
}
function Form({ room, onBook }) {
  const [nights, setNights] = useState(1);
  const [total, setTotal] = useState(room.price);
  useEffect(() => { setTotal(nights * room.price); }, [nights, room.price]);
  return (
    <div>
      <p>{room.name}, nights: {nights}</p>
      <Total value={total} />
      <button onClick={() => setNights(nights + 1)}>One more night</button>
      <button onClick={() => onBook(nights)}>Book</button>
    </div>
  );
}`,
        `import { useState } from 'react';
export default function Hotel({ room, onBook }) {
  const [nights, setNights] = useState(1);
  return (
    <div>
      <p>{room.name}, nights: {nights}</p>
      <Total value={nights * room.price} />
      <button onClick={() => setNights(nights + 1)}>One more night</button>
      <button onClick={() => onBook(nights)}>Book</button>
    </div>
  );
}`,
        `import { useEffect, useState } from 'react';
export default function Hotel({ room, onBook }) {
  return <Form key={room.id} room={room} onBook={onBook} />;
}
function Form({ room, onBook }) {
  const [nights, setNights] = useState(1);
  const [total, setTotal] = useState(0);
  useEffect(() => { setTotal(nights * room.price); }, [nights, room.price]);
  return (
    <div>
      <p>{room.name}, nights: {nights}</p>
      <Total value={total} />
      <button onClick={() => setNights(nights + 1)}>One more night</button>
      <button onClick={() => onBook(nights)}>Book</button>
    </div>
  );
}`,
      ],
      hints: [
        'Start with the total. Delete its state and its effect, and write `const total = nights * room.price;`',
        'Then the booking. Call `onBook(nights)` in the `onClick` of **Book**. The `booked` state can go.',
        'Last, the reset. Move everything into a second component, `Form`. `Hotel` only draws `<Form key={room.id} room={room} onBook={onBook} />`.',
      ],
      run: {
        env: 'web',
        support: `
const drawn = [];
function Total({ value }) {
  drawn.push(value);
  return <p><strong>Total: {value} euros</strong></p>;
}`,
        preview: `
const ROOMS = [{ id: 'sea', name: 'Sea room', price: 90 }, { id: 'attic', name: 'Attic', price: 50 }];
function Preview() {
  const [at, setAt] = React.useState(0);
  const [calls, setCalls] = React.useState([]);
  return (
    <div>
      <button onClick={() => setAt(1 - at)}>Look at the other room</button>
      <div className="card"><Hotel room={ROOMS[at]} onBook={(nights) => setCalls((old) => [...old, nights])} /></div>
      <p className="soft">Bookings: {calls.length ? calls.map((n) => n + (n === 1 ? ' night' : ' nights')).join(', ') : 'none'}</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'The total is right in every single draw',
            run: async (t) => {
              await t.render('default', { room: { id: 'a', name: 'Sea', price: 90 }, onBook: spy('book') });
              const start = (await t.eval('drawn.splice(0)')) as number[];
              t.expect(start.length > 0, 'We can’t see a total. Keep the Total tag.');
              t.expect(start[0] !== 0, 'The first draw showed “Total: 0 euros”, and only then the right one. Work the total out while drawing, not in an effect.');
              t.expect(start.every((n) => n === 90), `One night for 90 should be 90. Total was drawn with: ${start.join(', ')}.`);
              await t.click('One more night');
              const next = (await t.eval('drawn.splice(0)')) as number[];
              t.expect(next.length > 0, 'We tapped One more night, and the total was not drawn again.');
              const last = next[next.length - 1];
              t.expect(last === 180, `Two nights for 90 should be 180. The screen says ${last}.`);
              t.expect(next.every((n) => n === 180), `With 2 nights, Total was drawn with: ${next.join(', then ')}. The first number is too old. Work the total out while drawing, not in an effect.`);
            },
          },
          {
            name: 'One tap on Book is one booking',
            run: async (t) => {
              await t.render('default', { room: { id: 'a', name: 'Sea', price: 90 }, onBook: spy('book') });
              await t.click('One more night');
              await t.click('Book');
              t.expect((await t.calls('book')).length === 1, `We tapped Book once, and onBook was called ${(await t.calls('book')).length} times.`);
              await t.click('One more night');
              const calls = (await t.calls('book')).map((args) => args[0]);
              t.expect(calls.length === 1, 'After booking, the person only looked at one more night, and that booked again! Call onBook in the tap handler.');
              t.expect(calls[0] === 2, `onBook got ${String(calls[0])}. It should get the number of nights, 2.`);
            },
          },
          {
            name: 'A new room starts at 1 night',
            run: async (t) => {
              await t.render('default', { room: { id: 'a', name: 'Sea', price: 90 }, onBook: spy('book') });
              await t.click('One more night');
              await t.click('One more night');
              await t.render('default', { room: { id: 'b', name: 'Attic', price: 50 }, onBook: spy('book') });
              const text = await t.text('p');
              t.expect(text === 'Attic, nights: 1', `We had 3 nights and then opened another room. It says “${text}”. It should say “Attic, nights: 1”.`);
              const drawn = (await t.eval('drawn')) as number[];
              t.expect(!drawn.includes(150), 'The Attic was drawn with 3 nights first, for 150 euros, and only then reset. A key resets it before the first draw.');
            },
          },
        ],
      },
      passed: 'All checks pass, and the code got shorter. No wrong total, no double booking, and a fresh form for each room.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Attach a photo to a message', body: 'You can now add a photo to a chat message. The box is **cleared** when you open the chat with someone else.' },
      file: 'MessageBox.jsx',
      lang: 'jsx',
      diff: `
  function MessageBox({ friend }) {
    const [text, setText] = useState('');
+   const [photo, setPhoto] = useState(null);

+   useEffect(() => {
+     setText('');
+   }, [friend.id]);

    return (
      <div>
        <input value={text} onChange={(e) => setText(e.target.value)} />
+       <PhotoButton photo={photo} onPick={setPhoto} />
-       <button onClick={() => send(friend.id, text)}>Send</button>
+       <button onClick={() => send(friend.id, text, photo)}>Send</button>
      </div>
    );
  }`,
      bug: {
        line: ["setText('');", 'useEffect(() => {'],
        why: 'The effect clears the text by hand, and it **forgot the photo**. The photo you picked for one friend is still there in the next chat.',
        miss: 'That line works. The PR says the box is cleared for each friend. Which line does the clearing, and does it clear everything?',
        missAt: {
          'useState(null)': 'It is fine to remember the photo in state. But who empties it when the friend changes?',
          '[friend.id]': 'The list is right: it runs when the friend changes. But what does it do then?',
          'send(friend.id, text, photo)': 'Sending in the tap handler is right. The question is whether `photo` still belongs to this friend.',
        },
      },
      questions: [
        {
          ask: 'You pick a holiday photo for Ana, but don’t send it. You open the chat with your boss, type “Hi”, and tap **Send**. What does your boss get?',
          right: 1,
          options: [
            ['Only “Hi”', 'The text was cleared, but nobody cleared the photo. It is still in state.'],
            ['“Hi” and your holiday photo', 'React kept the same `MessageBox`, with all the state that the effect forgot.'],
            ['Nothing, the app crashes', 'Everything works, for the wrong person. That is why it is hard to notice.'],
          ],
        },
        {
          ask: 'Next month someone adds a voice message to this box. Which fix still works then?',
          right: 2,
          options: [
            ['Add `setPhoto(null)` to the effect', 'It fixes today’s bug. The next person has to remember to add a line for the voice message too.'],
            ['Clear everything after a message is sent', 'In this story nothing was sent to Ana. The photo stayed because it was **not** sent.'],
            ['Remove the effect, and use `<MessageBox key={friend.id} />`', 'A new friend gets a new box. All state starts fresh, also state that doesn’t exist yet.'],
          ],
        },
      ],
      takeaway: 'when you see `useEffect`, ask: **“what is outside React here?”** If the answer is “nothing”, it is probably a plain line, a tap handler, or a `key`.',
    },
  ],
  recap: {
    points: [
      'Can you work it out from props and state? Do it while drawing. No state, no effect.',
      'Does it happen because of a tap? Put it in the tap handler.',
      'Must everything start fresh for a new person or thing? Give the component a `key`.',
      'Real effects talk to something outside React: a server connection, a timer, a sensor.',
    ],
    explain: {
      ask: 'In a review you write “no effect needed here”. Your teammate asks: “But it works. Why change it?” What do you say?',
      answer:
        'It works most of the time. But the effect runs after the draw, so for a moment the screen shows the old value, and then React has to draw again. It also runs for other reasons than we think, for example when someone opens the screen again. If we work the value out while drawing, it is always right, it is less code, and there is nothing to keep in sync.',
    },
    sources: [
      { title: 'React docs: You might not need an effect', url: 'https://react.dev/learn/you-might-not-need-an-effect' },
      { title: 'React docs: Preserving and resetting state', url: 'https://react.dev/learn/preserving-and-resetting-state' },
      { title: 'React docs: useEffect', url: 'https://react.dev/reference/react/useEffect' },
    ],
  },
};
