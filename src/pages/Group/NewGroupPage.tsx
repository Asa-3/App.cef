import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { ColleaguePicker } from '@/components/group/ColleaguePicker';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import {
  createGroup,
  getGroupErrorMessage,
  GROUP_MAX_MEMBERS,
  GROUP_TITLE_MAX_LENGTH,
  validateGroupTitle,
} from '@/services/groupService';
import type { Colleague } from '@/types';
import { conversationPath, ROUTES } from '@/app/routes';
import styles from './Group.module.css';

/** Novo grupo em 2 passos: escolher participantes e dar um nome. */
export function NewGroupPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<'pick' | 'name'>('pick');
  const [selected, setSelected] = useState<Colleague[]>([]);
  const [title, setTitle] = useState('');
  const [titleError, setTitleError] = useState<string>();
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string>();

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    const problem = validateGroupTitle(title);
    setTitleError(problem ?? undefined);
    if (problem || isCreating) return;

    setIsCreating(true);
    setCreateError(undefined);
    try {
      const conversationId = await createGroup(title, selected.map((person) => person.userId));
      navigate(conversationPath(conversationId), { replace: true });
    } catch (err) {
      setCreateError(getGroupErrorMessage(err));
      setIsCreating(false);
    }
  }

  const count = selected.length;
  const countText = count === 0 ? 'Escolha os participantes' : `${count} ${count === 1 ? 'escolhido' : 'escolhidos'}`;

  return (
    <div className={styles.screen}>
      <ScreenHeader fallbackTo={ROUTES.messages}>
        <div className={styles.headerText}>
          <h1 className={styles.headerTitle}>{step === 'pick' ? 'Novo grupo' : 'Nome do grupo'}</h1>
          <span className={styles.headerSub}>{step === 'pick' ? countText : `${count + 1} participantes com você`}</span>
        </div>
      </ScreenHeader>

      <main className={styles.body}>
        {step === 'pick' ? (
          <ColleaguePicker selected={selected} onChange={setSelected} maxSelectable={GROUP_MAX_MEMBERS - 1} />
        ) : (
          <form id="novo-grupo" className={styles.padded} onSubmit={handleCreate} noValidate>
            <TextField
              label="Nome do grupo"
              placeholder="Ex.: Equipe Comercial"
              maxLength={GROUP_TITLE_MAX_LENGTH}
              autoFocus
              value={title}
              error={titleError}
              hint={`${title.trim().length}/${GROUP_TITLE_MAX_LENGTH}`}
              onChange={(e) => setTitle(e.target.value)}
            />
            {createError && <Alert variant="error">{createError}</Alert>}
            <h2 className={`${styles.sectionTitle} ${styles.flush}`}>
              Participantes
            </h2>
            <ul className={styles.list}>
              {selected.map((person) => (
                <li key={person.userId} className={`${styles.member} ${styles.flush}`}>
                  <Avatar name={person.fullName} size={40} photoPath={person.avatarPath} />
                  <div className={styles.memberBody}>
                    <span className={styles.memberName}>{person.fullName}</span>
                    <span className={styles.memberDetails}>
                      {[person.jobTitle, person.department].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </form>
        )}
      </main>

      <footer className={styles.footer}>
        {step === 'pick' ? (
          <Button fullWidth disabled={count === 0} onClick={() => setStep('name')}>
            Avançar{count > 0 ? ` (${count})` : ''}
          </Button>
        ) : (
          <div className={styles.renameActions}>
            <Button variant="secondary" type="button" onClick={() => setStep('pick')} disabled={isCreating}>
              Voltar
            </Button>
            <Button type="submit" form="novo-grupo" isLoading={isCreating}>
              Criar grupo
            </Button>
          </div>
        )}
      </footer>
    </div>
  );
}
