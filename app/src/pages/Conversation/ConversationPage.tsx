import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { colleaguePath, groupInfoPath } from '@/app/routes';
import { useAsync } from '@/hooks/useAsync';
import { getGroupInfo } from '@/services/groupService';
import { ConnectionBanner, EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { AudioMessage, FileBadge, FileMessage, ImageMessage } from '@/components/chat/MessageMedia';
import { useAuth } from '@/hooks/useAuth';
import { useConversationMessages } from '@/hooks/useConversationMessages';
import { useContactNames } from '@/hooks/useContactNames';
import { formatDuration, isVoiceRecordingSupported, useVoiceRecorder, type RecordedAudio } from '@/hooks/useVoiceRecorder';
import { MESSAGE_MAX_LENGTH, canSendFiles, getSendErrorMessage } from '@/services/conversationService';
import { getDataErrorMessage } from '@/services/searchService';
import { formatTime } from '@/utils/format';
import { CHAT_JPG_ACCEPT, CHAT_PDF_ACCEPT, fileKindOf, formatFileSize, prepareChatFile, type PreparedFile } from '@/utils/file';
import styles from './ConversationPage.module.css';

const NEAR_BOTTOM_PX = 160;

/** Conversa com mensagens em tempo real. Com ?mensagem=ID, abre e destaca aquela mensagem. */
export function ConversationPage() {
  const { conversationId = '' } = useParams();
  const [params] = useSearchParams();
  const targetId = params.get('mensagem') ?? undefined;
  const { user, profile } = useAuth();
  const { nameFor } = useContactNames();
  const { conversation, messages, targetFound, isLoading, error, reload, send, sendMedia, removeMessage, connectionStatus } =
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
  const [deleteError, setDeleteError] = useState<string>();
  const [deleteNotice, setDeleteNotice] = useState<string>();
  const [deletingMessageId, setDeletingMessageId] = useState<string>();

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
      setSendError(getSendErrorMessage(err));
    } finally {
      setIsSending(false);
    }
  }

  async function handleDeleteMessage(messageId: string) {
    const message = messages.find((item) => item.id === messageId);
    if (!message || !user) return;
    const canDelete = message.senderId === user.id || profile?.role === 'admin_ti';
    if (!canDelete || !window.confirm('Excluir esta mensagem para todos os participantes? Esta ação não pode ser desfeita.')) {
      return;
    }

    setDeleteError(undefined);
    setDeleteNotice(undefined);
    setDeletingMessageId(messageId);
    try {
      const result = await removeMessage(messageId);
      setDeleteNotice(result.storageCleanupPending
        ? 'Mensagem excluída para todos. A remoção física do anexo ficou pendente; será necessário acompanhamento técnico.'
        : 'Mensagem excluída para todos.');
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Não foi possível excluir a mensagem. Tente novamente.');
    } finally {
      setDeletingMessageId(undefined);
    }
  }

  function showMediaError(err: unknown) {
    setSendError(getSendErrorMessage(err));
  }

  // ---------- Arquivo (JPG ou PDF): escolher, confirmar e enviar ----------
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const jpgInputRef = useRef<HTMLInputElement>(null);
  const confirmSendRef = useRef<HTMLButtonElement>(null);
  const [pendingFile, setPendingFile] = useState<PreparedFile | null>(null);
  const [isAttachMenuOpen, setIsAttachMenuOpen] = useState(false);

  // Clipe: abre a escolha entre "Documento PDF" e "Foto JPG"
  function handleOpenAttachMenu() {
    setSendError(undefined);
    if (!canSendFiles()) {
      setSendError('O envio de arquivos ainda não foi ativado no servidor. Avise a equipe de TI.');
      return;
    }
    setIsAttachMenuOpen(true);
  }

  function handleChooseAttachment(kind: 'pdf' | 'jpg') {
    setIsAttachMenuOpen(false);
    // Abre o seletor na mesma ação do toque (o celular bloqueia se for depois)
    (kind === 'pdf' ? pdfInputRef : jpgInputRef).current?.click();
  }

  function handlePickFile(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = ''; // permite escolher o mesmo arquivo de novo
    if (!file) return;
    setSendError(undefined);
    try {
      setPendingFile(prepareChatFile(file));
    } catch (err) {
      showMediaError(err);
    }
  }

  function discardPendingFile() {
    if (isSending) return;
    setPendingFile(null);
    setSendError(undefined);
  }

  async function handleSendFile() {
    if (!pendingFile || !user || isSending) return;
    setIsSending(true);
    setSendError(undefined);
    try {
      await sendMedia(user.id, { kind: 'file', blob: pendingFile.blob, mime: pendingFile.mime, name: pendingFile.name });
      setPendingFile(null);
    } catch (err) {
      showMediaError(err);
    } finally {
      setIsSending(false);
    }
  }

  // Confirmação ou menu do clipe aberto: Esc fecha e a conversa atrás não rola
  const isSendingRef = useRef(false);
  isSendingRef.current = isSending;
  const isFileSheetOpen = pendingFile !== null || isAttachMenuOpen;
  useEffect(() => {
    if (!isFileSheetOpen) return;
    confirmSendRef.current?.focus();
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !isSendingRef.current) {
        setIsAttachMenuOpen(false);
        setPendingFile(null);
        setSendError(undefined);
      }
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [isFileSheetOpen]);

  // ---------- Áudio: tocar no microfone grava; enviar ou descartar ----------
  async function sendAudio(audio: RecordedAudio | null) {
    if (!audio || !user) return;
    setIsSending(true);
    setSendError(undefined);
    try {
      await sendMedia(user.id, { kind: 'audio', blob: audio.blob, mime: audio.mime, durationMs: audio.durationMs });
    } catch (err) {
      showMediaError(err);
    } finally {
      setIsSending(false);
    }
  }
  const recorder = useVoiceRecorder((audio) => void sendAudio(audio)); // chegou no limite de 5 min: envia
  const isRecording = recorder.state !== 'idle';
  const canRecord = isVoiceRecordingSupported();

  async function handleStartRecording() {
    setSendError(undefined);
    try {
      await recorder.start();
    } catch (err) {
      showMediaError(err);
    }
  }

  async function handleStopAndSend() {
    const audio = await recorder.stop();
    if (!audio) {
      setSendError('Áudio muito curto. Toque no microfone, fale e depois toque em enviar.');
      return;
    }
    await sendAudio(audio);
  }

  // No computador, Enter envia e Shift+Enter quebra a linha. No celular, o botão envia.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (event.key === 'Enter' && !event.shiftKey && !isTouch) {
      event.preventDefault();
      void handleSend();
    }
  }

  // Conversa individual: o colega (o título usa o nome que eu dei a ele, se dei)
  const otherUserId =
    conversation?.type === 'direct' ? conversation.memberIds?.find((id) => id !== user?.id) : undefined;
  const title = otherUserId ? nameFor(otherUserId, conversation?.title ?? 'Conversa') : (conversation?.title ?? 'Conversa');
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
                  {!isMine && conversation.type === 'group' && <span className={styles.sender}>{nameFor(message.senderId, message.senderName)}</span>}
                  {message.kind === 'image' && message.attachment ? (
                    <ImageMessage attachment={message.attachment} />
                  ) : message.kind === 'audio' && message.attachment ? (
                    <AudioMessage attachment={message.attachment} isMine={isMine} />
                  ) : message.kind === 'file' && message.attachment ? (
                    <FileMessage attachment={message.attachment} isMine={isMine} />
                  ) : (
                    <p className={styles.text}>{message.body}</p>
                  )}
                  <span className={styles.meta}>
                    {(isMine || profile?.role === 'admin_ti') && (
                      <button
                        type="button"
                        className={styles.deleteButton}
                        onClick={() => void handleDeleteMessage(message.id)}
                        disabled={deletingMessageId === message.id}
                        aria-label={deletingMessageId === message.id ? 'Excluindo mensagem' : 'Excluir mensagem para todos'}
                      >
                        {deletingMessageId === message.id ? 'Excluindo…' : 'Excluir'}
                      </button>
                    )}
                    <time className={styles.time} dateTime={message.createdAt}>
                      {formatTime(message.createdAt)}
                    </time>
                  </span>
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
          ) : otherUserId ? (
            // Individual: tocar no nome abre o perfil do colega (dar nome ao contato)
            <Link to={colleaguePath(otherUserId)} className={styles.headerLink} aria-label={`Perfil de ${title}`}>
              <Avatar name={title} size={38} />
              <span className={styles.headerText}>
                <span className={styles.title}>{title}</span>
                <span className={styles.subtitle}>Toque para ver o perfil</span>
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
        {(deleteError || deleteNotice) && (
          <div className={styles.notice} role="status" aria-live="polite">
            {deleteError ? <Alert variant="error">{deleteError}</Alert> : <p>{deleteNotice}</p>}
          </div>
        )}
        <div ref={endRef} />
      </main>

      {canSend && (
        <footer className={styles.composer}>
          {sendError && (
            <div className={styles.sendError}>
              <Alert variant="error">{sendError}</Alert>
            </div>
          )}
          {isRecording ? (
            // Gravando áudio: descartar | tempo | enviar
            <div className={styles.composerForm}>
              <button type="button" className={styles.iconButton} onClick={recorder.cancel} aria-label="Descartar áudio">
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <path
                    d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13M10.5 11v5.5M13.5 11v5.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <div className={styles.recording} role="status" aria-live="polite">
                <span className={styles.recordingDot} aria-hidden="true" />
                <span className={styles.recordingTime}>{formatDuration(recorder.elapsedMs)}</span>
                <span className={styles.recordingLabel}>{recorder.state === 'starting' ? 'Abrindo microfone...' : 'Gravando'}</span>
              </div>
              <button
                type="button"
                className={styles.sendButton}
                onClick={handleStopAndSend}
                disabled={recorder.state !== 'recording'}
                aria-label="Enviar áudio"
              >
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <path d="M3 20.5l18-8.5L3 3.5l2.5 8.5L3 20.5zm2.5-8.5H13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          ) : (
          <form className={styles.composerForm} onSubmit={handleSend}>
            {/* Anexar: abre a escolha entre Documento PDF e Foto JPG */}
            <button
              type="button"
              className={styles.iconButton}
              onClick={handleOpenAttachMenu}
              disabled={isSending}
              aria-label="Anexar documento PDF ou foto JPG"
              aria-haspopup="dialog"
            >
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                <path
                  d="M20 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1l8.2-8.2a3.3 3.3 0 0 1 4.7 4.7l-8.2 8.2a1.7 1.7 0 0 1-2.4-2.4l7.6-7.6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <input
              ref={pdfInputRef}
              type="file"
              accept={CHAT_PDF_ACCEPT}
              className={styles.fileInput}
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => handlePickFile(e.currentTarget)}
            />
            <input
              ref={jpgInputRef}
              type="file"
              accept={CHAT_JPG_ACCEPT}
              className={styles.fileInput}
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => handlePickFile(e.currentTarget)}
            />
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
            {/* Campo vazio: microfone (como no WhatsApp). Com texto: enviar. */}
            {!draft.trim() && canRecord && !isSending ? (
              <button type="button" className={styles.sendButton} onClick={handleStartRecording} aria-label="Gravar áudio">
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
                  <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            ) : (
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
            )}
          </form>
          )}
        </footer>
      )}

      {/* Menu do clipe: Documento PDF ou Foto JPG (opções grandes, fáceis de tocar) */}
      {isAttachMenuOpen && (
        <div className={styles.sheetBackdrop} onClick={() => setIsAttachMenuOpen(false)}>
          <div
            className={styles.sheet}
            role="dialog"
            aria-modal="true"
            aria-labelledby="attach-sheet-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="attach-sheet-title" className={styles.sheetTitle}>
              Enviar
            </h2>
            <button type="button" className={styles.attachOption} onClick={() => handleChooseAttachment('pdf')}>
              <FileBadge kind="pdf" />
              <span className={styles.sheetFileText}>
                <span className={styles.sheetFileName}>Documento PDF</span>
                <span className={styles.sheetFileDetails}>Escolher um PDF do celular (até 15 MB)</span>
              </span>
            </button>
            <button type="button" className={styles.attachOption} onClick={() => handleChooseAttachment('jpg')}>
              <FileBadge kind="jpg" />
              <span className={styles.sheetFileText}>
                <span className={styles.sheetFileName}>Foto JPG</span>
                <span className={styles.sheetFileDetails}>Escolher da galeria ou tirar foto (até 15 MB)</span>
              </span>
            </button>
            <div className={styles.sheetActions}>
              <button type="button" className={styles.sheetCancel} onClick={() => setIsAttachMenuOpen(false)}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmação antes de enviar o arquivo (mensagens não podem ser apagadas depois) */}
      {pendingFile && (
        <div className={styles.sheetBackdrop} onClick={discardPendingFile}>
          <div
            className={styles.sheet}
            role="dialog"
            aria-modal="true"
            aria-labelledby="file-sheet-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="file-sheet-title" className={styles.sheetTitle}>
              Enviar arquivo?
            </h2>
            <div className={styles.sheetFile}>
              <FileBadge kind={fileKindOf(pendingFile.mime, pendingFile.name)} />
              <span className={styles.sheetFileText}>
                <span className={styles.sheetFileName}>{pendingFile.name}</span>
                <span className={styles.sheetFileDetails}>
                  {fileKindOf(pendingFile.mime, pendingFile.name).toUpperCase()} · {formatFileSize(pendingFile.size)}
                </span>
              </span>
            </div>
            <p className={styles.sheetHint}>Depois de enviado, o arquivo não pode ser apagado.</p>
            {sendError && <Alert variant="error">{sendError}</Alert>}
            <div className={styles.sheetActions}>
              <button type="button" className={styles.sheetCancel} onClick={discardPendingFile} disabled={isSending}>
                Cancelar
              </button>
              <button ref={confirmSendRef} type="button" className={styles.sheetSend} onClick={handleSendFile} disabled={isSending}>
                {isSending && <span className={styles.spinner} aria-hidden="true" />}
                {isSending ? 'Enviando...' : 'Enviar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
