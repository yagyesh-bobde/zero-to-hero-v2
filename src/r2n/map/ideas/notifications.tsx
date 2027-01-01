import {
  AlarmClock,
  Bell,
  BellOff,
  Bird,
  Bus,
  Check,
  ChefHat,
  ClipboardCheck,
  CloudOff,
  Dog,
  Flame,
  Footprints,
  House,
  Landmark,
  Lock,
  LockOpen,
  Mail,
  Map as MapIcon,
  Moon,
  Music,
  Package,
  Pill,
  Sandwich,
  School,
  ShoppingBasket,
  Siren,
  Sprout,
  Store,
  Ticket,
  Truck,
  WashingMachine,
  Wrench,
} from 'lucide-react';
import { AppBar, AppIcon, Bar, Block, Button, C, Face, HomeIcons, Icon, Lines, LockClock, Move, Note, Phone, Photo, Tag, Tap, Words } from '../pic';
import type { Idea } from '../types';

/** A switch in a settings list. */
function Switch({ x, y, on }: { x: number; y: number; on: boolean }) {
  return (
    <g>
      <Block x={x} y={y} w={18} h={10} r={5} fill={on ? C.green : C.line} />
      <Move x={on ? 8 : 0}>
        <circle cx={x + 5} cy={y + 5} r={3.6} fill={C.paper} />
      </Move>
    </g>
  );
}
/** Sound going out from x, y. `to` is 1 for right and -1 for left. */
function Sound({ x, y, to = 1, on, color = C.amber }: { x: number; y: number; to?: 1 | -1; on: boolean; color?: string }) {
  return (
    <>
      {[10, 19, 28].map((r, i) => (
        <Move key={r} show={on} scale={on ? 1 : 0.5} origin={[x, y]} ms={300 + i * 150}>
          <path d={`M${x + to * r * 0.6} ${y - r * 0.8} A${r} ${r} 0 0 ${to === 1 ? 1 : 0} ${x + to * r * 0.6} ${y + r * 0.8}`} fill="none" stroke={color} strokeWidth={3.4} strokeLinecap="round" />
        </Move>
      ))}
    </>
  );
}

const BAKING = [ClipboardCheck, Flame, Package, Store];

export const ideas: Idea[] = [
  {
    id: 'custom-notification-layout',
    name: 'Notification with your own layout',
    what: 'You draw the inside of the notification yourself: your colours, small pictures, your own rows.',
    use: 'A bakery app shows four little pictures: ordered, in the oven, packed, ready. The one for “now” lights up.',
    android: { since: 'Any version', effort: 'native', note: 'From Android 12 the system always keeps its own frame around your part.' },
    ios: false,
    gap: 'An iPhone never shows your drawing in the small banner. It can show it after a long press. That has its own card here.',
    how: 'A small layout file in XML and some Kotlin with `RemoteViews` and `DecoratedCustomViewStyle`. Make two layouts: one for closed (very low) and one for open.',
    trap: 'You get little room: a closed one can be only 48 dp high. Only simple blocks work, so no text field and no React components. Android 17 also limits how much memory it may use.',
    makers: 'Android’s docs say the background colour differs between phones, and that custom layouts behave differently from maker to maker. Use the system text styles.',
    unsure: 'Android 17 has a new switch to show your small icon on the card “instead of the launcher app icon”. The docs don’t say when, or on which phones, you get the launcher icon. Test it.',
    docs: [
      { title: 'Android docs: custom notifications', url: 'https://developer.android.com/develop/ui/views/notifications/custom-notification' },
      { title: 'Android docs: why own layouts differ per maker (at the end)', url: 'https://developer.android.com/develop/ui/views/notifications/live-update' },
      { title: 'Android docs: Notification, with EXTRA_PREFER_SMALL_ICON', url: 'https://developer.android.com/reference/android/app/Notification#EXTRA_PREFER_SMALL_ICON' },
      { title: 'Android 17 release notes', url: 'https://developer.android.com/about/versions/17/release-notes' },
    ],
    lesson: 'possible/custom-notifications',
    words: 'RemoteViews DecoratedCustomViewStyle setCustomContentView setCustomBigContentView custom view small icon launcher icon',
    hidden: true,
    apps: ['food', 'shopping', 'rides'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A plain notification opens and shows a drawn row of four baking steps. The third step lights up.',
      draw: (beat) => (
        <Phone os="android" wall="dark">
          <LockClock y={34} />
          <Move y={beat === 0 ? 20 : 0} show={beat > 0}>
            <Note y={47} title="Corner Bakery" text={beat < 3 ? 'Your bread is in the oven' : 'Packed. See you soon!'} fill={C.amber} of={Sandwich} h={beat < 2 ? 30 : 56}>
              <Move show={beat >= 2}>
                <Bar x={24} y={87} w={74} h={3} value={beat >= 3 ? 0.67 : 0.33} fill={C.amber} />
                {BAKING.map((Step, i) => {
                  const on = i <= (beat >= 3 ? 2 : 1);
                  return (
                    <g key={i}>
                      <circle cx={24 + i * 24.6} cy={88.5} r={8.5} fill={on ? C.amber : C.fill} stroke={C.paper} strokeWidth={1.5} style={{ transition: 'fill .4s' }} />
                      <Icon of={Step} x={19 + i * 24.6} y={83.5} size={10} color={on ? C.on : C.soft} />
                    </g>
                  );
                })}
              </Move>
            </Note>
          </Move>
          <Tap x={100} y={60} on={beat === 1} />
        </Phone>
      ),
    },
  },
  {
    id: 'notification-long-press',
    name: 'Your own screen after a long press',
    what: 'Hold a notification on an iPhone and it opens into a small screen that you drew. It can even have its own buttons.',
    use: 'A theatre app: hold the reminder and you see the map of the hall, with your two seats lit up.',
    android: false,
    gap: 'Android has no special screen for a long press. There your own layout is in the notification itself, closed and open.',
    ios: { since: 'Any version', effort: 'target', note: 'Buttons and switches inside it work since iOS 12.' },
    how: 'A **notification content extension**: a small extra program in Xcode, in Swift. It belongs to one kind of notification, named by its `category`.',
    trap: 'Most people never long press, so the short banner must be enough alone. Apple says not to load things from the internet there: use what is already on the phone.',
    docs: [
      { title: 'Apple docs: customizing the look of notifications', url: 'https://developer.apple.com/documentation/usernotificationsui/customizing-the-appearance-of-notifications' },
      { title: 'Apple docs: UNNotificationContentExtension', url: 'https://developer.apple.com/documentation/usernotificationsui/unnotificationcontentextension' },
    ],
    lesson: 'possible/custom-notifications',
    words: 'UNNotificationContentExtension content extension custom UI expanded haptic touch peek',
    hidden: true,
    apps: ['chat', 'travel', 'social'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A finger holds a notification. It grows into a map of theatre seats, and two seats light up.',
      draw: (beat) => {
        const open = beat >= 2;
        return (
          <>
            <Phone os="ios" wall="dark" cx={180}>
              <Move show={!open}>
                <LockClock y={38} />
              </Move>
              <Move y={open ? -28 : 0}>
                <Note y={50} title="Little Theatre" text="Tonight at 8" fill={C.rose} of={Ticket} h={open ? 78 : 30}>
                  <Move show={open}>
                    <Block x={34} y={81} w={52} h={5} r={2.5} fill={C.line} />
                    {[0, 1, 2].map((row) =>
                      [0, 1, 2, 3, 4, 5, 6, 7].map((seat) => {
                        const mine = beat === 3 && row === 1 && (seat === 4 || seat === 5);
                        return <rect key={`${row}-${seat}`} x={19 + seat * 10.6} y={92 + row * 11} width={8} height={8} rx={2.5} fill={mine ? C.rose : C.fill} stroke={mine ? C.rose : C.line} strokeWidth={0.8} style={{ transition: 'fill .4s' }} />;
                      }),
                    )}
                  </Move>
                </Note>
              </Move>
              <Tap x={70} y={66} on={beat === 1} hold />
            </Phone>
            <Tag x={8} y={76} sub={open ? 'you drew this' : 'and hold'}>
              {open ? 'Your seats' : 'Press'}
            </Tag>
          </>
        );
      },
    },
  },
  {
    id: 'big-picture',
    name: 'Notification with a big picture',
    what: 'A photo inside the notification. You see it before you open the app.',
    use: 'A bird club sends a photo of the owl somebody saw a minute ago.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'target', note: 'For a push, a small helper program downloads the photo. GIFs and short videos work too.' },
    how: 'Android: one setting in `react-native-notify-kit` (the big picture style). iOS: a **notification service extension**. The same library has a command that adds one for you.',
    trap: 'The picture must download first. On iOS the helper has about 30 seconds. If it is too slow, the notification comes without the picture. An image can be 10 MB at most there.',
    docs: [
      { title: 'Android docs: expanded notifications', url: 'https://developer.android.com/develop/ui/compose/notifications/expanded' },
      { title: 'Apple docs: modifying content', url: 'https://developer.apple.com/documentation/usernotifications/modifying-content-in-newly-delivered-notifications' },
      { title: 'Apple docs: attachments and their sizes', url: 'https://developer.apple.com/documentation/usernotifications/unnotificationattachment' },
      { title: 'react-native-notify-kit', url: 'https://github.com/marcocrupi/react-native-notify-kit' },
    ],
    words: 'BigPictureStyle rich push image attachment photo video gif UNNotificationServiceExtension mutable-content',
    apps: ['shopping', 'news', 'social', 'food'],
    variants: [
      { name: 'Small photo on the side', about: 'A little picture next to the text while the notification is closed. Good for a face or a product.' },
      { name: 'Big photo when opened', about: 'The photo fills the notification after you open it. Pick it when the picture is the news, like a new owl.' },
      { name: 'Big photo even when closed', about: 'From Android 12 the photo can take the place of the small one in the closed notification too.', only: 'android' },
      { name: 'Short video', about: 'The notification can play a video clip. Up to 50 MB, and the helper program must download it in time.', only: 'ios' },
    ],
    picture: {
      beats: 3,
      still: 2,
      alt: 'A notification with a tiny photo grows and shows the photo big.',
      draw: (beat) => (
        <>
          <Phone os="ios" wall="dark" cx={98}>
            <Move show={beat < 2}>
              <LockClock y={36} />
            </Move>
            <Move y={beat === 0 ? 30 : beat === 2 ? -26 : 0} show={beat > 0}>
              <Note y={50} title="Bird club" text="Look who is back!" fill={C.green} of={Bird} h={beat === 2 ? 78 : 30}>
                <Move x={beat === 2 ? 0 : 79} y={beat === 2 ? 0 : -23} scale={beat === 2 ? 1 : 0.21} origin={[11, 78]}>
                  <Photo x={11} y={78} w={98} h={45} />
                </Move>
              </Note>
            </Move>
            <Tap x={60} y={66} on={beat === 1} hold />
          </Phone>
          <Move show={beat > 0}>
            <Tag x={200} y={88} sub={beat === 2 ? 'big photo' : 'tiny photo'}>
              {beat === 2 ? 'Open' : 'Closed'}
            </Tag>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'message-with-face',
    name: 'Message with the sender’s face',
    what: 'A chat message shows who wrote it: their photo and name come first, not your app’s icon.',
    use: 'A choir app: “Mina: song 3 is too high!” comes with Mina’s photo, so you know it is not the whole choir.',
    android: { since: 'Any version', effort: 'library', note: 'From Android 11 chats can also get their own place at the top of the list. That needs some Kotlin.' },
    ios: { since: 'Any version', effort: 'target', note: 'It came with iOS 15. These can also get through a Focus.' },
    how: 'Android: the messaging style in `react-native-notify-kit`. For the place at the top, also a **conversation shortcut**. iOS: a capability in Xcode and `communicationInfo` in the same library. A push also needs a **notification service extension**.',
    trap: 'Only for real people who write to you now. Android says not to use it for email. Without a photo, Android shows the person’s initials.',
    makers: 'Android’s docs say chats look and act differently “on many phones”, so not on all of them.',
    docs: [
      { title: 'Android docs: people and conversations', url: 'https://developer.android.com/develop/ui/views/notifications/conversations' },
      { title: 'Apple docs: communication notifications', url: 'https://developer.apple.com/documentation/usernotifications/implementing-communication-notifications' },
      { title: 'react-native-notify-kit', url: 'https://github.com/marcocrupi/react-native-notify-kit' },
    ],
    lesson: 'possible/conversations',
    words: 'MessagingStyle conversation shortcut avatar INSendMessageIntent communication notifications chat person',
    hidden: true,
    apps: ['chat', 'social'],
    variants: [
      { name: 'One person', about: 'The face and name of the one person who wrote. For a chat between two people.' },
      { name: 'Group chat', about: 'The group name comes first, and each line says who wrote it. Without the group name it looks like a chat with one person.' },
    ],
    picture: {
      beats: 3,
      still: 2,
      alt: 'A chat notification with an app icon changes: now the face and the name of the sender come first.',
      draw: (beat) => {
        const face = beat > 0;
        return (
          <>
            <Phone os="android" cx={182}>
              <Note
                y={26}
                title={face ? 'Mina' : 'Choir app'}
                text={face ? 'Song 3 is too high!' : 'You have a new message'}
                h={beat === 2 ? 44 : 30}
                icon={
                  <g>
                    <Move show={!face} scale={face ? 0.4 : 1} origin={[19, 41]}>
                      <AppIcon x={11} y={33} size={16} fill={C.violet} of={Music} />
                    </Move>
                    <Move show={face} scale={face ? 1 : 0.4} origin={[19, 41]}>
                      <Face x={19} y={40} r={9} fill={C.rose} />
                      <circle cx={26} cy={47} r={4.6} fill={C.violet} stroke={C.paper} strokeWidth={1.2} />
                      <Icon of={Music} x={23.4} y={44.4} size={5.2} color={C.on} />
                    </Move>
                  </g>
                }
              >
                <Move show={beat === 2}>
                  <Words x={32} y={60} size={6.5} color={C.soft}>
                    Can we sing it lower?
                  </Words>
                </Move>
              </Note>
              <Move y={beat === 2 ? 14 : 0}>
                <Note y={61} title="Other app" fill={C.soft} />
              </Move>
            </Phone>
            <Move show={face} scale={face ? 1 : 0.5} origin={[45, 76]}>
              <Face x={45} y={70} r={27} fill={C.rose} />
              <Words x={45} y={118} size={11} bold middle>
                Mina
              </Words>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'reply-in-notification',
    name: 'Answer inside the notification',
    what: 'A text field in the notification. The person types an answer and never leaves the app they are in.',
    use: 'A plant-sitting app asks “Did the fern get water?” You type “Yes” in the middle of a film.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: 'You long press first. Then the field comes.' },
    how: '`react-native-notify-kit` or `expo-notifications`: give the notification an action with a text input. Your JS gets the text and sends it to your server.',
    trap: 'Your app may be closed when the answer comes, so the sending must work in the background. On Android, update the notification after sending, or the person can’t tell that it worked.',
    docs: [
      { title: 'Android docs: direct reply', url: 'https://developer.android.com/develop/ui/compose/notifications/create-notification' },
      { title: 'Apple docs: text input action', url: 'https://developer.apple.com/documentation/usernotifications/untextinputnotificationaction' },
      { title: 'Expo docs: notifications', url: 'https://docs.expo.dev/versions/latest/sdk/notifications/' },
    ],
    lesson: 'possible/conversations',
    words: 'RemoteInput direct reply inline reply quick reply UNTextInputNotificationAction',
    apps: ['chat', 'social', 'work'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A finger taps Reply in a notification, types Yes, and the answer appears in the notification.',
      draw: (beat) => (
        <Phone os="android">
          <Photo x={0} y={0} w={120} h={130} r={0} sky={C.night} land={C.violet} />
          <Block x={0} y={0} w={120} h={16} r={0} fill={C.paper} />
          <Note y={24} title="Plant sitter" text="Did the fern get water?" fill={C.green} of={Sprout} h={58}>
            <Move show={beat === 0}>
              <Button x={32} y={58} w={36} h={16} label="Reply" fill={C.fill} color={C.ink} />
            </Move>
            <Move show={beat === 1 || beat === 2}>
              <Block x={12} y={57} w={96} h={18} r={9} fill={C.fill} line={C.blue} />
              <Move show={beat === 2}>
                <Words x={21} y={69} size={8}>
                  Yes, all of it!
                </Words>
              </Move>
              <rect x={beat === 2 ? 67 : 21} y={61} width={1.2} height={10} fill={C.blue} />
              <circle cx={99} cy={66} r={6.5} fill={C.blue} />
              <path d="M96.5 66 h5 m-2.2 -2.4 l2.4 2.4 l-2.4 2.4" fill="none" stroke={C.on} strokeWidth={1.2} />
            </Move>
            <Move show={beat === 3} x={beat === 3 ? 0 : -8}>
              <Words x={32} y={62} size={7} bold color={C.blue}>
                You: Yes, all of it!
              </Words>
              <Icon of={Check} x={32} y={67} size={8} color={C.green} weight={3} />
              <Words x={42} y={73.5} size={6.5} color={C.soft}>
                Sent
              </Words>
            </Move>
          </Note>
          <Tap x={64} y={73} on={beat === 0} />
          <Tap x={99} y={66} on={beat === 2} />
        </Phone>
      ),
    },
  },
  {
    id: 'notification-buttons',
    name: 'Buttons in the notification',
    what: 'A few buttons under the text. A tap does the job, and the app does not have to open.',
    use: 'A pill app asks at 9. You tap “Took it” with the phone still locked, and the day is ticked off.',
    android: { since: 'Any version', effort: 'library', note: 'Three buttons at most.' },
    ios: { since: 'Any version', effort: 'library', note: 'Four at most. You see them after a long press.' },
    how: '`react-native-notify-kit` or `expo-notifications`. You name the buttons in JS and listen for the press, also when the app is in the background.',
    trap: 'On an iPhone the buttons are hidden until the long press, so many people never see them. Don’t add a button that only opens the app: a tap on the notification does that already.',
    docs: [
      { title: 'Android docs: add action buttons', url: 'https://developer.android.com/develop/ui/compose/notifications/create-notification' },
      { title: 'Apple docs: actionable notifications', url: 'https://developer.apple.com/documentation/usernotifications/declaring-your-actionable-notification-types' },
      { title: 'Apple design guide: notifications', url: 'https://developer.apple.com/design/human-interface-guidelines/notifications' },
    ],
    lesson: 'possible/conversations',
    words: 'action buttons addAction UNNotificationAction category snooze quick actions',
    apps: ['chat', 'work', 'fitness'],
    variants: [
      { name: 'Button that works in the background', about: 'The job is done and the app stays closed, like “Took it” or “Mark as read”. This is the most useful kind.' },
      { name: 'Button that opens the app', about: 'Opens the app on the right page, like “Show on map”. Pick it when the job needs the whole screen.' },
      { name: 'Button that asks to unlock first', about: 'A locked phone asks for the face, finger or code before it runs. For things like “Pay” or “Delete”. Android needs 12 or newer.' },
      { name: 'Red button for delete', about: 'iOS paints the button red, so people see that it removes or ends something. Use `destructive` on the action.', only: 'ios' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'On a locked phone a finger taps the button Took it in a notification. The notification leaves and a tick appears.',
      draw: (beat) => {
        const done = beat === 3;
        return (
          <Phone os="android" wall="dark">
            <LockClock y={34} />
            <Move x={done ? 24 : 0} show={!done}>
              <Note y={47} title="Pill box" text="Time for the blue one" fill={C.violet} of={Pill} h={52}>
                <Button x={11} y={77} w={47} h={16} label="Took it" fill={beat === 2 ? C.green : C.blue} />
                <Button x={62} y={77} w={47} h={16} label="Later" fill={C.fill} color={C.ink} />
              </Note>
            </Move>
            <Move show={done} scale={done ? 1 : 0.4} origin={[60, 72]}>
              <circle cx={60} cy={72} r={17} fill={C.green} />
              <Icon of={Check} x={49} y={61} size={22} color={C.on} weight={3} />
            </Move>
            <Tap x={52} y={93} on={beat === 1} />
          </Phone>
        );
      },
    },
  },
  {
    id: 'progress-in-notification',
    name: 'Progress bar in the notification',
    what: 'A bar that fills up while something long is going on, so the person can do other things and still look.',
    use: 'A hiking app saves the map of a whole valley for later. The bar tells you when you can leave the Wi-Fi.',
    android: { since: 'Any version', effort: 'library' },
    ios: false,
    gap: 'An iPhone notification has no bar. A Live Activity can show one. You find it in the area “Outside your app”.',
    how: '`react-native-notify-kit`: set `progress` with a max and a current number. Show the same notification id again to move the bar.',
    trap: 'Don’t update it many times a second: Android then skips some updates. Turn on “alert only once”, or the phone buzzes at every step. Remove the bar at the end.',
    docs: [
      { title: 'Android docs: updating a notification', url: 'https://developer.android.com/develop/ui/compose/notifications/create-notification' },
      { title: 'Android docs: Notification.Builder', url: 'https://developer.android.com/reference/android/app/Notification.Builder' },
      { title: 'react-native-notify-kit', url: 'https://github.com/marcocrupi/react-native-notify-kit' },
    ],
    words: 'setProgress download upload indeterminate loading bar setOnlyAlertOnce',
    apps: ['media', 'social', 'work'],
    variants: [
      { name: 'Bar that fills up', about: 'You know how much is done, like 40 of 100 MB. The bar grows each time you update it.' },
      { name: 'Bar that keeps moving', about: 'A bar that moves without an end, for when you can’t tell how long it takes, like “Getting ready”.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A bar in a notification fills up while a map is saved. At the end it says ready.',
      draw: (beat) => {
        const value = [0.1, 0.4, 0.8, 1][beat];
        return (
          <>
            <Phone os="android" cx={98}>
              <Note y={24} title="Valley map" text={beat === 3 ? 'Ready. Have a good walk!' : 'Saving for later'} fill={C.green} of={MapIcon} h={beat === 3 ? 30 : 46}>
                <Move show={beat < 3}>
                  <Bar x={32} y={57} w={76} h={6} value={value} fill={C.green} />
                </Move>
              </Note>
              <Move y={beat === 3 ? -16 : 0}>
                <Note y={75} title="Other app" fill={C.soft} />
              </Move>
            </Phone>
            <Words x={236} y={92} size={beat === 3 ? 17 : 24} bold middle color={C.green}>
              {beat === 3 ? 'Ready' : `${value * 100}%`}
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'live-update-android',
    name: 'Live update at the top of the screen',
    what: 'One notification that follows something from start to end. It stays on top and puts a small chip next to the clock.',
    use: 'A bike repair van drives to you. The chip says “5 m” while you play a game, and a tap shows the road.',
    android: { since: 'Android 16', effort: 'library', note: 'Asking for the chip and the top place needs a later update of Android 16 (API 36.1).' },
    ios: false,
    gap: 'The iPhone has its own version of this idea: Live Activities. You find them in the area “Outside your app”.',
    how: '`@use-voltra/android-client` can ask for it from JS. In Kotlin it is `ProgressStyle` plus `setRequestPromotedOngoing`. Android 17 adds a style with up to three numbers.',
    trap: 'Only for things the person started and that go on now: a ride, a workout, a meal on its way. No ads, no chat, no parcel that takes days. Your own layout is not allowed. People can turn it off for your app.',
    makers: 'Android’s docs say phone makers may add extra rules for who gets it. Check the maker’s own docs.',
    unsure: 'The guide says Android 16. The reference says the call that asks for the top place came with API 36.1. We found no page on what a phone with the first Android 16 shows.',
    docs: [
      { title: 'Android docs: live updates', url: 'https://developer.android.com/develop/ui/views/notifications/live-update' },
      { title: 'Android docs: progress-centric notifications', url: 'https://developer.android.com/develop/ui/compose/notifications/progress-centric' },
      { title: 'Android docs: MetricStyle (Android 17)', url: 'https://developer.android.com/reference/android/app/Notification.MetricStyle' },
      { title: 'Voltra, the library', url: 'https://github.com/callstackincubator/voltra' },
    ],
    refs: [
      { title: 'SamMobile: Google Maps was the first app with it', url: 'https://www.sammobile.com/news/google-maps-first-app-support-android-16-live-updates-notification/' },
    ],
    seenIn: ['Google Maps'],
    lesson: 'possible/live-activities',
    words: 'ProgressStyle promoted ongoing MetricStyle status bar chip live updates POST_PROMOTED_NOTIFICATIONS now bar',
    hidden: true,
    apps: ['food', 'rides', 'fitness'],
    variants: [
      { name: 'A road with a moving icon', about: 'A bar with steps and an icon that moves along it, like a van on the way. This is `ProgressStyle`, from Android 16.' },
      { name: 'Words only', about: 'A title and some text that you update, like “Table ready in 10 minutes”. A normal or big text notification.' },
      { name: 'Up to three numbers', about: 'Big numbers like steps, time and speed. One of them can go into the chip. This is `MetricStyle`, from Android 17.' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A chip with 5 m appears next to the clock. A tap opens a card where a van drives along a line to a house.',
      draw: (beat) => {
        const open = beat >= 2;
        const at = beat === 3 ? 66 : 28;
        return (
          <Phone os="android" wall="dark">
            <HomeIcons y={26} rows={3} />
            <Move show={open}>
              <rect width={120} height={250} fill={C.night} opacity={0.75} />
            </Move>
            <Move show={beat > 0} scale={beat > 0 ? 1 : 0.3} origin={[41, 9]}>
              <Block x={27} y={3.5} w={28} h={11} r={5.5} fill={C.amber} />
              <Icon of={Truck} x={29.5} y={5.5} size={7} color={C.on} />
              <Words x={38.5} y={11.4} size={6.5} bold color={C.on}>
                {beat === 3 ? '2 m' : '5 m'}
              </Words>
            </Move>
            <Tap x={46} y={18} on={beat === 1} />
            <Move show={open} y={open ? 0 : -40}>
              <Note y={24} title={beat === 3 ? 'Here in 2 minutes' : 'Here in 5 minutes'} text="Ben brings the new wheel" fill={C.amber} of={Wrench} h={66}>
                <Block x={14} y={70} w={42} h={5} r={2.5} fill={C.amber} />
                <Block x={58} y={70} w={34} h={5} r={2.5} fill={beat === 3 ? C.amber : C.line} />
                <circle cx={57} cy={72.5} r={3.4} fill={C.paper} stroke={C.amber} strokeWidth={1.4} />
                <Icon of={House} x={96} y={66} size={12} color={C.soft} />
                <Move x={at} ms={900}>
                  <circle cx={8} cy={72.5} r={9} fill={C.ink} />
                  <Icon of={Truck} x={2.5} y={67} size={11} color={C.paper} />
                </Move>
              </Note>
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'countdown-in-notification',
    name: 'Clock that counts inside a notification',
    what: 'A timer that runs up or down in the notification. The phone moves the numbers, not your app.',
    use: 'A laundry room app shows how long machine 4 still needs, down to the second.',
    android: { since: 'Any version', effort: 'library' },
    ios: false,
    gap: 'A normal iPhone notification has no running clock. A Live Activity can show one. See the area “Outside your app”.',
    how: '`react-native-notify-kit`: turn on `showChronometer`, set the direction to down, and give the end time as `timestamp`. You send it once.',
    trap: 'The clock only shows time. It does not ring at zero, so plan a second notification for the end. Set `timeoutAfter` too: from Android 8 the old clock then goes away by itself.',
    docs: [
      { title: 'Android docs: setTimeoutAfter', url: 'https://developer.android.com/reference/android/app/Notification.Builder#setTimeoutAfter(long)' },
      { title: 'Android docs: setUsesChronometer and setChronometerCountDown', url: 'https://developer.android.com/reference/android/app/Notification.Builder#setChronometerCountDown(boolean)' },
      { title: 'react-native-notify-kit', url: 'https://github.com/marcocrupi/react-native-notify-kit' },
    ],
    words: 'chronometer countdown timer stopwatch setUsesChronometer elapsed time',
    hidden: true,
    apps: ['cars', 'fitness', 'tools'],
    variants: [
      { name: 'Counts down', about: 'Shows the time left until an end time, like 12:04, 12:03... Good for a washing machine or a parking meter.' },
      { name: 'Counts up', about: 'Shows how long something is going on, like a stopwatch. Good for a run or a call. This is the normal way.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      ms: 1000,
      alt: 'A timer in a notification counts down second by second while the app sleeps.',
      draw: (beat) => (
        <>
          <Phone os="android" wall="dark" cx={182}>
            <LockClock y={34} />
            <Note y={48} title="Laundry room" text="Machine 4" fill={C.blue} of={WashingMachine} h={56}>
              <Words x={108} y={96} size={21} bold end color={C.blue}>
                {`12:0${4 - beat}`}
              </Words>
              <Move rotate={beat * 90} origin={[21, 89]} ms={900}>
                <circle cx={21} cy={89} r={7.5} fill="none" stroke={C.line} strokeWidth={2.4} />
                <path d="M21 81.5 A7.5 7.5 0 0 1 28.5 89" fill="none" stroke={C.blue} strokeWidth={2.4} strokeLinecap="round" />
              </Move>
            </Note>
          </Phone>
          <g opacity={0.55}>
            <AppIcon x={27} y={62} size={34} fill={C.blue} of={WashingMachine} />
          </g>
          <Move y={beat % 2 ? -3 : 0} ms={900}>
            <Words x={62} y={62} size={11} bold color={C.soft}>
              z
            </Words>
            <Words x={69} y={52} size={14} bold color={C.soft}>
              z
            </Words>
          </Move>
          <Words x={44} y={114} size={9} middle color={C.soft}>
            app is asleep
          </Words>
        </>
      ),
    },
  },
  {
    id: 'grouped-notifications',
    name: 'Many notifications in one stack',
    what: 'Notifications that belong together lie on one pile. A tap spreads them out.',
    use: 'A school app sends six notes about the class trip. They take the room of one, and the maths test stays easy to find.',
    android: { since: 'Any version', effort: 'library', note: 'Four or more from one app are grouped even if you do nothing.' },
    ios: { since: 'Any version', effort: 'library' },
    how: 'Give them the same name for the group: `groupId` on Android and `threadId` on iOS in `react-native-notify-kit`. Android also wants one **summary** notification for the pile.',
    trap: 'Don’t forget the summary: Android’s docs say a group needs it. A pile does not make too many messages okay: often one notification that you update is better.',
    makers: 'Android’s docs say the automatic pile can work differently on some types of devices. Set the group and the summary yourself if you need them.',
    docs: [
      { title: 'Android docs: groups of notifications', url: 'https://developer.android.com/develop/ui/views/notifications/group' },
      { title: 'Apple docs: threadIdentifier', url: 'https://developer.apple.com/documentation/usernotifications/unnotificationcontent/threadidentifier' },
      { title: 'react-native-notify-kit', url: 'https://github.com/marcocrupi/react-native-notify-kit' },
    ],
    words: 'setGroup group summary thread-id threadIdentifier stack bundle',
    apps: ['chat', 'work', 'news'],
    variants: [
      { name: 'One pile for the whole app', about: 'You set no group. iOS piles them by app, and Android does it once there are four or more. Fine for a small app.' },
      { name: 'One pile for each chat or topic', about: 'You give each its own group name, so the class trip and the maths test lie on two piles. Best for chat and email.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'Three notifications slide together into one stack. A tap spreads them out again.',
      draw: (beat) => {
        const stacked = beat === 1 || beat === 2;
        return (
          <Phone os="ios" wall="dark">
            <Move y={stacked ? -26 : 0} scale={stacked ? 0.84 : 1} origin={[60, 107]}>
              <Note y={77} title="Class trip" text="Who can bring a tent?" fill={C.amber} of={School} h={26}>
                <Move show={stacked}>
                  <Block x={9} y={79} w={102} h={22} fill={C.paper} />
                </Move>
              </Note>
            </Move>
            <Move y={stacked ? -2 : 0} scale={stacked ? 0.92 : 1} origin={[60, 75]}>
              <Note y={48} title="Class trip" text="Bus leaves at 7:30" fill={C.amber} of={School} h={26}>
                <Move show={stacked}>
                  <Block x={9} y={50} w={102} h={22} fill={C.paper} />
                </Move>
              </Note>
            </Move>
            <Move y={stacked ? 21 : 0}>
              <Note y={19} title="Class trip" text="Bring rain boots" fill={C.amber} of={School} h={26}>
                <Move show={stacked}>
                  <Block x={86} y={25} w={23} h={13} r={6.5} fill={C.fill} />
                  <Words x={97.5} y={34.3} size={7} bold middle>
                    3
                  </Words>
                </Move>
              </Note>
            </Move>
            <Tap x={62} y={56} on={beat === 2} />
          </Phone>
        );
      },
    },
  },
  {
    id: 'chat-bubbles',
    name: 'Chat bubble that floats over other apps',
    what: 'A round face floats at the edge of the screen. Tap it and the chat opens on top of what you are doing.',
    use: 'A cooking-together app: your friend’s bubble floats over the recipe, so you can ask “How much salt?”',
    android: { since: 'Android 11', effort: 'native', note: 'From Android 17 people can turn any app into a bubble by themselves.' },
    ios: false,
    gap: 'Nothing like it on an iPhone. The closest is a message with a face that you can answer right there.',
    how: 'Kotlin: `BubbleMetadata`, a conversation shortcut, and a second small `Activity` that shows one chat. That `Activity` can show a React Native screen.',
    trap: 'Only for chats. The person decides if they want bubbles, so it must also work as a normal notification. The bubble’s screen must fit into a small window.',
    docs: [
      { title: 'Android docs: bubbles', url: 'https://developer.android.com/develop/ui/compose/notifications/bubbles' },
      { title: 'Android docs: people and conversations', url: 'https://developer.android.com/develop/ui/views/notifications/conversations' },
      { title: 'Android 17 release notes', url: 'https://developer.android.com/about/versions/17/release-notes' },
    ],
    refs: [
      { title: 'Messenger help: bubbles on Android', url: 'https://www.messenger.com/help/1611232179138526' },
      { title: 'Samsung: bubbles for Google Messages and Messenger', url: 'https://www.samsung.com/us/support/answer/ANS10001570/' },
    ],
    seenIn: ['Google Messages', 'Messenger'],
    words: 'BubbleMetadata bubbles chat heads floating overlay conversation shortcut',
    apps: ['chat'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A round face floats over a recipe. A tap opens a small chat window on top.',
      draw: (beat) => {
        const open = beat === 3;
        return (
          <Phone os="android">
            <AppBar title="Onion soup" y={17} />
            <Icon of={ChefHat} x={96} y={18} size={13} color={C.soft} />
            <Photo x={10} y={36} w={100} h={32} sky={C.amber} land={C.rose} />
            <Lines x={10} y={75} w={[96, 84, 92, 60]} />
            <Move show={open} scale={open ? 1 : 0.15} origin={[102, 32]}>
              <Block x={8} y={44} w={104} h={90} r={10} fill={C.paper} line={C.line} />
              <Block x={15} y={52} w={66} h={15} r={7.5} fill={C.fill} />
              <Words x={21} y={62} size={7}>
                How much salt?
              </Words>
              <Block x={51} y={72} w={54} h={15} r={7.5} fill={C.blue} />
              <Words x={57} y={82} size={7} color={C.on}>
                One spoon!
              </Words>
              <Block x={15} y={92} w={90} h={11} r={5.5} fill="none" line={C.line} />
            </Move>
            <Move show={beat > 0} x={beat > 0 ? 0 : 34} y={open ? -28 : 0}>
              <circle cx={101} cy={58} r={14} fill={C.paper} stroke={C.line} strokeWidth={0.8} />
              <Face x={101} y={58} r={12} fill={C.violet} />
              <Move show={!open}>
                <circle cx={110} cy={48} r={4.5} fill={C.rose} />
              </Move>
            </Move>
            <Tap x={92} y={68} on={beat === 2} />
          </Phone>
        );
      },
    },
  },
  {
    id: 'notification-sound',
    name: 'Your own sound and buzz',
    what: 'The notification plays your sound file. On Android it can also shake the phone in your own rhythm.',
    use: 'A dog door app barks once when the dog comes home. You know it without looking.',
    android: { since: 'Any version', effort: 'library', note: 'From Android 8 the sound belongs to the channel, not to one notification.' },
    ios: { since: 'Any version', effort: 'library', note: 'Only the sound. Apple says apps can’t choose the buzz.' },
    how: 'Put a short sound file into both native projects and name it in `react-native-notify-kit` or `expo-notifications`. On Android you set it, and the buzz rhythm, on the channel.',
    trap: 'iOS: the file must be under 30 seconds, or you get the normal sound. Android: once a channel exists, you can’t change its sound. You need a new channel. Loud sounds annoy people fast.',
    docs: [
      { title: 'Android docs: notification channels', url: 'https://developer.android.com/develop/ui/compose/notifications/channels' },
      { title: 'Apple design guide: notifications', url: 'https://developer.apple.com/design/human-interface-guidelines/notifications' },
      { title: 'Apple docs: UNNotificationSound', url: 'https://developer.apple.com/documentation/usernotifications/unnotificationsound' },
      { title: 'Expo docs: notifications', url: 'https://docs.expo.dev/versions/latest/sdk/notifications/' },
    ],
    words: 'custom sound vibration pattern setVibrationPattern setSound caf wav ringtone haptic',
    apps: ['chat', 'food', 'money'],
    picture: {
      beats: 4,
      still: 1,
      ms: 700,
      alt: 'A phone shakes and sound waves come out of it, with the word Woof and a dog.',
      draw: (beat) => {
        const on = beat === 1 || beat === 2;
        return (
          <>
            <Move rotate={beat === 1 ? -4 : beat === 2 ? 4 : 0} origin={[140, 90]} ms={180}>
              <Phone os="android" view="whole" wall="dark" bare>
                <Move show={beat > 0} y={beat > 0 ? 0 : 14}>
                  <Block x={8} y={84} w={104} h={62} r={14} fill={C.paper} />
                  <AppIcon x={16} y={98} size={34} fill={C.amber} of={Dog} />
                  <Lines x={58} y={104} w={[42, 32]} gap={13} h={7} />
                </Move>
              </Phone>
            </Move>
            <Sound x={184} y={90} on={on} />
            <Sound x={96} y={90} to={-1} on={on} />
            <Move show={on} scale={on ? 1 : 0.6} origin={[245, 60]}>
              <Words x={245} y={50} size={17} bold middle color={C.amber}>
                Woof!
              </Words>
            </Move>
            <Move show={on} scale={on ? 1 : 0.6} origin={[34, 60]}>
              <Words x={34} y={50} size={13} bold middle color={C.soft}>
                bzz bzz
              </Words>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'time-sensitive',
    name: 'Notification that gets through a Focus',
    what: 'When someone turned on a Focus (like Sleep or Work), most notifications wait. This kind still comes through.',
    use: 'A grocery box app: “The driver is at your door” gets through. “New recipes this week” waits until later.',
    android: false,
    gap: 'On Android the person decides, not you: in the settings they can let one kind of notification (a channel) through Do Not Disturb.',
    ios: { since: 'Any version', effort: 'library', note: 'It came with iOS 15.' },
    how: 'Turn on “Time Sensitive Notifications” for your app in Xcode. Then set the interruption level to `timeSensitive`, in JS or in the push from your server.',
    trap: 'Only for things that happen now or within an hour, says Apple. Never for ads. iOS asks people from time to time if yours are worth it, and one tap turns them off.',
    docs: [
      { title: 'Apple docs: the timeSensitive level', url: 'https://developer.apple.com/documentation/usernotifications/unnotificationinterruptionlevel/timesensitive' },
      { title: 'Apple design guide: managing notifications', url: 'https://developer.apple.com/design/human-interface-guidelines/managing-notifications' },
      { title: 'Android docs: Do Not Disturb', url: 'https://developer.android.com/develop/ui/compose/notifications' },
    ],
    words: 'interruptionLevel interruption-level time sensitive focus mode do not disturb DND setBypassDnd',
    apps: ['food', 'rides', 'money', 'travel'],
    variants: [
      { name: 'Quiet', about: 'No sound and the screen stays dark. It waits in the list. Good for “New recipes this week”. In code: `passive`.' },
      { name: 'Normal', about: 'Sound and a banner, but a Focus holds it back. What you get if you set nothing. In code: `active`.' },
      { name: 'Time Sensitive', about: 'Gets through a Focus. Only for things that matter now, like the driver at the door. In code: `timeSensitive`.' },
      { name: 'Critical', about: 'Rings even on a muted phone. Only with Apple’s permit. It has its own card on this map.' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A phone is in Sleep focus. One notification is held back, and the urgent one comes through.',
      draw: (beat) => (
        <>
          <Phone os="ios" wall="dark" cx={98}>
            <LockClock y={34} />
            <Block x={39} y={44} w={42} h={13} r={6.5} fill={C.violet} />
            <Icon of={Moon} x={45} y={46.5} size={8} color={C.on} />
            <Words x={56} y={53.3} size={7} bold color={C.on}>
              Sleep
            </Words>
            <Move show={beat === 3} y={beat === 3 ? 0 : 34}>
              <rect x={6} y={62} width={108} height={37} rx={9} fill={C.paper} />
              <Words x={32} y={71} size={6.5} bold color={C.amber}>
                TIME SENSITIVE
              </Words>
              <AppIcon x={11} y={72} size={16} fill={C.green} of={ShoppingBasket} />
              <Words x={32} y={81} size={7} bold>
                Grocery box
              </Words>
              <Words x={32} y={91} size={6.5} color={C.soft}>
                The driver is at your door
              </Words>
            </Move>
          </Phone>
          <Move x={beat === 1 ? -9 : 0}>
            <Block x={204} y={42} w={68} h={34} r={8} fill={C.paper} line={C.line} />
            <AppIcon x={210} y={51} size={15} fill={C.green} of={ShoppingBasket} />
            <Words x={229} y={57} size={8.5} bold>
              Recipes
            </Words>
            <Lines x={229} y={63} w={[34]} />
          </Move>
          <Move show={beat >= 2}>
            <Words x={238} y={92} size={9} middle color={C.soft}>
              waits
            </Words>
          </Move>
          <Move x={beat === 3 ? -100 : 0} show={beat === 2}>
            <Block x={204} y={108} w={68} h={34} r={8} fill={C.paper} line={C.amber} />
            <AppIcon x={210} y={117} size={15} fill={C.green} of={ShoppingBasket} />
            <Words x={229} y={123} size={8.5} bold>
              Driver
            </Words>
            <Lines x={229} y={129} w={[34]} />
          </Move>
          <Move show={beat === 3}>
            <Words x={238} y={129} size={9} middle bold color={C.amber}>
              gets through
            </Words>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'critical-alerts',
    name: 'Alarm that rings on a silent phone',
    what: 'A notification with a loud sound, even when the phone is muted or in Do Not Disturb.',
    use: 'A gas sensor in the cellar wakes the whole family at night, although every phone is on silent.',
    android: { since: 'Android 8', effort: 'library', note: 'The sound must count as an alarm. The person sets how loud alarms are.' },
    ios: { since: 'Any version', effort: 'library', note: 'It works only after Apple says yes to your app. You choose how loud.' },
    how: 'iOS: fill out Apple’s form for the **critical alerts entitlement** (a permit in your app). Then ask the person in JS, with `react-native-notify-kit` or `expo-notifications`. Android: in `expo-notifications`, make a channel with the audio usage `ALARM`.',
    trap: 'Apple says yes to few apps: health, safety, home, public warnings. Plan for a “no”. On Android, “Total silence” blocks alarms too. For a planned time, like a wake-up alarm, iOS 26 has AlarmKit, without the form.',
    unsure: 'Android’s docs say alarms have their own volume, and Do Not Disturb can let them through. We found no page that promises it for a notification on a muted phone. Test it.',
    docs: [
      { title: 'Apple docs: critical alerts entitlement', url: 'https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.usernotifications.critical-alerts' },
      { title: 'Apple docs: alarms at a planned time', url: 'https://developer.apple.com/documentation/alarmkit/scheduling-an-alarm-with-alarmkit' },
      { title: 'Android docs: Do Not Disturb and alarms', url: 'https://developer.android.com/develop/ui/compose/notifications' },
      { title: 'Expo docs: channels and audio usage', url: 'https://docs.expo.dev/versions/latest/sdk/notifications/' },
    ],
    words: 'critical alert entitlement mute switch silent do not disturb emergency volume defaultCritical USAGE_ALARM AndroidAudioUsage AlarmKit',
    apps: ['home', 'fitness'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A muted phone gets a red warning about gas, and loud sound waves come out of it.',
      draw: (beat) => {
        const loud = beat >= 2;
        return (
          <>
            <Phone os="ios" wall="dark" cx={98}>
              <Move show={loud}>
                <rect width={120} height={250} fill={C.rose} opacity={0.4} />
              </Move>
              <LockClock y={36} />
              <Move show={beat > 0} y={beat > 0 ? 0 : 30} scale={beat === 3 ? 1.03 : 1} origin={[60, 70]} ms={250}>
                <Note y={52} title="Gas in the cellar" text="Open the windows!" fill={C.rose} of={Siren} h={34} />
              </Move>
            </Phone>
            <Sound x={192} y={72} on={loud} color={C.rose} />
            <Move y={loud ? 0 : -38} ms={500}>
              <Icon of={BellOff} x={220} y={110} size={20} color={C.soft} />
              <Words x={230} y={145} size={9} middle color={C.soft}>
                on silent
              </Words>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'full-screen-alert',
    name: 'Call or alarm that fills the screen',
    what: 'The locked phone wakes up and your screen covers everything, like a phone call or an alarm clock.',
    use: 'An app for people who dig for clams: at 5:10 the whole screen says “Low tide” with one big Stop button.',
    android: { since: 'Any version', effort: 'library', note: 'Since Android 14 only calling and alarm apps get it by default.' },
    ios: { since: 'Any version', effort: 'library', note: 'For calls. Alarms need iOS 26.' },
    how: 'Android: `fullScreenAction` in `react-native-notify-kit`. iOS calls: `react-native-callkeep`, which shows Apple’s own call screen. iOS alarms: Apple’s AlarmKit, for example with `react-native-ios-alarmkit`.',
    trap: 'Other apps must send the person to a settings page to allow it, and Google Play wants a form. While the phone is in use, Android shows only a card at the top.',
    makers: 'Android’s docs leave it to each phone maker to say which apps get it by default. Ask the phone first with `canUseFullScreenIntent`.',
    docs: [
      { title: 'Android 14: full-screen notifications', url: 'https://developer.android.com/about/versions/14/behavior-changes-14' },
      { title: 'Android docs for makers: full-screen limits', url: 'https://source.android.com/docs/core/permissions/fsi-limits' },
      { title: 'Google Play: full-screen rules', url: 'https://support.google.com/googleplay/android-developer/answer/13392821' },
      { title: 'Apple docs: AlarmKit', url: 'https://developer.apple.com/documentation/alarmkit' },
      { title: 'Apple docs: CallKit', url: 'https://developer.apple.com/documentation/callkit' },
    ],
    words: 'USE_FULL_SCREEN_INTENT setFullScreenIntent incoming call CallKit AlarmKit CallStyle alarm clock ringing',
    apps: ['chat', 'tools'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A dark phone wakes up. A whole screen says Low tide with a clock and a big Stop button.',
      draw: (beat) => {
        const on = beat === 1 || beat === 2;
        return (
          <>
            <Phone os="android" view="whole" bare wall="dark">
              <rect width={120} height={250} fill="#000" />
              <Move show={on} scale={on ? 1 : 0.7} origin={[60, 125]}>
                <rect width={120} height={250} fill={C.amber} />
                <Move rotate={beat === 1 ? -10 : beat === 2 ? 10 : 0} origin={[60, 66]} ms={200}>
                  <Icon of={AlarmClock} x={36} y={42} size={48} color={C.on} />
                </Move>
                <Words x={60} y={132} size={36} bold middle color={C.on}>
                  5:10
                </Words>
                <Words x={60} y={153} size={15} middle color={C.on}>
                  Low tide
                </Words>
                <Button x={18} y={186} w={84} h={34} label="Stop" fill={C.on} color={C.night} size={17} />
              </Move>
            </Phone>
            <Tap x={156} y={156} on={beat === 2} />
            <Sound x={184} y={62} on={on} />
            <Sound x={96} y={62} to={-1} on={on} />
            <Words x={48} y={132} size={9} middle color={C.soft}>
              {on ? 'wakes up' : 'screen off'}
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'notification-channels',
    name: 'Switches for each kind of notification',
    what: 'In the phone’s settings your app has a list of kinds. People turn off one kind and keep the rest.',
    use: 'A running club app: someone turns off “New photos” but still hears when the race starts early.',
    android: { since: 'Android 8', effort: 'library', note: 'You must have at least one, or nothing shows up.' },
    ios: false,
    gap: 'iOS has one set of switches for the whole app. Build your own list inside the app. iOS can show a button that opens it.',
    how: 'Create **channels** when the app starts, with `react-native-notify-kit` or `expo-notifications`. Give each a clear name: people read it in the settings. Then name the channel in every notification.',
    trap: 'After you create a channel, only the person can change how loud it is. If you put everything into one channel called “General”, people turn off all of it.',
    docs: [
      { title: 'Android docs: notification channels', url: 'https://developer.android.com/develop/ui/compose/notifications/channels' },
      { title: 'Apple docs: button for your own settings', url: 'https://developer.apple.com/documentation/usernotifications/unauthorizationoptions/providesappnotificationsettings' },
      { title: 'Expo docs: notifications', url: 'https://docs.expo.dev/versions/latest/sdk/notifications/' },
    ],
    words: 'NotificationChannel categories importance channel group settings mute providesAppNotificationSettings',
    apps: ['news', 'social', 'shopping'],
    variants: [
      { name: 'Urgent', about: 'Makes a sound and pops up over the screen. Only for things that can’t wait, like “Your race starts early”.' },
      { name: 'High', about: 'Makes a sound, but does not pop up. The normal level for most notifications.' },
      { name: 'Medium', about: 'No sound. It waits in the list. Good for things like “New photos from the race”.' },
      { name: 'Low', about: 'No sound and no icon at the top of the screen. For things people look at only when they want to.' },
    ],
    picture: {
      beats: 3,
      still: 2,
      alt: 'A settings list with three kinds of notifications. A finger turns off only New photos.',
      draw: (beat) => (
        <Phone os="android">
          <AppIcon x={10} y={19} size={15} fill={C.rose} of={Footprints} />
          <Words x={30} y={30} size={9} bold>
            Running club
          </Words>
          {['Race news', 'New photos', 'Training plan'].map((name, i) => {
            const on = i !== 1 || beat < 2;
            return (
              <g key={name}>
                <Block x={7} y={41 + i * 22} w={106} h={19} r={6} fill={C.fill} />
                <Icon of={on ? Bell : BellOff} x={12} y={46 + i * 22} size={9} color={on ? C.ink : C.soft} />
                <Words x={26} y={53 + i * 22} size={7.5} color={on ? C.ink : C.soft}>
                  {name}
                </Words>
                <Switch x={90} y={45.5 + i * 22} on={on} />
              </g>
            );
          })}
          <Tap x={100} y={73} on={beat === 1} />
        </Phone>
      ),
    },
  },
  {
    id: 'quiet-trial-notifications',
    name: 'Notifications without asking first',
    what: 'No question on day one. Your first notifications arrive quietly, and each one has buttons to keep them or turn them off.',
    use: 'A museum app shows you one good example first: “Free entry on Sunday”. Then you decide.',
    android: false,
    gap: 'Android has no trial like this. From Android 13 a new app must ask before it can show notifications.',
    ios: { since: 'Any version', effort: 'library', note: 'It came with iOS 12.' },
    how: 'Ask for **provisional** permission: `provisional: true` in `react-native-notify-kit`, or `allowProvisional` in `expo-notifications`. iOS says yes right away and shows no question.',
    trap: 'No sound, no banner, nothing on the lock screen: only in the list of old notifications. Many people miss them. Even after “Keep” they stay quiet, until the person changes it in the settings.',
    docs: [
      { title: 'Apple docs: asking for permission, with trial notifications', url: 'https://developer.apple.com/documentation/usernotifications/asking-permission-to-use-notifications' },
      { title: 'Android docs: notification permission', url: 'https://developer.android.com/develop/ui/compose/notifications/notification-permission' },
      { title: 'Expo docs: notifications', url: 'https://docs.expo.dev/versions/latest/sdk/notifications/' },
    ],
    words: 'provisional authorization quiet delivery permission prompt opt-in POST_NOTIFICATIONS',
    hidden: true,
    apps: ['news', 'shopping'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A silent phone. A finger swipes up and finds a quiet notification with the buttons Keep and Turn off.',
      draw: (beat) => {
        const list = beat >= 2;
        return (
          <>
            <Phone os="ios" wall="dark" cx={182}>
              <Move y={list ? -44 : 0} show={!list}>
                <LockClock y={48} />
              </Move>
              <Move show={list} y={list ? 0 : 50}>
                <Note y={26} title="City museum" text="Free entry on Sunday" fill={C.amber} of={Landmark} h={54}>
                  <Button x={11} y={57} w={47} h={16} label={beat === 3 ? 'Kept' : 'Keep'} fill={beat === 3 ? C.green : C.blue} />
                  <Button x={62} y={57} w={47} h={16} label="Turn off" fill={C.fill} color={C.ink} />
                </Note>
              </Move>
              <Move y={beat === 1 ? -26 : 0} show={beat === 1} ms={700}>
                <Tap x={60} y={94} />
              </Move>
              <Tap x={49} y={74} on={beat === 2} />
            </Phone>
            <Icon of={BellOff} x={34} y={62} size={22} color={C.soft} />
            <Words x={45} y={102} size={10} bold middle>
              No sound
            </Words>
            <Words x={45} y={115} size={10} bold middle>
              No question
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'hide-on-lock-screen',
    name: 'Text that stays hidden until you unlock',
    what: 'On the lock screen the notification says only “1 new letter”. The real words show after you unlock.',
    use: 'A pen friend app hides the letter, so nobody reads it over your shoulder.',
    android: { since: 'Any version', effort: 'library', note: 'You choose the words people see before.' },
    ios: { since: 'iOS 11', effort: 'library', note: 'The person decides. You choose the words.' },
    how: '`react-native-notify-kit`. Android: set `visibility` to **private**. iOS: make a notification category (a named kind of notification) with your `hiddenPreviewsBodyPlaceholder` text.',
    trap: 'On iPhone you can’t force it: it follows the setting “Show Previews”. So never put a code or a health result in a notification. Say “You have a new result” and show it in the app.',
    docs: [
      { title: 'Android docs: lock screen visibility', url: 'https://developer.android.com/develop/ui/views/notifications/build-notification' },
      { title: 'Apple docs: hiddenPreviewsBodyPlaceholder', url: 'https://developer.apple.com/documentation/usernotifications/unnotificationcategory/hiddenpreviewsbodyplaceholder' },
      { title: 'react-native-notify-kit', url: 'https://github.com/marcocrupi/react-native-notify-kit' },
    ],
    words: 'VISIBILITY_PRIVATE privacy secret preview lockscreen',
    apps: ['chat', 'money', 'fitness'],
    variants: [
      { name: 'Everything shows', about: 'All the words are on the lock screen. Fine when nothing is private, like a bus time.', only: 'android' },
      { name: 'Icon and title only', about: 'The lock screen shows your icon and the title, and hides the rest of the text.', only: 'android' },
      { name: 'Your own cover words', about: 'You write what shows instead, like “1 new letter”. On iOS it is used when the person turned previews off.' },
      { name: 'Nothing on the lock screen', about: 'No part of the notification is on the lock screen. For things that must stay secret.', only: 'android' },
    ],
    picture: {
      beats: 4,
      still: 1,
      ms: 1500,
      alt: 'A locked phone shows only “1 new letter”. After it unlocks, the words of the letter appear.',
      draw: (beat) => {
        const open = beat >= 2;
        return (
          <>
            <Phone os="ios" wall="dark" cx={184}>
              <LockClock y={34} />
              <Move show={beat > 0} y={beat > 0 ? 0 : 18}>
                <Note y={52} title={open ? 'Aiko' : 'Pen friends'} text={open ? 'I have a secret for you' : '1 new letter'} fill={C.violet} of={Mail} />
              </Move>
            </Phone>
            <circle cx={46} cy={76} r={24} fill={open ? C.green : C.fill} style={{ transition: 'fill .4s' }} />
            <Move show={!open}>
              <Icon of={Lock} x={34} y={64} size={24} />
            </Move>
            <Move show={open}>
              <Icon of={LockOpen} x={34} y={64} size={24} color={C.on} />
            </Move>
            <Words x={46} y={118} size={10} bold middle>
              {open ? 'Unlocked' : 'Locked'}
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'update-notification',
    name: 'Notification that changes or disappears',
    what: 'You can change a notification that is already there, or take it away when it is not true any more.',
    use: 'A bus app: “5 min” turns into “2 min”, and after the bus has left, the notification is gone.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: 'Show it again with the same `id`, or cancel that `id`, in `react-native-notify-kit`. From a server to an iPhone: send the same `apns-collapse-id`, and the new one takes the old one’s place.',
    trap: 'Tell Android to alert only once, or every change buzzes. To take one away your code must run on the phone, and a closed app may not get the chance. From Android 8, `timeoutAfter` removes it after a time you set.',
    docs: [
      { title: 'Android docs: update or remove', url: 'https://developer.android.com/develop/ui/compose/notifications/create-notification' },
      { title: 'Apple docs: the identifier of a notification', url: 'https://developer.apple.com/documentation/usernotifications/unnotificationrequest/identifier' },
      { title: 'Apple docs: sending requests to APNs', url: 'https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns' },
    ],
    words: 'notify same id cancel removeDeliveredNotifications apns-collapse-id setOnlyAlertOnce setTimeoutAfter replace',
    apps: ['rides', 'food', 'travel'],
    picture: {
      beats: 4,
      still: 1,
      alt: 'The number in a bus notification goes from 5 to 2 minutes, then to now. Then the notification is gone.',
      draw: (beat) => {
        const gone = beat === 3;
        return (
          <>
            <Phone os="ios" wall="dark" cx={98}>
              <LockClock y={36} />
              <Move show={!gone} scale={gone ? 0.8 : 1} origin={[60, 72]}>
                <Note y={52} title="Bus 12" text="Mill Road" fill={C.blue} of={Bus} h={38}>
                  <Words x={107} y={78} size={15} bold end color={beat >= 2 ? C.green : C.blue}>
                    {beat === 0 ? '5 min' : beat === 1 ? '2 min' : 'Now'}
                  </Words>
                </Note>
              </Move>
            </Phone>
            <Block x={196} y={128} w={78} h={4} r={2} fill={C.line} />
            <Move x={[0, 26, 46, 90][beat]} show={!gone} ms={900}>
              <Block x={196} y={96} w={34} h={26} r={6} fill={C.blue} />
              <Block x={200} y={101} w={11} h={8} r={2} fill={C.on} />
              <Block x={214} y={101} w={11} h={8} r={2} fill={C.on} />
              <circle cx={204} cy={123} r={4.5} fill={C.ink} />
              <circle cx={222} cy={123} r={4.5} fill={C.ink} />
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'local-notifications',
    name: 'Reminder without a server',
    what: 'The phone plans the notification itself. It comes at the right time, also with no internet and with the app closed.',
    use: 'A plant app: you say “cactus, Tuesday at 9:41”, and it works in a cabin with no signal.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: 'It can also go off when you arrive at a place, but that needs some Swift.' },
    how: '`react-native-notify-kit` or `expo-notifications`: give a date or a rhythm. You still need the person’s permission, but no push server and no Firebase.',
    trap: 'Android may be up to an hour late, or more when it saves battery. For an exact time you need a special permission. From Android 14 the person must turn it on in the settings. Cancel the old reminder when the plan changes.',
    unsure: 'People say iOS keeps only 64 planned notifications per app. Apple writes this only on an old, replaced page. To be safe, plan the next few and add more later.',
    docs: [
      { title: 'Apple docs: planning a local notification', url: 'https://developer.apple.com/documentation/usernotifications/scheduling-a-notification-locally-from-your-app' },
      { title: 'Android docs: alarms and exact times', url: 'https://developer.android.com/develop/background-work/services/alarms' },
      { title: 'Apple’s old page with the 64 limit', url: 'https://developer.apple.com/documentation/uikit/uilocalnotification' },
      { title: 'Expo docs: notifications', url: 'https://docs.expo.dev/versions/latest/sdk/notifications/' },
    ],
    words: 'local notification schedule trigger UNCalendarNotificationTrigger UNLocationNotificationTrigger AlarmManager SCHEDULE_EXACT_ALARM offline reminder',
    apps: ['fitness', 'learning', 'work'],
    variants: [
      { name: 'At a date and time', about: 'Once, at the time you give, like Tuesday at 9:41. Good for a meeting or a plant to water.' },
      { name: 'Again every day or week', about: 'The same reminder comes back in a rhythm, like every day at 8. Good for a habit or a lesson.' },
      { name: 'After a wait', about: 'Comes after a number of minutes, like 20 minutes from now. Good for “Your tea is ready”.' },
      { name: 'When you arrive at a place', about: 'iOS shows it when the phone enters an area, like the shop. Needs location permission and some Swift.', only: 'ios' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'Someone saves a reminder in an app. Later, with no internet, the locked phone shows it on time.',
      draw: (beat) => {
        const later = beat >= 2;
        return (
          <>
            <Phone os="ios" cx={98} bare>
              <AppBar title="My cactus" y={16} />
              <Block x={10} y={38} w={100} h={24} r={7} />
              <Icon of={AlarmClock} x={16} y={44} size={12} color={C.green} />
              <Words x={34} y={53} size={8.5} bold>
                Tuesday 9:41
              </Words>
              <Button x={10} y={72} w={100} h={19} label={beat === 1 ? 'Saved' : 'Remind me'} fill={C.green} size={8.5} />
              <Tap x={82} y={84} on={beat === 1} />
              <Move show={later}>
                <rect width={120} height={250} fill={C.night} />
                <LockClock y={38} />
              </Move>
              <Move show={beat === 3} y={beat === 3 ? 0 : 30}>
                <Note y={56} title="My cactus" text="I am thirsty!" fill={C.green} of={Sprout} h={32} />
              </Move>
            </Phone>
            <Icon of={CloudOff} x={222} y={62} size={26} color={C.soft} />
            <Words x={235} y={106} size={10} bold middle>
              No internet
            </Words>
          </>
        );
      },
    },
  },
];
