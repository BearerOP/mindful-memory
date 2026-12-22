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
