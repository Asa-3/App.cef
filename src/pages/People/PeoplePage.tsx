import { useState } from 'react';
import { Link } from 'react-router';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { Avatar } from '@/components/ui/Avatar';
import { useAsync } from '@/hooks/useAsync';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { getColleagueErrorMessage, searchColleagues } from '@/services/colleagueService';
import { colleaguePath } from '@/app/routes';
import styles from './PeoplePage.module.css';

/** Diretório: encontrar colaboradores por nome, setor ou cargo. */
export function PeoplePage() {
  const [text, setText] = useState('');
  const term = useDebouncedValue(text).trim();
  const { data, error, isLoading, reload } = useAsync(() => searchColleagues(term), [term]);
  const isTyping = text.trim() !== term;

  function renderList() {
    if (isLoading || isTyping) return <LoadingState message="Buscando colaboradores..." />;
    if (error) return <ErrorState title="Erro ao carregar" error={getColleagueErrorMessage(error)} onRetry={reload} />;
    if (!data || data.length === 0) {
      return term ? (
        <EmptyState icon="🤷" title="Ninguém encontrado" description={`Nenhum colaborador com “${term}”. Tente o nome, o setor ou o cargo.`} />
      ) : (
        <EmptyState icon="👥" title="Nenhum colaborador ainda" description="Quando a TI cadastrar outras pessoas, elas aparecem aqui." />
      );
    }

    return (
      <>
        <p className={styles.count}>
          {data.length} {data.length === 1 ? 'colaborador' : 'colaboradores'}
        </p>
        <ul className={styles.list}>
          {data.map((person) => (
            <li key={person.userId}>
              <Link to={colleaguePath(person.userId)} className={styles.item}>
                <Avatar name={person.fullName} size={48} photoPath={person.avatarPath} />
                <div className={styles.body}>
                  <span className={styles.name}>{person.fullName}</span>
                  <span className={styles.details}>
                    {[person.jobTitle, person.department].filter(Boolean).join(' · ') || person.bio || person.email}
                  </span>
                </div>
                <span className={styles.chevron} aria-hidden="true">
                  ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <section className={styles.page}>
      <form className={styles.searchBox} role="search" onSubmit={(e) => e.preventDefault()}>
        <span aria-hidden="true">🔍</span>
        <input
          type="search"
          className={styles.input}
          placeholder="Buscar por nome, setor ou cargo"
          aria-label="Buscar colaboradores"
          enterKeyHint="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {text && (
          <button type="button" className={styles.clear} onClick={() => setText('')} aria-label="Limpar busca">
            ✕
          </button>
        )}
      </form>
      {renderList()}
    </section>
  );
}
