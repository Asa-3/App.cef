import { useState } from 'react';
import { Link } from 'react-router';
import { LoadingState, EmptyState, ErrorState } from '@/components/feedback';
import { useAsync } from '@/hooks/useAsync';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { search, getDataErrorMessage, SEARCH_MIN_LENGTH } from '@/services/searchService';
import { conversationPath } from '@/app/routes';
import { PageFrame, cardStyle, fieldStyle, mutedStyle } from '../PageFrame';

export function SearchPage() {
  const [query,setQuery]=useState('');
  const term=useDebouncedValue(query,300).trim();
  const results=useAsync(()=>search(term),[term]);
  return <PageFrame title="Buscar">
    <input style={fieldStyle} type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar conversas e mensagens" autoFocus/>
    {term.length<SEARCH_MIN_LENGTH ? <p style={mutedStyle}>Digite pelo menos {SEARCH_MIN_LENGTH} caracteres.</p> : results.isLoading ? <LoadingState message="Buscando…" /> : results.error ? <ErrorState error={getDataErrorMessage(results.error)} onRetry={results.reload}/> :
      <><section style={cardStyle}><h2>Conversas</h2>{results.data?.conversations.length ? results.data.conversations.map(c=><Link key={c.conversationId} to={conversationPath(c.conversationId)} style={{padding:8,color:'inherit'}}>{c.title}</Link>) : <p style={mutedStyle}>Nenhuma conversa encontrada.</p>}</section>
      <section style={cardStyle}><h2>Mensagens</h2>{results.data?.messages.length ? results.data.messages.map(m=><Link key={m.messageId} to={conversationPath(m.conversationId,m.messageId)} style={{display:'grid',padding:8,color:'inherit',textDecoration:'none',borderBottom:'1px solid var(--border,#eee)'}}><strong>{m.conversationTitle}</strong><small style={mutedStyle}>{m.senderName} · {new Date(m.createdAt).toLocaleString('pt-BR')}</small><span>{m.snippet}</span></Link>) : <p style={mutedStyle}>Nenhuma mensagem encontrada.</p>}</section></>}
  </PageFrame>;
}
