/** Adds https:// to an address typed without a scheme, such as "example.com/page". */
export function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

/** A web address that can be saved: http or https, with a dotted host name. The server applies the same rule. */
export function isHttpUrl(value: string): boolean {
  try {
    const { protocol, hostname } = new URL(value);
    return (protocol === 'http:' || protocol === 'https:') && hostname.includes('.') && !hostname.endsWith('.');
  } catch {
    return false;
  }
}

/** The address in a text that is one address and nothing else, or null. */
export function linkIn(text: string): string | null {
  const given = text.trim();
  if (!given || /\s/.test(given)) return null;
  // With no https:// in front, it has to read like a site: "v1.2" and "me@example.com" are other things
  if (!/^https?:\/\//i.test(given) && !/^([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?([/?#]|$)/i.test(given)) return null;
  const link = normalizeUrl(given);
  return isHttpUrl(link) ? link : null;
}
