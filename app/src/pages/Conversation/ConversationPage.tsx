import { useRef, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { LoadingState, ErrorState } from '@/components/feedback';
import { useAuth } from '@/hooks/useAuth';
import { useConversationMessages } from '@/hooks/useConversationMessages';
import { getDataErrorMessage } from '@/services/searchService';
import { canSendFiles } from '@/services/conversationService';
import { FileMessage, ImageMessage, AudioMessage } from '@/components/chat/MessageMedia';
import { groupInfoPath } from '@/app/routes';
import { PageFrame, cardStyle, fieldStyle, mutedStyle, Notice, buttonStyle } from '../PageFrame';

export function ConversationPage() {
  const { conversationId = '' } = useParams();
  const [params] = useSearchParams();
  const target = params.get('mensagem') ?? undefined;
  const { user } = useAuth();
  const chat = useConversationMessages(conversationId,target);
  const [text,setText]=useState('');
  const [sending,setSending]=useState(false);
  const [error,setError]=useState('');
  const fileRef=useRef<HTMLInputElement>(null);
  async function send(event:FormEvent){event.preventDefault();if(!text.trim())return;setSending(true);setError('');try{await chat.send(text);setText('');}catch(e){setError(e instanceof Error?e.message:'Não foi possível enviar.');}finally{setSending(false);}}
  async function sendFile(file?:File){if(!file||!user?.id)return;setSending(true);setError('');try{const mime=file.type||'application/octet-stream';if(mime!=='application/pdf'&&mime!=='image/jpeg')throw new Error('Envie somente PDF ou imagem JPG.');await chat.sendMedia(user.id,{kind:'file',mime,blob:file,name:file.name});}catch(e){setError(e instanceof Error?e.message:'Não foi possível enviar o arquivo.');}finally{setSending(false);if(fileRef.current)fileRef.current.value='';}}
  if(chat.isLoading)return <PageFrame title="Conversa"><LoadingState message="Carregando conversa…"/></PageFrame>;
  if(chat.error||!chat.conversation)return <PageFrame title="Conversa"><ErrorState error={getDataErrorMessage(chat.error)} onRetry={chat.reload}/></PageFrame>;
  return <PageFrame title={chat.conversation.title}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><span style={mutedStyle}>{chat.conversation.type==='group'?'Grupo':'Conversa direta'}</span>{chat.conversation.type==='group'&&<Link to={groupInfoPath(conversationId)}>Informações do grupo</Link>}</div>
    {!chat.targetFound&&target&&<Notice error>Não foi possível localizar a mensagem solicitada; exibindo as mensagens recentes.</Notice>}
    <section style={{...cardStyle,minHeight:300,alignContent:'end'}}>
      {chat.messages.length===0?<p style={mutedStyle}>Esta conversa ainda não tem mensagens. Envie a primeira!</p>:chat.messages.map(m=>{
        const mine=m.senderId===user?.id;
        return <article key={m.id} style={{alignSelf:mine?'end':'start',maxWidth:'88%',background:mine?'#e8f2ff':'#f1f5f9',borderRadius:14,padding:12,display:'grid',gap:6}}>
          {!mine&&<strong style={{fontSize:12}}>{m.senderName}</strong>}
          {m.kind==='image'&&m.attachment?<ImageMessage attachment={m.attachment}/>:m.kind==='audio'&&m.attachment?<AudioMessage attachment={m.attachment} isMine={mine}/>:m.kind==='file'&&m.attachment?<FileMessage attachment={m.attachment} isMine={mine}/>:<span style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{m.body}</span>}
          <small style={mutedStyle}>{new Date(m.createdAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</small>
        </article>;
      })}
    </section>
    {error&&<Notice error>{error}</Notice>}
    <form onSubmit={send} style={{display:'flex',gap:8,alignItems:'end'}}>
      <textarea style={{...fieldStyle,resize:'vertical',minHeight:48,flex:1}} rows={2} maxLength={4000} value={text} onChange={e=>setText(e.target.value)} placeholder="Escreva uma mensagem…" aria-label="Mensagem"/>
      <input ref={fileRef} type="file" accept="application/pdf,image/jpeg" hidden onChange={e=>void sendFile(e.target.files?.[0])}/>
      <button type="button" style={{...buttonStyle,background:'#64748b'}} disabled={sending||!canSendFiles()} onClick={()=>fileRef.current?.click()} aria-label="Anexar arquivo">＋</button>
      <button type="submit" style={buttonStyle} disabled={sending||!text.trim()}>{sending?'…':'Enviar'}</button>
    </form>
  </PageFrame>;
}
