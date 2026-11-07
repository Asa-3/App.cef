import { useState, type FormEvent } from 'react';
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
  GROUP_MAX_MEMBERS,
  GROUP_TITLE_MAX_LENGTH,
  leaveGroup,
  listGroupMembers,
  removeGroupMember,
  renameGroup,
  setGroupAdmin,
  validateGroupTitle,
} from '@/services/groupService';
import type { GroupMember } from '@/types';
import { colleaguePath, conversationPath, groupAddMembersPath, ROUTES } from '@/app/routes';
import styles from './Group.module.css';

async function loadGroup(conversationId: string) {
  const [conversation, members] = await Promise.all([getConversation(conversationId), listGroupMembers(conversationId)]);
  // Não existe, não é grupo ou você não participa: tratado como indisponível
  if (!conversation || conversation.type !== 'group' || members.length === 0) return null;
  return { conversation, members };
}

/** Dados do grupo: nome, participantes e ações de administrador. */
export function GroupInfoPage() {
  const { conversationId = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, error, isLoading, reload } = useAsync(() => loadGroup(conversationId), [conversationId]);

  const [openMemberId, setOpenMemberId] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string>();
  const [isRenaming, setIsRenaming] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [titleError, setTitleError] = useState<string>();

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

    const { conversation, members } = data;
    const me = members.find((member) => member.userId === user?.id);
    const isAdmin = me?.role === 'admin';
    const adminCount = members.filter((member) => member.role === 'admin').length;

    function handleRename(event: FormEvent) {
      event.preventDefault();
      const problem = validateGroupTitle(newTitle);
      setTitleError(problem ?? undefined);
      if (problem) return;
      void run('rename', () => renameGroup(conversationId, newTitle), () => {
        setIsRenaming(false);
        reload();
      });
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
          <Avatar name={conversation.title} size={96} />
          {isRenaming ? (
            <form className={styles.renameForm} onSubmit={handleRename} noValidate>
              <TextField
                label="Nome do grupo"
                maxLength={GROUP_TITLE_MAX_LENGTH}
                autoFocus
                value={newTitle}
                error={titleError}
                onChange={(e) => setNewTitle(e.target.value)}
              />
              <div className={styles.renameActions}>
                <Button variant="secondary" type="button" onClick={() => setIsRenaming(false)} disabled={busy === 'rename'}>
                  Cancelar
                </Button>
                <Button type="submit" isLoading={busy === 'rename'}>
                  Salvar
                </Button>
              </div>
            </form>
          ) : (
            <>
              <h2 className={styles.groupName}>{conversation.title}</h2>
              <p className={styles.heroSub}>
                Grupo · {members.length} {members.length === 1 ? 'participante' : 'participantes'}
              </p>
              {isAdmin && (
                <button
                  type="button"
                  className={styles.linkButton}
                  onClick={() => {
                    setNewTitle(conversation.title);
                    setTitleError(undefined);
                    setIsRenaming(true);
                  }}
                >
                  ✏️ Mudar nome
                </button>
              )}
            </>
          )}
        </section>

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
