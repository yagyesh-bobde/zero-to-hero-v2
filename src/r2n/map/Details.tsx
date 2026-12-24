import { ArrowLeft, ArrowRight, ExternalLink, GraduationCap, TriangleAlert, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useEffect, useRef, type ReactNode } from 'react';
import { findLesson } from '../curriculum';
import { go, hrefTo, mapHref } from '../route';
import { Badge, btnClass, Rich } from '../ui/basics';
import { cn } from '../ui/cn';
import { appKinds, areaName, effortName, efforts, type AppKind } from './areas';
import type { Entry, Mark } from './index';
import { MarkButtons } from './parts';
import { BigPicture } from './Play';
import type { Source } from '../types';
import type { Support } from './types';

function Part({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn('min-w-0', className)}>
      <h3 className="text-sm font-medium tracking-normal text-soft">{title}</h3>
      <div className="mt-0.5 text-[16px] [overflow-wrap:anywhere]">{children}</div>
    </section>
  );
}

function Platform({ name, support }: { name: string; support: Support }) {
  return (
    <div className={cn('min-w-0 rounded-xl border px-3.5 py-2.5', !support && 'border-dashed')}>
      <h3 className="text-sm font-medium tracking-normal text-soft">{(support && support.on) || name}</h3>
      {support ? (
        <>
          <p className="font-semibold">{support.since === 'Any version' ? 'Any version' : `${support.since} and up`}</p>
          <p className="text-[15px]" title={efforts.find((effort) => effort.id === support.effort)!.about}>
            {effortName(support.effort)}
          </p>
          {support.note && (
            <p className="mt-1 text-[14px] leading-snug text-soft">
              <Rich>{support.note}</Rich>
            </p>
          )}
        </>
      ) : (
        <p className="font-semibold text-soft">Not possible</p>
      )}
    </div>
  );
}

function Links({ list }: { list: Source[] }) {
  return (
    <ul>
      {list.map((link) => (
        <li key={link.url}>
          <a href={link.url} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-2 text-[15px] underline decoration-strong underline-offset-4 hover:decoration-foreground">
            {link.title}
            <ExternalLink aria-label="opens in a new tab" className="size-3.5 shrink-0 text-soft" />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** "A, B and C". */
const listWords = (words: string[]) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);

/** Everything about one thing. It has its own link, so a lesson can point at it. */
/** Two families of libraries that many things use, and that don't fit every app. */
function fits({ how, trap, unsure = '' }: Entry): string[] {
  const said = `${how} ${trap} ${unsure}`;
  const out: string[] = [];
  if (/`expo-/.test(how) && !/SDK 5[89]/.test(said)) out.push('Libraries that start with `expo-` need Expo’s modules in your app. Expo SDK 58 goes with React Native 0.88. For 0.89, wait for SDK 59.');
  if (/notify-kit/.test(how) && !/CocoaPods/.test(said)) out.push('On iOS, `react-native-notify-kit` still needs CocoaPods. New React Native 0.89 apps start with Swift Package Manager instead.');
  return out;
}

export function Details({ entry, list, mark, onApp }: { entry: Entry; list: Entry[]; mark?: Mark; /** Shows every thing that this kind of app uses. */ onApp: (app: AppKind) => void }) {
  const at = list.findIndex((item) => item.id === entry.id);
  const before = list[(at - 1 + list.length) % list.length];
  const after = list[(at + 1) % list.length];
  const scroller = useRef<HTMLDivElement>(null);
  const lesson = entry.lesson ? findLesson(entry.lesson) : undefined;
  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
  }, [entry.id]);
  return (
    <Dialog.Root open onOpenChange={(open) => !open && go(mapHref())}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            scroller.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const link = document.querySelector<HTMLElement>(`#idea-${entry.id} a`);
            link?.focus({ preventScroll: true });
            link?.scrollIntoView({ block: 'nearest' });
          }}
          onKeyDown={(event) => {
            if ((event.target as HTMLElement).closest('input,textarea,select')) return;
            if (event.key === 'ArrowRight') go(mapHref(after.id));
            if (event.key === 'ArrowLeft') go(mapHref(before.id));
          }}
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col overflow-hidden rounded-t-2xl border bg-card shadow-2xl outline-none sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-h-[90dvh] sm:w-[min(980px,calc(100vw-48px))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl"
        >
          <div className="flex min-h-13 items-center justify-between gap-3 border-b py-1.5 pr-2 pl-4 sm:pl-6">
            <span className="truncate text-sm text-soft">{areaName(entry.area)}</span>
            <Dialog.Close aria-label="Close" className="grid size-10 shrink-0 place-items-center rounded-lg text-soft hover:bg-muted">
              <X aria-hidden className="size-[18px]" />
            </Dialog.Close>
          </div>
          <div ref={scroller} tabIndex={-1} className="grid min-h-0 content-start gap-6 overflow-y-auto overscroll-contain p-4 outline-none sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-8">
            <div className="grid min-w-0 content-start gap-4">
              <BigPicture key={entry.id} picture={entry.picture} />
              <div>
                <Dialog.Title className="text-[24px] leading-tight font-semibold tracking-tight">{entry.name}</Dialog.Title>
                <p className="mt-1.5 text-[17px]">
                  <Rich>{entry.what}</Rich>
                </p>
              </div>
              {lesson && (
                <a href={hrefTo(lesson.key)} className={btnClass('primary', 'md', 'min-w-0 justify-start')}>
                  <GraduationCap aria-hidden />
                  <span className="truncate">Lesson: {lesson.title}</span>
                </a>
              )}
            </div>
            <div className="grid min-w-0 content-start gap-4">
              <div className="grid grid-cols-2 gap-2.5">
                <Platform name="Android" support={entry.android} />
                <Platform name="iOS" support={entry.ios} />
              </div>
              {entry.gap && (
                <p className="text-[15px] text-soft">
                  <Rich>{entry.gap}</Rich>
                </p>
              )}
              <Part title="Good for">
                <Rich>{entry.use}</Rich>
              </Part>
              {entry.apps && (
                <Part title="You see it in">
                  <ul className="mt-1 flex flex-wrap gap-1.5">
                    {entry.apps.map((id) => {
                      const kind = appKinds.find((item) => item.id === id)!;
                      const Icon = kind.icon;
                      return (
                        <li key={id}>
                          <button
                            type="button"
                            onClick={() => {
                              onApp(id);
                              go(mapHref());
                            }}
                            title={`Show everything ${kind.name.toLowerCase()} apps use`}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border bg-card px-3 text-sm font-medium hover:border-strong [&_svg]:size-4 [&_svg]:text-soft"
                          >
                            <Icon aria-hidden />
                            {kind.name}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  {entry.seenIn && <p className="mt-2 text-[15px] text-soft">Like {listWords(entry.seenIn)}.</p>}
                </Part>
              )}
              {entry.variants && (
                <Part title={`${entry.variants.length} common versions`}>
                  <ul className="mt-1 grid gap-1.5">
                    {entry.variants.map((variant) => (
                      <li key={variant.name} className="rounded-xl border px-3.5 py-2.5">
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">
                          {variant.name}
                          {variant.only && <Badge className="font-medium">{variant.only === 'ios' ? 'iOS only' : 'Android only'}</Badge>}
                        </p>
                        <p className="mt-0.5 text-[15px] text-soft">
                          <Rich>{variant.about}</Rich>
                        </p>
                      </li>
                    ))}
                  </ul>
                </Part>
              )}
              <Part title="From React Native">
                <Rich>{entry.how}</Rich>
                {fits(entry).map((text) => (
                  <p key={text} className="mt-2 text-[15px] text-soft">
                    <Rich>{text}</Rich>
                  </p>
                ))}
              </Part>
              <section className="rounded-xl border border-warn-line bg-warn-bg px-3.5 py-3 text-warn">
                <h3 className="flex items-center gap-2 text-sm font-semibold tracking-normal">
                  <TriangleAlert aria-hidden className="size-4" />
                  Watch out
                </h3>
                <p className="mt-1 text-[16px] [overflow-wrap:anywhere]">
                  <Rich>{entry.trap}</Rich>
                </p>
              </section>
              {entry.makers && (
                <Part title="Different on some phones">
                  <Rich>{entry.makers}</Rich>
                </Part>
              )}
              {entry.unsure && (
                <Part title="We could not confirm this">
                  <Rich>{entry.unsure}</Rich>
                </Part>
              )}
              {entry.refs && (
                <Part title="Ideas and examples">
                  <Links list={entry.refs} />
                </Part>
              )}
              <Part title="Official docs">
                <Links list={entry.docs} />
              </Part>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 border-t px-3 py-2.5 pb-[max(10px,env(safe-area-inset-bottom))] sm:px-5">
            <a href={mapHref(before.id)} aria-label={`Previous: ${before.name}`} className={btnClass('outline', 'sm', 'w-9 px-0')}>
              <ArrowLeft aria-hidden />
            </a>
            <MarkButtons idea={entry} mark={mark} className="flex-nowrap max-[400px]:gap-1 [&_button]:max-[430px]:px-1.5 [&_button]:max-[430px]:text-[12px]" />
            <a href={mapHref(after.id)} aria-label={`Next: ${after.name}`} className={btnClass('outline', 'sm', 'w-9 px-0')}>
              <ArrowRight aria-hidden />
            </a>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
