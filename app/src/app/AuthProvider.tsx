import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '@/config/env';
import { getCurrentSession, onAuthChange } from '@/services/authService';
import { getMyProfile } from '@/services/profileService';
import { closeAllSubscriptions } from '@/services/realtimeService';
import type { Profile } from '@/types';

export type AuthContextValue = {
  session: Session | null;
  user: User | null;
  /** Dados do colaborador (nome, setor, nascimento...). Null enquanto carrega ou se não existir. */
  profile: Profile | null;
  /** Recarrega o perfil (ex.: depois de editar). */
  refreshProfile: () => Promise<void>;
  /** true enquanto o perfil do usuário logado ainda não foi carregado pela primeira vez */
  isProfileLoading: boolean;
  /** true enquanto a sessão salva ainda está sendo restaurada */
  isInitializing: boolean;
};

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/** Restaura a sessão salva, acompanha login/logout e carrega o perfil do colaborador. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadedProfileFor, setLoadedProfileFor] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(isSupabaseConfigured);
  const userId = session?.user.id;

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    getCurrentSession()
      .then(setSession)
      .catch(() => setSession(null))
      .finally(() => setIsInitializing(false));

    return onAuthChange((event, newSession) => {
      // Sessão encerrada (logout, expiração ou outro aparelho): fecha as assinaturas em tempo real
      if (event === 'SIGNED_OUT') void closeAllSubscriptions();
      setSession(newSession);
    });
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!userId) {
      setProfile(null);
      return;
    }
    try {
      setProfile(await getMyProfile(userId));
    } catch {
      // Sem perfil o app continua funcionando (mostra o e-mail como nome)
    } finally {
      setLoadedProfileFor(userId);
    }
  }, [userId]);

  const isProfileLoading = Boolean(userId) && loadedProfileFor !== userId;

  // Carrega o perfil quando a pessoa entra (ou troca de conta)
  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const value = useMemo(
    () => ({ session, user: session?.user ?? null, profile, refreshProfile, isProfileLoading, isInitializing }),
    [session, profile, refreshProfile, isProfileLoading, isInitializing],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
