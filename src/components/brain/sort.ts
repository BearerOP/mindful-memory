import type { Content } from '@/lib/api';

/** The orders a library can be read in. */
export const SORTS = [
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
  { id: 'title', label: 'Title, A to Z' },
  { id: 'mine', label: 'My order', hint: 'Drag cards to arrange them' },
] as const;
export type Sort = (typeof SORTS)[number]['id'];

const titles = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
/** Saves from before dates were kept have none, and count as the oldest. */
const savedAt = (save: Content) => Date.parse(save.createdAt) || 0;
/** Where the person put it. A new save goes to the end, so this is also the order they were saved in. */
const placeOf = (save: Content) => save.position ?? 0;

const compare: Record<Sort, (a: Content, b: Content) => number> = {
  newest: (a, b) => savedAt(b) - savedAt(a) || placeOf(b) - placeOf(a),
  oldest: (a, b) => savedAt(a) - savedAt(b) || placeOf(a) - placeOf(b),
  title: (a, b) => titles.compare(a.title.trim(), b.title.trim()),
  mine: (a, b) => placeOf(a) - placeOf(b),
};
export const sortSaves = (saves: Content[], by: Sort): Content[] => [...saves].sort(compare[by]);

const KEY = 'query:sort';

/** The order chosen on the last visit from this device. The newest first until one is chosen, as the page's "Recently added" says. */
export function readSort(): Sort {
  try {
    const stored = localStorage.getItem(KEY);
    return SORTS.find((sort) => sort.id === stored)?.id ?? 'newest';
  } catch {
    return 'newest';
  }
}

export function saveSort(sort: Sort): void {
  try {
    localStorage.setItem(KEY, sort);
  } catch {
    // Without storage the choice lasts for the visit
  }
}
