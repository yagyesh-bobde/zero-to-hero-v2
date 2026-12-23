import { Compass, ListTree, Moon, Sun } from 'lucide-react';
import { partOf, type LessonRef } from './curriculum';
import { mapHref } from './route';
import { setTheme, useDark } from './storage';
import { Btn, btnClass, Kbd } from './ui/basics';
import { cn } from './ui/cn';

export const PART_COLOR = { react: 'var(--part-react)', rn: 'var(--part-rn)', android: 'var(--part-android)', ios: 'var(--part-ios)', possible: 'var(--part-possible)' };

function Mark() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-6 shrink-0">
      <rect x="1.5" y="4" width="13" height="11" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <rect x="12.5" y="8" width="10" height="14" rx="3" fill="var(--background)" stroke="currentColor" strokeWidth="2" />
      <path d="M16.3 18.6h2.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function Header({ lesson, onMap, onMenu }: { lesson?: LessonRef; onMap: boolean; onMenu: () => void }) {
  const dark = useDark();
  return (
    <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:px-6">
        <a href="#/" className="flex min-h-10 min-w-0 items-center gap-2.5 rounded-lg font-semibold tracking-tight">
          <Mark />
          <span className={lesson ? 'hidden md:inline' : undefined}>React to Native</span>
          {lesson && <span className="sr-only md:hidden">React to Native, course home</span>}
        </a>
        {lesson && (
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <span aria-hidden className="hidden text-strong md:inline">/</span>
            <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: PART_COLOR[lesson.part] }} />
            <span className="hidden whitespace-nowrap text-soft lg:inline">
              {partOf(lesson.part).short} {lesson.number}
            </span>
            <span className="truncate font-medium">{lesson.title}</span>
          </div>
        )}
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <a href={mapHref()} aria-current={onMap ? 'page' : undefined} aria-label="Map of what phones can do" className={cn(btnClass('ghost', 'sm'), onMap && 'bg-muted text-foreground')}>
            <Compass aria-hidden />
            <span className="hidden sm:inline">Map</span>
          </a>
          <Btn variant="ghost" size="sm" onClick={onMenu} aria-label="All lessons" aria-keyshortcuts="Meta+K Control+K">
            <ListTree aria-hidden />
            <span className="hidden sm:inline">All lessons</span>
            <span className="hidden lg:inline">
              <Kbd>⌘K</Kbd>
            </span>
          </Btn>
          <Btn variant="ghost" size="sm" className="w-9 px-0" aria-label={dark ? 'Use the light theme' : 'Use the dark theme'} onClick={() => setTheme(dark ? 'light' : 'dark')}>
            {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
          </Btn>
        </div>
      </div>
    </header>
  );
}
