import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { User, Session } from '@supabase/supabase-js';
import { authApi, API_BASE_URL } from '@/lib/api';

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
  setToken: (token: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [expressToken, setExpressTokenState] = useState<string | null>(() => {
    return localStorage.getItem('express_token');
  });

  const setToken = (token: string) => {
    localStorage.setItem('express_token', token);
    setExpressTokenState(token);
    setUser({ id: 'dummy-id' }); // in a real app, parse JWT or fetch /me
  };

  useEffect(() => {
    if (expressToken) {
      setUser({ id: 'dummy-id' }); // Mocking user id decode
    } else {
      setUser(null);
    }
    setLoading(false);
  }, [expressToken]);

  const signInWithGoogle = () => {
    window.location.href = `${API_BASE_URL}/api/auth/google`;
  };

  const signInWithMagicLink = async (email: string) => {
  };

  const signOut = async () => {
    setExpressTokenState(null);
    setUser(null);
    localStorage.removeItem('express_token');
  };

  const getToken = () => {
    return expressToken;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        expressToken,
        signInWithGoogle,
        signInWithMagicLink,
        signOut,
        getToken,
        setToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
