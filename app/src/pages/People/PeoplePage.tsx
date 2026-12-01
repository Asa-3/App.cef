import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { useAsync } from '@/hooks/useAsync';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { searchColleagues, listColleagueFilters, getColleagueErrorMessage } from '@/services/colleagueService';
import { colleaguePath } from '@/app/routes';
import { PageFrame, cardStyle, fieldStyle, mutedStyle } from '../PageFrame';

export function PeoplePage() {
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const term = useDebouncedValue(query, 250).trim();
  const filters = useAsync(listColleagueFilters, []);
  const people = useAsync(() => searchColleagues(term, { department: department || null, jobTitle: jobTitle || null }), [term, department, jobTitle]);
  const list = useMemo(() => people.data ?? [], [people.data]);
  return <PageFrame title="Diretório de pessoas">
    <section style={cardStyle}>
      <input style={fieldStyle} type="search" placeholder="Buscar por nome, e-mail ou setor" value={query} onChange={e => setQuery(e.target.value)} aria-label="Buscar colaboradores" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 8 }}>
        <select style={fieldStyle} value={department} onChange={e => setDepartment(e.target.value)}><option value="">Todos os setores</option>{(filters.data?.departments ?? []).map(x => <option key={x}>{x}</option>)}</select>
        <select style={fieldStyle} value={jobTitle} onChange={e => setJobTitle(e.target.value)}><option value="">Todos os cargos</option>{(filters.data?.jobTitles ?? []).map(x => <option key={x}>{x}</option>)}</select>
      </div>
    </section>
    {people.isLoading ? <LoadingState message="Carregando colaboradores…" /> : people.error ? <ErrorState error={getColleagueErrorMessage(people.error)} onRetry={people.reload} /> : list.length === 0 ? <EmptyState title="Nenhum colaborador encontrado" description="Tente ajustar os filtros da busca." /> :
      <section style={cardStyle}>{list.map(person => <Link key={person.userId} to={colleaguePath(person.userId)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', color: 'inherit', textDecoration: 'none', borderBottom: '1px solid var(--border,#eee)' }}>
        <Avatar name={person.fullName} size={48} photoPath={person.avatarPath} /><span style={{ flex: 1 }}><strong>{person.fullName}</strong><br/><small style={mutedStyle}>{[person.jobTitle, person.department].filter(Boolean).join(' · ') || person.email}</small></span><span aria-hidden="true">›</span>
      </Link>)}</section>}
  </PageFrame>;
}
