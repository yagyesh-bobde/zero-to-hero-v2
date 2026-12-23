import { Play } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { code, type Driver } from '../../engine/driver';
import { Badge, Btn, Choice, cn, Note, Phone, Rich, Row, type Tone } from '../../kit';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

/* ---------- 1. watch: a playground with three jobs ---------- */

/** The browser's defaults are different, so every box here gets React Native's defaults. */
const RN: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'stretch', flexShrink: 0, alignContent: 'flex-start' };

const Box = ({ tone, children, style }: { tone: Tone; children: ReactNode; style?: CSSProperties }) => (
  <div
    className={cn(
      'justify-center rounded-lg border px-2 py-1 text-center text-xs font-medium',
      tone === 'info' && 'border-info-line bg-info-bg text-info',
      tone === 'good' && 'border-good-line bg-good-bg text-good',
      tone === 'warn' && 'border-warn-line bg-warn-bg text-warn',
    )}
    style={{ ...RN, ...style }}
  >
    {children}
  </div>
);

type Values = Record<string, string>;
type Job = {
  ask: string;
  /** Style name, and the values you can pick. The first one is React Native's default. */
  picks: { on: string; name: string; options: readonly string[] }[];
  goal: Values;
  why: string;
  draw: (v: Values) => ReactNode;
};
const TAGS = ['Jazz', 'Live', 'News', 'Sport', 'Kids', 'Local'];
const JOBS: Job[] = [
  {
    ask: 'Put the name on the left and the button on the right, in one line.',
    picks: [
      { on: 'the blue frame', name: 'flexDirection', options: ['column', 'row'] },
      { on: 'the blue frame', name: 'justifyContent', options: ['flex-start', 'flex-end', 'space-between'] },
      { on: 'the blue frame', name: 'alignItems', options: ['stretch', 'center'] },
    ],
    goal: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    why: '`row` lays things out from left to right. `justifyContent` works **along** that line, `alignItems` works **across** it.',
    draw: (v) => (
      <div className="h-24 rounded-2xl border-2 border-info-line bg-card p-2" style={{ ...RN, ...(v as CSSProperties) }}>
        <Box tone="info">Radio</Box>
        <Box tone="good" style={{ paddingBlock: 12 }}>
          Play
        </Box>
      </div>
    ),
  },
  {
    ask: 'Push the Play bar to the bottom, and make all parts as wide as the screen.',
    picks: [
      { on: 'the blue frame', name: 'alignItems', options: ['center', 'stretch'] },
      { on: 'the list', name: 'flex', options: ['not set', '1'] },
    ],
    goal: { alignItems: 'stretch', flex: '1' },
    why: '`flex: 1` means “take all the space that is left”. The list grows, so the bar has to sit at the bottom.',
    draw: (v) => (
      <div className="h-52 rounded-2xl border-2 border-info-line bg-card p-2" style={{ ...RN, gap: 6, alignItems: v.alignItems }}>
        <Box tone="info">Radio</Box>
        <Box tone="warn" style={v.flex === '1' ? { flex: 1 } : undefined}>
          List
        </Box>
        <Box tone="good">Play</Box>
      </div>
    ),
  },
  {
    ask: 'The tags run off the screen. Let them go to the next line, with some space between them.',
    picks: [
      { on: 'the blue frame', name: 'flexWrap', options: ['nowrap', 'wrap'] },
      { on: 'the blue frame', name: 'gap', options: ['0', '8'] },
    ],
    goal: { flexWrap: 'wrap', gap: '8' },
    why: 'Without `wrap` everything stays on one line, even when it doesn’t fit. `gap` puts space **between** the parts, and none at the outside.',
    draw: (v) => (
      <div className="h-32 overflow-hidden rounded-2xl border-2 border-info-line bg-card p-2" style={{ ...RN, flexDirection: 'row', alignItems: 'flex-start', flexWrap: v.flexWrap as 'wrap', gap: Number(v.gap) }}>
        {TAGS.map((tag) => (
          <Box key={tag} tone="warn">
            {tag}
          </Box>
        ))}
      </div>
    ),
  },
];
const defaults = (job: Job): Values => Object.fromEntries(job.picks.map((pick) => [pick.name, pick.options[0]]));

function Screen({ label, tone, children }: { label: string; tone?: Tone; children: ReactNode }) {
  return (
    <div className="grid min-w-0 content-start gap-2">
      <div className="text-center">
        <Badge tone={tone}>{label}</Badge>
      </div>
      <div role="group" aria-label={label}>
        {children}
      </div>
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [at, setAt] = useState(0);
  const [values, setValues] = useState(() => defaults(JOBS[0]));
  const job = JOBS[at];
  const isRight = (v: Values) => Object.entries(job.goal).every(([name, value]) => v[name] === value);
  const solved = isRight(values);
  const open = (next: number) => {
    setAt(next);
    setValues(defaults(JOBS[next]));
  };
  return (
    <div className="grid min-w-0 gap-5">
      <div className="grid gap-1">
        <span className="text-sm font-medium text-soft">Screen {at + 1} of 3</span>
        <p className="text-[17px] leading-snug font-semibold">{job.ask}</p>
      </div>
      <div className="grid min-w-0 items-start gap-5 lg:grid-cols-2 lg:gap-10">
        <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-6 lg:order-2">
          <Screen label="Your screen" tone={solved ? 'good' : 'plain'}>
            {job.draw(values)}
          </Screen>
          <Screen label="Make it like this" tone="info">
            {job.draw(job.goal)}
          </Screen>
        </div>
        <div className="grid min-h-[262px] min-w-0 content-start gap-4">
          {solved ? (
            <>
              <Note tone="good">
                <Rich>{job.why}</Rich>
              </Note>
              <Row>
                {at < JOBS.length - 1 ? (
                  <Btn variant="primary" onClick={() => open(at + 1)}>
                    Next screen
                  </Btn>
                ) : (
                  <Btn onClick={() => open(0)}>Start again</Btn>
                )}
              </Row>
            </>
          ) : (
            job.picks.map((pick) => (
              <Choice
                key={pick.name}
                label={`\`${pick.name}\` on ${pick.on}`}
                options={pick.options}
                value={values[pick.name]}
                onChange={(value) => {
                  const next = { ...values, [pick.name]: value };
                  setValues(next);
                  if (at === JOBS.length - 1 && isRight(next)) done();
                }}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- 2. code ---------- */

type ParcelValues = { screen: '320 wide' | '390 wide'; title: 'Shoes' | 'Shoes from the small shop near the station' };
const TIME = 44;
const leftOver = (screen: string) => Number.parseInt(screen) - 32 - 24 - 40 - TIME;

function ParcelPicture({ values, index }: CodeViewProps<ParcelValues>) {
  const wide = values.screen === '390 wide';
  const row = index >= 0;
  const flexed = index >= 4;
  return (
    <Phone title="Parcels" label="Parcel app" height={190} className={wide ? undefined : 'max-w-[215px]'}>
      <div className="flex min-w-0 overflow-hidden rounded-xl border p-2.5" style={{ flexDirection: row ? 'row' : 'column', alignItems: index >= 5 ? 'center' : 'stretch', gap: index >= 1 ? 8 : 0, minHeight: 58 }}>
        <span className="size-8 shrink-0 rounded-lg border border-warn-line bg-warn-bg" />
        <span className={cn('font-medium', flexed ? 'min-w-0 flex-1 truncate rounded bg-info-bg' : 'shrink-0 whitespace-nowrap')}>{values.title}</span>
        <span className="shrink-0 text-soft">14:20</span>
      </div>
    </Phone>
  );
}

/* ---------- exercises ---------- */

/** On a phone a Text doesn't shrink by itself. In a browser it does, so this switches that off. */
const PHONE_TEXT = `
if (!document.getElementById('rn-text')) {
  const rule = document.createElement('style');
  rule.id = 'rn-text';
  rule.textContent = ':where([class*="css-text"]) { flex-shrink: 0; max-width: 100%; }';
  document.head.append(rule);
}`;

/** The box that holds both texts, and the direct child of it that holds one of them. */
const rowOf = (a: string, b: string) =>
  `(() => {
    const find = (text) => [...document.querySelectorAll('#app *')].filter((el) => el.textContent.trim() === text).pop();
    const first = find(${JSON.stringify(a)}), second = find(${JSON.stringify(b)});
    if (!first || !second) return null;
    let row = first.parentElement;
    while (row && !row.contains(second)) row = row.parentElement;
    const css = getComputedStyle(row);
    const part = (el) => { while (el.parentElement !== row) el = el.parentElement; const s = getComputedStyle(el); return { grow: Number(s.flexGrow) || 0, shrink: s.flexShrink === '' ? 1 : Number(s.flexShrink) }; };
    return { direction: css.flexDirection, justify: css.justifyContent, align: css.alignItems, gap: css.columnGap, first: part(first), second: part(second) };
  })()`;
type Part = { grow: number; shrink: number };
type RowInfo = { direction: string; justify: string; align: string; gap: string; first: Part; second: Part };
const readRow = async (t: Driver, a: string, b: string) => (await t.eval(rowOf(a, b))) as RowInfo | null;

const LONG = 'The very long story of a lighthouse keeper and his boat';

export const lesson: Lesson = {
  id: 'flexbox',
  goal: 'lay out a screen on purpose, and explain why something is squeezed, pushed out or invisible.',
  words: [
    ['Flexbox', 'The rules that share out space between boxes. React Native uses them for all layout.'],
    ['Main axis', 'The direction in which children are placed. In React Native it goes from top to bottom, until you say `row`.'],
    ['Cross axis', 'The other direction. For a `row`, that is from top to bottom.'],
    ['flex: 1', 'Take all the space that is left. If two parts have it, they share.'],
    ['Shrink', 'Get smaller when there isn’t enough room. On a phone, parts don’t do this unless you ask.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Rebuild three screens',
      intro: 'Every screen is boxes inside boxes. Change the styles until **your screen** looks like the one on the right.',
      View: Watch,
      takeaway: 'First pick the direction. Then `justifyContent` moves things **along** it, and `alignItems` moves them **across** it. Give `flex: 1` to the part that should take the rest.',
      simulated: 'A browser draws these boxes. It uses the same flexbox rules, and we gave it React Native’s starting values.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A row in a parcel app: an icon, a title and a time. The title can be long, but the time must **always** stay on the screen.',
      file: 'ParcelRow.jsx',
      lang: 'jsx',
      code: `
export default function ParcelRow({ title, time }) {
  return (
    <View style={styles.row}>
      <View style={styles.icon} />
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      <Text>{time}</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    padding: 16,
  },
  icon: { width: 40, height: 40 },
  title: { flex: 1 },
});`,
      controls: {
        title: choice('The title', ['Shoes', 'Shoes from the small shop near the station']),
        screen: choice('The screen', ['320 wide', '390 wide']),
      },
      frames: ({ screen, title }) => {
        const width = Number.parseInt(screen);
        const inside = width - 32;
        const rest = leftOver(screen);
        return [
          { at: "flexDirection: 'row'", say: 'Without this line the three parts would sit **under** each other. `row` puts them next to each other, from left to right.', vars: { screen: `${width}`, 'inside the padding': `${inside}` } },
          { at: 'gap: 12', say: 'There are three parts, so two gaps. Together they take 24. Nothing is added at the outside.', vars: { inside: `${inside}`, gaps: '24' } },
          { at: 'icon: {', say: 'The icon has a fixed size. It takes 40 and never gets smaller.', vars: { inside: `${inside}`, gaps: '24', icon: '40' } },
          { at: '<Text>{time}</Text>', say: `The time has no size, so it takes what its words need. Here that is about ${TIME}.`, vars: { inside: `${inside}`, gaps: '24', icon: '40', time: `${TIME}` } },
          {
            at: ['title: { flex: 1 }', 'numberOfLines={1}'],
            say:
              title === 'Shoes'
                ? `\`flex: 1\` gives the title all that is left: ${rest}. It only needs a bit of that. The empty part pushes the time to the right edge.`
                : `The title gets what is left: ${rest}. It would like more, but \`flex: 1\` also lets it shrink. \`numberOfLines\` cuts it off with “…”.`,
            vars: { inside: `${inside}`, 'gaps + icon + time': `${24 + 40 + TIME}`, title: `${rest}` },
          },
          { at: "alignItems: 'center'", say: 'The row goes left to right, so `alignItems` works from top to bottom. All three parts are now centred on one line.', vars: { title: `${rest}` } },
        ];
      },
      View: ParcelPicture,
      more: {
        title: 'Percentages, and flex: 2',
        body: '`width: \'50%\'` means half of the **parent**, so the parent must have a size. With `flex` you share what is left: next to a `flex: 1`, a part with `flex: 2` gets twice as much. For most screens, `flex` is the safer choice, because it first takes away gaps and fixed parts.',
        lang: 'jsx',
        code: `
<View style={{ flexDirection: 'row', width: 300 }}>
  <View style={{ flex: 1 }} />   {/* 100 */}
  <View style={{ flex: 2 }} />   {/* 200 */}
</View>`,
      },
      simulated: 'The numbers are real sums, but the width of the time (44) is an example. The picture is smaller than a real phone.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'Where is the word on the screen?',
          code: `
<View style={{ flex: 1, justifyContent: 'center' }}>
  <Text>Hello</Text>
</View>`,
          lang: 'jsx',
          right: 1,
          options: [
            ['At the top, in the middle from left to right', 'That would be true for a row. Here nobody said `row`, so the main axis goes from top to bottom.'],
            ['On the left side, halfway down', 'The main axis goes down, so `justifyContent` moves the word down to the middle. Left to right is the job of `alignItems`.'],
            ['In the exact middle', 'You need both for that: `justifyContent: \'center\'` **and** `alignItems: \'center\'`.'],
          ],
        },
        {
          ask: 'The screen stays white. Why can’t we see the teal box?',
          code: `
<View>
  <View style={{ flex: 1, backgroundColor: 'teal' }} />
</View>`,
          lang: 'jsx',
          right: 2,
          options: [
            ['A box without words is never drawn', 'Empty boxes are drawn, as long as they have a size.'],
            ['`flex: 1` needs `flexDirection: \'row\'`', '`flex` works in both directions.'],
            ['The outer box has no height, so there is nothing to share', '`flex: 1` takes what is left of the parent. The parent is 0 tall. Give the outer box `flex: 1` too.'],
          ],
        },
        {
          ask: 'In a browser this row looks fine. What happens on a **phone** when the name is very long?',
          code: `
<View style={{ flexDirection: 'row' }}>
  <Text>{song.name}</Text>
  <Text>3:12</Text>
</View>`,
          lang: 'jsx',
          right: 0,
          options: [
            ['The name takes the whole row, and “3:12” is pushed off the screen', 'On a phone, parts don’t shrink by themselves. In a browser they do. Give the name `flex: 1` or `flexShrink: 1`.'],
            ['The name goes to a second line, and “3:12” stays next to it', 'That is the browser. There, parts may shrink from the start. In React Native `flexShrink` starts at 0.'],
            ['Both parts get half of the row', 'Only if both have `flex: 1`. Without it, each part takes what it needs, from left to right.'],
          ],
        },
        {
          ask: 'A row is 300 wide. One box has `flex: 1`, the other has `flex: 3`. How wide are they?',
          right: 1,
          options: [
            ['100 and 300', 'Together that is more than the row has. `flex` only shares the space that is there.'],
            ['75 and 225', '1 + 3 is 4 shares. 300 divided by 4 is 75. One box gets one share, the other gets three.'],
            ['1 and 3', 'The numbers in `flex` are shares, not sizes.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'Pick your seats in a cinema. The two words at the top belong **left and right**. The seats go to the **next line** when a line is full. And the green button belongs at the **bottom**.',
      file: 'Seats.jsx',
      lang: 'jsx',
      code: `
import { StyleSheet, Text, View } from 'react-native';

export default function Seats() {
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.top}>
        <Text>Hall 2</Text>
        <Text>20:15</Text>
      </View>
      <View style={styles.seats}>
        {names.map((name) => <Seat key={name} name={name} />)}
      </View>
      <Text style={buy}>Buy</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: '[[way]]',
    justifyContent: '[[spread]]',
  },
  seats: {
    flexDirection: 'row',
    flexWrap: '[[wrap]]',
    gap: 8,
    paddingTop: 16,
    [[rest]]: 1,
  },
});`,
      gaps: {
        way: {
          answer: 'row',
          hint: 'From top to bottom is `column`. What is the word for left to right?',
          say: (v) => (v === 'column' ? 'That is the default: under each other. We want them next to each other.' : undefined),
        },
        spread: {
          answer: 'space-between',
          hint: 'All free space goes **between** the two words. The value starts with `space-`.',
          say: (v) => (v === 'space-around' || v === 'space-evenly' ? 'Close. That also puts space at the outside. We want the words at the very edges.' : v === 'center' ? 'That puts both words together in the middle.' : undefined),
        },
        wrap: { answer: 'wrap', hint: 'The style is called `flexWrap`. Its value is the second half of that name.' },
        rest: {
          answer: 'flex',
          alts: ['flexGrow'],
          hint: 'Which style means “take all the space that is left”?',
          say: (v) => (v === 'height' ? 'A height of 1 is one tiny line. We want all the space that is left.' : undefined),
        },
      },
      wrong: { way: 'row', spread: 'center', wrap: 'nowrap', rest: 'height' },
      run: {
        env: 'rn',
        support: `
import { View, Text, Pressable } from 'react-native';
const names = ['F1','F2','F3','F4','F5','F6','F7','F8','G1','G2','G3','G4','G5','G6','G7','G8'];
const buy = { backgroundColor: '#15803d', color: '#fff', textAlign: 'center', padding: 14, borderRadius: 12, fontWeight: '600', overflow: 'hidden' };
function Seat({ name }) {
  const [on, setOn] = React.useState(name === 'F4' || name === 'F5');
  return (
    <Pressable onPress={() => setOn(!on)} style={{ width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? '#15803d' : '#e4e4e7' }}>
      <Text style={{ color: on ? '#fff' : '#3f3f46' }}>{name}</Text>
    </Pressable>
  );
}`,
        preview: `
import { View } from 'react-native';
function Preview() {
  return (
    <View style={{ flex: 1, paddingTop: 58, paddingBottom: 26, paddingHorizontal: 18, backgroundColor: '#fff', overflow: 'hidden' }}>
      {typeof Seats === 'function' ? <Seats /> : null}
    </View>
  );
}`,
        checks: [
          {
            name: '“Hall 2” is on the left and “20:15” is on the right',
            run: async (t) => {
              await t.render();
              const row = await readRow(t, 'Hall 2', '20:15');
              if (!row) return t.fail('We can’t find the two words at the top.');
              t.expect(row.direction === 'row', 'The two words are under each other. They should be in one line.');
              t.expect(row.justify === 'space-between', 'The two words are in one line, but not at the two edges.');
            },
          },
          {
            name: 'A full line of seats goes on in the next line',
            run: async (t) => {
              await t.render();
              const wrap = await t.eval("getComputedStyle([...document.querySelectorAll('#app *')].filter((el) => el.textContent === names.join('')).pop()).flexWrap");
              t.expect(wrap === 'wrap', 'The seats stay on one line, and the last ones are off the screen.');
            },
          },
          {
            name: 'The button sits at the bottom',
            run: async (t) => {
              await t.render();
              const grow = await t.eval("Number(getComputedStyle([...document.querySelectorAll('#app *')].filter((el) => el.textContent === names.join('')).pop()).flexGrow)");
              t.expect(Number(grow) >= 1, 'The seats only take the space they need, so the button is right below them. The seats should take all the space that is left.');
            },
          },
        ],
      },
      passed: 'That’s a real screen. A fixed top, a part that takes the rest, and a button that always sits at the bottom.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Build `LoanRow({ title, onReturn })` for a library. In **one row**, from left to right: a `Cover` (given to you, just write `<Cover />`), the title, and a `Pressable` with the word `Return` that calls `onReturn`. Put a `gap` of 12 between the parts, and centre them from top to bottom. The title takes **all the space that is left**, so the button sits at the right edge. A long title must **never** push the button off the screen.',
      file: 'LoanRow.jsx',
      starter: `import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function LoanRow({ title, onReturn }) {
  return (
    <View style={styles.row}>
      <Cover />
      {/* the title, and the Return button */}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {},
});
`,
      answer: `import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function LoanRow({ title, onReturn }) {
  return (
    <View style={styles.row}>
      <Cover />
      <Text style={styles.title}>{title}</Text>
      <Pressable onPress={onReturn} style={button}>
        <Text>Return</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1 },
});
`,
      alts: [
        `import { Pressable, Text, View } from 'react-native';
export default (props) => (
  <View>
    <View style={{ columnGap: 12, flexDirection: 'row', alignItems: 'center' }}>
      <Cover />
      <View style={{ flexGrow: 1, flexShrink: 1 }}>
        <Text numberOfLines={2} style={{ fontWeight: '600' }}>{props.title}</Text>
      </View>
      <Pressable onPress={() => props.onReturn()}><Text>Return</Text></Pressable>
    </View>
  </View>
);`,
      ],
      wrong: [
        `import { Pressable, StyleSheet, Text, View } from 'react-native';
export default function LoanRow({ title, onReturn }) {
  return (
    <View style={styles.row}>
      <Cover />
      <Text>{title}</Text>
      <Pressable onPress={onReturn}><Text>Return</Text></Pressable>
    </View>
  );
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'space-between' } });`,
        `import { Pressable, StyleSheet, Text, View } from 'react-native';
export default function LoanRow({ title, onReturn }) {
  return (
    <View style={styles.row}>
      <Cover />
      <Text style={{ flex: 1 }}>{title}</Text>
      <Pressable onPress={onReturn}><Text>Return</Text></Pressable>
    </View>
  );
}
const styles = StyleSheet.create({ row: { justifyContent: 'center', gap: 12 } });`,
        `import { Pressable, StyleSheet, Text, View } from 'react-native';
export default function LoanRow({ title, onReturn }) {
  return (
    <View style={styles.row}>
      <Cover />
      <Text style={{ flex: 1 }}>{title}</Text>
      <Pressable onPress={onReturn()}><Text>Return</Text></Pressable>
    </View>
  );
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 12 } });`,
      ],
      hints: [
        'The row needs three styles: `flexDirection: \'row\'`, `alignItems: \'center\'` and `gap: 12`.',
        'After `<Cover />`, add `<Text>{title}</Text>`. Then `<Pressable onPress={onReturn}><Text>Return</Text></Pressable>`.',
        'Who should take the space that is left, and shrink when it is tight? Give that part `flex: 1`.',
      ],
      run: {
        env: 'rn',
        support: `${PHONE_TEXT}
import { View } from 'react-native';
const taps = { count: 0 };
const button = { backgroundColor: '#ede9fe', borderRadius: 10, paddingHorizontal: 12, minHeight: 44, justifyContent: 'center' };
const Cover = () => <View accessibilityLabel="Cover" style={{ width: 40, height: 56, borderRadius: 6, backgroundColor: '#7c3aed' }} />;`,
        preview: `
import { Text, View } from 'react-native';
function Preview() {
  const [gone, setGone] = React.useState([]);
  const Row = typeof LoanRow === 'function' ? LoanRow : null;
  const books = ['Tea', '${LONG}', 'Maps of the moon'].filter((book) => !gone.includes(book));
  return (
    <View style={{ flex: 1, paddingTop: 54, paddingHorizontal: 16, gap: 18, backgroundColor: '#fff', overflow: 'hidden' }}>
      <Text style={{ fontSize: 24, fontWeight: '700' }}>My books</Text>
      {Row ? books.map((book) => <Row key={book} title={book} onReturn={() => setGone((old) => [...old, book])} />) : null}
      {books.length === 0 ? <Text style={{ color: '#52525b' }}>All books are back. Thank you!</Text> : null}
    </View>
  );
}`,
        checks: [
          {
            name: 'The cover, the title and “Return” are in one row',
            run: async (t) => {
              await t.render('default', { title: 'Tea', onReturn: code('() => { taps.count += 1; }') });
              t.expect((await t.count('css:[aria-label="Cover"]')) === 1, 'The cover is missing. Write `<Cover />` inside the row.');
              const row = await readRow(t, 'Tea', 'Return');
              if (!row) return t.fail('We need the title and the word “Return”, each in a `Text`.');
              t.expect(row.direction === 'row', 'The parts are under each other. That is the default. Which style changes the direction?');
              t.expect(row.align === 'center', 'The parts are not centred from top to bottom. In a row, that is the job of `alignItems`.');
            },
          },
          {
            name: 'There is a gap of 12 between the parts',
            run: async (t) => {
              await t.render('default', { title: 'Tea', onReturn: code('() => { taps.count += 1; }') });
              const row = await readRow(t, 'Tea', 'Return');
              t.expect(row?.gap === '12px', 'The row has no `gap` of 12 yet.');
            },
          },
          {
            name: 'A long title leaves room for the button',
            run: async (t) => {
              await t.render('default', { title: LONG, onReturn: code('() => { taps.count += 1; }') });
              const row = await readRow(t, LONG, 'Return');
              if (!row) return t.fail('We can’t find the title and the button.');
              t.expect(row.first.shrink >= 1, 'A long title pushes “Return” off the screen. On a phone a `Text` doesn’t shrink by itself. Let the title take only the space that is left.');
              t.expect(row.first.grow >= 1, 'With a short title the button isn’t at the right edge. Let the title take **all** the space that is left.');
              t.expect(row.second.grow === 0, 'The button grows too, so it takes space from the title. Only the title should grow.');
            },
          },
          {
            name: 'Tapping “Return” calls onReturn',
            run: async (t) => {
              await t.render('default', { title: 'Tea', onReturn: code('() => { taps.count += 1; }') });
              t.expect((await t.eval('taps.count')) === 0, 'Nobody tapped yet, but `onReturn` was already called. Give the function to `onPress`, don’t call it: `onPress={onReturn}`.');
              await t.click('Return');
              const calls = Number(await t.eval('taps.count'));
              t.expect(calls === 1, `One tap on “Return” called \`onReturn\` ${calls} times. It should be once.`);
            },
          },
        ],
      },
      passed: 'All checks pass. You will write this row again and again: something fixed, something with `flex: 1`, something fixed.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Show more of the address', body: 'Long addresses were cut off too early. The address now uses the **full width**. Checked in the web preview: looks good, also with long addresses.' },
      file: 'VenueRow.jsx',
      lang: 'jsx',
      diff: `
  export default function VenueRow({ venue, call }) {
    return (
      <View style={styles.row}>
        <Text style={styles.address}>{venue.address}</Text>
        <Pressable onPress={call}>
          <Text>Call</Text>
        </Pressable>
      </View>
    );
  }

  const styles = StyleSheet.create({
    row: {
      flexDirection: 'row',
+     alignItems: 'center',
-     gap: 16,
+     gap: 12,
    },
-   address: { flex: 1 },
+   address: { width: '100%' },
  });`,
      bug: {
        line: "address: { width: '100%' }",
        why: '100% is the width of the **whole row**. On a phone the address doesn’t shrink to make room, so nothing is left for the button.',
        miss: 'That line is fine. Add up the widths in the row: does everything still fit?',
        missAt: {
          'address: { flex: 1 }': 'That was the good version. It took only the space that was **left**. Look at what replaced it.',
          "alignItems: 'center'": 'This centres the parts from top to bottom. That is a nice change.',
          'gap: 12': 'A smaller gap gives the address a bit more room. No harm done.',
        },
      },
      questions: [
        {
          ask: 'What does a person see on a phone?',
          right: 0,
          options: [
            ['The address, and no Call button', 'The button is still there, but it sits outside the right edge of the screen. Nobody can tap it.'],
            ['The address on top, and the button below it', 'That would need `flexWrap: \'wrap\'`. Without it, a row never starts a second line.'],
            ['The same as in the web preview', 'In a browser parts may shrink, so it looks right there. On a phone `flexShrink` starts at 0.'],
          ],
        },
        {
          ask: 'What is the best fix?',
          right: 2,
          options: [
            ['Use `width: \'80%\'`', 'It may fit on your phone, but not on a small one, or when the button gets a longer word.'],
            ['Add `flexWrap: \'wrap\'` to the row', 'The button would come back, but on its own line, under every address. That is a different design.'],
            ['Go back to `flex: 1`', 'It means “all the space that is left”. That is already the widest the address can be.'],
          ],
        },
      ],
      takeaway: 'a `width: \'100%\'` inside a `row` is a warning sign. And ask: **“did anyone look at this on a phone, with a long text?”**',
    },
  ],
  recap: {
    points: [
      'Children go from top to bottom, until you write `flexDirection: \'row\'`.',
      '`justifyContent` works along the direction. `alignItems` works across it.',
      '`flex: 1` takes the space that is left. The parent must have a size itself.',
      'On a phone nothing shrinks by itself. Give long text in a row `flex: 1` or `flexShrink: 1`.',
      '`gap` puts space between children. `flexWrap: \'wrap\'` lets them go to the next line.',
    ],
    explain: {
      ask: 'A tester sends a picture: with a long name, the delete button is gone. What happened, and how do you fix it?',
      answer:
        'The name and the button are in one row. In React Native a text doesn’t shrink by itself, so a long name takes the whole row and pushes the button out of the screen. The button is still there, but nobody can see it. I give the name flex: 1, so it gets only the space that is left after the button. If it is still too long, it goes to a second line, or I cut it with numberOfLines.',
    },
    sources: [
      { title: 'React Native docs: Layout with Flexbox', url: 'https://reactnative.dev/docs/flexbox' },
      { title: 'React Native docs: Height and Width', url: 'https://reactnative.dev/docs/height-and-width' },
      { title: 'React Native docs: Layout props', url: 'https://reactnative.dev/docs/layout-props' },
    ],
    versions: 'Checked with React Native 0.89.',
  },
};
