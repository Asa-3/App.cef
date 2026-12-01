import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { LoadingState, EmptyState, ErrorState } from '@/components/feedback';
import { useAsync } from '@/hooks/useAsync';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { searchColleagues, startDirectConversation, getColleagueErrorMessage } from '@/services/colleagueService';
import { conversationPath, ROUTES } from '@/app/routes';
import { PageFrame, cardStyle, fieldStyle, Notice, mutedStyle } from '../PageFrame';

export function NewChatPage() {
  const [query,setQuery]=useState('');
  const [busyId,setBusyId]=useState('');
  const [error,setError]=useState('');
  const term=useDebouncedValue(query,250).trim();
  const people=useAsync(()=>searchColleagues(term),[term]);
  const navigate=useNavigate();
  async function open(id:string){setBusyId(id);setError('');try{const conversationId=await startDirectConversation(id);navigate(conversationPath(conversationId));}catch(e){setError(getColleagueErrorMessage(e));}finally{setBusyId('');}}
  return <PageFrame title="Nova conversa" fallbackTo={ROUTES.messages}>
    <input style={fieldStyle} type="search" placeholder="Buscar colega pelo nome ou setor" value={query} onChange={e=>setQuery(e.target.value)} />
    {error && <Notice error>{error}</Notice>}
    {!term ? <EmptyState title="Encontre alguém da equipe" description="Digite ao menos parte do nome, e-mail ou setor."/> : people.isLoading ? <LoadingState message="Buscando colaboradores…" /> : people.error ? <ErrorState error={getColleagueErrorMessage(people.error)} onRetry={people.reload}/> : !people.data?.length ? <EmptyState title="Nenhuma pessoa encontrada" description="Tente outro termo."/> :
      <section style={cardStyle}>{people.data.map(p=><button key={p.userId} type="button" onClick={()=>void open(p.userId)} disabled={Boolean(busyId)} style={{display:'flex',alignItems:'center',gap:12,textAlign:'left',border:0,background:'transparent',padding:8,cursor:'pointer',color:'inherit'}}>
        <Avatar name={p.fullName} size={48} photoPath={p.avatarPath}/><span style={{flex:1}}><strong>{p.fullName}</strong><br/><small style={mutedStyle}>{p.jobTitle || p.department || p.email}</small></span>{busyId===p.userId?'Abrindo…':'›'}
      </button>)}</section>}
  </PageFrame>;
}
