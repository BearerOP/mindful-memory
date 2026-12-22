export type ViewMode = 'grid' | 'list';

/** The container for cards and their skeletons, so a loading page and a loaded one line up. */
export const contentLayoutClass: Record<ViewMode, string> = {
  grid: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5',
  list: 'grid grid-cols-1 gap-3',
};

/**
 * The height kept for a card's title and site name: two title lines wherever a title may wrap,
 * so a short title and a long one give the same card, and the placeholder can be that card exactly.
 * Grid: 2 x 28 + 6 + 16. Rows on a phone: 2 x 24 + 6 + 16. Wider rows show one title line.
 */
export const cardTextClass: Record<ViewMode, string> = {
  grid: 'min-h-[78px]',
  list: 'min-h-[70px] sm:min-h-0',
};
