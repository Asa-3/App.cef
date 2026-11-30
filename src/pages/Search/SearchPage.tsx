import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { HighlightedText } from '@/components/search/HighlightedText';
import { Avatar } from '@/components/ui/Avatar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAsync } from '@/hooks/useAsync';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useContactNames } from '@/hooks/useContactNames';
import { getDataErrorMessage, search, SEARCH_MIN_LENGTH } from '@/services/searchService';
import type { MessageSearchResult } from '@/types';
import { formatMessageDate } from '@/utils/format';
import { conversationPath } from '@/app/routes';
import styles from './SearchPage.module.css';

type MessageGroup = { conversationId: string; title: string; items: MessageSearchResult[] };

/** Agrupa as mensagens encontradas por conversa, mantendo a ordem de relevância. */
function groupByConversation(messages: MessageSearchResult[]): MessageGroup[] {
  const groups = new Map<string, MessageGroup>();
  for (const message of messages) {
    const group = groups.get(message.conversationId) ?? {
      conversationId: message.conversationId,
      title: message.conversationTitle,
      items: [],
    };
    group.items.push(message);
    groups.set(message.conversationId, group);
  }
  return [...groups.values()];
}

export function SearchPage() {
  const { nameFor } = useContactNames();
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get('q') ?? '');
  const term = useDebouncedValue(text).trim();

  // Guarda o termo na URL: ao voltar de uma conversa, os resultados continuam lá
  useEffect(() => {
    setParams(term ? { q: term } : {}, { replace: true });
  }, [term, setParams]);

  const { data, error, isLoading, reload } = useAsync(() => search(term), [term]);
  const groups = useMemo(() => groupByConversation(data?.messages ?? []), [data]);

  const isTooShort = term.length < SEARCH_MIN_LENGTH;
  const isTyping = text.trim() !== term;
  const hasResults = Boolean(data && (data.conversations.length > 0 || data.messages.length > 0));

  function renderBody() {
    if (isTooShort) {
      return (
        <EmptyState
          icon="🔎"
          title="Buscar no App.cef"
          description={`Digite pelo menos ${SEARCH_MIN_LENGTH} letras para encontrar conversas, pessoas e mensagens.`}
        />
      );
    }
    if (isLoading || isTyping) return <LoadingState message="Buscando..." />;
    if (error) return <ErrorState title="Erro na busca" error={getDataErrorMessage(error)} onRetry={reload} />;
    if (!hasResults) {
      return (
        <EmptyState
          icon="🤷"
          title="Nenhum resultado"
          description={`Não encontramos nada para “${term}”. Tente outra palavra ou confira a ortografia.`}
        />
      );
    }

    return (
      <div className={styles.results} aria-live="polite">
        {data!.conversations.length > 0 && (
          <section aria-labelledby="busca-conversas">
            <h2 id="busca-conversas" className={styles.sectionTitle}>
              Conversas
            </h2>
            <ul className={styles.list}>
              {data!.conversations.map((conversation) => (
                <li key={conversation.conversationId}>
                  <Link to={conversationPath(conversation.conversationId)} className={styles.item}>
                    <Avatar name={conversation.title} />
                    <div className={styles.itemBody}>
                      <div className={styles.itemTop}>
                        <span className={styles.itemTitle}>{conversation.title}</span>
                        {conversation.lastMessageAt && (
                          <time className={styles.itemTime}>{formatMessageDate(conversation.lastMessageAt)}</time>
                        )}
                      </div>
                      <span className={styles.itemText}>
                        {conversation.conversationType === 'group' ? 'Grupo' : 'Conversa individual'}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {groups.length > 0 && (
          <section aria-labelledby="busca-mensagens">
            <h2 id="busca-mensagens" className={styles.sectionTitle}>
              Mensagens · {data!.messages.length}
            </h2>
            {groups.map((group) => (
              <div key={group.conversationId} className={styles.group}>
                <div className={styles.groupHeader}>
                  <Avatar name={group.title} size={28} />
                  <span>{group.title}</span>
                </div>
                <ul className={styles.list}>
                  {group.items.map((message) => (
                    <li key={message.messageId}>
                      <Link
                        to={conversationPath(message.conversationId, message.messageId)}
                        className={styles.item}
                        aria-label={`Mensagem de ${nameFor(message.senderId, message.senderName)} em ${group.title}`}
                      >
                        <div className={styles.itemBody}>
                          <div className={styles.itemTop}>
                            <span className={styles.sender}>{nameFor(message.senderId, message.senderName)}</span>
                            <time className={styles.itemTime}>{formatMessageDate(message.createdAt)}</time>
                          </div>
                          <p className={styles.snippet}>
                            <HighlightedText text={message.snippet} />
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}
      </div>
    );
  }

  return (
    <div className={styles.screen}>
      <ScreenHeader>
        <form className={styles.searchBox} role="search" onSubmit={(e) => e.preventDefault()}>
          <input
            type="search"
            className={styles.input}
            placeholder="Buscar conversas e mensagens"
            aria-label="Buscar conversas e mensagens"
            enterKeyHint="search"
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {text && (
            <button type="button" className={styles.clear} onClick={() => setText('')} aria-label="Limpar busca">
              ✕
            </button>
          )}
        </form>
      </ScreenHeader>
      <main className={styles.body}>{renderBody()}</main>
    </div>
  );
}
