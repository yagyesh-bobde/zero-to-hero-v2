import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Badge, Btn, Note, Rich, Slider, useTimeouts } from '../../kit';
import { choice, codeStep, type CodeViewProps, type FillViewProps, type Lesson, type WatchProps } from '../../types';

/* ---------- a tiny canvas: one function call for each dot ---------- */

type Color = [number, number, number];
const TRANSPARENT = null;

function paint(canvas: HTMLCanvasElement | null, colorAt: (x: number, y: number) => Color | null) {
  const context = canvas?.getContext('2d');
  if (!canvas || !context) return;
  const image = context.createImageData(canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      const color = colorAt(x, y);
      const at = (y * canvas.width + x) * 4;
      if (!color) continue;
      image.data.set([color[0] * 255, color[1] * 255, color[2] * 255, 255], at);
    }
  }
  context.putImageData(image, 0, 0);
}

/* ---------- watch ---------- */

const WIDE = 32;
const HIGH = 20;
const DOTS = WIDE * HIGH;
const TICKS = 40;
const TICK = 80;

function sea(x: number, y: number, time: number, evening: boolean): Color {
  const top = 7 + Math.sin(x / 3 + time * 3) * 2 + Math.sin(x / 7 - time * 2) * 1.5;
  if (y < top) return evening ? [1, 0.62 - y * 0.02, 0.42] : [0.72, 0.88, 1];
  const deep = (y - top) / HIGH;
  return evening ? [0.42 - deep * 0.35, 0.2, 0.45 - deep * 0.2] : [0.05, 0.52 - deep * 0.45, 0.85 - deep * 0.4];
}

type Job = 'one' | 'move' | 'number';
const JOBS: [Job, string][] = [
  ['one', 'Draw one picture'],
  ['move', 'Make it move'],
  ['number', 'Change one number'],
];
const STORY: Record<Job, string> = {
  one: 'Both ran the **same small function** 640 times. The left side did it one dot after another. The right side did all dots at the same time.',
  move: 'The left side never catches up. When the last dot is done, the first one is already old. The right side draws the whole sea new for **every** picture.',
  number: 'We changed only one number, called “evening”. The function stayed the same, but every dot got a new answer. Such a number is called a **uniform**.',
};

function Watch({ done }: WatchProps) {
  const left = useRef<HTMLCanvasElement>(null);
  const right = useRef<HTMLCanvasElement>(null);
  const dots = useRef<(Color | null)[]>(Array.from({ length: DOTS }, () => TRANSPARENT));
  const evening = useRef(false);
  const time = useRef(0);
  const [job, setJob] = useState<Job | null>(null);
  const [running, setRunning] = useState(false);
  const [count, setCount] = useState(0);
  const [drawn, setDrawn] = useState(false);
  const [seen, setSeen] = useState<Job[]>([]);
  const { after, clear } = useTimeouts();

  const start = (next: Job) => {
    clear();
    setJob(next);
    setRunning(true);
    setDrawn(true);
    setCount(0);
    if (next === 'one') dots.current = dots.current.map(() => TRANSPARENT);
    if (next === 'number') evening.current = !evening.current;
    const share = DOTS / TICKS;
    for (let tick = 0; tick < TICKS; tick += 1) {
      after(tick * TICK, () => {
        if (next === 'move') time.current += TICK / 1000;
        const now = time.current;
        for (let i = tick * share; i < (tick + 1) * share; i += 1) dots.current[i] = sea(i % WIDE, Math.floor(i / WIDE), now, evening.current);
        paint(left.current, (x, y) => dots.current[y * WIDE + x]);
        paint(right.current, (x, y) => sea(x, y, now, evening.current));
        setCount((tick + 1) * share);
      });
    }
    after(TICKS * TICK, () => {
      setRunning(false);
      const all = [...new Set([...seen, next])];
      setSeen(all);
      if (all.length === JOBS.length) done();
    });
  };

  const screens = [
    { name: 'One after another', ref: left, badge: `${count} of ${DOTS} dots`, tone: count === DOTS ? 'good' : 'warn' },
    { name: 'All at the same time', ref: right, badge: `${drawn ? DOTS : 0} of ${DOTS} dots`, tone: 'good' },
  ] as const;
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        {screens.map((one) => (
          <div key={one.name} className="grid min-w-0 content-start justify-items-start gap-2">
            <span className="text-sm font-medium">{one.name}</span>
            <canvas ref={one.ref} width={WIDE} height={HIGH} role="img" aria-label={`A sea made of dots. ${one.name}.`} className="block w-full rounded-xl border bg-muted [image-rendering:pixelated]" style={{ aspectRatio: `${WIDE} / ${HIGH}` }} />
            <Badge tone={drawn ? one.tone : 'plain'}>{one.badge}</Badge>
          </div>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {JOBS.map(([id, name]) => (
          <Btn key={id} variant={job === id ? 'soft' : 'outline'} onClick={() => start(id)} disabled={running || (id !== 'one' && !drawn)}>
            {name}
          </Btn>
        ))}
      </div>
      <div className="min-h-[122px] sm:min-h-[80px]">
        <Note live>
          <Rich>{!job ? 'Every dot of the picture asks the same question: “Which colour am I?”' : running ? 'Look at the left side, then at the right side.' : STORY[job]}</Rich>
        </Note>
      </div>
    </div>
  );
}

/* ---------- code picture ---------- */

const BOX = { width: 300, height: 120 };
const PLACES = { 'x = 0': 0, 'x = 39': 39, 'x = 118': 118 } as const;
const MOMENTS = { '0 ms': 0, '628 ms': 628 } as const;
type WaterValues = { dot: keyof typeof PLACES; clock: keyof typeof MOMENTS };
const waterAt = (x: number, ms: number) => {
  const wave = Math.sin(x / 25 + ms / 400);
  return { wave, green: 0.4 + 0.2 * wave };
};
const short = (n: number) => (Math.abs(n) < 0.05 ? '0.0' : n.toFixed(1));

function WaterView({ values, index, isLast }: CodeViewProps<WaterValues>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ms = MOMENTS[values.clock];
  const x = PLACES[values.dot];
  const all = isLast || index === 0;
  useEffect(() => {
    paint(canvas.current, (dotX, dotY) => {
      const near = Math.abs(dotX * 3 + 1.5 - x) < 5 && Math.abs(dotY * 3 - 60) < 5;
      return all || near ? [0, waterAt(dotX * 3, ms).green, 0.8] : null;
    });
  }, [ms, x, all]);
  const { green } = waterAt(x, ms);
  return (
    <div className="grid gap-3">
      <div className="relative">
        <canvas ref={canvas} width={100} height={40} role="img" aria-label="Blue water with soft waves" className="block w-full rounded-xl border bg-muted [image-rendering:pixelated]" style={{ aspectRatio: '300 / 120' }} />
        <span aria-hidden className="absolute top-1/2 size-5 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_2px_#18181b]" style={{ left: `min(max(0px, calc(${(x / BOX.width) * 100}% - 10px)), calc(100% - 20px))` }} />
      </div>
      <div className="flex items-center gap-2.5 text-sm">
        <span className="size-7 shrink-0 rounded-lg border" style={{ background: `rgb(0 ${Math.round(green * 255)} 204)` }} />
        <span>
          The colour of the dot at <span className="font-mono">{values.dot}</span>
        </span>
      </div>
    </div>
  );
}

/* ---------- torch: a picture for the fill step ---------- */

const CAVE = { wide: 60, high: 40, step: 5 };
const numberIn = (text: string) => (/^\d+(\.\d*)?$|^\.\d+$/.test(text.trim()) ? Number(text) : null);

function Torch({ values }: FillViewProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [finger, setFinger] = useState({ x: 200, y: 90 });
  const kind = (values.kind ?? '').trim();
  const from = (values.from ?? '').trim();
  const size = numberIn(values.size ?? '');
  const solid = numberIn(values.solid ?? '');
  const typed = [kind, from, values.size ?? '', values.solid ?? ''].every((text) => text.trim() !== '');
  const works = (kind === 'vec2' || kind === 'float2') && (from === 'finger' || from === 'pos') && size !== null && solid !== null;

  useEffect(() => {
    paint(canvas.current, (x, y) => {
      if (!works) return [0.09, 0.09, 0.11];
      const dot = { x: (x + 0.5) * CAVE.step, y: (y + 0.5) * CAVE.step };
      const target = from === 'finger' ? finger : dot;
      const far = Math.hypot(dot.x - target.x, dot.y - target.y);
      const light = Math.min(1, solid);
      // What is painted on the wall, under the shader.
      const wall: Color = (Math.floor(dot.x / 25) + Math.floor(dot.y / 25)) % 2 ? [0.62, 0.52, 0.45] : [0.55, 0.45, 0.39];
      const lit: Color = [1, 0.9, 0.5];
      if (far < size) return [0, 1, 2].map((i) => lit[i] * light + wall[i] * (1 - light)) as Color;
      return [0.05, 0.05, 0.15];
    });
  }, [works, from, size, solid, finger]);

  const point = (event: PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setFinger({ x: ((event.clientX - box.left) / box.width) * 300, y: ((event.clientY - box.top) / box.height) * 200 });
  };
  const story = !typed
    ? 'Fill all four gaps, and the light goes on.'
    : !works
      ? 'This doesn’t compile. On a phone, `Make` throws an error and there is no picture.'
      : from === 'pos'
        ? 'Every dot measures the way to **itself**. That is always 0, so every dot is lit.'
        : solid === 0
          ? 'The light is there, but you look straight through it.'
          : 'Move your finger or the mouse over the cave.';
  return (
    <div className="grid gap-3">
      <canvas ref={canvas} width={CAVE.wide} height={CAVE.high} onPointerMove={point} onPointerDown={point} role="img" aria-label="A dark cave with a round light" className="block w-full touch-none rounded-xl border [image-rendering:pixelated]" style={{ aspectRatio: '3 / 2' }} />
      <Slider label="Finger, from left to right" min={0} max={300} step={5} value={Math.round(finger.x / 5) * 5} onChange={(x) => setFinger((old) => ({ ...old, x }))} />
      <Note live>
        <Rich>{story}</Rich>
      </Note>
    </div>
  );
}

export const lesson: Lesson = {
  id: 'shaders',
  goal: 'read a small shader, change it, and say when an app needs one and when a normal gradient is enough.',
  words: [
    ['Graphics chip', 'The part of the phone that draws. Also called GPU. It does thousands of tiny jobs at the same time.'],
    ['Shader', 'A small program for the graphics chip. It runs once for every dot and answers with a colour.'],
    ['Skia', 'A drawing library. Android and Chrome draw with it, and React Native apps can add it.'],
    ['SkSL', 'The language for shaders in Skia. It looks a bit like C.'],
    ['Uniform', 'A number that you send to the shader from outside. It is the same for every dot.'],
    ['vec2, vec4', 'A pack of two or four numbers. A position is a `vec2`, a colour is a `vec4`.'],
  ],
  steps: [
    {
      kind: 'watch',
      title: 'Who is faster: one or many?',
      intro: 'A phone screen has more than two million dots. For moving water, fire or a soft glow, **every dot needs a new colour, up to 60 times a second** or more. Here is a small sea with only 640 dots. Draw it in two ways.',
      View: Watch,
      takeaway: 'A shader is **one tiny function** that says the colour of **one** dot. The graphics chip runs it for all dots together. That is why it can draw things that JavaScript never could in time.',
      simulated: 'Both pictures are really worked out dot by dot, with the same function, but by JavaScript in your browser. We slowed the left one down. A real graphics chip works in big groups of dots, not always all at once.',
    },
    codeStep({
      title: 'Here is the working code',
      intro: 'A swimming app shows moving water behind the title. It uses **React Native Skia** (`react-native-skia`), on Android and iOS. The text inside `Make` is the shader. It is not JavaScript. Pick a dot and a moment.',
      file: 'Water.jsx',
      lang: 'jsx',
      code: `
import { Canvas, Fill, Shader, Skia, useClock } from 'react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';

const water = Skia.RuntimeEffect.Make(\`
uniform float time;
vec4 main(vec2 pos) {
  float wave = sin(pos.x / 25.0 + time);
  return vec4(0.0, 0.4 + 0.2 * wave, 0.8, 1.0);
}\`);

export default function Water() {
  const clock = useClock();
  const uniforms = useDerivedValue(() => ({ time: clock.get() / 400 }));
  return (
    <Canvas style={{ width: 300, height: 120 }}>
      <Fill>
        <Shader source={water} uniforms={uniforms} />
      </Fill>
    </Canvas>
  );
}`,
      controls: {
        dot: choice('Which dot', ['x = 0', 'x = 39', 'x = 118']),
        clock: choice('The clock says', ['0 ms', '628 ms']),
      },
      frames: ({ dot, clock }) => {
        const { wave, green } = waterAt(PLACES[dot], MOMENTS[clock]);
        const time = short(MOMENTS[clock] / 400);
        return [
          { at: 'Skia.RuntimeEffect.Make', say: 'The shader text is turned into a program for the graphics chip. We do that **once**, outside the component.', vars: { runs: 'once' } },
          { at: 'useDerivedValue', say: 'The clock counts milliseconds on the **UI thread**. We make a slower number from it and call it `time`. React doesn’t draw again for this.', vars: { clock, time } },
          { at: 'uniform float time', say: 'Here the number arrives. A `float` is a number with a decimal point. It is the same for every dot.', vars: { time } },
          { at: 'vec4 main(vec2 pos)', say: `\`main\` runs for each dot. \`pos\` is where the dot is. We follow only the one at ${dot}. The others run at the same time.`, vars: { 'pos.x': String(PLACES[dot]), time } },
          { at: 'sin(pos.x / 25.0 + time)', say: '`sin` makes a wave: it goes softly up to 1 and down to -1, again and again. A different `x` means another place on the wave.', vars: { 'pos.x': String(PLACES[dot]), time, wave: short(wave) } },
          {
            at: 'return vec4(',
            say: `Red, green, blue, and how solid it is, each from 0 to 1. ${wave > 0.5 ? 'More green makes this dot **lighter**.' : wave < -0.5 ? 'Less green makes this dot **darker**.' : 'This dot is in the middle, not light and not dark.'}`,
            vars: { wave: short(wave), color: `0.0, ${short(green)}, 0.8, 1.0` },
          },
          { at: '<Shader source', say: 'All dots are done, and you see water. When the clock moves on, `time` changes and the chip draws again. The JS thread can rest.', vars: { dots: 'all', time } },
        ];
      },
      View: WaterView,
      more: {
        title: 'Which phones can do this?',
        body: 'Version 3 of React Native Skia needs **iOS 15.1**, or **Android 8** with a graphics system called Vulkan 1.1. The Play Store doesn’t offer the app to phones without it. Version 2 (`react-native-skia@2`) still gets fixes and works on older Android phones. Android also has shaders of its own, called `RuntimeShader`, and those need **Android 13**. Skia brings its own engine, so that limit is not yours. In older code you will see the name `@shopify/react-native-skia`. It is the same library before it moved. Don’t install both.',
      },
      simulated: 'Your browser works out this picture in JavaScript, with the same formula.',
    }),
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        {
          ask: 'The water now fills a phone screen of 1080 × 2400 dots. How often does `main` run for **one** picture?',
          right: 2,
          options: [
            ['Once', '`Make` runs once. `main` answers for one dot only, so one run would colour one dot.'],
            ['2,400 times, once for each row', 'A shader doesn’t know rows. It is asked for each single dot.'],
            ['About 2.6 million times', '1080 × 2400. At 60 pictures a second that is over 150 million runs a second. So each extra line in `main` counts.'],
          ],
        },
        {
          ask: 'The water is moving. Now the JS thread is busy for two seconds with a big list. What does the water do?',
          right: 0,
          options: [
            ['It keeps moving', 'The clock lives on the UI thread, and the graphics chip draws. Neither of them waits for JavaScript.'],
            ['It stops for two seconds, then jumps', 'That would happen if `time` were React state. Here it is a shared value.'],
            ['It gets slower', 'The clock counts real milliseconds, and it doesn’t know that JavaScript is busy.'],
          ],
        },
        {
          ask: 'A designer wants a background that goes from orange to pink. It **doesn’t move**. What do you ask the agent for?',
          right: 1,
          options: [
            ['A shader, because it is the fastest', 'It would work, but nobody in the team wants to look after shader code for two colours.'],
            ['A gradient component, or an image', 'A ready-made gradient does the job in one line. Keep shaders for things that move or bend.'],
            ['A `View` for every row of dots', 'That makes hundreds of views, and the screen gets slow.'],
          ],
        },
        {
          ask: 'Your app has 40 cards in a list. Somebody puts a moving shader on **every** card. What do people notice first?',
          right: 1,
          options: [
            ['Nothing, shaders are free', 'They are fast, not free. The chip now works all the time, also when nobody touches the phone.'],
            ['The phone gets warm, and scrolling stutters on older phones', 'Many moving canvases keep the chip busy for every picture. One is plenty, and it should stop when it is out of view.'],
            ['The app needs internet', 'A shader runs on the phone. It never asks a server.'],
          ],
        },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'A treasure game shows a dark cave. Around the finger there is a round light. From the finger to its edge it is **60**, in the same units as a `width`. The light must be **solid**, so nobody can look through it. This is shader code (SkSL), not JavaScript. The picture shows what you type.',
      file: 'torch.sksl',
      lang: 'js',
      code: `
uniform vec2 finger;

vec4 main([[kind]] pos) {
  float far = distance(pos, [[from]]);

  if (far < [[size]]) {
    return vec4(1.0, 0.9, 0.5, [[solid]]);
  }

  return vec4(0.05, 0.05, 0.15, 1.0);
}`,
      gaps: {
        kind: {
          answer: 'vec2',
          alts: ['float2'],
          hint: 'A position has two numbers, x and y. Look at the type of `finger`.',
          say: (v) => (v === 'vec4' ? 'That is a pack of four numbers, for a colour. A position has two.' : v === 'float' ? 'That is only one number. A position needs x **and** y.' : undefined),
        },
        from: {
          answer: 'finger',
          hint: '`distance` measures the way between two points. One is this dot. What is the other one?',
          say: (v) => (v === 'pos' ? 'The way from a dot to itself is always 0. Then every dot is lit.' : undefined),
        },
        size: {
          answer: '60.0',
          alts: ['60', '60.', '60.00'],
          hint: 'The text above says how far the light reaches. In shaders we write numbers with a point, like `25.0`.',
          say: (v) => (/^(30|30\.0|120|120\.0)$/.test(v) ? '`far` is measured from the middle to the edge, so take the number as it is.' : /[a-z%]/i.test(v) ? 'Only the number. A shader doesn’t know `px` or other units.' : undefined),
        },
        solid: {
          answer: '1.0',
          alts: ['1', '1.', '1.00'],
          hint: 'The fourth number says how solid the colour is. 0.0 is like clean glass. What is the other end?',
          say: (v) => (/^(100|255)(\.0?)?$/.test(v) ? 'In a shader these numbers go from 0 to 1, not to 100 or 255.' : /^0(\.0?)?$/.test(v) ? '0 means: not solid at all. You want the opposite.' : undefined),
        },
      },
      wrong: { kind: 'float', from: 'pos', size: '6.0', solid: '0.0' },
      View: Torch,
      passed: 'You wrote a shader. In the app, a gesture puts the finger into a shared value, and that goes in as the uniform `finger`.',
      simulated: 'Your browser draws this with JavaScript, in big dots. The words are the real ones from SkSL. If you ever want a colour that is half see-through, Skia also wants its red, green and blue made smaller by the same amount.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      task: 'A drop falls into a pool, and a **ring** grows. Write it as a shader, but in JavaScript. `dot` runs for every dot, like `main`. `x`, `y` and `time` go from 0 to 1, and the middle is `0.5, 0.5`. How far is this dot from the middle? If that is **less than 0.05 away from `time`**, return white: `[1, 1, 1]`. If not, return water: `[0, 0.3, 0.6]`.',
      file: 'dot.js',
      starter: `export default function dot(x, y, time) {
  // 1. How far from the middle?
  // Math.hypot(sideways, down)
  // 2. Is that nearly time?
  // Math.abs(-3) is 3
  return [0, 0.3, 0.6];
}
`,
      answer: `export default function dot(x, y, time) {
  const far = Math.hypot(x - 0.5, y - 0.5);

  if (Math.abs(far - time) < 0.05) {
    return [1, 1, 1];
  }
  return [0, 0.3, 0.6];
}
`,
      alts: [
        `const dot = (x, y, time) => {
  const dx = x - 0.5;
  const dy = y - 0.5;
  const far = Math.sqrt(dx * dx + dy * dy);
  return far > time - 0.05 && far < time + 0.05 ? [1, 1, 1] : [0, 0.3, 0.6];
};
export default dot;`,
      ],
      wrong: [
        `export default function dot(x, y, time) {
  const far = Math.hypot(x - 0.5, y - 0.5);
  return far < time ? [1, 1, 1] : [0, 0.3, 0.6];
}`,
        `export default function dot(x, y, time) {
  const far = Math.hypot(x, y);
  return Math.abs(far - time) < 0.05 ? [1, 1, 1] : [0, 0.3, 0.6];
}`,
        `export default function dot(x, y, time) {
  const far = Math.abs(x - 0.5) + Math.abs(y - 0.5);
  return Math.abs(far - time) < 0.05 ? [1, 1, 1] : [0, 0.3, 0.6];
}`,
        `export default function dot(x, y, time) {
  const far = Math.hypot(x - 0.5, y - 0.5);
  return Math.abs(far - time) < 0.05 ? [255, 255, 255] : [0, 0.3, 0.6];
}`,
        `export default function dot(x, y, time) {
  const far = Math.hypot(x - 0.5, y - 0.5);
  return Math.abs(far - 0.2) < 0.05 ? [1, 1, 1] : [0, 0.3, 0.6];
}`,
      ],
      hints: [
        '`x - 0.5` says how far the dot is to the side, and `y - 0.5` how far up or down.',
        '`Math.hypot(a, b)` gives the straight way from both: `const far = Math.hypot(x - 0.5, y - 0.5);`',
        '“Nearly the same” means: the difference is small. `Math.abs(far - time)` is the difference without a minus sign.',
        'Put it together: `if (Math.abs(far - time) < 0.05) return [1, 1, 1];`. The water comes after that.',
      ],
      run: {
        env: 'web',
        preview: `
const SIZE = 48;
function paint(canvas, time) {
  const context = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  if (!context || typeof dot !== 'function') return 'Your picture comes here. The function must be called dot.';
  const image = context.createImageData(SIZE, SIZE);
  let bad = '';
  for (let i = 0; i < SIZE * SIZE; i += 1) {
    let color = null;
    try { color = dot((i % SIZE + 0.5) / SIZE, (Math.floor(i / SIZE) + 0.5) / SIZE, time); } catch (error) { bad = 'Your function stopped with an error: ' + error.message; }
    if (bad) break;
    if (!Array.isArray(color)) { bad = 'This dot got no colour. Return a list like [1, 1, 1].'; break; }
    image.data.set([color[0] * 255, color[1] * 255, color[2] * 255, 255], i * 4);
  }
  context.putImageData(image, 0, 0);
  return bad;
}
function Preview() {
  const canvas = React.useRef(null);
  const [time, setTime] = React.useState(0.2);
  const [moves, setMoves] = React.useState(true);
  const [bad, setBad] = React.useState('');
  React.useEffect(() => { setBad(paint(canvas.current, time)); }, [time]);
  React.useEffect(() => {
    if (!moves) return undefined;
    const timer = setInterval(() => setTime((old) => (old >= 0.8 ? 0 : Math.round((old + 0.02) * 100) / 100)), 80);
    return () => clearInterval(timer);
  }, [moves]);
  return (
    <div style={{ display: 'grid', gap: 10, justifyItems: 'center' }}>
      <canvas ref={canvas} width={SIZE} height={SIZE} style={{ width: 240, height: 240, borderRadius: 16, background: '#e4e4e7', imageRendering: 'pixelated' }} />
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <button onClick={() => setMoves(!moves)}>{moves ? 'Pause' : 'Play'}</button>
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>time = {time.toFixed(2)}</span>
      </div>
      {bad ? <p style={{ margin: 0 }}>{bad}</p> : null}
    </div>
  );
}
const kindOf = (color) => {
  if (!Array.isArray(color) || color.length < 3) return 'no colour';
  const same = (want) => want.every((part, i) => Math.abs(part - color[i]) < 0.01);
  return same([1, 1, 1]) ? 'white' : same([0, 0.3, 0.6]) ? 'water' : 'the colour [' + color.join(', ') + ']';
};
const look = (x, y, time) => {
  if (typeof dot !== 'function') throw new Error('We can’t find your function. Keep the name dot: export default function dot(x, y, time)');
  return kindOf(dot(x, y, time));
};`,
        checks: [
          {
            name: 'The ring is white',
            run: async (t) => {
              const right = await t.eval('look(0.7, 0.5, 0.2)');
              t.expect(right === 'white', `At time 0.2, the dot at 0.7, 0.5 is exactly 0.2 from the middle. It should be white \`[1, 1, 1]\`, but it is ${right}.`);
              const below = await t.eval('look(0.5, 0.7, 0.2)');
              t.expect(below === 'white', `At time 0.2, the dot at 0.5, 0.7 is on the ring too. It should be white, but it is ${below}. Do you use \`y\`?`);
            },
          },
          {
            name: 'Inside and outside is water',
            run: async (t) => {
              const middle = await t.eval('look(0.5, 0.5, 0.2)');
              t.expect(middle === 'water', `At time 0.2, the middle should be water again, \`[0, 0.3, 0.6]\`, but it is ${middle}. We want a ring, not a full circle.`);
              const corner = await t.eval('look(0.95, 0.95, 0.2)');
              t.expect(corner === 'water', `At time 0.2, the dot in the corner is far away from the ring. It should be water, but it is ${corner}.`);
            },
          },
          {
            name: 'The ring is round',
            run: async (t) => {
              const slanted = await t.eval('look(0.712, 0.712, 0.3)');
              t.expect(slanted === 'white', `At time 0.3, the dot at 0.712, 0.712 is 0.3 from the middle, in a slanted line. It should be white, but it is ${slanted}. \`Math.hypot\` measures slanted ways.`);
              const between = await t.eval('look(0.65, 0.65, 0.3)');
              t.expect(between === 'water', `At time 0.3, the dot at 0.65, 0.65 is only 0.21 from the middle. It should be water, but it is ${between}.`);
            },
          },
          {
            name: 'The ring grows with time',
            run: async (t) => {
              const later = await t.eval('look(0.9, 0.5, 0.4)');
              t.expect(later === 'white', `At time 0.4, the ring should have reached the dot at 0.9, 0.5. But that dot is ${later}. Use \`time\`.`);
              const old = await t.eval('look(0.7, 0.5, 0.4)');
              t.expect(old === 'water', `At time 0.4, the ring has moved on from the dot at 0.7, 0.5. It should be water, but it is ${old}.`);
            },
          },
          {
            name: 'The ring is thin',
            run: async (t) => {
              const inside = await t.eval('look(0.74, 0.5, 0.2)');
              t.expect(inside === 'white', `At time 0.2, the dot at 0.74, 0.5 is 0.04 away from the ring line. That is less than 0.05, so it should be white, but it is ${inside}.`);
              const outside = await t.eval('look(0.77, 0.5, 0.2)');
              t.expect(outside === 'water', `At time 0.2, the dot at 0.77, 0.5 is 0.07 away from the ring line. It should be water, but it is ${outside}.`);
            },
          },
        ],
      },
      passed: 'You think like a shader now: not “draw a ring”, but “**am I** on the ring?”. In SkSL it is nearly the same: `distance`, `abs`, and a `vec4` at the end.',
    },
    {
      kind: 'review',
      title: 'An agent sent you this PR',
      pr: {
        title: 'Simpler clock for the fireplace',
        body: 'The fireplace on the start screen used three hooks from two libraries. Now `time` is **normal React state**, which everybody here knows. It is cleaned up when the screen closes. On my computer it looks the same.',
      },
      file: 'Fireplace.jsx',
      lang: 'jsx',
      diff: `
  export default function Fireplace({ warmth }) {
-   const clock = useClock();
-   const uniforms = useDerivedValue(() => ({ time: clock.get() / 1000, warmth }));
+   const [time, setTime] = useState(0);
+   useEffect(() => {
+     const timer = setInterval(() => setTime((t) => t + 0.016), 16);
+     return () => clearInterval(timer);
+   }, []);
+   const uniforms = { time, warmth };
    return (
      <Canvas style={{ width: 320, height: 240 }}>
        <Fill>
          <Shader source={fire} uniforms={uniforms} />
        </Fill>
      </Canvas>
    );
  }`,
      bug: {
        line: ['const [time, setTime] = useState(0);', 'const timer = setInterval(() => setTime((t) => t + 0.016), 16);'],
        why: 'Now React draws this component again about **60 times a second**, only to pass on one number. That is work for the JS thread, and the fire must wait in line there. When the thread is busy, the fire stands still.',
        miss: 'That line is fine. Look for the thing that happens again and again now. Which thread has to do it?',
        missAt: {
          'return () => clearInterval(timer);': 'The timer is cleaned up. That is right.',
          'const uniforms = { time, warmth };': 'A plain object is allowed here. The question is how often `time` changes, and who changes it.',
          '<Shader source={fire} uniforms={uniforms} />': 'This line didn’t change, and it was right before.',
        },
      },
      questions: [
        {
          ask: 'The agent says that it looks the same. When does a person see the difference?',
          right: 1,
          options: [
            ['Never, 16 ms is the same speed', 'The timer runs on the JS thread. It is on time only while that thread has nothing else to do.'],
            ['When the start screen loads its data, above all on a cheap phone', 'The JS thread is busy then. The fire stutters, and taps are answered later too.'],
            ['Only when the phone is offline', 'The clock has nothing to do with the internet.'],
          ],
        },
        {
          ask: 'What do you ask for?',
          right: 2,
          options: [
            ['Set the timer to 100 ms', 'Then the fire jumps ten times a second. And the JS thread still does the work.'],
            ['Wrap the component in `memo`', '`memo` helps when the parent draws again. Here the component changes its **own** state.'],
            ['Go back to `useClock` and `useDerivedValue`', 'The number then stays on the UI thread. React draws the fireplace once and is done.'],
          ],
        },
      ],
      takeaway: 'a number that changes in every picture belongs in a **shared value**, not in React state.',
    },
  ],
  recap: {
    points: [
      'A shader is a small function. It gets the position of one dot and answers with its colour.',
      'The graphics chip runs it for huge numbers of dots at the same time.',
      'Uniforms are the numbers from outside: time, a finger, a colour. Drive them with shared values, and React doesn’t draw again.',
      'For a still picture or two colours, use an image or a gradient. Nobody has to look after shader code then.',
      'A shader that always moves uses battery. Stop it when it is out of view, keep `main` short, and try it on an old phone.',
    ],
    explain: {
      ask: 'A teammate asks: “Why can’t we draw the moving water with normal Views?”',
      answer:
        'Because every single dot needs its own colour, and a new one for every picture. That is millions of small answers each time. Views are made for boxes and text, and JavaScript would work through the dots one by one. The graphics chip is built for this. We give it one tiny function and a few numbers, like the time, and it works on many dots at once.',
    },
    sources: [
      { title: 'React Native Skia: Shaders', url: 'https://wcandillon.github.io/react-native-skia/docs/shaders/overview' },
      { title: 'React Native Skia: Animations', url: 'https://wcandillon.github.io/react-native-skia/docs/animations/animations' },
      { title: 'React Native Skia: Installation', url: 'https://wcandillon.github.io/react-native-skia/docs/getting-started/installation' },
      { title: 'React Native Skia: Moving to version 3', url: 'https://wcandillon.github.io/react-native-skia/docs/getting-started/migration' },
      { title: 'React Native Skia: Gradients', url: 'https://wcandillon.github.io/react-native-skia/docs/shaders/gradients' },
      { title: 'Android: RuntimeShader', url: 'https://developer.android.com/reference/android/graphics/RuntimeShader' },
    ],
    versions:
      'Checked in December 2026 with React Native Skia 3.15. Version 3 needs React Native 0.79, iOS 15.1, and Android 8 with Vulkan 1.1. In version 3, a mistake in the shader text throws an error in `Make`. Android’s own `RuntimeShader` came with Android 13.',
  },
};
