import { Soup } from 'lucide-react';
import { useState } from 'react';
import { spy, type Driver } from '../../engine/driver';
import { Badge, Btn, Item, Phone, Row, type Tone } from '../../kit';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

/* Two small pictures, so the exercises need no internet. */
const SOUP =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABAAgMAAADXB5lNAAAADFBMVEX+16r////qWAz+88eN2JXAAAABD0lEQVR42r2TsRGDMAxFk4IR2IcRKKIUjMA+GYECcecBPBIsEVn6sp2ozcUVfifpCVu+3f64RiLq94Ps6dEB0jV9BvQhowH6ymg5g4NHy1iY95YjXyzrVXM0QEMM3IlW2Z9MNKPmkznzwRuqjppxaQ7AyvnkxAwgJUqCQFQtUgnIRTypRGoeqcBNNQVcqkkORJKgmbWNRSsK3LWRQazJNOwguaZGZGgqgKYCa/zqUlzj4ISmgsM1rSg0XR+q6fqApmqhaRGuAVjQeLK/vdvvF7jXE4OmHSE0BsqpQ/Pya1j9fAyUm8P5+FWapt7t4Bq/fZ0PbRzzESYozliYwjCnYZLjrIfXEN5LfFHhzf14vQGMVivKl65jtgAAAABJRU5ErkJggg==';
const PLANT =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABAAgMAAADXB5lNAAAADFBMVEXc8ue73swWgErCZDyWwDGIAAAAcElEQVR42mNgGFDAtQJNQGsVIYFVqxrwCzCtWrWARAGuVatWDAEBIA8CVsC9DgMNMI/BwAJUHTA91BDAsAXDHZguxRbqhKOSiOSAloL+g8EBigTswQIMFAnwg/h/KBNgBgl8oEyAAc1vKAKhaIAMAQCSUOv/UIBYuAAAAABJRU5ErkJggg==';

/** Styles the exercises may use, so the code can stay short. */
const LOOKS = `
const field = { borderWidth: 1, borderColor: '#d4d4d8', borderRadius: 10, padding: 12, fontSize: 16 };
const button = { backgroundColor: '#dcfce7', borderRadius: 10, minHeight: 48, alignItems: 'center', justifyContent: 'center' };`;

/** Types into a field without moving the focus: the hidden checks page isn't allowed to take it. */
const typeIn = (t: Driver, placeholder: string, value: string) =>
  t.eval(`(() => {
    const field = document.querySelector('[placeholder="${placeholder}"]');
    if (!field) throw new Error('R2N_NOTFOUND ${placeholder}');
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, ${JSON.stringify(value)});
    field.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);

/* ---------- 1. watch ---------- */

function RecipePhone({ label, tone, photo, notes, sized, safe }: { label: string; tone: Tone; photo: boolean; notes: number; sized: boolean; safe: boolean }) {
  const loose = notes === 0 && !safe;
  return (
    <div className="grid min-w-0 content-start gap-2">
      <div className="text-center">
        <Badge tone={tone}>{label}</Badge>
      </div>
      <Phone title="Soup" label={label} height={250}>
        {sized && (
          <div className="grid size-16 shrink-0 place-items-center rounded-xl border bg-muted">
            {photo && <Soup aria-label="Photo of soup" className="size-9 text-warn" />}
          </div>
        )}
        <span className="font-medium">Pumpkin soup</span>
        {notes > 0 && <Item title={`${notes} new ${notes === 1 ? 'note' : 'notes'}`} tone="info" />}
        {loose && (
          <div role="alert" className="mt-auto rounded-xl border border-bad-line bg-bad-bg p-2.5 text-xs leading-snug text-bad [overflow-wrap:anywhere]">
            Text strings must be rendered within a &lt;Text&gt; component.
          </div>
        )}
      </Phone>
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [photo, setPhoto] = useState(false);
  const [notes, setNotes] = useState(2);
  const finish = (hasPhoto: boolean, left: number) => {
    if (hasPhoto && left === 0) done();
  };
  let story = 'Both apps look almost the same. The photo is still loading.';
  if (photo) story = 'The photo is here. On the left it is 0 tall, so nobody can see it. There is no error.';
  if (notes === 1) story = 'One note left. Both apps are fine.';
  if (notes === 0) story = 'No notes left, so the number is 0. The left app puts that 0 outside a Text, and an error pops up.';
  return (
    <>
      <Row className="justify-center">
        <Btn
          variant={photo ? 'outline' : 'primary'}
          disabled={photo}
          onClick={() => {
            setPhoto(true);
            finish(true, notes);
          }}
        >
          The photo arrives
        </Btn>
        <Btn
          variant={photo && notes > 0 ? 'primary' : 'outline'}
          disabled={notes === 0}
          onClick={() => {
            setNotes(notes - 1);
            finish(photo, notes - 1);
          }}
        >
          Read a note
        </Btn>
      </Row>
      <p className="mx-auto min-h-[72px] max-w-[44ch] text-center text-[15px] text-soft sm:min-h-12">{story}</p>
      <div className="mx-auto grid w-full max-w-[540px] grid-cols-2 gap-3 sm:gap-8">
        <RecipePhone label="Agent’s app" tone="bad" photo={photo} notes={notes} sized={false} safe={false} />
        <RecipePhone label="Fixed app" tone="good" photo={photo} notes={notes} sized safe />
      </div>
    </>
  );
}

/* ---------- 2. code ---------- */

function RecipePicture({ values, index }: CodeViewProps<{ notes: '0' | '3' }>) {
  const count = Number(values.notes);
  return (
    <Phone title="Recipe" label="Recipe app" height={300}>
      {index >= 2 && (
        <div className="grid size-16 shrink-0 place-items-center rounded-xl border bg-muted">
          <Soup aria-hidden className="size-9 text-warn" />
        </div>
      )}
      {index >= 3 && <span className="font-medium">Pumpkin soup</span>}
      {index >= 4 && count > 0 && <span className="text-soft">{count} notes</span>}
      {index >= 5 && <span className="rounded-lg border px-3 py-2">More salt{index === 5 && <span aria-hidden className="ml-px inline-block h-4 w-px bg-foreground align-middle" />}</span>}
      {index >= 6 && <span className="rounded-lg bg-primary px-3 py-2 text-center font-medium text-on-primary">Save note</span>}
    </Phone>
  );
}

export const lesson: Lesson = {
  id: 'core-components',
  goal: 'build a screen from the basic parts, and spot the two bugs agents make with them most often.',
  words: [
    ['Core components', 'The basic parts that come with React Native: `View`, `Text`, `Image`, `TextInput` and a few more.'],
    ['ScrollView', 'A box you can scroll. Use it when the content can be taller than the screen.'],
    ['Pressable', 'A box that notices taps. You put a `Text` or a picture inside it.'],
    ['Controlled', 'The part shows only what your state says. `TextInput` and `Switch` work best this way.'],
    ['uri', 'The address of a picture, for example a web link.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Two apps, two quiet bugs',
      intro: 'Both apps show the same recipe. The left one has two bugs you can’t see yet. Press **The photo arrives**, then read **both** notes.',
      View: Watch,
      takeaway: 'A photo from the internet needs a **size**, or it stays invisible. And a `0` that lands outside a `Text` is an error. Both bugs hide until the data changes.',
      simulated: 'These phones are drawings. The error words are the ones React Native shows while you develop. A released app shows no error.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'One recipe screen, made of five core components. Look at the photo’s size, and at the line with `count > 0`.',
      file: 'Recipe.jsx',
      lang: 'jsx',
      code: `
export default function Recipe({ recipe, save }) {
  const [note, setNote] = useState('');
  const count = recipe.notes.length;
  return (
    <ScrollView>
      <Image source={{ uri: recipe.photo }} style={styles.photo} />
      <Text>{recipe.name}</Text>
      {count > 0 && <Text>{count} notes</Text>}
      <TextInput value={note} onChangeText={setNote} />
      <Pressable onPress={() => save(note)}>
        <Text>Save note</Text>
      </Pressable>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  photo: { width: 96, height: 96, borderRadius: 12 },
});`,
      controls: { notes: choice('How many notes the recipe has', ['0', '3']) },
      frames: ({ notes }) => [
        { at: 'const count', say: `We count the notes. There ${notes === '0' ? 'are none' : `are ${notes}`}, so \`count\` is the number ${notes}.`, vars: { count: notes } },
        { at: '<ScrollView>', say: 'A `ScrollView` is a box you can scroll. A plain `View` would cut off everything below the edge of the screen.', vars: { count: notes } },
        { at: '<Image', say: 'The photo comes from the internet, so the phone doesn’t know its size yet. We must say it: 96 by 96. Without a size it is 0 tall, and nobody sees it.', vars: { photo: '96 × 96' } },
        { at: '{recipe.name}', say: 'Words go in a `Text`, as always.', vars: { count: notes } },
        notes === '0'
          ? { at: 'count > 0', say: '`0 > 0` is `false`, and React draws nothing for `false`. If we wrote `count && ...`, the result would be the number `0`, outside a `Text`. That is an error.', vars: { count: '0', 'count > 0': 'false', drawn: 'nothing' } }
          : { at: 'count > 0', say: '`3 > 0` is `true`, so React draws the part after `&&`: “3 notes”.', vars: { count: '3', 'count > 0': 'true', drawn: '3 notes' } },
        { at: '<TextInput', say: '`onChangeText` gives you the new **text** on every key press. We keep it in state, and `value` shows it again.', vars: { note: "'More salt'" } },
        { at: '<Pressable', say: 'A `Pressable` is an empty box that notices taps. The word you see is a `Text` inside it.', vars: { note: "'More salt'" } },
      ],
      View: RecipePicture,
      more: {
        title: 'Two more parts: Switch and Modal',
        body: 'A `Switch` is an on/off button. It shows what `value` says, so you must save the new value yourself. A `Modal` is a screen on top of your screen. On Android the back button calls `onRequestClose`. If you forget it, the back button does nothing.',
        lang: 'jsx',
        code: `
<Switch value={vegan} onValueChange={setVegan} />

<Modal
  visible={open}
  onRequestClose={() => setOpen(false)}
>
  <Text>Pick a unit</Text>
</Modal>`,
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'The link is fine and the photo loads. What does the person see?',
          code: `
<View>
  <Text>Our dog</Text>
  <Image source={{ uri: dog.photo }} />
</View>`,
          lang: 'jsx',
          right: 2,
          options: [
            ['The photo in its real size', 'A browser does that. React Native never picks a size for a photo from the internet, so the screen can’t jump later.'],
            ['An error, because the size is missing', 'There is no error at all. That is why this bug gets through so often.'],
            ['Only “Our dog”, and no photo', 'The photo is there, but it is 0 tall. It needs a `width` and a `height`.'],
          ],
        },
        {
          ask: 'All messages are read, so `unread` is 0. What happens while you develop?',
          code: `
<View>
  {unread && <Text>{unread} new</Text>}
</View>`,
          lang: 'jsx',
          right: 0,
          options: [
            ['An error: words must be inside a `Text`', '`0 && ...` gives back the 0 itself. React tries to draw it, and it sits directly in a `View`.'],
            ['Nothing is drawn, all is well', 'That is true for `false`, `null` and `undefined`. A `0` is a number, and React draws numbers.'],
            ['It says “0 new”', 'The `Text` is skipped, because 0 counts as “no”. Only the bare 0 is left over.'],
          ],
        },
        {
          ask: 'What about an empty text? In `{nickname && <Text>{nickname}</Text>}`, `nickname` is `\'\'`. You use React Native 0.89.',
          right: 1,
          options: [
            ['The same error as with 0', 'It was like that long ago, before 0.69. Today React skips an empty text.'],
            ['Nothing is drawn, and there is no error', 'React skips an empty text. Still, `nickname !== \'\'` says more clearly what you mean.'],
            ['An empty line is drawn', 'The `Text` is never made, because an empty text counts as “no”.'],
          ],
        },
        {
          ask: 'You write `<Switch value={wifiOnly} />` and forget `onValueChange`. Someone taps the switch. What happens?',
          right: 1,
          options: [
            ['It turns on and stays on', 'It would need to remember that by itself. It doesn’t. It shows what `value` says.'],
            ['It jumps back to where it was', 'Nobody changed `wifiOnly`, so the switch keeps showing the old value.'],
            ['The app crashes', 'Nothing crashes. It only feels broken: you tap, and it doesn’t stick.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A soup kitchen shows the soup of the day and the line of people. Fill the three gaps. Then press **−1** in the preview until nobody waits. `photo` and the style `field` are given to you.',
      file: 'SoupCard.jsx',
      lang: 'jsx',
      code: `
import { useState } from 'react';
import { Image, Text, TextInput, View } from 'react-native';

export default function SoupCard({ photo, waiting }) {
  const [name, setName] = useState('');
  return (
    <View style={{ gap: 12 }}>
      <Image
        source={{ [[key]]: photo }}
        style={{ width: 96, height: 96, borderRadius: 16 }}
      />
      {[[check]] && <Text>{waiting} people waiting</Text>}
      <TextInput
        placeholder="Your name"
        value={name}
        [[change]]={setName}
        style={field}
      />
      <Text>{name ? 'Enjoy, ' + name : 'Who is hungry?'}</Text>
    </View>
  );
}`,
      gaps: {
        key: {
          answer: 'uri',
          hint: 'Three letters. It is the word for “address of the picture”.',
          say: (v) => (v === 'src' || v === 'url' ? 'That is the web word. React Native uses another one, also three letters.' : undefined),
        },
        check: {
          answer: 'waiting > 0',
          alts: ['waiting>0', 'waiting !== 0', '!!waiting', 'Boolean(waiting)', 'waiting >= 1'],
          hint: 'We need a real yes or no. Ask: is `waiting` more than 0?',
          say: (v) => (v === 'waiting' ? 'With nobody waiting this is the number 0, and React draws it. Turn it into a yes or no.' : undefined),
        },
        change: {
          answer: 'onChangeText',
          hint: 'It runs on every change, and gives you the new text.',
          say: (v) => (v === 'onChange' ? '`onChange` gives you a whole event, not the text. There is one with “Text” in its name.' : v.toLowerCase() === 'onchangetext' ? 'Right name. Check the capital letters.' : undefined),
        },
      },
      wrong: { key: 'uri', check: 'waiting', change: 'onChangeText' },
      run: {
        env: 'rn',
        support: `const photo = '${SOUP}';${LOOKS}`,
        preview: `
import { View, Text, Pressable } from 'react-native';
function Preview() {
  const [waiting, setWaiting] = React.useState(2);
  const button = (label, step) => (
    <Pressable onPress={() => setWaiting((n) => Math.max(0, n + step))} style={{ flex: 1, minHeight: 44, borderRadius: 10, backgroundColor: '#18181b', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={{ flex: 1, paddingTop: 54, paddingBottom: 24, paddingHorizontal: 18, backgroundColor: '#fff' }}>
      <Text style={{ fontSize: 24, fontWeight: '700', marginBottom: 14 }}>Soup today</Text>
      {typeof SoupCard === 'function' ? <SoupCard photo={photo} waiting={waiting} /> : null}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 'auto' }}>
        {button('−1', -1)}
        {button('+1', 1)}
      </View>
    </View>
  );
}`,
        checks: [
          {
            name: 'The photo shows up',
            run: async (t) => {
              await t.render('default', { photo: SOUP, waiting: 2 });
              const drawn = await t.eval("[...document.querySelectorAll('#app *')].some((el) => (el.src || el.style?.backgroundImage || '').includes('data:image/png'))");
              t.expect(drawn, 'The `Image` got no picture. Check the word inside `source`.');
            },
          },
          {
            name: 'It says how many people wait, and nothing for 0',
            run: async (t) => {
              await t.render('default', { photo: SOUP, waiting: 2 });
              t.expect((await t.text()).includes('2 people waiting'), 'With 2 people it should say “2 people waiting”.');
              await t.render('default', { photo: SOUP, waiting: 0 });
              const text = await t.text();
              t.expect(!text.includes('waiting'), 'With nobody waiting, the line about waiting should be gone.');
              t.expect(!text.includes('0'), 'With nobody waiting, a loose 0 is left on the screen. This browser shows it. A phone shows an error.');
            },
          },
          {
            name: 'Typing a name says hello to that person',
            run: async (t) => {
              await t.render('default', { photo: SOUP, waiting: 0 });
              await typeIn(t, 'Your name', 'Mo');
              const text = await t.text();
              t.expect(text.includes('Enjoy, Mo'), text.includes('[object') ? 'We got “[object Object]”. This prop gives you an event, not the text.' : 'After typing “Mo” it should say “Enjoy, Mo”.');
            },
          },
        ],
      },
      passed: 'That’s it. The photo has an address and a size, and an empty line of people shows nothing at all.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Build `AddPlant({ photo, onAdd })`. Show the photo, 80 by 80 (put the size in its `style`), with `accessibilityLabel="Plant photo"`. Add a text field with the placeholder `Plant name`. While there is text in it, show `4 letters` (the real number). With an empty field, show nothing there. A `Pressable` with the word `Add` calls `onAdd` with the text. We give you two styles to make it look nice: `field` and `button`.',
      file: 'AddPlant.jsx',
      starter: `import { useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';

export default function AddPlant({ photo, onAdd }) {
  const [name, setName] = useState('');
  return (
    <View style={{ gap: 12 }}>
      {/* 1. the photo, 80 by 80 */}
      {/* 2. the text field */}
      {/* 3. how many letters, only when there are some */}
      {/* 4. the Add button */}
    </View>
  );
}
`,
      answer: `import { useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';

export default function AddPlant({ photo, onAdd }) {
  const [name, setName] = useState('');
  return (
    <View style={{ gap: 12 }}>
      <Image
        source={{ uri: photo }}
        style={{ width: 80, height: 80 }}
        accessibilityLabel="Plant photo"
      />
      <TextInput
        placeholder="Plant name"
        value={name}
        onChangeText={setName}
        style={field}
      />
      {name.length > 0 && <Text>{name.length} letters</Text>}
      <Pressable onPress={() => onAdd(name)} style={button}>
        <Text>Add</Text>
      </Pressable>
    </View>
  );
}
`,
      alts: [
        `import * as React from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, ScrollView } from 'react-native';
const s = StyleSheet.create({ pic: { height: 80, width: 80, borderRadius: 40 } });
const AddPlant = (props) => {
  const [text, setText] = React.useState('');
  const count = text.length;
  return (
    <ScrollView>
      <Pressable accessibilityLabel="Add" onPress={() => { props.onAdd(text); }}><Text>Add</Text></Pressable>
      <TextInput onChange={(e) => setText(e.nativeEvent.text)} value={text} placeholder="Plant name" />
      {count === 0 ? null : <Text>{\`\${count} letters\`}</Text>}
      <Image accessibilityLabel="Plant photo" style={s.pic} source={{ uri: props.photo }} />
    </ScrollView>
  );
};
export default AddPlant;`,
      ],
      wrong: [
        `import { useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
export default function AddPlant({ photo, onAdd }) {
  const [name, setName] = useState('');
  return (
    <View>
      <Image source={{ uri: photo }} style={{ width: 80, height: 80 }} accessibilityLabel="Plant photo" />
      <TextInput placeholder="Plant name" value={name} onChangeText={setName} />
      {name.length && <Text>{name.length} letters</Text>}
      <Pressable onPress={() => onAdd(name)}><Text>Add</Text></Pressable>
    </View>
  );
}`,
        `import { useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
export default function AddPlant({ photo, onAdd }) {
  const [name, setName] = useState('');
  return (
    <View>
      <Image source={{ uri: photo }} accessibilityLabel="Plant photo" />
      <TextInput placeholder="Plant name" value={name} onChangeText={setName} />
      {name.length > 0 && <Text>{name.length} letters</Text>}
      <Pressable onPress={() => onAdd(name)}><Text>Add</Text></Pressable>
    </View>
  );
}`,
      ],
      hints: [
        'The photo: `<Image source={{ uri: photo }} style={{ width: 80, height: 80 }} accessibilityLabel="Plant photo" />`',
        'The field: `<TextInput placeholder="Plant name" value={name} onChangeText={setName} />`',
        'The counter needs a real yes or no: `{name.length > 0 && <Text>{name.length} letters</Text>}`',
        'The button: a `Pressable` with `onPress={() => onAdd(name)}`, and a `Text` with `Add` inside it.',
      ],
      run: {
        env: 'rn',
        support: `const photo = '${PLANT}';${LOOKS}`,
        preview: `
import { View, Text } from 'react-native';
function Preview() {
  const [plants, setPlants] = React.useState([]);
  return (
    <View style={{ flex: 1, paddingTop: 54, paddingHorizontal: 18, backgroundColor: '#fff' }}>
      <Text style={{ fontSize: 24, fontWeight: '700', marginBottom: 14 }}>My plants</Text>
      {typeof AddPlant === 'function' ? <AddPlant photo={photo} onAdd={(name) => setPlants((old) => [...old, String(name)])} /> : null}
      <Text style={{ marginTop: 'auto', marginBottom: 28, color: '#52525b' }}>
        {plants.length > 0 ? 'Added: ' + plants.join(', ') : 'Nothing added yet'}
      </Text>
    </View>
  );
}`,
        checks: [
          {
            name: 'The photo is 80 by 80',
            run: async (t) => {
              await t.render('default', { photo: PLANT, onAdd: spy('add') });
              t.expect((await t.count('css:[aria-label="Plant photo"]')) > 0, 'We can’t find an `Image` with the label “Plant photo”.');
              const wide = await t.style('css:[aria-label="Plant photo"]', 'width');
              const tall = await t.style('css:[aria-label="Plant photo"]', 'height');
              t.expect(wide === '80px' && tall === '80px', 'The photo isn’t 80 by 80. Without a `width` and a `height` in its style, nobody can see it.');
              const drawn = await t.eval("[...document.querySelectorAll('#app *')].some((el) => (el.src || el.style?.backgroundImage || '').includes('data:image/png'))");
              t.expect(drawn, 'The `Image` got no picture. Use `source={{ uri: photo }}`.');
            },
          },
          {
            name: 'An empty field shows no counter, and no 0',
            run: async (t) => {
              await t.render('default', { photo: PLANT, onAdd: spy('add') });
              const text = await t.text();
              t.expect(!text.includes('letters'), 'The field is empty, but the counter shows. It should show only when there is text.');
              t.expect(!text.includes('0'), 'The field is empty, and a loose 0 is on the screen. A phone would show an error. Use `name.length > 0`.');
            },
          },
          {
            name: 'Typing “Fern” shows “4 letters”',
            run: async (t) => {
              await t.render('default', { photo: PLANT, onAdd: spy('add') });
              await typeIn(t, 'Plant name', 'Fern');
              const text = await t.text();
              t.expect(text.includes('4 letters'), `After typing “Fern” the screen says “${text}”. It should also say “4 letters”.`);
            },
          },
          {
            name: 'Add sends the text',
            run: async (t) => {
              await t.render('default', { photo: PLANT, onAdd: spy('add') });
              await typeIn(t, 'Plant name', 'Fern');
              await t.click('Add');
              const calls = await t.calls('add');
              t.expect(calls.length === 1, calls.length === 0 ? 'Tapping “Add” didn’t call `onAdd`.' : `One tap called \`onAdd\` ${calls.length} times.`);
              t.expect(calls[0][0] === 'Fern', `\`onAdd\` got ${JSON.stringify(calls[0][0])}. It should get the text “Fern”.`);
            },
          },
        ],
      },
      passed: 'All checks pass. You used five core components, and you kept the 0 off the screen.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Load trail photos from the server', body: 'Until now every trail had the same built-in picture. Now each trail shows its **own** photo from our server. Tested: all links open in the browser.' },
      file: 'TrailCard.jsx',
      lang: 'jsx',
      diff: `
  export default function TrailCard({ trail, open }) {
    return (
      <Pressable onPress={() => open(trail.id)} style={styles.card}>
-       <Image source={require('./trail.png')} />
+       <Image source={{ uri: trail.photo }} />
        <Text style={styles.name}>{trail.name}</Text>
+       {trail.isNew && <Text style={styles.tag}>New</Text>}
      </Pressable>
    );
  }

  const styles = StyleSheet.create({
    card: { padding: 16, gap: 8 },
    name: { fontSize: 18 },
+   tag: { color: 'green' },
  });`,
      bug: {
        line: '<Image source={{ uri: trail.photo }} />',
        why: 'The old picture was inside the app, so its size was known. A photo from the internet has no size here, so it is 0 tall.',
        miss: 'That line is fine. Ask of each part: does it have everything it needs to be seen?',
        missAt: {
          'trail.isNew': 'Good question to ask! But `isNew` is `true` or `false`, and React draws nothing for `false`. A number would be a problem.',
          "require('./trail.png')": 'That line is gone. But ask why it worked without a size: the app already knew how big that file is.',
          'styles.name': 'The name is in a `Text` and has a size. Look at the part above it.',
        },
      },
      questions: [
        {
          ask: 'What do people see after this update?',
          right: 2,
          options: [
            ['Photos that are too big for the card', 'They are not too big. They have no size at all.'],
            ['A gray box where the photo should be', 'React Native doesn’t draw a box for a missing size. There is nothing to see.'],
            ['Cards with a name and no photo', 'Every photo loads, uses data, and is drawn 0 tall. No error tells you.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 0,
          options: [
            ['Give the `Image` a style with a `width` and a `height`', 'For example `{ width: 120, height: 80 }`. Now there is a place for the photo, even before it has loaded.'],
            ['Wait until the photo has loaded, then show it', 'It has loaded. It still has no size after that.'],
            ['Go back to `require(...)` with the link inside', '`require` only works with files that are inside the app. It can’t take a web link.'],
          ],
        },
      ],
      takeaway: 'when you see `source={{ uri: ... }}`, look for a `width` and a `height`. When you see `something && <Text>`, ask: **can this be the number 0?**',
    },
  ],
  recap: {
    points: [
      '`View` is a box, `Text` is words, `ScrollView` is a box that scrolls.',
      'An `Image` from the internet needs a `width` and a `height`. A file inside the app already has a size.',
      '`TextInput`: give it `value`, and save what `onChangeText` gives you.',
      '`Switch` and `Modal` show what your state says. They don’t remember anything themselves.',
      '`{count && ...}` leaves a 0 behind. Write `{count > 0 && ...}`.',
    ],
    explain: {
      ask: 'A teammate says: “I get a red error when I read my last message”. The code has `{unread && <Text>…</Text>}`. What do you say?',
      answer:
        'When the last message is read, unread is the number 0. In JavaScript, 0 && something gives back the 0, not false. React draws numbers, so it tries to put a 0 straight into a View. In React Native, words and numbers must be inside a Text, so we get an error. The fix is unread > 0, which is a real true or false.',
    },
    sources: [
      { title: 'React Native docs: Images, network images need a size', url: 'https://reactnative.dev/docs/images' },
      { title: 'React Native docs: ScrollView', url: 'https://reactnative.dev/docs/scrollview' },
      { title: 'React Native docs: TextInput', url: 'https://reactnative.dev/docs/textinput' },
      { title: 'React Native docs: Switch', url: 'https://reactnative.dev/docs/switch' },
      { title: 'React Native docs: Modal', url: 'https://reactnative.dev/docs/modal' },
      { title: 'React docs: Conditional rendering', url: 'https://react.dev/learn/conditional-rendering' },
    ],
    versions: 'Checked with React Native 0.89 and React 19.3. An empty text next to `&&` was also an error before React Native 0.69. In old versions a loose 0 crashed the whole app. Now you see the error while you develop, and the released app leaves the 0 out.',
  },
};
