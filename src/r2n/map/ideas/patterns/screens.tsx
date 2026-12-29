import { Bell, Bike, Bird, Camera, Car, Check, Clock, Languages, Pause, Plus, Search, Timer, TreePine, Wheat, Wifi, WifiOff, X } from 'lucide-react';
import { AppBar, Bar, Block, Button, C, Face, Icon, Lines, Move, Phone, Photo, Tag, Tap, Words } from '../../pic';
import type { Idea } from '../../types';

/** A plain town map with parks and streets, drawn in screen units. */
function Town() {
  return (
    <g>
      <rect width={120} height={250} fill={C.fill} />
      <rect x={70} y={14} width={40} height={26} rx={6} fill={C.green} opacity={0.45} />
      <rect x={8} y={110} width={30} height={34} rx={6} fill={C.green} opacity={0.45} />
      <path d="M0 70 L120 58 M0 124 L120 112 M26 0 L40 250 M92 0 L80 250" stroke={C.paper} strokeWidth={8} fill="none" />
    </g>
  );
}
/** A row of keys, for the keyboard at the bottom of a phone. */
function Keys({ y }: { y: number }) {
  return (
    <g>
      {[10, 9, 7].map((count, row) =>
        Array.from({ length: count }, (_, i) => (
          <rect key={`${row}-${i}`} x={4 + (10 - count) * 5.6 + i * 11.2} y={y + row * 13} width={9.6} height={10.5} rx={2} fill={C.paper} />
        )),
      )}
    </g>
  );
}

const PAGES = [
  { of: Wheat, fill: C.amber, title: 'Mix' },
  { of: Timer, fill: C.blue, title: 'Let it rise' },
  { of: Bell, fill: C.violet, title: 'Get a ping' },
];

export const ideas: Idea[] = [
  {
    id: 'onboarding-pages',
    name: 'Swipe through pages on first open',
    what: 'On the very first start a few pages slide by. Dots show where you are, and a Skip button lets you jump past them.',
    use: 'A sourdough app shows three pages. The last one asks if it may ping you when the dough has risen.',
    android: { since: 'Any version', effort: 'js' },
    ios: { since: 'Any version', effort: 'js' },
    how: 'A sideways `FlatList` or `ScrollView` with `pagingEnabled` is built in. `react-native-pager-view` gives you the phone’s own pager. Save a flag in storage, so the pages show only once.',
    trap: 'People skip fast: three pages or fewer, and always a Skip. Ask for a permission only on the page that explains it, never a pile at the start. Apple says: don’t show skipped pages again, but let people find them later.',
    docs: [
      { title: 'Apple design guide: onboarding', url: 'https://developer.apple.com/design/human-interface-guidelines/onboarding' },
      { title: 'React Native docs: pagingEnabled', url: 'https://reactnative.dev/docs/scrollview' },
      { title: 'react-native-pager-view', url: 'https://github.com/callstack/react-native-pager-view' },
    ],
    words: 'onboarding intro walkthrough carousel pager pagination dots welcome screens first launch tutorial PagerView',
    apps: ['fitness', 'learning', 'money'],
    variants: [
      { name: 'Pictures with dots and Skip', about: 'Three short pages, a picture and a line each. Good when the app needs a small story before it makes sense.' },
      { name: 'One question per page', about: 'Each page asks something, like your goal or your level, and the app shapes itself to the answers.' },
      { name: 'Ask for a permission at the end', about: 'The last page explains one thing the app needs, like reminders, and then the system asks. Apple suggests this.' },
      { name: 'Sign up on the last page', about: 'The pages end on account buttons. Apple says to ask for an account as late as you can, so only when it is really needed.' },
    ],
    picture: {
      beats: 5,
      still: 1,
      alt: 'A finger swipes through three pages with dots under them. The last page has a button, and the phone asks to allow alerts.',
      draw: (beat) => {
        const page = [0, 1, 2, 2, 2][beat];
        return (
          <>
            <Phone os="ios" view="whole" cx={86}>
              <Move x={-120 * page} ms={550}>
                {PAGES.map(({ of, fill, title }, i) => (
                  <Move key={title} show={i === page}>
                    <circle cx={i * 120 + 60} cy={88} r={34} fill={fill} />
                    <Icon of={of} x={i * 120 + 42} y={70} size={36} color={C.on} />
                    <Words x={i * 120 + 60} y={148} size={14} bold middle>
                      {title}
                    </Words>
                    <Lines x={i * 120 + 24} y={158} w={[72, 52]} gap={9} h={4.5} />
                  </Move>
                ))}
                <Button x={256} y={182} w={88} h={24} label="Turn on" size={11} />
              </Move>
              <Move show={page < 2}>
                <Words x={110} y={38} size={10} bold end color={C.blue}>
                  Skip
                </Words>
              </Move>
              {[0, 1, 2].map((i) => (
                <circle key={i} cx={48 + i * 12} cy={226} r={3.5} fill={i === page ? C.ink : C.line} />
              ))}
              <Move x={beat >= 1 ? -70 : 0} ms={550}>
                <Tap x={100} y={120} on={beat <= 1} />
              </Move>
              <Tap x={60} y={194} on={beat === 3} />
              <Move show={beat === 4} scale={beat === 4 ? 1 : 0.85} origin={[60, 126]}>
                <rect width={120} height={250} fill={C.ink} opacity={0.3} />
                <Block x={10} y={88} w={100} h={78} r={12} fill={C.paper} />
                <Words x={60} y={112} size={11} bold middle>
                  Allow alerts?
                </Words>
                <Lines x={26} y={120} w={[68]} h={4} />
                <path d="M10 136 H110 M60 136 V166" stroke={C.line} strokeWidth={1} />
                <Words x={35} y={155} size={10.5} middle color={C.blue}>
                  Don’t
                </Words>
                <Words x={85} y={155} size={10.5} bold middle color={C.blue}>
                  Allow
                </Words>
              </Move>
            </Phone>
            <Tag x={150} y={78} sub={beat < 3 ? 'swipe, or tap Skip' : 'asks for alerts'}>
              {beat < 3 ? `Page ${page + 1} of 3` : 'Last page'}
            </Tag>
          </>
        );
      },
    },
  },
  {
    id: 'permission-primer',
    name: 'Explain before the phone asks',
    what: 'Your own screen first says why you need something, like the camera. Then the phone asks its question, and people know why.',
    use: 'A bird app says “Point at a bird and we tell you its name.” Only then does the phone ask for the camera.',
    android: { since: 'Any version', effort: 'library', note: 'If someone says no twice, the app can’t show the question again.' },
    ios: { since: 'Any version', effort: 'library', note: 'The question comes once. After a no, only Settings can change it.' },
    how: '`react-native-permissions`: `check` first, show your screen, then `request`. If the answer is `blocked`, show a button that calls `openSettings()`. On Android you only see `blocked` after a `request`.',
    trap: 'Apple wants one button on your screen, like “Continue”, that always opens the real question: no “Allow” and no “Cancel”. Android wants a way to say “Not now”. After a no, keep the app usable and don’t nag.',
    docs: [
      { title: 'Apple design guide: asking for permission', url: 'https://developer.apple.com/design/human-interface-guidelines/privacy' },
      { title: 'Android docs: asking for permissions', url: 'https://developer.android.com/training/permissions/requesting' },
      { title: 'react-native-permissions', url: 'https://github.com/zoontek/react-native-permissions' },
    ],
    words: 'pre-permission priming rationale shouldShowRequestPermissionRationale permission denied blocked openSettings ask again soft ask',
    apps: ['social', 'rides', 'fitness'],
    variants: [
      { name: 'A full page before asking', about: 'A whole screen with a picture and one line, then the question. For the one permission the app can’t work without.' },
      { name: 'A card where the feature is', about: 'A small card inside the screen that needs it: “Turn on location to see stops near you.” It asks only when tapped.' },
      { name: 'A way to Settings after a no', about: 'When the answer is final, a card says what is off and opens Settings. Show it where the feature is, not at every start.' },
    ],
    picture: {
      beats: 5,
      still: 2,
      alt: 'A screen with a bird explains why the app wants the camera. After a tap on Continue the phone asks, a tap on Allow opens the camera.',
      draw: (beat) => (
        <>
          <Phone os="android" cx={184} wall={beat === 4 ? 'dark' : 'plain'}>
            <rect width={120} height={250} fill={C.paper} />
            <circle cx={60} cy={38} r={16} fill={C.green} />
            <Icon of={Bird} x={50} y={28} size={20} color={C.on} />
            <Words x={60} y={68} size={9} bold middle>
              Name that bird
            </Words>
            <Lines x={30} y={74} w={[60]} h={4} />
            <Words x={32} y={97.5} size={7.5} middle color={C.soft}>
              Not now
            </Words>
            <Button x={58} y={86} w={52} h={16} label="Continue" size={7.5} fill={C.green} />
            <Tap x={88} y={94} on={beat === 1} />
            <Move show={beat === 2 || beat === 3} scale={beat === 2 || beat === 3 ? 1 : 0.9} origin={[60, 64]}>
              <rect width={120} height={250} fill={C.ink} opacity={0.3} />
              <Block x={10} y={18} w={100} h={90} r={14} fill={C.paper} />
              <Icon of={Camera} x={54} y={24} size={12} color={C.blue} />
              <Words x={60} y={50} size={8.5} bold middle>
                Allow camera?
              </Words>
              {['Allow', 'Only this time', 'Don’t allow'].map((label, i) => (
                <g key={label}>
                  <Block x={18} y={56 + i * 16} w={84} h={13} r={6.5} fill={C.fill} />
                  <Words x={60} y={65 + i * 16} size={7} middle bold={i === 0}>
                    {label}
                  </Words>
                </g>
              ))}
            </Move>
            <Tap x={74} y={62.5} on={beat === 3} />
            <Move show={beat === 4} scale={beat === 4 ? 1 : 0.6} origin={[60, 60]}>
              <rect width={120} height={250} fill={C.night} />
              <path d="M22 30 V22 H30 M90 22 H98 V30 M98 90 V98 H90 M30 98 H22 V90" stroke={C.onNight} strokeWidth={2} fill="none" />
              <Icon of={Bird} x={44} y={38} size={32} color={C.amber} />
              <Block x={38} y={78} w={44} h={14} r={7} fill={C.green} />
              <Words x={60} y={88} size={7.5} bold middle color={C.on}>
                Robin
              </Words>
            </Move>
          </Phone>
          <Tag x={82} y={74} end sub={beat < 2 ? 'says why' : beat < 4 ? 'don’t waste it' : 'bird found'}>
            {beat < 2 ? 'Your screen' : beat < 4 ? 'Phone asks' : 'Camera on'}
          </Tag>
        </>
      ),
    },
  },
  {
    id: 'one-tap-sign-in',
    name: 'Sign in with Apple or Google in one tap',
    what: 'A sheet shows the accounts that are already on the phone. One tap, and you are in. No password, no email to confirm.',
    use: 'A pottery class app: tap your account, and your Thursday class is already there.',
    android: { since: 'Any version', effort: 'library', note: 'The account sheet comes from Credential Manager. Sign in with Apple opens a web page here.' },
    ios: { since: 'Any version', effort: 'library', note: 'Sign in with Apple can hide the real email behind a relay address.' },
    how: '`expo-apple-authentication` draws Apple’s button on iOS. `react-native-credentials-manager` opens Android’s account sheet. The free `@react-native-google-signin/google-signin` still uses Google’s older Android library.',
    trap: 'App Store rule 4.8: if you offer Google or another social login, also offer one that shares only name and email and can hide the email. Sign in with Apple counts. Apple sends the name only at the very first sign-in: save it.',
    unsure: 'Google’s own sheet hides when a person turns off “Sign-in prompts” in their Google settings. Keep a normal button too.',
    docs: [
      { title: 'Apple rules: 4.8 login services', url: 'https://developer.apple.com/app-store/review/guidelines/#login-services' },
      { title: 'Android docs: Sign in with Google', url: 'https://developer.android.com/identity/sign-in/credential-manager-siwg' },
      { title: 'Apple docs: the name comes once', url: 'https://developer.apple.com/documentation/signinwithapple/authenticating-users-with-sign-in-with-apple' },
      { title: 'expo-apple-authentication', url: 'https://docs.expo.dev/versions/latest/sdk/apple-authentication/' },
      { title: 'react-native-credentials-manager', url: 'https://github.com/benjamineruvieru/react-native-credentials-manager' },
    ],
    words: 'social login Sign in with Apple Google Sign-In Credential Manager OAuth ID token one tap ASAuthorizationAppleIDButton federated',
    apps: ['shopping', 'food', 'social', 'travel'],
    variants: [
      { name: 'Buttons on the welcome page', about: 'Two or three wide buttons, one per kind of account. Works everywhere, and people can pick another account.' },
      { name: 'Account sheet that opens itself', about: 'Android’s sheet slides up with the Google accounts on the phone. People who signed in before can go in with no tap.', only: 'android' },
      { name: 'Hide my email', about: 'Sign in with Apple can give you a relay address instead of the real one. Your emails still arrive, so don’t ask again.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A welcome page has two account buttons. A sheet slides up with the accounts on the phone, a tap on one, and the app says hi.',
      draw: (beat) => (
        <>
          <Phone os="android" view="bottom" cx={96}>
            <Words x={10} y={156} size={10} bold>
              Pottery club
            </Words>
            <Lines x={10} y={163} w={[70]} h={4} />
            <Block x={10} y={175} w={100} h={18} r={9} fill={C.paper} line={C.line} />
            <circle cx={23} cy={184} r={4.5} fill={C.blue} />
            <Words x={33} y={186.5} size={7} bold>
              Google account
            </Words>
            <Block x={10} y={198} w={100} h={18} r={9} fill={C.ink} />
            <circle cx={23} cy={207} r={4.5} fill={C.paper} />
            <Words x={33} y={209.5} size={7} bold color={C.paper}>
              Apple account
            </Words>
            <Words x={60} y={231} size={7} middle color={C.soft}>
              Use email
            </Words>
            <Move show={beat === 1 || beat === 2} y={beat === 1 || beat === 2 ? 0 : 90} ms={550}>
              <rect y={140} width={120} height={110} fill={C.ink} opacity={0.3} />
              <Block x={0} y={166} w={120} h={92} r={14} fill={C.paper} />
              <Block x={52} y={170} w={16} h={3} r={1.5} fill={C.line} />
              <Words x={10} y={185} size={7} bold>
                Sign in to Pottery club
              </Words>
              {[
                { name: 'Mia Lund', fill: C.violet },
                { name: 'Mia at work', fill: C.sky },
              ].map(({ name, fill }, i) => (
                <g key={name}>
                  <Block x={8} y={192 + i * 27} w={104} h={23} r={8} fill={C.fill} />
                  <Face x={21} y={203.5 + i * 27} r={7} fill={fill} />
                  <Words x={34} y={202 + i * 27} size={7.5} bold>
                    {name}
                  </Words>
                  <Lines x={34} y={206 + i * 27} w={[44]} />
                </g>
              ))}
            </Move>
            <Tap x={76} y={204} on={beat === 2} />
            <Move show={beat === 3} y={beat === 3 ? 0 : 10}>
              <rect y={140} width={120} height={110} fill={C.paper} />
              <Face x={60} y={168} r={14} fill={C.violet} />
              <Words x={60} y={198} size={11} bold middle>
                Hi Mia
              </Words>
              <Block x={14} y={208} w={92} h={22} r={8} fill={C.amber} />
              <Words x={60} y={222} size={8} bold middle color={C.on}>
                Thursday class
              </Words>
            </Move>
          </Phone>
          <Tag x={198} y={74} sub={beat === 0 ? 'and email' : beat < 3 ? 'on the phone' : 'one tap'}>
            {beat === 0 ? 'Two buttons' : beat < 3 ? 'Accounts' : 'Signed in'}
          </Tag>
        </>
      ),
    },
  },
  {
    id: 'sms-code',
    name: 'The code from the SMS fills itself in',
    what: 'You sign in with a phone number. A text message brings a code, and the code lands in the boxes without typing.',
    use: 'A pharmacy app sends a code while you stand at the counter. It is in the boxes before you look at your messages.',
    android: { since: 'Any version', effort: 'library', note: 'With the SMS Retriever API: no tap and no permission. Needs Google Play services.' },
    ios: { since: 'Any version', effort: 'js', note: 'The code shows above the keyboard. One tap puts it in.' },
    how: 'iOS: `textContentType="oneTimeCode"` on the `TextInput`. Android: `autoComplete="sms-otp"` lets autofill offer it. For no tap at all, `react-native-otp-verify` uses the SMS Retriever API.',
    trap: 'For the no-tap way, your server must end the text with an 11-character hash of your app, and stay under 140 bytes. No hash, nothing happens. Four separate fields make autofill harder: draw boxes over one real field.',
    unsure: '`react-native-otp-verify` had a release in April 2026, but its README doesn’t say if it supports the New Architecture. Test it in your app first.',
    docs: [
      { title: 'React Native docs: TextInput', url: 'https://reactnative.dev/docs/textinput' },
      { title: 'Apple docs: oneTimeCode', url: 'https://developer.apple.com/documentation/uikit/uitextcontenttype/onetimecode' },
      { title: 'Google docs: SMS Retriever', url: 'https://developers.google.com/identity/sms-retriever/overview' },
      { title: 'Google docs: SMS User Consent', url: 'https://developers.google.com/identity/sms-retriever/user-consent/overview' },
      { title: 'react-native-otp-verify', url: 'https://github.com/faizalshap/react-native-otp-verify' },
    ],
    words: 'OTP one-time code verification code SMS autofill oneTimeCode sms-otp SMS Retriever User Consent phone login 2FA',
    apps: ['money', 'food', 'rides', 'chat'],
    variants: [
      { name: 'Code above the keyboard', about: 'iOS reads the text and offers the code over the keyboard. One tap fills it. You only set `oneTimeCode`.', only: 'ios' },
      { name: 'Fills in with no tap', about: 'SMS Retriever reads only texts that carry your app’s hash. Nothing to tap, no permission, but your server adds the hash.', only: 'android' },
      { name: 'Ask once to read this text', about: 'SMS User Consent shows the message and asks. For when you can’t change the text, like one from a bank.', only: 'android' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A text with code 4821 arrives. The code shows above the keyboard, a tap on it, and the four boxes fill in.',
      draw: (beat) => (
        <>
          <Move show={beat >= 1} y={beat >= 1 ? 0 : -12}>
            <Words x={48} y={44} size={8.5} middle color={C.soft}>
              New text
            </Words>
            <Block x={8} y={52} w={80} h={36} r={12} fill={C.green} />
            <Words x={48} y={74} size={11} bold middle color={C.on}>
              Code 4821
            </Words>
          </Move>
          <Move show={beat === 3}>
            <Tag x={48} y={122} sub="no typing">
              One tap
            </Tag>
          </Move>
          <Phone os="ios" view="bottom" cx={184}>
            <Words x={60} y={155} size={9} bold middle>
              Enter the code
            </Words>
            {'4821'.split('').map((digit, i) => (
              <g key={i}>
                <Block x={15 + i * 24} y={161} w={18} h={21} r={4} fill={C.fill} line={beat === 3 ? C.green : C.line} />
                <Move show={beat === 3} ms={200 + i * 160}>
                  <Words x={24 + i * 24} y={176} size={12} bold middle>
                    {digit}
                  </Words>
                </Move>
              </g>
            ))}
            <rect y={188} width={120} height={62} fill={C.fill} />
            <Move show={beat === 1 || beat === 2}>
              <Block x={28} y={189} w={64} h={16} r={5} fill={C.paper} />
              <Words x={60} y={196.5} size={7.5} bold middle>
                4821
              </Words>
              <Words x={60} y={203} size={6.5} middle color={C.soft}>
                From Messages
              </Words>
            </Move>
            <Keys y={208} />
            <Tap x={64} y={197} on={beat === 2} />
          </Phone>
        </>
      ),
    },
  },
  {
    id: 'paywall',
    name: 'A page that sells the paid plan',
    what: 'A full screen with what you get, the price and a start button. It often opens when you tap something locked.',
    use: 'A language app draws a small calendar: free today, a reminder on day 5, the first payment on day 7.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-purchases-ui` shows paywalls you design on RevenueCat’s website, and you can change them without a release. Or draw your own screen and buy with `react-native-iap`. Payments: see “Sell something inside the app”.',
    trap: 'The stores check this page. Show the full price and how often you pay, how long the trial is and when paying starts, and a way to restore purchases. Google forbids showing a yearly plan mainly by its monthly price.',
    docs: [
      { title: 'Apple rules: 3.1.2 subscriptions', url: 'https://developer.apple.com/app-store/review/guidelines/#subscriptions' },
      { title: 'Google Play rules: subscriptions', url: 'https://support.google.com/googleplay/android-developer/answer/9900533' },
      { title: 'react-native-purchases-ui', url: 'https://github.com/revenuecat/react-native-purchases' },
    ],
    words: 'paywall subscription screen upsell premium pro plan free trial restore purchases RevenueCat offering hard paywall soft paywall',
    apps: ['fitness', 'learning', 'media', 'tools'],
    variants: [
      { name: 'Plans side by side', about: 'Year and month as two cards, the year one marked as the deal. Good when you sell two or three plans.' },
      { name: 'Trial timeline', about: 'A small calendar: today, the reminder day, the day paying starts. It answers “when will I pay?” before anyone asks.' },
      { name: 'Hard paywall', about: 'No way past without a trial or a payment. The page must then say very clearly what you get for the money.' },
      { name: 'Soft paywall', about: 'An X closes it and the free part keeps working. It comes back when someone taps a locked thing.' },
      { name: 'Steps before the price', about: 'Two or three pages show what you get, then the price. RevenueCat paywalls can have several steps.' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A paywall with a year plan and a month plan. A tap picks the year. Rings show the price, the trial days and Restore, and each gets a check.',
      draw: (beat) => {
        const ring = [
          { x: 30, y: 96, w: 0, h: 0 },
          { x: 12, y: 125, w: 40, h: 18 },
          { x: 24, y: 152, w: 72, h: 18 },
          { x: 30, y: 202, w: 60, h: 18 },
        ][beat];
        const year = beat >= 1;
        return (
          <>
            <Phone os="ios" view="whole" cx={80}>
              <Icon of={X} x={10} y={24} size={13} color={C.soft} />
              <circle cx={60} cy={54} r={20} fill={C.amber} />
              <Icon of={Languages} x={49} y={43} size={22} color={C.on} />
              <Words x={60} y={92} size={14} bold middle>
                Go Pro
              </Words>
              <Block x={6} y={104} w={52} h={44} r={8} fill={C.paper} line={year ? C.blue : C.line} strokeWidth={year ? 2.4 : 1} />
              <Block x={62} y={104} w={52} h={44} r={8} fill={C.paper} line={year ? C.line : C.blue} strokeWidth={year ? 1 : 2.4} />
              <Words x={32} y={121} size={10} bold middle>
                Year
              </Words>
              <Words x={32} y={138} size={11} bold middle>
                29.99
              </Words>
              <Words x={88} y={121} size={10} bold middle>
                Month
              </Words>
              <Words x={88} y={138} size={11} bold middle>
                4.99
              </Words>
              <Block x={16} y={97} w={32} h={13} r={6.5} fill={C.green} />
              <Words x={32} y={107} size={10} bold middle color={C.on}>
                -50%
              </Words>
              <Words x={60} y={165} size={10} bold middle color={C.green}>
                7 days free
              </Words>
              <Button x={10} y={176} w={100} h={22} label="Start free" size={11} />
              <Words x={60} y={215} size={10} middle color={C.soft}>
                Restore
              </Words>
              <Words x={36} y={236} size={10} middle color={C.soft}>
                Terms
              </Words>
              <Words x={84} y={236} size={10} middle color={C.soft}>
                Privacy
              </Words>
              <Block x={ring.x} y={ring.y} w={ring.w} h={ring.h} r={8} fill="none" line={C.rose} strokeWidth={2.4} opacity={beat === 0 ? 0 : 1} />
              <Tap x={36} y={112} on={beat === 1} />
            </Phone>
            <Words x={140} y={52} size={8.5} color={C.soft}>
              The stores check
            </Words>
            {['Price', 'Trial days', 'Restore'].map((label, i) => (
              <g key={label}>
                <circle cx={148} cy={74 + i * 28} r={8} fill={beat > i ? C.green : C.fill} stroke={beat > i ? C.green : C.line} />
                <Move show={beat > i} scale={beat > i ? 1 : 0.4} origin={[148, 74 + i * 28]} ms={300}>
                  <Icon of={Check} x={142} y={68 + i * 28} size={12} color={C.on} weight={3} />
                </Move>
                <Words x={162} y={78 + i * 28} size={10} bold color={beat > i ? C.ink : C.soft}>
                  {label}
                </Words>
              </g>
            ))}
          </>
        );
      },
    },
  },
  {
    id: 'stories',
    name: 'Stories you tap through',
    what: 'Full-screen pictures play one after the other, with bars on top. Tap the side to skip, hold to pause, swipe down to close.',
    use: 'A hiking club posts today’s trail as stories. Hold on the photo of the map to read the path in peace.',
    android: { since: 'Any version', effort: 'js' },
    ios: { since: 'Any version', effort: 'js' },
    how: 'Plain parts: `Pressable` for taps and holds, `Animated` for the bars, a `Modal` over the screen, `Image.prefetch` for the next picture. Most apps add `react-native-gesture-handler` and `react-native-reanimated` for a smooth swipe down.',
    trap: 'Tap and hold fight: if the hold starts too soon, every tap pauses. Pause when the app goes to the background. Load the next picture early, or every story starts with a blank screen.',
    docs: [
      { title: 'React Native docs: Pressable', url: 'https://reactnative.dev/docs/pressable' },
      { title: 'React Native docs: Modal', url: 'https://reactnative.dev/docs/modal' },
      { title: 'Gesture Handler docs', url: 'https://docs.swmansion.com/react-native-gesture-handler/docs/' },
    ],
    refs: [
      { title: 'Instagram: the first stories, with rings and taps', url: 'https://about.instagram.com/blog/announcements/introducing-instagram-stories' },
    ],
    seenIn: ['Instagram'],
    words: 'stories status reels progress bars tap to skip long press pause swipe down to dismiss cube transition story viewer',
    apps: ['social', 'chat', 'news', 'shopping'],
    variants: [
      { name: 'Pictures with bars on top', about: 'Each picture stays a few seconds while its bar fills. The simplest kind.' },
      { name: 'Video stories with sound', about: 'Each bar lasts as long as its clip. Needs a video player, and care with sound when the phone is on silent.' },
      { name: 'Cube turn between people', about: 'A swipe sideways turns to the next person like a box. Taps stay inside one person’s stories.' },
      { name: 'Rings at the top of a feed', about: 'Round faces with a coloured ring open the stories. The ring goes grey once you have seen them.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A full-screen story with bars on top. A tap on the side shows the next one, a hold pauses it, and a swipe down shrinks it back to a ring.',
      draw: (beat) => {
        const fills = [
          [0.55, 1, 1, 1],
          [0, 0.3, 0.3, 0.3],
        ];
        return (
          <>
            <Phone os="android" cx={184} wall="dark" bare>
              <rect width={120} height={250} fill={C.paper} />
              {[C.violet, C.sky, C.green, C.amber].map((fill, i) => (
                <g key={i}>
                  <circle cx={20 + i * 27} cy={28} r={11.5} fill="none" stroke={i === 0 ? C.line : C.rose} strokeWidth={2} />
                  <Face x={20 + i * 27} y={28} r={9} fill={fill} />
                </g>
              ))}
              <Lines x={8} y={52} w={[100, 84, 100, 60]} gap={12} h={6} />
              <Move show={beat < 3} y={beat === 3 ? -40 : 0} scale={beat === 3 ? 0.16 : 1} origin={[20, 28]} ms={550}>
                <rect width={120} height={250} fill={C.night} />
                <Photo x={0} y={0} w={120} h={126} r={0} />
                <Move show={beat >= 1}>
                  <Photo x={0} y={0} w={120} h={126} r={0} sky={C.violet} land={C.amber} />
                </Move>
                <rect width={120} height={30} fill={C.night} opacity={0.45} />
                {[0, 1, 2].map((i) => (
                  <Bar key={i} x={5 + i * 37.3} y={6} w={33} h={2.5} value={i < 2 ? fills[i][beat] : 0} fill={C.on} track={C.soft} />
                ))}
                <Face x={12} y={20} r={5} fill={C.violet} />
                <Words x={21} y={22.5} size={6.5} bold color={C.on}>
                  Trail club
                </Words>
                <Move show={beat === 2} scale={beat === 2 ? 1 : 0.5} origin={[60, 56]}>
                  <circle cx={60} cy={56} r={15} fill={C.night} opacity={0.6} />
                  <Icon of={Pause} x={51} y={47} size={18} color={C.onNight} />
                </Move>
              </Move>
              <Tap x={102} y={62} on={beat === 1} />
              <Tap x={36} y={80} on={beat === 2} hold />
              <Move y={beat === 3 ? 16 : 0}>
                <Tap x={60} y={70} on={beat === 3} />
              </Move>
            </Phone>
            <Tag x={82} y={74} end sub={['bars show time', 'next one', 'it waits', 'it closes'][beat]}>
              {['A story', 'Tap the side', 'Hold', 'Swipe down'][beat]}
            </Tag>
          </>
        );
      },
    },
  },
  {
    id: 'search-screen',
    name: 'Search with recent words and filters',
    what: 'Tap the search bar and it slides up. Recent words come first, results come as you type, and small chips narrow them down.',
    use: 'A recipe app remembers “soup” from yesterday. Type “pas”, tap the chip “20 min”, and three dinners are left.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: 'From iOS 26, search can also be its own tab at the bottom.' },
    how: 'React Navigation’s native stack: `headerSearchBarOptions` puts the phone’s own search bar in the header. Expo Router native tabs: `role="search"` makes the iOS 26 search tab. You save the recent words yourself.',
    trap: 'On iOS your list needs `contentInsetAdjustmentBehavior="automatic"`, or it slides under the header. Wait a moment after each letter before you ask your server. Show something useful when nothing is found.',
    docs: [
      { title: 'React Navigation: header search bar', url: 'https://reactnavigation.org/docs/native-stack-navigator/' },
      { title: 'Expo Router: search tab', url: 'https://docs.expo.dev/router/advanced/native-tabs/' },
      { title: 'Apple design guide: searching', url: 'https://developer.apple.com/design/human-interface-guidelines/searching' },
    ],
    words: 'search bar searchbar headerSearchBarOptions UISearchController recent searches suggestions filters chips debounce search tab',
    apps: ['shopping', 'food', 'media', 'travel'],
    variants: [
      { name: 'Search bar in the header', about: 'The bar sits under the title and slides up when tapped. On iOS it can hide while you scroll.' },
      { name: 'Search tab at the bottom', about: 'From iOS 26 search can be a separate tab at the bottom. Tapping it opens the field near your thumb.', only: 'ios' },
      { name: 'A page only for search', about: 'A tap on a search box opens a new page with recent words. Good when results look different from the list.' },
      { name: 'Filter chips under the bar', about: 'Small buttons like “Vegan” or “20 min” narrow the results. One tap on, one tap off.' },
    ],
    picture: {
      beats: 5,
      still: 3,
      alt: 'A finger taps the search bar of a recipe list. It slides up and shows recent words, then results and chips, and a chip cuts the list.',
      draw: (beat) => {
        const focus = beat >= 2;
        return (
          <>
            <Phone os="ios" cx={96}>
              <Move show={!focus}>
                <Words x={10} y={31} size={12} bold>
                  Recipes
                </Words>
                {[0, 1, 2].map((i) => (
                  <g key={i}>
                    <Photo x={10} y={60 + i * 20} w={16} h={16} r={4} sky={[C.amber, C.sky, C.rose][i]} />
                    <Lines x={32} y={64 + i * 20} w={[60 - i * 10, 40]} gap={6} />
                  </g>
                ))}
              </Move>
              <Move y={focus ? -18 : 0}>
                <Block x={8} y={38} w={104} h={15} r={7.5} fill={C.fill} line={focus ? C.blue : undefined} />
                <Icon of={Search} x={13} y={41.5} size={8} color={C.soft} />
                <Move show={beat < 3}>
                  <Words x={25} y={48} size={7} color={C.soft}>
                    Search
                  </Words>
                </Move>
                <Move show={beat >= 3}>
                  <Words x={25} y={48} size={7.5} bold>
                    pas
                  </Words>
                </Move>
              </Move>
              <Tap x={60} y={45} on={beat === 1} />
              <Move show={beat === 2}>
                <Words x={10} y={48} size={7} color={C.soft}>
                  Recent
                </Words>
                {['soup', 'bread', 'curry'].map((word, i) => (
                  <g key={word}>
                    <Icon of={Clock} x={10} y={55 + i * 15} size={8} color={C.soft} />
                    <Words x={23} y={62 + i * 15} size={8}>
                      {word}
                    </Words>
                  </g>
                ))}
              </Move>
              <Move show={beat >= 3}>
                <Block x={8} y={40} w={32} h={13} r={6.5} fill={C.paper} line={C.line} />
                <Words x={24} y={49} size={6.5} middle>
                  Vegan
                </Words>
                <Block x={44} y={40} w={36} h={13} r={6.5} fill={beat === 4 ? C.green : C.paper} line={beat === 4 ? C.green : C.line} />
                <Words x={62} y={49} size={6.5} middle bold={beat === 4} color={beat === 4 ? C.on : C.ink}>
                  20 min
                </Words>
                {[0, 1, 2].map((i) => (
                  <Move key={i} show={beat === 3 || i === 0}>
                    <Photo x={10} y={60 + i * 17} w={13} h={13} r={3} sky={[C.green, C.violet, C.amber][i]} />
                    <Lines x={29} y={63 + i * 17} w={[54 - i * 8, 34]} gap={5} />
                  </Move>
                ))}
              </Move>
              <Tap x={66} y={47} on={beat === 4} />
            </Phone>
            <Tag x={198} y={68} sub={['under the title', 'under the title', 'words you used', 'as you type', 'one tap'][beat]}>
              {['Search bar', 'Search bar', 'Recent', 'Results', 'Filters'][beat]}
            </Tag>
          </>
        );
      },
    },
  },
  {
    id: 'map-with-sheet',
    name: 'A map with a list sheet on top',
    what: 'The map fills the screen and a sheet at the bottom holds the list. Pull it up to read more, push it down to see the map.',
    use: 'A bike rental app: pull up the sheet to see bikes near you, tap one, and a line on the map shows the walk to it.',
    android: { since: 'Any version', effort: 'library', note: 'Google Maps needs an API key.' },
    ios: { since: 'Any version', effort: 'library', note: 'Apple Maps by default, no key needed.' },
    how: '`react-native-maps` for the map. For the sheet: `@gorhom/bottom-sheet`, or `@lodev09/react-native-true-sheet` for the phone’s own sheet. `mapPadding` moves the map’s middle up, so pins don’t hide under the sheet.',
    trap: 'Native sheets dim what is behind and block touches by default: keep the map touchable at the small stops. Dragging the sheet and scrolling its list can fight. Test both on both platforms.',
    docs: [
      { title: 'react-native-maps', url: 'https://github.com/react-native-maps/react-native-maps' },
      { title: '@gorhom/bottom-sheet', url: 'https://github.com/gorhom/react-native-bottom-sheet' },
      { title: 'react-native-true-sheet', url: 'https://github.com/lodev09/react-native-true-sheet' },
      { title: 'expo-maps', url: 'https://docs.expo.dev/versions/latest/sdk/maps/' },
    ],
    refs: [
      { title: 'Eleken: sheets in Apple Maps and Google Maps', url: 'https://www.eleken.co/blog-posts/bottom-sheet-ui' },
      { title: 'LogRocket: when a sheet should leave the map free', url: 'https://blog.logrocket.com/ux-design/bottom-sheets-optimized-ux/' },
    ],
    seenIn: ['Google Maps', 'Apple Maps'],
    words: 'map bottom sheet detents snap points MapView markers react-native-maps ride hailing delivery store locator',
    apps: ['rides', 'food', 'travel', 'cars'],
    variants: [
      { name: 'Sheet with three stops', about: 'Small shows a summary, middle shows the list, full hides the map. The most common setup.' },
      { name: 'Cards you swipe sideways', about: 'A row of cards floats over the map. Swiping a card moves the map to its pin. Good for a few places.' },
      { name: 'A button for map or list', about: 'One button switches between a full map and a full list. Simpler to build, good when people mostly read the list.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A map with bikes and a small sheet at the bottom. A finger pulls the sheet up to a list, taps a bike, and a line on the map shows the way.',
      draw: (beat) => {
        const down = beat === 0 || beat === 3;
        const pins = [
          { x: 84, y: 40 },
          { x: 28, y: 52 },
          { x: 68, y: 92 },
        ];
        return (
          <>
            <Phone os="android" view="whole" cx={180}>
              <Town />
              <Move show={beat >= 2}>
                <path d="M34 98 L36 74 L84 64 L84 48" fill="none" stroke={C.blue} strokeWidth={3.5} strokeDasharray="5 4" strokeLinecap="round" />
              </Move>
              <circle cx={34} cy={98} r={8} fill={C.blue} opacity={0.25} />
              <circle cx={34} cy={98} r={4.5} fill={C.blue} stroke={C.on} strokeWidth={1.5} />
              {pins.map(({ x, y }, i) => (
                <Move key={i} scale={i === 0 && beat >= 2 ? 1.4 : 1} origin={[x, y]}>
                  <circle cx={x} cy={y} r={8} fill={C.green} />
                  <Icon of={Bike} x={x - 5} y={y - 5} size={10} color={C.on} />
                </Move>
              ))}
              <Move y={down ? 86 : 0} ms={600}>
                <Block x={0} y={110} w={120} h={150} r={14} fill={C.paper} line={C.line} />
                <Block x={50} y={115} w={20} h={4} r={2} fill={C.line} />
                <Words x={10} y={136} size={11} bold>
                  3 bikes near
                </Words>
                {['2 min', '4 min', '6 min'].map((time, i) => (
                  <g key={time}>
                    <Block x={6} y={144 + i * 28} w={108} h={24} r={7} fill={C.fill} line={i === 0 && beat >= 2 ? C.blue : undefined} strokeWidth={2} />
                    <Icon of={Bike} x={12} y={149 + i * 28} size={14} color={C.green} />
                    <Words x={32} y={160 + i * 28} size={10} bold>
                      {time}
                    </Words>
                    <Words x={108} y={160 + i * 28} size={10} end color={C.soft}>
                      1.20
                    </Words>
                  </g>
                ))}
              </Move>
              <Move y={beat >= 1 ? -86 : 0} ms={600}>
                <Tap x={60} y={204} on={beat <= 1} />
              </Move>
              <Tap x={80} y={156} on={beat === 2} />
            </Phone>
            <Tag x={128} y={74} end sub={['the map stays free', 'a list of bikes', 'the map shows it', 'follow the line'][beat]}>
              {['Small sheet', 'Pulled up', 'Tap a bike', 'Back down'][beat]}
            </Tag>
          </>
        );
      },
    },
  },
  {
    id: 'offline-banner',
    name: 'A bar that says you are offline',
    what: 'When the internet goes, a bar slides in. What you save waits in a queue and goes out when the internet is back.',
    use: 'A notes app for farmers: notes made in the barn get a small clock, and a tick once the phone finds a signal.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`useNetInfo()` from `@react-native-community/netinfo` tells you when the connection changes. For the queue, TanStack Query can hold back sends while offline and send them later, or keep your own list in storage.',
    trap: 'Wi-Fi without internet still counts as connected: look at `isInternetReachable`, which is `null` until it knows. Don’t flash the bar for a one-second drop. A saved queue must survive the app being closed.',
    docs: [
      { title: 'NetInfo', url: 'https://github.com/react-native-netinfo/react-native-netinfo' },
      { title: 'Android docs: reading the network state', url: 'https://developer.android.com/develop/connectivity/network-ops/reading-network-state' },
      { title: 'Apple docs: NWPathMonitor', url: 'https://developer.apple.com/documentation/network/nwpathmonitor' },
    ],
    words: 'offline mode no connection network status NetInfo reachability retry queue sync banner snackbar airplane mode',
    apps: ['chat', 'work', 'food', 'news'],
    variants: [
      { name: 'Bar under the header', about: 'A thin coloured bar stays while you are offline. Good when the app still works with what it has saved.' },
      { name: 'Message at the bottom', about: 'A short message pops up for a few seconds. Good when being offline matters only now and then.' },
      { name: 'A whole offline page', about: 'The screen shows a picture and a Try again button. Only when nothing works without the internet.' },
      { name: 'Sends later, with a clock', about: 'Each waiting item shows a small clock, then a tick when it is sent. People keep working without worry.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A notes app loses the internet and an amber bar says so. A new note gets a clock. When the internet is back the bar turns green and the clock becomes a tick.',
      draw: (beat) => {
        const bar = beat >= 1;
        const back = beat === 3;
        return (
          <>
            <Phone os="ios" cx={96}>
              <AppBar title="Field notes" />
              <circle cx={104} cy={25} r={8} fill={C.blue} />
              <Icon of={Plus} x={98} y={19} size={12} color={C.on} weight={2.6} />
              <Move y={bar ? 14 : 0}>
                <Move show={beat >= 2}>
                  <Block x={8} y={40} w={104} h={19} r={6} fill={C.fill} />
                  <Words x={15} y={52.5} size={8} bold>
                    Barn 2
                  </Words>
                  <Move show={!back}>
                    <Icon of={Clock} x={98} y={45} size={9} color={C.amber} />
                  </Move>
                  <Move show={back} scale={back ? 1 : 0.4} origin={[103, 50]}>
                    <Icon of={Check} x={98} y={45} size={10} color={C.green} weight={3} />
                  </Move>
                </Move>
                {['Field 4', 'Cows'].map((title, i) => (
                  <Move key={title} y={beat >= 2 ? 23 : 0} show={i === 0 || beat < 2}>
                    <Block x={8} y={40 + i * 23} w={104} h={19} r={6} fill={C.fill} />
                    <Words x={15} y={52.5 + i * 23} size={8} bold>
                      {title}
                    </Words>
                    <Icon of={Check} x={98} y={45 + i * 23} size={10} color={C.green} weight={3} />
                  </Move>
                ))}
              </Move>
              <Move show={bar} y={bar ? 0 : -8}>
                <rect x={0} y={34} width={120} height={13} fill={back ? C.green : C.amber} style={{ transition: 'fill .4s ease' }} />
                <Words x={60} y={43} size={7} bold middle color={C.on}>
                  {back ? 'Back online' : 'No internet'}
                </Words>
              </Move>
              <Tap x={104} y={25} on={beat === 2} />
            </Phone>
            <Move show={!bar || back}>
              <Icon of={Wifi} x={210} y={40} size={44} color={back ? C.green : C.blue} weight={2} />
            </Move>
            <Move show={bar && !back}>
              <Icon of={WifiOff} x={210} y={40} size={44} color={C.rose} weight={2} />
            </Move>
            <Words x={232} y={108} size={10} bold middle>
              {['Online', 'Offline', 'Still offline', 'Back'][beat]}
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'year-recap',
    name: 'Your year, as a card you can share',
    what: 'Once a year the app shows your own numbers on a few big, bright pages. The last one is a picture made for sharing.',
    use: 'A library app: “31 books this year, and 9 of them in August.” One tap puts your pile of books into your story.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-view-shot` turns a part of your screen into a picture. `react-native-share` sends it: `shareSingle` with `INSTAGRAM_STORIES` opens a new story with your picture in it. Count the numbers on your server before the big day.',
    trap: 'For Instagram you need an app ID from Facebook, or it won’t take the picture. Make it tall, 9 to 16. Some people are new or had a sad year, so look at their pages too. Leave private things off the picture.',
    docs: [
      { title: 'react-native-view-shot', url: 'https://github.com/gre/react-native-view-shot' },
      { title: 'react-native-share: straight into one app', url: 'https://react-native-share.github.io/react-native-share/docs/share-single' },
      { title: 'Android docs: sharing', url: 'https://developer.android.com/training/sharing/send' },
    ],
    refs: [
      { title: 'Consequence: what is in Spotify Wrapped 2026', url: 'https://consequence.net/2026/12/spotify-wrapped-2026-how-to-view/' },
      { title: 'Trophy: how to build a page like Wrapped', url: 'https://trophy.so/blog/how-to-build-wrapped-feature' },
      { title: 'Beebom: the year pages of many apps in 2026', url: 'https://gadgets.beebom.com/news/year-end-recaps-2026-you-can-check-right-now' },
    ],
    seenIn: ['Spotify', 'Duolingo', 'Strava'],
    words: 'wrapped year in review recap rewind replay stats share card instagram stories view shot screenshot of a view viral',
    apps: ['media', 'fitness', 'learning', 'games'],
    variants: [
      { name: 'Pages you tap through', about: 'One number fills each page, like in stories. Pick it when you have five or more good numbers.' },
      { name: 'One picture with everything', about: 'The best numbers on one tall picture with the name of your app. Quick to build, and easy to post.' },
      { name: 'Straight into a story', about: 'A button opens Instagram with the picture already in it, so nobody has to save it and look for it.' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A phone shows 31 books on a big page, then the best month, then one card with everything. A tap on Share puts the same card into a story on a second phone.',
      draw: (beat) => {
        const card = (
          <g>
            <Block x={16} y={52} w={88} h={118} r={12} fill={C.amber} />
            <Words x={60} y={74} size={12} bold middle color={C.on}>
              My 2026
            </Words>
            {[C.rose, C.blue, C.green, C.violet].map((fill, i) => (
              <Block key={i} x={32 + (i % 2) * 5} y={86 + i * 11} w={50} h={9} r={2} fill={fill} />
            ))}
            <Words x={60} y={150} size={14} bold middle color={C.on}>
              31 books
            </Words>
          </g>
        );
        return (
          <>
            <Phone os="ios" view="whole" cx={84} bare>
              <Block x={0} y={0} w={120} h={250} r={0} fill={[C.violet, C.green, C.paper, C.paper][beat]} />
              {[0, 1, 2].map((i) => (
                <Bar key={i} x={8 + i * 36} y={12} w={32} h={4} value={i <= beat ? 1 : 0} fill={beat < 2 ? C.on : C.ink} track={C.line} />
              ))}
              <Move show={beat === 0} scale={beat === 0 ? 1 : 0.8} origin={[60, 120]}>
                <Words x={60} y={132} size={62} bold middle color={C.on}>
                  31
                </Words>
                <Words x={60} y={158} size={16} bold middle color={C.on}>
                  books
                </Words>
              </Move>
              <Move show={beat === 1} scale={beat === 1 ? 1 : 0.8} origin={[60, 120]}>
                {[20, 34, 26, 78, 40].map((h, i) => (
                  <Block key={i} x={17 + i * 18} y={140 - h} w={13} h={h} r={3} fill={C.on} opacity={i === 3 ? 1 : 0.45} />
                ))}
                <Words x={60} y={168} size={18} bold middle color={C.on}>
                  August
                </Words>
              </Move>
              <Move show={beat >= 2} y={beat >= 2 ? 0 : 30}>
                {card}
                <Button x={20} y={194} w={80} h={28} label="Share" size={13} />
              </Move>
              <Tap x={96} y={204} on={beat < 2} />
              <Tap x={91} y={214} on={beat === 2} />
            </Phone>
            <Move show={beat < 3}>
              <Tag x={142} y={86} sub={['one big number', 'the best month', 'all on one card', ''][beat]}>
                {['Your year', 'Tap on', 'Share it', ' '][beat]}
              </Tag>
            </Move>
            <Move show={beat === 3} x={beat === 3 ? 0 : -40} ms={600}>
              <Phone os="android" view="whole" cx={196} wall="dark" bare>
                <Bar x={8} y={12} w={104} h={4} value={0.4} fill={C.onNight} track={C.soft} />
                <Face x={18} y={31} r={9} fill={C.rose} />
                <Words x={32} y={35} size={11} bold color={C.onNight}>
                  Your story
                </Words>
                {card}
              </Phone>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'offline-map',
    name: 'A map that works without internet',
    what: 'You pick a part of the map and save it at home. Later, with no signal, that part still opens, zooms and shows where you are.',
    use: 'A mushroom app: save the forest at breakfast, and in the middle of the trees you still find the way back to the car.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`@maplibre/maplibre-react-native`: `OfflineManager.createPack` takes the corners and the zoom steps, and tells you how far it is. `@rnmapbox/maps` has the same with Mapbox maps. The blue dot comes from GPS, which needs no internet.',
    trap: 'The company behind the map decides what you may save. The free OpenStreetMap server **forbids** it, and Mapbox has a limit. Each deeper zoom step makes the files much bigger. Show the size, and let people delete and update.',
    docs: [
      { title: 'MapLibre for React Native', url: 'https://github.com/maplibre/maplibre-react-native' },
      { title: 'Mapbox for React Native: offlineManager', url: 'https://rnmapbox.github.io/docs/components/offlineManager' },
      { title: 'Mapbox docs: limits for saved maps', url: 'https://docs.mapbox.com/android/maps/guides/offline/concepts/' },
    ],
    refs: [
      { title: 'Google Maps help: save an area, use it offline', url: 'https://support.google.com/maps/answer/6291838?hl=en&co=GENIE.Platform%3DAndroid' },
      { title: 'Organic Maps: the whole app works offline', url: 'https://organicmaps.app/' },
      { title: 'OpenStreetMap: what its free map server allows', url: 'https://operations.osmfoundation.org/policies/tiles/' },
    ],
    seenIn: ['Google Maps', 'Organic Maps'],
    words: 'offline maps download area region tiles tile pack MapLibre Mapbox createPack no signal hiking GPS navigation OpenStreetMap',
    apps: ['rides', 'travel', 'fitness'],
    variants: [
      { name: 'Draw a box on the map', about: 'People move and zoom the map until the box holds what they need. Shows the size before the download.' },
      { name: 'Save one route', about: 'One tap on a hike saves only the land around the path. Small and quick, and nobody has to think about corners.' },
      { name: 'Whole countries from a list', about: 'Pick a country or a region by name. Good for long trips. The files are big, so wait for Wi-Fi.' },
    ],
    picture: {
      beats: 5,
      still: 3,
      alt: 'A finger saves a square part of a map. Then the internet is gone: the map around the square is empty, but inside the square the streets are still there and the blue dot walks on.',
      draw: (beat) => {
        const saved = beat >= 2;
        const offline = beat >= 3;
        return (
          <>
            <Phone os="android" cx={104} bare>
              <Town />
              {[[18, 17], [44, 13], [47, 33]].map(([x, y]) => (
                <Icon key={x} of={TreePine} x={x} y={y} size={17} color={C.green} />
              ))}
              <Icon of={Car} x={84} y={42} size={17} color={C.ink} />
              <Move show={offline}>
                <path d="M0 0 H120 V250 H0 Z M16 10 V78 H104 V10 Z" fillRule="evenodd" fill={C.paper} />
                <path d="M0 26 H16 M0 52 H16 M104 26 H120 M104 52 H120" stroke={C.line} strokeWidth={1} />
              </Move>
              <rect x={16} y={10} width={88} height={68} rx={3} fill="none" stroke={saved ? C.green : C.blue} strokeWidth={3} strokeDasharray={saved ? undefined : '7 5'} />
              <Move show={offline} x={beat === 4 ? 32 : 0} y={beat === 4 ? -4 : 0} ms={900}>
                <circle cx={44} cy={66} r={10} fill={C.blue} opacity={0.25} />
                <circle cx={44} cy={66} r={5.5} fill={C.blue} stroke={C.on} strokeWidth={2} />
              </Move>
              <Move show={!saved}>
                <Button x={16} y={84} w={88} h={19} label={beat === 0 ? 'Save this part' : ''} size={9} />
                <Move show={beat === 1}>
                  <Bar x={26} y={91} w={68} h={5} value={beat === 0 ? 0 : 0.7} fill={C.on} track={C.night} />
                </Move>
              </Move>
              <Move show={saved}>
                <Button x={16} y={84} w={88} h={19} label="Saved" size={9} fill={C.green} />
              </Move>
              <Tap x={104} y={100} on={beat === 0} />
            </Phone>
            <Icon of={offline ? WifiOff : Wifi} x={222} y={52} size={36} color={offline ? C.rose : C.green} />
            <Words x={240} y={110} size={11} bold middle>
              {offline ? 'No signal' : 'At home'}
            </Words>
          </>
        );
      },
    },
  },
];
