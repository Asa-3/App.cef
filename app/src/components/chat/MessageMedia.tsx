import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAvatarUrl } from '@/hooks/useAvatarUrl';
import { getAvatarUrl } from '@/services/profileService';
import { formatDuration } from '@/hooks/useVoiceRecorder';
import type { MessageAttachment } from '@/types';
import { fileKindOf, formatFileSize } from '@/utils/file';
import styles from './MessageMedia.module.css';

/** Foto dentro do balão. Tocar abre em tela cheia. */
export function ImageMessage({ attachment }: { attachment: MessageAttachment }) {
  const url = useAvatarUrl(attachment.path, 'chat-media');
  const [isOpen, setIsOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  // Reserva o espaço certo antes da foto carregar (a conversa não "pula")
  const ratio = attachment.width && attachment.height ? `${attachment.width} / ${attachment.height}` : '4 / 3';

  return (
    <>
      <button
        type="button"
        className={styles.imageButton}
        style={{ aspectRatio: ratio }}
        onClick={() => url && setIsOpen(true)}
        aria-label="Abrir foto em tela cheia"
        disabled={!url || failed}
      >
        {failed ? (
          <span className={styles.imageError}>Não foi possível carregar a foto</span>
        ) : url ? (
          <img className={styles.image} src={url} alt="Foto enviada na conversa" loading="lazy" onError={() => setFailed(true)} />
        ) : (
          <span className={styles.imageLoading} aria-hidden="true" />
        )}
      </button>
      {isOpen && url && <ImageViewer url={url} onClose={() => setIsOpen(false)} />}
    </>
  );
}

/** Foto em tela cheia, com fundo escuro. Fecha no X, tocando fora ou com o botão voltar do teclado (Esc). */
function ImageViewer({ url, onClose }: { url: string; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; // a conversa atrás não rola
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div className={styles.viewer} role="dialog" aria-modal="true" aria-label="Foto" onClick={onClose}>
      <button ref={closeRef} type="button" className={styles.viewerClose} onClick={onClose} aria-label="Fechar foto">
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </button>
      <img className={styles.viewerImage} src={url} alt="Foto enviada na conversa" onClick={(e) => e.stopPropagation()} />
    </div>,
    document.body,
  );
}

/** Player de áudio compacto: play/pausa, barra de progresso e tempo. */
export function AudioMessage({ attachment, isMine }: { attachment: MessageAttachment; isMine: boolean }) {
  const url = useAvatarUrl(attachment.path, 'chat-media');
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentMs, setCurrentMs] = useState(0);
  const [durationMs, setDurationMs] = useState(attachment.durationMs ?? 0);
  const [failed, setFailed] = useState(false);

  // Só um áudio tocando por vez na tela
  useEffect(() => {
    const onOtherPlay = (event: Event) => {
      if (event.target !== audioRef.current) audioRef.current?.pause();
    };
    document.addEventListener('play', onOtherPlay, true);
    return () => document.removeEventListener('play', onOtherPlay, true);
  }, []);

  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => setFailed(true));
    else audio.pause();
  }

  function seek(value: number) {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = value / 1000;
    setCurrentMs(value);
  }

  const total = durationMs || attachment.durationMs || 0;
  const label = isPlaying || currentMs > 0 ? formatDuration(currentMs) : formatDuration(total);

  return (
    <div className={[styles.audio, isMine ? styles.audioMine : ''].join(' ')}>
      {url && (
        <audio
          ref={audioRef}
          src={url}
          preload="metadata"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentMs(0);
          }}
          onTimeUpdate={(e) => setCurrentMs(e.currentTarget.currentTime * 1000)}
          onLoadedMetadata={(e) => {
            const seconds = e.currentTarget.duration;
            if (Number.isFinite(seconds) && seconds > 0) setDurationMs(seconds * 1000);
          }}
          onError={() => setFailed(true)}
        />
      )}
      <button
        type="button"
        className={styles.playButton}
        onClick={toggle}
        disabled={!url || failed}
        aria-label={isPlaying ? 'Pausar áudio' : 'Ouvir áudio'}
      >
        {isPlaying ? (
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
          </svg>
        )}
      </button>
      <div className={styles.audioBody}>
        {failed ? (
          <span className={styles.audioError}>Não foi possível tocar este áudio</span>
        ) : (
          <input
            type="range"
            className={styles.progress}
            min={0}
            max={Math.max(total, 1)}
            step={100}
            value={Math.min(currentMs, total)}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label="Posição do áudio"
            style={{ ['--progress' as string]: `${total ? (Math.min(currentMs, total) / total) * 100 : 0}%` }}
            disabled={!url}
          />
        )}
        <span className={styles.audioTime}>{label}</span>
      </div>
    </div>
  );
}

/** Ícone do arquivo: folha com a sigla (PDF ou JPG). */
export function FileBadge({ kind }: { kind: 'pdf' | 'jpg' }) {
  return (
    <span className={[styles.fileBadge, kind === 'pdf' ? styles.fileBadgePdf : styles.fileBadgeJpg].join(' ')} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="26" height="26">
        <path d="M6.5 3h7.5l4.5 4.5V20a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M13.5 3v5h5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
      <span className={styles.fileBadgeLabel}>{kind.toUpperCase()}</span>
    </span>
  );
}

/**
 * Os anexos enviados antes da migração #130 permanecem em chat-media.
 * Os novos arquivos ficam em message-attachments. Só tenta o bucket legado
 * quando o objeto não existe no bucket novo; erros de autorização/rede não
 * são mascarados por um fallback.
 */
async function getFileAttachmentUrl(path: string): Promise<string> {
  try {
    return await getAvatarUrl(path, 'message-attachments');
  } catch (error) {
    const storageError = error as { statusCode?: string | number; status?: string | number; message?: string } | undefined;
    const isMissingObject =
      String(storageError?.statusCode ?? storageError?.status ?? '') === '404' ||
      /object not found|not found/i.test(storageError?.message ?? '');
    if (!isMissingObject) throw error;
    return getAvatarUrl(path, 'chat-media');
  }
}

const FILE_LINK_REFRESH_MS = 45 * 60 * 1000; // o link do servidor vale 1 hora: renova antes

/**
 * Arquivo JPG ou PDF no balão: nome e tamanho. Tocar abre o arquivo numa nova aba.
 * O link temporário é preparado ao aparecer e renovado sozinho antes de vencer;
 * se o servidor recusar, mostra o motivo e deixa tentar de novo.
 */
export function FileMessage({ attachment, isMine }: { attachment: MessageAttachment; isMine: boolean }) {
  const kind = fileKindOf(attachment.mime, attachment.name);
  const name = attachment.name || (kind === 'pdf' ? 'Documento PDF' : 'Imagem JPG');
  const size = formatFileSize(attachment.size);
  const details = [kind.toUpperCase(), size].filter(Boolean).join(' · ');
  const [link, setLink] = useState<{ url: string; at: number } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const linkAtRef = useRef(0);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = () => {
      getFileAttachmentUrl(attachment.path)
        .then((url) => {
          if (!active) return;
          linkAtRef.current = Date.now();
          setLink({ url, at: linkAtRef.current });
          setFailure(null);
          timer = setTimeout(load, FILE_LINK_REFRESH_MS);
        })
        .catch((err: unknown) => {
          if (!active) return;
          const reason = (err as { message?: string } | undefined)?.message;
          setFailure(reason && reason.length < 120 ? reason : 'sem resposta do servidor');
        });
    };
    load();
    // Voltou para o app depois de muito tempo: renova o link na hora
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (linkAtRef.current && Date.now() - linkAtRef.current > FILE_LINK_REFRESH_MS) {
        clearTimeout(timer);
        load();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [attachment.path, attempt]);

  const className = [styles.file, isMine ? styles.fileMine : ''].join(' ');
  const content = (status: string) => (
    <>
      <FileBadge kind={kind} />
      <span className={styles.fileText}>
        <span className={styles.fileName}>{name}</span>
        <span className={styles.fileDetails}>
          {details} · {status}
        </span>
      </span>
    </>
  );

  if (failure && !link) {
    return (
      <button
        type="button"
        className={className}
        onClick={() => {
          setFailure(null);
          setAttempt((n) => n + 1);
        }}
        aria-label={`Não foi possível preparar ${name}. Tocar para tentar de novo`}
      >
        {content(`Não abriu (${failure}) · Toque para tentar de novo`)}
      </button>
    );
  }
  if (!link) {
    return (
      <span className={[className, styles.fileLoading].join(' ')} aria-busy="true">
        {content('Preparando...')}
      </span>
    );
  }
  return (
    <a className={className} href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${name} (${details})`}>
      {content('Toque para abrir')}
    </a>
  );
}
