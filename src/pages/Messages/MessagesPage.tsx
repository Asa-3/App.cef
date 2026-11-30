import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ConnectionBanner, EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { Alert } from '@/components/ui/Alert';
import { PushPrompt } from '@/components/notifications/PushSettings';
import { Avatar } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/Icon';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/hooks/useAuth';
import { useConversationList } from '@/hooks/useConversationList';
import { useContactNames, useNamedPeople } from '@/hooks/useContactNames';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { getColleagueErrorMessage, searchColleagues, startDirectConversation } from '@/services/colleagueService';
import { getDataErrorMessage } from '@/services/searchService';
import type { Colleague, ConversationSummary } from '@/types';
import { formatMessageDate, normalizeText } from '@/utils/format';
import { conversationPath, ROUTES } from '@/app/routes';
import styles from './MessagesPage.module.css';

const PEOPLE_MIN_LENGTH = 2;

function previewText(
  item: ConversationSummary,
  myId: string | undefined,
  nameFor: (userId: string | null, officialName: string) => string,
): string {
  if (!item.lastMessageBody) return 'Nenhuma mensagem ainda';
  if (item.lastSenderId === myId) return `Você: ${item.lastMessageBody}`;
  if (item.conversationType === 'group' && item.lastSenderName) {
    return `${nameFor(item.lastSenderId, item.lastSenderName).split(' ')[0]}: ${item.lastMessageBody}`;
  }
  return item.lastMessageBody;
}

/** "3", ou "99+" a partir de 100 (o servidor para de contar em 100). */
function formatUnread(count: number): string {
  return count > 99 ? '99+' : String(count);
}

/** Lista de conversas (estilo WhatsApp) com pesquisa de pessoas e conversas. */
export function MessagesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { items, isLoading, error, reload, connectionStatus } = useConversationList();
  const { nameFor } = useContactNames();

  // Pesquisa: filtra as conversas na hora e busca colegas no servidor
  const [text, setText] = useState('');
  const term = useDebouncedValue(text, 250).trim();
  const isSearching = text.trim().length > 0;

  const filteredConversations = useMemo(() => {
    const query = normalizeText(text);
    if (!query) return items;
    // Pelo nome da conversa ou de qualquer participante (ex.: alguém de um grupo)
    return items.filter(
      (item) => normalizeText(item.title).includes(query) || normalizeText(item.memberNames).includes(query),
    );
  }, [items, text]);

  const peopleSearch = useAsync<Colleague[]>(
    () => (term.length >= PEOPLE_MIN_LENGTH ? searchColleagues(term) : Promise.resolve([])),
    [term],
  );
  const people = { ...peopleSearch, data: useNamedPeople(peopleSearch.data) };

  // Pessoas que já aparecem como conversa individual não se repetem em "Outras pessoas"
  const otherPeople = useMemo(() => {
    const directTitles = new Set(
      filteredConversations.filter((c) => c.conversationType === 'direct').map((c) => normalizeText(c.title)),
    );
    return (people.data ?? []).filter((person) => !directTitles.has(normalizeText(person.fullName)));
  }, [people.data, filteredConversations]);

  const [startingWith, setStartingWith] = useState<string | null>(null);
  const [startError, setStartError] = useState<string>();

  async function openChatWith(person: Colleague) {
    setStartingWith(person.userId);
    setStartError(undefined);
    try {
      const conversationId = await startDirectConversation(person.userId);
      navigate(conversationPath(conversationId));
    } catch (err) {
      setStartError(getColleagueErrorMessage(err));
      setStartingWith(null);
    }
  }

  if (isLoading) return <LoadingState message="Carregando conversas..." />;
  if (error) return <ErrorState title="Erro ao carregar" error={getDataErrorMessage(error)} onRetry={reload} />;

  function renderConversations(list: ConversationSummary[]) {
    return (
      <ul className={styles.list}>
        {list.map((item) => {
          const hasUnread = item.unreadCount > 0;
          return (
            <li key={item.conversationId}>
              <Link
                to={conversationPath(item.conversationId)}
                className={hasUnread ? `${styles.item} ${styles.unread}` : styles.item}
              >
                <Avatar
                  name={item.title}
                  size={52}
                  photoPath={item.avatarPath}
                  photoBucket={item.conversationType === 'group' ? 'group-avatars' : 'avatars'}
                />
                <div className={styles.body}>
                  <div className={styles.top}>
                    <span className={styles.title}>{item.title}</span>
                    <time className={styles.time} dateTime={item.lastActivityAt}>
                      {formatMessageDate(item.lastActivityAt)}
                    </time>
                  </div>
                  <div className={styles.bottom}>
                    <p className={styles.preview}>{previewText(item, user?.id, nameFor)}</p>
                    {hasUnread && (
                      <span className={styles.badge}>
                        <span aria-hidden="true">{formatUnread(item.unreadCount)}</span>
                        <span className={styles.srOnly}>
                          {item.unreadCount === 1 ? '1 mensagem não lida' : `${formatUnread(item.unreadCount)} mensagens não lidas`}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  function renderSearchResults() {
    const isLoadingPeople = people.isLoading || text.trim() !== term;
    const nothingFound =
      filteredConversations.length === 0 && !isLoadingPeople && otherPeople.length === 0 && !people.error;

    return (
      <div className={styles.results} aria-live="polite">
        {filteredConversations.length > 0 && (
          <section aria-labelledby="pesquisa-conversas">
            <h2 id="pesquisa-conversas" className={styles.sectionTitle}>
              Conversas
            </h2>
            {renderConversations(filteredConversations)}
          </section>
        )}

        {term.length >= PEOPLE_MIN_LENGTH && (
          <section aria-labelledby="pesquisa-pessoas">
            <h2 id="pesquisa-pessoas" className={styles.sectionTitle}>
              Outras pessoas
            </h2>
            {startError && (
              <div className={styles.inlineAlert}>
                <Alert variant="error">{startError}</Alert>
              </div>
            )}
            {isLoadingPeople ? (
              <p className={styles.hint}>Buscando pessoas...</p>
            ) : people.error ? (
              <p className={styles.hint}>{getColleagueErrorMessage(people.error)}</p>
            ) : otherPeople.length === 0 ? (
              <p className={styles.hint}>Nenhuma outra pessoa com esse nome.</p>
            ) : (
              <ul className={styles.list}>
                {otherPeople.map((person) => (
                  <li key={person.userId}>
                    <button
                      type="button"
                      className={styles.item}
                      onClick={() => openChatWith(person)}
                      disabled={startingWith !== null}
                      aria-label={`Conversar com ${person.fullName}`}
                    >
                      <Avatar name={person.fullName} size={52} photoPath={person.avatarPath} />
                      <div className={styles.body}>
                        <div className={styles.top}>
                          <span className={styles.title}>{person.fullName}</span>
                          {startingWith === person.userId && <span className={styles.time}>Abrindo...</span>}
                        </div>
                        <p className={styles.preview}>
                          {[person.jobTitle, person.department].filter(Boolean).join(' · ') || 'Toque para conversar'}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {filteredConversations.length === 0 && text.trim().length < PEOPLE_MIN_LENGTH && (
          <p className={styles.hint}>Nenhuma conversa com “{text.trim()}”. Digite mais letras para buscar pessoas.</p>
        )}

        {nothingFound && term.length >= PEOPLE_MIN_LENGTH && (
          <EmptyState icon="🤷" title="Ninguém encontrado" description={`Nenhuma conversa ou pessoa com “${text.trim()}”.`} />
        )}

        {term.length >= PEOPLE_MIN_LENGTH && (
          <Link to={`${ROUTES.search}?q=${encodeURIComponent(term)}`} className={styles.searchMessages}>
            🔎 Buscar “{term}” dentro das mensagens
          </Link>
        )}
      </div>
    );
  }

  return (
    <section className={styles.page}>
      {/* Botão flutuante "Nova conversa", como no WhatsApp */}
      {!isSearching && (
        <Link to={ROUTES.newChat} className={styles.fab} aria-label="Nova conversa ou novo grupo">
          <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </Link>
      )}

      <PushPrompt />

      <div className={styles.banner}>
        <ConnectionBanner status={connectionStatus} />
      </div>

      <form className={styles.searchBox} role="search" onSubmit={(e) => e.preventDefault()}>
        <Icon name="search" size={20} />
        <input
          type="search"
          className={styles.searchInput}
          placeholder="Pesquisar pessoas e conversas"
          aria-label="Pesquisar pessoas e conversas"
          enterKeyHint="search"
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {text && (
          <button type="button" className={styles.searchClear} onClick={() => setText('')} aria-label="Limpar pesquisa">
            ✕
          </button>
        )}
      </form>

      {/* Destaque: criar grupo direto da aba de conversas */}
      {!isSearching && (
        <Link to={ROUTES.newGroup} className={styles.groupCta}>
          <span className={styles.groupCtaIcon} aria-hidden="true">
            <Icon name="group" />
          </span>
          <span className={styles.groupCtaText}>
            <strong>Criar grupo</strong>
            <span>Converse com várias pessoas ao mesmo tempo</span>
          </span>
          <span className={styles.groupCtaArrow} aria-hidden="true">
            <Icon name="chevronRight" size={20} />
          </span>
        </Link>
      )}

      {isSearching ? (
        renderSearchResults()
      ) : items.length === 0 ? (
        <EmptyState
          icon="💬"
          title="Nenhuma conversa ainda"
          description="Toque no + para conversar com um colega ou criar um grupo."
          action={
            <Link to={ROUTES.newChat} className={styles.emptyAction}>
              💬 Nova conversa ou grupo
            </Link>
          }
        />
      ) : (
        renderConversations(items)
      )}
    </section>
  );
}
