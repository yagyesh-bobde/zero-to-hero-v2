import type { Filter } from './index';

/** The filters and the place on the page, kept while this tab is open. So you come back to where you were. */
export const saved: { filter: Filter | null; scroll: number } = { filter: null, scroll: 0 };

let listener: ((text: string) => void) | null = null;
export const onSearch = (fn: ((text: string) => void) | null) => {
  listener = fn;
};
/** Opens the map with these words in the search box. */
export function searchMap(text: string) {
  saved.scroll = 0;
  saved.filter = { text, area: 'all', platform: 'all', effort: 'all', mark: 'all', hidden: false };
  listener?.(text);
}
