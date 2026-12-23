import { CircleDot, Droplet, Hand, Mic, Search } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Btn, cn, Item, Log, Phone, Side, Sides, Stat, Stats, Toggle, type LogLine } from '../../kit';
import { balanced, blockOf, noComments } from '../../kit/text';
import { choice, codeStep, toggle, type Lesson, type WatchProps } from '../../types';

/** One line of a talk with Siri. */
function Bubble({ me, children }: { me?: boolean; children: ReactNode }) {
  return (
    <div className={cn('max-w-[88%] rounded-2xl border px-3 py-1.5 text-[13px] leading-snug', me ? 'self-end bg-info-bg text-info border-info-line' : 'self-start bg-muted')}>
      {children}
    </div>
  );
}

type Way = 'siri' | 'search' | 'button' | 'android';
const WAYS: { id: Way; name: string; icon: typeof Mic }[] = [
  { id: 'siri', name: 'Ask Siri', icon: Mic },
  { id: 'search', name: 'Search', icon: Search },
  { id: 'button', name: 'Action button', icon: CircleDot },
  { id: 'android', name: 'Android icon', icon: Hand },
];
const FOUND: Record<Way, string> = {
  siri: 'Siri hears the phrase and finds the action',
  search: 'Search finds the app, and shows its action too',
  button: 'The owner chose this action for the button',
  android: 'Android reads the list of shortcuts',
};
const WITHOUT: Record<Way, string> = {
  siri: 'Siri finds no action in this app',
  search: 'Search finds the app, but nothing inside it',
  button: 'There is no action to choose, so the app opens',
  android: 'The app has no shortcuts to show',
};

function AppIcon({ big }: { big?: boolean }) {
  return (
    <span className={cn('grid shrink-0 place-items-center rounded-xl border border-info-line bg-info-bg text-info', big ? 'size-14' : 'size-8')}>
      <Droplet aria-hidden className={big ? 'size-7' : 'size-4'} />
    </span>
  );
}

function Screen({ way, on, glasses }: { way: Way | null; on: boolean; glasses: number }) {
  if (way === 'siri') {
    return (
      <>
        <Bubble me>“Log a glass in Water Diary”</Bubble>
        <Bubble>{on ? `Done. That’s ${glasses} glasses today.` : 'I can’t do that in Water Diary.'}</Bubble>
      </>
    );
  }
  if (way === 'search') {
    return (
      <>
        <div className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-[13px]">
          <Search aria-hidden className="size-4 text-soft" /> water
        </div>
        <Item title="Water Diary" sub="App" right={<AppIcon />} />
        {on && <Item tone="good" title="Log a glass" sub={`Done. ${glasses} today`} />}
        {on && <Item title="Monday: 7 glasses" sub="From Water Diary" />}
      </>
    );
  }
  if (way === 'button') {
    return on ? (
      <>
        <Item tone="good" title="Log a glass" sub={`Done. ${glasses} today`} />
        <Home />
      </>
    ) : (
      <Opened glasses={glasses} note="Now find the plus button yourself" />
    );
  }
  if (way === 'android') {
    return on ? (
      <Opened glasses={glasses} note="Opened by the shortcut" />
    ) : (
      <div className="grid flex-1 content-center justify-items-center gap-3">
        <div className="w-full">
          <Item title="App info" sub="From the phone, not from the app" />
        </div>
        <AppIcon big />
      </div>
    );
  }
  return <Home />;
}
const Home = () => (
  <div className="grid flex-1 grid-cols-3 content-center justify-items-center gap-4">
    {Array.from({ length: 6 }, (_, i) => (i === 4 ? <AppIcon key={i} big /> : <div key={i} className="size-14 rounded-xl bg-muted" />))}
  </div>
);
const Opened = ({ glasses, note }: { glasses: number; note: string }) => (
  <>
    <div className="text-[15px] font-semibold">Water Diary</div>
    <div className="grid flex-1 place-items-center rounded-xl bg-muted text-4xl font-semibold tabular-nums">{glasses}</div>
    <div className="text-center text-xs text-soft">{note}</div>
  </>
);

function Watch({ done }: WatchProps) {
  const [on, setOn] = useState(false);
  const [way, setWay] = useState<Way | null>(null);
  const [glasses, setGlasses] = useState(2);
  const [worked, setWorked] = useState<Way[]>([]);
  const seen = new Set(worked).size;
  useEffect(() => {
    if (seen >= 3) done();
  }, [seen, done]);
  const opens = way === 'android' ? on : way === 'button' && !on;
  const lines: LogLine[] = !way
    ? []
    : on
      ? [
          { text: FOUND[way], tone: 'info' },
          way === 'android' ? 'The app opens with a link: “log a glass”' : 'Swift code runs. No screen opens',
          { text: way === 'android' ? 'JavaScript reads the link and adds a glass' : 'The answer goes back to the phone', tone: 'good' },
        ]
      : [{ text: WITHOUT[way], tone: 'bad' }];
  return (
    <>
      <div className="grid gap-3">
        <Toggle
          label="The app tells the phone about **Log a glass**"
          checked={on}
          onChange={(next) => {
            setOn(next);
            setWay(null);
          }}
        />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {WAYS.map(({ id, name, icon: Icon }) => (
            <Btn
              key={id}
              variant={way === id ? 'soft' : 'outline'}
              className="px-2"
              onClick={() => {
                setWay(id);
                if (on) {
                  setGlasses((n) => n + 1);
                  setWorked((old) => [...old, id]);
                }
              }}
            >
              <Icon aria-hidden /> {name}
            </Btn>
          ))}
        </div>
      </div>
      <Sides>
        <Phone os={way === 'android' ? 'android' : 'ios'} label="Phone" height={282}>
          <Screen way={way} on={on} glasses={glasses} />
        </Phone>
        <Side label="What happened">
          <Stats>
            <Stat label="Glasses today" value={glasses} />
            <Stat label="App on screen" value={opens ? 'Yes' : 'No'} />
          </Stats>
          <Log label="Inside the phone" lines={lines} empty="Press one of the four ways." height={118} />
        </Side>
      </Sides>
    </>
  );
}

const ITEM = 'Milk';
const clean = (text: string) => noComments(text);
const intentOf = (text: string) => blockOf(clean(text), /struct\s+ReadLastPage\s*:[^{]*\bAppIntent\b[^{]*/);
const performOf = (text: string) => blockOf(intentOf(text) ?? '', /func\s+perform\s*\(\s*\)[^{]*/);
/** The login check in one shape: no extra brackets, no helper variable, no `== true`. */
function plainLogin(body: string): string {
  let out = body.replace(/[\w.]*\bisSignedIn\b/g, 'isSignedIn');
  const saved = /(?:let|var)\s+(\w+)\s*(?::\s*Bool\s*)?=\s*(!?)\s*isSignedIn[^\n;]*/.exec(out);
  if (saved && saved[1] !== 'isSignedIn') out = out.replace(saved[0], '').replace(new RegExp(`\\b${saved[1]}\\b`, 'g'), `${saved[2]}isSignedIn`);
  for (let before = ''; before !== out; ) {
    before = out;
    out = out
      .replace(/\(\s*(!*\s*isSignedIn(?:\s*[=!]=\s*(?:true|false))?)\s*\)/g, ' $1 ')
      .replace(/isSignedIn\s*(?:==\s*true|!=\s*false)\b/g, 'isSignedIn')
      .replace(/isSignedIn\s*(?:==\s*false|!=\s*true)\b/g, '!isSignedIn')
      .replace(/!\s*!\s*/g, '');
  }
  return out.replace(/!\s*isSignedIn/g, '!isSignedIn');
}
/** What runs when nobody is signed in. `swapped`: the check is the wrong way round. `unclear`: we can’t read it. */
function signedOut(source: string): { runs: string } | 'swapped' | 'unclear' {
  const body = plainLogin(source);
  const early = blockOf(body, /guard\s+isSignedIn\s+else\s*|if\s+!isSignedIn\s*(?=\{)/);
  if (early !== null) return { runs: early };
  if (/guard\s+!isSignedIn\s+else/.test(body)) return 'swapped';
  const yes = /if\s+isSignedIn\s*(?=\{)/.exec(body);
  if (!yes) return 'unclear';
  const inside = blockOf(body, /if\s+isSignedIn\s*(?=\{)/) ?? '';
  if (!/lastPage/.test(inside)) return 'swapped';
  const rest = body.slice(yes.index).split(inside).slice(1).join(inside).replace(/^\s*\}/, '');
  return { runs: blockOf(rest, /^\s*else\s*/) ?? rest };
}
const SHAPE = 'It is an app intent with a title';
const LOCK = 'It needs an unlocked phone';
const LOGIN = 'Signed out: it says what to do';
const READS = 'Signed in: it reads the page';

export const lesson: Lesson = {
  id: 'app-intents',
  goal: 'offer an action of your app to Siri, search and buttons, and see when it is private, slow or dangerous.',
  words: [
    ['App intent', 'One action of your app that the iPhone can run: a name, maybe some questions, and an answer. You write it in Swift.'],
    ['App Shortcut', 'A ready-made phrase for an app intent. It works right after installing, with nothing to set up.'],
    ['Spotlight', 'The search of the iPhone. It can show your app’s actions, and also your content.'],
    ['Action button', 'A button on the side of newer iPhones. Its owner chooses what it does.'],
    ['Dialog', 'The words that Siri says or shows as the answer.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'One action, many doors',
      intro:
        'Water Diary counts glasses of water. First try the **four ways** to reach it. On Android, you hold a finger on the icon. Then turn the switch **on**, and try them again. It works from iOS 16 and Android 7.1.',
      View: Watch,
      takeaway:
        'You describe an action **once**, and the phone offers it in many places. On iPhone it can run while your app stays closed. An Android shortcut **opens** your app at the right place.',
      simulated: 'This is a model, and Siri’s words are made up. Only newer iPhones have an Action button. To show your content in search, like “Monday: 7 glasses”, you add it to the search index yourself.',
    },
    codeStep({
      title: 'Here is the working code',
      intro:
        'Full Fridge is a shopping list. This Swift file sits inside the iOS app. An agent can write it, but you should be able to read it: a **name**, a **question**, the **work** and an **answer**.',
      file: 'AddToList.swift',
      lang: 'swift',
      code: `
import AppIntents

@available(iOS 16.0, *)
struct AddToList: AppIntent {
  static let title: LocalizedStringResource = "Add to list"

  @Parameter(title: "Item", requestValueDialog: "What should I add?")
  var item: String

  func perform() async throws -> some IntentResult & ProvidesDialog {
    if ListStore.shared.has(item) {
      return .result(dialog: "\\(item) is already on your list.")
    }
    try await ListStore.shared.add(item)
    return .result(dialog: "I added \\(item).")
  }
}`,
      controls: {
        from: choice('Who starts it', ['Siri', 'A saved shortcut']),
        there: toggle('Milk is already on the list'),
      },
      frames: ({ from, there }) => {
        const siri = from === 'Siri';
        return [
          { at: '@available', say: 'App intents exist since iOS 16. React Native 0.89 also runs on iOS 15.1, so this line says: only use this on iOS 16 or later.', vars: { 'app on screen': 'no' } },
          {
            at: 'static let title',
            say: siri ? 'Someone says “Add to my list in Full Fridge”. A second small piece ties that phrase to this action. You see it in step 4. **Title** is the name that people see.' : 'Someone made a shortcut in Apple’s Shortcuts app. They picked this action by its **title**.',
            vars: { 'app on screen': 'no', item: siri ? 'not known' : `${ITEM} (typed before)` },
          },
          {
            at: '@Parameter',
            say: siri ? `A **parameter** is something the action must know. Nobody said an item yet, so Siri asks. The answer is “${ITEM}”.` : `A **parameter** is something the action must know. ${ITEM} is saved in the shortcut, so nobody has to ask.`,
            vars: { 'app on screen': 'no', item: ITEM },
          },
          { at: 'func perform()', say: 'Now iOS calls `perform`, and the work starts. There may be no screen. In the background, iOS gives it up to **30 seconds**.', vars: { 'app on screen': 'no', item: ITEM } },
          { at: 'ListStore.shared.has', say: `\`ListStore\` is our own Swift code. It reads the list saved on the phone. Is ${ITEM} on it? ${there ? 'Yes.' : 'No.'}`, vars: { item: ITEM, 'on the list': there ? 'yes' : 'no' } },
          ...(there
            ? [{ at: 'is already on your list', say: 'We stop here and say so. The answer must make sense to someone who only **hears** it.', vars: { item: ITEM, answer: `${ITEM} is already on your list.` } }]
            : [
                { at: 'shared.add(item)', say: 'We save the item. If this fails, it throws an error, and the person hears that it didn’t work.', vars: { item: ITEM, 'on the list': 'yes' } },
                { at: '"I added', say: 'The answer goes back to the phone. It is spoken or shown. Our app never came to the front.', vars: { item: ITEM, answer: `I added ${ITEM}.` } },
              ]),
        ];
      },
      View: ({ values, index, isLast }) => (
        <Phone label="What the person sees" height={248}>
          {values.from === 'Siri' ? (
            <>
              {index >= 1 && <Bubble me>“Add to my list in Full Fridge”</Bubble>}
              {index >= 2 && <Bubble>What should I add?</Bubble>}
              {index >= 2 && <Bubble me>“{ITEM}”</Bubble>}
            </>
          ) : (
            index >= 1 && <Item title="Sunday shopping" sub={`Add to list: ${ITEM}`} />
          )}
          {isLast && <Bubble>{values.there ? `${ITEM} is already on your list.` : `I added ${ITEM}.`}</Bubble>}
          {index === 0 && <div className="grid flex-1 place-items-center text-center text-[13px] text-soft">Full Fridge is closed</div>}
        </Phone>
      ),
      more: {
        title: 'And my JavaScript?',
        body: 'It may not be running, so you have three choices. **1.** Swift does all the work, like here. It reads a list that both sides can reach. **2.** The intent opens your app with a link, and your JavaScript handles it as below. From iOS 18 Apple has `OpenURLIntent` for this, and it needs universal links. **3.** The library `expo-app-intents` keeps each action in a queue until your JavaScript is awake. It is still an alpha, so it changes often. It needs the `expo` package, and Expo’s newest version (58) is made for React Native 0.88, not for 0.89. You still write the intents in Swift.',
        lang: 'js',
        code: `// The app was closed, and the link started it
const first = await Linking.getInitialURL();

// The app was already running
Linking.addEventListener('url', ({ url }) => {
  handleLink(url);
});`,
      },
      simulated: 'Swift can’t run in a browser. We show the lines in the order iOS would use them.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'A diary app has the action “Read my last page”. The code says nothing about locking. The iPhone lies **locked** on a table, with Siri allowed there. A friend asks for the page. What happens?',
          right: 1,
          options: [
            ['The iPhone asks for the owner’s face first', 'Only if the code asks for it. The normal setting is “always allowed”, also on a locked phone.'],
            ['Siri reads the page to the friend', 'Without a rule, an intent may run on a locked phone. For private things, set `authenticationPolicy` to `.requiresAuthentication`.'],
            ['Nothing, intents need an open app', 'That is the point of an intent: it can run while the app is closed.'],
          ],
        },
        {
          ask: 'After login, your app keeps the login key in **React state**. Later the app is closed, and someone asks Siri for their next train. The Swift code needs that key. What does it find?',
          right: 2,
          options: [
            ['The key, because it is the same app', 'It is the same app, but React state lives in running JavaScript. It is gone when the app is closed.'],
            ['An older key', 'State isn’t saved anywhere by itself. There is no old copy.'],
            ['Nothing', 'Save the key in the **keychain**, the iPhone’s safe for secrets. Swift can read it there. Normally the safe opens only on an **unlocked** phone, so test that too. And plan an answer for “not signed in”.'],
          ],
        },
        {
          ask: 'An intent sends 200 holiday photos to a server. That takes three minutes, and the app stays in the background. What happens?',
          right: 0,
          options: [
            ['iOS can stop it after about 30 seconds', 'That is the normal limit. From iOS 27 an intent can ask for more with `LongRunningIntent`, and it must keep reporting its progress. Before that: start a background upload, and answer right away.'],
            ['It finishes, because Siri waits', 'Nobody wants to wait three minutes for Siri, and iOS doesn’t either.'],
            ['iOS opens the app, so it can go on', 'iOS doesn’t do that by itself. Your code must ask to come to the front.'],
          ],
        },
        {
          ask: 'You want the same by voice on **Android**. An agent suggests Google’s “App Actions”. What do you say?',
          right: 1,
          options: [
            ['Good, that is Google’s way to do it', 'It was. Now Google’s own page says **deprecated** (don’t use it any more), and no new apps can join.'],
            ['No. The new way is AppFunctions, and it isn’t ready for everybody', 'AppFunctions needs Android 16, and Google still calls it experimental. To work with Gemini, you must apply for a preview. Shortcuts on the icon work today.'],
            ['No, Android has nothing for this', 'There is something new, called AppFunctions. But it is early.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro:
        'Iron Room is a gym app. Its App Shortcut gives the action a **phrase**, so nobody has to set anything up. Every phrase must contain the app’s name. And cancelling a class can go wrong when Siri mishears, so the intent must **ask first**.',
      file: 'CancelClass.swift',
      lang: 'swift',
      code: `
struct CancelClass: AppIntent {
  static let title: LocalizedStringResource = "Cancel my class"

  func perform() async throws -> some IntentResult & ProvidesDialog {
    try await [[ask]]()
    try await Classes.shared.cancelNext()
    return .result(dialog: "Your class is cancelled.")
  }
}

struct GymShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: [[intent]](),
      phrases: ["Cancel my class in \\([[app]])"],
      shortTitle: "Cancel my class",
      systemImageName: "calendar"
    )
  }
}`,
      gaps: {
        ask: {
          answer: 'requestConfirmation',
          alts: ['self.requestConfirmation'],
          hint: 'Every intent has a function that means “ask the person to confirm”. It starts with `request` and ends with `Confirmation`.',
          say: (v) =>
            /^requestconfirmation$/i.test(v)
              ? 'Right word. Check the capital letters: only the C is big.'
              : /^(try|await)\b/.test(v)
                ? '`try await` is already there. Type only the name.'
              : v.includes('(')
                ? 'The brackets are already there. Type only the name.'
                : /^(confirm|ask|requestConfirm)$/i.test(v)
                  ? 'Good idea, but the name is longer: `request…`'
                  : undefined,
        },
        intent: {
          answer: 'CancelClass',
          hint: 'Which action belongs to this phrase? It is the name of the `struct` above.',
          say: (v) => (v === 'GymShortcuts' ? 'That is the list of shortcuts itself. We need the action.' : v.includes('(') ? 'The brackets are already there. Type only the name.' : /^cancelclass$/i.test(v) ? 'Right name. Check the capital letters.' : undefined),
        },
        app: {
          answer: '.applicationName',
          alts: ['AppShortcutPhraseToken.applicationName'],
          hint: 'Swift has a stand-in for the name of your app. It starts with a dot: `.application…`',
          say: (v) =>
            /iron ?room/i.test(v)
              ? 'Don’t type the name itself. Use the stand-in, so the phone knows which word is the app’s name.'
              : v === 'applicationName'
                ? 'Almost. It starts with a dot.'
                : /^\.?(appname|name|app)$/i.test(v)
                  ? 'The word is longer: `.application…`'
                  : undefined,
        },
      },
      wrong: { ask: 'confirm', intent: 'CancelClass', app: 'Iron Room' },
      View: ({ right }) => {
        const heard = right.intent && right.app;
        return (
          <Phone label="What the person sees" height={250}>
            <Bubble me>“Cancel my class in Iron Room”</Bubble>
            {!heard && <Bubble>Sorry, I don’t know that one.</Bubble>}
            {heard && right.ask && <Bubble>Do you want to go on?</Bubble>}
            {heard && right.ask && <Bubble me>“Yes”</Bubble>}
            {heard && <Bubble>Your class is cancelled.</Bubble>}
            {heard && !right.ask && <Item tone="bad" title="It never asked" sub="Gone at once" />}
          </Phone>
        );
      },
      passed: 'Done. If the person says no, `requestConfirmation()` throws an error, and the next lines never run. An app can have at most **10** App Shortcuts, so pick the actions people do often.',
      simulated: 'We compare your words with the right ones. Swift doesn’t run here, and Siri’s words are made up.',
    },
    {
      kind: 'text',
      title: 'Now write it yourself',
      task:
        'Night Pages is a diary. Finish the intent `ReadLastPage`. **1.** Its `title` is “Read my last page”. **2.** It is private: set `authenticationPolicy` (its type is `IntentAuthenticationPolicy`) to `.requiresAuthentication`. **3.** In `perform()`, if `DiaryStore.shared.isSignedIn` is false, answer “Open Night Pages and sign in first.” **4.** If not, get the text with `try await DiaryStore.shared.lastPage()`, and give it back as the dialog.',
      file: 'ReadLastPage.swift',
      lang: 'swift',
      starter: `import AppIntents

@available(iOS 16.0, *)
struct ReadLastPage: AppIntent {
  // 1. the title

  // 2. only on an unlocked phone

  // 3. and 4. the work and the answer
  func perform() async throws -> some IntentResult & ProvidesDialog {

  }
}
`,
      answer: `import AppIntents

@available(iOS 16.0, *)
struct ReadLastPage: AppIntent {
  static let title: LocalizedStringResource = "Read my last page"
  static let authenticationPolicy: IntentAuthenticationPolicy = .requiresAuthentication

  func perform() async throws -> some IntentResult & ProvidesDialog {
    if !DiaryStore.shared.isSignedIn {
      return .result(dialog: "Open Night Pages and sign in first.")
    }
    let page = try await DiaryStore.shared.lastPage()
    return .result(dialog: "\\(page)")
  }
}
`,
      alts: [
        `import AppIntents

@available(iOS 16.0, *)
struct ReadLastPage: AppIntent {
  static var authenticationPolicy: IntentAuthenticationPolicy { .requiresLocalDeviceAuthentication }
  static var title: LocalizedStringResource { "Read my last page" }

  func perform() async throws -> some IntentResult & ProvidesDialog {
    let diary = DiaryStore.shared
    guard diary.isSignedIn else {
      return .result(dialog: "Open Night Pages and sign in first.")
    }
    return .result(dialog: "\\(try await diary.lastPage())")
  }
}`,
        `import AppIntents
struct ReadLastPage: AppIntent {
  static let title = LocalizedStringResource("Read my last page")
  static let authenticationPolicy = IntentAuthenticationPolicy.requiresAuthentication
  func perform() async throws -> some IntentResult & ProvidesDialog {
    if DiaryStore.shared.isSignedIn {
      let text = try await DiaryStore.shared.lastPage()
      return .result(dialog: IntentDialog(stringLiteral: text))
    } else {
      return .result(dialog: "Open Night Pages and sign in first.")
    }
  }
}`,
      ],
      wrong: [
        `import AppIntents
struct ReadLastPage: AppIntent {
  static let title: LocalizedStringResource = "Read my last page"
  func perform() async throws -> some IntentResult & ProvidesDialog {
    if !DiaryStore.shared.isSignedIn {
      return .result(dialog: "Open Night Pages and sign in first.")
    }
    let page = try await DiaryStore.shared.lastPage()
    return .result(dialog: "\\(page)")
  }
}`,
        `import AppIntents
struct ReadLastPage: AppIntent {
  static let title: LocalizedStringResource = "Read my last page"
  static let authenticationPolicy: IntentAuthenticationPolicy = .requiresAuthentication
  func perform() async throws -> some IntentResult & ProvidesDialog {
    let page = try await DiaryStore.shared.lastPage()
    return .result(dialog: "\\(page)")
  }
}`,
        `import AppIntents
struct ReadLastPage: AppIntent {
  static let title: LocalizedStringResource = "Read my last page"
  static let authenticationPolicy: IntentAuthenticationPolicy = .requiresAuthentication
  func perform() async throws -> some IntentResult & ProvidesDialog {
    if DiaryStore.shared.isSignedIn {
      return .result(dialog: "Open Night Pages and sign in first.")
    }
    let page = try await DiaryStore.shared.lastPage()
    return .result(dialog: page)
  }
}`,
      ],
      hints: [
        'The title looks like the one in `AddToList`: `static let title: LocalizedStringResource = "…"`',
        'The rule has the same shape: `static let authenticationPolicy: IntentAuthenticationPolicy = .requiresAuthentication`',
        'Check the login first: `if !DiaryStore.shared.isSignedIn { return .result(dialog: "…") }`',
        'Then `let page = try await DiaryStore.shared.lastPage()` and `return .result(dialog: "\\(page)")`.',
      ],
      checks: [
        {
          name: 'Brackets and quotes are complete',
          test: (text) => {
            const code = clean(text);
            if (/'[^'\n]*'/.test(code.replace(/"(?:[^"\\\n]|\\.)*"/g, ''))) return 'Swift writes text in double quotes: `"…"`. Single quotes don’t work.';
            return balanced(code) || 'Not complete yet. A `{` or `(` has no partner.';
          },
        },
        {
          name: SHAPE,
          test: (text) => {
            const body = intentOf(text);
            if (body === null) return 'Keep the line `struct ReadLastPage: AppIntent { … }`.';
            const line = /static\s+(?:let|var)\s+title\b[^\n]*(?:\n[^\n]*"[^\n]*)?/.exec(body)?.[0];
            if (!line && /\btitle\b[^\n]*=/.test(body)) return 'Write `static let` before `title`. It belongs to the whole action.';
            if (!line) return 'Add a title: `static let title: LocalizedStringResource = "Read my last page"`.';
            if (!/LocalizedStringResource/.test(line)) return 'The title needs its type: `LocalizedStringResource`. A plain text is not enough for Swift here.';
            return /read my last page/i.test(line) || 'The title should be “Read my last page”.';
          },
        },
        {
          name: LOCK,
          test: (text) => {
            const body = intentOf(text) ?? '';
            const rule = /static\s+(?:let|var)\s+authenticationPolicy\b([^\n]*(?:\n\s*(?:return\s+)?[\w]*\.\w+)?)/.exec(body)?.[1];
            if (rule === undefined && /\bauthenticationPolicy\b/.test(body)) return 'Write `static let` before `authenticationPolicy`. Without `static`, iOS doesn’t see the rule.';
            if (rule === undefined) return 'Right now the diary can be read aloud on a **locked** phone. Add `authenticationPolicy`.';
            if (!/IntentAuthenticationPolicy/.test(rule)) return 'The rule needs its type: `IntentAuthenticationPolicy`.';
            if (/alwaysAllowed/.test(rule)) return '`.alwaysAllowed` is the normal setting. It lets everybody in, also on a locked phone.';
            return /\.requires(LocalDevice)?Authentication\b/.test(rule) || 'Set the rule to `.requiresAuthentication`.';
          },
        },
        {
          name: LOGIN,
          test: (text) => {
            const body = performOf(text);
            if (body === null) return 'Write the work inside `func perform() async throws -> some IntentResult & ProvidesDialog { … }`.';
            if (!/isSignedIn/.test(body)) return 'What if nobody is signed in? Check `DiaryStore.shared.isSignedIn` first.';
            if (/isSignedIn\s*[=!]==/.test(body)) return 'Three signs, like `===`, are JavaScript. In Swift, write `!` in front: `if !DiaryStore.shared.isSignedIn { … }`';
            const out = signedOut(body);
            if (out === 'swapped') return 'Your check is the wrong way round: people who **are** signed in get this answer. In Swift, `!` means “not”.';
            if (out === 'unclear') return 'We can’t read your check. Write it like this: `if !DiaryStore.shared.isSignedIn { … }`';
            if (!/return\s+\.result\s*\(\s*dialog\s*:/.test(out.runs)) return 'Give an answer when nobody is signed in: `return .result(dialog: "…")`.';
            return /sign in/i.test(out.runs) || 'The answer should be “Open Night Pages and sign in first.”';
          },
        },
        {
          name: READS,
          test: (text) => {
            const body = performOf(text) ?? '';
            const call = body.search(/lastPage\s*\(\s*\)/);
            if (call < 0) return 'Get the text with `try await DiaryStore.shared.lastPage()`.';
            if (!/try\s+await\s+[\w.]*lastPage/.test(body)) return '`lastPage()` takes a moment and can fail. Write `try await` before it.';
            if (call < body.indexOf('isSignedIn')) return 'You read the page before you check the login. Turn that around.';
            if (/\bconst\s/.test(body)) return 'Swift has no `const`. Write `let page = try await …`';
            const saved = /(\w+)\s*(?::\s*\w+\s*)?=\s*try\s+await\s+[\w.]*lastPage/.exec(body)?.[1];
            const replies = [...body.matchAll(/\.result\s*\(\s*dialog\s*:\s*([^\n]*)/g)].map(([, said]) => {
              const name = /^(\w+)\s*\)/.exec(said)?.[1];
              return (name && new RegExp(`(?:let|var)\\s+${name}\\s*:\\s*IntentDialog\\s*=\\s*([^\\n]*)`).exec(body)?.[1]) || said;
            });
            if (!saved) return replies.some((said) => /"[^"\n]*\\\(\s*try\s+await/.test(said)) || 'Keep the text in a variable: `let page = try await …`';
            if (!new RegExp(`\\b(?:let|var)\\s+${saved}\\b`).test(body)) return `Swift needs \`let\` before a new name: \`let ${saved} = try await …\``;
            const uses = new RegExp(`\\b${saved}\\b`);
            // Inside quotes, only the parts in \( ) are code.
            const codeIn = (said: string) => said.replace(/"(?:\\\([^)]*\)|[^"])*"/g, (words) => [...words.matchAll(/\\\(([^)]*)\)/g)].map((m) => m[1]).join(' '));
            const reply = replies.find((said) => uses.test(codeIn(said)));
            if (reply) return new RegExp(`^${saved}\\b`).test(reply) ? `Swift doesn’t accept a plain variable as a dialog. Put it in quotes: \`"\\(${saved})"\`` : true;
            if (replies.some((said) => uses.test(said))) return `Inside quotes, Swift reads \`${saved}\` as a normal word. Write \`"\\(${saved})"\` to put the text there.`;
            return `You have the text in \`${saved}\`, but you don’t give it back. Return it as the dialog: \`"\\(${saved})"\``;
          },
        },
      ],
      View: ({ passed }) => {
        const lock = passed.includes(LOCK);
        const login = passed.includes(LOGIN);
        const reads = passed.includes(READS);
        return (
          <Phone title="“Read my last page”" label="What the person gets" height={292}>
            <Item title="Phone is locked" sub={lock ? 'Asks for your face first' : 'Anybody can hear it'} tone={lock ? 'good' : 'bad'} />
            <Item title="Not signed in" sub={login ? 'Says: sign in first' : 'No useful answer'} tone={login ? 'good' : 'bad'} />
            <Item title="Signed in" sub={reads ? 'Reads the page' : 'Silence'} tone={reads ? 'good' : 'bad'} />
          </Phone>
        );
      },
      passed: 'A private action that is safe on a locked phone, and that helps people who are signed out. Agents often forget both.',
      simulated: 'We read your Swift and look for the right parts. We don’t build it, so a small typo elsewhere can slip through.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Delete a run by voice',
        body: 'Runners can now say “Delete my last run in Hill Runner” (the phrase is in another file). It needs an unlocked phone, it handles an empty list, and it is **fast**: no extra questions.',
      },
      file: 'RunIntents.swift',
      lang: 'swift',
      diff: `
  struct LogRun: AppIntent {
    static let title: LocalizedStringResource = "Log my last run"
    // …
  }

+ struct DeleteRun: AppIntent {
+   static let title: LocalizedStringResource = "Delete my last run"
+   static let authenticationPolicy: IntentAuthenticationPolicy =
+     .requiresAuthentication
+
+   func perform() async throws -> some IntentResult & ProvidesDialog {
+     guard let run = RunStore.shared.last else {
+       return .result(dialog: "You have no runs yet.")
+     }
+     try await RunStore.shared.delete(run)
+     return .result(dialog: "I deleted your run.")
+   }
+ }`,
      bug: {
        line: 'RunStore.shared.delete(run)',
        why: 'The run is deleted right away. Nobody asks “are you sure?”, and there is no way back.',
        miss: 'That line is fine. Imagine that Siri hears the wrong word. Which line can’t be undone?',
        missAt: {
          '.requiresAuthentication': 'This is good: a locked phone asks first. But it checks **who** you are, not **what** you want.',
          'RunStore.shared.last else': 'Good: it has an answer for an empty list. Read on.',
          '"I deleted your run."': 'Honest words, but they come too late. Look at the line before.',
        },
      },
      questions: [
        {
          ask: 'Who gets hurt?',
          right: 2,
          options: [
            ['Someone with a locked phone', 'They are safe. The phone asks for a face or a code first.'],
            ['Someone who has no runs', 'They get a clear answer: “You have no runs yet.”'],
            ['Someone who says “**Log** my last run”, when Siri hears “**Delete**”', 'The two phrases are close. A run of two hours is gone, and they only hear about it afterwards.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 0,
          options: [
            ['Add `try await requestConfirmation()` before the delete', 'The phone asks, and the delete only runs after a yes. A no throws an error and stops it.'],
            ['Make the phrase longer', 'That helps Siri a little. But one mistake still deletes a run.'],
            ['Say “I deleted your run” louder and slower', 'The run is gone by then.'],
          ],
        },
        {
          ask: 'Next wish: a search for “forest” in the iPhone’s own search should show the run through the forest. What does the agent need to do?',
          right: 1,
          options: [
            ['Make an App Shortcut for each run', 'An app can have 10 App Shortcuts at most. They are for actions, not for content.'],
            ['Put the runs in the search index, with Core Spotlight', 'Your app tells the phone what it has, and must keep that up to date. The index stays on the phone. A tap must open the right run.'],
            ['Nothing, the iPhone looks inside each app', 'The content of an app is private. Search only knows what your app gives it.'],
          ],
        },
      ],
      takeaway: 'for every action by voice, ask: **“what if the phone heard it wrong?”** If it can’t be undone, it must ask first.',
    },
  ],
  recap: {
    points: [
      'An app intent is one action with a name, inputs and an answer. Siri, Shortcuts, search, widgets and buttons can all use it.',
      'It is Swift code inside your iOS app. Your JavaScript may be asleep, so Swift does the work, or opens your app with a link.',
      'An App Shortcut works right after installing. At most 10 per app, and each phrase has the app’s name in it.',
      'Think about four things: a **locked** phone, a person who is **signed out**, work over **30 seconds**, and things that **can’t be undone**.',
      'Android has shortcuts on the app icon. Most home screens show up to four, and the number depends on the phone. They open your app. Never put private words in them.',
      'Your content in search: Core Spotlight on iPhone. On Android, AppSearch is mainly for a fast search **inside** your own app.',
    ],
    explain: {
      ask: 'Your boss saw the new Siri do things inside other apps, and asks: “Can people just talk to our app too?” What do you say?',
      answer:
        'Partly. On every iPhone with iOS 16 or later, we can offer a few actions with fixed phrases, and they work right after installing. The new Siri understands free talk, but only on newer iPhones with iOS 27, in some languages, and not on iPhones in the European Union for now. In App Store apps it understands kinds of actions that Apple has prepared, like notes, messages or photos. Our own special actions are still in a preview for developers. Apple plans to open that in spring. So I would start with two or three App Shortcuts. The same Swift code is a good base for later.',
    },
    sources: [
      { title: 'Apple: App Intents', url: 'https://developer.apple.com/documentation/appintents' },
      { title: 'Apple: App Shortcuts, design rules and the limit of 10', url: 'https://developer.apple.com/design/human-interface-guidelines/app-shortcuts' },
      { title: 'Apple: when an intent needs an unlocked phone', url: 'https://developer.apple.com/documentation/appintents/intentauthenticationpolicy' },
      { title: 'Apple: Siri AI Developer Preview', url: 'https://developer.apple.com/documentation/appintents/siri-ai-developer-preview' },
      { title: 'Apple: Siri AI is open to all developers (November 2026)', url: 'https://developer.apple.com/news/?id=gdk2umrf' },
      { title: 'Apple Support: who can use Siri AI', url: 'https://support.apple.com/en-us/127893' },
      { title: 'Apple: your content in Spotlight', url: 'https://developer.apple.com/documentation/appintents/making-app-entities-available-in-spotlight' },
      { title: 'Expo: expo-app-intents (alpha)', url: 'https://docs.expo.dev/versions/latest/sdk/app-intents/' },
      { title: 'Android: app shortcuts', url: 'https://developer.android.com/develop/ui/views/launch/shortcuts' },
      { title: 'Android: AppFunctions (experimental)', url: 'https://developer.android.com/ai/appfunctions' },
    ],
    versions:
      'Checked in December 2026. App intents: iOS 16. More than 30 seconds in the background: iOS 27. **Siri AI** (beta): iOS 27 on iPhone 15 Pro, iPhone 16 or newer, in six languages. It isn’t on iPhones in the EU, and doesn’t work with Apple accounts from mainland China. It can also act on what is on the screen, if your app says what is there. Your own kinds of actions work there only in test builds, from iOS 27.3. Apple says that App Store apps can follow in spring 2027. And Siri AI may not show the dialog that you return. **Android**: icon shortcuts from Android 7.1, AppFunctions from Android 16 and still experimental. App Actions are deprecated.',
  },
};
