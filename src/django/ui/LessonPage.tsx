import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, ExternalLink } from 'lucide-react';
import { lessons, loadLesson, stepNames, type FlatLesson } from '../course';
import { bootLab } from '../engine/client';
import { toLesson } from '../route';
import { sims } from '../sims';
import { markDone, saveLast, stepKey, useSaved } from '../storage';
import type { Lesson, SimStep, Step } from '../types';
import { Moral, StepHead, useKeys, type StepProps } from './StepShell';
import { Rich } from './rich';
import CodeWalk from './steps/CodeWalk';
import Fill from './steps/Fill';
import Guess from './steps/Guess';
import Review from './steps/Review';
import Watch from './steps/Watch';
import Write from './steps/Write';

function Sim({ step, onDone, isDone }: StepProps<SimStep>) {
  const View = sims[step.sim];
  const [won, setWon] = useState(false);
  return (
    <>
      <StepHead step={step} />
      <Suspense fallback={<div className="skeleton" />}><View onDone={() => { setWon(true); onDone(); }} /></Suspense>
      {(won || isDone) && <Moral><Rich text={step.done} /></Moral>}
    </>
  );
}

function StepView({ step, ...props }: StepProps<Step>) {
  switch (step.kind) {
    case 'watch': return <Watch step={step} {...props} />;
    case 'code': return <CodeWalk step={step} {...props} />;
    case 'guess': return <Guess step={step} {...props} />;
    case 'fill': return <Fill step={step} {...props} />;
    case 'write': return <Write step={step} {...props} />;
    case 'review': return <Review step={step} {...props} />;
    case 'sim': return <Sim step={step} {...props} />;
  }
}

/** One broken step must not take the whole page with it. */
class Safe extends Component<{ children: ReactNode }, { error: string }> {
  state = { error: '' };
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return <div className="err" role="alert"><p><strong>This step broke.</strong> {this.state.error}</p><button className="btn" onClick={() => location.reload()}>Reload the page</button></div>;
  }
}

export default function LessonPage({ info, step: wanted }: { info: FlatLesson; step: number }) {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [failed, setFailed] = useState('');
  const saved = useSaved();
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  useEffect(() => {
    let live = true;
    loadLesson(info.id).then((l) => live && setLesson(l), (e: unknown) => live && setFailed(e instanceof Error ? e.message : String(e)));
    return () => { live = false; };
  }, [info.id]);
  const at = Math.min(wanted, Math.max(0, info.steps.length - 1));
  // Start the download early, so Python is ready by the time there is something to type.
  useEffect(() => { if (lesson) bootLab(); }, [lesson]);
  useEffect(() => {
    saveLast(info.id, at);
    window.scrollTo(0, 0);
    if (!first.current) main.current?.querySelector('h1')?.focus({ preventScroll: true });
    first.current = false;
    document.querySelector('.steps [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [info.id, at, lesson]);

  const index = lessons.indexOf(info);
  const nextLesson = lessons[index + 1];
  const lastLesson = lessons[index - 1];
  const isLast = at === info.steps.length - 1;
  const back = at > 0 ? toLesson(info.id, at - 1) : lastLesson ? toLesson(lastLesson.id, lastLesson.steps.length - 1) : '#/';
  const next = !isLast ? toLesson(info.id, at + 1) : nextLesson ? toLesson(nextLesson.id) : '#/';
  useKeys({ n: () => { location.hash = next; }, p: () => { location.hash = back; } });
  const key = stepKey(info.id, at);
  const isDone = saved.done.includes(key);
  const nextText = !isLast ? stepNames[info.steps[at + 1]] : nextLesson ? nextLesson.title : 'Back to the start page';
  const step = lesson?.steps[at];
  return (
    <>
      <div className="lesson-bar">
        <div className="lesson-bar-in">
          <p className="lesson-name"><span>Lesson {info.number}</span><b>{info.title}</b></p>
          <nav className={`steps ${info.steps.length > 7 ? 'many' : ''}`} aria-label="Steps">
            {info.steps.map((kind, i) => {
              const done = saved.done.includes(stepKey(info.id, i));
              return <a key={i} href={toLesson(info.id, i)} aria-current={i === at ? 'step' : undefined} className={done ? 'done' : ''} title={stepNames[kind]}><span aria-hidden="true">{done ? <Check size={13} strokeWidth={3} /> : i + 1}</span><span className="step-name">{stepNames[kind]}</span>{done && <span className="sr"> (done)</span>}</a>;
            })}
          </nav>
        </div>
      </div>
      <main className="page lesson" id="main" tabIndex={-1} ref={main}>
        {failed ? <div className="err" role="alert"><p>This lesson did not load. {failed}</p><button className="btn" onClick={() => location.reload()}>Try again</button></div>
          : !step ? <div className="skeleton" />
          : <Safe key={key}><div className="step"><StepView step={step} id={key} isDone={isDone} onDone={() => markDone(key)} /></div></Safe>}
        {lesson && isLast && <Sources lesson={lesson} />}
        {lesson?.simulated && <p className="honest"><strong>What is not real here:</strong> <Rich text={lesson.simulated} /></p>}
      </main>
      <nav className="bottom" aria-label="Move between steps">
        <div className="bottom-in">
          <a className="btn" href={back}><ArrowLeft size={18} aria-hidden="true" /> Back</a>
          <a className={`btn ${isDone ? 'main' : ''}`} href={next}><span className="next-text">{isLast ? (nextLesson ? 'Next lesson: ' : '') : 'Next: '}{nextText}</span> <ArrowRight size={18} aria-hidden="true" /></a>
        </div>
      </nav>
    </>
  );
}

function Sources({ lesson }: { lesson: Lesson }) {
  return (
    <aside className="sources">
      <h2>Read more in the official docs</h2>
      <ul>{lesson.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.label} <ExternalLink size={13} aria-hidden="true" /></a></li>)}</ul>
    </aside>
  );
}
