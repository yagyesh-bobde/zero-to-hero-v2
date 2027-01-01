import { Camera, Check, ChevronLeft, ChevronsRight, CookingPot, EyeOff, Heart, Leaf, Lock, Mail, Moon, Pause, Pencil, Play, Plus, Share, SkipBack, SkipForward, Sun, TrainFront, Trash2, Zap, Eye, PiggyBank } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { AppBar, Bar, Block, Button, C, Face, Frame, HomeIcons, Icon, Lines, Move, Phone, Photo, SCREEN, Tag, Tap, Words } from '../pic';
import type { Idea } from '../types';

/** One number place of a counter. `at` 9.5 stands halfway between the 9 and the 0 that comes next. */
function Reel({ x, y, at }: { x: number; y: number; at: number }) {
  const id = useId();
  return (
    <g>
      <clipPath id={id}>
        <rect x={x} y={y} width={21} height={36} rx={5} />
      </clipPath>
      <Block x={x} y={y} w={21} h={36} r={5} />
      <g clipPath={`url(#${id})`}>
        <Move y={-at * 32} ms={700}>
          {Array.from({ length: 14 }, (_, n) => (
            <Words key={n} x={x + 10.5} y={y + 28 + n * 32} size={28} bold middle>
              {n % 10}
            </Words>
          ))}
        </Move>
      </g>
    </g>
  );
}

/** Curved lines on both sides of a phone: it buzzes. `power` 0 is still, 3 is strong. */
function Buzz({ cx = 140, half = 98, y = 88, power }: { cx?: number; half?: number; y?: number; power: number }) {
  return (
    <g fill="none" stroke={C.amber} strokeWidth={3.5} strokeLinecap="round">
      {[1, 2, 3].map((n) => {
        const tall = 6 + n * 7;
        const out = half + n * 9;
        return (
          <Move key={n} show={power >= n} ms={200}>
            <path d={`M${cx - out} ${y - tall} q -7 ${tall} 0 ${tall * 2}`} />
            <path d={`M${cx + out} ${y - tall} q 7 ${tall} 0 ${tall * 2}`} />
          </Move>
        );
      })}
    </g>
  );
}
/** Shows its children only inside a rounded box. */
function Clip({ x, y, w, h, r = 6, children }: { x: number; y: number; w: number; h: number; r?: number; children: ReactNode }) {
  const id = useId();
  return (
    <g>
      <clipPath id={id}>
        <rect x={x} y={y} width={w} height={h} rx={r} />
      </clipPath>
      <g clipPath={`url(#${id})`}>{children}</g>
    </g>
  );
}
const page = <Block x={0} y={0} w={SCREEN.w} h={SCREEN.h} r={0} fill={C.paper} />;

/** The posters that scroll under the glass bar. */
const posters = (
  <g>
    {[C.rose, C.amber, C.violet, C.green, C.blue, C.rose, C.amber, C.green].map((fill, i) => (
      <g key={i}>
        <Block x={8 + (i % 2) * 54} y={136 + Math.floor(i / 2) * 46} w={50} h={42} r={7} fill={fill} />
        <circle cx={33 + (i % 2) * 54} cy={157 + Math.floor(i / 2) * 46} r={10} fill={C.on} opacity={0.75} />
      </g>
    ))}
  </g>
);

/** Dots of a page that turns to dust: 15 by 8. */
const DUST = Array.from({ length: 120 }, (_, i) => ({ col: i % 15, row: Math.floor(i / 15), up: ((i * 37) % 23) + 6, side: ((i * 53) % 29) + 8 }));
/** One line of a pen that presses harder and softer. */
const INK = Array.from({ length: 90 }, (_, i) => {
  const t = i / 89;
  return { x: 24 + t * 150, y: 72 + Math.sin(t * 9.5) * 30 * (1 - t * 0.35), r: 1.1 + 5 * Math.sin(t * Math.PI) ** 2 };
});
const SWELL = [5, 8, 13, 20, 26, 28, 26, 20, 13, 8, 5];

export const ideas: Idea[] = [
  {
    id: 'haptics',
    name: 'Small taps you can feel',
    what: 'The phone gives a tiny, short knock in your hand. It is much finer than the buzz of a call.',
    use: 'An egg timer clicks once for every minute you turn, like a real kitchen timer.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: 'iPhones only. An iPad has no motor for it.' },
    how: '`react-native-haptic-feedback`, or `expo-haptics` if you use Expo. You call it with a name, like “light” or “success”.',
    trap: 'Too many taps get annoying fast. People can turn them off, and an iPhone skips them in Low Power Mode, while the camera is on and while you dictate. So never let a tap be the only sign that something worked.',
    makers: 'Android phones have different motors. The same tap can feel sharp on one phone and soft on another.',
    docs: [
      { title: 'Android docs: add haptic feedback', url: 'https://developer.android.com/develop/ui/views/haptics/haptic-feedback' },
      { title: 'Apple docs: playing haptics', url: 'https://developer.apple.com/design/human-interface-guidelines/playing-haptics' },
      { title: 'Expo docs: Haptics', url: 'https://docs.expo.dev/versions/latest/sdk/haptics/' },
    ],
    refs: [
      { title: 'Apple: the big checkbox of (Not Boring) Habits', url: 'https://developer.apple.com/news/?id=9ab1g4r3' },
      { title: 'Apple Design Awards 2022: playful haptics', url: 'https://www.apple.com/newsroom/2022/06/apple-announces-winners-of-the-2022-apple-design-awards/' },
    ],
    seenIn: ['(Not Boring) Habits'],
    words: 'haptic feedback vibration Taptic Engine UIImpactFeedbackGenerator HapticFeedbackConstants performHapticFeedback',
    apps: ['money', 'games', 'chat'],
    variants: [
      { name: 'A knock: light, medium or heavy', about: 'A tap with weight, for a thing that lands or snaps into place. Pick heavier for bigger things.' },
      { name: 'A tiny tick while you choose', about: 'A very small tick for each step of a wheel or a slider. Use it while something changes, not when it is done.' },
      { name: 'Success, warning or error', about: 'A short rhythm that says how something ended, like a payment that went through or failed.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A finger turns the wheel of an egg timer. At every minute, small lines beside the phone show a short knock.',
      draw: (beat) => (
        <>
          <Buzz power={beat === 0 ? 0 : beat === 2 ? 2 : 1} />
          <Move x={beat === 0 ? 0 : beat % 2 ? -1.5 : 1.5} ms={90}>
            <Phone os="ios">
              <AppBar title="Egg timer" />
              <Block x={14} y={57} w={92} h={22} r={8} />
              <Clip x={14} y={36} w={92} h={64}>
                <Move y={-beat * 22} ms={260}>
                  {[4, 5, 6, 7, 8, 9].map((minute, i) => (
                    <Words key={minute} x={60} y={50.5 + i * 22} size={i === beat + 1 ? 14 : 11} bold={i === beat + 1} color={i === beat + 1 ? C.ink : C.soft} middle>
                      {`${minute} min`}
                    </Words>
                  ))}
                </Move>
              </Clip>
              <Move y={-beat * 6}>
                <Tap x={98} y={82} on />
              </Move>
            </Phone>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'haptic-patterns',
    name: 'A vibration you design yourself',
    what: 'You draw the feeling: soft, then strong, then soft again. A heartbeat, rain, a spring.',
    use: 'A breathing app swells in your hand while you breathe in. You can keep your eyes closed.',
    android: { since: 'Android 8', effort: 'library', note: 'Finer from Android 11. Smooth waves need Android 16 and the right motor.' },
    ios: { since: 'Any version', effort: 'library', note: 'iPhones only.' },
    how: '`react-native-pulsar` plays patterns you write in JS, and can follow a finger live. `react-native-haptic-feedback` can play a list of taps too.',
    trap: 'You can’t judge it on a simulator or in a video. Try it on real phones, also on a cheap one. Ask the library what the phone can do, and have a simple tap ready.',
    makers: 'The motor decides. The Android docs say to check what a phone supports before you play an advanced effect.',
    docs: [
      { title: 'Android docs: custom haptic effects', url: 'https://developer.android.com/develop/ui/views/haptics/custom-haptic-effects' },
      { title: 'Apple docs: Core Haptics', url: 'https://developer.apple.com/documentation/corehaptics' },
      { title: 'Pulsar for React Native', url: 'https://docs.swmansion.com/pulsar/sdk/react-native/' },
    ],
    words: 'Core Haptics AHAP CHHapticEngine VibrationEffect composition envelope primitives pattern',
    hidden: true,
    apps: ['games', 'fitness'],
    picture: {
      beats: 4,
      still: 2,
      ms: 900,
      alt: 'A circle grows and shrinks with your breath. Below it a wave plays, and the phone buzzes stronger and softer with it.',
      draw: (beat) => {
        const power = [0, 1, 3, 1][beat];
        const played = [0, 4, 7, 11][beat];
        return (
          <>
            <Buzz power={power} />
            <Phone os="android" wall="dark">
              <Move scale={[0.55, 0.8, 1.15, 0.75][beat]} origin={[60, 44]} ms={800}>
                <circle cx={60} cy={44} r={21} fill={C.violet} opacity={0.45} />
                <circle cx={60} cy={44} r={14} fill={C.violet} />
              </Move>
              {SWELL.map((h, i) => (
                <Block key={i} x={12.5 + i * 8.8} y={86 - h / 2} w={5} h={h} r={2.5} fill={i < played ? C.amber : C.onNight} opacity={i < played ? 1 : 0.3} />
              ))}
            </Phone>
          </>
        );
      },
    },
  },
  {
    id: 'picture-in-picture',
    name: 'A video that floats over other apps',
    what: 'You leave the app and the video shrinks into a small window. It keeps playing on top of everything.',
    use: 'A guitar lesson keeps playing in the corner while you look up the chords in your notes.',
    android: { since: 'Android 8', effort: 'library', note: 'Smoother from Android 12. Phones with little memory may not have it.' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-video` with `enterPictureInPictureOnLeave`, or `expo-video`. Android also needs one line in the manifest. iOS needs the background audio setting.',
    trap: 'On Android your whole screen shrinks, not only the video: hide your buttons and text. Apple may reject an app that starts the small window when nobody asked. By itself is fine only for the main video.',
    docs: [
      { title: 'Android docs: picture-in-picture', url: 'https://developer.android.com/develop/ui/views/picture-in-picture' },
      { title: 'Apple docs: picture in picture in your own player', url: 'https://developer.apple.com/documentation/avkit/adopting-picture-in-picture-in-a-custom-player' },
      { title: 'Expo docs: Video', url: 'https://docs.expo.dev/versions/latest/sdk/video/' },
    ],
    refs: [
      { title: 'YouTube help: the small player over other apps', url: 'https://support.google.com/youtube/answer/7552722' },
      { title: 'Apple help: move, resize and hide the small video', url: 'https://support.apple.com/guide/iphone/multitask-with-picture-in-picture-iphcc3587b5d/ios' },
    ],
    seenIn: ['YouTube', 'FaceTime'],
    words: 'PiP picture in picture AVPictureInPictureController enterPictureInPictureMode floating window',
    apps: ['media', 'chat'],
    variants: [
      { name: 'A film or a lesson', about: 'The video keeps playing small, with play and pause. People can drag it to a corner or make it bigger.' },
      { name: 'A video call', about: 'The other person stays in the small window while you look at something else. On iOS it is its own kind, from iOS 15.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A video fills an app. The app closes, and the video goes on in a small window above the home screen.',
      draw: (beat) => {
        const small = beat >= 2;
        return (
          <Phone os="ios" wall="dark">
            <HomeIcons y={22} rows={3} />
            <Move show={!small}>
              <Block x={0} y={0} w={SCREEN.w} h={SCREEN.h} r={0} fill={C.night} />
              <Lines x={10} y={90} w={[70, 48]} color={C.onNight} />
            </Move>
            <Move x={small ? (beat === 3 ? 6 : 52) : 0} y={small ? (beat === 3 ? 24 : 60) : 18} scale={small ? 0.52 : 1} ms={600}>
              <Photo x={0} y={0} w={120} h={66} r={small ? 10 : 0} />
              <Block x={0} y={0} w={120} h={66} r={small ? 10 : 0} fill="none" line={small ? C.onNight : 'none'} strokeWidth={2} />
              <circle cx={60} cy={33} r={12} fill={C.night} opacity={0.75} />
              <Icon of={Play} x={54.5} y={27} size={12} color={C.onNight} />
              <Bar x={8} y={57} w={104} value={0.25 + beat * 0.15} fill={C.rose} track={C.onNight} />
            </Move>
            <Move y={beat === 1 ? -14 : 0}>
              <Tap x={60} y={98} on={beat === 1} />
            </Move>
            <Tap x={40} y={42} on={beat === 3} />
          </Phone>
        );
      },
    },
  },
  {
    id: 'shared-element',
    name: 'A photo that grows into the next page',
    what: 'You tap a small photo. The same photo flies to its place on the next page and gets big.',
    use: 'A plant shop: the little fern in the list grows into the big photo on its own page.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: 'iOS 18 has its own zoom, which you can grab with a finger.' },
    how: 'Reanimated 4.8: give both photos the same `sharedTransitionTag`, and wrap each screen in a `SharedTransitionBoundary`. Expo SDK 58 still brings 4.7, where you must switch it on with a flag. Apple’s own zoom: `Link.AppleZoom` in Expo Router (alpha).',
    trap: 'Both photos must be there when the page changes. If the next page still loads its data, nothing flies. On Android it also can’t fly into a `Modal`.',
    docs: [
      { title: 'Reanimated docs: shared element transitions', url: 'https://docs.swmansion.com/react-native-reanimated/docs/shared-element-transitions/overview/' },
      { title: 'Apple docs: fluid transitions', url: 'https://developer.apple.com/documentation/uikit/enhancing-your-app-with-fluid-transitions' },
      { title: 'Expo docs: zoom transition', url: 'https://docs.expo.dev/router/advanced/zoom-transition/' },
    ],
    words: 'shared element transition hero animation zoom sharedTransitionTag SharedTransitionBoundary',
    apps: ['shopping', 'social'],
    variants: [
      { name: 'A photo that flies to its place', about: 'Reanimated moves the photo from the list to its place on the next page. Works on both phones.' },
      { name: 'Apple’s zoom you can pull back', about: 'The whole page grows out of the photo, and you can drag it back down with a finger. From iOS 18.', only: 'ios' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A finger taps one of four small photos. It grows and moves up until it is the big photo of the next page.',
      draw: (beat) => (
        <Phone os="android">
          <Move show={beat < 3}>
            <AppBar title="Plants" />
            {[0, 1, 2, 3].map((i) => (
              <g key={i}>
                {i !== 1 && <Photo x={8 + (i % 2) * 54} y={35 + Math.floor(i / 2) * 41} w={50} h={27.5} sky={[C.amber, C.sky, C.violet, C.sky][i]} />}
                <Lines x={8 + (i % 2) * 54} y={66 + Math.floor(i / 2) * 41} w={[30]} />
              </g>
            ))}
          </Move>
          <Move show={beat === 2}>
            <Block x={0} y={16} w={SCREEN.w} h={SCREEN.h} r={0} fill={C.paper} opacity={0.68} />
          </Move>
          <Move show={beat === 3}>
            <Words x={10} y={92} size={9} bold>
              Fern
            </Words>
            <Lines x={10} y={97} w={[88]} />
          </Move>
          <Move x={beat < 2 ? 62 : beat === 2 ? 26 : 0} y={beat < 2 ? 35 : beat === 2 ? 28 : 17} scale={beat < 2 ? 0.417 : beat === 2 ? 0.74 : 1} ms={700}>
            <Photo x={0} y={0} w={120} h={66} r={beat === 3 ? 0 : 8} />
          </Move>
          <Tap x={87} y={49} on={beat === 1} />
        </Phone>
      ),
    },
  },
  {
    id: 'liquid-glass',
    name: 'Buttons made of glass',
    what: 'A bar or button looks like thick glass. What scrolls behind it shines through and bends at the edge.',
    use: 'A poster shop: the bar at the bottom takes the colours of the posters that slide under it.',
    android: { since: 'Android 13', effort: 'library', note: 'A copy that a library draws. Android has no glass of its own.' },
    ios: { since: 'iOS 26', effort: 'library', note: 'Older versions get a normal view or a blur.' },
    how: 'iOS: `@callstack/liquid-glass`, or `expo-glass-effect` with Expo. Both phones: `@sbaiahmed1/react-native-blur`. Apple’s own bars and menus turn to glass when you build with Xcode 26 or newer.',
    trap: 'Words on glass can be hard to read. People can turn on Reduce Transparency, and then the glass goes away. Use it for a few buttons on top, not for the page itself.',
    docs: [
      { title: 'Apple docs: adopting Liquid Glass', url: 'https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass' },
      { title: 'Expo docs: GlassEffect', url: 'https://docs.expo.dev/versions/latest/sdk/glass-effect/' },
      { title: 'react-native-blur: glass on both phones', url: 'https://sbaiahmed1.github.io/react-native-blur/docs/liquid-glass-view/' },
    ],
    words: 'Liquid Glass UIGlassEffect GlassView blur frosted translucent material BlurView',
    apps: ['media', 'rides', 'tools'],
    variants: [
      { name: 'Regular glass', about: 'Blurs more of what is behind it, so words on it stay readable. The default, for bars and most buttons.' },
      { name: 'Clear glass', about: 'Much more see-through, for buttons that float over photos or video. Words on it are harder to read.' },
      { name: 'Glass with a colour', about: 'A tint in the glass, for the one main button on a bar, like Done.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'Coloured posters scroll under a clear glass bar. Inside the bar they look bigger and bent.',
      draw: (beat) => {
        const y = -beat * 17;
        return (
          <Phone os="ios" view="bottom" bare>
            <Move y={y} ms={900}>
              {posters}
            </Move>
            <Clip x={9} y={208} w={102} h={30} r={15}>
              {page}
              <Move y={y * 1.35} x={-21} ms={900}>
                <g transform="translate(0 -74) scale(1.35)">{posters}</g>
              </Move>
              <Block x={9} y={208} w={102} h={30} r={15} fill={C.paper} opacity={0.42} />
            </Clip>
            <rect x={9.8} y={208.8} width={100.4} height={28.4} rx={14.2} fill="none" stroke={C.onNight} strokeWidth={1.6} opacity={0.9} />
            {[Leaf, Heart, Mail].map((of, i) => (
              <Icon key={i} of={of} x={23 + i * 30} y={216} size={14} />
            ))}
            <Move y={-beat * 9} ms={900}>
              <Tap x={104} y={196} on={beat > 0} />
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'shaders',
    name: 'Effects drawn dot by dot',
    what: 'A tiny program runs for every dot on the screen: water, fire, glitter, paper that turns to dust.',
    use: 'A secret diary: the page you delete turns to dust and blows away.',
    android: { since: 'Any version', effort: 'library', note: 'Version 3 of the library needs Android 8 and Vulkan 1.1, a newer way to draw.' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-skia`. You or your agent write the effect in a small language called **SkSL**. Version 2, which Expo SDK 58 installs, also runs on older Android phones. For heavy 3D or maths: `react-native-webgpu`.',
    trap: 'It runs millions of times per picture, so a heavy effect makes the phone warm and slow. Stop it when nobody sees it. And with version 3, Google Play hides your whole app from phones without Vulkan 1.1.',
    docs: [
      { title: 'Skia docs: shading language', url: 'https://wcandillon.github.io/react-native-skia/docs/shaders/overview/' },
      { title: 'Android docs: AGSL', url: 'https://developer.android.com/develop/ui/views/graphics/agsl' },
      { title: 'Apple docs: Metal', url: 'https://developer.apple.com/documentation/metal' },
    ],
    lesson: 'possible/shaders',
    words: 'shader SkSL GLSL AGSL Metal WebGPU Skia GPU canvas RuntimeEffect dissolve particles',
    apps: ['games', 'social', 'media'],
    picture: {
      beats: 5,
      still: 2,
      ms: 900,
      alt: 'A finger taps the bin. A diary page breaks into small dots that blow away.',
      draw: (beat) => {
        const gone = [0, 0, 8, 15, 15][beat];
        return (
          <Phone os="ios">
            <AppBar title="Diary" />
            <Icon of={Trash2} x={96} y={19} size={12} color={beat ? C.rose : C.soft} />
            <Move show={beat < 3} ms={100}>
              <Block x={12} y={40} w={(15 - gone) * 6} h={53} r={0} fill={C.amber} style={{}} />
            </Move>
            {DUST.map(({ col, row, up, side }, i) => {
              const away = 14 - col < gone;
              const far = away ? Math.min(1.6, 0.35 + (gone - (14 - col)) * 0.09 + (beat === 4 ? 0.7 : 0)) : 0;
              return (
                <Move key={i} x={side * far} y={-up * far} show={beat < 4 && (!away || i % 3 !== 0)} ms={850}>
                  <rect x={12 + col * 6} y={40 + row * 6.6} width={away ? 3.6 : 6.3} height={away ? 3.6 : 6.9} rx={away ? 1.8 : 0} fill={C.amber} />
                </Move>
              );
            })}
            <Clip x={12} y={40} w={gone ? Math.max(0, (15 - gone) * 6) : 90} h={54} r={0}>
              <Words x={19} y={55} size={8} color={C.on} bold>
                Dear diary,
              </Words>
              <Lines x={19} y={63} w={[70, 62, 74]} gap={9} color={C.on} />
            </Clip>
            <Tap x={102} y={25} on={beat === 1} />
          </Phone>
        );
      },
    },
  },
  {
    id: 'models-3d',
    name: 'A 3D thing you can turn around',
    what: 'A real 3D object inside your page, with light and shadow. You turn it with a finger.',
    use: 'A pottery studio lets you look at a mug from all sides before you order it.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-filament` shows a `.glb` file, the usual file for 3D objects. For your own 3D scenes in JS: `react-native-webgpu`, which also works with three.js.',
    trap: 'You need a good 3D file first, and that is often the most work. These files can be big, and drawing them all the time costs battery.',
    docs: [
      { title: 'react-native-filament', url: 'https://github.com/margelo/react-native-filament' },
      { title: 'Filament, the 3D engine from Google', url: 'https://google.github.io/filament/' },
      { title: 'react-native-webgpu', url: 'https://github.com/wcandillon/react-native-webgpu' },
    ],
    words: '3D model glb gltf Filament three.js WebGPU RealityKit SceneKit rotate',
    apps: ['shopping', 'learning', 'games'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A finger drags sideways and a mug turns around: the handle goes behind it and a heart comes to the front.',
      draw: (beat) => {
        const handle = [29, 12, -14, -29][beat];
        const heart = [-19, -11, 0, 13][beat];
        return (
          <Phone os="android">
            <AppBar title="Blue mug" />
            <ellipse cx={60} cy={91} rx={34} ry={5} fill={C.line} opacity={0.7} />
            <Move x={handle} ms={700}>
              <rect x={49} y={47} width={22} height={27} rx={11} fill="none" stroke={C.blue} strokeWidth={6} />
            </Move>
            <path d="M35 40 V80 Q35 90 60 90 Q85 90 85 80 V40 Z" fill={C.blue} />
            <Clip x={35} y={36} w={50} h={54} r={0}>
              <Move x={heart} scale={[0.6, 0.85, 1, 0.8][beat]} origin={[60, 66]} show={beat > 0} ms={700}>
                <Icon of={Heart} x={50} y={56} size={20} color={C.on} weight={3} />
              </Move>
              <path d="M75 40 V88.6 Q85 87 85 80 V40 Z" fill={C.night} opacity={0.25} />
              <rect x={40} y={44} width={4} height={38} rx={2} fill={C.on} opacity={0.45} />
            </Clip>
            <ellipse cx={60} cy={40} rx={25} ry={6} fill={C.night} stroke={C.sky} strokeWidth={2} />
            <Move x={beat * 20} ms={700}>
              <Tap x={28} y={97} on={beat > 0} />
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'context-menu',
    name: 'Hold to peek, with a menu',
    what: 'Hold a row. It lifts up, the rest goes dim, and the phone’s own menu opens under it.',
    use: 'A book club: hold a book to read its first lines, then save or share it. You never leave the list.',
    android: { since: 'Any version', effort: 'library', note: 'A menu, without the peek.' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`@react-native-menu/menu` for the menu. With `shouldOpenOnLongPress` it opens when you hold, not when you tap. For a peek at the next page on iOS: `Link.Preview` in Expo Router.',
    trap: 'Nothing on the screen says that you can hold a row. So everything in this menu must also be somewhere else, for example on the page itself.',
    docs: [
      { title: 'Apple docs: context menus', url: 'https://developer.apple.com/documentation/uikit/adding-context-menus-in-your-app' },
      { title: 'Android docs: menus', url: 'https://developer.android.com/develop/ui/views/components/menus' },
      { title: 'Expo docs: link preview', url: 'https://docs.expo.dev/router/reference/link-preview/' },
    ],
    words: 'context menu long press UIContextMenuInteraction PopupMenu peek and pop preview UIMenu',
    apps: ['chat', 'social', 'work'],
    variants: [
      { name: 'A menu when you hold', about: 'Hold a row and a list of actions opens next to it. Works on both phones.' },
      { name: 'A menu with a peek', about: 'The row grows into a preview of its page, with the menu under it. Tap the preview to open the page.', only: 'ios' },
      { name: 'A menu from a button', about: 'A button with three dots opens the same menu with one tap. Easier to find than a hold, so use it for main actions.' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A finger holds a book in a list. The list goes dim, the first page of the book pops up, and a menu opens under it.',
      draw: (beat) => {
        const open = beat >= 2;
        return (
          <Phone os="ios">
            <AppBar title="Books" />
            {[0, 1, 2].map((i) => (
              <g key={i}>
                <Block x={10} y={36 + i * 24} w={14} h={19} r={2} fill={[C.green, C.rose, C.blue][i]} />
                <Lines x={30} y={41 + i * 24} w={[62, 40]} />
              </g>
            ))}
            <Move show={open}>
              <Block x={0} y={0} w={SCREEN.w} h={SCREEN.h} r={0} fill={C.night} opacity={0.72} />
            </Move>
            <Move show={open} scale={open ? 1 : 0.4} origin={[20, 70]}>
              <Block x={14} y={18} w={72} h={42} r={7} fill={C.paper} line={C.line} strokeWidth={0.8} />
              <Block x={14} y={18} w={7} h={42} r={2} fill={C.rose} />
              <Words x={27} y={30} size={7} bold>
                Chapter 1
              </Words>
              <Lines x={27} y={36} w={[50, 44, 52]} gap={7} />
            </Move>
            <Move show={beat === 3} scale={beat === 3 ? 1 : 0.5} origin={[14, 64]}>
              <Block x={14} y={64} w={64} h={36} r={7} fill={C.paper} line={C.line} strokeWidth={0.8} />
              <Words x={21} y={76} size={7.5}>
                Save
              </Words>
              <Icon of={Heart} x={63} y={69} size={9} />
              <Block x={14} y={81.6} w={64} h={0.8} r={0} fill={C.line} />
              <Words x={21} y={94} size={7.5}>
                Share
              </Words>
              <Icon of={Share} x={63} y={87} size={9} />
            </Move>
            <Tap x={20} y={70} on={beat === 1} hold />
          </Phone>
        );
      },
    },
  },
  {
    id: 'bottom-sheet',
    name: 'A sheet you pull up from the bottom',
    what: 'A page slides up over the bottom of the screen. You pull it higher or lower, and it stops at fixed heights.',
    use: 'A picnic app: the map stays open, and a sheet with the best spots waits at the bottom. Pull it up for the whole list.',
    android: { since: 'Any version', effort: 'library', note: 'Three stops at most.' },
    ios: { since: 'Any version', effort: 'library' },
    how: 'React Navigation’s native stack or Expo Router: `presentation: "formSheet"` and `sheetAllowedDetents: [0.25, 0.5, 1]`. A **detent** is a stop: here a quarter, half and full. Without navigation: `@lodev09/react-native-true-sheet`.',
    trap: 'Write the stops from small to big. The page behind goes dim and can’t be touched, unless you set `sheetLargestUndimmedDetentIndex`. The little handle on top is a setting only on iOS: on Android you draw your own.',
    makers: 'On Android the sheet can’t show the native title bar or hold another stack of pages. Put your own title inside.',
    docs: [
      { title: 'React Navigation: form sheet', url: 'https://reactnavigation.org/docs/native-stack-navigator' },
      { title: 'Expo docs: modals and sheets', url: 'https://docs.expo.dev/router/advanced/modals/' },
      { title: 'Apple docs: sheets with stops', url: 'https://developer.apple.com/documentation/uikit/uisheetpresentationcontroller' },
      { title: 'Android docs: BottomSheetBehavior', url: 'https://developer.android.com/reference/com/google/android/material/bottomsheet/BottomSheetBehavior' },
      { title: 'react-native-true-sheet', url: 'https://github.com/lodev09/react-native-true-sheet' },
    ],
    words: 'bottom sheet modal detents formSheet UISheetPresentationController BottomSheetBehavior ModalBottomSheet grabber drawer half',
    apps: ['rides', 'food', 'shopping'],
    variants: [
      { name: 'Half, then full', about: 'Stops at half and full height, and dims the page behind. For a short choice, like a size or a filter.' },
      { name: 'A sheet that sits on a map', about: 'Stays open low, and the page behind still works. For a map with a list of places.' },
      { name: 'As tall as what is inside', about: 'The sheet takes the height of its content. Good for a few buttons, like share or delete.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A map with a small sheet at the bottom. A finger pulls the sheet up: it stops at half, then at full height. Labels beside the phone show the three stops.',
      draw: (beat) => {
        const stop = [0, 0, 1, 2][beat];
        const top = [188, 122, 24][stop];
        return (
          <>
            {['A quarter', 'Half', 'Full'].map((name, i) => {
              const y = 10 + [188, 122, 24][i] * 0.64;
              return (
                <g key={name} opacity={stop === i ? 1 : 0.6} style={{ transition: 'opacity .4s ease' }}>
                  <path d={`M154 ${y} H190`} stroke={stop === i ? C.blue : C.soft} strokeWidth={stop === i ? 3 : 1.5} strokeDasharray="4 4" />
                  <Words x={196} y={y + 4} size={12} bold={stop === i} color={stop === i ? C.blue : C.soft}>
                    {name}
                  </Words>
                </g>
              );
            })}
            <Phone os="ios" view="whole" cx={106}>
              <Block x={0} y={0} w={SCREEN.w} h={SCREEN.h} r={0} fill={C.green} opacity={0.35} />
              <path d="M-5 70 Q50 60 62 110 T130 160 M40 -5 Q36 60 62 110 T40 255" fill="none" stroke={C.paper} strokeWidth={9} />
              {[
                [30, 48],
                [88, 86],
                [34, 146],
              ].map(([x, y]) => (
                <g key={x}>
                  <circle cx={x} cy={y} r={10} fill={C.rose} />
                  <circle cx={x} cy={y} r={4} fill={C.on} />
                </g>
              ))}
              <Move y={top} ms={700}>
                <Block x={0} y={0} w={SCREEN.w} h={SCREEN.h} r={16} fill={C.paper} line={C.line} />
                <Block x={46} y={6} w={28} h={4.5} r={2.2} fill={C.soft} />
                <Words x={12} y={32} size={14} bold>
                  Picnic spots
                </Words>
                {[C.sky, C.amber, C.violet, C.sky].map((sky, i) => (
                  <g key={i}>
                    <Photo x={12} y={44 + i * 44} w={40} h={34} sky={sky} />
                    <Lines x={62} y={52 + i * 44} w={[46, 32]} gap={11} h={5} />
                  </g>
                ))}
                <Move scale={1.6} origin={[60, 10]}>
                  <Tap x={60} y={10} on={beat > 0} />
                </Move>
              </Move>
            </Phone>
          </>
        );
      },
    },
  },
  {
    id: 'keyboard-drag',
    name: 'Pull the keyboard down with a finger',
    what: 'The keyboard sticks to your finger. Pull it half down to peek at a message, then let it come back.',
    use: 'A chat for neighbours: pull the keyboard down a bit to read the address again while you type.',
    android: { since: 'Android 11', effort: 'library' },
    ios: { since: 'Any version', effort: 'js' },
    how: 'iOS: `keyboardDismissMode="interactive"` on a `ScrollView`. Android: `KeyboardGestureArea` from `react-native-keyboard-controller`. The same library moves your text field along with the keyboard.',
    trap: 'On Android the React Native setting does nothing. And if your text field doesn’t move together with the keyboard, you see an ugly hole between them.',
    docs: [
      { title: 'React Native docs: keyboardDismissMode', url: 'https://reactnative.dev/docs/scrollview#keyboarddismissmode' },
      { title: 'Android docs: software keyboard', url: 'https://developer.android.com/develop/ui/views/layout/sw-keyboard' },
      { title: 'KeyboardGestureArea', url: 'https://kirillzyusko.github.io/react-native-keyboard-controller/docs/api/views/keyboard-gesture-area' },
    ],
    words: 'keyboard interactive dismiss WindowInsetsAnimation keyboardLayoutGuide KeyboardAvoidingView chat',
    apps: ['chat', 'social'],
    variants: [
      { name: 'Goes away when you scroll', about: 'The keyboard drops as soon as the list moves. Works on both phones with `keyboardDismissMode="on-drag"`. Good for search.' },
      { name: 'Follows your finger', about: 'The keyboard moves with your finger and can come back up. Best for chat, where people peek at old messages.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A finger pulls the keyboard down. The keyboard and the text field follow the finger and more messages show.',
      draw: (beat) => {
        const down = [0, 0, 34, 0][beat];
        return (
          <Phone os="android" view="bottom" bare>
            <Move y={down} ms={700}>
              {[0, 1, 2, 3, 4].map((i) => (
                <Block key={i} x={i % 2 ? 42 : 10} y={72 + i * 20} w={[62, 68, 74, 56, 60][i]} h={16} r={8} fill={i % 2 ? C.blue : C.fill} />
              ))}
              {[0, 1, 2, 3, 4].map((i) => (
                <Lines key={i} x={i % 2 ? 50 : 18} y={78 + i * 20} w={[[46, 50, 56, 38, 44][i]]} color={i % 2 ? C.on : C.line} />
              ))}
              <Block x={8} y={175} w={104} h={15} r={7.5} fill={C.paper} line={C.line} />
              <Words x={16} y={185.2} size={7}>
                See you at 8
              </Words>
              <Block x={0} y={194} w={120} h={90} r={0} fill={C.line} />
              {[0, 1, 2].map((row) =>
                Array.from({ length: [9, 8, 7][row] }, (_, i) => <Block key={`${row}-${i}`} x={6 + row * 6 + i * 12.1} y={200 + row * 15} w={10} h={12} r={2.5} fill={C.paper} />),
              )}
            </Move>
            <Move y={down} ms={700}>
              <Tap x={92} y={196} on={beat === 1 || beat === 2} />
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'edge-to-edge',
    name: 'Draw behind the clock and the back bar',
    what: 'Your page fills the whole screen, also behind the clock on top and the bar at the bottom. Only buttons and text stay clear of them.',
    use: 'A hiking guide: the photo of the mountain runs from edge to edge, and the button floats above the bar.',
    android: { since: 'Any version', effort: 'library', note: 'Apps made for Android 16 can’t turn it off there.' },
    ios: { since: 'Any version', effort: 'library', note: 'It always works like this.' },
    how: 'New React Native apps have it on: `edgeToEdgeEnabled=true` in `gradle.properties`. `useSafeAreaInsets()` from `react-native-safe-area-context` tells how much room the bars take. Add that room to buttons, not to photos.',
    trap: 'Forget the room, and your button lies under the bar, where people can’t tap it well. Agents often still set a colour for the Android status bar: React Native 0.87 took that out. Test with the three back buttons too.',
    makers: 'With the thin line at the bottom, the bar is see-through. With the three old buttons, Android puts a strip behind them that you can only half see through.',
    docs: [
      { title: 'Android docs: edge-to-edge', url: 'https://developer.android.com/develop/ui/views/layout/edge-to-edge' },
      { title: 'Android 16: you can’t say no', url: 'https://developer.android.com/about/versions/16/behavior-changes-16' },
      { title: 'Apple docs: the safe area', url: 'https://developer.apple.com/documentation/uikit/positioning-content-relative-to-the-safe-area' },
      { title: 'React Native 0.86: edge-to-edge', url: 'https://reactnative.dev/blog/2026/06/11/react-native-0.86' },
    ],
    lesson: 'rn/safe-areas',
    words: 'edge-to-edge edge to edge insets safe area status bar navigation bar notch enableEdgeToEdge SafeAreaView full screen immersive',
    apps: ['media', 'social'],
    variants: [
      { name: 'Bars stay, the page goes under', about: 'The clock and the bar float over your page. The usual way for pages with photos or maps.' },
      { name: 'Bars hidden until a swipe', about: 'The clock and the back bar hide, for video and games. A swipe from the edge brings them back for a moment.', only: 'android' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'Two phones with a photo of a mountain. On the left, grey strips cut it off. On the right the photo grows behind the clock and the bottom bar, and the button moves up to stay clear.',
      draw: (beat) => {
        const full = beat >= 1;
        return (
          <>
            {[false, true].map((right) => {
              const open = right && full;
              const button = open && beat === 1 ? 222 : 186;
              return (
                <Phone key={String(right)} os="android" view="whole" cx={right ? 202 : 78} wall={open ? 'dark' : 'plain'}>
                  <Photo x={0} y={0} w={SCREEN.w} h={SCREEN.h} r={0} sky={C.violet} land={C.blue} />
                  <Move show={!open} y={open ? -22 : 0} ms={600}>
                    <Block x={0} y={0} w={SCREEN.w} h={20} r={0} fill={C.line} />
                  </Move>
                  <Move show={!open} y={open ? 24 : 0} ms={600}>
                    <Block x={0} y={228} w={SCREEN.w} h={22} r={0} fill={C.line} />
                  </Move>
                  <Words x={12} y={46} size={17} bold color={C.on}>
                    Blue Peak
                  </Words>
                  <Move show={right && beat >= 2}>
                    <rect x={5} y={21} width={110} height={206} rx={10} fill="none" stroke={C.on} strokeWidth={2} strokeDasharray="6 5" />
                  </Move>
                  <Move y={button} ms={600}>
                    <Button x={16} y={0} w={88} h={30} size={13} fill={C.night} color={C.onNight} label="Show way" />
                  </Move>
                  <Block x={36} y={238} w={48} h={4.5} r={2.2} fill={open ? C.onNight : C.ink} />
                  <Move scale={1.6} origin={[88, 203]}>
                    <Tap x={88} y={203} on={right && beat === 3} />
                  </Move>
                </Phone>
              );
            })}
          </>
        );
      },
    },
  },
  {
    id: 'predictive-back',
    name: 'See where Back goes before you let go',
    what: 'Swipe from the edge and the page moves with your finger. You already see the page behind it.',
    use: 'A long tax form: you peek, see that Back would close the form, and let go in time.',
    android: { since: 'Android 15', effort: 'native', note: 'Android 13 and 14 show it only with a developer setting.' },
    ios: { since: 'Any version', effort: 'library', note: 'Between pages inside your app.' },
    how: 'iOS: the native stack of React Navigation does it for you. Android: React Native’s own `ReactActivity` catches every Back first, so the peek needs a change in Kotlin.',
    trap: 'Code that stops Back (“Are you sure?”) and this peek don’t go together well. Stop Back only while there is something to lose.',
    unsure: 'We read the Android part in the code of React Native 0.89, not in its docs. A change that opens the way is waiting on React Native’s GitHub (number 59292). In December 2026 it was not in yet.',
    docs: [
      { title: 'Android docs: predictive back', url: 'https://developer.android.com/guide/navigation/custom-back/predictive-back-gesture' },
      { title: 'Android 16: on by default', url: 'https://developer.android.com/about/versions/16/behavior-changes-16' },
      { title: 'React Navigation: native stack', url: 'https://reactnavigation.org/docs/native-stack-navigator' },
    ],
    words: 'predictive back gesture OnBackInvokedCallback enableOnBackInvokedCallback swipe back BackHandler',
    apps: ['work', 'tools'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A finger swipes in from the edge. The page gets smaller and slides away, and the list behind it shows.',
      draw: (beat) => (
        <Phone os="android">
          <Block x={0} y={0} w={SCREEN.w} h={SCREEN.h} r={0} fill={C.fill} />
          <AppBar title="My forms" />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <Block x={8} y={36 + i * 23} w={104} h={19} r={6} fill={C.paper} />
              <Block x={13} y={40.5 + i * 23} w={10} h={10} r={3} fill={[C.green, C.violet, C.amber][i]} />
              <Lines x={29} y={43.5 + i * 23} w={[[58, 44, 64][i]]} />
            </g>
          ))}
          <Move x={[0, 0, 44, 130][beat]} scale={beat >= 2 ? 0.86 : 1} origin={[60, 60]} show={beat < 3} ms={beat ? 700 : 1}>
            <Block x={0} y={0} w={SCREEN.w} h={SCREEN.h} r={beat >= 2 ? 14 : 0} fill={C.violet} />
            <Words x={12} y={33} size={11} bold color={C.on}>
              Tax form
            </Words>
            {[0, 1, 2].map((i) => (
              <Block key={i} x={12} y={43 + i * 19} w={96} h={14} r={4} fill={C.on} opacity={0.3} />
            ))}
          </Move>
          <Move x={beat === 2 ? 30 : 0} ms={700}>
            <Move show={beat === 1 || beat === 2}>
              <circle cx={10} cy={62} r={8} fill={C.ink} />
              <Icon of={ChevronLeft} x={4.5} y={57} size={10} color={C.paper} weight={3} />
            </Move>
            <Tap x={22} y={74} on={beat === 1 || beat === 2} />
          </Move>
        </Phone>
      ),
    },
  },
  {
    id: 'drag-between-apps',
    name: 'Drag a photo from one app into another',
    what: 'Hold a photo, pull it over to the app next to it, and let go. That app now has a copy.',
    use: 'A travel diary: pull holiday photos out of your gallery, straight into today’s page.',
    android: { since: 'Any version', effort: 'library', note: 'With both apps on the screen at the same time.' },
    ios: { since: 'Any version', effort: 'library', note: 'Best on an iPad. On an iPhone you must change apps while you hold the photo.' },
    how: '`expo-drag-drop-content-view` makes a view that gives things away, takes them, or both. A bare React Native app needs Expo modules for it. Text fields can often do it already.',
    trap: 'Nobody can see that a photo can be dragged, and some people can’t hold and pull. So also have a normal Add or Share button. The app gets a copy: the photo stays where it was.',
    unsure: 'The library’s last release is from June 2026. We could not confirm that it works with React Native 0.89.',
    docs: [
      { title: 'Apple docs: drag and drop', url: 'https://developer.apple.com/documentation/uikit/drag-and-drop' },
      { title: 'Android docs: drag and drop between apps', url: 'https://developer.android.com/develop/ui/views/touch-and-input/drag-drop/multi-window' },
      { title: 'expo-drag-drop-content-view', url: 'https://github.com/AlirezaHadjar/expo-drag-drop-content-view' },
    ],
    words: 'drag and drop split screen multi-window UIDragInteraction UIDropInteraction startDragAndDrop DropHelper drop target',
    hidden: true,
    apps: ['work', 'social'],
    variants: [
      { name: 'Drag out of your app', about: 'People pull a photo or text from your app into another one, like a note into an email.' },
      { name: 'Drop into your app', about: 'Your app takes what people pull in, like photos for a new post. Show clearly where they can let go.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'Two apps side by side on a tablet. A finger pulls a photo from the gallery on the left and drops it on the diary page on the right.',
      draw: (beat) => {
        const at = [
          { x: 60, y: 34, scale: 1 },
          { x: 60, y: 30, scale: 1.12 },
          { x: 118, y: 52, scale: 1.12 },
          { x: 134, y: 42, scale: 1.7 },
        ][beat];
        return (
          <Frame x={24} y={18} w={232} h={144} r={10} edge={7}>
            <Words x={12} y={22} size={11} bold>
              Photos
            </Words>
            {[C.amber, C.sky, C.sky, C.violet, C.rose, C.amber].map((sky, i) => (
              <Photo key={i} x={12 + (i % 2) * 48} y={34 + Math.floor(i / 2) * 36} w={42} h={30} sky={sky} />
            ))}
            <rect x={112} y={0} width={5} height={144} fill={C.ink} />
            <Block x={117} y={0} w={115} h={144} r={0} fill={beat === 2 ? C.fill : C.paper} />
            <Words x={128} y={22} size={11} bold>
              My diary
            </Words>
            <rect x={130} y={38} width={80} height={59} rx={8} fill="none" stroke={beat === 2 ? C.blue : C.line} strokeWidth={2} strokeDasharray="5 4" opacity={beat === 3 ? 0 : 1} />
            <Lines x={130} y={108} w={[84, 70, 78]} gap={10} h={4} />
            <Move x={at.x} y={at.y} scale={at.scale} ms={700}>
              <Photo x={0} y={0} w={42} h={30} sky={C.sky} />
              <Tap x={26} y={20} on={beat === 1 || beat === 2} />
            </Move>
          </Frame>
        );
      },
    },
  },
  {
    id: 'wallpaper-colours',
    name: 'Your app in the colours of the wallpaper',
    what: 'The phone picks colours from the person’s wallpaper. Your app can use the same ones.',
    use: 'A notes app: somebody sets a photo of a forest as wallpaper, and the notes turn green too.',
    android: { since: 'Android 12', effort: 'js' },
    ios: false,
    gap: 'We found nothing like it in Apple’s docs. The closest is to let people pick a colour inside your app.',
    how: '`PlatformColor("@android:color/system_accent1_500")` gives one of the colours. There are five groups, each from light to dark. No library needed.',
    trap: 'Older phones don’t have these colours, so check the Android version and have your own ready. You don’t know which colour comes: use the light and dark steps so words stay readable.',
    docs: [
      { title: 'Android docs: dynamic colours', url: 'https://developer.android.com/develop/ui/views/theming/dynamic-colors' },
      { title: 'React Native docs: PlatformColor', url: 'https://reactnative.dev/docs/platformcolor' },
      { title: 'Android: list of system colours', url: 'https://developer.android.com/reference/android/R.color' },
    ],
    words: 'Material You dynamic color Monet system_accent1 PlatformColor theme wallpaper',
    hidden: true,
    apps: ['chat', 'work', 'tools'],
    picture: {
      beats: 3,
      still: 1,
      ms: 1300,
      alt: 'On the left the wallpaper changes from violet to green to orange. On the right the app changes to the same colour each time.',
      draw: (beat) => {
        const main = [C.violet, C.green, C.amber][beat];
        const fade = { transition: 'fill .6s ease' };
        return (
          <>
            <Phone os="android" view="whole" wall="dark" cx={78}>
              <rect width={120} height={250} fill={main} opacity={0.55} style={fade} />
              <circle cx={88} cy={62} r={24} fill={C.on} opacity={0.65} />
              <path d="M0 250 V150 L40 100 L74 150 L94 124 L120 156 V250 Z" fill={main} style={fade} />
              <path d="M0 250 V214 Q58 176 120 208 V250 Z" fill={C.night} opacity={0.6} />
            </Phone>
            <Phone os="android" view="whole" cx={202}>
              <Words x={12} y={44} size={17} bold>
                Notes
              </Words>
              {[0, 1, 2].map((i) => (
                <g key={i}>
                  <rect x={10} y={58 + i * 46} width={100} height={38} rx={10} fill={main} opacity={0.28} style={fade} />
                  <Lines x={20} y={68 + i * 46} w={[70, 48]} gap={11} h={5} color={C.ink} />
                </g>
              ))}
              <rect x={70} y={200} width={38} height={38} rx={13} fill={main} style={fade} />
              <Icon of={Pencil} x={80} y={210} size={18} color={C.on} />
            </Phone>
          </>
        );
      },
    },
  },
  {
    id: 'half-open',
    name: 'Half open, like a tiny laptop',
    what: 'A folding phone stands on the table by itself. Your app can put one part above the fold and one below.',
    use: 'A yoga app: the video stands up in the top half, and the big buttons lie flat below it.',
    android: { since: 'Any version', effort: 'library', note: 'Only on phones that fold. The angle comes from Android 11 on.' },
    ios: { since: 'iOS 27.1', effort: 'library', note: 'Only on iPhone Duo, built with Xcode 27.1.' },
    how: '`react-native-foldable-kit` says where the fold is and splits your page there. `expo-hinge` gives the angle, for effects. The first one is young: its first version is from November 2026.',
    trap: 'Don’t put a button on the fold. And don’t build your layout from the angle: Apple says to use the place of the fold for that. Most people don’t have a folding phone.',
    makers: 'The Android docs say that phones report different ranges for the angle, and that some sensors are less exact.',
    docs: [
      { title: 'Android docs: make your app fold aware', url: 'https://developer.android.com/develop/ui/compose/layouts/adaptive/foldables/make-your-app-fold-aware' },
      { title: 'Apple docs: UIHingeInteraction', url: 'https://developer.apple.com/documentation/uikit/uihingeinteraction' },
      { title: 'Expo docs: Hinge', url: 'https://docs.expo.dev/versions/latest/sdk/hinge/' },
      { title: 'react-native-foldable-kit', url: 'https://github.com/aravi365/react-native-foldable-kit' },
    ],
    words: 'foldable hinge tabletop posture book FoldingFeature WindowManager reserved region iPhone Duo flex',
    hidden: true,
    apps: ['media', 'chat'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A folding phone lies flat with a video over the whole screen. It bends and stands on a table. The video moves up, the buttons move down.',
      draw: (beat) => {
        const bent = beat >= 1;
        const split = beat >= 2;
        return (
          <g>
            <Move show={bent} ms={700}>
              <ellipse cx={140} cy={134} rx={132} ry={34} fill={C.fill} />
            </Move>
            <Move show={!bent} ms={300}>
              <Frame x={64} y={92} w={152} h={72} r={6}>
                <Photo x={0} y={-76} w={152} h={148} r={0} />
              </Frame>
            </Move>
            <Move show={bent} ms={700}>
              <path d="M62 94 H218 L246 142 Q248 148 240 148 H40 Q32 148 34 142 Z" fill={C.ink} opacity={0.9} />
              <path d="M66 97 H214 L240 142 Q240 144 236 144 H44 Q40 144 40 142 Z" fill={C.paper} />
              <Move show={split}>
                <ellipse cx={140} cy={121} rx={24} ry={14} fill={C.blue} />
                <Icon of={beat === 3 ? Pause : Play} x={131} y={112} size={18} color={C.on} />
                <Icon of={SkipBack} x={80} y={110} size={22} />
                <Icon of={SkipForward} x={178} y={110} size={22} />
              </Move>
            </Move>
            <Frame x={64} y={16} w={152} h={72} r={6}>
              <Move x={split ? 26 : 0} y={split ? 5 : 0} scale={split ? 0.66 : 1} ms={700}>
                <Photo x={0} y={0} w={152} h={bent ? 94 : 148} r={split ? 8 : 0} />
              </Move>
            </Frame>
            <Block x={60} y={88} w={160} h={5} r={2.5} fill={C.soft} />
            <Tap x={150} y={130} on={beat === 3} />
          </g>
        );
      },
    },
  },
  {
    id: 'refresh-120',
    name: 'Twice as smooth: 120 pictures a second',
    what: 'Many phones can draw 120 pictures a second, not 60. Moving things look smoother and feel closer to your finger.',
    use: 'A map of hiking paths that sticks to your finger, even when you swipe fast.',
    android: { since: 'Android 11', effort: 'js', note: 'Only on a 90 or 120 Hz screen. The phone picks the speed.' },
    ios: { since: 'Any version', effort: 'js', note: 'iPhone 13 Pro and later Pro phones, iPhone Air, iPhone 17 and later (not the cheaper 17e), iPad Pro.' },
    how: 'iOS: one line in `Info.plist`, `CADisableMinimumFrameDurationOnPhone`. New React Native apps have it. Look if your older app has it too. Android: the system speeds up by itself while things move.',
    trap: 'You get half the time for each picture: 8 milliseconds, not 16. Slow code shows more. It also costs battery, and a hot phone or Low Power Mode turns it off.',
    unsure: 'The docs don’t say how fast a React Native app runs on each Android phone. Measure it on the phones your people have.',
    docs: [
      { title: 'Apple docs: ProMotion displays', url: 'https://developer.apple.com/documentation/quartzcore/optimizing-iphone-and-ipad-apps-to-support-promotion-displays' },
      { title: 'Android docs: frame rate', url: 'https://developer.android.com/media/optimize/performance/frame-rate' },
      { title: 'Android docs: adaptive refresh rate', url: 'https://developer.android.com/develop/ui/views/animations/adaptive-refresh-rate' },
    ],
    words: '120 Hz ProMotion refresh rate fps frame rate CADisplayLink setFrameRate ARR smooth',
    apps: ['games', 'social', 'rides'],
    picture: {
      beats: 4,
      still: 3,
      ms: 800,
      alt: 'Two phones with a falling ball. With 60 pictures there are big gaps between the balls, with 120 the line is close and smooth.',
      draw: (beat) => {
        const part = [0, 0.4, 0.7, 1][beat];
        return (
          <>
            {[60, 120].map((rate, side) => {
              const count = side ? 11 : 6;
              const last = Math.round(part * (count - 1));
              return (
                <Phone key={rate} os={side ? 'ios' : 'android'} view="whole" cx={side ? 202 : 78}>
                  <Words x={60} y={50} size={24} bold middle color={side ? C.blue : C.soft}>
                    {rate}
                  </Words>
                  {Array.from({ length: count }, (_, i) => (
                    <Move key={i} show={i <= last} ms={250}>
                      <circle cx={60} cy={78 + (i * 146) / (count - 1)} r={10} fill={side ? C.blue : C.soft} opacity={i === last ? 1 : 0.4} />
                    </Move>
                  ))}
                </Phone>
              );
            })}
          </>
        );
      },
    },
  },
  {
    id: 'pen-drawing',
    name: 'Draw with a pen that feels pressure',
    what: 'A digital pen tells you how hard it presses and how it leans. Press harder and the line gets thicker.',
    use: 'A letter-writing course shows where you press too hard when you practise with ink.',
    android: { since: 'Any version', effort: 'library', note: 'You draw the line yourself. The fastest line needs Kotlin.' },
    ios: { since: 'Any version', effort: 'library', note: 'Apple’s pen works on iPads and iPhone Duo. The USB-C one feels how it leans, but not how hard it presses.' },
    how: 'iOS: `react-native-pencil-kit` gives you Apple’s whole drawing page, with pens and eraser. You add `PencilKit` in Xcode by hand. Android: `react-native-gesture-handler` gives pressure and tilt, and `react-native-skia` draws the line.',
    trap: 'The line must stick to the tip of the pen. If it comes a little late, it feels wrong at once. Also decide what a resting hand on the screen does.',
    docs: [
      { title: 'Apple docs: PencilKit', url: 'https://developer.apple.com/documentation/pencilkit' },
      { title: 'Android docs: advanced stylus features', url: 'https://developer.android.com/develop/ui/views/touch-and-input/stylus-input/advanced-stylus-features' },
      { title: 'Gesture Handler docs: stylusData', url: 'https://docs.swmansion.com/react-native-gesture-handler/docs/gestures/use-pan-gesture/' },
    ],
    words: 'stylus Apple Pencil PencilKit S Pen Ink API pressure tilt handwriting signature low latency',
    apps: ['work', 'learning'],
    picture: {
      beats: 5,
      still: 3,
      ms: 700,
      alt: 'A pen draws a wavy line on a tablet. In the middle, where it presses hard, the line is thick.',
      draw: (beat) => {
        const drawn = [1, 28, 48, 68, 90][beat];
        const tip = INK[drawn - 1];
        return (
          <Frame x={24} y={18} w={232} h={144} r={10}>
            {[0, 1, 2].map((i) => (
              <Block key={i} x={14} y={36 + i * 38} w={204} h={1} r={0} fill={C.line} />
            ))}
            {INK.map((dot, i) => (
              <Move key={i} show={i < drawn} ms={300}>
                <circle cx={dot.x} cy={dot.y} r={dot.r} fill={C.violet} />
              </Move>
            ))}
            <Move x={tip.x} y={tip.y} ms={650}>
              <g transform="rotate(38)">
                <path d="M0 0 L-5 -14 H5 Z" fill={C.amber} />
                <rect x={-5} y={-74} width={10} height={60} rx={2} fill={C.ink} />
                <rect x={-5} y={-22} width={10} height={4} fill={C.soft} />
              </g>
            </Move>
            <Words x={16} y={132} size={9} color={C.soft}>
              How hard
            </Words>
            <Bar x={64} y={126} w={90} h={6} value={Math.max(0.08, (tip.r - 1) / 5)} fill={C.violet} />
          </Frame>
        );
      },
    },
  },
  {
    id: 'follow-settings',
    name: 'An app that follows the person’s settings',
    what: 'Somebody set big letters, more contrast or less motion on their phone. Your app can see that and change with it.',
    use: 'A bus app: with big letters the buses go under each other, and nothing slides around any more.',
    android: { since: 'Any version', effort: 'js', note: 'Letters up to twice as big from Android 14.' },
    ios: { since: 'Any version', effort: 'js', note: 'Only here your app can also ask about bold text.' },
    how: 'Letters grow by themselves in `Text`. `useWindowDimensions().fontScale` tells how big, so you can change the layout. `AccessibilityInfo` tells about less motion and screen readers. For contrast, each phone has its own question.',
    trap: 'Agents like to add `allowFontScaling={false}` when a layout breaks. That takes the big letters away from people who need them. Fix the layout instead.',
    docs: [
      { title: 'React Native docs: AccessibilityInfo', url: 'https://reactnative.dev/docs/accessibilityinfo' },
      { title: 'React Native docs: useWindowDimensions', url: 'https://reactnative.dev/docs/usewindowdimensions' },
      { title: 'Apple docs: scaling fonts', url: 'https://developer.apple.com/documentation/uikit/scaling-fonts-automatically' },
      { title: 'Android 14: bigger letters', url: 'https://developer.android.com/about/versions/14/features' },
    ],
    words: 'accessibility Dynamic Type font scale text size reduce motion bold text high contrast VoiceOver TalkBack',
    apps: ['news', 'money', 'chat'],
    variants: [
      { name: 'Bigger letters', about: 'Text grows with the phone’s setting. Let rows wrap and stack, so nothing gets cut off.' },
      { name: 'Less motion', about: 'For people who get dizzy. Swap slides and zooms for a soft fade.' },
      { name: 'Bold text', about: 'Your app can ask if it is on, and make its own text heavier too.', only: 'ios' },
      { name: 'More contrast', about: 'Darker words and clearer edges. Each phone asks about it in its own way.' },
      { name: 'A screen reader', about: 'VoiceOver or TalkBack reads the screen aloud. Every button needs a name it can say.' },
    ],
    picture: {
      beats: 4,
      still: 3,
      alt: 'A finger moves the letter size from small to big. The two buses on the page get big letters and move under each other.',
      draw: (beat) => {
        const big = beat >= 2;
        const knob = [0.12, 0.12, 0.6, 0.95][beat];
        const grow = [1, 1, 1.75, 2.1][beat];
        return (
          <Phone os="android">
            {[0, 1].map((i) => (
              <g key={i}>
                <Block x={big ? 8 : 8 + i * 54} y={big ? 19 + i * 30 : 24} w={big ? 104 : 50} h={big ? 27 : 46} r={7} fill={[C.blue, C.green][i]} />
                <Move x={big ? 15 : 14 + i * 54} y={big ? 38 + i * 30 : 40} scale={grow}>
                  <Words x={0} y={0} size={8} bold color={C.on}>
                    {['Bus 12', 'Bus 7'][i]}
                  </Words>
                </Move>
                <Move x={big ? 106 : 14 + i * 54} y={big ? 38 + i * 30 : 54} scale={big ? grow * 0.7 : 1}>
                  <Words x={0} y={0} size={7.5} color={C.on} end={big}>
                    {['4 min', '9 min'][i]}
                  </Words>
                </Move>
              </g>
            ))}
            <Words x={10} y={95} size={8} bold>
              A
            </Words>
            <Words x={98} y={97} size={15} bold>
              A
            </Words>
            <Bar x={22} y={90} w={70} value={knob} />
            <Move x={knob * 70}>
              <circle cx={22} cy={92} r={5} fill={C.blue} />
              <Tap x={22} y={93} on={beat > 0} />
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'app-language',
    name: 'A different language for one app',
    what: 'The phone stays in English, but your app speaks Spanish. The person picks it in the phone’s settings.',
    use: 'Somebody learns Spanish and sets a recipe app to Spanish, to practise while they cook.',
    android: { since: 'Android 13', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: 'Came with iOS 13. Apple says it shows up for people who use more than one language.' },
    how: 'List your languages: `CFBundleLocalizations` in `Info.plist`, `locale_config.xml` on Android. Then `react-native-localize` tells you the language. On Android it can also open that settings page.',
    trap: 'Forget the list, and Android shows no choice for your app. On Android the language can change while your app is open: the hook `useLocalize()` notices that.',
    docs: [
      { title: 'Android docs: per-app language', url: 'https://developer.android.com/guide/topics/resources/app-languages' },
      { title: 'Apple: how iOS picks the language', url: 'https://developer.apple.com/library/archive/qa/qa1828/_index.html' },
      { title: 'Apple talk: a language for each app, from iOS 13', url: 'https://developer.apple.com/videos/play/wwdc2019/403/' },
      { title: 'react-native-localize', url: 'https://github.com/zoontek/react-native-localize' },
    ],
    words: 'per-app language locale localeConfig i18n translation localization settings',
    apps: ['learning', 'travel', 'shopping'],
    picture: {
      beats: 3,
      still: 2,
      ms: 1300,
      alt: 'In the settings of the phone a finger picks Español. The app next to it changes from Hello to ¡Hola!',
      draw: (beat) => {
        const spanish = beat === 2;
        return (
          <>
            <Phone os="android" view="whole" cx={78}>
              <Words x={12} y={44} size={14} bold>
                Language
              </Words>
              {['English', 'Español', 'Deutsch'].map((name, i) => {
                const picked = i === (spanish ? 1 : 0);
                return (
                  <g key={name}>
                    <Block x={8} y={60 + i * 42} w={104} h={34} r={9} fill={C.fill} line={picked ? C.blue : 'none'} strokeWidth={2} />
                    <Words x={18} y={81.5 + i * 42} size={13} bold={picked}>
                      {name}
                    </Words>
                    <circle cx={98} cy={77 + i * 42} r={6} fill={picked ? C.blue : 'none'} stroke={picked ? C.blue : C.soft} strokeWidth={1.5} />
                  </g>
                );
              })}
              <Move scale={1.6} origin={[78, 122]}>
                <Tap x={78} y={122} on={beat === 1} />
              </Move>
            </Phone>
            <Phone os="android" view="whole" cx={202}>
              <Photo x={10} y={30} w={100} h={70} r={10} sky={C.amber} land={C.rose} />
              {[false, true].map((es) => (
                <Move key={String(es)} show={es === spanish}>
                  <Words x={60} y={136} size={24} bold middle>
                    {es ? '¡Hola!' : 'Hello!'}
                  </Words>
                  <Button x={18} y={186} w={84} h={32} size={14} fill={C.rose} label={es ? 'Cocinar' : 'Cook'} />
                </Move>
              ))}
              <Lines x={24} y={152} w={[72, 52]} gap={11} h={5} />
            </Phone>
          </>
        );
      },
    },
  },
  {
    id: 'block-screenshots',
    name: 'A page that can’t be screenshotted',
    what: 'Android refuses to take a screenshot of your page. On an iPhone the picture comes out empty. The same for screen recordings.',
    use: 'A gift card app hides the page with the code, so nobody saves it in their photos by accident.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library', note: 'With a trick. Apple has no switch for it.' },
    how: '`react-native-capture-protection`, or `expo-screen-capture` with Expo. On Android they set one window flag, `FLAG_SECURE`. That also keeps the page off a TV you cast to.',
    trap: 'A second phone can still take a photo. And it annoys people who save a ticket for a trip without internet. Use it for one secret page, not for the whole app.',
    unsure: 'On iOS the libraries lean on the protection of password fields. Apple only says it can stop recording “in some cases”, so a new iOS version could break it. Test every version.',
    docs: [
      { title: 'Android docs: secure sensitive activities', url: 'https://developer.android.com/security/fraud-prevention/activities' },
      { title: 'Apple docs: isSecureTextEntry', url: 'https://developer.apple.com/documentation/uikit/uitextinputtraits/issecuretextentry' },
      { title: 'Expo docs: ScreenCapture', url: 'https://docs.expo.dev/versions/latest/sdk/screen-capture/' },
    ],
    words: 'FLAG_SECURE prevent screenshot screen recording capture protection secure privacy',
    apps: ['money', 'chat'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'An iPhone shows a gift card code. The screen flashes for a screenshot. The saved picture next to the phone is black.',
      draw: (beat) => (
        <>
          <Phone os="ios" cx={102}>
            <AppBar title="Gift card" />
            <Block x={10} y={36} w={100} h={56} r={9} fill={C.green} />
            <Words x={60} y={56} size={8} color={C.on} middle>
              Your code
            </Words>
            <Words x={60} y={76} size={17} bold color={C.on} middle mono>
              K7-42
            </Words>
            <Move show={beat === 1} ms={150}>
              <Block x={0} y={0} w={SCREEN.w} h={SCREEN.h} r={0} fill={C.on} opacity={0.9} />
            </Move>
          </Phone>
          <Move x={beat < 2 ? -70 : 0} show={beat >= 2} scale={beat < 2 ? 1.5 : 1} origin={[237, 84]} ms={600}>
            <rect x={211} y={36} width={52} height={96} rx={8} fill="#000" stroke={C.soft} strokeWidth={2} />
            <Move show={beat === 3}>
              <Icon of={EyeOff} x={225} y={72} size={24} color={C.onNight} />
            </Move>
          </Move>
          <Move show={beat === 3}>
            <Words x={237} y={150} size={9.5} bold middle>
              Screenshot
            </Words>
          </Move>
        </>
      ),
    },
  },
  {
    id: 'notice-screenshot',
    name: 'Know that somebody took a screenshot',
    what: 'The phone tells your app the moment a screenshot was taken. You can react to it.',
    use: 'A surprise party group: when somebody saves the plan, everyone sees a note to keep it secret.',
    android: { since: 'Android 14', effort: 'library', note: 'The phone also tells the person that your app noticed.' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-capture-protection` or `expo-screen-capture`: you add a listener in JS. They add the permission that Android 14 wants, `DETECT_SCREEN_CAPTURE`. It asks the person nothing.',
    trap: 'You hear it after it happened, and you don’t get the picture. Before Android 14 a library must ask to see all photos: don’t do that for this. Android only notices the button presses.',
    docs: [
      { title: 'Android docs: screenshot detection', url: 'https://developer.android.com/about/versions/14/features/screenshot-detection' },
      { title: 'Apple docs: userDidTakeScreenshot', url: 'https://developer.apple.com/documentation/uikit/uiapplication/userdidtakescreenshotnotification' },
      { title: 'Expo docs: ScreenCapture', url: 'https://docs.expo.dev/versions/latest/sdk/screen-capture/' },
    ],
    words: 'screenshot detection onScreenCapture registerScreenCaptureCallback userDidTakeScreenshotNotification',
    hidden: true,
    apps: ['social', 'chat'],
    picture: {
      beats: 4,
      still: 3,
      alt: 'One phone takes a screenshot of a party plan. On the phone of a friend a line appears in the chat: Mia saved it.',
      draw: (beat) => (
        <>
          <Phone os="ios" view="whole" cx={78}>
            <Words x={12} y={46} size={15} bold>
              The plan
            </Words>
            <Block x={10} y={58} w={100} h={84} r={10} fill={C.violet} />
            <Words x={60} y={92} size={15} bold color={C.on} middle>
              Party
            </Words>
            <Words x={60} y={114} size={15} bold color={C.on} middle>
              Friday 8
            </Words>
            <Lines x={12} y={156} w={[92, 76, 84]} gap={14} h={5} />
            <Move show={beat === 1} ms={150}>
              <Block x={0} y={0} w={SCREEN.w} h={SCREEN.h} r={0} fill={C.on} opacity={0.92} />
              <Icon of={Camera} x={38} y={100} size={44} color={C.night} />
            </Move>
          </Phone>
          <Phone os="ios" view="whole" cx={202}>
            <Block x={10} y={34} w={76} h={30} r={13} />
            <Lines x={20} y={43} w={[54, 36]} gap={9} h={4.5} />
            <Block x={34} y={72} w={76} h={30} r={13} fill={C.blue} />
            <Lines x={44} y={81} w={[56, 40]} gap={9} h={4.5} color={C.on} />
            <Move show={beat >= 2} scale={beat >= 2 ? 1 : 0.7} origin={[60, 150]}>
              <Block x={8} y={116} w={104} h={66} r={13} fill={C.amber} />
              <Face x={28} y={138} r={12} fill={C.violet} />
              <Icon of={Camera} x={82} y={128} size={19} color={C.on} />
              <Words x={60} y={171} size={13.5} bold color={C.on} middle>
                Mia saved it
              </Words>
            </Move>
            <Move show={beat === 3}>
              <Block x={34} y={194} w={76} h={26} r={13} fill={C.blue} />
              <Words x={72} y={211} size={12.5} bold color={C.on} middle>
                Shhh!
              </Words>
            </Move>
          </Phone>
        </>
      ),
    },
  },
  {
    id: 'hide-in-switcher',
    name: 'Hide your page in the list of open apps',
    what: 'When you switch apps, the phone shows a small picture of each one. Yours can show a cover instead.',
    use: 'A period diary shows only its moon when you flip through your apps next to a friend.',
    android: { since: 'Android 13', effort: 'native', note: 'Before that, `FLAG_SECURE` hides it and blocks screenshots too.' },
    ios: { since: 'Any version', effort: 'library' },
    how: 'iOS: `react-native-capture-protection` with `appSwitcher: true`, or `expo-screen-capture`. Android: one line of Kotlin in `MainActivity`, `setRecentsScreenshotEnabled(false)`.',
    trap: 'A React component that covers the page can come too late: the phone takes its picture as the app leaves. Let native code do it, and look at the real list of apps to check.',
    docs: [
      { title: 'Apple docs: prepare for the app snapshot', url: 'https://developer.apple.com/documentation/uikit/preparing-your-ui-to-run-in-the-background' },
      { title: 'Android docs: setRecentsScreenshotEnabled', url: 'https://developer.android.com/reference/android/app/Activity#setRecentsScreenshotEnabled(boolean)' },
      { title: 'Expo docs: ScreenCapture', url: 'https://docs.expo.dev/versions/latest/sdk/screen-capture/' },
    ],
    words: 'app switcher recents privacy screen snapshot blur overlay setRecentsScreenshotEnabled',
    hidden: true,
    apps: ['money', 'fitness'],
    picture: {
      beats: 4,
      still: 2,
      alt: 'A private diary page is open. In the list of open apps it is covered with a moon and a lock. Back in the app you can read it again.',
      draw: (beat) => {
        const list = beat === 2;
        return (
          <Phone os="ios" wall={beat === 1 || beat === 2 ? 'dark' : 'plain'}>
            <Move x={list ? 0 : -50} show={list}>
              <Block x={-30} y={30} w={56} h={110} r={8} fill={C.paper} />
              <Block x={-30} y={30} w={56} h={34} r={8} fill={C.green} />
              <Lines x={-8} y={74} w={[26, 20, 28]} />
            </Move>
            <Move x={list ? 0 : 50} show={list}>
              <Block x={94} y={30} w={56} h={110} r={8} fill={C.paper} />
              <Photo x={98} y={36} w={48} h={40} />
              <Lines x={99} y={84} w={[30, 30]} />
            </Move>
            <Move scale={list ? 0.48 : beat === 1 ? 0.8 : 1} y={list ? 28 : beat === 1 ? 16 : 0} origin={[60, 0]} ms={600}>
              <Block x={0} y={0} w={SCREEN.w} h={SCREEN.h} r={beat === 0 || beat === 3 ? 0 : 16} fill={C.paper} />
              <Words x={10} y={34} size={11} bold>
                My diary
              </Words>
              <Block x={10} y={44} w={100} h={24} r={6} />
              <Words x={16} y={59.5} size={9}>
                Day 2, I feel sad
              </Words>
              <Lines x={10} y={78} w={[96, 88, 92, 60]} gap={9} />
              <Move show={list} ms={250}>
                <Block x={0} y={0} w={SCREEN.w} h={SCREEN.h} r={16} fill={C.violet} />
                <Icon of={Moon} x={33} y={34} size={54} color={C.on} />
                <Icon of={Lock} x={46} y={108} size={28} color={C.on} />
              </Move>
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'chart-scrub',
    name: 'Slide a finger over a chart',
    what: 'Hold the chart and slide. A line follows your finger, and the big number on top shows the value at that moment.',
    use: 'A power-meter app: slide over yesterday and see what the oven cost at six in the evening.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`react-native-wagmi-charts` has the line and the label, and shows how to add small taps you can feel. `victory-native` and `react-native-graph` can do it too. Change the number with Reanimated, not with React state, or it comes late.',
    trap: 'The chart sits in a page that scrolls. Start after a short hold or a sideways move, or people get stuck on it. The finger hides the spot, so show the value on top. Give screen readers the numbers as text.',
    unsure: 'Version 2 of `react-native-graph` works with Skia up to 2.14, under the old name `@shopify/react-native-skia`. From 2.15 Skia has a new name, and this library can’t use it yet. We could not confirm that it works with React Native 0.89.',
    docs: [
      { title: 'react-native-wagmi-charts', url: 'https://github.com/coinjar/react-native-wagmi-charts' },
      { title: 'react-native-graph', url: 'https://github.com/margelo/graph' },
      { title: 'victory-native', url: 'https://github.com/FormidableLabs/victory-native-xl' },
      { title: 'Apple design guide: charts', url: 'https://developer.apple.com/design/human-interface-guidelines/charts' },
    ],
    refs: [
      { title: 'Coinbase design system: the scrubber', url: 'https://cds.coinbase.com/components/charts/Scrubber/' },
      { title: 'Robinhood help: zoom, pan and scrub a chart', url: 'https://robinhood.com/us/en/support/articles/using-advanced-charts/' },
      { title: 'Apple: hold the chart in Stocks, with one finger or two', url: 'https://support.apple.com/guide/iphone/iph1ac0b1bc/ios' },
    ],
    seenIn: ['Robinhood', 'Coinbase', 'Apple Stocks'],
    words: 'chart scrubbing scrubber line chart graph crosshair cursor tooltip candlestick price stock crypto sparkline Swift Charts',
    apps: ['money', 'tools'],
    variants: [
      { name: 'One finger, one moment', about: 'A line and a dot follow the finger, and the number changes with it. Let go and the number of now comes back.' },
      { name: 'Two fingers, the difference', about: 'Hold with two fingers to see how much changed between them. Apple’s Stocks app does it. Few people find it alone.' },
      { name: 'Candles with a cross', about: 'For traders: each bar shows the highest and lowest price of its time, and a cross marks the exact spot.' },
    ],
    picture: {
      beats: 5,
      still: 3,
      alt: 'A chart of the power used yesterday. A finger slides along it, a line and a dot follow, and the big number on top changes to the cost at that hour.',
      draw: (beat) => {
        const line = [[6, 92], [20, 89], [34, 72], [48, 84], [62, 86], [76, 80], [88, 58], [100, 76], [114, 88]];
        const path = `M${line.map((point) => point.join(' ')).join(' L')}`;
        const [x, y] = line[[2, 2, 4, 6, 6][beat]];
        const on = beat >= 1 && beat <= 3;
        const [cost, when] = [['€3.10', 'Yesterday'], ['€0.28', '7:00, kettle'], ['€0.06', '13:00, nobody home'], ['€0.54', '18:00, oven'], ['€3.10', 'Yesterday']][beat];
        return (
          <Phone os="ios">
            <Words x={10} y={32} size={17} bold>
              {cost}
            </Words>
            <Words x={10} y={43} size={7.5} color={on ? C.blue : C.soft} bold={on}>
              {when}
            </Words>
            <Icon of={Zap} x={94} y={20} size={15} color={C.amber} />
            <path d={`${path} L114 130 L6 130 Z`} fill={C.blue} opacity={0.14} />
            <path d={path} fill="none" stroke={C.blue} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
            <Move x={x} show={on} ms={500}>
              <rect x={-0.6} y={50} width={1.2} height={60} fill={C.ink} opacity={0.5} />
              <Move y={y} ms={500}>
                <circle cx={0} cy={0} r={5} fill={C.blue} stroke={C.paper} strokeWidth={2} />
              </Move>
              <Tap x={0} y={97} on={on} hold />
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'bright-code',
    name: 'A screen that lights up to show a code',
    what: 'Open your ticket and the screen jumps to full light, so the scanner can read it. Close it, and the old light comes back.',
    use: 'A night train app: your screen is dark so that others can sleep. It shines only while the guard scans your ticket.',
    android: { since: 'Any version', effort: 'library', note: 'Only your own app gets brighter.' },
    ios: { since: 'Any version', effort: 'library', note: 'The whole phone gets brighter.' },
    how: '`expo-brightness`: remember the old light with `getBrightnessAsync`, then call `setBrightnessAsync(1)`. Put the old light back when the code closes. On Android, `restoreSystemBrightnessAsync` does that. `expo-keep-awake` stops the screen from going dark.',
    trap: 'Put the light back every time: on close, on Back, and when the app goes to the background. On iOS your change stays until the phone is locked, even after your app is closed. Then people sit there with a screen that is far too bright.',
    unsure: 'We found no official help page from Starbucks or Apple about this. We know it from people who use or build these apps.',
    docs: [
      { title: 'Expo docs: brightness', url: 'https://docs.expo.dev/versions/latest/sdk/brightness/' },
      { title: 'Expo docs: keep the screen awake', url: 'https://docs.expo.dev/versions/latest/sdk/keep-awake/' },
      { title: 'Apple docs: the brightness of the screen', url: 'https://developer.apple.com/documentation/uikit/uiscreen/brightness' },
      { title: 'Android docs: screenBrightness', url: 'https://developer.android.com/reference/android/view/WindowManager.LayoutParams' },
    ],
    refs: [
      { title: 'Rob Pegoraro: why travel apps should do this', url: 'https://robpegoraro.com/2016/11/25/a-request-for-travel-app-developers-automatic-screen-brightness/' },
      { title: 'W3C mail: why the Starbucks bar code needs a bright screen', url: 'https://lists.w3.org/Archives/Public/public-device-apis-log/2018Nov/0006.html' },
    ],
    seenIn: ['Starbucks', 'Apple Wallet'],
    words: 'screen brightness boarding pass ticket QR code barcode loyalty card scanner UIScreen screenBrightness keep awake FLAG_KEEP_SCREEN_ON',
    hidden: true,
    apps: ['travel', 'shopping', 'food'],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A dark phone shows a train ticket. A tap opens the code and the whole screen lights up. The code is scanned, and then the screen goes dark again.',
      draw: (beat) => {
        const open = beat === 1 || beat === 2;
        const dots = ['1110110111', '1010011101', '1110101111', '0001110010', '1101001101', '0110111010', '1110010110', '1010101011', '1110110101'];
        return (
          <>
            <g stroke={C.amber} strokeWidth={4} strokeLinecap="round" style={{ opacity: open ? 1 : 0, transition: 'opacity .4s' }}>
              <path d="M204 40 L218 32 M206 74 L222 72 M206 108 L222 112 M204 142 L218 150" />
            </g>
            <Phone os="android" cx={106}>
              <AppBar title="Night train" />
              <Move show={!open}>
                <Block x={10} y={38} w={100} h={40} r={8} fill={C.violet} />
                <Icon of={TrainFront} x={17} y={48} size={20} color={C.on} />
                <Words x={44} y={56} size={8} bold color={C.on}>
                  Seat 14
                </Words>
                <Words x={44} y={68} size={7} color={C.on}>
                  Show ticket
                </Words>
                <Lines x={10} y={88} w={[90, 60]} />
              </Move>
              <Move show={open} scale={open ? 1 : 0.7} origin={[60, 66]}>
                <Block x={25} y={37} w={70} h={64} r={6} fill="#fff" />
                {dots.flatMap((row, y) => [...row].map((dot, x) => (dot === '1' ? <rect key={`${x}-${y}`} x={30 + x * 6} y={42 + y * 6} width={6.2} height={6.2} fill="#000" /> : null)))}
                <Move show={beat === 2} scale={beat === 2 ? 1 : 0.4} origin={[60, 66]}>
                  <circle cx={60} cy={69} r={17} fill={C.green} />
                  <Icon of={Check} x={49} y={58} size={22} color={C.on} weight={3} />
                </Move>
              </Move>
              <rect width={120} height={250} fill="#000" opacity={open ? 0 : 0.5} style={{ transition: 'opacity .4s' }} />
              <Tap x={92} y={64} on={beat === 0} />
            </Phone>
            <Icon of={open ? Sun : Moon} x={233} y={62} size={26} color={open ? C.amber : C.soft} />
            <Bar x={228} y={100} w={36} h={6} value={open ? 1 : 0.2} fill={C.amber} />
          </>
        );
      },
    },
  },
  {
    id: 'rolling-number',
    name: 'Numbers that roll to the new value',
    what: 'A number changes, and its digits turn like the counter in an old car. You see that it changed, and if it went up or down.',
    use: 'A school run that collects money: every lap adds €2, and the whole gym watches the big number roll up.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`number-flow-react-native`: give `NumberFlow` a new `value`, and only the digits that changed roll. It also does money, percent and clocks. It needs `react-native-reanimated`. In a Swift widget, `contentTransition(.numericText())` does the same.',
    trap: 'Keep it for the one number people look at. A page full of rolling digits is hard to read. Use digits that are all equally wide, or the text shakes. Respect the “reduce motion” setting: this library does.',
    unsure: 'The library is still young: version 0.5.1 is from August 2026. It allows React Native 0.73 and newer, but we could not confirm that somebody tested it with 0.89.',
    docs: [
      { title: 'number-flow-react-native', url: 'https://github.com/Rednegniw/number-flow-react-native' },
      { title: 'Apple docs: numericText', url: 'https://developer.apple.com/documentation/swiftui/contenttransition/numerictext(countsdown:)' },
      { title: 'React Native docs: is reduce motion on?', url: 'https://reactnative.dev/docs/accessibilityinfo' },
    ],
    refs: [
      { title: 'Robinhood: the rolling text they made for Android', url: 'https://github.com/robinhood/ticker' },
      { title: '60fps: the like count in Threads slides up', url: 'https://60fps.design/shots/threads-likes-count-up-animation' },
      { title: 'NumberFlow: play with the web version', url: 'https://number-flow.barvian.me/' },
    ],
    seenIn: ['Robinhood', 'Threads'],
    words: 'animated number rolling digits ticker counter odometer count up NumberFlow numericText contentTransition balance price score',
    apps: ['money', 'social', 'fitness'],
    variants: [
      { name: 'Every digit rolls', about: 'Each place turns by itself, like a counter in a car. Good for money and prices that change while you look.' },
      { name: 'One digit slides', about: 'Only the digit that changed slides out, and the new one slides in. Small and calm. Good for likes.' },
    ],
    picture: {
      beats: 4,
      still: 1,
      alt: 'A phone shows 128 euros. A finger taps the button for one more lap. The last two digits roll up like a counter and stop at 130, and then at 132.',
      draw: (beat) => {
        const tens = [2, 2.55, 3, 3][beat];
        const ones = [8, 9.45, 10, 12][beat];
        return (
          <Phone os="android">
            <AppBar title="Fun run" />
            <Words x={11} y={64} size={24} bold color={C.green}>
              €
            </Words>
            <Reel x={32} y={37} at={1} />
            <Reel x={56} y={37} at={tens} />
            <Reel x={80} y={37} at={ones} />
            <Button x={12} y={80} w={96} h={19} label="One more lap" size={9} fill={C.green} />
            <Tap x={100} y={92} on={beat === 0 || beat === 2} />
          </Phone>
        );
      },
    },
  },
  {
    id: 'screen-stays-on',
    name: 'A screen that stays on while you cook',
    what: 'On one page of your app the screen does not go dark, even when nobody touches it. On all other pages it sleeps as always.',
    use: 'A knitting app: both hands hold the needles, and the pattern stays there until the row is done.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`expo-keep-awake`: put `useKeepAwake()` in the page that needs it. When that page closes, the phone may sleep again. For a button, call `activateKeepAwakeAsync()` and `deactivateKeepAwake()` yourself.',
    trap: 'It eats the battery, so never do it for the whole app. Stop when the work is done: the video is paused, the timer has ended. For sound you don’t need it, because music plays on with the screen off.',
    docs: [
      { title: 'Expo docs: keep the screen awake', url: 'https://docs.expo.dev/versions/latest/sdk/keep-awake/' },
      { title: 'Android docs: keep the screen on', url: 'https://developer.android.com/develop/background-work/background-tasks/awake/screen-on' },
      { title: 'Apple docs: isIdleTimerDisabled', url: 'https://developer.apple.com/documentation/uikit/uiapplication/isidletimerdisabled' },
    ],
    refs: [
      { title: 'App Store: Paprika keeps the screen on while you cook', url: 'https://apps.apple.com/us/app/paprika-recipe-manager-4/id1303222868' },
      { title: 'App Store: Crouton, a cookbook you follow step by step', url: 'https://apps.apple.com/us/app/crouton-recipe-manager/id1461650987' },
      { title: 'Monodev: when Google Maps keeps the screen on', url: 'https://monodev.net/blog/keep-screen-on-google-maps/' },
    ],
    seenIn: ['Paprika', 'Crouton', 'Google Maps'],
    words: 'keep awake screen on wake lock idle timer isIdleTimerDisabled FLAG_KEEP_SCREEN_ON keepScreenOn cook mode sleep timeout dim',
    apps: ['food', 'rides', 'fitness', 'media'],
    variants: [
      { name: 'By itself on one page', about: 'The page with the steps, or the map while you drive. Nobody has to think about it.' },
      { name: 'A switch on the page', about: 'A small button like “Keep screen on”. Good for long pages that some people only read quickly.' },
    ],
    picture: {
      beats: 4,
      still: 2,
      alt: 'Two phones show the same recipe and nobody touches them. After some time the left one goes dark. The right one stays bright.',
      draw: (beat) => {
        const recipe = (
          <>
            <Icon of={CookingPot} x={35} y={34} size={50} color={C.amber} weight={1.8} />
            <Words x={60} y={116} size={18} bold middle>
              Step 3
            </Words>
            <Lines x={16} y={134} w={[88, 80, 88, 52]} gap={15} h={7} />
          </>
        );
        const dark = [0, 0.55, 1, 1][beat];
        return (
          <>
            <Phone os="ios" view="whole" cx={56} bare>
              {recipe}
              <rect width={120} height={250} fill="#000" opacity={dark} style={{ transition: 'opacity .6s' }} />
              <Move show={beat >= 2}>
                <Icon of={Moon} x={44} y={104} size={32} color={C.soft} />
              </Move>
            </Phone>
            <Phone os="ios" view="whole" cx={224} bare>
              {recipe}
              <Move show={beat >= 1} scale={beat >= 1 ? 1 : 0.4} origin={[60, 218]}>
                <circle cx={60} cy={218} r={20} fill={C.amber} />
                <Icon of={Sun} x={47} y={205} size={26} color={C.on} />
              </Move>
            </Phone>
            <Words x={140} y={84} size={18} bold middle>
              {['0:00', '0:30', '1:00', '9:00'][beat]}
            </Words>
            <Words x={140} y={101} size={9} color={C.soft} middle>
              nobody taps
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'slide-to-confirm',
    name: 'Slide to say yes, so no tap by accident',
    what: 'For a big step there is no normal button. You drag a knob all the way across. Let go too early, and it jumps back.',
    use: 'A beehive app: slide to open the roof of a hive from far away. A phone in your pocket can’t do that by accident.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: 'The pan gesture of `react-native-gesture-handler` moves the knob, and `react-native-reanimated` keeps it smooth. Near the end it counts, before that a spring brings it back. Add a small buzz, and lock it while the server works.',
    trap: 'Dragging is hard for some people, and with a screen reader it does not work: also offer a way with taps. Use it only for money or things nobody can undo, or people get tired of it. Keep the knob away from the edge, where Back starts.',
    docs: [
      { title: 'Gesture Handler: pan gesture', url: 'https://docs.swmansion.com/react-native-gesture-handler/docs/gestures/use-pan-gesture' },
      { title: 'React Native docs: actions for screen readers', url: 'https://reactnative.dev/docs/accessibility' },
      { title: 'W3C: always offer a way without dragging', url: 'https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html' },
    ],
    refs: [
      { title: 'Uber: drivers swipe to start and to end a trip', url: 'https://www.uber.com/us/en/drive/driver-app/' },
      { title: 'Robinhood help: swipe up to send the order', url: 'https://robinhood.com/us/en/support/articles/selling-a-stock/' },
      { title: 'Bag Rescue: the swipe at the counter in Too Good To Go', url: 'https://bagrescue.com/blog/how-does-too-good-to-go-work' },
      { title: 'Baymard: how to stop taps by accident', url: 'https://baymard.com/research-articles/handling-accidental-taps-on-touch-devices' },
    ],
    seenIn: ['Uber Driver', 'Robinhood', 'Too Good To Go'],
    words: 'slide to confirm swipe to confirm slide to pay slider button swipe button accidental tap Gesture.Pan usePanGesture knob thumb track unlock',
    apps: ['money', 'rides', 'food', 'home'],
    variants: [
      { name: 'A knob you slide to the side', about: 'The words on the track say what will happen: “Start trip”. Works well for people who are busy with their hands.' },
      { name: 'Swipe the whole page up', about: 'After you check the order, one swipe up sends it. Robinhood does it. Feels big, so use it for one thing only.' },
      { name: 'Swipe while someone watches', about: 'At the counter you swipe in front of the staff, and that shows you picked it up. Too Good To Go does it.' },
    ],
    picture: {
      beats: 5,
      still: 3,
      alt: 'A slider says: slide to open. A finger drags the knob halfway and lets go, and the knob jumps back. The second time the finger drags it to the end, the slider turns green and the roof of a beehive opens.',
      draw: (beat) => {
        const x = [0, 34, 0, 72, 76][beat];
        const done = beat === 4;
        return (
          <Phone os="ios" view="bottom">
            <Move rotate={done ? -18 : 0} origin={[34, 164]} ms={600}>
              <path d="M32 166 L38 158 H82 L88 166 Z" fill={C.ink} />
            </Move>
            <Block x={37} y={168} w={46} h={11} r={2} fill={C.amber} />
            <Block x={37} y={181} w={46} h={11} r={2} fill={C.amber} />
            <Block x={53} y={184} w={14} h={5} r={2.5} fill={C.ink} />
            <Block x={8} y={206} w={104} h={28} r={14} fill={done ? C.green : C.fill} />
            <Move show={x > 20 && !done}>
              <Block x={10} y={208} w={x + 24} h={24} r={12} fill={C.blue} opacity={0.35} />
            </Move>
            <Move show={x < 20}>
              <Words x={71} y={223.4} size={9.5} bold middle color={C.soft}>
                Slide to open
              </Words>
            </Move>
            <Move show={done}>
              <Words x={48} y={223.6} size={10.5} bold middle color={C.on}>
                Open
              </Words>
            </Move>
            <Move x={x} ms={beat === 2 ? 350 : 700}>
              <circle cx={22} cy={220} r={11.5} fill={done ? C.on : C.blue} />
              <Move show={!done}>
                <Icon of={ChevronsRight} x={14.5} y={212.5} size={15} color={C.on} weight={2.8} />
              </Move>
              <Move show={done}>
                <Icon of={Check} x={15} y={213} size={14} color={C.green} weight={3.2} />
              </Move>
              <Tap x={25} y={227} on={beat === 1 || beat === 3} />
            </Move>
          </Phone>
        );
      },
    },
  },
  {
    id: 'glowing-photo',
    name: 'Photos that glow brighter than the page',
    what: 'The lamp in the photo is really brighter than the white around it, like in the phone’s own photo app. The page stays as it was.',
    use: 'A lantern festival app: open a photo and the lanterns seem to be lit, while the night around them stays dark.',
    android: { since: 'Android 14', effort: 'native', note: 'Only on screens that can show HDR.' },
    ios: { since: 'iOS 17', effort: 'library', note: 'Only on screens that can show HDR.' },
    how: 'iOS: `preferHighDynamicRange` on the `Image` of `expo-image`. Android: a few lines of Kotlin that set the window to `COLOR_MODE_HDR` while such a photo is open, and set it back after.',
    trap: 'The extra light is a second small picture inside the file, a **gain map**. Many tools that shrink or change photos throw it away, and then nothing glows. So check your server first. On Android, screenshots don’t show the glow.',
    unsure: 'The docs of `expo-image` name only iOS and tvOS for this. We could not confirm that it keeps the extra light on Android. Try it on a real phone.',
    docs: [
      { title: 'Android docs: show Ultra HDR photos', url: 'https://developer.android.com/media/grow/ultra-hdr/display' },
      { title: 'Apple docs: how much a photo may glow', url: 'https://developer.apple.com/documentation/uikit/uiimageview/preferredimagedynamicrange' },
      { title: 'Expo docs: image', url: 'https://docs.expo.dev/versions/latest/sdk/image/' },
    ],
    refs: [
      { title: 'Android blog: how Instagram did it in 3 months', url: 'https://android-developers.googleblog.com/2024/08/instagrams-early-adoption-of-ultra-hdr-transforms-user-experience.html' },
      { title: 'Meta engineers: HDR photos in Instagram and Threads', url: 'https://engineering.fb.com/2024/03/26/android/instagram-threads-hdr-photos/' },
      { title: 'Apple talk: support HDR images in your app', url: 'https://developer.apple.com/videos/play/wwdc2023/10181/' },
      { title: 'XHDR: which apps keep the glow, and which lose it', url: 'https://xhdr.org/blog/which-apps-support-hdr-photos' },
    ],
    seenIn: ['Instagram', 'Threads'],
    words: 'HDR photo Ultra HDR gain map gainmap high dynamic range EDR bright COLOR_MODE_HDR preferHighDynamicRange expo-image brightness ISO 21496',
    hidden: true,
    apps: ['social'],
    variants: [
      { name: 'Full glow', about: 'For one open photo on the whole screen. The lights get as bright as the screen can go.' },
      { name: 'A little glow', about: 'For photos between normal text and buttons, so they don’t shout. Apple calls it `constrainedHigh`. `expo-image` can’t pick it.', only: 'ios' },
    ],
    picture: {
      beats: 3,
      still: 2,
      alt: 'A photo of three lanterns at night on a white page. The lanterns light up and shine over the edge of the photo. Next to the phone, a bar for the light grows past the line of the white page.',
      draw: (beat) => {
        const glow = [0, 0.55, 1][beat];
        const lamps = [[32, 68, 10, 48], [62, 72, 13, 51], [91, 67, 9, 47]];
        return (
          <>
            <Phone os="android" cx={98}>
              <AppBar title="Lanterns" />
              <Block x={8} y={34} w={104} h={62} r={7} fill={C.night} />
              <path d="M8 40 Q60 62 112 40" fill="none" stroke={C.soft} strokeWidth={1} />
              {lamps.map(([x, y, r, wire]) => (
                <g key={x}>
                  <Move show={glow > 0} scale={0.4 + glow * 0.6} origin={[x, y]} ms={700}>
                    <circle cx={x} cy={y} r={r * 2.5} fill={C.amber} opacity={0.22} />
                    <circle cx={x} cy={y} r={r * 1.75} fill={C.amber} opacity={0.4} />
                  </Move>
                  <path d={`M${x} ${wire} V${y - r * 0.8}`} stroke={C.soft} strokeWidth={1} />
                  <ellipse cx={x} cy={y} rx={r} ry={r * 0.86} fill={C.amber} opacity={glow > 0 ? 1 : 0.55} style={{ transition: 'opacity .6s ease' }} />
                  <Move show={glow > 0} scale={0.5 + glow * 0.5} origin={[x, y]} ms={700}>
                    <ellipse cx={x} cy={y} rx={r * 0.62} ry={r * 0.55} fill={C.on} />
                  </Move>
                </g>
              ))}
            </Phone>
            <Block x={245} y={32} w={18} h={108} r={9} fill={C.fill} line={C.line} />
            <Block x={245} y={140 - (46 + glow * 58)} w={18} h={46 + glow * 58} r={9} fill={C.amber} />
            <path d="M238 86 H270" stroke={C.ink} strokeWidth={2} strokeDasharray="4 3" />
            <Words x={254} y={23} size={10} bold middle>
              Light
            </Words>
            <Words x={233} y={83} size={9} end color={C.soft}>
              white
            </Words>
            <Words x={233} y={94} size={9} end color={C.soft}>
              page
            </Words>
          </>
        );
      },
    },
  },
  {
    id: 'hide-amounts',
    name: 'Turn the phone over to hide the money',
    what: 'You look at your money on the train. Lay the phone on its face for a moment, and all amounts are blurred. Do it again and they are back.',
    use: 'A pocket money app for children: show a friend the piggy bank you painted, but not how much is in it.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'Any version', effort: 'library' },
    how: '`Accelerometer` from `expo-sensors`: the number `z` changes its sign when the phone lies on its face. Keep “hidden” in one place, and let one `Amount` component draw every amount: as a number, or as dots. Save it for the next start.',
    trap: 'Many people lay the phone on its face to make it quiet. Then the amounts hide, or worse, come back by surprise. So also give a button with an eye, and a switch for the flip. Hide amounts in widgets, notifications and for screen readers too.',
    docs: [
      { title: 'Expo docs: accelerometer', url: 'https://docs.expo.dev/versions/latest/sdk/accelerometer/' },
      { title: 'Android docs: motion sensors', url: 'https://developer.android.com/develop/sensors-and-location/sensors/sensors_motion' },
    ],
    refs: [
      { title: 'Trading 212 help: flip the phone to blur the numbers', url: 'https://helpcentre.trading212.com/hc/en-us/articles/34887476742045-Introducing-Visual-Privacy-Mode' },
      { title: 'Trading 212 forum: what people like and don’t like', url: 'https://community.trading212.com/t/introducing-privacy-mode/91187' },
      { title: 'Kitty Giraudel: how the bank N26 built it for the web', url: 'https://kittygiraudel.com/2018/08/01/building-the-n26-discreet-mode/' },
    ],
    seenIn: ['Trading 212'],
    words: 'privacy mode discreet mode hide balance blur amounts flip phone face down eye icon accelerometer bank shoulder surfing',
    hidden: true,
    apps: ['money'],
    variants: [
      { name: 'Turn the phone over', about: 'Quick, and nobody sees you do it. Explain it the first time it happens.' },
      { name: 'A button with an eye', about: 'Easy to find, and it works for everybody. Put it next to the biggest amount.' },
    ],
    picture: {
      beats: 3,
      still: 2,
      alt: 'A phone shows how much money is in a piggy bank, and somebody next to it looks. The phone is turned over, so you see its back. Turned again, the amounts are only dots, and the eye next to it is crossed out.',
      draw: (beat) => {
        const back = beat === 1;
        const hidden = beat >= 1;
        const amount = (key: string, x: number, y: number, size: number, text: string, end?: boolean) => (
          <g key={key}>
            <Move show={!hidden}>
              <Words x={x} y={y} size={size} bold end={end}>
                {text}
              </Words>
            </Move>
            <Move show={hidden}>
              {[0, 1, 2, 3].map((i) => (
                <circle key={i} cx={end ? x - size * 0.3 - i * size * 0.62 : x + size * 0.3 + i * size * 0.62} cy={y - size * 0.34} r={size * 0.22} fill={C.soft} />
              ))}
            </Move>
          </g>
        );
        return (
          <>
            <Phone os="ios" cx={98}>
              <Icon of={PiggyBank} x={10} y={25} size={30} color={C.rose} />
              {amount('all', 46, 46.5, 15.5, '€ 84.20')}
              {[
                ['Lemonade', '+ 6.50'],
                ['Comic', '– 4.00'],
              ].map(([name, text], i) => (
                <g key={name}>
                  <Block x={8} y={62 + i * 21} w={104} h={18} r={6} />
                  <Words x={15} y={74 + i * 21} size={8.5}>
                    {name}
                  </Words>
                  {amount(name, 106, 74 + i * 21, 8.5, text, true)}
                </g>
              ))}
            </Phone>
            <Move show={back} scale={back ? 1 : 0.94} origin={[98, 100]} ms={300}>
              <Block x={2} y={8} w={192} h={200} r={31} fill={C.ink} />
              <Block x={7} y={13} w={182} h={200} r={27} fill={C.violet} />
              <Block x={20} y={26} w={62} h={62} r={18} fill={C.ink} opacity={0.35} />
              <circle cx={40} cy={46} r={12} fill={C.ink} />
              <circle cx={62} cy={68} r={12} fill={C.ink} />
              <circle cx={40} cy={46} r={5} fill={C.sky} />
              <circle cx={62} cy={68} r={5} fill={C.sky} />
            </Move>
            <Face x={238} y={46} r={25} fill={C.amber} />
            <Move show={!hidden}>
              <Icon of={Eye} x={224} y={80} size={28} color={C.rose} />
            </Move>
            <Move show={hidden} scale={hidden ? 1 : 0.6} origin={[238, 94]}>
              <Icon of={EyeOff} x={224} y={80} size={28} color={C.green} />
            </Move>
            <Words x={238} y={124} size={9.5} middle color={C.soft}>
              next seat
            </Words>
          </>
        );
      },
    },
  },
];
