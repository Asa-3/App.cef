import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { getAuthErrorMessage, signIn } from '@/services/authService';
import { validateEmail, validatePasswordRequired } from '@/utils/validation';
import { ROUTES } from '@/app/routes';
import styles from '../Auth.module.css';

type FieldErrors = { email?: string; password?: string };

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors: FieldErrors = { email: validateEmail(email), password: validatePasswordRequired(password) };
    setFieldErrors(errors);
    setFormError(undefined);
    if (errors.email || errors.password) return;

    setIsSubmitting(true);
    try {
      await signIn(email, password);
      // O redirecionamento acontece automaticamente quando a sessão muda (RedirectIfAuthenticated).
    } catch (error) {
      setFormError(getAuthErrorMessage(error));
      setIsSubmitting(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <h2 className={styles.title}>Bem-vindo de volta 👋</h2>
      <p className={styles.subtitle}>Entre com o e-mail e a senha cadastrados pela TI.</p>

      {formError && <Alert variant="error">{formError}</Alert>}

      <TextField
        label="E-mail"
        type="email"
        inputMode="email"
        autoComplete="username"
        autoCapitalize="none"
        placeholder="nome@empresa.com.br"
        value={email}
        error={fieldErrors.email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (fieldErrors.email) setFieldErrors((f) => ({ ...f, email: undefined }));
        }}
      />

      <TextField
        label="Senha"
        type="password"
        autoComplete="current-password"
        placeholder="Sua senha"
        value={password}
        error={fieldErrors.password}
        onChange={(e) => {
          setPassword(e.target.value);
          if (fieldErrors.password) setFieldErrors((f) => ({ ...f, password: undefined }));
        }}
      />

      <div className={styles.linksEnd}>
        <Link to={ROUTES.forgotPassword} className={styles.link}>
          Esqueci minha senha
        </Link>
      </div>

      <Button type="submit" fullWidth isLoading={isSubmitting}>
        {isSubmitting ? 'Entrando...' : 'Entrar'}
      </Button>

      <p className={styles.footnote}>Ainda não tem acesso? Fale com a equipe de TI.</p>
    </form>
  );
}
