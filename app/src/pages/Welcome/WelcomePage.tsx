import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '@/hooks/useAuth';
import { completeMyOnboarding } from '@/services/profileService';
import { ROUTES } from '@/app/routes';
import { PageFrame, cardStyle, fieldStyle, Notice, buttonStyle } from '../PageFrame';

export function WelcomePage() {
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function finish() {
    setBusy(true); setError('');
    try { await completeMyOnboarding(); await refreshProfile(); navigate(ROUTES.home, { replace: true }); }
    catch { setError('Não foi possível concluir seu primeiro acesso. Tente novamente ou procure a equipe de TI.'); }
    finally { setBusy(false); }
  }
  return <PageFrame title="Boas-vindas"><section style={cardStyle}>
    <h1>Olá, {profile?.fullName?.split(' ')[0] ?? 'bem-vindo'}!</h1>
    <p>Seu espaço de comunicação com a equipe está pronto. Confira seu perfil e conclua o primeiro acesso.</p>
    {profile?.department && <p>Setor: <strong>{profile.department}</strong></p>}
    {error && <Notice error>{error}</Notice>}
    <button type="button" style={buttonStyle} disabled={busy} onClick={() => void finish()}>{busy ? 'Concluindo…' : 'Começar a usar'}</button>
  </section></PageFrame>;
}
