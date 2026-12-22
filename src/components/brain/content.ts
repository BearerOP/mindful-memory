import type { Content } from '@/lib/api';

/** The picture for a save: a video's own frame, the image itself, or the preview its page offers. */
export function thumbnailOf(content: Content): string | null {
  if (content.type === 'youtube' && content.link) {
    const id = content.link.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([^&\n?#]+)/)?.[1];
    if (id) return `https://img.youtube.com/vi/${id}/mqdefault.jpg`;
  }
  if (content.type === 'image' && content.link && /\.(jpg|jpeg|png|gif|webp|svg|avif)(\?.*)?$/i.test(content.link)) return content.link;
  if (content.extractedMetadata?.preview_image) return content.extractedMetadata.preview_image;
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

/** "Mar 4", with the year when it is not this one. */
export function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) });
}
