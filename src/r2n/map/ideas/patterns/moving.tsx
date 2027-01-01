import { Amphora, Bird, Droplet, Flower2, Frown, Heart, Laugh, Leaf, Lock, MessageCircle, Mic, PartyPopper, Pause, Play, Reply, Search, Send, Soup, ThumbsUp, Trash2, User, Waves, Wine, X, Check, FastForward, Sailboat } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { AppBar, Bar, Block, Button, C, Frame, Icon, Lines, Move, Phone, Photo, SCREEN, Tag, Tap, Words } from '../../pic';
import type { Idea } from '../../types';

/** Shows its children only inside the given boxes. */
function Clip({ boxes, children }: { boxes: { x: number; y: number; w: number; h: number; r?: number }[]; children: ReactNode }) {
  const id = useId();
  return (
    <g>
      <clipPath id={id}>
        {boxes.map(({ x, y, w, h, r = 3 }, i) => (
          <rect key={i} x={x} y={y} width={w} height={h} rx={r} />
        ))}
      </clipPath>
      <g clipPath={`url(#${id})`}>{children}</g>
    </g>
  );
}
/** A label beside a phone that shows only on some beats. */
function Say({ x, y, on, children, sub, end }: { x: number; y: number; on: boolean; children: string; sub?: string; end?: boolean }) {
  return (
    <Move show={on} y={on ? 0 : 6}>
      <Tag x={x} y={y} sub={sub} end={end}>
        {children}
      </Tag>
    </Move>
  );
}

/** The grey shapes of a page that loads: two rows of a square and two lines. */
const BONES = [0, 1].flatMap((row) => [
  { x: 10, y: 54 + row * 28, w: 22, h: 22, r: 5 },
  { x: 38, y: 57 + row * 28, w: 58, h: 6 },
  { x: 38, y: 67 + row * 28, w: 38, h: 5 },
]);

export const ideas: Idea[] = [
  {
    id: 'bottom-tabs',
    name: 'Tabs at the bottom',
    what: 'A row of three to five buttons at the bottom. Each one opens its own part of the app and remembers where you were in it.',
    use: 'A plant-care app: the Water tab shows a small “3” for the plants that are thirsty today.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: 'The glass bar that shrinks when you scroll needs iOS 26.' },
    how: 'A native bar: `createNativeBottomTabNavigator` from `@react-navigation/bottom-tabs/unstable`, `NativeTabs` in Expo Router, or `react-native-bottom-tabs`. A bar drawn in JS: `createBottomTabNavigator`.',
    trap: 'A native bar moves and looks like the phone, but you only get the shapes the phone allows. Android’s own bar holds five tabs at most. A JS bar can look like anything, but it won’t turn to glass on iOS 26.',
    unsure: 'React Navigation still calls its native tabs “unstable”, so option names may change in a later version.',
    docs: [
      { title: 'React Navigation: native bottom tabs', url: 'https://reactnavigation.org/docs/native-bottom-tab-navigator' },
      { title: 'React Navigation: bottom tabs drawn in JS', url: 'https://reactnavigation.org/docs/bottom-tab-navigator' },
      { title: 'Expo docs: native tabs', url: 'https://docs.expo.dev/router/advanced/native-tabs/' },
      { title: 'Apple docs: tab bars', url: 'https://developer.apple.com/design/human-interface-guidelines/tab-bars' },
      { title: 'Android docs: navigation bar', url: 'https://developer.android.com/develop/ui/compose/components/navigation-bar' },
    ],
    refs: [
      { title: 'Apple talk: the new design, with tabs made of glass', url: 'https://developer.apple.com/videos/play/wwdc2025/356/' },
      { title: 'Liquid Glass Design: the tab bars of Spotify and Apple Music', url: 'https://liquidglassdesign.com/blog/spotify-liquid-glass' },
    ],
    seenIn: ['Apple Music', 'Spotify'],
    words: 'bottom tabs tab bar bottom navigation UITabBarController BottomNavigationView NavigationBar native tabs NativeTabs tabBarBadge badge minimize search tab',
    apps: ['social', 'shopping', 'food', 'media'],
    variants: [
      { name: 'Glass bar that shrinks', about: 'iOS 26 draws the bar as glass. While you scroll down it can shrink to one button: `tabBarMinimizeBehavior`.', only: 'ios' },
      { name: 'Search as its own button', about: 'A round search button sits apart on the right and opens a search field. `tabBarRole: "search"`, iOS 26.1 and up.', only: 'ios' },
      { name: 'A number on a tab', about: 'A small red dot or number, like “3” new messages. `tabBarBadge` sets it in the native bar and in the JS bar.' },
      { name: 'A big button in the middle', about: 'A round “+” that stands out, to post or to scan. Draw it in a JS bar. iOS 27 can set one native tab apart: `tabBarRole: "prominent"`.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A plant app with a glass bar of three tabs at the bottom, one with a small 3. A finger taps it and its page opens. Then the list scrolls and the bar shrinks to one round button.',
      draw: (beat) => {
        const water = beat >= 1;
        const small = beat === 2;
        return (
          <Phone os="ios" view="bottom" bare>
            <Move y={small ? -34 : 0} ms={700}>
              <Move show={!water}>
                <Words x={10} y={154} size={8} bold>
                  My plants
                </Words>
                {[0, 1, 2, 3].map((i) => (
                  <g key={i}>
                    <Block x={10 + (i % 2) * 52} y={160 + Math.floor(i / 2) * 26} w={48} h={22} r={6} fill={C.green} opacity={0.25 + (i % 3) * 0.15} />
                    <Icon of={Leaf} x={29 + (i % 2) * 52} y={166 + Math.floor(i / 2) * 26} size={10} color={C.green} />
                  </g>
                ))}
              </Move>
              <Move show={water}>
                <Words x={10} y={154} size={8} bold>
                  Water today
                </Words>
                {[0, 1, 2, 3].map((i) => (
                  <g key={i}>
                    <circle cx={20} cy={170 + i * 22} r={8} fill={C.blue} opacity={0.18} />
                    <Icon of={Droplet} x={15} y={165 + i * 22} size={10} color={C.blue} />
                    <Lines x={34} y={166 + i * 22} w={[50, 30]} gap={6} />
                  </g>
                ))}
              </Move>
            </Move>
            <Block x={8} y={219} w={small ? 24 : 80} h={24} r={12} fill={C.paper} line={C.line} opacity={0.94} />
            <Move x={small ? -5 : water ? 26 : 0} ms={450}>
              <Block x={13} y={222} w={24} h={18} r={9} fill={C.blue} opacity={0.16} />
            </Move>
            <Move show={!small}>
              <Icon of={Leaf} x={19} y={225} size={12} color={water ? C.soft : C.blue} />
              <Icon of={User} x={71} y={225} size={12} color={C.soft} />
            </Move>
            <Move x={small ? -31 : 0} ms={450}>
              <Icon of={Droplet} x={45} y={225} size={12} color={water ? C.blue : C.soft} />
              <circle cx={57} cy={224} r={4.6} fill={C.rose} />
              <Words x={57} y={226.4} size={6.5} bold color={C.on} middle>
                3
              </Words>
            </Move>
            <circle cx={102} cy={231} r={12} fill={C.paper} stroke={C.line} opacity={0.94} />
            <Icon of={Search} x={96} y={225} size={12} color={C.soft} />
            <Tap x={51} y={231} on={beat === 1} />
            <Move y={small ? -30 : 0} ms={700}>
              <Tap x={74} y={200} on={small} />
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'swipe-row',
    name: 'Swipe a row to delete or archive',
    what: 'You slide a row sideways. A coloured button shows under it, and a long swipe does the action at once.',
    use: 'A bakery’s order list: swipe left to throw out an order, swipe right to mark it as baked.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`ReanimatedSwipeable` from `react-native-gesture-handler`. `renderLeftActions` and `renderRightActions` draw the buttons under the row. The long swipe that acts at once is not built in: you or your agent add it.',
    trap: 'The row must not fight the list: a sideways move swipes, an up move scrolls. Screen readers can’t swipe, so give the same actions with `accessibilityActions`. Close an open row when another one opens.',
    docs: [
      { title: 'Gesture Handler: ReanimatedSwipeable', url: 'https://docs.swmansion.com/react-native-gesture-handler/docs/components/reanimated_swipeable' },
      { title: 'React Native docs: accessibility actions', url: 'https://reactnative.dev/docs/accessibility#accessibility-actions' },
      { title: 'Apple docs: swipe actions', url: 'https://developer.apple.com/documentation/uikit/uiswipeactionsconfiguration' },
      { title: 'Android docs: ItemTouchHelper', url: 'https://developer.android.com/reference/androidx/recyclerview/widget/ItemTouchHelper' },
    ],
    refs: [
      { title: 'Apple help: a short or a long swipe in Mail', url: 'https://support.apple.com/guide/iphone/organize-email-in-mailboxes-iph376ef8aa3/ios' },
      { title: 'Gmail help: pick what each swipe does', url: 'https://support.google.com/mail/answer/6562?hl=en&co=GENIE.Platform%3DiOS' },
    ],
    seenIn: ['Apple Mail', 'Gmail'],
    words: 'swipe to delete swipe actions Swipeable ReanimatedSwipeable leading trailing UISwipeActionsConfiguration ItemTouchHelper SwipeToDismissBox archive row',
    apps: ['chat', 'work', 'shopping'],
    variants: [
      { name: 'Buttons on one side', about: 'Swipe left to show one or two buttons, then tap one. Safer for “Delete”, because it needs a second step.' },
      { name: 'Swipe from both sides', about: 'Swipe right to archive, swipe left to delete, each with its own colour. Common in mail apps.' },
      { name: 'Long swipe acts at once', about: 'Pull far enough and it acts without a tap. Fast, so pair it with an Undo message.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A list of bakery orders. A finger pulls one row to the left and a red bin shows under it. A long pull removes the row and the rows below move up.',
      draw: (beat) => {
        const pull = [0, -36, -54, -54][beat];
        const rows = ['Rye loaf', 'Croissants', 'Lemon tart', 'Bagels'];
        return (
          <Phone os="android">
            <AppBar title="Orders" />
            {rows.map((name, i) => {
              const swiped = i === 1;
              const up = i > 1 && beat === 3 ? -24 : 0;
              return (
                <Move key={name} y={up} show={!(swiped && beat === 3)} ms={500}>
                  {swiped && (
                    <g>
                      <Block x={0} y={36} w={SCREEN.w} h={22} r={0} fill={C.rose} />
                      <Move x={beat >= 2 ? -45 : 0} scale={beat >= 2 ? 1.3 : 1} origin={[105, 47]} ms={500}>
                        <Icon of={Trash2} x={99} y={41} size={12} color={C.on} />
                      </Move>
                    </g>
                  )}
                  <Move x={swiped ? pull : 0} show={!(swiped && beat >= 2)} ms={500}>
                    <Block x={0} y={12 + i * 24} w={SCREEN.w} h={22} r={0} fill={C.paper} />
                    <circle cx={14} cy={23 + i * 24} r={5} fill={[C.amber, C.violet, C.green, C.sky][i]} />
                    <Words x={24} y={22 + i * 24} size={7} bold>
                      {name}
                    </Words>
                    <Lines x={24} y={26 + i * 24} w={[44]} h={3} />
                    <Block x={8} y={34.6 + i * 24} w={104} h={0.6} r={0} fill={C.line} />
                  </Move>
                </Move>
              );
            })}
            <Move x={[0, -36, -62, -62][beat]} ms={500}>
              <Tap x={92} y={47} on={beat === 1 || beat === 2} />
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'swipe-reply',
    name: 'Swipe a message to answer it',
    what: 'You pull one message sideways and let go. It jumps into the box where you type, so all can see what you answer.',
    use: 'A chat for a big house: ten people talk at once. Swipe “Who has the key?” and your “Me!” sticks to that question.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`ReanimatedSwipeable` from `react-native-gesture-handler`: draw the arrow in `renderLeftActions`. In `onSwipeableWillOpen`, keep the message as the quote and call `close()`. Or take `react-native-gifted-chat`, where you turn it on with `reply.swipe`.',
    trap: 'Nobody sees this swipe, so put “Reply” in the menu too, for when people hold a message. Screen readers need that as well. A swipe that starts at the edge of the screen means Back, so don’t fight it. Give a small X to drop the quote.',
    docs: [
      { title: 'Gesture Handler: ReanimatedSwipeable', url: 'https://docs.swmansion.com/react-native-gesture-handler/docs/components/reanimated_swipeable/' },
      { title: 'react-native-gifted-chat', url: 'https://github.com/FaridSafi/react-native-gifted-chat' },
      { title: 'React Native docs: accessibility actions', url: 'https://reactnative.dev/docs/accessibility#accessibility-actions' },
    ],
    refs: [
      { title: 'Telegram: swipe left on a message for a quick reply', url: 'https://telegram.org/blog/themes-accounts' },
      { title: 'Tom’s Guide: the swipe in WhatsApp and Apple Messages', url: 'https://www.tomsguide.com/how-to/how-to-quick-reply-in-ios-messages' },
      { title: 'Stream: a chat kit where a swipe to the right answers', url: 'https://getstream.io/chat/docs/sdk/react-native/guides/message-customization/' },
    ],
    seenIn: ['WhatsApp', 'Telegram', 'Signal', 'Apple Messages'],
    words: 'swipe to reply quote quoted message reply gesture chat bubble thread ReanimatedSwipeable gifted chat',
    apps: ['chat', 'social', 'work'],
    variants: [
      { name: 'Swipe to the right', about: 'The arrow comes in from the left. WhatsApp, Signal and Apple Messages do it this way.' },
      { name: 'Swipe to the left', about: 'The arrow comes in from the right. Telegram does it this way, so a swipe to the right stays free for Back.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A finger pulls the message “Who has the key?” to the right and an arrow shows. The message jumps above the text box. The answer “Me!” is sent with the question inside it.',
      draw: (beat) => {
        const pulled = beat === 1;
        const quoted = beat === 2;
        const sent = beat === 3;
        return (
          <Phone os="android" view="bottom" bare>
            <Move y={sent ? -27 : 0} ms={550}>
              <Move show={pulled} scale={pulled ? 1 : 0.4} origin={[18, 160]}>
                <circle cx={18} cy={160} r={9} fill={C.green} />
                <Icon of={Reply} x={12} y={154} size={12} color={C.on} />
              </Move>
              <Move x={pulled ? 26 : 0}>
                <Block x={8} y={150} w={80} h={20} r={9} fill={pulled || quoted ? C.green : C.fill} />
                <Words x={15} y={163} size={8} bold color={pulled || quoted ? C.on : C.ink}>
                  Who has the key?
                </Words>
              </Move>
              <Block x={8} y={174} w={64} h={18} r={9} />
              <Lines x={15} y={181} w={[48]} />
            </Move>
            <Move show={quoted} y={quoted ? 0 : 14}>
              <Block x={8} y={195} w={104} h={19} r={5} fill={C.fill} />
              <Block x={8} y={195} w={3} h={19} r={1.5} fill={C.green} />
              <Words x={16} y={207.5} size={8}>
                Who has the key?
              </Words>
              <Icon of={X} x={99} y={200} size={9} color={C.soft} />
            </Move>
            <Move show={sent} y={sent ? 0 : 24} ms={550}>
              <Block x={26} y={171} w={86} h={39} r={9} fill={C.blue} />
              <Block x={31} y={176} w={76} h={15} r={4} fill={C.paper} />
              <Block x={31} y={176} w={3} h={15} r={1.5} fill={C.green} />
              <Words x={38} y={186} size={7.5}>
                Who has the key?
              </Words>
              <Words x={33} y={203} size={9} bold color={C.on}>
                Me!
              </Words>
            </Move>
            <Block x={8} y={218} w={84} h={22} r={11} fill={C.fill} line={C.line} />
            <Words x={18} y={232} size={8} bold={quoted} color={quoted ? C.ink : C.soft}>
              {quoted ? 'Me!' : 'Message'}
            </Words>
            <circle cx={104} cy={229} r={10} fill={C.blue} />
            <Icon of={Send} x={98.5} y={223.5} size={11} color={C.on} />
            <Move x={pulled ? 26 : 0}>
              <Tap x={80} y={172} on={beat <= 1} />
            </Move>
            <Tap x={104} y={231} on={quoted} />
          </Phone>
        );
      },
    },
  },
  {
    id: 'pull-to-refresh',
    name: 'Pull down to load new things',
    what: 'At the top of a list you pull down. A spinner shows while the app fetches, then new items appear on top.',
    use: 'A tide-times app: pull down on the beach page and the next high tide slides in at the top.',
    android: { since: 'Any version', effort: 'js' },
    ios: { since: 'Any version', effort: 'js' },
    how: '`RefreshControl` is built in. Pass it as `refreshControl` to a `ScrollView`, or give a `FlatList` the props `onRefresh` and `refreshing`. Set `refreshing` back to `false` when the fetch ends.',
    trap: 'If `refreshing` never goes back to `false`, the spinner turns forever. Under a see-through header the Android spinner can hide: move it with `progressViewOffset`. Colours differ: `colors` on Android, `tintColor` on iOS.',
    docs: [
      { title: 'React Native docs: RefreshControl', url: 'https://reactnative.dev/docs/refreshcontrol' },
      { title: 'Android docs: swipe to refresh', url: 'https://developer.android.com/develop/ui/views/touch-and-input/swipe/add-swipe-interface' },
      { title: 'Apple docs: UIRefreshControl', url: 'https://developer.apple.com/documentation/uikit/uirefreshcontrol' },
    ],
    refs: [
      { title: 'Gmail help: swipe down to get new mail', url: 'https://support.google.com/mail/answer/6383854?hl=en&co=GENIE.Platform%3DAndroid' },
      { title: 'Dam It!: who made it first, and the regret later', url: 'https://dam-it.io/blog/pull-to-refresh-loren-brichter-regret' },
    ],
    seenIn: ['Gmail'],
    words: 'pull to refresh RefreshControl onRefresh refreshing SwipeRefreshLayout PullToRefreshBox UIRefreshControl spinner reload',
    apps: ['social', 'news', 'chat'],
    variants: [
      { name: 'Circle over the list', about: 'A round spinner slides down on top of the content. The list itself stays still.', only: 'android' },
      { name: 'Spinner above the list', about: 'The whole list moves down, and the spinner turns in the gap above it.', only: 'ios' },
      { name: 'Your own drawing', about: 'A wave or a small mascot that fills up as you pull. More work: Reanimated and your own scroll handler.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A list of tides. A finger pulls it down and a spinner shows in the gap. Then a new tide row slides in at the top, marked in yellow.',
      draw: (beat) => {
        const down = [0, 26, 18, 22][beat];
        return (
          <>
            <Phone os="ios" cx={104}>
              <AppBar title="Tides" />
              <Move show={beat === 1 || beat === 2} rotate={beat === 2 ? 135 : 0} origin={[60, 43]} ms={800}>
                {Array.from({ length: 8 }, (_, i) => {
                  const a = (i * Math.PI) / 4;
                  return (
                    <line key={i} x1={60 + Math.cos(a) * 3.5} y1={43 + Math.sin(a) * 3.5} x2={60 + Math.cos(a) * 7.5} y2={43 + Math.sin(a) * 7.5} stroke={C.soft} strokeWidth={2} strokeLinecap="round" opacity={0.3 + i * 0.09} />
                  );
                })}
              </Move>
              <Move y={down} ms={600}>
                {['Low tide 08:10', 'High tide 14:20', 'Low tide 20:35', 'High tide 02:50'].map((text, i) => (
                  <g key={text}>
                    <Block x={8} y={34 + i * 22} w={104} h={18} r={6} fill={C.fill} />
                    <Icon of={Waves} x={13} y={37.5 + i * 22} size={11} color={C.sky} />
                    <Words x={30} y={45.5 + i * 22} size={7}>
                      {text}
                    </Words>
                  </g>
                ))}
              </Move>
              <Move show={beat === 3} scale={beat === 3 ? 1 : 0.9} origin={[60, 34]}>
                <Block x={8} y={34} w={104} h={18} r={6} fill={C.amber} />
                <Icon of={Waves} x={13} y={37.5} size={11} color={C.on} />
                <Words x={30} y={45.5} size={7} bold color={C.on}>
                  High tide 15:05
                </Words>
              </Move>
              <Move y={beat === 1 ? 26 : 0} ms={600}>
                <Tap x={86} y={40} on={beat === 1} hold />
              </Move>
            </Phone>
            <Say x={210} y={78} on={beat === 1} sub="and let go">
              Pull down
            </Say>
            <Say x={210} y={78} on={beat === 2} sub="the app asks">
              Loading
            </Say>
            <Say x={210} y={78} on={beat === 3} sub="on top">
              1 new tide
            </Say>
          </>
        );
      },
    },
  },
  {
    id: 'photo-carousel',
    name: 'Photos you swipe sideways',
    what: 'A row of photos you flick left and right, one at a time. Dots under it show where you are.',
    use: 'A cabin rental app: you flick through the rooms, and the next photo peeks in at the edge, so you know there is more.',
    android: { since: 'Any version', effort: 'js' },
    ios: { since: 'Any version', effort: 'js' },
    how: 'A horizontal `FlatList` with `pagingEnabled`, or `snapToInterval` when the next photo should peek in. Read the page in `onMomentumScrollEnd` for the dots. Fancy effects: `react-native-reanimated-carousel`. Native pages: `react-native-pager-view`.',
    trap: 'A sideways swipe inside a list that scrolls up and down must not steal the scroll. A swipe that starts at the edge of the screen may go back a page instead. Screen readers need buttons, or the “adjustable” role, to change photo.',
    docs: [
      { title: 'React Native docs: pagingEnabled', url: 'https://reactnative.dev/docs/scrollview#pagingenabled' },
      { title: 'react-native-reanimated-carousel', url: 'https://github.com/dohooo/react-native-reanimated-carousel' },
      { title: 'react-native-pager-view', url: 'https://github.com/callstack/react-native-pager-view' },
      { title: 'Android docs: pager', url: 'https://developer.android.com/develop/ui/compose/layouts/pager' },
      { title: 'Apple docs: UIPageControl', url: 'https://developer.apple.com/documentation/uikit/uipagecontrol' },
    ],
    words: 'carousel slider gallery pager paging pagingEnabled snapToInterval ViewPager2 HorizontalPager UIPageControl page dots',
    apps: ['shopping', 'travel', 'social'],
    variants: [
      { name: 'One photo fills the width', about: 'Each photo is as wide as the screen and snaps in place. `pagingEnabled` does it.' },
      { name: 'The next photo peeks in', about: 'Photos narrower than the screen, so a bit of the next one shows. `snapToInterval` and some padding.' },
      { name: 'Plays by itself', about: 'Slides change every few seconds, like a shop banner. Stop when a finger touches it or a screen reader is on.' },
      { name: 'Dots or a counter', about: 'Dots for a few photos. A counter like “3 / 12” when there are many.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A cabin photo fills most of the width and the next one peeks in at the right. A finger drags left, the next photo snaps in, and the dot under it moves along.',
      draw: (beat) => {
        const shift = [0, -34, -98, -196][beat];
        const page = [0, 0, 1, 2][beat];
        const skies = [C.sky, C.amber, C.violet, C.rose];
        return (
          <Phone os="android">
            <AppBar title="Cabins" />
            <Move x={shift} ms={beat === 1 ? 500 : 650}>
              {skies.map((sky, i) => (
                <Photo key={i} x={10 + i * 98} y={34} w={92} h={50} r={8} sky={sky} land={i % 2 ? C.blue : C.green} />
              ))}
            </Move>
            {[0, 1, 2, 3].map((i) => (
              <Block key={i} x={44 + i * 9 + (i > page ? 6 : 0)} y={90} w={i === page ? 12 : 5} h={5} r={2.5} fill={i === page ? C.green : C.line} />
            ))}
            <Words x={10} y={105} size={7} bold>
              {['Pine room', 'Pine room', 'Lake view', 'Attic'][beat]}
            </Words>
            <Move x={beat === 1 ? -34 : 0} ms={500}>
              <Tap x={88} y={60} on={beat === 1} />
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'pinch-zoom',
    name: 'Pinch a photo to zoom in',
    what: 'Two fingers pull a photo bigger. A double tap jumps in, and a swipe down closes it.',
    use: 'A museum guide: pinch a painting to see the brush strokes, then swipe down to go back to the room.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: 'A `ScrollView` with `maximumZoomScale` can zoom too, on iOS only.' },
    how: '`react-native-zoom-toolkit`: `ResumableZoom` for one photo, `Gallery` for a row of them, with a callback when you pull down. Or build it with `usePinchGesture` from `react-native-gesture-handler` and Reanimated.',
    trap: 'Gestures fight: when the photo is zoomed, a swipe must move it, not go to the next photo or close the viewer. Huge photos eat memory on cheap Android phones. The Android back button must close the viewer too.',
    docs: [
      { title: 'React Native Zoom Toolkit', url: 'https://glazzes.github.io/react-native-zoom-toolkit/' },
      { title: 'Gesture Handler: pinch gesture', url: 'https://docs.swmansion.com/react-native-gesture-handler/docs/gestures/use-pinch-gesture' },
      { title: 'Android docs: drag and scale', url: 'https://developer.android.com/develop/ui/views/touch-and-input/gestures/scale' },
      { title: 'Apple docs: pinch gestures', url: 'https://developer.apple.com/documentation/uikit/uipinchgesturerecognizer' },
    ],
    words: 'pinch to zoom zoom double tap image viewer lightbox gallery usePinchGesture ScaleGestureDetector UIPinchGestureRecognizer maximumZoomScale',
    apps: ['social', 'shopping', 'chat'],
    variants: [
      { name: 'Snaps back when you let go', about: 'The photo grows under your fingers and jumps back when you let go. Good for a quick look inside a feed.' },
      { name: 'Stays zoomed', about: 'The photo keeps its size and you move around in it. Good for a full-screen viewer, a floor plan or a document.' },
      { name: 'Swipe down to close', about: 'Pull the photo down and it shrinks back into the page you came from. Common in photo and chat apps.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A painting in a dark viewer. Two fingers move apart and the painting grows. Then a finger pulls it down, it shrinks, and the room page shows behind it.',
      draw: (beat) => {
        const pinch = beat === 1 || beat === 2;
        const far = beat === 2 ? 1 : beat === 1 ? 0.25 : 0;
        return (
          <Phone os="ios" wall="dark" bare>
            {[0, 1, 2, 3].map((i) => (
              <Block key={i} x={8 + (i % 2) * 54} y={14 + Math.floor(i / 2) * 48} w={50} h={42} r={6} fill={[C.violet, C.green, C.amber, C.rose][i]} opacity={0.7} />
            ))}
            <Move show={beat !== 3} ms={500}>
              <Block x={0} y={0} w={SCREEN.w} h={SCREEN.h} r={0} fill={C.night} />
              <Icon of={X} x={8} y={8} size={11} color={C.onNight} />
              <Words x={112} y={16} size={6.5} color={C.onNight} end>
                2 / 9
              </Words>
            </Move>
            <Move scale={beat === 2 ? 2 : beat === 3 ? 0.46 : 1} x={beat === 3 ? -27 : 0} y={beat === 3 ? 28 : 0} origin={[60, 55]} ms={650}>
              <Photo x={6} y={28} w={108} h={54} r={beat === 3 ? 6 : 2} sky={C.amber} land={C.violet} />
            </Move>
            <Move x={-6 - far * 24} y={6 + far * 18} ms={650}>
              <Tap x={60} y={55} on={pinch} />
            </Move>
            <Move x={6 + far * 24} y={-6 - far * 18} ms={650}>
              <Tap x={60} y={55} on={pinch} />
            </Move>
            <Move y={beat === 3 ? 26 : 0} ms={650}>
              <Tap x={40} y={58} on={beat === 3} />
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'swipe-cards',
    name: 'Swipe cards left or right',
    what: 'A stack of cards. You throw the top one right for yes or left for no, and the next one comes up.',
    use: 'A dog shelter app: swipe right on a dog to ask for a walk with it, swipe left to meet the next one.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`rn-swiper-list` gives you the stack. Or build it: `usePanGesture` from `react-native-gesture-handler` moves and turns the card with Reanimated, and a fast flick throws it away.',
    trap: 'Add yes and no buttons too: some people can’t swipe, and screen readers need them. Load the next photos early, or the new card shows up empty. Keep two or three cards on screen, not the whole pile, or cheap Android phones stutter.',
    unsure: 'Libraries for this are small and update rarely. `rn-swiper-list` had its last release in October 2025. Gesture Handler and Reanimated are well kept.',
    docs: [
      { title: 'rn-swiper-list', url: 'https://github.com/Skipperlla/rn-swiper-list' },
      { title: 'Gesture Handler: pan gesture', url: 'https://docs.swmansion.com/react-native-gesture-handler/docs/gestures/use-pan-gesture' },
      { title: 'Reanimated docs', url: 'https://docs.swmansion.com/react-native-reanimated/' },
    ],
    refs: [
      { title: 'Built In: how a deck of cards gave Tinder the swipe', url: 'https://builtin.com/articles/tinder-swipe-design' },
      { title: 'WTOP: what the makers of Tinder had in mind', url: 'https://wtop.com/national/2024/02/before-swipe-right-swipe-left-see-what-tinders-inventors-had-in-mind/' },
    ],
    seenIn: ['Tinder'],
    words: 'swipe cards card stack deck swiper flash cards dating like dislike pan gesture fling throw',
    apps: ['social', 'learning', 'shopping'],
    variants: [
      { name: 'Yes or no', about: 'Right is yes, left is no. A stamp fades in while you drag, so you know what will happen.' },
      { name: 'Up for a third choice', about: 'Swipe up for a big yes, or to save the card for later.' },
      { name: 'Turn it, then swipe', about: 'Flash cards: tap to turn the card over, then swipe for “I knew it” or “again”.' },
      { name: 'Bring the last card back', about: 'A button undoes the last swipe, for the card you threw away by mistake.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A card with a dog photo. A finger drags it right, it tilts, and a green heart shows. It flies away and the next dog comes up. That card goes left with a red cross.',
      draw: (beat) => {
        const first = [
          { x: 0, r: 0 },
          { x: 24, r: 9 },
          { x: 84, r: 14 },
          { x: 84, r: 14 },
        ][beat];
        const second = beat === 3 ? { x: -24, r: -9 } : { x: 0, r: 0 };
        const card = (name: string, sky: string, land: string, stamp: ReactNode) => (
          <g>
            <Block x={14} y={18} w={92} h={74} r={9} fill={C.paper} line={C.line} />
            <Photo x={18} y={22} w={84} h={52} r={6} sky={sky} land={land} />
            <Words x={20} y={86} size={8} bold>
              {name}
            </Words>
            {stamp}
          </g>
        );
        return (
          <Phone os="android" bare>
            <Move show={beat >= 2} scale={0.92} origin={[60, 92]}>
              {card('Mochi', C.violet, C.amber, null)}
            </Move>
            <Move x={second.x} rotate={second.r} scale={beat >= 2 ? 1 : 0.92} origin={[60, 110]} ms={550}>
              {card(
                'Pepper',
                C.amber,
                C.green,
                <Move show={beat === 3}>
                  <circle cx={88} cy={34} r={9} fill={C.rose} />
                  <Icon of={X} x={82.5} y={28.5} size={11} color={C.on} weight={3} />
                </Move>,
              )}
            </Move>
            <Move x={first.x} rotate={first.r} show={beat < 2} origin={[60, 110]} ms={550}>
              {card(
                'Biscuit',
                C.sky,
                C.green,
                <Move show={beat >= 1}>
                  <circle cx={32} cy={34} r={9} fill={C.green} />
                  <Icon of={Heart} x={26.5} y={28.5} size={11} color={C.on} weight={3} />
                </Move>,
              )}
            </Move>
            <circle cx={44} cy={102} r={7} fill={C.paper} stroke={C.line} />
            <Icon of={X} x={39.5} y={97.5} size={9} color={C.rose} weight={3} />
            <circle cx={76} cy={102} r={7} fill={C.paper} stroke={C.line} />
            <Icon of={Heart} x={71.5} y={97.5} size={9} color={C.green} weight={3} />
            <Move x={beat === 1 ? 24 : 0} ms={550}>
              <Tap x={56} y={52} on={beat === 1} />
            </Move>
            <Move x={beat === 3 ? -24 : 0} ms={550}>
              <Tap x={64} y={52} on={beat === 3} />
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'collapsing-header',
    name: 'A big header that shrinks as you scroll',
    what: 'A big photo or title sits on top. As you scroll, it shrinks into a thin bar, and the tabs under it stick to the top.',
    use: 'A climbing gym app: the wall photo shrinks into a bar with the gym’s name, and the Routes and People tabs stay on top.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: 'The big title that shrinks is built into the native stack.' },
    how: 'iOS big title: `headerLargeTitleEnabled` in React Navigation’s native stack, with `contentInsetAdjustmentBehavior="automatic"` on the list. Your own header: Reanimated `useAnimatedScrollHandler`. Tabs that stick: `stickyHeaderIndices`.',
    trap: 'Changing the header height from `onScroll` with state lags, most of all on cheap Android phones. Move it with Reanimated on the UI thread. With tabs, every tab has its own list: keep their scroll in step, or the header jumps.',
    unsure: 'We found no React Native wrapper for Android’s own collapsing bar (the large top app bar), so on Android this is your own header.',
    docs: [
      { title: 'React Navigation: large title', url: 'https://reactnavigation.org/docs/native-stack-navigator' },
      { title: 'Reanimated: useAnimatedScrollHandler', url: 'https://docs.swmansion.com/react-native-reanimated/docs/scroll/useAnimatedScrollHandler/' },
      { title: 'React Native docs: stickyHeaderIndices', url: 'https://reactnative.dev/docs/scrollview#stickyheaderindices' },
      { title: 'Apple docs: large titles', url: 'https://developer.apple.com/documentation/uikit/uinavigationbar/preferslargetitles' },
      { title: 'Android docs: app bars', url: 'https://developer.android.com/develop/ui/compose/components/app-bars' },
    ],
    words: 'collapsing header shrinking header parallax large title sticky header sticky tabs headerLargeTitleEnabled stickyHeaderIndices CollapsingToolbarLayout LargeTopAppBar useAnimatedScrollHandler',
    apps: ['social', 'shopping', 'food', 'media'],
    variants: [
      { name: 'Big title', about: 'The iOS title starts big and slides into the bar as you scroll. One setting in the native stack.', only: 'ios' },
      { name: 'Photo that shrinks', about: 'A cover photo that fades and moves slower than the list. Profiles, shops and recipes.' },
      { name: 'Tabs that stick', about: 'The tabs under the header stay at the top while each tab scrolls its own list.' },
      { name: 'Bar that hides and comes back', about: 'Scroll down and the bar slides away to give more room. Scroll up a little and it is back.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A gym page with a big wall photo, a big name and two tabs. A finger scrolls up: the photo slides away, the name moves into a thin bar, and the tabs stick under it.',
      draw: (beat) => {
        const up = beat === 1 ? 1 : beat === 2 ? 2 : 0;
        return (
          <>
            <Phone os="ios" view="whole" cx={88} bare>
              <Move y={[0, -46, -92][up]} ms={700}>
                <Photo x={0} y={0} w={120} h={92} r={0} sky={C.violet} land={C.amber} />
              </Move>
              <Move y={[0, -48, -96][up]} show={up < 2} ms={700}>
                <Words x={10} y={113} size={18} bold>
                  Rock Gym
                </Words>
              </Move>
              <Move y={[0, -48, -150][up]} ms={700}>
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <g key={i}>
                    <circle cx={18} cy={156 + i * 30} r={8} fill={[C.green, C.rose, C.sky, C.amber, C.violet][i % 5]} />
                    <Lines x={32} y={150 + i * 30} w={[70, 44]} gap={9} h={4.5} />
                  </g>
                ))}
              </Move>
              <Move y={[0, -48, -96][up]} ms={700}>
                <Block x={0} y={122} w={SCREEN.w} h={22} r={0} fill={C.paper} />
                <Words x={30} y={137} size={10} bold color={C.violet} middle>
                  Routes
                </Words>
                <Words x={88} y={137} size={10} color={C.soft} middle>
                  People
                </Words>
                <Block x={8} y={141} w={44} h={2.5} r={1.2} fill={C.violet} />
                <Block x={0} y={143.5} w={SCREEN.w} h={0.8} r={0} fill={C.line} />
              </Move>
              <Move show={up === 2} y={up === 2 ? 0 : -8}>
                <Block x={0} y={0} w={SCREEN.w} h={26} r={0} fill={C.paper} />
                <Words x={60} y={19} size={11} bold middle>
                  Rock Gym
                </Words>
              </Move>
              <Move y={[0, -40, -80][up]} ms={700}>
                <Tap x={92} y={210} on={up > 0} hold />
              </Move>
            </Phone>
            <Say x={150} y={70} on={up === 0} sub="and a big name">
              Big photo
            </Say>
            <Say x={150} y={70} on={up === 1} sub="as you scroll">
              It shrinks
            </Say>
            <Say x={150} y={70} on={up === 2} sub="tabs stick under it">
              A thin bar
            </Say>
          </>
        );
      },
    },
  },
  {
    id: 'undo-snackbar',
    name: 'A short message with Undo',
    what: 'You delete something and a small bar slides up for a few seconds: “Deleted”, with an Undo button.',
    use: 'A recipe box: you throw out the tomato soup, and for five seconds you can still tap Undo and get it back.',
    android: { since: 'Any version', effort: 'library', note: '`ToastAndroid` is built in, but it has no button.' },
    ios: { since: 'Any version', effort: 'library', note: 'iOS has no message like this of its own.' },
    how: '`sonner-native` shows small messages with a button, which you can swipe away. Or draw your own bar with Reanimated. `ToastAndroid` shows text only.',
    trap: 'Wait with the real delete until the message is gone, or Undo can’t bring it back. Keep the bar above the tabs and the keyboard. Screen readers must hear it: `AccessibilityInfo.announceForAccessibility`.',
    docs: [
      { title: 'Android docs: a message with an action', url: 'https://developer.android.com/develop/ui/views/notifications/snackbar/action' },
      { title: 'sonner-native', url: 'https://github.com/gunnartorfis/sonner-native' },
      { title: 'React Native docs: ToastAndroid', url: 'https://reactnative.dev/docs/toastandroid' },
      { title: 'Android docs: toasts', url: 'https://developer.android.com/guide/topics/ui/notifiers/toasts' },
      { title: 'React Native docs: AccessibilityInfo', url: 'https://reactnative.dev/docs/accessibilityinfo' },
    ],
    refs: [
      { title: 'Material Design: snackbar', url: 'https://m3.material.io/components/snackbar/overview' },
      { title: 'AI Emaily: the Undo bar after a swipe in Gmail', url: 'https://aiemaily.com/blog/gmail-app-swipe-actions-android' },
    ],
    seenIn: ['Gmail'],
    words: 'snackbar toast undo message Snackbar ToastAndroid sonner announceForAccessibility deleted',
    apps: ['work', 'chat', 'social'],
    variants: [
      { name: 'Bar at the bottom', about: 'The Android way: a dark bar above the tabs, with one word as a button. Good for Undo.' },
      { name: 'Card from the top', about: 'A small card drops from the top and you flick it away. Many iOS apps do this.' },
      { name: 'Plain text toast', about: 'Android’s own toast: text only, no button. From Android 12 it is two lines at most and shows your app icon.', only: 'android' },
    ],
    picture: {
      beats: 5,
      still: 2,
      alt: 'A list of recipes. A finger taps the bin on the soup. The soup is gone and a dark bar slides up with Undo. The finger taps Undo and the soup comes back.',
      draw: (beat) => {
        const gone = beat === 2 || beat === 3;
        return (
          <>
            <Phone os="android" view="bottom" cx={176} bare>
              <Words x={10} y={152} size={8} bold>
                Recipes
              </Words>
              {['Pancakes', 'Tomato soup', 'Lentil stew', 'Fig jam'].map((name, i) => (
                <Move key={name} y={gone && i > 1 ? -22 : 0} show={!(gone && i === 1)} scale={gone && i === 1 ? 0.9 : 1} origin={[60, 168 + i * 22]} ms={450}>
                  <Block x={8} y={158 + i * 22} w={104} h={18} r={5} fill={C.fill} />
                  <Words x={15} y={169.5 + i * 22} size={7}>
                    {name}
                  </Words>
                  {i === 1 && <Icon of={Trash2} x={98} y={162 + i * 22} size={10} color={C.soft} />}
                </Move>
              ))}
              <Move y={gone ? 0 : 40} ms={500}>
                <Block x={6} y={218} w={108} h={22} r={5} fill={C.night} line={C.line} />
                <Words x={13} y={231.5} size={7} color={C.onNight}>
                  Soup deleted
                </Words>
                <Words x={106} y={231.5} size={7} bold color={C.sky} end>
                  Undo
                </Words>
                <Bar x={10} y={237} w={100} h={1.6} value={beat === 3 ? 0.55 : 1} fill={C.sky} track={C.night} />
              </Move>
              <Tap x={103} y={189} on={beat === 1} />
              <Tap x={96} y={229} on={beat === 3} />
            </Phone>
            <Say x={18} y={84} on={gone} sub="to tap Undo">
              5 seconds
            </Say>
            <Say x={18} y={84} on={beat === 4} sub="all fine">
              Back again
            </Say>
          </>
        );
      },
    },
  },
  {
    id: 'skeleton-loading',
    name: 'Grey shapes while it loads',
    what: 'Before the content comes, grey shapes show where photos and text will be. A soft light runs over them.',
    use: 'A wine-tasting app: grey bottles and lines shine while it loads, then the real labels fade in at the same place.',
    android: { since: 'Any version', effort: 'js' },
    ios: { since: 'Any version', effort: 'js' },
    how: 'No library needed: grey `View`s, a `backgroundImage: "linear-gradient(...)"` band of light, and `Animated` with `useNativeDriver: true` to slide it. `expo-image` can show a blurry `placeholder` before the photo.',
    trap: 'Make the grey shapes the same size as the real content, or the page jumps when it comes. A very short wait looks calmer with no shapes at all. Stop the shine when Reduce Motion is on: `AccessibilityInfo.isReduceMotionEnabled()`.',
    docs: [
      { title: 'React Native docs: backgroundImage', url: 'https://reactnative.dev/docs/view-style-props' },
      { title: 'React Native docs: Animated', url: 'https://reactnative.dev/docs/animated' },
      { title: 'React Native docs: AccessibilityInfo', url: 'https://reactnative.dev/docs/accessibilityinfo' },
      { title: 'Expo docs: Image placeholder', url: 'https://docs.expo.dev/versions/latest/sdk/image/' },
      { title: 'Apple docs: redacted placeholder', url: 'https://developer.apple.com/documentation/swiftui/view/redacted(reason:)' },
    ],
    words: 'skeleton loading shimmer placeholder loading state redacted blurhash thumbhash linear-gradient backgroundImage',
    apps: ['shopping', 'social', 'news', 'food'],
    variants: [
      { name: 'Light that runs over', about: 'A bright band slides across the grey shapes. Needs a gradient.' },
      { name: 'Soft pulse', about: 'The grey shapes fade lighter and darker. The easiest: only the opacity moves.' },
      { name: 'Blurry photo first', about: 'A tiny blurry version of the photo shows at once, then the sharp one. `expo-image` with a blurhash.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      ms: 700,
      alt: 'A finger taps Reds. Grey squares and lines show with a light band sliding over them. Then two wines with their names fade in at the same places.',
      draw: (beat) => {
        const done = beat === 3;
        return (
          <Phone os="ios">
            <AppBar title="Wines" />
            <Button x={10} y={35} w={34} h={12} label="Reds" fill={C.rose} size={7} />
            <Button x={48} y={35} w={40} h={12} label="Whites" fill={C.fill} color={C.ink} size={7} />
            <Tap x={27} y={41} on={beat === 0} />
            <Move show={!done}>
              {BONES.map((bone, i) => (
                <Block key={i} x={bone.x} y={bone.y} w={bone.w} h={bone.h} r={bone.r ?? 3} fill={C.line} opacity={0.7} />
              ))}
              <Clip boxes={BONES}>
                <Move x={[-24, 30, 78, 78][beat]} ms={680}>
                  <path d="M2 48 L18 48 L6 112 L-10 112 Z" fill={C.on} opacity={0.6} />
                </Move>
              </Clip>
            </Move>
            <Move show={done} y={done ? 0 : 3}>
              {[0, 1].map((row) => (
                <g key={row}>
                  <Block x={10} y={54 + row * 28} w={22} h={22} r={5} fill={row ? C.violet : C.rose} />
                  <Icon of={Wine} x={14} y={58 + row * 28} size={14} color={C.on} />
                  <Words x={38} y={62.5 + row * 28} size={7.5} bold>
                    {row ? 'Valley red' : 'Hill red'}
                  </Words>
                  <Lines x={38} y={67 + row * 28} w={[38]} h={3.5} />
                </g>
              ))}
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'video-feed',
    name: 'Full-screen videos, one swipe each',
    what: 'One video fills the whole screen. A swipe up snaps to the next one, and it plays at once. No list and no play button.',
    use: 'A pottery school: every clip shows one trick in 20 seconds. Swipe on for the next one before your hands get muddy.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-pager-view` with `orientation="vertical"`, or a list with `pagingEnabled`. Play with `expo-video` or `react-native-video`. Load the next clip before the swipe: in `expo-video` a player that is not on the screen yet already loads.',
    trap: 'Only the clip on the screen may play. Keep a few players and use them again: one for every clip fills the memory. Loading ahead costs people mobile data. Pause when the app goes to the background.',
    docs: [
      { title: 'react-native-pager-view', url: 'https://github.com/callstack/react-native-pager-view' },
      { title: 'Expo docs: video, with loading ahead', url: 'https://docs.expo.dev/versions/latest/sdk/video/' },
      { title: 'react-native-video', url: 'https://github.com/TheWidlarzGroup/react-native-video' },
      { title: 'Android docs: load videos ahead', url: 'https://developer.android.com/media/media3/exoplayer/preloading-media/preloadmanager' },
    ],
    refs: [
      { title: 'Android blog: how Instagram makes the next Reel start at once', url: 'https://android-developers.googleblog.com/2026/03/instagram-and-facebook-deliver-instant.html' },
      { title: 'Interpix: one swipe per video, not an endless scroll', url: 'https://www.interpixdesign.com/blog-the-scroll-is-dead' },
      { title: 'Tremoloo: why the swipe in YouTube Shorts is so easy', url: 'https://www.tremoloo.com/blog/youtube-shorts-fitts-law' },
    ],
    seenIn: ['TikTok', 'Instagram', 'YouTube'],
    words: 'vertical video feed short video reels shorts for you page snap paging pagingEnabled preload PreloadManager ExoPlayer AVPlayer autoplay',
    apps: ['social', 'media'],
    variants: [
      { name: 'The app opens on it', about: 'The first screen is already a playing video. Pick it when short videos are the whole point of the app.' },
      { name: 'One tab in a bigger app', about: 'The videos have their own tab beside the normal pages. Pick it when they are one part of many.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A video of a pot fills a phone. A finger swipes up, the pot slides away, and a video of a bowl snaps into its place and plays at once.',
      draw: (beat) => {
        const at = [0, 96, 250, 250][beat];
        const clips = [
          { fill: C.amber, of: Amphora, name: 'A tall pot' },
          { fill: C.violet, of: Soup, name: 'A round bowl' },
        ];
        return (
          <>
            <Phone os="android" view="whole" cx={92} bare>
              <Move y={-at} ms={550}>
                {clips.map(({ fill, of, name }, i) => (
                  <g key={name}>
                    <Block x={0} y={i * 250} w={120} h={250} r={0} fill={fill} />
                    <circle cx={56} cy={i * 250 + 104} r={40} fill={C.on} opacity={0.2} />
                    <Icon of={of} x={26} y={i * 250 + 74} size={60} color={C.on} weight={1.8} />
                    <Words x={10} y={i * 250 + 222} size={12} bold color={C.on}>
                      {name}
                    </Words>
                    <Icon of={Heart} x={96} y={i * 250 + 138} size={16} color={C.on} />
                    <Icon of={MessageCircle} x={96} y={i * 250 + 164} size={16} color={C.on} />
                    <Icon of={Send} x={96} y={i * 250 + 190} size={16} color={C.on} />
                    <Bar x={10} y={i * 250 + 234} w={100} h={4} value={i === 0 ? 0.7 : [0, 0, 0.15, 0.6][beat]} fill={C.on} track={C.line} />
                  </g>
                ))}
              </Move>
              <Move y={beat === 0 ? 0 : -90} ms={550}>
                <Tap x={74} y={186} on={beat < 2} />
              </Move>
            </Phone>
            <Tag x={154} y={86} sub={['it fills the screen', 'anywhere on the video', 'the next one is there', 'nobody pressed play'][beat]}>
              {['One video', 'Swipe up', 'It snaps', 'It plays'][beat]}
            </Tag>
          </>
        );
      },
    },
  },
  {
    id: 'voice-message',
    name: 'Hold the mic to send a voice message',
    what: 'Hold the microphone and talk. Let go and it is sent. Slide sideways to throw it away, or slide up to talk without holding.',
    use: 'A beekeeper club: slide up to lock it, then talk with both gloves in the hive.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`expo-audio` or `react-native-nitro-sound` records, and tells you how loud it is, for the moving bars. The hold and the slides are one pan gesture with `activateAfterLongPress` from `react-native-gesture-handler`.',
    trap: 'Ask for the microphone before the first hold, or the question pops up under the finger. Throw away very short recordings: those are slips. Holding is hard for some people, so let a tap work too.',
    docs: [
      { title: 'Expo docs: audio', url: 'https://docs.expo.dev/versions/latest/sdk/audio/' },
      { title: 'react-native-nitro-sound', url: 'https://github.com/hyochan/react-native-nitro-sound' },
      { title: 'Gesture Handler: the pan gesture', url: 'https://docs.swmansion.com/react-native-gesture-handler/docs/gestures/use-pan-gesture/' },
      { title: 'Apple docs: AVAudioRecorder', url: 'https://developer.apple.com/documentation/avfaudio/avaudiorecorder' },
      { title: 'Android docs: MediaRecorder', url: 'https://developer.android.com/reference/android/media/MediaRecorder' },
    ],
    refs: [
      { title: 'WhatsApp help: how to send voice messages', url: 'https://faq.whatsapp.com/657157755756612' },
      { title: 'Telegram blog: swipe up to lock the recording', url: 'https://telegram.org/blog/video-messages-and-telescope' },
    ],
    seenIn: ['WhatsApp', 'Telegram'],
    words: 'voice message voice note hold to record push to talk slide to cancel swipe up to lock microphone waveform metering audio recorder',
    apps: ['chat', 'social'],
    variants: [
      { name: 'Let go to send', about: 'The fastest way: hold, talk, let go. Good for a few words. There is no time to listen first.' },
      { name: 'Slide up to lock', about: 'The recording goes on without the finger. A send button and a bin take the place of the microphone.' },
      { name: 'Listen before you send', about: 'Pause a locked recording, play it, then send it or go on talking. Good for long messages.' },
    ],
    picture: {
      beats: 5,
      still: 2,
      alt: 'A finger holds the microphone in a chat and a red dot counts the time. The finger slides up to a lock, the recording goes on without it, and then the voice message is in the chat.',
      draw: (beat) => {
        const on = beat >= 1 && beat <= 3;
        const locked = beat === 3;
        const sent = beat === 4;
        const bars = [5, 9, 14, 8, 12, 16, 7, 11, 15, 9, 6, 12, 8];
        return (
          <Phone os="ios" view="bottom" bare>
            <Move y={sent ? -31 : 0}>
              <Block x={8} y={178} w={66} h={24} r={9} fill={C.fill} />
              <Words x={15} y={193} size={8}>
                How is hive 4?
              </Words>
            </Move>
            <Move show={sent} y={sent ? 0 : 26}>
              <Block x={26} y={178} w={86} h={26} r={10} fill={C.blue} />
              <Icon of={Play} x={33} y={185} size={12} color={C.on} />
              {bars.map((h, i) => (
                <rect key={i} x={50 + i * 4.3} y={191 - h / 2} width={2.2} height={h} rx={1.1} fill={C.on} />
              ))}
            </Move>
            <Block x={8} y={216} w={84} h={24} r={12} fill={C.fill} line={C.line} />
            <Move show={!on}>
              <Words x={18} y={231} size={8} color={C.soft}>
                Message
              </Words>
            </Move>
            <Move show={on}>
              <circle cx={18} cy={228} r={3.6} fill={C.rose} />
              <Words x={25} y={231} size={8} bold>
                {['0:00', '0:02', '0:05', '0:19', '0:19'][beat]}
              </Words>
            </Move>
            <Move show={on && !locked}>
              <Words x={50} y={231} size={7.5} color={C.soft}>
                ‹ cancel
              </Words>
            </Move>
            <Move show={locked}>
              {bars.slice(0, 7).map((h, i) => (
                <rect key={i} x={47 + i * 4.3} y={228 - h / 2} width={2.2} height={h} rx={1.1} fill={C.rose} />
              ))}
              <Icon of={Trash2} x={78} y={223} size={10} color={C.soft} />
            </Move>
            <Move show={on} y={on ? 0 : 12}>
              <Block x={94} y={168} w={20} h={26} r={10} fill={locked || beat === 2 ? C.green : C.fill} line={C.line} />
              <Icon of={Lock} x={98.5} y={175} size={11} color={locked || beat === 2 ? C.on : C.soft} />
            </Move>
            <Move scale={on && !locked ? 1.35 : 1} origin={[104, 228]}>
              <circle cx={104} cy={228} r={11} fill={on && !locked ? C.rose : C.blue} style={{ transition: 'fill .3s ease' }} />
              <Move show={!locked}>
                <Icon of={Mic} x={98} y={222} size={12} color={C.on} />
              </Move>
              <Move show={locked}>
                <Icon of={Send} x={98} y={222} size={12} color={C.on} />
              </Move>
            </Move>
            <Move y={beat === 2 ? -29 : 0} ms={600}>
              <Tap x={106} y={231} on={beat === 1 || beat === 2} hold />
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'mini-player',
    name: 'A small player above the tabs',
    what: 'A thin bar above the tabs shows what is playing. It stays there on every page, and a tap opens the big player.',
    use: 'A bird song app: the nightingale sings on while you look for the next bird on another page.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: 'The ready-made glass bar needs iOS 26.' },
    how: 'From iOS 26: `NativeTabs.BottomAccessory` in Expo Router, or `bottomAccessory` in React Navigation’s native tabs. Everywhere else: your own bar on top of a tab bar drawn in JS. Keep the player outside of your pages, so the sound goes on when the page changes.',
    trap: 'On iOS 26 your bar is drawn twice, once wide and once small, so keep what it knows outside of it. Leave free room at the end of each list, or the bar covers the last row.',
    docs: [
      { title: 'Expo docs: native tabs, with the bar above them', url: 'https://docs.expo.dev/router/advanced/native-tabs/' },
      { title: 'React Navigation: native bottom tabs', url: 'https://reactnavigation.org/docs/native-bottom-tab-navigator' },
      { title: 'Apple docs: bottomAccessory', url: 'https://developer.apple.com/documentation/uikit/uitabbarcontroller/bottomaccessory' },
    ],
    refs: [
      { title: 'Apple talk: the new design, with a player above the tabs', url: 'https://developer.apple.com/videos/play/wwdc2025/356/' },
      { title: 'Liquid Glass Design: the small players of Spotify and Apple Music', url: 'https://liquidglassdesign.com/blog/spotify-liquid-glass' },
    ],
    seenIn: ['Apple Music', 'Spotify'],
    words: 'mini player now playing bar bottom accessory tabViewBottomAccessory UITabAccessory NativeTabs music podcast docked player',
    apps: ['media', 'news'],
    variants: [
      { name: 'Always above the tabs', about: 'The bar never moves. You draw it yourself, so it looks the same on Android and iOS.' },
      { name: 'Slides in beside the tabs', about: 'Scroll down and the tabs shrink. The player moves into the same row, so the page gets more room.', only: 'ios' },
      { name: 'Swipe for the next song', about: 'A swipe left or right on the bar changes the song. Keep a button too, because nobody sees the swipe.' },
    ],
    picture: {
      beats: 5,
      still: 2,
      alt: 'A finger taps a bird song and a small player rises above the tabs. Another tab opens and the player stays. A tap on it opens the big player.',
      draw: (beat) => {
        const search = beat >= 2;
        const big = beat === 4;
        const on = beat >= 1;
        return (
          <Phone os="ios" view="bottom" bare>
            <Move show={!search}>
              {['Nightingale', 'Robin', 'Blackbird'].map((name, i) => (
                <g key={name}>
                  <circle cx={20} cy={158 + i * 20} r={7.5} fill={[C.amber, C.rose, C.violet][i]} />
                  <Icon of={Bird} x={15.5} y={153.5 + i * 20} size={9} color={C.on} />
                  <Words x={34} y={161 + i * 20} size={8} bold={i === 0 && on}>
                    {name}
                  </Words>
                </g>
              ))}
            </Move>
            <Move show={search}>
              <Block x={8} y={150} w={104} h={14} r={7} fill={C.fill} line={C.line} />
              <Icon of={Search} x={13} y={153} size={8} color={C.soft} />
              {[C.green, C.sky, C.violet].map((fill, i) => (
                <Block key={i} x={8 + i * 35.5} y={169} w={33} h={34} r={6} fill={fill} opacity={0.55} />
              ))}
            </Move>
            <Block x={0} y={218} w={120} h={32} r={0} fill={C.paper} />
            <Icon of={Bird} x={30} y={224} size={14} color={search ? C.soft : C.blue} />
            <Icon of={Search} x={76} y={224} size={14} color={search ? C.blue : C.soft} />
            <Move show={on} y={on ? 0 : 30} ms={550}>
              <Block x={6} y={193} w={108} h={24} r={12} fill={C.night} />
              <circle cx={19} cy={205} r={8} fill={C.amber} />
              <Icon of={Bird} x={14.5} y={200.5} size={9} color={C.on} />
              <Words x={32} y={208} size={8} bold color={C.onNight}>
                Nightingale
              </Words>
              <Icon of={Pause} x={96} y={199.5} size={11} color={C.onNight} />
            </Move>
            <Move y={big ? 0 : 110} show={big} ms={600}>
              <Block x={0} y={140} w={120} h={112} r={0} fill={C.night} />
              <circle cx={60} cy={175} r={22} fill={C.amber} />
              <Icon of={Bird} x={46} y={161} size={28} color={C.on} />
              <Words x={60} y={209} size={9} bold middle color={C.onNight}>
                Nightingale
              </Words>
              <Bar x={14} y={216} w={92} value={0.4} fill={C.amber} track={C.soft} />
              <Icon of={Pause} x={52} y={226} size={16} color={C.onNight} />
            </Move>
            <Tap x={62} y={158} on={beat === 0} />
            <Tap x={83} y={231} on={beat === 2} />
            <Tap x={87} y={205} on={beat === 3} />
          </Phone>
        );
      },
    },
  },
  {
    id: 'double-tap-like',
    name: 'Tap a photo twice to like it',
    what: 'Two quick taps anywhere on the photo, and a big heart pops up. You don’t have to hit the small button.',
    use: 'A garden club: two taps on the first sunflower of your neighbour, and a heart jumps out of it.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`useTapGesture` with `numberOfTaps: 2` from `react-native-gesture-handler`. If one tap also does something, put both in `useExclusiveGestures`, the double tap first. Draw the heart with Reanimated, and add a small buzz with `expo-haptics`.',
    trap: 'One tap now has to wait a moment, to see if a second one comes. Nobody sees this gesture, so keep the heart button too: screen readers need it. Two more taps should not take the like away. Only the button does that.',
    docs: [
      { title: 'Gesture Handler: tap gesture', url: 'https://docs.swmansion.com/react-native-gesture-handler/docs/gestures/use-tap-gesture/' },
      { title: 'Gesture Handler: two gestures in one place', url: 'https://docs.swmansion.com/react-native-gesture-handler/docs/composition/overview/' },
      { title: 'Expo docs: haptics', url: 'https://docs.expo.dev/versions/latest/sdk/haptics/' },
    ],
    refs: [
      { title: '60fps: the big heart in Instagram, step by step', url: 'https://60fps.design/shots/instagram-heart-like-animation' },
      { title: 'Instagram help: like with two taps', url: 'https://help.instagram.com/277104782407570' },
      { title: 'Telegram: two taps on a message send a reaction', url: 'https://telegram.org/blog/reactions-spoilers-translations' },
    ],
    seenIn: ['Instagram', 'TikTok', 'Telegram'],
    words: 'double tap to like heart reaction favourite gesture numberOfTaps useTapGesture useExclusiveGestures quick reaction emoji',
    apps: ['social', 'chat', 'media'],
    variants: [
      { name: 'Big heart on the photo', about: 'The heart pops up large and fades away. Good for photos and videos that fill the screen.' },
      { name: 'Small emoji on a message', about: 'Two taps put your favourite emoji under the message. In Telegram people pick which one it is.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A photo of a flower. A finger taps it once, then once more, and a big heart pops up. The small heart below turns red and the number goes from 41 to 42.',
      draw: (beat) => {
        const liked = beat >= 2;
        const big = beat === 2;
        return (
          <>
            <Phone os="ios" cx={100} bare>
              <Block x={0} y={0} w={120} h={78} r={0} fill={C.sky} />
              <Block x={0} y={62} w={120} h={16} r={0} fill={C.green} />
              <Icon of={Flower2} x={33} y={13} size={54} color={C.amber} weight={2} />
              <Move show={big} scale={big ? 1 : beat === 3 ? 1.3 : 0.2} rotate={big ? -8 : 0} origin={[60, 40]}>
                <g transform="translate(30 10) scale(2.5)">
                  <path d="M12 21 C5 15 2 12 2 8 A5.2 5.2 0 0 1 12 5.6 A5.2 5.2 0 0 1 22 8 C22 12 19 15 12 21 Z" fill={C.rose} stroke={C.on} strokeWidth={1} />
                </g>
              </Move>
              <Tap x={78} y={52} on={beat === 1 || beat === 2} />
              <Move scale={liked ? 1.15 : 1} origin={[18, 91]}>
                <g transform="translate(9.6 82) scale(0.7)">
                  <path d="M12 21 C5 15 2 12 2 8 A5.2 5.2 0 0 1 12 5.6 A5.2 5.2 0 0 1 22 8 C22 12 19 15 12 21 Z" fill={liked ? C.rose : C.paper} stroke={liked ? C.rose : C.ink} strokeWidth={2.4} />
                </g>
              </Move>
              <Words x={32} y={94.5} size={10} bold color={liked ? C.rose : C.ink}>
                {liked ? '42' : '41'}
              </Words>
            </Phone>
            {[1, 2].map((n) => (
              <g key={n}>
                <circle cx={213 + n * 16} cy={70} r={6} fill={beat >= n ? C.rose : C.line} style={{ transition: 'fill .3s' }} />
              </g>
            ))}
            <Words x={237} y={100} size={13} bold middle>
              {['', 'Tap', 'Tap, tap', 'Liked'][beat]}
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'drag-to-reorder',
    name: 'Hold and drag to change the order',
    what: 'Hold a row and it lifts up. Drag it to a new place, and the other rows step aside. Let go and it stays there.',
    use: 'A choir app: ten minutes before the concert you drag the moon song to the top, and every singer sees the new order.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-reorderable-list` for a long list: it is a `FlatList` with dragging. `react-native-sortables` for a grid or a short list. Both need `react-native-gesture-handler` and `react-native-reanimated`. Add a small buzz when the row lifts.',
    trap: 'Dragging must not fight with scrolling: start after a short hold, or only on a handle. Some people can’t drag, so also offer “Move up” and “Move down”. Save the new order at once, and put the row back if saving fails.',
    docs: [
      { title: 'react-native-reorderable-list', url: 'https://github.com/omahili/react-native-reorderable-list' },
      { title: 'react-native-sortables', url: 'https://github.com/MatiPl01/react-native-sortables' },
      { title: 'React Native docs: actions for screen readers', url: 'https://reactnative.dev/docs/accessibility' },
    ],
    refs: [
      { title: 'Todoist help: hold a task and drag it', url: 'https://www.todoist.com/help/todoist/features/introduction-to-tasks-080OAXric' },
      { title: 'Spotify help: change the order of the queue', url: 'https://support.spotify.com/us/article/play-queue/' },
      { title: 'Envy Design: handles, arrows and a line for the new place', url: 'https://envydesign.jp/patterns/en/touch-drag-reorder/' },
    ],
    seenIn: ['Todoist', 'Spotify'],
    words: 'drag and drop reorder sort sortable list grid draggable handle rearrange move up move down priority queue playlist DraggableFlatList',
    apps: ['work', 'media', 'tools', 'travel'],
    variants: [
      { name: 'Hold anywhere on the row', about: 'Clean, with no extra icon, but nobody can see that it works. Say it once in a small tip.' },
      { name: 'A handle on the row', about: 'Small lines at the edge show that the row can move. Dragging starts at once, and the rest of the row still scrolls.' },
      { name: 'A grid of photos', about: 'Drag a photo to first place to make it the cover. The others flow around it.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A list of three songs. A finger holds the last one, Moon song, and it lifts up. It moves to the top while the other two step down, and it stays there.',
      draw: (beat) => {
        const lifted = beat === 1 || beat === 2;
        const moved = beat >= 2;
        const row = (title: string, fill: string, y: number) => (
          <>
            <Block x={8} y={y} w={104} h={20} r={6} fill={fill} />
            <Words x={16} y={y + 13.5} size={10} bold color={fill === C.fill ? C.ink : C.on}>
              {title}
            </Words>
            <Lines x={96} y={y + 6} w={[10, 10, 10]} gap={3.6} h={1.6} color={fill === C.fill ? C.soft : C.on} />
          </>
        );
        return (
          <>
            <Phone os="ios" cx={140}>
              <AppBar title="Tonight" />
              <Move y={moved ? 23 : 0}>{row('Sea song', C.fill, 36)}</Move>
              <Move y={moved ? 23 : 0}>{row('Rain song', C.fill, 59)}</Move>
              <Move y={moved ? -46 : 0} scale={lifted ? 1.05 : 1} rotate={lifted ? -2 : 0} origin={[60, 92]} ms={600}>
                <Move show={lifted}>
                  <Block x={9} y={85} w={104} h={21} r={6} fill={C.ink} opacity={0.2} />
                </Move>
                {row('Moon song', C.violet, 82)}
                <Tap x={84} y={96} on={lifted} hold />
              </Move>
            </Phone>
            {[1, 2, 3].map((n) => (
              <Words key={n} x={24} y={89 + (n - 1) * 34.5} size={15} bold middle color={n === 1 && moved ? C.violet : C.soft}>
                {n}
              </Words>
            ))}
          </>
        );
      },
    },
  },
  {
    id: 'message-reactions',
    name: 'Answer a message with one emoji',
    what: 'Hold a message and a row of emoji pops up. Pick one, and it sits on the corner of the message for all to see.',
    use: 'A football team chat: “Practice is at 5”. Twelve thumbs sit under that one message, and nobody has to write “OK”.',
    android: { since: 'Any version', effort: 'js' },
    ios: { since: 'Any version', effort: 'js' },
    how: '`Pressable` with `onLongPress`. Ask the bubble where it is with `measureInWindow`, and draw the row above it in a see-through `Modal`. For a plus button with every emoji: `react-native-emoji-popup`, last released in August 2025.',
    trap: 'Show the emoji at once, and take it away if the server says no. Let the server count, because many people tap at the same moment. For a message at the top of the screen, open the row below it. Give screen readers an action for it.',
    docs: [
      { title: 'React Native docs: Pressable', url: 'https://reactnative.dev/docs/pressable' },
      { title: 'React Native docs: actions for screen readers', url: 'https://reactnative.dev/docs/accessibility' },
      { title: 'react-native-emoji-popup', url: 'https://github.com/okwasniewski/react-native-emoji-popup' },
    ],
    refs: [
      { title: 'WhatsApp help: react to a message', url: 'https://faq.whatsapp.com/424198503229937/?cms_platform=android' },
      { title: 'Slack help: emoji and reactions', url: 'https://slack.com/help/articles/202931348-Use-emoji-and-reactions' },
      { title: 'Telegram: reactions, each with its own small show', url: 'https://telegram.org/blog/reactions-spoilers-translations' },
    ],
    seenIn: ['WhatsApp', 'Slack', 'Telegram'],
    words: 'emoji reaction react tapback long press message bubble thumbs up heart chat onLongPress measureInWindow emoji picker',
    apps: ['chat', 'work', 'social'],
    variants: [
      { name: 'One emoji per person', about: 'A new pick takes the place of the old one. Calm and easy to read. WhatsApp does it.' },
      { name: 'Many emoji, each with a number', about: 'Tap an emoji that is already there to add yours. Good for teams: eyes for “I look at it”, a check for “done”.' },
      { name: 'Two taps for your favourite', about: 'No row at all: two quick taps send the emoji you chose in the settings. The row is still there for the others.' },
    ],
    picture: {
      beats: 5,
      still: 2,
      alt: 'A chat message says practice is at 5. A finger holds it and a row of five emoji pops up above it. The finger picks the thumb, and the thumb lands on the corner of the message with a number that grows.',
      draw: (beat) => {
        const open = beat === 1 || beat === 2;
        const done = beat >= 3;
        const row = [
          { of: Heart, color: C.rose },
          { of: ThumbsUp, color: C.amber },
          { of: Laugh, color: C.green },
          { of: PartyPopper, color: C.violet },
          { of: Frown, color: C.sky },
        ];
        return (
          <Phone os="ios" cx={140}>
            <Block x={8} y={59} w={86} h={24} r={10} />
            <Words x={16} y={74.5} size={10} bold>
              Practice is at 5
            </Words>
            <Move show={open} y={open ? 0 : 10} scale={open ? 1 : 0.7} origin={[20, 50]}>
              <Block x={7} y={24} w={106} h={26} r={13} fill={C.paper} line={C.line} />
              {row.map(({ of, color }, i) => (
                <Move key={i} scale={beat === 2 && i === 1 ? 1.45 : 1} y={beat === 2 && i === 1 ? -2 : 0} origin={[21 + i * 19.5, 37]}>
                  <Icon of={of} x={14 + i * 19.5} y={30} size={14} color={color} weight={2.6} />
                </Move>
              ))}
            </Move>
            <Move show={done} scale={done ? 1 : 0.3} origin={[84, 86]}>
              <Block x={68} y={77} w={34} h={17} r={8.5} fill={C.paper} line={C.line} />
              <Icon of={ThumbsUp} x={73} y={80} size={11} color={C.amber} weight={2.6} />
              <Words x={92} y={89} size={9} bold middle>
                {beat === 4 ? '12' : '1'}
              </Words>
            </Move>
            <Tap x={60} y={78} on={beat === 1} hold />
            <Tap x={42} y={50} on={beat === 2} />
          </Phone>
        );
      },
    },
  },
  {
    id: 'drag-to-select',
    name: 'Slide a finger to pick many photos',
    what: 'Hold one photo, then slide your finger over the others. Each photo you pass gets a check mark, so 40 photos take one move.',
    use: 'A school trip app: the teacher slides over all the photos from the zoo and sends them to the parents in one go.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`usePanGesture` with `activateAfterLongPress` from `react-native-gesture-handler`. Work out which photo is under the finger from its place and how far the list has scrolled. Near the edge, scroll on with `scrollTo` from `react-native-reanimated`.',
    trap: 'It must not fight with scrolling: start after a short hold, or after a tap on “Select”. When the finger goes back, take those photos out again. Some people can’t drag, so one tap must also pick a photo. Always show how many are picked.',
    docs: [
      { title: 'Gesture Handler docs: pan gesture', url: 'https://docs.swmansion.com/react-native-gesture-handler/docs/gestures/use-pan-gesture' },
      { title: 'Reanimated docs: scrollTo', url: 'https://docs.swmansion.com/react-native-reanimated/docs/scroll/scrollTo' },
      { title: 'Apple docs: pick many with two fingers', url: 'https://developer.apple.com/documentation/uikit/selecting-multiple-items-with-a-two-finger-pan-gesture' },
    ],
    refs: [
      { title: 'Google Photos help: hold, then drag down', url: 'https://support.google.com/photos/answer/6220402' },
      { title: 'OS X Daily: drag to pick in Apple’s Photos', url: 'https://osxdaily.com/2018/02/08/select-multiple-images-photos-ios-gesture/' },
      { title: 'Popular Science: the same on iPhone and Android', url: 'https://www.popsci.com/diy/select-multiple-photos-ios-android/' },
    ],
    seenIn: ['Google Photos', 'Apple Photos'],
    words: 'multi select multiple selection drag select swipe to select gallery grid checkbox batch bulk photos activateAfterLongPress auto scroll',
    apps: ['social', 'tools', 'work'],
    variants: [
      { name: 'Hold, then slide', about: 'No button needed: a hold picks the first photo and the slide picks the rest. Google Photos does it.' },
      { name: 'Tap “Select”, then slide', about: 'A button starts it, so nobody picks by accident. Start sideways, or the page scrolls. Apple’s Photos does it.' },
      { name: 'Two fingers on a list', about: 'Slide two fingers over the rows and picking starts by itself. Apple’s own lists have it from iOS 13.', only: 'ios' },
    ],
    picture: {
      beats: 5,
      still: 3,
      alt: 'A page full of small photos. A finger holds the first one and slides along the row and down. Every photo on the way gets a blue frame and a check mark, and the number on top counts up to 7.',
      draw: (beat) => {
        const picked = [0, 1, 3, 7, 7][beat];
        const [x, y] = [[24, 50], [24, 50], [96, 50], [24, 98], [24, 98]][beat];
        const skies = [C.sky, C.violet, C.amber, C.rose, C.sky, C.violet, C.amber, C.sky, C.rose];
        return (
          <>
            <Phone os="android" cx={98}>
              <Move show={picked === 0}>
                <AppBar title="Zoo trip" />
              </Move>
              <Move show={picked > 0}>
                <AppBar title={`${picked || 1} picked`} />
              </Move>
              {skies.map((sky, i) => {
                const left = 6 + (i % 3) * 37;
                const top = 34 + Math.floor(i / 3) * 24;
                const on = i < picked;
                return (
                  <g key={i}>
                    <Move scale={on ? 0.86 : 1} origin={[left + 17, top + 11]} ms={300}>
                      <Photo x={left} y={top} w={34} h={22} r={3} sky={sky} />
                      <Move show={on}>
                        <rect x={left} y={top} width={34} height={22} rx={3} fill="none" stroke={C.blue} strokeWidth={3} />
                      </Move>
                    </Move>
                    <Move show={on} scale={on ? 1 : 0.4} origin={[left + 7, top + 6]} ms={300}>
                      <circle cx={left + 7} cy={top + 6} r={5.5} fill={C.blue} stroke={C.on} strokeWidth={1} />
                      <Icon of={Check} x={left + 3.5} y={top + 2.5} size={7} color={C.on} weight={4} />
                    </Move>
                  </g>
                );
              })}
              <Move x={x} y={y} ms={700}>
                <Tap x={0} y={0} on={beat > 0 && beat < 4} hold />
              </Move>
            </Phone>
            <Move scale={picked === 7 ? 1.12 : 1} origin={[236, 84]}>
              <Words x={236} y={92} size={36} bold middle color={picked ? C.blue : C.line}>
                {picked}
              </Words>
            </Move>
            <Words x={236} y={112} size={10} middle color={C.soft}>
              {beat < 3 ? 'photos' : 'in one move'}
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'double-tap-skip',
    name: 'Tap a video twice to skip 10 seconds',
    what: 'Two quick taps on the right side jump 10 seconds ahead. On the left side they jump back. Keep tapping and it goes further.',
    use: 'A knot course: your hands are full of rope, so two quick taps with a knuckle bring back the loop you missed.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`useTapGesture` from `react-native-gesture-handler` with `numberOfTaps: 2` tells you where the finger was. Then `player.seekBy(10)` or `seekBy(-10)` of `expo-video`. Add up taps that follow quickly, and jump with the sum.',
    trap: 'One tap shows the buttons, so the app must wait a moment: does a second tap come? Keep that wait short. The trick is hidden, so show arrows and “10 seconds” when it works. Not everybody can tap twice fast: give them real buttons too.',
    docs: [
      { title: 'Gesture Handler docs: tap gesture', url: 'https://docs.swmansion.com/react-native-gesture-handler/docs/gestures/use-tap-gesture' },
      { title: 'Expo docs: video, seekBy', url: 'https://docs.expo.dev/versions/latest/sdk/video/' },
    ],
    refs: [
      { title: 'How-To Geek: the trick in YouTube, Netflix and others', url: 'https://www.howtogeek.com/667493/how-to-skip-back-and-forward-10-seconds-in-youtube-and-other-apps/' },
      { title: 'How-To Geek: five finger moves in YouTube', url: 'https://www.howtogeek.com/749519/5-youtube-gestures-you-should-be-using-on-android-and-iphone/' },
      { title: 'iDownloadBlog: pick your own number of seconds', url: 'https://www.idownloadblog.com/2017/02/09/how-to-skip-forward-and-back-10-seconds-in-youtube-for-iphone-and-ipad/' },
      { title: 'GSMArena: Netflix gets the double tap on Android', url: 'https://m.gsmarena.com/netflix_update_brings_redesigned_controls_on_android-news-31384.php' },
    ],
    seenIn: ['YouTube', 'Netflix'],
    words: 'double tap to seek skip forward rewind 10 seconds seekBy video player gesture numberOfTaps fast forward jump back',
    apps: ['media', 'learning', 'social'],
    variants: [
      { name: 'Left half and right half', about: 'Right goes ahead, left goes back. The one people know from YouTube and Netflix.' },
      { name: 'The person picks the seconds', about: 'A setting from 5 to 60 seconds. Good for long talks. YouTube has it.' },
      { name: 'Two fingers for the next chapter', about: 'Tap twice with two fingers to jump a whole part. Only for videos that are cut into chapters. YouTube does it.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A video of a sailing boat on a phone that lies on its side. A finger taps the right side twice, a round shape lights up with arrows and 10 seconds, and the boat and the bar below jump ahead. More taps make it 20 seconds.',
      draw: (beat) => {
        const jump = beat === 1 || beat === 2;
        const at = [0.14, 0.36, 0.62, 0.68][beat];
        return (
          <Frame x={26} y={23} w={228} h={134} r={14} edge={6} fill={C.sky}>
            <circle cx={42} cy={28} r={12} fill={C.amber} />
            <Move x={at * 128} ms={500}>
              <Icon of={Sailboat} x={0} y={48} size={46} color={C.ink} weight={2} />
            </Move>
            <path d="M0 92 Q19 84 38 92 T76 92 T114 92 T152 92 T190 92 T228 92 V134 H0 Z" fill={C.blue} />
            <Move show={jump} scale={jump ? 1 : 0.7} origin={[228, 60]}>
              <ellipse cx={238} cy={60} rx={106} ry={104} fill={C.ink} opacity={0.78} />
              <Icon of={FastForward} x={174} y={28} size={26} color={C.paper} />
              <Words x={187} y={73} size={13} bold middle color={C.paper}>
                {beat === 2 ? '20 seconds' : '10 seconds'}
              </Words>
            </Move>
            <Bar x={14} y={118} w={200} h={6} value={at} fill={C.rose} track={C.on} />
            <Tap x={188} y={96} on={jump} />
            <Move show={jump} ms={200}>
              <circle cx={188} cy={96} r={beat === 2 ? 17 : 13} fill="none" stroke={C.paper} strokeWidth={2} />
            </Move>
          </Frame>
        );
      },
    },
  },
];
