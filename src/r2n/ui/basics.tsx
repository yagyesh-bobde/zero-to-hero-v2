import { Info, FlaskConical, CircleCheck, CircleX, TriangleAlert } from 'lucide-react';
import { Children, Fragment, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from './cn';

/** Shows `code` and **bold** in lesson text. */
export function Rich({ children }: { children: string }) {
  return (
    <>
      {children.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, i) => {
        if (part.startsWith('`') && part.length > 2) {
          return (
            <code key={i} className="rounded-md border bg-muted px-[0.35em] py-[0.1em] font-mono text-[0.86em] [overflow-wrap:anywhere]">
              {part.slice(1, -1)}
            </code>
          );
        }
        if (part.startsWith('**') && part.length > 4) return <strong key={i} className="font-semibold text-foreground"><Rich>{part.slice(2, -2)}</Rich></strong>;
        return part;
      })}
    </>
  );
}

type Variant = 'primary' | 'outline' | 'ghost' | 'soft';
type Size = 'sm' | 'md' | 'lg';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary border-transparent hover:opacity-90',
  outline: 'bg-card border-border hover:bg-muted hover:border-strong',
  ghost: 'border-transparent hover:bg-muted text-soft hover:text-foreground',
  soft: 'bg-muted border-transparent hover:bg-border',
};
const SIZES: Record<Size, string> = {
  sm: 'min-h-9 px-3 text-sm rounded-lg gap-1.5',
  md: 'min-h-10 px-4 text-sm rounded-lg gap-2',
  lg: 'min-h-12 px-5 text-base rounded-xl gap-2',
};
export type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size };
export const btnClass = (variant: Variant = 'outline', size: Size = 'md', className?: string) =>
  cn(
    'inline-flex shrink-0 items-center justify-center border font-medium transition-[background-color,border-color,opacity,color] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0',
    VARIANTS[variant],
    SIZES[size],
    className,
  );
export function Btn({ variant, size, className, type = 'button', ...rest }: BtnProps) {
  return <button type={type} className={btnClass(variant, size, className)} {...rest} />;
}

export type Tone = 'plain' | 'good' | 'bad' | 'warn' | 'info';
export const TONES: Record<Tone, string> = {
  plain: 'bg-muted text-foreground border-border',
  good: 'bg-good-bg text-good border-good-line',
  bad: 'bg-bad-bg text-bad border-bad-line',
  warn: 'bg-warn-bg text-warn border-warn-line',
  info: 'bg-info-bg text-info border-info-line',
};
export function Badge({ tone = 'plain', className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap', TONES[tone], className)}>
      {children}
    </span>
  );
}

const ICONS = { plain: Info, info: Info, good: CircleCheck, bad: CircleX, warn: TriangleAlert };
/** A short message box. `live` reads changes aloud to screen readers. */
export function Note({ tone = 'plain', live, className, children }: { tone?: Tone; live?: boolean; className?: string; children: ReactNode }) {
  const Icon = ICONS[tone];
  return (
    <div
      aria-live={live ? 'polite' : undefined}
      className={cn('flex gap-2.5 rounded-xl border px-3.5 py-3 text-[15px] leading-relaxed', TONES[tone], className)}
    >
      <Icon aria-hidden className="mt-[3px] size-[18px] shrink-0" />
      <div className="min-w-0 [overflow-wrap:anywhere]">
        {Children.toArray(children).map((child, i) => (typeof child === 'string' ? <Rich key={i}>{child}</Rich> : <Fragment key={i}>{child}</Fragment>))}
      </div>
    </div>
  );
}

export function Simulated({ children }: { children: string }) {
  return (
    <p className="flex gap-2 text-sm leading-relaxed text-soft">
      <FlaskConical aria-hidden className="mt-[3px] size-4 shrink-0" />
      <span>
        <span className="font-medium text-foreground">Simulated. </span>
        <Rich>{children}</Rich>
      </span>
    </p>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('min-w-0 rounded-2xl border bg-card', className)}>{children}</div>;
}

export function Progress({ value, color, label, className }: { value: number; color?: string; label: string; className?: string }) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className={cn('h-1.5 overflow-hidden rounded-full bg-muted', className)}>
      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${percent}%`, background: color ?? 'var(--primary)' }} />
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (next: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="group flex min-h-10 w-full items-center gap-3 rounded-lg text-left text-[15px] leading-snug"
    >
      <span className={cn('relative h-6 w-10 shrink-0 rounded-full border transition-colors', checked ? 'border-transparent bg-primary' : 'border-strong bg-muted')}>
        <span className={cn('absolute top-1/2 left-0.5 size-[18px] -translate-y-1/2 rounded-full transition-transform', checked ? 'translate-x-4 bg-on-primary' : 'bg-soft')} />
      </span>
      <span className="min-w-0">
        <Rich>{label}</Rich>
      </span>
    </button>
  );
}

export function Choice<T extends string>({ label, options, value, onChange, hideLabel }: { label: string; options: readonly T[]; value: T; onChange: (next: T) => void; hideLabel?: boolean }) {
  return (
    <div role="group" aria-label={label.replace(/[`*]/g, '')} className="grid gap-1.5">
      {!hideLabel && (
        <span className="text-[15px] leading-snug">
          <Rich>{label}</Rich>
        </span>
      )}
      <div className="flex flex-wrap gap-1 rounded-xl bg-muted p-1">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => onChange(option)}
            className={cn(
              'min-h-9 flex-1 rounded-lg px-3 py-1 text-sm font-medium transition-colors',
              option === value ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-soft hover:text-foreground',
            )}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

export const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[11px] text-soft">{children}</kbd>
);
