import { useCallback, useEffect, useRef, useState } from 'react';

/** Duração máxima de um áudio: ao chegar nela, a gravação para sozinha. */
export const MAX_AUDIO_MS = 5 * 60 * 1000;
const MIN_AUDIO_MS = 700; // toques acidentais não viram áudio

// Ordem de preferência: mp4 toca em todos os celulares (inclusive iPhone)
const MIME_CANDIDATES = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];

export type RecordedAudio = { blob: Blob; mime: string; durationMs: number };
type RecorderState = 'idle' | 'starting' | 'recording';

export function isVoiceRecordingSupported(): boolean {
  return typeof window !== 'undefined' && 'MediaRecorder' in window && !!navigator.mediaDevices?.getUserMedia;
}

function pickMimeType(): string | undefined {
  return MIME_CANDIDATES.find((type) => MediaRecorder.isTypeSupported?.(type));
}

/**
 * Gravação de áudio pelo microfone do celular.
 * start() pede permissão e começa; stop() devolve o áudio; cancel() descarta.
 */
export function useVoiceRecorder(onAutoStop?: (audio: RecordedAudio) => void) {
  const [state, setState] = useState<RecorderState>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval>>(undefined);
  const resolveRef = useRef<((audio: RecordedAudio | null) => void) | null>(null);
  const onAutoStopRef = useRef(onAutoStop);
  onAutoStopRef.current = onAutoStop;

  const cleanup = useCallback(() => {
    clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop()); // desliga o microfone
    streamRef.current = null;
    recorderRef.current = null;
    setState('idle');
    setElapsedMs(0);
  }, []);

  const finish = useCallback(
    (keep: boolean): Promise<RecordedAudio | null> => {
      const recorder = recorderRef.current;
      if (!recorder || recorder.state === 'inactive') {
        cleanup();
        return Promise.resolve(null);
      }
      return new Promise((resolve) => {
        resolveRef.current = (audio) => resolve(keep ? audio : null);
        recorder.stop();
      });
    },
    [cleanup],
  );

  const start = useCallback(async () => {
    if (!isVoiceRecordingSupported()) {
      throw new Error('Este navegador não grava áudio. Atualize o navegador do celular.');
    }
    setState('starting');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (err) {
      setState('idle');
      const denied = err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      throw new Error(
        denied
          ? 'Permita o uso do microfone para gravar áudio (no cadeado ao lado do endereço do site).'
          : 'Não foi possível usar o microfone do celular.',
      );
    }

    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 48000 } : undefined);
    streamRef.current = stream;
    recorderRef.current = recorder;
    chunksRef.current = [];

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data);
    };
    recorder.onstop = () => {
      const durationMs = Math.min(Date.now() - startedAtRef.current, MAX_AUDIO_MS);
      const mime = (recorder.mimeType || mimeType || 'audio/webm').split(';')[0];
      const blob = new Blob(chunksRef.current, { type: mime });
      const audio = durationMs >= MIN_AUDIO_MS && blob.size > 0 ? { blob, mime, durationMs } : null;
      cleanup();
      if (resolveRef.current) {
        resolveRef.current(audio);
        resolveRef.current = null;
      } else if (audio) {
        onAutoStopRef.current?.(audio); // parou sozinho no limite de tempo
      }
    };

    recorder.start(250);
    startedAtRef.current = Date.now();
    setElapsedMs(0);
    setState('recording');
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startedAtRef.current;
      setElapsedMs(elapsed);
      if (elapsed >= MAX_AUDIO_MS && recorder.state === 'recording') recorder.stop();
    }, 200);
  }, [cleanup]);

  const stop = useCallback(() => finish(true), [finish]);
  const cancel = useCallback(() => void finish(false), [finish]);

  // Saiu da tela gravando: desliga o microfone e descarta
  useEffect(
    () => () => {
      resolveRef.current = () => undefined; // descarta: não envia o áudio interrompido
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
      clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  return { state, elapsedMs, start, stop, cancel };
}

/** 75000 → "1:15" */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
