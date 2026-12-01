import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ROUTES } from '@/app/routes';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { initialAuthLinkError, initialAuthLinkType } from '@/lib/supabase';
import { getAuthErrorMessage, updatePassword } from '@/services/authService';
import { validateNewPassword } from '@/utils/validation';
import styles from '../Auth.module.css';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(
    initialAuthLinkError
      ? 'Este link expirou ou já foi utilizado. Solicite um novo link.'
      : null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const hasRecoveryLink =
    initialAuthLinkType === 'recovery' && !initialAuthLinkError;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const validationError = validateNewPassword(password);
    if (validationError) {
      setError(validationError);
      return;
    }
    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    setIsSubmitting(true);
    try {
      await updatePassword(password);
      navigate(ROUTES.login, { replace: true });
    } catch (updateError) {
      setError(getAuthErrorMessage(updateError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div>
        <h1 className={styles.title}>Criar nova senha</h1>
        <p className={styles.subtitle}>
          Escolha uma senha segura para acessar o App.cef.
        </p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {hasRecoveryLink ? (
        <>
          <TextField
            label="Nova senha"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <TextField
            label="Confirmar nova senha"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
          <Button type="submit" fullWidth isLoading={isSubmitting}>
            Salvar nova senha
          </Button>
        </>
      ) : (
        <div className={styles.links}>
          <Link className={styles.link} to={ROUTES.forgotPassword}>
            Solicitar outro link
          </Link>
        </div>
      )}

      <div className={styles.links}>
        <Link className={styles.link} to={ROUTES.login}>
          Voltar para entrar
        </Link>
      </div>
    </form>
  );
}
