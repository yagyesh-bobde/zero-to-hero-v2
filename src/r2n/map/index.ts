import { areas } from './areas';
import { ideas as background } from './ideas/background';
import { ideas as growth } from './ideas/growth';
import { ideas as inside } from './ideas/inside';
import { ideas as launch } from './ideas/launch';
import { ideas as media } from './ideas/media';
import { ideas as notifications } from './ideas/notifications';
import { ideas as outside } from './ideas/outside';
import { ideas as screens } from './ideas/screens';
import { ideas as sensors } from './ideas/sensors';
import type { AreaId, Effort, Idea } from './types';

const byArea: Record<AreaId, Idea[]> = { notifications, launch, outside, inside, sensors, media, background, growth, screens };

export type Entry = Idea & { area: AreaId };
/** The whole map, in the order you see it. */
export const entries: Entry[] = areas.flatMap(({ id }) => byArea[id].map((idea) => ({ ...idea, area: id })));
export const findEntry = (id: string) => entries.find((entry) => entry.id === id);

export type Mark = { seen?: 'knew' | 'new'; wants?: boolean };
export type Marks = Record<string, Mark>;
export type Filter = {
  text: string;
  area: AreaId | 'all';
  platform: 'all' | 'android' | 'ios' | 'both';
  effort: Effort | 'all';
  mark: 'all' | 'none' | 'new' | 'knew' | 'wants';
  hidden: boolean;
};
export const NO_FILTER: Filter = { text: '', area: 'all', platform: 'all', effort: 'all', mark: 'all', hidden: false };

const searchText = new Map(
  entries.map((entry) => [entry.id, [entry.name, entry.what, entry.use, entry.words, entry.how].join(' ').toLowerCase().replace(/[`*]/g, '')]),
);

export function matches(entry: Entry, filter: Filter, marks: Marks): boolean {
  const { android, ios } = entry;
  if (filter.area !== 'all' && entry.area !== filter.area) return false;
  if (filter.platform === 'android' && !android) return false;
  if (filter.platform === 'ios' && !ios) return false;
  if (filter.platform === 'both' && !(android && ios)) return false;
  if (filter.effort !== 'all') {
    // With one platform picked, only the work on that platform counts.
    const work = [filter.platform !== 'ios' && android && android.effort, filter.platform !== 'android' && ios && ios.effort];
    if (!work.includes(filter.effort)) return false;
  }
  const mark = marks[entry.id];
  if (filter.mark === 'none' && (mark?.seen || mark?.wants)) return false;
  if (filter.mark === 'wants' && !mark?.wants) return false;
  if ((filter.mark === 'new' || filter.mark === 'knew') && mark?.seen !== filter.mark) return false;
  if (filter.hidden && !entry.hidden) return false;
  const words = filter.text.toLowerCase().split(/\s+/).filter(Boolean);
  return words.every((word) => searchText.get(entry.id)!.includes(word));
}
