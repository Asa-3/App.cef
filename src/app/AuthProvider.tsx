import { createContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '@/config/env';
import { getCurrentSession, onAuthChange } from '@/services/authService';

export type AuthContextValue = {
  session: Session | null;
  user: User | null;
  /** true enquanto a sessão salva ainda está sendo restaurada */
  isInitializing: boolean;
};

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/** Restaura a sessão salva e acompanha login, logout e renovação do token. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isInitializing, setIsInitializing] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    getCurrentSession()
      .then(setSession)
      .catch(() => setSession(null))
      .finally(() => setIsInitializing(false));

    return onAuthChange((_event, newSession) => setSession(newSession));
  }, []);

  const value = useMemo(
    () => ({ session, user: session?.user ?? null, isInitializing }),
    [session, isInitializing],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
