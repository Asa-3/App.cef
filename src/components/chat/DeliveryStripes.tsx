import type { DeliveryStatus } from '@/types';
import styles from './DeliveryStripes.module.css';

/**
 * Listras inclinadas no balão das minhas mensagens (no lugar dos "tiques" do WhatsApp):
 * 1 listra = enviada, 2 = entregue, 3 azuis = lida.
 */
const STRIPES = [
  '0,14 4,14 6.5,9 2.5,9', // baixa
  '5.5,14 9.5,14 14,5 10,5', // média
  '11,14 15,14 21.5,1 17.5,1', // alta
];

const COUNT: Record<DeliveryStatus, number> = { sent: 1, delivered: 2, read: 3 };
const LABEL: Record<DeliveryStatus, string> = { sent: 'Enviada', delivered: 'Entregue', read: 'Lida' };

export function DeliveryStripes({ status }: { status: DeliveryStatus }) {
  return (
    <svg
      className={[styles.stripes, status === 'read' && styles.read].filter(Boolean).join(' ')}
      viewBox="0 0 22 14"
      width="20"
      height="13"
      role="img"
      aria-label={LABEL[status]}
    >
      <title>{LABEL[status]}</title>
      {STRIPES.slice(0, COUNT[status]).map((points) => (
        <polygon key={points} points={points} className={styles.stripe} />
      ))}
    </svg>
  );
}
