import { useState } from 'react';
import { Badge, Btn, cn, Item, Row, Side, Sides } from '../../kit';
import type { Driver } from '../../engine/driver';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

type Guest = { id: number; name: string; note: string };
const GUESTS: Guest[] = [
  { id: 1, name: 'Ana', note: 'no nuts!' },
  { id: 2, name: 'Ben', note: 'window seat' },
  { id: 3, name: 'Cleo', note: 'two chairs' },
];
const LATE: Guest = { id: 4, name: 'Dev', note: 'no milk' };

/** A real row with its own state. `writtenFor` remembers who the note was meant for. */
function GuestRow({ guest }: { guest: Guest }) {
  const [note, setNote] = useState(guest.note);
  const [writtenFor, setWrittenFor] = useState(guest);
  const isWrong = writtenFor.id !== guest.id;
  return (
    <li className={cn('flex items-center gap-2 rounded-xl border py-1.5 pr-3 pl-3', isWrong && 'border-bad-line bg-bad-bg')}>
      <label className="flex min-w-0 flex-1 items-center gap-2">
        <span className="w-10 shrink-0 text-sm font-medium">{guest.name}</span>
        <input
          value={note}
          autoComplete="off"
          onChange={(event) => {
            setNote(event.target.value);
            setWrittenFor(guest);
          }}
          className="min-h-9 w-full min-w-0 rounded-lg border bg-card px-2.5 text-base sm:text-sm"
        />
      </label>
      <span className={cn('w-[74px] shrink-0 text-right text-xs', isWrong ? 'font-semibold text-bad' : 'text-good')}>{isWrong ? `${writtenFor.name}’s note!` : 'Correct'}</span>
    </li>
  );
}

function Watch({ done }: WatchProps) {
  const [guests, setGuests] = useState(GUESTS);
  const [round, setRound] = useState(1);
  const [seen, setSeen] = useState<string[]>([]);
  const change = (what: string, next: Guest[]) => {
    setGuests(next);
    const all = [...seen, what];
    setSeen(all);
    if (all.includes('leave') && all.includes('join')) done();
  };
  const isUntouched = guests === GUESTS;
  return (
    <>
      <Row>
        <Btn variant="primary" disabled={guests.length < 3 || !guests.some((g) => g.id === 1)} onClick={() => change('leave', guests.filter((g) => g.id !== 1))}>
          Ana cancels
        </Btn>
        <Btn disabled={guests.some((g) => g.id === 4)} onClick={() => change('join', [LATE, ...guests])}>
          Dev joins at the top
        </Btn>
        <Btn
          variant="ghost"
          disabled={isUntouched}
          onClick={() => {
            setGuests(GUESTS);
            setRound(round + 1);
          }}
        >
          Start again
        </Btn>
      </Row>
      <Sides>
        <Side label="key={index}" tone="bad">
          <ul key={round} aria-label="List with the index as key" className="grid content-start gap-2 sm:min-h-[212px]">
            {guests.map((guest, index) => (
              <GuestRow key={index} guest={guest} />
            ))}
          </ul>
        </Side>
        <Side label="key={guest.id}" tone="good">
          <ul key={round} aria-label="List with the id as key" className="grid content-start gap-2 sm:min-h-[212px]">
            {guests.map((guest) => (
              <GuestRow key={guest.id} guest={guest} />
            ))}
          </ul>
        </Side>
      </Sides>
    </>
  );
}

/** The checks type in the rows, so say it in plain words when there are none yet. */
const needRows = async (t: Driver, count: number) =>
  t.expect((await t.count('css:li input')) === count, 'We want to type a time, but we can’t find an input in every row. Show one `li` with an `input` for each runner.');

const DOGS: Record<string, string> = { 1: 'Rex', 2: 'Bella', 3: 'Max' };
const AFTER = { 'Rex goes home': ['2'], 'The order flips': ['2', '1'], 'Max arrives first': ['3', '1', '2'] } as const;

export const lesson: Lesson = {
  id: 'lists-and-keys',
  goal: 'give list rows a key that keeps their memory with the right row, and use a key to start fresh on purpose.',
  words: [
    ['Key', 'A name tag you put on a row, so React knows which row is which in the next draw.'],
    ['Index', 'The position in a list. The first one has index 0.'],
    ['id', 'A value that belongs to one thing and never changes, like the number on a passport.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Who said “no nuts”?',
      intro: 'Two guest lists, same guests, same notes. Only the **key** is different. Tap **Ana cancels**, then let **Dev** join. You can also type in the notes.',
      View: Watch,
      takeaway: 'With `key={index}`, React thinks “the first row is still the first row”. So the first note stays where it is, and now it belongs to the wrong guest. With an **id** as key, the note moves along with its guest, or leaves with them.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A dog walker ticks off dogs. Each row remembers its own tick. Bella was walked already. Now the list changes: how does React know which tick is hers?',
      file: 'Dogs.jsx',
      lang: 'jsx',
      code: `
function DogRow({ dog }) {
  const [isWalked, setIsWalked] = useState(false);
  return (
    <li>
      <button onClick={() => setIsWalked(!isWalked)}>
        {isWalked ? '✓' : '○'} {dog.name}
      </button>
    </li>
  );
}

export default function Dogs({ dogs }) {
  return (
    <ul>
      {dogs.map((dog) => (
        <DogRow key={dog.id} dog={dog} />
      ))}
    </ul>
  );
}`,
      controls: { change: choice('What changes in the list?', ['Rex goes home', 'The order flips', 'Max arrives first']) },
      frames: ({ change }) => {
        const next = AFTER[change];
        const keys = next.map((id) => `${id}`).join(', ');
        return [
          { at: 'dogs.map((dog)', say: 'The first draw. `map` makes one row for each dog.', vars: { 'keys now': '1, 2' } },
          { at: 'key={dog.id}', say: 'Each row gets a name tag: Rex is 1, Bella is 2. The tag is for React only. `DogRow` doesn’t get it as a prop.', vars: { 'keys now': '1, 2' } },
          { at: 'useState(false)', say: 'Each row has its own memory. You tap Bella, so row 2 remembers “walked”.', vars: { 'keys now': '1, 2', 'row 2 remembers': 'walked' } },
          { at: 'function Dogs', say: `${change}. The parent sends a new list, and React draws again.`, vars: { 'keys before': '1, 2', 'keys now': keys } },
          {
            at: 'key={dog.id}',
            say:
              change === 'Rex goes home'
                ? 'React compares tags. 2 was there before, so that row keeps its memory. 1 is missing, so that row and its memory are removed.'
                : change === 'The order flips'
                  ? 'React compares tags. Both 1 and 2 were there before. It moves the rows, and each one takes its memory along.'
                  : 'React compares tags. 3 is new, so it gets a fresh row that starts at “not walked”. 1 and 2 keep their memory.',
            vars: { 'keys before': '1, 2', 'keys now': keys, 'row 2 remembers': 'walked' },
          },
          { at: "isWalked ? '✓'", say: 'Bella still has her tick, wherever she is in the list. With the index as key, the tick would belong to a **place**, not to a dog.', vars: { 'row 2 remembers': 'walked' } },
        ];
      },
      View: ({ values, index }) => {
        const ids: readonly string[] = index >= 3 ? AFTER[values.change] : ['1', '2'];
        return (
          <div className="grid min-h-[230px] content-start gap-2 rounded-2xl border bg-card p-4">
            <span className="text-sm font-medium text-soft">On the screen</span>
            {ids.map((id) => {
              const isWalked = id === '2' && index >= 2;
              return <Item key={id} title={`${isWalked ? '✓' : '○'} ${DOGS[id]}`} tone={isWalked ? 'good' : undefined} right={<Badge tone={index >= 4 && id === '3' ? 'info' : 'plain'}>{index === 0 ? 'no tag yet' : `key ${id}`}</Badge>} />;
            })}
          </div>
        );
      },
      more: {
        title: 'Keys are not only for lists',
        body: 'You can put a key on any component. When the key changes, React throws the old one away, with everything it remembers, and starts a new one. That is a clean way to empty a form when you switch to another person.',
        code: `// another friend = another key = an empty draft
<MessageBox key={friend.id} friend={friend} />`,
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'Someone typed “2 kg” in the first row, **Apples**. Then they delete Apples. What do they see?',
          code: `{fruits.map((fruit, index) => (
  <li key={index}>
    {fruit.name} <input placeholder="how much?" />
  </li>
))}
// Apples, Pears, Plums`,
          right: 1,
          options: [
            ['Pears and Plums, both empty', 'That is what we want. But key 0 still exists after the delete, so React keeps the first text field.'],
            ['Pears with “2 kg”, and Plums', 'Key 0 now means Pears. React keeps field 0, with its text, and only changes the name next to it.'],
            ['An empty list', 'Only one fruit was deleted. The other two are still drawn.'],
          ],
        },
        {
          ask: 'What happens when someone types in a row with this key?',
          code: `<Row key={Math.random()} item={item} />`,
          right: 2,
          options: [
            ['It is safe, because every key is unique', 'Unique isn’t enough. The key must also be the **same** in the next draw.'],
            ['React shows a warning about double keys', 'The numbers are never the same, so there is no warning. That makes it hard to notice.'],
            ['Each time the list draws, the rows are made new and the text is lost', 'Every draw has new keys. React thinks all old rows left and new ones came.'],
          ],
        },
        {
          ask: 'When is the index fine as a key?',
          right: 0,
          options: [
            ['When the list never changes its order, and nothing is added or removed', 'Then place 0 always means the same thing. The seven days of a week, for example.'],
            ['When the list is short', 'Three rows can mix up their text as easily as three hundred.'],
            ['Never, React gives an error', 'It works without an error. That is why this bug gets through so often.'],
          ],
        },
        {
          ask: 'A chat shows `<Draft friend={friend} />`. You type “love you” to Mum, then tap your boss. What is in the text field?',
          right: 1,
          options: [
            ['Nothing, it is a new friend', 'For React it is the same `Draft` in the same place, with a new prop. It keeps its state.'],
            ['“love you”', 'Same component, same place, so the state stays. `key={friend.id}` gives each friend a fresh draft.'],
            ['Your boss’s last message', 'Nothing loads that here. `Draft` only knows what was typed into it.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: '`Note` is given to you: a text field that remembers what you type. **Drop first** removes the first stop, and notes must stay with their stop. **Next trip** must give you an empty trip note. Fill in both keys.',
      file: 'Trip.jsx',
      lang: 'jsx',
      code: `
import { useState } from 'react';

export default function Trip() {
  const [stops, setStops] = useState(firstStops);
  const [trip, setTrip] = useState(1);
  return (
    <div>
      {stops.map((stop, index) => (
        <Note key={[[row]]} label={stop.name} />
      ))}
      <button onClick={() => setStops(stops.slice(1))}>
        Drop first
      </button>
      <hr />
      <Note key={[[fresh]]} label={\`Trip \${trip}\`} />
      <button onClick={() => setTrip(trip + 1)}>
        Next trip
      </button>
    </div>
  );
}`,
      gaps: {
        row: {
          answer: 'stop.id',
          alts: ['stop.name'],
          hint: 'Which value belongs to one stop, and stays the same when the list gets shorter?',
          say: (v) =>
            v === 'index'
              ? 'After you drop the first stop, the second one gets index 0, and also the first one’s note. Use something that belongs to the stop.'
              : /random|uuid|Date/i.test(v)
                ? 'That is a new key in every draw, so all notes are thrown away every time.'
                : v === 'stop'
                  ? 'A key has to be a text or a number. Use one field of `stop`.'
                  : undefined,
        },
        fresh: {
          answer: 'trip',
          hint: 'The note should start fresh when this value changes. What changes when you tap **Next trip**?',
          say: (v) => (/random|uuid|Date/i.test(v) ? 'That is a new key in every draw. The note would also be lost when you drop a stop.' : /^(\d+|["'].*["'])$/.test(v) ? 'That key never changes, so React keeps the old note. Use the value that changes with each trip.' : undefined),
        },
      },
      wrong: { row: 'index', fresh: 'trip' },
      run: {
        env: 'web',
        support: `
const firstStops = [{ id: 11, name: 'Lake' }, { id: 12, name: 'Castle' }, { id: 13, name: 'Beach' }];
function Note({ label }) {
  const [text, setText] = React.useState('');
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '64px 1fr', alignItems: 'center' }}>
      <span>{label}</span>
      <input aria-label={label} value={text} placeholder="type a note" onChange={(e) => setText(e.target.value)} />
    </div>
  );
}`,
        checks: [
          {
            name: 'A note stays with its stop',
            run: async (t) => {
              await t.render();
              await t.type('Lake', 'bring boots');
              await t.type('Castle', 'opens at ten');
              await t.click('Drop first');
              const note = await t.value('Castle');
              t.expect(note === 'opens at ten', `We wrote “opens at ten” for the Castle and dropped the Lake. Now the Castle’s note says “${note}”.`);
            },
          },
          {
            name: 'The next trip starts with an empty note',
            run: async (t) => {
              await t.render();
              await t.type('Trip 1', 'so much rain');
              await t.click('Next trip');
              const note = await t.value('Trip 2');
              t.expect(note === '', `Trip 2 starts with “${note}” from trip 1. It should be empty.`);
            },
          },
          {
            name: 'Notes survive a normal draw',
            run: async (t) => {
              await t.render();
              await t.type('Beach', 'towels');
              await t.click('Next trip');
              const note = await t.value('Beach');
              t.expect(note === 'towels', 'We wrote “towels” for the Beach, then the screen drew again, and the note was gone. The key changes in every draw.');
              await t.type('Trip 2', 'sunny');
              await t.click('Drop first');
              const tripNote = await t.value('Trip 2');
              t.expect(tripNote === 'sunny', 'We wrote “sunny” for trip 2, then dropped a stop. It is still trip 2, but its note is gone. That key may only change with the trip.');
            },
          },
        ],
      },
      passed: 'Both keys do their job. A key that stays the same keeps the memory. A key that changes starts fresh.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: "Write `Race`. It gets `round` (a number) and `runners`, a list like `{ id: 7, name: 'Sam' }`. Show one `li` per runner: a `label` with the name, and a text input for the time inside that label. A typed time stays with its runner when the order changes. When `round` changes, all inputs are empty again. Two runners can have the same name.",
      file: 'Race.jsx',
      starter: `export default function Race({ round, runners }) {
  // An input remembers its own text. You don't need state here.
  return (
    <ul>
      {/* one row per runner, with the right key */}
    </ul>
  );
}
`,
      answer: `export default function Race({ round, runners }) {
  return (
    <ul key={round}>
      {runners.map((runner) => (
        <li key={runner.id}>
          <label>
            {runner.name} <input placeholder="time" />
          </label>
        </li>
      ))}
    </ul>
  );
}
`,
      alts: [
        `import { useState } from 'react';
function Row({ name }) {
  const [time, setTime] = useState('');
  return <li><label>{name}<input value={time} onChange={(e) => setTime(e.target.value)} /></label></li>;
}
const Race = ({ round, runners }) => (
  <section>
    <h2>Round {round}</h2>
    <ol>{runners.map((r) => <Row key={\`\${round}-\${r.id}\`} name={r.name} />)}</ol>
  </section>
);
export default Race;`,
      ],
      wrong: [
        `export default function Race({ round, runners }) {
  return <ul key={round}>{runners.map((runner, index) => <li key={index}><label>{runner.name} <input /></label></li>)}</ul>;
}`,
        `export default function Race({ round, runners }) {
  return <ul key={round}>{runners.map((runner) => <li key={runner.name}><label>{runner.name} <input /></label></li>)}</ul>;
}`,
        `export default function Race({ round, runners }) {
  return <ul>{runners.map((runner) => <li key={round + runner.id}><label>{runner.name} <input /></label></li>)}</ul>;
}`,
        `export default function Race({ round, runners }) {
  return <ul>{runners.map((runner) => <li key={runner.id}><label>{runner.name} <input /></label></li>)}</ul>;
}`,
      ],
      hints: [
        'Go through the runners with `runners.map((runner) => (...))` and give back one `li` for each.',
        'The key goes on the outermost tag of a row: `<li key={runner.id}>`. A name isn’t safe, because two people can share it.',
        'To empty everything for a new round, put `key={round}` on the whole list: `<ul key={round}>`.',
      ],
      run: {
        env: 'web',
        preview: `
const people = [{ id: 7, name: 'Sam' }, { id: 3, name: 'Mia' }, { id: 9, name: 'Sam' }];
function Preview() {
  const [list, setList] = React.useState(people);
  const [round, setRound] = React.useState(1);
  if (typeof Race !== 'function') return null;
  return (
    <div>
      <p className="soft">Type a time, then use the buttons.</p>
      <style>{'ul, ol { list-style: none; padding: 0; }'}</style>
      <Race round={round} runners={list} />
      <button onClick={() => setList([...list].reverse())}>Flip the order</button>
      <button onClick={() => setRound(round + 1)}>Start round {round + 1}</button>
    </div>
  );
}`,
        checks: [
          {
            name: 'Every runner has a row with an input',
            run: async (t) => {
              await t.render('default', { round: 1, runners: [{ id: 7, name: 'Sam' }, { id: 3, name: 'Mia' }] });
              t.expect((await t.count('li')) === 2, `We gave it 2 runners. We found ${await t.count('li')} \`li\` rows.`);
              t.expect((await t.count('css:li label input')) === 2, 'Each row needs a `label` with the name, and an `input` inside that label.');
              t.expect((await t.text()).includes('Mia'), 'We don’t see the name “Mia”.');
            },
          },
          {
            name: 'A time stays with its runner',
            run: async (t) => {
              await t.render('default', { round: 1, runners: [{ id: 7, name: 'Sam' }, { id: 3, name: 'Mia' }] });
              await needRows(t, 2);
              await t.type('css:li:nth-child(2) input', '12.5');
              await t.render('default', { round: 1, runners: [{ id: 3, name: 'Mia' }, { id: 7, name: 'Sam' }] });
              const time = await t.value('css:li:nth-child(1) input');
              t.expect(time === '12.5', `We typed 12.5 for Mia, then the order flipped. Now Mia’s time is “${time}”. The key should belong to the runner, not to the place.`);
            },
          },
          {
            name: 'It works with two runners called Sam',
            run: async (t) => {
              await t.render('default', { round: 1, runners: [{ id: 7, name: 'Sam' }, { id: 9, name: 'Sam' }, { id: 3, name: 'Mia' }] });
              await needRows(t, 3);
              await t.type('css:li:nth-child(2) input', '14.0');
              await t.render('default', { round: 1, runners: [{ id: 9, name: 'Sam' }, { id: 3, name: 'Mia' }] });
              const time = await t.value('css:li:nth-child(1) input');
              t.expect(time === '14.0', `The second Sam ran 14.0. Then the first Sam left. The Sam who stayed now has “${time}”. A name isn’t unique, an id is.`);
            },
          },
          {
            name: 'A new round starts empty',
            run: async (t) => {
              const runners = [{ id: 3, name: 'Mia' }, { id: 4, name: 'Sam' }];
              await t.render('default', { round: 1, runners });
              await needRows(t, 2);
              await t.type('css:li:nth-child(1) input', '12.5');
              await t.type('css:li:nth-child(2) input', '13.1');
              await t.render('default', { round: 2, runners });
              for (const [i, { name }] of runners.entries()) {
                const time = await t.value(`css:li:nth-child(${i + 1}) input`);
                t.expect(time === '', `Round 2 started, but ${name}’s input says “${time}”. All inputs should be empty. No row may have a key from the round before.`);
              }
            },
          },
        ],
      },
      passed: 'All checks pass. You used a key in both ways: to keep the right memory, and to clear it on purpose.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Fix the “missing key” warning in the order form', body: 'The console warned that rows had no `key`. Now every row has its own **unique** key, and the warning is gone.' },
      file: 'OrderForm.jsx',
      lang: 'jsx',
      diff: `
  function OrderForm({ lines, onChange }) {
    return (
      <ul>
        {lines.map((line) => (
-         <li>
+         <li key={Math.random()}>
            {line.name}
            <input
              value={line.amount}
              onChange={(e) => onChange(line.id, e.target.value)}
            />
          </li>
        ))}
      </ul>
    );
  }`,
      bug: {
        line: 'key={Math.random()}',
        why: 'The key is unique, but it is a **new one in every draw**. So after each letter React removes all rows and builds new ones. The text field you were typing in is gone.',
        miss: 'That line is fine. What does React use to recognise a row in the next draw?',
        missAt: {
          '<li>': 'This old line had no key, so React used the position. Not great, but typing worked. Look at the line that took its place.',
          'onChange(line.id': 'This tells the parent about the new text, which is right. It does cause a new draw. What happens to the rows then?',
          'lines.map': 'Making rows with `map` is right. Look at the name tag each row gets.',
        },
      },
      questions: [
        {
          ask: 'Someone wants to order 12 of something. What happens when they type?',
          right: 2,
          options: [
            ['Nothing special, only the warning is gone', 'The warning is gone, but it was the harmless part.'],
            ['The numbers end up in the wrong row', 'That is what an index key can do. Here the rows don’t swap, they are thrown away.'],
            ['After the 1, the field loses focus, and on a phone the keyboard closes', 'The parent draws again, the key is new, so the field they were typing in was replaced by another one.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 0,
          options: [
            ['`key={line.id}`', 'Unique **and** the same in every draw. The rows even have the id already.'],
            ['`key={crypto.randomUUID()}`', 'A nicer random value, but still a new one in every draw. The same bug.'],
            ['Remove the key again', 'Typing works again, but React falls back to the position. That goes wrong as soon as a row is removed.'],
          ],
        },
      ],
      takeaway: 'ask two things about every key: is it **unique** in this list, and is it **the same in the next draw**? “Unique” alone isn’t enough.',
    },
  ],
  recap: {
    points: [
      'A key tells React which row is which from one draw to the next.',
      'Use an id that belongs to the data. It must be unique in the list, and stay the same.',
      '`key={index}` ties memory to a **place**. After a delete, an insert or a sort, text ends up with the wrong row.',
      '`key={Math.random()}` throws every row away in each draw.',
      'A changed key means a fresh start. Use it on purpose to reset a form.',
    ],
    explain: {
      ask: 'A teammate says: “I deleted the first row, but its text moved to the second one.” What do you say?',
      answer:
        'I bet the list uses the index as key. React matches rows by their key. When you delete the first row, the second one gets index 0, so React thinks it is still the same first row, and keeps the text field with its text. Use the id of the item as key. Then React sees that one id is gone, removes exactly that row, and the others keep what was typed in them.',
    },
    sources: [
      { title: 'React docs: Rendering lists', url: 'https://react.dev/learn/rendering-lists' },
      { title: 'React docs: Preserving and resetting state', url: 'https://react.dev/learn/preserving-and-resetting-state' },
    ],
  },
};
