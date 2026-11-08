import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { groupInfoPath } from '@/app/routes';
import { useAsync } from '@/hooks/useAsync';
import { getGroupInfo } from '@/services/groupService';
import { ConnectionBanner, EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAuth } from '@/hooks/useAuth';
import { useConversationMessages } from '@/hooks/useConversationMessages';
import { MESSAGE_MAX_LENGTH } from '@/services/conversationService';
import { getDataErrorMessage } from '@/services/searchService';
import { formatTime } from '@/utils/format';
import styles from './ConversationPage.module.css';

const NEAR_BOTTOM_PX = 160;

/** Conversa com mensagens em tempo real. Com ?mensagem=ID, abre e destaca aquela mensagem. */
export function ConversationPage() {
  const { conversationId = '' } = useParams();
  const [params] = useSearchParams();
  const targetId = params.get('mensagem') ?? undefined;
  const { user } = useAuth();
  const { conversation, messages, targetFound, isLoading, error, reload, send, connectionStatus } =
    useConversationMessages(conversationId, targetId);

  // Foto do grupo no topo (se falhar, ficam as iniciais)
  const isGroup = conversation?.type === 'group';
  const groupInfo = useAsync(
    () => (isGroup ? getGroupInfo(conversationId).catch(() => null) : Promise.resolve(null)),
    [conversationId, isGroup],
  );

  const targetRef = useRef<HTMLLIElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const hasScrolledInitially = useRef(false);
  const wasNearBottom = useRef(true);

  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string>();

  // Antes de cada atualização, guarda se o usuário estava no fim da conversa
  useLayoutEffect(() => {
    const onScroll = () => {
      const distance = document.documentElement.scrollHeight - window.scrollY - window.innerHeight;
      wasNearBottom.current = distance < NEAR_BOTTOM_PX;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Rolagem: na abertura vai até a mensagem procurada (ou até o fim);
  // depois, só acompanha mensagens novas se o usuário já estava no fim
  useEffect(() => {
    if (isLoading || messages.length === 0) return;
    if (!hasScrolledInitially.current) {
      hasScrolledInitially.current = true;
      const element = targetId && targetFound ? targetRef.current : endRef.current;
      element?.scrollIntoView({ block: targetId && targetFound ? 'center' : 'end' });
      return;
    }
    const last = messages[messages.length - 1];
    if (wasNearBottom.current || last.senderId === user?.id) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, isLoading, targetId, targetFound, user?.id]);

  useEffect(() => {
    hasScrolledInitially.current = false;
  }, [conversationId, targetId]);

  async function handleSend(event?: FormEvent) {
    event?.preventDefault();
    if (!draft.trim() || isSending) return;
    setIsSending(true);
    setSendError(undefined);
    try {
      await send(draft);
      setDraft('');
    } catch (err) {
      setSendError(err instanceof Error && !('code' in err) ? err.message : getDataErrorMessage(err));
    } finally {
      setIsSending(false);
    }
  }

  // No computador, Enter envia e Shift+Enter quebra a linha. No celular, o botão envia.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (event.key === 'Enter' && !event.shiftKey && !isTouch) {
      event.preventDefault();
      void handleSend();
    }
  }

  const title = conversation?.title ?? 'Conversa';
  const canSend = !isLoading && !error && conversation !== null;

  function renderBody() {
    if (isLoading) return <LoadingState message="Abrindo conversa..." />;
    if (error) return <ErrorState title="Não foi possível abrir" error={getDataErrorMessage(error)} onRetry={reload} />;
    if (!conversation) {
      return (
        <EmptyState icon="🔒" title="Conversa indisponível" description="Esta conversa não existe ou você não participa dela." />
      );
    }
    if (messages.length === 0) {
      return <EmptyState icon="👋" title="Nenhuma mensagem ainda" description="Mande a primeira mensagem!" />;
    }

    return (
      <>
        {targetId && !targetFound && (
          <div className={styles.notice}>
            <Alert variant="error">A mensagem procurada não está mais disponível. Mostrando as mais recentes.</Alert>
          </div>
        )}
        <ol className={styles.messages}>
          {messages.map((message) => {
            const isMine = message.senderId === user?.id;
            const isTarget = message.id === targetId;
            return (
              <li
                key={message.id}
                ref={isTarget ? targetRef : undefined}
                className={[styles.row, isMine ? styles.mine : styles.theirs].join(' ')}
              >
                <div className={[styles.bubble, isTarget && styles.target].filter(Boolean).join(' ')}>
                  {!isMine && conversation.type === 'group' && <span className={styles.sender}>{message.senderName}</span>}
                  <p className={styles.text}>{message.body}</p>
                  <time className={styles.time} dateTime={message.createdAt}>
                    {formatTime(message.createdAt)}
                  </time>
                </div>
              </li>
            );
          })}
        </ol>
      </>
    );
  }

  return (
    <div className={styles.screen}>
      <div className={styles.top}>
        <ScreenHeader>
          {conversation?.type === 'group' ? (
            // Em grupo, tocar no nome abre os dados e participantes
            <Link to={groupInfoPath(conversation.id)} className={styles.headerLink} aria-label={`Dados do grupo ${title}`}>
              <Avatar name={title} size={38} photoPath={groupInfo.data?.avatarPath} photoBucket="group-avatars" />
              <span className={styles.headerText}>
                <span className={styles.title}>{title}</span>
                <span className={styles.subtitle}>Toque para foto, nome e participantes</span>
              </span>
            </Link>
          ) : (
            <>
              <Avatar name={title} size={38} />
              <h1 className={styles.title}>{isLoading ? 'Carregando...' : title}</h1>
            </>
          )}
          {conversation?.type === 'group' && (
            // Atalho visível para editar o grupo (foto, nome, descrição e participantes)
            <Link to={groupInfoPath(conversation.id)} className={styles.headerButton} aria-label="Editar grupo: foto, nome e participantes">
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                <circle cx="12" cy="5" r="2" fill="currentColor" />
                <circle cx="12" cy="12" r="2" fill="currentColor" />
                <circle cx="12" cy="19" r="2" fill="currentColor" />
              </svg>
            </Link>
          )}
        </ScreenHeader>
        {canSend && <ConnectionBanner status={connectionStatus} />}
      </div>

      <main className={styles.body}>
        {renderBody()}
        <div ref={endRef} />
      </main>

      {canSend && (
        <footer className={styles.composer}>
          {sendError && (
            <div className={styles.sendError}>
              <Alert variant="error">{sendError}</Alert>
            </div>
          )}
          <form className={styles.composerForm} onSubmit={handleSend}>
            <textarea
              className={styles.input}
              placeholder="Mensagem"
              aria-label="Escrever mensagem"
              rows={1}
              maxLength={MESSAGE_MAX_LENGTH}
              enterKeyHint="send"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
              }}
              onKeyDown={handleKeyDown}
            />
            <button
              type="submit"
              className={styles.sendButton}
              disabled={!draft.trim() || isSending}
              aria-label="Enviar mensagem"
            >
              {isSending ? (
                <span className={styles.spinner} aria-hidden="true" />
              ) : (
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <path d="M3 20.5l18-8.5L3 3.5l2.5 8.5L3 20.5zm2.5-8.5H13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                </svg>
              )}
            </button>
          </form>
        </footer>
      )}
    </div>
  );
}
