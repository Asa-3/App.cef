import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAsync } from '@/hooks/useAsync';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useNamedPeople } from '@/hooks/useContactNames';
import { getColleagueErrorMessage, searchColleagues, startDirectConversation } from '@/services/colleagueService';
import type { Colleague } from '@/types';
import { conversationPath, ROUTES } from '@/app/routes';
import styles from './NewChatPage.module.css';

/** "Nova conversa" (como no WhatsApp): Novo grupo no topo e, abaixo, os colaboradores. */
export function NewChatPage() {
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const term = useDebouncedValue(text).trim();
  const { data: rawData, error, isLoading, reload } = useAsync(() => searchColleagues(term), [term]);
  const data = useNamedPeople(rawData);
  const [startingWith, setStartingWith] = useState<string | null>(null);
  const [startError, setStartError] = useState<string>();

  async function openChatWith(person: Colleague) {
    setStartingWith(person.userId);
    setStartError(undefined);
    try {
      const conversationId = await startDirectConversation(person.userId);
      navigate(conversationPath(conversationId), { replace: true });
    } catch (err) {
      setStartError(getColleagueErrorMessage(err));
      setStartingWith(null);
    }
  }

  function renderPeople() {
    if (isLoading || text.trim() !== term) return <LoadingState message="Buscando colaboradores..." />;
    if (error) return <ErrorState title="Erro ao carregar" error={getColleagueErrorMessage(error)} onRetry={reload} />;
    if (!data || data.length === 0) {
      return term ? (
        <EmptyState icon="🤷" title="Ninguém encontrado" description={`Nenhum colaborador com “${term}”.`} />
      ) : (
        <EmptyState icon="👥" title="Nenhum colaborador ainda" description="Quando a TI cadastrar outras pessoas, elas aparecem aqui." />
      );
    }
    return (
      <ul className={styles.list}>
        {data.map((person) => (
          <li key={person.userId}>
            <button
              type="button"
              className={styles.row}
              onClick={() => openChatWith(person)}
              disabled={startingWith !== null}
              aria-label={`Conversar com ${person.fullName}`}
            >
              <Avatar name={person.fullName} size={46} photoPath={person.avatarPath} />
              <span className={styles.rowBody}>
                <span className={styles.rowTitle}>{person.fullName}</span>
                <span className={styles.rowSub}>
                  {startingWith === person.userId
                    ? 'Abrindo...'
                    : [person.jobTitle, person.department].filter(Boolean).join(' · ') || person.bio || person.email}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    );
  }

  const total = data?.length;

  return (
    <div className={styles.screen}>
      <ScreenHeader fallbackTo={ROUTES.messages}>
        <div className={styles.headerText}>
          <h1 className={styles.headerTitle}>Nova conversa</h1>
          {total !== undefined && !term && (
            <span className={styles.headerSub}>
              {total} {total === 1 ? 'colaborador' : 'colaboradores'}
            </span>
          )}
        </div>
      </ScreenHeader>

      <main className={styles.body}>
        <form className={styles.searchBox} role="search" onSubmit={(e) => e.preventDefault()}>
          <span aria-hidden="true">🔍</span>
          <input
            type="search"
            className={styles.input}
            placeholder="Buscar pelo nome"
            aria-label="Buscar colaboradores pelo nome"
            enterKeyHint="search"
            autoComplete="off"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {text && (
            <button type="button" className={styles.clear} onClick={() => setText('')} aria-label="Limpar busca">
              ✕
            </button>
          )}
        </form>

        {!term && (
          <Link to={ROUTES.newGroup} className={styles.row}>
            <span className={styles.actionIcon} aria-hidden="true">
              👥
            </span>
            <span className={styles.rowBody}>
              <span className={`${styles.rowTitle} ${styles.actionTitle}`}>Novo grupo</span>
              <span className={styles.rowSub}>Converse com várias pessoas ao mesmo tempo</span>
            </span>
          </Link>
        )}

        <h2 className={styles.sectionTitle}>Colaboradores</h2>
        {startError && (
          <div className={styles.alert}>
            <Alert variant="error">{startError}</Alert>
          </div>
        )}
        {renderPeople()}
      </main>
    </div>
  );
}
