import { useEffect, useMemo, useState } from 'react';
import { lessons, loadLesson } from '../course';
import { toLesson } from '../route';
import { Rich } from './rich';

interface Entry { term: string; meaning: string; lesson: string; title: string; step: number }

/** Every new term from every lesson, in one list. */
export default function Words() {
  const [all, setAll] = useState<Entry[] | null>(null);
  const [find, setFind] = useState('');
  useEffect(() => {
    let live = true;
    void Promise.all(lessons.map(async (info) => {
      const lesson = await loadLesson(info.id).catch(() => null);
      return (lesson?.steps ?? []).flatMap((s, step) => (s.words ?? []).map(([term, meaning]) => ({ term, meaning, lesson: info.id, title: info.title, step })));
    })).then((lists) => {
      const seen = new Set<string>();
      const unique = lists.flat().filter((e) => !seen.has(e.term.toLowerCase()) && seen.add(e.term.toLowerCase()));
      if (live) setAll(unique.sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' })));
    });
    return () => { live = false; };
  }, []);
  const shown = useMemo(() => {
    const q = find.trim().toLowerCase();
    return (all ?? []).filter((e) => !q || `${e.term} ${e.meaning}`.toLowerCase().includes(q));
  }, [all, find]);
  return (
    <main className="page" id="main" tabIndex={-1}>
      <header className="step-head"><h1>Words</h1><p className="lead">Every new word from the course, in plain language.</p></header>
      <input className="search" type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a word" aria-label="Find a word" />
      {!all ? <div className="skeleton" /> : !shown.length ? <p className="lead">No word matches “{find}”.</p> : (
        <dl className="words-page">{shown.map((e) => <div key={e.term}><dt>{e.term}</dt><dd><Rich text={e.meaning} /> <a href={toLesson(e.lesson, e.step)}>{e.title}</a></dd></div>)}</dl>
      )}
    </main>
  );
}
