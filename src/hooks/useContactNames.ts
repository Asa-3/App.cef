import { useContext, useMemo } from 'react';
import { ContactNamesContext, type ContactNamesValue } from '@/app/ContactNamesProvider';

export function useContactNames(): ContactNamesValue {
  const context = useContext(ContactNamesContext);
  if (!context) throw new Error('useContactNames precisa estar dentro de <ContactNamesProvider>.');
  return context;
}

/** Troca o nome oficial pelo nome que eu dei ao contato numa lista de pessoas. */
export function useNamedPeople<T extends { userId: string; fullName: string }>(people: T[] | undefined): T[] | undefined {
  const { nameFor } = useContactNames();
  return useMemo(
    () => people?.map((person) => {
      const name = nameFor(person.userId, person.fullName);
      return name === person.fullName ? person : { ...person, fullName: name };
    }),
    [people, nameFor],
  );
}
