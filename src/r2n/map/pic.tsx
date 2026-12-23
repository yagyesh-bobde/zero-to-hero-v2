/**
 * The drawing kit for the map. Every picture is one SVG of 280 by 180, so it looks the same small in a card and big in
 * the details. Colours only through `C`, so both themes work. Put real words only where they matter: grey `Lines` do the rest.
 */
import { createContext, useContext, useId, type ComponentType, type ReactNode, type SVGProps } from 'react';

export const W = 280;
export const H = 180;

/** Colours. `ink` on `paper`, `soft` for less important things, `line` for borders and empty shapes. */
export const C = {
  ink: 'var(--foreground)',
  paper: 'var(--card)',
  soft: 'var(--soft)',
  line: 'var(--strong-border)',
  fill: 'var(--muted)',
  blue: 'var(--pic-blue)',
  violet: 'var(--pic-violet)',
  green: 'var(--pic-green)',
  amber: 'var(--pic-amber)',
  rose: 'var(--pic-rose)',
  sky: 'var(--pic-sky)',
  /** Text and icons on top of a strong colour. */
  on: 'var(--pic-on)',
  night: 'var(--pic-night)',
  onNight: 'var(--pic-on-night)',
} as const;
export type Color = (typeof C)[keyof typeof C];

type Glyph = ComponentType<{ x?: number; y?: number; width?: number; height?: number; color?: string; strokeWidth?: number }>;

/* ---------- moving ---------- */

type MoveProps = { children: ReactNode; x?: number; y?: number; scale?: number; rotate?: number; show?: boolean; /** Point to scale and turn around. */ origin?: [number, number]; ms?: number };
/** Moves, grows, turns or fades its children when a beat changes the props. */
export function Move({ children, x = 0, y = 0, scale = 1, rotate = 0, show = true, origin = [0, 0], ms = 450 }: MoveProps) {
  return (
    <g
      style={{
        transform: `translate(${x}px, ${y}px) rotate(${rotate}deg) scale(${scale})`,
        transformOrigin: `${origin[0]}px ${origin[1]}px`,
        opacity: show ? 1 : 0,
        transition: `transform ${ms}ms cubic-bezier(.2,.8,.2,1), opacity ${Math.min(ms, 300)}ms ease-out`,
      }}
    >
      {children}
    </g>
  );
}
/** A finger pressing at x, y. */
export function Tap({ x, y, on = true, hold }: { x: number; y: number; on?: boolean; hold?: boolean }) {
  return (
    <Move show={on} scale={on ? 1 : 1.8} origin={[x, y]} ms={350}>
      <circle cx={x} cy={y} r={hold ? 13 : 9} fill={C.ink} opacity={0.18} />
      <circle cx={x} cy={y} r={6} fill={C.ink} opacity={0.55} stroke={C.paper} strokeWidth={1.5} />
    </Move>
  );
}

/* ---------- small parts ---------- */

type Box = { x: number; y: number; w: number; h: number };
/** A rounded box. */
export function Block({ x, y, w, h, r = 6, fill = C.fill, line, ...rest }: Box & { r?: number; fill?: string; line?: string } & Omit<SVGProps<SVGRectElement>, 'fill'>) {
  return <rect x={x} y={y} width={Math.max(0, w)} height={Math.max(0, h)} rx={r} fill={fill} stroke={line} style={{ transition: 'all .4s ease' }} {...rest} />;
}
/** Real words. Keep them short: 6 px per letter at size 10. */
export function Words({ x, y, children, size = 9, color = C.ink, bold, end, middle, mono }: { x: number; y: number; children: ReactNode; size?: number; color?: string; bold?: boolean; end?: boolean; middle?: boolean; mono?: boolean }) {
  return (
    <text x={x} y={y} fontSize={size} fill={color} fontWeight={bold ? 650 : 450} textAnchor={end ? 'end' : middle ? 'middle' : 'start'} fontFamily={mono ? 'var(--font-mono, monospace)' : undefined}>
      {children}
    </text>
  );
}
/** Grey bars that stand for text. One width per line. */
export function Lines({ x, y, w, gap = 7, h = 3.5, color = C.line }: { x: number; y: number; w: number[]; gap?: number; h?: number; color?: string }) {
  return (
    <>
      {w.map((width, i) => (
        <rect key={i} x={x} y={y + i * gap} width={width} height={h} rx={h / 2} fill={color} />
      ))}
    </>
  );
}
/** Any icon from lucide-react: `<Icon of={Heart} x={10} y={10} size={12} />`. */
export function Icon({ of: Of, x, y, size = 12, color = C.ink, weight = 2.2 }: { of: Glyph; x: number; y: number; size?: number; color?: string; weight?: number }) {
  return <Of x={x} y={y} width={size} height={size} color={color} strokeWidth={weight} />;
}
/** The icon of an app. */
export function AppIcon({ x, y, size = 18, fill = C.blue, of, badge }: { x: number; y: number; size?: number; fill?: string; of?: Glyph; badge?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={size} height={size} rx={size * 0.27} fill={fill} />
      {of && <Icon of={of} x={x + size * 0.22} y={y + size * 0.22} size={size * 0.56} color={C.on} />}
      {badge !== undefined && (
        <g>
          <circle cx={x + size - 1} cy={y + 1} r={5.5} fill={C.rose} />
          <Words x={x + size - 1} y={y + 3.4} size={7} color={C.on} bold middle>
            {badge}
          </Words>
        </g>
      )}
    </g>
  );
}
export function Button({ x, y, w, h = 14, label, fill = C.blue, color = C.on, size = 7.5, line }: { x: number; y: number; w: number; h?: number; label?: string; fill?: string; color?: string; size?: number; line?: string }) {
  return (
    <g>
      <Block x={x} y={y} w={w} h={h} r={h / 2} fill={fill} line={line} />
      {label && (
        <Words x={x + w / 2} y={y + h / 2 + size * 0.35} size={size} color={color} bold middle>
          {label}
        </Words>
      )}
    </g>
  );
}
export function Face({ x, y, r = 8, fill = C.violet, id }: { x: number; y: number; r?: number; fill?: string; id?: string }) {
  const clip = useId();
  return (
    <g aria-label={id}>
      <clipPath id={clip}>
        <circle cx={x} cy={y} r={r} />
      </clipPath>
      <circle cx={x} cy={y} r={r} fill={fill} />
      <g clipPath={`url(#${clip})`} fill={C.on}>
        <circle cx={x} cy={y - r * 0.2} r={r * 0.38} />
        <circle cx={x} cy={y + r * 1.02} r={r * 0.72} />
      </g>
    </g>
  );
}
/** A landscape that stands for a photo. */
export function Photo({ x, y, w, h, r = 5, sky = C.sky, land = C.green }: Box & { r?: number; sky?: string; land?: string }) {
  const clip = useId();
  return (
    <g>
      <clipPath id={clip}>
        <rect x={x} y={y} width={w} height={h} rx={r} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect x={x} y={y} width={w} height={h} fill={sky} />
        <circle cx={x + w * 0.76} cy={y + h * 0.28} r={Math.min(w, h) * 0.12} fill={C.amber} />
        <path d={`M${x} ${y + h} L${x + w * 0.34} ${y + h * 0.42} L${x + w * 0.58} ${y + h * 0.78} L${x + w * 0.74} ${y + h * 0.58} L${x + w} ${y + h} Z`} fill={land} />
      </g>
    </g>
  );
}
/** `value` from 0 to 1. */
export function Bar({ x, y, w, h = 4, value, fill = C.blue, track = C.line }: { x: number; y: number; w: number; h?: number; value: number; fill?: string; track?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={track} />
      <rect x={x} y={y} width={w * value} height={h} rx={h / 2} fill={fill} style={{ transition: 'width .6s ease' }} />
    </g>
  );
}
/** A label next to a drawing, with an optional small line under it. */
export function Tag({ x, y, children, sub, end, color = C.ink }: { x: number; y: number; children: string; sub?: string; end?: boolean; color?: string }) {
  return (
    <g>
      <Words x={x} y={y} size={10} bold end={end} color={color}>
        {children}
      </Words>
      {sub && (
        <Words x={x} y={y + 12} size={8.5} color={C.soft} end={end}>
          {sub}
        </Words>
      )}
    </g>
  );
}

/* ---------- phones ---------- */

/** Size of a phone screen in its own units. Draw with these numbers inside `<Phone>`. */
export const SCREEN = { w: 120, h: 250 };
const Os = createContext<'ios' | 'android'>('ios');

type View = 'top' | 'bottom' | 'whole';
type PhoneProps = {
  children?: ReactNode;
  os?: 'ios' | 'android';
  /** `top` shows the upper 105 units, big. `bottom` shows the lower 105. `whole` shows everything, small. */
  view?: View;
  /** Middle of the phone in the picture. Default: the middle. */
  cx?: number;
  /** `dark` gives a night wallpaper: for lock screens and home screens. */
  wall?: 'plain' | 'dark';
  /** Hide the clock row, for full-screen things. */
  bare?: boolean;
};
export function Phone({ children, os = 'ios', view = 'top', cx = W / 2, wall = 'plain', bare }: PhoneProps) {
  const clip = useId();
  const scale = view === 'whole' ? 0.64 : 1.5;
  const left = cx - (SCREEN.w * scale) / 2;
  const top = view === 'whole' ? (H - SCREEN.h * scale) / 2 : view === 'top' ? 14 : H - 14 - SCREEN.h * scale;
  const on = wall === 'dark' ? C.onNight : C.ink;
  return (
    <Os.Provider value={os}>
      <g transform={`translate(${left} ${top}) scale(${scale})`}>
        <rect x={-4} y={-4} width={SCREEN.w + 8} height={SCREEN.h + 8} rx={21} fill={C.ink} opacity={0.9} />
        <clipPath id={clip}>
          <rect width={SCREEN.w} height={SCREEN.h} rx={17} />
        </clipPath>
        <g clipPath={`url(#${clip})`}>
          <rect width={SCREEN.w} height={SCREEN.h} fill={wall === 'dark' ? C.night : C.paper} />
          {children}
          {!bare && (
            <g>
              <Words x={11} y={11} size={6.5} bold color={on}>
                9:41
              </Words>
              {os === 'ios' ? <rect x={44} y={4.5} width={32} height={9} rx={4.5} fill="#000" /> : <circle cx={60} cy={9} r={3} fill="#000" />}
              <rect x={97} y={6} width={12} height={6} rx={2} fill="none" stroke={on} strokeWidth={0.9} />
              <rect x={98.4} y={7.4} width={7} height={3.2} rx={1} fill={on} />
            </g>
          )}
        </g>
      </g>
    </Os.Provider>
  );
}
/** The big clock of a lock screen. Use inside `<Phone wall="dark">`. */
export function LockClock({ y = 40 }: { y?: number }) {
  return (
    <g>
      <Words x={60} y={y - 15} size={6.5} color={C.onNight} middle>
        Tuesday
      </Words>
      <Words x={60} y={y + 5} size={24} bold color={C.onNight} middle>
        9:41
      </Words>
    </g>
  );
}
const ICON_FILLS = [C.blue, C.green, C.amber, C.rose, C.violet, C.sky, C.soft, C.green, C.blue, C.amber, C.sky, C.violet];
/** Rows of app icons. Use inside `<Phone wall="dark">`. `skip` leaves holes for your own things. */
export function HomeIcons({ y = 24, rows = 3, skip = [] }: { y?: number; rows?: number; skip?: number[] }) {
  return (
    <g>
      {Array.from({ length: rows * 4 }, (_, i) =>
        skip.includes(i) ? null : <rect key={i} x={10 + (i % 4) * 27} y={y + Math.floor(i / 4) * 27} width={19} height={19} rx={5} fill={ICON_FILLS[i % ICON_FILLS.length]} opacity={0.85} />,
      )}
    </g>
  );
}
type NoteProps = {
  y: number;
  title: string;
  /** A line of real words, or leave out for grey bars. */
  text?: string;
  h?: number;
  fill?: string;
  of?: Glyph;
  /** Replaces the app icon, for example a `Face`. Draw it around 16, y + 15. */
  icon?: ReactNode;
  children?: ReactNode;
};
/** A notification card, 108 wide, at x = 6. Give it more `h` and draw extra things inside with your own numbers. */
export function Note({ y, title, text, h = 30, fill = C.blue, of, icon, children }: NoteProps) {
  const os = useContext(Os);
  return (
    <g>
      <rect x={6} y={y} width={108} height={h} rx={os === 'ios' ? 9 : 11} fill={C.paper} stroke={C.line} strokeWidth={0.6} style={{ transition: 'height .4s ease' }} />
      {icon ?? <AppIcon x={11} y={y + 6} size={16} fill={fill} of={of} />}
      <Words x={32} y={y + 13} size={7} bold>
        {title}
      </Words>
      {text ? (
        <Words x={32} y={y + 22} size={6.5} color={C.soft}>
          {text}
        </Words>
      ) : (
        <Lines x={32} y={y + 18} w={[62]} />
      )}
      {children}
    </g>
  );
}
/** The bar with a title at the top of an app. */
export function AppBar({ title, y = 18 }: { title: string; y?: number }) {
  return (
    <g>
      <Words x={10} y={y + 11} size={10} bold>
        {title}
      </Words>
    </g>
  );
}

/* ---------- other screens ---------- */

type FrameProps = Box & { children?: ReactNode; r?: number; edge?: number; fill?: string };
/** Any other screen: a tablet, a TV, a laptop. Children draw in picture units, from the frame's own 0, 0. */
export function Frame({ x, y, w, h, r = 8, edge = 4, fill = C.paper, children }: FrameProps) {
  const clip = useId();
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-edge} y={-edge} width={w + edge * 2} height={h + edge * 2} rx={r + edge} fill={C.ink} opacity={0.9} />
      <clipPath id={clip}>
        <rect width={w} height={h} rx={r} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect width={w} height={h} fill={fill} />
        {children}
      </g>
    </g>
  );
}
/** A watch, 92 by 104 inside. Children draw from 0, 0. */
export function Watch({ cx = W / 2, children, round }: { cx?: number; children?: ReactNode; round?: boolean }) {
  const w = round ? 104 : 92;
  return (
    <g>
      <rect x={cx - 27} y={6} width={54} height={168} rx={10} fill={C.line} />
      <Frame x={cx - w / 2} y={H / 2 - 52} w={w} h={104} r={round ? 52 : 24} edge={6} fill="#000">
        {children}
      </Frame>
    </g>
  );
}
