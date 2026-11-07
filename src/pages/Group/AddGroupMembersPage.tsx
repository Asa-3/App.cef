import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { ColleaguePicker } from '@/components/group/ColleaguePicker';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/hooks/useAuth';
import { addGroupMembers, getGroupErrorMessage, GROUP_MAX_MEMBERS, listGroupMembers } from '@/services/groupService';
import type { Colleague } from '@/types';
import { groupInfoPath } from '@/app/routes';
import styles from './Group.module.css';

/** Administrador escolhe colaboradores para entrar no grupo. */
export function AddGroupMembersPage() {
  const { conversationId = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: members, error, isLoading, reload } = useAsync(() => listGroupMembers(conversationId), [conversationId]);
  const [selected, setSelected] = useState<Colleague[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();

  const memberIds = useMemo(() => new Set((members ?? []).map((member) => member.userId)), [members]);
  const isAdmin = (members ?? []).some((member) => member.userId === user?.id && member.role === 'admin');
  const room = GROUP_MAX_MEMBERS - memberIds.size;

  async function handleAdd() {
    setIsSaving(true);
    setSaveError(undefined);
    try {
      await addGroupMembers(conversationId, selected.map((person) => person.userId));
      navigate(groupInfoPath(conversationId), { replace: true });
    } catch (err) {
      setSaveError(getGroupErrorMessage(err));
      setIsSaving(false);
    }
  }

  function renderBody() {
    if (isLoading) return <LoadingState message="Carregando grupo..." />;
    if (error) return <ErrorState title="Erro ao carregar" error={getGroupErrorMessage(error)} onRetry={reload} />;
    // A tela só ajuda: quem garante a permissão é o servidor
    if (!isAdmin) {
      return <EmptyState icon="🔒" title="Sem permissão" description="Só administradores do grupo podem adicionar participantes." />;
    }
    if (room <= 0) {
      return <EmptyState icon="👥" title="Grupo cheio" description={`O limite é de ${GROUP_MAX_MEMBERS} participantes.`} />;
    }
    return (
      <>
        {saveError && (
          <div className={styles.padded}>
            <Alert variant="error">{saveError}</Alert>
          </div>
        )}
        <ColleaguePicker selected={selected} onChange={setSelected} excludeIds={memberIds} maxSelectable={room} />
      </>
    );
  }

  const count = selected.length;

  return (
    <div className={styles.screen}>
      <ScreenHeader fallbackTo={groupInfoPath(conversationId)}>
        <div className={styles.headerText}>
          <h1 className={styles.headerTitle}>Adicionar participantes</h1>
          <span className={styles.headerSub}>
            {count === 0 ? 'Escolha quem vai entrar' : `${count} ${count === 1 ? 'escolhido' : 'escolhidos'}`}
          </span>
        </div>
      </ScreenHeader>
      <main className={styles.body}>{renderBody()}</main>
      {isAdmin && room > 0 && (
        <footer className={styles.footer}>
          <Button fullWidth disabled={count === 0} isLoading={isSaving} onClick={handleAdd}>
            Adicionar{count > 0 ? ` (${count})` : ''}
          </Button>
        </footer>
      )}
    </div>
  );
}
