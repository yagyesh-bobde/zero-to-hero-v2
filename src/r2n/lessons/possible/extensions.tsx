import { useState } from 'react';
import { Badge, Btn, Choice, cn, DataTable, Item, Note, Panel, Phone, Rich, type Tone } from '../../kit';
import type { Driver } from '../../engine/driver';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- small pictures ---------- */

function AppIcon({ name, letter, mine, onClick }: { name: string; letter: string; mine?: boolean; onClick?: () => void }) {
  const look = (
    <>
      <span aria-hidden className={cn('grid size-11 place-items-center rounded-xl border text-base font-semibold', mine ? 'border-info-line bg-info-bg text-info' : 'bg-muted text-soft')}>{letter}</span>
      <span className="text-xs leading-tight">{name}</span>
    </>
  );
  const box = 'grid w-[62px] justify-items-center gap-1 text-center';
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(box, 'rounded-xl')}>
      {look}
    </button>
  ) : (
    <div className={box}>{look}</div>
  );
}

/* ---------- watch ---------- */

type Os = 'iPhone' | 'Android';
type Place = 'web' | 'sheet' | 'small' | 'saved' | 'app';

function Watch({ done }: WatchProps) {
  const [os, setOs] = useState<Os>('iPhone');
  const [place, setPlace] = useState<Place>('web');
  const [seen, setSeen] = useState<Os[]>([]);
  const ios = os === 'iPhone';

  const change = (next: Os) => {
    setOs(next);
    setPlace('web');
  };
  const openApp = () => {
    setPlace('app');
    const all = [...new Set([...seen, os])];
    setSeen(all);
    if (all.length === 2) done();
  };

  const story: Record<Place, string> = {
    web: 'You read a recipe in the browser, and want to keep it. Press **Share**.',
    sheet: 'The phone asks: “Who can take a web link?” It shows the apps that said yes. Pick **Soup Box**.',
    small: 'The browser is still there, behind the sheet. This sheet is a **small program** that is shipped inside Soup Box. Soup Box itself is closed. Press **Save**.',
    saved: 'The small program put the link in the **shared box**, and ended. You are still in the browser. Soup Box doesn’t know anything yet. Now open it.',
    app: ios
      ? 'Soup Box starts and finds the link in the shared box. It saves the recipe, and only **then** takes the link out. Now try the same on **Android**.'
      : 'No small program here! Android opened **your own app** and gave it the link. The browser is behind it. If something bigger is shared, like a photo, you get a `content://` link. Copy the photo right away: that link stops working soon.',
  };
  const box = place === 'saved' ? '1 link' : 'empty';
  const running: [string, string, Tone | undefined][] = [
    ['Browser', place === 'app' ? 'Behind' : 'Running', place === 'app' ? undefined : 'good'],
    ['Soup Box, your app', place === 'app' ? 'Running' : 'Closed', place === 'app' ? 'good' : undefined],
    ['Its small share program', ios ? (place === 'small' ? 'Running' : place === 'saved' || place === 'app' ? 'Ended' : 'Not started') : 'Doesn’t exist', ios && place === 'small' ? 'good' : undefined],
    ['Shared box', ios ? box : 'Not needed', place === 'saved' ? 'info' : undefined],
  ];

  return (
    <div className="grid min-w-0 gap-5 sm:grid-cols-2">
      <div className="grid min-w-0 content-start gap-3">
        <Phone os={ios ? 'ios' : 'android'} label={os} height={300} title={place === 'app' ? 'Soup Box' : 'Browser'}>
          {place === 'app' ? (
            <>
              <Item title="Tomato soup" sub="New, from the browser" tone="good" />
              <Item title="Pea soup" sub="Saved in May" />
            </>
          ) : (
            <>
              <strong className="text-base">Tomato soup</strong>
              <span className="text-[13px] text-soft">Six tomatoes, one onion, some patience.</span>
              {place === 'saved' && <Item title="Saved" sub="You are still in the browser" tone="good" />}
              {(place === 'web' || place === 'saved') && (
                <Btn size="sm" className="mt-auto" variant={place === 'web' ? 'primary' : 'outline'} onClick={() => setPlace('sheet')} disabled={place === 'saved'}>
                  Share
                </Btn>
              )}
              {place === 'sheet' && (
                <div className="-mx-3 mt-auto -mb-3 grid gap-3 rounded-t-2xl border-t bg-card p-3 pb-7 shadow-lg">
                  <span className="text-center text-xs text-soft">Share to…</span>
                  <div className="flex justify-between">
                    <AppIcon name="Mail" letter="M" />
                    <AppIcon name="Soup Box" letter="S" mine onClick={ios ? () => setPlace('small') : openApp} />
                    <AppIcon name="Notes" letter="N" />
                  </div>
                </div>
              )}
              {place === 'small' && (
                <div className="-mx-3 mt-auto -mb-3 grid gap-2.5 rounded-t-2xl border-t border-info-line bg-info-bg p-3 pb-7 shadow-lg">
                  <strong className="text-info">Keep this soup?</strong>
                  <span className="truncate text-xs">soups.example/tomato</span>
                  <Btn size="sm" variant="primary" onClick={() => setPlace('saved')}>
                    Save
                  </Btn>
                </div>
              )}
            </>
          )}
        </Phone>
        <div className="flex min-h-10 justify-center">
          {place === 'saved' && (
            <Btn variant="primary" onClick={openApp}>
              Open Soup Box
            </Btn>
          )}
          {place === 'app' && <Btn onClick={() => setPlace('web')}>Back to the browser</Btn>}
        </div>
      </div>
      <div className="grid min-w-0 content-start gap-4">
        <Choice label="Which phone?" options={['iPhone', 'Android'] as const} value={os} onChange={change} />
        <Note live tone={place === 'app' ? 'good' : 'plain'} className="min-h-[146px] sm:min-h-[122px]">
          <Rich>{story[place]}</Rich>
        </Note>
        <Panel title="Programs on this phone">
          <ul className="grid gap-2 text-sm">
            {running.map(([name, state, tone]) => (
              <li key={name} className="flex items-center justify-between gap-3">
                <span>{name}</span>
                <Badge tone={tone}>{state}</Badge>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <div className="grid min-w-0 gap-2 sm:col-span-2">
        <span className="text-sm font-medium">More small programs that an iPhone app can bring along</span>
        <DataTable
          label="Small programs an iPhone app can have"
          head={['Name', 'What the person sees']}
          rows={[
            ['Widget', 'A picture of your app on the home screen'],
            ['Notification service', 'A photo in a push, or a secret message made readable'],
            ['Keyboard', 'Your own keyboard, in almost every app (not for passwords)'],
            ['Content blocker', 'Web pages in Safari without adverts'],
            ['App Clip', 'A tiny version of your app that opens without installing it'],
          ]}
        />
      </div>
    </div>
  );
}

/* ---------- write ---------- */

const SUPPORT = `
// The shared box. On a phone, a small native module reads it.
const box = {
  items: [{ id: 'a1', url: 'soups.example/tomato' }],
  async list() { return box.items.map((item) => ({ ...item })); },
  async remove(id) { box.items = box.items.filter((item) => item.id !== id); },
};
// The server. It needs a moment, and it can fail.
const server = { calls: [], broken: [], offline: false, onCall: null };
async function upload(item) {
  server.calls.push(item.id);
  await new Promise((resolve) => setTimeout(resolve, 300));
  if (server.offline || server.broken.includes(item.id)) throw new Error('No connection');
}
`;

/** Lets waiting uploads finish, one after the other. */
const settle = async (t: Driver) => {
  for (let i = 0; i < 12; i += 1) await t.advance(100);
};
const comeBack = async (t: Driver) => {
  await t.eval("(phone.setAppState('active'), 0)");
  await settle(t);
};
const leave = (t: Driver) => t.eval("(phone.setAppState('background'), 0)");
const calls = async (t: Driver, id: string) => Number(await t.eval(`server.calls.filter((call) => call === '${id}').length`));
const inBox = async (t: Driver, id: string) => Boolean(await t.eval(`box.items.some((item) => item.id === '${id}')`));

const HEAD = `import { useEffect, useRef, useState } from 'react';
import { AppState, Text, View } from 'react-native';
`;

/* ---------- lesson ---------- */

export const lesson: Lesson = {
  id: 'extensions',
  goal: 'explain what happens after “Share to…” on both phones, and pick up shared things in JS without losing any.',
  words: [
    ['Extension', 'iPhone: a small separate program, shipped inside your app. The phone starts it for one job, and ends it soon after.'],
    ['Target', 'One thing that Xcode can build. Your app is a target. Each extension is another one.'],
    ['Share sheet', 'The panel with apps that comes up when you press “Share”.'],
    ['App Group', 'iPhone: a shared box that your app and its extensions can both open.'],
    ['Intent filter', 'Android: lines in the manifest that say what your app can take.'],
    ['`content://` link', 'Android: a link to a file in another app. You may read it only for a short time.'],
    ['Direct Share', 'Android: a row with people or folders from your app, at the top of the share sheet.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Share a recipe',
      intro: 'Save a recipe from the browser into an app called **Soup Box**. Press **Share** in the phone and follow it to the end. Then choose **Android**, and do it again.',
      View: Watch,
      takeaway: 'Same button, two different ways. An iPhone starts a **small separate program** and your app stays closed. Android opens **your own app** and hands it the thing.',
      simulated: 'This is a model with made-up apps. A real share sheet shows more apps, and the phone decides their order.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'This is the small program on iPhone. An agent will write it, and you should be able to **read** it. It has one job: put the link in the shared box, and go away.',
      file: 'ShareViewController.swift',
      lang: 'swift',
      code: `
class ShareViewController: UIViewController {
  override func viewDidLoad() {
    super.viewDidLoad()
    let items = extensionContext?.inputItems as? [NSExtensionItem]
    let thing = items?.first?.attachments?.first
    guard let thing else { return finish() }

    thing.loadItem(forTypeIdentifier: UTType.url.identifier) { data, _ in
      if let url = data as? URL { self.save(url) }
      self.finish()
    }
  }

  func save(_ url: URL) {
    let box = UserDefaults(suiteName: "group.com.example.soup")
    var inbox = box?.stringArray(forKey: "inbox") ?? []
    inbox.append(url.absoluteString)
    box?.set(inbox, forKey: "inbox")
  }

  func finish() {
    extensionContext?.completeRequest(returningItems: nil)
  }
}`,
      controls: { what: choice('What happens?', ['The link arrives', 'The link can’t be read']) },
      frames: ({ what }) => {
        const start = [
          { at: 'func viewDidLoad', say: 'The person picked our app in the share sheet. iOS starts this small program. We were in the list because our `Info.plist` has a rule: “I take one web link”.', vars: { 'small program': 'running', 'Soup Box': 'closed' } },
          { at: 'extensionContext?.inputItems', say: 'The `extensionContext` is our only door to the outside. It holds the things that were shared.', vars: { 'small program': 'running', 'Soup Box': 'closed' } },
          { at: 'thing.loadItem', say: 'We ask for the web link. The answer comes a moment later, so the part in `{ }` runs then.', vars: { 'small program': 'waiting', 'Soup Box': 'closed' } },
        ];
        const end = (inbox: string) => [
          { at: 'self.finish()', say: inbox === '1 link' ? 'The job is done, so we say so.' : 'We **always** finish, also when something went wrong. If we forget, the sheet stays open and the person is stuck.', vars: { 'small program': 'ending', inbox } },
          { at: 'completeRequest', say: 'iOS closes the sheet, and soon it ends our program. Soup Box was closed the whole time. It finds the inbox when it opens.', vars: { 'small program': 'ended', 'Soup Box': 'closed', inbox } },
        ];
        if (what !== 'The link arrives') return [...start, { at: 'if let url', say: 'There is no link in `data`. So we skip `save`. Nothing wrong gets into the box.', vars: { 'small program': 'running', inbox: 'empty' } }, ...end('empty')];
        return [
          ...start,
          { at: 'if let url', say: 'The link is here. We save it.', vars: { 'small program': 'running', url: 'soups.example/tomato' } },
          { at: 'UserDefaults(suiteName', say: 'We open the shared box, the **App Group**. The normal storage of Soup Box is out of reach: this is a different program.', vars: { 'small program': 'running', inbox: 'empty' } },
          { at: 'inbox.append', say: 'We **add** the link to the list. There may be others that Soup Box hasn’t picked up yet.', vars: { 'small program': 'running', inbox: '1 link' } },
          { at: 'box?.set', say: 'The list goes back in the box. We don’t upload here. That is work for the app, which has more time and memory.', vars: { 'small program': 'running', inbox: '1 link' } },
          ...end('1 link'),
        ];
      },
      more: {
        title: 'What does a second program cost?',
        body: 'It has its **own bundle ID**, like `com.example.soup.share`, and its **own provisioning profile**. The App Group must be switched on for both. Give it the same version numbers as the app, or Xcode complains. It makes the app bigger, and it is one more thing to test on a real phone. It also needs a rule in its `Info.plist` that says what it takes. The rule below means: at most one web link. While testing, people write `TRUEPREDICATE` there, which means “everything”. Apple rejects apps that still have it.',
        lang: 'xml',
        code: `<key>NSExtensionActivationRule</key>
<dict>
  <key>NSExtensionActivationSupportsWebURLWithMaxCount</key>
  <integer>1</integer>
</dict>`,
      },
      simulated: 'Swift can’t run in a browser. We show the lines in the order they would run. The `import` lines are left out.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'On **Android**, Tom shares a photo from his gallery to your app. Your app was closed. What starts?',
          right: 2,
          options: [
            ['A small share program with its own short life', 'That is the iPhone way. Android has no such thing for sharing.'],
            ['Nothing, until Tom opens your app', 'On iPhone the photo would wait in the shared box. Android doesn’t wait.'],
            ['Your whole app, with your `MainActivity`', 'The share is an **intent**, a message to open a screen of your app. React starts as always, and the photo comes along.'],
          ],
        },
        {
          ask: 'The iPhone rule of your extension says “at most 1 web link”. Tom marks **three photos** and presses Share. What does he see?',
          right: 0,
          options: [
            ['Your app isn’t in the list', 'iOS compares the shared things with your rule, and leaves you out. If people say “your app is missing”, look at this rule first.'],
            ['Your app is there, and shows an error', 'You don’t even get started. That is good: nobody sees an app that can’t help.'],
            ['Your app is there, and gets one of the photos', 'A photo isn’t a web link. iOS doesn’t cut the list to make it fit.'],
          ],
        },
        {
          ask: 'An agent builds the share sheet with **React Native inside the extension**. It works in the simulator. On real iPhones the sheet sometimes disappears by itself. What is the first thing to check?',
          right: 1,
          options: [
            ['The internet connection', 'A slow network makes you wait. It doesn’t make the sheet disappear.'],
            ['The memory it uses', 'An extension gets much less memory than an app, and iOS ends it when it takes too much. The simulator doesn’t show this. React Native’s docs say 120 MB for share extensions. Apple’s docs give no number.'],
            ['The app icon', 'iOS uses the icon of your app. It has nothing to do with it.'],
          ],
        },
        {
          ask: 'The boss wants: after “Save”, the iPhone jumps into Soup Box. What do Apple’s docs say?',
          right: 1,
          options: [
            ['That is normal. Call `open(url)` in the extension', 'The function is there, but the docs name only two kinds of extension that may use it. Share isn’t one of them.'],
            ['It isn’t supported for share extensions', 'Some libraries do it with a trick. Expo’s docs warn that it is not officially supported and may stop working. Plan for “save now, open later”.'],
            ['It works if both have the same App Group', 'The group shares **data**. It doesn’t give the right to open an app.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'Now Android. **Leaf Finder** tells you the name of a plant, and wants to be in the share sheet for **every kind of photo**. No second program is needed, only a few lines in the manifest. The action for “share” has the short name `SEND`. And other apps must be allowed to open this screen.',
      file: 'AndroidManifest.xml',
      lang: 'xml',
      code: `
<activity
  android:name=".MainActivity"
  android:launchMode="singleTask"
  android:exported="[[open]]">
  <intent-filter>
    <action android:name="android.intent.action.[[action]]" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="[[type]]" />
  </intent-filter>
</activity>`,
      gaps: {
        open: {
          answer: 'true',
          hint: '`exported` answers this question: may other apps open this screen? `true` or `false`.',
          say: (v) => (v === 'false' ? 'Then only your own app may open it. The gallery is another app.' : v !== 'true' && v.toLowerCase() === 'true' ? 'Right word. Android wants small letters.' : /^yes$/i.test(v) ? 'Right idea. Android writes yes as `true`.' : undefined),
        },
        action: {
          answer: 'SEND',
          hint: 'The short name is in the text above. It is about sending, seen from the other app.',
          say: (v) => (v === 'SEND_MULTIPLE' ? 'That one is for several things at once. It needs its own filter. We start with one photo.' : v === 'VIEW' ? '`VIEW` is for opening links. Sharing has another name.' : v.toUpperCase() === 'SHARE' ? 'You would think so! Android calls it `SEND`.' : v.toUpperCase() === 'SEND' ? 'Right word. Android wants it in capital letters.' : v === 'ACTION_SEND' ? 'That is its name in Kotlin. In the manifest you leave out `ACTION_`.' : undefined),
        },
        type: {
          answer: 'image/*',
          hint: 'Two parts with a `/` between them: what it is, and which kind. A star means “any kind”.',
          say: (v) => (v === '*/*' ? 'That says “I take everything”. Then you are in the list for songs and contacts too, and can’t help.' : /^image\/(png|jpe?g)$/.test(v) ? 'That is only one kind of photo. A star takes all kinds.' : /^(photo|picture|images|img|pic)/i.test(v) ? 'Android’s word for photos is `image`.' : v === 'image' ? 'Good start. Now add the second part: any kind.' : undefined),
        },
      },
      wrong: { open: 'true', action: 'SHARE', type: '*/*' },
      View: ({ right, passed }) => {
        const listed = right.open && right.action;
        return (
          <Phone os="android" title="Gallery" label="Android share sheet" height={304}>
            <div role="img" aria-label="A photo of a leaf" className="grid flex-1 place-items-center rounded-xl bg-good-bg">
              <span className="h-14 w-9 rotate-45 rounded-tl-full rounded-br-full border border-good-line bg-good/40" />
            </div>
            <div className="-mx-3 -mb-3 grid gap-2.5 rounded-t-2xl border-t bg-card p-3 pb-7">
              <span className="text-center text-xs text-soft">{passed ? 'Leaf Finder is in the list' : listed && right.type === false ? 'For which files?' : 'Leaf Finder is missing'}</span>
              <div className="flex justify-around">
                <AppIcon name="Mail" letter="M" />
                {passed ? <AppIcon name="Leaf Finder" letter="L" mine /> : <AppIcon name="Notes" letter="N" />}
              </div>
            </div>
          </Phone>
        );
      },
      passed: 'Leaf Finder is in the list. Two things to know: the photo comes as a `content://` link, so **copy it at once**. And `Linking` in React Native doesn’t tell you about shares, so a little native code or a library must pass it to JS.',
      simulated: 'We compare your words with the right ones. The share sheet is a drawing.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'The app side. Shared links wait in the box. Write `Inbox`: empty the box when the screen **opens**, and each time the app becomes **active** again. For each item: `await upload(item)`, then `await box.remove(item.id)`, then show its `url` in a `Text`, under the earlier ones. If an upload **fails**, leave that item in the box and go on with the next one. Never upload an item twice, even if the app becomes active while an upload is still running. Stop listening when the screen closes.',
      file: 'Inbox.jsx',
      starter: `${HEAD}
// Given to you:
//   await box.list()       [{ id: 'a1', url: '...' }, ...]
//   await box.remove(id)
//   await upload(item)     throws an error when it fails
// The phone tells you when the app is active again:
//   const sub = AppState.addEventListener('change', (next) => {
//     // next is 'active', 'inactive' or 'background'
//   });
//   sub.remove()           stops listening

export default function Inbox() {
  const [saved, setSaved] = useState([]);

  // empty the box now, and when the app is active again

  return (
    <View>
      {saved.map((url) => <Text key={url}>{url}</Text>)}
    </View>
  );
}
`,
      answer: `${HEAD}
export default function Inbox() {
  const [saved, setSaved] = useState([]);
  const busy = useRef(false);

  useEffect(() => {
    const emptyBox = async () => {
      if (busy.current) return;
      busy.current = true;
      for (const item of await box.list()) {
        try {
          await upload(item);
          await box.remove(item.id);
          setSaved((old) => [...old, item.url]);
        } catch {
          // It stays in the box. We try again next time.
        }
      }
      busy.current = false;
    };

    emptyBox();
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') emptyBox();
    });
    return () => sub.remove();
  }, []);

  return (
    <View>
      {saved.map((url) => <Text key={url}>{url}</Text>)}
    </View>
  );
}
`,
      alts: [
        `import * as React from 'react';
import { Text, useAppState } from 'react-native';

const working = new Set();

async function handle(item, onSaved) {
  if (working.has(item.id)) return;
  working.add(item.id);
  try {
    await upload(item);
    await box.remove(item.id);
    onSaved(item.url);
  } catch (error) {
    console.log('Next time', item.id);
  } finally {
    working.delete(item.id);
  }
}

export default function Inbox() {
  const [saved, setSaved] = React.useState([]);
  const appState = useAppState();
  React.useEffect(() => {
    if (appState !== 'active') return;
    box.list().then((items) => items.forEach((item) => handle(item, (url) => setSaved((old) => old.concat(url)))));
  }, [appState]);
  return <>{saved.map((url, i) => <Text key={i}>{url}</Text>)}</>;
}
`,
      ],
      wrong: [
        `${HEAD}
export default function Inbox() {
  const [saved, setSaved] = useState([]);
  const busy = useRef(false);
  useEffect(() => {
    const emptyBox = async () => {
      if (busy.current) return;
      busy.current = true;
      for (const item of await box.list()) {
        try {
          await upload(item);
          await box.remove(item.id);
          setSaved([...saved, item.url]);
        } catch {}
      }
      busy.current = false;
    };
    emptyBox();
    const sub = AppState.addEventListener('change', (next) => { if (next === 'active') emptyBox(); });
    return () => sub.remove();
  }, []);
  return <View>{saved.map((url) => <Text key={url}>{url}</Text>)}</View>;
}
`,
        `${HEAD}
export default function Inbox() {
  const [saved, setSaved] = useState([]);
  useEffect(() => {
    const emptyBox = async () => {
      for (const item of await box.list()) {
        await box.remove(item.id);
        try {
          await upload(item);
          setSaved((old) => [...old, item.url]);
        } catch {}
      }
    };
    emptyBox();
    const sub = AppState.addEventListener('change', (next) => { if (next === 'active') emptyBox(); });
    return () => sub.remove();
  }, []);
  return <View>{saved.map((url) => <Text key={url}>{url}</Text>)}</View>;
}
`,
        `${HEAD}
export default function Inbox() {
  const [saved, setSaved] = useState([]);
  useEffect(() => {
    const emptyBox = async () => {
      for (const item of await box.list()) {
        try {
          await upload(item);
          await box.remove(item.id);
          setSaved((old) => [...old, item.url]);
        } catch {}
      }
    };
    emptyBox();
    const sub = AppState.addEventListener('change', (next) => { if (next === 'active') emptyBox(); });
    return () => sub.remove();
  }, []);
  return <View>{saved.map((url, i) => <Text key={i}>{url}</Text>)}</View>;
}
`,
        `${HEAD}
export default function Inbox() {
  const [saved, setSaved] = useState([]);
  const busy = useRef(false);
  useEffect(() => {
    const emptyBox = async () => {
      if (busy.current) return;
      busy.current = true;
      try {
        for (const item of await box.list()) {
          await upload(item);
          await box.remove(item.id);
          setSaved((old) => [...old, item.url]);
        }
      } catch {}
      busy.current = false;
    };
    emptyBox();
    const sub = AppState.addEventListener('change', (next) => { if (next === 'active') emptyBox(); });
    return () => sub.remove();
  }, []);
  return <View>{saved.map((url) => <Text key={url}>{url}</Text>)}</View>;
}
`,
        `${HEAD}
export default function Inbox() {
  const [saved, setSaved] = useState([]);
  useEffect(() => {
    const emptyBox = async () => {
      for (const item of await box.list()) {
        try {
          await upload(item);
          await box.remove(item.id);
          setSaved((old) => [...old, item.url]);
        } catch {}
      }
    };
    emptyBox();
  }, []);
  return <View>{saved.map((url) => <Text key={url}>{url}</Text>)}</View>;
}
`,
      ],
      hints: [
        'Write one async function, `emptyBox`, inside a `useEffect` with `[]`. Call it once there, and again from an `AppState` listener when the new state is `active`.',
        'Go through the items with `for (const item of await box.list())`. Put `try { … } catch { }` **inside** the loop, so one failure doesn’t stop the others.',
        'The order matters: first `upload`, then `remove`. If you remove first and the upload fails, the link is lost. Last: `setSaved((old) => [...old, item.url])`, so the earlier links stay on the screen.',
        'Against doing it twice: `const busy = useRef(false)`. If `busy.current` is true, return. Set it to `true` at the start and to `false` at the end.',
      ],
      run: {
        env: 'rn',
        support: SUPPORT,
        preview: `
import * as RN from 'react-native';
function Empty() { return null; }
const MORE = ['soups.example/pea', 'soups.example/onion', 'soups.example/leek', 'soups.example/corn', 'soups.example/bean'];
function Preview() {
  const [away, setAway] = React.useState(false);
  const [offline, setOffline] = React.useState(false);
  const [, tick] = React.useReducer((n) => n + 1, 0);
  const next = React.useRef(0);
  React.useEffect(() => {
    const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
  }, []);
  const button = (label, run, light) => (
    <RN.Pressable key={label} accessibilityRole="button" onPress={run} style={{ backgroundColor: light ? '#fff' : '#18181b', borderWidth: 1, borderColor: light ? '#a1a1aa' : '#18181b', borderRadius: 12, padding: 12, alignItems: 'center' }}>
      <RN.Text style={{ color: light ? '#18181b' : '#fff', fontWeight: '600', fontSize: 13 }}>{label}</RN.Text>
    </RN.Pressable>
  );
  const share = () => {
    const url = MORE[next.current % MORE.length];
    next.current += 1;
    box.items.push({ id: 'n' + next.current, url: next.current > MORE.length ? url + '/' + next.current : url });
    tick();
  };
  return (
    <RN.View style={{ flex: 1, backgroundColor: '#f4f4f5', paddingTop: 52, paddingHorizontal: 14, paddingBottom: 24 }}>
      <RN.Text style={{ fontSize: 22, fontWeight: '700', color: '#18181b' }}>Soup Box</RN.Text>
      <RN.Text style={{ fontSize: 12, color: '#52525b', marginTop: 2, marginBottom: 10 }}>{'Waiting in the shared box: ' + box.items.length}</RN.Text>
      <RN.View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 14, height: 150, overflow: 'hidden' }}>
        {typeof Inbox === 'function' ? <Inbox /> : null}
      </RN.View>
      <RN.View style={{ flex: 1 }} />
      <RN.View style={{ gap: 8 }}>
        {button(offline ? 'Internet is off. Turn it on' : 'Turn the internet off', () => { server.offline = !offline; setOffline(!offline); }, true)}
        {button('Go to the browser', () => { setAway(true); phone.setAppState('background'); })}
      </RN.View>
      {away && (
        <RN.View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#dbe4ea', paddingTop: 70, paddingHorizontal: 18, gap: 12 }}>
          <RN.Text style={{ fontSize: 20, fontWeight: '700', color: '#18181b' }}>Browser</RN.Text>
          <RN.Text style={{ fontSize: 13, color: '#3f3f46' }}>{'Waiting in the shared box: ' + box.items.length}</RN.Text>
          {button('Share a soup to Soup Box', share)}
          {button('Open Soup Box', () => { setAway(false); phone.setAppState('active'); }, true)}
        </RN.View>
      )}
    </RN.View>
  );
}`,
        checks: [
          {
            name: 'It empties the box when the screen opens',
            run: async (t) => {
              await t.render('default');
              await settle(t);
              t.expect((await calls(t, 'a1')) > 0, 'One link was waiting in the box, but nobody uploaded it.');
              t.expect((await t.text()).includes('soups.example/tomato'), `The link was uploaded. The screen says “${(await t.text()) || 'nothing at all'}”.`);
              t.expect(!(await inBox(t, 'a1')), 'The link was uploaded, but it is still in the box. Remove it, or it is sent again next time.');
            },
          },
          {
            name: 'It looks again when the app is active',
            run: async (t) => {
              await t.render('default');
              await settle(t);
              await leave(t);
              await t.eval("box.items.push({ id: 'b2', url: 'soups.example/pea' })");
              await comeBack(t);
              const text = await t.text();
              t.expect(text.includes('soups.example/pea'), 'The person shared a second link and came back. It isn’t on the screen.');
              t.expect(text.includes('soups.example/tomato'), 'The second link is on the screen, but the first one is gone. Your effect still sees the old, empty list. Write `setSaved((old) => [...old, item.url])`.');
            },
          },
          {
            name: 'A failed upload stays in the box, and the others go on',
            run: async (t) => {
              await t.eval("(server.broken.push('a1'), box.items.push({ id: 'b2', url: 'soups.example/pea' }))");
              await t.render('default');
              await settle(t);
              t.expect(await inBox(t, 'a1'), 'The upload failed, but the link is gone from the box. Now it is lost for ever.');
              const text = await t.text();
              t.expect(!text.includes('tomato'), 'The upload of the first link failed, but the screen shows it as saved.');
              t.expect(text.includes('soups.example/pea'), 'The first link failed, and the second one never got its turn.');
            },
          },
          {
            name: 'It tries the failed one again later',
            run: async (t) => {
              await t.eval('(server.offline = true, 0)');
              await t.render('default');
              await settle(t);
              await leave(t);
              await t.eval('(server.offline = false, 0)');
              await comeBack(t);
              t.expect((await t.text()).includes('soups.example/tomato'), 'The internet is back and the app is active again, but the link that failed was not sent.');
            },
          },
          {
            name: 'It never sends the same link twice',
            run: async (t) => {
              await t.render('default');
              await t.advance(100);
              await t.eval("(phone.setAppState('inactive'), 0)");
              await comeBack(t);
              const times = await calls(t, 'a1');
              t.expect(times > 0, 'The link was never uploaded.');
              t.expect(times === 1, `The app became active while the upload was still running. The link was sent ${times} times.`);
            },
          },
          {
            name: 'It stops listening when the screen closes',
            run: async (t) => {
              const before = Number(await t.eval('phone.listenerCount()'));
              await t.render('default');
              await settle(t);
              t.expect(Number(await t.eval('phone.listenerCount()')) > before, 'The screen doesn’t listen for the app state yet.');
              await t.render('Empty');
              t.expect(Number(await t.eval('phone.listenerCount()')) === before, 'The screen is closed, but its listener is still there. Remove it.');
            },
          },
        ],
      },
      passed: 'Nothing gets lost, and nothing is sent twice. Try it: go to the browser, share a few soups, turn the internet off, and come back. One gap is left: if the app is closed right after an upload, the link is still in the box. So send the `id` along, and let the server ignore one it already has.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Make sharing photos feel faster',
        body: 'On Android, copying a big photo into our app took a second. Now we **only remember where it is**, and upload it tonight, on Wi-Fi. Sharing feels instant. I shared five photos in a row and all five were in the list.',
      },
      file: 'MainActivity.kt',
      lang: 'kotlin',
      diff: `
  // Called from onCreate and from onNewIntent.
  private fun handleShare(intent: Intent) {
    if (intent.action != Intent.ACTION_SEND) return
    val photo = IntentCompat.getParcelableExtra(
      intent, Intent.EXTRA_STREAM, Uri::class.java
    ) ?: return
-   copyIntoApp(photo)
+   // Faster: no copy, we only keep the link.
+   inbox.add(photo.toString())
+   uploadTonight.enqueue()
  }`,
      bug: {
        line: 'inbox.add(photo.toString())',
        why: '`photo` is a `content://` link to a file in **another app**. The right to read it is only for now. Tonight the link is still in our list, but Android says no.',
        miss: 'That line is fine by itself. What exactly is kept until tonight: the photo, or only a link to it?',
        missAt: {
          'uploadTonight.enqueue()': 'Waiting for Wi-Fi is kind to people’s data plan. But what will be left to upload tonight?',
          'Intent.ACTION_SEND': 'This check was there before, and it is right. Other intents, like the app icon, must not end up here.',
          'copyIntoApp(photo)': 'The minus means that this line is **removed**. It was doing something important. Which line took its place?',
          '?: return': 'If there is no photo, we stop. That is careful code.',
        },
      },
      questions: [
        {
          ask: 'Mia shares a photo at noon and closes the app. What happens tonight?',
          right: 1,
          options: [
            ['The photo is uploaded, only later', 'The app would need to read the photo first. Its right to do that ended with the screen.'],
            ['The upload fails, and the photo never arrives', 'She saw it in the list at noon, so she thinks it is safe. She may even delete the original.'],
            ['Android asks her for permission', 'There is no question for this. Reading fails with an error in the background, where nobody looks.'],
          ],
        },
        {
          ask: 'The agent tested with five photos. Why didn’t it notice?',
          right: 2,
          options: [
            ['Five photos are too few', 'With a hundred it would look the same.'],
            ['It used an emulator', 'An emulator has the same rule about these links.'],
            ['It looked at the list, not at the upload at night', 'The list only holds links. A good test closes the app, and then checks that the photo arrives.'],
          ],
        },
        {
          ask: 'What is a good fix that still feels fast?',
          right: 0,
          options: [
            ['Copy the photo right away on a background thread, and show “Saving…”', 'The screen stays smooth, and the photo is ours. The **upload** can wait for tonight.'],
            ['Ask for the permission to read all photos', 'Much too big for this job, and people don’t like it. The photo may not even come from the gallery.'],
            ['Upload in one hour, not tonight', 'The app may be closed by then, and the right to read is gone. One hour is a guess.'],
          ],
        },
      ],
      takeaway: 'when something comes from another app, ask: **do we keep the thing, or only a link to it?**',
    },
  ],
  recap: {
    points: [
      'iPhone: sharing starts a small separate program. Android: sharing opens your own app.',
      'The small program and your app meet only in the **shared box** (App Group). The usual plan: the small one saves, the app reads the inbox when it opens.',
      'Take an item out of the inbox only after it worked. Handle each one once.',
      'On Android, copy a `content://` file right away.',
      'It costs a second bundle ID and profile, a bigger app, and a tight memory limit. React inside an extension is possible, but heavy.',
      'Say exactly what you take: `NSExtensionActivationRule` on iPhone, the `mimeType` on Android. If you show up for everything, you annoy people.',
      'Android can also show **people or folders** from your app at the top of the share sheet. Ask an agent for “Direct Share”, made with “sharing shortcuts”.',
    ],
    explain: {
      ask: 'A tester says: “On my iPhone I shared a link to our app, but nothing happened. The app didn’t open.” What do you answer?',
      answer:
        'That is how sharing works on iPhone. The share sheet starts a small program that belongs to our app, not the app itself. It puts the link in a shared box and closes, and you stay where you were. When you open our app, it takes the link out of the box. We could make this clearer, with a short “Saved” in the sheet. On Android it is different: there the share opens our app directly.',
    },
    sources: [
      { title: 'Apple: App and system extensions', url: 'https://developer.apple.com/documentation/technologyoverviews/app-extensions' },
      { title: 'Apple: How an app extension works (older guide)', url: 'https://developer.apple.com/library/archive/documentation/General/Conceptual/ExtensibilityPG/ExtensionOverview.html' },
      { title: 'Apple: Rules for shared data, and TRUEPREDICATE (older guide)', url: 'https://developer.apple.com/library/archive/documentation/General/Conceptual/ExtensibilityPG/ExtensionScenarios.html' },
      { title: 'Apple: Which extensions can open a URL', url: 'https://developer.apple.com/documentation/foundation/nsextensioncontext/open(_:completionhandler:)' },
      { title: 'Android: Receive data from other apps', url: 'https://developer.android.com/training/sharing/receive' },
      { title: 'Android: Direct Share targets', url: 'https://developer.android.com/training/sharing/direct-share-targets' },
      { title: 'Android: Short-lived rights to a file', url: 'https://developer.android.com/training/secure-file-sharing/share-file' },
      { title: 'Apple: Limits of a custom keyboard (older guide)', url: 'https://developer.apple.com/library/archive/documentation/General/Conceptual/ExtensibilityPG/CustomKeyboard.html' },
      { title: 'React Native: App extensions', url: 'https://reactnative.dev/docs/app-extensions' },
      { title: 'Expo: Sharing to your app', url: 'https://docs.expo.dev/versions/latest/sdk/sharing/' },
    ],
    versions:
      'Checked in December 2026. Libraries for Expo projects: `expo-sharing` can now also receive (still marked experimental), `expo-share-intent` does both phones, `expo-share-extension` puts React inside the iPhone sheet (its page names Expo SDK 54 as the newest), and `@bacons/apple-targets` adds the target for you. The first two open your app from the iPhone sheet, which Apple doesn’t officially support. `react-native-share-menu` had its last release in May 2022. Expo SDK 58 uses React Native 0.88, so for 0.89 wait for SDK 59. Without Expo, plan a little native code on both sides.',
  },
};
