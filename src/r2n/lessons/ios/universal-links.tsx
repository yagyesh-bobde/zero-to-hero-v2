import { useEffect, useState } from 'react';
import { Badge, Btn, cn, Item, Phone, Rich, Side, Sides } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- reading the association file, the way iOS does ---------- */

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };
const isObject = (value: Json | undefined): value is JsonObject => typeof value === 'object' && value !== null && !Array.isArray(value);
const listOf = (value: Json | undefined): Json[] => (Array.isArray(value) ? value : []);

function parseJson(text: string): { ok: true; value: Json } | { ok: false; message: string } {
  try {
    return { ok: true, value: JSON.parse(text) as Json };
  } catch {
    if (/,\s*[}\]]/.test(text)) return { ok: false, message: 'There is a comma right before a `}` or `]`. JSON doesn’t allow that.' };
    if (/(^|\s)\/\//.test(text)) return { ok: false, message: 'JSON can’t have `//` comments. Take them out.' };
    if (text.includes("'")) return { ok: false, message: 'JSON needs double quotes, like `"this"`. Single quotes don’t work.' };
    return { ok: false, message: 'This isn’t valid JSON yet. Check that every bracket and quote has a partner, and that there is a comma between items.' };
  }
}

/** `*` is any text, `?` is exactly one character. */
const fits = (pattern: string, text: string) =>
  new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`).test(text);

const detailsOf = (file: Json) => (isObject(file) && isObject(file.applinks) ? listOf(file.applinks.details).filter(isObject) : []);
const idsOf = (detail: JsonObject) => [...listOf(detail.appIDs), ...(typeof detail.appID === 'string' ? [detail.appID] : [])];

/** The first rule that fits wins. */
function opensApp(file: Json, appId: string, path: string): boolean {
  for (const detail of detailsOf(file)) {
    if (!idsOf(detail).includes(appId)) continue;
    for (const rule of listOf(detail.components).filter(isObject)) {
      const pattern = typeof rule['/'] === 'string' ? rule['/'] : '*';
      const plain = (rule['?'] === undefined || rule['?'] === '*') && (rule['#'] === undefined || rule['#'] === '*');
      if (plain && fits(pattern, path)) return rule.exclude !== true;
    }
    for (const old of listOf(detail.paths)) {
      if (typeof old !== 'string') continue;
      const not = old.startsWith('NOT ');
      if (fits(not ? old.slice(4) : old, path)) return !not;
    }
  }
  return false;
}

/* ---------- 1. watch ---------- */

const CHECKS = [
  { title: 'The app lists the website', bad: '', good: 'applinks:recipes.example.com', why: '' },
  { title: 'The website gives the file directly', bad: '301: go to www.recipes…', good: '200: here is the file', why: 'The server answers “look over there”. iOS doesn’t follow that for this file.' },
  { title: 'The file names this exact app', bad: 'com.example.recipes', good: 'ABCDE12345.com.example.recipes', why: 'The team ID is missing in front of the bundle ID. So the file is about no app at all.' },
  { title: 'A rule fits the link', bad: '/recipe/', good: '/recipe/*', why: 'The rule fits `/recipe/` only. Our link goes on: `/recipe/42`. A star means “any text”.' },
];

function Watch({ done }: WatchProps) {
  const [fixed, setFixed] = useState([true, false, false, false]);
  const [screen, setScreen] = useState<'chat' | 'safari' | 'app'>('chat');
  const [tapped, setTapped] = useState(false);
  const stop = fixed.indexOf(false);
  useEffect(() => {
    if (screen === 'app') done();
  });
  return (
    <Sides>
      <Side label="You are the user">
        <Phone title={{ chat: 'Chat with Mia', safari: 'Safari', app: 'Recipes' }[screen]} label="iPhone" height={250}>
          {screen === 'chat' && (
            <>
              <div className="max-w-[88%] rounded-2xl bg-muted px-3 py-2">You have to try this soup!</div>
              <button
                type="button"
                onClick={() => {
                  setTapped(true);
                  setScreen(stop < 0 ? 'app' : 'safari');
                }}
                className="max-w-[88%] rounded-2xl border border-info-line bg-info-bg px-3 py-2 text-left text-info underline underline-offset-2 [overflow-wrap:anywhere]"
              >
                https://recipes.example.com/recipe/42
              </button>
              <span className="mt-auto text-center text-xs text-soft">Tap the link</span>
            </>
          )}
          {screen === 'safari' && (
            <>
              <div className="truncate rounded-lg bg-muted px-3 py-1.5 text-center text-xs">recipes.example.com</div>
              <Item title="Tomato soup" sub="Please log in to see it" tone="warn" />
              <span className="mt-auto text-center text-xs text-soft">The app is installed, but the website opened.</span>
            </>
          )}
          {screen === 'app' && (
            <>
              <Item title="Tomato soup" sub="Recipe 42, already logged in" tone="good" />
              <Item title="Start cooking" />
              <span className="mt-auto text-center text-xs text-soft">Straight into the app.</span>
            </>
          )}
        </Phone>
        {screen !== 'chat' && (
          <div className="flex justify-center">
            <Btn onClick={() => setScreen('chat')}>Back to the chat</Btn>
          </div>
        )}
      </Side>
      <Side label="What iOS needs to agree with">
        <ol className="grid gap-2" aria-label="Four checks">
          {CHECKS.map((check, i) => {
            const state = !tapped || (screen === 'chat' && !fixed[i]) ? 'wait' : stop < 0 || i < stop ? 'ok' : i === stop ? 'stop' : 'wait';
            const shown = i === 0 || fixed[i] || i === stop;
            return (
              <li key={check.title} className={cn('grid gap-1.5 rounded-xl border px-3.5 py-2.5', state === 'stop' && 'border-bad-line bg-bad-bg')}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">
                    {i + 1}. {check.title}
                  </span>
                  {state === 'ok' && <Badge tone="good">Yes</Badge>}
                  {state === 'stop' && <Badge tone="bad">No</Badge>}
                </div>
                {tapped && shown && <span className="font-mono text-[12.5px] text-soft [overflow-wrap:anywhere]">{fixed[i] ? check.good : check.bad}</span>}
                {state === 'stop' && (
                  <>
                    <p className="text-sm">
                      <Rich>{check.why}</Rich>
                    </p>
                    <div>
                      <Btn
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          setFixed(fixed.map((on, j) => on || j === i));
                          setScreen('chat');
                        }}
                      >
                        Fix it, then install again
                      </Btn>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </Side>
    </Sides>
  );
}

/* ---------- 2. code ---------- */

const RECIPES_FILE = `
{
  "applinks": {
    "details": [
      {
        "appIDs": ["ABCDE12345.com.example.recipes"],
        "components": [
          { "/": "/recipe/print/*", "exclude": true },
          { "/": "/recipe/*" }
        ]
      }
    ]
  }
}`;

/* ---------- 5. write ---------- */

const GYM = 'ABCDE12345.com.example.gym';
const GYM_LINKS: { path: string; name: string; app: boolean }[] = [
  { path: '/class/yoga', name: 'Yoga class', app: true },
  { path: '/class/print/yoga', name: 'Printer page', app: false },
  { path: '/jobs', name: 'Work at the gym', app: false },
];
const NAMES_APP = 'The file names the right app';

export const lesson: Lesson = {
  id: 'universal-links',
  goal: 'make a normal web link open your app, and find out why it opens Safari instead.',
  words: [
    ['Universal link', 'A normal `https://` link that opens your app when it is installed, and your website when it isn’t.'],
    ['Associated Domains', 'A list inside your app of the websites it belongs to.'],
    ['apple-app-site-association', 'A small JSON file on your website. It says which app may open which links. People call it the AASA file.'],
    ['Bundle ID and team ID', 'The bundle ID is your app’s unique name, like `com.example.gym`. The team ID is Apple’s code for your company, like `ABCDE12345`.'],
    ['Entitlement', 'A special right your app asks Apple for, written in a file next to your code.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Why does Safari open?',
      intro: 'Mia sends you a link. You have the Recipes app, so the app should open. **Tap the link**, see where iOS stops, fix it, and try again.',
      View: Watch,
      takeaway: 'The app names the website, and the website names the app. **Both sides must agree.** If one small thing is wrong, nobody sees an error. The link opens Safari, and that’s all.',
      simulated: 'This is a model. A real iPhone doesn’t show you which check failed. It reads the file when the app is installed, not when you tap.',
    },
    codeStep({
      title: 'Here is the working file',
      intro: 'This file lives on **your website**, at `https://recipes.example.com/.well-known/apple-app-site-association`. No `.json` at the end, `https` only, and no redirect. Pick a link and see what iOS decides.',
      file: 'apple-app-site-association',
      lang: 'json',
      code: RECIPES_FILE,
      controls: { link: choice('Someone taps a link to', ['/recipe/42', '/recipe/print/42', '/about']) },
      frames: ({ link }) => [
        { at: '"applinks"', say: '`applinks` means “these are my universal links”. iOS got this file when the app was installed. It asks **Apple’s servers** (a CDN, a store of copies), and they get it from your website.', vars: { path: link } },
        { at: '"appIDs"', say: 'Is this file about our app? The name is the **team ID**, a dot, and the **bundle ID**. It must match exactly. It does, so iOS reads on.', vars: { path: link, app: 'matches' } },
        ...(link === '/recipe/print/42'
          ? [{ at: '/recipe/print/*', say: '`"/"` is the path of the link. `*` means “any text”. This rule fits, and it says `exclude`: don’t open the app. **The first rule that fits wins**, so iOS stops here.', vars: { path: link, result: 'Safari' } }]
          : [
              { at: '/recipe/print/*', say: 'iOS reads the rules from top to bottom. `"/"` is the path, and `*` means “any text”. This rule doesn’t fit our link. Next one.', vars: { path: link, 'rule 1': 'doesn’t fit' } },
              link === '/recipe/42'
                ? { at: '{ "/": "/recipe/*" }', say: 'This one fits, because `42` is “any text”. The app opens, and it gets the whole link, so it can show recipe 42.', vars: { path: link, 'rule 2': 'fits', result: 'the app' } }
                : { at: '{ "/": "/recipe/*" }', say: 'This doesn’t fit either, and there are no more rules. So the link stays a normal web link, and Safari opens.', vars: { path: link, 'rule 2': 'doesn’t fit', result: 'Safari' } },
            ]),
      ],
      View: ({ values: { link }, isLast }) => {
        const app = link === '/recipe/42';
        return (
          <Phone title={isLast ? (app ? 'Recipes' : 'Safari') : 'Chat'} label="Result" height={170}>
            {isLast ? (
              app ? <Item title="Tomato soup" sub="Recipe 42" tone="good" /> : <Item title={link === '/about' ? 'About us' : 'Print this recipe'} sub="On the website" />
            ) : (
              <Item title="A link from Mia" sub={`recipes.example.com${link}`} />
            )}
          </Phone>
        );
      },
      more: {
        title: 'The other side: what goes in the app?',
        body: 'First, in Xcode, add the capability **Associated Domains** with the line `applinks:recipes.example.com`. No `https://`, no path. Then iOS hands the tapped link to your app inside a **user activity**, a note that says “the person was doing this”. The code below is in every new React Native 0.89 app. It passes the note to React Native, and your JS gets it from `Linking`.',
        lang: 'swift',
        code: `// SceneDelegate.swift: the app was already running
func scene(_ scene: UIScene,
  continue userActivity: NSUserActivity) {
  RCTLinkingManager.scene(scene, continue: userActivity)
}

// The app was closed: the link is in connectionOptions
reactNativeFactory?.startReactNative(
  withModuleName: "Recipes",
  in: window,
  connectionOptions: connectionOptions
)`,
      },
      simulated: 'We follow the rules from Apple’s docs, step by step. No real phone or website is used.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'A gym has an app and a website, and everything is set up right.',
      questions: [
        {
          ask: 'A tester types `gym.example.com/class/yoga` into Safari’s address bar. What opens?',
          right: 2,
          options: [
            ['The app, because the link fits a rule', 'The rules are only used when someone **taps** a link, for example in a chat or a mail.'],
            ['An error page', 'The address is a normal web page, so nothing breaks.'],
            ['The website, and that is normal', 'Typing an address means “I want this website”. Test with a link in Notes or Messages instead.'],
          ],
        },
        {
          ask: 'What do you write in Xcode under Associated Domains?',
          right: 0,
          options: [
            ['`applinks:gym.example.com`', 'The service, a colon, and only the domain.'],
            ['`https://gym.example.com`', 'The word `applinks:` is missing, so iOS doesn’t know what this website is for.'],
            ['`applinks:gym.example.com/class/*`', 'No paths here. Paths belong in the file on the website.'],
          ],
        },
        {
          ask: 'The file had a mistake. You fix it on the server. Mia installed the app yesterday, and her links still open Safari an hour later. Why?',
          right: 1,
          options: [
            ['The fix was wrong', 'Maybe, but you can’t tell from her phone yet. It still uses an old copy.'],
            ['Her phone and Apple’s servers still have an old copy', 'Apple’s servers fetch the file within about a day. Phones look for a new one about once a week, or when the app is installed again.'],
            ['iOS only reads the file once, so she needs a new phone', 'It does read it again, but not right away.'],
          ],
        },
        {
          ask: 'The rules are `"/class/*"` first, then `"/class/print/*"` with `exclude`. Someone taps `/class/print/yoga`. What opens?',
          right: 1,
          options: [
            ['Safari, because of `exclude`', 'iOS never gets to that rule. The first one already fits.'],
            ['The app', '`/class/*` fits `print/yoga` too, and the first rule that fits wins. Put the special case first.'],
            ['Both, one after the other', 'iOS picks one. It stops at the first rule that fits.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'The website is right and iOS opens the gym app. Now the app must **pass the link to React Native**. There are two moments: the app was closed, or it was already open. iOS gives the link in a different place each time.',
      file: 'SceneDelegate.swift',
      lang: 'swift',
      code: `
// 1. The app was closed. The link is in the options.
func scene(_ scene: UIScene,
  willConnectTo session: UISceneSession,
  options connectionOptions: UIScene.ConnectionOptions) {

  // ...the window is made here
  reactNativeFactory?.startReactNative(
    withModuleName: "Gym",
    in: window,
    connectionOptions: [[options]]
  )
}

// 2. The app was already open.
func scene(_ scene: UIScene,
  continue [[activity]]: NSUserActivity) {
  [[manager]].scene(scene, continue: userActivity)
}`,
      gaps: {
        options: {
          answer: 'connectionOptions',
          hint: 'iOS gave us the options at the top of this function. What are they called?',
          say: (v) =>
            v === 'nil'
              ? '`nil` means “nothing”. Then the link is lost, and `Linking.getInitialURL()` gives `null`.'
              : v === 'options'
                ? 'Close. In Swift, `options` is the name for the caller. **Inside** the function, use the second name.'
                : undefined,
        },
        activity: { answer: 'userActivity', hint: 'Look at the last line. It uses this name.' },
        manager: {
          answer: 'RCTLinkingManager',
          hint: 'It is React Native’s native half of `Linking`. Its name starts with `RCT`.',
          say: (v) => (/^linking$/i.test(v) ? '`Linking` is the JavaScript name. The native class is `RCT`, then `LinkingManager`.' : /^rctlinkingmanager$/i.test(v) ? 'Right name. Check the capital letters.' : undefined),
        },
      },
      wrong: { options: 'nil', activity: 'userActivity', manager: 'RCTLinkingManager' },
      View: ({ right }) => {
        const open = right.activity && right.manager;
        return (
          <Phone title="Gym" label="Gym app" height={262}>
            <span className="text-xs text-soft">Mia taps a link to the yoga class</span>
            <Item title="App was closed" sub={right.options ? 'Shows: Yoga class' : 'Shows: Home. Link is lost'} tone={right.options ? 'good' : 'bad'} />
            <Item title="App was open" sub={open ? 'Shows: Yoga class' : 'Nothing changes'} tone={open ? 'good' : 'bad'} />
          </Phone>
        );
      },
      passed: 'Now both moments work. In JS, `Linking.getInitialURL()` gives the first one, and the `url` event gives the second one.',
      simulated: 'We compare your words with the right ones. Swift doesn’t run here.',
    },
    {
      kind: 'text',
      title: 'Now write the file yourself',
      task: 'Write the file for the gym’s website. The team ID is `ABCDE12345` and the bundle ID is `com.example.gym`. Links like `/class/yoga` open the app. Links like `/class/print/yoga` stay on the website. So does everything else, like `/jobs`.',
      file: 'apple-app-site-association',
      lang: 'json',
      starter: `{
  "applinks": {
    "details": [

    ]
  }
}
`,
      answer: `{
  "applinks": {
    "details": [
      {
        "appIDs": ["ABCDE12345.com.example.gym"],
        "components": [
          { "/": "/class/print/*", "exclude": true },
          { "/": "/class/*" }
        ]
      }
    ]
  }
}
`,
      alts: [
        `{ "applinks": { "details": [ {
  "components": [
    { "exclude": true, "/": "/class/print/*", "comment": "for the printer" },
    { "/": "/class/?*", "comment": "opens the class" }
  ],
  "appID": "ABCDE12345.com.example.gym"
} ] } }`,
        `{ "applinks": { "details": [ {
  "appIDs": ["ABCDE12345.com.example.gym"],
  "components": [
    { "/": "*/print/*", "exclude": true },
    { "/": "/jobs", "exclude": true },
    { "/": "/class/*" }
  ]
} ] } }`,
      ],
      wrong: [
        `{ "applinks": { "details": [ {
  "appIDs": ["ABCDE12345.com.example.gym"],
  "components": [ { "/": "/class/*" }, { "/": "/class/print/*", "exclude": true } ]
} ] } }`,
        `{ "applinks": { "details": [ {
  "appIDs": ["com.example.gym"],
  "components": [ { "/": "/class/print/*", "exclude": true }, { "/": "/class/*" } ]
} ] } }`,
        `{ "applinks": { "details": [ {
  "appIDs": ["ABCDE12345.com.example.gym"],
  "components": [ { "/": "/class/print/*", "exclude": true }, { "/": "/class/*" }, ]
} ] } }`,
      ],
      hints: [
        'Inside `details` goes one object `{ }`. It needs two things: `"appIDs"` and `"components"`. Both are lists.',
        'The app’s name in this file is the team ID, a dot, then the bundle ID.',
        'A rule looks like `{ "/": "/class/*" }`. To keep a link on the website, add `"exclude": true`.',
        'The first rule that fits wins. So the rule for `/class/print/*` must come first.',
      ],
      checks: [
        {
          name: 'It is valid JSON',
          test: (text) => {
            const json = parseJson(text);
            return json.ok || json.message;
          },
        },
        {
          name: NAMES_APP,
          test: (text) => {
            const json = parseJson(text);
            if (!json.ok) return 'We can check this once the JSON is valid.';
            const details = detailsOf(json.value);
            if (details.length === 0) return 'Add one object `{ }` inside `"details": [ ]`.';
            const ids = details.flatMap(idsOf);
            if (ids.includes(GYM)) return true;
            if (ids.includes('com.example.gym')) return 'The team ID is missing. Write `ABCDE12345`, a dot, and then the bundle ID.';
            return ids.length ? `The file names ${ids.map((id) => `“${String(id)}”`).join(', ')}. It should be the team ID, a dot, and the bundle ID.` : 'Add `"appIDs"` with a list that has our app in it.';
          },
        },
        ...GYM_LINKS.map(({ path, app }) => ({
          name: `${path} opens ${app ? 'the app' : 'the website'}`,
          test: (text: string) => {
            const json = parseJson(text);
            if (!json.ok || !detailsOf(json.value).some((detail) => idsOf(detail).includes(GYM))) return 'We can check this once the file names the app.';
            if (!detailsOf(json.value).some((detail) => listOf(detail.components).length + listOf(detail.paths).length > 0)) return 'There are no rules yet. Add them in `"components"`.';
            if (opensApp(json.value, GYM, path) === app) return true;
            if (app) return `No rule opens \`${path}\` in the app. Add a rule that ends with a star.`;
            return path.includes('print')
              ? `\`${path}\` opens the app. It needs its own rule with \`"exclude": true\`, and that rule must come **before** the general one.`
              : `\`${path}\` opens the app too. A rule is too wide. It should start with \`/class/\`.`;
          },
        })),
      ],
      View: ({ text, passed }) => {
        const json = parseJson(text);
        const known = passed.includes(NAMES_APP);
        return (
          <Phone title="Links in a mail" label="What each link opens" height={292}>
            {GYM_LINKS.map(({ path, name, app }) => {
              const opens = known && json.ok && opensApp(json.value, GYM, path);
              return <Item key={path} title={name} sub={path} right={<Badge tone={opens === app ? 'good' : 'bad'}>{opens ? 'App' : 'Safari'}</Badge>} />;
            })}
          </Phone>
        );
      },
      passed: 'The file works. The special rule comes first, and the name has the team ID in front.',
      simulated: 'We really read your JSON and try three links on it. The website and the phone are not real.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Use one address for the whole website',
        body: 'Some people visit `gym.example.com` and some visit `www.gym.example.com`. Now everyone goes to `www`. The app is not touched: it still lists `applinks:gym.example.com`.',
      },
      file: 'server.js',
      lang: 'js',
      diff: `
  const app = express();

+ // Send everyone to www
+ app.use((req, res, next) => {
+   if (req.hostname === 'gym.example.com') {
+     const to = 'https://www.gym.example.com' + req.url;
+     return res.redirect(301, to);
+   }
+   next();
+ });
+
  app.use('/.well-known', express.static('well-known'));
  app.use('/', website);`,
      bug: {
        line: 'res.redirect(301, to)',
        why: 'Now **every** address is redirected, also `/.well-known/apple-app-site-association`. iOS needs that file directly, with no redirect.',
        miss: 'That line does its job. Think about the one file iOS wants from `gym.example.com`. What answer does it get now?',
        missAt: {
          "express.static('well-known')": 'This line still works, but only for requests that get this far. What happens before it?',
          "req.hostname === 'gym.example.com'": 'This picks the right visitors. Look at what happens to them, and to **all** their requests.',
        },
      },
      questions: [
        {
          ask: 'Who gets hurt?',
          right: 0,
          options: [
            ['People who tap a gym link: it opens Safari instead of the app', 'New installs can’t get the file, and old installs can lose it when they check again. Nobody sees an error message.'],
            ['Everyone who visits the website', 'The website is fine. A browser follows a redirect without a problem.'],
            ['Nobody, because iOS follows redirects', 'Safari does, but iOS doesn’t follow them for this file. Apple’s docs say so.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 2,
          options: [
            ['Rename the file to `apple-app-site-association.json`', 'iOS looks for the name without an ending. That would break it even more.'],
            ['Use 302 instead of 301', 'Both are redirects. Neither one works for this file.'],
            ['Move the `/.well-known` line above the redirect', 'Then the file is answered first, and everyone else still goes to `www`.'],
          ],
        },
      ],
      takeaway: 'when a PR touches the web server, ask: **does `/.well-known/apple-app-site-association` still answer with 200, on every domain the app lists?**',
    },
  ],
  recap: {
    points: [
      'The app lists the website with `applinks:`. The website lists the app with team ID, dot, bundle ID.',
      'The file is at `/.well-known/apple-app-site-association`, on `https`, with no redirect.',
      'Rules are read from top to bottom, and the first one that fits wins.',
      'iOS gets the file from Apple’s servers when the app is installed. A fix can take days to reach a phone.',
      'If the link opens Safari, iOS tells nobody why. Check both sides, one by one.',
    ],
    explain: {
      ask: 'A tester says: “the link in our email opens Safari, not the app”. What do you check?',
      answer:
        'First I ask how they tested. Typing the address in Safari always stays in Safari, so I send them a link in Notes and they tap it. They can also press it long: iOS then offers the app and Safari, and remembers what they pick. Then I check the app: does it list applinks and this exact domain? Then the website: I open the apple-app-site-association file with curl and look for a 200 answer, not a redirect. In the file I check the team ID, the bundle ID and the rules. If I fixed something today, I install the app again, because the phone keeps an old copy.',
    },
    sources: [
      { title: 'Apple docs: Supporting associated domains', url: 'https://developer.apple.com/documentation/xcode/supporting-associated-domains' },
      { title: 'Apple TN3155: Debugging universal links', url: 'https://developer.apple.com/documentation/technotes/tn3155-debugging-universal-links' },
      { title: 'Apple docs: Rules in applinks.Details.Components', url: 'https://developer.apple.com/documentation/bundleresources/applinks/details-swift.dictionary/components-swift.dictionary' },
      { title: 'React Native docs: Linking', url: 'https://reactnative.dev/docs/linking' },
    ],
    versions: 'New React Native 0.89 apps use `SceneDelegate.swift`. Older apps without a scene do the same in `AppDelegate`. While you develop, `applinks:your.site?mode=developer` skips Apple’s servers.',
  },
};
