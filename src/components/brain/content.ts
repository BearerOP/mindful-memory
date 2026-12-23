import { contentTypes, type Content, type ContentType } from '@/lib/api';

/** The kinds a list of saves has at least one of, in the order the filters show them. */
export const kindsIn = (saves: Content[]): ContentType[] => contentTypes.filter((type) => saves.some((save) => save.type === type));

const PICTURE_FILE = /\.(jpg|jpeg|png|gif|webp|svg|avif)(\?.*)?$/i;

/** Whether there is a page behind a save to read again. A picture's own address has nothing more to say. */
export const hasPage = (content: Content) => !!content.link && !PICTURE_FILE.test(content.link);

/** The picture for a save: the image itself, the preview kept with it, or a video's own frame. */
export function thumbnailOf(content: Content): string | null {
  if (content.type === 'image' && content.link && PICTURE_FILE.test(content.link)) return content.link;
  if (content.extractedMetadata?.preview_image) return content.extractedMetadata.preview_image;
  if (content.type === 'youtube' && content.link) {
    const id = content.link.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([^&\n?#]+)/)?.[1];
    if (id) return `https://img.youtube.com/vi/${id}/mqdefault.jpg`;
  }
  return (content as { metadata?: { thumbnail?: string } }).metadata?.thumbnail ?? null;
}

/** "bearerop.in" from a full address. A link saved before links were checked may not parse: show it as it is. */
export function hostOf(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./, '');
  } catch {
    return link;
  }
}

/** Whether a save is a picture the person uploaded. Its link is the picture's own address in the app's storage. */
export const isUpload = ({ link, extractedMetadata }: Pick<Content, 'link' | 'extractedMetadata'>) => !!link && link === extractedMetadata?.preview_image;

/** Where a save is from, in a word or two: its site, or that it was uploaded. The storage's address would say nothing to anyone. */
export const sourceOf = (content: Pick<Content, 'link' | 'extractedMetadata'>): string => (isUpload(content) ? 'Uploaded image' : hostOf(content.link));

/** "Mar 4", with the year when it is not this one. */
export function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) });
}
