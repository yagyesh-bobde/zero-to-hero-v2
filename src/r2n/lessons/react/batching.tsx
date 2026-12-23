import { useState } from 'react';
import { Btn, cn, Phone, Side, Sides, Stat, useTimeouts } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

const CHESTS = {
  A: { code: 'setCoins(coins + 1)', text: (coins: number) => `replace with ${coins + 1}`, gives: (coins: number) => coins + 1 },
  B: { code: 'setCoins((c) => c + 1)', text: () => 'add 1 to what you have', gives: (coins: number, i: number) => coins + i },
};
type Chest = keyof typeof CHESTS;

function Watch({ done }: WatchProps) {
  const [coins, setCoins] = useState(0);
  // The queue React builds for one tap, and how far it has read.
  const [tap, setTap] = useState<{ chest: Chest; from: number; read: number; isDrawn: boolean } | null>(null);
  const [opened, setOpened] = useState<Chest[]>([]);
  const { after } = useTimeouts();
  const isBusy = tap !== null && !tap.isDrawn;
  const chest = tap && CHESTS[tap.chest];
  const added = tap?.isDrawn ? coins - tap.from : null;

  const open = (name: Chest) => {
    const start = { chest: name, from: coins, read: 0, isDrawn: false };
    setTap(start);
    [1, 2, 3].forEach((read) => after(read * 380, () => setTap({ ...start, read })));
    after(1400, () => {
      setCoins(CHESTS[name].gives(coins, 3));
      setTap({ ...start, read: 3, isDrawn: true });
      const next = [...opened, name];
      setOpened(next);
      if (next.includes('A') && next.includes('B')) done();
    });
  };
  return (
    <Sides>
      <Side label="What a player sees">
        <Phone title="Treasure" label="Treasure game" height={232}>
          <div key={coins} className={cn('grid flex-1 place-items-center rounded-xl bg-muted text-3xl font-semibold tabular-nums', coins > 0 && 'animate-flash')}>
            {coins} {coins === 1 ? 'coin' : 'coins'}
          </div>
          <p className="text-center text-[13px] text-soft">Every chest: +3 coins</p>
          <div className="grid grid-cols-2 gap-2">
            {(['A', 'B'] as const).map((name) => (
              <Btn key={name} variant="primary" className="px-2" onClick={() => open(name)} disabled={isBusy}>
                Chest {name}
              </Btn>
            ))}
          </div>
        </Phone>
      </Side>
      <Side label="React’s to-do list for this tap">
        <p className="grid min-h-12 content-center text-[15px]">
          <span className={cn(!tap && 'text-soft')}>{tap ? `Chest ${tap.chest} calls this 3 times:` : 'Open a chest to see its three set calls.'}</span>
          {chest && <code className="font-mono text-[13.5px] font-medium">{chest.code}</code>}
        </p>
        <ol className="grid gap-1.5" aria-label="Queue">
          {[1, 2, 3].map((i) => {
            const isRead = tap !== null && i <= tap.read;
            return (
              <li key={i} className={cn('flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 text-sm transition-colors', !tap && 'border-dashed text-soft', isRead && 'border-info-line bg-info-bg text-info')}>
                <span>{tap && chest ? chest.text(tap.from) : `Set call ${i}`}</span>
                <span className="font-semibold tabular-nums">{isRead && chest ? `= ${chest.gives(tap.from, i)}` : ''}</span>
              </li>
            );
          })}
        </ol>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Coins added" value={added ?? '–'} tone={added === null ? undefined : added === 3 ? 'good' : 'bad'} />
          <Stat label="New draws" value={added === null ? '–' : 1} />
        </div>
      </Side>
    </Sides>
  );
}

export const lesson: Lesson = {
  id: 'batching',
  goal: 'predict what several set calls in one tap do, and use an updater function when they build on each other.',
  words: [
    ['Batching', 'React waits until your handler is finished, then handles all set calls together, with one new draw.'],
    ['Queue', 'A line of things to do, first come, first served. React puts every set call in one.'],
    ['Updater function', 'A small function you give to a set call, like `(c) => c + 1`. It means: “take the newest value and change it like this”.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The chest that loses two coins',
      intro: 'Each chest should give **3 coins**. Open **Chest A**, count, and then open **Chest B**.',
      View: Watch,
      takeaway: 'React collects all set calls of one tap and handles them together. That is **batching**. Chest A says “replace with 1” three times, and that is still 1. An **updater function** builds on the result before it, so nothing gets lost.',
      simulated: 'React reads this list in a blink. We slowed it down so you can follow it.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A toy robot takes several steps with one tap, and gets tired. That is a lot of set calls, but the screen changes only **once**.',
      file: 'Robot.jsx',
      lang: 'jsx',
      code: `
export default function Robot({ jumps }) {
  const [steps, setSteps] = useState(0);
  const [mood, setMood] = useState('fresh');

  function walk() {
    setMood('tired');
    for (let i = 0; i < jumps; i += 1) {
      setSteps((s) => s + 1);
    }
  }

  return (
    <button onClick={walk}>
      {steps} steps, {mood}
    </button>
  );
}`,
      controls: { jumps: choice('`jumps` from the parent', ['1', '2', '3'], '2') },
      frames: ({ jumps }) => {
        const n = Number(jumps);
        const adds = (count: number) => Array.from({ length: count }, () => '+1').join(', ');
        const old = { 'on screen': '0 steps, fresh' };
        return [
          { at: 'onClick={walk}', say: 'Someone taps the robot. `walk` starts.', vars: { ...old, 'mood queue': 'empty', 'steps queue': 'empty' } },
          { at: "setMood('tired')", say: 'The first set call. React writes it down in a queue. It does **not** draw yet, because the handler is still running.', vars: { ...old, 'mood queue': 'replace with tired', 'steps queue': 'empty' } },
          ...Array.from({ length: n }, (_, i) => ({
            at: 'setSteps((s) => s + 1)',
            say: i === 0 ? 'Next: an **updater function**. React writes down the function itself: “add 1 to whatever you have”.' : `Round ${i + 1} of the loop. One more “add 1” goes in the queue. Still no new draw.`,
            vars: { ...old, 'mood queue': 'replace with tired', 'steps queue': adds(i + 1) },
          })),
          {
            at: 'useState(0)',
            say: `The handler is done, so React draws **once**. Here it goes through the queue: start with 0, then ${n === 1 ? 'add 1' : `add 1, ${n} times`}. The answer is ${n}.`,
            vars: { ...old, steps: `${n}`, mood: 'tired' },
          },
          { at: '{steps} steps', say: 'Both changes show up together. Nobody ever sees a robot that walked but still looks fresh.', vars: { 'on screen': `${n} steps, tired`, steps: `${n}`, mood: 'tired' } },
        ];
      },
      more: {
        title: 'Do I always need an updater function?',
        body: 'No. For one set call in one tap, `setSteps(steps + 1)` is fine. Use an updater when the new value builds on the old one **and** something else could change it first: a loop, a second set call, a timer, or an answer from a server.',
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'In every question, `n` is 0 when the tap starts.',
      questions: [
        {
          ask: 'What does the screen show after one tap?',
          code: `function tap() {
  setN(n + 5);
  setN((x) => x + 1);
}`,
          right: 2,
          options: [
            ['1', 'The updater doesn’t start from the old 0. It gets the result of the line before it.'],
            ['5', 'The second line isn’t ignored. It adds 1 to what is already in the queue.'],
            ['6', 'First “replace with 5”, then “add 1 to that”. React goes through them in order.'],
          ],
        },
        {
          ask: 'And now, with the two lines the other way around?',
          code: `function tap() {
  setN((x) => x + 1);
  setN(n + 5);
}`,
          right: 1,
          options: [
            ['6', '`n + 5` is worked out right away with the old `n`. It means “replace with 5”, whatever was there.'],
            ['5', 'First 0 becomes 1. Then “replace with 5” throws that 1 away.'],
            ['1', 'The last call in the queue wins here, and that one says “replace with 5”.'],
          ],
        },
        {
          ask: 'One tap calls three different set functions. How often does React draw?',
          code: `function save() {
  setName('Ada');
  setIsOpen(false);
  setMessage('Saved');
}`,
          right: 0,
          options: [
            ['Once', 'React waits for the end of the handler, then draws with all three new values.'],
            ['Three times', 'That would show half-finished screens in between. Batching is there to prevent it.'],
            ['Not until the next tap', 'It doesn’t wait that long. It draws as soon as the handler is finished.'],
          ],
        },
        {
          ask: 'These calls come after an `await`, so the tap is long over. How often does React draw **after** the server answers?',
          code: `async function send() {
  await api.send(text);
  setText('');
  setIsSent(true);
}`,
          right: 1,
          options: [
            ['Twice, batching only works during a tap', 'That was true before React 18. Now it also works after an `await` and inside timers.'],
            ['Once', 'React batches these two as well. The text is cleared and “sent” appears in the same moment.'],
            ['Never, the handler has ended', 'Set calls work at any time, also long after the tap.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A bonus in a quiz does three things, in this order: add 10, **double** the score, then add 1. From 0 that gives 21. Write the two missing changes so they build on each other.',
      file: 'Bonus.jsx',
      lang: 'jsx',
      code: `
import { useState } from 'react';

export default function Bonus() {
  const [score, setScore] = useState(0);

  function bonus() {
    setScore((s) => s + 10);
    setScore((s) => [[double]]);
    setScore([[last]]);
  }

  return <button onClick={bonus}>Score: {score}</button>;
}`,
      gaps: {
        double: {
          answer: 's * 2',
          alts: ['2 * s', 's + s'],
          hint: '`s` is the newest score, with the 10 already added. Give back the double of it.',
          say: (v) => (/score/.test(v) ? '`score` is still the old photo from before the tap. `s` is the newest value.' : /=(?!=|>)/.test(v) ? 'Don’t change `s`. Give back a new number.' : undefined),
        },
        last: {
          answer: '(s) => s + 1',
          alts: ['s => s + 1'],
          hint: 'You need a whole updater function here, like the first line has: `(s) => ...`',
          say: (v) => (/^score/.test(v) ? 'That says “replace with the old score plus 1”. It throws the bonus away.' : /^s\s*\+/.test(v) ? '`s` doesn’t exist here yet. Write the whole function, with `(s) =>` in front.' : undefined),
        },
      },
      wrong: { double: 's * 2', last: 'score + 1' },
      run: {
        env: 'web',
        checks: [
          {
            name: 'One bonus gives 21',
            run: async (t) => {
              await t.render();
              await t.click('button');
              const text = await t.text();
              t.expect(text === 'Score: 21', `After one tap it says “${text}”. It should say “Score: 21”: 0 + 10, times 2, plus 1.`);
            },
          },
          {
            name: 'A second bonus builds on the first',
            run: async (t) => {
              await t.render();
              await t.click('button');
              await t.click('button');
              const text = await t.text();
              t.expect(text === 'Score: 63', `After two taps it says “${text}”. It should say “Score: 63”: 21 + 10, times 2, plus 1.`);
            },
          },
        ],
      },
      passed: 'Three changes, one draw, nothing lost. Each function starts where the one before it stopped.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Count snacks for a party. Show `Snacks: 0` and three buttons. **Add one** adds 1. **Add a box** calls your `addOne` function three times. **Order one** adds 1 after 2 seconds, with `setTimeout`. People may tap other buttons while they wait, and no snack may get lost.',
      file: 'Snacks.jsx',
      starter: `import { useState } from 'react';

export default function Snacks() {
  const [count, setCount] = useState(0);

  function addOne() {
    // 1. add one snack, also when this runs many times
  }

  return (
    <div>
      <p>Snacks: {count}</p>
      <button onClick={addOne}>Add one</button>
      {/* 2. Add a box   3. Order one */}
    </div>
  );
}
`,
      answer: `import { useState } from 'react';

export default function Snacks() {
  const [count, setCount] = useState(0);

  function addOne() {
    setCount((c) => c + 1);
  }

  function addBox() {
    addOne();
    addOne();
    addOne();
  }

  return (
    <div>
      <p>Snacks: {count}</p>
      <button onClick={addOne}>Add one</button>
      <button onClick={addBox}>Add a box</button>
      <button onClick={() => setTimeout(addOne, 2000)}>Order one</button>
    </div>
  );
}
`,
      alts: [
        `import { useState } from 'react';
const Snacks = () => {
  const [snacks, setSnacks] = useState(0);
  const add = (many) => setSnacks((old) => old + many);
  const order = () => { setTimeout(() => { add(1); }, 2000); };
  return (
    <main>
      <button onClick={order}>Order one</button>
      <button onClick={() => add(3)}>Add a box</button>
      <button onClick={() => add(1)}>Add one</button>
      <strong>{\`Snacks: \${snacks}\`}</strong>
    </main>
  );
};
export default Snacks;`,
      ],
      wrong: [
        `import { useState } from 'react';
export default function Snacks() {
  const [count, setCount] = useState(0);
  const addOne = () => setCount((c) => c + 1);
  return (
    <div>
      <p>Snacks: {count}</p>
      <button onClick={addOne}>Add one</button>
      <button onClick={() => { addOne(); addOne(); addOne(); }}>Add a box</button>
      <button onClick={() => setTimeout(addOne, 2)}>Order one</button>
    </div>
  );
}`,
        `import { useState } from 'react';
export default function Snacks() {
  const [count, setCount] = useState(0);
  function addOne() { setCount(count + 1); }
  return (
    <div>
      <p>Snacks: {count}</p>
      <button onClick={addOne}>Add one</button>
      <button onClick={() => { addOne(); addOne(); addOne(); }}>Add a box</button>
      <button onClick={() => setTimeout(addOne, 2000)}>Order one</button>
    </div>
  );
}`,
        `import { useState } from 'react';
export default function Snacks() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <p>Snacks: {count}</p>
      <button onClick={() => setCount(count + 1)}>Add one</button>
      <button onClick={() => setCount(count + 3)}>Add a box</button>
      <button onClick={() => setTimeout(() => setCount(count + 1), 2000)}>Order one</button>
    </div>
  );
}`,
      ],
      hints: [
        'In `addOne`, don’t use `count`. Tell React how to change the newest value: `setCount((c) => c + 1);`',
        'The box button calls `addOne()` three times in one handler.',
        'For the order: `onClick={() => setTimeout(addOne, 2000)}`. No brackets after `addOne`, or it runs right away.',
      ],
      run: {
        env: 'web',
        checks: [
          {
            name: 'Add one adds one',
            run: async (t) => {
              await t.render();
              await t.click('Add one');
              await t.click('Add one');
              const text = /Snacks: ?\d+/.exec(await t.text())?.[0] ?? 'nothing we can read';
              t.expect(text === 'Snacks: 2', `After two taps we see “${text}”. It should be “Snacks: 2”.`);
            },
          },
          {
            name: 'A box adds three',
            run: async (t) => {
              await t.render();
              await t.click('Add one');
              await t.click('Add a box');
              const text = /Snacks: ?\d+/.exec(await t.text())?.[0] ?? 'nothing we can read';
              t.expect(text !== 'Snacks: 2', 'One snack plus a box gives “Snacks: 2”. All three calls used the same old number. Use an updater function.');
              t.expect(text === 'Snacks: 4', `One snack plus a box gives “${text}”. It should be “Snacks: 4”.`);
            },
          },
          {
            name: 'An order arrives after 2 seconds',
            run: async (t) => {
              await t.render();
              await t.click('Order one');
              t.expect((await t.text()).includes('Snacks: 0'), 'The snack is there right away. It should arrive after 2 seconds.');
              await t.advance(1500);
              t.expect((await t.text()).includes('Snacks: 0'), 'The snack arrived too early. We waited 1.5 seconds, and it should take 2. `setTimeout` counts in thousandths of a second, so 2 seconds is 2000.');
              await t.advance(500);
              const text = /Snacks: ?\d+/.exec(await t.text())?.[0] ?? 'nothing we can read';
              t.expect(text === 'Snacks: 1', `Two seconds after the order we see “${text}”. It should be “Snacks: 1”.`);
            },
          },
          {
            name: 'Nothing gets lost while an order is on its way',
            run: async (t) => {
              await t.render();
              await t.click('Order one');
              await t.click('Add one');
              await t.click('Add one');
              await t.advance(2000);
              const text = /Snacks: ?\d+/.exec(await t.text())?.[0] ?? 'nothing we can read';
              t.expect(text === 'Snacks: 3', `One order, then two quick adds. After 2 seconds we see “${text}”. It should be “Snacks: 3”. The timer still holds the old \`count\`, so let React give you the newest one.`);
            },
          },
        ],
      },
      passed: 'All checks pass. One small updater function works in a tap, in a row of calls, and in a timer.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Add a whole album to the queue', body: 'You can now add an album with one tap. We add its songs one by one, so the order stays right, and show a short message at the end. The code is in `usePlayQueue`, a function that our screens share.' },
      file: 'usePlayQueue.jsx',
      lang: 'jsx',
      diff: `
  export function usePlayQueue() {
    const [queue, setQueue] = useState([]);
    const [message, setMessage] = useState('');

    function addSong(song) {
      setQueue([...queue, song]);
      setMessage(\`Added \${song.title}\`);
    }

+   function addAlbum(album) {
+     album.songs.forEach((song) => {
+       setQueue([...queue, song]);
+     });
+     setMessage(\`Added \${album.songs.length} songs\`);
+   }

-   return { queue, message, addSong };
+   return { queue, message, addSong, addAlbum };
  }`,
      bug: {
        line: '      setQueue([...queue, song]);',
        why: '`queue` is the same old list in every round of the loop. So each call says “replace with the old list plus **this one song**”, and the last call wins.',
        miss: 'That line is fine. Look for a set call that runs **many times** in one tap and starts from the same old value each time.',
        missAt: {
          'album.songs.forEach': 'Going through the songs is fine. What does each round tell React to do?',
          '`Added ${album.songs.length} songs`': 'This message is set once, so it is not lost. It does say something that isn’t true, though. Why not?',
          'setQueue([...queue, song]);': 'This one runs once per tap, so the old value is good enough. Look for the same code inside a loop.',
        },
      },
      questions: [
        {
          ask: 'Someone adds an album with 12 songs to an empty queue. What do they get?',
          right: 1,
          options: [
            ['12 songs, but slowly', 'React batches all 12 calls into one draw. Speed isn’t the problem.'],
            ['Only the last song, and a message that says “Added 12 songs”', 'Every call replaces the one before it. The message makes it worse: the app says it worked.'],
            ['Only the first song', 'Later calls replace earlier ones, so it is the last one that stays.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 2,
          options: [
            ['Put `await` before `setQueue`', 'A set call gives nothing back to wait for. And `queue` would still be the old list.'],
            ['Use a `for` loop in place of `forEach`', 'Another loop, the same old `queue` in every round.'],
            ['`setQueue((q) => [...q, song])`', 'Now each call starts from the newest list, with the songs before it already inside.'],
          ],
        },
      ],
      takeaway: 'when a set call is inside a **loop, a timer, or after an `await`**, check if it reads the old state. If it does, ask for an updater function.',
    },
  ],
  recap: {
    points: [
      'React waits until your handler is finished. Then it handles all set calls together, with **one** new draw.',
      '`setN(n + 1)` means “replace with this number”. The number comes from the old photo.',
      '`setN((x) => x + 1)` means “change the newest value like this”. Several of them add up.',
      'Use an updater function in loops, in timers and after an `await`.',
      'An updater function only gives back a new value. It doesn’t save, send or set anything else.',
    ],
    explain: {
      ask: 'A teammate asks: “I call setCount(count + 1) three times, but it only goes up by one. Why?” What do you say?',
      answer:
        'All three lines use the same `count`, the one from when this draw started. If it was 0, you told React three times: replace it with 1. React handles them together when the handler ends, so you get 1. Write `setCount((c) => c + 1)` instead. Then each call gets the result of the one before it, and three calls add three.',
    },
    sources: [
      { title: 'React docs: Queueing a series of state updates', url: 'https://react.dev/learn/queueing-a-series-of-state-updates' },
      { title: 'React docs: useState', url: 'https://react.dev/reference/react/useState' },
      { title: 'React blog: React 18, automatic batching', url: 'https://react.dev/blog/2022/03/29/react-v18' },
    ],
    versions: 'Since React 18, batching also works in timers and after an `await`. In React 17 and older it only worked inside React’s own handlers.',
  },
};
