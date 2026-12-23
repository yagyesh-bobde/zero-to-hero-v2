import { ArrowRight, Dices, Search, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { go, mapHref } from '../route';
import { useMarks } from '../storage';
import { Btn, Rich } from '../ui/basics';
import { cn } from '../ui/cn';
import { areas, efforts } from './areas';
import { Details } from './Details';
import { entries, findEntry, matches, NO_FILTER, type Entry, type Filter, type Mark } from './index';
import { Facts, MarkButtons } from './parts';
import { CardPicture } from './Play';
import { onSearch, saved } from './saved';

function Pick<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (next: T) => void; options: readonly (readonly [T, string])[] }) {
  return (
    <label className="grid min-w-0 gap-1 text-[13px] text-soft">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(options.find(([id]) => id === event.target.value)![0])}
        className={cn('h-10 w-full min-w-0 rounded-lg border bg-card pr-1 pl-2.5 text-[15px] text-foreground sm:text-sm', value !== options[0][0] && 'border-foreground font-medium')}
      >
        {options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

function Card({ entry, mark }: { entry: Entry; mark?: Mark }) {
  const card = useRef<HTMLLIElement>(null);
  return (
    <li ref={card} id={`idea-${entry.id}`} className="relative flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-card transition-colors [contain-intrinsic-size:auto_465px] sm:[contain-intrinsic-size:auto_430px] [content-visibility:auto] focus-within:border-strong hover:border-strong">
      <div className="border-b bg-surface">
        <CardPicture picture={entry.picture} card={card} />
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <h3 className="text-[17px] leading-snug font-semibold tracking-tight">
          {/* The link covers the whole card, except the buttons on top of it. */}
          <a href={mapHref(entry.id)} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring">
            {entry.name}
          </a>
        </h3>
        <p className="text-[15px] leading-relaxed text-soft">
          <Rich>{entry.what}</Rich>
        </p>
        <Facts idea={entry} />
        <div className="relative z-10 mt-auto pt-1.5">
          <MarkButtons idea={entry} mark={mark} />
        </div>
      </div>
    </li>
  );
}

/** Buttons that jump to an area. They stay at the top while you scroll, and show where you are. */
function Areas({ list }: { list: { id: string; name: string; count: number }[] }) {
  const [here, setHere] = useState(list[0]?.id);
  const row = useRef<HTMLDivElement>(null);
  const ids = list.map((area) => area.id).join();

  useEffect(() => {
    const look = () => {
      const passed = ids.split(',').filter((id) => (document.getElementById(`area-${id}`)?.getBoundingClientRect().top ?? Infinity) < 200);
      setHere(passed.at(-1) ?? ids.split(',')[0]);
    };
    look();
    window.addEventListener('scroll', look, { passive: true });
    return () => window.removeEventListener('scroll', look);
  }, [ids]);
  useEffect(() => {
    const box = row.current;
    const chip = box?.querySelector<HTMLElement>('[aria-current]');
    if (box && chip) box.scrollLeft = chip.offsetLeft - 16;
  }, [here]);

  const jump = (id: string) => {
    // Cards get their real height when they come near the screen, so aim again for a moment.
    let left = 12;
    const aim = () => {
      document.getElementById(`area-${id}`)?.scrollIntoView({ block: 'start', behavior: 'instant' });
      if ((left -= 1) > 0) requestAnimationFrame(aim);
    };
    aim();
  };
  return (
    <nav aria-label="Areas" className="sticky top-14 z-20 -mx-4 mt-6 border-b bg-background/95 backdrop-blur sm:-mx-6">
      <div ref={row} className="relative flex gap-1.5 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:px-6">
        {list.map((area) => (
          <button
            key={area.id}
            type="button"
            aria-current={here === area.id ? 'true' : undefined}
            onClick={() => jump(area.id)}
            className={cn('min-h-9 shrink-0 rounded-lg px-3 text-sm font-medium', here === area.id ? 'bg-foreground text-background' : 'text-soft hover:bg-muted hover:text-foreground')}
          >
            {area.name} <span className="font-normal tabular-nums opacity-70">{area.count}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}

const PLATFORMS = [['all', 'Any phone'], ['android', 'Android'], ['ios', 'iOS'], ['both', 'On both']] as const;
const MARKS = [['all', 'Everything'], ['none', 'Not marked yet'], ['new', 'New to me'], ['wants', 'Want to try'], ['knew', 'Knew it']] as const;

export default function MapPage({ id }: { id?: string }) {
  const marks = useMarks();
  const [filter, setFilter] = useState<Filter>(() => saved.filter ?? NO_FILTER);
  const change = (next: Partial<Filter>) => setFilter((old) => ({ ...old, ...next }));
  const shown = entries.filter((entry) => matches(entry, filter, marks));
  const open = id ? findEntry(id) : undefined;
  const filtered = JSON.stringify(filter) !== JSON.stringify(NO_FILTER);
  const marked = Object.values(marks).filter((mark) => mark.seen).length;
  const wants = entries.filter((entry) => marks[entry.id]?.wants).length;

  useEffect(() => {
    saved.filter = filter;
  }, [filter]);
  useEffect(() => {
    onSearch((text) => setFilter({ ...NO_FILTER, text }));
    window.scrollTo(0, saved.scroll);
    const onScroll = () => (saved.scroll = window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      onSearch(null);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const surprise = () => {
    const fresh = entries.filter((entry) => !marks[entry.id]?.seen && entry.id !== id);
    const from = fresh.length ? fresh : entries;
    go(mapHref(from[Math.floor(Math.random() * from.length)].id));
  };

  const areasShown = areas.map(({ id: area, name }) => ({ id: area, name, count: shown.filter((entry) => entry.area === area).length })).filter((area) => area.count);
  const groups: ReactNode[] = areas.flatMap((area) => {
    const list = shown.filter((entry) => entry.area === area.id);
    if (!list.length) return [];
    return [
      <section key={area.id} aria-labelledby={`area-${area.id}`} className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id={`area-${area.id}`} className="scroll-mt-32 text-[24px] font-semibold">
            {area.name}
          </h2>
          <span className="text-sm text-soft tabular-nums">{list.length === 1 ? '1 thing' : `${list.length} things`}</span>
        </div>
        <p className="mt-0.5 text-soft">{area.about}</p>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((entry) => (
            <Card key={entry.id} entry={entry} mark={marks[entry.id]} />
          ))}
        </ul>
      </section>,
    ];
  });

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-20 sm:px-6 sm:pt-12">
      <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <h1 className="text-[34px] leading-[1.08] font-semibold tracking-[-0.035em] sm:text-[44px]">What phones can do</h1>
          <p className="mt-3 max-w-[62ch] text-[17px] text-soft">
            {entries.length} things your React Native app could do on Android and iOS. Look around first. You can’t ask for a thing you have never seen.
          </p>
        </div>
        <Btn variant="primary" size="lg" onClick={surprise} className="justify-self-start">
          <Dices aria-hidden />
          Surprise me
        </Btn>
      </div>

      <search className="mt-7 grid gap-3 rounded-2xl border bg-surface p-3 sm:p-4">
        <div className="flex h-11 items-center gap-2.5 rounded-lg border bg-card px-3 focus-within:border-strong focus-within:ring-2 focus-within:ring-ring/35">
          <Search aria-hidden className="size-4 shrink-0 text-soft" />
          <input
            value={filter.text}
            onChange={(event) => change({ text: event.target.value })}
            placeholder="Search: widget, camera, splash…"
            aria-label="Search the map"
            autoComplete="off"
            className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-soft"
          />
          {filter.text && (
            <button type="button" aria-label="Clear the search" onClick={() => change({ text: '' })} className="grid size-8 place-items-center rounded-md text-soft hover:bg-muted">
              <X aria-hidden className="size-4" />
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Pick label="Area" value={filter.area} onChange={(area) => change({ area })} options={[['all', 'All areas'], ...areas.map((area) => [area.id, area.name] as const)]} />
          <Pick label="Phone" value={filter.platform} onChange={(platform) => change({ platform })} options={PLATFORMS} />
          <Pick label="Work from React Native" value={filter.effort} onChange={(effort) => change({ effort })} options={[['all', 'Any amount'], ...efforts.map((effort) => [effort.id, effort.name] as const)]} />
          <Pick label="My marks" value={filter.mark} onChange={(mark) => change({ mark })} options={MARKS} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <button
            type="button"
            aria-pressed={filter.hidden}
            onClick={() => change({ hidden: !filter.hidden })}
            className={cn('min-h-9 rounded-lg border px-3 text-sm font-medium', filter.hidden ? 'border-foreground bg-foreground text-background' : 'bg-card text-soft hover:border-strong hover:text-foreground')}
          >
            Only the less known ones
          </button>
          <p aria-live="polite" className="text-sm text-soft tabular-nums">
            {filtered ? `${shown.length} of ${entries.length} shown` : `You marked ${marked} of ${entries.length}`}
            {!filtered && wants > 0 && `, and want to try ${wants}`}
            {filtered && (
              <>
                {' · '}
                <button type="button" onClick={() => setFilter(NO_FILTER)} className="min-h-9 rounded underline decoration-strong underline-offset-4 hover:text-foreground">
                  Show all
                </button>
              </>
            )}
          </p>
        </div>
      </search>

      {areasShown.length > 1 && <Areas list={areasShown} />}
      {groups}
      {!shown.length && (
        <div className="grid justify-items-center gap-3 py-20 text-center">
          <p className="text-lg font-medium">Nothing on the map fits that.</p>
          <p className="max-w-[44ch] text-soft">Maybe it is possible and we missed it. The lesson about finding new things shows how to check.</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Btn onClick={() => setFilter(NO_FILTER)}>Show all</Btn>
            <Btn variant="primary" onClick={() => go('#/possible/finding-new/1')}>
              Open that lesson
              <ArrowRight aria-hidden />
            </Btn>
          </div>
        </div>
      )}
      <p className="mt-14 max-w-[72ch] border-t pt-6 text-[15px] text-soft">
        The drawings are simple models, not screenshots: real phones look a little different. Versions and library names were checked in the official docs in December 2026. Each thing says so when we could not confirm a part. A library can lag behind: look which React Native versions it supports before you install it.
      </p>
      {open && <Details entry={open} list={shown.some((entry) => entry.id === open.id) ? shown : entries} mark={marks[open.id]} />}
    </main>
  );
}
