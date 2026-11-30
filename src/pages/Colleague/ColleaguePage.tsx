import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/hooks/useAuth';
import { useContactNames } from '@/hooks/useContactNames';
import {
  COLLEAGUE_NAME_MAX,
  COLLEAGUE_NAME_MIN,
  amIAppAdmin,
  getColleague,
  getColleagueErrorMessage,
  getRenameErrorMessage,
  normalizeColleagueName,
  startDirectConversation,
  updateColleagueName,
} from '@/services/colleagueService';
import { CONTACT_NAME_MAX, getContactNameErrorMessage } from '@/services/contactNameService';
import { formatPhone } from '@/utils/format';
import { tintFor } from '@/utils/visual';
import { conversationPath, ROUTES } from '@/app/routes';
import styles from './ColleaguePage.module.css';

/**
 * Perfil de um colega, com o botão para iniciar (ou retomar) a conversa.
 * Cada pessoa pode dar um nome ao contato (só ela vê); administradores do app mudam o nome oficial.
 */
export function ColleaguePage() {
  const { userId = '' } = useParams();
  const navigate = useNavigate();
  const { data: person, error, isLoading, reload } = useAsync(() => getColleague(userId), [userId]);
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState<string>();

  // Nomes: "contact" = nome que EU dou ao contato (só eu vejo);
  // "official" = nome oficial, só administradores do app (o servidor confere de novo)
  const { user } = useAuth();
  const { nicknameOf, setContactName } = useContactNames();
  const { data: isAdmin } = useAsync(() => amIAppAdmin(), []);
  const [savedOfficialName, setSavedOfficialName] = useState<string>();
  const [editing, setEditing] = useState<'contact' | 'official' | null>(null);
  const [nameDraft, setNameDraft] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);
  const [renameError, setRenameError] = useState<string>();
  const [doneMessage, setDoneMessage] = useState<string>();
  const isSavingNameRef = useRef(false);
  isSavingNameRef.current = isSavingName;

  useEffect(() => {
    setSavedOfficialName(undefined);
    setEditing(null);
    setDoneMessage(undefined);
  }, [userId]);

  const isMe = userId === user?.id;
  const officialName = savedOfficialName ?? person?.fullName ?? '';
  const nickname = nicknameOf(userId);
  const displayName = nickname ?? officialName;
  const cleanDraft = normalizeColleagueName(nameDraft);
  const canSaveName =
    editing === 'contact'
      ? cleanDraft.length <= CONTACT_NAME_MAX &&
        (nickname ? cleanDraft !== nickname : cleanDraft !== '' && cleanDraft !== officialName)
      : cleanDraft.length >= COLLEAGUE_NAME_MIN && cleanDraft !== officialName;

  function openEditor(mode: 'contact' | 'official') {
    setNameDraft(mode === 'contact' ? (nickname ?? officialName) : officialName);
    setRenameError(undefined);
    setDoneMessage(undefined);
    setEditing(mode);
  }

  function closeEditor() {
    if (isSavingNameRef.current) return;
    setEditing(null);
  }

  async function handleSaveName(event: FormEvent) {
    event.preventDefault();
    if (isSavingName || !canSaveName || !editing) return;
    setIsSavingName(true);
    setRenameError(undefined);
    try {
      if (editing === 'contact') {
        await setContactName(userId, cleanDraft);
        setDoneMessage(cleanDraft ? 'Nome do contato salvo. Só você vê esse nome.' : 'Nome do contato removido. Voltou o nome oficial.');
      } else {
        setSavedOfficialName(await updateColleagueName(userId, nameDraft));
        setDoneMessage('Nome oficial atualizado. Todos já veem o nome novo.');
      }
      setEditing(null);
    } catch (err) {
      setRenameError(editing === 'contact' ? getContactNameErrorMessage(err) : getRenameErrorMessage(err));
    } finally {
      setIsSavingName(false);
    }
  }

  // Janela aberta: Esc fecha e a tela atrás não rola
  const isEditorOpen = editing !== null;
  useEffect(() => {
    if (!isEditorOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSavingNameRef.current) setEditing(null);
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [isEditorOpen]);

  async function handleStartConversation() {
    setIsStarting(true);
    setStartError(undefined);
    try {
      const conversationId = await startDirectConversation(userId);
      navigate(conversationPath(conversationId));
    } catch (err) {
      setStartError(getColleagueErrorMessage(err));
      setIsStarting(false);
    }
  }

  function renderBody() {
    if (isLoading) return <LoadingState message="Carregando perfil..." />;
    if (error) return <ErrorState title="Erro ao carregar" error={getColleagueErrorMessage(error)} onRetry={reload} />;
    if (!person) {
      return <EmptyState icon="🔎" title="Colaborador não encontrado" description="Esta pessoa não existe ou não está mais disponível." />;
    }

    const role = [person.jobTitle, person.department].filter(Boolean).join(' · ');
    const stats: Array<{ icon: IconName; label: string; value: string | null }> = [
      { icon: 'building', label: 'Setor', value: person.department },
      { icon: 'briefcase', label: 'Cargo', value: person.jobTitle },
      { icon: 'cake', label: 'Aniversário', value: person.birthday },
    ];
    const contacts: Array<{ icon: IconName; label: string; value: string; href: string }> = [
      { icon: 'mail', label: 'E-mail', value: person.email, href: `mailto:${person.email}` },
      ...(person.phone ? [{ icon: 'phone' as const, label: 'Telefone', value: formatPhone(person.phone), href: `tel:${person.phone}` }] : []),
    ];

    return (
      <>
        <div className={styles.hero}>
          <span className={styles.photo} style={{ background: tintFor(displayName) }}>
            <Avatar name={displayName} size={112} photoPath={person.avatarPath} />
          </span>
          <h2 className={styles.name}>{displayName}</h2>
          {nickname && <p className={styles.officialName}>Nome oficial: {officialName}</p>}
          {role && <p className={styles.role}>{role}</p>}
          {!person.isActive && <span className={styles.inactive}>Colaborador desativado</span>}
          {!isMe && (
            <div className={styles.renameActions}>
              <button type="button" className={styles.renameButton} onClick={() => openEditor('contact')}>
                <Icon name="pencil" size={16} /> {nickname ? 'Editar nome do contato' : 'Dar nome ao contato'}
              </button>
              {isAdmin && (
                <button type="button" className={styles.renameButton} onClick={() => openEditor('official')}>
                  <Icon name="user" size={16} /> Mudar nome oficial
                </button>
              )}
            </div>
          )}
        </div>

        {doneMessage && (
          <div role="status">
            <Alert variant="success">{doneMessage}</Alert>
          </div>
        )}

        {/* Blocos de informação (como "Pacientes / Experiência / Nota" na referência) */}
        <ul className={styles.stats}>
          {stats.map((stat) => (
            <li key={stat.label} className={styles.stat}>
              <span className={styles.statIcon}>
                <Icon name={stat.icon} size={20} />
              </span>
              <span className={styles.statValue}>{stat.value || '—'}</span>
              <span className={styles.statLabel}>{stat.label}</span>
            </li>
          ))}
        </ul>

        {person.bio && (
          <section className={styles.card}>
            <h3 className={styles.cardTitle}>Recado</h3>
            <p className={styles.bio}>“{person.bio}”</p>
          </section>
        )}

        <section className={styles.card}>
          <h3 className={styles.cardTitle}>Contato</h3>
          <ul className={styles.contacts}>
            {contacts.map((contact) => (
              <li key={contact.label}>
                <a href={contact.href} className={styles.contact}>
                  <span className={styles.contactIcon}>
                    <Icon name={contact.icon} size={20} />
                  </span>
                  <span className={styles.contactBody}>
                    <span className={styles.contactLabel}>{contact.label}</span>
                    <span className={styles.contactValue}>{contact.value}</span>
                  </span>
                  <Icon name="chevronRight" size={18} />
                </a>
              </li>
            ))}
          </ul>
        </section>

        {/* Botão fixo no rodapé, sempre ao alcance do polegar */}
        {person.isActive && (
          <div className={styles.cta}>
            {startError && <Alert variant="error">{startError}</Alert>}
            <Button fullWidth isLoading={isStarting} onClick={handleStartConversation}>
              <Icon name="chat" size={20} /> Enviar mensagem
            </Button>
          </div>
        )}
      </>
    );
  }

  return (
    <div className={styles.screen}>
      <ScreenHeader fallbackTo={ROUTES.people}>
        <h1 className={styles.headerTitle}>Perfil</h1>
      </ScreenHeader>
      <main className={styles.body}>{renderBody()}</main>

      {/* Nome do contato ou nome oficial (janela no alto da tela, longe do teclado) */}
      {editing && person && (
        <div className={styles.sheetBackdrop} onClick={closeEditor}>
          <form
            className={styles.sheet}
            role="dialog"
            aria-modal="true"
            aria-labelledby="rename-title"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveName}
          >
            <h2 id="rename-title" className={styles.sheetTitle}>
              {editing === 'contact' ? 'Nome do contato' : 'Mudar nome oficial'}
            </h2>
            <TextField
              label={editing === 'contact' ? 'Como você quer ver este colega' : 'Nome completo'}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              maxLength={editing === 'contact' ? CONTACT_NAME_MAX : COLLEAGUE_NAME_MAX}
              autoComplete="off"
              autoCapitalize="words"
              enterKeyHint="done"
              autoFocus
              hint={
                editing === 'contact'
                  ? `Só você vê esse nome. Nome oficial: ${officialName}. Deixe vazio para voltar ao oficial.`
                  : 'Todos vão ver o nome novo. A troca fica registrada.'
              }
            />
            {renameError && <Alert variant="error">{renameError}</Alert>}
            <div className={styles.sheetActions}>
              <Button type="button" variant="secondary" fullWidth onClick={closeEditor} disabled={isSavingName}>
                Cancelar
              </Button>
              <Button type="submit" fullWidth isLoading={isSavingName} disabled={!canSaveName}>
                Salvar
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
