export const TOKEN_KEY = 'express_token';

export interface TokenInfo {
  userId: string;
  /** When the sign-in ends, in ms since 1970. Null for older tokens that never expire. */
  expiresAt: number | null;
}

/**
 * Reads a sign-in token. Returns null when it is not one of ours or has expired.
 * This only decides what the page shows: the server checks the signature on every request.
 */
export function readToken(token: string | null | undefined): TokenInfo | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload?.id !== 'string' || !payload.id) return null;
    const expiresAt = typeof payload.exp === 'number' ? payload.exp * 1000 : null;
    if (expiresAt !== null && expiresAt <= Date.now()) return null;
    return { userId: payload.id, expiresAt };
  } catch {
    return null;
  }
}
