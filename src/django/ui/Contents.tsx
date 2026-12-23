import { Check } from 'lucide-react';
import { lessons, parts } from '../course';
import { toLesson } from '../route';
import { useSaved } from '../storage';
import { Dialog } from './Dialog';
import { isFinished } from './progress';

export function Contents({ current, onClose }: { current?: string; onClose: () => void }) {
  const saved = useSaved();
  return (
    <Dialog title="All lessons" onClose={onClose} side>
      <nav className="contents">
        {parts.map((p) => (
          <section key={p.id}>
            <h3>{p.title}</h3>
            <ul>
              {lessons.filter((l) => l.part.id === p.id).map((l) => (
                <li key={l.id}>
                  <a href={toLesson(l.id)} aria-current={l.id === current ? 'page' : undefined} onClick={onClose}>
                    <span className="contents-no">{isFinished(saved, l) ? <Check size={14} strokeWidth={3} aria-label="Done" /> : l.number}</span>{l.title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
    </Dialog>
  );
}
