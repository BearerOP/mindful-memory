import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { User, Session } from '@supabase/supabase-js';
import { authApi } from '@/lib/api';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  expressToken: string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithMagicLink: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  getToken: () => string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [expressToken, setExpressToken] = useState<string | null>(() => {
    // Try to restore from localStorage
    return localStorage.getItem('express_token');
  });

  // Sync Supabase user with Express backend
  const syncWithExpressBackend = async (supabaseUser: User) => {
    try {
      const response = await authApi.supabaseAuth(
        supabaseUser.email || '',
        supabaseUser.id
      );
      const token = response.token;
      setExpressToken(token);
      localStorage.setItem('express_token', token);
      console.log('Synced with Express backend successfully');
    } catch (error) {
      console.error('Failed to sync with Express backend:', error);
      // Clear any stale token
      setExpressToken(null);
      localStorage.removeItem('express_token');
    }
  };

  useEffect(() => {
    // Set up auth state listener BEFORE getting session
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);

        // Sync with Express backend on sign in
        if (event === 'SIGNED_IN' && session?.user) {
          console.log('User signed in:', session.user.email);
          // Use setTimeout to avoid potential race conditions
          setTimeout(() => syncWithExpressBackend(session.user), 0);
        }

        // Clear Express token on sign out
        if (event === 'SIGNED_OUT') {
          setExpressToken(null);
          localStorage.removeItem('express_token');
        }
      }
    );

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);

      // If user is already logged in, sync with Express backend
      if (session?.user && !expressToken) {
        syncWithExpressBackend(session.user);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    const result = await lovable.auth.signInWithOAuth('google', {
      redirect_uri: window.location.origin,
    });
    
    if (result.error) {
      throw result.error;
    }
  };

  const signInWithMagicLink = async (email: string) => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) throw error;
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setExpressToken(null);
    localStorage.removeItem('express_token');
  };

  const getToken = () => {
    // Return Express JWT for API calls
    return expressToken;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        expressToken,
        signInWithGoogle,
        signInWithMagicLink,
        signOut,
        getToken,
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
