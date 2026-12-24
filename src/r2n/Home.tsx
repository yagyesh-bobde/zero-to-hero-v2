import { ArrowRight, Clock, Compass } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useEffect, useState } from 'react';
import { findLesson, lessons, lessonsOf, parts } from './curriculum';
import { PART_COLOR } from './Header';
import { isLessonDone, nextSpot, share, STEPS_PER_LESSON } from './progress';
import { hrefTo, mapHref } from './route';
import { StatusDot } from './StatusDot';
import { resetAll, useDone, useLast } from './storage';
import type { PartId } from './types';
import { Btn, btnClass, Card, Progress } from './ui/basics';
import { cn } from './ui/cn';

const HOW = [
  ['Watch', 'See it break, next to a version that works.'],
  ['See the code', 'Run the answer line by line.'],
  ['Guess', 'Say what happens. Find out why.'],
  ['Fill the gap', 'Type the missing pieces.'],
  ['Write it', 'From memory, checked while you type.'],
  ['Review a PR', 'Catch the bug an agent left in.'],
];

export function Home() {
  const done = useDone();
  const last = useLast();
  const spot = nextSpot(done, last);
  const started = Object.keys(done).length > 0 || last !== null;
  const finished = lessons.filter((lesson) => isLessonDone(done, lesson.key)).length;
  const here = spot?.lesson.part ?? 'react';
  const [picked, setPicked] = useState<PartId | null>(null);
  const part = parts.find((p) => p.id === (picked ?? here))!;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-20 sm:px-6 sm:pt-14">
      <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12">
        <div>
          <h1 className="max-w-[17ch] text-[34px] leading-[1.08] font-semibold tracking-[-0.035em] sm:text-[48px]">Understand the app you ship.</h1>
          <p className="mt-4 max-w-[54ch] text-[17px] text-soft">
            React, then React Native, then the Android and iOS parts under it, and then what phones can really do. Small steps: see it work, read the answer, then do it yourself and get checked.
          </p>
        </div>
        {spot ? (
          <Card className="grid gap-4 p-5 shadow-sm">
            <div>
              <p className="flex items-center gap-2 text-sm text-soft">
                <span aria-hidden className="size-2 rounded-full" style={{ background: PART_COLOR[spot.lesson.part] }} />
                {started ? 'You are here' : 'Start here'} · {parts.find((p) => p.id === spot.lesson.part)!.short}, lesson {spot.lesson.number}
              </p>
              <h2 className="mt-1.5 text-[22px] leading-tight font-semibold">{spot.lesson.title}</h2>
              <p className="mt-1 text-soft">{spot.lesson.blurb}</p>
            </div>
            <a href={spot.href} className={btnClass('primary', 'lg', 'justify-between')}>
              {started ? `Continue at step ${spot.step} of ${STEPS_PER_LESSON}` : 'Start the first lesson'}
              <ArrowRight aria-hidden />
            </a>
            <div className="grid gap-2">
              <Progress value={share(done, lessons)} label="Whole course" />
              <p className="flex justify-between gap-3 text-sm text-soft">
                <span className="tabular-nums">
                  {finished} of {lessons.length} lessons finished
                </span>
                {started && <ResetButton />}
              </p>
            </div>
          </Card>
        ) : (
          <Card className="grid gap-2 p-5 shadow-sm">
            <h2 className="text-[22px] font-semibold">You finished all {lessons.length} lessons.</h2>
            <p className="text-soft">Open any lesson again below. Your code is still there.</p>
            <ResetButton />
          </Card>
        )}
      </div>

      <div role="tablist" aria-label="Course parts" className="mt-10 grid gap-3 sm:mt-14 sm:grid-cols-2 lg:grid-cols-5">
        {parts.map((item, i) => {
          const list = lessonsOf(item.id);
          const active = item.id === part.id;
          const count = list.filter((lesson) => isLessonDone(done, lesson.key)).length;
          return (
            <button
              key={item.id}
              id={`tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="lessons"
              tabIndex={active ? 0 : -1}
              onClick={() => setPicked(item.id)}
              onKeyDown={(event) => {
                const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
                if (!move) return;
                event.preventDefault();
                const next = parts[(i + move + parts.length) % parts.length];
                setPicked(next.id);
                document.getElementById(`tab-${next.id}`)?.focus();
              }}
              className={cn('grid content-start gap-3 rounded-2xl border bg-card p-4 text-left transition-colors last:sm:max-lg:col-span-2 hover:border-strong', active && 'border-foreground ring-1 ring-foreground hover:border-foreground')}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-semibold">
                  <span aria-hidden className="size-2.5 rounded-full" style={{ background: PART_COLOR[item.id] }} />
                  {item.short}
                </span>
                {spot?.lesson.part === item.id && <span className="text-xs font-medium text-soft">You are here</span>}
              </span>
              <Progress value={share(done, list)} color={PART_COLOR[item.id]} label={`${item.name} progress`} />
              <span className="text-sm text-soft tabular-nums">
                {count} of {list.length} lessons
              </span>
            </button>
          );
        })}
      </div>

      <a href={mapHref()} className="group mt-3 flex items-center gap-4 rounded-2xl border bg-card p-4 transition-colors hover:border-strong sm:px-5">
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl text-card" style={{ background: 'var(--part-possible)' }}>
          <Compass className="size-6" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">The map: what phones can do</span>
          <span className="block text-[15px] text-soft">Widgets, live notifications, NFC, AI on the phone, and the parts every big app uses. Look around with small pictures.</span>
        </span>
        <ArrowRight aria-hidden className="size-5 shrink-0 text-soft transition-transform group-hover:translate-x-0.5" />
      </a>

      <section id="lessons" role="tabpanel" aria-labelledby={`tab-${part.id}`} className="mt-10">
        <h2 className="text-[26px] font-semibold">{part.name}</h2>
        <p className="mt-1 max-w-[60ch] text-soft">{part.about}</p>
        <div className="mt-6 grid gap-8">
          {part.chapters.map((chapter) => (
            <section key={chapter.title}>
              <h3 className="mb-2 text-[15px] font-medium tracking-normal text-soft">{chapter.title}</h3>
              <ul className="overflow-hidden rounded-2xl border bg-card">
                {chapter.lessons.map(({ id }) => {
                  const lesson = findLesson(`${part.id}/${id}`)!;
                  const current = spot?.lesson.key === lesson.key;
                  return (
                    <li key={id} className="border-b last:border-0">
                      <a href={current ? spot.href : hrefTo(lesson.key)} className="flex min-h-16 items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:-outline-offset-2">
                        <StatusDot done={done} lesson={lesson} />
                        <span className="grid min-w-0 flex-1 gap-x-6 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:items-baseline">
                          <span className="font-medium">
                            <span className="mr-2 text-soft tabular-nums">{lesson.number}</span>
                            {lesson.title}
                          </span>
                          <span className="text-[15px] text-soft">{lesson.blurb}</span>
                        </span>
                        <span className="hidden items-center gap-1 text-sm whitespace-nowrap text-soft tabular-nums sm:flex">
                          <Clock aria-hidden className="size-3.5" />
                          {lesson.minutes} min
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </section>

      <section className="mt-16 border-t pt-10">
        <h2 className="text-[22px] font-semibold">Every lesson goes like this</h2>
        <ol className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          {HOW.map(([name, text], i) => (
            <li key={name} className="flex gap-3">
              <span className="w-5 shrink-0 font-semibold text-soft tabular-nums">{i + 1}</span>
              <span>
                <strong className="font-semibold">{name}.</strong> <span className="text-soft">{text}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-[70ch] text-[15px] text-soft">
          Taught with React 19.3, React Native 0.89, Android 17 and iOS 27. React and React Native code really runs in your browser. Most Android and iOS steps are models, and each one says so. Progress and code stay in this browser.
        </p>
        <a href="/" className="mt-4 inline-flex min-h-10 items-center text-[15px] underline decoration-strong underline-offset-4 hover:decoration-foreground">
          See the other Zero to Hero courses
        </a>
      </section>
    </main>
  );
}

function ResetButton() {
  return (
    <Dialog.Root>
      <Dialog.Trigger className="justify-self-start rounded underline decoration-strong underline-offset-4 hover:text-foreground">Start fresh</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 grid w-[min(420px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 gap-3 rounded-2xl border bg-card p-5 shadow-2xl">
          <Dialog.Title className="text-lg font-semibold">Clear all progress?</Dialog.Title>
          <Dialog.Description className="text-soft">This removes your ticks, your marks on the map and your saved code for this course from this browser. You can’t undo it. Other courses stay as they are.</Dialog.Description>
          <div className="mt-2 flex justify-end gap-2">
            <Dialog.Close className={btnClass('outline')}>Keep it</Dialog.Close>
            <Dialog.Close asChild>
              <Btn variant="primary" onClick={resetAll}>
                Clear it
              </Btn>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
