import { useState } from 'react';
import { code, type Driver } from '../../engine/driver';
import { Badge, Btn, cn, Phone, Rich, Row, useTimeouts, type Tone } from '../../kit';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

/* ---------- 1. watch ---------- */

const TOTAL = 1000;
/** In this model one screen shows 4 rows. FlatList keeps 10 screens above and 10 below, and the first 10 rows. */
const SCREEN = 4;
const FIRST = 10;
const AROUND = 10 * SCREEN;

type Moment = { press: string; at: number | null };
const MOMENTS: Moment[] = [
  { press: 'Open both lists', at: null },
  { press: 'Scroll to the middle', at: 500 },
  { press: 'Fling to the end', at: TOTAL - SCREEN },
  { press: 'Start again', at: null },
];
const POSITION = [null, 0, 500, TOTAL - SCREEN];
const STORY = [
  'Two lists with the same 1,000 songs. Both are still closed.',
  'The left one builds **all** rows, and opens late. The right one starts with 10.',
  'The right one builds new rows around you, and throws the old ones away.',
  'After a fast fling, the right one shows blanks for a moment. Then the rows are there.',
];
const windowOf = (at: number) => ({ from: Math.max(0, at - AROUND), to: Math.min(TOTAL, at + SCREEN + AROUND) });
function builtBy(at: number | null, busy: boolean) {
  if (at === null) return 0;
  if (at === 0 && busy) return FIRST;
  const { from, to } = windowOf(at);
  return to - from + Math.min(FIRST, from);
}

function ListPhone({ label, tone, at, rows, built, wait }: { label: string; tone: Tone; at: number | null; rows: 'none' | 'blank' | 'full'; built: number; wait: string }) {
  const range = at === null ? null : tone === 'bad' ? { from: 0, to: built } : windowOf(at);
  return (
    <div className="grid min-w-0 content-start gap-2">
      <div className="text-center">
        <Badge tone={tone}>{label}</Badge>
      </div>
      <div className="grid gap-1 px-1">
        <div className="flex items-baseline justify-between gap-2 text-[13px]">
          <span className="text-soft">Rows built</span>
          <strong className={cn('text-base tabular-nums', built > 500 ? 'text-bad' : built > 0 && 'text-good')}>{built.toLocaleString('en')}</strong>
        </div>
        <div aria-hidden className="relative h-2.5 overflow-hidden rounded-full border bg-muted">
          {range && range.to > range.from && (
            <span
              className={cn('absolute inset-y-0', tone === 'bad' ? 'bg-bad' : 'bg-good')}
              style={{ left: `${(range.from / TOTAL) * 100}%`, width: `${((range.to - range.from) / TOTAL) * 100}%` }}
            />
          )}
        </div>
      </div>
      <Phone label={label} height={190}>
        {rows === 'none' && <span className="m-auto text-center text-[13px] text-soft">{wait}</span>}
        {rows !== 'none' &&
          at !== null &&
          Array.from({ length: SCREEN }, (_, i) =>
            rows === 'full' ? (
              <span key={i} className="h-6 shrink-0 truncate border-b text-[13px]">
                Song {(at + i + 1).toLocaleString('en')}
              </span>
            ) : (
              <span key={i} className="h-6 shrink-0" />
            ),
          )}
      </Phone>
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [step, setStep] = useState(0);
  const [leftBusy, setLeftBusy] = useState(false);
  const [rightBusy, setRightBusy] = useState(false);
  const { after, clear } = useTimeouts();
  const at = POSITION[step];
  const next = () => {
    clear();
    const to = (step + 1) % MOMENTS.length;
    setStep(to);
    setLeftBusy(to === 1);
    setRightBusy(to > 0);
    after(700, () => setRightBusy(false));
    after(1300, () => {
      setLeftBusy(false);
      if (to === 3) done();
    });
  };
  return (
    <>
      <Row className="justify-center">
        <Btn variant={step === 3 ? 'outline' : 'primary'} disabled={leftBusy || rightBusy} onClick={next}>
          {MOMENTS[step].press}
        </Btn>
      </Row>
      <p className="mx-auto min-h-12 max-w-[46ch] text-center text-[15px] text-soft">
        <Rich>{STORY[step]}</Rich>
      </p>
      <div className="mx-auto grid w-full max-w-[540px] grid-cols-2 gap-3 sm:gap-8">
        <ListPhone label="ScrollView" tone="bad" at={at} rows={at === null || leftBusy ? 'none' : 'full'} built={at === null ? 0 : TOTAL} wait={leftBusy ? 'Building rows…' : 'Closed'} />
        <ListPhone label="FlatList" tone="good" at={at} rows={at === null ? 'none' : rightBusy && step > 1 ? 'blank' : 'full'} built={builtBy(at, rightBusy)} wait="Closed" />
      </div>
    </>
  );
}

/* ---------- 2. code ---------- */

const SITUATIONS = ['First load', 'No songs', '500 songs', 'At the end'] as const;

function SongsPicture({ values }: CodeViewProps<{ now: (typeof SITUATIONS)[number] }>) {
  const { now } = values;
  const first = now === 'At the end' ? 497 : 1;
  return (
    <Phone title="Songs" label="Songs app" height={270}>
      {now === 'First load' && <span className="m-auto text-soft">Loading…</span>}
      {now === 'No songs' && <span className="m-auto text-soft">No songs yet</span>}
      {(now === '500 songs' || now === 'At the end') &&
        Array.from({ length: now === 'At the end' ? 4 : 6 }, (_, i) => (
          <span key={i} className="shrink-0 border-b pb-1.5">
            Song {first + i}
          </span>
        ))}
      {now === 'At the end' && <span className="py-1 text-center text-soft">Loading…</span>}
    </Phone>
  );
}

/* ---------- 4 and 5 ---------- */

/** Remembers the props of the list, so a check can play “the person scrolled to the end”. */
const LIST = `
const RNX = require('react-native');
const list = { props: null };
function FlatList(props) {
  list.props = props;
  return <RNX.FlatList {...props} />;
}
defineModule('react-native', { ...RNX, FlatList });
const server = { calls: 0 };
const alive = { count: 0, tell: () => undefined };
function useAlive() {
  React.useEffect(() => {
    alive.count += 1;
    alive.tell();
    return () => { alive.count -= 1; alive.tell(); };
  }, []);
}
function RowsBuilt({ total }) {
  const [count, setCount] = React.useState(0);
  React.useEffect(() => { alive.tell = () => setCount(alive.count); alive.tell(); return () => { alive.tell = () => undefined; }; }, []);
  return <RNX.Text style={{ fontSize: 14, color: '#52525b' }}>{'Rows built: ' + count + ' of ' + total}</RNX.Text>;
}
const rowStyle = { minHeight: 52, justifyContent: 'center', borderBottomWidth: 1, borderColor: '#e4e4e7' };`;

const loadMore = code('() => { server.calls += 1; }');
/** Plays “the person scrolled to the end” and says how often the list asked for more. */
const reachEnd = async (t: Driver) => {
  t.expect(await t.eval('list.props !== null'), 'We can’t find a `FlatList` on the screen.');
  const before = Number(await t.eval('server.calls'));
  await t.eval('void list.props.onEndReached?.({ distanceFromEnd: 0 })');
  return Number(await t.eval('server.calls')) - before;
};
/** Marks the row with this text, so we can see if the same row is still used later. */
const markRow = (t: Driver, text: string) => t.eval(`void [...document.querySelectorAll('#app *')].filter((el) => el.textContent.trim() === ${JSON.stringify(text)}).at(-1)?.setAttribute('data-mark', '1')`);
const markedText = async (t: Driver) => String(await t.eval("document.querySelector('[data-mark]')?.textContent.trim() ?? 'gone'"));

const TRAILS = ['Fox path', 'Lake loop', 'Mill hill'].map((name, i) => ({ code: `T${i + 1}`, name }));
const BOOKS = [
  { isbn: '111', title: 'The Glass Garden' },
  { isbn: '222', title: 'Nine Lamps' },
];
const MANY = Array.from({ length: 500 }, (_, i) => ({ isbn: `b${i}`, title: `Book ${i + 1}` }));

export const lesson: Lesson = {
  id: 'long-lists',
  goal: 'show a list of any length, with loading, empty and “load more”, and explain why it doesn’t slow the phone down.',
  words: [
    ['FlatList', 'A list that builds only the rows near the part you can see.'],
    ['Window', 'The part of the list that is built right now: the screen, plus some space above and below.'],
    ['renderItem', 'A function you give to the list. It gets one thing from your data and returns one row.'],
    ['Key', 'A name that belongs to one row and never changes. React uses it to know which row is which.'],
    ['onEndReached', 'The list calls it when the person gets close to the end. A good moment to load more.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'A thousand songs',
      intro: 'The same 1,000 songs in two kinds of list. Press the button and compare **Rows built**. The bar shows which rows exist.',
      View: Watch,
      takeaway: 'A `ScrollView` builds every row, also the 996 that nobody sees. A `FlatList` builds only a **window** around you: 10 screens above and 10 below. The price: after a very fast fling you may see blanks for a moment.',
      simulated: 'The times and “4 rows on one screen” are examples. The window size is the real default.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'One `FlatList` that handles every situation. Change the situation and see which lines matter.',
      file: 'Songs.jsx',
      lang: 'jsx',
      code: `
export default function Songs({ songs, loading, loadMore }) {
  const more = () => { if (!loading) loadMore(); };
  const bottom = loading && songs.length > 0;
  return (
    <FlatList
      data={songs}
      keyExtractor={(song) => song.id}
      renderItem={({ item }) => <SongRow song={item} />}
      initialNumToRender={10}
      windowSize={21}
      ListEmptyComponent={
        <Text>{loading ? 'Loading…' : 'No songs yet'}</Text>
      }
      ListFooterComponent={bottom ? <Text>Loading…</Text> : null}
      onEndReached={more}
      onEndReachedThreshold={0.5}
    />
  );
}`,
      controls: { now: choice('Situation', SITUATIONS) },
      frames: ({ now }) => {
        if (now === 'First load') {
          return [
            { at: 'data={songs}', say: 'The app has just opened. The songs are still on their way, so the list is empty.', vars: { 'songs.length': '0', loading: 'true' } },
            { at: 'ListEmptyComponent', say: 'With no data, the list shows this part instead.', vars: { 'songs.length': '0', loading: 'true' } },
            { at: "loading ? 'Loading…'", say: 'We are still loading, so we say that. Without this check, people would read “No songs yet” for a second, and that is a lie.', vars: { 'songs.length': '0', loading: 'true', shown: 'Loading…' } },
          ];
        }
        if (now === 'No songs') {
          return [
            { at: 'data={songs}', say: 'The answer is here, and there really are no songs.', vars: { 'songs.length': '0', loading: 'false' } },
            { at: "loading ? 'Loading…'", say: 'Now `loading` is `false`, so we can say it: “No songs yet”. An empty white screen would look broken.', vars: { 'songs.length': '0', loading: 'false', shown: 'No songs yet' } },
          ];
        }
        if (now === '500 songs') {
          return [
            { at: 'data={songs}', say: 'You give the list the data, not the rows. No `map` here. The list decides itself which rows to build.', vars: { 'songs.length': '500', 'rows built': '0' } },
            { at: 'initialNumToRender', say: 'First it builds 10 rows, so something is on the screen quickly. It should fill one screen, not much more.', vars: { 'songs.length': '500', 'rows built': '10' } },
            { at: 'renderItem', say: 'For each of them it calls `renderItem`. The song is in `item`.', vars: { 'songs.length': '500', 'rows built': '10' } },
            { at: 'keyExtractor', say: 'Each row gets the song’s own id as its key. If a new song arrives at the top, React knows that the others are the same rows as before.', vars: { 'songs.length': '500', key: "'song-1'" } },
            { at: 'windowSize', say: 'Then it builds more, a few at a time: 10 screens above, yours, and 10 below. That is 21. Rows outside are thrown away.', vars: { 'songs.length': '500', window: '21 screens' } },
          ];
        }
        return [
          { at: 'onEndReachedThreshold', say: '0.5 means: half a screen before the end. So we ask early, and people often don’t have to wait.', vars: { 'songs.length': '500', loading: 'false' } },
          { at: 'onEndReached={more}', say: 'You get close to the end, and the list calls `more`.', vars: { 'songs.length': '500', loading: 'false' } },
          { at: 'if (!loading)', say: 'We are not loading yet, so we ask for more. The list can call this again while the answer is on its way. Then `loading` is `true`, and we don’t ask twice.', vars: { 'songs.length': '500', loading: 'false' } },
          { at: 'ListFooterComponent', say: 'The footer is the last thing in the list. It shows “Loading…” below the last song.', vars: { 'songs.length': '500', loading: 'true' } },
          { at: 'keyExtractor', say: '50 new songs arrive. The old rows have the same keys as before, so they stay as they are. Only new rows are built.', vars: { 'songs.length': '550', loading: 'false' } },
        ];
      },
      View: SongsPicture,
      simulated: 'The picture is a drawing. The numbers 10 and 21 are the real defaults, so you can leave those two lines out.',
      more: {
        title: 'Something above the list?',
        body: 'A photo or a search field that scrolls away with the rows belongs **inside** the list, as `ListHeaderComponent`. Don’t put a `FlatList` into a `ScrollView` for that. Then the list can’t see where the screen ends, and builds every row.',
        lang: 'jsx',
        code: `
<FlatList
  ListHeaderComponent={<Photo />}
  data={songs}
  renderItem={renderSong}
/>`,
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'The search takes two seconds and then finds 12 hotels. What do people see before that?',
          code: `
<FlatList
  data={hotels}
  renderItem={renderHotel}
  ListEmptyComponent={<Text>No hotels found</Text>}
/>`,
          lang: 'jsx',
          right: 1,
          options: [
            ['An empty screen', 'The list has no data yet, so it shows `ListEmptyComponent`. It can’t know that you are still loading.'],
            ['“No hotels found”, for two seconds', 'Some people leave right then. While loading, show something else.'],
            ['A spinner, because the list is loading', '`FlatList` never shows one by itself. You must tell it what to show.'],
          ],
        },
        {
          ask: 'Each row has `const [open, setOpen] = useState(false)`. You open row 3, scroll 300 rows down, and come back. How is row 3?',
          right: 2,
          options: [
            ['Still open', 'State lives in the row. The row was thrown away when it left the window, and its state went with it.'],
            ['Open, but the wrong row is open', 'That happens with wrong keys. Here the keys are fine.'],
            ['Closed again', 'It was built again, from the start. Keep things people did **outside** the row, for example a list of open ids in the screen.'],
          ],
        },
        {
          ask: 'An agent wrote `onEndReached={loadMore}`, without looking at `loading`. While page 2 loads, a “Loading…” footer appears. What can happen?',
          right: 0,
          options: [
            ['Page 2 is loaded twice, and songs show up double', 'The footer makes the list longer. For the list that is a new end, so it may call `onEndReached` again.'],
            ['Nothing. The list waits until you are done', 'The list doesn’t know that you are loading. It only looks at lengths.'],
            ['The list jumps back to the top', 'New rows at the end don’t move the scroll position.'],
          ],
        },
        {
          ask: 'You don’t give a `keyExtractor`. Your data looks like `{ sku: \'A7\', name: \'Lamp\' }`. What does the list use as the key?',
          right: 1,
          options: [
            ['`sku`, because it is unique', 'The list can’t guess that. It only looks for `key` and `id`.'],
            ['The position in the list: 0, 1, 2…', 'It looks for `item.key`, then `item.id`, and then it takes the position. If a new lamp comes in on top, every row gets the wrong key.'],
            ['Nothing, and it crashes', 'It works, and looks fine at first. Trouble starts when rows are added or moved.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A list of hiking trails. Each trail has a `code` that never changes. Fill the four gaps, then scroll to the end in the preview: it loads 20 more each time. `TrailRow` is given to you.',
      file: 'TrailList.jsx',
      lang: 'jsx',
      code: `
import { FlatList, Text } from 'react-native';

export default function TrailList({ trails, loading, loadMore }) {
  return (
    <FlatList
      data={trails}
      [[name]]={(trail) => trail.code}
      renderItem={({ item }) => <TrailRow trail={item} />}
      [[empty]]={
        <Text>{loading ? 'Looking for trails…' : 'No trails here'}</Text>
      }
      [[end]]={() => {
        if ([[free]]) loadMore();
      }}
      onEndReachedThreshold={0.5}
    />
  );
}`,
      gaps: {
        name: {
          answer: 'keyExtractor',
          hint: '“Take the key out of the item.” Two words, and the second one is Extractor.',
          say: (v) => (v === 'key' ? '`key` is for one row. Here we give the list a **function** that finds the key.' : undefined),
        },
        empty: {
          answer: 'ListEmptyComponent',
          hint: 'Three words: List, then what the list is, then Component.',
          say: (v) => (v === 'ListFooterComponent' || v === 'ListHeaderComponent' ? 'That one always shows. We want the one for a list without data.' : undefined),
        },
        end: {
          answer: 'onEndReached',
          hint: 'It starts with “on”. The person has reached the …',
          say: (v) => (v === 'onScroll' ? 'That runs all the time while you scroll. There is one for the end.' : undefined),
        },
        free: {
          answer: '!loading',
          alts: ['loading === false', 'loading !== true'],
          hint: 'Only ask for more if we are **not** loading already.',
          say: (v) => (v === 'loading' ? 'That is the wrong way round: it asks only while it is already loading.' : v === 'true' ? 'Then it always asks, also twice for the same page.' : undefined),
        },
      },
      wrong: { name: 'keyExtractor', empty: 'ListFooterComponent', end: 'onEndReached', free: 'true' },
      run: {
        env: 'rn',
        support: `${LIST}
function TrailRow({ trail }) {
  useAlive();
  return <RNX.View style={rowStyle}><RNX.Text style={{ fontSize: 16 }}>{trail.name}</RNX.Text></RNX.View>;
}`,
        preview: `
import { View, Text } from 'react-native';
const page = (from) => Array.from({ length: 20 }, (_, i) => ({ code: 'T' + (from + i + 1), name: 'Trail ' + (from + i + 1) }));
function Preview() {
  const [trails, setTrails] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  React.useEffect(() => {
    if (!loading) return;
    const id = setTimeout(() => { setTrails((old) => [...old, ...page(old.length)]); setLoading(false); }, 1000);
    return () => clearTimeout(id);
  }, [loading]);
  return (
    <View style={{ flex: 1, paddingTop: 52, paddingHorizontal: 18, backgroundColor: '#fff' }}>
      <Text style={{ fontSize: 24, fontWeight: '700' }}>Trails near you</Text>
      <RowsBuilt total={trails.length} />
      <View style={{ flex: 1, marginTop: 8 }}>
        {typeof TrailList === 'function' ? <TrailList trails={trails} loading={loading} loadMore={() => setLoading(true)} /> : null}
      </View>
    </View>
  );
}`,
        checks: [
          {
            name: 'An empty list says why it is empty',
            run: async (t) => {
              await t.render('default', { trails: [], loading: true, loadMore });
              t.expect((await t.text()).includes('Looking for trails…'), 'We are loading and have no trails yet. The screen should say “Looking for trails…”.');
              await t.render('default', { trails: [], loading: false, loadMore });
              t.expect((await t.text()).includes('No trails here'), 'There are no trails. The screen should say “No trails here”.');
              await t.render('default', { trails: TRAILS, loading: false, loadMore });
              t.expect(!(await t.text()).includes('No trails here'), 'There are three trails, and the screen still says “No trails here”.');
            },
          },
          {
            name: 'At the end it asks for more, once',
            run: async (t) => {
              await t.render('default', { trails: TRAILS, loading: false, loadMore });
              t.expect((await reachEnd(t)) === 1, 'We scrolled to the end, and `loadMore` was not called.');
              await t.render('default', { trails: TRAILS, loading: true, loadMore });
              t.expect((await reachEnd(t)) === 0, 'It is already loading, and it asked for more again. The same page comes twice.');
            },
          },
          {
            name: 'A new trail on top doesn’t mix up the rows',
            run: async (t) => {
              await t.render('default', { trails: TRAILS, loading: false, loadMore });
              await markRow(t, 'Fox path');
              await t.render('default', { trails: [{ code: 'T9', name: 'Sea walk' }, ...TRAILS], loading: false, loadMore });
              const now = await markedText(t);
              t.expect(now === 'Fox path', `We added a trail at the top. The row that showed “Fox path” now shows “${now}”. The key must come from the trail, not from its place.`);
            },
          },
        ],
      },
      passed: 'It loads page after page, never the same one twice, and an empty list explains itself.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Build `Library({ books, loading, loadMore })` with a `FlatList`. `<BookRow book={book} />` draws one row and is given to you. Every book has its own `isbn` (a book number that never changes). With no books it says `Loading…` while `loading` is true, and `No books yet` when it is false. At the end of the list it calls `loadMore()`, but **not** while it is loading.',
      file: 'Library.jsx',
      starter: `import { FlatList, Text } from 'react-native';

export default function Library({ books, loading, loadMore }) {
  return (
    <FlatList
      data={books}
    />
  );
}
`,
      answer: `import { FlatList, Text } from 'react-native';

export default function Library({ books, loading, loadMore }) {
  return (
    <FlatList
      data={books}
      keyExtractor={(book) => book.isbn}
      renderItem={({ item }) => <BookRow book={item} />}
      ListEmptyComponent={
        <Text>{loading ? 'Loading…' : 'No books yet'}</Text>
      }
      onEndReached={() => {
        if (!loading) loadMore();
      }}
      onEndReachedThreshold={0.5}
    />
  );
}
`,
      alts: [
        `import * as React from 'react';
import { FlatList, Text, View } from 'react-native';
const getKey = ({ isbn }) => 'book-' + isbn;
const drawRow = (info) => <BookRow book={info.item} />;
const Library = (props) => {
  function more() {
    if (props.loading) return;
    props.loadMore();
  }
  const Empty = () => <Text>No books yet</Text>;
  if (props.loading && props.books.length === 0) return <View><Text>Loading…</Text></View>;
  return <FlatList data={props.books} renderItem={drawRow} keyExtractor={getKey} onEndReached={more} ListEmptyComponent={Empty} initialNumToRender={12} />;
};
export default Library;`,
      ],
      wrong: [
        `import { ScrollView, Text } from 'react-native';
export default function Library({ books, loading, loadMore }) {
  return (
    <ScrollView>
      {books.length === 0 && <Text>{loading ? 'Loading…' : 'No books yet'}</Text>}
      {books.map((book) => <BookRow key={book.isbn} book={book} />)}
    </ScrollView>
  );
}`,
        `import { FlatList, Text } from 'react-native';
export default function Library({ books, loading, loadMore }) {
  return (
    <FlatList
      data={books}
      keyExtractor={(book) => book.isbn}
      renderItem={({ item }) => <BookRow book={item} />}
      ListEmptyComponent={<Text>No books yet</Text>}
      onEndReached={loadMore}
    />
  );
}`,
        `import { FlatList, Text } from 'react-native';
export default function Library({ books, loading, loadMore }) {
  return (
    <FlatList
      data={books}
      keyExtractor={(book, index) => String(index)}
      renderItem={({ item }) => <BookRow book={item} />}
      ListEmptyComponent={<Text>{loading ? 'Loading…' : 'No books yet'}</Text>}
      onEndReached={() => { if (!loading) loadMore(); }}
    />
  );
}`,
      ],
      hints: [
        'One row: `renderItem={({ item }) => <BookRow book={item} />}`. The book is in `item`.',
        'The key: `keyExtractor={(book) => book.isbn}`.',
        'No books: `ListEmptyComponent={<Text>{loading ? \'Loading…\' : \'No books yet\'}</Text>}`.',
        'The end: `onEndReached={() => { if (!loading) loadMore(); }}`.',
      ],
      run: {
        env: 'rn',
        support: `${LIST}
function BookRow({ book }) {
  useAlive();
  return <RNX.View style={rowStyle}><RNX.Text style={{ fontSize: 16 }}>{book.title}</RNX.Text></RNX.View>;
}`,
        preview: `
import { View, Text } from 'react-native';
const shelf = (from) => Array.from({ length: 100 }, (_, i) => ({ isbn: 'b' + (from + i), title: 'Book ' + (from + i + 1) }));
function Preview() {
  const [books, setBooks] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  React.useEffect(() => {
    if (!loading) return;
    const id = setTimeout(() => { setBooks((old) => [...old, ...shelf(old.length)]); setLoading(false); }, 1000);
    return () => clearTimeout(id);
  }, [loading]);
  return (
    <View style={{ flex: 1, paddingTop: 52, paddingHorizontal: 18, backgroundColor: '#fff' }}>
      <Text style={{ fontSize: 24, fontWeight: '700' }}>Library</Text>
      <RowsBuilt total={books.length} />
      <View style={{ flex: 1, marginTop: 8 }}>
        {typeof Library === 'function' ? <Library books={books} loading={loading} loadMore={() => setLoading(true)} /> : null}
      </View>
    </View>
  );
}`,
        checks: [
          {
            name: 'It shows the books',
            run: async (t) => {
              await t.render('default', { books: BOOKS, loading: false, loadMore });
              const text = await t.text();
              for (const { title } of BOOKS) t.expect(text.includes(title), `We gave it two books, but “${title}” is not on the screen.`);
            },
          },
          {
            name: 'Without books it says “Loading…” or “No books yet”',
            run: async (t) => {
              await t.render('default', { books: [], loading: true, loadMore });
              const first = await t.text();
              t.expect(first.includes('Loading…') && !first.includes('No books yet'), `While loading, the screen says “${first}”. It should say “Loading…”.`);
              await t.render('default', { books: [], loading: false, loadMore });
              const second = await t.text();
              t.expect(second.includes('No books yet') && !second.includes('Loading…'), `With no books, the screen says “${second}”. It should say “No books yet”.`);
            },
          },
          {
            name: '500 books: only a part is built',
            run: async (t) => {
              await t.render('default', { books: MANY, loading: false, loadMore });
              const built = Number(await t.eval("[...document.querySelectorAll('#app *')].filter((el) => !el.children.length && /^Book \\d+$/.test(el.textContent.trim())).length"));
              t.expect(built > 0, 'We gave it 500 books, and no row is on the screen.');
              t.expect(built <= 100, `It built ${built} rows right away. A \`FlatList\` starts with only a few.`);
            },
          },
          {
            name: 'At the end it asks for more, but not while loading',
            run: async (t) => {
              await t.render('default', { books: BOOKS, loading: false, loadMore });
              t.expect((await reachEnd(t)) === 1, 'We scrolled to the end, and `loadMore` was not called once.');
              await t.render('default', { books: BOOKS, loading: true, loadMore });
              t.expect((await reachEnd(t)) === 0, 'It is already loading, and `loadMore` was called again.');
            },
          },
          {
            name: 'A new book on top doesn’t mix up the rows',
            run: async (t) => {
              await t.render('default', { books: BOOKS, loading: false, loadMore });
              await markRow(t, 'The Glass Garden');
              await t.render('default', { books: [{ isbn: '333', title: 'Salt Road' }, ...BOOKS], loading: false, loadMore });
              const now = await markedText(t);
              t.expect(now === 'The Glass Garden', `We added a book at the top. The row of “The Glass Garden” now shows “${now}”. Use the \`isbn\` as the key.`);
            },
          },
        ],
      },
      passed: 'All checks pass. Five hundred books or fifty thousand: the phone only builds the rows near you.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Let the shop header scroll away', body: 'The big header took too much space. Now it **scrolls away** with the products. There was a warning about nested lists, and I fixed that too. Tested with our 8 test products.' },
      file: 'ShopScreen.jsx',
      lang: 'jsx',
      diff: `
  export default function ShopScreen({ shop, products }) {
    return (
-     <View style={styles.screen}>
+     <ScrollView>
        <ShopHeader shop={shop} />
        <FlatList
          data={products}
          keyExtractor={(product) => product.id}
          renderItem={renderProduct}
+         scrollEnabled={false}
        />
-     </View>
+     </ScrollView>
    );
  }`,
      bug: {
        line: ['<ScrollView>', '</ScrollView>'],
        why: 'Inside a `ScrollView` the list has no end of the screen. It is as tall as all its rows, so it builds **all** of them.',
        miss: 'That line is not the cause. Ask: which part scrolls now, and does the list know what is on the screen?',
        missAt: {
          'scrollEnabled={false}': 'Close. This only makes the warning go away. The problem behind it is still there. What did the warning complain about?',
          'keyExtractor': 'The key is the product’s own id. That is right.',
          '<ShopHeader': 'The header is fine. It is only in the wrong place. What is around it now?',
        },
      },
      questions: [
        {
          ask: 'A real shop has 3,000 products. What do people notice?',
          right: 2,
          options: [
            ['Only the first 10 products show up', 'All of them show up. That is the problem.'],
            ['Nothing, `FlatList` takes care of it', 'It can only help when it knows what is visible. Here it doesn’t.'],
            ['The screen opens slowly, and may even crash', 'All 3,000 rows with their photos are built. With 8 test products nobody could see that.'],
          ],
        },
        {
          ask: 'The header should still scroll away. What is the best fix?',
          right: 0,
          options: [
            ['Give the header to the list: `ListHeaderComponent={<ShopHeader shop={shop} />}`', 'One list, one scroll. The header moves with the rows, and only the rows near you are built.'],
            ['Set `initialNumToRender={10}`', 'It starts with 10. But the list still thinks that everything is visible, and goes on until all rows are built.'],
            ['Use `products.map` in the `ScrollView`', 'That builds all 3,000 rows too, at once.'],
          ],
        },
      ],
      takeaway: 'when you see a `FlatList` inside a `ScrollView`, stop. Ask for `ListHeaderComponent` or `ListFooterComponent`. And ask: **was it tested with a long list?**',
    },
  ],
  recap: {
    points: [
      '`ScrollView` builds every row. `FlatList` builds a window around the screen. Use `FlatList` when the list can get long.',
      '`keyExtractor` gives each row its own name. Use an id from the data, never the position.',
      '`ListEmptyComponent` also shows while you load. Check `loading`, and say the right thing.',
      '`onEndReached` can come more than once. Ask for more only if you are not loading.',
      'A row that leaves the window loses its state. Never put a `FlatList` into a `ScrollView`.',
    ],
    explain: {
      ask: 'A teammate asks: “why not `map` in a `ScrollView`? It is less code”. What do you say?',
      answer:
        'For 10 or 20 rows that is fine. But a ScrollView builds all rows before anything shows. With 1,000 rows the screen opens late and uses a lot of memory, and most rows are never seen. A FlatList builds the rows near the screen, and throws away the ones far away. It also gives me places for “loading”, “nothing here” and “load more”. I only have to remember that a row loses its state when it scrolls far away.',
    },
    sources: [
      { title: 'React Native docs: FlatList', url: 'https://reactnative.dev/docs/flatlist' },
      { title: 'React Native docs: VirtualizedList, window and lost state', url: 'https://reactnative.dev/docs/virtualizedlist' },
      { title: 'React Native docs: Optimizing FlatList', url: 'https://reactnative.dev/docs/optimizing-flatlist-configuration' },
      { title: 'React Native docs: ScrollView', url: 'https://reactnative.dev/docs/scrollview' },
      { title: 'React Native docs: Using List Views', url: 'https://reactnative.dev/docs/using-a-listview' },
    ],
    versions: 'Checked with React Native 0.89.',
  },
};
