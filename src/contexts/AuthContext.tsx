import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { notify } from '@/lib/notify';
import { API_BASE_URL, AUTH_EXPIRED_EVENT } from '@/lib/api';
import { readToken, TOKEN_KEY } from '@/lib/token';

interface AuthUser {
  id: string;
  email?: string;
  username?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  expressToken: string | null;
  signInWithGoogle: () => void;
  signInWithMagicLink: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  getToken: () => string | null;
  /** Stores a sign-in token. Returns false, and stores nothing, when it is not a valid one. */
  setToken: (token: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** The stored token, or null (and the storage cleared) when it is missing, malformed or expired. */
function readStoredToken(): string | null {
  const stored = localStorage.getItem(TOKEN_KEY);
  if (stored && !readToken(stored)) {
    localStorage.removeItem(TOKEN_KEY);
    return null;
  }
  return stored;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [expressToken, setExpressTokenState] = useState<string | null>(readStoredToken);

  const tokenInfo = useMemo(() => readToken(expressToken), [expressToken]);
  const user = useMemo<AuthUser | null>(() => (tokenInfo ? { id: tokenInfo.userId } : null), [tokenInfo]);

  const setToken = useCallback((token: string) => {
    if (!readToken(token)) return false;
    localStorage.setItem(TOKEN_KEY, token);
    setExpressTokenState(token);
    return true;
  }, []);

  const signOut = useCallback(async () => {
    localStorage.removeItem(TOKEN_KEY);
    setExpressTokenState(null);
    // The next person on this browser must not see this one's saved links
    queryClient.clear();
  }, [queryClient]);

  // Sign out when the token runs out, or when the server stops accepting it
  useEffect(() => {
    const endSession = () => {
      if (!localStorage.getItem(TOKEN_KEY)) return;
      signOut();
      notify.error({ title: 'Session expired', description: 'Please sign in again.' });
    };

    window.addEventListener(AUTH_EXPIRED_EVENT, endSession);
    const timer = tokenInfo?.expiresAt
      ? window.setTimeout(endSession, Math.max(0, tokenInfo.expiresAt - Date.now()))
      : undefined;

    return () => {
      window.removeEventListener(AUTH_EXPIRED_EVENT, endSession);
      window.clearTimeout(timer);
    };
  }, [tokenInfo, signOut]);

  // Signing in or out in one tab applies to the others
  useEffect(() => {
    const syncTabs = (event: StorageEvent) => {
      if (event.key !== TOKEN_KEY && event.key !== null) return;
      const next = readStoredToken();
      if (!next) queryClient.clear();
      setExpressTokenState(next);
    };

    window.addEventListener('storage', syncTabs);
    return () => window.removeEventListener('storage', syncTabs);
  }, [queryClient]);

  const signInWithGoogle = useCallback(() => {
    window.location.href = `${API_BASE_URL}/api/auth/google`;
  }, []);

  const signInWithMagicLink = useCallback(async (_email: string) => {
  }, []);

  const getToken = useCallback(() => expressToken, [expressToken]);

  const value = useMemo<AuthContextType>(() => ({
    user,
    // The token is read from storage before the first render, so there is nothing to wait for
    loading: false,
    expressToken,
    signInWithGoogle,
    signInWithMagicLink,
    signOut,
    getToken,
    setToken,
  }), [user, expressToken, signInWithGoogle, signInWithMagicLink, signOut, getToken, setToken]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
