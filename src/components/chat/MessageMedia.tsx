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
 * Arquivo JPG ou PDF no balão: nome e tamanho. Tocar abre o arquivo numa nova aba.
 * O link (temporário) é pedido na hora do toque: assim nunca está vencido.
 */
export function FileMessage({ attachment, isMine }: { attachment: MessageAttachment; isMine: boolean }) {
  const kind = fileKindOf(attachment.mime, attachment.name);
  const name = attachment.name || (kind === 'pdf' ? 'Documento PDF' : 'Imagem JPG');
  const size = formatFileSize(attachment.size);
  const details = [kind.toUpperCase(), size].filter(Boolean).join(' · ');
  const [state, setState] = useState<'idle' | 'opening' | 'failed'>('idle');

  async function open() {
    if (state === 'opening') return;
    setState('opening');
    // A aba é aberta já no toque (o celular bloqueia abrir depois de esperar a internet)
    const tab = window.open('', '_blank');
    try {
      const url = await getAvatarUrl(attachment.path, 'chat-media');
      if (tab && !tab.closed) {
        tab.opener = null;
        tab.location.href = url;
      } else {
        window.location.href = url;
      }
      setState('idle');
    } catch {
      tab?.close();
      setState('failed');
    }
  }

  const status =
    state === 'opening' ? 'Abrindo...' : state === 'failed' ? 'Não abriu · Toque para tentar de novo' : 'Toque para abrir';

  return (
    <button
      type="button"
      className={[styles.file, isMine ? styles.fileMine : '', state === 'opening' ? styles.fileLoading : ''].join(' ')}
      onClick={() => void open()}
      aria-label={`Abrir ${name} (${details})`}
      aria-busy={state === 'opening'}
    >
      <FileBadge kind={kind} />
      <span className={styles.fileText}>
        <span className={styles.fileName}>{name}</span>
        <span className={styles.fileDetails}>
          {details} · {status}
        </span>
      </span>
    </button>
  );
}
