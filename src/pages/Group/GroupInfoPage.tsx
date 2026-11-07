import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/hooks/useAuth';
import { getConversation } from '@/services/conversationService';
import {
  getGroupErrorMessage,
  getGroupInfo,
  GROUP_DESCRIPTION_MAX_LENGTH,
  GROUP_MAX_MEMBERS,
  GROUP_TITLE_MAX_LENGTH,
  leaveGroup,
  listGroupMembers,
  removeGroupAvatar,
  removeGroupMember,
  setGroupAdmin,
  updateGroupDetails,
  uploadGroupAvatar,
  validateGroupDescription,
  validateGroupTitle,
  type GroupInfo,
} from '@/services/groupService';
import type { GroupMember } from '@/types';
import { colleaguePath, conversationPath, groupAddMembersPath, ROUTES } from '@/app/routes';
import styles from './Group.module.css';

/** Dados do grupo. Enquanto o script de "dados do grupo" não roda no banco, usa só o nome. */
async function loadInfo(conversationId: string): Promise<GroupInfo | null> {
  try {
    return await getGroupInfo(conversationId);
  } catch (err) {
    if ((err as { code?: string }).code !== 'PGRST202') throw err;
    const conversation = await getConversation(conversationId);
    if (!conversation || conversation.type !== 'group') return null;
    return { title: conversation.title, description: null, avatarPath: null, createdAt: null, createdByName: null };
  }
}

async function loadGroup(conversationId: string) {
  const [info, members] = await Promise.all([loadInfo(conversationId), listGroupMembers(conversationId)]);
  // Não existe, não é grupo ou você não participa: tratado como indisponível
  if (!info || members.length === 0) return null;
  return { info, members };
}

/** Dados do grupo: foto, nome, descrição, participantes e ações de administrador. */
export function GroupInfoPage() {
  const { conversationId = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, error, isLoading, reload } = useAsync(() => loadGroup(conversationId), [conversationId]);

  const [openMemberId, setOpenMemberId] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string>();
  const [isEditing, setIsEditing] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [titleError, setTitleError] = useState<string>();
  const [descriptionError, setDescriptionError] = useState<string>();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  // Libera a prévia da foto da memória
  useEffect(
    () => () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    },
    [photoPreview],
  );

  /** Executa uma ação, mostra o erro do servidor se falhar e recarrega os dados. */
  async function run(key: string, action: () => Promise<unknown>, after?: () => void) {
    setBusy(key);
    setActionError(undefined);
    try {
      await action();
      setOpenMemberId(null);
      if (after) after();
      else reload();
    } catch (err) {
      setActionError(getGroupErrorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  function renderBody() {
    if (isLoading && !data) return <LoadingState message="Carregando grupo..." />;
    if (error) return <ErrorState title="Erro ao carregar" error={getGroupErrorMessage(error)} onRetry={reload} />;
    if (!data) {
      return <EmptyState icon="🔒" title="Grupo indisponível" description="Este grupo não existe ou você não participa mais dele." />;
    }

    const { info, members } = data;
    const me = members.find((member) => member.userId === user?.id);
    const isAdmin = me?.role === 'admin';
    const adminCount = members.filter((member) => member.role === 'admin').length;

    function startEditing() {
      setNewTitle(info.title);
      setNewDescription(info.description ?? '');
      setTitleError(undefined);
      setDescriptionError(undefined);
      setIsEditing(true);
    }

    function handleSaveDetails(event: FormEvent) {
      event.preventDefault();
      const titleProblem = validateGroupTitle(newTitle);
      const descriptionProblem = validateGroupDescription(newDescription);
      setTitleError(titleProblem ?? undefined);
      setDescriptionError(descriptionProblem ?? undefined);
      if (titleProblem || descriptionProblem) return;
      void run('details', () => updateGroupDetails(conversationId, newTitle, newDescription), () => {
        setIsEditing(false);
        reload();
      });
    }

    async function handlePhotoChosen(event: ChangeEvent<HTMLInputElement>) {
      const file = event.target.files?.[0];
      event.target.value = ''; // permite escolher a mesma foto de novo
      if (!file) return;
      setPhotoPreview(URL.createObjectURL(file)); // mostra na hora, antes de terminar o envio
      await run('photo', () => uploadGroupAvatar(conversationId, file, info.avatarPath));
      setPhotoPreview(null);
    }

    function handleRemovePhoto() {
      if (!window.confirm('Remover a foto do grupo?')) return;
      void run('photo', () => removeGroupAvatar(conversationId, info.avatarPath));
    }

    function handleRemove(member: GroupMember) {
      if (!window.confirm(`Remover ${member.fullName} do grupo?`)) return;
      void run(`remove:${member.userId}`, () => removeGroupMember(conversationId, member.userId));
    }

    function handleToggleAdmin(member: GroupMember) {
      const makeAdmin = member.role !== 'admin';
      void run(`role:${member.userId}`, () => setGroupAdmin(conversationId, member.userId, makeAdmin));
    }

    function handleLeave() {
      const warning =
        isAdmin && adminCount === 1 && members.length > 1
          ? 'Você é o único administrador. Ao sair, o participante mais antigo vira administrador. Sair do grupo?'
          : 'Sair do grupo? Você deixa de ver as mensagens dele.';
      if (!window.confirm(warning)) return;
      void run('leave', () => leaveGroup(conversationId), () => navigate(ROUTES.messages, { replace: true }));
    }

    return (
      <>
        <section className={styles.hero}>
          <div className={styles.photoWrapper}>
            <Avatar name={info.title} size={104} photoPath={info.avatarPath} photoUrl={photoPreview} photoBucket="group-avatars" />
            {isAdmin && (
              <>
                <button
                  type="button"
                  className={styles.photoButton}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={busy !== null}
                  aria-label={info.avatarPath ? 'Trocar foto do grupo' : 'Adicionar foto do grupo'}
                >
                  {busy === 'photo' ? <span className={styles.photoSpinner} aria-hidden="true" /> : '📷'}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className={styles.fileInput}
                  onChange={handlePhotoChosen}
                  tabIndex={-1}
                  aria-hidden="true"
                />
              </>
            )}
          </div>

          {isEditing ? (
            <form className={styles.renameForm} onSubmit={handleSaveDetails} noValidate>
              <TextField
                label="Nome do grupo"
                maxLength={GROUP_TITLE_MAX_LENGTH}
                autoFocus
                value={newTitle}
                error={titleError}
                hint={`${newTitle.trim().length}/${GROUP_TITLE_MAX_LENGTH}`}
                onChange={(e) => setNewTitle(e.target.value)}
              />
              <label className={styles.textareaLabel} htmlFor="descricao-grupo">
                Descrição <span className={styles.optional}>(opcional)</span>
              </label>
              <textarea
                id="descricao-grupo"
                className={styles.textarea}
                rows={4}
                maxLength={GROUP_DESCRIPTION_MAX_LENGTH}
                placeholder="Para que serve este grupo?"
                value={newDescription}
                aria-invalid={Boolean(descriptionError)}
                onChange={(e) => setNewDescription(e.target.value)}
              />
              {descriptionError ? (
                <span className={styles.fieldError} role="alert">
                  {descriptionError}
                </span>
              ) : (
                <span className={styles.counter}>
                  {newDescription.trim().length}/{GROUP_DESCRIPTION_MAX_LENGTH}
                </span>
              )}
              <div className={styles.renameActions}>
                <Button variant="secondary" type="button" onClick={() => setIsEditing(false)} disabled={busy === 'details'}>
                  Cancelar
                </Button>
                <Button type="submit" isLoading={busy === 'details'}>
                  Salvar
                </Button>
              </div>
            </form>
          ) : (
            <>
              <h2 className={styles.groupName}>{info.title}</h2>
              <p className={styles.heroSub}>
                Grupo · {members.length} {members.length === 1 ? 'participante' : 'participantes'}
              </p>
              {isAdmin && (
                <div className={styles.heroActions}>
                  <button
                    type="button"
                    className={styles.linkButton}
                    onClick={() => fileInputRef.current?.click()}
                    disabled={busy !== null}
                  >
                    📷 {info.avatarPath ? 'Trocar foto' : 'Adicionar foto'}
                  </button>
                  <button type="button" className={styles.linkButton} onClick={startEditing}>
                    ✏️ Editar nome e descrição
                  </button>
                  {info.avatarPath && (
                    <button type="button" className={styles.linkButton} onClick={handleRemovePhoto} disabled={busy !== null}>
                      🗑️ Remover foto
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </section>

        {!isEditing && (
          <section className={styles.descriptionCard} aria-label="Descrição do grupo">
            {info.description ? (
              <p className={styles.descriptionText}>{info.description}</p>
            ) : (
              <p className={styles.descriptionEmpty}>
                {isAdmin ? 'Sem descrição. Toque em “Editar nome e descrição” para adicionar.' : 'Sem descrição.'}
              </p>
            )}
            {info.createdByName && info.createdAt && (
              <p className={styles.createdBy}>
                Criado por {info.createdByName} em {new Date(info.createdAt).toLocaleDateString('pt-BR')}
              </p>
            )}
          </section>
        )}

        {actionError && (
          <div className={styles.padded}>
            <Alert variant="error">{actionError}</Alert>
          </div>
        )}

        <section aria-labelledby="participantes">
          <h2 id="participantes" className={styles.sectionTitle}>
            Participantes
          </h2>

          {isAdmin && members.length < GROUP_MAX_MEMBERS && (
            <Link to={groupAddMembersPath(conversationId)} className={styles.addRow}>
              <span className={styles.addIcon} aria-hidden="true">
                +
              </span>
              Adicionar participantes
            </Link>
          )}

          <ul className={styles.list}>
            {members.map((member) => {
              const isMe = member.userId === user?.id;
              const isOpen = openMemberId === member.userId;
              return (
                <li key={member.userId}>
                  <div className={styles.member}>
                    <Link to={isMe ? ROUTES.profile : colleaguePath(member.userId)} className={styles.memberMain}>
                      <Avatar name={member.fullName} size={46} photoPath={member.avatarPath} />
                      <span className={styles.memberBody}>
                        <span className={styles.memberName}>{isMe ? 'Você' : member.fullName}</span>
                        <span className={styles.memberDetails}>
                          {!member.isActive
                            ? 'Colaborador desativado'
                            : [member.jobTitle, member.department].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                    </Link>
                    {member.role === 'admin' && <span className={styles.adminTag}>Admin</span>}
                    {isAdmin && !isMe && (
                      <button
                        type="button"
                        className={styles.moreButton}
                        aria-expanded={isOpen}
                        aria-label={`Opções para ${member.fullName}`}
                        onClick={() => setOpenMemberId(isOpen ? null : member.userId)}
                      >
                        ⋯
                      </button>
                    )}
                  </div>
                  {isOpen && (
                    <div className={styles.memberActions}>
                      <button
                        type="button"
                        className={styles.actionChip}
                        disabled={busy !== null}
                        onClick={() => handleToggleAdmin(member)}
                      >
                        {member.role === 'admin' ? 'Tirar de administrador' : 'Tornar administrador'}
                      </button>
                      <button
                        type="button"
                        className={`${styles.actionChip} ${styles.danger}`}
                        disabled={busy !== null}
                        onClick={() => handleRemove(member)}
                      >
                        Remover do grupo
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <button type="button" className={styles.leaveButton} onClick={handleLeave} disabled={busy !== null}>
          {busy === 'leave' ? 'Saindo...' : '🚪 Sair do grupo'}
        </button>
      </>
    );
  }

  return (
    <div className={styles.screen}>
      <ScreenHeader fallbackTo={conversationPath(conversationId)}>
        <h1 className={styles.headerTitle}>Dados do grupo</h1>
      </ScreenHeader>
      <main className={styles.body}>{renderBody()}</main>
    </div>
  );
}
