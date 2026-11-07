import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/hooks/useAuth';
import { getAuthErrorMessage, signOut } from '@/services/authService';
import { getProfileErrorMessage, updateMyProfile } from '@/services/profileService';
import { calculateAge, formatBirthDate, formatPhone } from '@/utils/format';
import styles from './ProfilePage.module.css';

type FieldErrors = { fullName?: string; birthDate?: string; phone?: string };

function validate(fullName: string, birthDate: string, phone: string): FieldErrors {
  const errors: FieldErrors = {};
  if (fullName.trim().length < 3) errors.fullName = 'Informe seu nome completo.';
  if (birthDate) {
    const age = calculateAge(birthDate);
    if (Number.isNaN(age) || age < 14 || age > 110) errors.birthDate = 'Confira a data de nascimento.';
  }
  const digits = phone.replace(/\D/g, '');
  if (phone && (digits.length < 10 || digits.length > 13)) errors.phone = 'Use DDD + número, como (11) 99999-8888.';
  return errors;
}

export function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string>();
  const [isLeaving, setIsLeaving] = useState(false);
  const [signOutError, setSignOutError] = useState<string>();

  const name = profile?.fullName || user?.email || '';

  function startEditing() {
    setFullName(profile?.fullName ?? '');
    setBirthDate(profile?.birthDate ?? '');
    setPhone(profile?.phone ? formatPhone(profile.phone) : '');
    setFieldErrors({});
    setFormError(undefined);
    setSavedMessage(undefined);
    setIsEditing(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validate(fullName, birthDate, phone);
    setFieldErrors(errors);
    setFormError(undefined);
    if (Object.keys(errors).length > 0) return;

    setIsSaving(true);
    try {
      await updateMyProfile({ fullName: fullName.trim(), birthDate: birthDate || null, phone: phone || null });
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
        <Avatar name={name} size={88} />
        <h2 className={styles.name}>{name}</h2>
        {(profile?.jobTitle || profile?.department) && (
          <p className={styles.subtitle}>{[profile?.jobTitle, profile?.department].filter(Boolean).join(' · ')}</p>
        )}
      </div>

      {savedMessage && <Alert variant="success">{savedMessage}</Alert>}

      {isEditing ? (
        <form className={styles.card} onSubmit={handleSave} noValidate>
          <h3 className={styles.cardTitle}>Editar meus dados</h3>
          {formError && <Alert variant="error">{formError}</Alert>}
          <TextField
            label="Nome completo"
            autoComplete="name"
            value={fullName}
            error={fieldErrors.fullName}
            onChange={(e) => setFullName(e.target.value)}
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

      {signOutError && <Alert variant="error">{signOutError}</Alert>}
      <Button variant="ghost" fullWidth isLoading={isLeaving} onClick={handleSignOut}>
        Sair da conta
      </Button>
    </section>
  );
}
