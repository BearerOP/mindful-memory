export type ViewMode = 'grid' | 'list';

/** The container for cards and their skeletons, so a loading page and a loaded one line up. */
export const contentLayoutClass: Record<ViewMode, string> = {
  grid: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5',
  list: 'grid grid-cols-1 gap-3',
};
