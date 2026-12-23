import { describe, expect, it } from 'vitest';
import type { Content, ContentType } from '@/lib/api';
import { kindOfLink, withKind } from '@/lib/kind';
import { kindsIn, thumbnailOf } from '@/components/brain/content';

const save = (link: string, type: ContentType, picture: string | null = null) =>
  ({ contentId: link, link, type, title: 'x', tags: [], createdAt: '2026-12-23T00:00:00Z', extractedMetadata: { preview_image: picture } }) as unknown as Content;

describe('the kind a link has', () => {
  it.each([
    'https://www.youtube.com/watch?v=abc', 'https://m.youtube.com/shorts/abc', 'https://youtu.be/abc', 'https://youtube.com/@someone',
  ])('YouTube: %s', (link) => expect(kindOfLink(link)).toBe('youtube'));

  it.each([
    'https://open.spotify.com/album/1', 'https://spotify.link/x', 'https://music.apple.com/in/album/1', 'https://music.youtube.com/watch?v=abc',
    'https://soundcloud.com/a/b', 'https://someone.bandcamp.com/album/x', 'https://www.jiosaavn.com/song/x', 'https://gaana.com/song/x', 'https://music.amazon.in/albums/1',
  ])('audio: %s', (link) => expect(kindOfLink(link)).toBe('audio'));

  it.each([
    'https://developer.spotify.com/documentation', 'https://notyoutube.com/watch', 'https://example.com/?next=youtube.com', 'https://www.hotstar.com/in', 'https://www.amazon.in/dp/1', 'not a link',
  ])('does not say: %s', (link) => expect(kindOfLink(link)).toBeNull());
});

describe('saves that are already kept', () => {
  it('a YouTube link stored as a video is shown as YouTube, and a Spotify one as audio', () => {
    expect(withKind(save('https://youtu.be/abc', 'video')).type).toBe('youtube');
    expect(withKind(save('https://open.spotify.com/track/1', 'link')).type).toBe('audio');
    expect(withKind(save('https://vimeo.com/1', 'video')).type).toBe('video');
  });

  it('keep the picture they had, with the video frame only when there is none', () => {
    expect(thumbnailOf(save('https://youtu.be/abc', 'youtube', 'https://cdn/kept.jpg'))).toBe('https://cdn/kept.jpg');
    expect(thumbnailOf(save('https://youtu.be/abc', 'youtube'))).toBe('https://img.youtube.com/vi/abc/mqdefault.jpg');
  });

  it('only give a filter to the kinds that are there', () => {
    expect(kindsIn([save('https://a.b', 'youtube'), save('https://c.d', 'audio'), save('https://e.f', 'audio')])).toEqual(['audio', 'youtube']);
    expect(kindsIn([])).toEqual([]);
  });
});
