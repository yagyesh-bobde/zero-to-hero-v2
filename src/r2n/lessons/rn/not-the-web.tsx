import { useState } from 'react';
import { Badge, Btn, CodeLines, Phone, Panel, Row, Side, Sides } from '../../kit';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

/* ---------- 1. watch ---------- */

const STAGES = [
  {
    fix: 'Change div to View',
    code: `
<div style={{ color: 'green' }}>
  Open until 18:00
</div>`,
    error: 'View config getter callback for component `div` must be a function. Make sure to start component names with a capital letter.',
    note: 'A phone has no `div`. That word only means something in a browser.',
  },
  {
    fix: 'Put the words in Text',
    code: `
<View style={{ color: 'green' }}>
  Open until 18:00
</View>`,
    toast: 'Text strings must be rendered within a <Text> component.',
    note: 'The box is right now. But a `View` can’t draw words. They are missing, and an error pops up at the bottom.',
  },
  {
    fix: 'Move the colour to Text',
    code: `
<View style={{ color: 'green' }}>
  <Text>Open until 18:00</Text>
</View>`,
    note: 'It runs! But the words are not green. The box doesn’t pass its colour down.',
  },
  {
    fix: '',
    code: `
<View>
  <Text style={{ color: 'green' }}>
    Open until 18:00
  </Text>
</View>`,
    note: 'Now the phone shows what the browser showed.',
  },
];

function Watch({ done }: WatchProps) {
  const [at, setAt] = useState(0);
  const stage = STAGES[at];
  const last = at === STAGES.length - 1;
  return (
    <Sides>
      <Side label="The code">
        <CodeLines code={stage.code} lang="jsx" className="min-h-[136px]" />
        <Row>
          {last ? (
            <Btn onClick={() => setAt(0)}>Start again</Btn>
          ) : (
            <Btn
              variant="primary"
              onClick={() => {
                setAt(at + 1);
                if (at + 1 === STAGES.length - 1) done();
              }}
            >
              {stage.fix}
            </Btn>
          )}
          <Badge tone={last ? 'good' : 'plain'}>{at} of 3 fixes</Badge>
        </Row>
        <Panel title="The first version, in a browser" className="hidden sm:block">
          <span className="text-good">Open until 18:00</span>
        </Panel>
      </Side>
      <Side label="The same code on a phone" tone={last ? 'good' : stage.error || stage.toast ? 'bad' : 'warn'}>
        <Phone title={stage.error ? undefined : 'Library'} label="Library app" height={230}>
          {stage.error ? (
            <div role="alert" className="grid flex-1 content-center gap-2 rounded-xl border border-bad-line bg-bad-bg p-3 text-bad">
              <strong>Error</strong>
              <span data-verbatim className="text-[13px] leading-snug [overflow-wrap:anywhere]">{stage.error}</span>
            </div>
          ) : stage.toast ? (
            <div role="alert" className="mt-auto rounded-xl border border-bad-line bg-bad-bg px-3 py-2 text-bad">
              <span data-verbatim className="text-[13px] leading-snug">{stage.toast}</span>
            </div>
          ) : (
            <span className={last ? 'text-[15px] font-medium text-good' : 'text-[15px] font-medium'}>Open until 18:00</span>
          )}
        </Phone>
        <p className="min-h-[72px] text-[15px] text-soft sm:min-h-12">{stage.note.replace(/`/g, '')}</p>
      </Side>
    </Sides>
  );
}

/* ---------- 2. code ---------- */

type PhoneName = 'iPhone, 3 dots per dp' | 'Android, 2 dots per dp';
function BusPicture({ values, index }: CodeViewProps<{ phone: PhoneName }>) {
  const ios = values.phone.startsWith('iPhone');
  return (
    <Phone os={ios ? 'ios' : 'android'} title="Stop 7" label="Bus app" height={210}>
      <div className="grid min-h-[86px] content-start border border-strong bg-muted p-4 transition-opacity" style={{ borderRadius: ios ? 16 : 4, opacity: index >= 2 ? 1 : 0 }}>
        <span className="text-xl leading-snug font-medium text-info transition-opacity" style={{ opacity: index >= 3 ? 1 : 0 }}>
          Bus 42
        </span>
        <span className="text-xl leading-snug font-medium text-bad transition-opacity" style={{ opacity: index >= 4 ? 1 : 0 }}>
          4 min late
        </span>
      </div>
    </Phone>
  );
}

/** The check before the Android one sets the flag, so the learner's file loads on Android from its first line. */
const START_OS = `
if (globalThis.r2nAndroidNext) phone.setOS('android');
globalThis.r2nAndroidNext = false;`;

/** The browser turns 20 into '20px' itself, so we look at the styles as the learner wrote them. */
const USES_PX = `[...document.querySelectorAll('#app *')].some((el) => {
  for (let node = el[Object.keys(el).find((key) => key.startsWith('__reactFiber'))]; node; node = node.return) {
    const style = typeof node.type === 'string' ? null : node.memoizedProps?.style;
    if (style && /"-?[\\d.]+px"/.test(JSON.stringify(style))) return true;
  }
  return false;
})`;

export const lesson: Lesson = {
  id: 'not-the-web',
  goal: 'say what is different from the web, and spot web habits that break on a phone.',
  words: [
    ['Native view', 'A real piece of screen made by iOS or Android. React Native asks the phone to make them.'],
    ['View and Text', '`View` is a box. `Text` is the only thing that can show words.'],
    ['dp', 'Density-independent pixel. A size that looks about the same on every phone, whatever its screen.'],
    ['Platform', 'A small helper that tells your code if it runs on iOS or on Android.'],
    ['StyleSheet.create', 'The place where you write your styles, as plain JS objects.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Web code on a phone',
      intro: 'This code draws green words in a browser. On a phone it breaks in **three** ways. Press the button to fix one thing at a time, and watch the phone.',
      View: Watch,
      takeaway: 'React is the same, but there is no HTML and no CSS page. Boxes are `View`, words live in `Text`, and a `View` never passes its text style down.',
      simulated: 'This phone is a drawing. The error words are the ones React Native prints while you develop. The first one is a little shorter here.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A card for a bus stop. The words are in `Text`, the styles are JS objects, and the corners differ on each system.',
      file: 'BusCard.jsx',
      lang: 'jsx',
      code: `
const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: Platform.OS === 'ios' ? 16 : 4,
  },
  line: { fontSize: 20, color: 'navy' },
  late: { color: 'crimson' },
});

export default function BusCard() {
  return (
    <View style={styles.card}>
      <Text style={styles.line}>Bus 42</Text>
      <Text style={[styles.line, styles.late]}>4 min late</Text>
    </View>
  );
}`,
      controls: { phone: choice('Which phone runs it', ['iPhone, 3 dots per dp', 'Android, 2 dots per dp']) },
      frames: ({ phone }) => {
        const ios = phone.startsWith('iPhone');
        const dots = ios ? 3 : 2;
        const os = ios ? "'ios'" : "'android'";
        const radius = ios ? '16' : '4';
        return [
          { at: 'StyleSheet.create', say: 'This part runs once, when the file loads. A style is a plain JS object. There is no CSS file and there are no class names.', vars: { 'Platform.OS': os } },
          { at: 'borderRadius', say: `\`Platform.OS\` tells us which system we are on. Here it is \`${os}\`, so the corners get ${radius}.`, vars: { 'Platform.OS': os, borderRadius: radius } },
          {
            at: '<View style',
            say: `React Native asks the phone for a real box. iOS calls it \`UIView\`, Android \`ViewGroup\`. The padding is 16 **dp**. This screen has ${dots} dots per dp, so that is ${16 * dots} real dots.`,
            vars: { padding: '16 dp', 'on screen': `${16 * dots} dots` },
          },
          { at: 'Bus 42', say: 'Words must be inside a `Text`. The colour sits on the `Text` too, because the box around it would not pass it down.', vars: { fontSize: '20', color: 'navy' } },
          { at: '4 min late', say: 'A list of styles is read from left to right, and the **last one wins**. The size comes from `line`. The colour comes from `late`.', vars: { fontSize: '20', color: 'crimson' } },
        ];
      },
      View: BusPicture,
      more: {
        title: 'When iOS and Android need very different code',
        body: 'Make two files with the same name and a different ending. You import the name without the ending. The tool that packs your code (Metro) picks the right file for each phone. You need **both** files, or one of the two apps won’t build.',
        lang: 'text',
        code: `
DatePicker.ios.js       used on iPhones
DatePicker.android.js   used on Android

import DatePicker from './DatePicker';`,
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'Which colour do the words have on a phone?',
          code: `
<View style={{ color: 'red' }}>
  <Text>Sold out</Text>
</View>`,
          lang: 'jsx',
          right: 2,
          options: [
            ['Red, because `Text` is inside the red box', 'That is how CSS works on the web. In React Native a `View` doesn’t pass a text colour down.'],
            ['You get an error, and the screen stays empty', 'A `View` ignores a colour it can’t use. That makes this easy to miss.'],
            ['The normal text colour, not red', 'Only a `Text` around another `Text` passes its text style down. A `View` never does.'],
          ],
        },
        {
          ask: 'What size and colour does this text get?',
          code: `
const base = { fontSize: 16, color: 'black' };
const alert = { color: 'red' };

<Text style={[alert, base]}>Low battery</Text>`,
          lang: 'jsx',
          right: 0,
          options: [
            ['Size 16, black', 'Styles are read from left to right. `base` comes last, so its black wins.'],
            ['Size 16, red', 'It would be red if `alert` came last. Here `base` comes after it and paints it black again.'],
            ['No size, red', 'The styles are put together. The first one doesn’t push the others away.'],
          ],
        },
        {
          ask: 'A box has `width: 100`. The phone has 3 dots per dp. How many real dots wide is the box?',
          right: 1,
          options: [
            ['100', 'Sizes are never real dots. If they were, the box would look tiny on a sharp screen.'],
            ['300', '100 dp times 3 dots. On a phone with 2 dots per dp it is 200, and it looks about as wide.'],
            ['It depends on the size of the screen', 'You are thinking of a percentage, like `width: \'50%\'`. A plain number is always dp.'],
          ],
        },
        {
          ask: 'An agent adds `Map.ios.js`, and imports `./Map`. There is no other `Map` file. What happens to the **Android** app?',
          right: 1,
          options: [
            ['It uses the iOS file, because there is only one', 'The word `.ios` keeps Android out. It is never used as a spare.'],
            ['It can’t build: `./Map` is not found', 'Android looks for `Map.android.js` or `Map.js`. Neither exists. The iOS app works, so the agent didn’t see it.'],
            ['It opens, but the map is empty', 'It doesn’t get that far. The file is missing while the code is packed, before the app runs.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A card in a library app. The card must be beige, “Due today” must be red, and the button word is different on Android. Type the three missing pieces.',
      file: 'BookCard.jsx',
      lang: 'jsx',
      code: `
import { Platform, StyleSheet, Text, View } from 'react-native';

export default function BookCard() {
  const word =
    Platform.OS === '[[os]]' ? 'Send' : 'Share';
  return (
    <View style={styles.card}>
      <Text style={styles.title}>The Deep Sea</Text>
      <Text style={[
        styles.title,
        [[last]],
      ]}>
        Due today
      </Text>
      <Text>{word}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { [[back]]: 'beige', padding: 16, borderRadius: 12, gap: 6 },
  title: { fontSize: 20, color: 'black' },
  late: { color: 'red' },
});`,
      gaps: {
        os: {
          answer: 'android',
          hint: '`Platform.OS` is a small word, all in lower case. “Send” is for the phones that are not iPhones.',
          say: (v) => (v === 'ios' ? 'That gives “Send” to iPhones. We want it on the other system.' : v.toLowerCase() === 'android' ? 'Right word. Write it all in lower case.' : undefined),
        },
        last: {
          answer: 'styles.late',
          hint: 'Which style holds the red colour? Write it like the one before it: `styles.` and the name.',
          say: (v) => (v === 'late' ? 'Close. The style lives inside `styles`, so write `styles.` in front.' : /^['"]?red['"]?$/.test(v) ? 'A list of styles holds style objects, not colours. Use the style that has the red in it.' : undefined),
        },
        back: {
          answer: 'backgroundColor',
          hint: 'On the web it is `background-color`. In a JS object there is no `-`. Use a capital letter instead.',
          say: (v) =>
            v === 'background-color' ? 'A JS name can’t have a `-` in it. Drop it, and make the next letter a capital.' : v === 'background' || v === 'color' ? 'Close, but we need the full name: the colour of the background.' : undefined,
        },
      },
      wrong: { os: 'ios', last: 'styles.title', back: 'color' },
      run: {
        env: 'rn',
        preview: `
import { View, Text } from 'react-native';
function Preview() {
  const [os, setOs] = React.useState('ios');
  phone.setOS(os);
  const tab = (name, label) => (
    <Text
      onPress={() => setOs(name)}
      style={{ flex: 1, textAlign: 'center', padding: 9, borderRadius: 8, fontWeight: '600', color: os === name ? '#fff' : '#52525b', backgroundColor: os === name ? '#18181b' : 'transparent' }}
    >{label}</Text>
  );
  return (
    <View style={{ flex: 1, paddingTop: 54, paddingHorizontal: 16, gap: 16, backgroundColor: '#fff' }}>
      <Text style={{ fontSize: 24, fontWeight: '700' }}>My books</Text>
      {typeof BookCard === 'function' ? <BookCard key={os} /> : null}
      <View style={{ flexDirection: 'row', backgroundColor: '#f4f4f5', borderRadius: 11, padding: 3, marginTop: 'auto', marginBottom: 24 }}>
        {tab('ios', 'As iPhone')}
        {tab('android', 'As Android')}
      </View>
    </View>
  );
}`,
        checks: [
          {
            name: 'The card is beige',
            run: async (t) => {
              await t.render();
              const colour = await t.eval("getComputedStyle([...document.querySelectorAll('#app *')].find((el) => el.children.length >= 3)).backgroundColor");
              t.expect(colour === 'beige' || colour === 'rgb(245, 245, 220)', 'The card has no beige background yet. Check the name of that style.');
            },
          },
          {
            name: '“Due today” is red, and still big',
            run: async (t) => {
              await t.render();
              const colour = await t.style('Due today', 'color');
              t.expect(colour === 'red' || colour === 'rgb(255, 0, 0)', `“Due today” has the colour ${colour}. The last style in the list should make it red.`);
              t.expect((await t.style('Due today', 'font-size')) === '20px', '“Due today” should keep its size of 20.');
            },
          },
          {
            name: 'iPhones say “Share”, Android says “Send”',
            run: async (t) => {
              await t.render();
              t.expect((await t.text()).includes('Share'), 'On an iPhone the word should be “Share”.');
              await t.eval("phone.setOS('android')");
              await t.render();
              t.expect((await t.text()).includes('Send'), `On Android the card says “${await t.text()}”. The last word should be “Send”.`);
            },
          },
        ],
      },
      passed: 'All three are right. Try both phones in the preview: the same card, with one different word.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Build `ParkingCard`. It is a box with `padding: 20` and two lines of text. The first line says `Spot B12`. The second says `Paid until 18:30`, and **only that line** is `green`. Add a third line that says `Swipe to go back` on iOS and `Press back to leave` on Android. (Our preview switches phones without a restart. Read `Platform.OS` inside the component to see it change there.)',
      file: 'ParkingCard.jsx',
      starter: `import { Platform, StyleSheet, Text, View } from 'react-native';

export default function ParkingCard() {
  // 1. a box, with three lines of text inside
  return null;
}

const styles = StyleSheet.create({
  // 2. padding for the box, green for one line
});
`,
      answer: `import { Platform, StyleSheet, Text, View } from 'react-native';

export default function ParkingCard() {
  const isIOS = Platform.OS === 'ios';
  return (
    <View style={styles.card}>
      <Text>Spot B12</Text>
      <Text style={styles.paid}>Paid until 18:30</Text>
      <Text>{isIOS ? 'Swipe to go back' : 'Press back to leave'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 20 },
  paid: { color: 'green' },
});
`,
      alts: [
        `import { Platform, StyleSheet, Text, View } from 'react-native';
const lastLine = Platform.select({ ios: 'Swipe to go back', default: 'Press back to leave' });
export default function ParkingCard() {
  return (
    <View style={styles.card}>
      <Text>Spot B12</Text>
      <Text style={styles.paid}>Paid until 18:30</Text>
      <Text>{lastLine}</Text>
    </View>
  );
}
const styles = StyleSheet.create({ card: { padding: 20 }, paid: { color: 'green' } });`,
        `import { Platform, Text, View } from 'react-native';

const ParkingCard = () => (
  <View>
    <View style={[{ padding: 4 }, { padding: 20 }]}>
      <Text style={{ fontSize: 22 }}>{'Spot B12'}</Text>
      <Text style={{ fontWeight: 'bold', color: 'green' }}>Paid until 18:30</Text>
      {Platform.select({
        ios: <Text>Swipe to go back</Text>,
        android: <Text>Press back to leave</Text>,
      })}
    </View>
  </View>
);
export default ParkingCard;`,
      ],
      wrong: [
        `import { Platform, StyleSheet, Text, View } from 'react-native';
export default function ParkingCard() {
  return (
    <View style={styles.card}>
      <Text>Spot B12</Text>
      <Text>Paid until 18:30</Text>
      <Text>{Platform.OS === 'ios' ? 'Swipe to go back' : 'Press back to leave'}</Text>
    </View>
  );
}
const styles = StyleSheet.create({ card: { padding: 20, color: 'green' } });`,
        `import { Platform, Text, View } from 'react-native';
export default function ParkingCard() {
  return (
    <View style={{ padding: '20px' }}>
      <Text>Spot B12</Text>
      <Text style={{ color: 'green' }}>Paid until 18:30</Text>
      <Text>{Platform.OS === 'ios' ? 'Swipe to go back' : 'Press back to leave'}</Text>
    </View>
  );
}`,
        `import { Platform, View } from 'react-native';
export default function ParkingCard() {
  return (
    <View style={{ padding: 20 }}>
      Spot B12
    </View>
  );
}`,
        `import { Platform, Text } from 'react-native';
export default function ParkingCard() {
  return (
    <div style={{ padding: 20 }}>
      <Text>Spot B12</Text>
      <Text style={{ color: 'green' }}>Paid until 18:30</Text>
      <Text>{Platform.OS === 'ios' ? 'Swipe to go back' : 'Press back to leave'}</Text>
    </div>
  );
}`,
      ],
      hints: [
        'Start with a `<View style={styles.card}>`. Put three `<Text>` lines inside it.',
        'Green belongs on the second `Text`, not on the box: `<Text style={styles.paid}>`.',
        'For the last line: `{Platform.OS === \'ios\' ? \'Swipe to go back\' : \'Press back to leave\'}` inside a `Text`.',
        'The styles are `card: { padding: 20 }` and `paid: { color: \'green\' }`.',
      ],
      run: {
        env: 'rn',
        support: START_OS,
        preview: `
import { View, Text } from 'react-native';
function Preview() {
  const [os, setOs] = React.useState('ios');
  phone.setOS(os);
  const tab = (name, label) => (
    <Text
      onPress={() => setOs(name)}
      style={{ flex: 1, textAlign: 'center', padding: 9, borderRadius: 8, fontWeight: '600', color: os === name ? '#fff' : '#52525b', backgroundColor: os === name ? '#18181b' : 'transparent' }}
    >{label}</Text>
  );
  return (
    <View style={{ flex: 1, paddingTop: 54, paddingHorizontal: 16, gap: 16, backgroundColor: '#f4f4f5' }}>
      <Text style={{ fontSize: 24, fontWeight: '700' }}>Parking</Text>
      <View style={{ backgroundColor: '#fff', borderRadius: 16, minHeight: 104 }}>
        {typeof ParkingCard === 'function' ? <ParkingCard key={os} /> : null}
      </View>
      <View style={{ flexDirection: 'row', backgroundColor: '#e4e4e7', borderRadius: 11, padding: 3, marginTop: 'auto', marginBottom: 24 }}>
        {tab('ios', 'As iPhone')}
        {tab('android', 'As Android')}
      </View>
    </View>
  );
}`,
        checks: [
          {
            name: 'Every word is inside a Text, and there is no HTML',
            run: async (t) => {
              await t.render();
              t.expect((await t.text()) !== '', 'The card is still empty.');
              const loose = (await t.warnings()).some((w) => /Unexpected text node/.test(w));
              t.expect(!loose, 'Some words sit directly in a `View`. A phone would show an error. Put them in a `Text`.');
              const html = await t.eval("[...document.querySelectorAll('#app *')].find((el) => !/css-/.test(el.className))?.tagName.toLowerCase() ?? ''");
              t.expect(html === '', `You used a <${String(html)}> tag. A browser knows it, a phone doesn’t. Use \`View\` or \`Text\`.`);
            },
          },
          {
            name: 'The box shows both lines, with a padding of 20',
            run: async (t) => {
              await t.render();
              const text = await t.text();
              for (const line of ['Spot B12', 'Paid until 18:30']) t.expect(text.includes(line), `We can’t find “${line}” on the card.`);
              const padded = await t.eval("[...document.querySelectorAll('#app *')].some((el) => ['Spot B12', 'Paid until 18:30'].every((line) => el.textContent.includes(line)) && ['top', 'left'].every((side) => getComputedStyle(el).getPropertyValue('padding-' + side) === '20px'))");
              t.expect(padded, 'The box around the lines needs `padding: 20`.');
              t.expect(!(await t.eval(USES_PX)), 'There is a `px` in your styles. A browser knows it, but a phone ignores that style. Write a plain number: `padding: 20`.');
            },
          },
          {
            name: 'Only “Paid until 18:30” is green',
            run: async (t) => {
              await t.render();
              const isGreen = (colour: string) => colour === 'green' || colour === 'rgb(0, 128, 0)';
              t.expect(isGreen(await t.style('Paid until 18:30', 'color')), '“Paid until 18:30” isn’t green. The colour must be on that `Text` itself. A `View` doesn’t pass it down.');
              t.expect(!isGreen(await t.style('Spot B12', 'color')), '“Spot B12” is green too. Only the second line should be.');
              t.expect(!isGreen(await t.style('Swipe to go back', 'color')), 'The last line is green too. Only the second line should be.');
            },
          },
          {
            name: 'On iOS the last line is “Swipe to go back”',
            run: async (t) => {
              await t.eval('(globalThis.r2nAndroidNext = true, 0)');
              await t.render();
              const onIOS = await t.text();
              t.expect(onIOS.includes('Swipe to go back') && !onIOS.includes('Press back'), 'On iOS the last line should be “Swipe to go back”, and nothing else.');
            },
          },
          {
            name: 'On Android it is “Press back to leave”',
            run: async (t) => {
              await t.render();
              const onAndroid = await t.text();
              t.expect(onAndroid.includes('Press back to leave') && !onAndroid.includes('Swipe'), `On Android the card says “${onAndroid}”. The last line should be “Press back to leave”.`);
            },
          },
        ],
      },
      passed: 'All checks pass. Boxes, words, styles as objects, and one small difference between the two systems. That is most of what changes when you come from the web.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Dark card for the gym class', body: 'The class card gets a dark background with white text. I set the text colour **once**, on the card, so we don’t repeat it on every line.' },
      file: 'ClassCard.jsx',
      lang: 'jsx',
      diff: `
  export default function ClassCard({ name, time }) {
    return (
      <View style={styles.card}>
        <Text style={styles.name}>{name}</Text>
        <Text>{time}</Text>
      </View>
    );
  }

  const styles = StyleSheet.create({
    card: {
      padding: 16,
+     borderRadius: 12,
+     backgroundColor: '#101828',
+     color: 'white',
    },
    name: { fontSize: 18 },
  });`,
      bug: {
        line: "color: 'white',",
        why: 'This would work in CSS. In React Native a `View` doesn’t pass its text colour down. The words stay dark, on a dark card.',
        miss: 'That line does its job. Look for a web habit: a style that hopes to reach the things inside.',
        missAt: {
          backgroundColor: 'The dark background works fine: it belongs to the box. What about the words on top of it?',
          'styles.name': 'This `Text` is fine. But ask yourself: where does its colour come from?',
          borderRadius: 'Round corners on a `View` work well. Look at a style that isn’t about the box itself.',
        },
      },
      questions: [
        {
          ask: 'What does a person at the gym see?',
          right: 1,
          options: [
            ['White text on a dark card, as planned', 'That is what a browser would show. On a phone, the white never reaches the words.'],
            ['A dark card with dark words they can hardly read', 'The background changed, the words didn’t. There is no error, so only a look at the screen shows it.'],
            ['A red error page', 'React Native just ignores a colour on a `View`. Quiet bugs like this one need a screenshot in the PR.'],
          ],
        },
        {
          ask: 'What is the best small fix?',
          right: 0,
          options: [
            ['Put `color: \'white\'` in a style that both `Text` lines use', 'The colour must sit on the `Text`. To avoid repeating it, many teams make their own small text component.'],
            ['Wrap the card in one more `View` with white text', 'Another box has the same problem. No `View` passes a text colour down.'],
            ['Write `color: \'white\' !important`', 'There is no `!important` here. That is CSS, and a style is only a JS object.'],
          ],
        },
      ],
      takeaway: 'when you see `color`, `fontSize` or `fontWeight` on a `View`, stop. **Text styles only work on `Text`.**',
    },
  ],
  recap: {
    points: [
      'React Native makes real iOS and Android views. `div` and `span` don’t exist there.',
      'Every word must be inside a `Text`.',
      'Styles are JS objects. In a list of styles, the last one wins.',
      'A `View` never passes text styles down. A `Text` does, but only to a `Text` inside it.',
      'Sizes are plain numbers in dp, so they look about the same on every screen.',
      'Small differences: `Platform.OS`. Big differences: `.ios.js` and `.android.js` files.',
    ],
    explain: {
      ask: 'A web developer joins your team and asks: “I set the colour on the outer View. Why is my text still black?” What do you say?',
      answer:
        'On the web, text styles flow down from a box to everything inside it. React Native doesn’t do that. A View is only a box, and it ignores text styles. The colour has to be on the Text itself. If we want the same look everywhere, we make our own small text component and use that instead of Text.',
    },
    sources: [
      { title: 'React Native docs: Core Components and Native Components', url: 'https://reactnative.dev/docs/intro-react-native-components' },
      { title: 'React Native docs: Text, limited style inheritance', url: 'https://reactnative.dev/docs/text' },
      { title: 'React Native docs: Style', url: 'https://reactnative.dev/docs/style' },
      { title: 'React Native docs: Height and Width', url: 'https://reactnative.dev/docs/height-and-width' },
      { title: 'React Native docs: Platform-specific code', url: 'https://reactnative.dev/docs/platform-specific-code' },
    ],
    versions: 'Checked with React Native 0.89.',
  },
};
