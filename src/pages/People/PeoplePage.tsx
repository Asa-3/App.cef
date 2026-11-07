import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { Avatar } from '@/components/ui/Avatar';
import { useAsync } from '@/hooks/useAsync';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  getColleagueErrorMessage,
  listColleagueFilters,
  searchColleagues,
  type FilterOption,
} from '@/services/colleagueService';
import { colleaguePath, ROUTES } from '@/app/routes';
import styles from './PeoplePage.module.css';

type FilterSelectProps = {
  label: string;
  allLabel: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
};

/** Filtro em formato de "pílula" que abre o seletor nativo do celular. */
function FilterSelect({ label, allLabel, value, options, onChange }: FilterSelectProps) {
  return (
    <label className={[styles.filter, value && styles.filterActive].filter(Boolean).join(' ')}>
      <span className={styles.filterText}>{value || label}</span>
      <span aria-hidden="true">▾</span>
      <select className={styles.filterSelect} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.value} ({option.total})
          </option>
        ))}
      </select>
    </label>
  );
}

/** Diretório: encontrar colaboradores por nome, com filtros de setor e cargo. */
export function PeoplePage() {
  // Busca e filtros ficam no endereço: ao voltar do perfil de alguém, continuam aplicados
  const [params, setParams] = useSearchParams();
  const department = params.get('setor') ?? '';
  const jobTitle = params.get('cargo') ?? '';
  const [text, setText] = useState(params.get('q') ?? '');
  const term = useDebouncedValue(text).trim();

  useEffect(() => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (term) next.set('q', term);
        else next.delete('q');
        return next;
      },
      { replace: true },
    );
  }, [term, setParams]);

  function setFilter(key: 'setor' | 'cargo', value: string) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  }

  function clearAll() {
    setText('');
    setParams({}, { replace: true });
  }

  const filters = useAsync(listColleagueFilters, []);
  const { data, error, isLoading, reload } = useAsync(
    () => searchColleagues(term, { department, jobTitle }),
    [term, department, jobTitle],
  );

  const isTyping = text.trim() !== term;
  const activeFilters = [department, jobTitle].filter(Boolean).length;
  const hasCriteria = Boolean(term) || activeFilters > 0;
  const departments = filters.data?.departments ?? [];
  const jobTitles = filters.data?.jobTitles ?? [];
  const showFilters = departments.length > 0 || jobTitles.length > 0 || activeFilters > 0;

  function renderList() {
    if (isLoading || isTyping) return <LoadingState message="Buscando colaboradores..." />;
    if (error) return <ErrorState title="Erro ao carregar" error={getColleagueErrorMessage(error)} onRetry={reload} />;
    if (!data || data.length === 0) {
      return hasCriteria ? (
        <EmptyState
          icon="🤷"
          title="Ninguém encontrado"
          description={term ? `Nenhum colaborador com o nome “${term}” nesses filtros.` : 'Nenhum colaborador com esses filtros.'}
          action={
            <button type="button" className={styles.clearAll} onClick={clearAll}>
              Limpar busca e filtros
            </button>
          }
        />
      ) : (
        <EmptyState icon="👥" title="Nenhum colaborador ainda" description="Quando a TI cadastrar outras pessoas, elas aparecem aqui." />
      );
    }

    return (
      <>
        <p className={styles.count}>
          {data.length} {data.length === 1 ? 'colaborador' : 'colaboradores'}
          {hasCriteria && ' encontrados'}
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
      <Link to={ROUTES.newGroup} className={styles.newGroup}>
        <span className={styles.newGroupIcon} aria-hidden="true">
          👥
        </span>
        <span className={styles.newGroupText}>
          <strong>Novo grupo</strong>
          <span>Converse com várias pessoas ao mesmo tempo</span>
        </span>
        <span className={styles.chevron} aria-hidden="true">
          ›
        </span>
      </Link>

      <form className={styles.searchBox} role="search" onSubmit={(e) => e.preventDefault()}>
        <span aria-hidden="true">🔍</span>
        <input
          type="search"
          className={styles.input}
          placeholder="Buscar pelo nome"
          aria-label="Buscar colaboradores pelo nome"
          enterKeyHint="search"
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {text && (
          <button type="button" className={styles.clear} onClick={() => setText('')} aria-label="Limpar busca">
            ✕
          </button>
        )}
      </form>

      {showFilters && (
        <div className={styles.filters} role="group" aria-label="Filtros">
          <FilterSelect
            label="Setor"
            allLabel="Todos os setores"
            value={department}
            options={departments}
            onChange={(value) => setFilter('setor', value)}
          />
          <FilterSelect
            label="Cargo"
            allLabel="Todos os cargos"
            value={jobTitle}
            options={jobTitles}
            onChange={(value) => setFilter('cargo', value)}
          />
          {activeFilters > 0 && (
            <button type="button" className={styles.clearFilters} onClick={() => setParams(term ? { q: term } : {}, { replace: true })}>
              Limpar filtros ({activeFilters})
            </button>
          )}
        </div>
      )}

      {renderList()}
    </section>
  );
}
