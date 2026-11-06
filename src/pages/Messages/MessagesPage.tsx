import { EmptyState } from '@/components/feedback';
import styles from '../Page.module.css';

export function MessagesPage() {
  return (
    <section className={styles.page}>
      <h2 className={styles.heading}>Mensagens</h2>
      <EmptyState title="Nenhuma mensagem" description="Quando alguém enviar uma mensagem, ela aparecerá aqui." icon="💬" />
    </section>
  );
}
