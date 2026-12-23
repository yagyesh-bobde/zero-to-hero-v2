import { ArrowRight, Compass, Search, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useState } from 'react';
import { lessonsOf, parts, type LessonRef } from './curriculum';
import { PART_COLOR } from './Header';
import { hrefTo, mapHref } from './route';
import { useDone } from './storage';
import { searchMap } from './map/saved';
import { StatusDot } from './StatusDot';
import { cn } from './ui/cn';

export function Menu({ open, onOpenChange, current }: { open: boolean; onOpenChange: (open: boolean) => void; current?: LessonRef }) {
  const [query, setQuery] = useState('');
  const done = useDone();
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const groups = parts
    .map((part) => ({
      part,
      list: lessonsOf(part.id).filter((lesson) => words.every((word) => `${lesson.title} ${lesson.blurb} ${part.name}`.toLowerCase().includes(word))),
    }))
    .filter((group) => group.list.length > 0);
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setQuery('');
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col overflow-hidden rounded-t-2xl border bg-card shadow-2xl sm:inset-x-auto sm:top-[10vh] sm:bottom-auto sm:left-1/2 sm:max-h-[76vh] sm:w-[min(600px,calc(100vw-48px))] sm:-translate-x-1/2 sm:rounded-2xl"
        >
          <Dialog.Title className="sr-only">All lessons</Dialog.Title>
          <div className="flex items-center gap-3 border-b px-4">
            <Search aria-hidden className="size-[18px] shrink-0 text-soft" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || !groups[0]) return;
                window.location.hash = hrefTo(groups[0].list[0].key);
                onOpenChange(false);
              }}
              placeholder="Find a lesson"
              aria-label="Find a lesson"
              className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-soft"
            />
            <Dialog.Close aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-lg text-soft hover:bg-muted">
              <X aria-hidden className="size-[18px]" />
            </Dialog.Close>
          </div>
          <div className="overflow-y-auto overscroll-contain p-2 pb-[max(8px,env(safe-area-inset-bottom))]">
            {groups.length === 0 && <p className="px-3 pt-8 pb-4 text-center text-soft">No lesson matches “{query}”.</p>}
            <a
              href={mapHref()}
              onClick={() => {
                if (query.trim()) searchMap(query.trim());
                onOpenChange(false);
              }}
              className="flex min-h-10 items-center gap-3 rounded-lg px-3 py-1.5 text-[15px] hover:bg-muted"
            >
              <Compass aria-hidden className="size-5 shrink-0 text-soft" />
              <span className="min-w-0 flex-1">{query.trim() ? `Look for “${query.trim()}” on the map` : 'The map: what phones can do'}</span>
              <ArrowRight aria-hidden className="size-4 shrink-0 text-soft" />
            </a>
            {groups.map(({ part, list }) => (
              <section key={part.id} className="mb-2">
                <h2 className="flex items-center gap-2 px-3 pt-3 pb-1.5 text-[13px] font-medium tracking-normal text-soft">
                  <span aria-hidden className="size-2 rounded-full" style={{ background: PART_COLOR[part.id] }} />
                  {part.name}
                </h2>
                <ul>
                  {list.map((lesson) => (
                    <li key={lesson.key}>
                      <a
                        href={hrefTo(lesson.key)}
                        onClick={() => onOpenChange(false)}
                        aria-current={current?.key === lesson.key ? 'page' : undefined}
                        className={cn('flex min-h-10 items-center gap-3 rounded-lg px-3 py-1.5 text-[15px] hover:bg-muted', current?.key === lesson.key && 'bg-muted font-medium')}
                      >
                        <StatusDot done={done} lesson={lesson} />
                        <span className="min-w-0">{lesson.title}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
