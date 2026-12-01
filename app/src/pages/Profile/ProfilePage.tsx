import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { updateMyProfile, uploadAvatar, removeAvatar, getProfileErrorMessage } from '@/services/profileService';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { PageFrame, cardStyle, fieldStyle, Notice, mutedStyle } from '../PageFrame';

export function ProfilePage() {
  const { user, profile, refreshProfile, isProfileLoading } = useAuth();
  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setFullName(profile?.fullName ?? '');
    setBirthDate(profile?.birthDate ?? '');
    setPhone(profile?.phone ?? '');
    setBio(profile?.bio ?? '');
  }, [profile]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(''); setSuccess('');
    try {
      await updateMyProfile({ fullName: fullName.trim(), birthDate: birthDate || null, phone: phone.trim() || null, bio: bio.trim() || null });
      await refreshProfile(); setSuccess('Perfil atualizado.');
    } catch (e) { setError(getProfileErrorMessage(e)); }
    finally { setBusy(false); }
  }
  async function changePhoto(file?: File) {
    if (!file || !user?.id) return;
    setBusy(true); setError(''); setSuccess('');
    try { await uploadAvatar(user.id, file, profile?.avatarPath); await refreshProfile(); setSuccess('Foto atualizada.'); }
    catch (e) { setError(getProfileErrorMessage(e)); }
    finally { setBusy(false); }
  }
  async function deletePhoto() {
    setBusy(true); setError('');
    try { await removeAvatar(profile?.avatarPath); await refreshProfile(); setSuccess('Foto removida.'); }
    catch (e) { setError(getProfileErrorMessage(e)); }
    finally { setBusy(false); }
  }

  if (isProfileLoading) return <PageFrame title="Meu perfil">Carregando perfil…</PageFrame>;
  return <PageFrame title="Meu perfil">
    {error && <Notice error>{error}</Notice>}{success && <Notice>{success}</Notice>}
    <section style={cardStyle}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <Avatar name={profile?.fullName ?? user?.email ?? 'Perfil'} size={76} photoPath={profile?.avatarPath} />
        <div><strong>{profile?.fullName ?? 'Seu perfil'}</strong><p style={mutedStyle}>{profile?.jobTitle ?? 'Colaborador'}{profile?.department ? ' · '+profile.department : ''}</p></div>
      </div>
      <label>Alterar foto <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => void changePhoto(e.target.files?.[0])} /></label>
      {profile?.avatarPath && <Button variant="secondary" disabled={busy} onClick={() => void deletePhoto()}>Remover foto</Button>}
    </section>
    <form style={cardStyle} onSubmit={save}>
      <label>Nome completo<input style={fieldStyle} required maxLength={120} value={fullName} onChange={e => setFullName(e.target.value)} /></label>
      <label>E-mail<input style={fieldStyle} value={profile?.email ?? user?.email ?? ''} disabled /></label>
      <label>Data de nascimento<input style={fieldStyle} type="date" value={birthDate} onChange={e => setBirthDate(e.target.value)} /></label>
      <label>Telefone<input style={fieldStyle} type="tel" maxLength={24} value={phone} onChange={e => setPhone(e.target.value)} /></label>
      <label>Recado<textarea style={fieldStyle} maxLength={140} rows={3} value={bio} onChange={e => setBio(e.target.value)} /></label>
      <small style={mutedStyle}>{bio.length}/140 caracteres</small>
      <Button type="submit" isLoading={busy}>Salvar alterações</Button>
    </form>
  </PageFrame>;
}
