import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Badge, Btn, Row } from '../../kit';
import { choice, codeStep, toggle, type Lesson, type WatchProps } from '../../types';

/** Its own small React app, so the draws we count are only the draws you cause. */
function Island({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const first = useRef(children);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const host = document.createElement('div');
    box.current?.append(host);
    const root = createRoot(host);
    root.render(first.current);
    setReady(true);
    return () => {
      host.remove();
      window.setTimeout(() => root.unmount());
    };
  }, []);
  return (
    <div className="min-w-0">
      <div ref={box} />
      {!ready && <div inert>{children}</div>}
    </div>
  );
}

/* ---------- four lists that get the same recipes ---------- */
type ListProps = { recipes: string[]; onOpen?: () => void; name: string; code: string };
function RecipeList({ recipes, name, code }: ListProps) {
  const draws = useRef(0);
  draws.current += 1;
  // It has to draw once at the start, and once for each recipe that was added.
  const wasted = draws.current - (recipes.length - 1);
  return (
    <div className="grid min-w-0 gap-2 rounded-xl border p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{name}</span>
        <Badge tone={wasted > 0 ? 'bad' : 'good'}>{wasted > 0 ? `${wasted} wasted` : 'No waste'}</Badge>
      </div>
      <div className="flex min-w-0 items-center justify-between gap-2">
        <code className="min-w-0 font-mono text-[12px] [overflow-wrap:anywhere] text-soft">{code}</code>
        <span key={draws.current} className="shrink-0 animate-flash rounded-lg bg-muted px-2 py-0.5 text-sm tabular-nums">
          drew {draws.current}×
        </span>
      </div>
    </div>
  );
}
const MemoList = memo(RecipeList);

function Page({ done }: WatchProps) {
  const [likes, setLikes] = useState(0);
  const [recipes, setRecipes] = useState(['Soup', 'Pancakes']);
  const stable = useCallback(() => undefined, []);
  useEffect(() => {
    if (likes >= 3 && recipes.length > 2) done();
  }, [likes, recipes, done]);
  return (
    <div className="grid gap-4">
      <Row>
        <Btn variant="primary" onClick={() => setLikes(likes + 1)}>
          Like
        </Btn>
        <Btn onClick={() => setRecipes([...recipes, `Recipe ${recipes.length + 1}`])}>Add a recipe</Btn>
        <span className="text-[15px] text-soft tabular-nums">Likes: {likes}</span>
      </Row>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <RecipeList name="A normal list" code="<List />" recipes={recipes} />
        <MemoList name="Wrapped in memo" code="<MemoList />" recipes={recipes} />
        <MemoList name="memo, plus a new function" code="<MemoList onOpen={() => …} />" recipes={recipes} onOpen={() => undefined} />
        <MemoList name="memo, plus a kept function" code="<MemoList onOpen={keptOpen} />" recipes={recipes} onOpen={stable} />
      </div>
    </div>
  );
}

const Watch = ({ done }: WatchProps) => (
  <Island>
    <Page done={done} />
  </Island>
);

export const lesson: Lesson = {
  id: 'memo',
  goal: 'stop a slow part of the screen from drawing for no reason, and spot the one prop that breaks it.',
  words: [
    ['Memoise', 'Keep the last result, and use it again when nothing it needs has changed.'],
    ['memo', 'A wrapper around a component. React skips its draw when all props are the same as last time.'],
    ['useMemo', 'A hook that keeps a **value** between draws, for example a sorted list.'],
    ['useCallback', 'A hook that keeps a **function** between draws.'],
    ['Dependencies', 'The list at the end, like `[songs]`. When something in it changes, React makes a fresh value.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The tiny function that ruins it',
      intro: 'None of these lists show the likes. So a like should not make them draw again. Tap **Like** three times and see which ones do. Then tap **Add a recipe**.',
      View: Watch,
      takeaway: '`memo` skips a draw only if **every** prop is the same as last time. A function written right there in the page is a brand new function on each draw. One new prop, and `memo` does nothing for you.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A music player. The song list is long and slow, so it should draw only when the songs change. Three helpers work together: `memo` for the component, `useMemo` for the list, `useCallback` for the function.',
      file: 'Player.jsx',
      lang: 'jsx',
      code: `
const SongList = memo(function SongList({ songs, onPlay }) {
  return songs.map((song) => (
    <button key={song} onClick={() => onPlay(song)}>{song}</button>
  ));
});

export default function Player({ library }) {
  const [volume, setVolume] = useState(5);
  const [now, setNow] = useState('nothing');

  const songs = useMemo(() => byName(library), [library]);
  const play = useCallback((song) => setNow(song), []);

  return (
    <>
      <button onClick={() => setVolume(volume + 1)}>Louder</button>
      <p>Volume {volume}, playing {now}</p>
      <SongList songs={songs} onPlay={play} />
    </>
  );
}`,
      controls: {
        event: choice('What happens', ['Tap Louder', 'Tap a song', 'A new library arrives']),
        without: toggle('Pretend `useCallback` is not there'),
      },
      frames: ({ event, without }) => {
        const fresh = event === 'A new library arrives';
        const start = {
          'Tap Louder': { at: 'const [volume', say: 'The person taps **Louder**. `volume` goes to 6, so React runs `Player` again from the top.' },
          'Tap a song': { at: 'const [now', say: 'The person taps a song. `now` changes, so React runs `Player` again from the top.' },
          'A new library arrives': { at: 'function Player', say: 'The parent sends a new `library`. React runs `Player` again from the top.' },
        }[event];
        const songs = fresh ? 'a new list' : 'the same list';
        const play = without ? 'a new function' : 'the same function';
        const draws = fresh || without;
        return [
          { ...start, vars: { library: fresh ? 'new' : 'same as before' } },
          {
            at: 'useMemo(',
            say: fresh
              ? '`useMemo` looks at its dependencies: `[library]`. It is a different library, so it sorts again and keeps the new list.'
              : '`useMemo` looks at its dependencies: `[library]`. It is the same library, so it doesn’t sort. It gives back the very same list as last time.',
            vars: { songs },
          },
          {
            at: 'useCallback(',
            say: without
              ? 'Without `useCallback`, this line makes a **new function** on every draw. It does the same job, but for React it is a different thing.'
              : '`useCallback` keeps the function from the first draw. The list is `[]`, so nothing can make it change.',
            vars: { songs, play },
          },
          { at: '<SongList', say: '`SongList` is wrapped in `memo`. So before drawing it, React compares each prop with the one from last time.', vars: { songs, play } },
          {
            at: 'memo(function SongList',
            say: draws
              ? fresh
                ? '`songs` is different, so the list draws. That is what we want: there are new songs to show.'
                : '`songs` is the same, but `onPlay` is not. One changed prop is enough. The whole slow list draws again, for nothing.'
              : 'Every prop is the same. React **skips** the list and keeps what is already on the screen.',
            vars: { songs, play, SongList: draws ? (fresh ? 'draws (needed)' : 'draws (wasted)') : 'skipped' },
          },
        ];
      },
      more: {
        title: 'When should you not bother?',
        body: 'Most of the time. React draws small components very fast. `memo` helps only when three things are true: the part draws **often**, it is **slow** enough to feel, and its props **usually stay the same**. Measure first with the Profiler in React DevTools. And try the simple fixes: keep state close to where it is used, and pass plain text or numbers instead of objects. If your project uses the React Compiler (next lesson), it does most of this for you.',
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      code: `
const Chart = memo(function Chart({ points, style }) {
  const [zoom, setZoom] = useState(1);
  // draws a big chart, and buttons to zoom
});

function Report({ points }) {
  const [note, setNote] = useState('');
  return (
    <>
      <input value={note} onChange={(e) => setNote(e.target.value)} />
      <Chart points={points} style={{ height: 200 }} />
    </>
  );
}`,
      questions: [
        {
          ask: 'Someone types 5 letters in the note. How many extra times does `Chart` draw?',
          right: 2,
          options: [
            ['0, because it is wrapped in `memo`', '`memo` looks at **all** props. `style={{ height: 200 }}` makes a new object on every draw of `Report`.'],
            ['1, and then `memo` remembers it', 'Each letter makes one more new object. The one from before never matches.'],
            ['5', 'Each letter draws `Report`, and that makes a new `style` object. It looks the same to us, but it is a different object.'],
          ],
        },
        {
          ask: 'You write `const box = { height: 200 };` **above** `Report`, outside the function, and pass `style={box}`. Now 5 letters again?',
          right: 0,
          options: [
            ['0 extra draws', 'The object is made once, when the file loads. Every draw passes the very same one. No hook needed.'],
            ['5 extra draws', '`box` is made only once now, because it is outside the function that runs again.'],
            ['It needs `useMemo` to work', '`useMemo` is for values made **inside** a component. This one never changes, so outside is simpler.'],
          ],
        },
        {
          ask: 'Someone taps a zoom button inside `Chart`, and `setZoom(2)` runs. Does `Chart` draw?',
          right: 1,
          options: [
            ['No, its props didn’t change', '`memo` only stops draws that come from the **parent**. A component’s own state always gets a draw.'],
            ['Yes', 'Its own state changed. `memo` compares props and has no say about state inside the component.'],
            ['Only if `Report` draws too', 'State draws the component it lives in. The parent isn’t involved.'],
          ],
        },
        {
          ask: 'An agent wraps `price * count` in `useMemo` “to make the shop faster”. What does a person notice?',
          right: 1,
          options: [
            ['The total shows up faster', 'One multiplication takes almost no time. There is nothing to win.'],
            ['Nothing', 'The sum was never slow. Now there is more code to read, and a list of dependencies that can go wrong.'],
            ['The first draw is faster', '`useMemo` never helps the first draw. The value has to be made at least once.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A parking garage shows its free spots. The person picks one. Picking must **not** draw the long list again, but a car that leaves must. Type the three missing pieces.',
      file: 'Garage.jsx',
      lang: 'jsx',
      code: `
import { memo, useCallback, useMemo, useState } from 'react';

const SpotList = [[wrap]](function SpotList({ spots, onPick }) {
  countDraw(); // only here so we can count
  return spots.map((s) => (
    <button key={s.id} onClick={() => onPick(s.id)}>{s.id}</button>
  ));
});

export default function Garage({ spots }) {
  const [picked, setPicked] = useState('none');
  const free = useMemo(
    () => spots.filter((s) => s.free),
    [[deps]],
  );
  const pick = [[keep]]((id) => setPicked(id), []);

  return (
    <>
      <p>Your spot: {picked}</p>
      <SpotList spots={free} onPick={pick} />
    </>
  );
}`,
      gaps: {
        wrap: {
          answer: 'memo',
          hint: 'Which wrapper makes React skip a component when its props are the same?',
          say: (v) => (v === 'useMemo' ? '`useMemo` keeps a value **inside** a component. To wrap a whole component, drop the “use”.' : undefined),
        },
        deps: {
          answer: '[spots]',
          hint: 'A list with every value the function uses from outside. Which value does the filter need?',
          say: (v) =>
            /^\[\s*\]$/.test(v)
              ? 'An empty list means “never again”. When a car leaves, the screen would keep showing the old spots.'
              : v === 'spots'
                ? 'Right value. But dependencies are always a **list**, so put it in square brackets.'
                : /free/.test(v)
                  ? '`free` is what we are making here. Which value do we make it **from**?'
                  : undefined,
        },
        keep: {
          answer: 'useCallback',
          hint: 'We want to keep a **function** between draws. Which hook does that?',
          say: (v) => (v === 'useMemo' ? '`useMemo` would **run** the function and keep its result. To keep the function itself, there is another hook.' : undefined),
        },
      },
      wrong: { wrap: 'memo', deps: '[]', keep: 'useCallback' },
      run: {
        env: 'web',
        support: `
const draws = [];
const countDraw = () => { draws.push(1); };`,
        preview: `
const garage = [{ id: 'A1', free: true }, { id: 'A2', free: false }, { id: 'B1', free: true }, { id: 'B2', free: false }];
function Preview() {
  const [spots, setSpots] = React.useState(garage);
  const [seen, setSeen] = React.useState(0);
  React.useEffect(() => {
    setSeen(draws.length);
    const id = setInterval(() => setSeen(draws.length), 200);
    return () => clearInterval(id);
  }, []);
  const next = spots.find((s) => !s.free);
  return (
    <div>
      {React.useMemo(() => <Garage spots={spots} />, [spots])}
      <hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '6px 0 12px' }} />
      <button disabled={!next} onClick={() => setSpots(spots.map((s) => (s === next ? { ...s, free: true } : s)))}>
        {next ? 'Car leaves ' + next.id : 'All spots are free'}
      </button>
      <p className="soft">The list drew {seen} times.</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'Picking a spot works',
            run: async (t) => {
              await t.render('default', { spots: [{ id: 'A1', free: true }, { id: 'A2', free: false }, { id: 'B1', free: true }] });
              const shown = (await t.texts('button')).join(', ');
              t.expect(shown === 'A1, B1', `The list shows “${shown}”. A1 and B1 are free, so it should show those two.`);
              await t.click('B1');
              t.expect((await t.text('p')) === 'Your spot: B1', `After tapping B1 the screen says “${await t.text('p')}”.`);
            },
          },
          {
            name: 'Picking doesn’t draw the list again',
            run: async (t) => {
              await t.render('default', { spots: [{ id: 'A1', free: true }, { id: 'B1', free: true }] });
              await t.click('B1');
              const draws = await t.eval('draws.length');
              t.expect(draws === 1, `The list drew ${draws} times. Only the picked spot changed, so once is enough. Which prop is new each time?`);
            },
          },
          {
            name: 'A car that leaves shows up',
            run: async (t) => {
              await t.render('default', { spots: [{ id: 'A1', free: true }, { id: 'A2', free: false }] });
              await t.render('default', { spots: [{ id: 'A1', free: true }, { id: 'A2', free: true }] });
              const shown = (await t.texts('button')).join(', ');
              t.expect(shown === 'A1, A2', `A2 is free now, but the list still shows “${shown}”. Look at the dependencies of \`useMemo\`.`);
            },
          },
        ],
      },
      passed: 'That’s it. `memo` compares, and `useMemo` and `useCallback` make sure there is nothing new to find.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'A book shop shows the books that cost **less than 10**. Tapping a book shows `Added: Moon Soup`. Finish `Shop`, and make sure the slow `BookList` draws only when `books` changes. Not when someone taps **Dark**, and not when a book is added. Leave `countDraw()` as the first line of `BookList`: we use it to count.',
      file: 'Shop.jsx',
      starter: `import { memo, useCallback, useMemo, useState } from 'react';

// 1. make React skip this one when its props are the same
function BookList({ books, onAdd }) {
  countDraw();
  return books.map((book) => (
    <button key={book.title} onClick={() => onAdd(book.title)}>
      {book.title}
    </button>
  ));
}

export default function Shop({ books }) {
  const [dark, setDark] = useState(false);
  const [added, setAdded] = useState('nothing');

  // 2. the books that cost less than 10, kept between draws

  // 3. a function that remembers the added title, kept too

  return (
    <>
      <button onClick={() => setDark(!dark)}>Dark</button>
      <p>Added: {added}</p>
      {/* 4. show the BookList here */}
    </>
  );
}
`,
      answer: `import { memo, useCallback, useMemo, useState } from 'react';

const BookList = memo(function BookList({ books, onAdd }) {
  countDraw();
  return books.map((book) => (
    <button key={book.title} onClick={() => onAdd(book.title)}>
      {book.title}
    </button>
  ));
});

export default function Shop({ books }) {
  const [dark, setDark] = useState(false);
  const [added, setAdded] = useState('nothing');

  const cheap = useMemo(() => books.filter((book) => book.price < 10), [books]);
  const add = useCallback((title) => setAdded(title), []);

  return (
    <>
      <button onClick={() => setDark(!dark)}>Dark</button>
      <p>Added: {added}</p>
      <BookList books={cheap} onAdd={add} />
    </>
  );
}
`,
      alts: [
        `import { memo, useMemo, useState } from 'react';
function Books({ books, onAdd }) {
  countDraw();
  return <ul>{books.map((b) => <li key={b.title}><button onClick={() => onAdd(b.title)}>{b.title}</button></li>)}</ul>;
}
const BookList = memo(Books);
const Shop = ({ books }) => {
  const [dark, setDark] = useState(false);
  const [added, setAdded] = useState('nothing');
  const cheap = useMemo(() => {
    return books.filter(({ price }) => price < 10);
  }, [books]);
  return (
    <div>
      <button onClick={() => setDark((d) => !d)}>Dark</button>
      <p>Added: {added}</p>
      <BookList books={cheap} onAdd={setAdded} />
    </div>
  );
};
export default Shop;`,
        `import { useMemo, useState } from 'react';
function BookList({ books, onAdd }) {
  countDraw();
  return books.map((b) => <button key={b.title} onClick={() => onAdd(b.title)}>{b.title}</button>);
}
export default function Shop({ books }) {
  const [dark, setDark] = useState(false);
  const [added, setAdded] = useState('nothing');
  const list = useMemo(
    () => <BookList books={books.filter((b) => b.price < 10)} onAdd={setAdded} />,
    [books],
  );
  return <><button onClick={() => setDark(!dark)}>Dark</button><p>Added: {added}</p>{list}</>;
}`,
      ],
      wrong: [
        `import { memo, useCallback, useMemo, useState } from 'react';
const BookList = memo(function BookList({ books, onAdd }) {
  countDraw();
  return books.map((book) => <button key={book.title} onClick={() => onAdd(book.title)}>{book.title}</button>);
});
export default function Shop({ books }) {
  const [dark, setDark] = useState(false);
  const [added, setAdded] = useState('nothing');
  const cheap = books.filter((book) => book.price < 10);
  const add = useCallback((title) => setAdded(title), []);
  return <><button onClick={() => setDark(!dark)}>Dark</button><p>Added: {added}</p><BookList books={cheap} onAdd={add} /></>;
}`,
        `import { memo, useCallback, useMemo, useState } from 'react';
const BookList = memo(function BookList({ books, onAdd }) {
  countDraw();
  return books.map((book) => <button key={book.title} onClick={() => onAdd(book.title)}>{book.title}</button>);
});
export default function Shop({ books }) {
  const [dark, setDark] = useState(false);
  const [added, setAdded] = useState('nothing');
  const cheap = useMemo(() => books.filter((book) => book.price < 10), []);
  const add = useCallback((title) => setAdded(title), []);
  return <><button onClick={() => setDark(!dark)}>Dark</button><p>Added: {added}</p><BookList books={cheap} onAdd={add} /></>;
}`,
        `import { memo, useCallback, useMemo, useState } from 'react';
const BookList = memo(function BookList({ books, onAdd }) {
  countDraw();
  return books.map((book) => <button key={book.title} onClick={() => onAdd(book.title)}>{book.title}</button>);
});
export default function Shop({ books }) {
  const [dark, setDark] = useState(false);
  const [added, setAdded] = useState('nothing');
  const cheap = useMemo(() => books.filter((book) => book.price < 10), [books]);
  return <><button onClick={() => setDark(!dark)}>Dark</button><p>Added: {added}</p><BookList books={cheap} onAdd={(title) => setAdded(title)} /></>;
}`,
      ],
      hints: [
        'Wrap the component: `const BookList = memo(function BookList({ books, onAdd }) { ... });`',
        'Keep the filtered list: `const cheap = useMemo(() => books.filter((book) => book.price < 10), [books]);`',
        'Keep the function: `const add = useCallback((title) => setAdded(title), []);`',
        'Then show it: `<BookList books={cheap} onAdd={add} />`. If it still draws too often, one of the two props is new each time.',
      ],
      run: {
        env: 'web',
        support: `
const draws = [];
const countDraw = () => { draws.push(1); };`,
        preview: `
const shelf = [{ title: 'Moon Soup', price: 8 }, { title: 'Tall Ships', price: 15 }, { title: 'Quiet Owls', price: 6 }];
function Preview() {
  const [books, setBooks] = React.useState(shelf);
  const [seen, setSeen] = React.useState(0);
  React.useEffect(() => {
    setSeen(draws.length);
    const id = setInterval(() => setSeen(draws.length), 200);
    return () => clearInterval(id);
  }, []);
  return (
    <div>
      {React.useMemo(() => <Shop books={books} />, [books])}
      <hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '6px 0 12px' }} />
      <button disabled={books.length > 3} onClick={() => setBooks([...books, { title: 'Snow Bread', price: 4 }])}>A new book arrives</button>
      <p className="soft">BookList drew {seen} times.</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'It shows only books that cost less than 10',
            run: async (t) => {
              await t.render('default', { books: [{ title: 'Moon Soup', price: 8 }, { title: 'Tall Ships', price: 15 }, { title: 'Quiet Owls', price: 6 }, { title: 'Old Maps', price: 10 }] });
              const shown = (await t.texts('button')).filter((text) => text !== 'Dark').join(', ');
              t.expect(shown !== '', 'There are no books on the screen yet. Show `<BookList ... />` below the text.');
              t.expect(shown === 'Moon Soup, Quiet Owls', `The list shows “${shown}”. Only Moon Soup (8) and Quiet Owls (6) cost less than 10.`);
            },
          },
          {
            name: 'Tapping a book adds it',
            run: async (t) => {
              await t.render('default', { books: [{ title: 'Moon Soup', price: 8 }] });
              await t.click('Moon Soup');
              t.expect((await t.text('p')) === 'Added: Moon Soup', `After tapping Moon Soup the screen says “${await t.text('p')}”. It should say “Added: Moon Soup”.`);
            },
          },
          {
            name: 'Dark doesn’t draw the list again',
            run: async (t) => {
              await t.render('default', { books: [{ title: 'Moon Soup', price: 8 }] });
              await t.click('Dark');
              await t.click('Dark');
              const draws = await t.eval('draws.length');
              t.expect(draws !== 0, '`countDraw()` never ran. Keep it as the first line of `BookList`, and show the list.');
              t.expect(draws === 1, `Two taps on Dark made the list draw ${Number(draws) - 1} extra times. Is it wrapped in \`memo\`? And is a list or a function made new on each draw?`);
            },
          },
          {
            name: 'Adding a book doesn’t draw the list again',
            run: async (t) => {
              await t.render('default', { books: [{ title: 'Moon Soup', price: 8 }] });
              await t.click('Moon Soup');
              const draws = await t.eval('draws.length');
              t.expect(draws === 1, `Adding a book made the list draw again (${draws} draws). Its books didn’t change.`);
            },
          },
          {
            name: 'New books do show up',
            run: async (t) => {
              await t.render('default', { books: [{ title: 'Moon Soup', price: 8 }] });
              await t.render('default', { books: [{ title: 'Moon Soup', price: 8 }, { title: 'Snow Bread', price: 4 }] });
              const shown = await t.texts('button');
              t.expect(shown.includes('Snow Bread'), 'A new book arrived, but it isn’t on the screen. The kept list has to be made again when `books` changes.');
            },
          },
        ],
      },
      passed: 'All checks pass. The list draws when its books change, and never for anything else.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Make the ride list fast', body: 'Typing a note for the driver felt slow, because every ride card drew on each letter. Cards are now wrapped in `memo`, so they **no longer draw** while typing. (`book` always stays the same function.)' },
      file: 'Rides.jsx',
      lang: 'jsx',
      diff: `
- function RideCard({ ride, onBook }) {
+ const RideCard = memo(function RideCard({ ride, onBook }) {
    return (
      <button onClick={() => onBook(ride.id)}>
        {ride.from} to {ride.to}
      </button>
    );
- }
+ });

  function Rides({ rides, book }) {
    const [note, setNote] = useState('');
    return (
      <>
        <NoteField value={note} onChange={setNote} />
        {rides.map((ride) => (
          <RideCard
            key={ride.id}
            ride={ride}
-           onBook={book}
+           onBook={() => book(ride.id)}
          />
        ))}
      </>
    );
  }`,
      bug: {
        line: 'onBook={() => book(ride.id)}',
        why: 'This makes a new function for every card on every draw. So `memo` always finds one prop that changed, and it never skips a card.',
        miss: 'That line does no harm. `memo` compares props. Which prop is new on every draw?',
        missAt: {
          'memo(function RideCard': 'Wrapping the card is a good idea. But it only works if the props stay the same. Do they?',
          'ride={ride}': 'Each `ride` comes from the same list, so it is the same object as last time. This prop is fine.',
          'onClick={() => onBook(ride.id)}': 'This function is new too, but it goes to a plain `<button>` inside the card. Nothing compares it.',
        },
      },
      questions: [
        {
          ask: 'What does someone notice who types a note?',
          right: 0,
          options: [
            ['Typing is still slow, nothing got better', 'All cards still draw on each letter. Now React also compares the props first, for nothing.'],
            ['The cards show old rides', 'The cards draw every time, so they are always up to date. The problem is speed, not wrong data.'],
            ['Booking stops working', 'A tap still calls `book` with the right id. That is why this is easy to miss: everything works, only slowly.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 1,
          options: [
            ['Wrap `onBook={() => book(ride.id)}` in `useCallback` inside the `map`', 'You can’t call a hook inside a loop. That breaks the rules of hooks.'],
            ['Go back to `onBook={book}`', '`book` is always the same function, and the card already passes `ride.id` by itself.'],
            ['Remove the `key`', 'React needs the key to match cards with rides. It has nothing to do with this.'],
          ],
        },
      ],
      takeaway: 'when you see `memo`, look at **where the component is used**. Any `() =>`, `{{ }}` or `[ ]` in its props cancels it.',
    },
  ],
  recap: {
    points: [
      'By default, a component draws when its parent draws. Most of the time that is fast and fine.',
      '`memo` skips the draw if every prop is the same as last time.',
      'Objects, lists and functions made during a draw are always new. Keep them with `useMemo` and `useCallback`, or make them outside the component.',
      'Everything the kept value uses belongs in the dependencies. Leave one out, and people see old data.',
      'First measure, then memoise. If your app only works **because** of it, there is a real bug to fix.',
    ],
    explain: {
      ask: 'A teammate asks: “I wrapped the row in `memo`, but it still draws every time. Why?” What do you say?',
      answer:
        'Memo compares each prop with the one from last time. Text and numbers match when they look the same. Objects, lists and functions only match when they are the very same thing. I bet one prop is made right there in the parent, like an arrow function or a style object. That one is new on every draw, so memo never skips. Move it outside the component, or keep it with useCallback or useMemo.',
    },
    sources: [
      { title: 'React docs: memo', url: 'https://react.dev/reference/react/memo' },
      { title: 'React docs: useMemo', url: 'https://react.dev/reference/react/useMemo' },
      { title: 'React docs: useCallback', url: 'https://react.dev/reference/react/useCallback' },
    ],
  },
};
