import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ColleaguePicker } from '@/components/group/ColleaguePicker';
import { Button } from '@/components/ui/Button';
import { LoadingState } from '@/components/feedback';
import type { Colleague, GroupMember } from '@/types';
import { addGroupMembers, listGroupMembers, getGroupErrorMessage, GROUP_MAX_MEMBERS } from '@/services/groupService';
import { conversationPath } from '@/app/routes';
import { PageFrame, cardStyle, Notice } from '../PageFrame';

export function AddGroupMembersPage() {
  const {conversationId=''}=useParams(); const navigate=useNavigate();
  const [members,setMembers]=useState<GroupMember[]>([]); const [selected,setSelected]=useState<Colleague[]>([]); const [loading,setLoading]=useState(true); const [busy,setBusy]=useState(false); const [error,setError]=useState('');
  useEffect(()=>{let active=true;listGroupMembers(conversationId).then(v=>{if(active)setMembers(v);}).catch(e=>{if(active)setError(getGroupErrorMessage(e));}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[conversationId]);
  async function submit(){if(!selected.length){setError('Selecione ao menos uma pessoa.');return;}setBusy(true);setError('');try{await addGroupMembers(conversationId,selected.map(p=>p.userId));navigate(conversationPath(conversationId),{replace:true});}catch(e){setError(getGroupErrorMessage(e));}finally{setBusy(false);}}
  if(loading)return <PageFrame title="Adicionar participantes"><LoadingState message="Carregando participantes…"/></PageFrame>;
  return <PageFrame title="Adicionar participantes" fallbackTo={conversationPath(conversationId)}>
    <section style={cardStyle}><p>Escolha quem deve participar desta conversa em grupo.</p>
      <ColleaguePicker selected={selected} onChange={setSelected} excludeIds={new Set(members.map(m=>m.userId))} maxSelectable={Math.max(0,GROUP_MAX_MEMBERS-members.length)}/>
      {error&&<Notice error>{error}</Notice>}<Button isLoading={busy} onClick={()=>void submit()}>Adicionar ({selected.length})</Button>
    </section>
  </PageFrame>;
}
