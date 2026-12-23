import { useRef, useState } from 'react';
import { Badge, Btn, cn, Item, Panel, Phone, Row, Side, useTimeouts } from '../../kit';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

type City = 'Rome' | 'Oslo';
const CITIES: Record<City, { degrees: number; ms: number }> = { Rome: { degrees: 31, ms: 2500 }, Oslo: { degrees: 4, ms: 600 } };
type Call = { id: number; city: City; place: number | null };

function Watch({ done }: WatchProps) {
  const [city, setCity] = useState<City | null>(null);
  const [calls, setCalls] = useState<Call[]>([]);
  const [left, setLeft] = useState<City | null>(null);
  const [right, setRight] = useState<City | null>(null);
  const newest = useRef<{ id: number; city: City | null }>({ id: 0, city: null });
  const arrived = useRef(0);
  const { after } = useTimeouts();

  const pick = (next: City) => {
    const id = newest.current.id + 1;
    newest.current = { id, city: next };
    setCity(next);
    setLeft(null);
    setRight(null);
    setCalls((old) => [...old.slice(-2), { id, city: next, place: null }]);
    after(CITIES[next].ms, () => {
      arrived.current += 1;
      const place = arrived.current;
      setCalls((old) => old.map((call) => (call.id === id ? { ...call, place } : call)));
      setLeft(next); // shows whatever comes in
      if (newest.current.id === id) setRight(next); // only the answer to the newest question
      if (newest.current.city !== next) done();
    });
  };
  const phone = (label: string, shown: City | null) => {
    const wrong = shown !== null && shown !== city;
    return (
      <Phone title={city ?? 'Weather'} label={label} height={210}>
        <div className={cn('grid flex-1 place-items-center rounded-xl border text-center', wrong ? 'border-bad-line bg-bad-bg text-bad' : 'border-transparent bg-muted')}>
          <span>
            <span className="block text-3xl font-semibold tabular-nums">{shown ? `${CITIES[shown].degrees}°` : city ? '…' : '?'}</span>
            <span className="text-xs">{shown ? (CITIES[shown].degrees > 20 ? 'Pack a T-shirt' : 'Pack a warm coat') : city ? 'Loading' : 'Pick a city'}</span>
          </span>
        </div>
      </Phone>
    );
  };
  return (
    <div className="mx-auto grid w-full min-w-0 max-w-[540px] gap-5">
      <Row>
        <Btn variant={city === 'Rome' ? 'outline' : 'primary'} onClick={() => pick('Rome')}>
          Rome
        </Btn>
        <Btn variant={city === 'Rome' ? 'primary' : 'outline'} onClick={() => pick('Oslo')}>
          Oslo
        </Btn>
      </Row>
      <div className="grid grid-cols-2 gap-3 sm:gap-6">
        <Side label="Shows every answer" tone="bad">
          {phone('App that shows every answer', left)}
        </Side>
        <Side label="Checks first" tone="good">
          {phone('App that checks first', right)}
        </Side>
      </div>
      <Panel title="Questions to the server">
        <div className="grid min-h-[124px] content-start gap-1.5">
          {calls.length === 0 && <p className="text-sm text-soft">None yet. Rome’s answer is slow, Oslo’s is fast.</p>}
          {calls.map((call) => (
            <div key={call.id} className="flex animate-rise items-center justify-between gap-2 text-sm">
              <span>
                {call.id}. Weather in {call.city}?
              </span>
              <Badge tone={call.place === null ? 'info' : 'plain'}>{call.place === null ? 'on its way' : `answer no. ${call.place}`}</Badge>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

const NEW_FIRST = 'Oslo’s answer';
const OLD_FIRST = 'Rome’s answer';
function WeatherView({ frame }: CodeViewProps<{ order: string }>) {
  const shown = frame.vars?.report ?? 'null';
  return (
    <Phone title={frame.vars?.city?.replace(/'/g, '') ?? 'Rome'} label="Weather app" height={150}>
      <Item title={shown === 'null' ? 'Loading…' : shown.replace(/'/g, '')} tone={shown === 'null' ? undefined : 'good'} />
    </Phone>
  );
}

export const lesson: Lesson = {
  id: 'fetch-races',
  goal: 'spot a screen that can show the wrong answer, and make old answers count for nothing.',
  words: [
    ['Fetch', 'To ask a server for data. The answer comes later, and you never know how much later.'],
    ['Promise', 'An object for an answer that isn’t here yet. `.then(...)` says what to do when it comes.'],
    ['Race condition', 'A bug where the result depends on who is faster.'],
    ['AbortController', 'A stop button for a fetch. It is built into the browser and into React Native.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The slow answer that wins',
      intro: 'Press **Rome**, and then quickly **Oslo**. Oslo’s weather comes fast. Now keep watching for a few seconds.',
      View: Watch,
      takeaway: 'You asked for Rome and then for Oslo, but Rome’s answer came **last**. The left app shows whatever arrives, so Oslo gets Rome’s weather. The right app asks first: “is this still the city on the screen?”',
      simulated: 'The server is made up. Rome always takes 2.5 seconds and Oslo 0.6 seconds, so you can see the race every time.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'Each time the effect runs, it gets its own little flag, `ignore`. The person picks Rome, and then Oslo. Choose which answer comes first.',
      file: 'Weather.jsx',
      lang: 'jsx',
      code: `
export default function Weather({ city }) {
  const [report, setReport] = useState(null);

  useEffect(() => {
    let ignore = false;
    setReport(null);

    getWeather(city).then((answer) => {
      if (!ignore) setReport(answer);
    });

    return () => {
      ignore = true;
    };
  }, [city]);

  return <p>{city}: {report ?? 'Loading…'}</p>;
}`,
      controls: { order: choice('What arrives first?', [NEW_FIRST, OLD_FIRST]) },
      frames: ({ order }) => {
        const rome = 'Rome’s ignore';
        const oslo = 'Oslo’s ignore';
        const start = [
          { at: 'let ignore = false', say: 'The city is Rome. The effect runs and makes a flag. This flag belongs to **Rome’s** run only.', vars: { city: "'Rome'", [rome]: 'false', report: 'null' } },
          { at: 'getWeather(city)', say: 'We ask the server about Rome. The answer isn’t here yet, so the code goes on.', vars: { city: "'Rome'", [rome]: 'false', report: 'null' } },
          { at: 'ignore = true', say: 'The person picks Oslo. React first runs the cleanup of Rome’s run. It flips **Rome’s** flag: from now on, ignore this one.', vars: { city: "'Oslo'", [rome]: 'true', report: 'null' } },
          { at: ['let ignore = false', 'getWeather(city)'], say: 'Then the effect runs for Oslo. It makes a **new** flag and asks the server. Two questions are on their way now.', vars: { city: "'Oslo'", [rome]: 'true', [oslo]: 'false', report: 'null' } },
        ];
        const osloIn = { at: 'if (!ignore) setReport(answer)', say: 'Oslo’s answer arrives. Its flag is still `false`, so we show it.', vars: { city: "'Oslo'", [rome]: 'true', [oslo]: 'false', report: "'4 degrees'" } };
        return order === NEW_FIRST
          ? [
              ...start,
              osloIn,
              { at: 'if (!ignore) setReport(answer)', say: 'Much later, Rome’s answer arrives. This function sees **Rome’s** flag. It is `true`, so nothing happens. The screen stays right.', vars: { city: "'Oslo'", [rome]: 'true', [oslo]: 'false', report: "'4 degrees'" } },
            ]
          : [
              ...start,
              { at: 'if (!ignore) setReport(answer)', say: 'Rome’s answer arrives first. Its flag is `true`, so we throw it away. Without the check, Oslo would show “31 degrees” for a moment.', vars: { city: "'Oslo'", [rome]: 'true', [oslo]: 'false', report: 'null' } },
              { ...osloIn, say: 'Then Oslo’s answer arrives. Its flag is still `false`, so we show it. The order made no difference.' },
            ];
      },
      View: WeatherView,
      more: {
        title: 'Do I have to write this every time?',
        body: 'Many teams use a data library, like TanStack Query, or the loading tools of their framework. Those handle old answers for you, and they also remember answers. You still need this lesson to review effects that fetch by hand, and agents write a lot of those.',
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'A search field. The code has **no** protection against races.',
      code: `
useEffect(() => {
  searchBooks(query).then((books) => {
    setBooks(books);
  });
}, [query]);`,
      questions: [
        {
          ask: 'Someone types “cat”, one letter at a time. How many questions does this typing send to the server?',
          right: 2,
          options: [
            ['One, for “cat”', 'React doesn’t wait until you finish typing. Each new `query` runs the effect.'],
            ['Two, the first and the last', 'Nobody skips the middle. Every change counts.'],
            ['Three: “c”, “ca” and “cat”', 'Each letter changes `query`, so each letter asks again.'],
          ],
        },
        {
          ask: 'The answers come back in this order: “cat”, “c”, “ca”. Which books are on the screen at the end?',
          right: 1,
          options: [
            ['The books for “cat”, because it was asked last', 'The screen doesn’t know what was asked last. Every answer replaces the one before.'],
            ['The books for “ca”', 'It arrived last, so it wrote last. The search field says “cat”, but the list is for “ca”.'],
            ['All of them, mixed together', '`setBooks` replaces the whole list. Nothing is mixed.'],
          ],
        },
        {
          ask: 'An agent adds: “wait until nobody has typed for 300 ms, then ask”. Is the race gone?',
          right: 0,
          options: [
            ['No, there are fewer questions, but a slow one can still arrive last', 'Type “cat”, wait, then type “cats”. Two questions are on their way again. Waiting makes the bug rarer, not impossible.'],
            ['Yes, because now there is only one question', 'Only while someone types without a pause. After a pause, there is a second question.'],
            ['Yes, because the server gets more time', 'The waiting happens before the question. It says nothing about how long the answer takes.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'The flag ignores an old answer. You can also **stop** the old question with an `AbortController`, so the phone doesn’t load data nobody wants. A stopped fetch fails with an error called `AbortError`. That isn’t a real problem, so don’t show it.',
      file: 'Songs.jsx',
      lang: 'jsx',
      code: `
import { useEffect, useState } from 'react';

export default function Songs({ band }) {
  const [text, setText] = useState('Loading');

  useEffect(() => {
    const controller = new AbortController();
    setText('Loading');

    const options = {
      signal: [[signal]],
    };
    fetch('/songs/' + band, options)
      .then((response) => response.text())
      .then(setText)
      .catch((error) => {
        if (error.name === [[name]]) return;
        setText('No connection');
      });

    return () => [[stop]];
  }, [band]);

  return <p>{band}: {text}</p>;
}`,
      gaps: {
        signal: {
          answer: 'controller.signal',
          hint: 'The controller is the stop button. Its `signal` is the wire that goes to the fetch.',
          say: (v) => (v === 'controller' ? 'That is the button itself. The fetch wants its wire: a property called `signal`.' : v === 'signal' ? 'There is no `signal` by itself. It belongs to the `controller`.' : undefined),
        },
        name: {
          answer: "'AbortError'",
          hint: 'Which error do you get when you stop a fetch yourself? Write its name in quotes. It is in the text above.',
          say: (v) => (/^AbortError$/.test(v) ? 'Almost. It is a piece of text, so put quotes around it.' : undefined),
        },
        stop: {
          answer: 'controller.abort()',
          hint: 'When the band changes, press the stop button. To abort means to stop early.',
          say: (v) => (v === 'controller.abort' ? 'That names the button, but doesn’t press it. Add the round brackets.' : /stop|cancel/.test(v) ? 'Right idea. The function is called `abort`.' : undefined),
        },
      },
      wrong: { signal: 'controller.signal', name: "'Error'", stop: 'controller.abort()' },
      run: {
        env: 'web',
        support: `
const SONGS = { Owls: { ms: 3000, text: 'Night, Moon, Mouse' }, Foxes: { ms: 500, text: 'Red, Run, Snow' }, Broken: { ms: 500 } };
const server = { sent: 0, stopped: 0 };
const fetch = (url, options = {}) => new Promise((resolve, reject) => {
  const song = SONGS[url.split('/').pop()];
  server.sent += 1;
  const id = setTimeout(() => {
    if (song.text) resolve({ ok: true, text: () => Promise.resolve(song.text) });
    else reject(new TypeError('Failed to fetch'));
  }, song.ms);
  options.signal?.addEventListener('abort', () => {
    clearTimeout(id);
    server.stopped += 1;
    reject(Object.assign(new Error('The operation was aborted.'), { name: 'AbortError' }));
  });
});`,
        preview: `
function Preview() {
  const [band, setBand] = React.useState('Owls');
  const [, look] = React.useState(0);
  React.useEffect(() => {
    const id = setInterval(() => look((n) => n + 1), 300);
    return () => clearInterval(id);
  }, []);
  return (
    <div>
      <button onClick={() => setBand('Owls')}>Owls (slow)</button>
      <button onClick={() => setBand('Foxes')}>Foxes (fast)</button>
      <button onClick={() => setBand('Broken')}>No network</button>
      <Songs band={band} />
      <p className="soft">Questions sent: {server.sent}, stopped: {server.stopped}</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'It shows the songs',
            run: async (t) => {
              await t.render('default', { band: 'Foxes' });
              await t.advance(600);
              const text = await t.text('p');
              t.expect(text === 'Foxes: Red, Run, Snow', `The answer came, but the screen says “${text}”.`);
            },
          },
          {
            name: 'Changing the band stops the old question',
            run: async (t) => {
              await t.render('default', { band: 'Owls' });
              await t.render('default', { band: 'Foxes' });
              const stopped = await t.eval('server.stopped');
              t.expect(stopped === 1, 'We switched to another band, but the first question still runs. Give the fetch its signal, and abort in the cleanup.');
              const soon = await t.text('p');
              t.expect(!soon.includes('No connection'), 'We stopped the old question ourselves, and now the screen says “No connection”. Skip the error that is called AbortError.');
              await t.advance(5000);
              const text = await t.text('p');
              t.expect(text === 'Foxes: Red, Run, Snow', `In the end the screen says “${text}”. It should show the songs of Foxes.`);
            },
          },
          {
            name: 'A real problem still shows a message',
            run: async (t) => {
              await t.render('default', { band: 'Broken' });
              await t.advance(600);
              const text = await t.text('p');
              t.expect(text === 'Broken: No connection', `The network failed, but the screen says “${text}”. It should say “No connection”.`);
            },
          },
        ],
      },
      passed: 'Yes. The old question is stopped, and a stop isn’t shown as an error. If more slow steps follow after the fetch, keep the `ignore` flag too: it protects all of them.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write the library page `Book`. `api.getBook(id)` is given to you, and it returns a promise for a book like `{ title: \'Momo\' }`. Show `Loading` until the book for **this** `id` is here, and then its title. When `id` changes, show `Loading` again. An old answer must never show up.',
      file: 'Book.jsx',
      starter: `import { useEffect, useState } from 'react';

export default function Book({ id }) {
  // 1. remember the book

  // 2. ask for it, and ignore old answers

  return <h1>Loading</h1>;
}
`,
      answer: `import { useEffect, useState } from 'react';

export default function Book({ id }) {
  const [book, setBook] = useState(null);

  useEffect(() => {
    let ignore = false;
    setBook(null);
    api.getBook(id).then((answer) => {
      if (!ignore) setBook(answer);
    });
    return () => {
      ignore = true;
    };
  }, [id]);

  return <h1>{book ? book.title : 'Loading'}</h1>;
}
`,
      alts: [
        `import React from 'react';
const Book = ({ id }) => {
  const [found, setFound] = React.useState({});
  React.useEffect(() => {
    let isCurrent = true;
    async function load() {
      const { title } = await api.getBook(id);
      if (isCurrent) setFound({ id, title });
    }
    load();
    return () => { isCurrent = false; };
  }, [id]);
  if (found.id !== id) return <p>Loading</p>;
  return <h2>{found.title}</h2>;
};
export default Book;`,
      ],
      wrong: [
        `import { useEffect, useState } from 'react';
export default function Book({ id }) {
  const [book, setBook] = useState(null);
  useEffect(() => {
    setBook(null);
    api.getBook(id).then(setBook);
  }, [id]);
  return <h1>{book ? book.title : 'Loading'}</h1>;
}`,
        `import { useEffect, useState } from 'react';
export default function Book({ id }) {
  const [book, setBook] = useState(null);
  useEffect(() => {
    let ignore = false;
    api.getBook(id).then((answer) => { if (!ignore) setBook(answer); });
    return () => { ignore = true; };
  }, [id]);
  return <h1>{book ? book.title : 'Loading'}</h1>;
}`,
        `import { useEffect, useRef, useState } from 'react';
export default function Book({ id }) {
  const [book, setBook] = useState(null);
  const ignore = useRef(false);
  useEffect(() => {
    ignore.current = false;
    setBook(null);
    api.getBook(id).then((answer) => { if (!ignore.current) setBook(answer); });
    return () => { ignore.current = true; };
  }, [id]);
  return <h1>{book ? book.title : 'Loading'}</h1>;
}`,
      ],
      hints: [
        'Keep the book in state: `const [book, setBook] = useState(null);` and show `{book ? book.title : \'Loading\'}`.',
        'In an effect with the list `[id]`, start with `let ignore = false;` and `setBook(null);`',
        'Ask, and check the flag before you set: `api.getBook(id).then((answer) => { if (!ignore) setBook(answer); });`',
        'The cleanup flips the flag: `return () => { ignore = true; };`',
      ],
      run: {
        env: 'web',
        support: `
const api = {
  calls: [],
  getBook(id) {
    return new Promise((resolve, reject) => { api.calls.push({ id, resolve, reject }); });
  },
};`,
        preview: `
const BOOKS = { 1: { title: 'The slow turtle', ms: 3000 }, 2: { title: 'The fast hare', ms: 500 } };
const answer = (id) => new Promise((resolve) => setTimeout(() => resolve({ title: BOOKS[id].title }), BOOKS[id].ms));
function Preview() {
  api.getBook = answer;
  const [id, setId] = React.useState(1);
  return (
    <div>
      <button onClick={() => setId(1)}>Turtle (slow)</button>
      <button onClick={() => setId(2)}>Hare (fast)</button>
      <div className="card"><Book id={id} /></div>
      <p className="soft">You picked: {id === 1 ? 'Turtle' : 'Hare'}. Tap one, then quickly the other.</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'It says Loading, and then the title',
            run: async (t) => {
              await t.render('default', { id: 1 });
              t.expect((await t.text()) === 'Loading', `Before the answer comes, it says “${await t.text()}”. It should say “Loading”.`);
              t.expect(Number(await t.eval('api.calls.length')) > 0, 'Nobody asked for the book. Call api.getBook(id) in an effect.');
              const asked = await t.eval('api.calls[0].id');
              t.expect(asked === 1, `It asked for book ${String(asked)}. It should ask for book 1, the id from the props.`);
              await t.eval("api.calls[0].resolve({ title: 'Momo' })");
              t.expect((await t.text()) === 'Momo', `The answer was “Momo”, but the screen says “${await t.text()}”.`);
            },
          },
          {
            name: 'A new id shows Loading again',
            run: async (t) => {
              await t.render('default', { id: 1 });
              t.expect(Number(await t.eval('api.calls.length')) > 0, 'Nobody asked for the book. Call api.getBook(id) in an effect.');
              await t.eval("api.calls[0].resolve({ title: 'Momo' })");
              await t.render('default', { id: 2 });
              const text = await t.text();
              t.expect(text === 'Loading', `We opened book 2, and its answer isn’t here yet. The screen says “${text}”, the old book. It should say “Loading”.`);
            },
          },
          {
            name: 'A slow old answer never wins',
            run: async (t) => {
              await t.render('default', { id: 1 });
              await t.render('default', { id: 2 });
              t.expect(Number(await t.eval('api.calls.length')) === 2, 'The id changed from 1 to 2, so there should be two questions, one for each book. Check the list at the end of the effect.');
              await t.eval("api.calls[1].resolve({ title: 'Heidi' })");
              await t.eval("api.calls[0].resolve({ title: 'Momo' })");
              const text = await t.text();
              t.expect(text === 'Heidi', `We are on book 2, “Heidi”. Then the slow answer for book 1 came, and now the screen says “${text}”.`);
            },
          },
          {
            name: 'An early old answer doesn’t show either',
            run: async (t) => {
              await t.render('default', { id: 1 });
              await t.render('default', { id: 2 });
              t.expect(Number(await t.eval('api.calls.length')) === 2, 'The id changed from 1 to 2, so there should be two questions, one for each book.');
              await t.eval("api.calls[0].resolve({ title: 'Momo' })");
              const text = await t.text();
              t.expect(text === 'Loading', `We are on book 2 and still waiting. The answer for book 1 came, and the screen says “${text}”. It should still say “Loading”.`);
            },
          },
        ],
      },
      passed: 'All checks pass. It doesn’t matter any more which answer is faster. That is how you end a race.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Fix the race when switching train stations', body: 'Old answers are now ignored. The flag lives in a ref, so it **survives** when the component draws again.' },
      file: 'Departures.jsx',
      lang: 'jsx',
      diff: `
  function Departures({ station }) {
    const [trains, setTrains] = useState([]);
+   const ignore = useRef(false);

    useEffect(() => {
+     ignore.current = false;
      getTrains(station).then((answer) => {
-       setTrains(answer);
+       if (!ignore.current) setTrains(answer);
      });
+     return () => {
+       ignore.current = true;
+     };
    }, [station]);

    return <TrainList title={station} trains={trains} />;
  }`,
      bug: {
        line: ['const ignore = useRef(false)', 'ignore.current = false;'],
        why: 'There is only **one** flag for all questions. The cleanup sets it to `true`, and a moment later the next run sets it back to `false`. So the old answer is welcome again.',
        miss: 'That line looks right, and by itself it is. Count the flags: how many questions can be on their way, and how many flags are there?',
        missAt: {
          'if (!ignore.current)': 'Checking before setting is right. But whose flag does an old answer look at?',
          'ignore.current = true;': 'The cleanup does flip the flag. What happens to it right after, when the effect runs for the new station?',
          '}, [station]);': 'The list is right. A new station needs a new question.',
        },
      },
      questions: [
        {
          ask: 'Someone taps **North** (slow), then **South** (fast). What is on the screen in the end?',
          right: 0,
          options: [
            ['The title South, with the trains from North', 'North’s late answer looks at the shared flag. South’s run set it to `false`, so North gets through.'],
            ['The trains from South, the race is fixed', 'It would be, with one flag per run. Here both share one.'],
            ['Nothing, all answers are ignored', 'The flag goes back to `false` when the new run starts, so answers do get through. Too many of them.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 1,
          options: [
            ['Delete the line that sets it back to `false`', 'Then the flag stays `true` after the first change, and no new station ever shows its trains.'],
            ['Use `let ignore = false` inside the effect', 'Each run makes its own flag. The cleanup of North flips only North’s flag.'],
            ['Make the flag state instead of a ref', 'It would still be one flag for everyone. And changing it would draw the screen for nothing.'],
          ],
        },
      ],
      takeaway: 'when an effect fetches, ask: **“what if this answer comes last?”** Then check that every run has its **own** flag or its own `AbortController`.',
    },
  ],
  recap: {
    points: [
      'Answers don’t always come back in the order you asked.',
      'Give each run of the effect its own `let ignore = false`, and flip it in the cleanup.',
      'An `AbortController` also stops the old fetch and saves data. Don’t show its `AbortError` to people.',
      'Waiting before you ask makes a race rarer. It doesn’t remove it.',
      'Clear the old data when the question changes, or it sits under the wrong title.',
    ],
    explain: {
      ask: 'A tester writes: “Sometimes I see the wrong profile. I can’t make it happen again.” What could it be?',
      answer:
        'That sounds like a race. You open one profile, and then quickly another one. If the first answer is slower, it arrives last and replaces the right one. On fast wifi you almost never see it. I would make the first request slow on purpose to see it every time. Then I would give each request its own flag, so an answer only counts if it is still for the profile on the screen.',
    },
    sources: [
      { title: 'React docs: useEffect, fetching data', url: 'https://react.dev/reference/react/useEffect#fetching-data-with-effects' },
      { title: 'React docs: Synchronizing with effects', url: 'https://react.dev/learn/synchronizing-with-effects' },
      { title: 'React docs: You might not need an effect, fetching data', url: 'https://react.dev/learn/you-might-not-need-an-effect#fetching-data' },
      { title: 'MDN: AbortController', url: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortController' },
    ],
  },
};
