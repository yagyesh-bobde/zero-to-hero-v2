import { Pause, Play as PlayIcon } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Btn } from '../ui/basics';
import { cn } from '../ui/cn';
import { H, W } from './pic';
import type { Picture } from './types';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = () => window.matchMedia('(hover: hover)').matches;

/** Counts beats while `on`, and rests on the `still` beat after `loops` rounds. */
function useBeat({ beats, still, ms = 1100 }: Picture, on: boolean, loops: number) {
  const [beat, setBeat] = useState(still);
  useEffect(() => {
    if (!on) {
      setBeat(still);
      return;
    }
    let count = 0;
    setBeat(0);
    const timer = window.setInterval(() => {
      count += 1;
      if (count >= beats * loops) {
        window.clearInterval(timer);
        setBeat(still);
      } else setBeat(count % beats);
    }, ms);
    return () => window.clearInterval(timer);
  }, [on, beats, still, ms, loops]);
  return beat;
}

function Drawing({ picture, beat, className }: { picture: Picture; beat: number; className?: string }) {
  return (
    <svg role="img" aria-label={picture.alt} viewBox={`0 0 ${W} ${H}`} className={cn('block w-full select-none', className)}>
      {picture.draw(beat)}
    </svg>
  );
}

/** A small picture that does not move, for the rows. It shows the `still` beat. */
export function StillPicture({ picture, className }: { picture: Picture; className?: string }) {
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} className={cn('block select-none', className)}>
      {picture.draw(picture.still)}
    </svg>
  );
}

/** In a card: plays when the mouse is over it, or on a touch screen when it is in the middle of the screen. Then it rests. */
export function CardPicture({ picture, card }: { picture: Picture; card: RefObject<HTMLElement | null> }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = card.current;
    if (!el || reduced()) return;
    if (canHover()) {
      const start = () => setOn(true);
      const stop = () => setOn(false);
      el.addEventListener('pointerenter', start);
      el.addEventListener('pointerleave', stop);
      return () => {
        el.removeEventListener('pointerenter', start);
        el.removeEventListener('pointerleave', stop);
      };
    }
    const watcher = new IntersectionObserver(([entry]) => setOn(entry.isIntersecting), { rootMargin: '-30% 0px -30% 0px', threshold: 0.55 });
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [card]);
  // Not taller than 196 pixels, so a card stays short on a phone. The drawing keeps its shape in the middle.
  return <Drawing picture={picture} beat={useBeat(picture, on, 2)} className="mx-auto max-h-[196px]" />;
}

/** In the details: plays until you pause it. */
export function BigPicture({ picture }: { picture: Picture }) {
  const [on, setOn] = useState(() => !reduced());
  const box = useRef<HTMLDivElement>(null);
  const beat = useBeat(picture, on, Infinity);
  return (
    <div ref={box} className="relative overflow-hidden rounded-xl border bg-surface" data-beat={beat}>
      <Drawing picture={picture} beat={beat} />
      <Btn size="sm" className="absolute right-2 bottom-2 w-9 px-0" aria-label={on ? 'Pause the picture' : 'Play the picture'} onClick={() => setOn(!on)}>
        {on ? <Pause aria-hidden /> : <PlayIcon aria-hidden />}
      </Btn>
    </div>
  );
}
