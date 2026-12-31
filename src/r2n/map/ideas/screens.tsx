import { Car, Check, ChevronRight, CloudSun, Glasses, Heart, MousePointer2, Navigation, PenLine, Plus, Plug, Search, Sofa, Waves, Zap } from 'lucide-react';
import { AppBar, AppIcon, Bar, Block, Button, C, Face, Frame, HomeIcons, Icon, Lines, Move, Phone, Photo, Tap, Watch, Words } from '../pic';
import type { Idea } from '../types';

/** The three round window buttons of a desktop window. */
function WindowDots({ x, y }: { x: number; y: number }) {
  return (
    <>
      {[C.rose, C.amber, C.green].map((fill, i) => (
        <circle key={fill} cx={x + i * 9} cy={y} r={3} fill={fill} />
      ))}
    </>
  );
}

export const ideas: Idea[] = [
  {
    id: 'watch-app',
    name: 'Your app on a watch',
    what: 'A small app on the wrist, for things that take five seconds. It can talk to your phone app.',
    use: 'A swimming club’s app: tap once per lap with a wet finger. The phone in the locker has the total.',
    android: { on: 'Wear OS watch', since: 'Any version', effort: 'target', note: 'For watches with Wear OS.' },
    ios: { on: 'Apple Watch', since: 'Any version', effort: 'target', note: 'For Apple Watch.' },
    how: 'A separate native app: SwiftUI for Apple Watch, Kotlin with Compose for Wear OS. The phone side stays React Native: `react-native-watch-connectivity` or `react-native-wear-connectivity` send messages.',
    trap: 'React Native’s own list of platforms has no watches. So your components don’t come along: plan it as a second, small app, with its own code for each kind of watch.',
    unsure: '`react-native-wear-connectivity` had its last release in October 2025, so check that it still builds with your version.',
    docs: [
      { title: 'Apple docs: watchOS apps', url: 'https://developer.apple.com/documentation/watchos-apps' },
      { title: 'Android docs: Wear OS', url: 'https://developer.android.com/training/wearables' },
      { title: 'react-native-watch-connectivity', url: 'https://github.com/watch-connectivity/react-native-watch-connectivity' },
      { title: 'react-native-wear-connectivity', url: 'https://github.com/fabOnReact/react-native-wear-connectivity' },
      { title: 'React Native docs: other platforms', url: 'https://reactnative.dev/docs/out-of-tree-platforms' },
    ],
    refs: [
      { title: 'Strava help: record a run with only the watch', url: 'https://support.strava.com/en-us/articles/15401820-strava-apple-watch-app' },
    ],
    seenIn: ['Strava'],
    lesson: 'possible/extensions',
    words: 'watchOS Apple Watch Wear OS SwiftUI Compose WatchConnectivity WCSession Data Layer wearable',
    apps: ['fitness', 'media', 'chat'],
    variants: [
      { name: 'Works without the phone', about: 'Installs and runs on its own, with its own internet. Pick it for workouts, when the phone stays home.' },
      { name: 'Needs the phone app', about: 'Gets its data from your phone app. Less work, but it waits when the phone is far away.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A finger taps a big plus on a watch. The lap count goes from 11 to 12, and the phone shows 12 too.',
      draw: (beat) => (
        <>
          <Watch cx={82}>
            <Icon of={Waves} x={14} y={14} size={14} color={C.blue} />
            <Words x={34} y={25} size={11} bold color={C.onNight}>
              Laps
            </Words>
            <Words x={46} y={62} size={34} bold color={C.onNight} middle>
              {beat === 0 ? 11 : 12}
            </Words>
            <Block x={16} y={72} w={60} h={24} r={12} fill={C.blue} />
            <Icon of={Plus} x={38} y={76} size={16} color={C.on} weight={3} />
            <Tap x={58} y={86} on={beat === 0 || beat === 1} />
          </Watch>
          <Move show={beat === 1 || beat === 2} x={beat < 2 ? 142 : 160} y={90}>
            <Icon of={ChevronRight} x={-10} y={-10} size={20} color={C.blue} weight={3} />
          </Move>
          <Phone os="ios" view="whole" cx={222}>
            <Words x={60} y={50} size={14} bold middle>
              Today
            </Words>
            <circle cx={60} cy={118} r={42} fill="none" stroke={C.line} strokeWidth={10} />
            <circle
              cx={60}
              cy={118}
              r={42}
              fill="none"
              stroke={C.blue}
              strokeWidth={10}
              strokeLinecap="round"
              pathLength={20}
              strokeDasharray="20 20"
              strokeDashoffset={beat >= 2 ? 8 : 9}
              transform="rotate(-90 60 118)"
              style={{ transition: 'stroke-dashoffset .6s ease' }}
            />
            <Words x={60} y={129} size={32} bold middle>
              {beat >= 2 ? 12 : 11}
            </Words>
            <Lines x={24} y={190} w={[72, 50]} gap={14} h={7} />
          </Phone>
        </>
      ),
    },
  },
  {
    id: 'watch-face-glance',
    name: 'A bit of your app beside the time',
    what: 'A tiny number from your app on the watch face. On Wear OS also a “tile”: a full card, one swipe away.',
    use: 'A surf app shows the height of the tide. Lift your wrist and you know if you should go.',
    android: { on: 'Wear OS watch', since: 'Any version', effort: 'target', note: 'For watches with Wear OS.' },
    ios: { on: 'Apple Watch', since: 'watchOS 9', effort: 'target', note: 'For Apple Watch. Made like a widget.' },
    how: 'It is called a **complication**. Apple Watch: WidgetKit and SwiftUI, in a watch widget extension. Wear OS: a small Kotlin service gives the data, and another one draws the tile. None of it is React Native.',
    trap: 'Space for a few letters, and the person must add it. A whole watch face of your own is possible only on Wear OS, written as an XML file (the Watch Face Format, from Wear OS 4).',
    unsure: 'The guides for tiles and complications don’t name the lowest Wear OS version. The Apple guide does not talk about whole faces, only about complications.',
    docs: [
      { title: 'Apple docs: watch complications', url: 'https://developer.apple.com/documentation/widgetkit/creating-accessory-widgets-and-watch-complications' },
      { title: 'Android docs: complications', url: 'https://developer.android.com/training/wearables/complications' },
      { title: 'Android docs: tiles', url: 'https://developer.android.com/training/wearables/tiles' },
      { title: 'Android docs: Watch Face Format', url: 'https://developer.android.com/training/wearables/wff' },
    ],
    lesson: 'possible/widgets',
    words: 'complication tile watch face WidgetKit accessoryCircular Smart Stack ProtoLayout WFF glance',
    hidden: true,
    apps: ['fitness', 'tools', 'travel'],
    variants: [
      { name: 'A short number or word', about: 'A few letters in a small spot, like “4 m” for the tide. Fits on most faces.' },
      { name: 'A ring that fills up', about: 'A circle that fills, like steps out of 10,000. Good for progress toward a goal.' },
      { name: 'A card in the Smart Stack', about: 'A wider card in a list people scroll with the crown. More room for a few lines.', only: 'ios' },
      { name: 'A full tile', about: 'A whole screen with your info and buttons, one swipe away from the watch face.', only: 'android' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A round watch face with a small tide number under the time. A swipe brings a full card with the tide for the day.',
      draw: (beat) => {
        const tile = beat === 3;
        return (
          <Watch round>
            <Move x={tile ? -104 : 0} ms={550}>
              {Array.from({ length: 12 }, (_, i) => (
                <rect key={i} x={51} y={5} width={2} height={6} fill={C.soft} transform={`rotate(${i * 30} 52 52)`} />
              ))}
              <Words x={52} y={48} size={27} bold color={C.onNight} middle>
                9:41
              </Words>
              <Move show={beat >= 1} scale={beat >= 1 ? 1 : 0.3} origin={[52, 72]}>
                <circle cx={52} cy={74} r={18} fill={C.blue} />
                <Icon of={Waves} x={46} y={60} size={12} color={C.on} />
                <Words x={52} y={83} size={9.5} bold color={C.on} middle>
                  1.2 m
                </Words>
              </Move>
            </Move>
            <Move x={tile ? 0 : 104} ms={550}>
              <Words x={52} y={26} size={10} bold color={C.onNight} middle>
                Tide
              </Words>
              {[14, 22, 32, 38, 30, 20].map((h, i) => (
                <rect key={i} x={20 + i * 11} y={74 - h} width={8} height={h} rx={3} fill={i === 3 ? C.blue : C.soft} />
              ))}
              <Words x={52} y={89} size={8.5} color={C.onNight} middle>
                high at 3
              </Words>
            </Move>
            <Tap x={82} y={56} on={beat === 2} />
          </Watch>
        );
      },
    },
  },
  {
    id: 'tv-app',
    name: 'Your app on the TV',
    what: 'The same app, made for the sofa. There is no touch: a remote moves a bright frame from thing to thing.',
    use: 'A yoga teacher’s app puts the class on the big screen, so you can see it from the mat.',
    android: { on: 'Android TV', since: 'Any version', effort: 'library', note: 'For Android TV.' },
    ios: { on: 'Apple TV', since: 'tvOS 15.1', effort: 'library', note: 'For Apple TV.' },
    how: '`react-native-tvos` replaces the normal `react-native` package and still builds the phone app. It is up to date with 0.89. Expo has a guide and a config plugin for it.',
    trap: 'Most work is **focus**: every screen must work with four arrows and one button. Many libraries don’t support TV. With CocoaPods, one `Podfile` can build for iPhone or for Apple TV, not both.',
    docs: [
      { title: 'react-native-tvos', url: 'https://github.com/react-native-tvos/react-native-tvos' },
      { title: 'Expo docs: building for TV', url: 'https://docs.expo.dev/guides/building-for-tv/' },
      { title: 'Android docs: TV apps', url: 'https://developer.android.com/training/tv/start' },
      { title: 'React Native docs: other platforms', url: 'https://reactnative.dev/docs/out-of-tree-platforms' },
    ],
    words: 'Android TV Apple TV tvOS react-native-tvos leanback focus remote D-pad TVFocusGuideView',
    apps: ['media', 'fitness', 'games'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A remote moves a bright frame across big pictures on a TV. A press on OK opens one of them.',
      draw: (beat) => {
        const at = Math.min(beat, 2);
        return (
          <>
            <rect x={78} y={146} width={52} height={7} rx={3} fill={C.ink} opacity={0.9} />
            <Frame x={12} y={22} w={184} h={116} r={5}>
              <Words x={12} y={20} size={11} bold>
                Yoga at home
              </Words>
              {[C.sky, C.violet, C.amber].map((sky, i) => (
                <Move key={sky} scale={at === i ? 1.12 : 1} origin={[37 + i * 55, 60]}>
                  {at === i && <Block x={9 + i * 55} y={35} w={56} h={50} r={8} fill={C.ink} />}
                  <Photo x={12 + i * 55} y={38} w={50} h={44} sky={sky} />
                </Move>
              ))}
              <Lines x={14} y={99} w={[46]} />
              <Lines x={69} y={99} w={[40]} />
              <Lines x={124} y={99} w={[44]} />
              <Move show={beat === 3} scale={beat === 3 ? 1 : 0.3} origin={[147, 60]}>
                <Photo x={0} y={0} w={184} h={116} r={0} sky={C.amber} />
                <circle cx={92} cy={56} r={20} fill={C.paper} />
                <path d="M86 45 L103 56 L86 67 Z" fill={C.ink} />
              </Move>
            </Frame>
            <rect x={222} y={34} width={38} height={118} rx={16} fill={C.fill} stroke={C.line} strokeWidth={2} />
            <circle cx={241} cy={62} r={15} fill={C.paper} stroke={C.line} />
            <circle cx={241} cy={62} r={6} fill={C.line} />
            <Lines x={233} y={96} w={[16, 16, 16]} gap={14} h={6} />
            <Tap x={beat === 1 || beat === 2 ? 252 : 241} y={62} on={beat > 0} />
          </>
        );
      },
    },
  },
  {
    id: 'car-app',
    name: 'Your app on the car’s screen',
    what: 'The phone connects to the car, and your app shows a few big, simple screens the driver may use.',
    use: 'A charging app lists the three nearest free plugs. One tap starts the way there.',
    android: { on: 'Android Auto', since: 'Android 9', effort: 'library', note: 'Android Auto runs from the phone.' },
    ios: { on: 'CarPlay', since: 'Any version', effort: 'library', note: 'CarPlay. Apple must allow your app first.' },
    how: '`@iternio/react-native-auto-play` does both from JS (React Native 0.88+, Xcode 27+). For sound apps: `react-native-audio-browser`. The older `react-native-carplay` had its last release in 2024.',
    trap: 'Only some kinds of app are allowed: sound, maps, messages, charging, parking and a few more. Google also takes games, but only for a parked car. You don’t draw the screen: you fill in ready-made lists, maps and buttons.',
    docs: [
      { title: 'Apple docs: CarPlay', url: 'https://developer.apple.com/documentation/carplay' },
      { title: 'Apple docs: asking for CarPlay', url: 'https://developer.apple.com/documentation/carplay/preparing-your-ios-app-for-carplay-development' },
      { title: 'Android docs: apps for cars', url: 'https://developer.android.com/training/cars' },
      { title: 'react-native-auto-play', url: 'https://github.com/Iternio-Planning-AB/react-native-auto-play' },
    ],
    refs: [
      { title: 'Spotify help: ways to use it in the car', url: 'https://support.spotify.com/us/article/spotify-in-the-car/' },
      { title: '9to5Mac: a big list of CarPlay apps, by kind', url: 'https://9to5mac.com/best-carplay-apps/' },
    ],
    seenIn: ['Spotify', 'Waze', 'Google Maps'],
    words: 'CarPlay Android Auto Automotive OS CPTemplate Car App Library entitlement driver navigation',
    apps: ['rides', 'media', 'cars', 'chat'],
    variants: [
      { name: 'Music, podcasts and books', about: 'The car shows its own player and lists. You give it the songs and the buttons, and draw nothing.' },
      { name: 'Maps and directions', about: 'Your own map with the route and the next turn. The most work of all kinds, because you draw the map.' },
      { name: 'Messages', about: 'Mostly by voice: the car reads messages aloud, and the driver answers by speaking.' },
      { name: 'Charging and parking', about: 'Ready lists and a map with pins. The driver picks a place, and the car starts the way there.' },
      { name: 'Built into the car', about: 'Android Automotive OS runs in the car itself, no phone needed. Your app comes from Google Play in the car.', only: 'android' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'The wide screen of a car shows three charging spots in big rows. The driver taps one and the map shows the way.',
      draw: (beat) => {
        const map = beat === 3;
        return (
          <>
            <path d="M0 128 Q140 104 280 128 V180 H0 Z" fill={C.fill} />
            <Frame x={44} y={18} w={208} h={104} r={10}>
              <Block x={0} y={0} w={34} h={104} r={0} fill={C.night} />
              <AppIcon x={8} y={12} size={18} fill={C.green} of={Zap} />
              <AppIcon x={8} y={42} size={18} fill={C.blue} of={Navigation} />
              <Move show={beat > 0 && !map} x={beat === 0 ? 30 : 0}>
                <Words x={46} y={20} size={11} bold>
                  Free plugs near you
                </Words>
                {['Old Mill', 'Station', 'Harbour'].map((name, i) => (
                  <g key={name}>
                    <Block x={44} y={29 + i * 24} w={154} h={20} r={6} fill={beat === 2 && i === 0 ? C.green : C.fill} />
                    <Icon of={Plug} x={50} y={33 + i * 24} size={12} color={beat === 2 && i === 0 ? C.on : C.green} />
                    <Words x={68} y={43 + i * 24} size={10} bold color={beat === 2 && i === 0 ? C.on : C.ink}>
                      {name}
                    </Words>
                    <Words x={190} y={43 + i * 24} size={9} end color={beat === 2 && i === 0 ? C.on : C.soft}>
                      {`${i + 1}.${i + 2} km`}
                    </Words>
                  </g>
                ))}
              </Move>
              <Move show={map}>
                <Block x={34} y={0} w={174} h={104} r={0} fill={C.fill} />
                <path d="M34 34 H208 M84 0 V104 M150 0 V104 M34 80 H208" stroke={C.paper} strokeWidth={8} />
                <path d="M60 80 H150 V34 H182" fill="none" stroke={C.blue} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
                <Icon of={Car} x={50} y={70} size={20} color={C.ink} />
                <circle cx={184} cy={34} r={11} fill={C.green} />
                <Icon of={Plug} x={178} y={28} size={12} color={C.on} />
                <Block x={44} y={8} w={88} h={20} r={6} fill={C.paper} />
                <Words x={52} y={22} size={10} bold>
                  Right in 300 m
                </Words>
              </Move>
              <Move show={beat === 0}>
                <HomeCar />
              </Move>
              <Tap x={150} y={40} on={beat === 2} />
            </Frame>
            <circle cx={62} cy={182} r={48} fill="none" stroke={C.ink} strokeWidth={9} />
            <rect x={18} y={172} width={88} height={12} rx={6} fill={C.ink} />
          </>
        );
      },
    },
  },
  {
    id: 'tablet-two-panes',
    name: 'Two halves on a tablet',
    what: 'On a wide screen, the list stays on the left and the thing you picked opens on the right.',
    use: 'A cookbook shows all soups on the left, and the recipe on the right, with room for floury fingers.',
    android: { since: 'Any version', effort: 'js', note: 'Also for phones that fold open.' },
    ios: { since: 'Any version', effort: 'js', note: 'iPad. People can change the window size at any time.' },
    how: '`useWindowDimensions()` gives the width of your window, not of the device. Wide enough, for example 840 points: draw both halves side by side. Narrow: one after the other.',
    trap: 'From Android 17, big screens ignore “portrait only” for apps that target it, except games. The same app in two windows on iPad needs extra: React Native 0.88 added support for one window.',
    docs: [
      { title: 'React Native docs: useWindowDimensions', url: 'https://reactnative.dev/docs/usewindowdimensions' },
      { title: 'Android 17: orientation is ignored', url: 'https://developer.android.com/about/versions/17/changes/ff-restrictions-ignored' },
      { title: 'Apple docs: multitasking on iPad', url: 'https://developer.apple.com/documentation/uikit/multitasking-on-ipad-mac-and-apple-vision-pro' },
      { title: 'React Native 0.88: one window', url: 'https://reactnative.dev/blog/2026/10/19/react-native-0.88' },
    ],
    lesson: 'rn/flexbox',
    words: 'iPad foldable split view master detail list-detail window size class multi-window Stage Manager landscape',
    apps: ['work', 'chat', 'news'],
    variants: [
      { name: 'Two panes: list and page', about: 'The list on the left, the thing you picked on the right. The most common one, for mail, chats and recipes.' },
      { name: 'Three panes: menu, list, page', about: 'A menu of folders, then the list, then the page. For apps with many folders, like mail or notes.' },
      { name: 'Next to another app', about: 'People can put your app beside another one. Then your window is narrow, so go back to one pane.' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A tablet shows a narrow recipe list next to another app. The divider is dragged away, and the recipe opens beside the list.',
      draw: (beat) => {
        const wide = beat >= 2;
        const pick = beat === 3 ? 1 : 0;
        return (
          <Frame x={26} y={18} w={228} h={144} r={10} edge={7}>
            <Words x={12} y={21} size={12} bold>
              Soups
            </Words>
            {[C.amber, C.rose, C.green, C.violet].map((sky, i) => (
              <g key={sky}>
                <Block x={6} y={29 + i * 28} w={82} h={25} r={6} fill={wide && i === pick ? C.blue : C.paper} />
                <Photo x={10} y={32 + i * 28} w={22} h={19} sky={sky} />
                <Lines x={38} y={36 + i * 28} w={[42, 28]} color={wide && i === pick ? C.on : C.line} />
              </g>
            ))}
            <Move x={wide ? 0 : 60} show={wide}>
              <rect x={94} y={0} width={1.5} height={144} fill={C.line} />
              <Photo x={104} y={12} w={114} h={56} sky={pick ? C.rose : C.amber} />
              <Words x={104} y={86} size={12} bold>
                {pick ? 'Tomato soup' : 'Pumpkin soup'}
              </Words>
              <Lines x={104} y={95} w={[108, 96, 104, 60]} gap={10} h={4} />
            </Move>
            <Move x={wide ? 140 : 0} ms={600}>
              <Block x={94} y={0} w={134} h={144} r={0} fill={C.fill} />
              <Block x={104} y={16} w={114} h={60} r={8} fill={C.line} />
              <Lines x={104} y={90} w={[110, 90, 100]} gap={12} h={5} />
              <rect x={91} y={0} width={6} height={144} fill={C.ink} />
              <rect x={92.7} y={60} width={2.6} height={24} rx={1.3} fill={C.paper} />
            </Move>
            <Tap x={beat === 3 ? 62 : 94} y={beat === 3 ? 72 : 72} on={beat === 1 || beat === 3} />
          </Frame>
        );
      },
    },
  },
  {
    id: 'phone-app-on-computer',
    name: 'Your phone app in a window on a computer',
    what: 'The app you already have, opened on a Mac or a Chromebook. You don’t build a new one.',
    use: 'A choir’s app: on the train you listen on the phone, at home you read the notes in a big window.',
    android: { on: 'Chromebook', since: 'Any version', effort: 'js', note: 'Chromebooks, and Android tablets with desktop windows.' },
    ios: { on: 'Mac', since: 'Any version', effort: 'js', note: 'Only on Macs with an Apple chip.' },
    how: 'It is on unless you say no: you can switch the Mac off in App Store Connect. For Chromebooks, say in the manifest that a touchscreen is not required. Then make the layout follow the window size.',
    trap: 'There is a mouse and a keyboard, and maybe no GPS or back camera. An iPhone app gets a window with a fixed size on the Mac. Only an iPad app that supports multitasking can be resized.',
    docs: [
      { title: 'Apple docs: iOS apps on a Mac', url: 'https://developer.apple.com/documentation/apple-silicon/running-your-ios-apps-in-macos' },
      { title: 'Android docs: ChromeOS', url: 'https://developer.android.com/topic/arc' },
      { title: 'Android docs: desktop windows', url: 'https://developer.android.com/develop/adaptive-apps/guides/support-desktop-windowing' },
    ],
    words: 'Mac Apple silicon Designed for iPad ChromeOS Chromebook desktop windowing freeform resize mouse keyboard',
    hidden: true,
    apps: ['games', 'media', 'work'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'An app moves from a phone into a window on a laptop. The mouse pulls the corner and the window grows.',
      draw: (beat) => {
        const big = beat === 3;
        return (
          <>
            <Phone os="android" view="whole" cx={44}>
              <AppBar title="Choir" y={24} />
              <Photo x={10} y={48} w={100} h={62} sky={C.violet} />
              <Lines x={12} y={126} w={[94, 78, 88, 60]} gap={16} h={7} />
            </Phone>
            <path d="M92 152 H278 L268 163 H102 Z" fill={C.ink} opacity={0.9} />
            <Frame x={106} y={32} w={158} h={114} r={5}>
              <rect width={158} height={114} fill={C.night} />
              <rect y={102} width={158} height={12} fill={C.onNight} opacity={0.25} />
              {[C.blue, C.amber, C.violet].map((fill, i) => (
                <rect key={fill} x={61 + i * 13} y={104} width={8} height={8} rx={2} fill={fill} />
              ))}
              <Move show={beat > 0} x={beat === 0 ? -60 : 0} y={beat === 0 ? 20 : 0} ms={600}>
                <Block x={14} y={10} w={big ? 130 : 58} h={84} r={5} fill={C.paper} />
                <WindowDots x={22} y={17} />
                <Block x={19} y={25} w={big ? 58 : 48} h={big ? 62 : 30} r={3} fill={C.violet} />
                <Move x={big ? 64 : 0} y={big ? -34 : 0}>
                  <Lines x={20} y={61} w={big ? [54, 46, 50, 34, 48, 40] : [46, 38, 42]} gap={9} h={4} />
                </Move>
              </Move>
              <Move x={beat < 2 ? 110 : beat === 2 ? 70 : 142} y={beat < 2 ? 60 : 92} ms={400}>
                <MousePointer2 x={0} y={0} width={13} height={13} fill={C.onNight} color="#000" strokeWidth={1.5} />
              </Move>
            </Frame>
          </>
        );
      },
    },
  },
  {
    id: 'desktop-program',
    name: 'A real Mac or Windows program',
    what: 'A program with its own menus, shortcuts and windows, written with React Native components.',
    use: 'A library’s desk program: scan a book, press a shortcut, and see who has borrowed it.',
    android: false,
    ios: { on: 'Mac', since: 'macOS 14', effort: 'library', note: 'A program for the Mac. It does not run on an iPhone.' },
    gap: 'This is about computers, not phones. Windows works too, with its own package `react-native-windows`. Both packages come from Microsoft.',
    how: '`react-native-macos` and `react-native-windows` add a `macos` and a `windows` folder next to `ios` and `android`. You can share code, and give a file its own version with `.windows.tsx`.',
    trap: 'They come out later than React Native: in December 2026, 0.83 for Mac and 0.85 for Windows, next to 0.89 for phones. Many libraries for phones don’t work there.',
    docs: [
      { title: 'React Native for macOS', url: 'https://microsoft.github.io/react-native-macos/docs/getting-started' },
      { title: 'React Native for Windows', url: 'https://microsoft.github.io/react-native-windows/docs/getting-started' },
      { title: 'React Native docs: other platforms', url: 'https://reactnative.dev/docs/out-of-tree-platforms' },
    ],
    words: 'macOS Windows desktop WinAppSDK react-native-windows react-native-macos menu bar shortcut Mac Catalyst',
    apps: ['work', 'chat'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A desktop program with a menu and a side list. A keyboard shortcut opens a search box and finds a book.',
      draw: (beat) => (
        <>
          <Block x={16} y={12} w={248} h={134} r={9} fill={C.paper} line={C.line} strokeWidth={2} />
          <WindowDots x={28} y={24} />
          {['File', 'Books', 'Help'].map((name, i) => (
            <Words key={name} x={[62, 88, 124][i]} y={27.5} size={9}>
              {name}
            </Words>
          ))}
          <rect x={16} y={35} width={248} height={1.5} fill={C.line} />
          <Block x={17} y={36.5} w={60} h={108} r={0} fill={C.fill} />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <Block x={22} y={43 + i * 20} w={50} h={16} r={4} fill={i === 0 ? C.blue : C.fill} />
              <Lines x={28} y={49 + i * 20} w={[34]} h={4} color={i === 0 ? C.on : C.line} />
            </g>
          ))}
          {Array.from({ length: 8 }, (_, i) => (
            <Block key={i} x={90 + (i % 4) * 42} y={46 + Math.floor(i / 4) * 48} w={32} h={40} r={3} fill={[C.rose, C.amber, C.green, C.sky, C.violet, C.sky, C.rose, C.amber][i]} />
          ))}
          <Move show={beat >= 2} y={beat >= 2 ? 0 : -14}>
            <Block x={68} y={50} w={156} h={beat === 3 ? 66 : 32} r={9} fill={C.paper} line={C.ink} strokeWidth={2} />
            <Icon of={Search} x={78} y={59} size={14} color={C.soft} />
            <Words x={98} y={70.5} size={12} bold>
              Whales
            </Words>
            <Move show={beat === 3}>
              <Block x={78} y={84} w={18} h={24} r={2} fill={C.sky} />
              <Words x={104} y={95} size={9.5} bold>
                All about whales
              </Words>
              <Words x={104} y={107} size={8.5} color={C.soft}>
                Mia has it until Friday
              </Words>
            </Move>
          </Move>
          {['Ctrl', 'K'].map((key, i) => (
            <Move key={key} y={beat === 1 ? 3 : 0} ms={200}>
              <Block x={104 + i * 42} y={152} w={i ? 24 : 36} h={22} r={5} fill={beat === 1 ? C.blue : C.fill} line={C.line} />
              <Words x={i ? 158 : 122} y={166.5} size={10} bold middle color={beat === 1 ? C.on : C.ink}>
                {key}
              </Words>
            </Move>
          ))}
        </>
      ),
    },
  },
  {
    id: 'headset-window',
    name: 'Your app floating in the room',
    what: 'With a headset on, your app is a window in the air. You look at a button and pinch two fingers.',
    use: 'A piano teacher’s app hangs the notes above the real piano, as big as a poster.',
    android: { on: 'Android XR', since: 'Any version', effort: 'js', note: 'On Android XR headsets, not on a phone. As a flat window.' },
    ios: { on: 'Apple Vision Pro', since: 'visionOS 1.0', effort: 'js', note: 'On the headset Apple Vision Pro, not on an iPhone. As a flat window.' },
    how: 'A normal phone app can run there unchanged. For 3D things: Swift with RealityKit, or Kotlin with the Jetpack XR SDK. For Meta Quest headsets, `expo-horizon-core` helps to get an Expo app ready.',
    trap: '`@callstack/react-native-visionos` makes real visionOS apps, but its last release is 0.79 from August 2025. So for 3D today, plan a separate native app. Apps that need the camera don’t fit.',
    unsure: 'The Jetpack XR page still says “Developer Preview”, so names and rules can change. We found no official page about React Native on Android XR.',
    docs: [
      { title: 'Apple docs: bring your app to visionOS?', url: 'https://developer.apple.com/documentation/visionos/determining-whether-to-bring-your-app-to-visionos' },
      { title: 'Android docs: Android XR', url: 'https://developer.android.com/develop/xr' },
      { title: 'react-native-visionos', url: 'https://github.com/callstack/react-native-visionos' },
      { title: 'expo-horizon', url: 'https://github.com/software-mansion-labs/expo-horizon' },
    ],
    words: 'visionOS Vision Pro Android XR Jetpack XR Meta Quest Horizon VR AR spatial RealityKit immersive',
    apps: ['media', 'games', 'work'],
    variants: [
      { name: 'A flat window', about: 'Your normal app in a window in the air, next to other apps. A phone app can do this with no change.' },
      { name: 'A 3D thing next to other apps', about: 'A box with a 3D model people can walk around. visionOS calls it a volume. Needs Swift and RealityKit.', only: 'ios' },
      { name: 'All around you', about: 'Your app fills the whole room, and other apps go away. For games and calm places. Needs native code.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A living room. With a headset on, an app window appears in the air above the sofa. Two fingers pinch and a heart turns red.',
      draw: (beat) => {
        const on = beat >= 1;
        return (
          <>
            <rect x={0} y={0} width={280} height={132} fill={C.fill} />
            <rect x={0} y={130} width={280} height={50} fill={C.line} />
            <Icon of={Sofa} x={98} y={76} size={84} color={C.soft} weight={1.6} />
            <Move show={!on}>
              <Icon of={Glasses} x={116} y={16} size={48} color={C.ink} weight={1.8} />
            </Move>
            <Move show={on} scale={on ? 1 : 0.5} origin={[140, 80]} ms={650}>
              <ellipse cx={140} cy={126} rx={62} ry={6} fill={C.ink} opacity={0.18} />
              <Block x={66} y={20} w={148} h={88} r={14} fill={C.paper} line={C.line} strokeWidth={2} />
              <Photo x={76} y={30} w={76} h={68} r={8} sky={C.violet} />
              <Words x={162} y={46} size={11} bold>
                Piano
              </Words>
              <Lines x={162} y={54} w={[40, 32]} gap={9} h={4} />
              <circle cx={181} cy={86} r={12} fill={beat === 3 ? C.rose : C.fill} style={{ transition: 'fill .3s ease' }} />
              <Icon of={Heart} x={174} y={79.5} size={14} color={beat === 3 ? C.on : C.soft} />
              <circle cx={181} cy={86} r={16} fill="none" stroke={C.blue} strokeWidth={2.5} opacity={beat >= 2 ? 1 : 0} />
            </Move>
            <Move show={beat >= 2} y={beat >= 2 ? 0 : 20}>
              {/* A hand: thumb and finger, which meet when they pinch. */}
              <g transform="translate(280 0) scale(-1 1)">
                <Move rotate={beat === 3 ? 0 : 16} origin={[262, 146]} ms={300}>
                  <path d="M262 142 Q240 128 222 142" fill="none" stroke={C.amber} strokeWidth={13} strokeLinecap="round" />
                </Move>
                <Move rotate={beat === 3 ? 0 : -14} origin={[262, 158]} ms={300}>
                  <path d="M262 160 Q242 166 223 154" fill="none" stroke={C.amber} strokeWidth={13} strokeLinecap="round" />
                </Move>
                <circle cx={268} cy={152} r={18} fill={C.amber} />
              </g>
            </Move>
            <Move show={on}>
              <path d="M0 0 H280 V180 H0 Z M34 4 Q140 -8 246 4 Q276 8 276 50 V130 Q276 176 226 176 H190 Q160 176 150 162 Q140 152 130 162 Q120 176 90 176 H54 Q4 176 4 130 V50 Q4 8 34 4 Z" fillRule="evenodd" fill={C.ink} opacity={0.9} />
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'same-code-web',
    name: 'The same app in a web browser',
    what: 'Your screens also open from a link, on any computer or phone, without installing anything.',
    use: 'A bike repair café: helpers use the app, and guests open the same waiting list from a QR code.',
    android: { since: 'Any version', effort: 'library', note: 'In the browser.' },
    ios: { since: 'Any version', effort: 'library', note: 'In the browser.' },
    how: '`react-native-web` turns `View` and `Text` into web elements. Expo sets it up for you. This course uses it too: the phones in your React Native exercises run on it.',
    trap: 'Libraries with native code need a web version, or your own `.web.tsx` file. A phone screen stretched to a wide window looks odd, so plan a wide layout.',
    docs: [
      { title: 'Expo docs: web', url: 'https://docs.expo.dev/workflow/web/' },
      { title: 'react-native-web', url: 'https://github.com/react/react-native-web' },
      { title: 'React Native docs: platform files', url: 'https://reactnative.dev/docs/platform-specific-code' },
    ],
    lesson: 'rn/not-the-web',
    words: 'react-native-web browser website PWA universal app Expo web react-dom',
    apps: ['social', 'shopping', 'work'],
    variants: [
      { name: 'One page for the whole app', about: 'Expo Router calls it single. Easy to host, but search engines see almost nothing. Fine for an app behind a login.' },
      { name: 'A ready page for each screen', about: 'Expo Router calls it static. Each screen becomes HTML ahead of time. Better for search and a fast first look.' },
      { name: 'With your own server', about: 'Expo Router calls it server. Like static, plus API routes: code on your server that your screens can call.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A waiting list in a phone app. The same list opens in a browser window. A tick on one shows up on both.',
      draw: (beat) => {
        const web = beat >= 1;
        const people = [C.violet, C.rose, C.amber];
        return (
          <>
            <Phone os="android" view="whole" cx={48}>
              <Words x={12} y={46} size={16} bold>
                Repairs
              </Words>
              {people.map((fill, i) => (
                <g key={fill}>
                  <Block x={8} y={62 + i * 40} w={104} h={34} r={9} />
                  <Face x={26} y={79 + i * 40} r={11} fill={fill} />
                  <Lines x={44} y={75 + i * 40} w={[36]} h={7} />
                  <Move show={i === 0 && beat === 3}>
                    <circle cx={98} cy={79} r={9} fill={C.green} />
                    <Icon of={Check} x={92} y={73} size={12} color={C.on} weight={3} />
                  </Move>
                </g>
              ))}
            </Phone>
            <Block x={104} y={24} w={166} h={126} r={9} fill={C.paper} line={C.line} strokeWidth={2} />
            <WindowDots x={115} y={36} />
            <Block x={142} y={29} w={120} h={14} r={7} />
            <Words x={150} y={39.5} size={8.5} color={C.soft}>
              {web ? 'bikecafe.example' : ''}
            </Words>
            <rect x={105} y={48} width={164} height={1.5} fill={C.line} />
            <Move show={web} x={web ? 0 : -50} ms={650}>
              <Words x={114} y={66} size={12} bold>
                Repairs
              </Words>
              {people.map((fill, i) => (
                <g key={fill}>
                  <Block x={114 + i * 51} y={74} w={45} h={66} r={8} />
                  <Face x={136.5 + i * 51} y={94} r={12} fill={fill} />
                  <Lines x={122 + i * 51} y={114} w={[29, 20]} gap={8} h={4} />
                  <Move show={i === 0 && beat === 3}>
                    <circle cx={152} cy={81} r={8} fill={C.green} />
                    <Icon of={Check} x={147} y={76} size={10} color={C.on} weight={3} />
                  </Move>
                </g>
              ))}
              <Move x={beat === 2 ? 0 : 60} y={beat === 2 ? 0 : 40} show={beat >= 2}>
                <MousePointer2 x={140} y={104} width={16} height={16} fill={C.ink} color={C.paper} strokeWidth={1.5} />
              </Move>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'second-screen',
    name: 'Something else on the big screen',
    what: 'Connect the phone to a TV or projector. The room sees one thing, and you see another on the phone.',
    use: 'A quiz night app: the question is on the wall, and the host sees the answer on the phone.',
    android: { since: 'Any version', effort: 'native' },
    ios: { since: 'Any version', effort: 'native', note: 'By cable or AirPlay. The code changed in iOS 27.' },
    how: 'Android: a `Presentation` window in Kotlin. iOS: a second **scene** for the outside screen. `react-native-external-display` shows how to draw React there, but its last npm release is from 2024.',
    trap: 'Without this work, the TV shows a copy of the phone, or on some new Android phones an empty desktop. From iOS 27 the second screen only comes if you register a **scene accessory**, so older code and guides stop working.',
    unsure: 'Which phones can send a picture through their USB plug depends on the model. We found no official list.',
    docs: [
      { title: 'Apple docs: connected displays', url: 'https://developer.apple.com/documentation/uikit/presenting-content-on-a-connected-display' },
      { title: 'Android docs: Presentation', url: 'https://developer.android.com/reference/android/app/Presentation' },
      { title: 'Android docs: connected displays', url: 'https://developer.android.com/develop/adaptive-apps/guides/support-connected-displays' },
      { title: 'react-native-external-display', url: 'https://github.com/mybigday/react-native-external-display' },
    ],
    words: 'external display HDMI USB-C AirPlay Presentation UISceneAccessory projector presenter mirror cast',
    hidden: true,
    apps: ['work', 'games', 'media'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A phone is plugged into a TV. The TV shows a quiz question while the phone shows the answer and a button for the next one.',
      draw: (beat) => {
        const plugged = beat >= 1;
        const next = beat === 3;
        return (
          <>
            <path d="M46 168 C 46 184, 120 178, 150 172 S 186 160, 186 140" fill="none" stroke={C.soft} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={plugged ? 0 : 1} style={{ transition: 'stroke-dashoffset .8s ease' }} />
            <Phone os="ios" view="whole" cx={48}>
              <Words x={60} y={54} size={13} color={C.soft} middle>
                Answer
              </Words>
              <Words x={60} y={96} size={next ? 26 : 32} bold middle color={C.green}>
                {next ? 'Whale' : '8'}
              </Words>
              <Button x={14} y={176} w={92} h={34} label="Next" size={15} />
              <Tap x={94} y={200} on={beat === 2} />
            </Phone>
            <rect x={160} y={138} width={52} height={8} rx={3} fill={C.ink} opacity={0.9} />
            <Frame x={108} y={26} w={158} h={104} r={5} fill={C.night}>
              <Move show={beat >= 1} scale={beat >= 1 ? 1 : 0.8} origin={[79, 52]}>
                <Words x={79} y={26} size={10} color={C.onNight} middle>
                  {next ? 'Question 5' : 'Question 4'}
                </Words>
                <Words x={79} y={54} size={14} bold color={C.onNight} middle>
                  {next ? 'What is the' : 'How many legs'}
                </Words>
                <Words x={79} y={72} size={14} bold color={C.onNight} middle>
                  {next ? 'biggest animal?' : 'has a spider?'}
                </Words>
                <Bar x={29} y={86} w={100} h={5} value={next ? 1 : beat === 2 ? 0.4 : 0.8} fill={C.amber} track={C.soft} />
              </Move>
            </Frame>
          </>
        );
      },
    },
  },
  {
    id: 'continue-on-other-device',
    name: 'Go on where you were, on another device',
    what: 'You start on the phone and sit down at the tablet. An icon there opens the same page, at the same place.',
    use: 'You begin a long letter in a pen pal app on the bus. At home the tablet offers to go on with it.',
    android: { since: 'Android 17', effort: 'native', note: 'Between Android devices of the same person.' },
    ios: { since: 'Any version', effort: 'native', note: 'Between Apple devices, also to a website on the Mac.' },
    how: 'It is called **Handoff** on both. iOS: an `NSUserActivity` with a link to the page. Expo Router can do that with `expo-router/head`, once your website links open the app (not in Expo Go). Android: `setHandoffEnabled()` in the Activity, in Kotlin.',
    trap: 'It sends a small “what was open”, not your data. The letter itself must be saved on your server first. Both devices must be near each other.',
    unsure: 'Android’s page doesn’t say which tablets or phone makers have Handoff turned on, or what people must set up.',
    docs: [
      { title: 'Apple docs: Handoff', url: 'https://developer.apple.com/documentation/foundation/implementing-handoff-in-your-app' },
      { title: 'Android 17: Handoff', url: 'https://developer.android.com/about/versions/17/features' },
      { title: 'Expo docs: Apple Handoff', url: 'https://docs.expo.dev/router/advanced/apple-handoff/' },
    ],
    lesson: 'ios/universal-links',
    words: 'Handoff NSUserActivity Continuity setHandoffEnabled HandoffActivityData cross-device universal links',
    hidden: true,
    apps: ['work', 'news'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A letter is being written on a phone. An icon appears at the bottom of a tablet. A tap opens the same letter there.',
      draw: (beat) => {
        const letter = [84, 96, 72];
        return (
          <>
            <Phone os="ios" view="whole" cx={48}>
              <Words x={12} y={46} size={15} bold>
                Dear Ana
              </Words>
              <Lines x={12} y={62} w={[...letter, 90, beat === 0 ? 20 : 54]} gap={18} h={8} />
              <Icon of={PenLine} x={beat === 0 ? 34 : 68} y={118} size={24} color={C.violet} />
            </Phone>
            <Frame x={112} y={26} w={152} h={122} r={9} edge={6} fill={C.night}>
              <HomeTablet />
              <Move show={beat >= 1} y={beat >= 1 ? 0 : 26} scale={beat >= 1 ? 1 : 0.6} origin={[124, 105]}>
                <AppIcon x={112} y={93} size={23} fill={C.violet} of={PenLine} />
              </Move>
              <Move show={beat === 3} scale={beat === 3 ? 1 : 0.15} origin={[124, 105]}>
                <Block x={0} y={0} w={152} h={122} r={0} fill={C.paper} />
                <Words x={16} y={28} size={14} bold>
                  Dear Ana
                </Words>
                <Lines x={16} y={40} w={[112, 120, 98, 116, 66]} gap={13} h={5} />
                <Icon of={PenLine} x={86} y={82} size={18} color={C.violet} />
              </Move>
              <Tap x={126} y={107} on={beat === 2} />
            </Frame>
          </>
        );
      },
    },
  },
  {
    id: 'tv-phone-sign-in',
    name: 'Sign in on the TV with your phone',
    what: 'The TV shows a square code. You scan it with your phone, say yes there, and the TV is signed in. No typing with the remote.',
    use: 'A holiday house: guests scan the code on the TV and see their own films. Nobody spells a password out loud.',
    android: { on: 'Android TV', since: 'Any version', effort: 'library' },
    ios: { on: 'Apple TV', since: 'tvOS 15.1', effort: 'library' },
    how: 'Your server makes a short code and a link to it. The TV draws the link with `react-native-qrcode-svg`, shows the code below, and asks the server every few seconds: did they say yes? Sign-in services call this the **device flow**.',
    trap: 'A stranger can send you their code, and your yes signs them in as you. So show the same code on both screens and ask “Is this your TV?”. Let a code die after some minutes. Keep a way with the remote for people without a phone.',
    docs: [
      { title: 'Google docs: sign in on TVs and other devices', url: 'https://developers.google.com/identity/protocols/oauth2/limited-input-device' },
      { title: 'Android docs: sign in on TV, watch and car', url: 'https://developer.android.com/identity/form-factors' },
      { title: 'react-native-qrcode-svg', url: 'https://github.com/Expensify/react-native-qrcode-svg' },
    ],
    refs: [
      { title: 'Netflix help: sign in on the TV with your phone', url: 'https://help.netflix.com/en/node/311830241325668' },
      { title: 'YouTube help: scan the code, or type it', url: 'https://support.google.com/youtube/answer/3015415?hl=en' },
      { title: 'RFC 8628: the rules for this way to sign in', url: 'https://www.rfc-editor.org/info/rfc8628/' },
    ],
    seenIn: ['Netflix', 'YouTube'],
    words: 'TV login QR code device flow device authorization grant activate code pair pairing smart TV OAuth RFC 8628 user_code',
    apps: ['media', 'fitness', 'games'],
    variants: [
      { name: 'Scan the code', about: 'The camera of the phone opens your page with the code already in it. The fastest way.' },
      { name: 'Type a short code', about: 'For a laptop or an old phone: a short web address and a few letters. Show it next to the square code.' },
      { name: 'With a passkey', about: 'You scan, and your face or finger on the phone does the rest. Google’s way needs Android 14 on the TV.', only: 'android' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A TV shows a square code. A phone scans it and asks if this is your TV. A tap on Yes, and the TV says hello and shows films.',
      draw: (beat) => {
        const done = beat === 3;
        const ask = beat === 2;
        const dots = ['111010111', '101001101', '111011111', '000110010', '110101101', '011010010', '111010110', '101001011', '111011101'];
        const code = (x: number, y: number, size: number) => (
          <g>
            <Block x={x} y={y} w={size * 11} h={size * 11} r={size} fill="#fff" />
            {dots.flatMap((row, r) => [...row].map((dot, c) => (dot === '1' ? <rect key={`${r}-${c}`} x={x + size * (c + 1)} y={y + size * (r + 1)} width={size * 1.04} height={size * 1.04} fill="#000" /> : null)))}
          </g>
        );
        return (
          <>
            <rect x={66} y={142} width={56} height={8} rx={3} fill={C.ink} opacity={0.9} />
            <Frame x={14} y={26} w={160} h={108} r={5} fill={C.night}>
              <Move show={!done}>
                {code(14, 24, 5.4)}
                <Words x={86} y={46} size={10} color={C.onNight}>
                  Scan me
                </Words>
                <Words x={86} y={68} size={16} bold color={C.onNight}>
                  KT42
                </Words>
              </Move>
              <Move show={done} y={done ? 0 : 16} ms={600}>
                <Face x={24} y={25} r={11} fill={C.rose} />
                <Words x={42} y={30} size={13} bold color={C.onNight}>
                  Hi Noor!
                </Words>
                <Photo x={12} y={48} w={64} h={46} sky={C.violet} />
                <Photo x={84} y={48} w={64} h={46} sky={C.amber} />
              </Move>
            </Frame>
            <Phone os="android" view="whole" cx={230} bare>
              <Move show={beat < 2}>
                <Block x={0} y={0} w={120} h={250} r={0} fill={C.soft} />
                <Move show={beat === 1} scale={beat === 1 ? 1 : 0.6} origin={[60, 116]}>
                  {code(32.5, 88.5, 5)}
                </Move>
                <path d="M20 96 V76 H40 M80 76 H100 V96 M100 136 V156 H80 M40 156 H20 V136" fill="none" stroke={beat === 1 ? C.amber : C.paper} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
              </Move>
              <Move show={ask} y={ask ? 0 : 30}>
                <Words x={60} y={76} size={17} bold middle>
                  Your TV?
                </Words>
                <Words x={60} y={118} size={28} bold middle>
                  KT42
                </Words>
                <Button x={16} y={152} w={88} h={36} label="Yes" size={17} fill={C.green} />
              </Move>
              <Move show={done} scale={done ? 1 : 0.4} origin={[60, 120]}>
                <circle cx={60} cy={120} r={32} fill={C.green} />
                <Icon of={Check} x={38} y={98} size={44} color={C.on} weight={3} />
              </Move>
              <Tap x={86} y={178} on={ask} />
            </Phone>
          </>
        );
      },
    },
  },
];

/** What a car shows before an app is open. Drawn inside the car’s frame. */
function HomeCar() {
  return (
    <>
      <Icon of={CloudSun} x={92} y={22} size={58} color={C.line} weight={1.5} />
      <Words x={121} y={92} size={11} color={C.soft} middle>
        Good trip!
      </Words>
    </>
  );
}
/** The home screen of a tablet: icons and a dock. */
function HomeTablet() {
  return (
    <>
      <g transform="translate(18 -8)">
        <HomeIcons y={22} rows={2} />
      </g>
      <Block x={18} y={90} w={122} h={29} r={9} fill={C.onNight} opacity={0.22} />
      {[C.green, C.blue, C.amber].map((fill, i) => (
        <rect key={fill} x={24 + i * 28} y={94} width={21} height={21} rx={6} fill={fill} />
      ))}
    </>
  );
}
