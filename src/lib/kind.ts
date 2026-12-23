import type { ContentType } from './api';

const YOUTUBE = new Set(['youtube.com', 'youtu.be', 'youtube-nocookie.com']);

/** Places people play music, podcasts and audiobooks. Exact hosts, so developer.spotify.com is not a song. */
const AUDIO = new Set([
  'spotify.com', 'open.spotify.com', 'play.spotify.com', 'spotify.link', 'podcasters.spotify.com', 'creators.spotify.com',
  'music.youtube.com', 'music.apple.com', 'podcasts.apple.com', 'itunes.apple.com',
  'soundcloud.com', 'on.soundcloud.com', 'bandcamp.com', 'tidal.com', 'listen.tidal.com', 'deezer.com', 'link.deezer.com',
  'jiosaavn.com', 'saavn.com', 'gaana.com', 'wynk.in', 'audiomack.com', 'mixcloud.com', 'pandora.com', 'open.qobuz.com', 'play.qobuz.com', 'anghami.com', 'play.anghami.com',
  'audible.com', 'audible.in', 'audible.co.uk', 'iheart.com', 'tunein.com', 'overcast.fm', 'pca.st', 'pocketcasts.com', 'play.pocketcasts.com', 'castbox.fm',
]);
/** The ones with a host for every artist or country. */
const AUDIO_FAMILIES = [/\.bandcamp\.com$/, /^music\.amazon\.[a-z.]+$/];

/**
 * The kind a link has whatever anyone calls it, or null when its address does not say.
 * The server's reader names what a page holds, not where it is: it calls a YouTube link "video", and a
 * Spotify one "other" as often as "podcast". The address is the better witness for these.
 */
export function kindOfLink(link: string): ContentType | null {
  let host: string;
  try {
    host = new URL(link).hostname.toLowerCase().replace(/^(www|m)\./, '');
  } catch {
    return null;
  }
  if (YOUTUBE.has(host)) return 'youtube';
  if (AUDIO.has(host) || AUDIO_FAMILIES.some((family) => family.test(host))) return 'audio';
  return null;
}

/** A save as the app shows it. Ones kept before the address was asked have the reader's word stored, so this is done on the way in. */
export const withKind = <T extends { link: string; type: ContentType }>(save: T): T => {
  const type = kindOfLink(save.link);
  return type && type !== save.type ? { ...save, type } : save;
};
