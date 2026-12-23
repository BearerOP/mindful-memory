import { describe, expect, it } from 'vitest';
import type { Content } from '@/lib/api';
import { sortSaves } from '@/components/brain/sort';

const save = (title: string, createdAt: string, position?: number) => ({ contentId: title, title, createdAt, position }) as Content;
const saves = [save('banana', '2026-12-02', 2), save('Apple 10', '2026-12-03', 0), save('apple 9', '2026-12-01', 1)];
const order = (...args: Parameters<typeof sortSaves>) => sortSaves(...args).map((item) => item.title);

describe('the order of saves', () => {
  it('by date, both ways', () => {
    expect(order(saves, 'newest')).toEqual(['Apple 10', 'banana', 'apple 9']);
    expect(order(saves, 'oldest')).toEqual(['apple 9', 'banana', 'Apple 10']);
  });
  it('by title as a person reads it: no matter the case, and 9 before 10', () => expect(order(saves, 'title')).toEqual(['apple 9', 'Apple 10', 'banana']));
  it('by the places they were put in', () => expect(order(saves, 'mine')).toEqual(['Apple 10', 'apple 9', 'banana']));
  it('puts a save with no date last among the newest, and on the same day the later one first', () => {
    expect(order([save('none', ''), save('a', '2026-12-01', 0), save('b', '2026-12-01', 1)], 'newest')).toEqual(['b', 'a', 'none']);
  });
  it('leaves the list it was given alone', () => { sortSaves(saves, 'title'); expect(saves[0].title).toBe('banana'); });
});
