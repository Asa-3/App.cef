import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { LoadingState, ErrorState } from '@/components/feedback';
import { useAuth } from '@/hooks/useAuth';
import { getGroupInfo, listGroupMembers, updateGroupDetails, leaveGroup, getGroupErrorMessage, validateGroupTitle, type GroupInfo, type GroupMember } from '@/services/groupService';
import { groupAddMembersPath, conversationPath, ROUTES } from '@/app/routes';
import { PageFrame, cardStyle, fieldStyle, Notice, mutedStyle } from '../PageFrame';

export function GroupInfoPage() {
  const {conversationId=''}=useParams(); const navigate=useNavigate(); const {profile}=useAuth();
  const [info,setInfo]=useState<GroupInfo|null>(null); const [members,setMembers]=useState<GroupMember[]>([]); const [title,setTitle]=useState(''); const [description,setDescription]=useState('');
  const [loading,setLoading]=useState(true); const [busy,setBusy]=useState(false); const [error,setError]=useState('');
  async function load(){setLoading(true);setError('');try{const [i,m]=await Promise.all([getGroupInfo(conversationId),listGroupMembers(conversationId)]);setInfo(i);setMembers(m);setTitle(i?.title??'');setDescription(i?.description??'');}catch(e){setError(getGroupErrorMessage(e));}finally{setLoading(false);}}
  useEffect(()=>{void load();},[conversationId]);
  async function save(e:React.FormEvent){e.preventDefault();const validation=validateGroupTitle(title);if(validation){setError(validation);return;}setBusy(true);setError('');try{await updateGroupDetails(conversationId,title,description);await load();}catch(e){setError(getGroupErrorMessage(e));}finally{setBusy(false);}}
  async function exit(){if(!window.confirm('Deseja sair deste grupo?'))return;setBusy(true);try{await leaveGroup(conversationId);navigate(ROUTES.messages,{replace:true});}catch(e){setError(getGroupErrorMessage(e));}finally{setBusy(false);}}
  if(loading)return <PageFrame title="Informações do grupo"><LoadingState message="Carregando grupo…"/></PageFrame>;
  if(error&&!info)return <PageFrame title="Informações do grupo"><ErrorState error={error} onRetry={()=>void load()}/></PageFrame>;
  return <PageFrame title="Informações do grupo" fallbackTo={conversationPath(conversationId)}>
    {error&&<Notice error>{error}</Notice>}
    <form style={cardStyle} onSubmit={save}><h2>{info?.title}</h2><label>Nome<input style={fieldStyle} value={title} onChange={e=>setTitle(e.target.value)} maxLength={60}/></label><label>Descrição<textarea style={fieldStyle} rows={3} maxLength={500} value={description} onChange={e=>setDescription(e.target.value)}/></label><Button type="submit" isLoading={busy}>Salvar informações</Button></form>
    <section style={cardStyle}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><h2>Participantes ({members.length})</h2><Link to={groupAddMembersPath(conversationId)}>Adicionar</Link></div>
      {members.map(m=><div key={m.userId} style={{display:'flex',alignItems:'center',gap:10}}><Avatar name={m.fullName} size={42} photoPath={m.avatarPath}/><span style={{flex:1}}><strong>{m.fullName}</strong><br/><small style={mutedStyle}>{m.jobTitle||m.department||'Colaborador'} · {m.role==='admin'?'Administrador':'Participante'}</small></span></div>)}
    </section>
    <Button variant="secondary" disabled={busy} onClick={()=>void exit()}>Sair do grupo</Button>
  </PageFrame>;
}
