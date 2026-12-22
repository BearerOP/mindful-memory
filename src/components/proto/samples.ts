import type { Content, ContentType, ExtractedMetadata } from '@/lib/api';
import coffee from './samples/coffee.jpg';
import camera from './samples/camera.jpg';
import santorini from './samples/santorini.jpg';
import concert from './samples/concert.jpg';
import recipe from './samples/recipe.jpg';
import blossom from './samples/blossom.jpg';
import essay from './samples/preview-essay.svg';
import repo from './samples/preview-repo.svg';
import person from './samples/preview-person.svg';

/** Sample saves for the prototype pages. They include the cases a card finds hard. */
const save = (id: number, title: string, link: string, type: ContentType, tags: string[], day: string, picture: string | null): Content => ({
  contentId: `sample-${id}`,
  link,
  type,
  title,
  tags: tags.map((tag, i) => ({ tagId: `t-${id}-${i}`, title: tag })),
  createdAt: `${day}T09:30:00.000Z`,
  extractedMetadata: { title, preview_image: picture, tags } as ExtractedMetadata,
  userId: { username: 'mira' },
});

export const SAMPLE_SAVES: Content[] = [
  // A photograph that suits a tall crop
  save(1, 'Monarch Espresso Blend, 340 g whole bean', 'https://onyxcoffeelab.com/products/monarch', 'product', ['coffee', 'beans'], '2026-12-22', coffee),
  // A wide link preview (1.91:1) with words across its whole width
  save(2, 'Search that understands what you meant to find', 'https://fieldnotes.dev/meaning-search', 'article', ['search', 'engineering'], '2026-12-21', essay),
  // A dark wide preview, and a short title
  save(3, 'motion-handbook', 'https://github.com/kestrel-labs/motion-handbook', 'link', ['animation', 'css'], '2026-12-19', repo),
  // A dark photograph, and a long title
  save(4, 'A year with one film camera and a single 35 mm lens, and what it taught me about seeing', 'https://35mmc.com/one-camera-one-year', 'article', ['photography', 'film'], '2026-12-16', camera),
  // No picture
  save(5, 'What makes an interface feel fast, in nine posts', 'https://x.com/mira_makes/status/186924410', 'social', ['design', 'performance'], '2026-12-14', null),
  save(6, 'Santorini in winter', 'https://slowroads.travel/santorini-winter', 'article', ['travel', 'greece'], '2026-12-09', santorini),
  save(7, 'Late Set (Live at the Roundhouse)', 'https://open.spotify.com/album/5roundhouse', 'audio', ['music', 'live'], '2026-11-30', concert),
  // A white wide preview with its words in the middle
  save(8, 'Mira Okafor, design engineer', 'https://mira.studio', 'portfolio', ['portfolio', 'people'], '2026-11-24', person),
];

/** What the capture panel "reads" from a pasted link. */
export const SAMPLE_READ = { title: 'Slow-roasted onion dal with crisp shallots', picture: recipe, site: 'saltandsmoke.kitchen', tags: ['recipe', 'dinner', 'vegetarian'], summary: 'A weeknight dal built on onions roasted until sweet, finished with crisp shallots and lime.' };
export const SAMPLE_EXTRA = blossom;
