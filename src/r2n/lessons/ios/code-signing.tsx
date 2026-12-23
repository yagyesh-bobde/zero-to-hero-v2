import { useState } from 'react';
import { Badge, Btn, Choice, cn, Item, Phone, Rich, Row, Side, Sides, Toggle } from '../../kit';
import { choice, codeStep, toggle, type Lesson, type WatchProps } from '../../types';

/* ---------- 1. watch ---------- */

type Part = 'certificate' | 'app' | 'device' | 'entitlement';
type Profile = { ada: boolean; sam: boolean; app: 'com.example.parking' | 'com.example.gym'; adaPhone: boolean; miaPhone: boolean; push: boolean };
const START: Profile = { ada: true, sam: false, app: 'com.example.parking', adaPhone: true, miaPhone: false, push: false };

const wrongPart = (p: Profile): Part | null => (!p.sam ? 'certificate' : p.app !== 'com.example.gym' ? 'app' : !p.push ? 'entitlement' : !p.miaPhone ? 'device' : null);
const MESSAGES: Record<Part, (p: Profile) => string> = {
  certificate: () => 'Provisioning profile “Gym Dev” doesn’t include signing certificate “Apple Development: Sam”.',
  app: (p) => `Provisioning profile “Gym Dev” has app ID “${p.app}”, which does not match the bundle ID “com.example.gym”.`,
  entitlement: () => 'Provisioning profile “Gym Dev” doesn’t support the Push Notifications capability.',
  device: () => 'Provisioning profile “Gym Dev” doesn’t include the currently selected device “Mia’s iPhone”.',
};
const FACTS: [Part, string, string][] = [
  ['certificate', 'Who signed it', 'Sam'],
  ['app', 'Which app', 'com.example.gym'],
  ['entitlement', 'Special rights', 'Push'],
  ['device', 'Which phone', 'Mia’s iPhone'],
];

function Watch({ done }: WatchProps) {
  const [profile, setProfile] = useState(START);
  const [result, setResult] = useState<Part | 'ok' | null>(null);
  const [failed, setFailed] = useState(false);
  const change = (next: Partial<Profile>) => {
    setProfile({ ...profile, ...next });
    setResult(null);
  };
  const install = () => {
    const wrong = wrongPart(profile);
    setResult(wrong ?? 'ok');
    if (wrong) setFailed(true);
    else if (failed) done();
  };
  const order: Part[] = FACTS.map(([part]) => part);
  const state = (part: Part) => (result === null ? null : result === 'ok' || order.indexOf(part) < order.indexOf(result) ? 'ok' : part === result ? 'bad' : null);

  return (
    <Sides>
      <Side label="The app Sam built">
        <div className="overflow-hidden rounded-xl border">
          {FACTS.map(([part, title, value]) => (
            <div key={part} className={cn('flex min-h-11 items-center justify-between gap-2 border-b px-3 py-2 text-sm last:border-0', state(part) === 'bad' && 'bg-bad-bg')}>
              <span className="text-soft">{title}</span>
              <span className="flex min-w-0 items-center gap-2 text-right font-medium">
                <span className="[overflow-wrap:anywhere]">{value}</span>
                {state(part) === 'ok' && <Badge tone="good">OK</Badge>}
                {state(part) === 'bad' && <Badge tone="bad">No</Badge>}
              </span>
            </div>
          ))}
        </div>
        <Row>
          <Btn variant="primary" onClick={install}>
            Install on Mia’s iPhone
          </Btn>
        </Row>
        <div aria-live="polite" className={cn('min-h-24 rounded-xl border p-3 text-sm', result === 'ok' && 'border-good-line bg-good-bg text-good', result && result !== 'ok' && 'border-bad-line bg-bad-bg text-bad')}>
          {result === null ? (
            <span className="text-soft">Xcode is ready.</span>
          ) : result === 'ok' ? (
            'Installed. The profile allows this person, this app, these rights and this phone.'
          ) : (
            <>
              <b>Xcode:</b> {MESSAGES[result](profile)}
            </>
          )}
        </div>
      </Side>
      <Side label="The profile “Gym Dev” (change it)">
        <div className="grid gap-1">
          <span className="text-sm font-medium">Who may sign</span>
          <Toggle label="Ada’s certificate" checked={profile.ada} onChange={(ada) => change({ ada })} />
          <Toggle label="Sam’s certificate" checked={profile.sam} onChange={(sam) => change({ sam })} />
        </div>
        <Choice label="Which app" options={['com.example.parking', 'com.example.gym'] as const} value={profile.app} onChange={(app) => change({ app })} />
        <div className="grid gap-1">
          <span className="text-sm font-medium">Which special rights</span>
          <Toggle label="Push notifications" checked={profile.push} onChange={(push) => change({ push })} />
        </div>
        <div className="grid gap-1">
          <span className="text-sm font-medium">Which phones</span>
          <Toggle label="Ada’s iPhone" checked={profile.adaPhone} onChange={(adaPhone) => change({ adaPhone })} />
          <Toggle label="Mia’s iPhone" checked={profile.miaPhone} onChange={(miaPhone) => change({ miaPhone })} />
        </div>
      </Side>
    </Sides>
  );
}

/* ---------- 5. write ---------- */

type SignedBuild = { certificate: string; app: string; device: string; entitlements: string[] };
type Allowed = { certificates: string[]; app: string; devices: string[] | null; entitlements: string[] };
const BUILD: SignedBuild = { certificate: 'Sam', app: 'com.example.gym', device: 'Mia’s iPhone', entitlements: ['push'] };
const PROFILE: Allowed = { certificates: ['Ada', 'Sam'], app: 'com.example.gym', devices: ['Mia’s iPhone', 'Ada’s iPhone'], entitlements: ['push', 'universal-links'] };
const say = (value: unknown) => (value === undefined ? 'nothing (`undefined`)' : `\`${JSON.stringify(value)}\``);

export const lesson: Lesson = {
  id: 'code-signing',
  goal: 'read a signing error from Xcode and know which of the four parts is wrong.',
  words: [
    ['Certificate', 'Proof of **who** you are. Apple gives it to you, and it belongs to a secret key on your Mac.'],
    ['Private key', 'The secret half of a certificate. Without it, you can’t sign anything.'],
    ['App ID', 'The name of **one app** at Apple: the team ID, a dot, and the bundle ID.'],
    ['Entitlement', 'A special right, like getting pushes. The app asks for it, and Apple must allow it.'],
    ['Provisioning profile', 'A file from Apple that puts it all together: these people, this app, these rights, these phones, until this date.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Why won’t it install?',
      intro: 'An iPhone only runs apps that Apple allows. Sam built the gym app and wants it on Mia’s iPhone. The **profile** is the permission slip, but it was made for someone else. Press **Install**, read the error, change the profile, and try again.',
      View: Watch,
      takeaway: 'A profile answers four questions: **who** signed it, **which app**, **which rights**, **which phones**. The app must fit all four. The error tells you which one is wrong.',
      simulated: 'This is a model. The messages are the ones Xcode 26 shows. In real life you change the profile on Apple’s website, or Xcode does it for you.',
    },
    codeStep({
      title: 'Look inside a profile',
      intro: 'A profile is a file that ends in `.mobileprovision`. Inside, there is a list you can read. Pick who signed the app, which phone it goes to, and what it asks for. iOS and Xcode check it like this.',
      file: 'Gym Dev.mobileprovision',
      lang: 'xml',
      code: `
<key>ExpirationDate</key>
<date>2027-06-01T00:00:00Z</date>

<key>DeveloperCertificates</key>
<array>
  <data>SAMS-CERTIFICATE</data>
</array>

<key>ProvisionedDevices</key>
<array>
  <string>ID-OF-MIAS-IPHONE</string>
</array>

<key>Entitlements</key>
<dict>
  <key>application-identifier</key>
  <string>ABCDE12345.com.example.gym</string>
  <key>aps-environment</key>
  <string>development</string>
</dict>`,
      controls: {
        who: choice('Signed by', ['Sam', 'Ada']),
        phone: choice('Goes to', ['Mia’s iPhone', 'Tom’s iPhone']),
        links: toggle('The app also asks for universal links'),
      },
      frames: ({ who, phone, links }) => {
        const vars = { signed: who, phone, 'asks for': links ? 'push, universal links' : 'push' };
        return [
          { at: '<date>', say: '**Until when?** A profile gets old, normally after a year. Then you need a new one. This one is still good.', vars },
          who === 'Ada'
            ? { at: 'SAMS-CERTIFICATE', say: '**Who?** Only Sam’s certificate is in the list. Ada signed this app, so the answer is no. The fix: put Ada’s certificate in the profile too, and download it again.', vars: { ...vars, result: 'certificate is missing' } }
            : { at: 'SAMS-CERTIFICATE', say: '**Who?** Sam signed the app, and Sam’s certificate is in the list. Good.', vars },
          ...(who === 'Ada'
            ? []
            : [
                { at: 'ABCDE12345.com.example.gym', say: '**Which app?** The team ID, a dot, and the bundle ID. It is the gym app. Good.', vars },
                links
                  ? { at: '<key>Entitlements</key>', say: '**Which rights?** The app asks for push and for universal links. The list has push, but `associated-domains` is not there. One missing right is enough for a no.', vars: { ...vars, result: 'entitlement is missing' } }
                  : { at: 'aps-environment', say: '**Which rights?** The app asks for push. `aps-environment` is the right to get pushes, and it is in the list. A profile may allow more than the app uses, but never less.', vars },
                ...(links
                  ? []
                  : [
                      phone === 'Mia’s iPhone'
                        ? { at: 'ID-OF-MIAS-IPHONE', say: '**Which phones?** Every iPhone has its own ID, called a UDID. Mia’s is in the list. All answers are yes, so the app starts.', vars: { ...vars, result: 'the app starts' } }
                        : { at: 'ID-OF-MIAS-IPHONE', say: '**Which phones?** Tom’s iPhone is not in the list. The fix: add his phone’s ID to Apple’s list of devices, and then make the profile again.', vars: { ...vars, result: 'device is missing' } },
                    ]),
              ]),
        ];
      },
      View: ({ frame, isLast, values }) => {
        const result = isLast ? frame.vars?.result : undefined;
        const ok = result === 'the app starts';
        return (
          <Phone title={values.phone} label="The phone" height={170}>
            {result ? <Item title={ok ? 'Gym' : 'Not installed'} sub={ok ? 'Welcome back' : `The ${result}`} tone={ok ? 'good' : 'bad'} /> : <p className="m-auto text-sm text-soft">Checking…</p>}
          </Phone>
        );
      },
      more: {
        title: 'Which kinds of profile are there?',
        body: '**Development**: for you, while you work. It has a list of phones. **Ad Hoc**: for testers without TestFlight. It has a list of phones too, at most 100 iPhones a year. **App Store**: for TestFlight and the store. It has **no** list of phones, because Apple signs the app again for everyone. With **Automatically manage signing** on, Xcode makes the profile, adds your phone and picks the certificate. These commands show what is really inside.',
        lang: 'sh',
        code: `# Which certificates can this Mac sign with?
security find-identity -v -p codesigning

# What does this profile allow?
security cms -D -i Gym.mobileprovision

# Which rights does this app ask for?
codesign --display --entitlements - Gym.app`,
      },
      simulated: 'The file is shortened, and we follow the rules by hand. Real certificates and phone IDs are long codes. Xcode may check in another order.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'A bike rental app has a small team: Ada, Sam and Tom.',
      questions: [
        {
          ask: 'Sam gets a new Mac. He downloads his certificate from Apple’s website and opens it. Xcode still says that he has no certificate to sign with. Why?',
          right: 1,
          options: [
            ['The download was broken', 'The file is fine. But it is only the public half.'],
            ['The private key is still on the old Mac', 'Apple never had the key, so the website can’t give it to him. He can export both together as a `.p12` file on the old Mac, or make a new certificate.'],
            ['A certificate works on one Mac only', 'It can work on many Macs, if the private key is there too.'],
          ],
        },
        {
          ask: 'Tom has a new iPhone. Ada adds its ID on Apple’s website. Then she sends him the **same** Ad Hoc file as last week. Does it install?',
          right: 2,
          options: [
            ['Yes, Apple knows the phone now', 'The phone doesn’t ask the website. It looks at the profile **inside** the app, and that one is a week old.'],
            ['Yes, after he restarts the phone', 'A restart changes nothing in the file.'],
            ['No, the app has the old profile inside', 'She makes the profile again, so the new phone is in it. Then she builds or signs the app again.'],
          ],
        },
        {
          ask: 'The team’s **distribution** certificate gets too old next week. The app is in the App Store. What do users notice?',
          right: 0,
          options: [
            ['Nothing', 'Apps in the store keep working. The team needs a new certificate only for the next upload.'],
            ['The app stops on all phones', 'Many people fear this. For App Store apps it isn’t true.'],
            ['The app is removed from the store', 'Apple removes apps when the **membership** ends, not when a certificate gets old.'],
          ],
        },
        {
          ask: 'A new tester gets the app through **TestFlight**. What do you do with the ID of her phone?',
          right: 1,
          options: [
            ['Add it to the profile, or it won’t install', 'That is for Development and Ad Hoc profiles.'],
            ['Nothing, you don’t need it', 'App Store profiles have no list of phones. She installs TestFlight and gets your invitation.'],
            ['Send it to Apple in a mail', 'No mail is needed for any kind of profile.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'You want to give the parking app to one tester, without TestFlight. So you need an **Ad Hoc** profile. Your team ID is `ABCDE12345`, and the bundle ID is `com.example.parking`. The app gets pushes from Apple’s **real** push server, not from the test server.',
      file: 'Parking Ad Hoc.mobileprovision',
      lang: 'xml',
      code: `
<key>[[devices]]</key>
<array>
  <string>ID-OF-THE-TESTERS-IPHONE</string>
</array>

<key>Entitlements</key>
<dict>
  <key>application-identifier</key>
  <string>[[app]]</string>
  <key>aps-environment</key>
  <string>[[push]]</string>
</dict>`,
      gaps: {
        devices: {
          answer: 'ProvisionedDevices',
          hint: 'You saw this key in the last profile, above the list of phones. It starts with “Provisioned”.',
          say: (v) => (/^provisioneddevices$/i.test(v) ? 'Right word. Check the capital letters.' : /^devices$/i.test(v) ? 'Almost. There is one more word in front.' : undefined),
        },
        app: {
          answer: 'ABCDE12345.com.example.parking',
          hint: 'The team ID, a dot, and the bundle ID.',
          say: (v) => (v === 'com.example.parking' ? 'That is only the bundle ID. The team ID goes in front.' : undefined),
        },
        push: {
          answer: 'production',
          hint: 'There are two values. `development` is Apple’s test server for pushes. What is the other one?',
          say: (v) => (v === 'development' ? 'That is the test server. The tester should get real pushes.' : /^(release|distribution)$/i.test(v) ? 'Good thinking, but Apple uses another word for “the real one”.' : undefined),
        },
      },
      wrong: { devices: 'ProvisionedDevices', app: 'com.example.parking', push: 'development' },
      View: ({ right }) => (
        <Phone title="The tester’s iPhone" label="What the tester gets" height={236}>
          {right.devices && right.app ? (
            <>
              <Item title="Parking" sub="Installed" tone="good" />
              <Item title={right.push ? '5 minutes left' : 'No pushes'} sub={right.push ? 'A push from your server' : 'Wrong push server'} tone={right.push ? 'info' : 'warn'} />
            </>
          ) : (
            <Item title="Can’t install" sub={!right.devices ? 'This phone is not in the profile' : 'The profile is for another app'} tone="bad" />
          )}
        </Phone>
      ),
      passed: 'The tester can install it, and pushes work. For a second tester you add the phone, make the profile again, and sign again.',
      simulated: 'We compare your words with the right ones. The file is shortened. A real profile is made by Apple, and you can’t change it by hand.',
    },
    {
      kind: 'write',
      title: 'Now be the iPhone',
      task: "Write the check yourself, in JavaScript. `problem(build, profile)` gives back what is wrong: `'certificate'`, `'app'`, `'device'` or `'entitlement'`. If everything fits, it gives back `null`. The comments show what the two objects look like. One special case: an App Store profile has `devices: null`. Then every phone is fine.",
      file: 'problem.js',
      starter: `// build = {
//   certificate: 'Sam',
//   app: 'com.example.gym',
//   device: 'Mia’s iPhone',
//   entitlements: ['push'],
// }
// profile = {
//   certificates: ['Ada', 'Sam'],
//   app: 'com.example.gym',
//   devices: ['Mia’s iPhone'],  // or null
//   entitlements: ['push', 'universal-links'],
// }

function problem(build, profile) {

}
`,
      answer: `function problem(build, profile) {
  if (!profile.certificates.includes(build.certificate)) {
    return 'certificate';
  }
  if (profile.app !== build.app) {
    return 'app';
  }
  if (profile.devices && !profile.devices.includes(build.device)) {
    return 'device';
  }
  const allowed = build.entitlements.every((right) =>
    profile.entitlements.includes(right)
  );
  return allowed ? null : 'entitlement';
}
`,
      alts: [
        `const problem = (build, { certificates, app, devices, entitlements }) => {
  const missing = build.entitlements.filter((e) => entitlements.indexOf(e) === -1);
  const list = [
    ['entitlement', missing.length > 0],
    ['device', devices !== null && !devices.some((d) => d === build.device)],
    ['app', app !== build.app],
    ['certificate', certificates.indexOf(build.certificate) < 0],
  ];
  const found = list.find(([, bad]) => bad);
  return found ? found[0] : null;
};`,
        `function problem(build, profile) {
  let result = null;
  for (const right of build.entitlements) {
    if (!new Set(profile.entitlements).has(right)) result = 'entitlement';
  }
  if (profile.devices != null && !profile.devices.includes(build.device)) result = 'device';
  if (build.app !== profile.app) result = 'app';
  if (!profile.certificates.includes(build.certificate)) result = 'certificate';
  return result;
}`,
      ],
      wrong: [
        `function problem(build, profile) {
  if (!profile.certificates.includes(build.certificate)) return 'certificate';
  if (profile.app !== build.app) return 'app';
  if (!profile.devices.includes(build.device)) return 'device';
  if (!build.entitlements.every((e) => profile.entitlements.includes(e))) return 'entitlement';
  return null;
}`,
        `function problem(build, profile) {
  if (!profile.certificates.includes(build.certificate)) return 'certificate';
  if (profile.app !== build.app) return 'app';
  if (profile.devices && !profile.devices.includes(build.device)) return 'device';
  if (!profile.entitlements.every((e) => build.entitlements.includes(e))) return 'entitlement';
  return null;
}`,
      ],
      hints: [
        'Four questions, one after the other. Each one is an `if` with a `return`. At the end: `return null;`',
        'Is something in a list? `profile.certificates.includes(build.certificate)`. Put a `!` in front for “is not in the list”.',
        'For the phones, first check that there is a list: `if (profile.devices && !profile.devices.includes(build.device))`.',
        'Every right the **build** asks for must be in the profile: `build.entitlements.every((right) => profile.entitlements.includes(right))`. The profile may allow more.',
      ],
      run: {
        env: 'web',
        preview: `
function Preview() {
  const ok = { certificate: 'Sam', app: 'com.example.gym', device: 'Mia’s iPhone', entitlements: ['push'] };
  const profile = { certificates: ['Ada', 'Sam'], app: 'com.example.gym', devices: ['Mia’s iPhone'], entitlements: ['push', 'universal-links'] };
  const cases = [
    ['Sam’s build', ok, profile],
    ['Tom’s build', { ...ok, certificate: 'Tom' }, profile],
    ['On Ada’s iPhone', { ...ok, device: 'Ada’s iPhone' }, profile],
    ['It also wants Health', { ...ok, entitlements: ['push', 'health'] }, profile],
    ['App Store profile', { ...ok, device: 'Any iPhone' }, { ...profile, devices: null }],
  ];
  const ask = (build, p) => {
    try { const r = problem(build, p); return r === null ? 'fits' : r === undefined ? 'no answer yet' : String(r); }
    catch (error) { return 'error: ' + error.message; }
  };
  return (
    <div>
      {cases.map(([name, build, p]) => (
        <p key={name} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, margin: '10px 0' }}>
          <span>{name}</span><b>{ask(build, p)}</b>
        </p>
      ))}
    </div>
  );
}`,
        checks: [
          {
            name: 'A build that fits gives null',
            run: async (t) => {
              const got = await t.call('problem', BUILD, PROFILE);
              t.expect(got === null, `Everything fits, so we expected \`null\`. We got ${say(got)}. The profile allows one right more than the build asks for. That is fine.`);
            },
          },
          {
            name: 'It finds a wrong certificate',
            run: async (t) => {
              const got = await t.call('problem', { ...BUILD, certificate: 'Tom' }, PROFILE);
              t.expect(got === 'certificate', `Tom signed the build, and the profile knows Ada and Sam. We expected \`"certificate"\` and got ${say(got)}.`);
            },
          },
          {
            name: 'It finds a wrong app',
            run: async (t) => {
              const got = await t.call('problem', BUILD, { ...PROFILE, app: 'com.example.parking' });
              t.expect(got === 'app', `The profile is for the parking app, and the build is the gym app. We expected \`"app"\` and got ${say(got)}.`);
            },
          },
          {
            name: 'It finds a phone that isn’t in the list',
            run: async (t) => {
              const got = await t.call('problem', { ...BUILD, device: 'Tom’s iPhone' }, PROFILE);
              t.expect(got === 'device', `Tom’s iPhone is not in the list. We expected \`"device"\` and got ${say(got)}.`);
            },
          },
          {
            name: 'It finds a missing right',
            run: async (t) => {
              const got = await t.call('problem', { ...BUILD, entitlements: ['push', 'health'] }, PROFILE);
              t.expect(got === 'entitlement', `The build asks for \`health\`, and the profile doesn’t allow it. We expected \`"entitlement"\` and got ${say(got)}.`);
            },
          },
          {
            name: 'An App Store profile takes every phone',
            run: async (t) => {
              const got = await t.call('problem', { ...BUILD, device: 'Any iPhone' }, { ...PROFILE, devices: null });
              t.expect(got === null, `\`devices\` is \`null\`, so there is no list and every phone is fine. We expected \`null\` and got ${say(got)}.`);
            },
          },
        ],
      },
      passed: 'All checks pass. Next time Xcode complains, ask your four questions in the same way.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Open library links in the app',
        body: 'Links to `library.example.com` now open our app. On my Mac it builds and works, because Xcode manages the signing. Our build server signs with the saved profile **Library App Store**. I didn’t touch that one, it already has push.',
      },
      file: 'Library.entitlements',
      lang: 'xml',
      diff: `
  <?xml version="1.0" encoding="UTF-8"?>
  <plist version="1.0">
  <dict>
    <key>aps-environment</key>
    <string>development</string>
+   <!-- Open our web links in the app -->
+   <key>com.apple.developer.associated-domains</key>
+   <array>
+     <string>applinks:library.example.com</string>
+   </array>
  </dict>
  </plist>`,
      bug: {
        line: 'com.apple.developer.associated-domains',
        ask: 'Tap the line that will break the build server.',
        why: 'The app now asks for a **new right**. The saved profile on the build server was made before, and it only allows push. So the next release build fails.',
        miss: 'That line is fine. Compare what the app asks for with what the saved profile allows.',
        missAt: {
          'aps-environment': 'Push was there before, and the saved profile has it.',
          '<string>development</string>': 'It looks odd, but it was there before. When you export for the store, the value `production` comes from the profile.',
          'applinks:library.example.com': 'The domain is written the right way. Look at the right itself, one step above.',
        },
      },
      questions: [
        {
          ask: 'Why did it work on the agent’s Mac?',
          right: 0,
          options: [
            ['Xcode made a new profile there by itself', 'With automatic signing, Xcode asks Apple for a fresh profile when the rights change. The build server uses a saved file.'],
            ['A Mac doesn’t check entitlements', 'It does. The profile on that Mac was a newer one.'],
            ['The build server has an old version of Xcode', 'Maybe, but that is not the reason here. Its profile is old.'],
          ],
        },
        {
          ask: 'What must happen before this is merged?',
          right: 2,
          options: [
            ['Take push out, so the number of rights is the same', 'The number doesn’t matter. Each right must be in the profile.'],
            ['Add the testers’ phones to the profile', 'An App Store profile has no list of phones.'],
            ['Turn on Associated Domains for the App ID, make the profile again, and give it to the build server', 'Now the profile allows both rights. First the App ID, then the profile, because the profile copies from it.'],
          ],
        },
      ],
      takeaway: 'when a `.entitlements` file changes, ask: **who makes the new profile, and does the build server get it?**',
    },
  ],
  recap: {
    points: [
      'Certificate: who. App ID: which app. Entitlements: which rights. Device list: which phones.',
      'The profile ties them together, and it is copied into the app.',
      'A certificate without its private key can’t sign. A `.p12` file has both.',
      'Development and Ad Hoc profiles have a list of phones. App Store profiles don’t.',
      'A new right or a new phone needs a new profile, and then a new signature.',
    ],
    explain: {
      ask: 'The build server fails with “doesn’t support the Push Notifications capability”. What do you tell the team?',
      answer:
        'The app asks for a right that our profile doesn’t allow. Somebody added push to the entitlements file, but the profile on the build server is older than that. It works on our Macs because Xcode makes new profiles by itself. The fix is not in the code. We turn on push for the App ID on Apple’s website, make the App Store profile again, and put the new file on the build server. Then the same code builds.',
    },
    sources: [
      { title: 'Apple TN3125: Inside code signing, provisioning profiles', url: 'https://developer.apple.com/documentation/technotes/tn3125-inside-code-signing-provisioning-profiles' },
      { title: 'Apple TN3161: Inside code signing, certificates', url: 'https://developer.apple.com/documentation/technotes/tn3161-inside-code-signing-certificates' },
      { title: 'Apple help: Certificates overview', url: 'https://developer.apple.com/help/account/certificates/certificates-overview/' },
      { title: 'Apple help: Devices overview', url: 'https://developer.apple.com/help/account/devices/devices-overview/' },
      { title: 'Apple docs: Sharing your team’s signing certificates', url: 'https://developer.apple.com/documentation/xcode/sharing-your-teams-signing-certificates' },
    ],
    versions: 'The error texts come from Xcode 26. Other versions use slightly different words, but they name the same four parts.',
  },
};
