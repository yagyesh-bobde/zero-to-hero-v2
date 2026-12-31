import { Bell, Box, Cast, CloudOff, CloudRain, Cpu, Dog, FastForward, Flame, Headphones, Leaf, Mic, Music, Pause, Phone as Call, PhoneOff, Play, Rabbit, SkipBack, SkipForward, Sparkles, TrainFront, Volume2, Wheat, Moon, Fish, Timer } from 'lucide-react';
import { AppBar, AppIcon, Bar, Block, Button, C, Face, Frame, HomeIcons, Icon, Lines, LockClock, Move, Phone, Photo, Tag, Tap, Words } from '../pic';
import type { Idea } from '../types';

/** Curved lines of sound. `left` sends them to the left. */
function Sound({ x, y, on = true, left, color = C.blue, size = 1 }: { x: number; y: number; on?: boolean; left?: boolean; color?: string; size?: number }) {
  const side = left ? -1 : 1;
  return (
    <>
      {[10, 18, 26].map((radius, i) => {
        const r = radius * size;
        return (
          <Move key={radius} show={on} scale={on ? 1 : 0.5} origin={[x, y]} ms={300 + i * 200}>
            <path d={`M${x + side * r * 0.75} ${y - r * 0.66} A${r} ${r} 0 0 ${left ? 0 : 1} ${x + side * r * 0.75} ${y + r * 0.66}`} fill="none" stroke={color} strokeWidth={3 * size} strokeLinecap="round" />
          </Move>
        );
      })}
    </>
  );
}

/** A voice or a sound as standing bars around the line `y`. */
function Wave({ x, y, sizes, color, w = 3, gap = 5 }: { x: number; y: number; sizes: number[]; color: string; w?: number; gap?: number }) {
  return (
    <>
      {sizes.map((h, i) => (
        <Block key={i} x={x + i * gap} y={y - h / 2} w={w} h={h} r={w / 2} fill={color} />
      ))}
    </>
  );
}

/** A sitting cat, 60 wide and 74 high, with its middle at 0, 0. */
function Cat({ glow }: { glow?: boolean }) {
  const shape = 'M-20 36 C-24 10 -14 0 -14 -8 L-17 -34 L-7 -26 Q0 -28 7 -26 L17 -34 L14 -8 C14 0 24 10 20 36 Z';
  return (
    <g>
      <path d={shape} fill="none" stroke={C.on} strokeWidth={8} strokeLinejoin="round" opacity={glow ? 1 : 0} style={{ transition: 'opacity .3s' }} />
      <path d="M18 32 C34 32 32 12 26 8" fill="none" stroke={C.amber} strokeWidth={6} strokeLinecap="round" />
      <path d={shape} fill={C.amber} stroke={C.amber} strokeWidth={2} strokeLinejoin="round" />
      <circle cx={-6} cy={-15} r={2} fill={C.night} />
      <circle cx={6} cy={-15} r={2} fill={C.night} />
      <path d="M-3 -9 Q0 -6 3 -9" fill="none" stroke={C.night} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
}

const VOICE = [8, 18, 30, 14, 24, 10];
const JOINTS: [number, number][] = [
  [60, 47], [44, 49], [30, 36], [76, 49], [90, 36], [60, 70], [48, 84], [42, 99], [72, 84], [80, 99],
];
const BONES: [number, number][] = [[0, 1], [1, 2], [0, 3], [3, 4], [0, 5], [5, 6], [6, 7], [5, 8], [8, 9]];
const MIX = [
  [0.15, 0.15, 0.1],
  [0.85, 0.15, 0.1],
  [0.85, 0.55, 0.1],
  [0.85, 0.55, 0.4],
];

export const ideas: Idea[] = [
  {
    id: 'lock-screen-player',
    name: 'Sound that plays on with the phone locked',
    what: 'The sound goes on when the screen is off. The lock screen shows a title, a picture and buttons.',
    use: 'A walking tour app tells the story of the old harbour while the phone stays in your pocket.',
    android: { since: 'Any version', effort: 'library', note: 'Android 17 is stricter about sound from the background.' },
    ios: { since: 'Any version', effort: 'library', note: '`expo-audio` needs iOS 16.4.' },
    how: '`expo-audio`: turn on background playback in the settings, then call `setActiveForLockScreen`. For long playlists: `react-native-audio-browser` (free), or `@rntp/player`, the new Track Player (commercial apps pay).',
    trap: 'On Android, `expo-audio` stops after about 3 minutes in the background if you forget the lock screen controls. On Android 17, sound started at a wrong moment fails without an error.',
    docs: [
      { title: 'Android docs: background playback', url: 'https://developer.android.com/media/media3/session/background-playback' },
      { title: 'Android 17: background audio rules', url: 'https://developer.android.com/about/versions/17/changes/bg-audio' },
      { title: 'Apple docs: Now Playing', url: 'https://developer.apple.com/documentation/mediaplayer/mpnowplayinginfocenter' },
      { title: 'expo-audio', url: 'https://docs.expo.dev/versions/latest/sdk/audio/' },
    ],
    words: 'background audio MediaSession MPNowPlayingInfoCenter MPRemoteCommandCenter control center music podcast track player foreground service',
    apps: ['media', 'news'],
    variants: [
      { name: 'Next and previous song', about: 'Two arrows jump between songs. Pick it for music and playlists.' },
      { name: 'Jump 15 seconds back or ahead', about: 'Buttons skip a few seconds instead of a whole track. Pick it for podcasts and audiobooks, where people miss a sentence.' },
      { name: 'A bar you drag to any moment', about: 'People drag to any point of the track. Tell the phone the length and where you are, or the bar stands still.' },
      { name: 'Live radio, no bar', about: 'A live stream has no end, so there is nothing to drag. Mark it as live, and show play and stop only.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A walking tour plays in the app. The phone locks, the sound goes on, and the lock screen shows a pause button.',
      draw: (beat) => (
        <>
          <Phone os="ios" wall={beat === 0 ? 'plain' : 'dark'} cx={98}>
            <Move show={beat === 0}>
              <AppBar title="Harbour walk" />
              <Photo x={10} y={36} w={100} h={36} />
              <circle cx={60} cy={88} r={11} fill={C.violet} />
              <Icon of={Play} x={54.5} y={82} size={12} color={C.on} />
            </Move>
            <Move show={beat > 0} y={beat > 0 ? 0 : 20}>
              <LockClock y={34} />
              <Block x={6} y={47} w={108} h={56} r={10} fill={C.paper} />
              <AppIcon x={12} y={52} size={18} fill={C.violet} of={Headphones} />
              <Words x={35} y={60} size={7.5} bold>
                The old crane
              </Words>
              <Words x={35} y={69} size={6.5} color={C.soft}>
                Harbour walk
              </Words>
              <Bar x={12} y={76} w={96} value={[0, 0.2, 0.5, 0.55][beat]} fill={C.violet} />
              <Icon of={SkipBack} x={30} y={85} size={12} />
              <Icon of={beat === 3 ? Play : Pause} x={54} y={85} size={12} />
              <Icon of={SkipForward} x={78} y={85} size={12} />
            </Move>
            <Tap x={60} y={beat === 0 ? 88 : 91} on={beat === 0 || beat === 3} />
          </Phone>
          <Icon of={Headphones} x={208} y={52} size={46} color={C.violet} />
          <Move show={beat === 1 || beat === 2}>
            <Wave x={217} y={118} sizes={beat === 2 ? [10, 22, 14, 26, 8, 16] : [18, 10, 24, 12, 20, 8]} color={C.violet} />
          </Move>
          <Words x={231} y={152} size={9.5} bold middle>
            {['', 'Locked', 'Still playing', 'Paused'][beat]}
          </Words>
        </>
      ),
    },
  },
  {
    id: 'call-screen',
    name: 'Calls that ring like a real phone call',
    what: 'A call from your app uses the call screen of the phone. It rings on the lock screen, with big answer buttons.',
    use: 'In a language exchange app, your partner in Lima rings you at the time you both picked.',
    android: { since: 'Any version', effort: 'library', note: 'The system has its own call notification from Android 12.' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-callkeep` shows the call: **CallKit** on iOS, **Telecom** on Android. A push from your server wakes the app: on iOS, add `react-native-voip-push-notification`. Sound and video come from another library, like `react-native-webrtc`.',
    trap: 'On iOS a call push must show a call. Skip it and iOS closes your app. Skip it often, and these pushes may stop coming. On Android 14 and up, only call and alarm apps may fill the whole screen by default.',
    docs: [
      { title: 'Apple docs: CallKit', url: 'https://developer.apple.com/documentation/callkit' },
      { title: 'Apple docs: answering call pushes', url: 'https://developer.apple.com/documentation/pushkit/responding-to-voip-notifications-from-pushkit' },
      { title: 'Android 14: who may fill the screen', url: 'https://developer.android.com/about/versions/14/behavior-changes-14' },
      { title: 'Android docs: call notification', url: 'https://developer.android.com/develop/ui/compose/notifications/call-style' },
      { title: 'react-native-callkeep', url: 'https://github.com/react-native-webrtc/react-native-callkeep' },
    ],
    words: 'CallKit ConnectionService Telecom CallStyle VoIP PushKit video call incoming full screen intent LiveCommunicationKit',
    apps: ['chat', 'work'],
    picture: {
      beats: 4,
      still: 1,
      alt: 'Two phones ring with a call from Rosa: one with a full call screen, one with a card at the top. A finger answers.',
      draw: (beat) => (
        <>
          <Phone os="ios" view="whole" wall="dark" cx={82}>
            <Move show={beat === 0}>
              <LockClock y={60} />
            </Move>
            <Move show={beat > 0} y={beat > 0 ? 0 : 20}>
              <Words x={60} y={48} size={19} bold middle color={C.onNight}>
                Rosa
              </Words>
              <Words x={60} y={64} size={11} middle color={C.onNight}>
                {beat === 3 ? '0:01' : 'Video call'}
              </Words>
              <Face x={60} y={118} r={beat === 3 ? 38 : 32} />
              <Move show={beat < 3}>
                <circle cx={30} cy={210} r={17} fill={C.rose} />
                <Icon of={PhoneOff} x={21} y={201} size={18} color={C.on} />
              </Move>
              <Move x={beat === 3 ? -30 : 0}>
                <circle cx={90} cy={210} r={17} fill={beat === 3 ? C.rose : C.green} />
                <Icon of={beat === 3 ? PhoneOff : Call} x={81} y={201} size={18} color={C.on} />
              </Move>
            </Move>
            <Tap x={90} y={210} on={beat === 2} />
          </Phone>
          <Phone os="android" view="whole" wall="dark" cx={198}>
            <HomeIcons y={110} rows={5} />
            <Move y={beat > 0 ? 0 : -90}>
              <Block x={5} y={20} w={110} h={72} r={14} fill={C.paper} />
              <Face x={24} y={40} r={12} />
              <Words x={42} y={38} size={13} bold>
                Rosa
              </Words>
              <Words x={42} y={51} size={10} color={C.soft}>
                {beat === 3 ? '0:01' : 'Video call'}
              </Words>
              <Move show={beat < 3}>
                <Button x={12} y={64} w={46} h={21} fill={C.rose} />
                <Icon of={PhoneOff} x={28} y={67.5} size={14} color={C.on} />
                <Button x={62} y={64} w={46} h={21} fill={C.green} />
                <Icon of={Call} x={78} y={67.5} size={14} color={C.on} />
              </Move>
              <Move show={beat === 3}>
                <Button x={12} y={64} w={96} h={21} fill={C.rose} />
                <Icon of={PhoneOff} x={53} y={67.5} size={14} color={C.on} />
              </Move>
            </Move>
            <Tap x={85} y={75} on={beat === 2} />
          </Phone>
        </>
      ),
    },
  },
  {
    id: 'record-screen',
    name: 'Record the screen as a video',
    what: 'The app makes a video of what happens on the screen, with sound if you want. The person has to say yes first.',
    use: 'A sliding puzzle app saves your fastest solve as a clip, so you can show it to your sister.',
    android: { since: 'Any version', effort: 'library', note: 'From Android 14 the person can pick one app and hide the rest.' },
    ios: { since: 'Any version', effort: 'library', note: 'Only your own app. The whole phone is more work.' },
    how: '`react-native-nitro-screen-recorder`. To record the whole phone on iOS, it adds a separate small program. From iOS 27, Apple has a new way without one: **ScreenCaptureKit**.',
    trap: 'You must ask every time. Since an update of Android 15 (QPR1), the recording stops when the phone locks. On iOS, the older way (**ReplayKit**) can’t record videos that play in Apple’s own player.',
    unsure: 'The library calls itself an alpha. On iOS its code still uses the older way, which Apple marked as outdated in iOS 27.',
    docs: [
      { title: 'Android docs: media projection', url: 'https://developer.android.com/media/grow/media-projection' },
      { title: 'Apple docs: ScreenCaptureKit', url: 'https://developer.apple.com/documentation/screencapturekit' },
      { title: 'Apple docs: ReplayKit', url: 'https://developer.apple.com/documentation/replaykit' },
      { title: 'react-native-nitro-screen-recorder', url: 'https://github.com/ChristopherGabba/react-native-nitro-screen-recorder' },
    ],
    words: 'MediaProjection ReplayKit RPScreenRecorder ScreenCaptureKit broadcast extension screen sharing capture',
    apps: ['games', 'chat', 'work'],
    variants: [
      { name: 'Only inside your app', about: 'Records your own screens and no others. No second program needed. Good for a clip of a game level.', only: 'ios' },
      { name: 'The whole phone', about: 'Also records other apps and the home screen. iOS needs a separate small program for it. Pick it for how-to videos.' },
      { name: 'Live, to share in a call', about: 'The picture goes out live instead of into a file. Pick it to show your screen in a video call.' },
    ],
    picture: {
      beats: 5,
      still: 3,
      alt: 'A puzzle game asks to record. A red mark appears while the pieces move, and then a video clip comes out.',
      draw: (beat) => (
        <>
          <Phone os="android" cx={100}>
            {[C.blue, C.amber, C.green, C.violet, C.rose, C.sky].map((fill, i) => {
              const at = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]][i];
              const slide = i === 5 ? (beat >= 2 ? 1 : 0) : 0;
              const second = i === 4 && beat >= 3 ? 1 : 0;
              return (
                <Move key={i} x={second * 27} y={slide * 27}>
                  <Block x={20.5 + at[0] * 27} y={22 + at[1] * 27} w={25} h={25} r={5} fill={fill} />
                </Move>
              );
            })}
            <Block x={20.5} y={76} w={25} h={25} r={5} fill={C.fill} />
            <Move show={beat >= 2 && beat < 4}>
              <Block x={65.5} y={3.5} w={29} h={11} r={5.5} fill={C.rose} />
              <circle cx={71.5} cy={9} r={2.2} fill={C.on} />
              <Words x={76} y={11.4} size={6.5} bold color={C.on}>
                {beat === 3 ? '0:02' : '0:01'}
              </Words>
            </Move>
            <Move show={beat === 1} y={beat === 0 ? 20 : 0}>
              <Block x={12} y={38} w={96} h={48} r={9} fill={C.paper} line={C.line} />
              <Words x={60} y={54} size={8} bold middle>
                Record the screen?
              </Words>
              <Button x={22} y={64} w={34} label="No" fill={C.fill} color={C.ink} />
              <Button x={62} y={64} w={36} label="Start" fill={C.rose} />
            </Move>
            <Tap x={80} y={71} on={beat === 1} />
          </Phone>
          <Move show={beat === 4} x={beat === 4 ? 0 : -70}>
            <Block x={204} y={42} w={62} h={78} r={8} fill={C.night} />
            {[C.blue, C.amber, C.green, C.violet].map((fill, i) => (
              <Block key={i} x={213 + (i % 2) * 23} y={53 + Math.floor(i / 2) * 23} w={21} h={21} r={4} fill={fill} />
            ))}
            <circle cx={235} cy={76} r={13} fill={C.on} />
            <Icon of={Play} x={229.5} y={69} size={14} color={C.night} />
            <Bar x={212} y={108} w={46} value={0.3} fill={C.rose} />
            <Tag x={209} y={138}>
              Your clip
            </Tag>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'cast-to-tv',
    name: 'Send it to the TV',
    what: 'A small button in your app sends the video, song or photo to the TV. The phone turns into the remote.',
    use: 'A choir app puts the words of the song on the big screen, and the leader turns the page on the phone.',
    android: { since: 'Any version', effort: 'library', note: 'With Google Cast.' },
    ios: { since: 'Any version', effort: 'library', note: 'AirPlay is built in. The newest Google Cast kit needs iOS 16.' },
    how: '`react-native-google-cast` for TVs with Google Cast. For AirPlay (Apple TV and some other TVs), `expo-video` has a ready button: `VideoAirPlayButton`.',
    trap: 'With Google Cast, the TV gets a link and plays it by itself. A file that is only on the phone, or a link that needs a login, does not work without extra steps. iOS also asks to use the local network.',
    unsure: 'The last full version of `react-native-google-cast` is from July 2025. Version 5, made for the New Architecture, was still a beta in December 2026.',
    docs: [
      { title: 'Google Cast: overview', url: 'https://developers.google.com/cast/docs/overview' },
      { title: 'Google Cast: setup for iOS', url: 'https://developers.google.com/cast/docs/ios_sender' },
      { title: 'Apple docs: the AirPlay button', url: 'https://developer.apple.com/documentation/avkit/avroutepickerview' },
      { title: 'expo-video', url: 'https://docs.expo.dev/versions/latest/sdk/video/' },
      { title: 'react-native-google-cast', url: 'https://github.com/react-native-google-cast/react-native-google-cast' },
    ],
    refs: [
      { title: 'YouTube help: from the phone to the TV', url: 'https://support.google.com/youtube/answer/7640706' },
    ],
    seenIn: ['YouTube'],
    words: 'Chromecast Google Cast AirPlay AVRoutePickerView Apple TV second screen receiver stream television',
    apps: ['media', 'social'],
    variants: [
      { name: 'Google Cast', about: 'The TV gets a link and plays it by itself, so the phone can sleep. For Chromecast and many smart TVs, from Android and iOS.' },
      { name: 'AirPlay', about: 'Built into iOS. Sends to an Apple TV or a TV with AirPlay. Little code: a ready button in your player.', only: 'ios' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A finger taps the cast button on a phone. The TV lights up with the words of a song, and the phone becomes the remote.',
      draw: (beat) => (
        <>
          <Phone os="android" view="whole" cx={52}>
            <Icon of={Cast} x={90} y={24} size={18} color={beat >= 2 ? C.blue : C.ink} />
            <Move show={beat < 2}>
              <Lines x={14} y={62} w={[84, 70, 90, 56]} gap={16} h={7} />
              <Lines x={14} y={146} w={[76, 88, 60]} gap={16} h={7} />
            </Move>
            <Move show={beat >= 2}>
              <Words x={60} y={92} size={13} bold middle>
                On the TV
              </Words>
              <circle cx={60} cy={140} r={28} fill={C.blue} />
              <Icon of={SkipForward} x={46} y={126} size={28} color={C.on} />
            </Move>
            <Tap x={beat === 3 ? 62 : 99} y={beat === 3 ? 142 : 33} on={beat === 1 || beat === 3} />
          </Phone>
          <Frame x={112} y={34} w={152} h={92} r={4} fill={beat >= 2 ? C.blue : C.night}>
            <Move show={beat >= 2}>
              <Words x={76} y={32} size={15} bold middle color={C.on}>
                {beat === 3 ? 'Merrily, merrily' : 'Row, row, row'}
              </Words>
              <Words x={76} y={53} size={15} bold middle color={C.on}>
                {beat === 3 ? 'merrily, merrily' : 'your boat'}
              </Words>
              <Bar x={36} y={72} w={80} value={beat === 3 ? 0.75 : 0.25} fill={C.on} track={C.night} />
            </Move>
          </Frame>
          <path d="M188 130 V146 M160 148 H216" stroke={C.ink} strokeWidth={6} strokeLinecap="round" opacity={0.9} />
          <Sound x={86} y={48} on={beat === 1} size={0.7} />
        </>
      ),
    },
  },
  {
    id: 'trim-video',
    name: 'Cut a video inside the app',
    what: 'The person drags two handles and keeps the best seconds. The cutting happens on the phone, before the upload.',
    use: 'A skate club app cuts a 40 second film down to the 6 seconds with the trick.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-video-trim` opens a ready screen with handles. It can also cut, join, turn, make smaller and pull out the sound without a screen. For your own effects: **Media3 Transformer** on Android, **AVFoundation** on iOS.',
    trap: 'Making a new video file takes time and battery, so show progress. The library brings its own video tool (FFmpeg), which makes your app bigger. Links from the internet need a bigger version of it.',
    docs: [
      { title: 'Android docs: Media3 Transformer', url: 'https://developer.android.com/media/media3/transformer' },
      { title: 'Apple docs: exporting a video', url: 'https://developer.apple.com/documentation/avfoundation/avassetexportsession' },
      { title: 'react-native-video-trim', url: 'https://github.com/maitrungduc1410/react-native-video-trim' },
    ],
    words: 'trim edit crop compress merge mute Transformer AVAssetExportSession AVMutableComposition UIVideoEditorController ffmpeg',
    apps: ['social', 'chat'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'Two yellow handles move together on a strip of video pictures. The video gets shorter, from 40 to 6 seconds.',
      draw: (beat) => {
        const from = beat >= 1 ? 44 : 10;
        const to = beat >= 2 ? 78 : 110;
        const skater = [24, 40, 60, 84][beat];
        return (
          <Phone os="ios">
            <Block x={10} y={18} w={100} h={48} r={6} fill={C.sky} />
            <path d="M10 60 H40 L54 50 H66 L80 60 H110 V60 Q110 66 104 66 H16 Q10 66 10 60 Z" fill={C.soft} />
            <Move x={skater} y={[52, 50, 38, 45][beat]} rotate={[0, -12, -20, 14][beat]}>
              <circle cx={0} cy={-13} r={4} fill={C.ink} />
              <path d="M0 -9 L-1 -1 L-5 5 M-1 -1 L5 4 M0 -7 L8 -10 M0 -7 L-7 -4" stroke={C.ink} strokeWidth={2.6} strokeLinecap="round" fill="none" />
              <path d="M-10 6 H10" stroke={C.rose} strokeWidth={2.6} strokeLinecap="round" />
            </Move>
            {[0, 1, 2, 3, 4].map((i) => (
              <Photo key={i} x={10 + i * 20} y={73} w={19} h={17} r={2} />
            ))}
            <Block x={10} y={73} w={from - 10} h={17} r={2} fill={C.paper} opacity={0.8} />
            <Block x={to} y={73} w={110 - to} h={17} r={2} fill={C.paper} opacity={0.8} />
            <Block x={from} y={72} w={to - from} h={19} r={3} fill="none" line={C.amber} strokeWidth={2.4} />
            <Block x={from - 3} y={72} w={6} h={19} r={2.5} fill={C.amber} />
            <Block x={to - 3} y={72} w={6} h={19} r={2.5} fill={C.amber} />
            <Words x={10} y={102.5} size={8.5} bold>
              {['0:40', '0:25', '0:06', '0:06'][beat]}
            </Words>
            <Move show={beat === 3}>
              <Button x={80} y={94} w={30} h={12} label="Save" size={7} />
            </Move>
            <Tap x={beat === 1 ? 44 : beat === 2 ? 78 : 95} y={beat === 3 ? 100 : 82} on={beat > 0} />
          </Phone>
        );
      },
    },
  },
  {
    id: 'mix-sounds',
    name: 'Many sounds at once, mixed live',
    what: 'Play many sounds together, each with its own volume, echo or place around you. You change them while they play.',
    use: 'A sleep app mixes rain, a fire and a far train. Each has its own slider, and it all fades out slowly.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-audio-api`. It copies the **Web Audio API** from browsers, so many web examples need only small changes. Version 1.0 can also place a sound left, right or behind you.',
    trap: 'For one song or one “ding” this is too much: use a normal player. Decide what happens to the person’s own music when your sound starts. Stopping it makes people angry.',
    unsure: 'The library’s own table says that version 1.0 does not support React Native 0.89. Version 1.1 will, but it was not out yet in December 2026.',
    docs: [
      { title: 'React Native Audio API: getting started', url: 'https://docs.swmansion.com/react-native-audio-api/docs/fundamentals/getting-started' },
      { title: 'React Native Audio API: which versions fit', url: 'https://github.com/software-mansion/react-native-audio-api/blob/main/packages/audiodocs/docs/other/compatibility.mdx' },
      { title: 'Apple docs: AVAudioEngine', url: 'https://developer.apple.com/documentation/avfaudio/avaudioengine' },
      { title: 'W3C: Web Audio API', url: 'https://www.w3.org/TR/webaudio/' },
    ],
    words: 'Web Audio AudioContext GainNode PannerNode AVAudioEngine Oboe spatial audio 3D sound synthesizer effects equalizer metronome instrument',
    apps: ['fitness', 'games', 'media'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'Three sliders for rain, fire and a train. A finger moves them one by one, and three sound waves grow together.',
      draw: (beat) => {
        const rows = [
          { of: CloudRain, fill: C.blue },
          { of: Flame, fill: C.amber },
          { of: TrainFront, fill: C.violet },
        ];
        return (
          <>
            <Phone os="android" cx={98}>
              <AppBar title="Night sounds" />
              {rows.map(({ of, fill }, i) => (
                <g key={i}>
                  <AppIcon x={10} y={37 + i * 23} size={16} fill={fill} of={of} />
                  <Bar x={34} y={43 + i * 23} w={74} value={MIX[beat][i]} fill={fill} />
                  <Move x={34 + 74 * MIX[beat][i]} y={45 + i * 23} ms={600}>
                    <circle r={5} fill={C.paper} stroke={fill} strokeWidth={2.4} />
                  </Move>
                </g>
              ))}
              <Tap x={34 + 74 * MIX[beat][Math.max(0, beat - 1)]} y={45 + Math.max(0, beat - 1) * 23} on={beat > 0} />
            </Phone>
            {rows.map(({ fill }, i) => (
              <Wave key={i} x={206} y={42 + i * 40} sizes={[0.5, 0.9, 0.6, 1, 0.4, 0.8, 0.5, 0.7, 0.9, 0.4].map((part, n) => 4 + 34 * MIX[beat][i] * (n % 2 === beat % 2 ? part : part * 0.7))} color={fill} w={4} gap={6.4} />
            ))}
            <Words x={236} y={160} size={9.5} bold middle>
              All together
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'hear-sounds',
    name: 'The app knows what it hears',
    what: 'The microphone listens, and the phone says what the sound is: a bell, a dog, a baby, clapping. No internet needed.',
    use: 'For people who can’t hear well: the whole screen flashes when the doorbell rings or the kettle whistles.',
    android: { since: 'Android 9', effort: 'native', note: 'You add a small free model to your app.' },
    ios: { since: 'iOS 15', effort: 'native', note: 'Built in. It knows more than 300 sounds.' },
    how: 'iOS: a little Swift around **Sound Analysis**. Android: Google’s **Audio Classifier** with the YAMNet model, which knows 521 kinds of sound.',
    trap: 'It makes mistakes, so never use it as the only alarm for danger. A microphone that is always on uses battery and shows a dot at the top of the screen. Say clearly why you listen.',
    unsure: 'We found no maintained React Native library that does this.',
    docs: [
      { title: 'Apple docs: Sound Analysis', url: 'https://developer.apple.com/documentation/soundanalysis' },
      { title: 'Apple docs: the built-in sound model', url: 'https://developer.apple.com/documentation/soundanalysis/snclassifieridentifier/version1' },
      { title: 'Google AI Edge: Audio Classifier', url: 'https://developers.google.com/edge/mediapipe/solutions/audio/audio_classifier' },
      { title: 'Google AI Edge: what Android needs', url: 'https://developers.google.com/edge/mediapipe/solutions/setup_android' },
    ],
    words: 'SNClassifySoundRequest SoundAnalysis YAMNet MediaPipe audio classification recognise noise alarm accessibility deaf',
    hidden: true,
    apps: ['tools', 'home'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A dog barks and the phone writes Dog. A bell rings and the whole phone screen flashes with the word Doorbell.',
      draw: (beat) => (
        <>
          <Move show={beat === 1} x={beat === 1 ? 0 : -14}>
            <Icon of={Dog} x={12} y={64} size={46} color={C.amber} />
          </Move>
          <Move show={beat >= 2} x={beat >= 2 ? 0 : -14} rotate={beat === 3 ? 12 : 0} origin={[35, 68]}>
            <Icon of={Bell} x={12} y={64} size={46} color={C.rose} />
          </Move>
          <Sound x={56} y={87} on={beat === 1 || beat === 3} color={beat === 1 ? C.amber : C.rose} />
          <Phone os="android" cx={182}>
            <Block x={0} y={0} w={120} h={250} r={0} fill={beat === 3 ? C.rose : C.paper} />
            <Move show={beat !== 3}>
              <circle cx={60} cy={48} r={18} fill={C.fill} />
              <Icon of={Mic} x={49} y={37} size={22} color={C.ink} />
              <Words x={60} y={86} size={11} bold middle>
                {beat === 1 ? 'Dog' : 'Listening…'}
              </Words>
              <Wave x={42} y={99} sizes={beat === 1 ? [6, 12, 8, 14, 10, 12, 6, 9] : [3, 3, 3, 3, 3, 3, 3, 3]} color={beat === 1 ? C.amber : C.line} w={2.5} gap={4.8} />
            </Move>
            <Move show={beat === 3} scale={beat === 3 ? 1 : 0.6} origin={[60, 60]}>
              <Icon of={Bell} x={42} y={28} size={36} color={C.on} />
              <Words x={60} y={86} size={18} bold middle color={C.on}>
                Doorbell!
              </Words>
            </Move>
          </Phone>
        </>
      ),
    },
  },
  {
    id: 'speech-to-text',
    name: 'Talking turns into text',
    what: 'You speak, and the words appear while you talk. It can run on the phone, or on a server of Apple or Google.',
    use: 'A beekeeper with thick gloves tells the app what she sees in hive two, and the diary writes itself.',
    android: { since: 'Any version', effort: 'library', note: 'Without internet from Android 13 with this library.' },
    ios: { since: 'Any version', effort: 'library', note: 'This library needs iOS 16.4. A new engine for long recordings came with iOS 26.' },
    how: '`expo-speech-recognition` works on both. Set `requiresOnDeviceRecognition` to keep the voice on the phone. For the new iOS 26 engine (**SpeechAnalyzer**): `@react-native-ai/apple`.',
    trap: 'If you don’t ask for the phone only, the voice may go to a server. Tell people that. The older iOS way stops after about one minute. Some languages need a download first.',
    makers: 'On Android the listening is done by a service on the phone, such as Google’s. Google’s newest, best mode only runs on some phones, like Pixel 10 and Galaxy S26.',
    docs: [
      { title: 'Apple docs: SpeechAnalyzer', url: 'https://developer.apple.com/documentation/speech/speechanalyzer' },
      { title: 'Android docs: SpeechRecognizer', url: 'https://developer.android.com/reference/android/speech/SpeechRecognizer' },
      { title: 'ML Kit: speech recognition', url: 'https://developers.google.com/ml-kit/genai/speech-recognition/android' },
      { title: 'expo-speech-recognition', url: 'https://github.com/jamsch/expo-speech-recognition' },
    ],
    words: 'dictation transcription SFSpeechRecognizer SpeechTranscriber SpeechRecognizer voice input whisper captions subtitles',
    apps: ['chat', 'work', 'learning'],
    variants: [
      { name: 'On the phone only', about: 'The voice never leaves the phone and it works without internet. Some languages need a download first.' },
      { name: 'On Apple’s or Google’s server', about: 'Often knows more languages, but needs internet, and the voice leaves the phone. Tell people.' },
      { name: 'Long recordings', about: 'The new engine from iOS 26 is made for long talks, like a class or a meeting. It runs on the phone.', only: 'ios' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A person talks to a phone. The words appear on the screen line by line.',
      draw: (beat) => (
        <>
          <Phone os="ios" cx={98}>
            <Words x={11} y={29} size={8} bold color={C.soft}>
              Hive 2
            </Words>
            {['The queen is back.', 'She looks strong.', 'New honey on top!'].map((line, i) => (
              <Move key={line} show={beat > i} x={beat > i ? 0 : 8}>
                <Words x={11} y={44 + i * 14} size={10.5} bold={beat === i + 1}>
                  {line}
                </Words>
              </Move>
            ))}
            <Move scale={beat % 2 ? 1.12 : 1} origin={[60, 93]}>
              <circle cx={60} cy={93} r={11} fill={C.rose} />
            </Move>
            <Icon of={Mic} x={53.5} y={86.5} size={13} color={C.on} />
            <Wave x={14} y={93} sizes={beat ? [4, 9, 6, 12, 7] : [3, 3, 3, 3, 3]} color={C.rose} w={2.5} gap={5.5} />
            <Wave x={81} y={93} sizes={beat ? [7, 12, 5, 9, 4] : [3, 3, 3, 3, 3]} color={C.rose} w={2.5} gap={5.5} />
          </Phone>
          <Face x={240} y={82} r={28} fill={C.amber} />
          <Sound x={222} y={82} left on={beat > 0} color={C.rose} size={0.85} />
        </>
      ),
    },
  },
  {
    id: 'read-aloud',
    name: 'The phone reads your text aloud',
    what: 'You give the phone some text, and a voice of the phone says it. You choose the language, the speed and the voice.',
    use: 'A baking app reads the next step to you while your hands are full of dough.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: '`expo-speech` needs iOS 16.4.' },
    how: '`expo-speech`: one call, `Speech.speak("Add two eggs")`. The voices are already on the phone, so it is free. Better voices are often a download that the person starts in Settings.',
    trap: 'With `expo-speech`, an iPhone in silent mode says nothing. Blind people already have a screen reader that talks: don’t talk over it. And never start to speak without a tap.',
    makers: 'On Android the voices come from the speech engine that is set on that phone. The same text can sound different on another phone.',
    docs: [
      { title: 'expo-speech', url: 'https://docs.expo.dev/versions/latest/sdk/speech/' },
      { title: 'Android docs: TextToSpeech', url: 'https://developer.android.com/reference/android/speech/tts/TextToSpeech' },
      { title: 'Apple docs: AVSpeechSynthesizer', url: 'https://developer.apple.com/documentation/avfaudio/avspeechsynthesizer' },
    ],
    words: 'text to speech TTS AVSpeechSynthesizer TextToSpeech voice speak audiobook',
    apps: ['news', 'learning', 'rides'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A recipe on a phone. The phone says each step out loud, and the step it reads lights up.',
      draw: (beat) => {
        const steps = ['Mix the flour', 'Add two eggs', 'Stir slowly'];
        const now = beat - 1;
        return (
          <>
            <Phone os="android" cx={182}>
              <Block x={7} y={34 + Math.max(0, now) * 23} w={106} h={20} r={7} fill={beat ? C.green : C.paper} />
              <Words x={11} y={29} size={8} bold color={C.soft}>
                Lemon cake
              </Words>
              {steps.map((step, i) => (
                <Words key={step} x={14} y={48 + i * 23} size={11} bold={i === now} color={i === now ? C.on : C.ink}>
                  {`${i + 1}  ${step}`}
                </Words>
              ))}
              <circle cx={101} cy={25} r={8} fill={C.green} />
              <Icon of={Volume2} x={96} y={20} size={10} color={C.on} />
              <Tap x={101} y={26} on={beat === 0} />
            </Phone>
            <Move show={beat > 0}>
              <Icon of={Volume2} x={22} y={68} size={40} color={C.green} />
            </Move>
            <Move show={beat > 0}>
              <Wave x={26} y={128} sizes={beat === 2 ? [8, 20, 12, 24, 10, 16, 8] : [14, 8, 22, 10, 18, 8, 14]} color={C.green} />
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'personal-voice',
    name: 'Speak with the person’s own voice',
    what: 'People can record their voice in the iPhone settings. If they allow it, your app can speak any text in that voice.',
    use: 'A talking app for people who are losing their voice: they type, and their children still hear them.',
    android: false,
    ios: { since: 'iOS 17', effort: 'library', note: 'The person needs an iPhone 12 or newer to make the voice.' },
    gap: 'We found no shared place on Android where people keep their own voice for apps. Normal voices do work there.',
    how: '`@react-native-ai/apple`: ask with `requestPersonalVoiceAuthorization`, then look for a voice where `isPersonalVoice` is true.',
    trap: 'Few people have made one, so always have a normal voice ready. Your app can only ask if “Allow Apps to Request to Use” is on in the iPhone settings. A voice is very private: don’t play it in places they don’t expect.',
    docs: [
      { title: 'Apple docs: asking for the voice', url: 'https://developer.apple.com/documentation/avfaudio/avspeechsynthesizer/requestpersonalvoiceauthorization(completionhandler:)' },
      { title: 'Apple Support: make a Personal Voice', url: 'https://support.apple.com/en-us/104993' },
    ],
    words: 'Personal Voice AVSpeechSynthesizer requestPersonalVoiceAuthorization voice clone accessibility ALS Live Speech',
    hidden: true,
    apps: ['chat', 'tools'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'An app asks to use Mia’s own voice. She types a text, and the phone says it with the same voice wave as hers.',
      draw: (beat) => (
        <>
          <Phone os="ios" cx={98}>
            <Move show={beat >= 2}>
              <Block x={10} y={24} w={100} h={26} r={8} fill={C.fill} />
              <Words x={17} y={41} size={11} bold>
                I am on my way
              </Words>
              <Wave x={37} y={70} sizes={beat === 3 ? VOICE : [3, 3, 3, 3, 3, 3]} color={C.violet} w={5} gap={8.5} />
              <Button x={36} y={89} w={48} h={16} label="Speak" fill={C.violet} size={8.5} />
            </Move>
            <Move show={beat < 2} y={beat < 2 ? 0 : 20}>
              <Block x={10} y={28} w={100} h={62} r={12} fill={C.fill} />
              <Words x={60} y={47} size={9} bold middle>
                Use your own voice
              </Words>
              <Words x={60} y={58} size={9} bold middle>
                in this app?
              </Words>
              <Button x={17} y={68} w={40} h={15} label="No" fill={C.paper} color={C.ink} size={8} />
              <Button x={63} y={68} w={40} h={15} label="Allow" size={8} />
            </Move>
            <Tap x={beat === 1 ? 83 : 60} y={beat === 1 ? 76 : 98} on={beat === 1 || beat === 2} />
          </Phone>
          <Face x={236} y={58} r={24} />
          <Wave x={214} y={112} sizes={VOICE} color={C.violet} w={5} gap={8} />
          <Words x={236} y={146} size={9.5} bold middle>
            Mia’s voice
          </Words>
        </>
      ),
    },
  },
  {
    id: 'text-in-photo',
    name: 'Read the text in a photo',
    what: 'The phone finds the words in a picture and gives them to you as normal text. The picture never leaves the phone.',
    use: 'A garden app reads a photo of a seed packet, and fills in the plant and the month to sow it.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: 'This library needs iOS 15.5 and a real iPhone, not the simulator.' },
    how: '`rn-mlkit-ocr` works on both. Want people to select and copy words in a photo themselves? On iOS 16 and up, `expo-image` has one setting for that: `enableLiveTextInteraction`.',
    trap: 'You get loose lines, not “this is the price”. Finding out what each line means is your job. Blurry photos give wrong letters, so let people fix the text. On Android the first use needs internet, unless you pack the model into the app.',
    docs: [
      { title: 'ML Kit: text recognition', url: 'https://developers.google.com/ml-kit/vision/text-recognition/v2/android' },
      { title: 'Apple docs: finding text', url: 'https://developer.apple.com/documentation/vision/vnrecognizetextrequest' },
      { title: 'rn-mlkit-ocr', url: 'https://github.com/ahmeterenodaci/rn-mlkit-ocr' },
      { title: 'expo-image', url: 'https://docs.expo.dev/versions/latest/sdk/image/' },
    ],
    words: 'OCR text recognition Live Text VNRecognizeTextRequest ML Kit scan receipt document ImageAnalysisInteraction',
    apps: ['work', 'money', 'travel'],
    variants: [
      { name: 'Read one photo', about: 'Runs once on a photo the person took or picked. The simple way, good for receipts and seed packets.' },
      { name: 'Read live from the camera', about: 'Looks for text in the camera picture while the person aims. Feels quick, but uses more battery.' },
      { name: 'People select the text themselves', about: 'Words in the photo become text people can press, select and copy. Your code reads nothing.', only: 'ios' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A photo of a seed packet. The words light up and slide down into a form.',
      draw: (beat) => {
        const out = beat === 3;
        return (
          <Phone os="android">
            <Block x={8} y={18} w={104} h={50} r={6} fill={C.green} />
            <Block x={27} y={22} w={66} h={46} r={3} fill={C.amber} />
            <circle cx={60} cy={30} r={5} fill={C.rose} />
            <Block x={32} y={37} w={56} h={14} r={3} fill={beat >= 2 ? C.on : C.amber} />
            <Block x={32} y={53} w={56} h={12} r={3} fill={beat >= 2 ? C.on : C.amber} />
            <Words x={60} y={47.5} size={10} bold middle color="#000">
              Tomato
            </Words>
            <Words x={60} y={62} size={8} bold middle color="#000">
              Sow in March
            </Words>
            <Move y={beat === 1 ? 40 : 0} show={beat === 1} ms={900}>
              <Block x={27} y={23} w={66} h={3} r={1.5} fill={C.on} />
            </Move>
            <Words x={11} y={84} size={7.5} color={C.soft}>
              Plant
            </Words>
            <Words x={11} y={101} size={7.5} color={C.soft}>
              Sow
            </Words>
            <Block x={38} y={74} w={72} h={14} r={4} fill={C.fill} />
            <Block x={38} y={91} w={72} h={14} r={4} fill={C.fill} />
            <Move x={out ? 0 : 6} y={out ? 0 : -37} show={out} ms={800}>
              <Words x={44} y={84.5} size={10} bold>
                Tomato
              </Words>
            </Move>
            <Move x={out ? 0 : 6} y={out ? 0 : -39.5} show={out} ms={1000}>
              <Words x={44} y={101.5} size={10} bold>
                March
              </Words>
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'faces-and-poses',
    name: 'Find faces and body poses in a photo',
    what: 'The phone tells you where the faces are, and where the hands, elbows and knees of a person are.',
    use: 'A dance class app lays your photo next to the teacher’s and shows which arm is too low.',
    android: { since: 'Any version', effort: 'library', note: 'The library for bodies needs Android 8.' },
    ios: { since: 'Any version', effort: 'library', note: 'The library for faces needs iOS 15.5, the one for bodies iOS 17. Apple’s own body finder came with iOS 14.' },
    how: 'Faces: `react-native-vision-camera-face-detector`. Bodies: `useKeypointDetector` in `react-native-executorch`. In your own native code: **ML Kit** on Android, **Vision** on iOS.',
    trap: 'It finds a face, it does not know **whose** face it is. Pictures of faces and bodies are private: keep them on the phone. Loose clothes and people who overlap give wrong points.',
    unsure: 'Version 1.0.0 of `react-native-executorch` does not fit React Native 0.89 yet: it asks for an older `react-native-worklets`. Its readme on GitHub already lists 0.89, so a newer version should fix this.',
    docs: [
      { title: 'ML Kit: pose detection', url: 'https://developers.google.com/ml-kit/vision/pose-detection/android' },
      { title: 'ML Kit: face detection', url: 'https://developers.google.com/ml-kit/vision/face-detection/android' },
      { title: 'Apple docs: body pose', url: 'https://developer.apple.com/documentation/vision/vndetecthumanbodyposerequest' },
      { title: 'React Native ExecuTorch', url: 'https://github.com/software-mansion/react-native-executorch' },
      { title: 'react-native-vision-camera-face-detector', url: 'https://github.com/luicfrr/react-native-vision-camera-face-detector' },
    ],
    words: 'face detection pose estimation landmarks keypoints skeleton Vision ML Kit VNDetectHumanBodyPoseRequest fitness yoga',
    apps: ['fitness', 'social'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A photo of a dancer. A box appears around the face, then dots on the joints, then lines between the dots.',
      draw: (beat) => (
        <>
          <Phone os="ios" cx={98}>
            <Block x={6} y={18} w={108} h={90} r={7} fill={C.sky} />
            {BONES.map(([from, to], i) => (
              <path key={i} d={`M${JOINTS[from][0]} ${JOINTS[from][1]} L${JOINTS[to][0]} ${JOINTS[to][1]}`} stroke={C.violet} strokeWidth={i === 4 ? 16 : 9} strokeLinecap="round" />
            ))}
            <circle cx={60} cy={32} r={9} fill={C.violet} />
            <Move show={beat >= 1} scale={beat >= 1 ? 1 : 1.6} origin={[60, 32]}>
              <Block x={48.5} y={21} w={23} h={22.5} r={4} fill="none" line={C.amber} strokeWidth={2.4} />
            </Move>
            <Move show={beat === 3}>
              {BONES.map(([from, to], i) => (
                <path key={i} d={`M${JOINTS[from][0]} ${JOINTS[from][1]} L${JOINTS[to][0]} ${JOINTS[to][1]}`} stroke={C.on} strokeWidth={2} />
              ))}
            </Move>
            {JOINTS.map(([x, y], i) => (
              <Move key={i} show={beat >= 2} scale={beat >= 2 ? 1 : 0.2} origin={[x, y]} ms={250 + i * 60}>
                <circle cx={x} cy={y} r={3.4} fill={C.on} stroke={C.rose} strokeWidth={1.8} />
              </Move>
            ))}
          </Phone>
          <Move show={beat >= 1} x={beat >= 1 ? 0 : -10}>
            <Block x={204} y={57} w={13} h={13} r={3} fill="none" line={C.amber} strokeWidth={3} />
            <Tag x={224} y={67}>
              Face
            </Tag>
          </Move>
          <Move show={beat >= 2} x={beat >= 2 ? 0 : -10}>
            <circle cx={210.5} cy={96} r={5} fill={C.on} stroke={C.rose} strokeWidth={3} />
            <Tag x={224} y={99.5}>
              Joints
            </Tag>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'cut-out',
    name: 'Cut a person or a thing out of a photo',
    what: 'The phone finds the main thing in a photo and takes the background away. You get it as a loose picture.',
    use: 'A card app: tap your cat in a photo, and it sits on the birthday card for grandma.',
    android: { since: 'Any version', effort: 'library', note: 'Google still calls its cut-out tool a beta.' },
    ios: { since: 'iOS 17', effort: 'library' },
    how: '`@six33/react-native-bg-removal`: one call, `removeBackground(photo)`, gives you a picture without the background. It uses the tools of the phone, so there is no server to pay.',
    trap: 'Hair, glass and thin things come out rough. On iOS 15 and 16 the library gives an error, so hide the button there. On Android the first try can fail while the model is still downloading.',
    makers: 'On Android the model comes through Google Play services. Phones without Google Play services don’t get it.',
    docs: [
      { title: 'ML Kit: subject segmentation', url: 'https://developers.google.com/ml-kit/vision/subject-segmentation/android' },
      { title: 'Apple docs: separating things from the background', url: 'https://developer.apple.com/documentation/vision/vngenerateforegroundinstancemaskrequest' },
      { title: '@six33/react-native-bg-removal', url: 'https://github.com/SIX33-Software/f2-background-remover' },
    ],
    words: 'background removal remove background subject lift segmentation sticker VNGenerateForegroundInstanceMaskRequest ML Kit mask',
    hidden: true,
    apps: ['social', 'shopping'],
    variants: [
      { name: 'The main thing in the photo', about: 'Finds a pet, a thing or a person. From iOS 17. Pick it for stickers and photos of things to sell.' },
      { name: 'Only people', about: 'Made for people, and fast enough for video. From iOS 15. Pick it to blur or swap the room behind you in a call.' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A finger taps a cat in a photo. The cat gets a white edge, leaves the photo and lands on a birthday card.',
      draw: (beat) => (
        <>
          <Phone os="ios" cx={98}>
            <Photo x={6} y={20} w={108} h={86} r={7} />
            <Move show={beat >= 3}>
              <path d="M40 101 C37 75 47 66 47 58 L44 34 L53 41 Q60 39 67 41 L76 34 L73 58 C73 66 83 75 80 101 Z" fill={C.paper} opacity={0.75} />
            </Move>
          </Phone>
          <Block x={201} y={34} w={71} h={112} r={6} fill={C.rose} />
          <Words x={236.5} y={54} size={11} bold middle color={C.on}>
            Happy
          </Words>
          <Words x={236.5} y={67} size={11} bold middle color={C.on}>
            birthday!
          </Words>
          <Move x={beat === 3 ? 234 : 98} y={beat === 3 ? 108 : beat === 2 ? 106 : 118} scale={beat === 3 ? 0.88 : beat === 2 ? 1.22 : 1.1} ms={700}>
            <Cat glow={beat >= 1} />
          </Move>
          <Tap x={98} y={124} on={beat === 1} hold />
        </>
      ),
    },
  },
  {
    id: 'translate-text',
    name: 'Translate text on the phone',
    what: 'Text goes from one language to another without a server. After the first download it works with no internet.',
    use: 'In a shared flat with three languages, everybody reads the cleaning list in their own.',
    android: { since: 'Any version', effort: 'library', note: 'More than 50 languages.' },
    ios: { since: 'iOS 18', effort: 'library', note: 'On iOS 17.4 you can only open Apple’s own translate sheet.' },
    how: '`expo-translate-text` uses **ML Kit** on Android and Apple’s **Translation** on iOS. It needs Expo modules in your app.',
    trap: 'Each language is a download first (about 30 MB on Android), so say that. It is made for simple text, not for contracts or medicine. Google also has rules on how to show that it did the translation.',
    docs: [
      { title: 'ML Kit: translation', url: 'https://developers.google.com/ml-kit/language/translation' },
      { title: 'ML Kit: rules for translation', url: 'https://developers.google.com/ml-kit/language/translation/translation-terms' },
      { title: 'Apple docs: Translation', url: 'https://developer.apple.com/documentation/translation' },
      { title: 'expo-translate-text', url: 'https://github.com/TomAtterton/expo-translate-text' },
    ],
    words: 'translation TranslationSession ML Kit offline language localize chat',
    apps: ['chat', 'travel', 'learning'],
    variants: [
      { name: 'Your app shows the result', about: 'You get the text back and put it in your own screen. From iOS 18. Pick it for chats and lists.' },
      { name: 'Apple’s translate sheet', about: 'Apple’s own sheet slides over your app, from iOS 17.4. Little work, but it looks like Apple’s, not like yours.', only: 'ios' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A chat message in Spanish. A finger taps Translate and the same message turns into English.',
      draw: (beat) => {
        const done = beat >= 2;
        return (
          <Phone os="ios">
            <Face x={16} y={32} r={8} fill={C.amber} />
            <Block x={28} y={21} w={84} h={36} r={9} fill={done ? C.blue : C.fill} />
            <Move show={!done} y={done ? -5 : 0}>
              <Words x={35} y={36} size={11} bold>
                ¿Dónde está
              </Words>
              <Words x={35} y={49} size={11} bold>
                la llave?
              </Words>
            </Move>
            <Move show={done} y={done ? 0 : 6}>
              <Words x={35} y={36} size={11} bold color={C.on}>
                Where is
              </Words>
              <Words x={35} y={49} size={11} bold color={C.on}>
                the key?
              </Words>
            </Move>
            <Words x={35} y={69} size={8} bold color={C.blue}>
              {done ? 'Show Spanish' : 'Translate'}
            </Words>
            <Move show={beat === 3} y={beat === 3 ? 0 : 14}>
              <Block x={36} y={79} w={74} h={22} r={9} fill={C.green} />
              <Words x={73} y={94} size={11} bold middle color={C.on}>
                On the hook
              </Words>
            </Move>
            <Tap x={54} y={67} on={beat === 1} />
          </Phone>
        );
      },
    },
  },
  {
    id: 'phone-language-model',
    name: 'A language model that lives on the phone',
    what: 'Some phones have an AI model built in. Your app can ask it to sum up, sort or rewrite text. No server, no bill.',
    use: 'A hiking diary turns your long, messy notes into three neat lines, on a mountain without signal.',
    android: { since: 'Android 8', effort: 'library', note: 'Only on phones with Gemini Nano, like Pixel 9 and Galaxy S25 or newer.' },
    ios: { since: 'iOS 26', effort: 'library', note: 'Only iPhone 15 Pro and newer models with Apple Intelligence turned on.' },
    how: '`@react-native-ai/apple` uses Apple’s **Foundation Models**. `@react-native-ai/android` uses Gemini Nano through **ML Kit GenAI**. Both ask first: is the model there?',
    trap: 'Most phones don’t have it, so the app needs a plan B. It is small and can make things up. On Android there is a limit per app, and calls from the background can be blocked.',
    makers: 'Google keeps a list of phones, with models from Samsung, Xiaomi, OnePlus, Oppo, Honor and others. Not every phone has the same Nano version, so answers differ.',
    docs: [
      { title: 'ML Kit GenAI: overview and phones', url: 'https://developers.google.com/ml-kit/genai' },
      { title: 'Apple docs: Foundation Models', url: 'https://developer.apple.com/documentation/foundationmodels' },
      { title: 'Apple Support: phones with Apple Intelligence', url: 'https://support.apple.com/en-us/121115' },
      { title: 'React Native AI', url: 'https://github.com/callstackincubator/ai' },
    ],
    refs: [
      { title: 'Apple: what the first apps built with it', url: 'https://www.apple.com/newsroom/2025/09/apples-foundation-models-framework-unlocks-new-intelligent-app-experiences/' },
    ],
    seenIn: ['SmartGym', 'Stoic', 'VLLO', 'CellWalk'],
    lesson: 'possible/on-device-ai',
    words: 'LLM Apple Intelligence Foundation Models Gemini Nano AICore ML Kit GenAI Prompt API summarize rewrite chat offline AI',
    apps: ['work', 'chat', 'news'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A phone without internet turns a long messy note into three short lines.',
      draw: (beat) => {
        const short = beat === 3;
        return (
          <>
            <Icon of={CloudOff} x={22} y={42} size={42} color={C.soft} />
            <Words x={43} y={100} size={9.5} bold middle>
              No server
            </Words>
            <Phone os="android" cx={182}>
              <Move show={!short} scale={beat === 2 ? 0.94 : 1} origin={[60, 55]}>
                <Lines x={11} y={24} w={[92, 98, 84, 96, 72, 94, 88, 40]} gap={7.6} color={beat === 2 ? C.violet : C.line} />
              </Move>
              <Move show={short} y={short ? 0 : 10}>
                {['Rain all night', 'Saw two deer', 'Buy more gas'].map((line, i) => (
                  <g key={line}>
                    <circle cx={15} cy={33 + i * 18} r={2.6} fill={C.violet} />
                    <Words x={23} y={37 + i * 18} size={11.5} bold>
                      {line}
                    </Words>
                  </g>
                ))}
              </Move>
              <Button x={19} y={88} w={82} h={17} fill={C.violet} />
              <Icon of={Sparkles} x={28} y={91} size={11} color={C.on} />
              <Words x={43} y={99.8} size={8.5} bold color={C.on}>
                Make short
              </Words>
              <Tap x={60} y={97} on={beat === 1} />
            </Phone>
            <Move show={beat >= 2} scale={beat === 2 ? 1.12 : 1} origin={[43, 128]}>
              <Icon of={Cpu} x={28} y={113} size={30} color={C.violet} />
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'own-model',
    name: 'Your own small AI model in the app',
    what: 'You put a small model inside your app. It does one job well: name a leaf, spot a crack, sort a photo.',
    use: 'A tomato grower takes a photo of a sick leaf in the greenhouse, and the app names the illness.',
    android: { since: 'Any version', effort: 'library', note: 'ExecuTorch needs Android 8.' },
    ios: { since: 'Any version', effort: 'library', note: 'ExecuTorch needs iOS 17.' },
    how: '`react-native-fast-tflite` runs models in Google’s **LiteRT** format (`.tflite`). `react-native-executorch` has many ready models. iOS also has **Core ML**, and **Core AI** from iOS 27.',
    trap: 'The model makes the app bigger, or it has to download first. Big ones make old phones hot and slow. It only knows what it learned from its examples, so show how sure it is.',
    unsure: 'Version 1.0.0 of `react-native-executorch` does not fit React Native 0.89 yet: it asks for an older `react-native-worklets`. Its readme on GitHub already lists 0.89, so a newer version should fix this.',
    docs: [
      { title: 'Google AI Edge: LiteRT', url: 'https://developers.google.com/edge/litert' },
      { title: 'Apple docs: Core ML', url: 'https://developer.apple.com/documentation/coreml' },
      { title: 'React Native ExecuTorch', url: 'https://github.com/software-mansion/react-native-executorch' },
      { title: 'react-native-fast-tflite', url: 'https://github.com/margelo/react-native-fast-tflite' },
    ],
    lesson: 'possible/on-device-ai',
    words: 'machine learning TensorFlow Lite LiteRT ExecuTorch Core ML Core AI tflite pte PyTorch image classification custom model offline',
    apps: ['tools', 'social'],
    variants: [
      { name: 'LiteRT (.tflite)', about: 'Google’s format, and it runs on both. Many ready models for photos and sound. Use `react-native-fast-tflite`.' },
      { name: 'ExecuTorch (.pte)', about: 'Made from PyTorch models. `react-native-executorch` has ready hooks for common jobs.' },
      { name: 'Core ML', about: 'Apple’s own format, made for the chips in iPhones. You often need some Swift for it.', only: 'ios' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A small model slides into an app. The app looks at a photo of a leaf with spots and names the illness.',
      draw: (beat) => (
        <>
          <Phone os="ios" cx={98}>
            <Block x={8} y={19} w={104} h={50} r={7} fill={C.sky} />
            <Move rotate={-8} origin={[60, 44]}>
              <Leaf x={39} y={22} width={42} height={42} color={C.green} strokeWidth={2.4} fill={C.green} />
              <path d="M44 60 C52 52 60 48 69 42" stroke={C.on} strokeWidth={1.6} fill="none" strokeLinecap="round" />
              {[[57, 40], [66, 50], [70, 36], [54, 53]].map(([x, y]) => (
                <circle key={x} cx={x} cy={y} r={3} fill={C.amber} />
              ))}
            </Move>
            <Move show={beat === 2} x={beat === 2 ? 98 : 0} ms={900}>
              <Block x={9} y={20} w={3} h={48} r={1.5} fill={C.on} />
            </Move>
            {([['Rust', 0.9, C.rose], ['Healthy', 0.12, C.green]] as const).map(([name, value, fill], i) => (
              <Move key={name} show={beat >= 1}>
                <Words x={10} y={84 + i * 16} size={9} bold={i === 0}>
                  {name}
                </Words>
                <Bar x={48} y={78 + i * 16} w={62} h={7} value={beat === 3 ? value : 0} fill={fill} />
              </Move>
            ))}
          </Phone>
          <Move x={beat === 0 ? 0 : -112} y={beat === 0 ? 0 : 40} scale={beat === 0 ? 1 : 0.35} show={beat === 0} origin={[236, 74]} ms={700}>
            <Block x={213} y={52} w={46} h={46} r={11} fill={C.violet} />
            <Icon of={Box} x={223} y={62} size={26} color={C.on} />
          </Move>
          <Move show={beat >= 1}>
            <Icon of={Cpu} x={218} y={57} size={36} color={C.violet} />
          </Move>
          <Words x={236} y={118} size={9.5} bold middle>
            {beat === 0 ? 'Your model' : 'Runs inside'}
          </Words>
        </>
      ),
    },
  },
  {
    id: 'image-playground',
    name: 'The iPhone draws a picture from words',
    what: 'You open Apple’s drawing sheet with a few words filled in. The person plays with it, and you get the picture back.',
    use: 'A bedtime story app: your child says “a fox in a balloon”, and that becomes the cover of the story.',
    android: false,
    ios: { since: 'iOS 18.1', effort: 'native', note: 'Only iPhones with Apple Intelligence turned on.' },
    gap: 'Android has no such sheet. A model you add yourself can draw on both: `react-native-executorch` has `useTextToImage`.',
    how: 'A little Swift: open `ImagePlaygroundViewController` and send the finished picture back to JS. Check `isAvailable` first, and hide the button when it is false.',
    trap: 'Drawing without the sheet (`ImageCreator`) is marked as outdated since iOS 27: use the sheet. With iOS 27 it uses Apple’s servers, and there is a limit per day. Many iPhones can’t do it at all.',
    unsure: 'We found no maintained React Native library for it. The ones on npm are from 2024, or are a first test version.',
    docs: [
      { title: 'Apple docs: Image Playground', url: 'https://developer.apple.com/documentation/imageplayground' },
      { title: 'Apple docs: the sheet', url: 'https://developer.apple.com/documentation/imageplayground/imageplaygroundviewcontroller' },
      { title: 'Apple Support: Apple Intelligence', url: 'https://support.apple.com/en-us/121115' },
    ],
    words: 'Image Playground image generation text to image ImageCreator Genmoji Apple Intelligence AI picture',
    hidden: true,
    apps: ['chat', 'work'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'The words “a fox in a balloon” go into a sheet, and a drawing of a fox in a hot air balloon appears.',
      draw: (beat) => (
        <Phone os="ios" view="bottom">
          <g>
            <Block x={4} y={143} w={112} h={120} r={13} fill={C.fill} />
            <Move show={beat < 2} scale={beat === 1 ? 1 : 0.7} rotate={beat === 1 ? 50 : 0} origin={[60, 181]}>
              <circle cx={50} cy={176} r={17} fill={C.violet} opacity={0.75} />
              <circle cx={71} cy={177} r={16} fill={C.rose} opacity={0.75} />
              <circle cx={60} cy={191} r={16} fill={C.amber} opacity={0.75} />
            </Move>
            <Move show={beat >= 2} scale={beat >= 2 ? 1 : 0.6} origin={[60, 181]}>
              <Block x={24} y={148} w={72} h={66} r={9} fill={C.sky} />
              <circle cx={84} cy={159} r={5} fill={C.amber} />
              <path d="M45 166 A15 15 0 1 1 75 166 Q73 176 66 182 H54 Q47 176 45 166 Z" fill={C.rose} />
              <path d="M54 182 Q50 165 60 151 Q70 165 66 182 Z" fill={C.on} opacity={0.55} />
              <path d="M54 182 L49 203 M66 182 L71 203" stroke={C.night} strokeWidth={1.2} />
              <path d="M51 204 L50 187 L56 192 H64 L70 187 L69 204 Z" fill={C.amber} />
              <circle cx={56} cy={197} r={1.4} fill={C.night} />
              <circle cx={64} cy={197} r={1.4} fill={C.night} />
              <Block x={47} y={201} w={26} h={10} r={2.5} fill={C.night} />
            </Move>
            <Block x={11} y={222} w={98} h={18} r={9} fill={C.paper} line={C.line} />
            <Words x={19} y={234.3} size={9.5} bold>
              {beat === 3 ? '' : 'A fox in a balloon'}
            </Words>
            <Move show={beat === 3}>
              <Block x={11} y={222} w={98} h={18} r={9} fill={C.blue} />
              <Words x={60} y={234.3} size={9.5} bold middle color={C.on}>
                Use this picture
              </Words>
            </Move>
          </g>
          <Tap x={beat === 3 ? 60 : 102} y={232} on={beat === 3 || beat === 0} />
        </Phone>
      ),
    },
  },
  {
    id: 'watch-together',
    name: 'Watch or listen together on a call',
    what: 'Friends on a FaceTime call play the same film or song at the same second. When one of them pauses, it stops for all.',
    use: 'A piano school: the teacher and the child hear the same piece in two houses, and stop it at the same note.',
    android: false,
    gap: 'Android has nothing like it built in. The old guide for Google’s Meet kit now leads to another product. The closest: your own server tells each phone when to play.',
    ios: { since: 'Any version', effort: 'native', note: 'Called **SharePlay**. Starting the call from your app needs iOS 15.4.' },
    how: 'In Swift: describe what you do together with `GroupActivity`, then connect the session to your `AVPlayer` through its `playbackCoordinator`. The film itself is not sent. Each phone plays its own copy, and iOS keeps the time and the pauses the same.',
    trap: 'Everyone needs your app on their own phone. For a paid film, everyone must have paid too. Show clearly that others are watching along, or someone skips ahead and moves the film for all.',
    unsure: 'There is one new library, `expo-group-activities`. Its first real version came out on December 22, 2026. We did not test it, and it is too young to count on.',
    docs: [
      { title: 'Apple docs: Group Activities', url: 'https://developer.apple.com/documentation/groupactivities' },
      { title: 'Apple docs: keep players at the same time', url: 'https://developer.apple.com/documentation/avfoundation/avplaybackcoordinator' },
      { title: 'Apple docs: start it from your app', url: 'https://developer.apple.com/documentation/groupactivities/groupactivitysharingcontroller-ybcy' },
      { title: 'Apple design guide: SharePlay', url: 'https://developer.apple.com/design/human-interface-guidelines/shareplay' },
    ],
    refs: [
      { title: 'Apple news: the first apps with SharePlay', url: 'https://www.apple.com/newsroom/2021/11/shareplay-powers-new-ways-to-stay-connected-and-share-experiences-in-facetime/' },
      { title: 'Beebom: a list of apps with SharePlay', url: 'https://beebom.com/what-iphone-apps-support-facetime-shareplay-list/' },
    ],
    seenIn: ['Apple Music', 'Disney+', 'Spotify'],
    words: 'SharePlay GroupActivities GroupSession GroupSessionMessenger AVPlaybackCoordinator FaceTime watch party co-watching listen along sync',
    hidden: true,
    apps: ['media', 'fitness', 'games'],
    variants: [
      { name: 'Watch together', about: 'A film or a sports game. The time and the pauses stay the same for everyone.' },
      { name: 'Listen together', about: 'Music or a podcast on every phone at once, while people talk on the call.' },
      { name: 'Do something together', about: 'A game or a drawing board. Your app sends small messages between the phones with `GroupSessionMessenger`.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'Two friends are on a call, each on their own phone. One taps play and the film starts on both phones at the same time. The other taps pause and both films stop.',
      draw: (beat) => {
        const playing = beat === 1 || beat === 2;
        const at = [0, 0.15, 0.6, 0.6][beat];
        const time = ['0:00', '0:04', '0:16', '0:16'][beat];
        return (
          <>
            {[
              { cx: 84, friend: C.rose, name: 'Ana' },
              { cx: 196, friend: C.amber, name: 'Ben' },
            ].map(({ cx, friend, name }) => (
              <Phone key={name} os="ios" view="whole" cx={cx} bare>
                <Block x={8} y={12} w={104} h={50} r={14} fill={C.night} />
                <Face x={34} y={37} r={16} fill={friend} />
                <Words x={58} y={42} size={15} bold color={C.onNight}>
                  {name}
                </Words>
                <Photo x={8} y={74} w={104} h={96} r={10} sky={C.violet} land={C.blue} />
                <Move x={62 * at} ms={700}>
                  <Icon of={Dog} x={18} y={130} size={32} color={C.on} />
                </Move>
                <Bar x={8} y={184} w={104} h={7} value={at} fill={C.rose} />
                <Words x={8} y={212} size={14} bold>
                  {time}
                </Words>
                <circle cx={94} cy={216} r={16} fill={playing ? C.green : C.fill} style={{ transition: 'fill .3s' }} />
                <Icon of={playing ? Pause : Play} x={85} y={207} size={18} color={playing ? C.on : C.ink} />
              </Phone>
            ))}
            <Tap x={106} y={148} on={beat === 0} />
            <Tap x={218} y={148} on={beat === 2} />
          </>
        );
      },
    },
  },
  {
    id: 'moving-lyrics',
    name: 'Song words that move with the music',
    what: 'The line you hear now is big and bright, and the page moves along by itself. Tap another line and the song jumps there.',
    use: 'A choir app: tap the line you always get wrong, and the song goes back to it. Again and again, until it fits.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: '`expo-audio` needs iOS 16.4.' },
    how: 'Keep a start time for each line, like in an `.lrc` file. `expo-audio` gives you `currentTime`. Set `updateInterval` to 100, because the normal 500 comes late. `scrollToIndex` with `viewPosition: 0.5` keeps the line in the middle. A tap calls `seekTo`.',
    trap: 'The words of a song belong to someone, so you need the right to show them. Companies like Musixmatch sell it. When a person scrolls by hand, stop moving the page for a few seconds, or you pull it away from them.',
    docs: [
      { title: 'expo-audio', url: 'https://docs.expo.dev/versions/latest/sdk/audio/' },
      { title: 'React Native docs: scrollToIndex', url: 'https://reactnative.dev/docs/flatlist#scrolltoindex' },
    ],
    refs: [
      { title: 'Spotify news: song words that scroll with the music', url: 'https://newsroom.spotify.com/2021-11-18/you-can-now-find-the-lyrics-to-your-favorite-songs-in-spotify-heres-how/' },
      { title: 'Apple help: song words line by line, with a translation', url: 'https://support.apple.com/en-us/105076' },
      { title: 'Blake Crosley: a close look at the design of Apple Music', url: 'https://blakecrosley.com/guides/design/apple-music' },
    ],
    seenIn: ['Apple Music', 'Spotify'],
    words: 'lyrics synced lyrics time-synced live lyrics karaoke LRC sing along subtitles transcript Musixmatch follow along highlight',
    apps: ['media', 'learning'],
    variants: [
      { name: 'Line by line', about: 'One whole line lights up at a time. You need one start time per line. Good for most songs.' },
      { name: 'Word by word', about: 'Each word lights up as it is sung. Best for singing along, but someone must time every single word.' },
      { name: 'With a translation below', about: 'A small second line in the reader’s own language. Good for songs from far away, and for learning a language.' },
    ],
    picture: {
      beats: 5,
      still: 2,
      alt: 'Lines of a song on a phone. The bright line moves down as the time goes on. A finger taps an earlier line and the song jumps back to it.',
      draw: (beat) => {
        const at = [0, 1, 2, 2, 1][beat];
        const time = ['0:12', '0:17', '0:22', '0:23', '0:17'][beat];
        return (
          <>
            <Phone os="ios" cx={104} bare>
              <Block x={0} y={0} w={120} h={250} r={0} fill={C.violet} />
              <Move y={-at * 24} ms={650}>
                {['The moon is up', 'The boats come in', 'We sing along', 'Until the sun', 'Is back again'].map((line, i) => (
                  <Move key={line} scale={i === at ? 1.2 : 1} origin={[10, 53 + i * 24]}>
                    <g style={{ opacity: i === at ? 1 : i < at - 1 ? 0 : 0.5, transition: 'opacity .4s' }}>
                      <Words x={10} y={56 + i * 24} size={9.5} bold color={C.on}>
                        {line}
                      </Words>
                    </g>
                  </Move>
                ))}
              </Move>
              <Tap x={103} y={30} on={beat === 3} />
            </Phone>
            <Icon of={Music} x={222} y={52} size={26} color={C.violet} />
            <Words x={235} y={106} size={16} bold middle>
              {time}
            </Words>
            <Bar x={210} y={118} w={50} h={5} value={[0.3, 0.45, 0.6, 0.63, 0.45][beat]} fill={C.violet} />
          </>
        );
      },
    },
  },
  {
    id: 'streaming-answer',
    name: 'An answer that appears word by word',
    what: 'You ask an AI something, and the answer grows on the screen while it is still being made. You read along and don’t wait.',
    use: 'A museum app: ask why the knight has no nose, and the story is there to read before you reach the next room.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: 'Get the text in pieces with `fetch` from `expo/fetch`. The one inside React Native waits for the end. Draw it with `react-native-enriched-markdown`: `streaming` fades new words in and hides half-finished bold marks.',
    trap: 'Always show a stop button. If people scroll up to read, don’t pull them back down. Turn `streaming` off at the end, or the last part can stay hidden. Keep the text you have when the internet drops.',
    docs: [
      { title: 'Enriched Markdown: text that streams in', url: 'https://docs.swmansion.com/enriched-markdown/rich-text-formatting/markdown-streaming/' },
      { title: 'Expo docs: fetch that reads in pieces', url: 'https://docs.expo.dev/versions/latest/sdk/expo/' },
      { title: 'Apple design guide: generative AI', url: 'https://developer.apple.com/design/human-interface-guidelines/generative-ai' },
    ],
    refs: [
      { title: 'Margelo: a chat app like ChatGPT in React Native', url: 'https://margelo.com/blog/building-native-llm-chat-app-with-rag' },
      { title: 'Frontkit: what a streaming screen is, and why', url: 'https://thefrontkit.com/blogs/what-is-streaming-ui-in-ai-applications' },
      { title: 'MultitaskAI: what makes a good chat screen', url: 'https://multitaskai.com/blog/chat-ui-design/' },
    ],
    seenIn: ['ChatGPT', 'Claude', 'Gemini'],
    words: 'streaming LLM AI chat tokens typing effect markdown server-sent events SSE ReadableStream expo/fetch react-native-streamdown stop generating chatbot',
    apps: ['chat', 'learning', 'work', 'tools'],
    variants: [
      { name: 'New words fade in', about: 'Each word gets clear in a short moment. Calm to read. `react-native-enriched-markdown` does this by itself.' },
      { name: 'Words come at an even speed', about: 'The internet brings text in bumps. `smooth` spreads it out, and is late by one second at most.' },
      { name: 'All at once, when it is done', about: 'For long jobs, like a report: show what it is doing now, and send a notification at the end.' },
    ],
    picture: {
      beats: 5,
      still: 2,
      alt: 'A question about a knight without a nose goes out. The answer grows on the screen, a few words at a time, with a stop button under it, until it is complete.',
      draw: (beat) => {
        const rows = [['Long ago', 'he fell off'], ['the wall.', 'His nose'], ['broke first.']];
        const count = [0, 1, 3, 4, 5][beat];
        const busy = beat < 4;
        return (
          <>
            <Phone os="android" cx={106}>
              <Block x={18} y={19} w={94} h={18} r={8} fill={C.blue} />
              <Words x={65} y={31.2} size={9} bold middle color={C.on}>
                Where’s his nose?
              </Words>
              <Move show={beat === 0}>
                {[0, 1, 2].map((i) => (
                  <circle key={i} cx={14 + i * 9} cy={50} r={2.8} fill={C.soft} />
                ))}
              </Move>
              {rows.map((row, r) =>
                row.map((text, i) => {
                  const n = r * 2 + i;
                  return (
                    <Move key={n} show={n < count} y={n < count ? 0 : 4}>
                      <Words x={i ? [59, 55][r] : 10} y={53 + r * 14} size={10.5} bold={n === count - 1 && busy} color={n === count - 1 && busy ? C.violet : C.ink}>
                        {text}
                      </Words>
                    </Move>
                  );
                }),
              )}
              <Block x={8} y={88} w={104} h={18} r={9} />
              <Lines x={17} y={95} w={[44]} h={4} />
              <circle cx={102} cy={97} r={7} fill={C.ink} />
              <Move show={busy}>
                <rect x={99.2} y={94.2} width={5.6} height={5.6} rx={1} fill={C.paper} />
              </Move>
              <Move show={!busy}>
                <Icon of={Mic} x={97.5} y={92.5} size={9} color={C.paper} weight={2.6} />
              </Move>
            </Phone>
            <Icon of={Sparkles} x={224} y={52} size={34} color={busy ? C.violet : C.soft} />
            <Words x={241} y={108} size={12} bold middle>
              {['Asked', 'Reading', 'Reading', 'Reading', 'Done'][beat]}
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'hold-to-speed-up',
    name: 'Hold a video to play it faster',
    what: 'Press on the video and keep your finger there: it runs twice as fast. Let go, and it plays at normal speed again.',
    use: 'A pottery course: hold while the clay spins for a long time, and let go when the hands start to shape the cup.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: 'With `expo-video`, `onLongPress` of a `Pressable` sets `player.playbackRate` to 2, and `onPressOut` sets it back to 1. Voices don’t get squeaky, because `preservesPitch` is on by default. `react-native-video` has `rate`.',
    trap: 'Nobody finds it alone, so show a small “2×” while the finger is down. It must not fight with the swipe to the next video. Holding is hard for some people: also put the speed in a menu.',
    docs: [
      { title: 'Expo docs: video', url: 'https://docs.expo.dev/versions/latest/sdk/video/' },
      { title: 'React Native docs: Pressable', url: 'https://reactnative.dev/docs/pressable' },
      { title: 'react-native-video', url: 'https://github.com/TheWidlarzGroup/react-native-video' },
    ],
    refs: [
      { title: 'Tom’s Guide: hold a YouTube video for double speed', url: 'https://www.tomsguide.com/computing/mobile-apps/ive-been-watching-youtube-wrong-this-hidden-mobile-feature-is-a-game-changer' },
      { title: 'MacRumors: hold the edge of a Reel, like on TikTok', url: 'https://www.macrumors.com/2025/03/28/instagram-new-fast-forward-feature/' },
      { title: 'Accessible Android: the same with a screen reader', url: 'https://accessibleandroid.com/quick-tip-playing-a-video-temporarily-at-double-speed-in-the-youtube-android-app/' },
    ],
    seenIn: ['YouTube', 'Instagram', 'TikTok'],
    words: 'long press 2x speed double speed fast forward playbackRate playback speed video player reels shorts preservesPitch',
    apps: ['media', 'social', 'learning'],
    variants: [
      { name: 'Hold anywhere on the video', about: 'Easy to hit, also with the phone on its side. YouTube does it. Pick it when a hold does nothing else.' },
      { name: 'Hold only the left or right edge', about: 'The middle stays free for another hold, like a menu. Instagram does it in Reels.' },
      { name: 'A speed that stays', about: 'A menu from half speed to double speed. Pick it for long talks and lessons, next to the hold.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A video of a running rabbit on a phone that lies on its side. A finger holds the video, a badge with 2× shows, and the rabbit and the bar below run much faster. The finger lets go and it is normal again.',
      draw: (beat) => {
        const fast = beat === 1 || beat === 2;
        const at = [0.08, 0.24, 0.72, 0.8][beat];
        return (
          <Frame x={26} y={23} w={228} h={134} r={14} edge={6} fill={C.sky}>
            <circle cx={190} cy={30} r={12} fill={C.amber} />
            <path d="M0 98 Q60 76 120 94 T228 86 V134 H0 Z" fill={C.green} />
            <Move x={at * 176} ms={beat === 2 ? 900 : 600}>
              <Move show={fast}>
                <path d="M-4 66 H8 M-10 76 H6 M-4 86 H8" stroke={C.on} strokeWidth={3} strokeLinecap="round" />
              </Move>
              <Icon of={Rabbit} x={12} y={54} size={42} color={C.ink} weight={2} />
            </Move>
            <Move show={fast} scale={fast ? 1 : 0.6} origin={[114, 22]}>
              <Block x={84} y={9} w={60} h={25} r={12.5} fill={C.ink} />
              <Words x={106} y={26.5} size={14} bold middle color={C.paper}>
                2×
              </Words>
              <Icon of={FastForward} x={120} y={14.5} size={14} color={C.paper} />
            </Move>
            <Bar x={14} y={118} w={200} h={6} value={at + 0.08} fill={C.rose} track={C.on} />
            <Tap x={196} y={70} on={fast} hold />
          </Frame>
        );
      },
    },
  },
  {
    id: 'talk-over-music',
    name: 'A voice that makes the music quieter',
    what: 'Music from another app plays. Your app says one sentence, the music goes down for that moment, and then it is loud again.',
    use: 'A bread app: your own songs play while your hands are in the dough, and a voice says “fold it now” over them.',
    android: { since: 'Any version', effort: 'library', note: 'From Android 8 the phone turns the music down by itself.' },
    ios: { since: 'Any version', effort: 'library' },
    how: 'Play the voice with `expo-audio`, after `setAudioModeAsync` with `interruptionMode: "duckOthers"`. Developers call this **ducking**. To talk with the phone locked, you also need sound in the background.',
    trap: 'Let go right after the voice, or the music stays quiet. Apple says: only for a few seconds. Android doesn’t turn podcasts down, because people would miss words. If you target Android 15, it works only on screen or with a visible service.',
    unsure: 'The Expo docs don’t say how the ready-made voice in `expo-speech` treats the music on Android. So try it on a real phone, or play your own sound files.',
    docs: [
      { title: 'Expo docs: audio, interruptionMode', url: 'https://docs.expo.dev/versions/latest/sdk/audio/' },
      { title: 'Android docs: audio focus and ducking', url: 'https://developer.android.com/media/optimize/audio-focus' },
      { title: 'Apple docs: duckOthers', url: 'https://developer.apple.com/documentation/avfaudio/avaudiosession/categoryoptions-swift.struct/duckothers' },
    ],
    refs: [
      { title: 'Runkeeper help: what Audio Ducking does', url: 'https://help.runkeeper.com/en/hc/the-audio-stat-guide' },
      { title: 'Just5K: why your music gets quieter when the coach talks', url: 'https://just5k.com/blog/couch-to-5k-app-with-music' },
      { title: 'Spotify community: Google Maps and Waze do it on purpose', url: 'https://community.spotify.com/t5/Android/Volume-goes-down-when-using-GoogleMaps-or-Waze/td-p/4742866' },
    ],
    seenIn: ['Runkeeper', 'Google Maps', 'Waze'],
    words: 'audio ducking duck duckOthers AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK audio focus AVAudioSession voice prompt coach navigation spoken cue mixWithOthers',
    hidden: true,
    apps: ['fitness', 'rides', 'food'],
    variants: [
      { name: 'Music goes down, then up', about: 'Best for one short sentence: a turn, a lap time, the next step. `duckOthers`.' },
      { name: 'The other app stops', about: 'For longer talk, like a lesson. The music may start again when you are done. `doNotMix`.' },
      { name: 'Both play at full sound', about: 'For tiny sounds, like a click in a game. Nobody’s music changes. `mixWithOthers`.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'High bars show loud music. A bread app says: fold it now, wait 10 minutes. While it talks, the bars of the music get very low. Then the voice is done and the bars are high again.',
      draw: (beat) => {
        const talks = beat === 1 || beat === 2;
        const bars = [34, 58, 44, 72, 50, 64, 38];
        return (
          <>
            <Phone os="android" cx={98}>
              <Icon of={Wheat} x={44} y={24} size={32} color={C.amber} />
              <Move show={!talks}>
                <Words x={60} y={84} size={15} bold middle>
                  {beat === 3 ? '10:00' : '0:01'}
                </Words>
              </Move>
              <Move show={talks} scale={talks ? 1 : 0.7} origin={[60, 78]}>
                <Block x={12} y={64} w={96} h={28} r={12} fill={C.blue} />
                <Icon of={Volume2} x={18} y={71} size={14} color={C.on} />
                <Words x={69} y={82} size={11} bold middle color={C.on}>
                  {beat === 2 ? 'Wait 10 min' : 'Fold it now'}
                </Words>
              </Move>
            </Phone>
            {bars.map((h, i) => {
              const tall = talks ? 8 : beat === 3 ? bars[(i + 2) % bars.length] : h;
              return <Block key={i} x={205 + i * 10} y={96 - tall} w={6} h={tall} r={3} fill={C.violet} />;
            })}
            <Icon of={Music} x={206} y={112} size={18} color={C.violet} />
            <Words x={230} y={125.5} size={11} bold>
              {talks ? 'Quiet' : 'Loud'}
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'sleep-timer',
    name: 'Sound that stops when you fall asleep',
    what: 'You pick 15 minutes, or “end of the chapter”. Then the sound gets softer and stops, and the app remembers the place.',
    use: 'A bedtime story app: the tale of the slow fish fades away after 15 minutes. Still awake? Shake the phone once and it goes on.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: 'With `expo-audio`: save the time when it must end, and compare it on each status update of the player. In the last seconds turn `player.volume` down in small steps, then `pause()`. `expo-sensors` feels the shake.',
    trap: 'A hard stop can wake people, so fade for some seconds. The sound must go on with the screen off: on Android, `expo-audio` stops after about 3 minutes if you don’t turn on its lock screen controls. Next time, start a bit before the place where it stopped.',
    docs: [
      { title: 'Expo docs: audio, also in the background', url: 'https://docs.expo.dev/versions/latest/sdk/audio/' },
      { title: 'Expo docs: feel a shake', url: 'https://docs.expo.dev/versions/latest/sdk/accelerometer/' },
    ],
    refs: [
      { title: 'Pocket Casts help: the timer, the fade and the shake', url: 'https://support.pocketcasts.com/knowledge-base/sleep-timer/' },
      { title: 'Narrator First: the timer in Audible', url: 'https://narratorfirst.com/guides/how-to-set-an-audible-sleep-timer' },
      { title: 'Digital Boom: the timer in Spotify', url: 'https://adigitalboom.com/guides/how-to-set-a-sleep-timer-on-spotify/' },
    ],
    seenIn: ['Pocket Casts', 'Audible', 'Spotify'],
    words: 'sleep timer fade out stop playback bedtime audiobook podcast end of episode end of chapter shake to extend volume night',
    apps: ['media', 'news', 'fitness'],
    variants: [
      { name: 'After some minutes', about: 'A short list: 5, 15, 30 or 60 minutes. The easiest one, and good for music and rain sounds.' },
      { name: 'At the end of the part', about: 'Stops when the chapter, song or episode is over, so nobody stops in the middle of a sentence.' },
      { name: 'Shake for more time', about: 'A shake while the sound fades starts the timer again. No bright screen in the dark. Let people turn it off.' },
      { name: 'Time left on the lock screen', about: 'A Live Activity counts down while the phone is locked. Pocket Casts does it on iPhone.', only: 'ios' },
    ],
    picture: {
      beats: 5,
      still: 2,
      alt: 'A story about a fish plays at night. A finger picks 15 minutes. The minutes run down, the bars of the sound get smaller and smaller, and at zero it is quiet and the moon is out.',
      draw: (beat) => {
        const loud = [1, 1, 0.6, 0.25, 0][beat];
        const left = ['', '15', '8', '1', '0'][beat];
        return (
          <>
            <Phone os="ios" wall="dark" cx={98}>
              <Icon of={Fish} x={14} y={24} size={22} color={C.sky} />
              <Words x={42} y={33} size={9} bold color={C.onNight}>
                The slow fish
              </Words>
              <Lines x={42} y={39} w={[44]} color={C.soft} />
              <Wave x={15} y={64} sizes={[8, 16, 26, 14, 22, 30, 18, 10, 24, 28, 14, 20, 8].map((h) => Math.max(2.5, h * loud))} color={C.sky} w={4} gap={7.2} />
              <Move show={beat < 4}>
                <Block x={18} y={84} w={84} h={17} r={8.5} fill={beat === 0 ? C.soft : C.violet} />
                <Icon of={Timer} x={26} y={87} size={11} color={C.on} />
                <Words x={42} y={95.7} size={8.5} bold color={C.on}>
                  15 minutes
                </Words>
              </Move>
              <Move show={beat === 4}>
                <Icon of={Pause} x={52} y={84} size={16} color={C.onNight} />
              </Move>
              <Tap x={96} y={97} on={beat === 0} />
            </Phone>
            <Move show={beat > 0 && beat < 4}>
              <Words x={234} y={88} size={34} bold middle color={C.violet}>
                {left}
              </Words>
              <Words x={234} y={106} size={10} middle color={C.soft}>
                {left === '1' ? 'minute left' : 'minutes left'}
              </Words>
            </Move>
            <Move show={beat === 4} scale={beat === 4 ? 1 : 0.6} origin={[234, 76]}>
              <Icon of={Moon} x={212} y={52} size={44} color={C.amber} />
              <Words x={234} y={116} size={11} bold middle>
                Good night
              </Words>
            </Move>
          </>
        );
      },
    },
  },
];
