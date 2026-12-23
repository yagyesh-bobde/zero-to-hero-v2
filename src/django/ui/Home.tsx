import { ArrowRight, Check } from 'lucide-react';
import { lessons, parts, stepNames } from '../course';
import { toLesson } from '../route';
import { clearAll, useSaved } from '../storage';
import { HeroDemo } from './HeroDemo';
import { doneSteps, isFinished, nextPlace } from './progress';

export default function Home() {
  const saved = useSaved();
  const started = saved.done.length > 0 || saved.last !== null;
  const place = nextPlace(saved);
  const total = lessons.reduce((n, l) => n + l.steps.length, 0);
  const done = lessons.reduce((n, l) => n + doneSteps(saved, l).filter(Boolean).length, 0);
  return (
    <main className="page home" id="main" tabIndex={-1}>
      <section className="hero">
        <div className="hero-text">
          <h1>Learn Django by running it</h1>
          <p>You know some JavaScript. That is enough. Watch a small demo, guess, fill the gaps, then write it yourself. Real Python and real Django run in this page and tell you if you got it right.</p>
          <div className="hero-go">
            {place
              ? <a className="btn main big" href={toLesson(place.lesson.id, place.step)}>{started ? 'Continue' : 'Start the first lesson'} <ArrowRight size={18} aria-hidden="true" /></a>
              : <p className="tell good">You finished every step. Well done.</p>}
            {started && place && (
              <p className="hero-where"><b>{place.lesson.number}. {place.lesson.title}</b><span>Step {place.step + 1}: {stepNames[place.lesson.steps[place.step]] ?? 'Start'}</span></p>
            )}
          </div>
          {started && (
            <div className="hero-progress">
              <div className="bar" role="progressbar" aria-label="Course progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}><i style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
              <p className="small">{done} of {total} steps done. Saved in this browser.</p>
            </div>
          )}
        </div>
        <HeroDemo />
      </section>
      <div className="parts">
        {parts.map((p, i) => {
          const list = lessons.filter((l) => l.part.id === p.id);
          const finished = list.filter((l) => isFinished(saved, l)).length;
          return (
            <section className="part" key={p.id} aria-labelledby={`part-${p.id}`}>
              <header>
                <span className="part-no">Part {i + 1}</span>
                <h2 id={`part-${p.id}`}>{p.title}</h2>
                <p>{p.blurb}</p>
                <span className="small">{finished ? `${finished} of ${list.length} lessons done` : `${list.length} lessons`}</span>
              </header>
              <ol>
                {list.map((l) => {
                  const steps = doneSteps(saved, l);
                  const all = isFinished(saved, l);
                  const open = steps.indexOf(false);
                  return (
                    <li key={l.id}>
                      <a href={toLesson(l.id, all || open < 0 ? 0 : open)} className={place?.lesson.id === l.id && started ? 'here' : ''}>
                        <span className={`lesson-no ${all ? 'done' : ''}`}>{all ? <Check size={15} strokeWidth={3} aria-label="Done" /> : l.number}</span>
                        <span className="lesson-text"><b>{l.title}</b><span>{l.goal}</span></span>
                        <span className="ticks" role="img" aria-label={`${steps.filter(Boolean).length} of ${steps.length} steps done`}>{steps.map((d, j) => <i key={j} className={d ? 'on' : ''} />)}</span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
      <footer className="foot">
        <p>Teaches Django 5.2, a long-term support release, on Python 3.12. Lessons say where newer versions differ. All names and data are made up.</p>
        <p><a href="/">More courses on this site</a>{started && <button className="link" onClick={() => window.confirm('Delete all your progress and code in this browser? You can’t get it back.') && clearAll()}>Start the course over</button>}</p>
      </footer>
    </main>
  );
}
