import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { ROUTES } from '@/app/routes';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { getAuthErrorMessage, requestPasswordReset } from '@/services/authService';
import { validateEmail } from '@/utils/validation';
import styles from '../Auth.module.css';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const validationError = validateEmail(email);
    setEmailError(validationError || undefined);
    if (validationError) return;

    setIsSubmitting(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div>
        <h1 className={styles.title}>Recuperar senha</h1>
        <p className={styles.subtitle}>
          Informe seu e-mail corporativo para receber um link de redefinição.
        </p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}
      {sent && (
        <Alert variant="success">
          Se o e-mail estiver cadastrado, você receberá as instruções para
          redefinir sua senha.
        </Alert>
      )}

      {!sent && (
        <>
          <TextField
            label="E-mail corporativo"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setEmailError(undefined);
            }}
            error={emailError}
            required
          />
          <Button type="submit" fullWidth isLoading={isSubmitting}>
            Enviar link
          </Button>
        </>
      )}

      <div className={styles.links}>
        <Link className={styles.link} to={ROUTES.login}>
          Voltar para entrar
        </Link>
      </div>
    </form>
  );
}
