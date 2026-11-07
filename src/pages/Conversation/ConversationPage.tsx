import { useEffect, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/hooks/useAuth';
import { getConversation, getMessagesAround } from '@/services/conversationService';
import { getDataErrorMessage } from '@/services/searchService';
import { formatTime } from '@/utils/format';
import styles from './ConversationPage.module.css';

/** Conversa (somente leitura por enquanto). Com ?mensagem=ID, abre e destaca aquela mensagem. */
export function ConversationPage() {
  const { conversationId = '' } = useParams();
  const [params] = useSearchParams();
  const targetId = params.get('mensagem') ?? undefined;
  const { user } = useAuth();
  const targetRef = useRef<HTMLLIElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const { data, error, isLoading, reload } = useAsync(
    () => Promise.all([getConversation(conversationId), getMessagesAround(conversationId, targetId)]),
    [conversationId, targetId],
  );
  const [conversation, messagesWindow] = data ?? [];

  // Rola até a mensagem encontrada (ou até a última, se não houver alvo)
  useEffect(() => {
    if (!messagesWindow) return;
    const element = messagesWindow.targetFound && targetId ? targetRef.current : endRef.current;
    element?.scrollIntoView({ block: targetId ? 'center' : 'end' });
  }, [messagesWindow, targetId]);

  const title = conversation?.title ?? 'Conversa';

  function renderBody() {
    if (isLoading) return <LoadingState message="Abrindo conversa..." />;
    if (error) return <ErrorState title="Não foi possível abrir" error={getDataErrorMessage(error)} onRetry={reload} />;
    if (!conversation || !messagesWindow) {
      return (
        <EmptyState
          icon="🔒"
          title="Conversa indisponível"
          description="Esta conversa não existe ou você não participa dela."
        />
      );
    }
    if (messagesWindow.messages.length === 0) {
      return <EmptyState icon="💬" title="Nenhuma mensagem ainda" description="Seja o primeiro a escrever." />;
    }

    return (
      <>
        {targetId && !messagesWindow.targetFound && (
          <div className={styles.notice}>
            <Alert variant="error">A mensagem procurada não está mais disponível. Mostrando as mais recentes.</Alert>
          </div>
        )}
        <ol className={styles.messages}>
          {messagesWindow.messages.map((message) => {
            const isMine = message.senderId === user?.id;
            const isTarget = message.id === targetId;
            return (
              <li
                key={message.id}
                ref={isTarget ? targetRef : undefined}
                className={[styles.row, isMine ? styles.mine : styles.theirs].join(' ')}
              >
                <div className={[styles.bubble, isTarget && styles.target].filter(Boolean).join(' ')}>
                  {!isMine && conversation.type === 'group' && (
                    <span className={styles.sender}>{message.senderName}</span>
                  )}
                  <p className={styles.text}>{message.body}</p>
                  <time className={styles.time} dateTime={message.createdAt}>
                    {formatTime(message.createdAt)}
                  </time>
                </div>
              </li>
            );
          })}
        </ol>
        <div ref={endRef} />
      </>
    );
  }

  return (
    <div className={styles.screen}>
      <ScreenHeader>
        <Avatar name={title} size={38} />
        <h1 className={styles.title}>{isLoading ? 'Carregando...' : title}</h1>
      </ScreenHeader>
      <main className={styles.body}>{renderBody()}</main>
      <footer className={styles.composer}>
        <span>✏️ O envio de mensagens chega na próxima entrega.</span>
      </footer>
    </div>
  );
}
