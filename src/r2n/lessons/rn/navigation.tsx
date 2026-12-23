import { useRef, useState } from 'react';
import { Badge, Btn, Choice, cn, Item, Log, Phone, Side, Sides, type LogLine } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- a picture of the stack ---------- */

type Card = { name: string; note: string; front: boolean };
function StackCards({ cards }: { cards: Card[] }) {
  return (
    <ol aria-label="Stack of screens, front one first" className="grid gap-1.5">
      {[...cards].reverse().map((card) => (
        <li key={card.name + card.note} className={cn('flex animate-rise items-center justify-between gap-2 rounded-xl border px-3.5 py-2', card.front ? 'border-info-line bg-info-bg text-info' : 'bg-muted/60')}>
          <span className="min-w-0">
            <span className="block text-sm font-medium">{card.name}</span>
            <span className="block text-xs opacity-85">{card.note}</span>
          </span>
          <Badge tone={card.front ? 'info' : 'plain'}>{card.front ? 'In front' : 'Alive, behind'}</Badge>
        </li>
      ))}
    </ol>
  );
}

/* ---------- watch ---------- */

const MODES = ['When it is created', 'When it gets focus'] as const;
function Watch({ done }: WatchProps) {
  const [mode, setMode] = useState<(typeof MODES)[number]>(MODES[0]);
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(2);
  const [shown, setShown] = useState(2);
  const [justSaved, setJustSaved] = useState(false);
  const [log, setLog] = useState<LogLine[]>(['Shelf is created. It loads: 2']);
  const seen = useRef({ stale: false, fresh: false });
  const onFocus = mode === MODES[1];
  const add = (...lines: LogLine[]) => setLog((old) => [...old, ...lines]);

  const change = (next: (typeof MODES)[number]) => {
    if (next === mode) return;
    setMode(next);
    setOpen(false);
    setSaved(2);
    setShown(2);
    setLog(['Shelf is created. It loads: 2']);
  };
  const back = () => {
    setOpen(false);
    add('Book is removed');
    if (onFocus) {
      setShown(saved);
      add({ text: `Shelf gets focus. It loads: ${saved}`, tone: 'good' });
    } else {
      add({ text: 'Shelf was never gone. Nothing loads.', tone: saved === shown ? undefined : 'bad' });
    }
    if (saved !== shown) seen.current[onFocus ? 'fresh' : 'stale'] = true;
    if (seen.current.stale && seen.current.fresh) done();
  };
  const wrong = !open && saved !== shown;

  return (
    <Sides>
      <Side label="The app">
        <Phone title={open ? 'Moby Dick' : 'My shelf'} label="Library app" height={232}>
          {open ? (
            <>
              <Btn
                variant={justSaved ? 'soft' : 'primary'}
                disabled={justSaved}
                onClick={() => {
                  setSaved(saved + 1);
                  setJustSaved(true);
                  add({ text: `Book saved. Real number: ${saved + 1}`, tone: 'info' });
                }}
              >
                {justSaved ? 'Saved' : 'Save this book'}
              </Btn>
              <Btn variant={justSaved ? 'primary' : 'outline'} onClick={back}>
                Go back
              </Btn>
            </>
          ) : (
            <>
              <Item title={`Saved books: ${shown}`} sub={wrong ? `Wrong! It should be ${saved}` : 'Loaded by this screen'} tone={wrong ? 'bad' : undefined} />
              <Btn
                variant="primary"
                onClick={() => {
                  setOpen(true);
                  setJustSaved(false);
                  add('Book is created, on top of Shelf');
                }}
              >
                Open a book
              </Btn>
            </>
          )}
        </Phone>
        <Choice label="The shelf loads its number…" options={MODES} value={mode} onChange={change} />
      </Side>
      <Side label="The stack of screens">
        <StackCards
          cards={[
            { name: 'Shelf', note: `Holds the number ${shown}`, front: !open },
            ...(open ? [{ name: 'Book', note: 'Moby Dick', front: true }] : []),
          ]}
        />
        <Log label="What runs" lines={log} height={150} />
      </Side>
    </Sides>
  );
}

/* ---------- a tiny navigator for the exercises ---------- */

const NAV = `
import { Pressable, StyleSheet, Text, View } from 'react-native';
const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 12 },
  title: { fontSize: 24, fontWeight: '700' },
  text: { fontSize: 16, color: '#3f3f46' },
  button: { backgroundColor: '#18181b', borderRadius: 12, padding: 14, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
const Here = React.createContext(null);
const nav = { routes: [] };
function useNavigation() { return React.useContext(Here).navigation; }
function useRoute() { return React.useContext(Here).route; }
function useIsFocused() { return React.useContext(Here).focused; }
function useFocusEffect(effect) {
  const focused = useIsFocused();
  React.useEffect(() => (focused ? effect() : undefined), [effect, focused]);
}
// Gives each screen its own navigation object, so a screen can listen for its own 'focus' and 'blur'.
function ScreenBox({ Screen, navigation, route, focused }) {
  const ears = React.useRef([]);
  const own = React.useMemo(() => ({
    ...navigation,
    addListener(name, run) {
      const ear = { name, run };
      ears.current.push(ear);
      return () => { ears.current = ears.current.filter((other) => other !== ear); };
    },
  }), [navigation]);
  React.useEffect(() => {
    const now = focused ? 'focus' : 'blur';
    ears.current.filter((ear) => ear.name === now).forEach((ear) => ear.run());
  }, [focused]);
  return (
    <Here.Provider value={{ navigation: own, route, focused }}>
      <Screen navigation={own} route={route} />
    </Here.Provider>
  );
}
function createNativeStackNavigator(config) { return config; }
function createStaticNavigation({ screens, initialRouteName }) {
  const first = initialRouteName ?? Object.keys(screens)[0];
  const known = (name) => {
    if (!screens[name]) throw new Error("There is no screen called '" + name + "'. Check the name.");
  };
  return function Navigation() {
    const [routes, setRoutes] = React.useState([{ key: 0, name: first }]);
    nav.routes = routes;
    const navigation = React.useMemo(() => {
      const push = (name, params) => (known(name), setRoutes((old) => [...old, { key: old.length, name, params }]));
      return {
        push,
        // Version 7: already on that screen? Then stay, and only swap the params.
        // It also takes one object: navigate({ name, params }).
        navigate: (to, given) => {
          const { name, params } = typeof to === 'object' ? to : { name: to, params: given };
          known(name);
          setRoutes((old) => {
            const top = old[old.length - 1];
            return top.name === name ? [...old.slice(0, -1), { ...top, params }] : [...old, { key: old.length, name, params }];
          });
        },
        goBack: () => setRoutes((old) => (old.length > 1 ? old.slice(0, -1) : old)),
        popToTop: () => setRoutes((old) => old.slice(0, 1)),
      };
    }, []);
    const title = routes[routes.length - 1].name;
    return (
      <View style={{ flex: 1, backgroundColor: '#f4f4f5' }}>
        <View style={{ paddingTop: 50, paddingBottom: 10, paddingHorizontal: 14, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#e4e4e7', flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 62 }}>
            {routes.length > 1 && (
              <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={navigation.goBack}>
                <Text style={{ color: '#2563eb', fontSize: 16 }}>‹ Back</Text>
              </Pressable>
            )}
          </View>
          <Text style={{ flex: 1, textAlign: 'center', fontWeight: '600', fontSize: 16 }}>{title}</Text>
          <View style={{ width: 62 }} />
        </View>
        {routes.map((route, i) => {
          const Screen = screens[route.name].screen ?? screens[route.name];
          const focused = i === routes.length - 1;
          return (
            <View key={route.key} nativeID={focused ? 'front' : undefined} style={{ flex: 1, display: focused ? 'flex' : 'none' }}>
              <ScreenBox Screen={Screen} navigation={navigation} route={route} focused={focused} />
            </View>
          );
        })}
      </View>
    );
  };
}
defineModule('@react-navigation/native', { useNavigation, useRoute, useIsFocused, useFocusEffect, createStaticNavigation });
defineModule('@react-navigation/native-stack', { createNativeStackNavigator });
`;

const MUSEUM = `${NAV}
const PAINTINGS = [
  { id: 'p1', name: 'Blue river', room: 4, similarId: 'p2' },
  { id: 'p2', name: 'Winter boats', room: 7, similarId: 'p3' },
  { id: 'p3', name: 'Red harbour', room: 2, similarId: 'p1' },
];
function findPainting(id) {
  const found = PAINTINGS.find((p) => p.id === id);
  if (!found) throw new Error('findPainting got “' + id + '”, and no painting has that id.');
  return found;
}
function GalleryScreen() {
  const navigation = useNavigation();
  return (
    <View style={styles.screen}>
      <Text style={styles.text}>Tap a painting</Text>
      {PAINTINGS.map((p) => (
        <Pressable key={p.id} accessibilityRole="button" style={[styles.button, { backgroundColor: '#fff' }]} onPress={() => navigation.navigate('Painting', { paintingId: p.id })}>
          <Text style={{ fontWeight: '600', fontSize: 16 }}>{p.name}</Text>
        </Pressable>
      ))}
    </View>
  );
}
`;

const WALKS = `${NAV}
const dog = { id: 'd7', name: 'Luna' };
const api = {
  walks: 2,
  calls: 0,
  countWalks() {
    api.calls += 1;
    return Promise.resolve(api.walks);
  },
};
function AddWalkScreen({ route }) {
  const [saved, setSaved] = React.useState(false);
  const id = route.params?.dogId;
  return (
    <View style={styles.screen}>
      <Text style={styles.text}>{id === dog.id ? 'A walk with ' + dog.name : 'Which dog? No dogId was passed.'}</Text>
      <Pressable accessibilityRole="button" style={styles.button} onPress={() => { if (!saved) api.walks += 1; setSaved(true); }}>
        <Text style={styles.buttonText}>{saved ? 'Saved. Now go back' : 'Save walk'}</Text>
      </Pressable>
    </View>
  );
}
`;

export const lesson: Lesson = {
  id: 'navigation',
  goal: 'say which screens are alive, load data at the right moment, and pass the right thing to the next screen.',
  words: [
    ['Stack', 'A pile of screens. A new screen goes on top. Going back takes the top one away.'],
    ['Params', 'Small values you hand to the next screen when you open it.'],
    ['Mount', 'The moment React creates a component. It happens once in the life of a screen.'],
    ['Focus', 'A screen has focus when it is the one in front.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The screen that never left',
      intro: 'Open a book, **save it**, and go back. Look at the number on the shelf. Then switch the choice under the phone and do it again.',
      View: Watch,
      takeaway: 'The first screen isn’t created again when you come back. It was **alive behind** the other one the whole time. So work that must happen on each return belongs to **focus**, not to mount.',
      simulated: 'This is a model of a two-screen app. Real stacks from React Navigation keep the screens below alive in the same way.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A library app made with **React Navigation 7**, a library that moves between screens. The shelf opens a book, and loads fresh data each time you come back.',
      file: 'Library.jsx',
      lang: 'jsx',
      code: `
const Stack = createNativeStackNavigator({
  screens: { Shelf: ShelfScreen, Book: BookScreen },
});

function ShelfScreen() {
  const navigation = useNavigation();
  const [books, setBooks] = useState([]);

  useFocusEffect(useCallback(() => {
    loadBooks().then(setBooks);
  }, []));

  return books.map((book) => (
    <Button key={book.id} title={book.title}
      onPress={() => navigation.navigate('Book', { bookId: book.id })} />
  ));
}

function BookScreen({ route }) {
  const book = useBook(route.params.bookId);
  return <Text>{book.title}</Text>;
}`,
      controls: { event: choice('What the person does', ['Opens the app', 'Taps a book', 'Goes back']) },
      frames: ({ event }) => {
        if (event === 'Opens the app') {
          return [
            { at: 'screens: { Shelf', say: 'The stack knows two screens by name. The first one, `Shelf`, is where the app starts.', vars: { stack: 'Shelf' } },
            { at: 'function ShelfScreen', say: 'React creates the shelf. This is the mount. It happens once.', vars: { stack: 'Shelf', books: '0' } },
            { at: 'useFocusEffect(', say: 'The shelf is in front, so it has **focus**. `useFocusEffect` runs our function. `useCallback` keeps it the same function, or it would run after every draw.', vars: { stack: 'Shelf', books: '0' } },
            { at: 'loadBooks()', say: 'The books arrive and the list shows up.', vars: { stack: 'Shelf', books: '3' } },
          ];
        }
        if (event === 'Taps a book') {
          return [
            { at: "navigation.navigate('Book'", say: 'A finger taps a book. `navigate` puts the `Book` screen on top, and hands it one small param: the id.', vars: { stack: 'Shelf', params: 'bookId: 7' } },
            { at: 'function BookScreen', say: 'React creates the book screen. The shelf is **not** removed. It waits behind, with its state.', vars: { stack: 'Shelf, Book', params: 'bookId: 7' } },
            { at: 'useBook(route.params.bookId)', say: 'The screen reads the id and looks up the book itself. So it always shows the newest version.', vars: { stack: 'Shelf, Book', 'route.params': '{ bookId: 7 }' } },
          ];
        }
        return [
          { at: 'function BookScreen', say: 'The person goes back. The top screen is removed. Its state is gone.', vars: { stack: 'Shelf' } },
          { at: 'function ShelfScreen', say: 'The shelf was alive all the time. It is **not** created again. A `useEffect` with `[]` would stay silent now.', vars: { stack: 'Shelf', books: '3' } },
          { at: 'useFocusEffect(', say: 'But the shelf gets **focus** again, so this one does run.', vars: { stack: 'Shelf', books: '3' } },
          { at: 'loadBooks()', say: 'It loads the books again. If you saved one, you see it now.', vars: { stack: 'Shelf', books: '4' } },
        ];
      },
      View: ({ frame }) => {
        const names = (frame.vars?.stack ?? 'Shelf').split(', ');
        return (
          <div className="grid gap-2 rounded-2xl border bg-card p-4">
            <span className="text-sm font-medium text-soft">The stack</span>
            <StackCards cards={names.map((name, i) => ({ name, note: name === 'Shelf' ? 'All my books' : 'bookId: 7', front: i === names.length - 1 }))} />
          </div>
        );
      },
      more: {
        title: 'navigate or push?',
        body: 'From another screen, both put the new screen on top. The difference shows when you are **already on** a screen with that name. In version 7, `navigate` then stays on it and only swaps the params. `push` always adds one more screen. To go back to a screen that is already below, use `popTo`.',
        code: `// We are on Book 7 now.
navigation.navigate('Book', { bookId: 8 }); // same screen, now shows 8
navigation.push('Book', { bookId: 8 });     // new screen on top of 7
navigation.popTo('Shelf');                  // back down to the shelf`,
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'You are on Book 7 and tap a related book. The code calls `navigation.navigate("Book", { bookId: 8 })`. You see Book 8. Now you press back. Where are you?',
          right: 2,
          options: [
            ['On Book 7', 'That is what `push` would give you. `navigate` didn’t add a screen, because you were already on `Book`.'],
            ['On Book 8 again', 'There is only one `Book` screen in the stack, and going back removes it.'],
            ['On the shelf', 'In version 7, `navigate` stayed on the same screen and swapped the params. So Book 7 is gone from the way back.'],
          ],
        },
        {
          ask: 'The home screen starts a sound in `useEffect(() => { play(); return stop; }, [])`. You open the settings on top of it. What do you hear?',
          right: 0,
          options: [
            ['The sound keeps playing', 'Home is still alive behind the settings. The cleanup of `useEffect` only runs when the screen is removed.'],
            ['The sound stops, because the screen is hidden', 'Being hidden isn’t being removed. `useFocusEffect` would stop it here.'],
            ['The sound starts again', 'The effect has an empty list, so it runs once, when the screen is created.'],
          ],
        },
        {
          ask: 'You pass the whole user: `navigate("Profile", { user })`. On top of the profile, an edit screen changes the name on the server. You come back to the profile. Which name do you see?',
          right: 1,
          options: [
            ['The new name, because the object was changed', 'The server has the new name. The params hold a copy from the moment you tapped.'],
            ['The old name', 'The params are a copy that nobody updates. Pass the id, and let the screen look up the user.'],
            ['No name, the params are empty now', 'Params stay with the screen as long as it is in the stack.'],
          ],
        },
        {
          ask: 'You write `useFocusEffect(() => { load(); })` without `useCallback`. `load` saves a new list in state. What happens?',
          right: 1,
          options: [
            ['It runs once each time the screen gets focus', 'That is the plan, but each draw makes a new function, and `useFocusEffect` runs again for a new function.'],
            ['It loads again and again', 'New state, new draw, new function, so the effect runs again. That goes on forever.'],
            ['It never runs', 'It does run. Much too often, in fact.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A museum guide. The gallery opens a painting with the param `paintingId`. Each painting has a `similarId`. The button must put the similar painting **on top**, so that **Back** returns to the painting you came from.',
      file: 'PaintingScreen.jsx',
      lang: 'jsx',
      code: `
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

export default function PaintingScreen({ route }) {
  const navigation = useNavigation();
  const painting = findPainting(
    route.params.[[id]],
  );

  function openSimilar() {
    navigation.[[go]]('Painting', {
      paintingId: [[next]],
    });
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>{painting.name}</Text>
      <Text style={styles.text}>Room {painting.room}</Text>
      <Pressable style={styles.button} onPress={openSimilar}>
        <Text style={styles.buttonText}>Similar painting</Text>
      </Pressable>
    </View>
  );
}`,
      gaps: {
        id: { answer: 'paintingId', hint: 'What did the gallery call the param? Read the text above the code.', say: (v) => (v === 'id' ? 'Close. The gallery sends it with a longer name.' : undefined) },
        go: {
          answer: 'push',
          hint: 'We are already on a `Painting` screen, and we want one more on top.',
          say: (v) => (v === 'navigate' ? '`navigate` stays on this screen and only swaps the painting. Then Back skips the one you came from.' : undefined),
        },
        next: {
          answer: 'painting.similarId',
          hint: 'Pass only the id of the other painting. Each painting knows it.',
          say: (v) => (v === 'painting' ? 'That is the whole object of **this** painting. Pass the id of the similar one.' : v === 'painting.id' ? 'That opens the same painting again.' : v === 'similarId' ? 'Nothing here is called `similarId`. It lives inside `painting`.' : undefined),
        },
      },
      wrong: { id: 'paintingId', go: 'navigate', next: 'painting.similarId' },
      run: {
        env: 'rn',
        support: MUSEUM,
        preview: `
const Museum = createStaticNavigation({ screens: { Gallery: GalleryScreen, Painting: PaintingScreen } });
function Preview() { return <Museum />; }`,
        checks: [
          {
            name: 'The painting shows up',
            run: async (t) => {
              await t.render('Preview');
              await t.click('Blue river');
              const text = await t.text('#front');
              t.expect(text.includes('Blue river') && text.includes('Room 4'), `We opened Blue river. The screen says “${text}”.`);
            },
          },
          {
            name: 'The button opens the similar painting',
            run: async (t) => {
              await t.render('Preview');
              await t.click('Blue river');
              await t.click('css:#front [tabindex]');
              const text = await t.text('#front');
              t.expect(text.includes('Winter boats'), `The painting similar to Blue river is Winter boats. The screen says “${text}”.`);
            },
          },
          {
            name: 'Back returns to the first painting',
            run: async (t) => {
              await t.render('Preview');
              await t.click('Blue river');
              await t.click('css:#front [tabindex]');
              await t.click('Back');
              const text = await t.text('#front');
              t.expect(text.includes('Blue river') && text.includes('Room 4'), 'We went from Blue river to a similar painting and pressed Back. We should be on Blue river, but we are in the gallery. The new painting must go on top.');
            },
          },
        ],
      },
      passed: 'Yes. `push` adds a screen, and only a small id travels with it.',
      simulated: 'The navigator in the preview is a tiny stand-in. It follows the same rules as React Navigation 7, without the slide animation and gestures.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write the home screen of a dog walking app. It shows `Walks today: 2`. The number comes from `api.countWalks()`, which gives a promise. Load it **each time the screen gets focus**. A button **Add a walk** opens the screen `AddWalk` with one param: `dogId`, the id of `dog`. (`api`, `dog` and `styles` are given to you. Keep the name `HomeScreen`.)',
      file: 'HomeScreen.jsx',
      starter: `import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

export default function HomeScreen() {
  const [walks, setWalks] = useState(0);

  // 1. load the number each time this screen gets focus

  function addWalk() {
    // 2. open AddWalk, and tell it which dog
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Walks today: {walks}</Text>
      <Pressable style={styles.button} onPress={addWalk}>
        <Text style={styles.buttonText}>Add a walk</Text>
      </Pressable>
    </View>
  );
}
`,
      answer: `import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

export default function HomeScreen() {
  const navigation = useNavigation();
  const [walks, setWalks] = useState(0);

  useFocusEffect(
    useCallback(() => {
      api.countWalks().then(setWalks);
    }, []),
  );

  function addWalk() {
    navigation.navigate('AddWalk', { dogId: dog.id });
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Walks today: {walks}</Text>
      <Pressable style={styles.button} onPress={addWalk}>
        <Text style={styles.buttonText}>Add a walk</Text>
      </Pressable>
    </View>
  );
}
`,
      alts: [
        `import * as React from 'react';
import { Button, Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
const HomeScreen = ({ navigation }) => {
  const [count, setCount] = React.useState(null);
  const inFront = useIsFocused();
  React.useEffect(() => {
    if (!inFront) return undefined;
    let active = true;
    (async () => {
      const next = await api.countWalks();
      if (active) setCount(next);
    })();
    return () => { active = false; };
  }, [inFront]);
  const { id: dogId } = dog;
  return (
    <View>
      <Text>{\`Walks today: \${count ?? 0}\`}</Text>
      <Button title="Add a walk" onPress={() => navigation.navigate({ name: 'AddWalk', params: { dogId } })} />
    </View>
  );
};
export default HomeScreen;`,
        `import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
export default function HomeScreen({ navigation }) {
  const [walks, setWalks] = useState(0);
  useEffect(() => navigation.addListener('focus', async () => setWalks(await api.countWalks())), [navigation]);
  return (
    <View>
      <Text>Walks today: {walks}</Text>
      <Pressable onPress={() => navigation.navigate('AddWalk', { dogId: dog.id })}><Text>Add a walk</Text></Pressable>
    </View>
  );
}`,
      ],
      wrong: [
        `import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
export default function HomeScreen() {
  const navigation = useNavigation();
  const [walks, setWalks] = useState(0);
  useEffect(() => {
    api.countWalks().then(setWalks);
  }, []);
  return (
    <View>
      <Text>Walks today: {walks}</Text>
      <Pressable onPress={() => navigation.navigate('AddWalk', { dogId: dog.id })}><Text>Add a walk</Text></Pressable>
    </View>
  );
}`,
        `import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
export default function HomeScreen() {
  const navigation = useNavigation();
  const [walks, setWalks] = useState(0);
  useFocusEffect(useCallback(() => { api.countWalks().then(setWalks); }, []));
  return (
    <View>
      <Text>Walks today: {walks}</Text>
      <Pressable onPress={() => navigation.navigate('AddWalk', { dog })}><Text>Add a walk</Text></Pressable>
    </View>
  );
}`,
      ],
      hints: [
        'Get the navigation object first: `const navigation = useNavigation();`',
        'Loading: `useFocusEffect(useCallback(() => { api.countWalks().then(setWalks); }, []));`',
        'Opening: `navigation.navigate("AddWalk", { dogId: dog.id });`',
      ],
      run: {
        env: 'rn',
        support: WALKS,
        preview: `
const Walks = createStaticNavigation({ screens: { Home: HomeScreen, AddWalk: AddWalkScreen } });
function Preview() { return <Walks />; }`,
        checks: [
          {
            name: 'It shows the number at the start',
            run: async (t) => {
              await t.render('Preview');
              const text = await t.text('#front');
              t.expect(text.includes('Walks today: 2'), `The server says 2 walks. The screen says “${text}”. Load the number when the screen gets focus.`);
              const calls = Number(await t.eval('api.calls'));
              t.expect(calls <= 2, `The screen asked the server ${calls} times at the start. Once is enough. Wrap the function in \`useCallback\` with an empty list.`);
            },
          },
          {
            name: 'The button opens AddWalk with the dog’s id',
            run: async (t) => {
              await t.render('Preview');
              await t.click('Add a walk');
              const top = (await t.eval('nav.routes[nav.routes.length - 1]')) as { name: string; params?: Record<string, unknown> };
              t.expect(top.name === 'AddWalk', 'We tapped **Add a walk**, but the `AddWalk` screen didn’t open.');
              t.expect(top.params?.dogId === 'd7', `\`AddWalk\` needs a param called \`dogId\` with the value d7. It got ${JSON.stringify(top.params ?? {})}.`);
              t.expect(Object.values(top.params ?? {}).every((v) => typeof v !== 'object'), 'Pass only the id. A whole object is a copy that gets old.');
            },
          },
          {
            name: 'After saving a walk, going back shows 3',
            run: async (t) => {
              await t.render('Preview');
              await t.click('Add a walk');
              await t.click('Save walk');
              await t.click('Back');
              const text = await t.text('#front');
              t.expect(text.includes('Walks today: 3'), `We saved a walk and went back. The server says 3, but the screen says “${text}”. It was alive the whole time, so an effect that runs once doesn’t run again.`);
            },
          },
        ],
      },
      passed: 'It works. Try it in the preview: add a walk, save it, go back. The number is always right.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Open trips without a second request', body: 'The list already has the trip, so we now **pass it along**. The trip screen opens faster and the code is shorter.' },
      file: 'Trips.jsx',
      lang: 'jsx',
      diff: `
  function TripRow({ trip }) {
    const navigation = useNavigation();

    function open() {
-     navigation.navigate('Trip', { tripId: trip.id });
+     navigation.navigate('Trip', { trip });
    }

    return <Row title={trip.name} onPress={open} />;
  }

  function TripScreen({ route }) {
-   const trip = useTrip(route.params.tripId);
+   const { trip } = route.params;

    return <TripDetails trip={trip} />;
  }`,
      bug: {
        line: ["navigate('Trip', { trip })", 'const { trip } = route.params'],
        why: 'The params now hold a **copy** of the trip, made at the moment of the tap. Nobody updates that copy.',
        miss: 'That line didn’t change. Look at what travels from the list to the trip screen now.',
        missAt: {
          'useTrip(route.params.tripId)': 'This is the old line, and it was good: the screen looks up the newest trip by its id.',
          'onPress={open}': 'The row still opens the right screen. What does `open` hand over?',
        },
      },
      questions: [
        {
          ask: 'Someone opens a trip, taps **Edit** on top of it, changes the date and goes back. What do they see?',
          right: 1,
          options: [
            ['The new date', 'The new date is saved on the server. This screen shows its own copy, and that one is old.'],
            ['The old date, so they think it wasn’t saved', 'The copy in the params never changes. They may type the date again, or call support.'],
            ['An empty screen', 'The params are still there, so there is a trip to show. It is just an old one.'],
          ],
        },
        {
          ask: 'The PR wants a fast first look. What is the best fix?',
          right: 2,
          options: [
            ['Pass both the trip and a `date` param', 'That makes two copies that can get old.'],
            ['Load the trip again in `useEffect` with `[]`', 'The trip screen stays alive under the edit screen, so that effect doesn’t run again.'],
            ['Pass the id, and let `useTrip` show the saved trip while it gets the new one', 'The screen can use what the app already knows, and still ends up with the newest trip. Links from outside work too, because they only have an id.'],
          ],
        },
      ],
      takeaway: 'read what goes into the params and ask: **“is this an id, or a copy that can get old?”**',
    },
  ],
  recap: {
    points: [
      'A new screen goes on top. The ones below stay **alive**, with their state, timers and sounds.',
      '`useEffect` with `[]` runs once per screen. `useFocusEffect` runs each time the screen comes to the front, and cleans up when it leaves.',
      'Already on a screen with that name? `navigate` stays and swaps the params. `push` adds one more.',
      'Pass ids, not objects. The screen looks up the newest data itself.',
    ],
    explain: {
      ask: 'A tester says: “I add an item, go back, and the list is still old. If I restart the app, it is there.” What do you say?',
      answer:
        'The list screen was never closed. When we open another screen, the list waits behind it, and when we go back it is the same screen with the same state. We load the data in an effect that runs once, when the screen is created, so nothing loads on the way back. I would load it when the screen gets focus, with useFocusEffect, or let a shared cache tell the list that the data changed.',
    },
    sources: [
      { title: 'React Navigation: Navigation lifecycle', url: 'https://reactnavigation.org/docs/navigation-lifecycle/' },
      { title: 'React Navigation: useFocusEffect', url: 'https://reactnavigation.org/docs/use-focus-effect/' },
      { title: 'React Navigation: Moving between screens', url: 'https://reactnavigation.org/docs/navigating/' },
      { title: 'React Navigation: Passing parameters', url: 'https://reactnavigation.org/docs/params/' },
    ],
    versions: 'This is React Navigation 7. In version 6, `navigate` went back to a screen with the same name if it was already in the stack. Version 7 has `popTo` for that. Old answers on the web still describe version 6.',
  },
};
