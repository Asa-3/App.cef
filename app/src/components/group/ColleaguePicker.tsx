import { useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { Avatar } from '@/components/ui/Avatar';
import { useAsync } from '@/hooks/useAsync';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  getColleagueErrorMessage,
  searchColleagues,
} from '@/services/colleagueService';
import type { Colleague } from '@/types';
import styles from './ColleaguePicker.module.css';

type ColleaguePickerProps = {
  selected: Colleague[];
  onChange: (selected: Colleague[]) => void;
  /** Pessoas que não podem ser escolhidas (ex.: já estão no grupo). */
  excludeIds?: ReadonlySet<string>;
  /** Quantas pessoas ainda cabem. */
  maxSelectable: number;
};

/** Busca de colaboradores com seleção múltipla (escolhidos aparecem como "pílulas" no topo). */
export function ColleaguePicker({
  selected,
  onChange,
  excludeIds,
  maxSelectable,
}: ColleaguePickerProps) {
  const [text, setText] = useState('');
  const term = useDebouncedValue(text).trim();
  const { data, error, isLoading, reload } = useAsync(
    () => searchColleagues(term),
    [term],
  );
  const selectedIds = new Set(selected.map((person) => person.userId));
  const isFull = selected.length >= maxSelectable;
  const people = (data ?? []).filter(
    (person) => !excludeIds?.has(person.userId),
  );

  function toggle(person: Colleague) {
    if (selectedIds.has(person.userId)) {
      onChange(selected.filter((item) => item.userId !== person.userId));
    } else if (!isFull) {
      onChange([...selected, person]);
    }
  }

  function renderResults() {
    if (isLoading || text.trim() !== term) {
      return <LoadingState message="Buscando colaboradores..." />;
    }

    if (error) {
      return (
        <ErrorState
          title="Erro ao carregar"
          error={getColleagueErrorMessage(error)}
          onRetry={reload}
        />
      );
    }

    if (people.length === 0) {
      return term ? (
        <EmptyState
          icon="🤷"
          title="Ninguém encontrado"
          description={`Nenhum colaborador disponível com “${term}”.`}
        />
      ) : (
        <EmptyState
          icon="👥"
          title="Ninguém para adicionar"
          description="Todos os colaboradores já estão aqui."
        />
      );
    }

    return (
      <ul className={styles.list}>
        {people.map((person) => {
          const isSelected = selectedIds.has(person.userId);
          return (
            <li key={person.userId}>
              <button
                type="button"
                className={styles.item}
                onClick={() => toggle(person)}
                aria-pressed={isSelected}
                disabled={!isSelected && isFull}
              >
                <span className={styles.avatarWrap}>
                  <Avatar
                    name={person.fullName}
                    size={46}
                    photoPath={person.avatarPath}
                  />
                  {isSelected && (
                    <span className={styles.check} aria-hidden="true">
                      ✓
                    </span>
                  )}
                </span>
                <span className={styles.body}>
                  <span className={styles.name}>{person.fullName}</span>
                  <span className={styles.details}>
                    {[person.jobTitle, person.department]
                      .filter(Boolean)
                      .join(' · ') || person.email}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className={styles.picker}>
      {selected.length > 0 && (
        <ul className={styles.chips} aria-label="Escolhidos">
          {selected.map((person) => (
            <li key={person.userId}>
              <button
                type="button"
                className={styles.chip}
                onClick={() => toggle(person)}
                aria-label={`Tirar ${person.fullName}`}
              >
                <Avatar
                  name={person.fullName}
                  size={28}
                  photoPath={person.avatarPath}
                />
                <span className={styles.chipName}>
                  {person.fullName.split(' ')[0]}
                </span>
                <span aria-hidden="true">✕</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className={styles.searchBox}
        role="search"
        onSubmit={(event) => event.preventDefault()}
      >
        <span aria-hidden="true">🔍</span>
        <input
          type="search"
          className={styles.input}
          placeholder="Buscar pelo nome"
          aria-label="Buscar colaboradores pelo nome"
          enterKeyHint="search"
          autoComplete="off"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        {text && (
          <button
            type="button"
            className={styles.clear}
            onClick={() => setText('')}
            aria-label="Limpar busca"
          >
            ✕
          </button>
        )}
      </form>
      {isFull && (
        <p className={styles.limit}>Limite de participantes atingido.</p>
      )}
      {renderResults()}
    </div>
  );
}
