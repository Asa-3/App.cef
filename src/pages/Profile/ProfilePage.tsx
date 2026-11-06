import { EmptyState } from '@/components/feedback';
import styles from '../Page.module.css';

export function ProfilePage() {
  return (
    <section className={styles.page}>
      <h2 className={styles.heading}>Perfil</h2>
      <EmptyState title="Perfil em construção" description="Os dados do colaborador aparecerão aqui após o login." icon="👤" />
    </section>
  );
}
