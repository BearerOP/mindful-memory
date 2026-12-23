/**
 * How many cards a list held the last time it was shown on this device.
 * A loading page shows that many placeholders, so the page is already the right length
 * when the cards arrive. A first visit has nothing to go on and shows `fallback`.
 */
const PREFIX = 'query:last-count:';

/** More placeholders than this adds nothing: they are below the fold on every screen. */
const MOST = 12;

export function readLastCount(list: string, fallback = 6): number {
  try {
    const stored = localStorage.getItem(PREFIX + list);
    if (stored === null) return fallback;
    const count = Number.parseInt(stored, 10);
    return Number.isFinite(count) && count >= 0 ? Math.min(count, MOST) : fallback;
  } catch {
    return fallback;
  }
}

export function saveLastCount(list: string, count: number): void {
  try {
    localStorage.setItem(PREFIX + list, String(Math.max(0, Math.floor(count))));
  } catch {
    // Storage can be full or turned off. The page then falls back to its default count
  }
}

/** The filters the brain page had on the last visit, shown until the saves are in so the row is already the right one. */
const KINDS_KEY = 'query:last-kinds';

export function readLastKinds(): string[] {
  try {
    const stored = JSON.parse(localStorage.getItem(KINDS_KEY) || '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export function saveLastKinds(kinds: string[]): void {
  try {
    localStorage.setItem(KINDS_KEY, JSON.stringify(kinds));
  } catch {
    // Without storage the row fills in when the saves arrive
  }
}
