import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { LoadingState } from '@/components/feedback';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/hooks/useAuth';
import { completeMyOnboarding, getProfileErrorMessage, updateMyProfile, uploadMyAvatar } from '@/services/profileService';
import { formatPhone, getFirstName } from '@/utils/format';
import { BIO_MAX_LENGTH, validateProfileFields, type ProfileFieldErrors } from '@/utils/profileValidation';
import { env } from '@/config/env';
import { ROUTES } from '@/app/routes';
import type { RedirectState } from '@/app/guards/AuthGuards';
import styles from './WelcomePage.module.css';

const STEPS = ['Você', 'Contato', 'Recado'] as const;

/**
 * Boas-vindas no primeiro acesso: pergunta os dados do perfil uma única vez.
 * Só o nome é obrigatório; o resto pode ser pulado e completado depois no Perfil.
 */
export function WelcomePage() {
  const { user, profile, isProfileLoading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(0);
  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [errors, setErrors] = useState<ProfileFieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [isFinishing, setIsFinishing] = useState(false);

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isPhotoBusy, setIsPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string>();
  const [prefilled, setPrefilled] = useState(false);

  // Preenche com o que a TI já cadastrou (o nome só se não for o começo do e-mail)
  useEffect(() => {
    if (!profile || prefilled) return;
    const emailPrefix = profile.email.split('@')[0];
    setFullName(profile.fullName && profile.fullName !== emailPrefix ? profile.fullName : '');
    setBirthDate(profile.birthDate ?? '');
    setPhone(profile.phone ? formatPhone(profile.phone) : '');
    setBio(profile.bio ?? '');
    setPrefilled(true);
  }, [profile, prefilled]);

  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  if (isProfileLoading) return <LoadingState message="Preparando seu perfil..." />;
  // Já respondeu (ou não há perfil para preencher): segue para o app
  if (!profile || profile.onboardingCompleted) return <Navigate to={ROUTES.home} replace />;

  const from = (location.state as RedirectState | null)?.from;
  const isLastStep = step === STEPS.length - 1;

  async function handlePhotoChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !user) return;
    setPhotoError(undefined);
    setPhotoPreview(URL.createObjectURL(file));
    setIsPhotoBusy(true);
    try {
      await uploadMyAvatar(user.id, file, profile?.avatarPath ?? null);
      await refreshProfile();
    } catch (err) {
      setPhotoError(getProfileErrorMessage(err));
    } finally {
      setPhotoPreview(null);
      setIsPhotoBusy(false);
    }
  }

  /** Valida só os campos do passo atual. */
  function validateStep(): boolean {
    const all = validateProfileFields(fullName, birthDate, phone, bio);
    const stepErrors: ProfileFieldErrors =
      step === 0 ? { fullName: all.fullName } : step === 1 ? { birthDate: all.birthDate, phone: all.phone } : { bio: all.bio };
    setErrors(stepErrors);
    return !Object.values(stepErrors).some(Boolean);
  }

  async function finish() {
    setIsFinishing(true);
    setFormError(undefined);
    try {
      await updateMyProfile({
        fullName: fullName.trim(),
        birthDate: birthDate || null,
        phone: phone || null,
        bio: bio.trim() || null,
      });
      await completeMyOnboarding();
      await refreshProfile();
      navigate(from && from !== ROUTES.welcome ? from : ROUTES.home, { replace: true });
    } catch (err) {
      setFormError(getProfileErrorMessage(err));
      setIsFinishing(false);
    }
  }

  function handleNext(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validateStep()) return;
    if (isLastStep) void finish();
    else setStep((s) => s + 1);
  }

  /** Passos opcionais: avança sem guardar o que foi digitado nesse passo. */
  function skipStep() {
    setErrors({});
    if (step === 1) {
      setBirthDate(profile?.birthDate ?? '');
      setPhone(profile?.phone ? formatPhone(profile.phone) : '');
    }
    if (step === 2) setBio(profile?.bio ?? '');
    if (isLastStep) void finish();
    else setStep((s) => s + 1);
  }

  const displayName = fullName.trim() || profile.fullName || user?.email || '';

  return (
    <div className={styles.screen}>
      <span className={`${styles.blob} ${styles.blobOne}`} aria-hidden="true" />
      <span className={`${styles.blob} ${styles.blobTwo}`} aria-hidden="true" />

      <header className={styles.intro}>
        <p className={styles.kicker}>Bem-vindo(a) ao {env.appName}! 🎉</p>
        <h1 className={styles.title}>Vamos montar seu perfil</h1>
        <p className={styles.lead}>Leva menos de 1 minuto e só é pedido agora.</p>
      </header>

      <main className={styles.card}>
        <ol className={styles.progress} aria-label={`Passo ${step + 1} de ${STEPS.length}`}>
          {STEPS.map((label, index) => (
            <li
              key={label}
              className={[styles.dot, index === step && styles.current, index < step && styles.done].filter(Boolean).join(' ')}
              aria-current={index === step ? 'step' : undefined}
            >
              <span className={styles.dotNumber}>{index < step ? '✓' : index + 1}</span>
              <span className={styles.dotLabel}>{label}</span>
            </li>
          ))}
        </ol>

        <form className={styles.form} onSubmit={handleNext} noValidate>
          {formError && <Alert variant="error">{formError}</Alert>}

          {step === 0 && (
            <>
              <div className={styles.photoArea}>
                <div className={styles.photoWrapper}>
                  <Avatar name={displayName} size={112} photoPath={profile.avatarPath} photoUrl={photoPreview} />
                  <button
                    type="button"
                    className={styles.photoButton}
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isPhotoBusy}
                    aria-label="Adicionar foto de perfil"
                  >
                    {isPhotoBusy ? <span className={styles.spinner} aria-hidden="true" /> : '📷'}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className={styles.fileInput}
                    onChange={handlePhotoChosen}
                    tabIndex={-1}
                    aria-hidden="true"
                  />
                </div>
                <p className={styles.photoHint}>{profile.avatarPath ? 'Foto adicionada ✓' : 'Adicione uma foto (opcional)'}</p>
              </div>
              {photoError && <Alert variant="error">{photoError}</Alert>}
              <TextField
                label="Como você se chama?"
                autoComplete="name"
                placeholder="Seu nome completo"
                value={fullName}
                error={errors.fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </>
          )}

          {step === 1 && (
            <>
              <h2 className={styles.stepTitle}>Olá, {getFirstName(fullName)}! 👋</h2>
              <p className={styles.stepText}>Esses dados ajudam os colegas a te encontrar. Pode pular se preferir.</p>
              <TextField
                label="Data de nascimento"
                type="date"
                autoComplete="bday"
                value={birthDate}
                error={errors.birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
              />
              <TextField
                label="Telefone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="(11) 99999-8888"
                value={phone}
                error={errors.phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </>
          )}

          {step === 2 && (
            <>
              <h2 className={styles.stepTitle}>Deixe um recado ✍️</h2>
              <p className={styles.stepText}>Uma frase curta que aparece no seu perfil, como no WhatsApp.</p>
              <TextField
                label="Recado"
                placeholder="Ex.: Disponível · Em reunião até 15h"
                maxLength={BIO_MAX_LENGTH}
                hint={`${bio.length}/${BIO_MAX_LENGTH} caracteres`}
                value={bio}
                error={errors.bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </>
          )}

          <div className={styles.actions}>
            {step > 0 ? (
              <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)} disabled={isFinishing}>
                ← Voltar
              </Button>
            ) : (
              <span />
            )}
            <div className={styles.actionsRight}>
              {step > 0 && (
                <Button type="button" variant="secondary" onClick={skipStep} disabled={isFinishing}>
                  Pular
                </Button>
              )}
              <Button type="submit" isLoading={isFinishing} disabled={isPhotoBusy}>
                {isLastStep ? 'Concluir 🎉' : 'Continuar'}
              </Button>
            </div>
          </div>
        </form>
      </main>

      <p className={styles.footnote}>Você pode mudar tudo depois na aba Perfil.</p>
    </div>
  );
}
