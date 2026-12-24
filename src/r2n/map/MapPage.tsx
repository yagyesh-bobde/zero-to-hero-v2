import { ArrowRight, ChevronDown, Dices } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { go, mapHref } from '../route';
import { setFolded, useFolded, useMapView, useMarks, type MapView } from '../storage';
import { Btn, Rich } from '../ui/basics';
import { cn } from '../ui/cn';
import { areas, type AreaId } from './areas';
import { Details } from './Details';
import { Toolbar } from './Filters';
import { entries, findEntry, matches, NO_FILTER, type Entry, type Filter, type Mark } from './index';
import { Facts, MarkSigns } from './parts';
import { CardPicture, StillPicture } from './Play';
import { onSearch, saved } from './saved';

/** The link covers the whole card or row. */
const cover = 'after:absolute after:inset-0 after:rounded-[inherit] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring';

function Card({ entry, mark }: { entry: Entry; mark?: Mark }) {
  const card = useRef<HTMLLIElement>(null);
  return (
    <li
      ref={card}
      id={`idea-${entry.id}`}
      className="relative flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-card transition-colors [contain-intrinsic-size:auto_370px] [content-visibility:auto] focus-within:border-strong hover:border-strong"
    >
      <div className="border-b bg-surface">
        <CardPicture picture={entry.picture} card={card} />
      </div>
      <MarkSigns mark={mark} className="absolute top-2.5 right-2.5" />
      <div className="flex flex-1 flex-col gap-2 p-3.5 sm:p-4">
        <h3 className="text-[17px] leading-snug font-semibold tracking-tight">
          <a href={mapHref(entry.id)} className={cover}>
            {entry.name}
          </a>
        </h3>
        <p className="text-[15px] leading-relaxed text-soft">
          <Rich>{entry.what}</Rich>
        </p>
        <Facts idea={entry} className="mt-auto pt-1" />
      </div>
    </li>
  );
}

/** One short line per thing: a small still picture, the name, one sentence and the badges. */
function Row({ entry, mark }: { entry: Entry; mark?: Mark }) {
  return (
    <li
      id={`idea-${entry.id}`}
      className="relative flex min-w-0 gap-3 rounded-xl border bg-card p-2 pr-3 transition-colors [contain-intrinsic-size:auto_96px] [content-visibility:auto] focus-within:border-strong hover:border-strong"
    >
      <div className="grid w-[92px] shrink-0 place-items-center self-start overflow-hidden rounded-lg bg-surface sm:w-28">
        <StillPicture picture={entry.picture} className="w-full" />
      </div>
      <div className="grid min-w-0 flex-1 content-start gap-1 py-0.5">
        <h3 className="flex items-start justify-between gap-2 text-[15px] leading-snug font-semibold tracking-tight sm:text-base">
          <a href={mapHref(entry.id)} className={cover}>
            {entry.name}
          </a>
          <MarkSigns mark={mark} className="-mt-0.5 shrink-0 [&>span]:size-5 [&_svg]:size-3" />
        </h3>
        <p className="line-clamp-2 text-sm leading-snug text-soft">
          <Rich>{entry.what}</Rich>
        </p>
        <Facts idea={entry} className="mt-0.5 gap-1 [&>span]:px-1.5 [&>span]:text-[11px]" />
      </div>
    </li>
  );
}

/** Scrolls to an area. Cards get their real height when they come near the screen, so aim again for a moment. */
function jump(id: AreaId) {
  let left = 12;
  const aim = () => {
    document.getElementById(`area-${id}`)?.scrollIntoView({ block: 'start', behavior: 'instant' });
    if ((left -= 1) > 0) requestAnimationFrame(aim);
  };
  aim();
}

type AreaCount = { id: AreaId; name: string; count: number };

/** Buttons that jump to an area. They stay at the top while you scroll, and show where you are. */
function AreaNav({ list }: { list: AreaCount[] }) {
  const [here, setHere] = useState(list[0]?.id);
  const row = useRef<HTMLDivElement>(null);
  const ids = list.map((area) => area.id).join();

  useEffect(() => {
    const all = ids.split(',') as AreaId[];
    const look = () => {
      const line = (row.current?.getBoundingClientRect().bottom ?? 160) + 24;
      const passed = all.filter((id) => (document.getElementById(`area-${id}`)?.getBoundingClientRect().top ?? Infinity) < line);
      setHere(passed.at(-1) ?? all[0]);
    };
    look();
    window.addEventListener('scroll', look, { passive: true });
    return () => window.removeEventListener('scroll', look);
  }, [ids]);
  useEffect(() => {
    const box = row.current;
    const chip = box?.querySelector<HTMLElement>('[aria-current]');
    if (box && chip) box.scrollTo({ left: chip.offsetLeft - 16, behavior: 'smooth' });
  }, [here]);

  return (
    <nav aria-label="Areas">
      <div ref={row} className="flex gap-1 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:px-6">
        {list.map((area) => (
          <button
            key={area.id}
            type="button"
            aria-current={here === area.id ? 'true' : undefined}
            onClick={() => jump(area.id)}
            className={cn('min-h-8 shrink-0 rounded-lg px-2.5 text-[13px] font-medium sm:text-sm', here === area.id ? 'bg-muted text-foreground' : 'text-soft hover:bg-muted hover:text-foreground')}
          >
            {area.name} <span className="font-normal tabular-nums opacity-70">{area.count}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}

/** All areas at a glance, at the top of the page. A tap opens the area if it was folded, and goes there. */
function Overview({ list, folded }: { list: AreaCount[]; folded: Set<string> }) {
  const allFolded = list.every((area) => folded.has(area.id));
  return (
    <section aria-labelledby="map-areas" className="mt-7">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="map-areas" className="text-sm font-medium tracking-normal text-soft">
          {list.length} areas
        </h2>
        <button
          type="button"
          onClick={() => setFolded(allFolded ? [] : list.map((area) => area.id))}
          className="min-h-9 rounded text-sm text-soft underline decoration-strong underline-offset-4 hover:text-foreground"
        >
          {allFolded ? 'Open all areas' : 'Fold all areas'}
        </button>
      </div>
      <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {list.map(({ id, count }) => {
          const area = areas.find((item) => item.id === id)!;
          const Icon = area.icon;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => {
                  if (folded.has(id)) setFolded([...folded].filter((other) => other !== id));
                  requestAnimationFrame(() => jump(id));
                }}
                className="flex h-full min-h-14 w-full items-center gap-2.5 rounded-xl border bg-card p-2.5 text-left transition-colors hover:border-strong sm:min-h-16 sm:p-3"
              >
                <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-foreground">
                  <Icon className="size-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] leading-tight font-medium sm:text-[15px]">{area.name}</span>
                  <span className="block text-[13px] text-soft tabular-nums">{count === 1 ? '1 thing' : `${count} things`}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function AreaSection({ id, list, view, marks, open }: { id: AreaId; list: Entry[]; view: MapView; marks: Record<string, Mark>; open: boolean }) {
  const area = areas.find((item) => item.id === id)!;
  const Icon = area.icon;
  const folded = useFolded();
  const toggle = () => setFolded(open ? [...folded, id] : [...folded].filter((other) => other !== id));
  return (
    <section aria-labelledby={`area-${id}`} className={cn(open ? 'mt-9' : 'mt-4', 'first-of-type:mt-6')}>
      <h2 id={`area-${id}`} className="scroll-mt-[124px] sm:scroll-mt-[150px]">
        <button type="button" aria-expanded={open} aria-controls={`list-${id}`} onClick={toggle} className="group flex w-full items-center gap-3 rounded-xl py-1 text-left">
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">
            <Icon className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline gap-x-2.5">
              <span className="text-[22px] leading-tight font-semibold sm:text-[24px]">{area.name}</span>
              <span className="text-sm font-normal text-soft tabular-nums">{list.length === 1 ? '1 thing' : `${list.length} things`}</span>
            </span>
            <span className="block text-[15px] font-normal tracking-normal text-soft">{area.about}</span>
          </span>
          <span className="grid size-9 shrink-0 place-items-center rounded-lg text-soft group-hover:bg-muted group-hover:text-foreground">
            <ChevronDown aria-hidden className={cn('size-5 transition-transform', !open && '-rotate-90')} />
            <span className="sr-only">{open ? 'Fold this area' : 'Open this area'}</span>
          </span>
        </button>
      </h2>
      {open && (
        <ul id={`list-${id}`} className={cn('mt-4 grid', view === 'cards' ? 'gap-4 sm:grid-cols-2 lg:grid-cols-3' : 'gap-2 lg:grid-cols-2')}>
          {list.map((entry) => (view === 'cards' ? <Card key={entry.id} entry={entry} mark={marks[entry.id]} /> : <Row key={entry.id} entry={entry} mark={marks[entry.id]} />))}
        </ul>
      )}
    </section>
  );
}

export default function MapPage({ id }: { id?: string }) {
  const marks = useMarks();
  const view = useMapView();
  const folded = useFolded();
  const [filter, setFilter] = useState<Filter>(() => saved.filter ?? NO_FILTER);
  const change = (next: Partial<Filter>) => setFilter((old) => ({ ...old, ...next }));
  const shown = entries.filter((entry) => matches(entry, filter, marks));
  const open = id ? findEntry(id) : undefined;
  const filtered = JSON.stringify(filter) !== JSON.stringify(NO_FILTER);
  const marked = Object.values(marks).filter((mark) => mark.seen).length;
  const wants = entries.filter((entry) => marks[entry.id]?.wants).length;
  // While you search or filter, every area with a match opens, so nothing is hidden by a fold.
  const isOpen = (area: AreaId) => filtered || !folded.has(area);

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

  const counts: AreaCount[] = areas.map(({ id: area, name }) => ({ id: area, name, count: shown.filter((entry) => entry.area === area).length })).filter((area) => area.count);
  const allCounts: AreaCount[] = areas.map(({ id: area, name }) => ({ id: area, name, count: entries.filter((entry) => entry.area === area).length }));

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-7 pb-20 sm:px-6 sm:pt-12">
      <div className="grid items-end gap-5 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <h1 className="text-[32px] leading-[1.08] font-semibold tracking-[-0.035em] sm:text-[44px]">What phones can do</h1>
          <p className="mt-2.5 max-w-[62ch] text-[16px] text-soft sm:text-[17px]">
            {entries.length} things your React Native app could do on Android and iOS, from widgets to the parts every big app uses. Each one says which kinds of apps use it, and
            its common versions.
          </p>
        </div>
        <Btn variant="primary" size="lg" onClick={surprise} className="justify-self-start">
          <Dices aria-hidden />
          Surprise me
        </Btn>
      </div>

      <Overview list={allCounts} folded={folded} />

      <Toolbar filter={filter} change={change} view={view} areas={counts.length > 1 ? <AreaNav list={counts} /> : null} />

      <p aria-live="polite" className="mt-4 text-sm text-soft tabular-nums">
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

      {counts.map(({ id: area }) => (
        <AreaSection key={area} id={area} list={shown.filter((entry) => entry.area === area)} view={view} marks={marks} open={isOpen(area)} />
      ))}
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
      {open && <Details entry={open} list={shown.some((entry) => entry.id === open.id) ? shown : entries} mark={marks[open.id]} onApp={(app) => setFilter({ ...NO_FILTER, app })} />}
    </main>
  );
}
