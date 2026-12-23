import { lazy, Suspense, useEffect, useState } from 'react';
import { BookA, Keyboard, List, Monitor, Moon, Sun, Terminal } from 'lucide-react';
import { findLesson } from './course';
import { parseHash, useHash } from './route';
import { canSave, useSaved } from './storage';
import { Contents } from './ui/Contents';
import { Dialog } from './ui/Dialog';
import Home from './ui/Home';
import { LabChip } from './ui/LabStatus';
import { useKeys } from './ui/StepShell';
import { useTheme, type Theme } from './ui/theme';

const LessonPage = lazy(() => import('./ui/LessonPage'));
const Playground = lazy(() => import('./ui/Playground'));
const Words = lazy(() => import('./ui/Words'));

const NEXT: Record<Theme, Theme> = { system: 'light', light: 'dark', dark: 'system' };
const THEME_ICON = { system: Monitor, light: Sun, dark: Moon };

export default function App() {
  const route = parseHash(useHash());
  const [open, setOpen] = useState<'' | 'contents' | 'keys'>('');
  const { theme, setTheme } = useTheme();
  useSaved();
  const lesson = route.page === 'lesson' ? findLesson(route.id) : undefined;
  const ThemeIcon = THEME_ICON[theme];
  useKeys({ '?': () => setOpen('keys'), c: () => setOpen('contents') });
  useEffect(() => {
    const name = lesson?.title ?? (route.page === 'playground' ? 'Playground' : route.page === 'words' ? 'Words' : '');
    document.title = name ? `${name} · Django from zero` : 'Django from zero';
  }, [lesson, route.page]);
  useEffect(() => {
    if (route.page !== 'lesson') window.scrollTo(0, 0);
  }, [route.page]);

  return (
    <div className="app">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to the lesson</a>
      <header className="top">
        <div className="top-in">
          <a className="brand" href="#/" aria-label="Django from zero, home"><span className="brand-mark" aria-hidden="true">dj</span><span className="brand-name">Django from zero</span></a>
          <div className="top-right">
            <LabChip />
            <button className="btn ghost top-btn" onClick={() => setOpen('contents')}><List size={18} aria-hidden="true" /><span>Lessons</span></button>
            <a className="btn ghost top-btn" href="#/playground" aria-current={route.page === 'playground' ? 'page' : undefined}><Terminal size={18} aria-hidden="true" /><span>Playground</span></a>
            <a className="btn ghost top-btn" href="#/words" aria-current={route.page === 'words' ? 'page' : undefined}><BookA size={18} aria-hidden="true" /><span>Words</span></a>
            <button className="btn ghost icon only-wide" onClick={() => setOpen('keys')} aria-label="Keyboard keys"><Keyboard size={18} /></button>
            <button className="btn ghost icon" onClick={() => setTheme(NEXT[theme])} aria-label={`Theme: ${theme}. Change it`} title={`Theme: ${theme}`}><ThemeIcon size={18} /></button>
          </div>
        </div>
      </header>
      {!canSave() && <p className="banner" role="status">Your browser blocks saving, so your progress will be gone when you close this page.</p>}
      <Suspense fallback={<main className="page" aria-busy="true"><div className="skeleton" /></main>}>
        {lesson && route.page === 'lesson' ? <LessonPage key={lesson.id} info={lesson} step={route.step} />
          : route.page === 'playground' ? <Playground />
          : route.page === 'words' ? <Words />
          : <Home />}
      </Suspense>
      {open === 'contents' && <Contents current={lesson?.id} onClose={() => setOpen('')} />}
      {open === 'keys' && (
        <Dialog title="Keyboard keys" onClose={() => setOpen('')}>
          <dl className="keys">
            {[['← →', 'Move inside a demo or through the code lines'], ['N', 'Next step'], ['P', 'Step before'], ['Ctrl or ⌘ + Enter', 'Run the code'], ['Esc, then Tab', 'Leave the code editor'], ['C', 'Open the list of lessons'], ['?', 'Open this list']].map(([k, v]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{v}</dd></div>)}
          </dl>
        </Dialog>
      )}
    </div>
  );
}
