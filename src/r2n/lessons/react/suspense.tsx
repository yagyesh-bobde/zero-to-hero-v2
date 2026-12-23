import { Suspense, use, useState } from 'react';
import { Badge, Btn, Item, Phone, Row, Side, Sides, Skeleton, useTimeouts } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- one page, with the fallback in two places ---------- */
const LOAD_MS = 1800;
const loadReviews = (text: string) => new Promise<string>((resolve) => window.setTimeout(() => resolve(text), LOAD_MS));

function Reviews({ promise }: { promise: Promise<string> }) {
  return <Item title="Reviews" sub={use(promise)} />;
}
const Top = () => (
  <>
    <Item title="Night Trains" sub="A podcast about sleep" />
    <Item title="Episode 4" sub="Playing" tone="good" right={<Badge tone="good">Live</Badge>} />
  </>
);

function Watch({ done }: WatchProps) {
  const [visit, setVisit] = useState(0);
  const [reviews, setReviews] = useState<Promise<string> | null>(null);
  const [busy, setBusy] = useState(false);
  const { after } = useTimeouts();
  const load = () => {
    setBusy(true);
    setVisit(visit + 1);
    setReviews(loadReviews(visit === 0 ? '“I slept so well”' : '“Best episode so far”'));
    after(LOAD_MS + 100, () => {
      setBusy(false);
      if (visit >= 1) done();
    });
  };
  const closed = <p className="grid flex-1 place-items-center text-center text-soft">Not open yet</p>;
  return (
    <div className="grid gap-5">
      <Row className="justify-center">
        <Btn variant="primary" onClick={load} disabled={busy} className="min-w-52">
          {busy ? 'The reviews are loading' : visit === 0 ? 'Open the podcast' : 'Get newer reviews'}
        </Btn>
      </Row>
      <Sides>
        <Side label="One fallback around everything" tone="bad">
          <Phone title="Podcast" label="One fallback around everything" height={275}>
            {reviews ? (
              <Suspense fallback={<Skeleton rows={3} />}>
                <Top />
                <Reviews promise={reviews} />
              </Suspense>
            ) : (
              closed
            )}
          </Phone>
        </Side>
        <Side label="A fallback around the reviews" tone="good">
          <Phone title="Podcast" label="A fallback around the reviews" height={275}>
            {reviews ? (
              <>
                <Top />
                <Suspense fallback={<Skeleton rows={1} />}>
                  <Reviews promise={reviews} />
                </Suspense>
              </>
            ) : (
              closed
            )}
          </Phone>
        </Side>
      </Sides>
    </div>
  );
}

export const lesson: Lesson = {
  id: 'suspense',
  goal: 'show a calm loading state in the right place, and know what does and doesn’t switch it on.',
  words: [
    ['Promise', 'A note that says “the answer comes later”. Loading something gives you one.'],
    ['Suspense', 'A component that shows something else while a part inside it isn’t ready.'],
    ['Fallback', 'What people see while they wait, like grey bars or “Loading…”.'],
    ['Suspend', 'A component stops in the middle of its draw, because it needs something that isn’t here yet.'],
    ['use', 'Reads a promise while drawing. No answer yet? Then the component suspends.'],
    ['lazy', 'Loads the code of a component only when it is needed for the first time.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'What disappears while you wait?',
      intro: 'Only the reviews are slow. The rest is ready. Tap **Open the podcast** and compare the two phones. When it is loaded, tap **Get newer reviews**, and keep an eye on the podcast that is playing.',
      View: Watch,
      takeaway: 'When one part isn’t ready, React hides **everything** inside the nearest `<Suspense>` and shows the fallback. So put it close to the slow part. Then the things people already see stay where they are.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A page with a menu and a podcast from the internet. `use` reads a **promise**: a note that says “the answer comes later”. We keep each promise in a cache, so we ask only once.',
      file: 'Page.jsx',
      lang: 'jsx',
      code: `
const cache = new Map();
function getShow(id) {
  if (!cache.has(id)) cache.set(id, fetchShow(id));
  return cache.get(id);
}

function Show({ id }) {
  const show = use(getShow(id));
  return <h2>{show.title}</h2>;
}

export default function Page({ id }) {
  return (
    <>
      <Menu />
      <Suspense fallback={<p>Loading…</p>}>
        <Show id={id} />
      </Suspense>
    </>
  );
}`,
      controls: { event: choice('What happens', ['First visit', 'Second visit', 'The download fails']) },
      frames: ({ event }) => {
        const start = { at: '<Menu />', say: 'React draws `Page`. The menu needs nothing from the internet, so it is ready.', vars: { screen: 'nothing yet', cache: event === 'Second visit' ? 'has the show' : 'empty' } };
        if (event === 'Second visit') {
          return [
            start,
            { at: 'return cache.get(id)', say: '`Show` asks for the podcast. It was loaded before, so the cache gives back **the same promise** as last time.', vars: { screen: 'nothing yet', cache: 'has the show' } },
            { at: 'const show = use(', say: 'React already knows the answer of this promise. So `use` gives it right away. Nothing suspends.', vars: { screen: 'nothing yet', cache: 'has the show' } },
            { at: '<h2>', say: 'The podcast is on the screen at once. No “Loading…”, not even for a moment.', vars: { screen: 'Night Trains', cache: 'has the show' } },
          ];
        }
        const wait = [
          start,
          { at: 'cache.set(id', say: '`Show` asks for the podcast. It isn’t in the cache. So we start the download and keep its promise.', vars: { screen: 'nothing yet', cache: 'has a waiting promise' } },
          { at: 'const show = use(', say: '`use` looks at the promise: no answer yet. So `Show` stops right here. We say it **suspends**.', vars: { screen: 'nothing yet', cache: 'has a waiting promise' } },
          { at: '<Suspense fallback', say: 'React goes up to the nearest `<Suspense>` and shows its fallback. The menu is outside of it, so the menu stays.', vars: { screen: 'Loading', cache: 'has a waiting promise' } },
        ];
        if (event === 'First visit') {
          return [
            ...wait,
            { at: 'return cache.get(id)', say: 'The answer arrives. React runs `Show` again, **from the top**. The cache gives back the same promise. That is why we need it.', vars: { screen: 'Loading', cache: 'has the show' } },
            { at: 'const show = use(', say: 'This time `use` has an answer. It gives us the podcast, and the code goes on.', vars: { screen: 'Loading', cache: 'has the show' } },
            { at: '<h2>', say: 'React swaps the fallback for the real thing.', vars: { screen: 'Night Trains', cache: 'has the show' } },
          ];
        }
        return [
          ...wait,
          { at: 'const show = use(', say: 'The download fails. React runs `Show` again, and now `use` **throws** the error.', vars: { screen: 'Loading', cache: 'has a failed promise' } },
          { at: 'export default function Page', say: '`<Suspense>` is only for waiting, not for errors. React looks for an **error boundary** above. This page has none, so the whole app goes blank. That is the next lesson.', vars: { screen: 'blank', cache: 'has a failed promise' } },
        ];
      },
      View: ({ frame }) => {
        const screen = frame.vars?.screen;
        return (
          <Phone label="What people see" height={190}>
            {screen !== 'blank' && screen !== 'nothing yet' && (
              <>
                <div className="flex justify-between border-b pb-2 text-sm font-medium">
                  <span>Home</span>
                  <span>Search</span>
                  <span>Me</span>
                </div>
                {screen === 'Loading' ? <p className="p-2 text-soft">Loading…</p> : <p className="p-2 text-lg font-semibold">{screen}</p>}
              </>
            )}
          </Phone>
        );
      },
      more: {
        title: 'Who makes the cache in a real app?',
        body: 'Most of the time, not you. A data library or a framework that works with Suspense keeps the promises for you. This small cache never forgets anything: old data stays, and a failed download stays failed. It is good for learning how it works. In a real app, prefer the library.',
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'The seats take 2 seconds to load. What do people see during that time?',
          lang: 'jsx',
          code: `
function Seats() {
  const [seats, setSeats] = useState([]);
  useEffect(() => {
    fetchSeats().then(setSeats);
  }, []);
  return <p>{seats.length} free seats</p>;
}

<Suspense fallback={<p>Loading…</p>}>
  <Seats />
</Suspense>`,
          right: 1,
          options: [
            ['“Loading…”', 'Suspense can’t see a fetch inside an effect. The component drew fine, so nothing suspended.'],
            ['“0 free seats”', '`Seats` draws at once, with an empty list. It never suspends, so the fallback never shows. People may think it is sold out.'],
            ['An empty screen', '`Seats` always gives back text, also with an empty list.'],
          ],
        },
        {
          ask: '`Map` suspends. What is on the screen?',
          lang: 'jsx',
          code: `
<Suspense fallback={<p>Loading page</p>}>
  <Title />
  <Suspense fallback={<p>Loading map</p>}>
    <Map />
    <Legend />
  </Suspense>
</Suspense>`,
          right: 2,
          options: [
            ['Only “Loading page”', 'React looks up from `Map` and stops at the **nearest** `<Suspense>`. The outer one isn’t needed.'],
            ['The title, “Loading map” and the legend', 'The legend sits in the same `<Suspense>` as the map. They hide together and show up together.'],
            ['The title and “Loading map”', 'The nearest `<Suspense>` hides everything inside it: the map and the legend. The title is outside of it.'],
          ],
        },
        {
          ask: 'When does the phone load the code of `Camera`?',
          lang: 'jsx',
          code: `
const Camera = lazy(() => import('./Camera'));

function Chat() {
  const [open, setOpen] = useState(false);
  return (
    <Suspense fallback={<p>Opening…</p>}>
      <button onClick={() => setOpen(true)}>Photo</button>
      {open && <Camera />}
    </Suspense>
  );
}`,
          right: 0,
          options: [
            ['After someone taps **Photo**', '`lazy` waits until `<Camera />` is drawn for the first time. People who never take a photo never load it.'],
            ['When the file with `Chat` loads', 'A normal `import` at the top would do that. `lazy` only keeps the recipe for later.'],
            ['On every tap on **Photo**', 'It is loaded once. After that, React keeps it.'],
          ],
        },
        {
          ask: 'In that last example, what happens to the **Photo** button while the camera code loads?',
          right: 2,
          options: [
            ['It stays and can be tapped again', 'It would, if it were outside. But the button sits **inside** the `<Suspense>`.'],
            ['It turns grey', 'Nothing disables it. React hides the whole inside of the `<Suspense>`.'],
            ['It disappears, and people see “Opening…”', 'The button is inside, so it hides too. Better: put the `<Suspense>` only around `<Camera />`.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A hiking app has a big map. Most people never open it, so its code should load only when they do. `loadMap` is given to you. In a real app you would write `() => import(\'./RouteMap\')` there.',
      file: 'Hike.jsx',
      lang: 'jsx',
      code: `
import { lazy, Suspense, useState } from 'react';

const RouteMap = [[make]](loadMap);

export default function Hike() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <h2>Lake walk</h2>
      <button onClick={() => setOpen(true)}>Show map</button>
      {open && (
        <Suspense [[prop]]={<p>Loading map…</p>}>
          <RouteMap />
        </Suspense>
      )}
    </>
  );
}`,
      gaps: {
        make: {
          answer: 'lazy',
          hint: 'Which helper turns “load it later” into a component? Look at the import line.',
          say: (v) => (v === 'use' ? '`use` reads a promise inside a component. Here we are outside, and we want a component.' : v === 'Suspense' ? '`Suspense` shows the waiting state. Something else has to load the code.' : undefined),
        },
        prop: {
          answer: 'fallback',
          hint: 'What do we call the thing people see while they wait?',
          say: (v) => (/loading|loader|placeholder/i.test(v) ? 'Good idea for a name, but React only knows one: it starts with “fall”.' : undefined),
        },
      },
      wrong: { make: 'lazy', prop: 'loading' },
      run: {
        env: 'web',
        support: `
const server = { asked: 0, auto: false, send: () => {} };
function loadMap() {
  server.asked += 1;
  return new Promise((resolve) => {
    server.send = () => resolve({ default: () => <div className="card">The map: 5 km around the lake</div> });
    if (server.auto) setTimeout(server.send, 1500);
  });
}`,
        preview: `
function Preview() {
  server.auto = true;
  const [asked, setAsked] = React.useState(0);
  React.useEffect(() => {
    const id = setInterval(() => setAsked(server.asked), 200);
    return () => clearInterval(id);
  }, []);
  return <div><Hike /><p className="soft">Map code asked for: {asked === 0 ? 'not yet' : asked + ' time'}</p></div>;
}`,
        checks: [
          {
            name: 'No map code is loaded at the start',
            run: async (t) => {
              await t.render();
              const asked = await t.eval('server.asked');
              t.expect(asked === 0, 'The map code was loaded before anyone asked for the map.');
              t.expect((await t.text()).includes('Lake walk'), 'The title “Lake walk” should be on the screen.');
            },
          },
          {
            name: 'People see “Loading map…” while they wait',
            run: async (t) => {
              await t.render();
              await t.click('Show map');
              t.expect((await t.eval('server.asked')) === 1, 'Someone tapped **Show map**, but the map code was not loaded.');
              t.expect((await t.text()).includes('Loading map…'), `While the map loads, the screen says “${await t.text()}”. “Loading map…” is missing.`);
            },
          },
          {
            name: 'Then the map shows up',
            run: async (t) => {
              await t.render();
              await t.click('Show map');
              await t.eval('server.send()');
              const text = await t.text();
              t.expect(text.includes('5 km around the lake') && !text.includes('Loading'), `The map code arrived, but the screen says “${text}”.`);
            },
          },
        ],
      },
      passed: 'That’s it. The app starts lighter, and the title and button stay on the screen while the map comes in.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write a `Weather` screen that gets a `city`. The title `Weather` is always on the screen. While we wait, show `Loading…`. Then show `Oslo: 4 degrees`. `api.get(city)` is given to you. It gives back a promise with `{ degrees: 4 }`, and each call asks the server again. So keep the promises: ask only **once** for each city.',
      file: 'Weather.jsx',
      starter: `import { Suspense, use } from 'react';

// 1. keep one promise for each city


// 2. read the promise and show the degrees
function Degrees({ city }) {

}

// 3. the title, and a loading state for the slow part only
export default function Weather({ city }) {
  return <h2>Weather</h2>;
}
`,
      answer: `import { Suspense, use } from 'react';

const cache = new Map();
function getWeather(city) {
  if (!cache.has(city)) cache.set(city, api.get(city));
  return cache.get(city);
}

function Degrees({ city }) {
  const weather = use(getWeather(city));
  return <p>{city}: {weather.degrees} degrees</p>;
}

export default function Weather({ city }) {
  return (
    <>
      <h2>Weather</h2>
      <Suspense fallback={<p>Loading…</p>}>
        <Degrees city={city} />
      </Suspense>
    </>
  );
}
`,
      alts: [
        `import * as React from 'react';
const kept = {};
const load = (city) => (kept[city] ??= api.get(city));
const Answer = ({ promise, name }) => {
  const { degrees } = React.use(promise);
  return <span>{\`\${name}: \${degrees} degrees\`}</span>;
};
const Weather = ({ city }) => (
  <main>
    <h1>Weather</h1>
    <React.Suspense fallback="Loading...">
      <Answer promise={load(city)} name={city} />
    </React.Suspense>
  </main>
);
export default Weather;`,
      ],
      wrong: [
        `import { Suspense, use } from 'react';
function Degrees({ city }) {
  const weather = use(api.get(city));
  return <p>{city}: {weather.degrees} degrees</p>;
}
export default function Weather({ city }) {
  return <><h2>Weather</h2><Suspense fallback={<p>Loading…</p>}><Degrees city={city} /></Suspense></>;
}`,
        `import { Suspense, use } from 'react';
const cache = new Map();
function getWeather(city) {
  if (!cache.has(city)) cache.set(city, api.get(city));
  return cache.get(city);
}
function Degrees({ city }) {
  const weather = use(getWeather(city));
  return <p>{city}: {weather.degrees} degrees</p>;
}
export default function Weather({ city }) {
  return <Suspense fallback={<p>Loading…</p>}><h2>Weather</h2><Degrees city={city} /></Suspense>;
}`,
        `import { Suspense, useEffect, useState } from 'react';
function Degrees({ city }) {
  const [weather, setWeather] = useState(null);
  useEffect(() => { api.get(city).then(setWeather); }, [city]);
  return weather ? <p>{city}: {weather.degrees} degrees</p> : null;
}
export default function Weather({ city }) {
  return <><h2>Weather</h2><Suspense fallback={<p>Loading…</p>}><Degrees city={city} /></Suspense></>;
}`,
      ],
      hints: [
        'Make the cache **outside** the components: `const cache = new Map();`. Things made inside a component are made again on each draw.',
        'Write a helper: if the city isn’t in the cache, put `api.get(city)` in. Then give back `cache.get(city)`.',
        'In `Degrees`: `const weather = use(getWeather(city));` and then show `{city}: {weather.degrees} degrees`.',
        'In `Weather`, put `<Suspense fallback={<p>Loading…</p>}>` around `<Degrees city={city} />` only. The title stays outside.',
      ],
      run: {
        env: 'web',
        support: `
const api = {
  calls: [],
  auto: false,
  get(city) {
    return new Promise((resolve) => {
      api.calls.push({ city, resolve });
      if (api.auto) setTimeout(() => resolve({ degrees: { Oslo: 4, Lima: 19, Cairo: 24 }[city] }), 1200);
    });
  },
};`,
        preview: `
function Preview() {
  api.auto = true;
  const [city, setCity] = React.useState('Oslo');
  const [asked, setAsked] = React.useState(0);
  React.useEffect(() => {
    const id = setInterval(() => setAsked(api.calls.length), 200);
    return () => clearInterval(id);
  }, []);
  return (
    <div>
      <div style={{ minHeight: 70 }}><Weather city={city} /></div>
      {['Oslo', 'Lima', 'Cairo'].map((name) => <button key={name} disabled={name === city} onClick={() => setCity(name)}>{name}</button>)}
      <p className={asked > 3 ? 'bad' : 'soft'}>Asked the server {asked} {asked === 1 ? 'time' : 'times'}</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'While waiting, you see the title and “Loading…”',
            run: async (t) => {
              await t.render('default', { city: 'Oslo' });
              const text = await t.text();
              t.expect(text.includes('Loading'), `While we wait, the screen says “${text}”. “Loading…” is missing. It shows only if a component inside \`<Suspense>\` reads the promise with \`use\`.`);
              t.expect(text.includes('Weather'), 'The title is gone while we wait. Put it outside the `<Suspense>`.');
            },
          },
          {
            name: 'Then you see the degrees',
            run: async (t) => {
              await t.render('default', { city: 'Oslo' });
              t.expect(Number(await t.eval('api.calls.length')) > 0, 'Nobody asked the server. Call `api.get(city)`.');
              await t.eval('api.calls[0].resolve({ degrees: 4 })');
              const text = await t.text();
              t.expect(!text.includes('Loading'), 'The answer arrived, but the screen still says “Loading…”. Is a new promise made on each draw? Then the waiting never ends.');
              t.expect(text.includes('Oslo: 4 degrees'), `The screen says “${text}”. It should show “Oslo: 4 degrees”.`);
            },
          },
          {
            name: 'The server is asked once for each city',
            run: async (t) => {
              await t.render('default', { city: 'Oslo' });
              t.expect(Number(await t.eval('api.calls.length')) > 0, 'Nobody asked the server. Call `api.get(city)`.');
              await t.eval('api.calls[0].resolve({ degrees: 4 })');
              await t.render('default', { city: 'Lima' });
              const cities = String(await t.eval("api.calls.map((c) => c.city).join(', ')"));
              t.expect(cities === 'Oslo, Lima', `We looked at Oslo and then at Lima. The server was asked for: ${cities}.`);
              await t.eval('api.calls[1].resolve({ degrees: 19 })');
              await t.render('default', { city: 'Oslo' });
              const count = await t.eval('api.calls.length');
              t.expect(count === 2, `Going back to Oslo asked the server again (${count} calls). Keep the promise for each city.`);
              t.expect((await t.text()).includes('Oslo: 4 degrees'), `Back at Oslo, the screen says “${await t.text()}”. It should show “Oslo: 4 degrees” right away.`);
            },
          },
        ],
      },
      passed: 'All checks pass. One promise for each city, read with `use`, and a loading state that covers only the slow part.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Load trips with Suspense', body: 'No more effect and no more `if (!trips)`. `TripList` now reads the trips with `use`, and `<Suspense>` shows the grey bars. **Less code**, same result.' },
      file: 'Trips.jsx',
      lang: 'jsx',
      diff: `
  async function fetchTrips(userId) {
    const response = await fetch('/api/trips/' + userId);
    return response.json();
  }

  function TripList({ userId }) {
-   const [trips, setTrips] = useState(null);
-   useEffect(() => {
-     fetchTrips(userId).then(setTrips);
-   }, [userId]);
-   if (!trips) return <GreyBars />;
+   const trips = use(fetchTrips(userId));
    return trips.map((t) => <Trip key={t.id} trip={t} />);
  }

  export default function Trips({ userId }) {
    return (
      <>
        <h1>Your trips</h1>
-       <TripList userId={userId} />
+       <Suspense fallback={<GreyBars />}>
+         <TripList userId={userId} />
+       </Suspense>
      </>
    );
  }`,
      bug: {
        line: 'use(fetchTrips(userId))',
        why: 'Each draw calls `fetchTrips` again, and that makes a **new** promise. The answer arrives, React draws again, gets another new promise, and waits again.',
        miss: 'That line is fine. Follow one download: the answer arrives, and React runs `TripList` again from the top. What happens then?',
        missAt: {
          '<Suspense fallback': 'This is in a good place: the title stays, only the list waits. The problem is what happens inside.',
          'async function fetchTrips': 'This function didn’t change. An async function gives back a new promise on every call. So: who calls it, and how often?',
          'trips.map(': 'By the time this line runs, `trips` is a real list. But does the code ever get here?',
        },
      },
      questions: [
        {
          ask: 'What does someone with this version see?',
          right: 2,
          options: [
            ['Grey bars, and then the trips', 'That is the plan. But the answer belongs to an old promise. The new draw is already waiting for the next one.'],
            ['An error message', 'No error on the screen. React prints a warning about an uncached promise, but only developers see that.'],
            ['Grey bars that never go away, while the app asks the server again and again', 'Each answer starts a new draw, and each new draw starts a new download.'],
          ],
        },
        {
          ask: 'What is the right fix?',
          right: 1,
          options: [
            ['Wrap it: `use(useMemo(() => fetchTrips(userId), [userId]))`', 'It suspends during its first draw, and then React throws away what `useMemo` kept. The next try makes a new promise again.'],
            ['Keep the promise outside `TripList`, in a cache or a data library', 'Then every draw gets the same promise. When the answer is there, `use` can read it.'],
            ['Put a second `<Suspense>` around the first', 'More waiting rooms don’t help. The promise is still a new one each time.'],
          ],
        },
      ],
      takeaway: 'when you see `use(...)`, look at what is inside the brackets. If it is a call that **starts** a download, ask where the promise is kept.',
    },
  ],
  recap: {
    points: [
      '`<Suspense>` shows its fallback while something inside it isn’t ready.',
      'It hides everything inside it. Put it close to the slow part, not around the whole screen.',
      'Reading a promise with `use`, and `lazy` components, switch it on. A fetch in an effect or a tap handler does **not**.',
      'The promise must be the same one on each draw. Keep it in a cache, or let a library do that.',
      'Suspense is for waiting. For errors you need an error boundary.',
    ],
    explain: {
      ask: 'A teammate says: “I put `<Suspense>` around my list, but the loading bars never show up.” What do you say?',
      answer:
        'Suspense only notices when a component stops in the middle of its draw. My guess is that the list loads its data in an effect. Then it draws right away with no data, and Suspense thinks everything is fine. Either keep your own loading state, or use a data library that works with Suspense, so the component reads the data with `use` while it draws.',
    },
    sources: [
      { title: 'React docs: Suspense', url: 'https://react.dev/reference/react/Suspense' },
      { title: 'React docs: use', url: 'https://react.dev/reference/react/use' },
      { title: 'React docs: lazy', url: 'https://react.dev/reference/react/lazy' },
    ],
    versions: '`use` came with React 19. `lazy` and `<Suspense>` are older. This lesson covers Suspense in the app itself, not on a server.',
  },
};
