import { useRef, useState } from 'react';
import { Badge, Btn, Choice, Item, Note, Phone, Rich, Skeleton, useTimeouts } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- watch ---------- */

const SERVERS = ['Works', 'Has an error', 'Never answers'] as const;
type Server = (typeof SERVERS)[number];
type Screen = 'idle' | 'loading' | 'buses' | 'empty' | 'error' | 'slow';

function BusScreen({ label, screen, onRetry }: { label: string; screen: Screen; onRetry?: () => void }) {
  return (
    <Phone title="Buses" label={label} height={222} className="rounded-[28px] p-1.5">
      {screen === 'idle' && <p className="pt-3 text-center text-[13px] text-soft">Press the button below.</p>}
      {screen === 'loading' && <Skeleton rows={2} />}
      {screen === 'buses' && (
        <>
          <Item title="Bus 12" sub="in 4 min" />
          <Item title="Bus 7" sub="in 9 min" />
        </>
      )}
      {screen === 'empty' && <p className="pt-3 text-center font-medium">No more buses today</p>}
      {(screen === 'error' || screen === 'slow') && (
        <div className="grid gap-2 pt-1 text-center">
          <p className="font-medium">{screen === 'slow' ? 'This takes too long' : 'We can’t load the buses'}</p>
          <Btn size="sm" onClick={onRetry}>
            Try again
          </Btn>
        </div>
      )}
    </Phone>
  );
}

function Watch({ done }: WatchProps) {
  const [server, setServer] = useState<Server>('Works');
  const [careless, setCareless] = useState<Screen>('idle');
  const [careful, setCareful] = useState<Screen>('idle');
  const [story, setStory] = useState<string | null>(null);
  const seen = useRef(new Set<Server>());
  const { after, clear } = useTimeouts();

  const load = (from: Server) => {
    clear();
    setStory(null);
    setCareless('loading');
    setCareful('loading');
    const finish = (left: Screen, right: Screen, text: string) => {
      setCareless(left);
      setCareful(right);
      setStory(text);
      seen.current.add(from);
      if (seen.current.has('Has an error') && seen.current.has('Never answers')) done();
    };
    if (from === 'Works') after(700, () => finish('buses', 'buses', 'Both apps look the same. On your own desk, you can’t tell them apart.'));
    if (from === 'Has an error') after(700, () => finish('empty', 'error', 'The server had a problem. The left app says there are no buses. That is not true, and someone walks home.'));
    if (from === 'Never answers') after(1400, () => finish('loading', 'slow', 'The left app will load forever. The right app stopped waiting and lets you try again.'));
  };
  const pick = (next: Server) => {
    setServer(next);
    load(next);
  };
  return (
    <div className="mx-auto grid w-full max-w-[560px] gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="grid justify-items-center gap-2">
          <Badge tone="bad">Careless app</Badge>
          <BusScreen label="Careless app" screen={careless} />
        </div>
        <div className="grid justify-items-center gap-2">
          <Badge tone="good">Careful app</Badge>
          <BusScreen label="Careful app" screen={careful} onRetry={() => load(server)} />
        </div>
      </div>
      <Btn variant="primary" size="lg" onClick={() => load(server)}>
        Load the buses
      </Btn>
      <Choice label="The server…" options={SERVERS} value={server} onChange={pick} />
      <div className="min-h-[92px]">{story && <Note live>
          <Rich>{story}</Rich>
        </Note>}</div>
    </div>
  );
}

/* ---------- a server the exercises can control ---------- */

const SERVER = `
const net = { calls: [], plan: [] };
function makeSignal() {
  const list = [];
  return {
    aborted: false,
    addEventListener: (_, fn) => list.push(fn),
    removeEventListener: () => undefined,
    fire() { if (this.aborted) return; this.aborted = true; list.forEach((fn) => fn()); },
  };
}
class AbortController {
  constructor() { this.signal = makeSignal(); }
  abort() { this.signal.fire(); }
}
const AbortSignal = {
  timeout(ms) {
    if (!(ms >= 0)) throw new Error('AbortSignal.timeout needs a number of milliseconds.');
    const signal = makeSignal();
    setTimeout(() => signal.fire(), ms);
    return signal;
  },
};
// Answers with the next step of net.plan. A number is a status, an array is data, 'hang' never answers, 'offline' fails.
function fetch(url, options = {}) {
  const step = net.plan.length > 1 ? net.plan.shift() : net.plan[0] ?? 'hang';
  net.calls.push({ url, method: options.method ?? 'GET', signal: Boolean(options.signal) });
  return new Promise((resolve, reject) => {
    const stop = () => reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
    if (options.signal?.aborted) return stop();
    options.signal?.addEventListener('abort', stop);
    if (step === 'hang') return;
    setTimeout(() => {
      if (step === 'offline') return reject(new TypeError('Network request failed'));
      const status = typeof step === 'number' ? step : 200;
      resolve({
        ok: status >= 200 && status < 300,
        status,
        json: async () => {
          if (status === 200 && typeof step !== 'number') return step;
          return { message: 'Something broke on the server' };
        },
      });
    }, 300);
  });
}
`;

export const lesson: Lesson = {
  id: 'networking',
  goal: 'write a network call that tells the truth when the server fails, hangs or has nothing to show.',
  words: [
    ['Status code', 'A number in every answer. 200 to 299 means fine. 400 to 499 means your question was wrong. 500 and up means the server broke.'],
    ['Timeout', 'The longest time you are willing to wait.'],
    ['Abort', 'To stop a call that is still running.'],
    ['Signal', 'A small object you give to `fetch`. When it says “stop”, the call ends with an error.'],
    ['Safe to repeat', 'Doing it twice has the same result as doing it once. Reading is. Paying is not.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The app that says “no buses”',
      intro: 'Two apps ask the same server for buses. Press **Load the buses**. Then change what the server does: both apps load again. Try **both** kinds of trouble.',
      View: Watch,
      takeaway: 'When a server fails, `fetch` doesn’t shout. It hands you the error as a normal answer. When a server is silent, `fetch` may wait for a very long time. Your code has to notice both.',
      simulated: 'This is a model with a sped-up clock. The careful app waits about one second here. A real app would wait about ten.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'One helper that every screen can use. It gives back data, or it **throws an error with a clear reason**. Change what the server does.',
      file: 'getJson.js',
      lang: 'js',
      code: `
export async function getJson(url) {
  const signal = AbortSignal.timeout(10000);
  let response;

  try {
    response = await fetch(url, { signal });
  } catch {
    const slow = signal.aborted;
    throw new Error(slow ? 'Took too long' : 'No connection');
  }

  if (!response.ok) {
    throw new Error('Server said ' + response.status);
  }
  return response.json();
}`,
      controls: { server: choice('What the server does', ['200', '500', 'No answer', 'Offline']) },
      frames: ({ server }) => {
        const start = [
          { at: 'AbortSignal.timeout(10000)', say: 'We start a clock of 10 seconds. The `signal` says “stop” when the time is up.', vars: { 'signal.aborted': 'false' } },
          { at: 'await fetch(url, { signal })', say: 'We send the question and wait. `fetch` also listens to the signal.', vars: { 'signal.aborted': 'false', response: 'waiting' } },
        ];
        if (server === '200' || server === '500') {
          const good = server === '200';
          return [
            ...start,
            good
              ? { at: 'if (!response.ok)', say: 'An answer came back. Its status is 200, so `response.ok` is `true`. We skip the error.', vars: { 'response.status': '200', 'response.ok': 'true' } }
              : { at: 'if (!response.ok)', say: 'An answer came back, so `fetch` is happy and `catch` does **not** run. But the status is 500: the server broke. `response.ok` is `false`.', vars: { 'response.status': '500', 'response.ok': 'false' } },
            good
              ? { at: 'return response.json()', say: 'We turn the text of the answer into data and give it back.', vars: { result: 'the buses' } }
              : { at: "'Server said '", say: 'We throw the error ourselves. Now the screen knows, and it can show “Try again”.', vars: { error: 'Server said 500' } },
          ];
        }
        const slow = server === 'No answer';
        return [
          ...start,
          slow
            ? { at: '} catch {', say: 'Ten seconds pass. The signal says “stop”, `fetch` gives up and throws. So we land in `catch`.', vars: { 'signal.aborted': 'true' } }
            : { at: '} catch {', say: 'The phone can’t reach the server at all. **This** is when `fetch` throws by itself.', vars: { 'signal.aborted': 'false' } },
          { at: 'const slow = signal.aborted', say: 'Was it our clock? We ask the signal. In React Native, `fetch` calls every stop an `AbortError`, so the error’s name doesn’t tell you if it was a timeout.', vars: { slow: String(slow) } },
          { at: "'Took too long'", say: slow ? 'We throw our own error with words a person can understand.' : 'It wasn’t the clock, so there was no connection.', vars: { error: slow ? 'Took too long' : 'No connection' } },
        ];
      },
      more: {
        title: 'Trying again, and older versions',
        body: 'A second try often helps on a phone. But only repeat calls that are **safe to repeat**, like reading a list. `AbortSignal.timeout` works in React Native since version 0.87. In older apps you build it with an `AbortController` and `setTimeout`.',
        code: `// Fine: reading twice changes nothing.
async function getJsonTwice(url) {
  try {
    return await getJson(url);
  } catch {
    return getJson(url);
  }
}

// Before React Native 0.87:
const controller = new AbortController();
const timer = setTimeout(() => controller.abort(), 10000);
const response = await fetch(url, { signal: controller.signal });
clearTimeout(timer);`,
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'The server answers with status 500. What does this code do?',
          code: `
try {
  const response = await fetch('/menu');
  console.log('A');
} catch {
  console.log('B');
}`,
          lang: 'js',
          right: 0,
          options: [
            ['Prints A', 'An answer is an answer, even a bad one. `fetch` only throws when there is no answer at all.'],
            ['Prints B', 'Many people think so. But `catch` only runs when no answer came: no internet, or a stopped call.'],
            ['Prints A, then B', 'Nothing inside `try` throws, so `catch` is skipped.'],
          ],
        },
        {
          ask: 'An app calls `fetch(url)` without any signal. The server accepts the call but never answers. What does an Android user see?',
          right: 2,
          options: [
            ['An error after 30 seconds', 'React Native sets no time limit of its own on Android. Nobody told this call to stop.'],
            ['An empty list', 'The code after `await` hasn’t run yet, so nothing was drawn.'],
            ['A spinner that can turn for a very long time', 'There is no answer and no error, so the code keeps waiting. Set your own limit.'],
          ],
        },
        {
          ask: 'A payment (`POST /pay`) times out after 10 seconds. The app sends it again by itself. What can go wrong?',
          right: 1,
          options: [
            ['Nothing, the first one was stopped', 'You stopped **waiting**. The server may have received the first payment and finished it.'],
            ['The person pays twice', 'A timeout doesn’t mean “it didn’t happen”. It means “I don’t know”. Never repeat a payment blindly.'],
            ['The second one is refused by the phone', 'The phone doesn’t know that they are the same. It sends both.'],
          ],
        },
        {
          ask: 'The code says `setBuses(data.buses ?? [])` and shows “No buses today” for an empty list. The server answers 500 with `{ "message": "..." }`. What does the screen say?',
          right: 1,
          options: [
            ['Something went wrong', 'Nobody checked the status, so nobody knows that something went wrong.'],
            ['No buses today', 'There is no `buses` in the answer, so it becomes an empty list. The app tells a lie, quietly.'],
            ['The old list', '`setBuses` did run, and it put an empty list in its place.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A swimming pool app. The screen has four faces: **loading**, **error**, **empty** and **ready**. Fill the gaps so each one shows at the right time. Wait at most **8 seconds**.',
      file: 'Lanes.jsx',
      lang: 'jsx',
      code: `
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

export default function Lanes() {
  const [state, setState] = useState({ name: 'loading' });

  useEffect(() => {
    async function load() {
      try {
        const signal = AbortSignal.timeout([[ms]]);
        const response = await fetch('/lanes', { signal });
        if ([[bad]]) throw new Error('Server said ' + response.status);
        setState({ name: 'ready', lanes: await response.json() });
      } catch {
        setState({ name: [[face]] });
      }
    }
    load();
  }, []);

  if (state.name === 'loading') return <Text>Loading…</Text>;
  if (state.name === 'error') return <Text>We can’t load the lanes</Text>;
  if ([[none]]) return <Text>All lanes are full</Text>;
  return state.lanes.map((lane) => <Text key={lane}>Lane {lane} is free</Text>);
}`,
      gaps: {
        ms: {
          answer: '8000',
          alts: ['8 * 1000', '8_000'],
          hint: 'The time is in milliseconds. One second is 1000.',
          say: (v) => (v === '8' ? 'That is 8 **milli**seconds. No server is that fast.' : undefined),
        },
        bad: {
          answer: '!response.ok',
          alts: ['response.ok === false', 'response.status >= 300'],
          hint: 'When was the answer **not** ok? Look at `response`.',
          say: (v) => (v === 'response.ok' ? 'That throws when everything is fine. We want the opposite.' : v === '!response' ? 'There is always a `response` here, even for a 500. Ask if it is ok.' : undefined),
        },
        face: {
          answer: "'error'",
          alts: ['"error"'],
          hint: 'Which of the four faces? It is a text, so it needs quotes.',
          say: (v) => (v === 'error' ? 'Right word. It is a text, so put quotes around it.' : undefined),
        },
        none: {
          answer: 'state.lanes.length === 0',
          alts: ['!state.lanes.length'],
          hint: 'The list came back fine, but there is nothing in it. How long is it?',
          say: (v) => (v === '!state.lanes' ? 'An empty list is still a list, so `!` says false. Look at its length.' : undefined),
        },
      },
      wrong: { ms: '8000', bad: '!response', face: "'error'", none: 'state.lanes.length === 0' },
      run: {
        env: 'rn',
        support: SERVER,
        preview: `
import * as RN from 'react-native';
const PLANS = [['Two free lanes', [2, 5]], ['No free lanes', []], ['Server error', 500], ['No answer', 'hang']];
function Preview() {
  const [pick, setPick] = React.useState(0);
  net.plan = [PLANS[pick][1]];
  return (
    <RN.View style={{ flex: 1, backgroundColor: '#f4f4f5', paddingTop: 56, paddingHorizontal: 14, paddingBottom: 20 }}>
      <RN.Text style={{ fontSize: 22, fontWeight: '700', marginBottom: 10 }}>Pool</RN.Text>
      <RN.View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 14, gap: 6, minHeight: 74, justifyContent: 'center' }}>
        {typeof Lanes === 'function' ? <Lanes key={pick} /> : null}
      </RN.View>
      <RN.View style={{ flex: 1 }} />
      <RN.Text style={{ color: '#71717a', marginBottom: 8 }}>What the server does</RN.Text>
      <RN.View style={{ gap: 6 }}>
        {PLANS.map(([name], i) => (
          <RN.Pressable key={name} accessibilityRole="button" onPress={() => setPick(i)} style={{ borderRadius: 10, padding: 10, alignItems: 'center', backgroundColor: i === pick ? '#18181b' : '#e4e4e7' }}>
            <RN.Text style={{ fontWeight: '600', color: i === pick ? '#fff' : '#18181b' }}>{name}</RN.Text>
          </RN.Pressable>
        ))}
      </RN.View>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'Free lanes show up',
            run: async (t) => {
              await t.eval('(net.plan = [[2, 5]])');
              await t.render();
              await t.advance(400);
              const text = await t.text();
              t.expect(text.includes('Lane 2 is free') && text.includes('Lane 5 is free'), `Lanes 2 and 5 are free. The screen says “${text}”.`);
            },
          },
          {
            name: 'An empty list says that all lanes are full',
            run: async (t) => {
              await t.eval('(net.plan = [[]])');
              await t.render();
              await t.advance(400);
              const text = await t.text();
              t.expect(text === 'All lanes are full', `The server sent an empty list. The screen says “${text || 'nothing at all'}”.`);
            },
          },
          {
            name: 'A server error is an error, not an empty pool',
            run: async (t) => {
              await t.eval('(net.plan = [500])');
              await t.render();
              await t.advance(400);
              const text = await t.text();
              t.expect(text === 'We can’t load the lanes', `The server answered 500. The screen says “${text || 'nothing at all'}”. Check the status before you use the answer.`);
            },
          },
          {
            name: 'It stops waiting after 8 seconds',
            run: async (t) => {
              await t.eval("(net.plan = ['hang'])");
              await t.render();
              await t.advance(7000);
              t.expect((await t.text()) === 'Loading…', 'After 7 seconds the app already gave up. It should wait 8 seconds.');
              await t.advance(2000);
              t.expect((await t.text()) === 'We can’t load the lanes', 'The server never answered. After 9 seconds the screen still says “Loading…”.');
            },
          },
        ],
      },
      passed: 'Four situations, four honest screens. Tap the buttons in the preview to see each one.',
      simulated: 'The server and the clock in the checks are stand-ins, so you can make it fail when you like. Your code really runs.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write `send(url, method)`. It calls `fetch(url, { method, signal })` and waits at most **5 seconds** per try. If the answer is ok, give back its JSON. If it isn’t ok, throw an error that has the status in its message. If a **`GET`** goes wrong in any way, try **one more time**. If that fails too, throw the error. Never send anything else twice.',
      file: 'send.js',
      starter: `async function once(url, method) {
  // 1. call fetch with a time limit of 5 seconds
  // 2. not ok? throw an error with the status
  // 3. give back the JSON
}

export default async function send(url, method) {
  // 4. try once. If a GET fails, try one more time
  return once(url, method);
}
`,
      answer: `async function once(url, method) {
  const signal = AbortSignal.timeout(5000);
  const response = await fetch(url, { method, signal });
  if (!response.ok) {
    throw new Error('Server said ' + response.status);
  }
  return response.json();
}

export default async function send(url, method) {
  try {
    return await once(url, method);
  } catch (error) {
    if (method !== 'GET') throw error;
    return once(url, method);
  }
}
`,
      alts: [
        `export default async function send(url, method) {
  let left = method === 'GET' ? 2 : 1;
  while (true) {
    left -= 1;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(url, { method, signal: controller.signal });
      if (res.status < 200 || res.status > 299) throw new Error(\`HTTP \${res.status}\`);
      return await res.json();
    } catch (problem) {
      if (left === 0) throw problem;
    } finally {
      clearTimeout(timer);
    }
  }
}`,
      ],
      wrong: [
        `export default async function send(url, method) {
  const signal = AbortSignal.timeout(5000);
  try {
    const response = await fetch(url, { method, signal });
    return response.json();
  } catch (error) {
    if (method !== 'GET') throw error;
    const again = await fetch(url, { method, signal: AbortSignal.timeout(5000) });
    return again.json();
  }
}`,
        `async function once(url, method) {
  const response = await fetch(url, { method, signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('Server said ' + response.status);
  return response.json();
}
export default async function send(url, method) {
  try {
    return await once(url, method);
  } catch {
    return once(url, method);
  }
}`,
        `async function once(url, method) {
  const response = await fetch(url, { method });
  if (!response.ok) throw new Error('Server said ' + response.status);
  return response.json();
}
export default async function send(url, method) {
  try {
    return await once(url, method);
  } catch (error) {
    if (method !== 'GET') throw error;
    return once(url, method);
  }
}`,
        // Never stops trying.
        `async function once(url, method) {
  const response = await fetch(url, { method, signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('Server said ' + response.status);
  return response.json();
}
export default async function send(url, method) {
  while (true) {
    try {
      return await once(url, method);
    } catch (error) {
      if (method !== 'GET') throw error;
    }
  }
}`,
        // Hides the second error.
        `async function once(url, method) {
  const response = await fetch(url, { method, signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('Server said ' + response.status);
  return response.json();
}
export default async function send(url, method) {
  try {
    return await once(url, method);
  } catch (error) {
    if (method !== 'GET') throw error;
    return once(url, method).catch(() => null);
  }
}`,
      ],
      hints: [
        'The time limit: `const signal = AbortSignal.timeout(5000);` Then `await fetch(url, { method, signal })`.',
        'Check the answer: `if (!response.ok) throw new Error("Server said " + response.status);`',
        'In `send`, put `return await once(url, method);` inside `try`. The word `await` matters: without it, `catch` never sees the error.',
        'In `catch`: `if (method !== "GET") throw error;` and then `return once(url, method);`',
      ],
      run: {
        env: 'web',
        support: SERVER,
        preview: `
const probe = { state: 'waiting' };
function start(url, method) {
  probe.state = 'waiting';
  Promise.resolve().then(() => send(url, method)).then(
    (value) => { probe.state = 'done'; probe.value = value; },
    (error) => { probe.state = 'failed'; probe.error = String(error && error.message); },
  );
  return true;
}
const CASES = [
  ['Read the list, all is well', 'GET', [['Milk', 'Eggs']]],
  ['Read the list, first try fails', 'GET', [500, ['Milk', 'Eggs']]],
  ['Place an order, server error', 'POST', [500]],
];
function Preview() {
  const [text, setText] = React.useState('Press a button.');
  const run = async ([, method, plan]) => {
    net.plan = [...plan];
    net.calls = [];
    setText('Waiting…');
    let end;
    try { end = 'Got ' + JSON.stringify(await send('/shop', method)); } catch (error) { end = 'Error: ' + error.message; }
    setText(end + '. Calls sent: ' + net.calls.length + '.');
  };
  return (
    <div>
      {CASES.map((one) => <button key={one[0]} onClick={() => run(one)}>{one[0]}</button>)}
      <p>{text}</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'A good answer gives the data',
            run: async (t) => {
              await t.eval("(net.plan = [['Milk']], start('/shop', 'GET'))");
              await t.advance(400);
              const probe = (await t.eval('probe')) as { state: string; value?: unknown; error?: string };
              t.expect(probe.state !== 'failed', `The server answered fine, but \`send\` threw “${probe.error}”.`);
              t.expect(probe.state === 'done' && JSON.stringify(probe.value) === '["Milk"]', `The server sent ["Milk"]. \`send\` gave back ${JSON.stringify(probe.value) ?? 'nothing'}.`);
              t.expect(await t.eval('net.calls[0].method === "GET" && net.calls[0].url === "/shop"'), 'Pass both `url` and `method` on to `fetch`.');
            },
          },
          {
            name: 'A failed GET gets a second try',
            run: async (t) => {
              await t.eval("(net.plan = [500, ['Milk']], start('/shop', 'GET'))");
              await t.advance(1000);
              const calls = Number(await t.eval('net.calls.length'));
              const probe = (await t.eval('probe')) as { state: string; value?: unknown };
              t.expect(calls === 2, `The first answer was a 500. \`send\` made ${calls} ${calls === 1 ? 'call' : 'calls'}. It should make 2. Did you check \`response.ok\`?`);
              t.expect(probe.state === 'done' && JSON.stringify(probe.value) === '["Milk"]', 'The second try worked, but its data didn’t come back. Did you `return` it?');
            },
          },
          {
            name: 'Two failed tries are enough',
            run: async (t) => {
              await t.eval("(net.plan = [500], start('/shop', 'GET'))");
              await t.advance(3000);
              const calls = Number(await t.eval('net.calls.length'));
              const probe = (await t.eval('probe')) as { state: string; error?: string };
              t.expect(calls === 2, `The server answered 500 every time. \`send\` made ${calls} ${calls === 1 ? 'call' : 'calls'}. It should make 2, and then stop.`);
              t.expect(probe.state === 'failed' && probe.error?.includes('500'), 'Both tries failed, but `send` didn’t throw an error with the status. The screen can’t show that something went wrong.');
            },
          },
          {
            name: 'A failed POST is never sent twice',
            run: async (t) => {
              await t.eval("(net.plan = [500], start('/order', 'POST'))");
              await t.advance(2000);
              const calls = Number(await t.eval('net.calls.length'));
              const probe = (await t.eval('probe')) as { state: string; error?: string };
              t.expect(calls > 0, 'The order was never sent. Call `fetch` first.');
              t.expect(calls === 1, `The order was sent ${calls} times. The person may pay for ${calls} orders. Send it once.`);
              t.expect(probe.state === 'failed', 'The order failed, but `send` didn’t throw. The app would say “Thank you!”.');
              t.expect(probe.error?.includes('500'), `The error says “${probe.error}”. Put the status in the message, so we know what happened.`);
            },
          },
          {
            name: 'It stops waiting after 5 seconds',
            run: async (t) => {
              await t.eval("(net.plan = ['hang'], start('/order', 'POST'))");
              await t.advance(4000);
              t.expect(Number(await t.eval('net.calls.length')) > 0, 'Nothing was sent yet. Call `fetch` first.');
              t.expect((await t.eval('probe.state')) === 'waiting', 'The app gave up before 5 seconds.');
              await t.advance(1500);
              t.expect((await t.eval('probe.state')) === 'failed', 'The server never answered, and after 5.5 seconds `send` is still waiting. Give `fetch` a signal with a time limit.');
            },
          },
          {
            name: 'The second try gets its own 5 seconds',
            run: async (t) => {
              await t.eval("(net.plan = ['hang', ['Milk']], start('/shop', 'GET'))");
              await t.advance(6000);
              t.expect(Number(await t.eval('net.calls.length')) > 0, 'Nothing was sent yet. Call `fetch` first.');
              t.expect((await t.eval('probe.state')) === 'done', 'The first try hung and was stopped. The second one should start with a **new** time limit, or it is stopped right away.');
            },
          },
        ],
      },
      passed: 'It checks the status, it has a time limit, and it only repeats what is safe to repeat.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Fix failed ticket orders on bad networks', body: 'People on trains saw “Order failed”. We now **try up to 3 times** before we show an error. In my tests the errors are gone.' },
      file: 'buyTicket.js',
      lang: 'js',
      diff: `
  export async function buyTicket(showId) {
+   for (let attempt = 1; attempt <= 3; attempt++) {
+     try {
        const response = await fetch('/api/tickets', {
          method: 'POST',
          body: JSON.stringify({ showId }),
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw new Error('Status ' + response.status);
        return await response.json();
+     } catch (error) {
+       if (attempt === 3) throw error;
+     }
+   }
  }`,
      bug: {
        line: 'for (let attempt',
        why: 'This loop sends the same **order** up to three times. When the time is up, the server may already have sold the ticket. The app only missed the answer.',
        miss: 'That line is fine. Think about what is being repeated here. Is it safe to do twice?',
        missAt: {
          'AbortSignal.timeout(10000)': 'A time limit is good. But remember what a timeout means: “I don’t know if it worked”.',
          'if (!response.ok)': 'Checking the status is right. Look at what happens after the error.',
          'if (attempt === 3)': 'The last error is passed on, and that is right. The trouble starts earlier: what is done again?',
        },
      },
      questions: [
        {
          ask: 'A person buys one ticket. The train enters a tunnel right after the server got the order. What happens?',
          right: 2,
          options: [
            ['They see an error and have no ticket', 'That was the old problem. Now the app sends the order again without asking.'],
            ['They get one ticket, a bit later', 'Only if the server knows that both orders are the same one. Nothing in this code tells it.'],
            ['They may pay for two or three tickets', 'Each try is a new order for the server. The person finds out on their bank account.'],
          ],
        },
        {
          ask: 'What is the best fix?',
          right: 0,
          options: [
            ['Make one id per order, send it with every try, and let the server ignore an id it has seen', 'Then a repeat is safe. Many payment services call this an **idempotency key**. The server has to support it.'],
            ['Wait longer between the tries', 'The orders come later, but there are still three of them.'],
            ['Try only two times', 'Two tickets instead of three. That is still one too many.'],
          ],
        },
      ],
      takeaway: 'when a PR adds a retry, ask first: **“what if the first one did arrive?”**',
    },
  ],
  recap: {
    points: [
      '`fetch` throws only when **no answer** came. A 404 or a 500 is an answer, so check `response.ok`.',
      'Always set a time limit. React Native sets none for you on Android.',
      'A timeout means “I don’t know”. The server may have done the work.',
      'Repeat only what is safe to repeat: reading, yes. Buying, only with an id the server knows.',
      'A screen has four faces: loading, error, empty and ready. Never show an error as “nothing here”.',
    ],
    explain: {
      ask: 'A tester says: “The server was down for an hour, but our app showed no errors. It said my list was empty.” What happened?',
      answer:
        'The server did answer, with an error like 500. For fetch that is a normal answer, so it doesn’t throw and our catch never runs. We didn’t check response.ok, so we tried to read a list from an error message. There was no list in it, and our code turned that into an empty one. We should check the status first, and show “We can’t load this, try again” instead of “Nothing here”.',
    },
    sources: [
      { title: 'React Native docs: Networking', url: 'https://reactnative.dev/docs/network' },
      { title: 'MDN: Using the Fetch API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch' },
      { title: 'MDN: AbortSignal.timeout()', url: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static' },
      { title: 'MDN: Idempotent', url: 'https://developer.mozilla.org/en-US/docs/Glossary/Idempotent' },
    ],
    versions: 'Checked in the source code of React Native 0.89. `AbortSignal.timeout` was added in 0.87. In a browser a timeout error is called `TimeoutError`. In React Native, `fetch` calls it `AbortError`, so look at `signal.aborted` or `signal.reason`.',
  },
};
