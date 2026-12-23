import { Bookmark, Check, Sparkles } from 'lucide-react';
import { setMark } from '../storage';
import { Badge } from '../ui/basics';
import { cn } from '../ui/cn';
import type { Mark } from './index';
import type { Idea, Support } from './types';

const pill = 'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors [&_svg]:size-3.5';
const off = 'bg-card text-soft hover:border-strong hover:text-foreground';

/** Three buttons. "Knew it" and "New to me" swap, "Want to try" stands alone. */
export function MarkButtons({ idea, mark = {}, className }: { idea: Idea; mark?: Mark; className?: string }) {
  const see = (seen: 'knew' | 'new') => setMark(idea.id, { seen: mark.seen === seen ? undefined : seen });
  return (
    <div role="group" aria-label={`Your marks for ${idea.name}`} className={cn('flex flex-wrap gap-1.5', className)}>
      <button type="button" aria-pressed={mark.seen === 'knew'} onClick={() => see('knew')} className={cn(pill, mark.seen === 'knew' ? 'border-strong bg-muted' : off)}>
        <Check aria-hidden />
        Knew it
      </button>
      <button type="button" aria-pressed={mark.seen === 'new'} onClick={() => see('new')} className={cn(pill, mark.seen === 'new' ? 'border-info-line bg-info-bg text-info' : off)}>
        <Sparkles aria-hidden />
        New to me
      </button>
      <button type="button" aria-pressed={!!mark.wants} onClick={() => setMark(idea.id, { wants: mark.wants ? undefined : true })} className={cn(pill, mark.wants ? 'border-good-line bg-good-bg text-good' : off)}>
        <Bookmark aria-hidden fill={mark.wants ? 'currentColor' : 'none'} />
        Want to try
      </button>
    </div>
  );
}

const SHORT = { js: 'plain JS', library: 'a library', native: 'native code', target: 'separate program' } as const;
const say = (name: string, support: Support) =>
  support ? `${support.since === 'Any version' ? (support.on ?? name) : `${support.since}+`} · ${SHORT[support.effort]}` : `Not on ${name}`;
/** One badge per platform: the lowest version, and how much work it is. */
export function Facts({ idea }: { idea: Idea }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge className={cn(!idea.android && 'border-dashed bg-transparent text-soft')}>{say('Android', idea.android)}</Badge>
      <Badge className={cn(!idea.ios && 'border-dashed bg-transparent text-soft')}>{say('iOS', idea.ios)}</Badge>
    </div>
  );
}
