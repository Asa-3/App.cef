import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { listMyContactNames, saveContactName } from '@/services/contactNameService';

export type ContactNamesValue = {
  /** Nome para mostrar: o que eu dei ao contato ou, se não dei, o nome oficial. */
  nameFor: (userId: string | null | undefined, officialName: string) => string;
  /** Nome que eu dei ao contato (undefined se não dei). */
  nicknameOf: (userId: string | null | undefined) => string | undefined;
  /** Salva (ou apaga, com texto vazio) o nome do contato. */
  setContactName: (userId: string, name: string) => Promise<void>;
  /** Muda sempre que algum nome muda (para recarregar listas que vêm do servidor). */
  version: number;
};

export const ContactNamesContext = createContext<ContactNamesValue | undefined>(undefined);

/** Carrega uma vez os nomes que dei aos meus contatos e deixa todas as telas usarem. */
export function ContactNamesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [names, setNames] = useState<Map<string, string>>(() => new Map());
  const [version, setVersion] = useState(0);

  useEffect(() => {
    setNames(new Map());
    if (!userId) return;
    let active = true;
    listMyContactNames()
      .then((map) => active && setNames(map))
      .catch(() => undefined); // sem conexão: mostra os nomes oficiais
    return () => {
      active = false;
    };
  }, [userId]);

  const nicknameOf = useCallback((id: string | null | undefined) => (id ? names.get(id) : undefined), [names]);
  const nameFor = useCallback(
    (id: string | null | undefined, officialName: string) => (id && names.get(id)) || officialName,
    [names],
  );

  const setContactName = useCallback(async (id: string, name: string) => {
    const saved = await saveContactName(id, name);
    setNames((current) => {
      const next = new Map(current);
      if (saved) next.set(id, saved);
      else next.delete(id);
      return next;
    });
    setVersion((n) => n + 1);
  }, []);

  const value = useMemo(() => ({ nameFor, nicknameOf, setContactName, version }), [nameFor, nicknameOf, setContactName, version]);
  return <ContactNamesContext.Provider value={value}>{children}</ContactNamesContext.Provider>;
}
