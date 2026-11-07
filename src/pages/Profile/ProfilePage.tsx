import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { getAuthErrorMessage, signOut } from '@/services/authService';
import styles from '../Page.module.css';

export function ProfilePage() {
  const { user } = useAuth();
  const [isLeaving, setIsLeaving] = useState(false);
  const [error, setError] = useState<string>();

  async function handleSignOut() {
    setIsLeaving(true);
    setError(undefined);
    try {
      await signOut();
      // Sem sessão, a rota privada leva automaticamente para o login.
    } catch (err) {
      setError(getAuthErrorMessage(err));
      setIsLeaving(false);
    }
  }

  return (
    <section className={styles.page}>
      <h2 className={styles.heading}>Perfil</h2>

      <div className={styles.card}>
        <p className={styles.muted}>Conectado como</p>
        <p>
          <strong>{user?.email}</strong>
        </p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <Button variant="secondary" fullWidth isLoading={isLeaving} onClick={handleSignOut}>
        Sair da conta
      </Button>
    </section>
  );
}
