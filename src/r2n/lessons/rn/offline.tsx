import { useState } from 'react';
import { Badge, Btn, Item, Note, Panel, Phone, Rich } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- watch ---------- */

const STORY = [
  {
    button: 'Add milk',
    say: 'You are in a shop with no signal. The list still opens, because a copy is saved on the phone.',
  },
  {
    button: 'Walk to the exit',
    say: 'Milk is on your list right away. The app wrote it down as **not sent yet**.',
  },
  {
    button: 'Send it again',
    say: 'A bit of signal! The app sent the milk, and the server saved it. Then the signal dropped, and the **answer got lost**. The app doesn’t know that it worked.',
  },
  {
    button: 'Start over',
    say: 'The app did the right thing: it sent the milk again. The left server thinks it is new. The right server knows this id already, so it only says “got it”.',
  },
] as const;

function Watch({ done }: WatchProps) {
  const [step, setStep] = useState(0);
  const now = STORY[step];
  const next = () => {
    const to = (step + 1) % STORY.length;
    setStep(to);
    if (to === STORY.length - 1) done();
  };
  return (
    <div className="mx-auto grid w-full max-w-[560px] gap-4">
      <div className="mx-auto w-full max-w-[250px]">
        <Phone title="Shopping list" label="Your phone" height={200}>
          <Item title="Bread" right={<Badge tone="good">sent</Badge>} />
          {step > 0 && <Item title="Milk" right={step === 3 ? <Badge tone="good">sent</Badge> : <Badge tone="warn">not sent yet</Badge>} />}
        </Phone>
      </div>
      <Btn variant="primary" size="lg" onClick={next}>
        {now.button}
      </Btn>
      <div className="grid grid-cols-2 gap-3">
        <Panel title="Server without ids">
          <div className="grid min-h-[156px] content-start gap-2">
            <Item title="Bread" />
            {step > 1 && <Item title="Milk" />}
            {step > 2 && <Item title="Milk" sub="again" tone="bad" />}
          </div>
        </Panel>
        <Panel title="Server with ids">
          <div className="grid min-h-[156px] content-start gap-2">
            <Item title="Bread" sub="id a1" />
            {step > 1 && <Item title="Milk" sub={step > 2 ? 'id b2, seen before' : 'id b2'} tone={step > 2 ? 'good' : undefined} />}
          </div>
        </Panel>
      </div>
      <div className="min-h-[116px]">
        <Note live>
          <Rich>{now.say}</Rich>
        </Note>
      </div>
    </div>
  );
}

/* ---------- stand-ins ---------- */

const PLANTS = `
import * as RN from 'react-native';
const server = { up: true, plants: ['Basil', 'Cactus', 'Fern'], calls: 0 };
// Answers after half a second, or fails when there is no signal.
function fetchPlants() {
  server.calls += 1;
  return new Promise((resolve, reject) =>
    setTimeout(() => (server.up ? resolve([...server.plants]) : reject(new TypeError('Network request failed'))), 500),
  );
}
`;

const POST = `
const server = { signal: 'good', plan: [], got: [], list: [] };
let lastId = 0;
function newId() { lastId += 1; return 'id-' + lastId; }
// 'good' saves and answers. 'gone' never arrives. 'lost' saves, but the answer gets lost.
function post(change) {
  const signal = server.plan.shift() ?? server.signal;
  const copy = { ...change };
  return new Promise((resolve, reject) => setTimeout(() => {
    if (signal !== 'gone') {
      server.got.push(copy);
      if (!server.list.some((one) => one.id === copy.id)) server.list.push(copy);
    }
    if (signal === 'good') resolve({ ok: true });
    else reject(new TypeError('Network request failed'));
  }, 100));
}
`;

export const lesson: Lesson = {
  id: 'offline',
  goal: 'build a screen that opens without internet, and save changes that are never lost and never doubled.',
  words: [
    ['Cache', 'A saved copy on the phone. It may be old, but it is there right away.'],
    ['Queue', 'A waiting line. The first one in is the first one out.'],
    ['Change id', 'A unique name for one change. The app makes it **once** and keeps it for every try.'],
    ['Conflict', 'Two people changed the same thing, and both can’t win.'],
    ['NetInfo', 'A library that tells you if the phone is connected to a network. Take it as a hint, not a promise.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Milk, and milk again',
      intro: 'You share a shopping list with your family. Press the big button and follow **one change** on its way to the server.',
      View: Watch,
      takeaway: 'An app without signal can’t know if a change arrived. So it must send again, and a repeat must be **safe**. An id on every change makes it safe.',
      simulated: 'This is a model. No real server is called.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'All changes go through one waiting line, called `queue`. It is saved on the phone, so it is still there after a restart. Change what the signal does.',
      file: 'queue.js',
      lang: 'js',
      code: `
const queue = loadQueue();
let busy = false;

export function add(text) {
  queue.push({ id: newId(), text });
  saveQueue(queue);
  flush();
}

export async function flush() {
  if (busy) return;
  busy = true;
  try {
    while (queue.length > 0) {
      await post(queue[0]);
      queue.shift();
      saveQueue(queue);
    }
  } catch {
    // No answer. Keep the rest for later.
  } finally {
    busy = false;
  }
}`,
      controls: { signal: choice('The signal is…', ['Good', 'Gone', 'Lost after sending']) },
      frames: ({ signal }) => {
        const start = [
          { at: 'queue.push(', say: 'You add milk. It gets its id **now**, and goes to the end of the line.', vars: { queue: 'milk (b2)', server: 'empty' } },
          { at: 'saveQueue(queue);', say: 'We save the line on the phone. If the app is closed now, the milk isn’t lost.', vars: { queue: 'milk (b2)', server: 'empty' } },
          { at: 'if (busy) return;', say: 'Only one `flush` may run at a time. Two at once could each remove something, and one change would be gone without being sent.', vars: { queue: 'milk (b2)', busy: 'false' } },
          { at: 'await post(queue[0])', say: 'We send the **first** one in the line, and wait for the answer. It stays in the line while we wait.', vars: { queue: 'milk (b2)', busy: 'true' } },
        ];
        if (signal === 'Good')
          return [
            ...start,
            { at: 'queue.shift();', say: 'The server said yes. Only **now** we take it out of the line.', vars: { queue: 'empty', server: 'milk (b2)' } },
            { at: '} finally {', say: 'The line is empty, so we are done. The next change can start a new `flush`.', vars: { queue: 'empty', busy: 'false', server: 'milk (b2)' } },
          ];
        const lost = signal === 'Lost after sending';
        return [
          ...start,
          {
            at: '} catch {',
            say: lost
              ? 'No answer came, so `post` throws. The server **did** save the milk, but we can’t know that.'
              : 'There is no signal, so `post` throws. We stop here. The changes behind it wait too, so the order stays right.',
            vars: { queue: 'milk (b2)', server: lost ? 'milk (b2)' : 'empty' },
          },
          {
            at: '} finally {',
            say: lost
              ? 'The milk is still in the line with the **same id**. Next time we send b2 again, and the server sees that it has b2 already.'
              : 'The milk is still in the line. We call `flush` again later, for example when the signal is back.',
            vars: { queue: 'milk (b2)', busy: 'false', server: lost ? 'milk (b2)' : 'empty' },
          },
        ];
      },
      more: {
        title: 'When should the app try again?',
        body: 'Try at every moment when it may work: at the start, when the network changes, and when the person comes back to the app. An extra try does no harm. `newId()` is any function that makes a random id, for example from a UUID library. `loadQueue` and `saveQueue` read and write your storage.',
        code: `flush(); // when the app starts

NetInfo.addEventListener((net) => {
  if (net.isConnected) flush();
});

AppState.addEventListener('change', (state) => {
  if (state === 'active') flush();
});`,
      },
      simulated: 'The lines are shown in the order they would run. In the next steps your own code really runs.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'You are on hotel wifi. A login page blocks everything until you type your room number. What does `isConnected` from NetInfo say?',
          right: 1,
          options: [
            ['`false`, because nothing loads', '`isConnected` is about the network next to you. The phone is on the wifi, so it says yes.'],
            ['`true`, but your calls still fail', 'You are connected to the wifi, not to your server. Only a real answer from your server proves that it works.'],
            ['It throws an error', 'NetInfo only reports what it knows. It doesn’t throw here.'],
          ],
        },
        {
          ask: 'The app removes a change from the queue **before** it sends it. In the middle of sending, the app is closed. What happens to the change?',
          right: 2,
          options: [
            ['It is sent at the next start', 'It isn’t in the queue any more, so nobody will send it.'],
            ['The phone finishes sending it', 'You can’t count on that. When the app is closed, its work stops.'],
            ['It may be lost', 'Not in the line, and maybe not on the server. Remove it **after** the answer.'],
          ],
        },
        {
          ask: 'The first change in the queue is broken. The server answers “400, I can’t accept this” every single time. What happens with the code from the last step, if `post` throws for a 400?',
          right: 0,
          options: [
            ['Everything behind it waits forever', 'The line is stuck. A “no” from the server is not a lost signal. Take that change out, and tell the person.'],
            ['It is skipped, and the rest is sent', 'The code stops at the first error. That is right for a lost signal, but wrong for a clear “no”.'],
            ['The server accepts it in the end', 'The same change gets the same answer. Trying again doesn’t help.'],
          ],
        },
        {
          ask: 'Mia and Leo both edit the same note without internet. Later both phones send the **whole note**. The server keeps whatever comes last. What is the result?',
          right: 1,
          options: [
            ['Both edits are in the note', 'Each phone sent a full note without the other one’s words. The server doesn’t mix them.'],
            ['One edit is gone, and nobody is told', 'This is called **last write wins**. It is fine for a setting. For a shared note, send small changes, or let the server check a version number.'],
            ['The server refuses both', 'It would have to compare versions first. This one just saves.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A list of plants to water. Show the **saved** list first. Then ask the server, and show and save the **fresh** one. If that fails, say that the list may be old.',
      file: 'Plants.jsx',
      lang: 'jsx',
      code: `
import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Plants() {
  const [plants, setPlants] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    async function load() {
      const saved = await AsyncStorage.getItem('plants');
      if (saved) setPlants([[first]]);
      try {
        const fresh = await fetchPlants();
        setPlants([[then]]);
        await AsyncStorage.setItem('plants', [[store]]);
      } catch {
        setFailed(true);
      }
    }
    load();
  }, []);

  if (!plants) return <Text>{failed ? 'No internet, no saved list' : 'Loading…'}</Text>;
  return (
    <>
      {[[note]] && <Text>This list may be old</Text>}
      {plants.map((name) => <Text key={name}>{name}</Text>)}
    </>
  );
}`,
      gaps: {
        first: {
          answer: 'JSON.parse(saved)',
          hint: '`saved` is text. The screen needs a list. Which function turns text into a list?',
          say: (v) => (v === 'saved' ? '`saved` is still text. Turn it into a list first.' : undefined),
        },
        then: {
          answer: 'fresh',
          alts: ['[...fresh]'],
          hint: 'The server just answered. Which name holds its answer?',
          say: (v) => (v === 'saved' || v === 'JSON.parse(saved)' ? 'That is the old copy again. The server gave us something newer.' : undefined),
        },
        store: {
          answer: 'JSON.stringify(fresh)',
          hint: 'Save the new list for the next start. Storage only takes text.',
          say: (v) => (v === 'fresh' ? 'Storage only takes text, and `fresh` is a list.' : v === 'saved' ? 'That saves the old copy again.' : undefined),
        },
        note: {
          answer: 'failed',
          alts: ['failed === true'],
          hint: 'When may the list be old? One of the two states knows it.',
          say: (v) => (v === '!failed' ? 'The other way around. This would warn when all is well.' : undefined),
        },
      },
      wrong: { first: 'JSON.parse(saved)', then: 'JSON.parse(saved)', store: 'JSON.stringify(fresh)', note: 'failed' },
      run: {
        env: 'rn',
        support: PLANTS,
        preview: `
import * as RN from 'react-native';
import Store from '@react-native-async-storage/async-storage';
function Big({ label, onPress }) {
  return (
    <RN.Pressable accessibilityRole="button" onPress={onPress} style={{ backgroundColor: '#18181b', borderRadius: 12, padding: 12, alignItems: 'center' }}>
      <RN.Text style={{ color: '#fff', fontWeight: '600' }}>{label}</RN.Text>
    </RN.Pressable>
  );
}
function Preview() {
  const [run, setRun] = React.useState(0);
  const [up, setUp] = React.useState(true);
  const restart = (next) => { server.up = next; setUp(next); setRun(run + 1); };
  return (
    <RN.View style={{ flex: 1, backgroundColor: '#f4f4f5', paddingTop: 56, paddingHorizontal: 14, paddingBottom: 24 }}>
      <RN.Text style={{ fontSize: 22, fontWeight: '700', marginBottom: 10 }}>To water today</RN.Text>
      <RN.View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 14, gap: 8, minHeight: 122 }}>
        {typeof Plants === 'function' ? <Plants key={run} /> : null}
      </RN.View>
      <RN.View style={{ flex: 1 }} />
      <RN.Text style={{ color: '#71717a', marginBottom: 8 }}>{up ? 'The phone is online' : 'The phone is offline'}</RN.Text>
      <RN.View style={{ gap: 8 }}>
        <Big label="Restart with internet" onPress={() => restart(true)} />
        <Big label="Restart without internet" onPress={() => restart(false)} />
      </RN.View>
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'The first start shows the list from the server',
            run: async (t) => {
              await t.render();
              await t.advance(700);
              const text = await t.text();
              t.expect(['Basil', 'Cactus', 'Fern'].every((one) => text.includes(one)), `The server sent Basil, Cactus and Fern. The screen says “${text || 'nothing at all'}”.`);
              t.expect(!text.includes('may be old'), 'The list just came from the server, but the screen warns that it may be old.');
            },
          },
          {
            name: 'The list is saved for the next start',
            run: async (t) => {
              await t.render();
              await t.advance(700);
              const saved = await t.eval("phone.storage.get('plants')");
              t.expect(saved === '["Basil","Cactus","Fern"]', saved ? `The phone saved ${JSON.stringify(saved)}. That isn’t the fresh list as text.` : 'Nothing was saved on the phone. Did `setItem` get text?');
            },
          },
          {
            name: 'The saved list shows at once, then the fresh one',
            run: async (t) => {
              await t.eval("(phone.storage.set('plants', '[\"Old rose\"]'), 0)");
              await t.render();
              await t.advance(100);
              const early = await t.text();
              t.expect(early.includes('Old rose'), `The server hasn’t answered yet, but there is a saved list with “Old rose”. The screen says “${early || 'nothing at all'}”.`);
              await t.advance(700);
              const late = await t.text();
              t.expect(late.includes('Basil') && !late.includes('Old rose'), `The server sent a new list. The screen still says “${late}”.`);
            },
          },
          {
            name: 'Without internet you see the saved list and a warning',
            run: async (t) => {
              await t.eval("(phone.storage.set('plants', '[\"Old rose\"]'), server.up = false, 0)");
              await t.render();
              await t.advance(700);
              const text = await t.text();
              t.expect(text.includes('Old rose'), `There is no internet, but the phone has a saved list. The screen says “${text || 'nothing at all'}”.`);
              t.expect(text.includes('This list may be old'), 'The list is from the last time, but the screen doesn’t say so.');
            },
          },
        ],
      },
      passed: 'Old first, then fresh. In the preview, press “Restart without internet” and the plants are still there.',
      simulated: '`fetchPlants` is a stand-in for a real server. It needs half a second to answer.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write the waiting line. `add(text)` puts `{ id, text }` at the end of `queue`, with an id from `newId()`. `flush()` sends the changes **one by one, oldest first**, with `await post(change)`. Take a change out only **after** its answer. If `post` throws, stop and keep the rest: `flush` itself must not throw. If a `flush` is already running, a second one does nothing.',
      file: 'queue.js',
      starter: `const queue = [];

export function add(text) {
  // 1. put { id, text } at the end of the queue
}

export async function flush() {
  // 2. already running? do nothing
  // 3. send the first one, wait, then take it out
  // 4. post threw? stop, and keep the rest
}
`,
      answer: `const queue = [];
let busy = false;

export function add(text) {
  queue.push({ id: newId(), text });
}

export async function flush() {
  if (busy) return;
  busy = true;
  try {
    while (queue.length > 0) {
      await post(queue[0]);
      queue.shift();
    }
  } catch {
    // Keep the rest for the next flush.
  } finally {
    busy = false;
  }
}
`,
      alts: [
        `const queue = [];
let running = null;
export const add = (text) => { queue.push({ text, id: newId() }); };
async function sendAll() {
  for (const change of [...queue]) {
    try {
      await post(change);
    } catch {
      return;
    }
    queue.splice(queue.indexOf(change), 1);
  }
}
export function flush() {
  running ??= sendAll().finally(() => { running = null; });
  return running;
}`,
        `let queue = [];
let busy = false;
export function add(text) { queue = [...queue, { id: newId(), text }]; }
export async function flush() {
  if (busy || queue.length === 0) return;
  busy = true;
  let sent = false;
  try {
    const [first] = queue;
    await post(first);
    queue = queue.filter((one) => one.id !== first.id);
    sent = true;
  } catch (error) {
    console.log('Later', error);
  }
  busy = false;
  if (sent) await flush();
}`,
      ],
      wrong: [
        `const queue = [];
let busy = false;
export function add(text) { queue.push({ id: newId(), text }); }
export async function flush() {
  if (busy) return;
  busy = true;
  try {
    while (queue.length > 0) {
      const change = queue.shift();
      await post(change);
    }
  } catch {} finally { busy = false; }
}`,
        `const queue = [];
let busy = false;
export function add(text) { queue.push({ text }); }
export async function flush() {
  if (busy) return;
  busy = true;
  try {
    while (queue.length > 0) {
      await post({ id: newId(), text: queue[0].text });
      queue.shift();
    }
  } catch {} finally { busy = false; }
}`,
        `const queue = [];
export function add(text) { queue.push({ id: newId(), text }); }
export async function flush() {
  try {
    while (queue.length > 0) {
      await post(queue[0]);
      queue.shift();
    }
  } catch {}
}`,
      ],
      hints: [
        'In `add`: `queue.push({ id: newId(), text });`',
        'In `flush`, loop `while (queue.length > 0)`. Inside: `await post(queue[0]);` and then `queue.shift();`',
        'Put the loop in `try { … } catch { }`. An error jumps out of the loop, and the change is still in the queue.',
        'Make a variable above both functions: `let busy = false;`. Start `flush` with `if (busy) return; busy = true;` and set it back in `finally`.',
      ],
      run: {
        env: 'web',
        support: POST,
        preview: `
const probe = { error: null, ends: 0 };
function start() {
  Promise.resolve().then(() => flush()).then(
    () => { probe.ends += 1; },
    (error) => { probe.ends += 1; probe.error = String(error && error.message); },
  );
  return 0;
}
const waiting = () => (typeof queue === 'undefined' ? [] : queue);
const names = (list) => (list.length ? list.map((one) => one.text).join(', ') : 'nothing');
const THINGS = ['Milk', 'Eggs', 'Rice', 'Tea'];
function Preview() {
  const [, draw] = React.useState(0);
  const [count, setCount] = React.useState(0);
  const again = () => draw((n) => n + 1);
  const send = async (signal) => {
    server.signal = signal;
    try { await flush(); } catch {}
    again();
  };
  return (
    <div>
      <button onClick={() => { add(THINGS[count % 4]); setCount(count + 1); }}>Add {THINGS[count % 4]}</button>
      <button onClick={() => send('good')}>Send, good signal</button>
      <button onClick={() => send('lost')}>Send, answer gets lost</button>
      <p>Waiting on the phone: {names(waiting())}</p>
      <p>Saved on the server: {names(server.list)}</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'Changes arrive in order, each with its own id',
            run: async (t) => {
              await t.eval("(add('Milk'), add('Eggs'), add('Rice'), start())");
              await t.advance(1000);
              const got = (await t.eval('server.got')) as { id?: string; text?: string }[];
              t.expect(got.length > 0, 'You added three things and called `flush`, but the server got nothing.');
              const names = got.map((one) => one.text).join(', ');
              t.expect(names === 'Milk, Eggs, Rice', `You added Milk, Eggs, Rice. The server got “${names}”.`);
              t.expect(got.every((one) => one.id) && new Set(got.map((one) => one.id)).size === 3, 'Every change needs its own `id` from `newId()`.');
              await t.eval('start()');
              await t.advance(1000);
              const again = Number(await t.eval('server.got.length'));
              t.expect(again === 3, 'All three were sent, but the next `flush` sent something again. Take a change out of the queue after its answer.');
            },
          },
          {
            name: 'Without signal nothing is lost',
            run: async (t) => {
              await t.eval("(server.signal = 'gone', add('Milk'), add('Eggs'), start())");
              await t.advance(1000);
              const probe = (await t.eval('probe')) as { error: string | null };
              t.expect(!probe.error, `\`flush\` threw “${probe.error}”. Catch the error inside.`);
              await t.eval("(server.signal = 'good', start())");
              await t.advance(1000);
              const names = await t.eval("server.list.map((one) => one.text).join(', ')");
              t.expect(names === 'Milk, Eggs', `There was no signal, so Milk and Eggs had to wait. Now the signal is back and \`flush\` ran again. The server has “${String(names) || 'nothing'}”.`);
            },
          },
          {
            name: 'A lost answer doesn’t make two of them',
            run: async (t) => {
              await t.eval("(server.plan = ['lost'], add('Milk'), start())");
              await t.advance(1000);
              await t.eval('start()');
              await t.advance(1000);
              const tries = Number(await t.eval('server.got.length'));
              t.expect(tries === 2, `The first answer got lost, so the change must be sent a second time. The server got it ${tries} ${tries === 1 ? 'time' : 'times'}.`);
              const saved = Number(await t.eval('server.list.length'));
              t.expect(saved === 1, 'The second try had a **new id**, so the server saved the milk twice. Make the id once, in `add`.');
            },
          },
          {
            name: 'It stops at the first problem, so the order stays right',
            run: async (t) => {
              await t.eval("(server.plan = ['gone'], add('Milk'), add('Eggs'), start())");
              await t.advance(1000);
              const got = Number(await t.eval('server.got.length'));
              t.expect(got === 0, 'Milk failed, but Eggs was sent anyway. Now the order is wrong. Stop at the first problem.');
              await t.eval('start()');
              await t.advance(1000);
              const names = await t.eval("server.list.map((one) => one.text).join(', ')");
              t.expect(names === 'Milk, Eggs', `Milk failed, so both had to wait. After the next \`flush\` the server has “${String(names) || 'nothing'}”. It should be “Milk, Eggs”.`);
            },
          },
          {
            name: 'Two flushes at once lose nothing',
            run: async (t) => {
              await t.eval("(add('Milk'), add('Eggs'), add('Rice'), start(), start())");
              await t.advance(1500);
              const names = await t.eval("server.list.map((one) => one.text).join(', ')");
              const sent = Number(await t.eval('server.got.length'));
              t.expect(names === 'Milk, Eggs, Rice', `Two \`flush\` calls ran together, and the server only has “${String(names) || 'nothing'}”. Let the second one do nothing.`);
              t.expect(sent === 3, `Two \`flush\` calls ran together and made ${sent} calls for 3 changes. Let the second one do nothing.`);
            },
          },
        ],
      },
      passed: 'In order, never lost, safe to repeat. Try “Send, answer gets lost” in the preview, and then send again.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Send all waiting notes at once', body: 'The old code sent waiting notes one by one, and that was slow. Now, when the phone is **connected**, we send them all together and clear the list.' },
      file: 'syncNotes.js',
      lang: 'js',
      diff: `
  NetInfo.addEventListener((net) => {
    if (net.isConnected) {
-     flush();
+     queue.forEach((note) => {
+       post(note).catch(reportError);
+     });
+     queue.length = 0;
+     saveQueue(queue);
    }
  });`,
      bug: {
        line: 'queue.length = 0;',
        why: 'This empties the line while the notes are **still on their way**. No answer has come yet. If one fails, it isn’t on the server and it isn’t on the phone.',
        miss: 'Not this one. Ask yourself: at which line could a person’s note disappear for good?',
        missAt: {
          'queue.forEach': 'Good eye: sending all at once can also mix up the order. But another line throws notes away.',
          'post(note).catch': 'It does tell you about the error. But is the note still somewhere when that happens?',
          'net.isConnected': 'It is only a hint, that’s true. As a moment to **try**, it is fine. Look at what happens next.',
        },
      },
      questions: [
        {
          ask: 'A nurse writes six notes in a cellar without signal. She walks up, and the phone joins a wifi that needs a login. What happens to her notes?',
          right: 0,
          options: [
            ['All six are gone', '`isConnected` is true, every `post` fails, and the line was emptied right away.'],
            ['They are sent after the login', 'They are no longer in the line, so there is nothing left to send.'],
            ['They stay in the line until it works', 'The old code did that. The new code clears the line without waiting.'],
          ],
        },
        {
          ask: 'What should you ask the agent to do?',
          right: 2,
          options: [
            ['Check `isInternetReachable` too', 'Better, but still a guess. The signal can drop one second later.'],
            ['Wait five seconds before clearing', 'Time proves nothing. Only an answer from the server does.'],
            ['Remove each note only after its own answer, and keep the order', 'That is what `flush` did. To make it faster, send several notes in **one** call, and wait for that answer.'],
          ],
        },
      ],
      takeaway: 'find the line that **deletes** the local copy, and check that a server answer comes before it.',
    },
  ],
  recap: {
    points: [
      'Show the saved copy first, then the fresh one. Say so when the list may be old.',
      'Put every change in a saved waiting line. Remove it **after** the server’s answer.',
      'Give each change one id, once. Then sending it again is safe, if the server checks ids.',
      'Send in order, one `flush` at a time. A clear “no” from the server must not block the line.',
      'NetInfo is a good moment to try. It is no proof that your server can be reached.',
    ],
    explain: {
      ask: 'A tester says: “I added one thing in the metro, and now it is in the list twice.” What happened, and how do we fix it?',
      answer:
        'The phone sent it and the server saved it, but the answer got lost on the way back. The app couldn’t know that, so it sent it again. That is correct. The problem is that the server took it for a new thing. We give each change an id when it is made, and send the same id every time. The server looks at the id, sees that it has it already, and just says yes.',
    },
    sources: [
      { title: 'NetInfo for React Native', url: 'https://github.com/react-native-netinfo/react-native-netinfo' },
      { title: 'Async Storage docs', url: 'https://react-native-async-storage.github.io/latest/' },
      { title: 'TanStack Query: React Native', url: 'https://tanstack.com/query/latest/docs/framework/react/react-native' },
      { title: 'MDN: Idempotent', url: 'https://developer.mozilla.org/en-US/docs/Glossary/Idempotent' },
    ],
    versions: 'Checked with React Native 0.89, NetInfo 12 and Async Storage 3. For the reading side (cache, then refresh), many teams use TanStack Query. The waiting line for changes works the same way with any library.',
  },
};
