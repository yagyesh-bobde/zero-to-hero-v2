import { useState } from 'react';
import { spy } from '../../engine/driver';
import { Btn, Log, Phone, Row, Side, Sides, useTimeouts, type LogLine } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

function Watch({ done }: WatchProps) {
  const [likes, setLikes] = useState(0);
  const [log, setLog] = useState<LogLine[]>([]);
  const { after, clear } = useTimeouts();
  const tap = () => {
    clear();
    setLikes(likes + 1);
    if (likes >= 1) done();
    setLog([`setLikes(${likes + 1})`, { text: `next line reads likes: ${likes}`, tone: 'warn' }]);
    after(900, () => {
      setLog((old) => [...old, { text: `React draws again. likes: ${likes + 1}`, tone: 'good' }]);
    });
  };
  return (
    <Sides>
      <Side label="What a person sees">
        <Phone title="Photo" label="Photo app" height={250}>
          <div className="grid flex-1 place-items-center rounded-xl bg-muted text-4xl font-semibold tabular-nums">{likes}</div>
          <Btn variant="primary" onClick={tap}>
            Like
          </Btn>
        </Phone>
      </Side>
      <Side label="What the code sees">
        <Log label="Inside the tap handler" lines={log} empty="Tap Like in the phone, two times." height={190} />
        <Row className="text-[15px] text-soft">The screen is right. But the line after the set still reads the old number.</Row>
      </Side>
    </Sides>
  );
}

export const lesson: Lesson = {
  id: 'state-snapshot',
  goal: 'explain why state looks old right after you set it, and write code that isn’t fooled by it.',
  words: [
    ['State', 'A value a component remembers between draws. You make one with `useState`.'],
    ['Render', 'React calls your component function to find out what the screen should look like.'],
    ['Snapshot', 'A photo of the state, taken when a render starts. It never changes during that render.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The number that is late',
      intro: 'Tap **Like** two times. Look at the screen, and at what the code reads right after it sets the number.',
      View: Watch,
      takeaway: 'Setting state doesn’t change the value you are holding. It asks React for a **new render**, and that new render gets the new value.',
      simulated: 'React draws again right away. We show the last line in the list a moment later, so you can follow the order.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A shop button adds one item and saves the new total. The trick: work out the next number **once**, and use that everywhere.',
      file: 'AddToCart.jsx',
      lang: 'jsx',
      code: `
export default function AddToCart({ onSave }) {
  const [count, setCount] = useState(0);

  function add() {
    const next = count + 1;
    setCount(next);
    onSave(next);
  }

  return <button onClick={add}>In cart: {count}</button>;
}`,
      controls: { start: choice('`count` before the tap', ['0', '4', '9']) },
      frames: ({ start }) => {
        const n = Number(start);
        return [
          { at: 'useState(0)', say: `This render has its own photo of the state. In it, \`count\` is ${n}. It stays ${n} until this render is over.`, vars: { count: `${n}` } },
          { at: 'function add()', say: 'You tap the button. `add` starts. It was made in this render, so it sees this render’s photo.', vars: { count: `${n}` } },
          { at: 'const next', say: `We work out the new number and give it a name. \`next\` is ${n + 1}.`, vars: { count: `${n}`, next: `${n + 1}` } },
          { at: 'setCount(next)', say: `We ask React: “next time, use ${n + 1}”. Look: \`count\` in our photo is **still ${n}**.`, vars: { count: `${n} (still)`, next: `${n + 1}` } },
          { at: 'onSave(next)', say: `We save \`next\`, so we save ${n + 1}. If we saved \`count\` here, we would save the old ${n}.`, vars: { count: `${n} (still)`, next: `${n + 1}`, saved: `${n + 1}` } },
          { at: ['useState(0)', 'return <button'], say: `Now React calls the function again. New render, new photo: \`count\` is ${n + 1}, and the button shows it.`, vars: { count: `${n + 1}` } },
        ];
      },
      more: {
        title: 'Why does React work like this?',
        body: 'A tap handler can take a while, for example when it waits for a server. If the numbers changed under its feet, half of your code would use the old value and half the new one. A photo keeps one tap consistent from start to end.',
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      code: `
function Score() {
  const [score, setScore] = useState(10);

  function win() {
    setScore(score + 5);
    console.log(score);
    setTimeout(() => {
      console.log(score);
    }, 3000);
  }

  return <button onClick={win}>{score}</button>;
}`,
      questions: [
        {
          ask: 'You tap once. What does the **first** `console.log` print?',
          right: 1,
          options: [
            ['15', '`setScore` asks for a new render. It doesn’t change the `score` this handler is holding.'],
            ['10', 'The handler holds the photo from this render, and in it `score` is 10.'],
            ['Nothing, it crashes', 'Reading state is always safe. You get the value from this render.'],
          ],
        },
        {
          ask: 'Three seconds later the button already shows 15. What does the **second** `console.log` print?',
          right: 2,
          options: [
            ['15, because the screen was updated by then', 'The screen belongs to the new render. This timer was made in the old one.'],
            ['20, because it runs again', 'Nothing adds to the score a second time. The timer only prints.'],
            ['10', 'The timer was created inside the first render. It keeps that photo, even three seconds later.'],
          ],
        },
        {
          ask: 'You want to print the new score right after setting it. What is the simplest fix?',
          right: 0,
          options: [
            ['Put `score + 5` in a variable, set it, and print the variable', 'You already know the next value. Give it a name and use it in both places.'],
            ['Wait one second, then print `score`', 'That handler keeps the old photo, no matter how long it waits.'],
            ['Write `await setScore(score + 5)`', '`setScore` doesn’t give back a promise, so there is nothing to wait for. The photo stays old too.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'This button turns the sound on and off, and shows a message. Right now the message would always be wrong. Type the two missing pieces, then tap the button in the preview.',
      file: 'SoundButton.jsx',
      lang: 'jsx',
      code: `
import { useState } from 'react';

export default function SoundButton() {
  const [isOn, setIsOn] = useState(false);
  const [message, setMessage] = useState('Tap me');

  function toggle() {
    const next = [[next]];
    setIsOn(next);
    setMessage([[which]] ? 'Sound is on' : 'Sound is off');
  }

  return <button onClick={toggle}>{message}</button>;
}`,
      gaps: {
        next: {
          answer: '!isOn',
          hint: 'The next value is the opposite of what it is now. In JS, `!` means “not”.',
          say: (v) => (v === 'isOn' ? 'That is the value we have now. We want the opposite.' : /^(true|false)$/.test(v) ? 'That works for one tap only. Use the value we have now to get the opposite.' : undefined),
        },
        which: {
          answer: 'next',
          hint: 'Which name holds the **new** value? The other one is still the old photo.',
          say: (v) => (v === 'isOn' ? '`isOn` is still the old photo here, so the message would be backwards. Which name holds the new value?' : undefined),
        },
      },
      wrong: { next: '!isOn', which: 'isOn' },
      run: {
        env: 'web',
        checks: [
          {
            name: 'The first tap says the sound is on',
            run: async (t) => {
              await t.render();
              await t.click('button');
              const text = await t.text();
              t.expect(text === 'Sound is on', `After one tap the button says “${text}”. It should say “Sound is on”.`);
            },
          },
          {
            name: 'The second tap says it is off',
            run: async (t) => {
              await t.render();
              await t.click('button');
              await t.click('button');
              const text = await t.text();
              t.expect(text === 'Sound is off', `After two taps the button says “${text}”. It should say “Sound is off”.`);
            },
          },
        ],
      },
      passed: 'That’s it. `next` is the new value, so the message and the sound always agree.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write `NextLevel`, one button for a game. The button itself says `Level 1`. Each tap goes up one level, so then it says `Level 2`, `Level 3` and so on. Each tap also calls `onSave` with the **new** level.',
      file: 'NextLevel.jsx',
      starter: `import { useState } from 'react';

export default function NextLevel({ onSave }) {
  // 1. remember the level, starting at 1

  function levelUp() {
    // 2. work out the new level, show it and save it
  }

  return <button onClick={levelUp}>Level 1</button>;
}
`,
      answer: `import { useState } from 'react';

export default function NextLevel({ onSave }) {
  const [level, setLevel] = useState(1);

  function levelUp() {
    const next = level + 1;
    setLevel(next);
    onSave(next);
  }

  return <button onClick={levelUp}>Level {level}</button>;
}
`,
      alts: [
        `import { useState } from 'react';
const NextLevel = ({ onSave }) => {
  const [n, setN] = useState(1);
  return (
    <button onClick={() => { onSave(n + 1); setN((old) => old + 1); }}>
      {\`Level \${n}\`}
    </button>
  );
};
export default NextLevel;`,
      ],
      wrong: [
        `import { useState } from 'react';
export default function NextLevel({ onSave }) {
  const [level, setLevel] = useState(1);
  function levelUp() {
    setLevel(level + 1);
    onSave(level);
  }
  return <button onClick={levelUp}>Level {level}</button>;
}`,
      ],
      hints: [
        'Make the state first: `const [level, setLevel] = useState(1);` and show `{level}` in the button.',
        'Inside `levelUp`, put the new number in its own variable: `const next = level + 1;`',
        'Use `next` two times: once in `setLevel(next)` and once in `onSave(next)`.',
      ],
      run: {
        env: 'web',
        preview: `
function Preview() {
  const [saved, setSaved] = React.useState([]);
  const Game = typeof NextLevel === 'function' ? NextLevel : null;
  return (
    <div>
      {Game ? <Game onSave={(level) => setSaved((old) => [...old, level])} /> : null}
      <p className="soft">Saved so far: {saved.length ? saved.map(String).join(', ') : 'nothing'}</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'It starts at level 1',
            run: async (t) => {
              await t.render('default', { onSave: spy('save') });
              t.expect((await t.text()) === 'Level 1', `The button says “${await t.text()}”. It should start with “Level 1”.`);
            },
          },
          {
            name: 'Two taps show level 3',
            run: async (t) => {
              await t.render('default', { onSave: spy('save') });
              await t.click('button');
              await t.click('button');
              t.expect((await t.text()) === 'Level 3', `After two taps the button says “${await t.text()}”. It should say “Level 3”.`);
            },
          },
          {
            name: 'Each tap saves the new level',
            run: async (t) => {
              await t.render('default', { onSave: spy('save') });
              await t.click('button');
              await t.click('button');
              const saved = (await t.calls('save')).map((args) => args[0]);
              t.expect(saved.length > 0, 'Nothing was saved. Call `onSave` inside `levelUp`.');
              t.expect(saved[0] !== 1, 'The first tap saved 1, the old level. After `setLevel`, `level` is still the old photo. Save the new number.');
              t.expect(saved.join() === '2,3', `Two taps saved ${saved.join(' and ')}. It should save 2 and then 3, one save for each tap.`);
            },
          },
        ],
      },
      passed: 'All checks pass. You named the next value once and used it twice. That habit removes a whole family of bugs.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Search as soon as the filter changes', body: 'When someone taps a filter, we now remember it **and** search right away. No extra button needed.' },
      file: 'FilterBar.jsx',
      lang: 'jsx',
      diff: `
  function FilterBar({ search }) {
    const [filter, setFilter] = useState('all');

    function pick(newFilter) {
      setFilter(newFilter);
+     search(filter);
    }

    return (
      <div>
        <button onClick={() => pick('all')}>All</button>
        <button onClick={() => pick('free')}>Free</button>
-       <button onClick={() => search(filter)}>Search</button>
      </div>
    );
  }`,
      bug: {
        line: 'search(filter);',
        why: '`filter` is the photo from before the tap. So the search always runs with the filter picked **last time**.',
        miss: 'That line does what it says. Look for a place that reads state right after setting it.',
        missAt: {
          'setFilter(newFilter)': 'This one is fine: it asks React to remember the new filter. What happens on the line after it?',
          'onClick={() => search(filter)}': 'That old button worked: by the time someone tapped it, a new render had the new filter. Look at the new line.',
        },
      },
      questions: [
        {
          ask: 'Someone opens the screen and taps **Free**. What do they get?',
          right: 0,
          options: [
            ['Results for “all”, while the filter says “free”', '`filter` is still `all` in this render, so the search is one tap behind.'],
            ['Results for “free”, but slower', 'The speed is the same. It is the value that is wrong.'],
            ['An empty screen', '`all` is a real filter, so results do show. That makes this bug easy to miss.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 2,
          options: [
            ['Put `search(filter)` above `setFilter(newFilter)`', '`filter` is the old photo on every line of this handler, not only after the set.'],
            ['Wrap the search in a `setTimeout`', 'The timer keeps the same old photo. It would only be wrong later.'],
            ['Call `search(newFilter)`', 'The handler already has the new value in its hand. No waiting, no tricks.'],
          ],
        },
      ],
      takeaway: 'when you see a set call, look at the lines below it and ask: **“does anything here still read the old value?”**',
    },
  ],
  recap: {
    points: [
      'Each render gets its own photo of the state. The photo never changes during that render.',
      'A set call asks for a **new** render. It doesn’t change the value you are holding.',
      'Handlers and timers keep the photo from the render that made them.',
      'Need the new value right away? Put it in a variable first, then use that variable.',
    ],
    explain: {
      ask: 'A teammate says: “I set the state, but the next line still logs the old value. Is React slow?” What do you say?',
      answer:
        'React isn’t slow. Your function is holding a photo of the state from when this render started. Setting state asks React to call the component again, and only that new call gets the new value. If you need the new value now, work it out first, keep it in a variable, and use that variable for both the set and the next line.',
    },
    sources: [
      { title: 'React docs: State as a snapshot', url: 'https://react.dev/learn/state-as-a-snapshot' },
      { title: 'React docs: useState', url: 'https://react.dev/reference/react/useState' },
    ],
  },
};
