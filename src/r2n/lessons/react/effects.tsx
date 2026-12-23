import { useEffect, useRef, useState } from 'react';
import { Btn, Item, Panel, Phone, Row, Side, Stat } from '../../kit';
import { choice, codeStep, type CodeViewProps, type Lesson, type WatchProps } from '../../types';

const DISHES = ['Eggs', 'Rice', 'Bread', 'Soup'];

function Watch({ done }: WatchProps) {
  const [dish, setDish] = useState(0);
  const [open, setOpen] = useState(false);
  const [left, setLeft] = useState({ seconds: 0, timers: 0 });
  const [right, setRight] = useState({ seconds: 0, timers: 0 });
  const ids = useRef<{ left: number[]; right: number[] }>({ left: [], right: [] });
  useEffect(() => {
    const all = ids.current;
    return () => {
      [...all.left, ...all.right].forEach((id) => window.clearInterval(id));
      all.left = [];
      all.right = [];
    };
  }, []);

  // What the two effects do when the dish changes. Left never stops its old timer.
  const start = () => {
    ids.current.right.forEach((id) => window.clearInterval(id));
    ids.current.left.push(window.setInterval(() => setLeft((old) => ({ ...old, seconds: old.seconds + 1 })), 1000));
    ids.current.right = [window.setInterval(() => setRight((old) => ({ ...old, seconds: old.seconds + 1 })), 1000)];
    setLeft({ seconds: 0, timers: ids.current.left.length });
    setRight({ seconds: 0, timers: 1 });
  };
  const close = () => {
    ids.current.right.forEach((id) => window.clearInterval(id));
    ids.current.right = [];
    setRight({ seconds: 0, timers: 0 });
    setOpen(false);
    if (left.timers > 2) done();
  };
  const screen = (seconds: number) =>
    open ? (
      <>
        <Item title={DISHES[dish % DISHES.length]} />
        <div className="grid flex-1 place-items-center rounded-xl bg-muted">
          <span className="text-center">
            <span className="block text-4xl font-semibold tabular-nums">{seconds}</span>
            <span className="text-xs text-soft">seconds</span>
          </span>
        </div>
      </>
    ) : (
      <div className="grid flex-1 grid-cols-3 content-center gap-2.5">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="aspect-square rounded-xl bg-muted" />
        ))}
      </div>
    );
  return (
    <div className="mx-auto grid w-full min-w-0 max-w-[540px] gap-5">
      <Row>
        {open ? (
          <>
            <Btn
              variant={left.timers > 2 ? 'outline' : 'primary'}
              onClick={() => {
                setDish(dish + 1);
                start();
              }}
            >
              Next dish
            </Btn>
            <Btn variant={left.timers > 2 ? 'primary' : 'outline'} onClick={close}>
              Close the screen
            </Btn>
          </>
        ) : (
          <Btn
            variant="primary"
            onClick={() => {
              setOpen(true);
              start();
            }}
          >
            Open the kitchen timer
          </Btn>
        )}
      </Row>
      <div className="grid grid-cols-2 gap-3 sm:gap-6">
        <Side label="No cleanup" tone="bad">
          <Phone title={open ? 'Kitchen' : undefined} label="App without cleanup" height={222}>
            {screen(left.seconds)}
          </Phone>
          <Stat label="Timers running" value={left.timers} tone={left.timers > (open ? 1 : 0) ? 'bad' : undefined} />
        </Side>
        <Side label="With cleanup" tone="good">
          <Phone title={open ? 'Kitchen' : undefined} label="App with cleanup" height={222}>
            {screen(right.seconds)}
          </Phone>
          <Stat label="Timers running" value={right.timers} />
        </Side>
      </div>
    </div>
  );
}

const OPENED = 'Opens';
const STRICT = 'Opens with StrictMode';
const ROOM = 'New room';
const NAME = 'New name';
const CLOSED = 'Closes';
function LinesView({ values, frame }: CodeViewProps<{ event: string }>) {
  const open = frame.vars?.['open connections'] ?? 'none';
  return (
    <Panel title="The chat server sees">
      {open === 'none' ? <p className="text-sm text-soft">Nobody is connected</p> : <Item title={`Room ${open}`} sub="1 connection" tone="good" />}
      {values.event === STRICT && <p className="text-sm text-soft">Only while you develop. People with the real app get one start.</p>}
    </Panel>
  );
}

export const lesson: Lesson = {
  id: 'effects',
  goal: 'start something when a screen appears, stop it at the right moment, and choose the right dependencies.',
  words: [
    ['Effect', 'Code that runs after React has drawn, to connect with something outside React: a timer, a server, a sensor.'],
    ['Setup', 'The part of the effect that starts something.'],
    ['Cleanup', 'A function you return from the setup. React calls it to stop what you started.'],
    ['Dependencies', 'The list at the end. When a value in it changes, React cleans up and sets up again.'],
    ['StrictMode', 'A helper that looks for hidden bugs while you develop. People who use the finished app never notice it.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The clock that runs too fast',
      intro: 'Two kitchen timers count seconds. Press **Open the kitchen timer**, then **Next dish** a few times. Wait a moment and compare the seconds. Then close the screen.',
      View: Watch,
      takeaway: 'Each dish started a new timer. On the left nobody stopped the old ones, so they all count together, even after the screen is closed. **Every start needs a stop.** That stop is called cleanup.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A chat screen connects to a room. React runs the effect **after** it has drawn the screen. Pick what happens, and follow it.',
      file: 'ChatRoom.jsx',
      lang: 'jsx',
      code: `
export default function ChatRoom({ room, name }) {
  const [last, setLast] = useState('No messages yet');

  useEffect(() => {
    const chat = connect(room, setLast);

    return () => {
      chat.leave();
    };
  }, [room]);

  return <p>{name} in {room}: {last}</p>;
}`,
      controls: { event: choice('What happens to the screen', [OPENED, ROOM, NAME, CLOSED, STRICT]) },
      frames: ({ event }) => {
        const key = 'open connections';
        if (event === ROOM) {
          return [
            { at: 'return <p>', say: 'The room changes from `cats` to `dogs`. First React draws the screen with the new room.', vars: { room: "'dogs'", [key]: 'cats' } },
            { at: '}, [room]);', say: 'Then it compares the list with last time. `cats` became `dogs`, so the effect has to run again.', vars: { 'list before': "['cats']", 'list now': "['dogs']", [key]: 'cats' } },
            { at: 'chat.leave();', say: 'The **old** cleanup runs first. It still belongs to `cats`, so it leaves the right room.', vars: { room: "'cats' (old one)", [key]: 'none' } },
            { at: 'connect(room, setLast)', say: 'Now the setup runs with the new room. There is always one connection, never two.', vars: { room: "'dogs'", [key]: 'dogs' } },
          ];
        }
        if (event === NAME) {
          return [
            { at: 'return <p>', say: 'The person changes their name. React draws the screen again and shows the new name.', vars: { name: "'Bo'", room: "'cats'", 'open connections': 'cats' } },
            { at: '}, [room]);', say: 'React compares the list. The room is the same, so it skips the effect. The connection stays open, and no message is missed.', vars: { 'list before': "['cats']", 'list now': "['cats']", [key]: 'cats' } },
          ];
        }
        if (event === CLOSED) {
          return [
            { at: 'export default function', say: 'The person goes back. React takes `ChatRoom` off the screen.', vars: { [key]: 'cats' } },
            { at: 'chat.leave();', say: 'React calls the cleanup one last time. The connection is closed, and nothing keeps running in the background.', vars: { [key]: 'none' } },
          ];
        }
        const first: { at: string; say: string; vars: Record<string, string> }[] = [
          { at: 'return <p>', say: 'React draws the screen first. The person already sees “No messages yet”. The effect hasn’t run.', vars: { room: "'cats'", [key]: 'none' } },
          { at: 'connect(room, setLast)', say: 'After drawing, React runs the **setup**. It connects to the room.', vars: { room: "'cats'", [key]: 'cats' } },
        ];
        if (event === OPENED) {
          return [...first, { at: 'return () => {', say: 'The setup gives React a function: the **cleanup**. React keeps it for later. It doesn’t run now.', vars: { [key]: 'cats', cleanup: 'saved for later' } }];
        }
        return [
          ...first,
          { at: 'chat.leave();', say: 'You are developing with `StrictMode`. React now tests you: it runs the cleanup right away, as if the screen had closed.', vars: { [key]: 'none' } },
          { at: 'connect(room, setLast)', say: 'And it runs the setup again. With a good cleanup you end up with one connection, as if nothing had happened. With a missing one, you would now see two.', vars: { room: "'cats'", [key]: 'cats' } },
        ];
      },
      View: LinesView,
      more: {
        title: 'The three kinds of lists',
        body: '`[room]`: run again when the room changes. `[]`: run once when the screen opens. No list at all: run after **every** draw, which is rarely what you want. Rule: every prop or state you use inside belongs in the list. The React linter (a tool that reads your code and warns you) checks that.',
      },
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'A weather screen. There is also a notes field on the same screen, and typing in it draws `Weather` again.',
      code: `
function Weather({ city }) {
  const [note, setNote] = useState('');

  useEffect(() => {
    console.log('start ' + city);
    return () => console.log('stop ' + city);
  }, [city]);

  return <input value={note}
    onChange={(e) => setNote(e.target.value)} />;
}`,
      questions: [
        {
          ask: 'The city goes from Rome to Oslo. What is printed?',
          right: 1,
          options: [
            ['start Oslo, stop Rome', 'React always cleans up the old one first. Otherwise both would run for a moment.'],
            ['stop Rome, start Oslo', 'First the old cleanup, with the old city. Then the new setup, with the new city.'],
            ['stop Oslo, start Oslo', 'The cleanup was made when the city was Rome. It still remembers Rome.'],
          ],
        },
        {
          ask: 'Someone types “hi” in the notes field. What is printed?',
          right: 2,
          options: [
            ['stop Rome, start Rome, two times', 'That would happen without the list. Here the list says: only when `city` changes.'],
            ['start Rome, two times', 'Typing draws the component again, but drawing isn’t enough to run this effect.'],
            ['Nothing', '`city` is still the same, so React skips the effect.'],
          ],
        },
        {
          ask: 'You delete `, [city]`, so there is no list at all. Someone types “hi” again. What is printed?',
          right: 0,
          options: [
            ['stop Rome, start Rome, two times', 'Without a list the effect runs after every draw. Two letters, two draws.'],
            ['Nothing, no list means “only once”', 'An **empty** list `[]` means once. **No** list means after every draw.'],
            ['An error, the list is required', 'React accepts it without a word. That makes this mistake easy to miss.'],
          ],
        },
        {
          ask: 'The screen opens for the first time on your computer, with `StrictMode` on. What is printed?',
          right: 2,
          options: [
            ['start Rome', 'That is what people get in the finished app. In development, `StrictMode` adds one extra round.'],
            ['start Rome, start Rome', 'React never starts twice without a stop in between.'],
            ['start Rome, stop Rome, start Rome', 'One extra stop and start, to test that your cleanup really undoes your setup.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A photo frame shows the next photo every few seconds. You can change the speed. Fill the gaps, then try **Fast** and **Slow** in the preview.',
      file: 'PhotoFrame.jsx',
      lang: 'jsx',
      code: `
import { useEffect, useState } from 'react';

export default function PhotoFrame({ seconds }) {
  const [photo, setPhoto] = useState(1);

  useEffect(() => {
    const id = setInterval(() => {
      setPhoto((old) => old + 1);
    }, seconds * 1000);

    return () => [[stop]];
  }, [[list]]);

  return <p>Photo {photo}</p>;
}`,
      gaps: {
        stop: {
          answer: 'clearInterval(id)',
          alts: ['clearTimeout(id)'],
          hint: 'The setup started a timer with `setInterval`. Its partner stops it, and needs the `id`.',
          say: (v) => (/^clearInterval(\(\))?$/.test(v) ? 'Right function. Now call it, and tell it **which** timer to stop.' : /^setInterval/.test(v) ? 'That starts another one. Which function stops a timer?' : undefined),
        },
        list: {
          answer: '[seconds]',
          hint: 'Which prop does the effect use? When that changes, the timer must start again. Write it between square brackets.',
          say: (v) =>
            v === '[]'
              ? 'An empty list means: once, when the screen opens. Then the speed button changes nothing.'
              : v === 'seconds'
                ? 'It has to be a list. Put square brackets around it.'
                : /photo/.test(v)
                  ? 'The effect doesn’t read `photo`. Only list what it reads from the component.'
                  : undefined,
        },
      },
      wrong: { stop: 'clearInterval(id)', list: '[]' },
      run: {
        env: 'web',
        preview: `
function Preview() {
  const [seconds, setSeconds] = React.useState(2);
  return (
    <div>
      <PhotoFrame seconds={seconds} />
      <button onClick={() => setSeconds(0.5)}>Fast</button>
      <button onClick={() => setSeconds(2)}>Slow</button>
      <p className="soft">Next photo every {seconds} seconds</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'It shows a new photo every 2 seconds',
            run: async (t) => {
              await t.render('default', { seconds: 2 });
              await t.advance(6000);
              const text = await t.text();
              t.expect(text === 'Photo 4', `After 6 seconds it says “${text}”. It should say “Photo 4”.`);
            },
          },
          {
            name: 'A new speed works, and the old timer stops',
            run: async (t) => {
              await t.render('default', { seconds: 2 });
              await t.render('default', { seconds: 1 });
              await t.advance(4000);
              const text = await t.text();
              t.expect(text !== 'Photo 3', 'We changed the speed to 1 second, but it still uses 2 seconds. The effect didn’t run again.');
              t.expect(text !== 'Photo 7', 'It went too fast: the old timer and the new timer both count. Stop the old one in the cleanup.');
              t.expect(text === 'Photo 5', `At 1 photo per second, after 4 seconds it says “${text}”. It should say “Photo 5”.`);
            },
          },
          {
            name: 'No timer is left when the screen closes',
            run: async (t) => {
              await t.render('default', { seconds: 2 });
              await t.unmount();
              const left = await t.timers();
              t.expect(left === 0, 'The screen is closed, but the timer still runs. Stop it in the cleanup.');
            },
          },
        ],
      },
      passed: 'Right. A new speed stops the old timer and starts a new one. And when the frame is gone, nothing keeps ticking.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'Write a `WalkieTalkie`. `radio.join(channel, hear)` is given to you. It calls `hear(text)` when someone talks, and gives back a link. `link.leave()` stops it. Join the `channel` from the props, and show the last text in a `<p>`. When the channel changes or the screen closes, leave. When only `name` changes, stay connected.',
      file: 'WalkieTalkie.jsx',
      starter: `import { useEffect, useState } from 'react';

export default function WalkieTalkie({ channel, name }) {
  // 1. remember the last text, starting with 'Silence'

  // 2. join the channel, and leave it again

  return (
    <div>
      <h2>{name}, channel {channel}</h2>
      <p>Silence</p>
    </div>
  );
}
`,
      answer: `import { useEffect, useState } from 'react';

export default function WalkieTalkie({ channel, name }) {
  const [text, setText] = useState('Silence');

  useEffect(() => {
    const link = radio.join(channel, setText);
    return () => link.leave();
  }, [channel]);

  return (
    <div>
      <h2>{name}, channel {channel}</h2>
      <p>{text}</p>
    </div>
  );
}
`,
      alts: [
        `import React from 'react';
const WalkieTalkie = (props) => {
  const { channel, name } = props;
  const [heard, setHeard] = React.useState([]);
  React.useEffect(() => {
    const hear = (text) => { setHeard((old) => [...old, text]); };
    const { leave } = radio.join(channel, hear);
    return leave;
  }, [channel]);
  return <><h2>{name}, channel {channel}</h2><p>{heard.length ? heard[heard.length - 1] : 'Silence'}</p></>;
};
export default WalkieTalkie;`,
      ],
      wrong: [
        `import { useEffect, useState } from 'react';
export default function WalkieTalkie({ channel, name }) {
  const [text, setText] = useState('Silence');
  useEffect(() => {
    radio.join(channel, setText);
  }, [channel]);
  return <div><h2>{name}, channel {channel}</h2><p>{text}</p></div>;
}`,
        `import { useEffect, useState } from 'react';
export default function WalkieTalkie({ channel, name }) {
  const [text, setText] = useState('Silence');
  useEffect(() => {
    const link = radio.join(channel, setText);
    return () => link.leave();
  }, []);
  return <div><h2>{name}, channel {channel}</h2><p>{text}</p></div>;
}`,
        `import { useEffect, useState } from 'react';
export default function WalkieTalkie({ channel, name }) {
  const [text, setText] = useState('Silence');
  useEffect(() => {
    const link = radio.join(channel, setText);
    return () => link.leave();
  });
  return <div><h2>{name}, channel {channel}</h2><p>{text}</p></div>;
}`,
      ],
      hints: [
        'Start with the state: `const [text, setText] = useState(\'Silence\');` and show `{text}` in the `<p>`.',
        'Join inside an effect and keep the link: `const link = radio.join(channel, setText);`',
        'Give React a way to stop it: `return () => link.leave();`',
        'The effect uses `channel`, so the list at the end is `[channel]`. It doesn’t use `name`, so leave that out.',
      ],
      run: {
        env: 'web',
        support: `
const radio = {
  open: [],
  joins: 0,
  join(channel, hear) {
    const link = { channel, hear, leave: () => { radio.open = radio.open.filter((one) => one !== link); } };
    radio.joins += 1;
    radio.open.push(link);
    return link;
  },
};
const talk = (text) => radio.open.forEach((link) => link.hear(text + ' on ' + link.channel));`,
        preview: `
function Preview() {
  const [channel, setChannel] = React.useState(1);
  const [, look] = React.useState(0);
  React.useEffect(() => {
    const id = setInterval(() => look((n) => n + 1), 300);
    return () => clearInterval(id);
  }, []);
  return (
    <div>
      <WalkieTalkie channel={channel} name="Kim" />
      <button onClick={() => setChannel((old) => old + 1)}>Next channel</button>
      <button onClick={() => talk('Hello')}>Someone talks</button>
      <p className="soft">Open links: {radio.open.map((link) => link.channel).join(', ') || 'none'}</p>
    </div>
  );
}`,
        checks: [
          {
            name: 'It joins the channel and shows what it hears',
            run: async (t) => {
              await t.render('default', { channel: 4, name: 'Kim' });
              const open = await t.eval('radio.open.map((link) => link.channel)');
              t.expect(String(open) === '4', open && String(open) ? `It joined channel ${String(open)}. It should join channel 4, one time.` : 'It didn’t join any channel. Call radio.join in an effect.');
              await t.eval("talk('Hello')");
              const text = await t.text('p');
              t.expect(text === 'Hello on 4', `Someone said “Hello on 4”, but the screen says “${text}”.`);
            },
          },
          {
            name: 'A new channel leaves the old one',
            run: async (t) => {
              await t.render('default', { channel: 4, name: 'Kim' });
              await t.render('default', { channel: 7, name: 'Kim' });
              const open = String(await t.eval('radio.open.map((link) => link.channel)'));
              t.expect(open !== '4', 'The channel is now 7, but it is still on 4. The effect didn’t run again. Check the list at the end.');
              t.expect(open !== '4,7', 'It is on channel 4 and on channel 7 now, and hears both. Leave the old one in the cleanup.');
              t.expect(open === '7', `After switching from 4 to 7, these channels are open: ${open || 'none'}. It should be only 7.`);
            },
          },
          {
            name: 'A new name doesn’t reconnect',
            run: async (t) => {
              await t.render('default', { channel: 4, name: 'Kim' });
              await t.render('default', { channel: 4, name: 'Lee' });
              const joins = await t.eval('radio.joins');
              t.expect(joins === 1, `Only the name changed, but it joined ${String(joins)} times. People would miss messages. Tell React which value the effect depends on.`);
            },
          },
          {
            name: 'Closing the screen leaves the channel',
            run: async (t) => {
              await t.render('default', { channel: 4, name: 'Kim' });
              t.expect((await t.eval('radio.joins')) !== 0, 'It never joined, so there is nothing to leave yet.');
              await t.unmount();
              const open = await t.eval('radio.open.length');
              t.expect(open === 0, 'The screen is closed, but the radio is still connected. Return a cleanup function from the effect.');
            },
          },
        ],
      },
      passed: 'All checks pass. Join, leave, and the right list: that is a complete effect.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: { title: 'Close the photo with the Escape key', body: 'Pressing Escape now closes the photo and goes back one page. The listener is **cleaned up** when the photo closes.' },
      file: 'PhotoViewer.jsx',
      lang: 'jsx',
      diff: `
  function PhotoViewer({ photo, goBack }) {
+   useEffect(() => {
+     function onKey(event) {
+       if (event.key === 'Escape') goBack();
+     }
+     window.addEventListener('keydown', (e) => onKey(e));
+     return () => {
+       window.removeEventListener('keydown', (e) => onKey(e));
+     };
+   }, [goBack]);

    return <img src={photo.url} alt={photo.title} />;
  }`,
      bug: {
        line: 'removeEventListener',
        ask: 'There is a cleanup, but it doesn’t clean. Tap the line that fails.',
        why: '`(e) => onKey(e)` makes a **new function** each time you write it. The browser is asked to remove a function it has never seen, so it removes nothing.',
        miss: 'That line does its job. Compare what goes in with what comes out.',
        missAt: {
          'window.addEventListener': 'This line adds a listener, and that works. Now compare it with the line that should take it away.',
          '[goBack]': 'The list is right: the effect uses `goBack`.',
          "event.key === 'Escape'": 'This check is right. Only Escape should close the photo.',
          'return () => {': 'Good, there is a cleanup. But does the line inside it really remove something?',
        },
      },
      questions: [
        {
          ask: 'Someone opens and closes three photos. Then they press Escape on another page. What happens?',
          right: 0,
          options: [
            ['The app jumps back three pages', 'All three old listeners are still there. Each one calls `goBack`.'],
            ['Nothing, the photos are closed', 'The photos are gone from the screen, but their listeners live on `window`, outside React.'],
            ['The last photo opens again', 'The listeners only go back. They don’t open anything.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 1,
          options: [
            ['Change the list to `[]`', 'The listener is still never removed. Each photo you open adds one more.'],
            ['Use `onKey` itself in both lines', 'Now both lines talk about the very same function, so the browser can find it and remove it.'],
            ['Delete the cleanup, it does nothing anyway', 'Then the bug stays, and the next reader has no hint that something is missing.'],
          ],
        },
      ],
      takeaway: 'put your finger on the start, then on the stop, and ask: **“does it stop the same thing it started?”** The same function, the same id, the same connection.',
    },
  ],
  recap: {
    points: [
      'An effect runs after drawing. Use it to connect to something outside React.',
      'Return a cleanup that undoes the setup. React runs it before the next setup, and when the screen closes.',
      'List every prop and state the effect uses. `[]` means once, no list means after every draw.',
      'In development, `StrictMode` does start, stop, start. If that breaks something, your cleanup is missing.',
    ],
    explain: {
      ask: 'A teammate says: “My effect runs twice when the page opens. React is broken, so I turned off StrictMode.” What do you say?',
      answer:
        'React does that on purpose, and only while we develop. It starts the effect, stops it, and starts it again, to check that our cleanup works. If two connections show up, we forgot to close the first one. In the real app the same bug would appear when someone leaves the screen and comes back. So let’s turn StrictMode on again and add the cleanup.',
    },
    sources: [
      { title: 'React docs: useEffect', url: 'https://react.dev/reference/react/useEffect' },
      { title: 'React docs: Synchronizing with effects', url: 'https://react.dev/learn/synchronizing-with-effects' },
      { title: 'React docs: StrictMode', url: 'https://react.dev/reference/react/StrictMode' },
    ],
  },
};
