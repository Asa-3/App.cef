import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useAvatarUrl } from '@/hooks/useAvatarUrl';
import { formatDuration } from '@/hooks/useVoiceRecorder';
import type { MessageAttachment } from '@/types';
import styles from './MessageMedia.module.css';

/** Foto dentro do balão. Tocar abre em tela cheia. */
export function ImageMessage({ attachment }: { attachment: MessageAttachment }) {
  const url = useAvatarUrl(attachment.path, 'chat-media');
  const [isOpen, setIsOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  // Reserva o espaço certo antes da foto carregar (a conversa não "pula").
  const ratio =
    attachment.width && attachment.height
      ? `${attachment.width} / ${attachment.height}`
      : '4 / 3';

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
          <span className={styles.imageError}>
            Não foi possível carregar a foto
          </span>
        ) : url ? (
          <img
            className={styles.image}
            src={url}
            alt="Foto enviada na conversa"
            loading="lazy"
            onError={() => setFailed(true)}
          />
        ) : (
          <span className={styles.imageLoading} aria-hidden="true" />
        )}
      </button>
      {isOpen && url && (
        <ImageViewer url={url} onClose={() => setIsOpen(false)} />
      )}
    </>
  );
}

function ImageViewer({ url, onClose }: { url: string; onClose: () => void }) {
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div
      className={styles.viewer}
      role="dialog"
      aria-modal="true"
      aria-label="Foto"
      onClick={onClose}
    >
      <button
        ref={closeButton}
        type="button"
        className={styles.viewerClose}
        onClick={onClose}
        aria-label="Fechar foto"
      >
        <svg
          viewBox="0 0 24 24"
          width="26"
          height="26"
          aria-hidden="true"
        >
          <path
            d="M6 6l12 12M18 6L6 18"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </button>
      <img
        className={styles.viewerImage}
        src={url}
        alt="Foto enviada na conversa"
        onClick={(event) => event.stopPropagation()}
      />
    </div>,
    document.body,
  );
}

/** Player de áudio compacto; só um áudio pode tocar por vez. */
export function AudioMessage({
  attachment,
  isMine,
}: {
  attachment: MessageAttachment;
  isMine: boolean;
}) {
  const url = useAvatarUrl(attachment.path, 'chat-media');
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentMs, setCurrentMs] = useState(0);
  const [durationMs, setDurationMs] = useState(attachment.durationMs ?? 0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const pauseOtherAudio = (event: Event) => {
      if (event.target !== audioRef.current) audioRef.current?.pause();
    };
    document.addEventListener('play', pauseOtherAudio, true);
    return () => document.removeEventListener('play', pauseOtherAudio, true);
  }, []);

  function togglePlayback() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => setFailed(true));
    else audio.pause();
  }

  function seek(milliseconds: number) {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = milliseconds / 1000;
    setCurrentMs(milliseconds);
  }

  const totalMs = durationMs || attachment.durationMs || 0;
  const timeLabel = formatDuration(
    isPlaying || currentMs > 0 ? currentMs : totalMs,
  );

  return (
    <div
      className={[styles.audio, isMine ? styles.audioMine : ''].join(' ')}
    >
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
          onTimeUpdate={(event) =>
            setCurrentMs(event.currentTarget.currentTime * 1000)
          }
          onLoadedMetadata={(event) => {
            const duration = event.currentTarget.duration;
            if (Number.isFinite(duration) && duration > 0) {
              setDurationMs(duration * 1000);
            }
          }}
          onError={() => setFailed(true)}
        />
      )}
      <button
        type="button"
        className={styles.playButton}
        onClick={togglePlayback}
        disabled={!url || failed}
        aria-label={isPlaying ? 'Pausar áudio' : 'Ouvir áudio'}
      >
        {isPlaying ? (
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path
              d="M8 5h3v14H8zM13 5h3v14h-3z"
              fill="currentColor"
            />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
          </svg>
        )}
      </button>
      <div className={styles.audioBody}>
        {failed ? (
          <span className={styles.audioError}>
            Não foi possível tocar este áudio
          </span>
        ) : (
          <input
            type="range"
            className={styles.progress}
            min={0}
            max={Math.max(totalMs, 1)}
            step={100}
            value={Math.min(currentMs, totalMs)}
            onChange={(event) => seek(Number(event.target.value))}
            aria-label="Posição do áudio"
            style={
              {
                '--progress': `${
                  totalMs ? (Math.min(currentMs, totalMs) / totalMs) * 100 : 0
                }%`,
              } as CSSProperties
            }
            disabled={!url}
          />
        )}
        <span className={styles.audioTime}>{timeLabel}</span>
      </div>
    </div>
  );
}

export function FileBadge({ kind }: { kind: 'pdf' | 'jpg' }) {
  return (
    <span
      className={[
        styles.fileBadge,
        kind === 'pdf' ? styles.fileBadgePdf : styles.fileBadgeJpg,
      ].join(' ')}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" width="26" height="26">
        <path
          d="M6.5 3h7.5l4.5 4.5V20a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M13.5 3v5h5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
      <span className={styles.fileBadgeLabel}>{kind.toUpperCase()}</span>
    </span>
  );
}

function fileKind(mime: string | null | undefined, name: string | null | undefined): 'pdf' | 'jpg' {
  if (mime === 'application/pdf') return 'pdf';
  if (mime === 'image/jpeg') return 'jpg';
  return name && name.split('.').pop()?.toLowerCase() === 'pdf' ? 'pdf' : 'jpg';
}

function formatFileSize(size: number | null | undefined): string {
  if (size == null || size < 0) return '';
  if (size < 1024) return `${size} B`;
  if (size < 1048576) return `${Math.round(size / 1024)} KB`;
  return `${(size / 1048576).toFixed(1).replace('.', ',')} MB`;
}

/** Documento ou imagem anexada como arquivo. */
export function FileMessage({
  attachment,
  isMine,
}: {
  attachment: MessageAttachment;
  isMine: boolean;
}) {
  const url = useAvatarUrl(attachment.path, 'message-attachments');
  const kind = fileKind(attachment.mime, attachment.name);
  const name = attachment.name || (kind === 'pdf' ? 'Documento PDF' : 'Imagem JPG');
  const size = formatFileSize(attachment.size);
  const details = [kind.toUpperCase(), size].filter(Boolean).join(' · ');
  const className = [styles.file, isMine ? styles.fileMine : ''].join(' ');

  const content = (
    <>
      <FileBadge kind={kind} />
      <span className={styles.fileText}>
        <span className={styles.fileName}>{name}</span>
        <span className={styles.fileDetails}>
          {url ? `${details} · Toque para abrir` : `${details} · Carregando...`}
        </span>
      </span>
    </>
  );

  return url ? (
    <a
      className={className}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Abrir ${name} (${details})`}
    >
      {content}
    </a>
  ) : (
    <span
      className={[className, styles.fileLoading].join(' ')}
      aria-busy="true"
    >
      {content}
    </span>
  );
}
