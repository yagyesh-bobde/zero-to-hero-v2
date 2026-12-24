import { Check, ChevronDown, LayoutGrid, List, Search, X, type LucideIcon } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { setMapView, type MapView } from '../storage';
import { cn } from '../ui/cn';
import { appKinds, efforts } from './areas';
import { entries, NO_FILTER, type Filter } from './index';

type Option<T extends string> = { id: T; name: string; icon?: LucideIcon; /** How many things on the map have it. */ count?: number };
const chip = 'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-medium whitespace-nowrap transition-colors [&_svg]:size-3.5 [&_svg]:shrink-0';
const chipOff = 'bg-card text-soft hover:border-strong hover:text-foreground';
const chipOn = 'border-foreground bg-foreground text-background';

/** A chip that opens a short list. It shows its label until you pick something, then it shows what you picked. */
function Chip<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly Option<T>[]; onChange: (next: T) => void }) {
  const picked = options.find((option) => option.id === value);
  const on = value !== options[0].id;
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className={cn(chip, on ? chipOn : chipOff)} aria-label={`${label}: ${picked?.name}`}>
        {on ? picked?.name : label}
        <ChevronDown aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-50 max-h-[min(420px,var(--radix-dropdown-menu-content-available-height))] min-w-52 overflow-y-auto rounded-xl border bg-card p-1 shadow-xl"
        >
          <DropdownMenu.Label className="px-2.5 pt-1.5 pb-1 text-xs font-medium text-soft">{label}</DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={value} onValueChange={(next) => onChange(options.find((option) => option.id === next)!.id)}>
            {options.map(({ id, name, icon: Icon, count }) => (
              <DropdownMenu.RadioItem
                key={id}
                value={id}
                className="flex min-h-10 cursor-default items-center gap-2.5 rounded-lg px-2.5 text-[15px] outline-none data-[highlighted]:bg-muted sm:min-h-9 sm:text-sm"
              >
                {Icon ? <Icon aria-hidden className="size-4 shrink-0 text-soft" /> : <span className="size-4 shrink-0" />}
                <span className="flex-1">{name}</span>
                {count !== undefined && <span className="text-[13px] text-soft tabular-nums">{count}</span>}
                <DropdownMenu.ItemIndicator>
                  <Check aria-hidden className="size-4" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

const PLATFORMS: Option<Filter['platform']>[] = [
  { id: 'all', name: 'Any phone' },
  { id: 'android', name: 'Works on Android' },
  { id: 'ios', name: 'Works on iOS' },
  { id: 'both', name: 'Works on both' },
];
const WORK: Option<Filter['effort']>[] = [{ id: 'all', name: 'Any amount' }, ...efforts];
const APPS: Option<Filter['app']>[] = [
  { id: 'all', name: 'Any kind of app' },
  ...appKinds.map((kind) => ({ ...kind, count: entries.filter((entry) => entry.apps.includes(kind.id)).length })).filter((kind) => kind.count > 0),
];
const MARKS: Option<Filter['mark']>[] = [
  { id: 'all', name: 'Everything' },
  { id: 'none', name: 'Not marked yet' },
  { id: 'new', name: 'New to me' },
  { id: 'wants', name: 'Want to try' },
  { id: 'knew', name: 'Knew it' },
];

const small = () => window.matchMedia('(max-width: 639px)').matches;

/**
 * The bar that stays at the top: search, the filter chips, cards or rows, and the area buttons under it.
 * On a phone the top part slides away while you scroll down and comes back when you scroll up, so more of the page shows.
 */
export function Toolbar({ filter, change, view, areas }: { filter: Filter; change: (next: Partial<Filter>) => void; view: MapView; areas: ReactNode }) {
  const bar = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const [tuck, setTuck] = useState(0);
  const filtered = JSON.stringify({ ...filter, text: '' }) !== JSON.stringify(NO_FILTER);

  useEffect(() => {
    let last = window.scrollY;
    const look = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      const box = bar.current;
      const busy = box?.contains(document.activeElement) || document.querySelector('[data-radix-popper-content-wrapper]');
      const stuck = box && box.getBoundingClientRect().top <= 57;
      setTuck(small() && stuck && y > last && !busy ? (top.current?.offsetHeight ?? 0) : 0);
      last = y;
    };
    window.addEventListener('scroll', look, { passive: true });
    return () => window.removeEventListener('scroll', look);
  }, []);

  return (
    <div
      ref={bar}
      className="sticky top-14 z-10 -mx-4 mt-6 border-b bg-background/95 backdrop-blur transition-transform duration-200 sm:-mx-6"
      style={{ transform: tuck ? `translateY(-${tuck}px)` : undefined }}
    >
      <div ref={top} className={cn('grid gap-2 px-4 pt-2.5 transition-opacity duration-200 sm:flex sm:items-center sm:px-6', tuck && 'opacity-0')}>
        <div className="flex gap-2 sm:contents">
          <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full border bg-card px-3.5 focus-within:border-strong focus-within:ring-2 focus-within:ring-ring/35 sm:max-w-72">
            <Search aria-hidden className="size-4 shrink-0 text-soft" />
            <input
              type="search"
              value={filter.text}
              onChange={(event) => change({ text: event.target.value })}
              placeholder="Search widgets, tabs, camera…"
              aria-label="Search the map"
              autoComplete="off"
              enterKeyHint="search"
              className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-soft sm:text-[15px] [&::-webkit-search-cancel-button]:hidden"
            />
            {filter.text && (
              <button type="button" aria-label="Clear the search" onClick={() => change({ text: '' })} className="-mr-1.5 grid size-8 place-items-center rounded-full text-soft hover:bg-muted">
                <X aria-hidden className="size-4" />
              </button>
            )}
          </div>
          <ViewSwitch view={view} className="sm:order-last sm:ml-auto" />
        </div>
        <div role="group" aria-label="Filters" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] sm:mx-0 sm:px-0 sm:pb-0">
          <Chip label="Phone" value={filter.platform} options={PLATFORMS} onChange={(platform) => change({ platform })} />
          <Chip label="Work" value={filter.effort} options={WORK} onChange={(effort) => change({ effort })} />
          <Chip label="Kind of app" value={filter.app} options={APPS} onChange={(app) => change({ app })} />
          <Chip label="My marks" value={filter.mark} options={MARKS} onChange={(mark) => change({ mark })} />
          <button type="button" aria-pressed={filter.hidden} onClick={() => change({ hidden: !filter.hidden })} className={cn(chip, filter.hidden ? chipOn : chipOff)}>
            Less known
          </button>
          {filtered && (
            <button type="button" onClick={() => change({ ...NO_FILTER, text: filter.text })} className={cn(chip, 'border-transparent text-soft underline decoration-strong underline-offset-4 hover:text-foreground')}>
              Clear filters
            </button>
          )}
        </div>
      </div>
      {areas}
    </div>
  );
}

function ViewSwitch({ view, className }: { view: MapView; className?: string }) {
  const options: [MapView, string, LucideIcon][] = [
    ['cards', 'Cards with pictures', LayoutGrid],
    ['rows', 'Short rows', List],
  ];
  return (
    <div role="group" aria-label="How to show things" className={cn('flex h-10 shrink-0 rounded-full border bg-card p-0.5', className)}>
      {options.map(([id, name, Icon]) => (
        <button
          key={id}
          type="button"
          aria-pressed={view === id}
          aria-label={name}
          title={name}
          onClick={() => setMapView(id)}
          className={cn('grid w-10 place-items-center rounded-full transition-colors [&_svg]:size-4', view === id ? 'bg-foreground text-background' : 'text-soft hover:text-foreground')}
        >
          <Icon aria-hidden />
        </button>
      ))}
    </div>
  );
}
