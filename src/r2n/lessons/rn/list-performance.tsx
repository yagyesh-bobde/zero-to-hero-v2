import { Heart } from 'lucide-react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Badge, Btn, cn, Note, Phone, Rich, Side, Sides, Stat, Stats, Toggle } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- watch: which rows draw again ---------- */

const EPISODES = ['The deep sea', 'Why cats purr', 'Lost maps', 'Night trains', 'Salt'];
type RowProps = { index: number; liked: boolean; onLike: (index: number) => void; onDraw: (index: number) => void };

function PlainRow({ index, liked, onLike, onDraw }: RowProps) {
  // An effect without a list runs after every draw of this row.
  useEffect(() => onDraw(index));
  return (
    <button
      type="button"
      aria-label={`Like ${EPISODES[index]}`}
      aria-pressed={liked}
      onClick={() => onLike(index)}
      className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left hover:bg-muted"
    >
      <Heart aria-hidden className={cn('size-4 shrink-0', liked ? 'fill-current text-bad' : 'text-soft')} />
      <span className="truncate font-medium">{EPISODES[index]}</span>
    </button>
  );
}
const MemoRow = memo(PlainRow);

function Watch({ done }: WatchProps) {
  const [useMemoRows, setMemoRows] = useState(false);
  const [sameFunction, setSameFunction] = useState(false);
  const [likes, setLikes] = useState<number[]>([]);
  const [taps, setTaps] = useState(0);
  const [drawn, setDrawn] = useState<number[] | null>(null);
  const seen = useRef({ many: false, one: false });
  const box = useRef(new Set<number>());

  const onDraw = useCallback((index: number) => void box.current.add(index), []);
  const stable = useCallback((index: number) => {
    box.current.clear();
    setLikes((old) => (old.includes(index) ? old.filter((i) => i !== index) : [...old, index]));
    setTaps((n) => n + 1);
  }, []);
  const onLike = sameFunction ? stable : (index: number) => stable(index);

  useEffect(() => {
    if (!taps) return;
    const rows = [...box.current];
    setDrawn(rows);
    if (rows.length > 1) seen.current.many = true;
    if (rows.length === 1) seen.current.one = true;
    if (seen.current.many && seen.current.one) done();
  }, [taps, done]);

  const Row = useMemoRows ? MemoRow : PlainRow;
  const wasted = drawn ? drawn.length - 1 : 0;
  return (
    <Sides>
      <Side label="The app">
        <Phone title="Podcasts" label="Podcast app" height={330} className="max-w-[320px]">
          {EPISODES.map((name, index) => (
            <div key={name} className="flex items-center gap-1 rounded-xl border pr-2">
              <Row index={index} liked={likes.includes(index)} onLike={onLike} onDraw={onDraw} />
              {drawn && <Badge tone={drawn.includes(index) ? 'warn' : 'plain'}>{drawn.includes(index) ? 'drawn' : 'skipped'}</Badge>}
            </div>
          ))}
        </Phone>
      </Side>
      <Side label="The code">
        <div className="grid gap-1">
          <Toggle label="Rows are wrapped in `memo`" checked={useMemoRows} onChange={(on) => (setMemoRows(on), setDrawn(null))} />
          <Toggle label="Rows get the **same function** every time" checked={sameFunction} onChange={(on) => (setSameFunction(on), setDrawn(null))} />
        </div>
        <Stats>
          <Stat label="Rows drawn by this tap" value={drawn ? drawn.length : '–'} tone={drawn ? (wasted ? 'warn' : 'good') : undefined} />
          <Stat label="Drawn for nothing" value={drawn ? wasted : '–'} tone={drawn ? (wasted ? 'bad' : 'good') : undefined} />
        </Stats>
        <Note tone={drawn && !wasted ? 'good' : 'plain'} live>
          <Rich>
            {!drawn
              ? 'Tap a heart and see which rows React draws again.'
              : !wasted
                ? 'Only the row you tapped was drawn. That is all the work this tap needs.'
                : useMemoRows
                  ? '`memo` compares the props. Every row got a brand new function, so every row looked changed.'
                  : 'You changed one heart, but React drew every row.'}
          </Rich>
        </Note>
      </Side>
    </Sides>
  );
}

/* ---------- code: a small picture of the result ---------- */

function LikePicture({ index, last }: { index: number; last: boolean }) {
  const redrawn = index >= 4;
  return (
    <div className="grid gap-1.5 rounded-2xl border bg-card p-4">
      <span className="text-sm font-medium text-soft">Rows on screen</span>
      {['Episode 1', 'Episode 2', 'Episode 3'].map((name, i) => (
        <div key={name} className="flex items-center justify-between rounded-lg border px-3 py-1.5 text-sm">
          <span>
            {name} {i === 1 && last ? '♥' : '♡'}
          </span>
          {redrawn && <Badge tone={i === 1 ? 'good' : 'plain'}>{i === 1 ? 'drawn' : 'skipped'}</Badge>}
        </div>
      ))}
    </div>
  );
}

/* ---------- code shared by the exercises ---------- */

const FLASH = `
import { Pressable, StyleSheet, Text, View } from 'react-native';
const styles = StyleSheet.create({
  row: { backgroundColor: '#fff', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 10 },
  name: { fontSize: 16, fontWeight: '600' },
  steps: { marginTop: 6, color: '#52525b' },
});
const RECIPES = ['Lentil soup', 'Pancakes', 'Rice bowl', 'Tomato pie', 'Noodles', 'Bean stew', 'Flat bread', 'Apple cake']
  .map((name, i) => ({ id: 'r' + (i + 1), name, steps: 'Steps for ' + name }));
const SLOTS = 4;
function useRecyclingState(initial, deps = []) {
  const box = React.useRef(null);
  const [, redraw] = React.useReducer((n) => n + 1, 0);
  const same = box.current && box.current.deps.length === deps.length && deps.every((d, i) => Object.is(d, box.current.deps[i]));
  if (!same) box.current = { deps, value: initial };
  const set = (next) => {
    box.current.value = typeof next === 'function' ? next(box.current.value) : next;
    redraw();
  };
  return [box.current.value, set];
}
function FlashList({ data, renderItem }) {
  const [start, setStart] = React.useState(0);
  const slots = [];
  // The key is the slot, not the item. So a row that leaves at the top comes back at the bottom.
  for (let i = start; i < Math.min(data.length, start + SLOTS); i += 1) {
    slots.push(<React.Fragment key={i % SLOTS}>{renderItem({ item: data[i], index: i })}</React.Fragment>);
  }
  const last = start + SLOTS >= data.length;
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1, overflow: 'hidden' }}>{slots}</View>
      <Pressable
        accessibilityRole="button"
        onPress={() => setStart(last ? 0 : start + 1)}
        style={{ backgroundColor: '#18181b', borderRadius: 12, padding: 13, alignItems: 'center' }}
      >
        <Text style={{ color: '#fff', fontWeight: '600' }}>{last ? 'Back to the top' : 'Scroll one row'}</Text>
      </Pressable>
    </View>
  );
}
defineModule('@shopify/flash-list', { FlashList, useRecyclingState });
`;

const GYM = `
import * as RN from 'react-native';
const CLASSES = ['Yoga', 'Boxing', 'Spin', 'Pilates', 'Rowing', 'Climbing', 'Dance', 'Stretch']
  .map((name) => ({ id: name.toLowerCase(), name, booked: false }));
const drawn = [];
const given = { list: null };
function ClassCard({ item, onPress }) {
  React.useEffect(() => { drawn.push(item.id); });
  return (
    <RN.View style={{ height: 72, justifyContent: 'center' }}>
      <RN.View style={{ height: 62, backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <RN.Text style={{ fontSize: 16, fontWeight: '600' }}>{item.name}</RN.Text>
        <RN.Pressable
          accessibilityRole="button"
          accessibilityLabel={(item.booked ? 'Booked ' : 'Book ') + item.name}
          onPress={onPress}
          style={{ backgroundColor: item.booked ? '#dcfce7' : '#18181b', borderRadius: 10, paddingVertical: 9, paddingHorizontal: 14 }}
        >
          <RN.Text style={{ color: item.booked ? '#166534' : '#fff', fontWeight: '600' }}>{item.booked ? 'Booked' : 'Book'}</RN.Text>
        </RN.Pressable>
      </RN.View>
    </RN.View>
  );
}
function FlatList(props) {
  given.list = props;
  return <RN.FlatList {...props} />;
}
defineModule('react-native', { ...RN, FlatList });
`;

export const lesson: Lesson = {
  id: 'list-performance',
  goal: 'find out which rows of a list do work for nothing, and stop them.',
  words: [
    ['memo', 'A wrapper from React. It skips a component when its props are the same as last time.'],
    ['Stable prop', 'A prop that is the very same function or object as in the last draw, not a new copy.'],
    ['getItemLayout', 'A function you give to `FlatList`. It says how tall a row is and where it starts, so the list doesn’t have to measure.'],
    ['Recycling', 'Using an old row again for a new item, instead of throwing it away. `FlashList` does this.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'One heart, five rows',
      intro: 'Tap a heart. Then turn on **both** switches and tap a heart again. Watch which rows are drawn.',
      View: Watch,
      takeaway: 'One small change can draw every row again. `memo` lets a row skip that work, but only if **all** its props are the same as before. A new function each time breaks it.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A podcast list with a heart on each row. Three things keep it fast: `memo`, one stable `like` function, and `getItemLayout`.',
      file: 'Episodes.jsx',
      lang: 'jsx',
      code: `
const ROW = 64;

const Episode = memo(function Episode({ item, onLike }) {
  return <Card title={item.title} liked={item.liked}
    onPress={() => onLike(item.id)} />;
});

export default function Episodes() {
  const [items, setItems] = useState(EPISODES);
  const like = useCallback((id) => {
    setItems((old) => old.map((episode) =>
      episode.id === id ? { ...episode, liked: true } : episode));
  }, []);

  return <FlatList data={items}
    getItemLayout={(data, index) => (
      { length: ROW, offset: ROW * index, index })}
    renderItem={({ item }) => <Episode item={item} onLike={like} />} />;
}`,
      controls: { event: choice('What the person does', ['Likes episode 2', 'Jumps to row 300']) },
      frames: ({ event }) =>
        event === 'Likes episode 2'
          ? [
              { at: 'onPress={() => onLike(item.id)}', say: 'A finger taps the heart on episode 2. The row calls `onLike` with its id.', vars: { 'item.id': '2' } },
              { at: ['setItems((old)', 'episode.id === id'], say: 'We make a new list. Only episode 2 becomes a **new object**. All other episodes are the very same objects as before.', vars: { 'new objects': '1' } },
              { at: 'const like = useCallback', say: 'The screen draws again. `useCallback` gives back the **same** `like` function as last time. Its empty list `[]` means: never make a new one.', vars: { like: 'same function' } },
              { at: 'renderItem=', say: 'The list has new data, so it asks for each row again. Each row gets two props: its item, and `like`.', vars: { like: 'same function' } },
              { at: 'const Episode = memo', say: '`memo` compares the props with last time. For every other row both are the same, so React skips the row.', vars: { 'rows skipped': 'all but one' } },
              { at: 'return <Card', say: 'Only episode 2 has a new `item`. This is the only row that draws. The heart turns red right away.', vars: { 'rows drawn': '1' } },
            ]
          : [
              { at: 'return <FlatList', say: 'Someone taps “Go to the newest”. The list must jump to row 300. It has never drawn that row, so how does it know where the row is?', vars: { index: '300' } },
              { at: 'getItemLayout=', say: 'It asks `getItemLayout`. Without this function, the list can’t jump to a row it hasn’t drawn yet.', vars: { index: '300' } },
              { at: 'const ROW', say: 'Every row is 64 points tall. That is a promise to the list. If the real row is taller, the list looks in the wrong place.', vars: { index: '300', ROW: '64' } },
              { at: '{ length: ROW', say: '`length` is the height of the row. `offset` is where it starts: 64 times 300 is 19,200 points from the top.', vars: { length: '64', offset: '19200' } },
              { at: 'renderItem=', say: 'Now the list scrolls straight there, and draws only the rows around 300.', vars: { offset: '19200' } },
            ],
      View: ({ values, index, isLast }) => (values.event === 'Likes episode 2' ? <LikePicture index={index} last={isLast} /> : null),
      more: {
        title: 'FlashList: rows that get used again',
        body: '`FlatList` removes rows that are far away and builds new ones. `FlashList` (a library, `@shopify/flash-list`) keeps the old row and gives it a **new item**. That is faster, but whatever the row remembers with `useState` stays inside it. So a row you opened can show up open for another item. Its hook `useRecyclingState` starts fresh when the values in its list change.',
        code: `function Episode({ item }) {
  // Goes back to false when item.id changes.
  const [open, setOpen] = useRecyclingState(false, [item.id]);
  ...
}`,
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: '`Seat` is wrapped in `memo`. The screen draws again, and no seat has changed. How many of the 10 seats on screen draw?',
          code: `
renderItem={({ item }) => (
  <Seat seat={item} onPress={() => pick(item.id)} />
)}`,
          lang: 'jsx',
          right: 2,
          options: [
            ['None, because `memo` skips them', '`memo` only skips when every prop is the same. Look at `onPress`: is it the same function as last time?'],
            ['One', 'Nothing singles out one seat here. They all get the same kind of props.'],
            ['All 10', '`() => pick(item.id)` makes a brand new function in every draw. To `memo` that is a changed prop, for every seat.'],
          ],
        },
        {
          ask: 'Rows are 64 points tall, and there is a line of 1 point between them. Where does row 200 start? This is the `offset` you give to `getItemLayout`.',
          right: 0,
          options: [
            ['At 13,000', 'Each row takes 64 points plus 1 for its line. 65 times 200 is 13,000.'],
            ['At 12,800', 'That is 64 times 200. It forgets 200 lines of 1 point each, so the list looks about three rows too high.'],
            ['The list measures it, so any number is fine', 'When you give `getItemLayout`, the list trusts your numbers and skips the measuring.'],
          ],
        },
        {
          ask: 'Each row sorts 500 reviews while it draws, to show the best one. Scrolling is jerky. What helps most?',
          right: 1,
          options: [
            ['Wrap the row in `memo`', 'While you scroll, new rows appear. `memo` can’t skip a row that was never drawn before, so the sorting still happens.'],
            ['Work out the best review once, before the list gets the data', 'Then a row only shows text. A row should do as little work as possible.'],
            ['Draw more rows at once', 'That is even more sorting in one go. The list would answer taps later.'],
          ],
        },
        {
          ask: 'In a `FlashList`, a row has `const [open, setOpen] = useState(false)`. You open the first row and scroll down. What can happen?',
          right: 1,
          options: [
            ['The row closes, because it left the screen', 'With `FlashList` the row isn’t thrown away. It moves down and gets a new item.'],
            ['Another item shows up already open', 'The old row is used again for a new item. Its `useState` still says `true`.'],
            ['Nothing, `useState` starts at `false` for each item', '`useState` belongs to the row, not to the item. The row is still the same one.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'This `FlashList` uses its rows again. The row must **start closed**, and start fresh **when it gets another recipe**. Then open Lentil soup in the preview and scroll.',
      file: 'Recipes.jsx',
      lang: 'jsx',
      code: `
import { Pressable, Text } from 'react-native';
import { FlashList, useRecyclingState } from '@shopify/flash-list';

function RecipeRow({ recipe }) {
  const [open, setOpen] = useRecyclingState(
    [[start]],
    [ [[when]] ],
  );
  return (
    <Pressable style={styles.row} onPress={() => setOpen(!open)}>
      <Text style={styles.name}>{recipe.name}</Text>
      {open && <Text style={styles.steps}>{recipe.steps}</Text>}
    </Pressable>
  );
}

export default function Recipes() {
  return (
    <FlashList
      data={RECIPES}
      renderItem={({ item }) => <RecipeRow recipe={item} />}
    />
  );
}`,
      gaps: {
        start: {
          answer: 'false',
          hint: 'The first value of `open`. The row starts closed.',
          say: (v) => (v === 'true' ? 'Then every recipe starts open. We want them closed.' : undefined),
        },
        when: {
          answer: 'recipe.id',
          alts: ['recipe'],
          hint: 'What changes when the row gets another recipe? Each recipe has its own `id`.',
          say: (v) =>
            v === 'open' ? 'That starts fresh when you open the row, so it never stays open. What tells us that the **recipe** is a different one?' : v === 'id' ? 'Nothing here is called `id`. It lives inside `recipe`.' : undefined,
        },
      },
      wrong: { start: 'false', when: '' },
      run: {
        env: 'rn',
        support: FLASH,
        preview: `
import { Text, View } from 'react-native';
function Preview() {
  return (
    <View style={{ flex: 1, backgroundColor: '#f4f4f5', paddingTop: 56, paddingHorizontal: 14, paddingBottom: 18 }}>
      <Text style={{ fontSize: 22, fontWeight: '700', marginBottom: 12 }}>Recipes</Text>
      {typeof Recipes === 'function' ? <Recipes /> : null}
    </View>
  );
}`,
        checks: [
          {
            name: 'A tap opens the recipe',
            run: async (t) => {
              await t.render();
              t.expect(!(await t.text()).includes('Steps for'), 'A recipe is open before anyone tapped it. The first value should mean “closed”.');
              await t.click('Lentil soup');
              t.expect((await t.text()).includes('Steps for Lentil soup'), 'We tapped Lentil soup, but its steps didn’t show up. Does the state start fresh too often?');
            },
          },
          {
            name: 'After scrolling, no other recipe is open',
            run: async (t) => {
              await t.render();
              await t.click('Lentil soup');
              await t.click('Scroll one row');
              const text = await t.text();
              t.expect(!text.includes('Steps for'), 'We opened Lentil soup and scrolled. Now Noodles is open, and nobody tapped it. The old row still remembers. Tell the hook what makes it start fresh.');
            },
          },
        ],
      },
      passed: 'Right. Same row, new recipe, fresh state. Try it: open Lentil soup, then press **Scroll one row**.',
      simulated: 'This `FlashList` is a tiny stand-in with four rows and a scroll button. The real one uses rows again in the same way.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Finish this gym list so that booking one class draws **only that row**. You get `CLASSES` (each has `id`, `name`, `booked`) and `ClassCard`, which takes `item` and `onPress`. Tapping **Book** must set `booked` to `true` for that class. Each row is **72** points tall: tell the `FlatList` with `getItemLayout`.',
      file: 'Classes.jsx',
      starter: `import { memo, useCallback, useState } from 'react';
import { FlatList } from 'react-native';

// 1. let this row skip work when its props are the same
function ClassRow({ item, onBook }) {
  return <ClassCard item={item} onPress={() => onBook(item.id)} />;
}

export default function Classes() {
  const [classes, setClasses] = useState(CLASSES);

  // 2. one book function that stays the same

  // 3. add getItemLayout, and give each row its onBook
  return (
    <FlatList
      data={classes}
      renderItem={({ item }) => <ClassRow item={item} />}
    />
  );
}
`,
      answer: `import { memo, useCallback, useState } from 'react';
import { FlatList } from 'react-native';

const ClassRow = memo(function ClassRow({ item, onBook }) {
  return <ClassCard item={item} onPress={() => onBook(item.id)} />;
});

export default function Classes() {
  const [classes, setClasses] = useState(CLASSES);

  const book = useCallback((id) => {
    setClasses((old) =>
      old.map((c) => (c.id === id ? { ...c, booked: true } : c)),
    );
  }, []);

  return (
    <FlatList
      data={classes}
      getItemLayout={(data, index) => ({
        length: 72,
        offset: 72 * index,
        index,
      })}
      renderItem={({ item }) => <ClassRow item={item} onBook={book} />}
    />
  );
}
`,
      alts: [
        `import * as React from 'react';
import { FlatList } from 'react-native';
const HEIGHT = 72;
const where = (_, i) => ({ index: i, length: HEIGHT, offset: i * HEIGHT });
function reducer(state, id) {
  return state.map((one) => (one.id === id ? Object.assign({}, one, { booked: true }) : one));
}
const Line = React.memo(({ item, dispatch }) => <ClassCard item={item} onPress={() => dispatch(item.id)} />);
export default function Classes() {
  const [classes, dispatch] = React.useReducer(reducer, CLASSES);
  const draw = ({ item }) => <Line item={item} dispatch={dispatch} />;
  return <FlatList data={classes} getItemLayout={where} renderItem={draw} keyExtractor={(c) => c.id} />;
}`,
      ],
      wrong: [
        `import { memo, useState } from 'react';
import { FlatList } from 'react-native';
const ClassRow = memo(function ClassRow({ item, onBook }) {
  return <ClassCard item={item} onPress={onBook} />;
});
export default function Classes() {
  const [classes, setClasses] = useState(CLASSES);
  const book = (id) => setClasses((old) => old.map((c) => (c.id === id ? { ...c, booked: true } : c)));
  return (
    <FlatList
      data={classes}
      getItemLayout={(data, index) => ({ length: 72, offset: 72 * index, index })}
      renderItem={({ item }) => <ClassRow item={item} onBook={() => book(item.id)} />}
    />
  );
}`,
        `import { memo, useCallback, useState } from 'react';
import { FlatList } from 'react-native';
const ClassRow = memo(function ClassRow({ item, onBook }) {
  return <ClassCard item={item} onPress={() => onBook(item.id)} />;
});
export default function Classes() {
  const [classes, setClasses] = useState(CLASSES);
  const book = useCallback((id) => {
    setClasses((old) => old.map((c) => ({ ...c, booked: c.booked || c.id === id })));
  }, []);
  return (
    <FlatList
      data={classes}
      getItemLayout={(data, index) => ({ length: 72, offset: 72 * index, index })}
      renderItem={({ item }) => <ClassRow item={item} onBook={book} />}
    />
  );
}`,
      ],
      hints: [
        'Wrap the row: `const ClassRow = memo(function ClassRow({ item, onBook }) { ... });`',
        'Make `book` once: `const book = useCallback((id) => { setClasses((old) => old.map(...)); }, []);` Only the booked class becomes a new object.',
        'In the list: `getItemLayout={(data, index) => ({ length: 72, offset: 72 * index, index })}`',
        'Pass the function itself: `onBook={book}`. If you write `onBook={() => ...}`, each draw makes a new one.',
      ],
      run: {
        env: 'rn',
        support: GYM,
        preview: `
import * as RN from 'react-native';
function Preview() {
  const [count, setCount] = React.useState(null);
  const seen = React.useRef(null);
  React.useEffect(() => {
    const id = setInterval(() => {
      if (seen.current === null) seen.current = drawn.length;
      else if (drawn.length > seen.current) {
        setCount(drawn.length - seen.current);
        seen.current = drawn.length;
      }
    }, 250);
    return () => clearInterval(id);
  }, []);
  const list = React.useMemo(() => (typeof Classes === 'function' ? <Classes /> : null), []);
  return (
    <RN.View style={{ flex: 1, backgroundColor: '#f4f4f5', paddingTop: 54, paddingHorizontal: 14 }}>
      <RN.Text style={{ fontSize: 22, fontWeight: '700' }}>Classes</RN.Text>
      <RN.Text style={{ color: count > 1 ? '#b91c1c' : '#52525b', marginTop: 2, marginBottom: 8 }}>
        {count === null ? 'Tap Book on a class' : 'Rows drawn by the last tap: ' + count}
      </RN.Text>
      <RN.View style={{ flex: 1 }}>{list}</RN.View>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'Tapping Book books that class',
            run: async (t) => {
              await t.render();
              await t.click('Book Boxing');
              t.expect((await t.count('Booked Boxing')) > 0, 'We tapped Book on Boxing, but it doesn’t say Booked. Does the row get `onBook`, and does it set `booked` to `true`?');
              t.expect((await t.text()).split('Booked').length === 2, 'We booked one class, but more than one says Booked. Change only the class with the same `id`.');
            },
          },
          {
            name: 'Only the booked row draws again',
            run: async (t) => {
              await t.render();
              await t.eval('(drawn.length = 0)');
              await t.click('Book Boxing');
              const rows = (await t.eval('drawn')) as string[];
              t.expect(rows.includes('boxing'), 'The row of the booked class didn’t change. Tapping Book should set `booked` to `true`.');
              const names = [...new Set(rows)];
              t.expect(
                names.length === 1,
                `We booked Boxing, and ${names.length} rows were drawn. Only 1 should be. Look for a row without \`memo\`, a new function in each draw, or a copy of every class.`,
              );
            },
          },
          {
            name: 'The list knows where row 10 is',
            run: async (t) => {
              await t.render();
              t.expect(await t.eval('typeof given.list?.getItemLayout === "function"'), 'The `FlatList` has no `getItemLayout` yet.');
              const spot = (await t.eval('given.list.getItemLayout(null, 10)')) as { length?: number; offset?: number; index?: number } | undefined;
              t.expect(spot && typeof spot === 'object', '`getItemLayout` gives nothing back. After `=>`, put the object in round brackets: `({ ... })`.');
              t.expect(spot?.length === 72, `For row 10, \`length\` is ${spot?.length}. The row is 72 points tall.`);
              t.expect(spot?.offset === 720, `For row 10, \`offset\` is ${spot?.offset}. Ten rows of 72 come before it, so it should be 720.`);
              t.expect(spot?.index === 10, 'Give `index` back too. The list wants all three: `length`, `offset` and `index`.');
            },
          },
        ],
      },
      passed: 'One tap, one row. Tap **Book** in the preview: it counts the rows that were drawn.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Make the parking list fast', body: 'Rows are now wrapped in `memo`, so rows that didn’t change are **skipped**. Typing in the search box will feel much smoother.' },
      file: 'ParkingList.jsx',
      lang: 'jsx',
      diff: `
- function SpotRow({ spot, onReserve }) {
+ const SpotRow = memo(function SpotRow({ spot, onReserve }) {
    return <SpotCard spot={spot} onPress={onReserve} />;
- }
+ });

  export default function ParkingList({ spots, reserve }) {
    const [search, setSearch] = useState('');
    return (
      <>
        <SearchBox value={search} onChangeText={setSearch} />
        <FlatList
          data={spots}
          renderItem={({ item }) => (
            <SpotRow spot={item} onReserve={() => reserve(item.id)} />
          )}
        />
      </>
    );
  }`,
      bug: {
        line: 'onReserve={() => reserve(item.id)}',
        why: '`() => reserve(item.id)` is a **new function** in every draw. So `memo` sees a changed prop on every row and skips nothing.',
        miss: 'That line is fine. `memo` compares props. Which prop is a new thing each time?',
        missAt: {
          'memo(function SpotRow': 'Wrapping the row is a good idea. But `memo` needs props that stay the same. Check what the row gets.',
          'useState(': 'Typing must be remembered somewhere. The state is fine.',
        },
      },
      questions: [
        {
          ask: 'What does a person with a slow phone notice?',
          right: 1,
          options: [
            ['Nothing, the PR fixed it', 'The rows still all draw on each letter. The PR only added a comparison that always says “changed”.'],
            ['Letters appear late while they type in the search box', 'Every letter draws every row on screen again. A slow phone can’t keep up.'],
            ['They reserve the wrong spot', 'The right `item.id` is used. Only the speed is bad.'],
          ],
        },
        {
          ask: 'What is the smallest good fix?',
          right: 0,
          options: [
            ['Pass `reserve` itself, and let the row call `onReserve(spot.id)`', 'Then every prop stays the same between draws, as long as the parent keeps `reserve` stable too.'],
            ['Remove `memo` again', 'That is honest, but it leaves the slow typing as it was.'],
            ['Add a `key` to `SpotRow`', 'A key says which row is which. It doesn’t make `memo` skip.'],
          ],
        },
      ],
      takeaway: 'when a PR adds `memo`, check every prop and ask: **“is this the very same thing as last time, or a new copy?”**',
    },
  ],
  recap: {
    points: [
      'Find the work first. Count which rows draw when one thing changes.',
      '`memo` skips a row only when **every** prop is the same. New functions and new objects break it.',
      'Same height for every row? `getItemLayout` lets the list jump without measuring. Count the lines between rows too.',
      'Keep rows light: no sorting, no big pictures, no heavy maths while drawing.',
      '`FlashList` uses rows again. State inside a row must start fresh for a new item.',
    ],
    explain: {
      ask: 'A teammate says: “I put `memo` on the row, and the list is still slow. `memo` doesn’t work.” What do you say?',
      answer:
        'It works, but it only skips a row when all its props are the very same as last time. If you write an arrow function or an object right there in the JSX, that is a new one in every draw, so every row looks changed. Keep one function with useCallback, pass it as it is, and let the row send its own id. Then count the rows that draw when you tap one thing. It should be one.',
    },
    sources: [
      { title: 'React Native docs: Optimizing FlatList', url: 'https://reactnative.dev/docs/optimizing-flatlist-configuration' },
      { title: 'React Native docs: FlatList', url: 'https://reactnative.dev/docs/flatlist' },
      { title: 'FlashList docs: Recycling', url: 'https://shopify.github.io/flash-list/docs/recycling' },
      { title: 'React docs: memo', url: 'https://react.dev/reference/react/memo' },
    ],
    versions: 'Checked with React Native 0.89 and FlashList 2.3. If your app uses the React Compiler, it can keep functions and rows stable for you. You still need to spot the problem in code it skips.',
  },
};
