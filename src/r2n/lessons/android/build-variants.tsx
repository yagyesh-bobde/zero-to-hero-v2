import { useState } from 'react';
import { Btn, cn, CodeLines, Item, Panel, Phone, Row, Side, Sides, Toggle } from '../../kit';
import { balanced, blockOf, noComments } from '../../kit/text';
import { choice, codeStep, type Lesson, type WatchProps } from '../../types';

/* ---------- a home screen with app icons ---------- */

type AppIcon = { name: string; letter: string; look: 'good' | 'warn' | 'info' };
const LOOKS = { good: 'bg-good-bg text-good border-good-line', warn: 'bg-warn-bg text-warn border-warn-line', info: 'bg-info-bg text-info border-info-line' };
function Icons({ apps }: { apps: AppIcon[] }) {
  return (
    <div className="grid flex-1 grid-cols-3 content-center gap-3">
      {apps.map((app) => (
        <div key={app.name} className="grid animate-rise justify-items-center gap-1">
          <div className={cn('grid size-12 place-items-center rounded-2xl border text-xl font-semibold', LOOKS[app.look])}>{app.letter}</div>
          <span className="text-center text-xs leading-tight">{app.name}</span>
        </div>
      ))}
      {Array.from({ length: 3 - apps.length }, (_, i) => (
        <div key={i} className="mx-auto size-12 rounded-2xl bg-muted" />
      ))}
    </div>
  );
}

/* ---------- watch ---------- */

type Flavor = 'production' | 'staging';
const ICON: Record<Flavor, AppIcon> = {
  production: { name: 'Trails', letter: 'T', look: 'good' },
  staging: { name: 'Trails staging', letter: 'S', look: 'warn' },
};
function Watch({ done }: WatchProps) {
  const [suffix, setSuffix] = useState(false);
  const [phone, setPhone] = useState<Partial<Record<string, Flavor>>>({});
  const [said, setSaid] = useState('The phone has no Trails app yet.');
  const install = (flavor: Flavor) => {
    const id = flavor === 'staging' && suffix ? 'com.trails.staging' : 'com.trails';
    const old = phone[id];
    const next = { ...phone, [id]: flavor };
    setPhone(next);
    setSaid(
      old && old !== flavor
        ? `Same id, so Android saw an update. The ${old} app is gone.`
        : old
          ? 'Same id, same app. Android updated it.'
          : Object.keys(phone).length
            ? 'A new id, so Android sees a second app. Both stay.'
            : 'Installed.',
    );
    if (next['com.trails'] === 'production' && next['com.trails.staging']) done();
  };
  const replaced = said.includes('is gone');
  return (
    <Sides>
      <Side label="A tester’s phone">
        <Phone os="android" label="Tester’s home screen" height={165}>
          <Icons apps={Object.values(phone).flatMap((flavor) => (flavor ? [ICON[flavor]] : []))} />
        </Phone>
        <Row className="justify-center">
          <Btn onClick={() => install('production')}>Install production</Btn>
          <Btn onClick={() => install('staging')}>Install staging</Btn>
        </Row>
        <p aria-live="polite" className={cn('min-h-10 text-center text-sm leading-snug', replaced ? 'text-bad' : 'text-soft')}>
          {said}
        </p>
      </Side>
      <Side label="Your build file">
        <Toggle label="Give staging its own id" checked={suffix} onChange={setSuffix} />
        <CodeLines
          lang="gradle"
          numbers={false}
          active={suffix ? [3] : []}
          code={`productFlavors {
  staging {
    dimension "server"
    ${suffix ? 'applicationIdSuffix ".staging"' : '// no id of its own'}
  }
  production {
    dimension "server"
  }
}`}
        />
        <Item title={<span className="font-mono text-[13px]">com.trails{suffix ? '.staging' : ''}</span>} sub="The id of the staging app" tone={suffix ? 'good' : 'warn'} />
      </Side>
    </Sides>
  );
}

/* ---------- write ---------- */

const clean = (text: string) => noComments(text);
const quoted = (name: string, value: string) => new RegExp(`\\b${name}\\s*(\\+?=\\s*)?\\(?\\s*(\\[|listOf\\()?\\s*["']${value}["']`);
const flavorBlock = (text: string, name: string) => {
  const all = blockOf(clean(text), /\bproductFlavors\b/);
  return all === null ? null : blockOf(all, new RegExp(`(\\b${name}\\b|(create|register)\\s*\\(\\s*["']${name}["']\\s*\\))\\s*(?=\\{)`));
};
const METRO = 'Only the debug variants load JS from Metro';
const KIDS = 'Kids gets its own id';
const TWO = 'There are two flavors';

export const lesson: Lesson = {
  id: 'build-variants',
  goal: 'read a variant name like `stagingRelease`, and say which app, which server and which JavaScript is inside.',
  words: [
    ['Build type', 'How the app is built: `debug` for coding, `release` for users.'],
    ['Product flavor', 'Which app it is: free or paid, staging or production.'],
    ['Build variant', 'One flavor plus one build type. `staging` and `release` make `stagingRelease`.'],
    ['Staging', 'A copy of your server for testing. Nothing there touches real users.'],
    ['Application id', 'The unique name of an app on a phone and in Google Play. Same id means same app.'],
    ['BuildConfig', 'A small class that the build writes for you. Your Kotlin code can ask it which variant is running.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Two apps, one place on the phone',
      intro: 'A tester needs the real hiking app **and** the staging one. Install **production**, then **staging**. What is on the phone? Then turn on the switch, and install both again.',
      View: Watch,
      takeaway: 'Android knows an app by its **id**. Two builds with the same id replace each other. `applicationIdSuffix` adds some letters to the end, so both can live on one phone.',
      simulated: 'This is a model. On a real phone the staging app needs its own name and icon too, or you can’t tell them apart.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'Two flavors and three build types. React Native adds the third one, `debugOptimized`, by itself. Gradle mixes them, so this file describes **six** apps. Pick one and follow it.',
      file: 'android/app/build.gradle',
      lang: 'gradle',
      code: `
react {
  debuggableVariants = [
    "stagingDebug", "stagingDebugOptimized",
    "productionDebug", "productionDebugOptimized"]
}

android {
  defaultConfig { applicationId "com.trails" }
  flavorDimensions "server"

  productFlavors {
    staging {
      dimension "server"
      applicationIdSuffix ".staging"
    }
    production { dimension "server" }
  }

  buildTypes {
    debug { signingConfig signingConfigs.debug }
    release { minifyEnabled true }
  }
}`,
      controls: {
        flavor: choice('Flavor', ['staging', 'production']),
        type: choice('Build type', ['debug', 'debugOptimized', 'release']),
      },
      frames: ({ flavor, type }) => {
        const name = flavor + type[0].toUpperCase() + type.slice(1);
        const id = flavor === 'staging' ? 'com.trails.staging' : 'com.trails';
        const release = type === 'release';
        const debugType = type === 'debug' ? '`debug` signs the app with a key, a mark that says who made it. Every React Native project has this same key. It is fine for your own phone, and useless for the store.' : '`debugOptimized` isn’t written here. React Native’s plugin makes it as a copy of `debug`, with faster C++ code. Good for checking animations.';
        return [
          { at: 'flavorDimensions', say: 'A dimension is a question. This one asks: which **server** does the app talk to? Each flavor says which question it answers.', vars: { variant: '?' } },
          { at: flavor === 'staging' ? 'staging {' : 'production {', say: `You picked \`${flavor}\`. ${flavor === 'staging' ? 'Its own settings are in this block.' : 'It changes nothing, so it keeps the settings that all apps share.'}`, vars: { variant: `${flavor} + ?` } },
          { at: flavor === 'staging' ? 'applicationIdSuffix' : 'applicationId "com.trails"', say: flavor === 'staging' ? 'The end `.staging` is added to `com.trails`. Now Android sees another app.' : 'No suffix, so the id is the plain one. This is the app that users have.', vars: { variant: `${flavor} + ?`, id } },
          { at: release ? 'release {' : 'debug {', say: release ? '`release` is for users. `minifyEnabled true` makes the Kotlin and Java code smaller. Nobody can attach a debugger to it.' : debugType, vars: { variant: name, id } },
          { at: ['debuggableVariants', release ? '"productionDebug", "productionDebugOptimized"' : `"${flavor}Debug"`], say: release ? `Is \`${name}\` in this list? **No.** So the build packs your JavaScript into the app. It works without your computer.` : `Is \`${name}\` in this list? **Yes.** So the build does **not** pack your JavaScript. The app loads it from Metro.`, vars: { variant: name, id, JavaScript: release ? 'inside the app' : 'from Metro' } },
        ];
      },
      View: ({ values, frame, isLast }) => (
        <Phone os="android" label="The app you get" height={195}>
          <Item title="Trails" sub={frame.vars?.id ?? 'Which id?'} tone={frame.vars?.id ? (values.flavor === 'staging' ? 'warn' : 'good') : undefined} />
          <Item title="Without your computer" sub={!isLast ? 'We will see' : values.type === 'release' ? 'It works' : 'No JavaScript, red screen'} tone={!isLast ? undefined : values.type === 'release' ? 'good' : 'warn'} />
        </Phone>
      ),
      more: {
        title: 'Different files and values per variant',
        body: 'Each flavor and build type can have its own folder. `src/staging/res` wins over `src/main/res`, so staging can have another icon. `buildConfigField` puts a value into `BuildConfig`. Your JS can’t read that class directly: a native module or a config library hands it over. To run one variant: `npx react-native run-android --mode stagingDebug --appIdSuffix staging`.',
        lang: 'gradle',
        code: `staging {
  dimension "server"
  applicationIdSuffix ".staging"
  resValue "string", "build_label", "Staging"
  buildConfigField "String", "API_URL",
    '"https://staging.example.com"'
}`,
      },
      simulated: 'Gradle can’t run in a browser. It really reads the whole file first. We follow only the lines that shape your variant.',
    }),
    {
      kind: 'guess',
      title: 'Which app is it?',
      questions: [
        {
          ask: 'A project has the flavors `free` and `pro`, and the build types `debug`, `debugOptimized` and `release`. How many variants are there?',
          right: 1,
          options: [
            ['5', 'You added them up. Every flavor goes with every build type, so you multiply.'],
            ['6', 'Two times three. `freeDebug`, `freeDebugOptimized`, `freeRelease`, and the same for `pro`.'],
            ['3', 'That is only the build types. Each flavor has all three.'],
          ],
        },
        {
          ask: 'An animation looks slow in your debug build. You want a faster app, but you still want React Native DevTools. What do you run?',
          right: 0,
          options: [
            ['`npx react-native run-android --mode debugOptimized`', 'It has optimized C++ code and still loads JS from Metro. Only the C++ debugger is gone.'],
            ['`npx react-native run-android --mode release`', 'It is the fastest, and the best final test. But DevTools isn’t there.'],
            ['`cd android && ./gradlew clean`', 'Clean deletes finished work. The next debug build is as slow as before.'],
          ],
        },
        {
          ask: 'There is an icon in `src/main/res` and another one in `src/staging/res`. Which one does `productionRelease` use?',
          right: 2,
          options: [
            ['The staging one, because it is more special', 'It wins only in variants that contain `staging`.'],
            ['Both, and the build fails because there are two', 'Two files with the same name are fine here. That is the whole idea of these folders.'],
            ['The one in `main`', '`main` is for everybody. This variant has no `staging` in its name, so that folder isn’t used.'],
          ],
        },
        {
          ask: 'Kotlin code says `if (BuildConfig.DEBUG) showTestMenu()`. A tester installs `stagingRelease`. Do they see the test menu?',
          right: 1,
          options: [
            ['Yes, because staging is for testing', 'Staging is the **flavor**. `DEBUG` looks at the **build type**.'],
            ['No, because it is a release build', '`BuildConfig.DEBUG` is false in every release, whatever the flavor. Ask for the flavor if you want the menu in staging.'],
            ['Only when Metro is running', 'Metro has no say here. The build wrote the value into the app.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A chess app comes in two kinds: **free** and **pro**. The question between them is the **price**. Some people want both on one phone, so the free one needs its own id.',
      file: 'android/app/build.gradle',
      lang: 'gradle',
      code: `
android {
  defaultConfig { applicationId "com.chessnight" }
  [[dims]] "price"

  productFlavors {
    free {
      dimension "[[dim]]"
      [[suffix]] ".free"
    }
    pro {
      dimension "price"
    }
  }
}`,
      gaps: {
        dims: {
          answer: 'flavorDimensions',
          alts: ['flavorDimensions =', 'flavorDimensions +='],
          hint: 'Two words joined: **flavor** and **Dimensions**, with an s at the end.',
          say: (v) => (v === 'flavorDimension' ? 'Almost. There can be more than one, so it ends with an s.' : v === 'dimension' ? 'That word goes inside a flavor. Here you make the list of questions.' : undefined),
        },
        dim: {
          answer: 'price',
          hint: 'The same question as in the other flavor.',
          say: (v) => (v === 'free' ? '`free` is the answer. The dimension is the question.' : undefined),
        },
        suffix: {
          answer: 'applicationIdSuffix',
          alts: ['applicationIdSuffix ='],
          hint: 'It adds letters to the end of the **applicationId**. The word for an ending is **Suffix**.',
          say: (v) => (v === 'applicationId' ? 'That would replace the whole id with `.free`. You want to add an ending.' : v === 'versionNameSuffix' ? 'That changes the version people read, like `1.0.free`. The id stays the same.' : undefined),
        },
      },
      wrong: { dims: 'dimension', dim: 'free', suffix: 'applicationId' },
      View: ({ right, passed }) => (
        <Phone os="android" label="A phone with both chess apps" height={165}>
          {right.dims && right.dim ? (
            <Icons apps={right.suffix ? [{ name: 'Chess', letter: '♞', look: 'info' }, { name: 'Chess free', letter: '♙', look: 'good' }] : [{ name: 'Chess', letter: '♞', look: 'info' }]} />
          ) : (
            <div className="grid flex-1 place-items-center text-center text-sm text-soft">Gradle can’t read the file yet</div>
          )}
          <p className="text-center text-xs text-soft">{passed ? 'com.chessnight and com.chessnight.free' : 'One id, one place'}</p>
        </Phone>
      ),
      passed: 'Right. With the build types on top, you now have `freeDebug`, `freeRelease`, `proDebug`, `proRelease` and the optimized ones.',
      simulated: 'We compare your words with the right ones. The phone is a drawing.',
    },
    {
      kind: 'text',
      title: 'Now write it yourself',
      task: 'A drawing app has two flavors: `kids` and `grownups`. The dimension is called `audience`. Give `kids` the id ending `.kids`. This team only codes with the two plain debug variants, so list exactly those two in `debuggableVariants`: `kidsDebug` and `grownupsDebug`.',
      file: 'android/app/build.gradle',
      lang: 'gradle',
      starter: `react {
  // which variants load JS from Metro?

}

android {
  defaultConfig { applicationId "com.doodles" }

  // one dimension, two flavors

}
`,
      answer: `react {
  debuggableVariants = ["kidsDebug", "grownupsDebug"]
}

android {
  defaultConfig { applicationId "com.doodles" }

  flavorDimensions "audience"

  productFlavors {
    kids {
      dimension "audience"
      applicationIdSuffix ".kids"
    }
    grownups {
      dimension "audience"
    }
  }
}
`,
      alts: [
        `android {
  flavorDimensions += 'audience'
  productFlavors {
    create('grownups') { dimension = 'audience' }
    create('kids') { applicationIdSuffix = '.kids'
      dimension = 'audience' }
  }
  defaultConfig { applicationId 'com.doodles' }
}
react { debuggableVariants = ['grownupsDebug', 'kidsDebug'] }`,
        `react {
  debuggableVariants = ["kidsDebug", "grownupsDebug"]
}
android {
  defaultConfig { applicationId "com.doodles" }
  flavorDimensions = ["audience"]
  productFlavors {
    kids { applicationIdSuffix = ".kids" } // one dimension: Gradle fills it in
    grownups { }
  }
}`,
      ],
      wrong: [
        `react { debuggableVariants = ["kidsDebug", "grownupsDebug", "kidsRelease"] }
android {
  flavorDimensions "audience"
  productFlavors {
    kids { dimension "audience"
      applicationIdSuffix ".kids" }
    grownups { dimension "audience" }
  }
}`,
        `react { debuggableVariants = ["kidsDebug", "grownupsDebug"] }
android {
  productFlavors {
    kids { applicationIdSuffix ".kids" }
    grownups { }
  }
}`,
        `react { debuggableVariants = ["kidsDebug", "grownupsDebug"] }
android {
  flavorDimensions "audience"
  productFlavors {
    kids { dimension "kids"
      applicationIdSuffix ".kids" }
    grownups { dimension "audience" }
  }
}`,
        `react { debuggableVariants = ["debug"] }
android {
  flavorDimensions "audience"
  productFlavors {
    kids { dimension "audience" }
    grownups { dimension "audience" }
  }
}`,
      ],
      hints: [
        'There are two places to fill. In `react { }` goes one line: `debuggableVariants = [...]`. In `android { }` go the dimension and the flavors.',
        'A list in Groovy looks like JS: `["kidsDebug", "grownupsDebug"]`. The dimension line is `flavorDimensions "audience"`.',
        'Open a block `productFlavors { }`. Inside it, write `kids { }` and `grownups { }`. Both get the line `dimension "audience"`, and `kids` also needs `applicationIdSuffix ".kids"`.',
      ],
      checks: [
        { name: 'The brackets match', test: (text) => balanced(clean(text)) || 'Not complete yet. A `{`, `[` or `(` has no partner.' },
        {
          name: TWO,
          test: (text) => {
            const kids = flavorBlock(text, 'kids');
            const grownups = flavorBlock(text, 'grownups');
            if (blockOf(clean(text), /\bproductFlavors\b/) === null) return 'Add a block `productFlavors { }` inside `android { }`.';
            if (kids === null || grownups === null) return `The flavor \`${kids === null ? 'kids' : 'grownups'}\` is missing in \`productFlavors\`.`;
            if (!quoted('flavorDimensions', 'audience').test(clean(text))) return 'Gradle wants to know the question first. Add `flavorDimensions "audience"` inside `android { }`.';
            // With a single dimension, Gradle puts every flavor in it, so the line may be missing.
            const other = [kids, grownups].some((block) => /\bdimension\b/.test(block) && !quoted('dimension', 'audience').test(block));
            return other ? 'A flavor doesn’t name the right dimension. In both flavors, write `dimension "audience"`, with the quotes.' : true;
          },
        },
        {
          name: KIDS,
          test: (text) => {
            const kids = flavorBlock(text, 'kids') ?? '';
            if (quoted('applicationIdSuffix', '\\.?kids').test(flavorBlock(text, 'grownups') ?? '')) return 'The ending `.kids` is in the wrong flavor. Move it into `kids`.';
            if (/applicationIdSuffix\s*=?\s*["']kids["']/.test(kids)) return 'Add the dot: `".kids"`. It keeps the id easy to read.';
            return quoted('applicationIdSuffix', '\\.kids').test(kids) || 'Give `kids` its own id with `applicationIdSuffix ".kids"`.';
          },
        },
        {
          name: METRO,
          test: (text) => {
            const list = /debuggableVariants\s*(?:=|\.set\s*\()\s*(?:\[|listOf\()([^\])]*)/.exec(blockOf(clean(text), /\breact\b/) ?? '')?.[1];
            if (list === undefined) return 'In `react { }`, write `debuggableVariants = [...]`.';
            const names = [...list.matchAll(/["']([^"']+)["']/g)].map((m) => m[1]);
            const release = names.find((name) => /release/i.test(name));
            if (release) return `\`${release}\` is in the list. Then nobody packs its JavaScript, and it can’t start on a user’s phone.`;
            if (names.includes('debug')) return 'With flavors, no variant is called `debug` any more. Use the full names, like `kidsDebug`.';
            return (names.length === 2 && names.includes('kidsDebug') && names.includes('grownupsDebug')) || 'The list needs exactly `"kidsDebug"` and `"grownupsDebug"`.';
          },
        },
      ],
      View: ({ passed }) => (
        <Panel title="What you can build">
          <Item title="Debug apps" sub={passed.includes(METRO) ? 'Load JS from Metro' : 'JS from where?'} tone={passed.includes(METRO) ? 'good' : undefined} />
          <Item title="Kids and grownups" sub={!passed.includes(TWO) ? 'No flavors yet' : passed.includes(KIDS) ? 'Fit on one phone together' : 'Replace each other'} tone={!passed.includes(TWO) ? undefined : passed.includes(KIDS) ? 'good' : 'bad'} />
        </Panel>
      ),
      passed: 'Good. Two flavors, two ids, and a release that always carries its own JavaScript.',
      simulated: 'We read your Gradle text and look for the right parts in the right blocks. We don’t run it.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Make staging builds much faster',
        body: 'Packing the JavaScript took 40 seconds in every staging build for our testers. I found a setting that **skips it**. Also shows “-staging” in the version. Works on my emulator.',
      },
      file: 'android/app/build.gradle',
      lang: 'gradle',
      diff: `
  react {
    debuggableVariants = [
      "stagingDebug",
-     "prodDebug"]
+     "prodDebug",
+     "stagingRelease"]
  }

  android {
    flavorDimensions "server"
    productFlavors {
      staging {
        dimension "server"
        applicationIdSuffix ".staging"
+       versionNameSuffix "-staging"
      }
      prod { dimension "server" }
    }
  }`,
      bug: {
        line: '"stagingRelease"]',
        why: 'Variants in this list get **no JavaScript inside**. They need Metro. A release build has nothing to load, so it can’t start on a tester’s phone.',
        miss: 'That line is fine. Look for the setting that decides whether the JavaScript goes into the app.',
        missAt: {
          versionNameSuffix: 'This one is helpful. Testers see `1.4-staging` and know which app they have.',
          applicationIdSuffix: 'This is right, and it isn’t new. It keeps staging apart from the real app.',
          '"prodDebug"]': 'This is the old line. It was fine: only debug variants.',
          '"prodDebug",': 'This one was in the list before. Only the comma is new. What comes after it?',
        },
      },
      questions: [
        {
          ask: 'A tester installs the new `stagingRelease` and opens it. What do they see?',
          right: 0,
          options: [
            ['The app closes right away', 'There is no JavaScript in it, and a release doesn’t ask Metro. The log says “Unable to load script”.'],
            ['The app, only a bit slower', 'There is nothing to run slowly. All your screens are JavaScript, and they are missing.'],
            ['The old version of the screens', 'Android replaced the whole app. No old JavaScript is left.'],
          ],
        },
        {
          ask: 'What is the smallest fix that keeps the good part of this PR?',
          right: 2,
          options: [
            ['Also add `prodRelease`, so both work the same', 'Then the real app would be broken for every user too.'],
            ['Tell testers to start Metro first', 'Testers don’t have your code. And a release build doesn’t look for Metro.'],
            ['Take `stagingRelease` out of the list, keep `versionNameSuffix`', 'The 40 seconds are the price of an app that works alone.'],
          ],
        },
        {
          ask: 'How should the agent have tested this?',
          right: 1,
          options: [
            ['Run `stagingDebug` on the emulator again', 'That variant was always in the list. It can’t show this problem.'],
            ['Install the new `stagingRelease` on a phone, with Metro stopped', 'That is exactly what a tester has: the app, and no computer.'],
            ['Check that the build finishes without an error', 'The build finishes. It does what the list says, without a warning.'],
          ],
        },
      ],
      takeaway: 'when you see `debuggableVariants`, check that **no release is in it**.',
    },
  ],
  recap: {
    points: [
      'Variant = flavor + build type. The flavor says which app, the build type says how it is built.',
      'Same application id means same app. Use `applicationIdSuffix` to keep two side by side.',
      '`debuggableVariants` lists the variants without JavaScript inside. With flavors, use the full names.',
      '`debugOptimized` feels closer to a release, and you keep React Native DevTools.',
      'Test speed and crashes in a **release** build before you ship.',
    ],
    explain: {
      ask: 'A tester asks: “Why does the app from your computer stop working when I go home?”',
      answer: 'You have the debug build. Its screens aren’t inside the app. It loads them from my computer, which is great while I code, but at home it can’t reach me. I’ll send you the staging release. That one has everything inside, and it talks to our test server.',
    },
    sources: [
      { title: 'Android docs: Configure build variants', url: 'https://developer.android.com/build/build-variants' },
      { title: 'React Native docs: React Native Gradle Plugin', url: 'https://reactnative.dev/docs/react-native-gradle-plugin' },
      { title: 'React Native 0.82 release post: debugOptimized', url: 'https://reactnative.dev/blog/2025/10/08/react-native-0.82' },
    ],
    versions: 'Checked with React Native 0.89. `debugOptimized` exists since React Native 0.82 and came to 0.81 too. When there is only one dimension, Gradle lets you leave out the `dimension` line in each flavor. Without flavors, you don’t need to set `debuggableVariants`: the default is `debug` and `debugOptimized`.',
  },
};
