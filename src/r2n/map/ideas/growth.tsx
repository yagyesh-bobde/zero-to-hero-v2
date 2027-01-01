import { Bird, Bug, Check, CloudDownload, Coffee, Download, Footprints, Lock, Music, Nfc, Piano, Puzzle, ScanFace, Star, Telescope } from 'lucide-react';
import { AppBar, AppIcon, Bar, Block, Button, C, Face, Frame, Icon, Lines, Move, Phone, Photo, Tap, Words } from '../pic';
import type { Idea } from '../types';

/** A small phone, for the crowd of phones in the slow rollout. */
function Mini({ x, y, fill, bad }: { x: number; y: number; fill: string; bad?: boolean }) {
  return (
    <g>
      <Block x={x} y={y} w={15} h={24} r={4} fill={fill} />
      <Move show={bad ?? false}>
        <Block x={x} y={y} w={15} h={24} r={4} fill={C.rose} />
        <Icon of={Bug} x={x + 2.5} y={y + 7} size={10} color={C.on} weight={2.6} />
      </Move>
    </g>
  );
}
/** A concert ticket, 84 wide and 50 high. */
function Pass({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <Block x={x} y={y} w={84} h={50} r={7} fill={C.violet} />
      <Icon of={Music} x={x + 7} y={y + 7} size={12} color={C.on} />
      <Words x={x + 23} y={y + 17} size={9} bold color={C.on}>
        Brass night
      </Words>
      <Block x={x + 7} y={y + 25} w={70} h={18} r={3} fill={C.on} />
      {[0, 4, 7, 12, 17, 20, 25, 30, 33, 38, 43, 47, 51, 56].map((at, i) => (
        <rect key={at} x={x + 12 + at} y={y + 28} width={i % 3 === 0 ? 2.6 : 1.4} height={12} fill={C.night} />
      ))}
    </g>
  );
}

const STEPS = [1, 4, 12, 12, 12];

export const ideas: Idea[] = [
  {
    id: 'ask-review',
    name: 'Stars without leaving the app',
    what: 'The store’s own card with five stars opens on top of your app. People rate and keep going.',
    use: 'A puzzle app asks after the tenth solved puzzle, when you feel clever. Never in the middle of one.',
    android: { since: 'Any version', effort: 'library', note: 'Needs the Google Play Store on the phone.' },
    ios: { since: 'Any version', effort: 'library', note: 'At most 3 times in 365 days.' },
    how: '`expo-store-review` works in every React Native project that has the `expo` package. `react-native-in-app-review` does not need it, but its last free release is from September 2025. Its newer versions cost money.',
    trap: 'The store decides if the card shows, and you are not told. So never put it behind a “Rate us” button: link to the store page there. Don’t ask “Do you like us?” first.',
    docs: [
      { title: 'Android docs: in-app reviews', url: 'https://developer.android.com/guide/playcore/in-app-review' },
      { title: 'Apple docs: asking for reviews', url: 'https://developer.apple.com/documentation/storekit/requesting-app-store-reviews' },
      { title: 'expo-store-review', url: 'https://docs.expo.dev/versions/latest/sdk/storereview/' },
    ],
    words: 'rating rate app SKStoreReviewController requestReview ReviewManager feedback',
    apps: ['games', 'tools', 'learning'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'After a solved puzzle a card with five empty stars slides in. A tap fills them, and the card goes away.',
      draw: (beat) => (
        <Phone os="ios">
          <Icon of={Puzzle} x={46} y={22} size={28} color={C.violet} />
          <Words x={60} y={63} size={11} bold middle>
            Solved!
          </Words>
          <Button x={30} y={74} w={60} h={18} label="Next one" size={8.5} />
          <Move show={beat === 1 || beat === 2} y={beat === 0 ? 70 : beat === 3 ? 90 : 0}>
            <rect width={120} height={250} fill={C.ink} opacity={0.28} />
            <Block x={9} y={18} w={102} h={76} r={12} fill={C.paper} line={C.line} />
            <AppIcon x={48} y={26} size={24} fill={C.violet} of={Puzzle} />
            <Words x={60} y={65} size={8.5} bold middle>
              Tap to rate
            </Words>
            {[0, 1, 2, 3, 4].map((i) => (
              <g key={i}>
                <Icon of={Star} x={16 + i * 18} y={71} size={16} color={C.amber} weight={2} />
                <Move show={beat >= 2} scale={beat >= 2 ? 1 : 0.2} origin={[24 + i * 18, 79]} ms={250 + i * 110}>
                  <path d="M8 0.8 L10.2 5.4 L15.2 6.1 L11.6 9.6 L12.5 14.6 L8 12.2 L3.5 14.6 L4.4 9.6 L0.8 6.1 L5.8 5.4 Z" transform={`translate(${16 + i * 18} 71)`} fill={C.amber} />
                </Move>
              </g>
            ))}
          </Move>
          <Tap x={96} y={80} on={beat === 2} />
        </Phone>
      ),
    },
  },
  {
    id: 'in-app-update',
    name: 'Update from inside the app',
    what: 'The new version downloads while people use the app. Or a full screen says: update first.',
    use: 'A choir app loads the update while you sing. Only a broken old version gets the full screen.',
    android: { since: 'Any version', effort: 'library', note: 'Only when the app came from Google Play.' },
    ios: false,
    gap: 'iOS has nothing like it. Show your own message with a link to your App Store page. The two libraries can do that for you.',
    how: '`expo-in-app-updates` (needs Expo modules and React Native 0.88 or newer) or `sp-react-native-in-app-updates`. The soft way is called **flexible**, the strict way **immediate**. Your server can say which one is needed.',
    trap: 'Asking at every start annoys people. Keep the strict one for real emergencies. After a soft download the app must restart, and `expo-in-app-updates` does that by itself. Set `autoComplete: false` and ask first, or someone loses their text.',
    docs: [
      { title: 'Android docs: in-app updates', url: 'https://developer.android.com/guide/playcore/in-app-updates' },
      { title: 'expo-in-app-updates', url: 'https://github.com/SohelIslamImran/expo-in-app-updates' },
      { title: 'sp-react-native-in-app-updates', url: 'https://github.com/SudoPlz/sp-react-native-in-app-updates' },
    ],
    words: 'force update flexible immediate AppUpdateManager play core new version',
    apps: ['money', 'shopping', 'chat'],
    variants: [
      { name: 'Download while they use it', about: 'Google calls it flexible. A small bar, then a restart when people are ready. Pick it for normal updates.' },
      { name: 'Full screen: update first', about: 'Google calls it immediate. The app waits until the update is in. Keep it for a broken or unsafe version.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'Left phone: the app stays usable while a small bar loads the update. Right phone: a full screen asks for the update first.',
      draw: (beat) => {
        const value = [0, 0.45, 1, 1][beat];
        return (
          <>
            <Phone os="android" view="whole" cx={74}>
              <Words x={12} y={44} size={16} bold>
                Songs
              </Words>
              <Move y={beat === 1 ? -16 : beat >= 2 ? -30 : 0}>
                {[0, 1, 2, 3].map((i) => (
                  <g key={i}>
                    <Block x={12} y={86 + i * 36} w={96} h={29} fill={C.fill} />
                    <Icon of={Music} x={18} y={93 + i * 36} size={15} color={C.violet} />
                    <Lines x={41} y={98 + i * 36} w={[52 - (i % 2) * 14]} h={6} />
                  </g>
                ))}
              </Move>
              <rect y={24} width={120} height={28} fill={C.paper} />
              <Words x={12} y={44} size={16} bold>
                Songs
              </Words>
              <Block x={6} y={198} w={108} h={42} r={10} fill={C.night} />
              <Move show={beat < 2}>
                <Words x={14} y={215} size={12} bold color={C.onNight}>
                  Loading
                </Words>
                <Bar x={14} y={224} w={92} h={6} value={value} fill={C.green} track={C.soft} />
              </Move>
              <Move show={beat >= 2}>
                <Button x={14} y={206} w={92} h={26} label="Restart" fill={C.green} size={13} />
              </Move>
            </Phone>
            <Phone os="android" view="whole" cx={206}>
              <AppIcon x={38} y={52} size={44} fill={C.violet} of={Music} />
              <Words x={60} y={126} size={17} bold middle>
                Update
              </Words>
              <Words x={60} y={145} size={17} bold middle>
                first
              </Words>
              <Move show={beat === 0}>
                <Button x={18} y={176} w={84} h={30} label="Update" size={14} />
              </Move>
              <Move show={beat > 0}>
                <Bar x={18} y={186} w={84} h={9} value={value} fill={C.blue} />
              </Move>
              <Tap x={92} y={198} on={beat === 0} />
            </Phone>
            <Words x={140} y={62} size={10} bold middle>
              Soft
            </Words>
            <path d="M151 72 h-21 m6 -5 l-6 5 l6 5" fill="none" stroke={C.soft} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            <Words x={140} y={112} size={10} bold middle>
              Strict
            </Words>
            <path d="M129 122 h21 m-6 -5 l6 5 l-6 5" fill="none" stroke={C.soft} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      },
    },
  },
  {
    id: 'ota-update',
    name: 'Fix the app without the store',
    what: 'Your JS code and pictures travel straight to the phones. The fix is there after one or two restarts.',
    use: 'A library app has a button that does nothing. An hour later it works, and nobody had to update.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`expo-updates` or `hot-updater` (with that one, you run the server). Both work without the rest of Expo, but `expo-updates` needs the `expo` package. The old `react-native-code-push` is dead.',
    trap: 'Only JS and pictures. New Kotlin, Swift or a new native library needs the store. An update for the wrong app version can crash at start. Never change what the app is for: Apple forbids it, and Google’s rules also count for the new code.',
    docs: [
      { title: 'expo-updates', url: 'https://docs.expo.dev/versions/latest/sdk/updates/' },
      { title: 'hot-updater', url: 'https://github.com/gronxb/hot-updater' },
      { title: 'Google Play rules: code from outside', url: 'https://support.google.com/googleplay/android-developer/answer/9888379' },
      { title: 'Apple agreement: search for “interpreted code”', url: 'https://developer.apple.com/support/terms/apple-developer-program-license-agreement/' },
    ],
    words: 'OTA over the air code push eas update hot update bundle runtime version rollback',
    apps: ['shopping', 'food'],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A button in an app is broken. A small package flies from a cloud into the phone. After a restart the button works.',
      draw: (beat) => (
        <>
          <Phone os="android" cx={98}>
            <AppBar title="Library" />
            <Photo x={10} y={36} w={34} h={42} sky={C.amber} land={C.rose} />
            <Lines x={52} y={40} w={[56, 48, 30]} gap={10} h={5} />
            <Move show={beat < 3}>
              <Button x={52} y={71} w={58} h={19} label="Borr0w?!" fill={C.rose} size={8.5} />
            </Move>
            <Move show={beat === 3}>
              <Button x={52} y={71} w={58} h={19} label="Borrow" fill={C.green} size={8.5} />
            </Move>
            <Move show={beat === 2}>
              <rect width={120} height={250} fill={C.amber} />
              <Words x={60} y={62} size={13} bold color={C.on} middle>
                Restart
              </Words>
            </Move>
          </Phone>
          <Icon of={CloudDownload} x={214} y={26} size={42} color={C.blue} weight={1.8} />
          <Move x={beat === 0 ? 0 : beat === 1 ? -30 : -100} y={beat === 0 ? 0 : beat === 1 ? 20 : 26} show={beat === 1} ms={800}>
            <Block x={218} y={72} w={34} h={24} r={6} fill={C.blue} />
            <Words x={235} y={89} size={12} bold color={C.on} middle>
              JS
            </Words>
          </Move>
          <Move show={beat === 3}>
            <Icon of={Check} x={221} y={78} size={28} color={C.green} weight={3} />
          </Move>
          <Words x={235} y={138} size={10} bold middle>
            No store
          </Words>
        </>
      ),
    },
  },
  {
    id: 'slow-rollout',
    name: 'New version for a few people first',
    what: 'One in a hundred phones gets the update today, more tomorrow. See a problem? Press stop.',
    use: 'A bus app gives the new map to 1% first. It crashes on some phones, so 99% never see it.',
    android: { since: 'Any version', effort: 'js', note: 'No code. You pick the percent and raise it by hand.' },
    ios: { since: 'Any version', effort: 'js', note: 'No code. Apple goes from 1% to 100% in 7 days.' },
    how: 'It is a switch in Play Console and in App Store Connect, for updates only. An agent can press it through the store’s API. Watch your crash reports before you go on.',
    trap: 'Stop is not undo. People who have the bad version keep it until you send a newer one. On iOS a pause lasts 30 days at most, and anybody can still get the update by hand from the store page.',
    docs: [
      { title: 'Google Play: staged rollouts', url: 'https://support.google.com/googleplay/android-developer/answer/6346149' },
      { title: 'Apple: release in phases', url: 'https://developer.apple.com/help/app-store-connect/update-your-app/release-a-version-update-in-phases/' },
    ],
    words: 'staged rollout phased release percentage halt pause canary',
    apps: ['social', 'money', 'shopping'],
    variants: [
      { name: 'A percent you raise by hand', about: 'Start with 1%, then pick 5, 20 or 50 whenever you want. It never goes up by itself.', only: 'android' },
      { name: 'Apple’s 7 day steps', about: 'Apple raises it by itself: 1, 2, 5, 10, 20, 50, then 100% on day 7. You can pause it, or give it to all at once.', only: 'ios' },
      { name: 'Some countries first', about: 'The update goes only to the countries you tick, like a small test market. You can add countries, not remove them.', only: 'android' },
    ],
    picture: {
      beats: 5,
      still: 3,
      alt: 'In a crowd of small phones, first one gets the update, then four, then twelve. Two show a bug, and the update stops.',
      draw: (beat) => (
        <>
          {Array.from({ length: 40 }, (_, i) => {
            const spot = (i * 17 + 11) % 40;
            return <Mini key={i} x={20 + (i % 10) * 24.8} y={18 + Math.floor(i / 10) * 30} fill={spot < STEPS[beat] ? C.green : C.line} bad={beat >= 3 && (spot === 5 || spot === 9)} />;
          })}
          <Block x={20} y={145} w={238} h={24} r={12} fill={C.fill} />
          <Block x={20} y={145} w={[26, 48, 92, 92, 92][beat]} h={24} r={12} fill={beat >= 3 ? C.rose : C.green} />
          <Move show={beat < 3}>
            <Words x={250} y={161} size={11} bold end>
              New version
            </Words>
          </Move>
          <Move show={beat >= 3} scale={beat === 3 ? 1.12 : 1} origin={[190, 157]}>
            <Words x={190} y={161.5} size={13} bold color={C.rose} middle>
              Stopped
            </Words>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'feature-later',
    name: 'Download a big part only when needed',
    what: 'The app starts small. A heavy part, like a 3D map, comes from the store when someone opens it.',
    use: 'A star app is small. Only people who tap “Sky in 3D” download that big part.',
    android: { since: 'Any version', effort: 'native', note: 'Needs Google Play.' },
    ios: false,
    gap: 'iOS can’t load new native code later. Big files like sounds and 3D models can wait: look at Background Assets, from iOS 16.',
    how: 'Your agent puts the Kotlin code in a **feature module** and asks for it with `SplitInstallManager`. Your JS stays in the main app. Big files alone can come from your own server.',
    trap: 'A lot of setup, and worth it only for something really big that few people use. Show progress, and plan for no internet. Google Play may ask the person to agree first.',
    unsure: 'We found no maintained library for this, and no official React Native guide.',
    docs: [
      { title: 'Android docs: Play Feature Delivery', url: 'https://developer.android.com/guide/playcore/feature-delivery' },
      { title: 'Android docs: download on demand', url: 'https://developer.android.com/guide/playcore/feature-delivery/on-demand' },
      { title: 'Apple docs: Background Assets', url: 'https://developer.apple.com/documentation/backgroundassets' },
    ],
    words: 'dynamic feature module on demand app size split install asset pack on-demand resources',
    hidden: true,
    apps: ['games', 'shopping'],
    variants: [
      { name: 'With the install', about: 'Comes with the app, but you can remove it later to make the app smaller. Google calls it install-time.' },
      { name: 'When someone opens it', about: 'Downloads only when your code asks. Pick it for a big part few people use. Google calls it on-demand.' },
      { name: 'Only on some phones', about: 'Comes with the install, but only on phones that fit, like ones with AR or in some countries. Google calls it conditional.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A tap on Sky in 3D downloads that part. A big block clicks onto a small app block, and the sky opens.',
      draw: (beat) => (
        <>
          <Phone wall={beat === 3 ? 'dark' : 'plain'} os="android" cx={98}>
            <AppBar title="Stars" />
            <Block x={10} y={36} w={100} h={24} fill={C.fill} />
            <Words x={18} y={51.5} size={9} bold>
              Tonight
            </Words>
            <Block x={10} y={65} w={100} h={beat === 1 || beat === 2 ? 33 : 24} fill={C.sky} />
            <Icon of={Telescope} x={16} y={70} size={14} color={C.ink} />
            <Words x={36} y={80.5} size={9} bold>
              Sky in 3D
            </Words>
            <Move show={beat === 0}>
              <Icon of={Download} x={92} y={70} size={13} color={C.ink} />
            </Move>
            <Move show={beat === 1 || beat === 2}>
              <Bar x={16} y={89} w={88} h={4} value={beat === 0 ? 0 : beat === 1 ? 0.6 : 1} fill={C.blue} track={C.paper} />
            </Move>
            <Move show={beat === 3} scale={beat === 3 ? 1 : 0.5} origin={[60, 78]}>
              <rect width={120} height={250} fill={C.night} />
              {[18, 40, 63, 88, 104, 28, 76, 52].map((x, i) => (
                <circle key={i} cx={x} cy={[30, 52, 26, 44, 74, 84, 88, 70][i]} r={i % 3 === 0 ? 2.4 : 1.5} fill={C.onNight} />
              ))}
              <path d="M18 30 L40 52 L63 26 L88 44 L104 74" fill="none" stroke={C.sky} strokeWidth={1.2} />
            </Move>
            <Tap x={98} y={77} on={beat === 0} />
          </Phone>
          <Block x={212} y={106} w={50} h={30} r={6} fill={C.green} />
          <Words x={237} y={125} size={10} bold color={C.on} middle>
            App
          </Words>
          <Move y={beat === 0 ? -14 : beat === 1 ? -6 : 0} show={beat > 0}>
            <Block x={212} y={44} w={50} h={58} r={6} fill={C.blue} />
            <Words x={237} y={77} size={13} bold color={C.on} middle>
              3D
            </Words>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'subscriptions',
    name: 'Sell something inside the app',
    what: 'The phone’s own pay sheet slides up. One look or tap, and it is paid with the store account.',
    use: 'A choir practice app sells “all songs” for a month. The first week is free.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-iap`, or `expo-iap` for Expo. You make the products in the two stores first. Your own server should check each purchase before it opens the goods.',
    trap: 'For digital things only. A coffee or a taxi ride must be paid another way. On Android you must confirm (“acknowledge”) each purchase within 3 days, or Google gives the money back.',
    docs: [
      { title: 'Android docs: Google Play Billing', url: 'https://developer.android.com/google/play/billing' },
      { title: 'Apple docs: StoreKit products', url: 'https://developer.apple.com/documentation/storekit/product' },
      { title: 'Apple rules: chapter 3.1.1', url: 'https://developer.apple.com/app-store/review/guidelines/#in-app-purchase' },
      { title: 'react-native-iap', url: 'https://github.com/hyodotdev/openiap' },
    ],
    words: 'IAP in-app purchase subscription StoreKit play billing paywall free trial restore premium',
    apps: ['media', 'fitness', 'learning', 'games'],
    variants: [
      { name: 'Subscription that renews', about: 'Pays every week, month or year until people cancel. It can start with a free trial. Pick it for content that keeps coming.' },
      { name: 'Bought once, kept forever', about: 'Like “no more ads” or a full version. On iOS you also need a Restore button. Apple calls it non-consumable.' },
      { name: 'Used up and bought again', about: 'Coins, hints or credits. People can buy it many times. The stores call it consumable.' },
      { name: 'A pass that ends by itself', about: 'Like 30 days of access, with no renewal. Apple calls it non-renewing, Google a prepaid plan.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A pay sheet slides up with a price for one month. After a tap there is a check mark, and the locked songs open.',
      draw: (beat) => (
        <Phone os="ios" view="bottom">
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <Block x={8} y={150 + i * 24} w={104} h={20} fill={C.fill} />
              <Icon of={Music} x={14} y={154 + i * 24} size={12} color={C.violet} />
              <Lines x={33} y={158 + i * 24} w={[52 - (i % 2) * 16]} h={4.5} />
              <Move show={beat < 3}>
                <Icon of={Lock} x={97} y={154.5 + i * 24} size={10} color={C.soft} />
              </Move>
              <Move show={beat === 3} scale={beat === 3 ? 1 : 0.3} origin={[102, 160 + i * 24]} ms={300 + i * 120}>
                <Icon of={Check} x={96} y={154 + i * 24} size={12} color={C.green} weight={3.4} />
              </Move>
            </g>
          ))}
          <Move y={beat === 0 || beat === 3 ? 110 : 0} show={beat === 1 || beat === 2} ms={600}>
            <rect y={140} width={120} height={120} fill={C.ink} opacity={0.25} />
            <Block x={4} y={156} w={112} h={90} r={14} fill={C.paper} line={C.line} />
            <AppIcon x={12} y={165} size={24} fill={C.violet} of={Music} />
            <Words x={43} y={176} size={10} bold>
              All songs
            </Words>
            <Words x={43} y={188} size={8.5} color={C.soft}>
              4.99 a month
            </Words>
            <Move show={beat === 1}>
              <Button x={12} y={208} w={96} h={25} label="Subscribe" size={10.5} />
            </Move>
            <Move show={beat === 2} scale={beat === 2 ? 1 : 0.3} origin={[60, 219]}>
              <circle cx={60} cy={219} r={16} fill={C.green} />
              <Icon of={Check} x={50} y={209} size={20} color={C.on} weight={3} />
            </Move>
          </Move>
          <Tap x={97} y={224} on={beat === 1} />
        </Phone>
      ),
    },
  },
  {
    id: 'offer-codes',
    name: 'Codes for a free month',
    what: 'You print or send a code. People type it in, and the store gives them a free or cheaper start.',
    use: 'A yoga app puts a code on the paper cup of a café. Type it in and the first month is free.',
    android: { since: 'Any version', effort: 'library', note: 'Called promo codes. Always free, never just cheaper. For subscriptions, 3 to 90 free days.' },
    ios: { since: 'Any version', effort: 'library', note: 'For things that are not subscriptions: from iOS 16.3.' },
    how: 'You make the codes in the stores. `openRedeemOfferCode` from `react-native-iap` opens Apple’s code screen, or the Play Store page on Android. A code with your own word, like “YOGA7”, doesn’t work on that Play page: it only works inside your app.',
    trap: 'A code can also be used in the store while your app is closed. So check for new purchases at every start. Your own unlock codes for digital things are not allowed on iOS.',
    docs: [
      { title: 'Apple docs: offer codes in your app', url: 'https://developer.apple.com/documentation/storekit/supporting-offer-codes-in-your-app' },
      { title: 'Google Play: create promotions', url: 'https://support.google.com/googleplay/android-developer/answer/6321495' },
      { title: 'react-native-iap', url: 'https://github.com/hyodotdev/openiap' },
    ],
    words: 'promo code coupon voucher discount redeem campaign influencer presentOfferCodeRedeemSheet',
    apps: ['media', 'fitness', 'learning'],
    variants: [
      { name: 'One code per person', about: 'The store makes a list of codes, and each one works once. Pick it to send codes to people one by one.' },
      { name: 'One word for many people', about: 'A code you choose, like “YOGA7”, up to a limit. Good on a poster. On Android only for new subscribers, in your app.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A paper cup has a code on it. Someone types the code in the phone, and the app says one month free.',
      draw: (beat) => (
        <>
          <g transform="translate(0 14) scale(0.84)">
            <path d="M22 46 H92 L83 142 Q82 148 76 148 H38 Q32 148 31 142 Z" fill={C.amber} />
            <Block x={17} y={36} w={80} h={13} r={5} fill={C.ink} />
            <Move scale={beat === 0 ? 1.08 : 1} origin={[57, 95]}>
              <Block x={29} y={76} w={56} h={36} r={5} fill={C.paper} />
              <Words x={57} y={90} size={10.2} color={C.soft} middle>
                Your code
              </Words>
              <Words x={57} y={106} size={13.5} bold middle>
                YOGA7
              </Words>
            </Move>
          </g>
          <Phone os="ios" cx={183}>
            <Words x={60} y={34} size={11} bold middle>
              Got a code?
            </Words>
            <Block x={14} y={43} w={92} h={23} r={6} fill={C.fill} line={beat >= 1 ? C.blue : C.line} />
            {'YOGA7'.split('').map((letter, i) => (
              <Move key={i} show={beat >= 1} ms={150 + i * 180}>
                <Words x={32 + i * 14} y={59.5} size={14} bold middle>
                  {letter}
                </Words>
              </Move>
            ))}
            <Move show={beat <= 1}>
              <Button x={14} y={74} w={92} h={20} label="Use it" size={9} />
            </Move>
            <Move show={beat >= 2} scale={beat >= 2 ? 1 : 0.5} origin={[60, 84]}>
              <Block x={14} y={72} w={92} h={25} r={8} fill={C.green} />
              <Words x={60} y={88.5} size={11} bold color={C.on} middle>
                1 month free
              </Words>
            </Move>
            <Tap x={94} y={86} on={beat === 1} />
          </Phone>
        </>
      ),
    },
  },
  {
    id: 'pay-outside-store',
    name: 'Pay on your own website instead',
    what: 'In some countries a button may take people out of the app, to pay for digital things on your site.',
    use: 'A comics app sells its yearly pass in the app and on its site. In the US it shows both buttons.',
    android: { since: 'Any version', effort: 'library', note: 'Only in some countries, after you join a Google program.' },
    ios: { since: 'Any version', effort: 'library', note: 'That is for the US. Some other countries: EU and South Korea from iOS 15.4, Japan 26.2, Brazil 26.5.' },
    how: 'In the US App Store a normal link is enough, with no permission. In other countries that allow it, you ask Apple first. On Google Play you always join a program first, also in the US. `react-native-iap` has calls for both stores.',
    trap: 'Each country has its own rules, and in the wrong one the store can reject your app. On iOS the country of the store account counts, not where people stand. Google still takes a fee for these sales. Outside the US you must report them to Apple.',
    unsure: 'These rules change several times a year. A US court case can still bring back an Apple fee there. Google’s list has South Africa, South Korea and Turkey from December 31, 2026. On January 1 we found no app yet that uses it there.',
    docs: [
      { title: 'Apple rules: chapter 3.1.1(a)', url: 'https://developer.apple.com/app-store/review/guidelines/#in-app-purchase' },
      { title: 'Apple docs: external purchase, by region', url: 'https://developer.apple.com/documentation/storekit/external-purchase' },
      { title: 'Google Play: payments rules', url: 'https://support.google.com/googleplay/android-developer/answer/9858738' },
      { title: 'Google Play: changes for the US', url: 'https://support.google.com/googleplay/android-developer/answer/15582165' },
      { title: 'Google Play: which countries, and the rules', url: 'https://support.google.com/googleplay/android-developer/answer/17161464' },
    ],
    refs: [
      { title: 'Spotify: buy audiobooks on the web, from the iPhone app', url: 'https://newsroom.spotify.com/2025-05-01/following-landmark-court-ruling-spotify-submits-new-app-update-to-apple-to-benefit-u-s-consumers/' },
      { title: 'The Verge: the “Get book” button in the Kindle app', url: 'https://www.theverge.com/news/661719/amazon-app-ios-apple-iphone-ipad-kindle-buy-books' },
      { title: 'Android blog: more ways to pay, and the plan by country', url: 'https://android-developers.googleblog.com/2026/06/play-expanded-billing.html' },
    ],
    seenIn: ['Spotify', 'Kindle'],
    words: 'external purchase link alternative billing web checkout steering DMA EEA entitlement user choice',
    apps: ['media', 'news', 'games'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'An app shows two buttons: pay here, or on our site. A tap on the second one shows a notice, and then a website opens.',
      draw: (beat) => (
        <>
          <Phone os="ios" cx={98}>
            <AppBar title="Year pass" />
            <Lines x={10} y={37} w={[92, 70]} gap={8} h={4} />
            <Button x={10} y={54} w={100} h={19} label="Pay here" size={9} />
            <Button x={10} y={78} w={100} h={19} label="Pay on our site" size={9} fill={C.paper} color={C.ink} line={C.ink} />
            <Move show={beat === 2} y={beat === 2 ? 0 : 30}>
              <rect width={120} height={250} fill={C.ink} opacity={0.3} />
              <Block x={6} y={18} w={108} h={83} r={11} fill={C.paper} line={C.line} />
              <Words x={60} y={40} size={9.5} bold middle>
                You leave the app
              </Words>
              <Lines x={26} y={51} w={[68, 52]} gap={8} h={4} />
              <Button x={18} y={75} w={84} h={18} label="Go on" size={9} />
            </Move>
            <Tap x={100} y={90} on={beat === 1} />
            <Tap x={88} y={85} on={beat === 2} />
          </Phone>
          <Move show={beat === 3} x={beat === 3 ? 0 : 40}>
            <Frame x={150} y={46} w={112} h={92} r={6}>
              <rect width={112} height={18} fill={C.fill} />
              <Block x={8} y={4.5} w={96} h={9} r={4.5} fill={C.paper} />
              <Words x={56} y={38} size={11} bold middle>
                Your site
              </Words>
              <Block x={12} y={46} w={88} h={13} r={4} fill={C.fill} line={C.line} />
              <Button x={12} y={67} w={88} h={17} label="Pay" fill={C.green} size={9.5} />
            </Frame>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'apple-google-pay',
    name: 'Pay with the card in the phone',
    what: 'Apple Pay or Google Pay. No card number to type: look at the phone or touch it, and it is paid.',
    use: 'A coffee bar app: tap, look at the phone, and your coffee is ready when you walk in.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: 'The React Native library of your payment company does both, for example `@stripe/stripe-react-native`. You also need an Apple merchant ID and approval from Google.',
    trap: 'For real things only: food, clothes, rides. Digital things usually need the store’s own purchase. Not every phone has a card in it, so always keep a second way to pay.',
    docs: [
      { title: 'Apple docs: Apple Pay', url: 'https://developer.apple.com/documentation/passkit/apple-pay' },
      { title: 'Google docs: Google Pay for Android', url: 'https://developers.google.com/pay-wallet/products/payments/pay-api/android/discover' },
      { title: 'Stripe React Native', url: 'https://github.com/stripe/stripe-react-native' },
    ],
    words: 'checkout payment card face id PKPaymentRequest merchant one tap',
    apps: ['food', 'shopping', 'rides', 'travel'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A coffee is in the basket. A sheet with a bank card slides up, the phone looks at a face, and a check mark appears.',
      draw: (beat) => (
        <>
          <Phone os="ios" view="bottom" cx={104}>
            <Icon of={Coffee} x={40} y={156} size={36} color={C.amber} weight={1.8} />
            <Words x={60} y={208} size={11} bold middle>
              Coffee 3.50
            </Words>
            <Button x={14} y={217} w={92} h={24} label="Pay" fill={C.ink} color={C.paper} size={11} />
            <Move y={beat === 0 ? 120 : 0} show={beat > 0} ms={600}>
              <Block x={4} y={152} w={112} h={92} r={14} fill={C.paper} line={C.line} />
              <Block x={12} y={161} w={48} h={30} r={5} fill={C.blue} />
              <Block x={17} y={168} w={10} h={7} r={1.5} fill={C.amber} />
              <Words x={55} y={186} size={7} bold color={C.on} end>
                1234
              </Words>
              <Words x={108} y={181} size={13} bold end>
                3.50
              </Words>
              <Move show={beat < 3}>
                <Icon of={ScanFace} x={46} y={204} size={28} color={C.blue} weight={1.8} />
              </Move>
              <Move show={beat === 3} scale={beat === 3 ? 1 : 0.3} origin={[60, 218]}>
                <circle cx={60} cy={218} r={16} fill={C.green} />
                <Icon of={Check} x={50} y={208} size={20} color={C.on} weight={3} />
              </Move>
            </Move>
            <Tap x={92} y={231} on={beat === 0} />
          </Phone>
          <Move x={beat === 2 ? -4 : 0}>
            <Face x={238} y={80} r={27} fill={C.violet} />
            <Move show={beat === 2}>
              <path d="M206 72 l-10 -7 M205 82 h-12 M206 92 l-10 7" stroke={C.blue} strokeWidth={2.5} strokeLinecap="round" />
            </Move>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'wallet-pass',
    name: 'Ticket or card in the phone’s wallet',
    what: 'A button puts a ticket, a member card or a coupon in the wallet. It opens without your app.',
    use: 'A brass band sells tickets. When the hall changes, the ticket in your wallet changes too.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`@reeq/react-native-passkit` has the official button and adds the pass. `react-native-wallet-manager` also adds it, but you bring the button. The pass itself must be made and signed on **your server**. That is most of the work.',
    trap: 'You need two different passes: one for Apple, one for Google, each with its own account and keys. Never put the signing key in the app: anybody can take it out.',
    docs: [
      { title: 'Apple docs: Wallet Passes', url: 'https://developer.apple.com/documentation/walletpasses' },
      { title: 'Google docs: Wallet passes on Android', url: 'https://developers.google.com/wallet/generic/android' },
      { title: 'react-native-wallet-manager', url: 'https://github.com/dev-family/react-native-wallet-manager' },
      { title: '@reeq/react-native-passkit', url: 'https://github.com/reeq-dev/react-native-passkit' },
    ],
    refs: [
      { title: 'Ticketmaster help: put your ticket in the wallet', url: 'https://help.ticketmaster.com/hc/en-us/articles/9612381551761-How-do-I-use-Apple-or-Google-Wallet' },
      { title: 'Apple help: a boarding pass in the wallet', url: 'https://support.apple.com/en-us/123179' },
      { title: 'Google help: flight and event tickets in the wallet', url: 'https://support.google.com/wallet/answer/12059256?hl=en' },
    ],
    seenIn: ['Ticketmaster'],
    words: 'pkpass passkit apple wallet google wallet loyalty card boarding pass event ticket membership',
    hidden: true,
    apps: ['travel', 'shopping', 'food'],
    variants: [
      { name: 'Boarding pass', about: 'Shows the gate, the seat and a code to scan. You can update it when the gate changes.' },
      { name: 'Event ticket', about: 'For a concert or a match: the date, the place and a code for the door.' },
      { name: 'Member or loyalty card', about: 'A card with a number and points that people keep. Apple calls it a store card.' },
      { name: 'Coupon', about: 'A discount to show at the till. Google calls it an offer.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A concert ticket in an app flies into the wallet of the phone, on top of the other cards.',
      draw: (beat) => (
        <>
          <Phone os="ios" view="whole" cx={70}>
            <Words x={12} y={46} size={15} bold>
              Your ticket
            </Words>
            <Block x={12} y={62} w={96} h={62} r={9} fill={C.fill} line={C.line} />
            <Button x={12} y={146} w={96} h={34} label="Add to wallet" fill={C.ink} color={C.paper} size={12.5} />
            <Lines x={12} y={196} w={[90, 70]} gap={12} h={6} />
            <Tap x={99} y={171} on={beat === 1} />
          </Phone>
          <Phone os="ios" view="whole" cx={210} wall="dark">
            <Words x={12} y={46} size={15} bold color={C.onNight}>
              Wallet
            </Words>
            <Block x={10} y={64} w={100} h={62} r={9} fill={C.blue} />
            <Block x={10} y={84} w={100} h={62} r={9} fill={C.green} />
            <Block x={10} y={104} w={100} h={62} r={9} fill={C.rose} />
          </Phone>
          <Move x={beat < 2 ? 0 : 140} y={beat < 2 ? 0 : 41} scale={beat < 2 ? 0.72 : beat === 3 ? 0.9 : 0.76} origin={[70, 69]} ms={800}>
            <Pass x={28} y={44} />
          </Move>
        </>
      ),
    },
  },
  {
    id: 'deferred-link',
    name: 'The right page after the first install',
    what: 'Someone taps a link but doesn’t have the app. They install it, open it, and land on that page.',
    use: 'Mia invites you to her running group. You install the app and it opens with “Join Mia’s group”.',
    android: { since: 'Any version', effort: 'library', note: 'Google Play passes your text along.' },
    ios: { since: 'iOS 18', effort: 'js', note: 'Only with a special store page that you made before.' },
    how: 'Android: add `referrer=` to your Play link and read it with `react-native-play-install-referrer`. iOS: make a **custom product page** with a link into your app.',
    trap: 'On iOS we found no official way to pass a personal text like “invited by Mia”. Let people type a code. Guessing who it is from the phone’s details (**fingerprinting**) is forbidden.',
    unsure: 'Apple says the page works when people tap Open in the store. We could not confirm what happens if they start the app from the home screen.',
    docs: [
      { title: 'Android docs: Play Install Referrer', url: 'https://developer.android.com/google/play/installreferrer/library' },
      { title: 'Apple: custom product pages', url: 'https://developer.apple.com/app-store/custom-product-pages/' },
      { title: 'Apple: no fingerprinting', url: 'https://developer.apple.com/app-store/user-privacy-and-data-use/' },
      { title: 'react-native-play-install-referrer', url: 'https://github.com/uerceg/play-install-referrer-react-native' },
    ],
    words: 'deferred deep link install referrer attribution invite referral campaign utm where users come from',
    hidden: true,
    apps: ['social', 'shopping', 'rides'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A tap on an invite from Mia opens the store. After the install the app opens on the page of Mia’s group.',
      draw: (beat) => (
        <>
          <Phone os="android" cx={98}>
            <Move show={beat === 0}>
              <Face x={19} y={36} r={9} fill={C.violet} />
              <Block x={33} y={25} w={78} h={46} r={10} fill={C.fill} />
              <Words x={41} y={41} size={9}>
                Run with us!
              </Words>
              <Words x={41} y={58} size={9} bold color={C.blue}>
                Join me
              </Words>
            </Move>
            <Move show={beat === 1 || beat === 2}>
              <AppIcon x={12} y={26} size={32} fill={C.green} of={Footprints} />
              <Words x={52} y={41} size={11} bold>
                Run club
              </Words>
              <Lines x={52} y={48} w={[46]} h={4} />
              <Move show={beat === 1}>
                <Button x={12} y={70} w={96} h={21} label="Install" fill={C.green} size={10} />
              </Move>
              <Move show={beat === 2}>
                <Button x={12} y={70} w={96} h={21} label="Open" fill={C.blue} size={10} />
              </Move>
            </Move>
            <Move show={beat === 3} scale={beat === 3 ? 1 : 0.6} origin={[60, 60]}>
              <rect y={15} width={120} height={250} fill={C.paper} />
              <Face x={60} y={37} r={17} fill={C.violet} />
              <Words x={60} y={68} size={11} bold middle>
                Mia’s group
              </Words>
              <Button x={24} y={76} w={72} h={20} label="Join" fill={C.green} size={10} />
            </Move>
            <Tap x={88} y={58} on={beat === 0} />
            <Tap x={90} y={81} on={beat === 1 || beat === 2} />
          </Phone>
          {['Link', 'Store', 'Her page'].map((step, i) => {
            const now = [0, 1, 1, 2][beat];
            return (
              <g key={step}>
                {i < 2 && <rect x={208} y={56 + i * 34} width={3} height={22} rx={1.5} fill={now > i ? C.green : C.line} />}
                <circle cx={209.5} cy={50 + i * 34} r={7} fill={now >= i ? C.green : C.line} />
                <Words x={222} y={53.5 + i * 34} size={10} bold color={now === i ? C.ink : C.soft}>
                  {step}
                </Words>
              </g>
            );
          })}
        </>
      ),
    },
  },
  {
    id: 'ask-to-track',
    name: 'Ask before you follow people',
    what: 'If you share data with ad companies to follow people across apps, iOS makes you ask first.',
    use: 'A bird radio app with adverts says why it asks. It works the same when you say no.',
    android: false,
    ios: { since: 'Any version', effort: 'library', note: 'In the EU the question can look different from iOS 27.2, and you may ask again after a year.' },
    gap: 'Android has no such question. People can delete their advertising ID in the settings, and then your app reads only zeros.',
    how: '`expo-tracking-transparency` or `react-native-permissions`. Put your reason in `Info.plist` under `NSUserTrackingUsageDescription`. Without it the app crashes when it asks.',
    trap: 'You can’t lock things or give presents to get a yes. After a no, another ID such as an email is also forbidden. No adverts and no shared data? Then don’t ask at all.',
    docs: [
      { title: 'Apple docs: App Tracking Transparency', url: 'https://developer.apple.com/documentation/apptrackingtransparency' },
      { title: 'Apple: privacy questions and answers', url: 'https://developer.apple.com/app-store/user-privacy-and-data-use/' },
      { title: 'Google Play: the advertising ID', url: 'https://support.google.com/googleplay/android-developer/answer/6048248' },
      { title: 'react-native-permissions', url: 'https://github.com/zoontek/react-native-permissions' },
    ],
    words: 'ATT IDFA tracking permission ads advertising id privacy consent AD_ID',
    apps: ['games', 'social', 'shopping'],
    picture: {
      beats: 4,
      still: 1,
      alt: 'An iPhone asks if Bird radio may follow you. Someone taps No, and the radio plays on as before.',
      draw: (beat) => {
        const asking = beat === 1 || beat === 2;
        return (
          <Phone os="ios">
            <Icon of={Bird} x={44} y={24} size={32} color={C.green} weight={1.8} />
            <Words x={60} y={70} size={11} bold middle>
              Bird radio
            </Words>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => {
              const h = beat === 3 ? [8, 16, 11, 20, 9, 15, 7][i] : [6, 9, 14, 8, 12, 7, 10][i];
              return <Block key={i} x={33 + i * 8} y={88 - h / 2} w={4} h={h} r={2} fill={C.green} />;
            })}
            <Move show={asking} scale={asking ? 1 : 0.85} origin={[60, 58]}>
              <rect width={120} height={250} fill={C.ink} opacity={0.3} />
              <Block x={10} y={21} w={100} h={77} r={12} fill={C.paper} line={C.line} />
              <Words x={60} y={36} size={8.5} bold middle>
                May this app follow
              </Words>
              <Words x={60} y={46.5} size={8.5} bold middle>
                you in other apps?
              </Words>
              <Button x={17} y={54} w={86} h={17} label="No" fill={beat === 2 ? C.blue : C.fill} color={beat === 2 ? C.on : C.ink} size={9} />
              <Button x={17} y={75} w={86} h={17} label="Allow" fill={C.fill} color={C.ink} size={9} />
            </Move>
            <Tap x={84} y={63} on={beat === 2} />
          </Phone>
        );
      },
    },
  },
  {
    id: 'take-card-payments',
    name: 'Take card payments with your phone',
    what: 'A customer holds a card, a phone or a watch to your phone, and the money is paid. You need no card reader.',
    use: 'A piano tuner packs up the tools, types €90, and the customer holds a card to the phone. Done, at the front door.',
    android: { since: 'Android 13', effort: 'library', note: 'That is what Stripe asks for. The phone also needs NFC and Google Play.' },
    ios: { since: 'iOS 15.4', effort: 'library', note: 'From iPhone XS. Payment companies ask for a newer iOS: Stripe’s library needs iOS 16.' },
    how: 'A payment company does the hard part. `@stripe/stripe-terminal-react-native` does it on both phones, and Square has `mobile-payments-sdk-react-native`. Your server makes the payment, and the library shows the “hold your card here” page.',
    trap: 'Apple must say yes first: you ask for one permission to build it and one more to ship it. It works only in some countries. On Android it stops when developer options are on, so your own test phone may say no.',
    docs: [
      { title: 'Apple: Tap to Pay on iPhone', url: 'https://developer.apple.com/tap-to-pay/' },
      { title: 'Apple: in which countries, with which companies', url: 'https://developer.apple.com/tap-to-pay/regions/' },
      { title: 'Apple design: Tap to Pay on iPhone', url: 'https://developer.apple.com/design/human-interface-guidelines/tap-to-pay-on-iphone' },
      { title: 'Stripe Terminal for React Native', url: 'https://github.com/stripe/stripe-terminal-react-native' },
    ],
    refs: [
      { title: 'Stripe: which phones can do it, and how it goes', url: 'https://docs.stripe.com/terminal/payments/setup-reader/tap-to-pay' },
      { title: 'Shopify: sell anywhere in the shop with a phone', url: 'https://www.shopify.com/pos/tap-to-pay' },
      { title: 'Square: get paid with only an iPhone', url: 'https://squareup.com/us/en/payments/tap-to-pay' },
      { title: 'SumUp: hairdressers, markets and taxis use it', url: 'https://www.sumup.com/en-us/tap-to-pay/' },
    ],
    seenIn: ['Square', 'Shopify POS', 'SumUp Business'],
    words: 'Tap to Pay on iPhone Android contactless card reader terminal POS point of sale NFC ProximityReader Stripe Terminal Square SoftPOS merchant',
    hidden: true,
    apps: ['money', 'shopping', 'food'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A phone shows 90 euros for a piano tuner. A hand brings a bank card close to the phone, waves go between them, and the phone says paid.',
      draw: (beat) => {
        const near = beat === 2;
        const paid = beat === 3;
        return (
          <>
            <Phone os="ios" cx={101}>
              <Icon of={Piano} x={12} y={21} size={16} color={C.violet} />
              <Words x={34} y={33} size={9} bold>
                Piano tuned
              </Words>
              <Words x={60} y={64} size={25} bold middle>
                €90
              </Words>
              <Move show={!paid}>
                <Block x={12} y={76} w={96} h={22} r={11} fill={beat === 0 ? C.blue : C.fill} />
                <Move show={beat === 0}>
                  <Words x={60} y={90.5} size={9.5} bold color={C.on} middle>
                    Get paid
                  </Words>
                </Move>
                <Move show={beat > 0}>
                  <Icon of={Nfc} x={19} y={80.5} size={13} color={C.blue} />
                  <Words x={66} y={90.5} size={8.5} bold color={C.blue} middle>
                    Hold card here
                  </Words>
                </Move>
              </Move>
              <Move show={paid} scale={paid ? 1 : 0.5} origin={[60, 87]}>
                <Block x={12} y={76} w={96} h={22} r={11} fill={C.green} />
                <Icon of={Check} x={30} y={80} size={14} color={C.on} weight={3} />
                <Words x={68} y={90.8} size={10} bold color={C.on} middle>
                  Paid
                </Words>
              </Move>
              <Tap x={98} y={90} on={beat === 0} />
            </Phone>
            <g fill="none" stroke={C.blue} strokeWidth={3.5} strokeLinecap="round" style={{ opacity: near ? 1 : 0, transition: 'opacity .3s' }}>
              <path d="M178 62 Q171 78 178 94" />
              <path d="M168 54 Q157 78 168 102" />
            </g>
            <Move x={near ? 0 : beat === 1 ? 40 : 110} show={beat > 0} rotate={near ? -6 : 0} origin={[226, 78]} ms={600}>
              <Block x={186} y={50} w={84} h={54} r={7} fill={C.amber} />
              <Block x={195} y={66} w={15} h={12} r={3} fill={C.paper} />
              <Lines x={195} y={88} w={[42, 26]} h={4} color={C.paper} />
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'store-events',
    name: 'A card in the store for your event',
    what: 'A contest or a big update gets its own picture card in the store, with a date. “Open” leads to the right page in your app.',
    use: 'A bird counting app: for one weekend a card in the store says “Count the owls”, and it opens the counting page.',
    android: { since: 'Any version', effort: 'js', note: 'For all games. Other apps must meet Google’s rules for it.' },
    ios: { since: 'iOS 15', effort: 'js', note: 'Called **In-App Events**.' },
    how: 'You make the card in App Store Connect or in the Play Console, not in your code. Give it a deep link, and open the right page with `Linking` from React Native. Apple also has an API for the texts and dates, so your agent can fill them in.',
    trap: 'People at Apple check every card. It runs for 31 days at most, and shows up to 14 days before the start. A lower price or a daily task doesn’t count as an event. Somebody new installs the app first, so test the link after a new install too.',
    docs: [
      { title: 'Apple: In-App Events', url: 'https://developer.apple.com/app-store/in-app-events/' },
      { title: 'Apple docs: the API for events', url: 'https://developer.apple.com/documentation/appstoreconnectapi/app-events' },
      { title: 'Google Play: promotional content', url: 'https://support.google.com/googleplay/android-developer/answer/12929944' },
      { title: 'React Native docs: Linking', url: 'https://reactnative.dev/docs/linking' },
    ],
    refs: [
      { title: 'Spreadcast: what Duolingo and Carrot Weather did', url: 'https://spreadcast.app/resources/mobile-app-marketing-examples' },
      { title: 'AppLaunchFlow: a real Duolingo card, and the sizes', url: 'https://www.applaunchflow.com/blog/app-store-in-app-events-guide-2026' },
    ],
    seenIn: ['Duolingo', 'Carrot Weather'],
    words: 'in-app events App Store event card promotional content LiveOps Play Console App Store Connect challenge premiere major update deep link marketing ASO',
    hidden: true,
    apps: ['games', 'learning', 'fitness', 'tools'],
    variants: [
      { name: 'A challenge', about: 'People reach a goal before the end, and get a small prize. Duolingo did it with puzzle pieces for lessons.' },
      { name: 'A big update', about: 'For a large new part of the app, not for small fixes. Carrot Weather did it.' },
      { name: 'Something live', about: 'Everybody is there at the same time, like a game night or a concert.' },
    ],
    picture: {
      beats: 4,
      still: 0,
      alt: 'A page in the app store shows a night card with a bird and the words Count the owls. A finger taps Open, and the app opens right on the counting page, where the number goes up.',
      draw: (beat) => {
        const open = beat >= 2;
        return (
          <>
            <Phone os="ios" cx={98}>
              <Block x={8} y={20} w={104} h={54} r={9} fill={C.night} />
              <circle cx={94} cy={34} r={7} fill={C.amber} />
              <path d="M8 64 Q40 54 66 63 T112 58 V74 H8 Z" fill={C.green} />
              <Icon of={Bird} x={17} y={27} size={32} color={C.onNight} />
              <Words x={10} y={87} size={9.5} bold>
                Count the owls
              </Words>
              <Words x={10} y={98} size={8} color={C.soft}>
                Challenge
              </Words>
              <Button x={82} y={80} w={30} h={17} label="Open" size={8.5} />
              <Tap x={103} y={94} on={beat === 1} />
              <Move show={open} scale={open ? 1 : 0.7} origin={[97, 88]}>
                <rect width={120} height={250} fill={C.paper} />
                <AppBar title="Owls tonight" />
                <Icon of={Bird} x={14} y={42} size={40} color={C.violet} />
                <Words x={84} y={74} size={34} bold middle color={C.violet}>
                  {beat === 3 ? 3 : 0}
                </Words>
                <Button x={10} y={84} w={100} h={17} label="I see one" size={9} fill={C.violet} />
              </Move>
              <Tap x={98} y={96} on={beat === 3} />
            </Phone>
            <Block x={208} y={44} w={56} h={56} r={9} fill={C.paper} line={C.line} />
            <path d="M208 60 V53 A9 9 0 0 1 217 44 H255 A9 9 0 0 1 264 53 V60 Z" fill={C.rose} />
            <Words x={236} y={88} size={22} bold middle>
              2
            </Words>
            <Words x={236} y={118} size={10} bold middle>
              days only
            </Words>
            <Words x={236} y={132} size={9} middle color={C.soft}>
              {open ? 'in the app' : 'in the store'}
            </Words>
          </>
        );
      },
    },
  },
];
