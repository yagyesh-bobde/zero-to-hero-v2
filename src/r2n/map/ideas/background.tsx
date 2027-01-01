import { AlarmClock, BellOff, Bus, Check, Download, Film, Footprints, GlassWater, Map as MapIcon, Moon, Music, Navigation, Newspaper, Phone as Call, Pill, Plus, RefreshCw, Rocket, Sun, X, Zap, Lock, MapPin } from 'lucide-react';
import { AppBar, AppIcon, Bar, Block, Button, C, Face, HomeIcons, Icon, Lines, LockClock, Move, Note, Phone, Photo, Tag, Tap, Words } from '../pic';
import type { Idea } from '../types';

/** A round clock with one long and one short hand. Angles in degrees, 0 is twelve o'clock. */
function Dial({ x, y, r, long, short }: { x: number; y: number; r: number; long: number; short: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={C.paper} stroke={C.ink} strokeWidth={3} />
      {[0, 90, 180, 270].map((turn) => (
        <rect key={turn} x={x - 1} y={y - r + 4} width={2} height={5} fill={C.soft} transform={`rotate(${turn} ${x} ${y})`} />
      ))}
      <Move rotate={short} origin={[x, y]}>
        <rect x={x - 2} y={y - r * 0.5} width={4} height={r * 0.5} rx={2} fill={C.ink} />
      </Move>
      <Move rotate={long} origin={[x, y]}>
        <rect x={x - 1.5} y={y - r * 0.74} width={3} height={r * 0.74} rx={1.5} fill={C.rose} />
      </Move>
      <circle cx={x} cy={y} r={3.5} fill={C.ink} />
    </g>
  );
}

export const ideas: Idea[] = [
  {
    id: 'background-refresh',
    name: 'Fresh content before you open the app',
    what: 'Now and then the phone wakes your closed app for a moment, so it can fetch new things.',
    use: 'A village news app loads the morning stories at six. You read them on the bus, with no signal.',
    android: { since: 'Any version', effort: 'library', note: 'At most every 15 minutes, often much less.' },
    ios: { since: 'Any version', effort: 'library', note: 'About 30 seconds of work. iOS picks the moment.' },
    how: '`react-native-background-fetch`, or `expo-background-task` if your app uses Expo modules. Under it are **WorkManager** or JobScheduler on Android, and **BGTaskScheduler** on iOS. On iOS, the Expo one waits until nobody is using the phone.',
    trap: 'You ask, the phone decides. If somebody rarely opens your app, it rarely runs. Never build something that must happen on time on this.',
    makers: 'Android’s docs say every phone maker can set its own rules for apps that are not used much.',
    docs: [
      { title: 'Android docs: define work', url: 'https://developer.android.com/develop/background-work/background-tasks/persistent/getting-started/define-work' },
      { title: 'Apple docs: background strategies', url: 'https://developer.apple.com/documentation/backgroundtasks/choosing-background-strategies-for-your-app' },
      { title: 'Android docs: app standby buckets', url: 'https://developer.android.com/topic/performance/appstandby' },
      { title: 'react-native-background-fetch', url: 'https://github.com/transistorsoft/react-native-background-fetch' },
      { title: 'expo-background-task', url: 'https://docs.expo.dev/versions/latest/sdk/background-task/' },
    ],
    lesson: 'ios/background',
    words: 'BGAppRefreshTask WorkManager PeriodicWorkRequest background fetch sync offline standby buckets',
    apps: ['news', 'tools', 'work'],
    variants: [
      { name: 'Again and again', about: 'The phone runs it now and then. On Android at most every 15 minutes. Pick it to keep news or mail fresh.' },
      { name: 'Once, when the time is right', about: 'Runs one time, for example when there is internet again. Pick it to send a post that failed offline.' },
      { name: 'As soon as possible', about: 'Starts right away, with a small time budget. Android calls it expedited. Pick it for a short job people wait for.', only: 'android' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'At six in the morning a closed news app fetches stories. At eight the person opens it and the stories are already there.',
      draw: (beat) => (
        <>
          <Phone os="ios" wall="dark" cx={96} bare>
            <HomeIcons y={20} rows={3} skip={[5]} />
            <AppIcon x={37} y={47} size={19} fill={C.rose} of={Newspaper} />
            <Move show={beat === 1} y={beat === 1 ? 0 : -8}>
              <circle cx={57} cy={48} r={8} fill={C.blue} />
              <Icon of={Download} x={52} y={43} size={10} color={C.on} />
            </Move>
            <Move show={beat === 3} scale={beat === 3 ? 1 : 0.2} origin={[46, 56]}>
              <Block x={0} y={0} w={120} h={250} r={0} fill={C.paper} />
              <AppBar title="Village news" y={8} />
              {[0, 1, 2].map((i) => (
                <g key={i}>
                  <Photo x={10} y={28 + i * 27} w={30} h={21} sky={[C.sky, C.amber, C.violet][i]} />
                  <Lines x={46} y={32 + i * 27} w={[60, 44]} />
                </g>
              ))}
            </Move>
            <Tap x={46} y={57} on={beat === 2} />
          </Phone>
          <Dial x={232} y={72} r={32} long={beat < 2 ? 0 : 360} short={beat < 2 ? 180 : 240} />
          <Words x={232} y={126} size={13} bold middle>
            {beat < 2 ? '6:00' : '8:00'}
          </Words>
          <Words x={232} y={141} size={8.5} color={C.soft} middle>
            {beat < 2 ? 'app is closed' : 'on the bus'}
          </Words>
        </>
      ),
    },
  },
  {
    id: 'work-while-charging',
    name: 'Heavy work at night, on the charger',
    what: 'A long job waits until the phone is plugged in and nobody is using it.',
    use: 'A photo diary sorts two thousand holiday pictures by place while its owner sleeps.',
    android: { since: 'Any version', effort: 'library', note: 'You can ask for “charging” and “not in use”.' },
    ios: { since: 'Any version', effort: 'library', note: 'It can run for minutes, only when the phone is idle.' },
    how: '`scheduleTask` in `react-native-background-fetch`: JobScheduler on Android, **BGProcessingTask** on iOS. Set `requiresCharging` to `true`, and it waits for the charger.',
    trap: 'iOS stops the job the moment somebody picks up the phone. Work in small steps and save after each one, so the next night can go on from there.',
    unsure: 'The library’s docs call `requiresCharging` “Android only”, but its list of changes and its iOS code say it works on iOS too. Test it on a real iPhone.',
    docs: [
      { title: 'Apple docs: BGProcessingTask', url: 'https://developer.apple.com/documentation/backgroundtasks/bgprocessingtask' },
      { title: 'Android docs: work constraints', url: 'https://developer.android.com/develop/background-work/background-tasks/persistent/getting-started/define-work' },
      { title: 'react-native-background-fetch', url: 'https://github.com/transistorsoft/react-native-background-fetch' },
    ],
    lesson: 'android/background',
    words: 'BGProcessingTask requiresExternalPower WorkManager constraints requiresCharging DeviceIdle overnight',
    apps: ['social', 'chat', 'work'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'At night a phone is plugged in and works through mixed photos. In the morning the photos are sorted into two groups.',
      draw: (beat) => {
        const sorted = beat === 3;
        // Mixed at first: 0 is a beach, 1 is a forest. Sorted, each kind gets its own row.
        const kinds = [0, 1, 1, 0, 1, 0];
        const place = (i: number) => kinds.slice(0, i).filter((kind) => kind === kinds[i]).length;
        return (
          <>
            <Move y={beat === 0 ? 14 : 0} ms={600}>
              <rect x={88} y={164} width={16} height={26} rx={3} fill={C.green} />
            </Move>
            <Phone os="android" view="bottom" cx={96} wall={sorted ? 'plain' : 'dark'}>
              {kinds.map((kind, i) => (
                <Move key={i} x={sorted ? 10 + place(i) * 35 : 10 + (i % 3) * 35} y={sorted ? 162 + kind * 42 : 160 + Math.floor(i / 3) * 30} ms={700}>
                  <g opacity={sorted ? 1 : 0.55}>
                    <Photo x={0} y={0} w={30} h={24} sky={kind ? C.green : C.sky} land={kind ? C.violet : C.amber} />
                  </g>
                </Move>
              ))}
              <Move show={sorted}>
                <Words x={10} y={157} size={7.5} bold>
                  Beach
                </Words>
                <Words x={10} y={199} size={7.5} bold>
                  Forest
                </Words>
              </Move>
              <Move show={beat === 1 || beat === 2}>
                <Bar x={20} y={228} w={80} h={6} value={beat === 1 ? 0.3 : beat >= 2 ? 0.9 : 0} fill={C.green} track={C.soft} />
              </Move>
            </Phone>
            <Move show={!sorted} y={sorted ? 30 : 0}>
              <Icon of={Moon} x={212} y={34} size={40} color={C.violet} />
            </Move>
            <Move show={sorted} y={sorted ? 0 : 30}>
              <Icon of={Sun} x={212} y={34} size={40} color={C.amber} />
            </Move>
            <Move show={beat === 1 || beat === 2}>
              <Icon of={Zap} x={222} y={92} size={20} color={C.green} />
            </Move>
            <Words x={232} y={132} size={10} bold middle>
              {['Goodnight', 'Plugged in', 'Working', 'Good morning'][beat]}
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'transfer-goes-on',
    name: 'Downloads that go on after you leave',
    what: 'A big download or upload keeps running when you go to another app or lock the phone.',
    use: 'A hiking app downloads the map of a whole mountain while you pack your bag.',
    android: { since: 'Any version', effort: 'library', note: 'From Android 14 there is a special job for this, and it must show a notification.' },
    ios: { since: 'Any version', effort: 'library', note: 'iOS itself does the transfer, outside your app.' },
    how: '`@kesha-antonov/react-native-background-downloader` does downloads and uploads, and finds them again after a restart of the app. Under it: a background `URLSession` on iOS, a **user-initiated data transfer** job on Android 14+.',
    trap: 'A normal `fetch` stops soon after the app is left. On iOS, swiping the app away in the app switcher cancels all its background transfers.',
    docs: [
      { title: 'Apple docs: downloading in the background', url: 'https://developer.apple.com/documentation/foundation/downloading-files-in-the-background' },
      { title: 'Android docs: user-initiated data transfer', url: 'https://developer.android.com/develop/background-work/background-tasks/uidt' },
      { title: 'Apple docs: background session', url: 'https://developer.apple.com/documentation/foundation/urlsessionconfiguration/background(withidentifier:)' },
      { title: 'react-native-background-downloader', url: 'https://github.com/kesha-antonov/react-native-background-downloader' },
    ],
    lesson: 'android/background',
    words: 'URLSession background UIDT setUserInitiated DownloadManager upload resume large files',
    apps: ['media', 'rides', 'social'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A map download starts in an app. The person goes to the home screen, and a notification shows that it goes on until it is done.',
      draw: (beat) => {
        const value = [0.15, 0.3, 0.7, 1][beat];
        return (
          <>
            <Phone os="android" wall={beat < 2 ? 'plain' : 'dark'} cx={184}>
              <HomeIcons y={56} rows={2} />
              <Move show={beat < 2} scale={beat < 2 ? 1 : 0.2} origin={[60, 105]}>
                <Block x={0} y={0} w={120} h={250} r={0} fill={C.paper} />
                <AppBar title="Bear Mountain" />
                <Photo x={10} y={36} w={100} h={40} />
                <Bar x={10} y={85} w={100} h={6} value={value} fill={C.green} />
              </Move>
              <Move show={beat >= 2} y={beat >= 2 ? 0 : -30}>
                <Note y={18} title={beat === 3 ? 'Map is ready' : 'Bear Mountain'} fill={C.green} of={MapIcon} h={32} text={beat === 3 ? 'Works with no signal' : ' '}>
                  <Move show={beat === 2}>
                    <Bar x={32} y={37} w={72} h={5} value={value} fill={C.green} />
                  </Move>
                </Note>
              </Move>
              <Tap x={60} y={98} on={beat === 1} />
            </Phone>
            <Icon of={beat === 3 ? Check : Download} x={28} y={44} size={34} color={C.green} />
            <Words x={45} y={106} size={20} bold middle>
              {`${Math.round(value * 100)}%`}
            </Words>
            <Words x={45} y={122} size={8.5} color={C.soft} middle>
              {beat < 2 ? 'in the app' : 'app is closed'}
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'finish-started-job',
    name: 'Let a job you started finish',
    what: 'You press a button, a long job starts, and you leave. It goes on, with a progress bar you can cancel.',
    use: 'A dance school’s app joins forty clips into one film. You press Export and call your grandma.',
    android: { since: 'Any version', effort: 'library', note: 'From Android 15, at most 6 hours a day in the background.' },
    ios: { since: 'iOS 26', effort: 'library', note: 'Before iOS 26 you get only a short extra moment.' },
    how: 'iOS: **BGContinuedProcessingTask**. Android: a WorkManager job with a notification. `react-native-continued-task` wraps both, but it is a very young 0.1 version: read its code, or write this part natively.',
    trap: 'It must start from a tap, and you must report real progress: iOS ends jobs that seem stuck first. Swiping the app away on iOS cancels it, and your app is not told.',
    unsure: 'Apple’s guide gives no fixed time limit. It only says the system can stop the job when it needs the power or memory.',
    docs: [
      { title: 'Apple docs: long-running tasks', url: 'https://developer.apple.com/documentation/backgroundtasks/performing-long-running-tasks-on-ios-and-ipados' },
      { title: 'Android docs: foreground service timeouts', url: 'https://developer.android.com/develop/background-work/services/fgs/timeout' },
      { title: 'react-native-continued-task', url: 'https://github.com/mahdidavoodi7/react-native-continued-task' },
    ],
    lesson: 'ios/background',
    words: 'BGContinuedProcessingTask mediaProcessing dataSync export render beginBackgroundTask Live Activity',
    hidden: true,
    apps: ['social', 'work'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'The person taps Export and locks the phone. A card on the lock screen shows clips being joined, one after another, until the film is ready.',
      draw: (beat) => {
        const ready = [0, 1, 3, 5][beat];
        return (
          <Phone os="ios" wall={beat === 0 ? 'plain' : 'dark'}>
            <LockClock y={36} />
            <Move show={beat >= 1} y={beat >= 1 ? 0 : 40}>
              <Block x={6} y={49} w={108} h={50} r={10} fill={C.paper} />
              <Icon of={Film} x={12} y={54} size={11} color={C.violet} />
              <Words x={27} y={62.5} size={7.5} bold>
                {beat === 3 ? 'Film is ready' : 'Making your film'}
              </Words>
              {[0, 1, 2, 3, 4].map((i) => (
                <g key={i}>
                  <Block x={12 + i * 19.6} y={69} w={17.6} h={15} r={2} fill={C.fill} line={C.line} />
                  <Move show={i < ready}>
                    <Photo x={12 + i * 19.6} y={69} w={17.6} h={15} r={2} sky={[C.sky, C.amber, C.rose, C.violet, C.sky][i]} />
                  </Move>
                </g>
              ))}
              <Bar x={12} y={89} w={96} h={4} value={ready / 5} fill={C.violet} />
              <Move show={beat < 3}>
                <circle cx={103} cy={60} r={6} fill={C.fill} />
                <Icon of={X} x={99} y={56} size={8} color={C.soft} />
              </Move>
            </Move>
            <Move show={beat === 0}>
              <Block x={0} y={0} w={120} h={250} r={0} fill={C.paper} />
              <AppBar title="Summer show" />
              <Photo x={10} y={35} w={100} h={38} sky={C.violet} />
              <Button x={24} y={80} w={72} h={17} label="Export" fill={C.violet} size={8.5} />
            </Move>
            <Tap x={90} y={92} on={beat === 0} />
          </Phone>
        );
      },
    },
  },
  {
    id: 'visible-service',
    name: 'Work that shows it is running',
    what: 'The app keeps working while you use other apps. A notification tells you that it is running.',
    use: 'A running club’s app counts your kilometres while you read a message from a friend.',
    android: { since: 'Any version', effort: 'library', note: 'From Android 14 you must say what kind of work it is.' },
    ios: false,
    gap: 'iOS has no general way to keep running. It allows a few reasons, like sound or location, and from iOS 26 a job the person started.',
    how: 'It is called a **foreground service**. `react-native-notify-kit` or `react-native-background-actions` start one from JS. You add its type, like `location` or `health`, and the permissions to `AndroidManifest.xml`.',
    trap: 'From Android 12 you can’t start one from the background, with few exceptions. From Android 13 people can swipe the notification away while the work goes on, or press Stop, which ends the whole app. Don’t use it only to stay alive.',
    makers: 'Android’s rules are the same everywhere, but the readme of `react-native-notify-kit` lists reports of Samsung and Xiaomi phones that pause or stop these services to save battery.',
    docs: [
      { title: 'Android docs: foreground services', url: 'https://developer.android.com/develop/background-work/services/fgs' },
      { title: 'Android docs: service types', url: 'https://developer.android.com/develop/background-work/services/fgs/service-types' },
      { title: 'Android docs: when people press Stop', url: 'https://developer.android.com/develop/background-work/services/fgs/handle-user-stopping' },
      { title: 'Android 13: swiping the notification away', url: 'https://developer.android.com/about/versions/13/behavior-changes-all' },
      { title: 'react-native-notify-kit', url: 'https://github.com/marcocrupi/react-native-notify-kit' },
    ],
    lesson: 'android/background',
    words: 'foreground service FOREGROUND_SERVICE foregroundServiceType startForeground ongoing notification keep alive',
    apps: ['fitness', 'rides', 'chat'],
    variants: [
      { name: 'Location', about: 'For a run or a drive you follow on a map. Needs the location permission as well.' },
      { name: 'Health', about: 'For a workout with sensors, like steps or heart rate. Needs a body sensor or activity permission.' },
      { name: 'Data sync', about: 'For uploads and backups. From Android 15 it may run at most 6 hours a day.' },
      { name: 'Short job', about: 'For work that must not stop, like saving a file. About 3 minutes at most, and no extra permission.' },
      { name: 'Connected device', about: 'For talking to a watch, a scale or a bike light over Bluetooth while you use other apps.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A runner follows a path. On the phone another app is open, and a notification counts the kilometres.',
      draw: (beat) => {
        const at = [
          [26, 146],
          [66, 118],
          [36, 80],
          [70, 40],
        ][beat];
        return (
          <>
            <path d="M26 152 C 60 150, 80 130, 62 114 S 20 104, 34 82 S 74 70, 70 40" fill="none" stroke={C.line} strokeWidth={9} strokeLinecap="round" />
            <path
              d="M26 152 C 60 150, 80 130, 62 114 S 20 104, 34 82 S 74 70, 70 40"
              fill="none"
              stroke={C.green}
              strokeWidth={5}
              strokeLinecap="round"
              pathLength={3}
              strokeDasharray="3 3"
              strokeDashoffset={3 - beat}
              style={{ transition: 'stroke-dashoffset .6s ease' }}
            />
            <Move x={at[0]} y={at[1]} ms={600}>
              <circle r={13} fill={C.green} />
              <Icon of={Footprints} x={-8} y={-8} size={16} color={C.on} />
            </Move>
            <Phone os="android" cx={184}>
              <Face x={18} y={62} r={7} fill={C.violet} />
              <Block x={30} y={55} w={66} h={18} r={8} />
              <Lines x={37} y={62} w={[48]} />
              <Block x={44} y={80} w={66} h={18} r={8} fill={C.blue} />
              <Lines x={52} y={87} w={[42]} color={C.on} />
              <Note y={18} title="Your run" text={`${['0.0', '1.2', '2.4', '3.6'][beat]} km`} fill={C.green} of={Footprints}>
                <Button x={82} y={26} w={27} label="Stop" fill={C.fill} color={C.ink} />
              </Note>
            </Phone>
          </>
        );
      },
    },
  },
  {
    id: 'exact-minute',
    name: 'Something at the exact minute',
    what: 'The phone wakes your app at 7:42, not “some time after half past seven”.',
    use: 'A bus app tells you to leave the house now, because the bus comes in four minutes.',
    android: { since: 'Any version', effort: 'library', note: 'From Android 12 it needs a special permission.' },
    ios: false,
    gap: 'iOS can show a notification you planned for that time, but your code does not run then. For something loud there is AlarmKit.',
    how: 'A planned notification in `react-native-notify-kit` uses an **exact alarm** when it is allowed, and falls back to a rough one when not. For your own work: `AlarmManager` in Kotlin.',
    trap: 'On Android 14 and up most new apps start without the permission: people must turn on “Alarms & reminders” in Settings. A rough alarm can come up to an hour late, or more in battery saver.',
    docs: [
      { title: 'Android docs: schedule alarms', url: 'https://developer.android.com/develop/background-work/services/alarms' },
      { title: 'react-native-notify-kit', url: 'https://github.com/marcocrupi/react-native-notify-kit' },
      { title: 'Apple docs: planned notifications', url: 'https://developer.apple.com/documentation/usernotifications/scheduling-a-notification-locally-from-your-app' },
    ],
    lesson: 'android/background',
    words: 'AlarmManager setExactAndAllowWhileIdle SCHEDULE_EXACT_ALARM USE_EXACT_ALARM Doze reminder timer',
    apps: ['tools', 'work', 'fitness'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A clock moves from 7:40 to 7:42. In that minute a notification says that it is time to leave for the bus.',
      draw: (beat) => {
        const minute = [40, 41, 42, 42][beat];
        return (
          <>
            <Dial x={45} y={72} r={32} long={minute * 6} short={210 + minute / 2} />
            <Move show={beat >= 2}>
              <Words x={45} y={126} size={9.5} bold middle color={C.green}>
                On the minute
              </Words>
            </Move>
            <Phone os="android" wall="dark" cx={184} bare>
              <circle cx={60} cy={9} r={3} fill="#000" />
              <Words x={60} y={42} size={26} bold color={C.onNight} middle>
                {`7:${minute}`}
              </Words>
              <Move show={beat >= 2} y={beat >= 2 ? 0 : 24}>
                <Note y={56} title="Leave now" text="Bus 9 in 4 minutes" fill={C.blue} of={Bus} />
              </Move>
              <Tap x={103} y={66} on={beat === 3} />
            </Phone>
          </>
        );
      },
    },
  },
  {
    id: 'real-alarm',
    name: 'An alarm clock inside your app',
    what: 'A loud, full alarm with Stop and Snooze. It rings in silent mode, and the app can be closed.',
    use: 'A baker’s app wakes the early shift at 3:30, and half an hour later on Sundays.',
    android: { since: 'Any version', effort: 'library', note: 'Put together from an alarm, a service and a full-screen notification.' },
    ios: { since: 'iOS 26', effort: 'library', note: 'Called AlarmKit. The person must allow it once.' },
    how: 'iOS only: `react-native-ios-alarmkit`. Both: `react-native-alarm-scheduler` (needs Expo modules in the app). Add `NSAlarmKitUsageDescription` to `Info.plist`. Both libraries are young, so test on real phones.',
    trap: 'Only for things people asked to be woken for. Before iOS 26 there is no such alarm. If you show a countdown, iOS also expects a widget extension, or the alarm may not ring.',
    unsure: 'The readme of `react-native-alarm-scheduler` lists Expo SDK 57 and 58, so React Native up to 0.88. We could not confirm it on 0.89.',
    docs: [
      { title: 'Apple docs: AlarmKit', url: 'https://developer.apple.com/documentation/alarmkit/scheduling-an-alarm-with-alarmkit' },
      { title: 'Android docs: setAlarmClock', url: 'https://developer.android.com/develop/background-work/services/alarms' },
      { title: 'react-native-ios-alarmkit', url: 'https://github.com/sauravhiremath/react-native-ios-alarmkit' },
      { title: 'react-native-alarm-scheduler', url: 'https://github.com/prashantrajm/react-native-alarm-scheduler' },
    ],
    words: 'AlarmKit AlarmManager setAlarmClock snooze wake up timer countdown focus full-screen intent',
    hidden: true,
    apps: ['tools', 'fitness'],
    variants: [
      { name: 'Wake-up alarm at a time', about: 'Rings at 6:30, also in silent mode. Pick it for alarm clocks and early shifts.' },
      { name: 'Repeats on some days', about: 'The same time on the days the person picks, like weekdays. On Android you set the next one each time it rings.' },
      { name: 'Countdown timer', about: 'Rings when the time is up, like 12 minutes for the bread. On iOS it can show the countdown on the lock screen.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      ms: 1000,
      alt: 'A phone in silent mode starts to ring and shake, with big Stop and Snooze buttons. The person taps Stop.',
      draw: (beat) => {
        const ringing = beat === 1 || beat === 2;
        return (
          <>
            <Icon of={BellOff} x={24} y={56} size={30} color={C.soft} />
            <Words x={39} y={104} size={9} color={C.soft} middle>
              silent mode
            </Words>
            <Move show={ringing}>
              {[0, 1, 2].map((i) => (
                <g key={i} fill="none" stroke={C.amber} strokeWidth={4} strokeLinecap="round" opacity={1 - i * 0.25}>
                  <path d={`M${190 + i * 13} ${68 - i * 9} Q ${200 + i * 16} 90 ${190 + i * 13} ${112 + i * 9}`} />
                </g>
              ))}
            </Move>
            <Move rotate={beat === 1 ? -5 : beat === 2 ? 5 : 0} origin={[132, 90]} ms={160}>
              <Phone os="ios" view="whole" wall="dark" cx={132} bare>
                <rect x={42} y={5} width={36} height={10} rx={5} fill="#000" />
                <Words x={60} y={beat === 0 ? 62 : 104} size={beat === 0 ? 30 : 34} bold color={C.onNight} middle>
                  3:30
                </Words>
                <Move show={ringing}>
                  <Icon of={AlarmClock} x={43} y={34} size={34} color={C.amber} />
                  <Words x={60} y={126} size={12} color={C.onNight} middle>
                    Early shift
                  </Words>
                  <Button x={14} y={158} w={92} h={30} label="Snooze" size={13} fill={C.soft} />
                </Move>
                <Move show={ringing}>
                  <Button x={14} y={198} w={92} h={30} label="Stop" size={13} fill={C.amber} />
                </Move>
                <Move show={beat === 3}>
                  <Icon of={Sun} x={43} y={132} size={34} color={C.amber} />
                </Move>
                <Tap x={90} y={216} on={beat === 2} />
              </Phone>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'silent-push',
    name: 'A push that nobody sees',
    what: 'Your server pokes the app. No sound, no banner: the app wakes up and gets the new data.',
    use: 'Dad ticks off the milk in the shop. On your phone, the family list is right when you open it.',
    android: { since: 'Any version', effort: 'library', note: 'Called a data message.' },
    ios: { since: 'Any version', effort: 'library', note: 'About 30 seconds of work, two or three an hour at most.' },
    how: 'Send a push with only data in it. With `@react-native-firebase/messaging`, catch it in `setBackgroundMessageHandler`, in `index.js`, outside of React. Android needs priority `high`, iOS needs `content-available` and the “Remote notifications” background mode.',
    trap: 'It may come late or never, so always fetch again when the app opens. iOS won’t wake an app that the person swiped away, until they open it again or restart the phone.',
    makers: 'Expo’s docs say it differs by phone maker: on some Android phones, swiping an app away stops it completely.',
    docs: [
      { title: 'Apple docs: background updates', url: 'https://developer.apple.com/documentation/usernotifications/pushing-background-updates-to-your-app' },
      { title: 'Firebase docs: message priority', url: 'https://firebase.google.com/docs/cloud-messaging/android-message-priority' },
      { title: 'React Native Firebase: background messages', url: 'https://rnfirebase.io/messaging/usage' },
      { title: 'Expo docs: background tasks', url: 'https://docs.expo.dev/versions/latest/sdk/background-task/' },
    ],
    lesson: 'ios/push',
    words: 'content-available data message background notification FCM APNs headless JS remote-notification sync',
    apps: ['chat', 'work'],
    variants: [
      { name: 'Right now (high priority)', about: 'Wakes a sleeping phone at once. Google may slow your pushes down if they don’t lead to a notification.', only: 'android' },
      { name: 'When the phone is awake (normal)', about: 'Waits until the phone wakes up for other reasons. Kinder to the battery. On iOS, quiet pushes must use this one.' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'One person ticks milk on a shopping list. A dot travels to another phone whose screen stays quiet. When that phone is opened, milk is ticked there too.',
      draw: (beat) => {
        const list = (done: boolean) => (
          <>
            <Words x={12} y={46} size={16} bold>
              Shopping
            </Words>
            {['Milk', 'Eggs', 'Rice'].map((name, i) => (
              <g key={name}>
                <circle cx={22} cy={78 + i * 36} r={9} fill={C.paper} stroke={C.line} strokeWidth={2} />
                <Move show={i === 0 && done}>
                  <circle cx={22} cy={78} r={10} fill={C.green} />
                  <Icon of={Check} x={15} y={71} size={14} color={C.on} weight={3} />
                </Move>
                <Words x={40} y={83 + i * 36} size={15} color={i === 0 && done ? C.soft : C.ink}>
                  {name}
                </Words>
              </g>
            ))}
          </>
        );
        return (
          <>
            <Phone os="android" view="whole" cx={62}>
              {list(beat >= 1)}
              <Tap x={22} y={80} on={beat === 0} />
            </Phone>
            <Phone os="ios" view="whole" cx={218} wall={beat === 3 ? 'plain' : 'dark'}>
              <HomeIcons y={30} rows={4} />
              <Move show={beat === 3} scale={beat === 3 ? 1 : 0.2} origin={[20, 40]}>
                <Block x={0} y={0} w={120} h={250} r={0} fill={C.paper} />
                {list(true)}
              </Move>
            </Phone>
            <Move show={beat === 1} x={beat === 0 ? 106 : beat === 1 ? 140 : 176} y={90} ms={700}>
              <circle r={9} fill={C.green} />
              <Icon of={RefreshCw} x={-5.5} y={-5.5} size={11} color={C.on} />
            </Move>
            <Move show={beat >= 2}>
              <Icon of={BellOff} x={130} y={72} size={20} color={C.soft} />
              <Words x={140} y={106} size={9} color={C.soft} middle>
                no sound
              </Words>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'allowed-reasons',
    name: 'Keep going for music, maps or a call',
    what: 'With the screen off, sound keeps playing, your place is still followed, and a call goes on.',
    use: 'A city walk app tells you old stories at every corner, with the phone in your pocket.',
    android: { since: 'Any version', effort: 'library', note: 'Each one is a foreground service of its own type.' },
    ios: { since: 'Any version', effort: 'library', note: 'Each one is a switch called a background mode.' },
    how: 'Sound: `react-native-audio-browser` (from iOS 16). Location: `expo-location`, or `react-native-background-geolocation`, which costs money in a released app. Calls: `react-native-callkeep`. On iOS, add the reason to `UIBackgroundModes`.',
    trap: 'Only turn on a reason you really use. Apple says to use them sparingly, because they cost battery. On Android 17, sound from the background needs a running foreground service.',
    docs: [
      { title: 'Apple docs: background modes', url: 'https://developer.apple.com/documentation/xcode/configuring-background-execution-modes' },
      { title: 'Android docs: service types', url: 'https://developer.android.com/develop/background-work/services/fgs/service-types' },
      { title: 'Android 17: background audio', url: 'https://developer.android.com/about/versions/17/behavior-changes-17' },
      { title: 'Apple docs: location in the background', url: 'https://developer.apple.com/documentation/corelocation/handling-location-updates-in-the-background' },
      { title: 'react-native-audio-browser', url: 'https://github.com/radio-garden/react-native-audio-browser' },
    ],
    lesson: 'ios/background',
    words: 'UIBackgroundModes audio location voip bluetooth-central mediaPlayback phoneCall CallKit navigation GPS',
    apps: ['media', 'rides', 'chat', 'fitness'],
    picture: {
      beats: 3,
      still: 0,
      ms: 1500,
      alt: 'A locked phone keeps playing a story, then shows the next turn on a walk, then a running call.',
      draw: (beat) => {
        const reasons = [
          { icon: Music, fill: C.rose, name: 'Sound' },
          { icon: Navigation, fill: C.blue, name: 'Location' },
          { icon: Call, fill: C.green, name: 'Call' },
        ];
        return (
          <>
            <Phone os="ios" wall="dark" cx={96}>
              <LockClock y={36} />
              <Block x={6} y={52} w={108} h={42} r={10} fill={C.paper} />
              <Move show={beat === 0}>
                <Photo x={12} y={58} w={30} h={30} sky={C.rose} />
                <Words x={49} y={67} size={7.5} bold>
                  The old bridge
                </Words>
                {[5, 11, 7, 14, 9, 12, 6, 10, 5].map((h, i) => (
                  <rect key={i} x={49 + i * 6.4} y={80 - h / 2} width={3.4} height={h} rx={1.7} fill={C.rose} />
                ))}
              </Move>
              <Move show={beat === 1}>
                <Block x={12} y={58} w={30} h={30} r={7} fill={C.blue} />
                <Icon of={Navigation} x={18} y={64} size={18} color={C.on} />
                <Words x={49} y={70} size={8.5} bold>
                  Turn left
                </Words>
                <Words x={49} y={82} size={7.5} color={C.soft}>
                  in 40 metres
                </Words>
              </Move>
              <Move show={beat === 2}>
                <Face x={27} y={73} r={14} fill={C.violet} />
                <Words x={49} y={70} size={8.5} bold>
                  Grandma
                </Words>
                <Words x={49} y={82} size={7.5} color={C.soft}>
                  3:12
                </Words>
                <circle cx={101} cy={73} r={8} fill={C.rose} />
                <Icon of={X} x={96} y={68} size={10} color={C.on} />
              </Move>
            </Phone>
            {reasons.map(({ icon, fill, name }, i) => (
              <g key={name} opacity={i === beat ? 1 : 0.35} style={{ transition: 'opacity .4s ease' }}>
                <circle cx={212} cy={44 + i * 46} r={14} fill={fill} />
                <Icon of={icon} x={204} y={36 + i * 46} size={16} color={C.on} />
                <Words x={232} y={47.5 + i * 46} size={9.5} bold>
                  {name}
                </Words>
              </g>
            ))}
          </>
        );
      },
    },
  },
  {
    id: 'after-restart',
    name: 'Wake up after the phone restarts',
    what: 'The phone was switched off and on again. Your app gets a quiet signal and puts things back in place.',
    use: 'A pill reminder sets all its alarms again after a restart, before anybody opens the app.',
    android: { since: 'Any version', effort: 'native', note: 'Some libraries already do it for their own reminders.' },
    ios: false,
    gap: 'Nothing like it. iOS may wake your app later for its usual reasons, like a background refresh or a push.',
    how: 'A small Kotlin class, a **broadcast receiver**, that listens for `BOOT_COMPLETED`, plus a permission in the manifest. Work planned with WorkManager comes back by itself.',
    trap: 'Alarms are lost at a restart, so somebody must set them again. The signal comes after the first unlock. From Android 15 you may not start some services from here, like music. After a force stop, nothing runs until the app is opened.',
    makers: 'The readme of `react-native-notify-kit` lists Xiaomi, OnePlus, Huawei, Oppo and Vivo phones that hold this signal back until the person allows “autostart”.',
    unsure: 'We found no Apple page that says in one sentence that iOS has no restart signal. It is missing from their list of background modes.',
    docs: [
      { title: 'Android docs: alarms after a restart', url: 'https://developer.android.com/develop/background-work/services/alarms' },
      { title: 'Android docs: BOOT_COMPLETED', url: 'https://developer.android.com/reference/android/content/Intent#ACTION_BOOT_COMPLETED' },
      { title: 'Android docs: before the first unlock', url: 'https://developer.android.com/privacy-and-security/direct-boot' },
      { title: 'Android 15: stopped apps', url: 'https://developer.android.com/about/versions/15/behavior-changes-all' },
      { title: 'react-native-notify-kit', url: 'https://github.com/marcocrupi/react-native-notify-kit' },
    ],
    lesson: 'android/background',
    words: 'BOOT_COMPLETED RECEIVE_BOOT_COMPLETED BroadcastReceiver reboot autostart force stop',
    hidden: true,
    apps: ['tools', 'fitness'],
    variants: [
      { name: 'After the first unlock', about: 'The normal signal. Your files are ready to read. Pick it for most reminders.' },
      { name: 'Before the first unlock', about: 'Comes earlier, but most of your files are still locked. For an alarm clock that must ring before anyone unlocks.' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A phone turns black, starts up again, and a pill reminder still arrives although nobody opened the app.',
      draw: (beat) => (
        <>
          <Phone os="android" wall="dark" cx={96} bare={beat === 1 || beat === 2}>
            <LockClock y={38} />
            <Move show={beat === 0 || beat === 3} y={beat === 3 || beat === 0 ? 0 : 20}>
              <Note y={56} title="Pill reminder" text={beat === 0 ? 'Reminder is set' : 'Time for your pill'} fill={C.rose} of={Pill} />
            </Move>
            <Move show={beat === 1 || beat === 2} ms={300}>
              <rect width={120} height={250} fill="#000" />
              <Move show={beat === 2}>
                {[0, 1, 2, 3].map((i) => (
                  <circle key={i} cx={39 + i * 14} cy={56} r={4.5} fill={[C.blue, C.rose, C.amber, C.green][i]} />
                ))}
              </Move>
            </Move>
          </Phone>
          {['Off', 'Starting', 'Still there'].map((name, i) => (
            <Move key={name} show={beat === i + 1}>
              <Words x={234} y={104} size={11} bold middle>
                {name}
              </Words>
            </Move>
          ))}
          <Move rotate={beat >= 2 ? 360 : 0} origin={[234, 68]} ms={900}>
            <Icon of={RefreshCw} x={219} y={53} size={30} color={beat === 3 ? C.green : C.soft} />
          </Move>
        </>
      ),
    },
  },
  {
    id: 'download-before-open',
    name: 'Extra files, there before the first open',
    what: 'The store brings the big files together with the app. The first screen has no “downloading” bar.',
    use: 'A space game has its first level ready when a child taps the icon. The other levels follow later.',
    android: { since: 'Any version', effort: 'native', note: 'Only for apps from Google Play.' },
    ios: { since: 'iOS 26', effort: 'target', note: 'The simple way, with asset packs. Doing it by hand works from iOS 16.4.' },
    how: 'Android: **Play Asset Delivery**, with asset packs in the Gradle project. iOS: **Background Assets**, with a small downloader extension. Apple can host the files for you. Each side needs a small native module to find them.',
    trap: 'Only for files: Google allows no code in these packs. On iOS even “essential” packs can be missing after a network problem, so keep a loading screen for that case.',
    unsure: 'We found no maintained React Native library for either side on npm.',
    docs: [
      { title: 'Android docs: Play Asset Delivery', url: 'https://developer.android.com/guide/playcore/asset-delivery' },
      { title: 'Apple docs: Background Assets', url: 'https://developer.apple.com/documentation/backgroundassets' },
      { title: 'Apple docs: managed asset packs', url: 'https://developer.apple.com/documentation/backgroundassets/creating-managed-asset-packs' },
      { title: 'Apple docs: files before the first start', url: 'https://developer.apple.com/documentation/backgroundassets/downloading-essential-assets-in-the-background' },
      { title: 'Google Play: size limits', url: 'https://support.google.com/googleplay/android-developer/answer/9859372' },
    ],
    words: 'Play Asset Delivery PAD install-time fast-follow on-demand Background Assets AssetPack On-Demand Resources game models',
    hidden: true,
    apps: ['games'],
    variants: [
      { name: 'Part of the install', about: 'The app opens only after these files are there, so the install takes longer. Google says install-time, Apple essential.' },
      { name: 'Right after the install', about: 'Comes in the background after the install. The app can open before it is done, so check. Google: fast-follow, Apple: prefetch.' },
      { name: 'Only when you ask', about: 'Downloads when your code asks, like when a child opens level 5. Both stores call it on-demand.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'While a game installs, a level pack flies into its icon. The first tap opens the game right away.',
      draw: (beat) => {
        const r = 21;
        const around = 2 * Math.PI * r;
        return (
          <>
            <Phone os="ios" wall="dark" cx={184}>
              <HomeIcons y={22} rows={1} />
              <AppIcon x={43} y={54} size={34} fill={C.violet} of={Rocket} />
              <Move show={beat < 2}>
                <rect x={43} y={54} width={34} height={34} rx={9} fill={C.night} opacity={0.55} />
                <circle cx={60} cy={71} r={r * 0.6} fill="none" stroke={C.onNight} strokeWidth={4} opacity={0.3} />
                <circle
                  cx={60}
                  cy={71}
                  r={r * 0.6}
                  fill="none"
                  stroke={C.onNight}
                  strokeWidth={4}
                  strokeDasharray={around * 0.6}
                  strokeDashoffset={around * 0.6 * [0.8, 0.35, 0, 0][beat]}
                  transform="rotate(-90 60 71)"
                  style={{ transition: 'stroke-dashoffset .8s ease' }}
                />
              </Move>
              <Move show={beat === 3} scale={beat === 3 ? 1 : 0.2} origin={[60, 71]}>
                <Block x={0} y={0} w={120} h={250} r={0} fill={C.night} />
                {[14, 34, 52, 78, 98, 108].map((x, i) => (
                  <circle key={x} cx={x} cy={[30, 52, 24, 44, 28, 66][i]} r={1.6} fill={C.onNight} />
                ))}
                <circle cx={94} cy={92} r={26} fill={C.amber} />
                <Icon of={Rocket} x={28} y={56} size={32} color={C.onNight} />
                <Words x={60} y={38} size={11} bold color={C.onNight} middle>
                  Level 1
                </Words>
              </Move>
              <Tap x={60} y={74} on={beat === 2} />
            </Phone>
            {[0, 1, 2].map((i) => (
              <Move key={i} x={i === 0 && beat >= 1 ? (beat >= 2 ? 140 : 72) : 0} y={i === 0 && beat >= 1 ? (beat >= 2 ? 78 : 40) : 0} scale={i === 0 && beat >= 1 ? (beat >= 2 ? 0.2 : 0.8) : 1} origin={[44, 44]} show={!(i === 0 && beat >= 2)} ms={700}>
                <Block x={12} y={28 + i * 44} w={64} h={32} r={8} fill={i === 0 ? C.violet : C.fill} line={i === 0 ? undefined : C.line} />
                <Words x={44} y={47.5 + i * 44} size={10} bold middle color={i === 0 ? C.on : C.soft}>
                  {`Level ${i + 1}`}
                </Words>
              </Move>
            ))}
          </>
        );
      },
    },
  },
  {
    id: 'shared-box',
    name: 'One box for your app and its helpers',
    what: 'A widget or a share screen is a separate small program. A shared box lets it read what your app saved.',
    use: 'You tap “one more glass” in a water app. The widget on the home screen says 4 as well.',
    android: { since: 'Any version', effort: 'library', note: 'Widgets belong to the same app, so they can read its files.' },
    ios: { since: 'Any version', effort: 'library', note: 'You must turn on an app group for the app and for each helper.' },
    how: 'iOS calls it an **app group**: a folder that both may open. `react-native-mmkv` can save into it, and so can `ExtensionStorage` from `@bacons/apple-targets` in Expo projects. Then tell the widget to redraw.',
    trap: 'On iOS, a widget that shows nothing or old data often has a wrong group name in one of the two places. AsyncStorage saves to your app’s own folder, and a widget can’t look in there.',
    docs: [
      { title: 'Apple docs: app groups', url: 'https://developer.apple.com/documentation/xcode/configuring-app-groups' },
      { title: 'react-native-mmkv: app groups', url: 'https://github.com/mrousavy/react-native-mmkv' },
      { title: 'expo-apple-targets', url: 'https://github.com/EvanBacon/expo-apple-targets' },
    ],
    lesson: 'possible/extensions',
    words: 'App Groups UserDefaults suiteName shared container SharedPreferences keychain sharing widget data',
    apps: ['fitness', 'tools', 'work'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A tap in a water app changes 3 to 4. The number drops into a shared box. The widget looks in the box and shows 4 too.',
      draw: (beat) => (
        <>
          <Block x={14} y={24} w={92} h={122} r={14} fill={C.paper} line={C.line} strokeWidth={2} />
          <Words x={60} y={43} size={10} bold middle>
            Your app
          </Words>
          <Icon of={GlassWater} x={26} y={58} size={28} color={C.blue} />
          <Words x={78} y={83} size={28} bold middle>
            {beat === 0 ? 3 : 4}
          </Words>
          <Button x={26} y={108} w={68} h={24} fill={C.blue} />
          <Icon of={Plus} x={53} y={113} size={14} color={C.on} weight={3} />
          <Tap x={62} y={122} on={beat === 0} />

          <Block x={184} y={24} w={82} h={82} r={18} fill={C.blue} />
          <Icon of={GlassWater} x={196} y={36} size={20} color={C.on} />
          <Words x={225} y={90} size={34} bold middle color={C.on}>
            {beat === 3 ? 4 : 3}
          </Words>
          <Words x={225} y={122} size={10} bold middle>
            Widget
          </Words>

          <path d="M120 122 L126 160 H164 L170 122 Z" fill={C.amber} opacity={0.9} />
          <path d="M116 122 H174" stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
          <Move show={beat > 0} x={beat === 0 ? 84 : 145} y={[74, 92, 142, 142][beat]} ms={650}>
            <circle r={12} fill={C.paper} stroke={C.ink} strokeWidth={2} />
            <Words x={0} y={4.5} size={13} bold middle color={C.ink}>
              4
            </Words>
          </Move>
          <Words x={145} y={174} size={9} color={C.soft} middle>
            shared box
          </Words>
        </>
      ),
    },
  },
  {
    id: 'swiped-away',
    name: 'What stops when you swipe the app away',
    what: 'Many people swipe apps away to tidy up. On iOS that also stops the app’s work in the background.',
    use: 'A choir app says it before a long upload: “You can lock the phone, but don’t swipe me away.”',
    android: { since: 'Any version', effort: 'js', note: 'A swipe is mild. “Force stop” in Settings stops everything.' },
    ios: { since: 'Any version', effort: 'js', note: 'Work starts again after the person opens the app.' },
    how: 'You can’t block it. Save early, not “at the end”: when `AppState` says `background`, everything important should be stored. On the next start, check what was not finished and go on.',
    trap: 'On iOS it cancels background transfers, and silent pushes no longer wake the app. Your app often isn’t told. Don’t nag people about it: say it once, when it matters.',
    makers: 'Expo’s docs say some Android makers treat a swipe like a full stop. They link to dontkillmyapp.com, a list kept by app developers. It is not an official source.',
    docs: [
      { title: 'Apple docs: background sessions', url: 'https://developer.apple.com/documentation/foundation/urlsessionconfiguration/background(withidentifier:)' },
      { title: 'Apple docs: pushes after a force quit', url: 'https://developer.apple.com/documentation/uikit/uiapplicationdelegate/application(_:didreceiveremotenotification:fetchcompletionhandler:)' },
      { title: 'Android 15: stopped apps', url: 'https://developer.android.com/about/versions/15/behavior-changes-all' },
      { title: 'Expo docs: when tasks stop', url: 'https://docs.expo.dev/versions/latest/sdk/background-task/' },
    ],
    lesson: 'android/process-death',
    words: 'force quit force stop app switcher recents kill terminate onTaskRemoved dontkillmyapp OEM battery',
    apps: ['fitness', 'rides', 'social'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A finger swipes an app up and out of the app switcher. Its download and its refresh stop.',
      draw: (beat) => {
        const gone = beat >= 2;
        return (
          <>
            <Phone os="ios" wall="dark" cx={96} bare>
              <Move x={beat === 3 ? 14 : -52}>
                <Block x={22} y={24} w={62} h={110} r={9} fill={C.paper} />
                <Photo x={28} y={32} w={50} h={30} sky={C.amber} />
                <Lines x={28} y={70} w={[46, 38, 44]} />
              </Move>
              <Move y={[0, -14, -58, -160][beat]} show={beat < 3} ms={500}>
                <Block x={30} y={24} w={62} h={110} r={9} fill={C.paper} />
                <Words x={36} y={39} size={8} bold>
                  Choir
                </Words>
                <Icon of={Music} x={48} y={48} size={26} color={C.violet} />
                <Bar x={36} y={84} w={50} h={5} value={0.6} fill={C.violet} />
              </Move>
              <Move y={[0, -14, -52, -90][beat]} ms={500}>
                <Tap x={74} y={92} on={beat < 3} />
              </Move>
            </Phone>
            {[
              { icon: Download, name: 'Download' },
              { icon: RefreshCw, name: 'Refresh' },
            ].map(({ icon, name }, i) => (
              <g key={name}>
                <circle cx={234} cy={46 + i * 66} r={18} fill={gone ? C.fill : C.green} style={{ transition: 'fill .4s ease' }} />
                <Icon of={icon} x={224} y={36 + i * 66} size={20} color={gone ? C.soft : C.on} />
                <Move show={gone} scale={gone ? 1 : 0.3} origin={[248, 32 + i * 66]}>
                  <circle cx={248} cy={32 + i * 66} r={9} fill={C.rose} />
                  <Icon of={X} x={242} y={26 + i * 66} size={12} color={C.on} weight={3} />
                </Move>
                <Words x={234} y={77 + i * 66} size={9.5} bold middle color={gone ? C.soft : C.ink}>
                  {name}
                </Words>
              </g>
            ))}
          </>
        );
      },
    },
  },
  {
    id: 'share-live-place',
    name: 'Show a friend where you are, for an hour',
    what: 'You pick how long. A friend sees you move on a map, also while your phone is in your pocket. When the time is up, it stops.',
    use: 'A lantern walk app: parents at home see on the map where the children are, until the walk ends at eight.',
    android: { since: 'Any version', effort: 'library', note: 'A notification shows that it is on.' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`startLocationUpdatesAsync` of `expo-location`, with `foregroundService` for Android and the `location` background mode for iOS. Send each place to your server. The friend’s app draws it on a map, for example with `react-native-maps`.',
    trap: 'Start it while your app is open: then “While using the app” is enough, and you don’t ask for “Always”. End it on the server too, in case the phone is off. Always show that it is on, with one tap to stop, so nobody is followed in secret.',
    docs: [
      { title: 'Expo docs: location', url: 'https://docs.expo.dev/versions/latest/sdk/location/' },
      { title: 'Android docs: location for a set time', url: 'https://developer.android.com/develop/sensors-and-location/location/permissions' },
      { title: 'Apple docs: location in the background', url: 'https://developer.apple.com/documentation/corelocation/handling-location-updates-in-the-background' },
      { title: 'Google Play: rules for location', url: 'https://support.google.com/googleplay/android-developer/answer/9799150' },
    ],
    refs: [
      { title: 'WhatsApp help: how to use live location', url: 'https://faq.whatsapp.com/480865177351335' },
      { title: 'Google Maps help: share your place with others', url: 'https://support.google.com/maps/answer/7326816' },
      { title: 'Olago: five ways to do it, side by side', url: 'https://www.olago.app/en/blog/share-live-location-iphone-android' },
    ],
    seenIn: ['WhatsApp', 'Google Maps'],
    words: 'live location sharing share my location real-time tracking friends family trip ETA foreground service startLocationUpdatesAsync GPS safety',
    apps: ['chat', 'rides', 'social'],
    variants: [
      { name: 'In a chat, for a set time', about: 'Pick 15 minutes, 1 hour or 8 hours, and only the people in that chat see it. WhatsApp does it.' },
      { name: 'A link anyone can open', about: 'For friends without your app. The link stops working after a day at most. Google Maps does it.' },
      { name: 'Until you turn it off', about: 'For family. It has no end, so remind people now and then that it is on.' },
    ],
    picture: {
      beats: 5,
      still: 3,
      alt: 'On your phone a finger picks 1 hour. Your phone goes dark, as in a pocket. On your friend’s phone your face moves along a road on a map, and the minutes run down until it ends.',
      draw: (beat) => {
        const on = beat > 0 && beat < 4;
        const [x, y] = [[24, 196], [24, 196], [52, 142], [88, 96], [88, 96]][beat];
        const left = ['', '60 min', '35 min', '10 min', ''][beat];
        return (
          <>
            <Phone os="ios" view="whole" cx={88}>
              <AppBar title="Share" y={20} />
              <Icon of={MapPin} x={45} y={46} size={30} color={C.blue} />
              {['15 min', '1 hour', '8 hours'].map((time, i) => (
                <g key={time}>
                  <Block x={12} y={92 + i * 38} w={96} h={30} r={15} fill={i === 1 && beat > 0 ? C.blue : C.fill} />
                  <Words x={60} y={112 + i * 38} size={14} bold middle color={i === 1 && beat > 0 ? C.on : C.ink}>
                    {time}
                  </Words>
                </g>
              ))}
              <Tap x={94} y={150} on={beat === 0} />
              <Move show={beat >= 2}>
                <rect width={120} height={250} fill={C.night} />
                <Icon of={Lock} x={46} y={108} size={28} color={C.onNight} />
              </Move>
            </Phone>
            <Phone os="android" view="whole" cx={194} bare>
              <rect width={120} height={250} fill={C.fill} />
              <path d="M70 0 H120 V52 Q90 46 70 0 Z" fill={C.sky} />
              <Block x={60} y={156} w={50} h={56} r={8} fill={C.green} opacity={0.5} />
              <Block x={-8} y={52} w={48} h={66} r={8} fill={C.green} opacity={0.5} />
              <path d="M24 250 V196 Q24 168 52 142 L88 96 Q100 80 100 60 V0" fill="none" stroke={C.paper} strokeWidth={15} />
              <path d="M24 196 Q24 168 52 142 L88 96" fill="none" stroke={C.blue} strokeWidth={5} strokeDasharray="1 10" strokeLinecap="round" opacity={beat >= 2 ? 1 : 0} />
              <Move x={x} y={y} show={on} ms={900}>
                <circle r={22} fill={C.blue} opacity={0.25} />
                <circle r={16} fill={C.paper} />
                <Face x={0} y={0} r={13} fill={C.violet} />
              </Move>
              <Move show={on}>
                <Block x={14} y={16} w={92} h={30} r={15} fill={C.paper} />
                <Words x={60} y={36} size={14} bold middle>
                  {left}
                </Words>
              </Move>
              <Move show={beat === 4}>
                <Block x={14} y={16} w={92} h={30} r={15} fill={C.ink} />
                <Words x={60} y={36} size={14} bold middle color={C.paper}>
                  Ended
                </Words>
              </Move>
            </Phone>
            <Words x={23} y={93} size={10} bold middle>
              You
            </Words>
            <Words x={257} y={93} size={10} bold middle>
              Friend
            </Words>
          </>
        );
      },
    },
  },
];
