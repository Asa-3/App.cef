import { Link } from 'react-router';
import { ConnectionBanner, EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { Avatar } from '@/components/ui/Avatar';
import { useAuth } from '@/hooks/useAuth';
import { useConversationList } from '@/hooks/useConversationList';
import { getDataErrorMessage } from '@/services/searchService';
import type { ConversationSummary } from '@/types';
import { formatMessageDate } from '@/utils/format';
import { conversationPath, ROUTES } from '@/app/routes';
import styles from './MessagesPage.module.css';

function previewText(item: ConversationSummary, myId: string | undefined): string {
  if (!item.lastMessageBody) return 'Nenhuma mensagem ainda';
  if (item.lastSenderId === myId) return `Você: ${item.lastMessageBody}`;
  if (item.conversationType === 'group' && item.lastSenderName) {
    return `${item.lastSenderName.split(' ')[0]}: ${item.lastMessageBody}`;
  }
  return item.lastMessageBody;
}

/** Lista de conversas (estilo WhatsApp) que se atualiza em tempo real. */
export function MessagesPage() {
  const { user } = useAuth();
  const { items, isLoading, error, reload, connectionStatus } = useConversationList();

  if (isLoading) return <LoadingState message="Carregando conversas..." />;
  if (error) return <ErrorState title="Erro ao carregar" error={getDataErrorMessage(error)} onRetry={reload} />;

  return (
    <section className={styles.page}>
      {/* Botão flutuante "Nova conversa", como no WhatsApp */}
      <Link to={ROUTES.people} className={styles.fab} aria-label="Nova conversa: escolher colaborador">
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </Link>
      <div className={styles.banner}>
        <ConnectionBanner status={connectionStatus} />
      </div>
      {items.length === 0 ? (
        <EmptyState
          icon="💬"
          title="Nenhuma conversa ainda"
          description="Encontre um colega na aba Pessoas e toque em “Enviar mensagem”."
          action={
            <Link to={ROUTES.people} className={styles.emptyAction}>
              👥 Encontrar colaboradores
            </Link>
          }
        />
      ) : (
        <ul className={styles.list}>
          {items.map((item) => (
            <li key={item.conversationId}>
              <Link to={conversationPath(item.conversationId)} className={styles.item}>
                <Avatar name={item.title} size={50} />
                <div className={styles.body}>
                  <div className={styles.top}>
                    <span className={styles.title}>{item.title}</span>
                    <time className={styles.time} dateTime={item.lastActivityAt}>
                      {formatMessageDate(item.lastActivityAt)}
                    </time>
                  </div>
                  <p className={styles.preview}>{previewText(item, user?.id)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
