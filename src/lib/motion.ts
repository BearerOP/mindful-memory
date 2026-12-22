import type { Variants } from 'framer-motion';

/** Strong ease-out, for things entering or leaving. The same curve as `ease-out-strong` in Tailwind. */
export const easeOut = [0.23, 1, 0.32, 1] as const;

/**
 * How a card or skeleton enters a grid: a short rise, no bounce.
 * `custom` is its place in the column. The wave stops after a few items, so a long
 * library does not keep its last cards waiting.
 */
export const gridItemVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: (index: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: easeOut, delay: Math.min(index, 6) * 0.03 },
  }),
};

/**
 * How a card and its parts travel when the page switches between the grid and the rows.
 * A spring with no bounce: it starts at once, and takes over smoothly if the view is switched back mid-way.
 */
export const layoutMorph = { type: 'spring', duration: 0.45, bounce: 0 } as const;

/** The marker under the selected tab, and the fill behind the selected view button. */
export const markerSlide = { type: 'spring', duration: 0.3, bounce: 0 } as const;
