import { ErrorState, LoadingState } from '@/components/feedback';
import { useAsync } from '@/hooks/useAsync';
import { checkSupabaseConnection } from '@/services/healthService';
import styles from '../Page.module.css';

export function HomePage() {
  const { data, error, isLoading, reload } = useAsync(checkSupabaseConnection);

  return (
    <section className={styles.page}>
      <h2 className={styles.heading}>Bem-vindo</h2>

      <div className={styles.card}>
        {isLoading && <LoadingState message="Verificando conexão com o servidor..." />}
        {error && <ErrorState title="Sem conexão" error={error} onRetry={reload} />}
        {data && (
          <p>
            ✅ Conectado ao Supabase.{' '}
            <span className={styles.muted}>{data.hasSession ? 'Usuário logado.' : 'Nenhum usuário logado.'}</span>
          </p>
        )}
      </div>
    </section>
  );
}
