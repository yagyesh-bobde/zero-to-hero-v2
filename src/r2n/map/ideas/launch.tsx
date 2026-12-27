import { Bike, Book, Cake, Camera, Check, ChevronLeft, Fish, Heart, KeyRound, Leaf, Map as MapIcon, Music, Package, QrCode, Rocket, Search, Snowflake, Soup, Sprout, Sun, Ticket, TrainFront } from 'lucide-react';
import type { ComponentProps } from 'react';
import { AppBar, AppIcon, Block, Button, C, Face, HomeIcons, Icon, Lines, Move, Phone, Photo, Tap, Words } from '../pic';
import type { Idea } from '../types';

type Glyph = ComponentProps<typeof Icon>['of'];

/** A windmill with four wings, drawn around x, y. */
function Mill({ x, y, r, turn }: { x: number; y: number; r: number; turn: number }) {
  return (
    <g>
      <path d={`M${x - r * 0.16} ${y} L${x + r * 0.16} ${y} L${x + r * 0.34} ${y + r * 1.25} L${x - r * 0.34} ${y + r * 1.25} Z`} fill={C.on} opacity={0.75} />
      <Move rotate={turn} origin={[x, y]} ms={900}>
        {[0, 90, 180, 270].map((angle) => (
          <rect key={angle} x={x + r * 0.08} y={y - r * 0.34} width={r * 0.9} height={r * 0.32} rx={r * 0.06} fill={C.on} transform={`rotate(${angle} ${x} ${y})`} />
        ))}
      </Move>
      <circle cx={x} cy={y} r={r * 0.13} fill={C.amber} />
    </g>
  );
}

const LOOKS: { fill: string; of: Glyph; day: string; why: string }[] = [
  { fill: C.blue, of: Sun, day: '3', why: 'Normal day' },
  { fill: C.green, of: Snowflake, day: '24', why: 'Holiday' },
  { fill: C.rose, of: Cake, day: '30', why: 'Your birthday' },
];
const NAMES = [
  { language: 'English', name: 'Garden' },
  { language: 'Español', name: 'Jardín' },
  { language: 'Deutsch', name: 'Garten' },
];
const THEMED: { of: Glyph; fill: string }[] = [
  { of: Camera, fill: C.blue },
  { of: Music, fill: C.violet },
  { of: Fish, fill: C.rose },
  { of: MapIcon, fill: C.green },
  { of: Heart, fill: C.rose },
  { of: Leaf, fill: C.green },
  { of: Rocket, fill: C.amber },
  { of: Book, fill: C.blue },
];

export const ideas: Idea[] = [
  {
    id: 'animated-splash-icon',
    name: 'Splash icon that moves',
    what: 'The icon on the very first picture is alive. It moves while the app is still starting.',
    use: 'A flour mill shop shows its windmill. The wings turn while the app starts.',
    android: { since: 'Android 12', effort: 'native', note: 'Older phones show a still icon.' },
    ios: false,
    gap: 'On iOS the first picture never moves. The closest is your own moving screen right after it.',
    how: 'Your agent makes the icon as an **animated vector** (a drawing in an XML file) and sets it as `windowSplashScreenAnimatedIcon` in the app theme.',
    trap: 'Google says: at most 1 second. The splash goes away when the app is ready, so the movement can be cut off. No video or GIF: only an animated vector.',
    docs: [
      { title: 'Android docs: splash screens', url: 'https://developer.android.com/develop/ui/views/launch/splash-screen' },
      { title: 'Apple design guide: launching', url: 'https://developer.apple.com/design/human-interface-guidelines/launching' },
      { title: 'Android reference: the SplashScreen library', url: 'https://developer.android.com/reference/androidx/core/splashscreen/SplashScreen' },
    ],
    lesson: 'possible/dynamic-splash',
    words: 'AnimatedVectorDrawable AVD launch screen core-splashscreen loading',
    apps: ['shopping', 'food', 'media'],
    variants: [
      { name: 'Icon on a plain colour', about: 'Your icon sits on one colour that fills the screen. The icon can be bigger here. The usual choice.' },
      { name: 'Icon in a coloured circle', about: 'A circle of another colour sits behind the icon. Pick it when the icon is hard to see on the background.' },
      { name: 'Brand picture at the bottom', about: 'A small picture with your name under the icon. Android’s design guide says not to use it.' },
    ],
    picture: {
      beats: 5,
      still: 2,
      alt: 'A tap on an app icon opens a splash screen where the wings of a windmill turn. Then the app opens.',
      draw: (beat) => {
        const turn = [0, 0, 100, 215, 330][beat];
        return (
          <>
            <Move x={beat > 0 && beat < 4 ? 0 : 76} ms={600}>
              <Phone os="android" view="whole" wall="dark" cx={64}>
                <HomeIcons y={30} rows={5} skip={[9]} />
                <AppIcon x={37} y={84} size={19} fill={C.blue} />
                <Move show={beat > 0} scale={beat > 0 ? 1 : 0.2} origin={[46, 93]}>
                  <rect width={120} height={250} fill={C.blue} />
                  <Mill x={60} y={112} r={27} turn={turn} />
                </Move>
                <Move show={beat === 4}>
                  <rect width={120} height={250} fill={C.paper} />
                  <Words x={12} y={42} size={15} bold>
                    Flour
                  </Words>
                  {[56, 116, 176].map((y) => (
                    <g key={y}>
                      <Block x={12} y={y} w={96} h={50} fill={C.fill} />
                      <Lines x={22} y={y + 16} w={[50, 34]} gap={11} h={6} />
                    </g>
                  ))}
                </Move>
                <Tap x={46} y={94} on={beat === 0} />
              </Phone>
            </Move>
            <Move show={beat > 0 && beat < 4} scale={beat > 0 && beat < 4 ? 1 : 0.6} origin={[196, 90]}>
              <path d="M86 66 L160 38 M86 98 L160 142" stroke={C.line} strokeWidth={1.5} strokeDasharray="3 4" />
              <circle cx={196} cy={90} r={62} fill={C.blue} />
              <Mill x={196} y={78} r={40} turn={turn} />
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'changing-splash',
    name: 'Splash that changes by day or person',
    what: 'The first picture is not always the same. It can fit the holiday, or the person who uses the phone.',
    use: 'A swimming pool app starts with snow in winter, and with a cake when it is your birthday.',
    android: { since: 'Android 12', effort: 'native', note: 'It picks from looks you shipped.' },
    ios: false,
    gap: 'iOS shows a fixed picture. It can only follow dark mode, or the kind of link that opened the app. For more, use your own screen right after it.',
    how: 'Put every look in the app as a **theme**. A few lines of Kotlin call `setSplashScreenTheme` with the one you want. Android remembers it for the next start.',
    trap: 'The choice counts for the **next** start, not for this one. And you can’t download a new look: every picture must already be in the app.',
    docs: [
      { title: 'Android reference: setSplashScreenTheme', url: 'https://developer.android.com/reference/android/window/SplashScreen' },
      { title: 'Apple docs: your launch screen', url: 'https://developer.apple.com/documentation/xcode/specifying-your-apps-launch-screen' },
      { title: 'Apple docs: a launch screen for each link type', url: 'https://developer.apple.com/documentation/bundleresources/information-property-list/uilaunchscreens' },
    ],
    lesson: 'possible/dynamic-splash',
    words: 'dynamic splash holiday christmas personal seasonal launch screen UILaunchScreens theme',
    hidden: true,
    apps: ['shopping', 'food'],
    picture: {
      beats: 3,
      still: 1,
      ms: 1500,
      alt: 'A calendar changes from a normal day to a holiday to a birthday. The splash screen changes its colour and picture each time.',
      draw: (beat) => (
        <>
          <Phone os="android" view="whole" cx={200} bare>
            {LOOKS.map(({ fill, of }, i) => (
              <Move key={i} show={beat === i}>
                <rect width={120} height={250} fill={fill} />
                <circle cx={60} cy={122} r={38} fill={C.on} opacity={0.2} />
                <Icon of={of} x={35} y={97} size={50} color={C.on} weight={1.8} />
              </Move>
            ))}
            {[18, 96, 40, 104, 22, 74].map((x, i) => (
              <Move key={i} show={beat === 1} y={beat === 1 ? 0 : -40} ms={900}>
                <circle cx={x} cy={[40, 58, 78, 176, 192, 214][i]} r={4} fill={C.on} />
              </Move>
            ))}
          </Phone>
          <Block x={42} y={38} w={76} h={74} r={10} fill={C.paper} line={C.line} />
          <path d="M42 58 V48 a10 10 0 0 1 10 -10 h56 a10 10 0 0 1 10 10 v10 Z" fill={C.rose} />
          {LOOKS.map(({ day, why }, i) => (
            <Move key={why} show={beat === i} y={beat === i ? 0 : beat > i ? -8 : 8}>
              <Words x={80} y={97} size={32} bold middle>
                {day}
              </Words>
              <Words x={80} y={134} size={11} bold middle>
                {why}
              </Words>
            </Move>
          ))}
        </>
      ),
    },
  },
  {
    id: 'splash-handover',
    name: 'Splash that turns into the first screen',
    what: 'No blink between the splash and your app. The logo glides to its place and the screen grows around it.',
    use: 'In a soup recipe app the bowl shrinks and becomes the small logo at the top of the list.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-bootsplash` keeps the splash up until you say so. Its `useHideAnimation` draws the same picture in React, so you can move it with normal animation code.',
    trap: 'If your first screen waits for the internet, people stare at a logo. Hide the splash early and show grey shapes. Test dark mode too: a white splash at night hurts. Apple’s guide wants a logo here only if your first screen has it too.',
    docs: [
      { title: 'react-native-bootsplash', url: 'https://github.com/zoontek/react-native-bootsplash' },
      { title: 'Apple design guide: launching', url: 'https://developer.apple.com/design/human-interface-guidelines/launching' },
      { title: 'Android docs: splash screens', url: 'https://developer.android.com/develop/ui/views/launch/splash-screen' },
    ],
    lesson: 'possible/dynamic-splash',
    words: 'bootsplash expo-splash-screen hide fade white flash transition setOnExitAnimationListener',
    apps: ['money', 'shopping', 'social'],
    variants: [
      { name: 'Fade away', about: 'The splash slowly turns see-through and the app is behind it. The easiest one, and it fits every app.' },
      { name: 'Slide away', about: 'The whole splash moves up and off the screen, like a curtain. Android’s own docs show this one.' },
      { name: 'Logo glides into place', about: 'The logo shrinks and moves to where it sits on the first screen. Pick it when your first screen shows the logo too.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A big soup bowl on a coloured splash shrinks and moves to the top corner, and a list of recipes appears under it.',
      draw: (beat) => (
        <Phone os="ios">
          {[0, 1].map((i) => (
            <Move key={i} show={beat >= 2} y={beat >= 3 ? 0 : beat === 2 ? 24 : 70} ms={600 + i * 150}>
              <Block x={10} y={42 + i * 36} w={100} h={31} fill={C.fill} />
              <Photo x={14} y={46 + i * 36} w={30} h={23} sky={i ? C.sky : C.amber} land={i ? C.green : C.rose} />
              <Lines x={51} y={50 + i * 36} w={[46, 30]} gap={8} h={4} />
            </Move>
          ))}
          <Move y={beat >= 3 ? -212 : beat === 2 ? -188 : 0} ms={750}>
            <rect width={120} height={250} fill={C.violet} />
          </Move>
          <Move show={beat >= 2} x={beat >= 2 ? 0 : 20}>
            <Words x={31} y={32} size={10} bold color={C.on}>
              Soups
            </Words>
          </Move>
          <Move x={beat === 0 ? 0 : beat === 1 ? -14 : -41} y={beat === 0 ? 0 : beat === 1 ? -14 : -34.5} scale={beat === 0 ? 1 : beat === 1 ? 0.75 : 0.34} origin={[60, 63]} ms={750}>
            <Icon of={Soup} x={42} y={45} size={36} color={C.on} weight={2} />
          </Move>
        </Phone>
      ),
    },
  },
  {
    id: 'change-app-icon',
    name: 'Let people pick the app icon',
    what: 'A setting inside your app that changes the icon on the home screen.',
    use: 'A bike club app has one icon for each team. Fans pick their own colour.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: 'iOS always shows a message about the change.' },
    how: '`react-native-app-icon-changer`, or `expo-alternate-app-icons` in an Expo project. You add every icon to the native folders first, and list it there.',
    trap: 'You can’t download a new icon: all of them ship with the app. On Android it is a trick: you switch between hidden doors to the same app, called **aliases**.',
    unsure: 'Google has no guide for this. We could not confirm how fast each home screen shows the new icon, or if the icon keeps its place.',
    docs: [
      { title: 'Apple docs: alternate app icons', url: 'https://developer.apple.com/documentation/xcode/configuring-your-app-to-use-alternate-app-icons' },
      { title: 'Android docs: activity-alias', url: 'https://developer.android.com/guide/topics/manifest/activity-alias-element' },
      { title: 'react-native-app-icon-changer', url: 'https://github.com/FerhatAdibelli0/react-native-app-icon-changer' },
      { title: 'expo-alternate-app-icons', url: 'https://github.com/pchalupa/expo-alternate-app-icons' },
    ],
    refs: [
      { title: 'Telegram: two new icons to pick from on iPhone', url: 'https://telegram.org/blog/animated-backgrounds' },
      { title: 'Telegram: icons for people who pay, and icons on Android', url: 'https://telegram.org/blog/700-million-and-premium' },
    ],
    seenIn: ['Telegram'],
    words: 'setAlternateIconName alternate dynamic icon activity-alias CFBundleAlternateIcons',
    apps: ['chat', 'social', 'money'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A finger picks a green icon in the settings of an app. The icon on the home screen turns green.',
      draw: (beat) => {
        const fills = [C.blue, C.green, C.rose];
        const picked = beat < 2 ? 0 : 1;
        return (
          <>
            <Phone os="ios" cx={98}>
              <AppBar title="Your icon" />
              {fills.map((fill, i) => (
                <AppIcon key={i} x={12 + i * 35} y={42} size={26} fill={fill} of={Bike} />
              ))}
              <Move x={picked * 35}>
                <rect x={8.5} y={38.5} width={33} height={33} rx={10} fill="none" stroke={C.ink} strokeWidth={2} />
                <circle cx={25} cy={82} r={5} fill={C.ink} />
                <Icon of={Check} x={22} y={79} size={6} color={C.paper} weight={3.5} />
              </Move>
              <Tap x={60} y={58} on={beat === 1} />
            </Phone>
            <Move scale={beat === 2 ? 1.12 : 1} origin={[238, 78]}>
              <AppIcon x={214} y={54} size={48} fill={C.blue} of={Bike} />
              <Move show={picked === 1}>
                <AppIcon x={214} y={54} size={48} fill={C.green} of={Bike} />
              </Move>
            </Move>
            <Words x={238} y={122} size={10} bold middle>
              Home
            </Words>
            <Words x={238} y={134} size={10} bold middle>
              screen
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'themed-icon',
    name: 'Icon that takes the colours of the phone',
    what: 'People can make all their icons dark, or give them one colour. Yours joins in and still looks good.',
    use: 'A fish guide app draws one clean fish shape. It looks right in every colour people choose.',
    android: { since: 'Android 13', effort: 'native', note: 'Newer Android 16 phones colour your icon even if you do nothing.' },
    ios: { since: 'iOS 18', effort: 'native', note: 'Dark and tinted. A clear style came later.' },
    how: 'Android: add a one-colour layer called `monochrome` to the icon file. iOS: make the versions in **Icon Composer**, a free Apple tool. No code, only pictures.',
    trap: 'If you don’t supply these versions, the phone may make them for you, and thin lines or photos can turn into a blob. Check your icon in each style.',
    makers: 'The home screen app decides the shape of the icon, and if coloured icons exist at all. They differ per phone maker.',
    docs: [
      { title: 'Android docs: adaptive icons', url: 'https://developer.android.com/develop/ui/views/launch/icon_design_adaptive' },
      { title: 'Apple docs: Icon Composer', url: 'https://developer.apple.com/documentation/xcode/creating-your-app-icon-using-icon-composer' },
      { title: 'Apple design guide: app icons', url: 'https://developer.apple.com/design/human-interface-guidelines/app-icons' },
      { title: 'Apple: what came with iOS 18', url: 'https://support.apple.com/en-us/121161' },
    ],
    words: 'monochrome tinted dark clear adaptive icon material you liquid glass',
    apps: ['tools', 'media', 'news'],
    variants: [
      { name: 'One colour', about: 'Every icon takes one colour that the person picks. Android calls it themed, iOS calls it tinted.' },
      { name: 'Dark', about: 'A dark version of your icon for people who like a dark home screen. Since iOS 18.', only: 'ios' },
      { name: 'Clear', about: 'The icon looks like see-through glass over the wallpaper. Since iOS 26.', only: 'ios' },
    ],
    picture: {
      beats: 2,
      still: 1,
      ms: 1700,
      alt: 'Home screen icons in many colours all change to one calm colour that fits the wallpaper.',
      draw: (beat) => (
        <Phone os="android" wall="dark">
          {THEMED.map(({ of, fill }, i) => {
            const x = 9 + (i % 4) * 27;
            const y = 21 + Math.floor(i / 4) * 27;
            const themed = beat >= 1;
            return (
              <g key={i}>
                <Block x={x} y={y} w={21} h={21} r={10.5} fill={themed ? C.sky : fill} />
                <Icon of={of} x={x + 5} y={y + 5} size={11} color={themed ? C.night : C.on} weight={2.4} />
              </g>
            );
          })}
          <Block x={9} y={77} w={102} h={21} r={8} fill={C.paper} />
          <Words x={16} y={90.5} size={8} bold>
            One colour
          </Words>
          <Block x={82} y={81} w={23} h={13} r={6.5} fill={beat >= 1 ? C.blue : C.line} />
          <Move x={beat >= 1 ? 10 : 0}>
            <circle cx={88.5} cy={87.5} r={4.8} fill={C.on} />
          </Move>
          <Tap x={93} y={88} on={beat === 0} />
        </Phone>
      ),
    },
  },
  {
    id: 'icon-badge',
    name: 'Number or dot on the app icon',
    what: 'A small mark on your icon says that something new is waiting inside.',
    use: 'A book club app shows “3” when three friends wrote about the chapter you finished.',
    android: { since: 'Android 8', effort: 'library', note: 'Often only a dot, and only while a notification is waiting.' },
    ios: { since: 'Any version', effort: 'library', note: 'You choose the number.' },
    how: 'A notification library, for example `react-native-notify-kit`. On iOS you set the number yourself. On Android the phone makes the mark from your notifications.',
    trap: 'On iOS people must allow it first. Never use it as an advert: a red number that means nothing makes people switch it off. Clear it when they have read things. On iOS, going back to 0 can also clear your old notifications.',
    makers: 'The home screen app decides if people see a number, only a dot, or nothing.',
    unsure: 'Apple’s page doesn’t say that 0 clears old notifications. The docs of `react-native-notify-kit` say it can happen. Test it on a real iPhone.',
    docs: [
      { title: 'Android docs: notification badges', url: 'https://developer.android.com/develop/ui/views/notifications/badges' },
      { title: 'Apple design guide: notifications and badges', url: 'https://developer.apple.com/design/human-interface-guidelines/notifications' },
      { title: 'Apple docs: setBadgeCount', url: 'https://developer.apple.com/documentation/usernotifications/unusernotificationcenter/setbadgecount(_:withcompletionhandler:)' },
      { title: 'react-native-notify-kit', url: 'https://github.com/marcocrupi/react-native-notify-kit' },
    ],
    words: 'badge count unread red dot notification dot setNumber',
    apps: ['chat', 'social', 'work'],
    variants: [
      { name: 'Number', about: 'A red number, like 3 new posts. iOS shows the number you set. On Android only some home screens show a number.' },
      { name: 'Dot', about: 'A small dot that only says “something new”. Android shows it while one of your notifications is waiting.', only: 'android' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'On an iPhone icon a red number counts up to three. On an Android icon a small dot appears.',
      draw: (beat) => (
        <>
          <Block x={24} y={26} w={106} h={106} r={26} fill={C.night} />
          <Block x={150} y={26} w={106} h={106} r={26} fill={C.night} />
          <AppIcon x={47} y={50} size={60} fill={C.violet} of={Book} />
          <AppIcon x={173} y={50} size={60} fill={C.violet} of={Book} />
          <Move show={beat > 0} scale={beat > 0 ? 1 : 0.2} origin={[106, 52]}>
            <circle cx={106} cy={52} r={14} fill={C.rose} />
            {[1, 2, 3].map((n) => (
              <Move key={n} show={beat === n} y={beat === n ? 0 : beat > n ? -8 : 8}>
                <Words x={106} y={58.5} size={18} color={C.on} bold middle>
                  {n}
                </Words>
              </Move>
            ))}
          </Move>
          <Move show={beat > 0} scale={beat > 0 ? 1 : 0.2} origin={[230, 53]}>
            <circle cx={230} cy={53} r={8} fill={C.amber} />
          </Move>
          <Words x={77} y={153} size={12} bold middle>
            iPhone
          </Words>
          <Words x={203} y={153} size={12} bold middle>
            Android
          </Words>
        </>
      ),
    },
  },
  {
    id: 'icon-shortcuts',
    name: 'Menu when you hold the app icon',
    what: 'Hold your finger on the icon and a small menu opens. One tap goes straight to the thing you need.',
    use: 'A train app has “My ticket” there. Useful when the inspector already stands next to you.',
    android: { since: 'Android 7.1', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`expo-quick-actions` sets the menu from JS. It also works in a plain React Native project after you add the `expo` package. A fixed menu needs only native files.',
    trap: 'Show at most four. Put the best one first. Most people never look here, so it must be a fast way to something, never the only way.',
    makers: 'How many fit differs per phone. Android can tell your app the limit.',
    unsure: 'The version table of `expo-quick-actions` ends at Expo 57, and the version it names for that (6.1.0) is not on npm. We could not confirm that it works with Expo 57 or newer.',
    docs: [
      { title: 'Android docs: app shortcuts', url: 'https://developer.android.com/develop/ui/views/launch/shortcuts' },
      { title: 'Apple docs: Home Screen quick actions', url: 'https://developer.apple.com/documentation/uikit/add-home-screen-quick-actions' },
      { title: 'expo-quick-actions', url: 'https://github.com/EvanBacon/expo-quick-actions' },
    ],
    words: 'quick actions app shortcuts long press ShortcutManager UIApplicationShortcutItem 3D touch dynamic',
    apps: ['money', 'chat', 'rides'],
    variants: [
      { name: 'Fixed menu', about: 'The same choices for everybody, written in native files, like “Scan a ticket”. They are there right after install.' },
      { name: 'Menu that changes', about: 'Your code sets the choices, like the last three chats. They show up only after the app has run once.' },
    ],
    picture: {
      beats: 5,
      still: 2,
      alt: 'A long press on a train app icon opens a menu with three choices. A tap on My ticket opens the ticket.',
      draw: (beat) => (
        <Phone os="android" wall="dark">
          <Move show={beat < 4}>
            <Move show={beat === 0}>
              <HomeIcons y={22} rows={3} skip={[0]} />
            </Move>
            <Move scale={beat >= 1 ? 1.15 : 1} origin={[19, 31]}>
              <AppIcon x={10} y={22} size={19} fill={C.green} of={TrainFront} />
            </Move>
            <Move show={beat >= 1} scale={beat >= 1 ? 1 : 0.3} origin={[14, 48]}>
              <Block x={10} y={48} w={88} h={51} r={9} fill={C.paper} />
              <Move show={beat === 3}>
                <Block x={10} y={48} w={88} h={18} r={8} fill={C.sky} />
              </Move>
              {(
                [
                  [Ticket, 'My ticket'],
                  [TrainFront, 'Next train'],
                  [Search, 'Find a stop'],
                ] as [Glyph, string][]
              ).map(([of, label], i) => (
                <g key={label}>
                  <Icon of={of} x={16} y={52.5 + i * 16} size={10} color={C.ink} />
                  <Words x={32} y={60.5 + i * 16} size={8.5} bold>
                    {label}
                  </Words>
                </g>
              ))}
            </Move>
          </Move>
          <Move show={beat === 4} scale={beat === 4 ? 1 : 0.4} origin={[50, 57]}>
            <rect width={120} height={250} fill={C.green} />
            <Words x={60} y={36} size={9} bold color={C.on} middle>
              My ticket
            </Words>
            <Block x={37} y={43} w={46} h={46} r={5} fill={C.on} />
            <Icon of={QrCode} x={41} y={47} size={38} color={C.night} />
          </Move>
          <Tap x={20} y={34} on={beat === 1} hold />
          <Tap x={88} y={59} on={beat === 3} />
        </Phone>
      ),
    },
  },
  {
    id: 'pinned-shortcut',
    name: 'One page of your app as its own icon',
    what: 'A button in your app puts a second icon on the home screen. That icon opens one exact page.',
    use: 'In a cookbook app you pin Grandma’s soup. It sits on the home screen like an app.',
    android: { since: 'Android 8', effort: 'native', note: 'Android asks the person first.' },
    ios: false,
    gap: 'iOS apps can’t add icons. People can make one themselves in the Shortcuts app, if your app offers an action there.',
    how: 'Around 20 lines of Kotlin with `ShortcutManagerCompat.requestPinShortcut`. The new icon opens a **deep link** (a link to one page), so your JS handles it like any link.',
    trap: 'Your app can’t remove the icon later, only switch it off. If the person says no, your app is not told. Ask only after a tap on a clear button.',
    makers: 'Not every home screen app supports it. Ask `isRequestPinShortcutSupported` first, and hide the button if it says no.',
    docs: [
      { title: 'Android docs: create pinned shortcuts', url: 'https://developer.android.com/develop/ui/views/launch/shortcuts/creating-shortcuts' },
      { title: 'Apple guide: a shortcut on the Home Screen', url: 'https://support.apple.com/guide/shortcuts/add-a-shortcut-to-the-home-screen-apd735880972/ios' },
    ],
    words: 'pin shortcut add to home screen requestPinShortcut ShortcutManager',
    hidden: true,
    apps: ['chat', 'rides', 'work'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A recipe page has a button Add to home. After a tap and a question, the home screen has a new icon called Soup.',
      draw: (beat) => (
        <>
          <Phone os="android" view="whole" cx={74}>
            <Photo x={0} y={22} w={120} h={88} r={0} sky={C.amber} land={C.rose} />
            <Words x={10} y={132} size={15} bold>
              Soup
            </Words>
            <Lines x={10} y={144} w={[96, 84, 60]} gap={11} h={5} />
            <Button x={10} y={196} w={100} h={28} label="Add to home" size={13} />
            <Tap x={98} y={218} on={beat === 1} />
          </Phone>
          <Phone os="android" view="whole" wall="dark" cx={206}>
            <HomeIcons y={34} rows={4} skip={[13, 14, 15]} />
            <Move show={beat === 3} scale={beat === 3 ? 1 : 0.3} origin={[60, 172]}>
              <AppIcon x={39} y={148} size={42} fill={C.amber} of={Soup} />
              <Words x={60} y={208} size={14} bold color={C.onNight} middle>
                Soup
              </Words>
            </Move>
            <Move show={beat === 2} y={beat === 2 ? 0 : beat === 3 ? 0 : 60}>
              <Block x={6} y={140} w={108} h={98} r={14} fill={C.paper} />
              <AppIcon x={47} y={150} size={26} fill={C.amber} of={Soup} />
              <Words x={60} y={194} size={13} bold middle>
                Add this?
              </Words>
              <Button x={34} y={204} w={52} h={24} label="Add" size={13} />
            </Move>
          </Phone>
          <Move show={beat >= 1} x={beat >= 1 ? 0 : -8}>
            <path d="M126 90 h26 m-8 -7 l8 7 l-8 7" fill="none" stroke={C.soft} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          </Move>
        </>
      ),
    },
  },
  {
    id: 'deep-link-back',
    name: 'Open deep inside, and still go back',
    what: 'A link opens one page deep in your app. Back goes to the list above it, not out of the app.',
    use: 'A friend sends you a hike. You look at it, go back, and see all the other hikes.',
    android: { since: 'Any version', effort: 'js' },
    ios: { since: 'Any version', effort: 'js' },
    how: 'With React Navigation, set `initialRouteName` in the `linking` config. It puts the list under the page. Test it with the app fully closed, because that is where it breaks.',
    trap: 'Without it, the page is alone: there is no back button on iOS, and back on Android leaves the app. The list also gets nothing from the link, so it must load by itself.',
    docs: [
      { title: 'React Navigation: an initial route for links', url: 'https://reactnavigation.org/docs/configuring-links/' },
      { title: 'Android docs: rules for Back and links', url: 'https://developer.android.com/guide/navigation/principles' },
    ],
    lesson: 'android/intents',
    words: 'deep link initialRouteName back stack cold start universal link app link synthetic',
    apps: ['shopping', 'social', 'news'],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A tap on a link opens a page about one lake. A tap on back shows the list of all hikes.',
      draw: (beat) => (
        <>
          <Phone os="ios" cx={98}>
            <Move show={beat >= 1}>
              <AppBar title="Hikes" />
              {['Old mill', 'Blue lake', 'Fox hill'].map((name, i) => (
                <g key={name}>
                  <Block x={10} y={36 + i * 25} w={100} h={21} fill={C.fill} />
                  <Words x={18} y={49.5 + i * 25} size={8.5} bold>
                    {name}
                  </Words>
                </g>
              ))}
            </Move>
            <Move x={beat === 0 ? 0 : beat >= 3 ? 122 : 0} show={beat > 0}>
              <rect width={120} height={250} fill={C.paper} />
              <Icon of={ChevronLeft} x={6} y={19} size={13} color={C.blue} weight={3} />
              <Words x={20} y={29} size={9} bold color={C.blue}>
                Hikes
              </Words>
              <Photo x={10} y={36} w={100} h={45} />
              <Words x={10} y={95} size={11} bold>
                Blue lake
              </Words>
            </Move>
            <Move show={beat === 0}>
              <rect y={15} width={120} height={250} fill={C.paper} />
              <Block x={10} y={30} w={92} h={44} r={11} fill={C.fill} />
              <Words x={18} y={45} size={8.5}>
                Look at this!
              </Words>
              <Words x={18} y={61} size={8.5} bold color={C.blue}>
                Open Blue lake
              </Words>
            </Move>
            <Tap x={91} y={62} on={beat === 0} />
            <Tap x={20} y={27} on={beat === 2} />
          </Phone>
          <Move show={beat >= 1}>
            <Block x={212} y={48} w={44} h={60} r={7} fill={C.fill} line={C.line} />
            <Lines x={219} y={58} w={[30, 30, 30]} gap={10} h={5} />
            <Move x={beat >= 3 ? 50 : 0} show={beat < 3}>
              <Block x={222} y={62} w={44} h={60} r={7} fill={C.paper} line={C.ink} />
              <Photo x={227} y={67} w={34} h={24} r={3} />
              <Lines x={227} y={98} w={[28, 20]} gap={8} h={4} />
            </Move>
            <Words x={238} y={142} size={10} bold middle>
              {beat < 3 ? 'List under it' : 'Back to it'}
            </Words>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'app-name-language',
    name: 'App name in the language of the phone',
    what: 'The name under your icon changes with the language of the phone.',
    use: 'A gardening app is called Garden, Jardín or Garten. Everybody can read the name.',
    android: { since: 'Any version', effort: 'native', note: 'Text files only, no code.' },
    ios: { since: 'Any version', effort: 'native', note: 'Text files only, no code.' },
    how: 'Android: one `strings.xml` per language with `app_name` in it. iOS: translate `CFBundleDisplayName`. Do the texts of the permission questions at the same time.',
    trap: 'You can’t change the name from JS or from a server: it needs a new version in the store. Long names are cut off, so keep every one short.',
    docs: [
      { title: 'Android docs: the app label', url: 'https://developer.android.com/guide/topics/manifest/application-element' },
      { title: 'Android docs: localize your app', url: 'https://developer.android.com/guide/topics/resources/localization' },
      { title: 'Apple docs: localize the property list', url: 'https://developer.apple.com/documentation/bundleresources/managing-your-app-s-information-property-list' },
    ],
    words: 'localize translate display name label InfoPlist.strings app_name i18n',
    apps: ['tools', 'travel', 'news'],
    picture: {
      beats: 3,
      still: 1,
      alt: 'Someone changes the language of the phone, and the name under the garden icon changes too.',
      draw: (beat) => (
        <>
          {NAMES.map(({ language }, i) => (
            <g key={language}>
              <Block x={22} y={40 + i * 36} w={94} h={28} r={9} fill={beat === i ? C.green : C.fill} line={beat === i ? undefined : C.line} />
              <Words x={34} y={58.5 + i * 36} size={12} bold color={beat === i ? C.on : C.ink}>
                {language}
              </Words>
            </g>
          ))}
          <Phone os="android" view="whole" wall="dark" cx={200}>
            <HomeIcons y={26} rows={1} />
            <HomeIcons y={200} rows={1} />
            <AppIcon x={29} y={66} size={62} fill={C.green} of={Sprout} />
            {NAMES.map(({ name }, i) => (
              <Move key={name} show={beat === i} y={beat === i ? 0 : 8}>
                <Words x={60} y={156} size={24} bold color={C.onNight} middle>
                  {name}
                </Words>
              </Move>
            ))}
          </Phone>
          <Move y={beat * 36}>
            <Tap x={104} y={56} />
          </Move>
        </>
      ),
    },
  },
  {
    id: 'new-phone-signed-in',
    name: 'Still signed in on a new phone',
    what: 'You get a new phone and your apps move over. This one opens and already knows you. No password and no code.',
    use: 'A parcel app: the first tap on the new phone shows the box that comes today, not a sign-in page.',
    android: { since: 'Android 9', effort: 'library', note: 'Called **Restore Credentials**. Google Play asks for it from April 2027.' },
    ios: { since: 'Any version', effort: 'library', note: 'Through iCloud Keychain, when the person has it on.' },
    how: 'Android: `createRestoreCredential` from `react-native-passkey` after sign-in, and `getRestoreCredential` on the first start. Your server checks the key, like with a passkey. iOS: save the sign-in with `cloudSync: true` in `react-native-keychain`.',
    trap: 'When someone signs out, delete the key too, or the app signs them in again. On iOS that deletes it on all their devices. On Google Play, apps with a sign-in must do this from April 2027. Games are left out for now.',
    unsure: 'Google says that more details and exceptions will follow. Some bank and health apps may not have to do it.',
    docs: [
      { title: 'Android docs: Restore Credentials', url: 'https://developer.android.com/identity/sign-in/restore-credentials' },
      { title: 'Google Play: the rule from April 2027', url: 'https://support.google.com/googleplay/android-developer/answer/17492799' },
      { title: 'react-native-passkey', url: 'https://github.com/f-23/react-native-passkey' },
      { title: 'Apple docs: keychain items that sync', url: 'https://developer.apple.com/documentation/security/ksecattrsynchronizable' },
      { title: 'react-native-keychain', url: 'https://github.com/oblador/react-native-keychain' },
    ],
    refs: [
      { title: 'Android blog: how Uber saves 4 million sign-ins a year', url: 'https://android-developers.googleblog.com/2025/11/how-uber-is-reducing-manual-logins-by-4.html' },
      { title: 'Android Authority: the worst part of a new phone, fixed', url: 'https://www.androidauthority.com/google-restore-credentials-success-story-3620253/' },
    ],
    seenIn: ['Uber'],
    words: 'Restore Credentials restore key zero-tap sign-in Credential Manager Block Store backup device transfer new device iCloud Keychain kSecAttrSynchronizable stay logged in',
    hidden: true,
    apps: ['rides'],
    variants: [
      { name: 'From the backup in the cloud', about: 'The key comes down with the backup. It needs Android’s backup turned on, and a PIN, pattern or password on the phone.', only: 'android' },
      { name: 'From phone to phone', about: 'The key moves over a cable or Wi-Fi while the new phone is set up. This works without the cloud.', only: 'android' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'An old phone shows a parcel app that says Hi Mia. A key glides over to a new phone. A finger taps the app there, and it also says Hi Mia.',
      draw: (beat) => {
        const inside = (
          <g>
            <Block x={0} y={0} w={120} h={250} r={0} fill={C.paper} />
            <Face x={60} y={62} r={22} fill={C.violet} />
            <Words x={60} y={112} size={18} bold middle>
              Hi, Mia
            </Words>
            <Block x={12} y={134} w={96} h={48} r={10} fill={C.fill} />
            <Icon of={Package} x={20} y={146} size={24} color={C.amber} />
            <Words x={52} y={156} size={12} bold>
              Today
            </Words>
            <Lines x={52} y={164} w={[44]} h={5} />
          </g>
        );
        const open = beat === 3;
        return (
          <>
            <Phone os="android" view="whole" cx={64} bare>
              {inside}
            </Phone>
            <Phone os="android" view="whole" cx={216} wall="dark" bare>
              <Words x={60} y={56} size={20} bold middle color={C.onNight}>
                Hello
              </Words>
              <Move show={beat >= 1} scale={beat >= 1 ? 1 : 0.5} origin={[60, 116]}>
                <AppIcon x={34} y={90} size={52} fill={C.amber} of={Package} />
              </Move>
              <Move show={open} scale={open ? 1 : 0.35} origin={[60, 116]}>
                {inside}
              </Move>
              <Tap x={72} y={128} on={beat === 2} />
            </Phone>
            <Words x={109} y={27} size={11} bold>
              Old
            </Words>
            <Words x={171} y={27} size={11} bold end>
              New
            </Words>
            <Move x={[0, 38, 38, 19][beat]} ms={800}>
              <circle cx={121} cy={88} r={13} fill={C.green} />
              <Move show={!open}>
                <Icon of={KeyRound} x={113} y={80} size={16} color={C.on} />
              </Move>
              <Move show={open}>
                <Icon of={Check} x={113} y={80} size={16} color={C.on} weight={3} />
              </Move>
            </Move>
            <Move show={open}>
              <Words x={140} y={117} size={9.5} middle color={C.soft}>
                no password
              </Words>
            </Move>
          </>
        );
      },
    },
  },
];
