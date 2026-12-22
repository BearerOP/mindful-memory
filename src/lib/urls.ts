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
