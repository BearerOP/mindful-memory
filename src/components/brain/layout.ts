import { useSyncExternalStore, type CSSProperties } from 'react';

export type ViewMode = 'grid' | 'list';

/** The container for cards and their skeletons, so a loading page and a loaded one line up: one, two, then three columns. */
export const contentLayoutClass: Record<ViewMode, string> = {
  grid: 'grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3',
  list: 'grid grid-cols-1 gap-2.5',
};

/**
 * The card's shape, all of it, in px. To make the card rounder or the mat thinner, change it here:
 * the card, its placeholder, the focus ring and the stylesheet (content-card.css) all read these.
 *
 *   card    the card's corner
 *   pad     the mat between the card's edge and the picture
 *   media   the picture's corner: the card's less the mat, so the two curves are concentric
 *   words   the padding round the title and the date line (top, sides, bottom)
 *   actions how far into the picture's corner the buttons sit
 */
export const cardShape = {
  grid: { card: 28, pad: 6, media: 22, words: '12px 10px 8px', actions: 10 },
  /** The grid below 640px, where it is one column. */
  phone: { card: 24, pad: 5, media: 19, words: '10px 9px 7px', actions: 8 },
  /** The rows, at every width. The words and buttons sit beside the picture there. */
  list: { card: 20, pad: 6, media: 14, words: '0px', actions: 0 },
} as const;

export type CardShape = (typeof cardShape)[keyof typeof cardShape];

const narrowQuery = typeof window === 'undefined' ? null : window.matchMedia('(max-width: 639px)');

/** True below 640px. Read from the browser as the component renders, so the first paint is already right. */
export const useNarrow = () =>
  useSyncExternalStore(
    (changed) => {
      narrowQuery?.addEventListener('change', changed);
      return () => narrowQuery?.removeEventListener('change', changed);
    },
    () => !!narrowQuery?.matches,
    () => false,
  );

export const cardShapeFor = (viewMode: ViewMode, narrow: boolean): CardShape =>
  viewMode === 'list' ? cardShape.list : narrow ? cardShape.phone : cardShape.grid;

/** The shape, handed to the stylesheet. */
export const cardShapeVars = (shape: CardShape) =>
  ({
    '--cc-r': `${shape.card}px`,
    '--cc-pad': `${shape.pad}px`,
    '--cc-words': shape.words,
    '--cc-actions': `${shape.actions}px`,
  }) as CSSProperties;
