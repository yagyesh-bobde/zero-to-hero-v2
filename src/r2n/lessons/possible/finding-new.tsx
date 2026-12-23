import { Lock } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Badge, Btn, cn, Item, Log, Note, Panel, Phone, Side, Sides, type LogLine, type Tone } from '../../kit';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

type Spot = 'screen' | 'clock' | 'widget' | 'other';
const SPOTS: { id: Spot; button: string; name: string; owner: string; answer: string; tone: Tone; why: string }[] = [
  { id: 'screen', button: 'My screen', name: 'My app’s screen', owner: 'My app', answer: 'Yes', tone: 'good', why: 'Everything inside your app is yours. Here you can draw anything, with React Native alone.' },
  {
    id: 'clock',
    button: 'The clock',
    name: 'The clock on top',
    owner: 'The phone',
    answer: 'Partly',
    tone: 'warn',
    why: 'The phone draws the clock. Your app can only ask for **light** or **dark**, and only while it is open. Pink is not on the list.',
  },
  {
    id: 'widget',
    button: 'My widget',
    name: 'My widget',
    owner: 'Both',
    answer: 'Yes, with rules',
    tone: 'info',
    why: 'You may fill the box. But the phone cuts its shape, and decides when it changes. On iPhone it is a small extra program, not a React Native screen.',
  },
  { id: 'other', button: 'Another app', name: 'Another app', owner: 'Somebody else', answer: 'No', tone: 'bad', why: 'Each app lives in its own closed room. No library can open that door. An Android app may float a bubble **on top**, if the person allows it. The app below stays as it is.' },
];
const PINK = { background: 'var(--part-possible)' };

/** A small phone where also the top bar can change. */
function PaintPhone({ spot }: { spot: Spot | null }) {
  const inApp = spot === 'screen' || spot === 'clock';
  return (
    <div role="group" aria-label="Phone" className="mx-auto w-full max-w-[250px] rounded-[34px] border border-strong bg-muted p-2 shadow-sm">
      <div className="flex h-[250px] flex-col overflow-hidden rounded-[27px] border bg-card transition-colors" style={inApp ? PINK : undefined}>
        <div className={cn('flex h-10 shrink-0 items-center justify-between px-5 text-[15px] font-semibold', inApp && 'text-(--pic-on)', spot === 'clock' && 'dark:text-background')}>
          <span className={cn('rounded-md px-1', spot === 'clock' && 'outline-2 outline-dashed')}>9:41</span>
          {spot === 'clock' && <span className="text-xs">Light or dark. Not pink.</span>}
        </div>
        {inApp ? (
          <div className="grid flex-1 content-start gap-2 p-3">
            <div className="rounded-xl bg-card px-3 py-2 text-[15px] font-semibold">My app</div>
            <div className="h-12 rounded-xl bg-card" />
            <div className="h-12 rounded-xl bg-card" />
          </div>
        ) : (
          <div className="grid flex-1 content-start gap-4 p-4">
            <div className={cn('grid h-20 place-items-center rounded-3xl border text-sm font-medium', spot === 'widget' ? 'text-(--pic-on) dark:text-background' : 'bg-muted text-soft')} style={spot === 'widget' ? PINK : undefined}>
              My widget
            </div>
            <div className="grid grid-cols-3 gap-3 text-center text-xs text-soft">
              {['My app', 'Another', 'Photos'].map((name) => {
                const shut = spot === 'other' && name === 'Another';
                return (
                  <div key={name} className="grid justify-items-center gap-1">
                    <span className={cn('grid size-12 place-items-center rounded-2xl border bg-muted', shut && 'border-bad-line bg-bad-bg text-bad')}>{shut && <Lock aria-hidden className="size-5" />}</span>
                    {name}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Watch({ done }: WatchProps) {
  const [spot, setSpot] = useState<Spot | null>(null);
  const [tried, setTried] = useState<Spot[]>([]);
  const all = SPOTS.every(({ id }) => tried.includes(id));
  useEffect(() => {
    if (all) done();
  }, [all, done]);
  const now = SPOTS.find(({ id }) => id === spot);
  return (
    <Sides>
      <div className="grid content-start gap-4">
        <div className="grid grid-cols-2 gap-2">
          {SPOTS.map(({ id, button }) => (
            <Btn
              key={id}
              variant={spot === id ? 'soft' : 'outline'}
              onClick={() => {
                setSpot(id);
                setTried((old) => [...old, id]);
              }}
            >
              {button}
            </Btn>
          ))}
        </div>
        <PaintPhone spot={spot} />
      </div>
      <Side label="Can I paint it pink?">
        <div className="min-h-[134px] sm:min-h-[104px]">
          <Note tone={now?.tone ?? 'plain'}>{now ? now.why : 'Pick something to paint.'}</Note>
        </div>
        <div className="grid gap-1.5">
          {SPOTS.map(({ id, name, owner, answer, tone }) => (
            <Item key={id} title={name} sub={tried.includes(id) ? `Drawn by: ${owner.toLowerCase()}` : 'Not tried yet'} right={tried.includes(id) ? <Badge tone={tone}>{answer}</Badge> : <Badge>?</Badge>} />
          ))}
        </div>
      </Side>
    </Sides>
  );
}

const PHONES = ['iPhone, iOS 27', 'Android 17', 'Android 12', 'Web page'] as const;
const FACTS: Record<(typeof PHONES)[number], { os: string; version: string; number: number; needs?: number }> = {
  'iPhone, iOS 27': { os: "'ios'", version: "'27.3' (text)", number: 27, needs: 9 },
  'Android 17': { os: "'android'", version: '37 (number)', number: 37, needs: 37 },
  'Android 12': { os: "'android'", version: '31 (number)', number: 31, needs: 37 },
  'Web page': { os: "'web'", version: 'not used', number: 0 },
};
const Look = ({ who, when, href, children }: { who: string; when: string; href: string; children: ReactNode }) => (
  <li className="grid gap-0.5">
    <span className="flex justify-between gap-3 text-sm">
      <strong className="font-medium">{who}</strong>
      <span className="text-soft">{when}</span>
    </span>
    <a href={href} target="_blank" rel="noreferrer" className="text-[13px] text-info underline underline-offset-2 [overflow-wrap:anywhere]">
      {children}
    </a>
  </li>
);

type Library = { deprecated: boolean; newArch: 'yes' | 'no' | 'unknown'; monthsOld: number };
const fine: Library = { deprecated: false, newArch: 'yes', monthsOld: 2 };

export const lesson: Lesson = {
  id: 'finding-new',
  goal: 'find out if an idea is possible, and on which phones, before you ask an agent to build it.',
  words: [
    ['API', 'A door that a system opens for apps on purpose. No door means you can’t do it, or not in a safe way.'],
    ['WWDC', 'Apple’s yearly event for developers, in June. Here you hear first what the next iPhone software can do.'],
    ['Google I/O', 'Google’s yearly event for developers, in May. It shows what is new in Android.'],
    ['Release notes', 'The official list of what is new, changed or broken in one version.'],
    ['Fallback', 'What people get when their phone can’t do the new thing.'],
    ['Deprecated', 'The makers say: don’t use this any more.'],
    ['New Architecture', 'The way React Native talks to the phone today. Since version 0.82 it is the only way, so a library must support it.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Whose pixels are these?',
      intro: 'You want to paint things **pink**. Try all four. The first question for every idea is: **who draws that piece of the screen?**',
      View: Watch,
      takeaway: 'Your own screen: do what you like. A piece the phone draws: only what the phone offers. Another app: no. So ask **who owns it** before you ask how to build it.',
      simulated: 'A drawing of a phone. The rules are the real ones from Apple’s and Google’s docs.',
    },
    codeStep({
      title: 'It exists. But on which phones?',
      intro: 'A party app invites friends. Android 17 has a new contact picker: people choose a few friends, and the app sees only those. iPhones have had one for years. Older phones need a **fallback**: here, typing the number.',
      file: 'inviteMode.js',
      lang: 'js',
      code: `
import { Platform } from 'react-native';

// Lowest version that has it. Copied from the docs.
const NEEDS = { ios: 9, android: 37 };

export function inviteMode() {
  const needed = NEEDS[Platform.OS];
  if (needed === undefined) return 'type';

  const version = parseInt(Platform.Version, 10);
  if (version >= needed) return 'pick';

  return 'type';
}`,
      controls: { phone: choice('The app runs on', PHONES) },
      frames: ({ phone }) => {
        const { os, version, number, needs } = FACTS[phone];
        const start = [
          { at: 'const NEEDS', say: 'The docs say “Android 17 (API level 37)”. **Careful:** Android counts its versions twice. People say 17, but code sees the **API level**, 37.', vars: { 'Platform.OS': os } },
          { at: 'const needed', say: needs ? `\`Platform.OS\` is ${os}, so we need at least ${needs}.` : `\`Platform.OS\` is ${os}. It isn’t in our list, so \`needed\` is \`undefined\`.`, vars: { 'Platform.OS': os, needed: `${needs}` } },
        ];
        if (!needs) return [...start, { at: 'needed === undefined', say: 'We don’t know this place, so we don’t try. People type the number. That always works.', vars: { needed: 'undefined', result: "'type'" } }];
        return [
          ...start,
          {
            at: 'parseInt',
            say: os === "'ios'" ? 'On iPhone the version is a **text**, `\'27.3\'`. `parseInt` makes it a number: 27.' : `On Android the version is already a number: ${number}. \`parseInt\` does no harm.`,
            vars: { 'Platform.Version': version, version: `${number}`, needed: `${needs}` },
          },
          number >= needs
            ? { at: "return 'pick'", say: `${number} is enough. We show the phone’s own picker. No permission question needed.`, vars: { version: `${number}`, needed: `${needs}`, result: "'pick'" } }
            : { at: 'version >= needed', say: `${number} is less than ${needs}. This phone doesn’t have the new picker. The party goes on: people type the number.`, vars: { version: `${number}`, needed: `${needs}`, result: "'type'" } },
        ];
      },
      View: ({ values, isLast }) => {
        const { number, needs } = FACTS[values.phone];
        const pick = needs !== undefined && number >= needs;
        return (
          <>
            <Phone os={values.phone.startsWith('Android') ? 'android' : 'ios'} title="Invite friends" label="What the person sees" height={205}>
              {!isLast && <div className="grid flex-1 place-items-center text-[13px] text-soft">Checking the phone…</div>}
              {isLast && pick && (
                <>
                  <Item title="Ada" right={<Badge tone="good">Chosen</Badge>} />
                  <Item title="Ben" right={<Badge tone="good">Chosen</Badge>} />
                </>
              )}
              {isLast && !pick && (
                <>
                  <div className="text-[13px]">Phone number</div>
                  <div className="rounded-xl border px-3 py-2 text-[13px] text-soft">Type it here</div>
                </>
              )}
            </Phone>
            <Panel title="Where new things show up first">
              <ul className="grid gap-3">
                <Look who="iPhone" when="June, at WWDC" href="https://developer.apple.com/whats-new/">
                  developer.apple.com/whats-new
                </Look>
                <Look who="Android" when="May, at Google I/O" href="https://developer.android.com/blog">
                  developer.android.com/blog
                </Look>
                <Look who="React Native" when="All year" href="https://reactnative.dev/blog">
                  reactnative.dev/blog
                </Look>
              </ul>
            </Panel>
          </>
        );
      },
      more: {
        title: 'Where do I find the version number?',
        body: 'On the official page of the feature. Apple shows it near the top, like “iOS 16.0+”. Android writes “Added in API level 37”. Each new Android also has a page with **behavior changes**: things that can break your app. Read that one too. Can’t find a page? Then ask the agent for the link, and open it yourself.',
        lang: 'text',
        code: `Android 7   API 24    Android 13  API 33
Android 10  API 29    Android 14  API 34
Android 12  API 31    Android 15  API 35
Android 12L API 32    Android 16  API 36
                      Android 17  API 37`,
      },
    }),
    {
      kind: 'guess',
      title: 'Possible, partly, or no?',
      intro: 'Four ideas from a team meeting. For each one, think: who owns this, and is there a door?',
      questions: [
        {
          ask: '“Our cooking app gets a **widget that plays a video** on the home screen.”',
          right: 2,
          options: [
            ['Possible', 'A widget is not a small app. The phone draws it, and only takes parts from a fixed list. No video player is on the list, on iPhone or Android.'],
            ['Partly: the video plays without sound', 'It doesn’t play at all. On iPhone, even an animation in a widget may take two seconds at most.'],
            ['No', 'There is no video part for widgets. Show a good picture, and let a tap open the video in your app.'],
          ],
        },
        {
          ask: '“The login code arrives as a text message. People put it in the field with **one tap**.”',
          right: 0,
          options: [
            ['Possible', 'The keyboard offers the code. In React Native you only say what the field is for: `textContentType="oneTimeCode"` on iPhone, `autoComplete="sms-otp"` on Android.'],
            ['Partly: we must ask to read all messages', 'You never see the messages. The phone reads the code and offers it. No permission needed.'],
            ['No, messages are private', 'They are, and they stay private. The phone gives you only the code, after a tap.'],
          ],
        },
        {
          ask: '“Our app **reads messages from other chat apps** and makes a summary.”',
          right: 1,
          options: [
            ['Possible on both', 'On iPhone there is no door for this. Other apps are closed rooms.'],
            ['Partly: some of it, only on Android', 'An Android app can see **notifications** of other apps, if the person allows it in the settings. Not the chats themselves. It is very private, so expect hard questions. On iPhone: no.'],
            ['No, on neither of them', 'Close. But Android has a door for notifications: `NotificationListenerService`.'],
          ],
        },
        {
          ask: 'It is **June**. Apple shows a great new thing for the next iPhone software. When can you give it to everybody who uses your app?',
          right: 2,
          options: [
            ['Right away', 'In June there are only test versions, for developers. You can try it, but your users don’t have it.'],
            ['In autumn, all at once', 'The new iOS comes in autumn: iOS 27 came out in September 2026. But not everybody updates, and old iPhones may not get it.'],
            ['Bit by bit from autumn, with a fallback for the others', 'Test it in summer, ship it in autumn, and keep something that works for older phones.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Is this library still alive?',
      intro: 'An agent wants to install `react-native-star-rain` (a made-up name). If npm answers `E404`, there is no library with that name: agents sometimes make one up. If it exists, ask three things: **when** did its versions come out, did the makers **give up** on it, and which **React Native** does it ask for?',
      file: 'Terminal',
      lang: 'sh',
      code: `
# On which day did each version come out?
npm view react-native-star-rain [[when]]

# Do the makers say: stop using it?
npm view react-native-star-rain [[gone]]

# Which React Native does it ask for?
npm view react-native-star-rain [[needs]]`,
      gaps: {
        when: {
          answer: 'time',
          alts: ['time --json'],
          hint: 'A clock shows it. Four letters, and it starts with t.',
          say: (v) =>
            /^(time\.)?modified$/.test(v)
              ? 'Careful: that day also moves when no new version came out, sometimes years later. Ask for the whole list. The word is shorter.'
              : /^versions?$/.test(v)
                ? 'That gives you the numbers, but not the days.'
                : /^(time\.)?created$/.test(v)
                  ? 'That is only the **first** day of the library. We want the day of every version.'
                  : /^(dates?|days?|updated|latest|last|when|released?|published)$/i.test(v)
                    ? 'Good idea, but npm uses another word. A clock shows it.'
                    : undefined,
        },
        gone: {
          answer: 'deprecated',
          hint: 'The word for “don’t use this any more”. It starts with `de` and ends with `ated`.',
          say: (v) => (/^depreciated$/i.test(v) ? 'Almost. Without the i: `deprecated`.' : /^(archived|dead|old)$/i.test(v) ? 'npm uses another word. It starts with d.' : undefined),
        },
        needs: {
          answer: 'peerDependencies',
          hint: 'A library writes down which version of its neighbours it needs: its **peers**. The word is `peer…`',
          say: (v) => (v === 'dependencies' ? 'Those are the things it brings along. React Native is already in your app, so it is a **peer**.' : /^peerdependenc(y|ies)$/i.test(v) ? 'Almost. Check the capital D and the ending: `peerDependencies`.' : undefined),
        },
      },
      wrong: { when: 'versions', gone: 'deprecated', needs: 'dependencies' },
      View: ({ right, passed }) => {
        const lines: LogLine[] = [];
        if (right.when) lines.push({ text: '$ …time', tone: 'info' }, "'1.4.1': '2021-11-02T15:40:08.000Z'", { text: "'1.4.2': '2022-03-14T09:12:40.000Z'", tone: 'bad' });
        if (right.gone) lines.push({ text: '$ …deprecated', tone: 'info' }, '(prints nothing: that is good)');
        if (right.needs) lines.push({ text: '$ …peerDependencies', tone: 'info' }, { text: "{ 'react-native': '*' }", tone: 'warn' });
        return (
          <div className="grid gap-3">
            <Log label="What npm answers" lines={lines} empty="Fill a gap to get an answer." height={190} />
            <Item title="Would I use it?" sub={passed ? 'The last version is more than 4 years old' : 'We don’t know enough yet'} right={<Badge tone={passed ? 'bad' : 'plain'}>{passed ? 'No' : '?'}</Badge>} className="[&_.truncate]:whitespace-normal" />
          </div>
        );
      },
      passed:
        'Three facts in one minute. `*` means “any version”. Good libraries write that too, so it tells you nothing. Now open **reactnative.directory** and the GitHub page. Look for support of the **New Architecture** (the only way React Native talks to the phone since version 0.82), an example app, answers to recent issues, and who takes care of it.',
      simulated: 'The answers are made up and cut short, but look like real ones. In the real list, the newest version is on the last line.',
    },
    {
      kind: 'write',
      title: 'Write your own library judge',
      task:
        'Turn those checks into code. Write `judge(library)`. It gets an object like `{ deprecated: false, newArch: \'yes\', monthsOld: 2 }` and returns one word. **1.** `\'no\'` if `deprecated` is true, or if `newArch` is `\'no\'`. **2.** `\'careful\'` if `newArch` is `\'unknown\'`, or if `monthsOld` is more than 12. **3.** `\'yes\'` for the rest. If more than one rule fits, the **first** one wins.',
      file: 'judge.js',
      starter: `// newArch is 'yes', 'no' or 'unknown'
// monthsOld: months since the last version
export function judge(library) {

}
`,
      answer: `// newArch is 'yes', 'no' or 'unknown'
// monthsOld: months since the last version
export function judge(library) {
  if (library.deprecated || library.newArch === 'no') return 'no';
  if (library.newArch === 'unknown' || library.monthsOld > 12) return 'careful';
  return 'yes';
}
`,
      alts: [
        `export const judge = ({ deprecated, newArch, monthsOld }) => {
  const dead = deprecated || newArch === 'no';
  const risky = newArch !== 'yes' || monthsOld > 12;
  return dead ? 'no' : risky ? 'careful' : 'yes';
};`,
        `export function judge(library) {
  let answer = 'yes';
  if (library.monthsOld > 12) answer = 'careful';
  if (library.newArch === 'unknown') answer = 'careful';
  if (library.newArch === 'no') answer = 'no';
  if (library.deprecated) answer = 'no';
  return answer;
}`,
      ],
      wrong: [
        `export function judge(library) {
  if (library.newArch === 'unknown' || library.monthsOld > 12) return 'careful';
  if (library.deprecated || library.newArch === 'no') return 'no';
  return 'yes';
}`,
        `export function judge(library) {
  if (library.deprecated || !library.newArch) return 'no';
  if (library.monthsOld > 12) return 'careful';
  return 'yes';
}`,
        `export function judge(library) {
  if (library.deprecated || library.newArch === 'no') return 'no';
  if (library.newArch === 'unknown' || library.monthsOld >= 12) return 'careful';
  return 'yes';
}`,
      ],
      hints: [
        'Begin with the hardest rule: `if (library.deprecated || …) return \'no\';`',
        '`newArch` is a text, so compare it: `library.newArch === \'no\'`',
        'After that: `if (library.newArch === \'unknown\' || library.monthsOld > 12) return \'careful\';` and at the end `return \'yes\';`',
      ],
      run: {
        env: 'web',
        preview: `
const EXAMPLES = [
  ['camera-kit', { deprecated: false, newArch: 'yes', monthsOld: 2 }],
  ['old-but-calm', { deprecated: false, newArch: 'yes', monthsOld: 20 }],
  ['who-knows', { deprecated: false, newArch: 'unknown', monthsOld: 3 }],
  ['star-rain', { deprecated: false, newArch: 'no', monthsOld: 57 }],
  ['push-classic', { deprecated: true, newArch: 'yes', monthsOld: 4 }],
];
function Preview() {
  return (
    <div>
      {EXAMPLES.map(([name, library]) => (
        <div key={name} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '9px 0' }}>
          <div>
            <strong>{name}</strong>
            <div className="soft" style={{ fontSize: 13 }}>
              {library.monthsOld} months old, new arch: {library.newArch}{library.deprecated ? ', deprecated' : ''}
            </div>
          </div>
          <strong>{typeof judge === 'function' ? String(judge(library) ?? '…') : '…'}</strong>
        </div>
      ))}
    </div>
  );
}`,
        checks: [
          {
            name: 'A healthy library gets a yes',
            run: async (t) => {
              const got = await t.call('judge', fine);
              t.expect(got === 'yes', `Not deprecated, New Architecture, 2 months old: you returned ${JSON.stringify(got) ?? 'nothing'}. It should be “yes”.`);
              const edge = await t.call('judge', { ...fine, monthsOld: 12 });
              t.expect(edge === 'yes', `Exactly 12 months old: you returned ${JSON.stringify(edge) ?? 'nothing'}. “More than 12” starts after 12, so it should still be “yes”.`);
            },
          },
          {
            name: 'Dead or too old-fashioned: no',
            run: async (t) => {
              const gone = await t.call('judge', { ...fine, deprecated: true });
              t.expect(gone === 'no', `A deprecated library: you returned ${JSON.stringify(gone) ?? 'nothing'}. It should be “no”.`);
              const arch = await t.call('judge', { ...fine, newArch: 'no' });
              t.expect(arch === 'no', `\`newArch\` is “no”: you returned ${JSON.stringify(arch) ?? 'nothing'}. It should be “no”.`);
            },
          },
          {
            name: 'Old, or nobody knows: careful',
            run: async (t) => {
              const old = await t.call('judge', { ...fine, monthsOld: 13 });
              t.expect(old === 'careful', `13 months old: you returned ${JSON.stringify(old) ?? 'nothing'}. It should be “careful”.`);
              const unknown = await t.call('judge', { ...fine, newArch: 'unknown' });
              t.expect(unknown === 'careful', `\`newArch\` is “unknown”: you returned ${JSON.stringify(unknown) ?? 'nothing'}. It should be “careful”.`);
            },
          },
          {
            name: 'If two rules fit, the first one wins',
            run: async (t) => {
              const both = await t.call('judge', { deprecated: true, newArch: 'unknown', monthsOld: 40 });
              t.expect(both === 'no', `Deprecated **and** 40 months old: you returned ${JSON.stringify(both) ?? 'nothing'}. “no” is the stronger rule, so check it first.`);
              const arch = await t.call('judge', { deprecated: false, newArch: 'no', monthsOld: 40 });
              t.expect(arch === 'no', `\`newArch\` is “no” **and** it is 40 months old: you returned ${JSON.stringify(arch) ?? 'nothing'}. “no” is the stronger rule, so check it first.`);
            },
          },
        ],
      },
      passed: 'Your judge works. “careful” doesn’t mean no: some small libraries are finished and still fine. It means: build a tiny test, and look closer.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Use the new contact picker for carpools',
        body: 'The docs say the new picker needs **Android 17**, so we check for that. Everybody else keeps the old form. Tested on a new phone with Android 17: works great.',
      },
      file: 'addRiders.js',
      lang: 'js',
      diff: `
  import { Platform } from 'react-native';
+ import { pickContacts } from './native/contacts';

  export async function addRiders(openForm) {
+   const isAndroid = Platform.OS === 'android';
+   if (isAndroid && Platform.Version >= 17) {
+     const riders = await pickContacts();
+     return riders;
+   }
    return openForm();
  }`,
      bug: {
        line: 'Platform.Version >= 17',
        why: 'On Android, `Platform.Version` is the **API level**. Android 17 is API level 37. Every phone that can run this app has at least 24, so this check is always true.',
        miss: 'That line is fine. The PR talks about “Android 17”. Which number does the code see?',
        missAt: {
          "Platform.OS === 'android'": 'Good: the version means something else on iPhone, so it checks the system first.',
          'await pickContacts()': 'This works on phones that have the picker. Which phones get here?',
          'return openForm()': 'A good fallback. But who ever reaches it?',
        },
      },
      questions: [
        {
          ask: 'Who gets hurt?',
          right: 1,
          options: [
            ['People with Android 17', 'They have the new picker. For them it works, and that is why the test looked great.'],
            ['People with older Android phones', 'The app tries to open a picker that their phone doesn’t have. They get an error, and never see the old form.'],
            ['People with an iPhone', 'They go straight to the old form, as before.'],
          ],
        },
        {
          ask: 'What is the smallest fix?',
          right: 0,
          options: [
            ['Compare with 37', '`Platform.Version >= 37`. Then older phones get the form again. Test it on one new phone and one old phone.'],
            ['Compare with the text `\'17\'`', 'The number is still the wrong one. JavaScript turns the text into 17.'],
            ['Remove the check, and only use the picker', 'Then older phones have no way at all to add riders.'],
          ],
        },
      ],
      takeaway: 'for every new ability, ask: **“from which version, and what do the others get?”** And check if the number is an Android version or an API level.',
    },
  ],
  recap: {
    points: [
      '**Who owns it?** Your app, the phone, or another app. That often answers the question.',
      '**Is there an official door?** Find the page at developer.apple.com or developer.android.com. Read the lowest version, the permission and the limits.',
      '**Do the stores allow it?** Apple’s review guidelines and Google Play’s policies can say no to things that work.',
      '**Who builds it?** A living library, your own native code, or a separate small program, like a widget.',
      '**Then test small.** One screen, one button, on a real phone. Also on an old one.',
      '**Hear about new things:** Google I/O in May, WWDC in June, and the three pages from step 2. The map in this course is a good start too.',
    ],
    explain: {
      ask: 'You want your parking app to show the time that is left on the lock screen. What do you write to your agent, before it builds anything?',
      answer:
        'Don’t build anything yet. I want to show the parking time that is left on the lock screen, in a React Native 0.89 app without Expo, on iPhone and Android. First tell me if it is possible, partly possible, or not, for each system. For each one, give me the link to the official page, the lowest version, the permissions, and store rules that matter. Which libraries do it? Show me their last release and if they support the New Architecture. If there is none: do we need native code or a separate program? What do people with older phones see? Say clearly what you are not sure about. Then plan the smallest test that I can try on my own phone.',
    },
    sources: [
      { title: 'Apple: what’s new, every year from June', url: 'https://developer.apple.com/whats-new/' },
      { title: 'Apple: news for developers', url: 'https://developer.apple.com/news/' },
      { title: 'Apple: iOS release notes', url: 'https://developer.apple.com/documentation/ios-ipados-release-notes' },
      { title: 'Apple: App Review Guidelines', url: 'https://developer.apple.com/app-store/review/guidelines/' },
      { title: 'Android Developers’ Blog (new address)', url: 'https://developer.android.com/blog' },
      { title: 'Android 17: new features', url: 'https://developer.android.com/about/versions/17/features' },
      { title: 'Android 17: behavior changes for all apps', url: 'https://developer.android.com/about/versions/17/behavior-changes-all' },
      { title: 'Google Play: developer policies', url: 'https://play.google/developer-content-policy/' },
      { title: 'React Native blog', url: 'https://reactnative.dev/blog' },
      { title: 'React Native Directory: find and compare libraries', url: 'https://reactnative.directory/' },
      { title: 'Android: the new contact picker', url: 'https://developer.android.com/about/versions/17/features/contact-picker' },
      { title: 'Apple: parts you can use in a widget', url: 'https://developer.apple.com/documentation/widgetkit/swiftui-views' },
      { title: 'Android: listening to notifications', url: 'https://developer.android.com/reference/android/service/notification/NotificationListenerService' },
    ],
    versions: 'Checked in December 2026, with iOS 27, Android 17 (API 37) and React Native 0.89. The Android blog moved in October 2026: the old address, android-developers.googleblog.com, gets no new posts.',
  },
};
