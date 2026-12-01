import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { getAuthErrorMessage, sendPasswordReset } from '@/services/authService';
import { validateEmail } from '@/utils/validation';
import { ROUTES } from '@/app/routes';
import styles from '../Auth.module.css';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [wasSent, setWasSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const error = validateEmail(email);
    setEmailError(error);
    setFormError(undefined);
    if (error) return;

    setIsSubmitting(true);
    try {
      await sendPasswordReset(email);
      setWasSent(true);
    } catch (err) {
      setFormError(getAuthErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (wasSent) {
    return (
      <div className={styles.form}>
        <h2 className={styles.title}>Verifique seu e-mail</h2>
        {/* Mensagem neutra: não revela se o e-mail está cadastrado (segurança). */}
        <Alert variant="success">
          Se <strong>{email.trim()}</strong> estiver cadastrado, você vai receber um link para criar uma nova senha.
          Confira também a caixa de spam.
        </Alert>
        <Link to={ROUTES.login} className={styles.link} style={{ justifyContent: 'center' }}>
          ← Voltar para o login
        </Link>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <h2 className={styles.title}>Recuperar acesso</h2>
      <p className={styles.subtitle}>Informe seu e-mail e enviaremos um link para criar uma nova senha.</p>

      {formError && <Alert variant="error">{formError}</Alert>}

      <TextField
        label="E-mail"
        type="email"
        inputMode="email"
        autoComplete="username"
        autoCapitalize="none"
        placeholder="nome@empresa.com.br"
        value={email}
        error={emailError}
        onChange={(e) => {
          setEmail(e.target.value);
          if (emailError) setEmailError(undefined);
        }}
      />

      <Button type="submit" fullWidth isLoading={isSubmitting}>
        {isSubmitting ? 'Enviando...' : 'Enviar link'}
      </Button>

      <div className={styles.links}>
        <Link to={ROUTES.login} className={styles.link}>
          ← Voltar para o login
        </Link>
      </div>
    </form>
  );
}
