import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ROUTES } from '@/app/routes';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { getAuthErrorMessage, signIn } from '@/services/authService';
import { validateEmail, validatePasswordRequired } from '@/utils/validation';
import styles from '../Auth.module.css';

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const nextEmailError = validateEmail(email);
    const nextPasswordError = validatePasswordRequired(password);
    setEmailError(nextEmailError || undefined);
    setPasswordError(nextPasswordError || undefined);
    if (nextEmailError || nextPasswordError) return;

    setIsSubmitting(true);
    try {
      await signIn(email, password);
      navigate(ROUTES.home, { replace: true });
    } catch (error) {
      setFormError(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div>
        <h1 className={styles.title}>Entrar no App.cef</h1>
        <p className={styles.subtitle}>
          Use seu e-mail corporativo para continuar.
        </p>
      </div>

      {formError && <Alert variant="error">{formError}</Alert>}

      <TextField
        label="E-mail corporativo"
        type="email"
        autoComplete="username"
        inputMode="email"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          setEmailError(undefined);
        }}
        error={emailError}
        required
      />
      <TextField
        label="Senha"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          setPasswordError(undefined);
        }}
        error={passwordError}
        required
      />

      <div className={styles.linksEnd}>
        <Link className={styles.link} to={ROUTES.forgotPassword}>
          Esqueci minha senha
        </Link>
      </div>

      <Button type="submit" fullWidth isLoading={isSubmitting}>
        Entrar
      </Button>
      <p className={styles.footnote}>
        O acesso é disponibilizado pela equipe de TI.
      </p>
    </form>
  );
}
