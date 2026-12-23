import { useRef, useState } from 'react';
import { Badge, Btn, Choice, cn, DataTable, Item, Phone, Rich, Row, Side, Sides, useTimeouts } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- 1. watch ---------- */

type Config = 'Debug' | 'Staging' | 'Release';
const SCHEMES = ['Recipes', 'Recipes Staging'] as const;
type Scheme = (typeof SCHEMES)[number];
const BUILT: Record<Config, { name: string; server: string; tools: string }> = {
  Debug: { name: 'Recipes Dev', server: 'dev.example.com', tools: 'Developer menu: yes' },
  Staging: { name: 'Recipes Beta', server: 'test.example.com', tools: 'Developer menu: no' },
  Release: { name: 'Recipes', server: 'api.example.com', tools: 'Developer menu: no' },
};

function Watch({ done }: WatchProps) {
  const [scheme, setScheme] = useState<Scheme>('Recipes Staging');
  const [archiveUses, setArchiveUses] = useState<Record<Scheme, 'Release' | 'Staging'>>({ Recipes: 'Release', 'Recipes Staging': 'Release' });
  const [built, setBuilt] = useState<{ action: 'Run' | 'Archive'; config: Config } | null>(null);
  const [building, setBuilding] = useState(false);
  const seen = useRef(new Set<string>());
  const { after, clear } = useTimeouts();

  const build = (action: 'Run' | 'Archive') => {
    clear();
    setBuilding(true);
    const config: Config = action === 'Run' ? 'Debug' : archiveUses[scheme];
    after(500, () => {
      setBuilding(false);
      setBuilt({ action, config });
      if (action === 'Archive') seen.current.add(config);
      if (seen.current.has('Release') && seen.current.has('Staging')) done();
    });
  };
  const forget = (fn: () => void) => {
    clear();
    setBuilding(false);
    setBuilt(null);
    fn();
  };
  const result = built && BUILT[built.config];
  const verdict = !built
    ? 'Your testers wait for a test app. It must talk to `test.example.com`. Press **Archive** to make it.'
    : built.action === 'Run'
      ? '**Run** uses Debug. That is the build for you, while you work. You can’t send it to testers.'
      : built.config === 'Release'
        ? 'This app talks to the **real** server. If testers order dinner, a real cook starts to cook. The scheme says that Archive uses Release. Change it below.'
        : 'That’s the one. Its own name, the test server, and no developer menu.';

  return (
    <Sides>
      <Side label="What comes out">
        <Phone title={building ? 'Building…' : result ? result.name : 'No app yet'} label="The app" height={244}>
          {result && !building ? (
            <>
              <Item title={result.server} sub="The server it talks to" tone={built?.action === 'Run' ? undefined : built?.config === 'Staging' ? 'good' : 'bad'} />
              <Item title={`Built with ${built?.config}`} sub={result.tools} />
            </>
          ) : (
            <p className="m-auto text-center text-sm text-soft">{building ? 'Xcode is working' : 'Press Run or Archive'}</p>
          )}
        </Phone>
      </Side>
      <Side label="Xcode">
        <Row>
          <Btn variant="primary" onClick={() => build('Archive')}>
            Archive
          </Btn>
          <Btn onClick={() => build('Run')}>Run</Btn>
        </Row>
        <p aria-live="polite" className="min-h-20 text-sm">
          <Rich>{verdict}</Rich>
        </p>
        <Choice label="Scheme" options={SCHEMES} value={scheme} onChange={(next) => forget(() => setScheme(next))} />
        <DataTable label="What the scheme says" head={['Button', 'Uses the settings of']} rows={[['Run', 'Debug'], ['Archive', <b key="a">{archiveUses[scheme]}</b>]]} />
        <Choice
          label={`In “${scheme}”, Archive uses`}
          options={['Release', 'Staging'] as const}
          value={archiveUses[scheme]}
          onChange={(next) => forget(() => setArchiveUses({ ...archiveUses, [scheme]: next }))}
        />
      </Side>
    </Sides>
  );
}

/* ---------- 5. write: read an .xcconfig like Xcode does ---------- */

const SHARED = `PRODUCT_BUNDLE_IDENTIFIER = com.example.gym
APP_NAME = Gym
API_HOST = api.gym.example.com`;

type Settings = Record<string, string>;
type Line = { kind: 'set'; name: string; value: string } | { kind: 'include'; file: string } | { kind: 'bad'; text: string };

/** Like Xcode: `//` starts a comment, and one `;` at the end is dropped. */
const readLines = (text: string): Line[] =>
  text.split('\n').flatMap((raw): Line[] => {
    const line = raw.replace(/\/\/.*$/, '').trim();
    if (!line) return [];
    const include = /^#include\??\s*"([^"]+)"$/.exec(line);
    if (include) return [{ kind: 'include', file: include[1].replace(/^\.\//, '') }];
    const set = /^([A-Za-z_]\w*)\s*=\s*(.*)$/.exec(line);
    return set ? [{ kind: 'set', name: set[1], value: set[2].replace(/\s*;$/, '').trim() }] : [{ kind: 'bad', text: line }];
  });

function readConfig(text: string): Settings {
  const raw: Settings = {};
  for (const line of readLines(text)) {
    // `$(inherited)`, or the setting's own name, means the value it had until now
    if (line.kind === 'set') raw[line.name] = line.value.replace(/\$[({](\w+)[)}]/g, (all, name: string) => (name === 'inherited' || name === line.name ? (raw[line.name] ?? '') : all));
    if (line.kind === 'include' && line.file === 'Shared.xcconfig') Object.assign(raw, readConfig(SHARED));
  }
  const fill = (value: string, depth = 0): string => (depth > 8 ? value : value.replace(/\$[({](\w+)[)}]/g, (_, name: string) => fill(raw[name] ?? '', depth + 1)));
  return Object.fromEntries(Object.entries(raw).map(([name, value]) => [name, fill(value).trim()]));
}

const includesShared = (text: string) => readLines(text).some((line) => line.kind === 'include' && line.file === 'Shared.xcconfig');

/** Checks one setting and explains the usual mistakes. */
const wants = (name: string, value: string) => (text: string) => {
  const got = readConfig(text)[name];
  if (got === value) return true as const;
  const lines = readLines(text);
  const at = lines.findIndex((line) => line.kind === 'set' && line.name === name);
  const own = lines[at];
  if (at < 0 || own.kind !== 'set') return got ? `\`${name}\` is still \`${got}\`, the value from the shared file. Give it a new value.` : `There is no \`${name}\` yet. Write it, then \`=\`, then the value.`;
  if (/^["'].*["']$/.test(own.value)) return 'Take away the quotes. In this file they become a part of the value.';
  if (lines.some((line, i) => i > at && line.kind === 'include')) return 'Your line is right, but the `#include` comes after it. The last value wins, so the shared file wins. Put the `#include` first.';
  return `\`${name}\` is \`${got || 'empty'}\`. It should be \`${value}\`.`;
};

const HomeIcon = ({ name, host, tone }: { name: string; host: string; tone: 'plain' | 'good' | 'bad' }) => (
  <div className="grid min-w-0 flex-1 justify-items-center gap-1.5 text-center">
    <div className={cn('grid size-14 place-items-center rounded-2xl border bg-muted text-lg font-semibold', tone === 'good' && 'border-good-line bg-good-bg text-good', tone === 'bad' && 'border-bad-line bg-bad-bg text-bad')}>{name.slice(0, 1) || '?'}</div>
    <span className="text-sm font-medium [overflow-wrap:anywhere]">{name || 'no name'}</span>
    <span className="text-xs text-soft [overflow-wrap:anywhere]">{host || 'no server'}</span>
  </div>
);

export const lesson: Lesson = {
  id: 'schemes-configurations',
  goal: 'make a test version of your app with its own name and server, and know which version Xcode builds.',
  words: [
    ['Build configuration', 'A named set of settings, like Debug or Release. It says **how** the app is built.'],
    ['Scheme', 'A small plan in Xcode. It says **what** to build, and which configuration each button uses.'],
    ['Target', 'One thing Xcode can build: your app, a widget, a set of tests.'],
    ['Archive', 'The build you send to other people, through TestFlight or the App Store.'],
    ['.xcconfig', 'A plain text file with build settings, one on each line.'],
    ['Staging', 'A copy of the real thing, for testing. It has its own server with fake data.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Which app did you build?',
      intro: 'You want to send a **test app** to your testers. Someone made a scheme called “Recipes Staging” for that. Press **Archive** and look at the server. Then fix the scheme and archive again.',
      View: Watch,
      takeaway: 'The name of a scheme does nothing. What counts is the **configuration** behind each button. **Run** normally uses Debug, and **Archive** normally uses Release.',
      simulated: 'This is a model. In Xcode, you find this table under Product, Scheme, Edit Scheme. A real archive takes minutes.',
    },
    codeStep({
      title: 'Where the settings live',
      intro: 'You can click settings in Xcode, or write them in `.xcconfig` files. Text files are easier to read in a PR. Here are four small files under each other. Pick a configuration and see which lines count.',
      file: 'Four .xcconfig files',
      lang: 'swift',
      code: `
// Base.xcconfig
PRODUCT_BUNDLE_IDENTIFIER = com.example.recipes
APP_NAME = Recipes
API_HOST = api.example.com

// Debug.xcconfig
#include "Base.xcconfig"
API_HOST = dev.example.com

// Staging.xcconfig
#include "Base.xcconfig"
PRODUCT_BUNDLE_IDENTIFIER = com.example.recipes.beta
APP_NAME = Recipes Beta
API_HOST = test.example.com

// Release.xcconfig
#include "Base.xcconfig"`,
      controls: { config: choice('Configuration', ['Debug', 'Staging', 'Release']) },
      frames: ({ config }) => {
        const base = { name: 'Recipes', server: 'api.example.com', 'bundle ID': 'com.example.recipes' };
        return [
          {
            at: `// ${config}.xcconfig`,
            say:
              config === 'Debug'
                ? 'You press **Run**. The scheme says: Run uses Debug. So Xcode opens this file.'
                : config === 'Staging'
                  ? 'You press **Archive** in the staging scheme. It says: Archive uses Staging. So Xcode opens this file.'
                  : 'You press **Archive** in the normal scheme. It says: Archive uses Release. So Xcode opens this file.',
          },
          { at: '// Base.xcconfig', say: 'The first line there is `#include`. It means: read the other file first, as if its lines were written here. Now we know the bundle ID (the app’s unique name).', vars: { 'bundle ID': base['bundle ID'] } },
          { at: ['APP_NAME = Recipes', 'API_HOST = api.example.com'], say: 'These two names are our own. Xcode doesn’t know what `API_HOST` means. It only keeps the value, so other files can use it.', vars: base },
          ...(config === 'Debug'
            ? [{ at: 'API_HOST = dev.example.com', say: 'The same name again. **The last value wins.** So your own build talks to the dev server. Everything else stays as it was.', vars: { ...base, server: 'dev.example.com' } }]
            : config === 'Staging'
              ? [
                  { at: 'com.example.recipes.beta', say: 'A different bundle ID makes it a **different app** for iOS. So testers can have the real app and the test app next to each other.', vars: { ...base, 'bundle ID': 'com.example.recipes.beta' } },
                  { at: ['APP_NAME = Recipes Beta', 'API_HOST = test.example.com'], say: 'A new name under the icon, and the test server. The last value wins again.', vars: { name: 'Recipes Beta', server: 'test.example.com', 'bundle ID': 'com.example.recipes.beta' } },
                ]
              : [{ at: '// Release.xcconfig', say: 'Nothing comes after the `#include`, so nothing changes. That is a nice habit: the real app is the normal case, and the others say what is different.', vars: base }]),
        ];
      },
      View: ({ frame }) => (
        <Phone title="Home screen" label="The app you get" height={216}>
          <div className="m-auto flex">
            <HomeIcon name={frame.vars?.name ?? '…'} host={frame.vars?.server ?? '…'} tone="plain" />
          </div>
        </Phone>
      ),
      more: {
        title: 'How does my app read API_HOST?',
        body: 'Put it in `Info.plist` with `$(API_HOST)`. Xcode fills in the value while it builds. Swift can read it there and give it to JavaScript through a native module, and there are libraries for this. One React Native detail: the build script looks at the **name** of the configuration. If it contains `Debug`, you get the developer version of your JavaScript. Any other name, like Staging, gets the small and fast one, packed inside the app.',
        lang: 'xml',
        code: `<key>CFBundleDisplayName</key>
<string>$(APP_NAME)</string>
<key>ApiHost</key>
<string>$(API_HOST)</string>`,
      },
      simulated: 'We follow Xcode’s rules by hand. No app is built here. The code colours are borrowed from Swift.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'A parking app has Debug, Staging and Release.',
      questions: [
        {
          ask: 'Someone writes this line in `Staging.xcconfig`. What does the app get?',
          code: 'API_URL = https://test.parking.example.com',
          lang: 'text',
          right: 0,
          options: [
            ['`https:`', '`//` starts a comment in this kind of file, also in the middle of a line. The rest is gone. That’s why many teams save only the host name, and add `https://` in code.'],
            ['`https://test.parking.example.com`', 'It looks right, and that’s the trap. In this file `//` is a comment.'],
            ['Nothing, the build stops with an error', 'There is no error at all. The app gets a broken address, and you notice when it runs.'],
          ],
        },
        {
          ask: 'The staging app has a new name and a new server, but the **same bundle ID** as the real app. A tester installs it. What happens to the real app on that phone?',
          right: 2,
          options: [
            ['Both apps are there, side by side', 'iOS looks at the bundle ID, not at the name. Same ID means same app.'],
            ['iOS says the name is taken', 'Names can be the same or different. iOS doesn’t check them.'],
            ['It is replaced by the staging app', 'For iOS this is another version of the same app. Give staging its own bundle ID.'],
          ],
        },
        {
          ask: 'The parking app also gets a small **widget** for the home screen. What do you add in Xcode?',
          right: 1,
          options: [
            ['A new configuration', 'A configuration changes **how** something is built. A widget is a new thing.'],
            ['A new target', 'A widget is another product with its own code. That is what a target is for. A test server is only another setting, so that is a configuration.'],
            ['A new scheme, nothing else', 'A scheme only picks from the targets that exist.'],
          ],
        },
        {
          ask: 'You change `APP_NAME` in `Staging.xcconfig`, but the app keeps the old name. In Xcode’s **Build Settings** tab, the target has its own `APP_NAME`. Which one wins?',
          right: 1,
          options: [
            ['The file, because it was changed last', 'Time doesn’t matter here. Xcode has a fixed order.'],
            ['The target’s own setting', 'A value typed into the target beats the file. Delete it there (select it and press Delete), and the file counts again.'],
            ['They are put together', 'Only if you write `$(inherited)` yourself.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A scheme is a file too, so you can see it in a PR. This is the scheme **Library Staging** for a library app (shortened). While you work, it should use the settings for developers. The build you send to testers should use Staging.',
      file: 'Library Staging.xcscheme',
      lang: 'xml',
      code: `
<Scheme version = "1.7">
  <LaunchAction
    buildConfiguration = "[[run]]"
    launchStyle = "0" />
  <[[archive]]
    buildConfiguration = "[[config]]"
    revealArchiveInOrganizer = "YES" />
</Scheme>`,
      gaps: {
        run: {
          answer: 'Debug',
          hint: '“Launch” is what happens when you press Run. Which configuration is made for developers?',
          say: (v) => (v === 'Release' ? 'Then you work with the store version: no developer menu and no fast refresh.' : /^debug$/i.test(v) ? 'Right, but with a capital D. The name must match exactly.' : undefined),
        },
        archive: { answer: 'ArchiveAction', hint: 'The other one is called `LaunchAction`. This one is for Archive.', say: (v) => (/^archive$/i.test(v) ? 'Almost. Look how the other button is written: `LaunchAction`.' : undefined) },
        config: {
          answer: 'Staging',
          hint: 'The testers need the test server. Which of the three configurations is that?',
          say: (v) => (v === 'Release' ? 'That is what Xcode writes at first. But then testers get the real server.' : v === 'Library Staging' ? 'That is the name of the **scheme**. Here we need the name of the configuration.' : undefined),
        },
      },
      wrong: { run: 'Debug', archive: 'ArchiveAction', config: 'Release' },
      View: ({ values, right }) => (
        <DataTable
          label="What each button builds"
          head={['Button', 'Settings', 'Server']}
          rows={[
            ['Run', right.run ? 'Debug' : values.run || '?', right.run ? <Badge key="r" tone="good">dev server</Badge> : <Badge key="r">not set</Badge>],
            [
              'Archive',
              right.archive ? values.config || '?' : '?',
              right.archive && right.config ? <Badge key="a" tone="good">test server</Badge> : right.archive && values.config === 'Release' ? <Badge key="a" tone="bad">real server</Badge> : <Badge key="a">not set</Badge>,
            ],
          ]}
        />
      ),
      passed: 'Now the name of the scheme and what it does fit together.',
      simulated: 'We compare your words with the right ones. A real scheme file has more lines, and Xcode writes it for you.',
    },
    {
      kind: 'text',
      title: 'Now write a staging file',
      task: 'A gym app has a `Shared.xcconfig` with its normal settings: `PRODUCT_BUNDLE_IDENTIFIER = com.example.gym`, `APP_NAME = Gym` and `API_HOST = api.gym.example.com`. Write `Staging.xcconfig`. Include the shared file. Then change three things: the bundle ID is `com.example.gym.beta`, the name is `Gym Beta`, and the host is `test.gym.example.com`.',
      file: 'Staging.xcconfig',
      lang: 'swift',
      starter: `// Staging.xcconfig

`,
      answer: `// Staging.xcconfig
#include "Shared.xcconfig"

PRODUCT_BUNDLE_IDENTIFIER = com.example.gym.beta
APP_NAME = Gym Beta
API_HOST = test.gym.example.com
`,
      alts: [
        `#include "./Shared.xcconfig" // the normal settings
API_HOST=test.gym.example.com
APP_NAME=Gym Beta
PRODUCT_BUNDLE_IDENTIFIER=com.example.gym.beta`,
        `// the test version
SUFFIX = beta
STAGE = test
#include "Shared.xcconfig"
APP_NAME = Gym Beta
PRODUCT_BUNDLE_IDENTIFIER = com.example.gym.$(SUFFIX)
API_HOST = \${STAGE}.gym.example.com`,
        `#include "Shared.xcconfig"
PRODUCT_BUNDLE_IDENTIFIER = $(inherited).beta;
APP_NAME = $(inherited) Beta;
API_HOST = test.gym.example.com;`,
      ],
      wrong: [
        `PRODUCT_BUNDLE_IDENTIFIER = com.example.gym.beta
APP_NAME = Gym Beta
API_HOST = test.gym.example.com
#include "Shared.xcconfig"`,
        `#include "Shared.xcconfig"
PRODUCT_BUNDLE_IDENTIFIER = "com.example.gym.beta";
APP_NAME = "Gym Beta";
API_HOST = "test.gym.example.com";`,
        `#include "Shared.xcconfig"
APP_NAME = Gym Beta
API_HOST = https://test.gym.example.com`,
        `#include "Shared.xcconfig"
PRODUCT_BUNDLE_IDENTIFIER = com.example.gym.beta
APP_NAME = Gym Beta
API_HOST = test.gym.example.com
this is the test version`,
      ],
      hints: [
        'The first line reads the shared file: `#include "Shared.xcconfig"`',
        'A setting is a name, `=`, and a value. No quotes: they would become a part of the value.',
        'Use the same three names as in the shared file. The last value wins, so your lines come after the `#include`.',
        'The three lines: `PRODUCT_BUNDLE_IDENTIFIER = com.example.gym.beta`, `APP_NAME = Gym Beta`, `API_HOST = test.gym.example.com`.',
      ],
      checks: [
        {
          name: 'It includes the shared file',
          test: (text) => {
            const bad = readLines(text).find((line) => line.kind === 'bad');
            if (includesShared(text)) return bad?.kind === 'bad' ? `The \`#include\` is right. But Xcode can’t read the line “${bad.text}”.` : true;
            if (/include/i.test(text)) return 'Write it like this: `#include "Shared.xcconfig"`. With a `#`, and double quotes around the file name.';
            return bad?.kind === 'bad' ? `Xcode can’t read the line “${bad.text}”.` : 'Start with `#include` and the name of the shared file in double quotes.';
          },
        },
        { name: 'It has its own bundle ID', test: wants('PRODUCT_BUNDLE_IDENTIFIER', 'com.example.gym.beta') },
        { name: 'It is called “Gym Beta”', test: wants('APP_NAME', 'Gym Beta') },
        {
          name: 'It talks to the test server',
          test: (text) => (/^\s*API_HOST\s*=\s*https?:/m.test(text) ? 'Only the host, without `https://`. In this file `//` starts a comment, so the rest would be gone.' : wants('API_HOST', 'test.gym.example.com')(text)),
        },
      ],
      View: ({ text }) => {
        const now = readConfig(text);
        const id = now.PRODUCT_BUNDLE_IDENTIFIER ?? '';
        const same = id === 'com.example.gym';
        const ok = id === 'com.example.gym.beta';
        return (
          <Phone title="A tester’s home screen" label="After installing staging" height={268}>
            <div className="mt-2 flex gap-3">
              {!same && <HomeIcon name="Gym" host="api.gym.example.com" tone="plain" />}
              <HomeIcon name={now.APP_NAME ?? ''} host={now.API_HOST ?? ''} tone={ok ? 'good' : 'bad'} />
            </div>
            <p className="mt-auto text-center text-xs text-soft">{same ? 'Same bundle ID: the real app was replaced.' : ok ? 'Two apps, side by side.' : 'This app has no good bundle ID yet.'}</p>
          </Phone>
        );
      },
      passed: 'Four lines, and you have a test version. Everything you don’t mention comes from the shared file.',
      simulated: 'We really read your file: includes, comments, and “the last value wins”. But no app is built.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Better logs in our archives',
        body: 'Our archives had no logs, so bugs were hard to find. I switched one setting, and now all logs are there. The build is green, and it was even **faster** than before.',
      },
      file: 'Parking.xcscheme',
      lang: 'xml',
      diff: `
  <Scheme version = "1.7">
    <TestAction buildConfiguration = "Debug">
    </TestAction>
    <LaunchAction buildConfiguration = "Debug">
    </LaunchAction>
    <ProfileAction buildConfiguration = "Release">
    </ProfileAction>
-   <ArchiveAction buildConfiguration = "Release"
+   <ArchiveAction buildConfiguration = "Debug"
+     customArchiveName = "Parking"
      revealArchiveInOrganizer = "YES">
    </ArchiveAction>
  </Scheme>`,
      bug: {
        line: '<ArchiveAction buildConfiguration = "Debug"',
        why: 'Archive is what goes to the App Store. Now users get the **Debug** build: slow JavaScript, the dev server, and a developer menu when they shake the phone.',
        miss: 'That line is fine. Ask for each action: who gets the app that this button makes?',
        missAt: {
          'LaunchAction buildConfiguration': 'Run is for you, while you work. Debug is right here.',
          'TestAction buildConfiguration': 'Tests normally run with Debug. That is what Xcode sets up.',
          customArchiveName: 'This is only the name in Xcode’s list of archives. It changes nothing in the app.',
        },
      },
      questions: [
        {
          ask: 'Who gets hurt?',
          right: 1,
          options: [
            ['Developers, because Run is slow now', 'Run didn’t change.'],
            ['Every user, after the next release', 'Their app is slow and talks to the wrong server. And no test failed, so nobody notices before the release.'],
            ['Nobody, because Apple rejects Debug builds', 'Don’t count on that. Apple’s rules for uploads don’t promise to stop a Debug build. Checking it is your job.'],
          ],
        },
        {
          ask: 'What should the agent do to see logs from real users?',
          right: 2,
          options: [
            ['Use Debug only on Fridays', 'Then users get the slow app only on Fridays. That’s not better.'],
            ['Make a second app for the logs', 'Users won’t install a second app for you.'],
            ['Set Archive back to Release, and add a crash or log tool that works in Release', 'Release stays fast, and you still learn about problems.'],
          ],
        },
      ],
      takeaway: 'when a `.xcscheme` file changes, look at `ArchiveAction` first: **is it still the configuration your users should get?**',
    },
  ],
  recap: {
    points: [
      'A configuration is **how** to build. A scheme is **what** to build, and which configuration each button uses.',
      'Run normally uses Debug. Archive normally uses Release. Check it before you send a build.',
      'In `.xcconfig` files the last value wins, and `//` starts a comment, also inside a web address.',
      'A test app next to the real app needs its own bundle ID.',
      'New server or name: a configuration. New product, like a widget: a target.',
    ],
    explain: {
      ask: 'A tester asks: “why does the staging app show real orders?” How do you find out?',
      answer:
        'The staging app talks to the real server, so it was built with the wrong settings. First I open the scheme and look at Archive: which configuration does it use? Often it still says Release. If it says Staging, I open the staging settings and look at the server address. Maybe the value in the target wins over our file, or the address was cut off after https because of the two slashes. Then I build it again, and I check the server name inside the app before I send it.',
    },
    sources: [
      { title: 'Apple docs: Customizing the build schemes for a project', url: 'https://developer.apple.com/documentation/xcode/customizing-the-build-schemes-for-a-project' },
      { title: 'Apple docs: Adding a build configuration file', url: 'https://developer.apple.com/documentation/xcode/adding-a-build-configuration-file-to-your-project' },
      { title: 'Apple docs: Configuring the build settings of a target', url: 'https://developer.apple.com/documentation/xcode/configuring-the-build-settings-of-a-target' },
      { title: 'React Native docs: Publishing to the App Store', url: 'https://reactnative.dev/docs/publishing-to-app-store' },
    ],
    versions: 'In a new React Native app, the bundle ID is typed into the target, and the target wins. Delete it there before you put it in a file. React Native also has its own `.xcconfig` file, and yours must `#include` it. With Swift packages, `npx react-native spm update` tells you the exact line. With CocoaPods, run `pod install` after you add a configuration.',
  },
};
