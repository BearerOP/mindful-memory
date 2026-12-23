import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { playSound } from '@/components/ui/sound';
import { contentApi, extractApi, type Content, type ExtractedMetadata } from '@/lib/api';
import { notify } from '@/lib/notify';
import { MAX_TAG_LENGTH, MAX_TAGS, MAX_TITLE_LENGTH, whole } from './useCapture';

/** Tags the reader is told about. The server takes this many. */
const MAX_READ_TAGS = 20;

const titlesOf = (save: Content) => (save.tags ?? []).map((tag) => tag.title.trim().slice(0, MAX_TAG_LENGTH)).filter(Boolean);
const pictureOf = (save: Content) => save.extractedMetadata?.preview_image || null;

/**
 * A save with what its page says now. What comes from the page is new: the picture, the title, the
 * summary and the rest of what was read. How it was filed is the person's own and stays: the tags,
 * the type, the date and the place in the list. A save with no tags takes the reader's.
 */
export function refreshed(save: Content, read: Partial<ExtractedMetadata>): Content {
  const title = (read.title?.trim() || save.title).slice(0, MAX_TITLE_LENGTH);
  const kept = titlesOf(save);
  const tags = kept.length
    ? kept
    : Array.from(new Set((read.tags ?? []).map((tag) => tag.trim().slice(0, MAX_TAG_LENGTH)).filter(Boolean))).slice(0, MAX_TAGS);
  return {
    ...sent(save),
    title,
    tags: kept.length ? save.tags : tags.map((tag, i) => ({ tagId: `tag-${Date.now()}-${i}`, title: tag })),
    extractedMetadata: { ...whole(read, save.link), title, tags, source_type: save.extractedMetadata?.source_type || read.source_type || save.type },
  };
}

/** The fields of a save the server takes back. */
const sent = ({ contentId, link, type, title, tags, createdAt, extractedMetadata }: Content): Content => ({
  contentId, link, type, title, tags: tags ?? [], createdAt: createdAt || new Date().toISOString(), extractedMetadata,
});

/** Reads a kept link again and puts what its page says now on the save. One press; the message that follows can undo it. */
export function useRefetch() {
  const { getToken } = useAuth();
  const queryClient = useQueryClient();
  const running = useRef(new Set<string>());
  const [refetching, setRefetching] = useState<ReadonlySet<string>>(new Set());

  const keep = async (save: Content, token: string) => {
    await contentApi.update(save, token);
    await queryClient.invalidateQueries({ queryKey: ['content'] });
  };

  const undo = async (save: Content) => {
    const token = getToken();
    if (!token) return;
    try {
      await keep(sent(save), token);
      notify.success({ title: 'Put back', description: 'The save is as it was before.' });
    } catch (error) {
      notify.error({ title: 'Could not undo', description: error instanceof Error ? error.message : 'Please try again.' });
    }
  };

  const refetch = async (save: Content) => {
    const token = getToken();
    if (!token || running.current.has(save.contentId)) return;
    running.current.add(save.contentId);
    setRefetching(new Set(running.current));
    playSound('swoosh');
    try {
      const { success, metadata } = await extractApi.extract({ url: save.link, user_tags: titlesOf(save).slice(0, MAX_READ_TAGS) }, token);
      if (!success || !metadata) throw new Error('The link could not be read.');
      // When a page cannot be reached the reader still answers, with a guess made from the address.
      // A picture that was there and is not now is the sign of it: a good save is not swapped for a guess
      if (pictureOf(save) && !metadata.preview_image) throw new Error('The page could not be reached.');
      await keep(refreshed(save, metadata), token);
      notify.success({
        title: 'Up to date',
        description: 'The picture, title and details are the latest from the page.',
        duration: 8000,
        button: { title: 'Undo', onClick: () => undo(save) },
      });
    } catch (error) {
      notify.error({ title: 'Could not refetch', description: `${error instanceof Error ? error.message : 'Please try again.'} Your save has not changed.` });
    } finally {
      running.current.delete(save.contentId);
      setRefetching(new Set(running.current));
    }
  };

  return { refetching, refetch };
}
