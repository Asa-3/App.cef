import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { LoadingState } from '@/components/feedback';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/hooks/useAuth';
import { initialAuthLinkError, initialAuthLinkType } from '@/lib/supabase';
import { getAuthErrorMessage, updatePassword } from '@/services/authService';
import { PASSWORD_MIN_LENGTH, validateNewPassword, validatePasswordConfirmation } from '@/utils/validation';
import { ROUTES } from '@/app/routes';
import styles from '../Auth.module.css';

type FieldErrors = { password?: string; confirmation?: string };

/** Criar nova senha: usada no convite (primeiro acesso) e na recuperação de senha. */
export function ResetPasswordPage() {
  const { session, isInitializing } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isFirstAccess = initialAuthLinkType === 'invite';

  if (isInitializing) return <LoadingState message="Validando o link..." />;

  // Sem sessão = link expirado, já usado ou página aberta diretamente.
  if (!session || initialAuthLinkError) {
    return (
      <div className={styles.form}>
        <h2 className={styles.title}>Link inválido</h2>
        <Alert variant="error">Este link expirou ou já foi usado. Peça um novo link para criar sua senha.</Alert>
        <Link to={ROUTES.forgotPassword} className={styles.link} style={{ justifyContent: 'center' }}>
          Pedir novo link
        </Link>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors: FieldErrors = {
      password: validateNewPassword(password),
      confirmation: validatePasswordConfirmation(password, confirmation),
    };
    setFieldErrors(errors);
    setFormError(undefined);
    if (errors.password || errors.confirmation) return;

    setIsSubmitting(true);
    try {
      await updatePassword(password);
      navigate(ROUTES.home, { replace: true });
    } catch (err) {
      setFormError(getAuthErrorMessage(err));
      setIsSubmitting(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <h2 className={styles.title}>{isFirstAccess ? 'Boas-vindas! Crie sua senha' : 'Criar nova senha'}</h2>
      <p className={styles.subtitle}>Conta: {session.user.email}</p>

      {formError && <Alert variant="error">{formError}</Alert>}

      {/* Campo oculto para o gerenciador de senhas associar a senha ao e-mail */}
      <input type="email" autoComplete="username" value={session.user.email ?? ''} readOnly hidden />

      <TextField
        label="Nova senha"
        type="password"
        autoComplete="new-password"
        hint={`Mínimo de ${PASSWORD_MIN_LENGTH} caracteres, com letras e números.`}
        value={password}
        error={fieldErrors.password}
        onChange={(e) => {
          setPassword(e.target.value);
          if (fieldErrors.password) setFieldErrors((f) => ({ ...f, password: undefined }));
        }}
      />

      <TextField
        label="Repita a nova senha"
        type="password"
        autoComplete="new-password"
        value={confirmation}
        error={fieldErrors.confirmation}
        onChange={(e) => {
          setConfirmation(e.target.value);
          if (fieldErrors.confirmation) setFieldErrors((f) => ({ ...f, confirmation: undefined }));
        }}
      />

      <Button type="submit" fullWidth isLoading={isSubmitting}>
        {isSubmitting ? 'Salvando...' : 'Salvar senha e entrar'}
      </Button>
    </form>
  );
}
