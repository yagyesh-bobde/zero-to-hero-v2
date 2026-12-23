import { useState } from 'react';
import { Badge, Btn, Choice, cn, CodeLines, Lanes, Log, Phone, Row, Side, Sides, type LogLine } from '../../kit';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

/* ---------- Watch: three ways to break, three tools ---------- */

type Trouble = 'fine' | 'js' | 'native' | 'stuck';
const TOOLS = ['JS console', 'Native log', 'Performance'] as const;
type Tool = (typeof TOOLS)[number];
const RIGHT: Record<Exclude<Trouble, 'fine'>, Tool> = { js: 'JS console', native: 'Native log', stuck: 'Performance' };

const LINES: Record<'JS console' | 'Native log', Record<Trouble, LogLine[]>> = {
  'JS console': {
    fine: ['The app has started.'],
    js: [
      'The app has started.',
      { text: 'TypeError: Cannot read property ‘id’ of undefined', tone: 'bad' },
      { text: '  at savePlant (Plants.jsx:14)', tone: 'bad' },
      { text: '  at onPress (Plants.jsx:31)', tone: 'bad' },
    ],
    native: ['The app has started.', { text: 'Debugging connection was closed.', tone: 'warn' }],
    stuck: ['The app has started.'],
  },
  'Native log': {
    fine: ['Start: plant app'],
    js: ['Start: plant app', { text: 'ReactNativeJS: TypeError: Cannot read property ‘id’ of undefined', tone: 'warn' }],
    native: [
      'Start: plant app',
      { text: 'FATAL EXCEPTION: main', tone: 'bad' },
      { text: 'java.lang.NullPointerException', tone: 'bad' },
      { text: '  at CameraModule.open (CameraModule.kt:27)', tone: 'bad' },
    ],
    stuck: ['Start: plant app'],
  },
};
const VERDICT: Record<Trouble, Record<Tool, string>> = {
  fine: { 'JS console': 'Nothing is wrong yet. Press a button in the app.', 'Native log': 'Nothing is wrong yet. Press a button in the app.', Performance: 'Nothing is wrong yet. Press a button in the app.' },
  js: {
    'JS console': 'Found it: the file, the line, and what was missing.',
    'Native log': 'It is mentioned here, but without the file and line.',
    Performance: 'JS is not busy. Look in another tool.',
  },
  native: {
    'JS console': 'The app is gone, and this tool with it. No reason here.',
    'Native log': 'Found it: the Kotlin file and the line that crashed.',
    Performance: 'The app is gone, so there is nothing to measure.',
  },
  stuck: {
    'JS console': 'No error at all. Being slow is not an error.',
    'Native log': 'No crash here. The app is still alive.',
    Performance: 'Found it: one function keeps JS busy the whole time.',
  },
};
const PLANTS = ['Basil', 'Cactus', 'Fern', 'Ivy', 'Lily', 'Mint', 'Orchid', 'Rose'];

function PlantApp({ trouble, waiting, onTap }: { trouble: Trouble; waiting: number; onTap: (next: Trouble) => void }) {
  if (trouble === 'native') {
    return (
      <Phone label="Plant app" height={262}>
        <div className="grid flex-1 content-center justify-items-center gap-3 text-center">
          <span className="text-[13px] text-soft">The app is gone. This is the home screen.</span>
          <span className="grid justify-items-center gap-1.5 text-xs font-medium">
            <span aria-hidden className="grid size-12 place-items-center rounded-2xl border border-good-line bg-good-bg text-lg text-good">P</span>
            Plants
          </span>
        </div>
      </Phone>
    );
  }
  const stuck = trouble === 'stuck';
  return (
    <Phone
      label="Plant app"
      height={262}
      title="My plants"
      overlay={
        trouble === 'js' && (
          <div className="grid w-full gap-2 rounded-xl border border-bad-line bg-card p-3">
            <strong className="text-[13px] text-bad">Uncaught error</strong>
            <span className="text-[13px]">Cannot read property ‘id’ of undefined</span>
          </div>
        )
      }
    >
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            ['Save', 'js'],
            ['Camera', 'native'],
            ['Sort', 'stuck'],
          ] as const
        ).map(([name, next]) => (
          <Btn key={name} size="sm" className="min-w-0 px-1" disabled={trouble === 'js'} onClick={() => onTap(next)}>
            {name}
          </Btn>
        ))}
      </div>
      <div className={cn('rounded-lg px-2 py-1 text-center text-xs', stuck ? 'bg-warn-bg text-warn' : 'text-soft')}>{stuck ? (waiting === 0 ? 'Sorting… try the buttons' : `${waiting} ${waiting === 1 ? 'tap is' : 'taps are'} waiting`) : `${PLANTS.length} plants`}</div>
      <div tabIndex={0} role="region" aria-label="Plants" className="grid min-h-0 flex-1 gap-1.5 overflow-y-auto">
        {PLANTS.map((plant) => (
          <div key={plant} className="rounded-lg border px-2.5 py-1.5 text-[13px]">
            {plant}
          </div>
        ))}
      </div>
    </Phone>
  );
}

function Watch({ done }: WatchProps) {
  const [trouble, setTrouble] = useState<Trouble>('fine');
  const [waiting, setWaiting] = useState(0);
  const [tool, setTool] = useState<Tool>('JS console');
  const [found, setFound] = useState<Trouble[]>([]);

  const look = (nextTrouble: Trouble, nextTool: Tool) => {
    setTrouble(nextTrouble);
    setTool(nextTool);
    if (nextTrouble === 'fine' || RIGHT[nextTrouble] !== nextTool || found.includes(nextTrouble)) return;
    const all = [...found, nextTrouble];
    setFound(all);
    if (all.length === 3) done();
  };
  const tap = (next: Trouble) => {
    if (trouble === 'stuck') setWaiting(waiting + 1);
    else look(next, tool);
  };
  const open = () => {
    setWaiting(0);
    look('fine', tool);
  };
  const right = trouble !== 'fine' && RIGHT[trouble] === tool;

  return (
    <Sides>
      <Side label="The plant app">
        <PlantApp trouble={trouble} waiting={waiting} onTap={tap} />
      </Side>
      <Side label="Your tools">
        <Choice label="Tool" hideLabel options={TOOLS} value={tool} onChange={(next) => look(trouble, next)} />
        {tool === 'Performance' ? (
          <div className="grid h-[184px] content-start rounded-xl border bg-code p-3">
            {trouble === 'native' ? (
              <span className="text-[13px] text-soft">No connection to the app.</span>
            ) : (
              <Lanes
                label="Who is busy"
                span={4000}
                lanes={[
                  { name: 'JS (your code)', blocks: trouble === 'stuck' ? [{ at: 0, len: 4000, text: 'sortPlants', tone: 'bad' }] : [{ at: 300, len: 260, text: '' }, { at: 2100, len: 180, text: '' }] },
                  { name: 'The phone’s own drawing', blocks: [0, 1, 2, 3, 4, 5].map((i) => ({ at: 200 + i * 640, len: 160, text: '', tone: 'good' as const })) },
                ]}
              />
            )}
          </div>
        ) : (
          <Log label={tool === 'JS console' ? 'React Native DevTools' : 'Logcat or the Xcode console'} lines={LINES[tool][trouble]} height={150} />
        )}
        <div role="status" className={cn('min-h-16 rounded-xl border px-3.5 py-2.5 text-sm', right ? 'border-good-line bg-good-bg text-good' : 'bg-muted/60')}>
          {VERDICT[trouble][tool]}
        </div>
        <Btn variant={right ? 'primary' : 'outline'} disabled={trouble === 'fine'} onClick={open} className="w-full">
          Open the app again
        </Btn>
        <Row>
          {(
            [
              ['js', 'JS error'],
              ['native', 'Native crash'],
              ['stuck', 'Stuck JS'],
            ] as const
          ).map(([id, name]) => (
            <Badge key={id} tone={found.includes(id) ? 'good' : 'plain'}>
              {found.includes(id) ? `Found: ${name}` : `Not found: ${name}`}
            </Badge>
          ))}
        </Row>
      </Side>
    </Sides>
  );
}

/* ---------- See the code: where a trace line points ---------- */

const FILES: Record<string, { file: string; code: string; active: number }> = {
  format: { file: 'format.js, line 12', code: `export function roomLabel(booking) {\n  return 'Room ' + booking.room;\n}`, active: 1 },
  row: { file: 'BookingRow.jsx, line 8', code: `export function BookingRow({ booking }) {\n  return <Text>{roomLabel(booking)}</Text>;\n}`, active: 1 },
  list: { file: 'Bookings.jsx, line 31', code: `function renderItem({ item }) {\n  // the server sends item.reservation\n  return <BookingRow booking={item.booking} />;\n}`, active: 2 },
};

function Points({ frame }: CodeViewProps<{ build: string }>) {
  const at = [frame.at].flat()[0];
  const spot = at.includes('roomLabel') ? FILES.format : at.includes('BookingRow') ? FILES.row : at.includes('renderItem') || at.includes('some-list') ? FILES.list : null;
  return (
    <section aria-label="Your code at that line" className="grid min-h-[168px] min-w-0 content-start gap-2 rounded-xl border bg-card p-4">
      <span className="text-sm text-soft">Your code at that line</span>
      {spot ? <CodeLines code={spot.code} lang="jsx" file={spot.file} active={[spot.active]} numbers={false} /> : <span className="py-4 text-sm text-soft">This line doesn’t point into your code.</span>}
    </section>
  );
}

/* ---------- exercises ---------- */

/** The sandbox shows only the first text of `console.error('a', b, c)`. This keeps all of it, as a real console does. */
const RED_LINES = `
const red = [];
console.realError = console.realError || console.error;
console.error = (...parts) => {
  const line = parts.map((part) => (part instanceof Error ? part.message : typeof part === 'string' ? part : JSON.stringify(part))).join(' ');
  red.push(line);
  console.realError(line);
};
`;

const BOOKING = `
${RED_LINES}
const api = {
  fail: false,
  seats: [],
  async book(seat) {
    if (api.fail) throw new Error('No connection');
    api.seats.push(seat);
  },
};
`;

const BUS = `
${RED_LINES}
const api = {
  asks: [],
  ticket(id) { return new Promise((resolve, reject) => { api.asks.push({ id, resolve, reject }); }); },
};
`;

export const lesson: Lesson = {
  id: 'debugging',
  goal: 'tell a JS error, a native crash and a stuck app apart, open the right tool, and read a stack trace.',
  words: [
    ['JS error', 'Your JavaScript threw an error. While you work, you see a red message.'],
    ['Native crash', 'The Kotlin, Swift or C++ side broke. The whole app closes.'],
    ['Stack trace', 'The list of functions that were running when the error happened. The newest is on top.'],
    ['React Native DevTools', 'The tool for the JS side: console, breakpoints, network, speed. Press `j` where Metro runs.'],
    ['LogBox', 'The red and yellow messages inside a debug app.'],
    ['Logcat', 'Android’s log. Everything native ends up there. On iOS you use the Xcode console.'],
    ['Symbolicate', 'Turn a place in the packed code, like `p@1:132161`, back into your file and line.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Three ways to break',
      intro: 'This plant app has three bugs, one in each button. Press **Save**, **Camera** or **Sort**, and see what a person would see. Then switch between the tools until one of them tells you the reason. Open the app again and find all three.',
      View: Watch,
      takeaway: 'Look at the screen first. A **red message**: a JS error, so open the JS console. The **app vanished**: a native crash, so open the native log. **Buttons are dead** but the list still scrolls: JS is stuck, so record it in Performance.',
      simulated: 'This is a model. Real logs are much longer. The names and times are examples.',
    },
    codeStep({
      title: 'Reading a stack trace',
      intro: 'A hotel app crashed. A **release** build is the one from the store. Its JS is packed, so the log is hard to read. A **debug** build gives you the readable part straight away. Walk through both.',
      file: 'crash.txt',
      lang: 'log',
      code: `
# 1. What the phone wrote
FATAL EXCEPTION: mqt_v_native
com.facebook.react.common.JavascriptException:
Cannot read property 'room' of undefined, stack:
p@1:132161
d@1:98410

# 2. Translate it
npx metro-symbolicate app.map < crash.txt

# 3. Now you can read it
TypeError: Cannot read property 'room' of undefined
  at roomLabel (src/format.js:12)
  at BookingRow (src/BookingRow.jsx:8)
  at renderItem (src/Bookings.jsx:31)
  at Row (node_modules/some-list/Row.js:88)`,
      controls: { build: choice('The app was a', ['Release build', 'Debug build']) },
      frames: ({ build }) => {
        const read = [
          { at: "TypeError: Cannot read property 'room'", say: 'Read the message first. Somebody wrote `something.room`, and that something was `undefined`. So `room` is not the problem. The thing **before the dot** is missing.' },
          { at: 'at roomLabel', say: 'The top line is where it broke: `format.js`, line 12. Now you know the missing thing is `booking`. But who gave it to us?' },
          { at: 'at BookingRow', say: 'One line down is the caller. `BookingRow` only passes `booking` on. It is innocent.' },
          { at: 'at renderItem', say: 'Here it is. The code reads `item.booking`, but the server sends `item.reservation`. The app **broke** in line 12 of one file, and the **mistake** is in another.' },
          { at: 'at Row (node_modules', say: '`node_modules` is code from a package. It only called your function. Skip these lines and look for your own files.' },
        ];
        if (build === 'Debug build') return read;
        return [
          { at: 'FATAL EXCEPTION', say: 'This comes from Logcat, Android’s log. `FATAL EXCEPTION` means: this closed the app. Search for these words first. `mqt_v_native` is only the name of the thread, the worker that was busy.' },
          { at: 'JavascriptException', say: 'An important word. The app closed because of an error in **your JS**. In a release build there is no red message. The app closes, like in a native crash.' },
          { at: 'p@1:132161', say: '`p` is a function whose name was made short. `1:132161` is a place in the packed code. Nobody can read that.' },
          { at: 'npx metro-symbolicate', say: 'A **source map** knows which place belongs to which file. This command uses it to translate. The map must come from exactly the same build.' },
          ...read,
        ];
      },
      View: Points,
      more: {
        title: 'How do I see these logs?',
        body: 'The JS side: press `j` in the terminal where Metro runs. That opens React Native DevTools. Release builds don’t have it. The native side: use the commands below, or open Logcat in Android Studio, or run the app from Xcode and look at its console. To see what the store version does, build a release on your own phone.',
        code: `
npx react-native log-android
npx react-native log-ios

# a release build on your phone
npm run android -- --mode="release"
npm run ios -- --mode="Release"`,
        lang: 'sh',
      },
      simulated: 'The log is made shorter: real lines start with the time and numbers. Names and numbers are examples.',
    }),
    {
      kind: 'guess',
      title: 'Guess where to look',
      questions: [
        {
          ask: 'In a running app, people press **Start** and the app vanishes. The JS console shows no error, only “Debugging connection was closed”. Where do you look?',
          right: 2,
          options: [
            ['In the JS console, with more `console.log`', 'The app is dead, so the console can’t get anything from it. JS probably did nothing wrong.'],
            ['In the Network panel', 'A failed request gives you an error in JS. It doesn’t close the app by itself.'],
            ['In Logcat, or in the Xcode console', 'A vanished app and a quiet JS side point to native code. The phone’s own log has the reason.'],
          ],
        },
        {
          ask: 'You find this in Logcat. Which side has the bug?',
          code: `FATAL EXCEPTION: mqt_v_native
com.facebook.react.common.JavascriptException:
undefined is not a function, stack:`,
          lang: 'log',
          right: 0,
          options: [
            ['The JS side', '`JavascriptException` says it. JS threw an error, and in a release build that closes the app.'],
            ['The native side, because it is in Logcat', 'Android writes down **everything** that closes an app. Read which kind of error it is.'],
            ['React Native itself, because of `com.facebook.react`', 'That is only the name of the wrapper around your error. The message inside is yours.'],
          ],
        },
        {
          ask: 'After a tap on **Search**, no button works for 5 seconds. The list still scrolls. Then everything works again. What is going on?',
          right: 1,
          options: [
            ['A native crash', 'After a crash the app is gone. This one is alive.'],
            ['Your JS is busy with something long', 'Buttons need JS. Scrolling is done by the phone itself, so it goes on. Record it in the Performance panel.'],
            ['The network is slow', 'While JS waits for the network it is free, and buttons work. Something is really **computing** here.'],
          ],
        },
        {
          ask: 'A screen works on your phone, but the store version shows it empty. Nothing in your debug app looks wrong. What is a good next step?',
          right: 1,
          options: [
            ['Ask people to install the app again', 'That may hide it for one person. You still don’t know the reason.'],
            ['Build a release on your own phone and read its native log', 'Now you have the same app as they do. Debug and release differ: other settings, no `__DEV__`, packed code.'],
            ['Open DevTools on the store version', 'DevTools and LogBox are switched off in release builds.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A cinema app books a seat. When it fails, the code must leave a **trace** for you: what happened, and with which seat. Then it must pass the error on, so the screen can tell the person.',
      file: 'bookSeat.js',
      lang: 'js',
      code: `
export async function bookSeat(seat) {
  try {
    await api.book(seat);
    return 'Booked';
  } catch ([[name]]) {
    console.[[level]]('bookSeat failed', seat, error);
    [[out]] error;
  }
}`,
      gaps: {
        name: {
          answer: 'error',
          hint: 'This name holds what went wrong. The next two lines already use it.',
          say: (v) => (/^(e|err|ex)$/.test(v) ? 'You may choose that name, but the next lines use `error`.' : undefined),
        },
        level: {
          answer: 'error',
          hint: 'It should be **red** in the console, not a normal line.',
          say: (v) => (v === 'log' ? 'That works, but it looks like every other line. Nobody will notice it.' : v === 'warn' ? 'That is yellow, for “be careful”. This is a real failure.' : undefined),
        },
        out: {
          answer: 'throw',
          hint: 'You caught it. Which word sends it on to whoever called you?',
          say: (v) => (v === 'return' ? 'Then the caller gets the error as if it were a normal result, and thinks all is well.' : undefined),
        },
      },
      wrong: { name: 'error', level: 'error', out: 'return' },
      run: {
        env: 'web',
        support: BOOKING,
        preview: `
function Preview() {
  const [line, setLine] = React.useState('Pick a seat.');
  const [offline, setOffline] = React.useState(false);
  const pick = async () => {
    api.fail = offline;
    try { setLine('Seat C7: ' + (await bookSeat('C7'))); }
    catch (error) { setLine('Could not book seat C7. ' + (error?.message ?? 'We don’t know why.')); }
  };
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <label><input type="checkbox" checked={offline} onChange={() => setOffline(!offline)} /> No internet</label>
      <button onClick={pick}>Book seat C7</button>
      <p>{line}</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'Books a seat when all is well',
            run: async (t) => {
              const result = await t.call('bookSeat', 'C7');
              t.expect(result === 'Booked', `It should give back “Booked”. It gave ${JSON.stringify(result)}.`);
            },
          },
          {
            name: 'Leaves a red line with the seat and the reason',
            run: async (t) => {
              await t.eval('(api.fail = true)');
              await t.eval("bookSeat('C7').catch(() => 'failed')");
              const red = String(await t.eval("red.join(' ')"));
              t.expect(red.includes('C7') && red.includes('No connection'), 'Booking failed, but there is no red line in the console with the seat and the reason.');
            },
          },
          {
            name: 'Passes the error on',
            run: async (t) => {
              await t.eval('(api.fail = true)');
              const result = await t.eval("bookSeat('C7').then(() => 'fine', (error) => 'failed: ' + error.message)");
              t.expect(result === 'failed: No connection', 'Booking failed, but the caller doesn’t know. For the caller, it looks as if everything went fine.');
            },
          },
        ],
      },
      passed: 'You see the reason in the console, and the person sees that it failed. An empty `catch` would have hidden both.',
    },
    {
      kind: 'write',
      title: 'Now fix a real crash',
      task: 'A bus app crashed: **TypeError: Cannot read property ‘number’ of undefined, at TicketScreen (TicketScreen.jsx:16)**. The code is below. Find out what is missing there, and when. Then fix `TicketScreen({ id })`. While `api.ticket(id)` is on its way, show **Loading**. A ticket like `{ seat: { number: 12 } }` shows **Seat 12**. Some tickets have `seat: null`: show **Stand anywhere**. If the call fails, show **No ticket found** and log the error with `console.error`.',
      file: 'TicketScreen.jsx',
      starter: `import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

export default function TicketScreen({ id }) {
  const [ticket, setTicket] = useState({});

  useEffect(() => {
    api.ticket(id)
      .then(setTicket)
      .catch(() => {});
  }, [id]);

  return (
    <View style={{ padding: 24, paddingTop: 72 }}>
      <Text style={{ fontSize: 24 }}>
        Seat {ticket.seat.number}
      </Text>
    </View>
  );
}
`,
      answer: `import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

export default function TicketScreen({ id }) {
  const [ticket, setTicket] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api.ticket(id)
      .then(setTicket)
      .catch((error) => {
        console.error('ticket failed', id, error);
        setFailed(true);
      });
  }, [id]);

  let text = 'Loading';
  if (failed) text = 'No ticket found';
  else if (ticket?.seat) text = 'Seat ' + ticket.seat.number;
  else if (ticket) text = 'Stand anywhere';

  return (
    <View style={{ padding: 24, paddingTop: 72 }}>
      <Text style={{ fontSize: 24 }}>{text}</Text>
    </View>
  );
}
`,
      alts: [
        `import React from 'react';
import { Text } from 'react-native';

const TicketScreen = (props) => {
  const [state, setState] = React.useState({ kind: 'loading' });
  React.useEffect(() => {
    let open = true;
    async function load() {
      try {
        const found = await api.ticket(props.id);
        if (open) setState({ kind: 'ready', seat: found.seat });
      } catch (e) {
        console.error(e);
        if (open) setState({ kind: 'failed' });
      }
    }
    load();
    return () => { open = false; };
  }, [props.id]);

  switch (state.kind) {
    case 'loading':
      return <Text>Loading</Text>;
    case 'failed':
      return <Text>No ticket found</Text>;
    default:
      return <Text>{state.seat ? \`Seat \${state.seat.number}\` : 'Stand anywhere'}</Text>;
  }
};
export default TicketScreen;`,
      ],
      wrong: [
        `import { useEffect, useState } from 'react';
import { Text } from 'react-native';
export default function TicketScreen({ id }) {
  const [ticket, setTicket] = useState({});
  useEffect(() => {
    api.ticket(id).then(setTicket).catch(console.error);
  }, [id]);
  return <Text>Seat {ticket?.seat?.number}</Text>;
}`,
        `import { useEffect, useState } from 'react';
import { Text } from 'react-native';
export default function TicketScreen({ id }) {
  const [ticket, setTicket] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    api.ticket(id).then(setTicket).catch((error) => { console.error(error); setFailed(true); });
  }, [id]);
  if (failed) return <Text>No ticket found</Text>;
  if (!ticket) return <Text>Loading</Text>;
  return <Text>Seat {ticket.seat.number}</Text>;
}`,
        `import { useEffect, useState } from 'react';
import { Text } from 'react-native';
export default function TicketScreen({ id }) {
  const [ticket, setTicket] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    api.ticket(id).then(setTicket).catch(() => setFailed(true));
  }, [id]);
  if (failed) return <Text>No ticket found</Text>;
  if (!ticket) return <Text>Loading</Text>;
  return <Text>{ticket.seat ? 'Seat ' + ticket.seat.number : 'Stand anywhere'}</Text>;
}`,
      ],
      hints: [
        'The thing before `.number` is `ticket.seat`. The first time the screen draws, `ticket` is `{}`, so there is no `seat` yet.',
        'Start with `useState(null)`. As long as `ticket` is `null`, show **Loading**.',
        'There are two different cases: no ticket **yet**, and a ticket **without a seat**. Check for both before you read `.number`.',
        'In `.catch((error) => { ... })`, call `console.error(error)` and save that it failed in a second state.',
      ],
      run: {
        env: 'rn',
        support: BUS,
        preview: `
import { Pressable, Text, View } from 'react-native';
const ANSWERS = [
  { name: 'With a seat', id: 'a1', ticket: { seat: { number: 12 } } },
  { name: 'Without a seat', id: 'b2', ticket: { seat: null } },
  { name: 'Wrong number', id: 'zz', ticket: null },
];
function Preview() {
  const [pick, setPick] = React.useState(0);
  React.useState(() => {
    api.ticket = (id) => new Promise((resolve, reject) => {
      const { ticket } = ANSWERS.find((entry) => entry.id === id);
      setTimeout(() => (ticket ? resolve(ticket) : reject(new Error('404'))), 800);
    });
  });
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>{typeof TicketScreen === 'function' ? <TicketScreen key={pick} id={ANSWERS[pick].id} /> : null}</View>
      <View style={{ padding: 16, gap: 8 }}>
        {ANSWERS.map((entry, i) => (
          <Pressable key={entry.id} accessibilityRole="button" onPress={() => setPick(i)} style={{ backgroundColor: i === pick ? '#c7d2fe' : '#e4e4e7', borderRadius: 8, padding: 10 }}>
            <Text>{entry.name}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}`,
        checks: [
          {
            name: 'Doesn’t crash while the ticket is on its way',
            run: async (t) => {
              await t.render('default', { id: 'a1' });
              const text = await t.text();
              t.expect(text.includes('Loading'), `The ticket isn’t here yet. The screen says “${text}”. It should say “Loading”.`);
            },
          },
          {
            name: 'Shows the seat',
            run: async (t) => {
              await t.render('default', { id: 'a1' });
              await t.eval('api.asks.forEach((ask) => ask.resolve({ seat: { number: 12 } }))');
              const text = await t.text();
              t.expect(text.includes('Seat 12'), `The ticket has seat 12. The screen says “${text}”.`);
            },
          },
          {
            name: 'Works for a ticket without a seat',
            run: async (t) => {
              await t.render('default', { id: 'b2' });
              await t.eval('api.asks.forEach((ask) => ask.resolve({ seat: null }))');
              const text = await t.text();
              t.expect(text.includes('Stand anywhere'), `This ticket has \`seat: null\`. The screen says “${text}”. It should say “Stand anywhere”.`);
            },
          },
          {
            name: 'Tells the person and you when it fails',
            run: async (t) => {
              await t.render('default', { id: 'zz' });
              await t.eval("api.asks.forEach((ask) => ask.reject(new Error('Ticket 404')))");
              const text = await t.text();
              t.expect(text.includes('No ticket found'), `The call failed. The screen says “${text}”. It should say “No ticket found”.`);
              const red = String(await t.eval("red.join(' ')"));
              t.expect(red.includes('Ticket 404'), 'The person knows it now, but you don’t. Log the error itself with `console.error`.');
            },
          },
        ],
      },
      passed: 'You didn’t only make the red message go away. You found both moments when `seat` is missing, and each one has its own text.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Fix crash when booking a table', body: 'The booking call sometimes threw an error and filled our logs. It is now **handled safely**. No more red messages, and the code is shorter.' },
      file: 'useBooking.js',
      lang: 'js',
      diff: `
  async function book(table) {
    setBusy(true);
    try {
      await api.book(table);
-     setMessage('Table ' + table + ' is yours');
-   } catch (error) {
-     console.error('book failed', table, error);
-     setMessage('That did not work. Try again.');
-   }
+   } catch {
+     // safe to ignore
+   }
+   setMessage('Booked!');
    setBusy(false);
  }`,
      bug: {
        line: ['} catch {', '// safe to ignore', "setMessage('Booked!')"],
        ask: 'Tap a line that hides the problem.',
        why: 'The error is caught and thrown away. Then the code goes on as if all went well, and says **Booked!** every time.',
        miss: 'That line is fine. Follow the code in your head: what happens when `api.book` fails?',
        missAt: {
          'await api.book(table);': 'This is where the error comes from. That can always happen, for example without internet. What does the code do **after** that?',
          'setBusy(false);': 'This is good: the spinner stops in both cases.',
        },
      },
      questions: [
        {
          ask: 'Someone books a table in a tunnel, without internet. What do they see?',
          right: 1,
          options: [
            ['A red message', 'The error is caught, so nothing red appears. That is what the PR wanted.'],
            ['“Booked!”, but there is no table', 'They find out at the restaurant. A wrong “yes” is worse than an error.'],
            ['A spinner that never stops', '`setBusy(false)` still runs. The screen looks perfectly normal, and that is the trap.'],
          ],
        },
        {
          ask: 'Two weeks later people complain. What do you find in the logs?',
          right: 2,
          options: [
            ['The error, with the table number', 'That line was removed in this PR.'],
            ['Only the error, without the table', 'An empty `catch` keeps nothing, not even the message.'],
            ['Nothing at all', 'So you can’t tell how often it happens, or why. The PR didn’t fix the crash. It made it invisible.'],
          ],
        },
        {
          ask: 'What would be a good fix?',
          right: 0,
          options: [
            ['Keep the old `catch`: log the error and tell the person', 'The old code was right. If the logs are too full, find out why the call fails so often.'],
            ['Remove `try` and `catch`', 'Then nobody is told, and the spinner never stops.'],
            ['Put `console.log(\'error\')` in the `catch`', 'A line without the message and the table doesn’t help you. And the person still reads “Booked!”.'],
          ],
        },
      ],
      takeaway: 'when an agent “handles” an error, ask: **“who finds out now?”** The person must see that it failed, and you must see why.',
    },
  ],
  recap: {
    points: [
      'Look at the screen first. Red message: JS. App gone: native log. Dead buttons: JS is busy.',
      'React Native DevTools is for JS. Logcat and the Xcode console are for everything else.',
      'In a trace, read the message, then go down until you find the line in **your** code that made the mistake.',
      'A release build has no LogBox and no DevTools. An error in JS that nobody catches closes the app.',
      'Never leave a `catch` empty.',
    ],
    explain: {
      ask: 'A teammate says: “The app crashes, but the console is empty.” What do you say?',
      answer:
        'The JS console only knows about JavaScript. If the whole app disappears, the native side probably crashed, and it writes to another log. Open Logcat on Android or run the app from Xcode on iOS, do the same thing again, and look for “FATAL EXCEPTION”. If it says JavascriptException, it was our JS after all, and we use the source map from that build to find the line.',
    },
    sources: [
      { title: 'React Native docs: Debugging basics', url: 'https://reactnative.dev/docs/debugging' },
      { title: 'React Native docs: React Native DevTools', url: 'https://reactnative.dev/docs/react-native-devtools' },
      { title: 'React Native docs: Debugging native code', url: 'https://reactnative.dev/docs/debugging-native-code' },
      { title: 'React Native docs: Debugging release builds', url: 'https://reactnative.dev/docs/debugging-release-builds' },
      { title: 'Android docs: Logcat', url: 'https://developer.android.com/studio/debug/logcat' },
      { title: 'Apple docs: Crash reports and device logs', url: 'https://developer.apple.com/documentation/xcode/diagnosing-issues-using-crash-reports-and-device-logs' },
    ],
    versions: 'Checked with React Native 0.89. Older articles use Flipper or “Debug in Chrome”. React Native DevTools took their place. On Android, release builds make a source map by themselves. On iOS you have to switch it on. The docs still show the old thread name `mqt_native_modules`. In 0.89 it is `mqt_v_native`.',
  },
};
