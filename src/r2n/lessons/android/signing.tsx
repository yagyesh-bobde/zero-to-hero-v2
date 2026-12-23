import { useState } from 'react';
import { Btn, cn, Item, Panel, Phone, Side, Sides, type Tone } from '../../kit';
import { choice, codeStep, toggle, type Lesson, type WatchProps } from '../../types';

/* ---------- watch ---------- */

type Key = 'google' | 'upload';
const KEYS: Record<Key, { name: string; sub: string; tone: Tone }> = {
  google: { name: 'App signing key', sub: 'Google keeps it for you', tone: 'info' },
  upload: { name: 'Upload key', sub: 'It is on your laptop', tone: 'warn' },
};
function KeyCard({ label, name }: { label: string; name: Key | null }) {
  return (
    <div className="grid min-w-0 gap-1">
      <span className="text-xs text-soft">{label}</span>
      {name ? <Item title={KEYS[name].name} sub={KEYS[name].sub} tone={KEYS[name].tone} /> : <Item title="No file yet" sub="Press a button" />}
    </div>
  );
}
function Watch({ done }: WatchProps) {
  const [app, setApp] = useState({ key: 'google' as Key, version: 1, pages: 48 });
  const [file, setFile] = useState<Key | null>(null);
  const [result, setResult] = useState<'none' | 'ok' | 'refused'>('none');
  const [wiped, setWiped] = useState(false);
  const [wasRefused, setWasRefused] = useState(false);
  const bring = (key: Key) => {
    setFile(key);
    if (key === app.key) {
      setApp({ ...app, version: app.version + 1 });
      setResult('ok');
      return;
    }
    setResult('refused');
    setWasRefused(true);
    if (wiped && key === 'google') done();
  };
  const wipe = () => {
    setApp({ key: 'upload', version: app.version + 1, pages: 0 });
    setFile('upload');
    setResult('ok');
    setWiped(true);
  };
  return (
    <Sides>
      <Side label="A user’s phone">
        <Phone os="android" title="Travel diary" label="Phone with the diary app" height={215}>
          <Item title={app.pages ? `${app.pages} diary pages` : 'No diary pages'} sub={app.pages ? 'Three years of trips' : 'Everything is gone'} tone={app.pages ? undefined : 'bad'} />
          <Item
            title={result === 'refused' ? 'App not installed' : `Version ${app.version}`}
            sub={result === 'refused' ? `Version ${app.version} stays` : result === 'ok' ? 'Now installed' : 'Installed from Google Play'}
            tone={result === 'refused' ? 'bad' : result === 'ok' ? 'good' : undefined}
          />
        </Phone>
        <div className="mx-auto grid w-full max-w-[290px] gap-2">
          <Btn onClick={() => bring('google')}>Update from Google Play</Btn>
          <Btn onClick={() => bring('upload')}>Install the file from my laptop</Btn>
          <Btn disabled={!wasRefused || wiped} onClick={wipe}>
            Uninstall first, then install mine
          </Btn>
        </div>
      </Side>
      <Side label="What Android compares">
        <Panel>
          <KeyCard label="The installed app was signed with" name={app.key} />
          <KeyCard label="The new file was signed with" name={file} />
          <p aria-live="polite" className={cn('min-h-10 text-sm leading-snug', result === 'refused' ? 'text-bad' : result === 'ok' ? 'text-good' : 'text-soft')}>
            {result === 'refused'
              ? 'Different keys. Android can’t be sure that you made this file, so it says no.'
              : result === 'ok'
                ? wiped && app.pages === 0 && file === 'upload'
                  ? 'Nothing left to compare with, so it goes in. The diary was the price.'
                  : 'Same key, so it comes from the same maker. The data stays.'
                : 'Same key? Then it is an update.'}
          </p>
        </Panel>
      </Side>
    </Sides>
  );
}

/* ---------- write ---------- */

/** On Windows, `.\gradlew` is the same command. */
const words = (line: string) => line.trim().replace(/\s+/g, ' ').replace(/^(\.\\gradlew(\.bat)?|gradlew\.bat)(?= )/, './gradlew');

export const lesson: Lesson = {
  id: 'signing',
  goal: 'explain which key signs what, keep the keys safe, and know why an app was refused by a phone or by Google Play.',
  words: [
    ['Sign', 'To put a secret mark on the app file. Only the owner of the key can make it, and every phone can check it.'],
    ['Keystore', 'A file that holds your keys, locked with a password.'],
    ['Upload key', 'Your key. It proves to Google Play that the upload comes from you.'],
    ['App signing key', 'The key that phones see. With Play App Signing, Google keeps it and signs for you.'],
    ['Debug key', 'A key for coding only. In React Native, every new project has the same one.'],
    ['Fingerprint', 'A short code made from the public part of a key, like SHA-256. It is safe to share.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'The phone that says no',
      intro: 'Anna has a travel diary app from Google Play. Get the update from **Google Play**. Then try the file **from your laptop**. When the phone says no, **uninstall** first. After that, try Google Play once more.',
      View: Watch,
      takeaway: 'A phone takes an update only when it has the **same key** as the installed app. The file from Google Play and the file from your laptop have different keys. Uninstalling gets around it, but **the user’s data is lost**.',
      simulated: 'This is a model. It assumes Play App Signing, where Google signs the app again before users get it. All new apps on Google Play work that way.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'This part of the build file picks a key. Look at what is **missing**: there is no password here. The names in capitals are read from a file on your computer, outside the project.',
      file: 'android/app/build.gradle',
      lang: 'gradle',
      code: `
android {
  signingConfigs {
    release {
      if (project.hasProperty("MYAPP_UPLOAD_STORE_FILE")) {
        storeFile file(MYAPP_UPLOAD_STORE_FILE)
        storePassword MYAPP_UPLOAD_STORE_PASSWORD
        keyAlias MYAPP_UPLOAD_KEY_ALIAS
        keyPassword MYAPP_UPLOAD_KEY_PASSWORD
      }
    }
  }

  buildTypes {
    debug {
      signingConfig signingConfigs.debug
    }
    release {
      signingConfig signingConfigs.release
    }
  }
}`,
      controls: {
        type: choice('You build', ['release', 'debug']),
        found: toggle('This computer has the key and the passwords', true),
      },
      frames: ({ type, found }) => {
        const release = type === 'release';
        const known = found ? 'found' : 'not found';
        return [
          { at: 'project.hasProperty', say: `Gradle asks: do I know a value with this name? It looks in \`~/.gradle/gradle.properties\`, a file in your home folder. That file is **not** in Git. Here: ${known}.`, vars: { 'key details': known } },
          ...(found
            ? [
                { at: 'storeFile file', say: 'The keystore is a file with your key inside. This line says where it is.', vars: { 'key details': known } },
                { at: 'storePassword', say: 'The password opens the keystore. We write only its **name** here, so people who read the code don’t see it.', vars: { 'key details': known } },
                { at: 'keyAlias', say: 'One keystore can hold several keys. The alias is the name of the one we want.', vars: { 'key details': known } },
              ]
            : [{ at: 'if (project', say: 'The value isn’t there, so Gradle skips this block. A new teammate can still open the project and make debug builds.', vars: { 'key details': known } }]),
          release
            ? { at: 'signingConfig signingConfigs.release', say: 'You asked for a release, so Gradle takes the config called `release`.', vars: { 'key details': known, signs: found ? 'upload key' : 'nothing' } }
            : { at: 'signingConfig signingConfigs.debug', say: 'You asked for a debug build. It uses the debug key, and that one is in every React Native project.', vars: { 'key details': known, signs: 'debug key' } },
          release
            ? found
              ? { at: 'signingConfig signingConfigs.release', say: 'Signed with your upload key. Google Play knows this key and takes the file. Then Google signs it again with the app signing key.', vars: { 'key details': known, signs: 'upload key', result: 'ready to upload' } }
              : { at: 'signingConfig signingConfigs.release', say: 'The config is empty. The build stops, and says that the keystore file isn’t set. That is good: better no file than one with the wrong key.', vars: { 'key details': known, signs: 'nothing', result: 'build failed' } }
            : { at: 'signingConfig signingConfigs.debug', say: 'Good for your own phone. Google Play refuses this file, because everybody has the debug key.', vars: { 'key details': known, signs: 'debug key', result: 'only for coding' } },
        ];
      },
      more: {
        title: 'Look at a key without opening it',
        body: 'These commands show fingerprints. A fingerprint is safe to share. Login services and App Links ask for it, to know which app is really yours. The last command takes a keystore out of Git, but keeps the file on your computer.',
        lang: 'sh',
        code: `# Which fingerprint does this keystore have?
keytool -list -v -keystore my-upload-key.keystore

# Which key does each build use? (in the android folder)
./gradlew signingReport

# Who signed this file?
apksigner verify --print-certs app-release.apk

# Stop sharing a keystore with Git
git rm --cached my-upload-key.keystore`,
      },
      simulated: 'Gradle can’t run in a browser. We follow the lines in the order it reads them.',
    }),
    {
      kind: 'guess',
      title: 'Lost, leaked or wrong?',
      intro: 'All four apps are on Google Play. The first three use **Play App Signing**.',
      questions: [
        {
          ask: 'Your laptop is stolen, and the only copy of the **upload key** was on it. What now?',
          right: 1,
          options: [
            ['The app can never be updated again', 'That was true when you had only one key. The key that phones see is still safe at Google.'],
            ['Make a new upload key and ask for a reset in the Play Console', 'The upload key only proves who you are to Google. Users don’t notice the change.'],
            ['Download the upload key from the Play Console', 'Google never had it. It only knows its public part.'],
          ],
        },
        {
          ask: '“Sign in with Google” works in the release file from your laptop. The same version from Google Play says that login failed. Why?',
          right: 2,
          options: [
            ['Google Play removed the login code', 'The code is the same. Something about the file’s identity is different.'],
            ['The login service needs a few days after each release', 'It needs one thing: to know the key. Time doesn’t add it.'],
            ['The login service knows only your upload key’s fingerprint', 'Users get an app signed with Google’s app signing key. Copy that fingerprint from the Play Console, and add it to the login service.'],
          ],
        },
        {
          ask: 'Last year somebody put the keystore **and** its password into Git. An agent deletes both files in a new commit. Is the key safe now?',
          right: 0,
          options: [
            ['No. Both are still in the old commits', 'Everybody with a copy of the project has them. Treat the key as leaked: ask for an upload key reset.'],
            ['Yes, the newest version doesn’t have them', 'Git keeps every old version. That is its job.'],
            ['Yes, if the project is private', 'Old teammates, build servers and other tools have copies too.'],
          ],
        },
        {
          ask: 'An app from 2016 never joined Play App Signing. Its only key is lost. What can the team do?',
          right: 1,
          options: [
            ['Sign the next update with a new key', 'Phones compare it with the old key and say no. Google Play refuses it too.'],
            ['Publish a new app with a new id, and ask users to move', 'It hurts: no updates, no old reviews, no data. That is why Google now keeps the key for you.'],
            ['Raise `versionCode` very high', 'The number is checked too, but it doesn’t replace the key.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A build server makes the releases of a choir app. The passwords are in the server’s **secret settings**, called `UPLOAD_STORE_PASSWORD` and `UPLOAD_KEY_PASSWORD`. In Groovy, `System.getenv("NAME")` reads such a setting.',
      file: 'android/app/build.gradle',
      lang: 'gradle',
      code: `
android {
  signingConfigs {
    release {
      storeFile file("upload.keystore")
      storePassword System.[[read]]("UPLOAD_STORE_PASSWORD")
      keyAlias "upload"
      keyPassword System.getenv(
        "[[name]]")
    }
  }
  buildTypes {
    release {
      [[which]] =
        signingConfigs.[[config]]
    }
  }
}`,
      gaps: {
        read: {
          answer: 'getenv',
          hint: 'Short for “get environment”. The same word as two lines below.',
          say: (v) => (v.toLowerCase() === 'getenv' ? 'Right word, but all letters are small.' : v === 'env' ? 'That is how Node.js does it. Here it is a function that starts with `get`.' : undefined),
        },
        name: {
          answer: 'UPLOAD_KEY_PASSWORD',
          hint: 'The second secret from the task. Write its name, not a password.',
          say: (v) => (v === 'UPLOAD_STORE_PASSWORD' ? 'That one opens the whole keystore. This line wants the password of the key inside.' : !/^[A-Z_]*$/.test(v) ? 'Never write a real password here. Write the **name** of the secret.' : undefined),
        },
        which: {
          answer: 'signingConfig',
          hint: 'The list has an s at the end. Here you pick one, so there is no s.',
          say: (v) => (v === 'signingConfigs' ? 'Without the s. You pick **one** config from the list.' : undefined),
        },
        config: {
          answer: 'release',
          hint: 'The name of the config you see above.',
          say: (v) => (v === 'debug' ? 'Then Google Play refuses the file. Everybody has the debug key.' : undefined),
        },
      },
      wrong: { read: 'env', name: 'my-password', which: 'signingConfigs', config: 'debug' },
      View: ({ right, passed }) => (
        <Panel title="What the build server makes">
          <Item title="Passwords" sub={right.read && right.name ? 'Read from the secrets' : 'Not found'} tone={right.read && right.name ? 'good' : 'warn'} />
          <Item title="Signed with" sub={right.which && right.config ? 'The upload key' : 'Not the upload key'} tone={right.which && right.config ? 'good' : 'bad'} />
          <Item title="Google Play" sub={passed ? 'Takes the upload' : 'Waits for a good file'} tone={passed ? 'good' : undefined} />
        </Panel>
      ),
      passed: 'Right. The code can be read by everybody, and it gives nothing away.',
      simulated: 'We compare your words with the right ones. No file is signed.',
    },
    {
      kind: 'lines',
      title: 'Now write it yourself',
      task: 'Be a detective: which key is it? Write one command for each sentence. The keystore is called `my-upload-key.keystore`.',
      lang: 'sh',
      lines: [
        {
          ask: 'Use `keytool` to **list** what is in the keystore. Ask for the long answer (`-v`), so you see the SHA-256 fingerprint.',
          answer: 'keytool -list -v -keystore my-upload-key.keystore',
          alts: ['keytool -v -list -keystore ./my-upload-key.keystore', 'keytool -list -v -keystore "my-upload-key.keystore" -alias my-key-alias'],
          wrong: 'keytool -list my-upload-key.keystore',
          check: (line) => {
            const text = words(line);
            if (!/^keytool /.test(text)) return 'Start with `keytool`.';
            if (/-genkey/.test(text)) return 'That makes a **new** key. You only want to look: `-list`.';
            if (!/ -list( |$)/.test(text)) return 'Add `-list`.';
            if (!/ -keystore ["']?(\S*\/)?my-upload-key\.keystore["']?( |$)/.test(text)) return 'Say which file: `-keystore my-upload-key.keystore`.';
            return / -v( |$)/.test(text) || 'Add `-v` for the long answer. You need all the details.';
          },
        },
        {
          ask: 'You are in the `android` folder. Show the key of **every build variant** in one report.',
          answer: './gradlew signingReport',
          alts: ['./gradlew :app:signingReport', './gradlew app:signingReport'],
          wrong: './gradlew signingConfigs',
          check: (line) => {
            const text = words(line);
            if (!text.startsWith('./gradlew ')) return 'Start with `./gradlew`.';
            return /[ :]signingReport( |$)/.test(text) || 'The task is two words in one: `signing` and `Report`, with a capital R.';
          },
        },
        {
          ask: 'A tester sends you `app-release.apk`. **Verify** it with `apksigner`, and **print the certs**, the public part of the key.',
          answer: 'apksigner verify --print-certs app-release.apk',
          alts: ['apksigner verify -v --print-certs ./app-release.apk'],
          wrong: 'apksigner verify app-release.apk',
          check: (line) => {
            const text = words(line);
            if (!/^(\S*\/)?apksigner /.test(text)) return 'Start with `apksigner`.';
            if (/ sign /.test(text)) return '`sign` puts a new mark on the file. You want to check it: `verify`.';
            if (!/ verify /.test(text)) return 'After `apksigner` comes the word `verify`.';
            if (!/app-release\.apk["']?( |$)/.test(text)) return 'Name the file: `app-release.apk`.';
            if (!/ --print-certs( |$)/.test(text)) return 'This says only if the mark is good. Add `--print-certs` to see whose it is.';
            return / --in /.test(text) || /app-release\.apk["']?$/.test(text) || 'The file name comes last, after the options.';
          },
        },
        {
          ask: 'The keystore is in Git by mistake. Take it **out of Git**, but keep the file on your computer.',
          answer: 'git rm --cached my-upload-key.keystore',
          alts: ['git rm --cached -- ./my-upload-key.keystore', 'git rm -f --cached my-upload-key.keystore'],
          wrong: 'git rm my-upload-key.keystore',
          check: (line) => {
            const text = words(line);
            if (!/^git rm /.test(text)) return 'Start with `git rm`.';
            if (!/my-upload-key\.keystore/.test(text)) return 'Name the file: `my-upload-key.keystore`.';
            return / --cached( |$)/.test(text) || 'Careful, this also deletes the file on your computer. Add `--cached`.';
          },
        },
      ],
      passed: 'Good. After the last one, add `*.keystore` to `.gitignore`. And remember: the old commits still have the file, so get a new key.',
      simulated: 'We read your commands, we don’t run them. Real ones also ask for the keystore password.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Fix the red release build on the build server',
        body: 'The release failed because the server couldn’t find the keystore. Now it builds **without any secrets**, and it is green again. I also turned on resource shrinking, so the file is smaller.',
      },
      file: 'android/app/build.gradle',
      lang: 'gradle',
      diff: `
  buildTypes {
    release {
-     signingConfig signingConfigs.release
+     signingConfig signingConfigs.debug
      minifyEnabled true
+     shrinkResources true
      proguardFiles getDefaultProguardFile(
        "proguard-android-optimize.txt"), "proguard-rules.pro"
    }
  }`,
      bug: {
        line: 'signingConfig signingConfigs.debug',
        why: 'Now the release has the **debug key**. Every React Native project has that key, so it proves nothing. The build is green, but the file is useless.',
        miss: 'That line is fine. Which line decides **whose name** is on the app?',
        missAt: {
          shrinkResources: 'It removes pictures that no code uses. It needs `minifyEnabled true`, and that is there.',
          'signingConfigs.release': 'This is the old line. It was right. The server only missed its secrets.',
          minifyEnabled: 'This makes the Kotlin and Java code smaller. It has nothing to do with the key.',
        },
      },
      questions: [
        {
          ask: 'Somebody uploads this file to Google Play. What happens?',
          right: 1,
          options: [
            ['Users get the update, signed by the server', 'It never gets that far.'],
            ['Google Play refuses it', 'It doesn’t take files with a debug key. And it expects your upload key.'],
            ['Google Play signs it again, so all is fine', 'Google signs only after it knows the file is from you. That is what the upload key is for.'],
          ],
        },
        {
          ask: 'The team also sends this file directly to 20 testers. What is the danger?',
          right: 0,
          options: [
            ['Anybody can build a fake “update” that their phones accept', 'The debug key is public. A stranger’s file with the same id looks like yours.'],
            ['The app stops after 24 hours', 'There is no such timer. The risk is quieter than that.'],
            ['There is none, testers know it is a test', 'They know. Their phones don’t. A phone only compares keys.'],
          ],
        },
        {
          ask: 'What is the right fix?',
          right: 2,
          options: [
            ['Put the keystore and the password into Git, so the server finds them', 'Then everybody with the code has your key. And Git never forgets.'],
            ['Turn off the release build on the server', 'Then somebody builds on a laptop again, and the problem comes back.'],
            ['Go back to `signingConfigs.release`, and add the key to the server’s secrets', 'The error message was right: something was missing. Give it to the server in a safe place.'],
          ],
        },
      ],
      takeaway: 'when a PR makes a red release green, check **which key** it uses now.',
    },
  ],
  recap: {
    points: [
      'Same app id **and** same key: only then a phone accepts an update.',
      'You sign with the upload key. Google signs again with the app signing key. That is the one on users’ phones.',
      'A lost upload key can be reset. A lost app signing key, without Play App Signing, is the end of the app’s updates.',
      'Keep keystores and passwords out of Git. A leaked key stays leaked, even after you delete it.',
      'Login works at home but not from Google Play? Look at the fingerprints first.',
    ],
    explain: {
      ask: 'A tester asks: “Why must I delete the app before I can install your test version?”',
      answer: 'Your phone checks who made an app. The one from Google Play has Google’s key for our app, and my test file has another key. So the phone thinks a stranger wants to replace it, and that is a good thing. If I give the test version its own id, both can stay on your phone, and you keep your data.',
    },
    sources: [
      { title: 'Android docs: Sign your app', url: 'https://developer.android.com/studio/publish/app-signing' },
      { title: 'Play Console Help: Use Play App Signing', url: 'https://support.google.com/googleplay/android-developer/answer/9842756' },
      { title: 'React Native docs: Publishing to Google Play Store', url: 'https://reactnative.dev/docs/signed-apk-android' },
      { title: 'Android docs: apksigner', url: 'https://developer.android.com/tools/apksigner' },
    ],
    versions: 'Checked in December 2026. New apps on Google Play can have more than one app signing key, because newer phones use a stronger kind of signature. Add **all** the fingerprints that the Play Console shows to your login services and App Links.',
  },
};
