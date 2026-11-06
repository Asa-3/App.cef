import { EmptyState } from '@/components/feedback';
import { useAuth } from '@/hooks/useAuth';
import styles from '../Page.module.css';

export function HomePage() {
  const { user } = useAuth();
  const firstName = user?.email?.split('@')[0] ?? '';

  return (
    <section className={styles.page}>
      <div className={styles.hero}>
        <p className={styles.heroSmall}>Olá,</p>
        <h2 className={styles.heroTitle}>{firstName} 👋</h2>
      </div>
      <EmptyState
        title="Suas conversas aparecerão aqui"
        description="Em breve você poderá conversar com qualquer colega da empresa."
        icon="💬"
      />
    </section>
  );
}
