import {
  Bike, BookOpen, Bus, Cake, Check, CloudRain, Dog, FileText, Fish, Flashlight, Folder, Globe, Mail, Mic, Milk, Moon, Music, Paperclip, Pause, Phone as Call, PhoneOff,
  Pizza, QrCode, Sailboat, ScanLine, Search, Share, ShoppingBasket, Sparkles, Sprout, Sun, Tent, Volume2, Waves, Wifi,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { AppBar, AppIcon, Bar, Block, Button, C, Face, HomeIcons, Icon, Lines, LockClock, Move, Phone, Photo, Tag, Tap, Words } from '../pic';
import type { Idea } from '../types';

/** The sheet that comes up from the bottom when you share something. Use inside `<Phone view="bottom">`. */
function Sheet({ show, y, children }: { show: boolean; y: number; children: ReactNode }) {
  return (
    <Move y={show ? 0 : 120}>
      <Block x={0} y={y} w={120} h={140} r={12} fill={C.fill} line={C.line} />
      <Block x={50} y={y + 4} w={20} h={2.5} r={1.2} fill={C.line} />
      {children}
    </Move>
  );
}

export const ideas: Idea[] = [
  {
    id: 'home-widget',
    name: 'Widget on the home screen',
    what: 'A small piece of your app that sits between the app icons. People read it without opening anything.',
    use: 'A beach app shows when the tide is low enough to walk to the island.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: 'The library makes the separate program for you. `voltra` and `expo-widgets` need iOS 16.4.' },
    how: '`voltra` draws widgets for both from JSX. `react-native-android-widget` is for Android only. In an Expo project, `expo-widgets` does both.',
    trap: 'It is a picture that gets swapped now and then, not a running screen. On iOS, a widget people look at a lot gets about 40 to 70 updates a day. Android’s own timer waits at least 30 minutes between two updates.',
    makers: 'The size of the grid is different from phone to phone, so a widget must look good a bit smaller and a bit bigger.',
    docs: [
      { title: 'Android docs: app widgets', url: 'https://developer.android.com/develop/ui/views/appwidgets/overview' },
      { title: 'Apple docs: WidgetKit', url: 'https://developer.apple.com/documentation/widgetkit' },
      { title: 'Apple docs: how often a widget updates', url: 'https://developer.apple.com/documentation/widgetkit/keeping-a-widget-up-to-date' },
      { title: 'Voltra', url: 'https://github.com/callstackincubator/voltra' },
    ],
    lesson: 'possible/widgets',
    words: 'WidgetKit AppWidgetProvider Glance RemoteViews timeline homescreen',
    picture: {
      beats: 4,
      still: 2,
      alt: 'App icons move down and a wide widget with the tide lands above them. Later its time changes by itself.',
      draw: (beat) => (
        <Phone os="ios" wall="dark">
          <Move y={beat > 0 ? 54 : 0}>
            <HomeIcons y={24} rows={3} />
          </Move>
          <Move show={beat > 0} scale={beat > 0 ? 1 : 0.5} origin={[60, 47]}>
            <Block x={10} y={22} w={100} h={48} r={10} fill={C.blue} />
            <Words x={18} y={36} size={7.5} color={C.on} bold>
              Low tide
            </Words>
            <Words x={18} y={56} size={17} color={C.on} bold>
              {beat < 3 ? '2:20' : '2:45'}
            </Words>
            <Icon of={Waves} x={74} y={beat < 3 ? 32 : 38} size={26} color={C.on} />
          </Move>
        </Phone>
      ),
    },
  },
  {
    id: 'widget-buttons',
    name: 'Widget with buttons that work',
    what: 'You tap a button inside the widget and it does its job right there. The app does not open.',
    use: 'A plant app lists who is thirsty. You tick a plant while the watering can is still in your hand.',
    android: { since: 'Any version', effort: 'library', note: 'Real checkboxes and switches came with Android 12.' },
    ios: { since: 'iOS 17', effort: 'library', note: 'Before iOS 17, a tap could only open the app.' },
    how: '`react-native-android-widget` calls your JS function when somebody taps. In an Expo project, `expo-widgets` has buttons for both platforms.',
    trap: 'Only taps work, and on Android also scrolling up and down. No typing, no dragging, no sideways swipe. On a locked iPhone the buttons do nothing until the person unlocks it.',
    docs: [
      { title: 'Apple docs: interactive widgets', url: 'https://developer.apple.com/documentation/widgetkit/adding-interactivity-to-widgets-and-live-activities' },
      { title: 'Android docs: kinds of widgets', url: 'https://developer.android.com/develop/ui/views/appwidgets/overview' },
      { title: 'react-native-android-widget: clicks', url: 'https://saleksovski.github.io/react-native-android-widget/docs/handling-clicks' },
      { title: 'Expo docs: widgets', url: 'https://docs.expo.dev/versions/latest/sdk/widgets/' },
    ],
    lesson: 'possible/widgets',
    words: 'interactive widget Button Toggle AppIntent clickAction PendingIntent checkbox',
    picture: {
      beats: 5,
      still: 2,
      alt: 'A finger ticks two plants in a list on the home screen, and the number of thirsty plants goes down.',
      draw: (beat) => {
        const done = beat >= 4 ? 2 : beat >= 2 ? 1 : 0;
        return (
          <Phone os="android" wall="dark">
            <Block x={8} y={20} w={104} h={72} r={12} fill={C.paper} />
            <Icon of={Sprout} x={15} y={25} size={11} color={C.green} />
            <Words x={30} y={34} size={8} bold>
              {done === 2 ? 'All happy' : `${2 - done} thirsty`}
            </Words>
            {['Fern', 'Basil'].map((name, i) => (
              <g key={name}>
                <Block x={14} y={42 + i * 23} w={92} h={19} r={7} fill={C.fill} />
                <Words x={20} y={54.5 + i * 23} size={8} color={done > i ? C.soft : C.ink}>
                  {name}
                </Words>
                <circle cx={95} cy={51.5 + i * 23} r={6} fill={done > i ? C.green : C.paper} stroke={done > i ? C.green : C.soft} strokeWidth={1.2} />
                <Move show={done > i} scale={done > i ? 1 : 0.3} origin={[95, 51.5 + i * 23]}>
                  <Icon of={Check} x={91} y={47.5 + i * 23} size={8} color={C.on} weight={3.5} />
                </Move>
              </g>
            ))}
            <HomeIcons y={98} rows={1} />
            <Tap x={95} y={beat < 3 ? 53 : 76} on={beat === 1 || beat === 3} />
          </Phone>
        );
      },
    },
  },
  {
    id: 'lock-screen-widget',
    name: 'Widget on the lock screen',
    what: 'A tiny widget under the clock. People see it each time they look at the phone, before they unlock it.',
    use: 'A bus app shows how many minutes are left, so you know if you must run.',
    android: { since: 'Android 16', effort: 'library', note: 'Only on some phones and tablets. It is your normal widget, on a page next to the lock screen.' },
    ios: { since: 'iOS 16', effort: 'library', note: 'On iPad from iPadOS 17.' },
    how: 'iOS: make a small widget of the **accessory** kind with `voltra`, or with `expo-widgets` in an Expo project. Android: any widget you have can go there.',
    trap: 'iOS removes most colours, so think in one colour. And anybody who picks up the phone can read it: no bank balance, no private messages.',
    makers: 'Each Android maker decides if its phones have this, and when it shows, for example only while charging.',
    unsure: 'Google planned this for the first update after Android 16. News sites say Pixel phones got it with the second one, in December 2025. We found no official list of phones that have it.',
    docs: [
      { title: 'Apple docs: accessory widgets', url: 'https://developer.apple.com/documentation/widgetkit/creating-accessory-widgets-and-watch-complications' },
      { title: 'Android blog: widgets on the lock screen', url: 'https://android-developers.googleblog.com/2025/03/widgets-on-lock-screen-faq.html' },
    ],
    lesson: 'possible/widgets',
    words: 'accessoryCircular accessoryRectangular keyguard not_keyguard lockscreen complication',
    picture: {
      beats: 4,
      still: 2,
      alt: 'A locked phone. Under the clock a small ring and a bus time appear, and the minutes count down.',
      draw: (beat) => (
        <Phone os="ios" wall="dark">
          <LockClock y={42} />
          <Move y={beat === 0 ? 16 : 0} show={beat > 0}>
            <Block x={16} y={58} w={28} h={28} r={14} fill={C.onNight} opacity={0.18} />
            <circle cx={30} cy={72} r={11} fill="none" stroke={C.onNight} strokeOpacity={0.3} strokeWidth={3} />
            <circle
              cx={30}
              cy={72}
              r={11}
              fill="none"
              stroke={C.onNight}
              strokeWidth={3}
              strokeLinecap="round"
              strokeDasharray={`${[52, 52, 35, 18][beat]} 70`}
              transform="rotate(-90 30 72)"
              style={{ transition: 'stroke-dasharray .6s ease' }}
            />
            <Icon of={Bus} x={24.5} y={66.5} size={11} color={C.onNight} />
            <Block x={50} y={58} w={56} h={28} r={7} fill={C.onNight} opacity={0.18} />
            <Words x={56} y={69} size={7} color={C.onNight}>
              Bus 12
            </Words>
            <Words x={56} y={81} size={10.5} color={C.onNight} bold>
              {`${[6, 6, 4, 2][beat]} min`}
            </Words>
          </Move>
        </Phone>
      ),
    },
  },
  {
    id: 'live-activity',
    name: 'Live card on the lock screen',
    what: 'One card that keeps itself up to date while something is going on. On an unlocked phone it shrinks to a pill at the top.',
    use: 'A pizza place shows the rider coming closer, from the oven to your door.',
    android: { since: 'Android 16', effort: 'library', note: 'Called **Live Updates**: a notification with a small chip next to the clock. It has its own card under “Notifications”.' },
    ios: { since: 'iOS 16.1', effort: 'library', note: 'Called a **Live Activity**. The pill needs an iPhone with a Dynamic Island. `voltra` and `expo-widgets` need iOS 16.4.' },
    how: '`voltra` does both from JSX: Live Activities on iOS and Live Updates on Android. In an Expo project, `expo-widgets` does the iOS part.',
    trap: 'Only for things with a clear start and end. iOS stops it after 8 hours. The card can’t use the internet itself: your app or a push must send each change.',
    makers: 'Phone makers may add their own rules for which Android notifications become a Live Update.',
    docs: [
      { title: 'Apple docs: Live Activities', url: 'https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities' },
      { title: 'Android docs: Live Updates', url: 'https://developer.android.com/develop/ui/views/notifications/live-update' },
      { title: 'Voltra', url: 'https://github.com/callstackincubator/voltra' },
    ],
    lesson: 'possible/live-activities',
    words: 'ActivityKit Dynamic Island ProgressStyle promoted ongoing notification status chip StandBy',
    picture: {
      beats: 5,
      still: 2,
      alt: 'A card on the lock screen shows a rider moving towards a house. Then the phone is unlocked and the minutes stay visible in a black pill at the top.',
      draw: (beat) => {
        const open = beat >= 3;
        const minutes = ['12', '12', '8', '8', '3'][beat];
        const way = [0.15, 0.15, 0.5, 0.5, 0.85][beat];
        return (
          <Phone os="ios" wall="dark">
            <Move show={!open}>
              <LockClock y={40} />
            </Move>
            <Move show={beat === 1 || beat === 2} y={beat === 0 ? 40 : open ? -50 : 0} scale={open ? 0.5 : 1} origin={[60, 76]}>
              <Block x={6} y={54} w={108} h={46} r={11} fill={C.paper} />
              <Words x={14} y={67} size={8} bold>
                On the way
              </Words>
              <Words x={106} y={68} size={10} bold end color={C.rose}>
                {`${minutes} min`}
              </Words>
              <Bar x={14} y={84} w={78} h={4} value={way} fill={C.rose} />
              <Move x={78 * way}>
                <circle cx={14} cy={86} r={7} fill={C.rose} />
                <Icon of={Bike} x={9.5} y={81.5} size={9} color={C.on} />
              </Move>
              <Icon of={Pizza} x={96} y={80} size={12} color={C.soft} />
            </Move>
            <Move show={open}>
              <HomeIcons y={28} rows={3} />
            </Move>
            <Move show={open} scale={open ? 1 : 0.6} origin={[60, 9]}>
              <Block x={30} y={2.5} w={62} h={13} r={6.5} fill="#000" />
              <Icon of={Bike} x={35} y={4.5} size={9} color={C.rose} />
              <Words x={87} y={11.6} size={7} bold end color={C.rose}>
                {`${minutes}m`}
              </Words>
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'quick-settings-tile',
    name: 'Your own switch in Quick Settings',
    what: 'The panel you pull down from the top, with Wi-Fi and the torch. Your app can add its own tile there.',
    use: 'A sleep app starts the sound of rain with one tap, in the dark, with one eye open.',
    android: { since: 'Any version', effort: 'native', note: 'From Android 13 your app can ask “Add this tile?” with a system pop-up.' },
    ios: false,
    gap: 'iOS has the same idea in Control Center, from iOS 18. It has its own card on this map.',
    how: 'A small Kotlin class, a `TileService`, plus a few lines in `AndroidManifest.xml`. The library `react-native-quick-settings-tile` (0.1, needs Expo modules) is new, and its tile can only open a link into your app.',
    trap: 'Nobody sees the tile until they add it. Google says: two tiles per app at most, and never a tile that only opens the app. If they say no too often, Android stops asking.',
    docs: [
      { title: 'Android docs: Quick Settings tiles', url: 'https://developer.android.com/develop/ui/views/quicksettings-tiles' },
      { title: 'Android reference: TileService', url: 'https://developer.android.com/reference/android/service/quicksettings/TileService' },
    ],
    words: 'TileService requestAddTileService notification shade toggle',
    hidden: true,
    picture: {
      beats: 4,
      still: 3,
      alt: 'A panel slides down over the home screen. A finger taps the tile called Rain and it lights up.',
      draw: (beat) => (
        <Phone os="android" wall="dark">
          <HomeIcons y={28} rows={3} />
          <Move y={beat === 0 ? -110 : 0}>
            <Block x={2} y={17} w={116} h={77} r={13} fill={C.fill} />
            {[
              { of: Wifi, name: 'Wi-Fi', on: true },
              { of: Flashlight, name: 'Torch', on: false },
              { of: Moon, name: 'Quiet', on: false },
              { of: CloudRain, name: 'Rain', on: beat === 3 },
            ].map((tile, i) => (
              <g key={tile.name}>
                <Block x={7 + (i % 2) * 54} y={22 + Math.floor(i / 2) * 34} w={52} h={29} r={11} fill={tile.on ? (i === 3 ? C.violet : C.blue) : C.paper} line={tile.on ? undefined : C.line} />
                <Icon of={tile.of} x={12 + (i % 2) * 54} y={30.5 + Math.floor(i / 2) * 34} size={12} color={tile.on ? C.on : C.ink} />
                <Words x={28 + (i % 2) * 54} y={39.5 + Math.floor(i / 2) * 34} size={8} bold color={tile.on ? C.on : C.ink}>
                  {tile.name}
                </Words>
              </g>
            ))}
          </Move>
          <Tap x={96} y={74} on={beat === 2} />
        </Phone>
      ),
    },
  },
  {
    id: 'control-center-button',
    name: 'Your own button in Control Center',
    what: 'A button or switch from your app, next to the torch and flight mode. It can also sit on the lock screen or on the Action button.',
    use: 'An aquarium app feeds the fish from the sofa, without opening anything.',
    android: false,
    gap: 'Android has the same idea in Quick Settings. It has its own card on this map.',
    ios: { since: 'iOS 18', effort: 'target', note: 'It lives in the same small program as your widgets.' },
    how: 'A `ControlWidget` in Swift plus an **app intent** that does the work. In an Expo project, `@bacons/apple-targets` makes the place for that code. `react-native-quick-settings-tile` (0.1) makes a button that only opens a link into your app.',
    trap: 'People must add it themselves. It shows one simple icon and a few words, not a free drawing. It can be used on a locked phone, so ask for Face ID before anything risky.',
    docs: [
      { title: 'Apple docs: creating controls', url: 'https://developer.apple.com/documentation/widgetkit/creating-controls-to-perform-actions-across-the-system' },
      { title: 'Apple docs: ControlWidget', url: 'https://developer.apple.com/documentation/swiftui/controlwidget' },
      { title: 'expo-apple-targets', url: 'https://github.com/EvanBacon/expo-apple-targets' },
    ],
    words: 'ControlWidget Control Centre Action button ControlWidgetToggle WidgetKit AppIntent',
    picture: {
      beats: 4,
      still: 3,
      alt: 'Round buttons cover the phone. A finger taps the one with a fish, and food falls into a fish tank next to the phone.',
      draw: (beat) => {
        const fed = beat === 3;
        return (
          <>
            <Phone os="ios" wall="dark" cx={182}>
              <Move show={beat === 0}>
                <HomeIcons y={24} rows={3} />
              </Move>
              <Move show={beat > 0} y={beat > 0 ? 0 : -20}>
                {[Wifi, Sun, Moon, Flashlight, Fish, Volume2].map((of, i) => {
                  const x = 24 + (i % 3) * 36;
                  const y = 42 + Math.floor(i / 3) * 38;
                  const lit = i === 0 || (i === 4 && fed);
                  return (
                    <g key={i}>
                      <circle cx={x} cy={y} r={15} fill={lit ? (i === 4 ? C.amber : C.blue) : C.onNight} fillOpacity={lit ? 1 : 0.2} />
                      <Icon of={of} x={x - 8} y={y - 8} size={16} color={lit ? C.on : C.onNight} />
                    </g>
                  );
                })}
              </Move>
              <Tap x={60} y={83} on={beat === 2} />
            </Phone>
            <Block x={12} y={74} w={62} h={52} r={8} fill={C.paper} line={C.soft} strokeWidth={2} />
            <Block x={14} y={86} w={58} h={38} r={6} fill={C.sky} opacity={0.45} />
            <Move x={fed ? 6 : 0} y={fed ? -8 : 0}>
              <Icon of={Fish} x={26} y={98} size={22} color={C.amber} />
            </Move>
            {[26, 40, 52, 62].map((x, i) => (
              <Move key={x} show={fed} y={fed ? 26 + (i % 2) * 5 : 0} ms={900}>
                <circle cx={x} cy={62} r={2.2} fill={C.rose} />
              </Move>
            ))}
            <Move show={fed}>
              <Words x={43} y={146} size={10} bold middle>
                Fed!
              </Words>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'share-target',
    name: 'Your app in the share menu',
    what: 'Somebody presses Share in another app, and your icon is one of the choices. You get the photo, link or file.',
    use: 'A recipe box: see a cake on any website, press Share, and it is saved with the shopping list.',
    android: { since: 'Any version', effort: 'library', note: 'Sharing opens your real app.' },
    ios: { since: 'Any version', effort: 'library', note: 'Runs as a separate small program, a **share extension**.' },
    how: 'All need Expo modules: `expo-share-intent` or `expo-sharing` (this part is still an experiment) for both platforms, `expo-share-extension` for your own iOS screen. `react-native-share-menu` had its last release in 2022.',
    trap: 'On iOS some libraries jump straight into your app. Apple does not officially support that, says the Expo page, and it may stop working. Ask only for the kinds of files you can really use.',
    docs: [
      { title: 'Android docs: receive shared data', url: 'https://developer.android.com/training/sharing/receive' },
      { title: 'Apple guide: share extensions', url: 'https://developer.apple.com/library/archive/documentation/General/Conceptual/ExtensibilityPG/Share.html' },
      { title: 'Expo docs: sharing', url: 'https://docs.expo.dev/versions/latest/sdk/sharing/' },
      { title: 'expo-share-intent', url: 'https://github.com/achorein/expo-share-intent' },
    ],
    lesson: 'possible/extensions',
    words: 'share sheet share extension ACTION_SEND intent filter receive NSExtensionActivationRule',
    picture: {
      beats: 5,
      still: 2,
      alt: 'In a web page a finger presses Share. A sheet with app icons comes up, the finger picks the recipe app, and the page is saved.',
      draw: (beat) => (
        <Phone os="ios" view="bottom">
          <Block x={10} y={146} w={100} h={48} fill={C.amber} />
          <Icon of={Cake} x={42} y={150} size={36} color={C.on} weight={1.8} />
          <Lines x={10} y={202} w={[92, 70]} />
          <Block x={0} y={224} w={120} h={26} r={0} fill={C.fill} />
          <Icon of={Share} x={53} y={229} size={14} color={C.blue} />
          <Tap x={60} y={236} on={beat === 1} />
          <Sheet show={beat === 2 || beat === 3} y={164}>
            <Lines x={12} y={175} w={[50]} />
            {[C.green, C.blue, C.rose, C.violet].map((fill, i) => (
              <AppIcon key={i} x={10 + i * 27} y={190} size={20} fill={fill} of={i === 2 ? BookOpen : undefined} />
            ))}
            <Words x={74} y={221} size={7} middle bold>
              Recipes
            </Words>
            <Lines x={11} y={217} w={[18]} />
            <Lines x={38} y={217} w={[18]} />
            <Lines x={92} y={217} w={[18]} />
          </Sheet>
          <Tap x={74} y={203} on={beat === 3} />
          <Move show={beat === 4} y={beat === 4 ? 0 : 30}>
            <Block x={14} y={186} w={92} h={30} r={10} fill={C.rose} />
            <Icon of={Check} x={21} y={194} size={14} color={C.on} weight={3} />
            <Words x={41} y={204.5} size={8.5} bold color={C.on}>
              Cake saved
            </Words>
          </Move>
        </Phone>
      ),
    },
  },
  {
    id: 'share-people',
    name: 'People at the top of the share menu',
    what: 'Not only your app, but the exact person or group in it. One tap and the photo is in the right chat.',
    use: 'A family photo album: “Grandma” stands first in the row, with her face.',
    android: { since: 'Any version', effort: 'native', note: 'Called **Direct Share**. Works best from Android 10.' },
    ios: { since: 'Any version', effort: 'target', note: 'Made for messaging apps. You need a share extension first.' },
    how: 'Android: tell the system about your chats with `ShortcutManagerCompat`. iOS: hand over an `INSendMessageIntent` each time somebody sends or gets a message.',
    trap: 'You suggest, the phone decides. It picks who is shown and in which order. Old chats count as stale on Android after 30 quiet days.',
    docs: [
      { title: 'Android docs: Direct Share targets', url: 'https://developer.android.com/training/sharing/direct-share-targets' },
      { title: 'Apple docs: suggestions in the share sheet', url: 'https://developer.apple.com/documentation/foundation/supporting-suggestions-in-your-app-s-share-extension' },
    ],
    lesson: 'possible/extensions',
    words: 'direct share sharing shortcuts INSendMessageIntent INInteraction donate conversation suggestions',
    hidden: true,
    picture: {
      beats: 4,
      still: 1,
      alt: 'The share menu shows a row of faces with names. A finger taps Grandma, and the photo lands in her chat.',
      draw: (beat) => (
        <>
          <Phone os="android" view="bottom" cx={98}>
            <Sheet show={beat < 3} y={148}>
              {[0, 1, 2].map((i) => (
                <circle key={i} cx={24 + i * 36} cy={174} r={13} fill={C.line} opacity={0.6} />
              ))}
              <Move show={beat > 0} y={beat > 0 ? 0 : 14}>
                {[
                  { name: 'Grandma', fill: C.violet },
                  { name: 'Ben', fill: C.green },
                  { name: 'Cousins', fill: C.amber },
                ].map(({ name, fill }, i) => (
                  <g key={name}>
                    <Face x={24 + i * 36} y={174} r={13} fill={fill} />
                    <AppIcon x={29 + i * 36} y={179} size={10} fill={C.rose} />
                    <Words x={24 + i * 36} y={199} size={7} middle bold={i === 0}>
                      {name}
                    </Words>
                  </g>
                ))}
              </Move>
              <Block x={10} y={207} w={100} h={0.8} r={0} fill={C.line} />
              {[C.blue, C.green, C.sky, C.rose].map((fill, i) => (
                <AppIcon key={i} x={12 + i * 26.5} y={216} size={17} fill={fill} />
              ))}
            </Sheet>
            <Tap x={24} y={176} on={beat === 2} />
            <Move show={beat === 3}>
              <Face x={18} y={156} r={9} />
              <Words x={32} y={159} size={9} bold>
                Grandma
              </Words>
            </Move>
            <Move show={beat === 3} y={beat === 3 ? 0 : 40} scale={beat === 3 ? 1 : 0.6} origin={[78, 200]}>
              <Photo x={42} y={172} w={68} h={48} r={9} />
            </Move>
          </Phone>
          <Move show={beat < 3}>
            <Photo x={206} y={60} w={62} h={46} r={6} />
          </Move>
          <Tag x={206} y={126} sub={beat === 3 ? 'in one tap' : 'to share'}>
            {beat === 3 ? 'Sent' : 'A photo'}
          </Tag>
        </>
      ),
    },
  },
  {
    id: 'selected-text-menu',
    name: 'Your button when text is selected',
    what: 'Hold a word in any app and the little menu comes up: Copy, Share... and your own action.',
    use: 'A word diary explains a hard word on top of the book you are reading, and keeps it for later.',
    android: { since: 'Any version', effort: 'native' },
    ios: false,
    gap: 'On iOS you can change this menu only inside your own app. The closest is an **action extension**: a row in the share menu that gets the text.',
    how: 'Android: a small Kotlin screen that listens to `PROCESS_TEXT` in `AndroidManifest.xml`. Its label is the name in the menu, and it can hand new text back. `@vali98/react-native-process-text` only opens your app with the text (last release: October 2025).',
    trap: 'Often the text is read-only: you can show an answer, but not change the text. And your button shows up in every app, so give it a short, clear name.',
    docs: [
      { title: 'Android reference: ACTION_PROCESS_TEXT', url: 'https://developer.android.com/reference/android/content/Intent#ACTION_PROCESS_TEXT' },
      { title: 'Apple guide: action extensions', url: 'https://developer.apple.com/library/archive/documentation/General/Conceptual/ExtensibilityPG/Action.html' },
    ],
    words: 'ACTION_PROCESS_TEXT text selection toolbar context menu translate dictionary action extension',
    hidden: true,
    picture: {
      beats: 4,
      still: 1,
      alt: 'A word in a book is selected. In the small menu above it a finger taps Explain, and a card with the meaning appears.',
      draw: (beat) => (
        <Phone os="android">
          <Lines x={12} y={26} w={[94, 88]} gap={9} />
          <Block x={34} y={56} w={49} h={13} r={2} fill={C.amber} opacity={beat > 0 ? 0.45 : 0} />
          <Lines x={12} y={61} w={[18]} />
          <Words x={36} y={66} size={9.5}>
            petrichor
          </Words>
          <Lines x={88} y={61} w={[18]} />
          <Lines x={12} y={78} w={[92, 80, 90]} gap={9} />
          <Tap x={58} y={63} on={beat === 0} hold />
          <Move show={beat === 1 || beat === 2} y={beat === 0 ? 8 : 0}>
            <Block x={10} y={31} w={100} h={19} r={9.5} fill={C.ink} />
            <Words x={18} y={43.5} size={7.5} color={C.paper}>
              Copy
            </Words>
            <Words x={42} y={43.5} size={7.5} color={C.paper}>
              Share
            </Words>
            <Block x={67} y={33.5} w={40} h={14} r={7} fill={C.violet} />
            <Words x={87} y={43.2} size={7.5} color={C.on} bold middle>
              Explain
            </Words>
          </Move>
          <Tap x={87} y={42} on={beat === 2} />
          <Move show={beat === 3} y={beat === 3 ? 0 : 20}>
            <Block x={10} y={75} w={100} h={30} r={9} fill={C.violet} />
            <Words x={60} y={93} size={8.5} color={C.on} bold middle>
              the smell of rain
            </Words>
          </Move>
        </Phone>
      ),
    },
  },
  {
    id: 'siri-shortcuts',
    name: 'Say it to Siri, or build a shortcut',
    what: 'You tell iOS what your app can do. People can then say it, or use it as a step in the Shortcuts app.',
    use: 'A dog walking app: “Start a walk”, with the leash in one hand and a ball in the other.',
    android: false,
    gap: 'Google’s version, App Actions, is closed for new apps. Its follow-up is the card “The phone’s AI uses your app”.',
    ios: { since: 'iOS 16', effort: 'native', note: 'Works right after the install. Nobody has to set it up.' },
    how: 'Each action is a small piece of Swift, an **app intent**. `expo-app-intents` passes it on to your JS, but it is an early (alpha) version for Expo projects.',
    trap: 'The sentences are fixed when you build the app: you can’t add new ones from JS. Your JS may not be running when Siri asks, so the Swift part has to give the answer.',
    docs: [
      { title: 'Apple docs: App Intents', url: 'https://developer.apple.com/documentation/appintents' },
      { title: 'Apple docs: App Shortcuts', url: 'https://developer.apple.com/documentation/appintents/app-shortcuts' },
      { title: 'Expo docs: app intents', url: 'https://docs.expo.dev/versions/latest/sdk/app-intents/' },
      { title: 'Android docs: App Actions are deprecated', url: 'https://developer.android.com/develop/devices/assistant/overview' },
    ],
    lesson: 'possible/app-intents',
    words: 'AppIntent AppShortcutsProvider SiriKit voice assistant Shortcuts automation App Actions',
    picture: {
      beats: 4,
      still: 2,
      alt: 'Somebody says: start a walk. The phone listens, and a card shows that the walk has started.',
      draw: (beat) => (
        <>
          <Move show={beat > 0} scale={beat > 0 ? 1 : 0.7} origin={[60, 90]}>
            <Block x={8} y={56} w={78} h={42} r={13} fill={C.blue} />
            <path d="M76 88 L94 100 L70 97 Z" fill={C.blue} />
            <Words x={47} y={74} size={11} bold color={C.on} middle>
              “Start a
            </Words>
            <Words x={47} y={88} size={11} bold color={C.on} middle>
              walk”
            </Words>
          </Move>
          <Phone os="ios" view="bottom" wall="dark" cx={184}>
            <HomeIcons y={148} rows={2} />
            <Move show={beat > 0} scale={beat === 1 ? 1.15 : 1} origin={[60, 230]}>
              <circle cx={60} cy={230} r={15} fill={C.violet} opacity={0.4} />
              <circle cx={60} cy={230} r={11} fill={C.violet} />
              <Icon of={Mic} x={54} y={224} size={12} color={C.on} />
            </Move>
            <Move show={beat >= 2} y={beat >= 2 ? 0 : 30}>
              <Block x={8} y={171} w={104} h={39} r={11} fill={C.paper} />
              <AppIcon x={14} y={178.5} size={24} fill={C.green} of={Dog} />
              <Words x={45} y={188} size={8.5} bold>
                Walk started
              </Words>
              <Words x={45} y={202} size={10} color={C.green} bold>
                {beat === 3 ? '0:02' : '0:01'}
              </Words>
            </Move>
          </Phone>
        </>
      ),
    },
  },
  {
    id: 'assistant-uses-app',
    name: 'The phone’s AI uses your app',
    what: 'People ask the phone’s AI in their own words. It finds the right action in your app and runs it.',
    use: 'A shopping list: “Put everything for pancakes on my list”, and the list is filled.',
    android: { since: 'Android 16', effort: 'native', note: 'Called **AppFunctions**. Still an experiment.' },
    ios: { since: 'iOS 18', effort: 'native', note: 'App intents with a **schema**: a kind of action that Apple already knows, like “create a note”.' },
    how: 'Android: Kotlin functions with a good description. In an Expo SDK 58 project, `expo-app-functions` (0.1, very new) writes that Kotlin from your TypeScript. iOS: Swift app intents. `expo-app-intents` (alpha) passes them on to your JS.',
    trap: 'Too early to build a business on. Gemini only uses your functions after Google lets your app into a preview. In a store app, Siri’s AI only knows actions that fit an Apple schema. And the AI can get it wrong: ask before you delete or pay.',
    unsure: 'Apple’s page does not say on which iPhones, in which languages and from which iOS version Siri really uses each schema.',
    docs: [
      { title: 'Android docs: AppFunctions', url: 'https://developer.android.com/ai/appfunctions' },
      { title: 'Apple docs: Apple Intelligence and Siri AI', url: 'https://developer.apple.com/documentation/appintents/apple-intelligence-and-siri-ai' },
      { title: 'Apple docs: app schema domains', url: 'https://developer.apple.com/documentation/appintents/app-schema-domains' },
      { title: 'Apple docs: Siri AI preview', url: 'https://developer.apple.com/documentation/appintents/siri-ai-developer-preview' },
      { title: 'expo-app-functions', url: 'https://github.com/uday8373/expo-app-functions' },
    ],
    lesson: 'possible/app-intents',
    words: 'AppFunctions MCP Gemini Apple Intelligence agent schema AppEntity tool',
    hidden: true,
    picture: {
      beats: 4,
      still: 3,
      alt: 'Somebody asks the assistant for pancake things. Milk, eggs and flour appear one by one on the list of the app next to the phone.',
      draw: (beat) => (
        <>
          <Phone os="android" cx={98}>
            <Block x={28} y={22} w={84} h={27} r={10} fill={C.blue} />
            <Words x={35} y={33} size={7.5} color={C.on}>
              Put pancake things
            </Words>
            <Words x={35} y={43} size={7.5} color={C.on}>
              on my list
            </Words>
            <Move show={beat > 0} scale={beat === 1 ? 1.25 : 1} origin={[16, 64]}>
              <Icon of={Sparkles} x={9} y={57} size={14} color={C.violet} />
            </Move>
            <Move show={beat === 1}>
              <Lines x={30} y={62} w={[34]} />
            </Move>
            <Move show={beat > 1} y={beat > 1 ? 0 : 12}>
              <Block x={28} y={56} w={84} h={32} r={10} fill={C.fill} />
              <AppIcon x={33} y={62} size={20} fill={C.green} of={ShoppingBasket} />
              <Words x={58} y={75} size={8} bold>
                {beat === 3 ? '3 added' : 'Adding...'}
              </Words>
            </Move>
          </Phone>
          <Block x={204} y={36} w={68} h={104} r={9} fill={C.paper} line={C.line} />
          <Block x={204} y={36} w={68} h={20} r={9} fill={C.green} />
          <Words x={212} y={50} size={10} bold color={C.on}>
            List
          </Words>
          {['Milk', 'Eggs', 'Flour'].map((item, i) => {
            const there = beat === 3 || (beat === 2 && i === 0);
            return (
              <Move key={item} show={there} x={there ? 0 : -24}>
                <circle cx={216} cy={73 + i * 24} r={4} fill="none" stroke={C.soft} strokeWidth={1.4} />
                <Words x={226} y={76.5 + i * 24} size={10}>
                  {item}
                </Words>
              </Move>
            );
          })}
        </>
      ),
    },
  },
  {
    id: 'phone-search',
    name: 'Found by the phone’s own search',
    what: 'Things from inside your app show up when somebody searches the phone. One tap opens that exact thing.',
    use: 'A sheet music app: type “moon” on the home screen, and the right page is open before the singer starts.',
    android: { since: 'Android 12', effort: 'native', note: 'The system **can** show your things. It does not have to.' },
    ios: { since: 'Any version', effort: 'library', note: 'The search is called **Spotlight**.' },
    how: 'iOS: `expo-spotlight` adds and removes things from JS. It is a small, young library that needs Expo modules. Android: `AppSearch` with its `PlatformStorage`, in Kotlin.',
    trap: 'You keep the list clean yourself. Delete a song in the app and forget to delete it here, and people tap on something that is gone. Leave out private things.',
    unsure: 'Android’s docs say things can be shown on “system UI surfaces”, but not on which phones or in which search box. Test before you promise it.',
    docs: [
      { title: 'Apple docs: Core Spotlight', url: 'https://developer.apple.com/documentation/corespotlight' },
      { title: 'Android docs: AppSearch', url: 'https://developer.android.com/develop/ui/views/search/appsearch' },
      { title: 'expo-spotlight', url: 'https://www.npmjs.com/package/expo-spotlight' },
    ],
    lesson: 'possible/app-intents',
    words: 'Spotlight CoreSpotlight CSSearchableItem AppSearch IndexedEntity index',
    picture: {
      beats: 5,
      still: 2,
      alt: 'Somebody types moon in the search of the phone. A song from an app appears. A tap opens the page with its notes.',
      draw: (beat) => (
        <Phone os="ios">
          <Move show={beat < 4}>
            <Block x={8} y={21} w={104} h={18} r={9} fill={C.fill} line={C.line} />
            <Icon of={Search} x={13} y={25} size={10} color={C.soft} />
            <Words x={28} y={33} size={8.5}>
              {beat === 0 ? '' : 'moon'}
            </Words>
            <Move show={beat >= 2} y={beat >= 2 ? 0 : 14}>
              <Block x={8} y={45} w={104} h={34} r={9} fill={C.fill} />
              <AppIcon x={14} y={51} size={22} fill={C.rose} of={Music} />
              <Words x={42} y={61} size={8} bold>
                Moon Over Hill
              </Words>
              <Words x={42} y={71.5} size={6.5} color={C.soft}>
                Sheet music, page 4
              </Words>
            </Move>
            <Move show={beat >= 2}>
              <Lines x={12} y={89} w={[70, 86]} gap={10} />
            </Move>
          </Move>
          <Tap x={60} y={64} on={beat === 3} />
          <Move show={beat === 4} scale={beat === 4 ? 1 : 0.8} origin={[60, 62]}>
            <AppBar title="Moon Over Hill" />
            {[0, 1].map((row) => (
              <g key={row}>
                {[0, 1, 2, 3, 4].map((line) => (
                  <Block key={line} x={10} y={43 + row * 34 + line * 4.5} w={100} h={0.7} r={0} fill={C.soft} />
                ))}
                {[0, 1, 2, 3, 4].map((note) => (
                  <g key={note}>
                    <ellipse cx={22 + note * 19} cy={52 + row * 34 + ((note * 3 + row * 2) % 4) * 2.4} rx={3.6} ry={2.7} fill={C.rose} />
                    <rect x={24.6 + note * 19} y={39 + row * 34 + ((note * 3 + row * 2) % 4) * 2.4} width={1.1} height={13} fill={C.rose} />
                  </g>
                ))}
              </g>
            ))}
          </Move>
        </Phone>
      ),
    },
  },
  {
    id: 'web-link-opens-app',
    name: 'A web link that opens your app',
    what: 'A normal https link. With your app installed, it opens the right screen there. Without it, the website opens.',
    use: 'A friend sends you a link to a camping spot, and the app opens on that spot, with the free nights.',
    android: { since: 'Any version', effort: 'native', note: 'Called **App Links**. Needs a phone with Google services.' },
    ios: { since: 'Any version', effort: 'native', note: 'Called **universal links**.' },
    how: 'React Native’s `Linking` gives you the link. Before that: a few lines in `AndroidManifest.xml`, an **associated domain** on iOS, and one small file per platform on your website.',
    trap: 'You must own the website. If one of those small files has a mistake, nothing crashes: the link quietly opens the browser. Test on a real phone.',
    docs: [
      { title: 'React Native docs: Linking', url: 'https://reactnative.dev/docs/linking' },
      { title: 'Android docs: App Links', url: 'https://developer.android.com/training/app-links/about' },
      { title: 'Apple docs: universal links', url: 'https://developer.apple.com/documentation/xcode/allowing-apps-and-websites-to-link-to-your-content' },
    ],
    lesson: 'ios/universal-links',
    words: 'universal links app links deep link assetlinks.json apple-app-site-association Linking',
    picture: {
      beats: 4,
      still: 3,
      alt: 'On the left phone a finger taps a web link in a chat. On the right the camping app opens on spot 7.',
      draw: (beat) => (
        <>
          <Phone os="android" view="whole" cx={72}>
            <Face x={22} y={36} r={11} fill={C.amber} />
            <Lines x={40} y={34} w={[50]} h={5} />
            <Block x={10} y={62} w={96} h={66} r={12} fill={C.fill} />
            <Lines x={20} y={74} w={[70, 50]} h={5} gap={11} />
            <Words x={20} y={114} size={11.5} color={C.blue} bold>
              camp.example
            </Words>
            <Block x={20} y={117} w={74} h={1.4} r={0} fill={C.blue} />
            <Tap x={62} y={112} on={beat === 1} hold />
          </Phone>
          <Move show={beat >= 2} x={beat >= 2 ? 0 : -14}>
            <path d="M124 90 H150 M142 82 L151 90 L142 98" fill="none" stroke={C.soft} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </Move>
          <Move show={beat >= 2} scale={beat >= 2 ? 1 : 0.85} origin={[204, 90]}>
            <Phone os="android" view="whole" cx={204}>
              <Photo x={0} y={22} w={120} h={92} r={0} />
              <Icon of={Tent} x={18} y={72} size={36} color={C.on} />
              <Words x={12} y={140} size={17} bold>
                Spot 7
              </Words>
              <Lines x={12} y={152} w={[90, 66]} h={5} gap={11} />
              <Move show={beat === 3} y={beat === 3 ? 0 : 16}>
                <Button x={12} y={194} w={96} h={30} label="2 nights free" size={12} fill={C.green} />
              </Move>
            </Phone>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'app-clip',
    name: 'A piece of your app, without installing',
    what: 'Scan a code or tap a link, and a small part of your app opens in seconds. Afterwards iOS removes it again.',
    use: 'A lake rents out rowing boats. You scan the sign, pay for 30 minutes and row away.',
    android: false,
    gap: 'Android had Google Play Instant. Google switched it off in December 2025. The closest is a good web page.',
    ios: { since: 'Any version', effort: 'library', note: 'Called an **App Clip**. The library is for Expo projects.' },
    how: '`react-native-app-clip` adds the extra program and runs your JS in it. The scan itself is set up in App Store Connect.',
    trap: 'It must be small. Opened from a printed code, the limit is 10 to 25 MB, depending on the iOS version. So you leave big packages out. No in-app purchases, no health data, no work in the background.',
    docs: [
      { title: 'Apple docs: App Clips', url: 'https://developer.apple.com/documentation/appclip' },
      { title: 'Apple docs: sizes and limits', url: 'https://developer.apple.com/documentation/appclip/choosing-the-right-functionality-for-your-app-clip' },
      { title: 'react-native-app-clip', url: 'https://github.com/bndkt/react-native-app-clip' },
      { title: 'Android docs: the end of Play Instant', url: 'https://developer.android.com/topic/google-play-instant' },
    ],
    words: 'App Clip instant app Google Play Instant QR code NFC no install demo',
    picture: {
      beats: 5,
      still: 2,
      alt: 'A phone scans a code on a sign by a lake. A card for rowing boats slides up. After a tap you can pay for 30 minutes.',
      draw: (beat) => (
        <>
          <rect x={39} y={104} width={7} height={62} fill={C.soft} />
          <Block x={10} y={36} w={65} h={72} r={9} fill={C.blue} />
          <Block x={20} y={44} w={45} h={45} r={5} fill={C.on} />
          <Icon of={QrCode} x={24} y={48} size={37} color={C.blue} />
          <Words x={42.5} y={102} size={9.5} bold middle color={C.on}>
            Boats
          </Words>
          <Phone os="ios" view="bottom" cx={182} wall="dark">
            <Move show={beat < 2}>
              <Icon of={ScanLine} x={30} y={150} size={60} color={C.onNight} weight={1.2} />
              <Move show={beat === 1}>
                <Icon of={QrCode} x={45} y={165} size={30} color={C.onNight} />
              </Move>
            </Move>
            <Move y={beat >= 2 ? 0 : 110}>
              <Block x={5} y={152} w={110} h={93} r={13} fill={C.paper} />
              <Move show={beat < 4}>
                <Block x={12} y={159} w={96} h={42} r={8} fill={C.sky} />
                <Icon of={Sailboat} x={46} y={166} size={28} color={C.night} />
                <Words x={13} y={215} size={9} bold>
                  Rent a boat
                </Words>
                <Button x={13} y={222} w={94} h={17} label="Open" size={8.5} />
              </Move>
              <Move show={beat === 4}>
                <Words x={60} y={180} size={18} bold middle>
                  30 min
                </Words>
                <Lines x={35} y={190} w={[50]} />
                <Button x={13} y={212} w={94} h={22} label="Pay" size={10} fill={C.green} />
              </Move>
            </Move>
            <Tap x={60} y={231} on={beat === 3} />
          </Phone>
        </>
      ),
    },
  },
  {
    id: 'custom-keyboard',
    name: 'Your own keyboard, in every app',
    what: 'Your app brings a keyboard. People can type with it in chats, in mail, everywhere.',
    use: 'A maths app has keys for roots, powers and pi, so pupils can send a real sum in any chat.',
    android: { since: 'Any version', effort: 'native', note: 'Called an **input method**.' },
    ios: { since: 'Any version', effort: 'target', note: 'Called a **keyboard extension**.' },
    how: 'Write it in Kotlin and in Swift. In an Expo project, `@bacons/apple-targets` can make the empty iOS part. A keyboard only for your own app is much less work.',
    trap: 'A lot of trust: you see what people type. They must switch it on in the settings. On iOS it is never used for passwords, gets little memory, and must work without internet.',
    docs: [
      { title: 'Android docs: input methods', url: 'https://developer.android.com/develop/ui/views/touch-and-input/creating-input-method' },
      { title: 'Apple docs: custom keyboards', url: 'https://developer.apple.com/documentation/uikit/creating-a-custom-keyboard' },
      { title: 'Apple review rules: 4.4.1', url: 'https://developer.apple.com/app-store/review/guidelines/#extensions' },
    ],
    lesson: 'possible/extensions',
    words: 'InputMethodService IME UIInputViewController keyboard extension full access emoji',
    picture: {
      beats: 4,
      still: 3,
      alt: 'In a chat a finger taps the globe key. The letters turn into keys for maths, and a sum with a root is typed.',
      draw: (beat) => {
        const maths = beat >= 2;
        return (
          <Phone os="ios" view="bottom">
            <Block x={8} y={144} w={104} h={20} r={10} fill={C.paper} line={C.line} />
            <Words x={17} y={157.5} size={10} bold>
              {beat === 3 ? '√9 + 2² = 7' : ''}
            </Words>
            <Block x={0} y={170} w={120} h={90} r={0} fill={C.fill} />
            <Move show={!maths}>
              {[10, 9, 7].map((keys, row) =>
                Array.from({ length: keys }, (_, i) => <Block key={`${row}-${i}`} x={60 - keys * 5.7 + i * 11.4 + 0.8} y={175 + row * 17} w={9.8} h={14} r={2.5} fill={C.paper} line={C.line} />),
              )}
            </Move>
            <Move show={maths} y={maths ? 0 : 12}>
              {['√', 'x²', 'π', '÷', '∑', '≠', '±', '∞'].map((key, i) => (
                <g key={key}>
                  <Block x={6 + (i % 4) * 27.5} y={175 + Math.floor(i / 4) * 25} w={25} h={22} r={5} fill={C.violet} />
                  <Words x={18.5 + (i % 4) * 27.5} y={190.5 + Math.floor(i / 4) * 25} size={12} bold middle color={C.on}>
                    {key}
                  </Words>
                </g>
              ))}
            </Move>
            <Icon of={Globe} x={9} y={230} size={13} color={maths ? C.violet : C.ink} />
            <Block x={32} y={228} w={76} h={15} r={4} fill={C.paper} line={C.line} />
            <Tap x={15.5} y={236} on={beat === 1} />
          </Phone>
        );
      },
    },
  },
  {
    id: 'safari-extension',
    name: 'Change websites in Safari',
    what: 'Your app brings a Safari extension: a little helper that can read and change the web pages people visit.',
    use: 'An allergy app marks “nuts” and “milk” in red on every recipe site.',
    android: false,
    gap: 'Chrome on Android phones has no extensions. Firefox has them, but people get them from Mozilla’s add-on site, not with your app.',
    ios: { since: 'Any version', effort: 'target' },
    how: 'It is written in JavaScript, HTML and CSS, like an extension for a desktop browser. In an Expo project, `@bacons/apple-targets` can add it to your app.',
    trap: 'People must switch it on and say yes for each website, or for all. Ask for as few websites as you can: Apple checks that. It is not React Native code.',
    docs: [
      { title: 'Apple docs: Safari web extensions', url: 'https://developer.apple.com/documentation/safariservices/safari-web-extensions' },
      { title: 'Apple review rules: 4.4.2', url: 'https://developer.apple.com/app-store/review/guidelines/#extensions' },
      { title: 'expo-apple-targets', url: 'https://github.com/EvanBacon/expo-apple-targets' },
    ],
    words: 'Safari web extension content script content blocker browser plugin ad blocker',
    hidden: true,
    picture: {
      beats: 4,
      still: 3,
      alt: 'A recipe on a website. After a tap in the address bar the words milk and nuts turn red and a warning appears.',
      draw: (beat) => {
        const on = beat >= 2;
        return (
          <Phone os="ios" cx={140}>
            <Block x={8} y={19} w={104} h={16} r={8} fill={C.fill} line={C.line} />
            <AppIcon x={12} y={21.5} size={11} fill={on ? C.rose : C.soft} of={Milk} />
            <Words x={62} y={30} size={7} middle color={C.soft}>
              cakes.example
            </Words>
            <Words x={10} y={49} size={10} bold>
              Carrot cake
            </Words>
            {['200 g flour', 'a cup of milk', 'a hand of nuts'].map((line, i) => (
              <g key={line}>
                <Move show={on && i > 0}>
                  <Block x={i === 1 ? 52 : 58} y={54 + i * 15} w={i === 1 ? 21 : 22} h={12} r={3} fill={C.rose} />
                </Move>
                <circle cx={13} cy={60 + i * 15} r={1.6} fill={C.soft} />
                <Words x={19} y={63 + i * 15} size={8.5}>
                  {i === 0 ? line : line.slice(0, -4)}
                </Words>
                {i > 0 && (
                  <Words x={i === 1 ? 54 : 60} y={63 + i * 15} size={8.5} bold={on} color={on ? C.on : C.ink}>
                    {line.slice(-4)}
                  </Words>
                )}
              </g>
            ))}
            <Lines x={12} y={104} w={[90]} />
            <Tap x={18} y={28} on={beat === 1} />
            <Move show={beat === 3} scale={beat === 3 ? 1 : 0.5} origin={[98, 48]}>
              <circle cx={100} cy={47} r={9} fill={C.rose} />
              <Words x={100} y={51} size={11} bold middle color={C.on}>
                2
              </Words>
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'files-in-files-app',
    name: 'Your files in the phone’s Files app',
    what: 'Your app shows up as a place, like a drive. Other apps can open and pick the files that are in it.',
    use: 'A scanner app: attach last month’s receipt to a mail, without leaving the mail.',
    android: { since: 'Any version', effort: 'native', note: 'Called a **documents provider**.' },
    ios: { since: 'Any version', effort: 'native', note: 'Two lines in `Info.plist` are enough for files that are on the phone.' },
    how: 'iOS: set `UIFileSharingEnabled` and `LSSupportsOpeningDocumentsInPlace`. Android: a `DocumentsProvider` class in Kotlin. Files from your server also need a **File Provider extension** on iOS.',
    trap: 'On iOS, people and other apps can then open and change everything in your `Documents` folder. Keep your database and other private files somewhere else before you switch it on.',
    docs: [
      { title: 'Apple docs: File Provider, and sharing local files', url: 'https://developer.apple.com/documentation/fileprovider' },
      { title: 'Android docs: custom document provider', url: 'https://developer.android.com/guide/topics/providers/create-document-provider' },
    ],
    words: 'DocumentsProvider Storage Access Framework NSFileProviderExtension UIFileSharingEnabled cloud drive',
    picture: {
      beats: 5,
      still: 1,
      alt: 'In a mail app somebody adds a file. The scanner app is in the list of places. A receipt from it lands in the mail.',
      draw: (beat) => {
        const list = beat === 1 || beat === 2;
        return (
          <Phone os="android">
            <Icon of={Mail} x={10} y={20} size={13} color={C.blue} />
            <Words x={28} y={30.5} size={10} bold>
              New mail
            </Words>
            <Icon of={Paperclip} x={96} y={20} size={13} color={C.ink} />
            <Lines x={10} y={43} w={[90, 98, 60]} gap={9} />
            <Tap x={102} y={27} on={beat === 0} />
            <Move show={beat === 4} y={beat === 4 ? 0 : -14}>
              <Block x={10} y={74} w={100} h={26} r={8} fill={C.fill} line={C.line} />
              <Icon of={FileText} x={16} y={79.5} size={15} color={C.amber} />
              <Words x={38} y={90} size={8.5} bold>
                Receipt.pdf
              </Words>
            </Move>
            <Move y={beat > 0 && beat < 4 ? 0 : 110}>
              <Block x={0} y={18} w={120} h={110} r={12} fill={C.paper} line={C.line} />
              <Words x={12} y={33} size={9} bold>
                {beat === 3 ? 'Scan Box' : 'Pick from'}
              </Words>
              <Move show={list}>
                <Block x={8} y={62} w={104} h={22} r={8} fill={C.amber} opacity={0.28} />
                <Icon of={Folder} x={14} y={43} size={13} color={C.soft} />
                <Words x={34} y={53} size={8.5}>
                  Downloads
                </Words>
                <AppIcon x={13} y={65.5} size={15} fill={C.amber} of={ScanLine} />
                <Words x={34} y={76.5} size={8.5} bold>
                  Scan Box
                </Words>
                <Icon of={Folder} x={14} y={90} size={13} color={C.soft} />
                <Lines x={34} y={95} w={[40]} />
              </Move>
              <Move show={beat === 3} x={beat === 3 ? 0 : 30}>
                {['Receipt', 'Letter', 'Ticket'].map((name, i) => (
                  <g key={name}>
                    <Block x={10 + i * 34.5} y={42} w={31} h={40} r={5} fill={C.fill} line={i === 0 ? C.amber : C.line} />
                    <Lines x={15 + i * 34.5} y={50} w={[20, 14, 18]} />
                    <Words x={25.5 + i * 34.5} y={92} size={7} middle bold={i === 0}>
                      {name}
                    </Words>
                  </g>
                ))}
              </Move>
            </Move>
            <Tap x={64} y={75} on={beat === 2} />
            <Tap x={26} y={64} on={beat === 3} />
          </Phone>
        );
      },
    },
  },
  {
    id: 'caller-id',
    name: 'Show who is calling, or block it',
    what: 'An unknown number rings, and your app tells the phone whose number it is. Or it stops a spam call.',
    use: 'A vet’s app: when the clinic calls about your cat, you see “Vet” and not a strange number.',
    android: { since: 'Android 10', effort: 'native', note: 'You have 5 seconds to say “block it” or “let it ring”. The name shows on a screen your app opens.' },
    ios: { since: 'Any version', effort: 'target', note: 'You hand over a list of numbers before anybody calls.' },
    how: 'Android: a `CallScreeningService` in Kotlin. iOS: a **Call Directory extension** in Swift. In an Expo project, `@bacons/apple-targets` can make the empty iOS part.',
    trap: 'People must choose your app for this, and Android allows only one such app at a time. On iOS your list is fixed before the call. Asking your server live is a different extension, from iOS 18, and Apple must say yes. Block only numbers that are surely spam.',
    docs: [
      { title: 'Android reference: CallScreeningService', url: 'https://developer.android.com/reference/android/telecom/CallScreeningService' },
      { title: 'Apple docs: identifying and blocking calls', url: 'https://developer.apple.com/documentation/callkit/identifying-and-blocking-calls' },
      { title: 'Apple docs: Live Caller ID Lookup', url: 'https://developer.apple.com/documentation/identitylookup/getting-up-to-date-calling-and-blocking-information-for-your-app' },
      { title: 'Android reference: the call screening role', url: 'https://developer.android.com/reference/android/app/role/RoleManager#ROLE_CALL_SCREENING' },
    ],
    words: 'CallScreeningService CXCallDirectoryProvider CallKit spam blocker phone number Live Caller ID Lookup',
    hidden: true,
    picture: {
      beats: 4,
      still: 3,
      alt: 'A call from an unknown number. The app adds the name Vet under it. Next to the phone, a spam call is stopped.',
      draw: (beat) => (
        <>
          <Phone os="ios" wall="dark" cx={98}>
            <Words x={60} y={34} size={11} bold middle color={C.onNight}>
              020 7946 0018
            </Words>
            <Move show={beat === 0}>
              <Words x={60} y={50} size={8} middle color={C.onNight}>
                Who is this?
              </Words>
            </Move>
            <Move show={beat > 0} scale={beat > 0 ? 1 : 0.6} origin={[60, 53]}>
              <Block x={22} y={42} w={76} h={22} r={11} fill={C.green} />
              <Icon of={Dog} x={31} y={46} size={14} color={C.on} />
              <Words x={50} y={57} size={10.5} bold color={C.on}>
                The vet
              </Words>
            </Move>
            <circle cx={32} cy={87} r={12} fill={C.rose} />
            <Icon of={PhoneOff} x={26} y={81} size={12} color={C.on} />
            <Move scale={beat === 2 ? 1.18 : 1} origin={[88, 87]}>
              <circle cx={88} cy={87} r={12} fill={C.green} />
              <Icon of={Call} x={82} y={81} size={12} color={C.on} />
            </Move>
            <Tap x={90} y={90} on={beat === 2} />
          </Phone>
          <Move show={beat === 3} x={beat === 3 ? 0 : 16}>
            <circle cx={238} cy={70} r={19} fill={C.rose} />
            <Icon of={PhoneOff} x={228} y={60} size={20} color={C.on} />
            <Words x={238} y={108} size={11} bold middle>
              Spam
            </Words>
            <Words x={238} y={121} size={9} middle color={C.soft}>
              does not ring
            </Words>
          </Move>
        </>
      ),
    },
  },
];
