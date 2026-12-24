import { appKinds, areas, type AppKind, type AreaId } from './areas';
import type { Effort, Idea } from './types';

/** Every `ideas/<area>.tsx` file. The file name is the area id, so a new area needs no import here. */
const files = import.meta.glob<{ ideas: Idea[] }>('./ideas/*.tsx', { eager: true });
const areaFile = (id: AreaId) => files[`./ideas/${id}.tsx`]?.ideas ?? [];
/** Area files that have no row in `areas.ts`. The test fails when this is not empty. */
export const strayFiles = Object.keys(files).filter((path) => !areas.some(({ id }) => path === `./ideas/${id}.tsx`));

export type Entry = Idea & { area: AreaId };
/** The whole map, in the order you see it. */
export const entries: Entry[] = areas.flatMap(({ id }) => areaFile(id).map((idea) => ({ ...idea, area: id })));
export const findEntry = (id: string) => entries.find((entry) => entry.id === id);

export type Mark = { seen?: 'knew' | 'new'; wants?: boolean };
export type Marks = Record<string, Mark>;
export type Filter = {
  text: string;
  platform: 'all' | 'android' | 'ios' | 'both';
  effort: Effort | 'all';
  mark: 'all' | 'none' | 'new' | 'knew' | 'wants';
  app: AppKind | 'all';
  hidden: boolean;
};
export const NO_FILTER: Filter = { text: '', platform: 'all', effort: 'all', mark: 'all', app: 'all', hidden: false };

const appName = (id: AppKind) => appKinds.find((kind) => kind.id === id)?.name ?? '';
const searchText = new Map(
  entries.map((entry) => [
    entry.id,
    [entry.name, entry.what, entry.use, entry.words, entry.how, ...(entry.variants ?? []).map((variant) => variant.name), ...entry.apps.map(appName), ...(entry.seenIn ?? [])]
      .join(' ')
      .toLowerCase()
      .replace(/[`*]/g, ''),
  ]),
);

export function matches(entry: Entry, filter: Filter, marks: Marks): boolean {
  const { android, ios } = entry;
  if (filter.platform === 'android' && !android) return false;
  if (filter.platform === 'ios' && !ios) return false;
  if (filter.platform === 'both' && !(android && ios)) return false;
  if (filter.effort !== 'all') {
    // With one platform picked, only the work on that platform counts.
    const work = [filter.platform !== 'ios' && android && android.effort, filter.platform !== 'android' && ios && ios.effort];
    if (!work.includes(filter.effort)) return false;
  }
  if (filter.app !== 'all' && !entry.apps.includes(filter.app)) return false;
  const mark = marks[entry.id];
  if (filter.mark === 'none' && (mark?.seen || mark?.wants)) return false;
  if (filter.mark === 'wants' && !mark?.wants) return false;
  if ((filter.mark === 'new' || filter.mark === 'knew') && mark?.seen !== filter.mark) return false;
  if (filter.hidden && !entry.hidden) return false;
  const words = filter.text.toLowerCase().split(/\s+/).filter(Boolean);
  return words.every((word) => searchText.get(entry.id)!.includes(word));
}
