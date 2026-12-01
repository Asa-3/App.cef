import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { LoadingState, ErrorState } from '@/components/feedback';
import { getColleague, getColleagueErrorMessage, startDirectConversation, type ColleagueDetails } from '@/services/colleagueService';
import { conversationPath, ROUTES } from '@/app/routes';
import { PageFrame, cardStyle, Notice, mutedStyle } from '../PageFrame';

export function ColleaguePage() {
  const { userId = '' } = useParams();
  const navigate = useNavigate();
  const [person, setPerson] = useState<ColleagueDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { let active = true; setLoading(true); getColleague(userId).then(p => { if(active) setPerson(p); }).catch(e => { if(active) setError(getColleagueErrorMessage(e)); }).finally(() => { if(active) setLoading(false); }); return () => { active = false; }; }, [userId]);
  async function message() { setBusy(true); setError(''); try { const id = await startDirectConversation(userId); navigate(conversationPath(id)); } catch(e) { setError(getColleagueErrorMessage(e)); } finally { setBusy(false); } }
  if (loading) return <PageFrame title="Perfil do colaborador"><LoadingState message="Carregando perfil…" /></PageFrame>;
  if (error && !person) return <PageFrame title="Perfil do colaborador"><ErrorState error={error} onRetry={() => { setLoading(true); getColleague(userId).then(setPerson).catch(e => setError(getColleagueErrorMessage(e))).finally(() => setLoading(false)); }} /></PageFrame>;
  if (!person) return <PageFrame title="Perfil do colaborador"><Notice error>Colaborador não encontrado.</Notice></PageFrame>;
  return <PageFrame title="Perfil do colaborador" fallbackTo={ROUTES.people}>
    {error && <Notice error>{error}</Notice>}
    <section style={{ ...cardStyle, justifyItems: 'center', textAlign: 'center' }}>
      <Avatar name={person.fullName} size={96} photoPath={person.avatarPath} />
      <h1>{person.fullName}</h1>
      <p style={mutedStyle}>{[person.jobTitle, person.department].filter(Boolean).join(' · ')}</p>
      {person.bio && <p>{person.bio}</p>}
      <Button isLoading={busy} onClick={() => void message()}>Enviar mensagem</Button>
    </section>
    <section style={cardStyle}><p><strong>E-mail:</strong> {person.email}</p>{person.phone && <p><strong>Telefone:</strong> {person.phone}</p>}{person.birthDate && <p><strong>Aniversário:</strong> {person.birthDate ? new Date(`${person.birthDate}T00:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : ''}</p>}</section>
  </PageFrame>;
}
