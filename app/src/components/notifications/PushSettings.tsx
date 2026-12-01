import { useEffect, useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import {
  disablePush,
  enablePush,
  getPushStatus,
  type PushStatus,
} from '@/services/pushService';
import styles from './Notifications.module.css';

const DISMISS_KEY = 'app-cef:push-prompt-dispensado';

function errorMessage(err: unknown): string {
  if (err instanceof Error && err.name === 'PushSetupError') return err.message;
  if (!navigator.onLine) return 'Sem conexão com a internet. Tente novamente.';
  return 'Não foi possível ativar agora. Tente novamente em instantes.';
}

function usePushStatus() {
  const [status, setStatus] = useState<PushStatus | null>(null);

  useEffect(() => {
    getPushStatus()
      .then(setStatus)
      .catch(() => setStatus('unsupported'));
  }, []);

  return [status, setStatus] as const;
}

/** Cartão do Perfil: ligar ou desligar as notificações neste aparelho. */
export function PushSettingsCard() {
  const [status, setStatus] = usePushStatus();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function toggle() {
    setIsBusy(true);
    setError(undefined);
    try {
      if (status === 'on') {
        await disablePush();
        setStatus('off');
      } else {
        setStatus(await enablePush());
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setIsBusy(false);
    }
  }

  if (status === null) return null;

  const descriptions: Record<PushStatus, string> = {
    on: 'Ativadas neste aparelho. Você recebe aviso de mensagem nova mesmo com o app fechado.',
    off: 'Receba aviso de mensagem nova mesmo com o app fechado.',
    denied:
      'Bloqueadas no navegador. Para liberar: toque no cadeado ao lado do endereço do site > Permissões > Notificações > Permitir.',
    'ios-needs-install':
      'No iPhone, primeiro instale o app: toque em Compartilhar (□↑) > "Adicionar à Tela de Início" e abra o App.cef pelo ícone.',
    unsupported:
      'Este navegador não permite notificações. Use o Chrome, Edge ou Safari atualizado.',
  };

  return (
    <section className={styles.card} aria-labelledby="notificacoes-titulo">
      <div className={styles.cardHead}>
        <span className={styles.cardIcon} aria-hidden="true">
          🔔
        </span>
        <div>
          <h2 id="notificacoes-titulo" className={styles.cardTitle}>
            Notificações
          </h2>
          <span className={status === 'on' ? `${styles.status} ${styles.statusOn}` : styles.status}>
            {status === 'on'
              ? 'Ativadas'
              : status === 'off'
                ? 'Desativadas'
                : 'Indisponíveis'}
          </span>
        </div>
      </div>
      <p className={styles.cardText}>{descriptions[status]}</p>
      {error && <Alert variant="error">{error}</Alert>}
      {(status === 'on' || status === 'off') && (
        <Button
          variant={status === 'on' ? 'secondary' : 'primary'}
          fullWidth
          isLoading={isBusy}
          onClick={toggle}
        >
          {status === 'on' ? 'Desativar neste aparelho' : '🔔 Ativar notificações'}
        </Button>
      )}
    </section>
  );
}

/** Aviso discreto para ativar notificações quando ainda estão desligadas. */
export function PushPrompt() {
  const [status, setStatus] = usePushStatus();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string>();

  if (status !== 'off' || dismissed) return null;

  function dismiss() {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // O aviso continua dispensado durante esta sessão.
    }
  }

  async function activate() {
    setIsBusy(true);
    setError(undefined);
    try {
      setStatus(await enablePush());
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className={styles.prompt}>
      <span aria-hidden="true">🔔</span>
      <span className={styles.promptText}>
        {error ?? 'Ative as notificações para saber na hora quando chegar mensagem.'}
      </span>
      <button
        type="button"
        className={styles.promptButton}
        onClick={activate}
        disabled={isBusy}
      >
        {isBusy ? '...' : 'Ativar'}
      </button>
      <button
        type="button"
        className={styles.promptClose}
        onClick={dismiss}
        aria-label="Agora não"
      >
        ✕
      </button>
    </div>
  );
}
