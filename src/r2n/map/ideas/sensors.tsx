import { ArrowUp, Bird, Book, BookOpen, Cctv, Check, Clock, CookingPot, Fingerprint, Fish, Flashlight, Leaf, Lock, MapPin, Moon, Music, Rabbit, Satellite, ScanFace, Sprout, Squirrel, Watch as WatchIcon, Wifi, Palmtree } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { AppBar, Bar, Block, Button, C, Face, Icon, Lines, LockClock, Move, Note, Phone, Photo, Tag, Tap, Words } from '../pic';
import type { Idea } from '../types';

/* ---------- small drawings used below ---------- */

type Box = { x: number; y: number; w: number; h: number };
/** Four corner marks, like a camera that found something. */
function Corners({ x, y, w, h, color = C.on, s = 8, width = 2 }: Box & { color?: string; s?: number; width?: number }) {
  const d = `M${x} ${y + s}V${y}H${x + s} M${x + w - s} ${y}H${x + w}V${y + s} M${x + w} ${y + h - s}V${y + h}H${x + w - s} M${x + s} ${y + h}H${x}V${y + h - s}`;
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
}
/** Radio waves that open to the right, or to the left with `flip`. */
function Waves({ x, y, color = C.blue, flip }: { x: number; y: number; color?: string; flip?: boolean }) {
  const k = flip ? -1 : 1;
  return (
    <g fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round">
      {[7, 13, 19].map((r) => (
        <path key={r} d={`M${x + k * r * 0.6} ${y - r * 0.8} Q${x + k * r * 1.35} ${y} ${x + k * r * 0.6} ${y + r * 0.8}`} />
      ))}
    </g>
  );
}
function Plant({ x, y, s = 1, color = C.green, pot = C.rose }: { x: number; y: number; s?: number; color?: string; pot?: string }) {
  return (
    <g>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M0 0 V-34" stroke={color} strokeWidth={3} strokeLinecap="round" />
        <path d="M0 -10 Q-18 -12 -19 -27 Q-3 -26 0 -10 M0 -18 Q18 -20 19 -35 Q3 -34 0 -18 M0 -31 Q-9 -38 0 -50 Q9 -38 0 -31" fill={color} />
      </g>
      <path d={`M${x - 14} ${y} H${x + 14} L${x + 10} ${y + 18} H${x - 10} Z`} fill={pot} />
    </g>
  );
}
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
function Die({ n }: { n: number }) {
  return (
    <g>
      <rect x={-11} y={-11} width={22} height={22} rx={5} fill={C.onNight} />
      {PIPS[n].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x * 6} cy={y * 6} r={2.1} fill={C.night} />
      ))}
    </g>
  );
}
const QR = ['1010110', '0110010', '1100101', '0011011', '1010010', '0101101', '1100110'];
function Qr({ x, y, size }: { x: number; y: number; size: number }) {
  const u = size / 13;
  const eye = (ex: number, ey: number) => (
    <g key={`${ex}-${ey}`}>
      <rect x={x + ex * u + u / 2} y={y + ey * u + u / 2} width={u * 3.6} height={u * 3.6} fill="none" stroke={C.night} strokeWidth={u} />
      <rect x={x + (ex + 1.6) * u} y={y + (ey + 1.6) * u} width={u * 1.4} height={u * 1.4} fill={C.night} />
    </g>
  );
  return (
    <g>
      <rect x={x - u} y={y - u} width={size + u * 2} height={size + u * 2} rx={u} fill={C.onNight} />
      {[eye(0, 0), eye(8.4, 0), eye(0, 8.4)]}
      {QR.flatMap((row, r) => [...row].map((on, c) => (on === '1' ? <rect key={`${r}-${c}`} x={x + (6 + c) * u} y={y + (6 + r) * u} width={u} height={u} fill={C.night} /> : null)))}
    </g>
  );
}
/** A paper seed packet with a code on it. */
function Packet({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect width={60} height={92} rx={5} fill={C.amber} />
      <rect width={60} height={9} rx={4} fill={C.rose} />
      <Icon of={Sprout} x={19} y={14} size={22} color={C.on} />
      <Qr x={14} y={45} size={32} />
    </g>
  );
}
function Sheet({ children, y, show }: { children: ReactNode; y: number; show: boolean }) {
  return (
    <Move y={show ? 0 : 120}>
      <rect x={0} y={y} width={120} height={260 - y} rx={12} fill={C.paper} stroke={C.line} strokeWidth={0.8} />
      <rect x={50} y={y + 4} width={20} height={2.4} rx={1.2} fill={C.line} />
      {children}
    </Move>
  );
}
function Toggle({ x, y, on }: { x: number; y: number; on: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={18} height={11} rx={5.5} fill={on ? C.green : C.line} style={{ transition: 'fill .3s' }} />
      <Move x={on ? 7 : 0}>
        <circle cx={x + 5.5} cy={y + 5.5} r={4} fill={C.on} />
      </Move>
    </g>
  );
}
/** Streets on a map, with round corners when `r` is given. */
function Streets({ x, y, w, h, r = 0 }: Box & { r?: number }) {
  const clip = useId();
  return (
    <g clipPath={`url(#${clip})`}>
      <clipPath id={clip}>
        <rect x={x} y={y} width={w} height={h} rx={r} />
      </clipPath>
      <rect x={x} y={y} width={w} height={h} fill={C.fill} />
      <rect x={x + w * 0.62} y={y + h * 0.1} width={w * 0.3} height={h * 0.26} rx={4} fill={C.green} opacity={0.45} />
      <path
        d={`M${x} ${y + h * 0.42} L${x + w} ${y + h * 0.52} M${x} ${y + h * 0.82} L${x + w} ${y + h * 0.76} M${x + w * 0.24} ${y} L${x + w * 0.32} ${y + h} M${x + w * 0.74} ${y + h * 0.4} L${x + w * 0.68} ${y + h}`}
        stroke={C.paper}
        strokeWidth={6}
      />
    </g>
  );
}
/** The same living room, seen outside the phone and through its camera. */
function LivingRoom({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x={-60} y={0} width={400} height={138} fill={C.sky} opacity={0.55} />
      <rect x={-60} y={138} width={400} height={50} fill={C.amber} opacity={0.4} />
      <rect x={34} y={78} width={96} height={42} rx={10} fill={C.violet} />
      <rect x={24} y={98} width={116} height={36} rx={9} fill={C.violet} />
      <path d="M36 134 V142 M128 134 V142" stroke={C.night} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/* ---------- the entries ---------- */

export const ideas: Idea[] = [
  {
    id: 'own-camera',
    name: 'Your own camera screen',
    what: 'The camera picture sits inside your own screen. You choose the buttons and what lies on top of it.',
    use: 'A plant diary shows last week’s photo see-through on top, so every new photo lines up.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-vision-camera` gives you a `Camera` view. Your buttons and pictures on top are normal React Native views.',
    trap: 'The phone asks the person first. After a no, your app can’t keep asking: they must change it in Settings. So say why before you ask. For one quick photo, opening the phone’s own camera app is less work.',
    docs: [
      { title: 'VisionCamera docs', url: 'https://visioncamera.margelo.com/docs' },
      { title: 'Apple docs: asking for the camera', url: 'https://developer.apple.com/documentation/avfoundation/requesting-authorization-to-capture-and-save-media' },
      { title: 'Android docs: CameraX', url: 'https://developer.android.com/media/camera/camerax' },
    ],
    words: 'VisionCamera AVFoundation CameraX expo-camera viewfinder overlay photo video NSCameraUsageDescription',
    apps: ['social', 'chat'],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A plant in a camera screen moves until it fits a see-through plant from last week, then a photo is taken.',
      draw: (beat) => (
        <>
          <Phone os="ios" view="bottom" cx={184} bare>
            <rect x={0} y={100} width={120} height={112} fill={C.sky} />
            <rect x={0} y={196} width={120} height={18} fill={C.amber} opacity={0.7} />
            <Move x={beat === 0 ? -30 : 0}>
              <Plant x={60} y={186} s={0.95} />
            </Move>
            <Move show={beat < 3}>
              <g opacity={0.6}>
                <Plant x={60} y={186} s={0.6} color={C.onNight} pot={C.onNight} />
              </g>
            </Move>
            <Corners x={32} y={146} w={56} h={62} color={beat === 0 ? C.onNight : C.green} width={2.6} />
            <Move show={beat === 3} ms={150}>
              <rect x={0} y={100} width={120} height={112} fill={C.onNight} opacity={0.35} />
            </Move>
            <rect x={0} y={212} width={120} height={40} fill={C.night} />
            <circle cx={60} cy={231} r={12} fill="none" stroke={C.onNight} strokeWidth={2} />
            <circle cx={60} cy={231} r={8.5} fill={C.onNight} />
            <Move show={beat === 3} scale={beat === 3 ? 1 : 2} origin={[24, 231]}>
              <rect x={13} y={220} width={22} height={22} rx={4} fill={C.sky} stroke={C.onNight} strokeWidth={1.2} />
              <g transform="translate(24 234) scale(.34)">
                <Plant x={0} y={0} />
              </g>
            </Move>
            <Tap x={60} y={231} on={beat === 2} />
          </Phone>
          <Tag x={8} y={58} sub="see-through">
            Last week
          </Tag>
          <Move show={beat > 0} x={beat > 0 ? 0 : -8}>
            <Tag x={8} y={104} sub={beat === 3 ? 'photo saved' : 'it fits'} color={C.green}>
              Today
            </Tag>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'live-camera-frames',
    name: 'Understand what the camera sees, live',
    what: 'Your code gets every camera picture while it happens, and can look for things in it. No photo is taken.',
    use: 'A board game app adds up the dice on the table while they are still rolling.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-vision-camera` with `useFrameOutput`, plus `react-native-vision-camera-worklets`. Your function runs on the camera’s own thread. The finding itself is done by a model or a native plugin.',
    trap: 'At 30 pictures a second you get about 33 milliseconds for each. Slower work means skipped pictures. Look at fewer or smaller pictures, and let go of each one with `dispose()`, or the camera gets stuck.',
    docs: [
      { title: 'VisionCamera docs: the frame output', url: 'https://visioncamera.margelo.com/docs/frame-output' },
      { title: 'VisionCamera docs: slow work', url: 'https://visioncamera.margelo.com/docs/async-frame-processing' },
    ],
    lesson: 'possible/camera-frames',
    words: 'frame processor worklet useFrameOutput machine learning object detection pose face ML Kit Vision real time',
    apps: ['social', 'fitness', 'tools'],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A phone camera looks at three dice, puts a box around each one and shows the total, which changes when a die rolls.',
      draw: (beat) => {
        const third = beat === 2 ? 6 : beat === 3 ? 1 : 3;
        return (
          <>
            <Phone os="android" cx={96} bare>
              <rect width={120} height={120} fill={C.green} />
              <Move x={28} y={38} rotate={-12}>
                <Die n={5} />
              </Move>
              <Move x={46} y={81} rotate={20}>
                <Die n={2} />
              </Move>
              <Move x={beat < 2 ? 88 : beat === 2 ? 96 : 84} y={beat < 2 ? 34 : beat === 2 ? 56 : 44} rotate={beat < 2 ? 8 : beat === 2 ? 98 : 190}>
                <Die n={third} />
              </Move>
              <Move show={beat > 0}>
                <Corners x={11} y={21} w={34} h={34} color={C.amber} />
                <Corners x={28} y={63} w={36} h={36} color={C.amber} />
                <Move x={beat < 2 ? 0 : beat === 2 ? 8 : -4} y={beat < 2 ? 0 : beat === 2 ? 22 : 10}>
                  <Corners x={71} y={17} w={34} h={34} color={C.amber} />
                </Move>
              </Move>
              <Move show={beat > 0} y={beat > 0 ? 0 : 10}>
                <Button x={76} y={83} w={38} h={19} fill={C.night} color={C.onNight} size={12} label={`= ${7 + third}`} />
              </Move>
            </Phone>
            <Move show={beat > 0}>
              <circle cx={207} cy={76.5} r={4} fill={C.rose} />
              <Tag x={216} y={80}>
                Live
              </Tag>
              <Words x={203} y={95} size={8.5} color={C.soft}>
                no photo taken
              </Words>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'scan-codes',
    name: 'Scan QR codes and bar codes',
    what: 'Point the phone at a code and the app knows what it says. In your own screen, or in a ready one from the system.',
    use: 'A seed library: scan the paper packet and see in which month to plant it.',
    android: { since: 'Any version', effort: 'library', note: 'Google’s ready scanner needs **no camera permission**.' },
    ios: { since: 'Any version', effort: 'library', note: 'Apple’s ready scanner needs iOS 16 and an A12 chip or newer.' },
    how: 'Your own screen: `react-native-vision-camera-barcode-scanner` (iOS 15.5 and up). The ready one, for one quick scan: `react-native-data-scanner`. It opens Google’s scanner on Android and Apple’s on iOS.',
    trap: 'On iPhone you always need the camera permission. Google’s scanner comes with Google Play services and may download first. And a code can hold anything: check it before you open a link or pay.',
    docs: [
      { title: 'Google docs: code scanner', url: 'https://developers.google.com/ml-kit/vision/barcode-scanning/code-scanner' },
      { title: 'Apple docs: DataScannerViewController', url: 'https://developer.apple.com/documentation/visionkit/datascannerviewcontroller' },
      { title: 'VisionCamera docs: barcode scanner', url: 'https://visioncamera.margelo.com/docs/barcode-scanner' },
      { title: 'VisionCamera docs: your own or the ready one', url: 'https://visioncamera.margelo.com/docs/visioncamera-vs-data-scanner' },
    ],
    words: 'QR barcode EAN ML Kit GmsBarcodeScanning DataScannerViewController launchScanner',
    apps: ['money', 'shopping', 'travel'],
    variants: [
      { name: 'QR codes', about: 'Square codes with a link, a payment or Wi-Fi details. Quick to read, also from another screen.' },
      { name: 'Bar codes on products', about: 'The lines on a box, like EAN. They give a product number that you look up yourself.' },
      { name: 'Codes on tickets', about: 'Wider codes like PDF417 and Aztec, on plane tickets and ID cards. They hold more text than a bar code.' },
    ],
    picture: {
      beats: 3,
      still: 2,
      alt: 'A phone looks at the code on a seed packet and shows when to plant the seeds.',
      draw: (beat) => (
        <>
          <Packet x={10} y={44} />
          <Phone os="android" cx={184} bare>
            <rect width={120} height={120} fill={C.night} />
            <Move y={beat === 2 ? -10 : 0}>
              <Packet x={27} y={beat === 0 ? 10 : 8} s={1.08} />
              <Move x={beat === 0 ? -8 : 0} y={beat === 0 ? -26 : 0} scale={beat === 0 ? 1.5 : 1} origin={[59, 74]}>
                <Corners x={36} y={51} w={47} h={47} color={beat === 0 ? C.onNight : C.green} width={2.6} />
              </Move>
            </Move>
            <Move show={beat === 2} y={beat === 2 ? 0 : 30}>
              <rect x={6} y={66} width={108} height={36} rx={10} fill={C.paper} />
              <Icon of={Sprout} x={13} y={74} size={19} color={C.green} />
              <Words x={39} y={82} size={9} bold>
                Sunflower
              </Words>
              <Words x={39} y={93} size={8} color={C.soft}>
                Plant in April
              </Words>
            </Move>
          </Phone>
        </>
      ),
    },
  },
  {
    id: 'scan-documents',
    name: 'Scan paper into clean pages',
    what: 'A ready scanner finds the edges of a paper and makes it straight. On Android it can also take away shadows and stains.',
    use: 'A choir app: lay the old sheet music on the table, and everybody gets it as clean pages.',
    android: { since: 'Any version', effort: 'library', note: 'Needs Google Play services and 1.7 GB of memory. No camera permission.' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-document-scanner-plugin` opens Google’s scanner on Android and Apple’s on iOS. You get back one picture for each page.',
    trap: 'You can’t change how the scanner looks. On Android the first use may wait for a download. iOS needs a camera reason in `Info.plist`. And you get pictures, not text: reading the words is another step.',
    docs: [
      { title: 'Google docs: document scanner', url: 'https://developers.google.com/ml-kit/vision/doc-scanner' },
      { title: 'Google docs: what it needs', url: 'https://developers.google.com/ml-kit/vision/doc-scanner/android' },
      { title: 'Apple docs: document camera', url: 'https://developer.apple.com/documentation/visionkit/vndocumentcameraviewcontroller' },
      { title: 'The library on GitHub', url: 'https://github.com/websitebeaver/react-native-document-scanner-plugin' },
    ],
    refs: [
      { title: 'Google Drive help: scan, crop and clean a page', url: 'https://support.google.com/drive/answer/3145835?hl=en&co=GENIE.Platform%3DAndroid' },
      { title: 'Apple help: scan a paper in Notes', url: 'https://support.apple.com/en-us/108963' },
      { title: 'Dropbox help: scan with the phone app', url: 'https://help.dropbox.com/create-upload/document-scanning' },
    ],
    seenIn: ['Google Drive', 'Apple Notes', 'Dropbox'],
    words: 'VNDocumentCameraViewController GmsDocumentScanner VisionKit ML Kit PDF receipt crop OCR',
    hidden: true,
    apps: ['work', 'money'],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A crooked sheet of music gets a blue outline, turns straight and clean, and becomes a file.',
      draw: (beat) => {
        const flat = beat >= 2;
        return (
          <>
            <Phone os="ios" cx={96} bare>
              <rect width={120} height={120} fill={flat ? C.night : C.amber} style={{ transition: 'fill .4s' }} />
              <Move rotate={flat ? 0 : -15} scale={flat ? 1.08 : 0.92} origin={[60, 54]}>
                <rect x={30} y={14} width={60} height={80} rx={1.5} fill={C.onNight} />
                <Move show={!flat}>
                  <path d="M30 60 L90 24 V94 H30 Z" fill={C.night} opacity={0.22} />
                </Move>
                <Lines x={42} y={20} w={[36]} color={C.night} />
                {[34, 54, 74].map((y) => (
                  <g key={y}>
                    <path d={[0, 3, 6, 9].map((d) => `M35 ${y + d}H85`).join(' ')} stroke={C.night} strokeWidth={0.7} />
                    <Icon of={Music} x={y === 54 ? 60 : 42} y={y - 3} size={13} color={C.night} />
                  </g>
                ))}
                <Move show={beat === 1}>
                  <rect x={30} y={14} width={60} height={80} fill={C.blue} fillOpacity={0.18} stroke={C.blue} strokeWidth={2.6} />
                  {[[30, 14], [90, 14], [30, 94], [90, 94]].map(([x, y]) => (
                    <circle key={`${x}-${y}`} cx={x} cy={y} r={4} fill={C.onNight} stroke={C.blue} strokeWidth={2} />
                  ))}
                </Move>
              </Move>
            </Phone>
            <Move show={beat === 3} x={beat === 3 ? 0 : -40}>
              {[8, 4, 0].map((d) => (
                <rect key={d} x={210 + d} y={56 - d} width={42} height={54} rx={4} fill={C.paper} stroke={C.soft} strokeWidth={1.2} />
              ))}
              <Lines x={217} y={66} w={[28, 22, 28]} />
              <Button x={215} y={90} w={32} h={13} fill={C.rose} label="PDF" size={8.5} />
              <Words x={233} y={126} size={9} color={C.soft} middle>
                3 pages
              </Words>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'photo-picker',
    name: 'Pick photos without a permission question',
    what: 'The system shows all photos in its own window. Your app only gets the ones the person taps.',
    use: 'A cake swap club: add two pictures of your cake. The app never sees the rest.',
    android: { since: 'Any version', effort: 'library', note: 'Built in from Android 11. Older phones get it through Google Play services, or a file list instead.' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`launchImageLibrary()` from `react-native-image-picker`. It opens the system’s own picker on both platforms.',
    trap: 'Agents like to ask for all photos first. Don’t: the picker needs no permission. On Google Play, only apps that really need every photo, like a gallery, may ask for them, and you must explain it in a form.',
    docs: [
      { title: 'Android docs: photo picker', url: 'https://developer.android.com/training/data-storage/shared/photo-picker' },
      { title: 'Apple docs: selecting photos', url: 'https://developer.apple.com/documentation/photokit/selecting-photos-and-videos-in-ios' },
      { title: 'Google Play: photo permission rules', url: 'https://support.google.com/googleplay/android-developer/answer/14115180' },
    ],
    words: 'PHPickerViewController PickVisualMedia READ_MEDIA_IMAGES gallery image library upload avatar',
    apps: ['social', 'chat', 'shopping'],
    variants: [
      { name: 'One photo', about: 'For a profile picture. Often followed by a step where people crop it.' },
      { name: 'Many at once', about: 'People tick several photos, up to a limit you set. For a post or an album.' },
      { name: 'Photos, videos or both', about: 'You say which kinds the picker shows, so people only see what your app can use.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A window with eight photos slides up, two are picked, and only those two land in the app.',
      draw: (beat) => {
        const looks = [
          [C.sky, C.green], [C.rose, C.amber], [C.violet, C.blue], [C.sky, C.violet],
          [C.amber, C.rose], [C.sky, C.blue], [C.green, C.night], [C.rose, C.violet],
        ];
        const picked = [1, 4];
        return (
          <>
            <Phone os="android" cx={184}>
              <AppBar title="Cake swap" />
              {[0, 1].map((i) => (
                <g key={i}>
                  <rect x={10 + i * 52} y={38} width={47} height={47} rx={7} fill={C.fill} stroke={C.line} strokeDasharray="3 3" />
                  <path d={`M${33.5 + i * 52} 56 v11 M${28 + i * 52} 61.5 h11`} stroke={C.soft} strokeWidth={2} strokeLinecap="round" />
                  <Move show={beat === 3} scale={beat === 3 ? 1 : 0.6} origin={[33 + i * 52, 61]}>
                    <Photo x={10 + i * 52} y={38} w={47} h={47} r={7} sky={looks[picked[i]][0]} land={looks[picked[i]][1]} />
                  </Move>
                </g>
              ))}
              <Tap x={33} y={61} on={beat === 0} />
              <Sheet y={31} show={beat === 1 || beat === 2}>
                <Words x={9} y={48} size={8} bold>
                  Your photos
                </Words>
                {looks.map(([sky, land], i) => {
                  const x = 8 + (i % 4) * 26.5;
                  const y = 53 + Math.floor(i / 4) * 26.5;
                  return (
                    <g key={i}>
                      <Photo x={x} y={y} w={24.5} h={24.5} r={3} sky={sky} land={land} />
                      {picked.includes(i) && (
                        <Move show={beat === 2}>
                          <rect x={x} y={y} width={24.5} height={24.5} rx={3} fill="none" stroke={C.blue} strokeWidth={2.4} />
                          <circle cx={x + 18.5} cy={y + 6} r={5} fill={C.blue} />
                          <Icon of={Check} x={x + 15.2} y={y + 2.7} size={6.6} color={C.on} weight={4} />
                        </Move>
                      )}
                    </g>
                  );
                })}
              </Sheet>
            </Phone>
            <Move show={beat === 1 || beat === 2}>
              <Tag x={8} y={84} sub="sees them all">
                The phone
              </Tag>
            </Move>
            <Move show={beat === 3}>
              <Tag x={8} y={84} sub="sees only two" color={C.green}>
                The app
              </Tag>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'pick-contact',
    name: 'Pick a contact without a permission',
    what: 'The phone shows the address book. The person picks someone, and your app gets only that one.',
    use: 'A car-sharing app lets you choose who gets the message “I am here”, and never sees your other contacts.',
    android: { since: 'Android 17', effort: 'native', note: 'Older versions have a simpler picker.' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`Contact.presentPicker()` from `expo-contacts`. The new Android picker is an intent called `ACTION_PICK_CONTACTS`: a few lines of Kotlin.',
    trap: '`expo-contacts` adds the permission to read **all** contacts to your Android app by itself. Google Play limits that permission to apps that really need it, so take it out if you only pick.',
    unsure: 'The docs of `expo-contacts` don’t say whether it opens the new Android 17 picker.',
    docs: [
      { title: 'Android docs: contact picker', url: 'https://developer.android.com/about/versions/17/features/contact-picker' },
      { title: 'Apple docs: CNContactPickerViewController', url: 'https://developer.apple.com/documentation/contactsui/cncontactpickerviewcontroller' },
      { title: 'Expo docs: Contacts', url: 'https://docs.expo.dev/versions/latest/sdk/contacts/' },
      { title: 'Google Play: contacts permission', url: 'https://support.google.com/googleplay/android-developer/answer/16558241' },
    ],
    words: 'CNContactPickerViewController ContactsPickerSessionContract READ_CONTACTS address book phone number friends',
    hidden: true,
    apps: ['money', 'chat'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A list of contacts slides up. A finger picks Noor. The app shows only Noor.',
      draw: (beat) => {
        const people: [string, string][] = [['Ali', C.blue], ['Noor', C.rose], ['Theo', C.green]];
        return (
          <>
            <Phone os="ios" cx={96}>
              <AppBar title="Who picks you up?" />
              <rect x={10} y={38} width={100} height={26} rx={8} fill={C.fill} stroke={C.line} strokeDasharray="3 3" />
              <Words x={60} y={53.5} size={7.5} color={C.soft} middle>
                {beat === 3 ? '' : 'Choose a person'}
              </Words>
              <Move show={beat === 3} y={beat === 3 ? 0 : 8}>
                <rect x={10} y={38} width={100} height={26} rx={8} fill={C.fill} />
                <Face x={24} y={51} r={8} fill={C.rose} />
                <Words x={38} y={54} size={8} bold>
                  Noor
                </Words>
                <Icon of={Check} x={92} y={46} size={10} color={C.green} weight={3.4} />
              </Move>
              <Tap x={88} y={54} on={beat === 0} />
              <Sheet y={24} show={beat === 1 || beat === 2}>
                {people.map(([name, fill], i) => (
                  <g key={name}>
                    <Block x={7} y={32 + i * 24} w={106} h={21} r={6} fill={i === 1 && beat === 2 ? C.line : C.fill} />
                    <Face x={20} y={42.5 + i * 24} r={7} fill={fill} />
                    <Words x={34} y={45.5 + i * 24} size={8} bold>
                      {name}
                    </Words>
                  </g>
                ))}
              </Sheet>
              <Tap x={84} y={67} on={beat === 2} />
            </Phone>
            <Move show={beat === 1 || beat === 2}>
              <Tag x={204} y={84} sub="sees them all">
                The phone
              </Tag>
            </Move>
            <Move show={beat === 3}>
              <Tag x={204} y={84} sub="sees one" color={C.green}>
                The app
              </Tag>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'ar-objects',
    name: 'Put a thing in the real room',
    what: 'Through the camera you see something that isn’t there. It stays on its spot when you walk around it.',
    use: 'A lamp maker lets you stand the lamp next to your own sofa, in its real size.',
    android: { since: 'Any version', effort: 'library', note: 'Only phones on Google’s ARCore list.' },
    ios: { since: 'Any version', effort: 'library', note: 'Needs an A9 chip or newer.' },
    how: '`@reactvision/react-viro`: you build the scene with React components. It uses ARKit on iOS and ARCore on Android.',
    trap: 'Version 3.6 asks for React Native 0.88 and doesn’t accept 0.89 yet, so check before you upgrade. It needs the camera permission. And plain surfaces, like a white wall, may not be found.',
    docs: [
      { title: 'Apple docs: ARKit support', url: 'https://developer.apple.com/documentation/arkit/verifying-device-support-and-user-permission' },
      { title: 'Google docs: how ARCore works', url: 'https://developers.google.com/ar/develop/fundamentals' },
      { title: 'Google docs: which phones', url: 'https://developers.google.com/ar/devices' },
      { title: 'ViroReact on GitHub', url: 'https://github.com/ReactVision/viro' },
    ],
    refs: [
      { title: 'Amazon: see a lamp or a sofa in your room', url: 'https://www.aboutamazon.com/news/retail/best-amazon-shopping-tips' },
      { title: 'Wayfair: how they built View in Room', url: 'https://www.aboutwayfair.com/augmented-reality-with-a-purpose' },
    ],
    seenIn: ['Amazon', 'Wayfair'],
    words: 'augmented reality AR ARKit ARCore Viro 3D model plane detection USDZ GLB',
    apps: ['shopping', 'games', 'learning'],
    variants: [
      { name: 'On the floor or a table', about: 'The phone finds flat ground first. The usual choice for furniture and toys.' },
      { name: 'On a wall', about: 'For paintings, clocks or shelves. A plain white wall is hard to find.' },
      { name: 'On a printed picture', about: 'The thing appears on a poster or a book page that your app knows. Good for museums and books.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A living room with a sofa. Only on the phone screen a lamp stands next to it, and it stays there when the phone moves.',
      draw: (beat) => {
        const dx = beat === 3 ? -34 : 0;
        return (
          <>
            <g opacity={0.4}>
              <LivingRoom x={0} />
            </g>
            <Move x={dx} ms={700}>
              <Phone os="ios" cx={176} bare>
                <rect width={120} height={120} fill={C.paper} />
                <Move x={-dx / 1.5} ms={700}>
                  <g transform={`scale(${1 / 1.5}) translate(-86 -14)`}>
                    <LivingRoom x={0} />
                    <Move show={beat > 0} scale={beat > 0 ? 1 : 0.3} origin={[184, 148]}>
                      <ellipse cx={184} cy={148} rx={27} ry={7} fill={C.blue} fillOpacity={0.25} stroke={C.blue} strokeWidth={2} />
                    </Move>
                    <Move show={beat >= 2} y={beat >= 2 ? 0 : -60}>
                      <path d="M162 74 L206 74 L222 148 L146 148 Z" fill={C.amber} opacity={0.28} />
                      <path d="M184 74 V146" stroke={C.night} strokeWidth={4} />
                      <ellipse cx={184} cy={147} rx={15} ry={4} fill={C.night} />
                      <path d="M171 42 H197 L208 75 H160 Z" fill={C.amber} />
                    </Move>
                    <Tap x={184} y={146} on={beat === 1} />
                  </g>
                </Move>
              </Phone>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'room-scan',
    name: 'Scan a room into a 3D plan',
    what: 'Walk around with the phone. It finds the walls, doors and furniture, and makes a small 3D model with sizes.',
    use: 'A moving company checks if the big wardrobe fits, before the truck comes.',
    android: false,
    ios: { since: 'iOS 16', effort: 'library', note: 'Only with LiDAR, a sensor that measures distance: Pro iPhones from iPhone 12 Pro on, and newer iPad Pros.' },
    gap: 'Android has no ready room scanner. Google’s ARCore Depth API can measure how far things are, on phones that support it.',
    how: '`expo-roomplan` opens Apple’s scan screen and gives you a 3D file and the sizes. It needs Expo modules in your app, and a camera reason text.',
    trap: 'Many iPhones don’t have LiDAR. Ask the phone first (`isSupported`), and let people type the sizes by hand as plan B.',
    docs: [
      { title: 'Apple docs: RoomPlan', url: 'https://developer.apple.com/documentation/roomplan' },
      { title: 'Apple docs: is it supported?', url: 'https://developer.apple.com/documentation/roomplan/roomcapturesession/issupported' },
      { title: 'Apple: which models have LiDAR (footnotes)', url: 'https://support.apple.com/en-us/121825' },
      { title: 'Google docs: ARCore depth', url: 'https://developers.google.com/ar/develop/depth' },
      { title: 'expo-roomplan on GitHub', url: 'https://github.com/fordat/expo-roomplan' },
    ],
    words: 'LiDAR RoomPlan depth measure sceneDepth ToF floor plan USDZ distance',
    hidden: true,
    apps: ['shopping', 'tools'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A phone looks into a room and draws lines along the walls and a wardrobe, while a small 3D room grows beside it.',
      draw: (beat) => (
        <>
          <Phone os="ios" cx={96} bare>
            <rect width={120} height={120} fill={C.fill} />
            <path d="M0 0 L28 22 V70 L0 108 Z M120 0 L92 22 V70 L120 108 Z" fill={C.line} opacity={0.6} />
            <path d="M28 70 H92 L120 108 V120 H0 V108 Z" fill={C.amber} opacity={0.35} />
            <rect x={36} y={30} width={18} height={18} fill={C.sky} />
            <rect x={64} y={32} width={22} height={43} rx={1} fill={C.violet} />
            <path d="M75 34 V73" stroke={C.on} strokeWidth={1} />
            <g fill="none" stroke={C.blue} strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round">
              <Move show={beat >= 1}>
                <path d="M28 22 H92 V70 H28 Z" />
                <rect x={36} y={30} width={18} height={18} />
              </Move>
              <Move show={beat >= 2}>
                <path d="M28 22 L0 0 M92 22 L120 0 M28 70 L0 108 M92 70 L120 108" />
                <rect x={63} y={31} width={24} height={45} />
              </Move>
            </g>
          </Phone>
          <g strokeLinejoin="round" stroke={C.blue} strokeWidth={1.6}>
            <Move show={beat >= 1}>
              <path d="M206 72 L238 54 V88 L206 106 Z" fill={C.sky} fillOpacity={0.6} />
            </Move>
            <Move show={beat >= 2}>
              <path d="M238 54 L270 72 V106 L238 88 Z" fill={C.sky} fillOpacity={0.35} />
              <path d="M206 106 L238 88 L270 106 L238 124 Z" fill={C.paper} />
            </Move>
            <Move show={beat >= 3} y={beat >= 3 ? 0 : -14}>
              <path d="M241 79 L250 74 L262 81 L253 86 Z M241 79 V99 L253 106 V86 Z M253 86 L262 81 V101 L253 106 Z" fill={C.violet} stroke={C.on} strokeWidth={0.8} />
            </Move>
          </g>
          <Move show={beat >= 3}>
            <Words x={238} y={144} size={11} bold middle>
              3.4 m
            </Words>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'read-nfc-tag',
    name: 'Hold the phone to a sticker',
    what: 'NFC is a tiny radio chip that needs no battery. Touch it with the phone and your app reads what is on it.',
    use: 'A botanical garden: touch the sign on a tree and hear which birds live in it.',
    android: { since: 'Any version', effort: 'library', note: 'If the phone has NFC. A tag can also open your app. From Android 17, a tag with a web link shows a notification first.' },
    ios: { since: 'Any version', effort: 'library', note: 'iPhone 7 or newer. From iPhone XS on, a tag with a link also works while your app is closed: people tap a notification.' },
    how: '`react-native-nfc-manager` reads and writes tags. On iOS you also switch on the NFC capability in Xcode and add a reason text.',
    trap: 'The phone must almost touch the tag. In your app, iPhones show Apple’s own scan window, and you can’t restyle it. Not every Android phone has NFC, so offer a second way, like a QR code on the same sign.',
    unsure: 'Apple’s pages don’t say if any iPad can read tags. Ask the device first: the library has `isSupported()`.',
    docs: [
      { title: 'Android docs: NFC basics', url: 'https://developer.android.com/develop/connectivity/nfc/nfc' },
      { title: 'Apple docs: Core NFC', url: 'https://developer.apple.com/documentation/corenfc' },
      { title: 'Apple docs: tags while the app is closed', url: 'https://developer.apple.com/documentation/corenfc/adding-support-for-background-tag-reading' },
      { title: 'The library on GitHub', url: 'https://github.com/revtel/react-native-nfc-manager' },
    ],
    words: 'NFC NDEF tag Core NFC contactless write sticker chip RFID',
    apps: ['travel', 'tools'],
    variants: [
      { name: 'Read while your app is open', about: 'Your app shows the scan window and reads the tag. The normal way on both phones.' },
      { name: 'Open your app from a tag', about: 'A tag with your link starts your app, even when it is closed. iPhones show a notification to tap first.' },
      { name: 'Write to a tag', about: 'Your app puts a link or text on an empty sticker. Some stickers can then be locked for good.' },
    ],
    picture: {
      beats: 3,
      still: 2,
      alt: 'A phone moves to a sign on a tree, and a card about the tree appears.',
      draw: (beat) => (
        <>
          <path d="M22 180 V70 Q20 52 8 40 L18 34 Q32 46 36 58 Q42 44 58 34 L66 41 Q52 54 50 72 V180 Z" fill={C.amber} opacity={0.75} />
          <circle cx={14} cy={28} r={24} fill={C.green} />
          <circle cx={56} cy={22} r={26} fill={C.green} />
          <rect x={16} y={88} width={42} height={42} rx={8} fill={C.paper} stroke={C.ink} strokeWidth={2} />
          <Move show={beat < 2}>
            <Waves x={26} y={109} />
          </Move>
          <Move show={beat === 2}>
            <Icon of={Check} x={26} y={98} size={22} color={C.green} weight={3} />
          </Move>
          <Move x={beat === 0 ? 0 : -22}>
            <Phone os="android" cx={184}>
              <AppBar title="Tree walk" />
              <Move show={beat < 2}>
                <rect x={10} y={38} width={100} height={62} rx={9} fill={C.fill} />
                <Icon of={Leaf} x={49} y={46} size={22} color={C.soft} />
                <Words x={60} y={86} size={8} color={C.soft} middle>
                  Touch a sign
                </Words>
              </Move>
              <Move show={beat === 2} scale={beat === 2 ? 1 : 0.8} origin={[10, 70]}>
                <rect x={10} y={38} width={100} height={62} rx={9} fill={C.green} />
                <Icon of={Leaf} x={19} y={46} size={18} color={C.on} />
                <Words x={19} y={78} size={12} bold color={C.on}>
                  Old oak
                </Words>
                <Words x={19} y={91} size={8.5} color={C.on}>
                  214 years old
                </Words>
              </Move>
            </Phone>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'phone-as-card',
    name: 'The phone is the card or the key',
    what: 'Hold the phone to a reader on a door or a gate. The reader thinks it is a plastic card.',
    use: 'A climbing hall opens its door for members, also at six in the morning when nobody works there.',
    android: { since: 'Any version', effort: 'library', note: 'If the phone supports it. It can work without opening the app.' },
    ios: { since: 'iOS 17.4', effort: 'library', note: 'iPhone XS or newer, people in the European Economic Area, and only with Apple’s yes.' },
    how: '`@icedevml/react-native-host-card-emulation` does both platforms. Your reader and your app must speak the same card language, so talk to the maker of the reader first.',
    trap: 'For iPhones, Apple must approve you, and your organization must be based in the European Economic Area. Many other countries have another way, from iOS 18.1 or later, with a contract and maybe fees. Start with that, not with code.',
    docs: [
      { title: 'Android docs: card emulation', url: 'https://developer.android.com/develop/connectivity/nfc/hce' },
      { title: 'Apple: card emulation in the EEA', url: 'https://developer.apple.com/support/hce-transactions-in-apps/' },
      { title: 'Apple: NFC & SE Platform, other countries', url: 'https://developer.apple.com/support/nfc-se-platform/' },
      { title: 'The library on GitHub', url: 'https://github.com/icedevml/react-native-host-card-emulation' },
    ],
    words: 'HCE host card emulation HostApduService CardSession NFC access badge ticket loyalty secure element entitlement',
    hidden: true,
    apps: ['money', 'travel', 'work'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A phone with a member card touches a reader, the light turns green and the door opens.',
      draw: (beat) => (
        <>
          <rect x={194} y={14} width={72} height={156} rx={3} fill={C.night} />
          <Move show={beat === 3}>
            <rect x={199} y={19} width={62} height={151} fill={C.amber} />
            <path d="M199 170 L216 128 H246 L261 170 Z" fill={C.on} opacity={0.5} />
          </Move>
          <g style={{ transform: `scaleX(${beat === 3 ? 0.24 : 1})`, transformOrigin: '261px 90px', transition: 'transform .6s ease' }}>
            <rect x={199} y={19} width={62} height={151} fill={C.blue} />
            <rect x={208} y={30} width={44} height={50} rx={3} fill={C.sky} />
            <circle cx={208} cy={104} r={4} fill={C.on} />
          </g>
          <rect x={154} y={70} width={26} height={42} rx={6} fill={C.ink} />
          <circle cx={167} cy={80} r={4} fill={beat >= 2 ? C.green : C.rose} style={{ transition: 'fill .2s' }} />
          <Move show={beat === 1 || beat === 2}>
            <g transform="translate(173 99) scale(.55)">
              <Waves x={10} y={0} flip color={C.paper} />
            </g>
          </Move>
          <Move x={beat === 0 ? -34 : 6} rotate={beat === 0 ? -8 : 0} origin={[90, 90]}>
            <Phone os="ios" view="whole" cx={90}>
              <rect x={9} y={58} width={102} height={70} rx={10} fill={C.violet} />
              <Words x={18} y={80} size={13} bold color={C.on}>
                Climbing
              </Words>
              <Words x={18} y={116} size={11} color={C.on}>
                Member 12
              </Words>
              <Move show={beat >= 2} scale={beat >= 2 ? 1 : 0.5} origin={[60, 172]}>
                <circle cx={60} cy={172} r={18} fill={C.green} />
                <Icon of={Check} x={49} y={161} size={22} color={C.on} weight={3} />
              </Move>
            </Phone>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'bluetooth-devices',
    name: 'Talk to Bluetooth devices',
    what: 'Your app finds a small device nearby, connects to it, and reads numbers from it or sends it commands.',
    use: 'A scale under a beehive tells the beekeeper how much honey is inside, without opening the hive.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: 'From iOS 18 there is a system picker that shows a picture of your device (AccessorySetupKit).' },
    how: '`react-native-ble-manager` for Bluetooth Low Energy, the kind small devices use. You need the device’s list of services and their numbers from its maker.',
    trap: 'Before Android 12, searching needs the **location** permission, and that scares people. From Android 12 it asks for “Nearby devices”. On iOS a missing reason text crashes the app. In the background you can do much less.',
    docs: [
      { title: 'Android docs: Bluetooth permissions', url: 'https://developer.android.com/develop/connectivity/bluetooth/bt-permissions' },
      { title: 'Apple docs: Core Bluetooth', url: 'https://developer.apple.com/documentation/corebluetooth' },
      { title: 'Apple docs: AccessorySetupKit', url: 'https://developer.apple.com/documentation/accessorysetupkit' },
      { title: 'The library on GitHub', url: 'https://github.com/innoveit/react-native-ble-manager' },
    ],
    words: 'BLE Bluetooth Low Energy GATT peripheral wearable sensor BLUETOOTH_SCAN ble-plx companion device pairing',
    apps: ['fitness', 'home'],
    variants: [
      { name: 'A list inside your app', about: 'Your app searches and shows what it finds. Needs the Nearby devices permission from Android 12.' },
      { name: 'The system’s own picker', about: 'The phone shows its own window to pick your device. Android calls it companion device pairing. iOS has it from iOS 18.' },
      { name: 'Only listen, never connect', about: 'Some devices send out numbers to everyone, like a thermometer. Your app reads them without a connection.' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A beehive sends radio waves, shows up in a list on the phone, and after a tap its weight is on the screen.',
      draw: (beat) => (
        <>
          <g>
            <path d="M12 74 L40 56 L68 74 Z" fill={C.rose} />
            {[74, 95, 116].map((y) => (
              <rect key={y} x={16} y={y} width={48} height={20} rx={3} fill={C.amber} />
            ))}
            <rect x={31} y={124} width={18} height={6} rx={3} fill={C.night} />
            <rect x={10} y={138} width={60} height={8} rx={3} fill={C.ink} />
          </g>
          <Move show={beat !== 1}>
            <Waves x={64} y={50} />
          </Move>
          <Phone os="android" cx={186}>
            <AppBar title={beat === 3 ? 'Hive 3' : 'My hives'} />
            <Move show={beat < 3}>
              <Move show={beat === 0}>
                <Words x={60} y={66} size={8} color={C.soft} middle>
                  Looking around
                </Words>
              </Move>
              <Move show={beat > 0} y={beat > 0 ? 0 : 12}>
                <rect x={8} y={37} width={104} height={27} rx={8} fill={C.fill} />
                <circle cx={22} cy={50.5} r={7} fill={C.amber} />
                <Words x={35} y={53.5} size={9} bold>
                  Hive 3
                </Words>
                <Words x={105} y={53.5} size={7.5} color={C.green} bold end>
                  near you
                </Words>
                <rect x={8} y={69} width={104} height={27} rx={8} fill={C.fill} />
                <circle cx={22} cy={82.5} r={7} fill={C.line} />
                <Lines x={35} y={81} w={[34]} />
              </Move>
              <Tap x={66} y={60} on={beat === 2} />
            </Move>
            <Move show={beat === 3}>
              <Words x={60} y={67} size={24} bold middle>
                24.5 kg
              </Words>
              <Bar x={14} y={78} w={92} h={7} value={beat === 3 ? 0.72 : 0.05} fill={C.amber} />
              <Words x={60} y={99} size={8} color={C.soft} middle>
                of honey and bees
              </Words>
            </Move>
          </Phone>
        </>
      ),
    },
  },
  {
    id: 'find-nearby',
    name: 'An arrow that points to a friend',
    what: 'Two devices with an ultra-wideband chip can measure how far away the other one is, and sometimes in which direction.',
    use: 'A picnic app: the park is full of blankets. When you are close, an arrow shows which one is your friends’.',
    android: { since: 'Android 12', effort: 'native', note: 'Only phones with the chip. Google says it is accurate to 10 cm.' },
    ios: { since: 'Any version', effort: 'native', note: 'Only with the chip, such as iPhone 11 or newer. From iPhone 15 on, two phones can reach further.' },
    how: 'iOS: `NISession` in Swift. Android: the Jetpack UWB library in Kotlin. The one library we found for React Native is new and only finds special tags from an iPhone.',
    trap: 'Both people need the chip, your app open, and must allow it. The phones first find each other another way, like Bluetooth. Apple says it works best within 9 metres. Walls, cars and people in between disturb it.',
    makers: 'Google says most Android phones have no hardware for the direction. They get the distance. For an arrow, your app must also use the camera.',
    unsure: 'We found no official page that says an iPhone and an Android phone can measure each other.',
    docs: [
      { title: 'Apple docs: Nearby Interaction', url: 'https://developer.apple.com/documentation/nearbyinteraction' },
      { title: 'Apple docs: how far, and what disturbs it', url: 'https://developer.apple.com/documentation/nearbyinteraction/initiating-and-maintaining-a-session' },
      { title: 'Android docs: ultra-wideband', url: 'https://developer.android.com/develop/connectivity/uwb' },
    ],
    words: 'UWB ultra-wideband Nearby Interaction NISession ranging distance direction find precision',
    hidden: true,
    apps: ['tools', 'cars'],
    variants: [
      { name: 'How far away', about: 'The distance in metres. Most phones with the chip can do this.' },
      { name: 'How far, and which way', about: 'An arrow as well. Fewer phones have the hardware for it, so ask the phone first.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A big arrow on the phone points at a friend while the number of meters gets smaller, until it says here.',
      draw: (beat) => {
        const near = [
          { x: 250, y: 30, r: 9, turn: 68, far: '8 m' },
          { x: 240, y: 62, r: 14, turn: 80, far: '4 m' },
          { x: 236, y: 86, r: 21, turn: 90, far: '1 m' },
          { x: 236, y: 86, r: 27, turn: 90, far: 'Here!' },
        ][beat];
        return (
          <>
            <Phone os="ios" cx={96} wall="dark">
              <circle cx={60} cy={52} r={29} fill={beat === 3 ? C.green : C.onNight} fillOpacity={beat === 3 ? 1 : 0.12} style={{ transition: 'all .4s' }} />
              <Move rotate={near.turn} origin={[60, 52]} show={beat < 3}>
                <Icon of={ArrowUp} x={36} y={28} size={48} color={C.onNight} weight={3} />
              </Move>
              <Move show={beat === 3}>
                <Icon of={Check} x={40} y={32} size={40} color={C.on} weight={3} />
              </Move>
              <Words x={60} y={101} size={16} bold color={C.onNight} middle>
                {near.far}
              </Words>
            </Phone>
            <Move x={near.x} y={near.y} scale={near.r / 10}>
              <Face x={0} y={0} r={10} fill={C.amber} />
            </Move>
            <Move x={near.x > 244 ? 244 : near.x} y={near.y + near.r + 13}>
              <Words x={0} y={0} size={10} bold middle>
                Mia
              </Words>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'tilt-and-shake',
    name: 'Tilt or shake the phone to do something',
    what: 'The phone knows how it is held and moved. Your app can use that like a button.',
    use: 'A cooking app: tilt the phone to go to the next step, so no dough gets on the glass.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: '`expo-sensors` itself needs iOS 16.4.' },
    how: '`DeviceMotion` or `Accelerometer` from `expo-sensors`. It needs Expo modules in your app, and Expo SDK 58 is made for React Native 0.88, not 0.89. The same package reads air pressure, and steps if people allow it.',
    trap: 'Always give a normal button too: not everybody can shake a phone, and it happens by accident. From Android 9, these sensors stop while your app is in the background. Turn them off when you leave the screen.',
    docs: [
      { title: 'Android docs: motion sensors', url: 'https://developer.android.com/develop/sensors-and-location/sensors/sensors_motion' },
      { title: 'Apple docs: Core Motion', url: 'https://developer.apple.com/documentation/coremotion' },
      { title: 'Expo docs: device motion', url: 'https://docs.expo.dev/versions/latest/sdk/devicemotion/' },
    ],
    words: 'accelerometer gyroscope DeviceMotion pedometer steps barometer pressure magnetometer compass shake sensor',
    apps: ['games', 'tools', 'fitness'],
    variants: [
      { name: 'Tilt', about: 'How the phone leans, from `DeviceMotion`. For a level, a ball game or a tilt to turn the page.' },
      { name: 'Shake', about: 'A short, hard move, from `Accelerometer`. Often used for undo or to send feedback.' },
      { name: 'Steps', about: '`Pedometer` counts steps. People must allow it first.' },
      { name: 'Which way it points', about: 'A compass in degrees. `expo-location` gives it ready to use.' },
      { name: 'Air pressure', about: '`Barometer` gives the air pressure, for weather or to guess the floor. Not every phone has the sensor.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A phone shows step one of a recipe, tilts to the side, and shows step two.',
      draw: (beat) => {
        const second = beat >= 2;
        return (
          <>
            <Icon of={CookingPot} x={14} y={98} size={56} color={C.soft} weight={1.6} />
            <Move rotate={beat === 1 || beat === 2 ? 17 : 0} origin={[140, 100]}>
              <Phone os="android" view="whole" cx={140}>
                <Move x={second ? -124 : 0}>
                  <rect x={10} y={34} width={100} height={84} rx={12} fill={C.amber} />
                  <circle cx={60} cy={76} r={24} fill={C.on} opacity={0.85} />
                  <Words x={60} y={150} size={20} bold middle>
                    Step 1
                  </Words>
                  <Words x={60} y={172} size={12} color={C.soft} middle>
                    Mix the dough
                  </Words>
                </Move>
                <Move x={second ? 0 : 124}>
                  <rect x={10} y={34} width={100} height={84} rx={12} fill={C.rose} />
                  <rect x={32} y={60} width={56} height={32} rx={16} fill={C.on} opacity={0.85} />
                  <Words x={60} y={150} size={20} bold middle>
                    Step 2
                  </Words>
                  <Words x={60} y={172} size={12} color={C.soft} middle>
                    Bake it
                  </Words>
                </Move>
                <Bar x={20} y={200} w={80} h={6} value={second ? 0.66 : 0.33} fill={C.green} />
              </Phone>
            </Move>
            <Move show={beat === 1 || beat === 2}>
              <path d="M206 34 Q236 48 238 80" fill="none" stroke={C.blue} strokeWidth={4} strokeLinecap="round" />
              <path d="M229 72 L238 84 L246 71" fill="none" stroke={C.blue} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
              <Tag x={222} y={112} color={C.blue}>
                Tilt
              </Tag>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'face-or-finger',
    name: 'Open it with your face or finger',
    what: 'Your app asks the phone: is this the owner? The phone checks and says yes or no. You never see the face.',
    use: 'A diary stays shut when a friend borrows your unlocked phone.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`@sbaiahmed1/react-native-biometrics` asks the question. To lock a secret behind the face check, like a login token, use `react-native-keychain`: it keeps it in the phone’s safe storage.',
    trap: 'A yes in your JS code is easy to fake on a hacked phone, so don’t protect money with it alone. Always allow the phone’s passcode as a second way. On iOS you need a Face ID reason text.',
    makers: 'Android sorts face and finger sensors into three classes. Apps may only use the two strongest. So a face that unlocks the phone may not work inside your app.',
    docs: [
      { title: 'Android docs: biometric login', url: 'https://developer.android.com/identity/sign-in/biometric-auth' },
      { title: 'Apple docs: Face ID and Touch ID', url: 'https://developer.apple.com/documentation/localauthentication/logging-a-user-into-your-app-with-face-id-or-touch-id' },
      { title: 'Android: the three classes', url: 'https://source.android.com/docs/security/features/biometric' },
      { title: 'react-native-keychain on GitHub', url: 'https://github.com/oblador/react-native-keychain' },
    ],
    words: 'biometrics Face ID Touch ID fingerprint BiometricPrompt LAContext Keychain Keystore Secure Enclave app lock',
    apps: ['money', 'tools', 'chat'],
    variants: [
      { name: 'Face', about: 'Face ID on iPhones. Many Android face checks are too weak to unlock a saved secret.' },
      { name: 'Finger', about: 'A fingerprint sensor on many Android phones, and Touch ID on older iPhones.' },
      { name: 'The phone’s code as backup', about: 'When the face or finger check fails, people type the phone’s PIN. Allow it, or people get locked out.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A locked diary scans a face, shows a check mark, and opens.',
      draw: (beat) => (
        <>
          <Phone os="ios" cx={96}>
            <AppBar title="My diary" />
            <Move show={beat === 3}>
              <Words x={10} y={48} size={9} bold>
                A secret day
              </Words>
              <Lines x={10} y={56} w={[98, 90, 96, 60]} gap={9} />
              <Icon of={BookOpen} x={88} y={78} size={22} color={C.violet} />
            </Move>
            <Move show={beat < 3}>
              <rect x={8} y={36} width={104} height={74} rx={10} fill={C.violet} />
              <Move show={beat === 0}>
                <Icon of={Lock} x={42} y={50} size={36} color={C.on} />
              </Move>
              <Move show={beat === 1}>
                <Icon of={ScanFace} x={38} y={46} size={44} color={C.on} weight={1.8} />
              </Move>
              <Move show={beat === 2} scale={beat === 2 ? 1 : 0.5} origin={[60, 68]}>
                <circle cx={60} cy={68} r={22} fill={C.green} />
                <Icon of={Check} x={46} y={54} size={28} color={C.on} weight={3} />
              </Move>
            </Move>
          </Phone>
          <Move show={beat === 1}>
            <path d="M190 62 L214 64 M190 90 L212 90 M190 118 L214 114" stroke={C.blue} strokeWidth={2.4} strokeLinecap="round" strokeDasharray="3 6" />
          </Move>
          <Face x={243} y={90} r={27} fill={beat >= 2 ? C.green : C.amber} />
        </>
      ),
    },
  },
  {
    id: 'passkeys',
    name: 'Sign in without a password',
    what: 'A passkey is a secret key that the phone keeps for you. You sign in with your face or finger. Nothing to type.',
    use: 'A town library: tap, touch, and you are in. A new phone gets the passkey from your account.',
    android: { since: 'Android 9', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-passkey` shows the system’s window. Your server must create the question and check the answer, so this is half backend work.',
    trap: 'Your website must hold a small file that names your app: `assetlinks.json` for Android, `apple-app-site-association` for iOS. Without it nothing works. Keep a second way to sign in for lost accounts and old phones.',
    docs: [
      { title: 'Android docs: passkeys', url: 'https://developer.android.com/identity/passkeys' },
      { title: 'Apple docs: supporting passkeys', url: 'https://developer.apple.com/documentation/authenticationservices/supporting-passkeys' },
      { title: 'The library on GitHub', url: 'https://github.com/f-23/react-native-passkey' },
    ],
    refs: [
      { title: 'Android blog: passkeys in WhatsApp', url: 'https://developer.android.com/blog/posts/how-whats-app-upgraded-to-secure-seamless-sign-in-for-1-billion-users-with-passkeys' },
      { title: 'Android blog: passkeys in X', url: 'https://android-developers.googleblog.com/2024/11/x-improved-login-success-rate-after-adopting-passkeys.html' },
      { title: 'Google blog: passkeys in KAYAK', url: 'https://developers.googleblog.com/how-kayak-reduced-sign-in-time-by-50-and-improved-security-with-passkeys/' },
    ],
    seenIn: ['WhatsApp', 'X', 'KAYAK'],
    words: 'passkey WebAuthn FIDO Credential Manager ASAuthorization login sign in passwordless',
    apps: ['money', 'shopping', 'work'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'Someone taps sign in, touches the fingerprint in a small window, and is welcomed without typing a password.',
      draw: (beat) => (
        <>
          <Phone os="android" view="bottom" cx={184}>
            <Move show={beat < 3}>
              <Icon of={Book} x={48} y={152} size={24} color={C.blue} />
              <Button x={16} y={196} w={88} h={22} label="Sign in" size={10} />
              <Tap x={92} y={211} on={beat === 0} />
            </Move>
            <Move show={beat === 3}>
              <circle cx={60} cy={172} r={17} fill={C.green} />
              <Icon of={Check} x={49} y={161} size={22} color={C.on} weight={3} />
              <Words x={60} y={210} size={13} bold middle>
                Hello, Ada
              </Words>
              <Lines x={36} y={220} w={[48]} />
            </Move>
            <Sheet y={150} show={beat === 1 || beat === 2}>
              <Words x={60} y={171} size={8.5} bold middle>
                Use your passkey?
              </Words>
              <Face x={36} y={186} r={7} fill={C.violet} />
              <Words x={49} y={189} size={8.5}>
                Ada
              </Words>
              <Icon of={Fingerprint} x={44} y={202} size={32} color={beat === 2 ? C.green : C.soft} weight={1.8} />
              <Tap x={60} y={218} on={beat === 2} hold />
            </Sheet>
          </Phone>
          <rect x={8} y={70} width={68} height={24} rx={7} fill={C.fill} stroke={C.line} />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={20 + i * 11} cy={82} r={3} fill={C.soft} />
          ))}
          <path d="M8 98 L76 66" stroke={C.rose} strokeWidth={3.5} strokeLinecap="round" />
          <Words x={42} y={116} size={10} bold middle>
            No password
          </Words>
        </>
      ),
    },
  },
  {
    id: 'rough-location',
    name: 'Only roughly where you are',
    what: 'People can share the exact spot, or only the area around them. They choose, and your app must work with both.',
    use: 'A pollen app only needs your part of town, so it asks for the area and never for your street.',
    android: { since: 'Android 12', effort: 'library', note: 'The area is about 3 square kilometres.' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-nitro-geolocation` or `expo-location`. To ask only for the area: leave out `ACCESS_FINE_LOCATION` on Android, and set `NSLocationDefaultAccuracyReduced` on iOS.',
    trap: 'You can ask for the exact spot and still get only the area. Test that. From January 27, 2027, Google Play wants a form from every app that asks for the exact spot. With only the area, don’t count on knowing when somebody arrives.',
    unsure: 'Apple’s pages disagree. One says an app with only the area can’t watch for arrivals. Another says it can, but less exactly.',
    docs: [
      { title: 'Android docs: asking for location', url: 'https://developer.android.com/develop/sensors-and-location/location/permissions/runtime' },
      { title: 'Apple docs: ask for the area only', url: 'https://developer.apple.com/documentation/bundleresources/information-property-list/nslocationdefaultaccuracyreduced' },
      { title: 'Apple docs: what the area can’t do', url: 'https://developer.apple.com/documentation/corelocation/cllocationmanager/accuracyauthorization' },
      { title: 'Google Play: rules for the exact spot', url: 'https://support.google.com/googleplay/android-developer/answer/17033915' },
    ],
    words: 'GPS approximate precise coarse fine accuracy ACCESS_COARSE_LOCATION reducedAccuracy geolocation',
    apps: ['tools', 'news', 'social'],
    variants: [
      { name: 'Only the area', about: 'Enough for weather, news or shops in town. Ask for only this when it is all you need.' },
      { name: 'The exact spot', about: 'For a pickup or a run on a map. People can still give you only the area.' },
      { name: 'Exact, one time', about: 'Ask for the exact spot for one task, like a delivery. iOS shows the reason you wrote.', only: 'ios' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A map with an exact dot. After a tap on Exact the dot becomes a big circle over the whole area.',
      draw: (beat) => {
        const area = beat >= 2;
        return (
          <>
            <Phone os="ios" cx={96}>
              <Streets x={0} y={0} w={120} h={120} />
              <Move show={!area}>
                <circle cx={52} cy={58} r={9} fill={C.blue} opacity={0.25} />
                <circle cx={52} cy={58} r={5} fill={C.blue} stroke={C.on} strokeWidth={1.8} />
              </Move>
              <Move show={area} scale={area ? 1 : 0.2} origin={[52, 58]}>
                <circle cx={60} cy={60} r={36} fill={C.blue} opacity={0.3} />
                <circle cx={60} cy={60} r={36} fill="none" stroke={C.blue} strokeWidth={2} />
              </Move>
              <rect x={7} y={20} width={56} height={16} rx={8} fill={C.paper} stroke={C.line} strokeWidth={0.8} />
              <Words x={35} y={31} size={8} bold middle color={area ? C.soft : C.blue}>
                {area ? 'Exact: off' : 'Exact: on'}
              </Words>
              <Tap x={59} y={34} on={beat === 1} />
            </Phone>
            <Tag x={202} y={64} sub={area ? 'not the street' : 'your street'} color={C.blue}>
              {area ? 'The area' : 'The spot'}
            </Tag>
            <Move show={beat === 3} y={beat === 3 ? 0 : 8}>
              <rect x={201} y={92} width={74} height={34} rx={8} fill={C.green} />
              <Words x={238} y={106} size={9} bold color={C.on} middle>
                Pollen today
              </Words>
              <Words x={238} y={119} size={9} color={C.on} middle>
                low
              </Words>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'location-button',
    name: 'A button that shares the place once',
    what: 'A button drawn by the system. One tap gives your app the exact place, only for this time.',
    use: 'A lost cat app: one tap adds the spot where you saw the cat.',
    android: { since: 'Android 17', effort: 'native', note: 'The first tap asks one question. On older phones Google’s library shows a button that asks in the old way.' },
    ios: { since: 'Any version', effort: 'native', note: 'The first tap still asks one question. After that it doesn’t.' },
    how: 'A small native view: `LocationButton` from Jetpack on Android, `CLLocationButton` on iOS. We found no maintained library yet, so ask your agent for a native component. On Android, put nothing on top of it, or taps do nothing.',
    trap: 'From January 27, 2027, Google Play **requires** it in apps made for Android 17 that need the exact place only now and then. You can ask for 60 more days. You can change its colours, but not write your own text. Its library is still experimental.',
    unsure: 'Google says the January date may still change. And its pages disagree about the first tap: one says there is no question, a more exact one says there is.',
    docs: [
      { title: 'Android docs: location button', url: 'https://developer.android.com/guide/topics/permissions/private-alternatives/location-button' },
      { title: 'Android docs: what the first tap does', url: 'https://developer.android.com/reference/android/app/permissionui/LocationButtonClient' },
      { title: 'Google Play: when you must use it', url: 'https://support.google.com/googleplay/android-developer/answer/17033915' },
      { title: 'Apple docs: CLLocationButton', url: 'https://developer.apple.com/documentation/corelocationui/cllocationbutton' },
    ],
    words: 'one-time location CoreLocationUI USE_LOCATION_BUTTON onlyForLocationButton allow once session precise',
    hidden: true,
    apps: ['food', 'tools'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A finger taps a button with a pin, and the address and a small map fill in by themselves.',
      draw: (beat) => (
        <>
          <Phone os="android" view="bottom" cx={96}>
            <Words x={10} y={157} size={10} bold>
              Where was the cat?
            </Words>
            <rect x={10} y={163} width={100} height={42} rx={8} fill={C.fill} stroke={C.line} />
            <Move show={beat < 2}>
              <Lines x={20} y={182} w={[56]} />
            </Move>
            <Move show={beat >= 2}>
              <Streets x={13} y={166} w={35} h={36} r={6} />
              <Move y={beat >= 2 ? 0 : -16}>
                <Icon of={MapPin} x={20} y={172} size={18} color={C.rose} weight={2.8} />
              </Move>
              <Words x={54} y={181} size={8.5} bold>
                Mill Lane 12
              </Words>
              <Lines x={54} y={189} w={[40]} />
            </Move>
            <rect x={10} y={213} width={100} height={22} rx={11} fill={C.blue} />
            <Icon of={MapPin} x={17} y={218} size={12} color={C.on} />
            <Words x={65} y={227} size={8} bold color={C.on} middle>
              Precise location
            </Words>
            <Tap x={104} y={230} on={beat === 1} />
          </Phone>
          <Move show={beat >= 2}>
            <Tag x={202} y={82} color={C.green}>
              Only once
            </Tag>
          </Move>
          <Move show={beat === 3}>
            <Words x={202} y={96} size={8.5} color={C.soft}>
              next time you
            </Words>
            <Words x={202} y={107} size={8.5} color={C.soft}>
              tap again
            </Words>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'geofence',
    name: 'Wake up when you arrive somewhere',
    what: 'You draw a circle on the map. When the person walks in or out, the phone can wake your app, even in a pocket.',
    use: 'A library app reminds you of the two books in your bag, right when you walk past the library.',
    android: { since: 'Any version', effort: 'library', note: 'At most 100 circles for each app.' },
    ios: { since: 'Any version', effort: 'library', note: 'At most 20 circles for each app.' },
    how: '`react-native-nitro-geolocation` or `expo-location`. If people close your app on Android, `expo-location` doesn’t start it again. `react-native-background-geolocation` does more, but you pay for release builds.',
    trap: 'People must allow location **all the time**, and that is a lot to ask. Google Play checks this with a form and a video. Make circles 100 metres or bigger. Android may tell you some minutes late, and forgets the circles after a restart.',
    docs: [
      { title: 'Android docs: geofencing', url: 'https://developer.android.com/develop/sensors-and-location/location/geofencing' },
      { title: 'Apple docs: watching a region', url: 'https://developer.apple.com/documentation/corelocation/monitoring-the-user-s-proximity-to-geographic-regions' },
      { title: 'Google Play: background location', url: 'https://support.google.com/googleplay/android-developer/answer/9799150' },
      { title: 'Expo docs: location', url: 'https://docs.expo.dev/versions/latest/sdk/location/' },
    ],
    refs: [
      { title: 'Todoist help: a reminder when you arrive or leave', url: 'https://www.todoist.com/help/articles/use-location-reminders-in-todoist' },
    ],
    seenIn: ['Todoist'],
    words: 'geofencing region monitoring CLMonitor CLCircularRegion GeofencingClient ACCESS_BACKGROUND_LOCATION always enter exit',
    apps: ['home', 'tools', 'shopping'],
    variants: [
      { name: 'When you walk in', about: 'The app wakes as people enter the circle. For reminders and for coming home.' },
      { name: 'When you walk out', about: 'The app wakes as people leave the circle. For things like “Did you lock the door?”' },
      { name: 'When you stay a while', about: 'Android can wait until people stay inside for a time you set. Fewer false alarms from people who pass by.', only: 'android' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A dot walks into a circle on a map, and at that moment a reminder appears on the locked phone.',
      draw: (beat) => {
        const inside = beat >= 2;
        const [x, y] = [[72, 156], [62, 128], [52, 101], [45, 92]][beat];
        return (
          <>
            <Streets x={5} y={14} w={76} h={152} r={12} />
            <circle cx={43} cy={76} r={33} fill={inside ? C.green : C.blue} fillOpacity={0.25} stroke={inside ? C.green : C.blue} strokeWidth={2.4} strokeDasharray="6 4" style={{ transition: 'all .3s' }} />
            <Icon of={Book} x={33} y={53} size={20} color={C.ink} />
            <Move x={x} y={y}>
              <circle r={7} fill={C.rose} stroke={C.on} strokeWidth={2.4} />
            </Move>
            <Phone os="ios" cx={184} wall="dark">
              <LockClock y={38} />
              <Move show={inside} y={inside ? 0 : 24}>
                <Note y={56} title="Town library" text="Bring back 2 books" fill={C.green} of={Book} h={32} />
              </Move>
            </Phone>
          </>
        );
      },
    },
  },
  {
    id: 'health-data',
    name: 'Steps, sleep and heartbeat',
    what: 'The phone has one shared place for health numbers from watches and apps. People choose which ones you may read.',
    use: 'A sleep diary draws your nights next to the time of your last coffee.',
    android: { since: 'Android 9', effort: 'library', note: 'Part of the system from Android 14. Before that, people install the Health Connect app.' },
    ios: { since: 'Any version', effort: 'library', note: 'On iPads from iPadOS 17.' },
    how: 'Android: `react-native-health-connect` (your app must drop Android 7). Version 6 needs React Native 0.89, so apps on Expo SDK 58 stay on version 5. iOS: `@kingstinct/react-native-healthkit`. Two libraries, so two sets of code.',
    trap: 'Only for real health or fitness features, never for ads. Google Play wants a health form. Android shows only 30 days from before the yes, unless you ask for more. iOS doesn’t tell you about a no: you see no data. So write “no data yet”, not “you didn’t sleep”.',
    docs: [
      { title: 'Android docs: Health Connect', url: 'https://developer.android.com/health-and-fitness/health-connect/get-started' },
      { title: 'Apple docs: HealthKit and privacy', url: 'https://developer.apple.com/documentation/healthkit/protecting-user-privacy' },
      { title: 'Google Play: the health form', url: 'https://support.google.com/googleplay/android-developer/answer/14738291' },
      { title: 'Health Connect library on GitHub', url: 'https://github.com/matinzd/react-native-health-connect' },
      { title: 'HealthKit library on GitHub', url: 'https://github.com/kingstinct/react-native-healthkit' },
    ],
    refs: [
      { title: 'Strava help: workouts to and from Apple Health', url: 'https://support.strava.com/hc/en-us/articles/216917527-Health-App-and-Strava' },
    ],
    seenIn: ['Strava'],
    words: 'HealthKit Health Connect steps heart rate workout sleep fitness wearable watch pedometer',
    apps: ['fitness'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'Someone switches on Sleep but leaves Heart off, and the app draws a bar for every night.',
      draw: (beat) => {
        const on = beat >= 1;
        return (
          <>
            <Phone os="ios" cx={184}>
              <AppBar title={beat < 2 ? 'May we read?' : 'Your nights'} />
              <Move show={beat < 2}>
                {['Sleep', 'Steps', 'Heart'].map((name, i) => (
                  <g key={name}>
                    <rect x={8} y={36 + i * 23} width={104} height={20} rx={7} fill={C.fill} />
                    <Words x={16} y={49 + i * 23} size={9}>
                      {name}
                    </Words>
                    <Toggle x={88} y={40.5 + i * 23} on={i === 0 && on} />
                  </g>
                ))}
                <Tap x={105} y={53} on={beat === 1} />
              </Move>
              <Move show={beat >= 2}>
                {[0.6, 0.8, 0.45, 0.9, 0.7, 0.55, 0.95].map((v, i) => {
                  const h = beat === 3 ? v * 58 : 4;
                  return <Block key={i} x={10 + i * 14.6} y={100 - h} w={11} h={h} r={4} fill={i === 2 ? C.amber : C.violet} />;
                })}
              </Move>
            </Phone>
            <Icon of={WatchIcon} x={16} y={52} size={50} color={C.ink} weight={1.6} />
            <Icon of={Moon} x={34} y={70} size={14} color={C.violet} weight={2.6} />
            <Move show={beat >= 2}>
              {[0, 1, 2].map((i) => (
                <circle key={i} cx={64 + i * 8} cy={77} r={2.4} fill={C.violet} />
              ))}
            </Move>
            <Words x={41} y={122} size={9} color={C.soft} middle>
              from a watch
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'home-network-devices',
    name: 'Find lamps and boxes on your Wi-Fi',
    what: 'Your app looks around in the home network, finds devices that say hello, and talks to them without the internet.',
    use: 'An aquarium app finds the light on the fish tank and dims it slowly when the sun goes down.',
    android: { since: 'Any version', effort: 'library', note: 'Apps made for Android 17 must ask first, or use the system’s own window to pick one device.' },
    ios: { since: 'Any version', effort: 'library', note: 'The system asks people the first time.' },
    how: '`react-native-zeroconf` finds the devices, and its `checkLocalNetworkAccess()` asks for permission. Then you talk to them with `fetch` or a socket.',
    trap: 'In new React Native apps, Android 17 **blocks** the home network until people allow it. Add `ACCESS_LOCAL_NETWORK` yourself: React Native has it only while you develop, so the store app would fail. On iOS, list the services in `Info.plist`.',
    docs: [
      { title: 'Android docs: local network permission', url: 'https://developer.android.com/privacy-and-security/local-network-permission' },
      { title: 'Apple docs: local network privacy', url: 'https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy' },
      { title: 'The library on GitHub', url: 'https://github.com/balthazar/react-native-zeroconf' },
    ],
    words: 'mDNS Bonjour zeroconf NSD local network LAN smart home IoT ACCESS_LOCAL_NETWORK NSLocalNetworkUsageDescription',
    apps: ['home', 'media'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'The phone asks to look for devices on the Wi-Fi, finds a fish tank, and a switch turns its light on.',
      draw: (beat) => {
        const lit = beat === 3;
        return (
          <>
            <Phone os="android" cx={96}>
              <AppBar title="At home" />
              <Move show={beat >= 2} y={beat >= 2 ? 0 : 10}>
                <rect x={8} y={38} width={104} height={32} rx={9} fill={C.fill} />
                <Icon of={Fish} x={14} y={45} size={18} color={C.blue} />
                <Words x={38} y={57.5} size={9.5} bold>
                  Fish tank
                </Words>
                <Toggle x={88} y={48.5} on={lit} />
              </Move>
              <Move show={beat < 2} scale={beat < 2 ? 1 : 0.9} origin={[60, 66]}>
                <rect x={8} y={32} width={104} height={70} rx={11} fill={C.paper} stroke={C.line} />
                <Icon of={Wifi} x={52} y={36} size={16} color={C.blue} />
                <Words x={60} y={62} size={8} bold middle>
                  Find devices on
                </Words>
                <Words x={60} y={72} size={8} bold middle>
                  your Wi-Fi?
                </Words>
                <Button x={14} y={81} w={43} h={15} label="No" fill={C.fill} color={C.ink} size={8} />
                <Button x={62} y={81} w={44} h={15} label="Allow" size={8} />
              </Move>
              <Tap x={100} y={94} on={beat === 1} />
              <Tap x={105} y={63} on={lit} />
            </Phone>
            <rect x={204} y={52} width={70} height={7} rx={3} fill={C.ink} />
            <rect x={206} y={59} width={66} height={62} rx={4} fill={lit ? C.sky : C.night} stroke={C.ink} strokeWidth={2.4} style={{ transition: 'fill .5s' }} />
            <Move show={lit}>
              <path d="M218 60 L260 60 L270 119 H208 Z" fill={C.amber} opacity={0.4} />
            </Move>
            <Move x={lit ? 10 : 0}>
              <Icon of={Fish} x={216} y={74} size={24} color={lit ? C.rose : C.soft} />
            </Move>
            <path d="M216 119 Q212 108 217 100 M262 119 Q267 106 261 96" stroke={C.green} strokeWidth={3} fill="none" strokeLinecap="round" />
            <Move show={beat === 2}>
              <g transform="rotate(-90 239 46)">
                <Waves x={236} y={46} />
              </g>
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'satellite-data',
    name: 'Works by satellite when there is no signal',
    what: 'Far from every phone mast, some phones can send a little data by satellite. Your app can use it for small, important things.',
    use: 'A hut in the mountains: you still send “We are fine” and get the storm warning. The photos wait until you are back.',
    android: { since: 'Android 16', effort: 'native', note: 'Only with a phone and a mobile plan that can do it.' },
    ios: { since: 'iOS 26', effort: 'native', note: 'Only with a phone and a mobile plan that can do it.' },
    how: 'Android: put `PROPERTY_SATELLITE_DATA_OPTIMIZED` in the manifest, or your app gets no data there. iOS: add the two `carrier-constrained` entitlements. A little Kotlin or Swift then tells your JS that the network is a satellite, so it sends only text.',
    trap: 'It is slow and it breaks off often. Send short texts, many at once, and wait longer after each failed try. No videos and no big photos. On Android, a Firebase push only gets through if your server adds `bandwidth_constrained_ok`.',
    unsure: 'It depends on the phone, the country and the mobile company. We found no full list. The app names come from T-Mobile in the USA.',
    docs: [
      { title: 'Android docs: satellite networks', url: 'https://developer.android.com/develop/connectivity/satellite/constrained-networks' },
      { title: 'Apple docs: get your app ready for satellite', url: 'https://developer.apple.com/documentation/bundleresources/configuring-your-app-for-ultra-constrained-networks' },
      { title: 'Apple docs: is this network a satellite?', url: 'https://developer.apple.com/documentation/network/nwpath/isultraconstrained' },
    ],
    refs: [
      { title: 'MacRumors: the apps that work by satellite at T-Mobile', url: 'https://www.macrumors.com/2025/10/01/t-mobile-satellite-app-support/' },
      { title: 'KDDI in Japan: tips from building a satellite app', url: 'https://tech-note.kddi.com/n/n735d44b20262?hl=en' },
    ],
    seenIn: ['WhatsApp', 'Google Maps', 'AllTrails', 'AccuWeather', 'X'],
    words: 'satellite direct to cell T-Satellite Starlink ultra constrained network isUltraConstrained NET_CAPABILITY_NOT_BANDWIDTH_CONSTRAINED no signal off grid',
    hidden: true,
    apps: ['travel', 'chat', 'tools'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A phone in the mountains has no signal. A satellite comes into view, a short message flies up to it, and the message gets a tick.',
      draw: (beat) => {
        const found = beat >= 1;
        const sent = beat === 3;
        return (
          <>
            <path d="M202 166 L228 108 L242 132 L252 116 L276 166 Z" fill={C.green} opacity={0.7} />
            <path d="M228 108 L220.5 124.5 L228 120 L236 122 Z" fill={C.onNight} />
            <path d="M200 106 L234 54" stroke={C.blue} strokeWidth={3} strokeDasharray="2 7" strokeLinecap="round" style={{ opacity: found ? 1 : 0, transition: 'opacity .4s' }} />
            <Move x={found ? 0 : 40} y={found ? 0 : -26} show={found} ms={800}>
              <Icon of={Satellite} x={222} y={14} size={40} color={C.blue} />
            </Move>
            <Phone os="android" cx={101}>
              <AppBar title="Hut book" />
              <Block x={10} y={36} w={100} h={16} r={8} fill={found ? C.blue : C.fill} />
              <Words x={60} y={47} size={8} bold middle color={found ? C.on : C.soft}>
                {found ? 'By satellite' : 'No signal'}
              </Words>
              <Block x={28} y={60} w={82} h={24} r={10} fill={C.violet} opacity={sent ? 1 : 0.6} />
              <Words x={37} y={75} size={9} bold color={C.on}>
                We are fine
              </Words>
              <Move show={!sent}>
                <Icon of={Clock} x={99} y={88} size={10} color={C.soft} />
              </Move>
              <Move show={sent} scale={sent ? 1 : 0.4} origin={[104, 93]}>
                <Icon of={Check} x={98} y={87} size={12} color={C.green} weight={3.4} />
              </Move>
            </Phone>
            <Move x={beat < 2 ? 200 : beat === 2 ? 217 : 238} y={beat < 2 ? 106 : beat === 2 ? 80 : 48} show={beat === 2} ms={700}>
              <circle r={10} fill={C.violet} />
              <Lines x={-5} y={-4} w={[10, 6]} gap={5} h={2.5} color={C.on} />
            </Move>
          </>
        );
      },
    },
  },
  {
    id: 'locked-camera',
    name: 'Your camera, from a locked phone',
    what: 'A button on the lock screen opens the camera of your app at once. You take the photo first and unlock the phone later.',
    use: 'A park ranger’s app: a squirrel sits still for two seconds. One press, one photo, and it is in the right list.',
    android: { since: 'Any version', effort: 'native', note: 'Only when people pick your app as their camera app.' },
    ios: { since: 'iOS 18', effort: 'target' },
    how: 'iOS: a **capture extension** in Swift with its own small camera screen, and a button for it, made like a Control Center button. Android: an activity in Kotlin that listens for `STILL_IMAGE_CAMERA_SECURE` and shows on top of the lock screen.',
    trap: 'On iOS this part has no internet and can’t read what your app saved. It only gets 4 KB of settings from your app. On both, never show old photos: anyone can hold a locked phone. Sending the photo has to wait until it is unlocked.',
    unsure: 'Google’s page tells apps how to build it, but not how people pick another camera app for the lock screen. That can differ from phone to phone.',
    docs: [
      { title: 'Apple docs: a camera for the lock screen', url: 'https://developer.apple.com/documentation/lockedcameracapture/creating-a-camera-experience-for-the-lock-screen' },
      { title: 'Apple docs: CameraCaptureIntent', url: 'https://developer.apple.com/documentation/appintents/cameracaptureintent' },
      { title: 'Android docs: the camera on a locked phone', url: 'https://developer.android.com/reference/android/provider/MediaStore#INTENT_ACTION_STILL_IMAGE_CAMERA_SECURE' },
    ],
    refs: [
      { title: 'Apple talk: build a great camera for the lock screen', url: 'https://developer.apple.com/videos/play/wwdc2024/10204/' },
      { title: '9to5Mac: Halide takes photos without unlocking', url: 'https://9to5mac.com/2024/09/16/halide-gets-camera-control-support-also-available-from-lock-screen/' },
      { title: 'TechCrunch: the Snapchat camera on the lock screen', url: 'https://techcrunch.com/2024/10/24/snapchat-brings-camera-shortcut-to-the-iphone-lock-screen' },
    ],
    seenIn: ['Halide', 'Snapchat'],
    words: 'LockedCameraCapture capture extension CameraCaptureIntent lock screen camera Action button Camera Control STILL_IMAGE_CAMERA_SECURE setShowWhenLocked quick launch',
    hidden: true,
    apps: ['social', 'work'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A locked phone with a round squirrel button at the bottom. A tap opens the camera with a squirrel in view. A second tap takes the photo, and the phone is still locked.',
      draw: (beat) => {
        const open = beat >= 2;
        const taken = beat === 3;
        return (
          <>
            <Phone os="ios" view="whole" cx={92} wall="dark" bare>
              <Words x={60} y={72} size={36} bold middle color={C.onNight}>
                9:41
              </Words>
              <circle cx={26} cy={218} r={17} fill={C.onNight} fillOpacity={0.25} />
              <Icon of={Flashlight} x={16} y={208} size={20} color={C.onNight} />
              <circle cx={94} cy={218} r={17} fill={C.amber} />
              <Icon of={Squirrel} x={83} y={207} size={22} color={C.on} />
              <Move show={open} scale={open ? 1 : 0.15} origin={[94, 218]} ms={550}>
                <Block x={0} y={0} w={120} h={250} r={0} fill={C.sky} />
                <path d="M0 150 Q60 122 120 146 V250 H0 Z" fill={C.green} />
                <Icon of={Squirrel} x={30} y={82} size={60} color={C.ink} weight={1.8} />
                <circle cx={60} cy={216} r={19} fill="none" stroke={C.on} strokeWidth={4} />
                <circle cx={60} cy={216} r={13} fill={C.on} />
              </Move>
              <Tap x={96} y={222} on={beat === 1} />
              <Tap x={62} y={220} on={beat === 2} />
            </Phone>
            <Move show={taken} x={taken ? 0 : -60} scale={taken ? 1 : 0.5} origin={[204, 80]} ms={600}>
              <Block x={164} y={34} w={80} h={76} r={6} fill="#fff" line={C.line} />
              <Block x={170} y={40} w={68} h={52} r={3} fill={C.sky} />
              <path d="M170 82 Q204 68 238 80 V92 H170 Z" fill={C.green} />
              <Icon of={Squirrel} x={187} y={46} size={34} color={C.ink} />
            </Move>
            <Icon of={Lock} x={164} y={128} size={18} color={C.soft} />
            <Tag x={188} y={141}>
              {open ? 'Still locked' : 'Locked'}
            </Tag>
          </>
        );
      },
    },
  },
  {
    id: 'join-wifi',
    name: 'Join a Wi-Fi from inside your app',
    what: 'Your app knows the name and the password of a Wi-Fi. The phone asks “Join?”, one tap, and you are in. Nobody types a password.',
    use: 'A bird box with a camera has its own small Wi-Fi. The app joins it, and you see the chicks in the nest.',
    android: { since: 'Any version', effort: 'library', note: 'From Android 10 the phone asks the person first.' },
    ios: { since: 'Any version', effort: 'library', note: 'The phone always asks first.' },
    how: '`react-native-wifi-reborn`: `connectToProtectedSSID` with the name and the password. iOS needs the “Hotspot Configuration” switch in Xcode. For a Wi-Fi with internet on Android, use its `suggestWifiNetwork`: then the phone picks the moment.',
    trap: 'On Android 10 and newer, the normal call is for things like a camera: it gives no internet, also not to your app. The library also wants the location permission. When people delete your app, an iPhone forgets the Wi-Fi too.',
    docs: [
      { title: 'Apple docs: NEHotspotConfigurationManager', url: 'https://developer.apple.com/documentation/networkextension/nehotspotconfigurationmanager' },
      { title: 'Android docs: join the Wi-Fi of a thing', url: 'https://developer.android.com/develop/connectivity/wifi/wifi-bootstrap' },
      { title: 'Android docs: suggest a Wi-Fi with internet', url: 'https://developer.android.com/develop/connectivity/wifi/wifi-suggest' },
      { title: 'react-native-wifi-reborn', url: 'https://github.com/JuanSeBestia/react-native-wifi-reborn' },
    ],
    refs: [
      { title: 'GoPro help: the app asks to join the Wi-Fi of the camera', url: 'https://community.gopro.com/s/article/GoPro-Quik-How-To-Pair-Your-Camera?language=en_US' },
      { title: 'Insta360 forum: what the question looks like on an iPhone', url: 'https://forums.insta360.com/section/14/post/5738/' },
    ],
    seenIn: ['GoPro Quik', 'Insta360'],
    words: 'connect Wi-Fi wifi hotspot SSID password NEHotspotConfiguration WifiNetworkSpecifier WifiNetworkSuggestion camera setup IoT guest network',
    hidden: true,
    apps: ['media', 'home', 'travel'],
    variants: [
      { name: 'The Wi-Fi of a thing', about: 'A camera, a drone or a new lamp makes its own small Wi-Fi. You join for a short time to get photos or set it up.' },
      { name: 'A Wi-Fi with internet', about: 'A hotel, a gym or an office. The app brings the password, and the phone joins when it is near.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A camera on a bird box sends out its own Wi-Fi. The phone asks to join it, a finger taps Join, and the bird in the box shows on the phone.',
      draw: (beat) => {
        const asks = beat === 1;
        const joined = beat >= 2;
        return (
          <>
            <Icon of={Wifi} x={24} y={22} size={32} color={joined ? C.green : C.soft} weight={2.6} />
            <path d="M6 94 L40 60 L74 94 Z" fill={C.rose} />
            <Block x={13} y={94} w={54} h={66} r={4} fill={C.amber} />
            <circle cx={40} cy={127} r={18} fill={C.night} />
            <Icon of={Bird} x={28} y={115} size={24} color={C.onNight} />
            <Icon of={Cctv} x={31} y={73} size={18} color={C.on} />
            <Phone os="android" cx={179}>
              <AppBar title="Bird box" />
              <Move show={!joined}>
                <Block x={10} y={37} w={100} h={36} r={7} />
                <Icon of={Bird} x={50} y={45} size={20} color={C.soft} />
                <Button x={10} y={80} w={100} h={19} label="Look inside" size={9} />
              </Move>
              <Move show={joined} scale={joined ? 1 : 0.8} origin={[60, 67]}>
                <Block x={10} y={36} w={100} h={62} r={8} fill={C.night} />
                <Move x={beat === 3 ? 12 : 0} rotate={beat === 3 ? 8 : 0} origin={[56, 68]}>
                  <Icon of={Bird} x={35} y={47} size={42} color={C.amber} />
                </Move>
                <circle cx={18} cy={45} r={3} fill={C.rose} />
                <Words x={24} y={48} size={7.5} bold color={C.onNight}>
                  Live
                </Words>
              </Move>
              <Move show={asks} y={asks ? 0 : 20}>
                <rect width={120} height={250} fill={C.ink} opacity={0.3} />
                <Block x={7} y={29} w={106} h={68} r={11} fill={C.paper} line={C.line} />
                <Words x={60} y={46} size={9} bold middle>
                  Join this Wi-Fi?
                </Words>
                <Words x={60} y={60} size={8.5} color={C.soft} middle>
                  Bird box 7
                </Words>
                <Button x={13} y={70} w={44} h={19} label="No" size={9} fill={C.fill} color={C.ink} />
                <Button x={63} y={70} w={44} h={19} label="Join" size={9} />
              </Move>
              <Tap x={102} y={92} on={beat === 0} />
              <Tap x={101} y={85} on={asks} />
            </Phone>
          </>
        );
      },
    },
  },
  {
    id: 'camera-button',
    name: 'Take the photo with a side button',
    what: 'While your camera is open, a press on a volume button takes the photo. On newer iPhones the camera button on the side does it too.',
    use: 'A winter animals app: with thick gloves on, one press on the side takes the photo before the rabbit runs off.',
    android: { since: 'Any version', effort: 'native' },
    ios: { since: 'iOS 17.2', effort: 'native', note: 'The Camera Control button is on iPhone 16 and newer models that have it. Clicks on some AirPods work from iOS 26.' },
    how: 'iOS: a small native view with `AVCaptureEventInteraction`. Android: catch the volume keys in `onKeyDown` of `MainActivity`. Both tell JS “take it now”, and `react-native-vision-camera` takes the photo.',
    trap: 'Only for taking photos and videos: iOS sends the presses only while your camera runs. If you catch a press and do nothing, the button feels broken. On Android, give the volume keys back when the camera page closes.',
    unsure: 'We found no maintained React Native library for this. The docs of `expo-camera` don’t name these buttons.',
    docs: [
      { title: 'Apple docs: AVCaptureEventInteraction', url: 'https://developer.apple.com/documentation/avkit/avcaptureeventinteraction' },
      { title: 'Apple docs: sliders for the Camera Control button', url: 'https://developer.apple.com/documentation/avfoundation/avcapturecontrol' },
      { title: 'Android docs: KeyEvent', url: 'https://developer.android.com/reference/android/view/KeyEvent' },
    ],
    refs: [
      { title: 'Apple talk: buttons and AirPods that take the photo', url: 'https://developer.apple.com/videos/play/wwdc2025/253/' },
      { title: 'Halide: volume buttons, the wish number one', url: 'https://www.lux.camera/halide-1-1-better-faster-stronger/' },
      { title: 'iDownloadBlog: focus and light on the button in Halide', url: 'https://www.idownloadblog.com/2024/10/01/halide-camera-control-button-exposure-gain-focus-iphone-16/' },
      { title: 'Newsweek: volume buttons in Instagram and Snapchat', url: 'https://www.newsweek.com/your-iphones-volume-buttons-are-more-just-sound-1827096' },
    ],
    seenIn: ['Halide', 'Instagram', 'Snapchat'],
    words: 'volume button shutter hardware button Camera Control AVCaptureEventInteraction onCameraCaptureEvent AVCaptureControl KEYCODE_VOLUME_DOWN AirPods remote',
    hidden: true,
    apps: ['social', 'tools'],
    variants: [
      { name: 'Volume buttons', about: 'Up or down takes the photo. Every phone has them, and many people try it by themselves.' },
      { name: 'Slide on the camera button', about: 'A light press and a slide change the zoom or the light. You choose what it changes. Needs iOS 18.', only: 'ios' },
      { name: 'A click on the AirPods', about: 'The phone stands far away and you click your ear. Good for group photos. Needs iOS 26 and newer AirPods.', only: 'ios' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A rabbit sits in the snow on a camera screen. A finger presses the button on the side of the phone, the screen flashes, and a small photo of the rabbit lands in the corner.',
      draw: (beat) => {
        const pressed = beat === 1 || beat === 2;
        const taken = beat >= 2;
        return (
          <>
            <Move x={pressed ? -5 : 0} ms={200}>
              <Block x={208} y={62} w={11} h={42} r={4} fill={C.amber} />
            </Move>
            <Phone os="ios" cx={114} bare>
              <Block x={0} y={0} w={120} h={250} r={0} fill={C.sky} />
              <path d="M0 74 Q40 58 78 70 T120 64 V250 H0 Z" fill={C.onNight} />
              <Icon of={Rabbit} x={42} y={26} size={52} color={C.night} weight={1.9} />
              <Corners x={36} y={20} w={64} h={62} color={pressed ? C.amber : C.night} s={11} width={2.6} />
              <rect width={120} height={250} fill="#fff" opacity={beat === 2 ? 0.45 : 0} style={{ transition: 'opacity .2s' }} />
              <Move show={taken} scale={taken ? 1 : 2} origin={[24, 86]} ms={500}>
                <Block x={5} y={73} w={30} h={30} r={4} fill="#fff" line={C.line} />
                <Block x={8} y={76} w={24} h={24} r={2} fill={C.sky} />
                <Icon of={Rabbit} x={11.5} y={79} size={17} color={C.night} />
              </Move>
            </Phone>
            <Move x={pressed ? 0 : 14} show={beat < 3} ms={250}>
              <circle cx={224} cy={83} r={16} fill={C.ink} opacity={0.18} />
              <circle cx={224} cy={83} r={9} fill={C.ink} opacity={0.6} stroke={C.paper} strokeWidth={1.5} />
            </Move>
            <Words x={244} y={132} size={12} bold middle>
              {['', 'Press', 'Click!', 'Got it'][beat]}
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'wallet-id',
    name: 'Show the ID from the phone’s wallet',
    what: 'The app asks “older than 18?”. The phone shows what it will share, you say yes with your face, and nobody takes a photo of a card.',
    use: 'A go-kart track: the app learns only that you are old enough to drive. Your birthday and address stay in the wallet.',
    android: { since: 'Android 9', effort: 'native', note: 'The ID must be in Google Wallet.' },
    ios: { since: 'iOS 16', effort: 'native', note: 'Each kind of ID needs its own version: from iOS 16.5 for many US states to iOS 26.1 for a US passport.' },
    how: 'iOS: `PKIdentityRequest`, also called **Verify with Wallet**. Android: Credential Manager with `GetDigitalCredentialOption`. The answer is locked. **Your server** opens it and checks that it is real, never the app.',
    trap: 'Apple must say yes first, for each piece of data you ask for. On Android you sign up with Google. Few people have such an ID: Apple lists some US states, Puerto Rico, US passports and Japan. So always keep a second way.',
    unsure: 'We found no maintained React Native library that asks for an ID. In Google’s guide, the Android library still had a beta number in December 2026.',
    docs: [
      { title: 'Apple: get started with Verify with Wallet', url: 'https://developer.apple.com/wallet/get-started-with-verify-with-wallet/index.html' },
      { title: 'Apple docs: PKIdentityRequest', url: 'https://developer.apple.com/documentation/passkit/pkidentityrequest' },
      { title: 'Google docs: ask for an ID from Google Wallet', url: 'https://developers.google.com/wallet/identity/verify/accepting-ids-from-wallet-online' },
    ],
    refs: [
      { title: 'Uber: how its apps ask for the ID in the wallet', url: 'https://www.uber.com/us/en/blog/scaling-verify-wallet/' },
      { title: 'Apple news: the ID in the wallet, also inside apps', url: 'https://www.apple.com/newsroom/2024/09/apple-brings-california-drivers-licenses-and-state-ids-to-apple-wallet/' },
      { title: 'Apple help: what an ID in the wallet shares', url: 'https://support.apple.com/en-us/118260' },
    ],
    seenIn: ['Uber', 'Uber Eats'],
    words: 'Verify with Wallet digital ID mobile driver’s license mDL mdoc age check over 18 KYC identity PKIdentityRequest Digital Credentials Credential Manager passport',
    hidden: true,
    apps: ['rides', 'food', 'travel', 'money'],
    variants: [
      { name: 'Only “old enough”', about: 'You get yes or no for an age, like 18 or 21. No name and no birthday. Best for most apps.' },
      { name: 'Who you are', about: 'Name, address, photo or the right to drive. For renting a car or opening a bank account. Ask only for what you need.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A go-kart app asks for an age check. The phone shows that it will share only “Over 18” from the ID card. A finger taps Share, and the app shows a green tick. The name and the birthday stay locked on the card.',
      draw: (beat) => {
        const sheet = beat === 1 || beat === 2;
        const done = beat === 3;
        return (
          <>
            <Phone os="ios" cx={98}>
              <Move show={!sheet}>
                <AppBar title="Go-karts" />
              </Move>
              <Move show={beat === 0}>
                <Lines x={11} y={42} w={[92, 70]} gap={10} h={5} />
                <Button x={10} y={68} w={100} h={20} label="Check my age" size={9} />
              </Move>
              <Move show={done} scale={done ? 1 : 0.5} origin={[60, 66]}>
                <circle cx={60} cy={58} r={18} fill={C.green} />
                <Icon of={Check} x={47} y={45} size={26} color={C.on} weight={3} />
                <Words x={60} y={93} size={11} bold middle>
                  Ready to race
                </Words>
              </Move>
              <Move show={sheet} y={sheet ? 0 : 60}>
                <rect width={120} height={250} fill={C.ink} opacity={0.3} />
                <Block x={5} y={24} w={110} h={150} r={12} fill={C.paper} line={C.line} />
                <Words x={60} y={39} size={9} bold middle>
                  Share from your ID?
                </Words>
                <Block x={12} y={46} w={96} h={20} r={6} />
                <Icon of={Check} x={17} y={50} size={12} color={C.green} weight={3} />
                <Words x={34} y={59.5} size={9.5} bold>
                  Over 18
                </Words>
                <Button x={12} y={73} w={96} h={20} label={beat === 2 ? '' : 'Share'} size={9} />
                <Move show={beat === 2}>
                  <Icon of={ScanFace} x={52} y={75} size={16} color={C.on} />
                </Move>
              </Move>
              <Tap x={106} y={84} on={beat === 0} />
              <Tap x={92} y={85} on={beat === 1} />
            </Phone>
            <Block x={199} y={42} w={74} h={98} r={8} fill={C.paper} line={C.line} />
            <Block x={199} y={42} w={74} h={14} r={6} fill={C.violet} />
            <Face x={215} y={74} r={10} fill={C.violet} />
            {[0, 1].map((i) => (
              <g key={i}>
                <Lines x={i ? 206 : 231} y={i ? 94 : 72} w={[i ? 44 : 22]} h={5} />
                <Icon of={Lock} x={258} y={i ? 91 : 69} size={10} color={C.soft} />
              </g>
            ))}
            <Block x={204} y={109} w={64} h={22} r={6} fill={beat >= 1 ? C.green : C.fill} />
            <Words x={236} y={124} size={11} bold middle color={beat >= 1 ? C.on : C.ink}>
              Over 18
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'raise-to-listen',
    name: 'Hold it to your ear to listen in private',
    what: 'A voice message plays out loud. Lift the phone to your ear: now only you hear it, and the screen goes dark.',
    use: 'A babysitter app: the baby sleeps at last, so you lift the phone to your ear and hear the message from the parents.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: 'In Apple’s own app it does not work on iPhone Duo.' },
    how: '`react-native-incall-manager` is made for calls: near your ear it turns the screen off, moves the sound to the ear speaker and sends `Proximity` with `isNear`. `expo-audio` can move the sound too, with `shouldRouteThroughEarpiece`.',
    trap: 'Switch the sensor off when the message ends, or a finger near the top makes the screen black. Leave the sound alone when headphones are on. On iOS, `shouldRouteThroughEarpiece` works only together with `allowsRecording`.',
    unsure: 'The page of `react-native-incall-manager` doesn’t say if it is ready for the New Architecture. Its last version is from September 2026. Try it early.',
    docs: [
      { title: 'react-native-incall-manager', url: 'https://github.com/react-native-webrtc/react-native-incall-manager' },
      { title: 'Expo docs: audio', url: 'https://docs.expo.dev/versions/latest/sdk/audio/' },
      { title: 'Apple docs: proximity monitoring', url: 'https://developer.apple.com/documentation/uikit/uidevice/isproximitymonitoringenabled' },
      { title: 'Android reference: screen off when near', url: 'https://developer.android.com/reference/android/os/PowerManager#PROXIMITY_SCREEN_OFF_WAKE_LOCK' },
    ],
    refs: [
      { title: 'WhatsApp help: play a voice message at your ear', url: 'https://faq.whatsapp.com/1165411581043811/?cms_platform=iphone' },
      { title: 'Apple: Raise to Listen in Messages', url: 'https://support.apple.com/en-my/guide/iphone/iph2e42d3117/ios' },
      { title: 'Telegram: the words of its two settings', url: 'https://translations.telegram.org/screenshots/13023/phrase/RaiseToListenInfo' },
    ],
    seenIn: ['WhatsApp', 'Telegram', 'Apple Messages'],
    words: 'proximity sensor earpiece raise to listen raise to speak voice message ear speaker receiver loudspeaker isProximityMonitoringEnabled PROXIMITY_SCREEN_OFF_WAKE_LOCK',
    hidden: true,
    apps: ['chat'],
    variants: [
      { name: 'The sound moves to your ear', about: 'You press play first. Near the ear it is private, away from the head it is loud. WhatsApp does it.' },
      { name: 'Lifting it starts the message', about: 'No tap at all: lift the phone, and the new message plays. Let people switch this off.' },
      { name: 'Lift it again to answer', about: 'After the message, lower the phone and lift it once more: now it records. Say so with a short tone.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A phone plays a voice message out loud, with big sound waves. The person lifts it to the ear. The screen goes dark and only small waves go into the ear.',
      draw: (beat) => {
        const near = beat === 1 || beat === 2;
        const quiet = beat === 2;
        return (
          <>
            <path d="M126 180 C126 146 158 134 190 134 C222 134 254 146 254 180 Z" fill={C.blue} />
            <Block x={178} y={108} w={24} h={34} r={8} fill={C.amber} />
            <circle cx={150} cy={78} r={10} fill={C.amber} />
            <circle cx={230} cy={78} r={10} fill={C.amber} />
            <circle cx={190} cy={76} r={40} fill={C.amber} />
            <path d="M150 70 C150 26 230 26 230 70 C214 50 166 50 150 70 Z" fill={C.ink} />
            <circle cx={176} cy={78} r={3.5} fill={C.ink} />
            <circle cx={204} cy={78} r={3.5} fill={C.ink} />
            <path d={quiet ? 'M176 94 Q190 106 204 94' : 'M180 97 H200'} fill="none" stroke={C.ink} strokeWidth={3} strokeLinecap="round" />
            <Move x={near ? 74 : 0} y={near ? -14 : 0} rotate={near ? 8 : 0} origin={[56, 100]} ms={700}>
              <Block x={34} y={58} w={48} h={90} r={10} fill={C.ink} />
              <Block x={38} y={62} w={40} h={82} r={7} fill={quiet ? C.night : C.paper} />
              <Move show={!quiet}>
                <Block x={42} y={90} w={32} h={20} r={8} fill={C.green} />
                {[5, 10, 7, 12, 6].map((h, i) => (
                  <Block key={i} x={47 + i * 5} y={100 - h / 2} w={2.6} h={h} r={1.3} fill={C.on} />
                ))}
              </Move>
            </Move>
            <Move show={!near} scale={near ? 0.4 : 1} origin={[58, 50]}>
              {[12, 22, 32].map((r) => (
                <path key={r} d={`M${58 - r} ${50 - r * 0.35} A${r * 1.1} ${r * 1.1} 0 0 1 ${58 + r} ${50 - r * 0.35}`} fill="none" stroke={C.green} strokeWidth={4} strokeLinecap="round" />
              ))}
            </Move>
            <Words x={56} y={170} size={11} bold middle>
              {near ? (quiet ? 'Only for you' : '') : 'Out loud'}
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'install-esim',
    name: 'Internet for a trip, set up in the app',
    what: 'You buy data for a trip in the app. The phone asks if it may add an **eSIM**, a SIM card without a card, and you are done.',
    use: 'A ferry app for island trips: with the ticket you also get internet for the islands, set up before the boat leaves.',
    android: { since: 'Android 9', effort: 'library', note: 'Only phones with an eSIM chip, and not every model.' },
    ios: { since: 'iOS 17.4', effort: 'js', note: 'From iPhone XS on. A link opens Apple’s own page for it.' },
    how: 'A company that sells eSIMs gives you a code for each person. iPhone: `Linking.openURL` with that code behind `esimsetup.apple.com/esim_qrcode_provisioning?carddata=`. Android: `expo-esim-provisioning` opens the phone’s own eSIM page.',
    trap: 'Setting it up needs internet, so let people do it at home. If the phone can’t do it from an app, show a QR code as plan B. Apple’s page doesn’t bring people back to your app, so ask “Did it work?” when they return.',
    unsure: 'We found no Apple or Google page that explains these links, only Apple’s forum and eSIM sellers. The library had its last release in March 2026, and we could not confirm that it works with React Native 0.89.',
    docs: [
      { title: 'Apple Support: set up an eSIM', url: 'https://support.apple.com/en-us/118669' },
      { title: 'Apple forum: what happens after the link', url: 'https://developer.apple.com/forums/thread/767947' },
      { title: 'Android docs: EuiccManager', url: 'https://developer.android.com/reference/android/telephony/euicc/EuiccManager' },
      { title: 'expo-esim-provisioning on GitHub', url: 'https://github.com/DanielMarkiel/expo-esim-provisioning' },
    ],
    refs: [
      { title: 'Airalo help: “Start installation” on an iPhone', url: 'https://www.airalo.com/help/getting-started-with-airalo/E8DFWD88SHUX/how-do-i-install-an-esim-on-my-ios-device/3Z7U0CAC64GF' },
      { title: 'Airalo help: the same on Android', url: 'https://www.airalo.com/help/getting-started-with-airalo/E8DFWD88SHUX/how-do-i-install-and-start-using-an-esim-on-my-android-device/4SGRQMOETA5F' },
      { title: 'eSIM Access: how Apple’s link works', url: 'https://esimaccess.com/new-apple-universal-link-for-esim-install/' },
    ],
    seenIn: ['Airalo'],
    words: 'eSIM SIM card travel data roaming LPA SM-DP+ activation code EuiccManager CTCellularPlanProvisioning esimsetup universal link mobile plan carrier',
    hidden: true,
    apps: ['travel', 'money'],
    variants: [
      { name: 'One tap in the app', about: 'The app gives the code to the phone, and the person only says yes. The nicest way, where the phone can do it.' },
      { name: 'A QR code', about: 'For when the code is on another screen or on paper. Keep it as plan B.' },
      { name: 'Codes to type in', about: 'Two long codes that people copy into Settings. Slow, but it helps when nothing else works.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'An app sells internet for the islands. A finger taps Set up, the phone asks to add the eSIM, a finger taps Add, and the signal bars next to the phone fill up.',
      draw: (beat) => {
        const asks = beat === 1;
        const done = beat >= 2;
        const bars = [0, 0, 2, 4][beat];
        return (
          <>
            <Phone os="ios" cx={98}>
              <AppBar title="Island trip" />
              <Block x={10} y={35} w={100} h={37} r={8} fill={C.violet} />
              <Icon of={Palmtree} x={16} y={41} size={25} color={C.on} />
              <Words x={48} y={51} size={9} bold color={C.on}>
                5 GB
              </Words>
              <Words x={48} y={63} size={8} color={C.on}>
                for 7 days
              </Words>
              <Move show={!done}>
                <Button x={10} y={79} w={100} h={19} label="Set up" size={9} />
              </Move>
              <Move show={done} scale={done ? 1 : 0.6} origin={[60, 88]}>
                <Button x={10} y={79} w={100} h={19} label="Ready for the trip" size={9} fill={C.green} />
              </Move>
              <Move show={asks} y={asks ? 0 : 30}>
                <rect width={120} height={250} fill={C.ink} opacity={0.3} />
                <Block x={7} y={35} w={106} h={66} r={11} fill={C.paper} line={C.line} />
                <Words x={60} y={51} size={9} bold middle>
                  Add this eSIM?
                </Words>
                <Words x={60} y={65} size={8.5} color={C.soft} middle>
                  Island trip, 5 GB
                </Words>
                <Button x={13} y={75} w={44} h={19} label="No" size={9} fill={C.fill} color={C.ink} />
                <Button x={63} y={75} w={44} h={19} label="Add" size={9} />
              </Move>
              <Tap x={100} y={92} on={beat === 0} />
              <Tap x={101} y={90} on={asks} />
            </Phone>
            {[0, 1, 2, 3].map((i) => (
              <Block key={i} x={208 + i * 14} y={92 - i * 14} w={10} h={18 + i * 14} r={3} fill={i < bars ? C.green : C.line} />
            ))}
            <Words x={234} y={130} size={10} bold middle color={done ? C.ink : C.soft}>
              {done ? 'Internet' : 'No internet'}
            </Words>
          </>
        );
      },
    },
  },
];
