import { useEffect, useState } from 'react';
import { findLesson } from './curriculum';
import { Header } from './Header';
import { Home } from './Home';
import { LessonPage } from './LessonPage';
import { Menu } from './Menu';
import { useRoute } from './route';
import { useDark } from './storage';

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
    document.title = lesson ? `${lesson.title} · React to Native` : 'React to Native';
  }, [lesson]);

  return (
    <div className="flex min-h-dvh flex-col">
      <Header lesson={lesson} onMenu={() => setMenu(true)} />
      {lesson && route.page === 'lesson' ? <LessonPage key={lesson.key} meta={lesson} stepNumber={route.step} /> : <Home />}
      <Menu open={menu} onOpenChange={setMenu} current={lesson} />
    </div>
  );
}
