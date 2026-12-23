/**
 * Building blocks for lesson pictures. Use these before making your own, so every lesson feels like
 * one course. They all work at 340px wide, in light and dark, and with a keyboard.
 */
import { ChevronRight, File, Folder, FolderOpen, Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Badge, Btn, Card, Choice, Note, Rich, Toggle, TONES, type Tone } from '../ui/basics';
import { cn } from '../ui/cn';
import { CodeLines } from '../ui/CodeLines';

export { Badge, Btn, Card, Choice, CodeLines, cn, Note, Rich, Toggle };
export type { Tone };

/* ---------- layout ---------- */

/** Things side by side on a laptop, stacked on a phone. */
export function Sides({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('grid min-w-0 gap-5 sm:grid-cols-2', className)}>{children}</div>;
}
export function Side({ label, tone = 'plain', children, className }: { label: string; tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <section className={cn('grid min-w-0 content-start gap-3', className)}>
      <div>
        <Badge tone={tone}>{label}</Badge>
      </div>
      {children}
    </section>
  );
}
export function Panel({ title, right, children, className }: { title?: string; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Card className={cn('overflow-hidden', className)}>
      {(title || right) && (
        <div className="flex min-h-11 items-center justify-between gap-3 border-b px-4 py-2">
          <span className="text-sm font-medium">{title}</span>
          {right}
        </div>
      )}
      <div className="grid min-w-0 gap-3 p-4">{children}</div>
    </Card>
  );
}
export const Row = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('flex min-w-0 flex-wrap items-center gap-2', className)}>{children}</div>
);

/* ---------- a phone ---------- */

type PhoneProps = {
  children: ReactNode;
  /** App bar title. Leave out for a full-bleed screen. */
  title?: string;
  /** Name for screen readers, e.g. "Buggy app". */
  label?: string;
  height?: number;
  os?: 'ios' | 'android';
  /** Covers the screen: a system dialog, a crash message. */
  overlay?: ReactNode;
  className?: string;
};
export function Phone({ children, title, label = 'Phone', height = 340, os = 'ios', overlay, className }: PhoneProps) {
  return (
    <div role="group" aria-label={label} className={cn('mx-auto w-full max-w-[250px] rounded-[34px] border border-strong bg-muted p-2 shadow-sm', className)}>
      <div className="relative flex flex-col overflow-hidden rounded-[27px] border bg-card text-sm" style={{ height }}>
        <div aria-hidden className="flex h-7 shrink-0 items-center justify-between px-4 text-[11px] font-medium text-soft">
          <span>9:41</span>
          {os === 'ios' ? <span className="h-3.5 w-14 rounded-full bg-foreground/85" /> : <span className="size-2.5 rounded-full bg-foreground/85" />}
          <span className="flex items-end gap-[2px]">
            {[4, 6, 8].map((h) => (
              <span key={h} className="w-[3px] rounded-sm bg-soft" style={{ height: h }} />
            ))}
          </span>
        </div>
        {title && <div className="shrink-0 border-b px-3.5 py-2 text-[15px] font-semibold">{title}</div>}
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">{children}</div>
        {os === 'ios' ? (
          <div aria-hidden className="flex h-4 shrink-0 items-center justify-center">
            <span className="h-1 w-20 rounded-full bg-foreground/70" />
          </div>
        ) : (
          <div aria-hidden className="flex h-4 shrink-0 items-center justify-center">
            <span className="h-[3px] w-14 rounded-full bg-soft" />
          </div>
        )}
        {overlay && <div className="absolute inset-0 grid place-items-center bg-black/45 p-4">{overlay}</div>}
      </div>
    </div>
  );
}
/** A system pop-up to put in a Phone's `overlay`. */
export function SystemDialog({ title, body, children }: { title: string; body?: string; children?: ReactNode }) {
  return (
    <div role="group" aria-label={title} className="grid w-full gap-2 rounded-2xl border bg-card p-4 text-center text-foreground shadow-lg">
      <strong className="text-sm">{title}</strong>
      {body && <p className="text-[13px] leading-snug text-soft">{body}</p>}
      {children && <div className="mt-1 grid gap-1.5">{children}</div>}
    </div>
  );
}
/** A row inside a phone screen. */
export function Item({ title, sub, right, tone, className }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; tone?: Tone; className?: string }) {
  return (
    <div className={cn('flex items-center justify-between gap-2 rounded-xl border px-3 py-2', tone ? TONES[tone] : 'bg-card', className)}>
      <div className="min-w-0">
        <div className="truncate font-medium">{title}</div>
        {sub && <div className="truncate text-xs text-soft">{sub}</div>}
      </div>
      {right}
    </div>
  );
}
/** Grey loading bars. */
export const Skeleton = ({ rows = 3 }: { rows?: number }) => (
  <div role="img" aria-label="Loading" className="grid gap-2">
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="h-11 animate-pulse rounded-xl bg-muted" />
    ))}
  </div>
);

/* ---------- output ---------- */

export type LogLine = string | { text: string; tone?: Tone };
export function Log({ lines, label = 'Log', empty = 'Nothing yet.', height = 150, className }: { lines: LogLine[]; label?: string; empty?: string; height?: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [lines.length]);
  return (
    <div className={cn('min-w-0 overflow-hidden rounded-xl border bg-code', className)}>
      <div className="border-b px-3 py-1.5 text-xs font-medium text-soft">{label}</div>
      <div ref={box} tabIndex={0} role="log" aria-label={label} className="overflow-auto px-3 py-2 font-mono text-[12.5px] leading-6" style={{ height }}>
        {lines.length === 0 && <span className="text-soft">{empty}</span>}
        {lines.map((line, i) => {
          const { text, tone } = typeof line === 'string' ? { text: line, tone: undefined } : line;
          return (
            <div key={i} className={cn('[overflow-wrap:anywhere] whitespace-pre-wrap', tone === 'good' && 'text-good', tone === 'bad' && 'text-bad', tone === 'warn' && 'text-warn', tone === 'info' && 'text-info')}>
              {text}
            </div>
          );
        })}
      </div>
    </div>
  );
}
export function Stat({ label, value, tone, className }: { label: string; value: ReactNode; tone?: Tone; className?: string }) {
  return (
    <div className={cn('min-w-0 rounded-xl border px-3 py-2', tone ? TONES[tone] : 'bg-card', className)}>
      <div className={cn('text-xs', !tone && 'text-soft')}>{label}</div>
      <div className="text-lg font-semibold tabular-nums [overflow-wrap:anywhere]">{value}</div>
    </div>
  );
}
export const Stats = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-2">{children}</div>;

export function DataTable({ head, rows, label }: { head: string[]; rows: ReactNode[][]; label: string }) {
  return (
    <div className="min-w-0 overflow-x-auto rounded-xl border" tabIndex={0} role="region" aria-label={label}>
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b bg-muted/60">
            {head.map((cell) => (
              <th key={cell} className="px-3 py-2 font-medium whitespace-nowrap text-soft">{cell}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b last:border-0">
              {row.map((cell, j) => (
                <td key={j} className="px-3 py-2 align-top">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- showing how things move ---------- */

/** Boxes with arrows between them. The active one lights up. Good for "a goes to b goes to c". */
export function Flow({ nodes, active, label = 'Steps in order' }: { nodes: { id: string; title: string; sub?: string; tone?: Tone }[]; active?: string | string[]; label?: string }) {
  const on = [active ?? []].flat();
  return (
    <ol aria-label={label} className="flex min-w-0 flex-col items-stretch gap-1 sm:flex-row sm:flex-wrap sm:items-center">
      {nodes.map((node, i) => (
        <li key={node.id} className="flex min-w-0 flex-col items-center gap-1 sm:flex-row">
          {i > 0 && <ChevronRight aria-hidden className="size-4 shrink-0 rotate-90 text-soft sm:rotate-0" />}
          <div
            aria-current={on.includes(node.id) ? 'step' : undefined}
            className={cn('w-full rounded-xl border px-3 py-2 text-center transition-colors sm:w-auto', on.includes(node.id) ? TONES[node.tone ?? 'info'] : 'bg-card text-soft')}
          >
            <div className="text-sm font-medium">{node.title}</div>
            {node.sub && <div className="text-xs opacity-85">{node.sub}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** A stack of states with one current. Good for lifecycles. */
export function StateMap({ states, current, seen = [], label = 'States' }: { states: { id: string; title: string; sub?: string; tone?: Tone }[]; current: string; seen?: string[]; label?: string }) {
  return (
    <ol aria-label={label} className="grid min-w-0 gap-1.5">
      {states.map((state) => {
        const here = state.id === current;
        return (
          <li
            key={state.id}
            aria-current={here ? 'step' : undefined}
            className={cn('flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2 transition-colors', here ? TONES[state.tone ?? 'info'] : seen.includes(state.id) ? 'bg-muted/60' : 'bg-card text-soft')}
          >
            <span className="min-w-0">
              <span className="block text-sm font-medium">{state.title}</span>
              {state.sub && <span className="block text-xs opacity-85">{state.sub}</span>}
            </span>
            {here && <span className="text-xs font-medium whitespace-nowrap">Now here</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** Long spans read better in seconds. */
const clockText = (ms: number, span: number) => (span >= 10000 ? `${+(ms / 1000).toFixed(1)} s` : `${ms} ms`);

export type Block = { at: number; len: number; text: string; tone?: Tone };
/**
 * Threads as rows, time from left to right. `span` is the full width in ms, `now` draws the time line.
 */
export function Lanes({ lanes, span, now, label = 'Timeline' }: { lanes: { name: string; blocks: Block[] }[]; span: number; now?: number; label?: string }) {
  const shown = now ?? span;
  return (
    <div role="group" aria-label={label} className="grid min-w-0 gap-3">
      {lanes.map((lane) => (
        <div key={lane.name} className="grid min-w-0 gap-1">
          <span className="text-xs font-medium text-soft">{lane.name}</span>
          <div className="relative h-10 overflow-hidden rounded-lg border bg-muted/50">
            {lane.blocks
              .filter((block) => block.at <= shown)
              .map((block, i) => (
                <div
                  key={i}
                  title={block.text}
                  className={cn('absolute inset-y-1 flex items-center overflow-hidden rounded-md border px-1.5 text-[11px] font-medium', TONES[block.tone ?? 'info'])}
                  style={{ left: `${(block.at / span) * 100}%`, width: `${(Math.min(block.len, shown - block.at) / span) * 100}%` }}
                >
                  <span className="truncate">{block.text}</span>
                </div>
              ))}
            {now !== undefined && <div aria-hidden className="absolute inset-y-0 w-0.5 bg-foreground" style={{ left: `min(${(now / span) * 100}%, calc(100% - 2px))` }} />}
          </div>
        </div>
      ))}
      <div className="flex justify-between font-mono text-[11px] text-soft">
        <span>{clockText(0, span)}</span>
        <span>{clockText(span, span)}</span>
      </div>
    </div>
  );
}

export type FileNode = { name: string; note?: string; children?: FileNode[] };
/** Folders to open and files to pick. `selected` is the full path, like "android/app/build.gradle". */
export function FileTree({ root, selected, onSelect, seen = [], open = [] }: { root: FileNode[]; selected?: string; onSelect: (path: string, node: FileNode) => void; seen?: string[]; open?: string[] }) {
  const [opened, setOpened] = useState(() => new Set(open));
  const draw = (nodes: FileNode[], parent: string, depth: number): ReactNode =>
    nodes.map((node) => {
      const path = parent ? `${parent}/${node.name}` : node.name;
      const isOpen = opened.has(path);
      const Icon = node.children ? (isOpen ? FolderOpen : Folder) : File;
      return (
        <li key={path}>
          <button
            type="button"
            aria-expanded={node.children ? isOpen : undefined}
            aria-pressed={node.children ? undefined : selected === path}
            onClick={() => {
              if (node.children) {
                setOpened((old) => {
                  const next = new Set(old);
                  if (!next.delete(path)) next.add(path);
                  return next;
                });
              }
              onSelect(path, node);
            }}
            className={cn('flex min-h-9 w-full items-center gap-2 rounded-lg pr-2 text-left font-mono text-[13px] transition-colors hover:bg-muted', selected === path && 'bg-info-bg text-info')}
            style={{ paddingLeft: 8 + depth * 16 }}
          >
            <Icon aria-hidden className="size-4 shrink-0 opacity-75" />
            <span className="min-w-0 [overflow-wrap:anywhere]">{node.name}</span>
            {seen.includes(path) && <span className="ml-auto size-1.5 shrink-0 rounded-full bg-good" aria-label="Opened" role="img" />}
          </button>
          {node.children && isOpen && <ul>{draw(node.children, path, depth + 1)}</ul>}
        </li>
      );
    });
  return <ul className="min-w-0 rounded-xl border bg-code p-1.5">{draw(root, '', 0)}</ul>;
}

export function Slider({ label, value, onChange, min, max, step = 1, show }: { label: string; value: number; onChange: (next: number) => void; min: number; max: number; step?: number; show?: string }) {
  return (
    <label className="grid gap-1 text-[15px]">
      <span className="flex justify-between gap-3">
        <span>
          <Rich>{label}</Rich>
        </span>
        <span className="font-mono text-sm text-soft tabular-nums">{show ?? value}</span>
      </span>
      <input type="range" className="h-8 w-full accent-(--primary)" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}
export function Field({ label, value, onChange, placeholder, className }: { label: string; value: string; onChange: (next: string) => void; placeholder?: string; className?: string }) {
  return (
    <label className={cn('grid min-w-0 gap-1 text-sm', className)}>
      <span className="font-medium">{label}</span>
      <input
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-10 w-full min-w-0 rounded-lg border bg-card px-3 text-base placeholder:text-soft/70 sm:text-sm"
      />
    </label>
  );
}

/* ---------- helpers ---------- */

/** setTimeout that cleans up after itself when the step closes. `clear` stops everything waiting. */
export function useTimeouts() {
  const ids = useRef<number[]>([]);
  const clear = useCallback(() => {
    ids.current.forEach((id) => window.clearTimeout(id));
    ids.current = [];
  }, []);
  useEffect(() => clear, [clear]);
  const after = useCallback((ms: number, fn: () => void) => {
    ids.current.push(window.setTimeout(fn, ms));
  }, []);
  return { after, clear };
}

/** Counts up from 0 to `length - 1`, by hand or by itself. `onEnd` runs when the last one is reached. */
export function usePlayer(length: number, onEnd?: () => void, ms = 1100) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = length - 1;
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    if (index === last) end.current?.();
  }, [index, last]);
  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => setIndex((i) => Math.min(i + 1, last)), ms);
    return () => window.clearTimeout(id);
  }, [playing, index, last, ms]);
  return {
    index,
    playing,
    atEnd: index === last,
    toggle: () => {
      if (index === last) setIndex(0);
      setPlaying((on) => !on || index === last);
    },
    next: () => {
      setPlaying(false);
      setIndex((i) => Math.min(i + 1, last));
    },
    reset: () => {
      setPlaying(false);
      setIndex(0);
    },
  };
}
export function PlayerBar({ player, start = 'Play' }: { player: ReturnType<typeof usePlayer>; start?: string }) {
  return (
    <Row>
      <Btn variant="primary" onClick={player.toggle}>
        {player.playing ? <Pause aria-hidden /> : player.atEnd ? <RotateCcw aria-hidden /> : <Play aria-hidden />}
        {player.playing ? 'Pause' : player.atEnd ? 'Watch again' : start}
      </Btn>
      <Btn onClick={player.next} disabled={player.atEnd}>
        <SkipForward aria-hidden />
        One step
      </Btn>
    </Row>
  );
}

/** Counts how often the component around it has drawn, and flashes each time. */
export function DrawCount({ name }: { name: string }) {
  const count = useRef(0);
  count.current += 1;
  return (
    <span key={count.current} className="inline-flex animate-flash items-center rounded-full border px-2 py-0.5 text-xs font-medium tabular-nums">
      {name} drew {count.current}×
    </span>
  );
}
