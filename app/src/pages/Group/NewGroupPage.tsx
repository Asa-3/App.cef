import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { ColleaguePicker } from '@/components/group/ColleaguePicker';
import { Button } from '@/components/ui/Button';
import type { Colleague } from '@/types';
import { createGroup, validateGroupTitle, GROUP_MAX_MEMBERS, getGroupErrorMessage } from '@/services/groupService';
import { conversationPath, ROUTES } from '@/app/routes';
import { PageFrame, cardStyle, fieldStyle, Notice } from '../PageFrame';

export function NewGroupPage() {
  const [title,setTitle]=useState('');
  const [selected,setSelected]=useState<Colleague[]>([]);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const navigate=useNavigate();
  async function submit(event:FormEvent){event.preventDefault();const validation=validateGroupTitle(title);if(validation){setError(validation);return;}if(!selected.length){setError('Selecione ao menos uma pessoa para o grupo.');return;}setBusy(true);setError('');try{const id=await createGroup(title,selected.map(p=>p.userId));navigate(conversationPath(id));}catch(e){setError(getGroupErrorMessage(e));}finally{setBusy(false);}}
  return <PageFrame title="Criar grupo" fallbackTo={ROUTES.messages}>
    <form style={cardStyle} onSubmit={submit}>
      <label>Nome do grupo<input style={fieldStyle} value={title} onChange={e=>setTitle(e.target.value)} maxLength={60} required placeholder="Ex.: Equipe de projetos"/></label>
      <small>{title.length}/60 caracteres</small>
      <h2>Adicionar participantes</h2>
      <ColleaguePicker selected={selected} onChange={setSelected} maxSelectable={GROUP_MAX_MEMBERS-1}/>
      {error && <Notice error>{error}</Notice>}
      <Button type="submit" isLoading={busy}>Criar grupo ({selected.length})</Button>
    </form>
  </PageFrame>;
}
