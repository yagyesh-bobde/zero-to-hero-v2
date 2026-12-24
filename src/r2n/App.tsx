import { lazy, Suspense, useEffect, useState } from 'react';
import { Boundary } from './Boundary';
import { findLesson } from './curriculum';
import { Header } from './Header';
import { Home } from './Home';
import { LessonPage } from './LessonPage';
import { Menu } from './Menu';
import { useRoute } from './route';
import { useDark } from './storage';

const MapPage = lazy(() => import('./map/MapPage'));

export default function App() {
  const route = useRoute();
  const dark = useDark();
  const [menu, setMenu] = useState(false);
  const lesson = route.page === 'lesson' ? findLesson(route.key) : undefined;

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setMenu((open) => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.title = lesson ? `${lesson.title} · React to Native` : route.page === 'map' ? 'What phones can do · React to Native' : 'React to Native';
  }, [lesson, route.page]);

  return (
    <div className="flex min-h-dvh flex-col">
      <Header lesson={lesson} onMap={route.page === 'map'} onMenu={() => setMenu(true)} />
      {route.page === 'map' ? (
        <Boundary what="The map" className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">
          <Suspense fallback={<main className="flex-1" aria-busy="true" data-busy />}>
            <MapPage id={route.id} />
          </Suspense>
        </Boundary>
      ) : lesson && route.page === 'lesson' ? (
        <LessonPage key={lesson.key} meta={lesson} stepNumber={route.step} />
      ) : (
        <Home />
      )}
      <Menu open={menu} onOpenChange={setMenu} current={lesson} />
    </div>
  );
}
