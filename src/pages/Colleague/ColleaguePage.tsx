import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAsync } from '@/hooks/useAsync';
import { getColleague, getColleagueErrorMessage, startDirectConversation } from '@/services/colleagueService';
import { formatPhone } from '@/utils/format';
import { tintFor } from '@/utils/visual';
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
          <span className={styles.photo} style={{ background: tintFor(person.fullName) }}>
            <Avatar name={person.fullName} size={112} photoPath={person.avatarPath} />
          </span>
          <h2 className={styles.name}>{person.fullName}</h2>
          {role && <p className={styles.role}>{role}</p>}
          {!person.isActive && <span className={styles.inactive}>Colaborador desativado</span>}
        </div>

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
    </div>
  );
}
