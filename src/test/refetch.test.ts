import { describe, expect, it } from 'vitest';
import type { Content, ExtractedMetadata } from '@/lib/api';
import { hasPage } from '@/components/brain/content';
import { refreshed } from '@/hooks/useRefetch';

const save = {
  contentId: 'c1', link: 'https://query.bearerop.in', type: 'portfolio', title: 'Old title', createdAt: '2026-12-01T00:00:00Z',
  tags: [{ tagId: 't1', title: 'mine' }], userId: { username: 'a' },
  extractedMetadata: { title: 'Old title', summary: 'Old', preview_image: 'https://cdn/old.png', source_type: 'portfolio' },
} as unknown as Content;
const read = { title: 'New title', summary: 'New', preview_image: 'https://cdn/new.png', source_type: 'article', tags: ['mine', 'reader'] } as Partial<ExtractedMetadata>;

describe('a save read again', () => {
  it('takes what the page says now', () => {
    const now = refreshed(save, read);
    expect(now.title).toBe('New title');
    expect(now.extractedMetadata).toMatchObject({ title: 'New title', summary: 'New', preview_image: 'https://cdn/new.png' });
  });

  it('keeps how it was filed, and sends nothing about its owner', () => {
    const now = refreshed(save, read);
    expect(now).toMatchObject({ contentId: 'c1', link: save.link, type: 'portfolio', createdAt: save.createdAt, tags: save.tags });
    expect(now.extractedMetadata).toMatchObject({ source_type: 'portfolio', tags: ['mine'] });
    expect(now).not.toHaveProperty('userId');
  });

  it('keeps its title when the reader has none, and takes the reader\'s tags when it has none', () => {
    const now = refreshed({ ...save, tags: [] }, { ...read, title: ' ' });
    expect(now.title).toBe('Old title');
    expect(now.tags.map((tag) => tag.title)).toEqual(['mine', 'reader']);
  });

  it('is not offered for a picture\'s own address', () => {
    expect(hasPage(save)).toBe(true);
    expect(hasPage({ ...save, link: 'https://cdn.example.com/a.PNG?x=1' })).toBe(false);
  });
});
