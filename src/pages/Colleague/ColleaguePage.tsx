import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAsync } from '@/hooks/useAsync';
import { getColleague, getColleagueErrorMessage, startDirectConversation } from '@/services/colleagueService';
import { formatPhone } from '@/utils/format';
import { conversationPath, ROUTES } from '@/app/routes';
import styles from './ColleaguePage.module.css';

/** Perfil de um colega, com o botão para iniciar (ou retomar) a conversa. */
export function ColleaguePage() {
  const { userId = '' } = useParams();
  const navigate = useNavigate();
  const { data: person, error, isLoading, reload } = useAsync(() => getColleague(userId), [userId]);
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState<string>();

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

    const rows: Array<{ icon: string; label: string; value: string | null; href?: string }> = [
      { icon: '💼', label: 'Cargo', value: person.jobTitle },
      { icon: '🏢', label: 'Setor', value: person.department },
      { icon: '✉️', label: 'E-mail', value: person.email, href: `mailto:${person.email}` },
      {
        icon: '📞',
        label: 'Telefone',
        value: person.phone ? formatPhone(person.phone) : null,
        href: person.phone ? `tel:${person.phone}` : undefined,
      },
      { icon: '🎂', label: 'Aniversário', value: person.birthday },
    ];

    return (
      <>
        <div className={styles.hero}>
          <Avatar name={person.fullName} size={120} photoPath={person.avatarPath} />
          <h2 className={styles.name}>{person.fullName}</h2>
          {person.bio && <p className={styles.bio}>“{person.bio}”</p>}
          {!person.isActive && <span className={styles.inactive}>Colaborador desativado</span>}
        </div>

        {person.isActive && (
          <div className={styles.cta}>
            {startError && <Alert variant="error">{startError}</Alert>}
            <Button fullWidth isLoading={isStarting} onClick={handleStartConversation}>
              💬 Enviar mensagem
            </Button>
          </div>
        )}

        <dl className={styles.card}>
          {rows
            .filter((row) => row.value)
            .map((row) => (
              <div key={row.label} className={styles.row}>
                <span className={styles.rowIcon} aria-hidden="true">
                  {row.icon}
                </span>
                <div className={styles.rowBody}>
                  <dt>{row.label}</dt>
                  <dd>{row.href ? <a href={row.href}>{row.value}</a> : row.value}</dd>
                </div>
              </div>
            ))}
        </dl>
      </>
    );
  }

  return (
    <div className={styles.screen}>
      <ScreenHeader fallbackTo={ROUTES.people}>
        <h1 className={styles.headerTitle}>Perfil</h1>
      </ScreenHeader>
      <main className={styles.body}>{renderBody()}</main>
    </div>
  );
}
