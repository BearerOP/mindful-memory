import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, type ExtractedMetadata } from '@/lib/api';
import { hasPage, sourceOf } from '@/components/brain/content';
import { useCapture, type CaptureServices } from '@/hooks/useCapture';
import { notify } from '@/lib/notify';
import { pastedPicture, pictureIn, preparePicture, within } from '@/lib/picture';
import { linkIn } from '@/lib/urls';

vi.mock('@/lib/notify', () => ({ notify: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }));
vi.mock('@/components/ui/sound', () => ({ playSound: vi.fn() }));
// jsdom has no pictures: opening one is checked in a browser
vi.mock('@/lib/picture', async (actual) => ({
  ...(await actual<typeof import('@/lib/picture')>()),
  preparePicture: vi.fn(async (file: File) => ({ blob: file, url: `blob:${file.name}`, stilled: false })),
  asBase64: vi.fn(async () => 'QUJD'),
}));

const STORED = 'https://store.public.blob.vercel-storage.com/previews/a.png';
const file = (name = 'shot.png', type = 'image/png') => new File(['abc'], name, { type });
const found = (more: Partial<ExtractedMetadata> = {}) => ({ success: true, metadata: { title: 'A tweet', source_type: 'tweet', tags: ['design'], preview_image: STORED, ...more } as ExtractedMetadata });
const start = (extract: CaptureServices['extract']) => {
  const create = vi.fn(async () => ({}));
  const hook = renderHook(() => useCapture({ getToken: () => 't', extract, create }));
  return { create, now: () => hook.result.current };
};

beforeEach(() => {
  vi.clearAllMocks();
  URL.revokeObjectURL = vi.fn();
});

describe('saving a picture', () => {
  it('sends the picture, and keeps it as an image at the address the server gave it', async () => {
    const extract = vi.fn(async () => found());
    const { now, create } = start(extract);
    // A link typed before the switch to Image has nothing to do with it
    act(() => now().setUrl('https://example.com'));
    await act(() => now().takePicture(file()));
    await act(async () => { await now().read(); });
    expect(extract).toHaveBeenCalledWith(expect.objectContaining({ base64_image: 'QUJD', image_mime_type: 'image/png' }), 't');
    expect(now().step).toBe('review');
    await act(async () => { await now().save(); });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ link: STORED, type: 'image', title: 'A tweet' }), 't');
    expect(now()).toMatchObject({ step: 'input', kind: 'link', picture: null });
  });

  it('does not go on without an address for the picture, and keeps it to be tried again', async () => {
    const { now } = start(vi.fn(async () => found({ preview_image: null })));
    await act(() => now().takePicture(file()));
    await act(async () => { await now().read(); });
    expect(now()).toMatchObject({ step: 'input', isReading: false, picture: { url: 'blob:shot.png' } });
    expect(notify.error).toHaveBeenCalledWith(expect.objectContaining({ description: 'The picture could not be stored. Please try again.' }));
  });

  it('passes on what the server says is wrong', async () => {
    const { now } = start(vi.fn(async () => { throw new ApiError('Maximum image size is 3MB.', 413); }));
    await act(() => now().takePicture(file()));
    await act(async () => { await now().read(); });
    expect(notify.error).toHaveBeenCalledWith(expect.objectContaining({ description: 'Maximum image size is 3MB.' }));
  });

  it('lets go of a picture still being opened when a link is read instead', async () => {
    vi.mocked(preparePicture).mockImplementationOnce(() => new Promise(() => {}));
    const { now } = start(vi.fn(async () => found()));
    act(() => { void now().takePicture(file()); });
    expect(now().isPreparing).toBe(true);
    await act(async () => { await now().read('https://example.com'); });
    expect(now()).toMatchObject({ kind: 'link', isPreparing: false, step: 'review' });
  });

  it('drops an answer that comes after the panel was closed, for a picture and for a link', async () => {
    for (const kind of ['image', 'link'] as const) {
      let answer = (_: ReturnType<typeof found>) => {};
      const { now } = start(() => new Promise((done) => { answer = done; }));
      if (kind === 'image') await act(() => now().takePicture(file()));
      else act(() => now().setUrl('https://example.com'));
      act(() => { void now().read(); });
      await waitFor(() => expect(now().isReading).toBe(true));
      await act(async () => { await Promise.resolve(); });
      act(() => now().reset());
      await act(async () => { answer(found()); });
      expect(now()).toMatchObject({ step: 'input', metadata: null, isReading: false });
    }
  });
});

describe('a picture', () => {
  it('is drawn smaller only when it is too large, in the same shape', () => {
    expect(within(800, 600)).toEqual({ width: 800, height: 600 });
    const { width, height } = within(4032, 3024);
    expect(width * height).toBeLessThanOrEqual(6_010_000);
    expect(width / height).toBeCloseTo(4 / 3, 2);
  });

  it('is found among other files', () => {
    expect(pictureIn([file('a.pdf', 'application/pdf'), file()])?.name).toBe('shot.png');
    expect(pictureIn([file('a.pdf', 'application/pdf')])).toBeNull();
  });

  it('is told apart from words that bring a picture of themselves', () => {
    const pasted = (words: string) => ({ files: [file()], getData: () => words }) as unknown as DataTransfer;
    expect(pastedPicture(pasted(''))?.name).toBe('shot.png');
    expect(pastedPicture(pasted('shot.png'))?.name).toBe('shot.png');
    expect(pastedPicture(pasted('https://example.com/shot.png'))?.name).toBe('shot.png');
    expect(pastedPicture(pasted('three words here'))).toBeNull();
  });

  it('that was uploaded says so, and has no page to read again', () => {
    const save = { link: STORED, extractedMetadata: { preview_image: STORED } as ExtractedMetadata };
    expect(sourceOf(save)).toBe('Uploaded image');
    expect(sourceOf({ ...save, link: 'https://www.example.com/a' })).toBe('example.com');
    expect(hasPage(save as never)).toBe(false);
  });
});

describe('a pasted text', () => {
  it('is a link when it is one address and nothing else', () => {
    expect(linkIn(' https://example.com/a?b=1 \n')).toBe('https://example.com/a?b=1');
    expect(linkIn('youtu.be/abc')).toBe('https://youtu.be/abc');
    expect(linkIn('www.example.co.uk')).toBe('https://www.example.co.uk');
  });

  it('is not a link otherwise', () => {
    for (const text of ['', 'hello', 'see https://example.com', 'me@example.com', 'v1.2', '192.168', 'mailto:me@example.com', 'https://localhost', 'https://a.com\nhttps://b.com']) expect(linkIn(text)).toBeNull();
  });

  it('is read as a link even when a picture was chosen before it', async () => {
    const extract = vi.fn(async () => found({ source_type: 'article' }));
    const { now, create } = start(extract);
    await act(() => now().takePicture(file()));
    await act(async () => { await now().read('https://example.com/a'); });
    await act(async () => { await now().save(); });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ link: 'https://example.com/a', type: 'article' }), 't');
  });
});
