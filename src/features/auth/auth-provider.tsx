import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { isDemoMode, supabase } from '@/lib/supabase';

type AuthState = {
  session: Session | null;
  /** True until we know whether a saved session exists. */
  isLoading: boolean;
  /** No Supabase keys: the app shows sample data and skips sign-in. */
  isDemoMode: boolean;
};

const AuthContext = createContext<AuthState | null>(null);

/**
 * Keeps the current session in React state. Supabase notifies every change
 * (sign in, sign out, token refresh) through onAuthStateChange.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(!isDemoMode);

  useEffect(() => {
    if (!supabase) return;

    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setIsLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ session, isLoading, isDemoMode }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}
