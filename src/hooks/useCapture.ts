import { useState } from 'react';
import { notify } from '@/lib/notify';
import { playSound } from '@/components/ui/sound';
import type { Content, ContentType, ExtractedMetadata, ExtractPayload } from '@/lib/api';
import { kindOfLink } from '@/lib/kind';
import { isHttpUrl, normalizeUrl } from '@/lib/urls';

/**
 * What the capture panel does, apart from how it is drawn: read the link, review, save; or open a
 * save that is already kept, and change it. The steps, the checks, the messages and the calls are
 * the ones the dialog it replaced had. The calls are passed in: the app gives
 * `extractApi.extract`, `contentApi.create`, `contentApi.update` and its sign-in token; a prototype
 * page gives stand-ins.
 */
export const MAX_TAG_LENGTH = 30;
export const MAX_TAGS = 50;
export const MAX_INPUT_TAGS = 10;
export const MAX_TITLE_LENGTH = 300;
export const SOURCE_TYPES = ['article', 'blog', 'video', 'image', 'social_post', 'tweet', 'reel', 'pdf', 'note', 'product', 'research_paper', 'news', 'podcast', 'portfolio', 'other'];
export const SENTIMENTS = ['positive', 'negative', 'neutral', 'mixed'];
export const INTENTS = ['educational', 'opinion', 'tutorial', 'news', 'research', 'entertainment', 'promotional', 'other'];

export interface CaptureServices {
  getToken: () => string | null;
  extract: (payload: ExtractPayload, token: string) => Promise<{ success: boolean; metadata: ExtractedMetadata }>;
  create: (content: Omit<Content, 'userId'>, token: string) => Promise<unknown>;
  /** Saves the changes to a save that is already kept. */
  update?: (content: Content, token: string) => Promise<unknown>;
  /** The second reader, tried when the first fails. In the app this is the `analyze-url` function. */
  fallback?: (link: string) => Promise<{ title?: string; type?: string; suggestedTags?: string[] } | null>;
}

export type CaptureStep = 'input' | 'review' | 'saving';

const EDITABLE = {
  title: true, summary: true, main_topic: true, key_points: true, tags: true, categories: true, topics: true, author: true,
  published_date: true, sentiment: true, intent: true, entities: true, content_snippet: true, source_type: true,
  platform: false, language: false, keywords: false, embedding_text: false,
};
const BLANK = {
  platform: 'unknown', author: null, published_date: null, language: 'English', summary: '', main_topic: '', key_points: [],
  content_snippet: '', categories: [], topics: [], entities: [], keywords: [], intent: 'other', sentiment: 'neutral',
  source_specific: {}, _editable: EDITABLE,
};
/** The reader can leave fields out. Each one the form or the save reads gets its empty value, so both can trust the shape. */
export const whole = (read: Partial<ExtractedMetadata>, link: string): ExtractedMetadata => ({
  ...BLANK,
  embedding_text: '',
  ...read,
  title: read.title || link,
  source_type: read.source_type || 'link',
  tags: read.tags ?? [],
  key_points: read.key_points ?? [],
  summary: read.summary ?? '',
  main_topic: read.main_topic ?? '',
  sentiment: read.sentiment || 'neutral',
  intent: read.intent || 'other',
});
const cleanTag = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9-]/g, '-').slice(0, MAX_TAG_LENGTH);

export function useCapture(services: CaptureServices, { onSaved }: { onSaved?: (content: Omit<Content, 'userId'>) => void } = {}) {
  const [step, setStep] = useState<CaptureStep>('input');
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [inputTags, setInputTags] = useState<string[]>([]);
  const [isReading, setIsReading] = useState(false);
  const [metadata, setMetadata] = useState<ExtractedMetadata | null>(null);
  // The save being changed, when the panel was opened from a card's Edit button
  const [editing, setEditing] = useState<Content | null>(null);
  // Whether what is on the review step was read by the AI just now. False after a read that failed, and when editing
  const [aiRead, setAiRead] = useState(false);

  const reset = () => {
    setStep('input');
    setUrl('');
    setNotes('');
    setInputTags([]);
    setIsReading(false);
    setMetadata(null);
    setEditing(null);
    setAiRead(false);
  };

  /** Opens a kept save at the review step, with its own fields filled in. */
  const begin = (content: Content) => {
    const kept: Partial<ExtractedMetadata> = content.extractedMetadata ?? {};
    setEditing(content);
    setAiRead(false);
    setIsReading(false);
    setNotes('');
    setInputTags([]);
    setUrl(content.link);
    setMetadata({
      platform: 'unknown', author: null, published_date: null, language: 'English', content_snippet: '', keywords: [],
      ...kept,
      title: kept.title || content.title || 'Untitled',
      source_type: kept.source_type || content.type || 'link',
      tags: kept.tags || (content.tags || []).map((tag) => tag.title),
      key_points: kept.key_points || [],
      summary: kept.summary || '',
      main_topic: kept.main_topic || '',
      _editable: kept._editable || EDITABLE,
      source_specific: kept.source_specific || {},
      embedding_text: kept.embedding_text || '',
      sentiment: kept.sentiment || 'neutral',
      intent: kept.intent || 'other',
      categories: kept.categories || [],
      topics: kept.topics || [],
      entities: kept.entities || [],
      preview_image: kept.preview_image || (content as { preview_image?: string }).preview_image || null,
    });
    setStep('review');
  };

  /** Returns whether the tag was taken, so the field that offered it knows to empty itself. */
  const addInputTag = (value: string) => {
    const clean = cleanTag(value);
    if (!clean || inputTags.includes(clean) || inputTags.length >= MAX_INPUT_TAGS) return false;
    setInputTags((now) => [...now, clean]);
    return true;
  };
  const removeInputTag = (tag: string) => setInputTags((now) => now.filter((t) => t !== tag));

  /** `given` is for a link that has just been pasted, before the field's own state has caught up. */
  const read = async (given?: string) => {
    const typed = given ?? url;
    if (!typed.trim() || isReading) return;
    // "example.com" is accepted and saved as https://example.com
    const link = normalizeUrl(typed);
    if (!isHttpUrl(link)) {
      notify.error({ title: 'Not a valid link', description: 'Enter a full address, such as https://example.com.' });
      return;
    }
    setUrl(link);
    const token = services.getToken();
    if (!token) {
      notify.error({ title: 'Not authenticated', description: 'Please sign in.' });
      return;
    }

    setIsReading(true);
    // Heard here, not on the button: a link is also sent with Enter, and by pasting it
    playSound('swoosh');
    try {
      const result = await services.extract({ url: link, user_tags: inputTags, user_notes: notes.trim() || undefined }, token);
      if (result.success && result.metadata) {
        setMetadata(whole(result.metadata, link));
        setAiRead(true);
        setStep('review');
        playSound('notification');
        return;
      }
      throw new Error('Invalid response from extraction');
    } catch (primaryError) {
      console.warn('[capture] In-house extraction failed, trying the fallback...', primaryError);
      try {
        const analysis = await services.fallback?.(link);
        if (!analysis) throw new Error('Fallback extraction also failed');
        setMetadata({ ...BLANK, title: analysis.title || link, source_type: analysis.type || 'link', tags: [...inputTags, ...(analysis.suggestedTags || [])], embedding_text: analysis.title || link });
        setStep('review');
        notify.warning({ title: 'Basic extraction used', description: 'Could not run full AI extraction. You can still edit the fields manually.' });
      } catch (fallbackError) {
        console.error('[capture] All extraction attempts failed', fallbackError);
        setMetadata({ ...BLANK, title: titleFromUrl(link), source_type: typeFromUrl(link), platform: domainOf(link), tags: [...inputTags], embedding_text: titleFromUrl(link) });
        setStep('review');
        notify.error({ title: 'Extraction unavailable', description: 'AI assistant is offline. Please fill in the details manually.' });
      }
    } finally {
      setIsReading(false);
    }
  };

  const updateMeta = <K extends keyof ExtractedMetadata>(key: K, value: ExtractedMetadata[K]) => setMetadata((now) => (now ? { ...now, [key]: value } : now));
  const addTag = (value: string) => {
    const clean = cleanTag(value);
    if (!metadata || !clean || metadata.tags.includes(clean) || metadata.tags.length >= MAX_TAGS) return false;
    updateMeta('tags', [...metadata.tags, clean]);
    return true;
  };
  const removeTag = (tag: string) => metadata && updateMeta('tags', metadata.tags.filter((t) => t !== tag));

  /** Resolves true when the save went through. */
  const save = async () => {
    const finalUrl = normalizeUrl(url) || metadata?.preview_image;
    if (!finalUrl || !metadata?.title?.trim()) {
      notify.error({ title: 'Missing fields', description: 'Please provide a URL or upload an image, and ensure the title is filled.' });
      return false;
    }
    if (!isHttpUrl(finalUrl)) {
      notify.error({ title: 'Not a valid link', description: 'Enter a full address, such as https://example.com.' });
      return false;
    }
    const title = metadata.title.trim();
    if (title.length > MAX_TITLE_LENGTH) {
      notify.error({ title: 'Title too long', description: `Keep the title under ${MAX_TITLE_LENGTH} characters.` });
      return false;
    }
    // Tags the AI suggested can be longer or more numerous than the server accepts
    const tags = Array.from(new Set(metadata.tags.map((tag) => tag.trim().slice(0, MAX_TAG_LENGTH)).filter(Boolean))).slice(0, MAX_TAGS);
    const token = services.getToken();
    if (!token) {
      notify.error({ title: 'Not authenticated', description: 'Please sign in.' });
      return false;
    }

    setStep('saving');
    try {
      const payload = {
        link: finalUrl,
        type: kindOfLink(finalUrl) ?? mapSourceType(metadata.source_type),
        title,
        tags: tags.map((t, i) => ({ tagId: `tag-${Date.now()}-${i}`, title: t })),
        contentId: editing ? editing.contentId : crypto.randomUUID(),
        // The server asks for a date, and a search result of an old save can come without one. An update never changes it
        createdAt: editing?.createdAt || new Date().toISOString(),
        extractedMetadata: { ...metadata, title, tags },
      };
      if (editing) {
        if (!services.update) throw new Error('This page cannot save changes.');
        await services.update(payload, token);
        notify.success({ title: 'Updated!', description: 'Changes have been saved.' });
      } else {
        await services.create(payload, token);
        notify.success({ title: 'Saved to Brain! 🧠', description: 'Your resource has been captured and indexed.' });
      }
      onSaved?.(payload);
      reset();
      return true;
    } catch (error) {
      setStep('review');
      notify.error({ title: editing ? 'Update failed' : 'Failed to save', description: error instanceof Error ? error.message : 'Could not save the resource.' });
      return false;
    }
  };

  return {
    step, url, notes, inputTags, isReading, metadata, editing, aiRead,
    setUrl, setNotes, addInputTag, removeInputTag, read, updateMeta, addTag, removeTag, save, reset, begin,
    back: () => setStep('input'),
    /** The tags on show: the ones typed before reading, then the ones on the review. */
    tags: step === 'input' ? inputTags : metadata?.tags ?? [],
  };
}
export type Capture = ReturnType<typeof useCapture>;

function typeFromUrl(url: string): ContentType {
  const known = kindOfLink(url);
  if (known) return known;
  const u = url.toLowerCase();
  if (u.includes('vimeo.com') || u.includes('tiktok.com')) return 'video';
  if (u.includes('twitter.com') || u.includes('x.com') || u.includes('instagram.com') || u.includes('linkedin.com')) return 'social';
  if (u.includes('amazon.') || u.includes('etsy.com') || u.includes('ebay.')) return 'product';
  if (/\.(jpg|jpeg|png|gif|webp|svg)($|\?)/i.test(url)) return 'image';
  if (u.includes('medium.com') || u.includes('substack.com') || u.includes('dev.to')) return 'article';
  return 'link';
}
function titleFromUrl(url: string): string {
  try {
    const { pathname, hostname } = new URL(url);
    const segs = pathname.split('/').filter(Boolean);
    if (segs.length > 0) return segs[segs.length - 1].replace(/[-_]/g, ' ').replace(/\.\w+$/, '').replace(/\b\w/g, (l) => l.toUpperCase());
    return hostname.replace('www.', '');
  } catch {
    return 'Untitled Resource';
  }
}
function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace('www.', '').split('.')[0];
  } catch {
    return 'unknown';
  }
}
export function mapSourceType(sourceType: string): ContentType {
  const map: Record<string, ContentType> = {
    video: 'video', youtube: 'youtube', reel: 'video', podcast: 'audio', audio: 'audio', article: 'article', blog: 'article', news: 'article',
    research_paper: 'article', image: 'image', social_post: 'social', tweet: 'social', product: 'product', pdf: 'article', note: 'link', other: 'link',
    portfolio: 'portfolio', link: 'link',
  };
  return map[sourceType] ?? 'link';
}
