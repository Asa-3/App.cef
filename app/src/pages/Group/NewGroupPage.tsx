import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { ColleaguePicker } from '@/components/group/ColleaguePicker';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import {
  createGroup,
  getGroupErrorMessage,
  GROUP_MAX_MEMBERS,
  GROUP_TITLE_MAX_LENGTH,
  uploadGroupAvatar,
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  // Prévia local da foto escolhida (liberada da memória ao trocar ou sair)
  const photoPreview = useMemo(() => (photoFile ? URL.createObjectURL(photoFile) : null), [photoFile]);
  useEffect(
    () => () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    },
    [photoPreview],
  );

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    const problem = validateGroupTitle(title);
    setTitleError(problem ?? undefined);
    if (problem || isCreating) return;

    setIsCreating(true);
    setCreateError(undefined);
    try {
      const conversationId = await createGroup(title, selected.map((person) => person.userId));
      // A foto vai depois de criar (quem cria já é administrador). Se falhar, o grupo
      // continua criado e a foto pode ser colocada depois em "Dados do grupo".
      if (photoFile) await uploadGroupAvatar(conversationId, photoFile, null).catch(() => undefined);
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
      <ScreenHeader
        fallbackTo={ROUTES.messages}
        // No 2º passo, voltar retorna à escolha de participantes (sem perder quem foi marcado)
        onBack={step === 'name' && !isCreating ? () => setStep('pick') : undefined}
      >
        <div className={styles.headerText}>
          <h1 className={styles.headerTitle}>Novo grupo</h1>
          <span className={styles.headerSub}>{step === 'pick' ? countText : `Dê um nome · ${count + 1} participantes com você`}</span>
        </div>
      </ScreenHeader>

      <main className={styles.body}>
        {step === 'pick' ? (
          <ColleaguePicker selected={selected} onChange={setSelected} maxSelectable={GROUP_MAX_MEMBERS - 1} />
        ) : (
          <form id="novo-grupo" className={styles.padded} onSubmit={handleCreate} noValidate>
            {/* Foto opcional, como no WhatsApp: toque no círculo para escolher */}
            <div className={styles.newGroupPhoto}>
              <button
                type="button"
                className={styles.newGroupPhotoButton}
                onClick={() => fileInputRef.current?.click()}
                disabled={isCreating}
                aria-label={photoFile ? 'Trocar foto do grupo' : 'Adicionar foto do grupo'}
              >
                {photoPreview ? (
                  <img src={photoPreview} alt="" className={styles.newGroupPhotoImg} />
                ) : (
                  <span aria-hidden="true">📷</span>
                )}
              </button>
              <span className={styles.hint}>{photoFile ? 'Toque para trocar a foto' : 'Adicionar foto (opcional)'}</span>
              {photoFile && (
                <button type="button" className={styles.textButton} onClick={() => setPhotoFile(null)} disabled={isCreating}>
                  Tirar foto
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className={styles.fileInput}
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) setPhotoFile(file);
                }}
              />
            </div>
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

      {/* Botão redondo como no WhatsApp: → para avançar, ✓ para criar */}
      {step === 'pick' ? (
        count > 0 && (
          <button type="button" className={styles.fab} onClick={() => setStep('name')} aria-label={`Avançar com ${count} escolhidos`}>
            <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
              <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )
      ) : (
        <button type="submit" form="novo-grupo" className={styles.fab} disabled={isCreating} aria-label="Criar grupo">
          {isCreating ? (
            <span className={styles.fabSpinner} aria-hidden="true" />
          ) : (
            <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      )}
    </div>
  );
}
