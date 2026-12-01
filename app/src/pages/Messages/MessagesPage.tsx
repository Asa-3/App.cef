import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  ConnectionBanner,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/feedback';
import { Alert } from '@/components/ui/Alert';
import { PushPrompt } from '@/components/notifications/PushSettings';
import { Avatar } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/Icon';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/hooks/useAuth';
import { useConversationList } from '@/hooks/useConversationList';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  getColleagueErrorMessage,
  searchColleagues,
  startDirectConversation,
} from '@/services/colleagueService';
import { getDataErrorMessage } from '@/services/searchService';
import type { Colleague, ConversationSummary } from '@/types';
import { formatMessageDate, normalizeText } from '@/utils/format';
import { conversationPath, ROUTES } from '@/app/routes';
import styles from './MessagesPage.module.css';

const PEOPLE_MIN_LENGTH = 2;

function previewText(
  item: ConversationSummary,
  myId: string | undefined,
): string {
  if (!item.lastMessageBody) return 'Nenhuma mensagem ainda';
  if (item.lastSenderId === myId) return `Você: ${item.lastMessageBody}`;
  if (item.conversationType === 'group' && item.lastSenderName) {
    return `${item.lastSenderName.split(' ')[0]}: ${item.lastMessageBody}`;
  }
  return item.lastMessageBody;
}

/** "3", ou "99+" a partir de 100 (o contador nunca ocupa o nome inteiro). */
function unreadLabel(count: number): string {
  return count > 99 ? '99+' : String(count);
}

export function MessagesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    items,
    isLoading,
    error,
    refresh,
    connectionStatus,
  } = useConversationList();
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'conversations' | 'people'>(
    'conversations',
  );
  const [startingUserId, setStartingUserId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const debouncedQuery = useDebouncedValue(query.trim(), 300);
  const people = useAsync(
    () => searchColleagues(debouncedQuery, {}),
    [debouncedQuery],
  );
  const searchingPeople = debouncedQuery.length >= PEOPLE_MIN_LENGTH;

  const filteredConversations = useMemo(() => {
    const term = normalizeText(query);
    if (!term) return items;
    return items.filter((item) =>
      normalizeText(
        `${item.title} ${item.memberNames} ${item.lastMessageBody ?? ''}`,
      ).includes(term),
    );
  }, [items, query]);

  async function openColleague(person: Colleague) {
    setActionError(null);
    setStartingUserId(person.userId);
    try {
      const conversationId = await startDirectConversation(person.userId);
      navigate(conversationPath(conversationId));
    } catch (startError) {
      setActionError(getColleagueErrorMessage(startError));
    } finally {
      setStartingUserId(null);
    }
  }

  return (
    <div className={styles.page}>
      <ConnectionBanner status={connectionStatus} />

      <label className={styles.searchBox}>
        <Icon name="search" size={20} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar conversas ou pessoas"
          aria-label="Buscar conversas ou pessoas"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Limpar busca"
          >
            ×
          </button>
        )}
      </label>

      <div className={styles.tabs} role="tablist" aria-label="Resultados">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'conversations'}
          className={
            activeTab === 'conversations'
              ? `${styles.tab} ${styles.activeTab}`
              : styles.tab
          }
          onClick={() => setActiveTab('conversations')}
        >
          Conversas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'people'}
          className={
            activeTab === 'people'
              ? `${styles.tab} ${styles.activeTab}`
              : styles.tab
          }
          onClick={() => setActiveTab('people')}
        >
          Pessoas
        </button>
      </div>

      {actionError && <Alert variant="error">{actionError}</Alert>}

      {activeTab === 'conversations' ? (
        <>
          {isLoading ? (
            <LoadingState message="Carregando conversas..." />
          ) : error ? (
            <ErrorState
              error={getDataErrorMessage(error)}
              onRetry={refresh}
            />
          ) : filteredConversations.length === 0 ? (
            <EmptyState
              title={query ? 'Nenhuma conversa encontrada' : 'Nenhuma conversa ainda'}
              description={
                query
                  ? 'Tente outro nome ou conteúdo.'
                  : 'Inicie uma conversa com alguém da equipe.'
              }
              action={
                <Link className={styles.emptyLink} to={ROUTES.newChat}>
                  Nova conversa
                </Link>
              }
            />
          ) : (
            <div className={styles.conversationList}>
              {filteredConversations.map((item) => (
                <Link
                  key={item.conversationId}
                  to={conversationPath(item.conversationId)}
                  className={styles.conversationRow}
                >
                  <Avatar
                    name={item.title}
                    size={52}
                    photoPath={item.avatarPath}
                  />
                  <span className={styles.conversationInfo}>
                    <strong className={styles.conversationName}>
                      {item.title}
                    </strong>
                    <small className={styles.conversationPreview}>
                      {previewText(item, user?.id)}
                    </small>
                  </span>
                  <span className={styles.conversationMeta}>
                    <time>{formatMessageDate(item.lastActivityAt)}</time>
                    {item.unreadCount > 0 && (
                      <span className={styles.unread}>
                        {unreadLabel(item.unreadCount)}
                      </span>
                    )}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          {!searchingPeople ? (
            <EmptyState
              title="Encontre alguém da equipe"
              description="Digite pelo menos 2 caracteres para buscar por nome, e-mail ou setor."
              icon={<Icon name="people" size={28} />}
            />
          ) : people.isLoading ? (
            <LoadingState message="Buscando pessoas..." />
          ) : people.error ? (
            <ErrorState
              error={getColleagueErrorMessage(people.error)}
              onRetry={people.reload}
            />
          ) : people.data?.length ? (
            <div className={styles.peopleList}>
              {people.data.map((person) => (
                <div className={styles.personRow} key={person.userId}>
                  <Avatar
                    name={person.fullName}
                    size={48}
                    photoPath={person.avatarPath}
                  />
                  <Link
                    to={`${ROUTES.people}/${encodeURIComponent(person.userId)}`}
                    className={styles.personInfo}
                  >
                    <strong className={styles.personName}>
                      {person.fullName}
                    </strong>
                    <small className={styles.personDetail}>
                      {person.jobTitle || person.department || person.email}
                    </small>
                  </Link>
                  <button
                    type="button"
                    className={styles.startButton}
                    disabled={startingUserId !== null}
                    onClick={() => void openColleague(person)}
                    aria-label={`Conversar com ${person.fullName}`}
                  >
                    {startingUserId === person.userId ? '…' : <Icon name="chat" size={20} />}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Nenhuma pessoa encontrada"
              description="Confira a escrita ou tente buscar por outro setor."
            />
          )}
        </>
      )}

      <PushPrompt />
    </div>
  );
}
