import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/hooks/useAuth';
import { getAuthErrorMessage, signOut } from '@/services/authService';
import { PushSettingsCard } from '@/components/notifications/PushSettings';
import { getProfileErrorMessage, removeMyAvatar, updateMyProfile, uploadMyAvatar } from '@/services/profileService';
import { calculateAge, formatBirthDate, formatPhone } from '@/utils/format';
import {
  BIO_MAX_LENGTH,
  validateProfileFields as validate,
  type ProfileFieldErrors as FieldErrors,
} from '@/utils/profileValidation';
import styles from './ProfilePage.module.css';

export function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Foto
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isPhotoBusy, setIsPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string>();

  // Edição apenas dos campos permitidos após a conclusão inicial do perfil
  const [isEditing, setIsEditing] = useState(false);
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string>();

  const [isLeaving, setIsLeaving] = useState(false);
  const [signOutError, setSignOutError] = useState<string>();

  const name = profile?.fullName || user?.email || '';

  // Libera a memória da prévia da foto
  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  async function handlePhotoChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // permite escolher a mesma foto de novo
    if (!file || !user) return;

    setPhotoError(undefined);
    setSavedMessage(undefined);
    setPhotoPreview(URL.createObjectURL(file)); // mostra na hora, antes de terminar o envio
    setIsPhotoBusy(true);
    try {
      await uploadMyAvatar(user.id, file, profile?.avatarPath ?? null);
      await refreshProfile();
      setSavedMessage('Foto atualizada!');
    } catch (err) {
      setPhotoError(getProfileErrorMessage(err));
    } finally {
      setPhotoPreview(null);
      setIsPhotoBusy(false);
    }
  }

  async function handleRemovePhoto() {
    setPhotoError(undefined);
    setSavedMessage(undefined);
    setIsPhotoBusy(true);
    try {
      await removeMyAvatar(profile?.avatarPath ?? null);
      await refreshProfile();
      setSavedMessage('Foto removida.');
    } catch (err) {
      setPhotoError(getProfileErrorMessage(err));
    } finally {
      setIsPhotoBusy(false);
    }
  }

  function startEditing() {
    setBirthDate(profile?.birthDate ?? '');
    setPhone(profile?.phone ? formatPhone(profile.phone) : '');
    setBio(profile?.bio ?? '');
    setFieldErrors({});
    setFormError(undefined);
    setSavedMessage(undefined);
    setIsEditing(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    const errors = validate(profile.fullName, birthDate, phone, bio);
    delete errors.fullName; // nome oficial é imutável após a conclusão inicial do perfil
    setFieldErrors(errors);
    setFormError(undefined);
    if (Object.keys(errors).length > 0) return;

    setIsSaving(true);
    try {
      await updateMyProfile({
        fullName: profile.fullName,
        birthDate: birthDate || null,
        phone: phone || null,
        bio: bio.trim() || null,
      });
      await refreshProfile();
      setIsEditing(false);
      setSavedMessage('Dados atualizados!');
    } catch (err) {
      setFormError(getProfileErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSignOut() {
    setIsLeaving(true);
    setSignOutError(undefined);
    try {
      await signOut();
      // Sem sessão, a rota privada leva automaticamente para o login.
    } catch (err) {
      setSignOutError(getAuthErrorMessage(err));
      setIsLeaving(false);
    }
  }

  const rows: Array<{ label: string; value: string | null }> = [
    { label: 'E-mail', value: profile?.email ?? user?.email ?? null },
    { label: 'Idade', value: profile?.birthDate ? `${calculateAge(profile.birthDate)} anos` : null },
    { label: 'Nascimento', value: profile?.birthDate ? formatBirthDate(profile.birthDate) : null },
    { label: 'Telefone', value: profile?.phone ? formatPhone(profile.phone) : null },
    { label: 'Setor', value: profile?.department ?? null },
    { label: 'Cargo', value: profile?.jobTitle ?? null },
  ];

  return (
    <section className={styles.page}>
      <div className={styles.header}>
        <div className={styles.photoWrapper}>
          <Avatar name={name} size={104} photoPath={profile?.avatarPath} photoUrl={photoPreview} />
          <button
            type="button"
            className={styles.photoButton}
            onClick={() => fileInputRef.current?.click()}
            disabled={!profile || isPhotoBusy}
            aria-label={profile?.avatarPath ? 'Trocar foto de perfil' : 'Adicionar foto de perfil'}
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
        <h2 className={styles.name}>{name}</h2>
        {(profile?.jobTitle || profile?.department) && (
          <p className={styles.subtitle}>{[profile?.jobTitle, profile?.department].filter(Boolean).join(' · ')}</p>
        )}
        {profile?.bio && <p className={styles.bio}>“{profile.bio}”</p>}
        {profile?.avatarPath && !isPhotoBusy && (
          <button type="button" className={styles.removePhoto} onClick={handleRemovePhoto}>
            Remover foto
          </button>
        )}
      </div>

      {photoError && <Alert variant="error">{photoError}</Alert>}
      {savedMessage && <Alert variant="success">{savedMessage}</Alert>}

      {isEditing ? (
        <form className={styles.card} onSubmit={handleSave} noValidate>
          <h3 className={styles.cardTitle}>Editar meus dados</h3>
          {formError && <Alert variant="error">{formError}</Alert>}
          <TextField
            label="Recado (opcional)"
            placeholder="Ex.: Disponível · Em reunião até 15h"
            maxLength={BIO_MAX_LENGTH}
            hint={`${bio.length}/${BIO_MAX_LENGTH} caracteres`}
            value={bio}
            error={fieldErrors.bio}
            onChange={(e) => setBio(e.target.value)}
          />
          <TextField
            label="Data de nascimento"
            type="date"
            autoComplete="bday"
            value={birthDate}
            error={fieldErrors.birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
          />
          <TextField
            label="Telefone (opcional)"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(11) 99999-8888"
            value={phone}
            error={fieldErrors.phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <p className={styles.hint}>Setor e cargo são atualizados pela equipe de TI.</p>
          <div className={styles.actions}>
            <Button type="button" variant="ghost" onClick={() => setIsEditing(false)} disabled={isSaving}>
              Cancelar
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Salvar
            </Button>
          </div>
        </form>
      ) : (
        <div className={styles.card}>
          <dl className={styles.list}>
            {rows.map((row) => (
              <div key={row.label} className={styles.row}>
                <dt>{row.label}</dt>
                <dd className={row.value ? undefined : styles.empty}>{row.value ?? 'Não informado'}</dd>
              </div>
            ))}
          </dl>
          <Button variant="secondary" fullWidth onClick={startEditing} disabled={!profile}>
            ✏️ Editar meus dados
          </Button>
        </div>
      )}

      <PushSettingsCard />

      {signOutError && <Alert variant="error">{signOutError}</Alert>}
      <Button variant="ghost" fullWidth isLoading={isLeaving} onClick={handleSignOut}>
        Sair da conta
      </Button>
    </section>
  );
}
