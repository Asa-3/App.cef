import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/Icon';
import { EmptyState, ErrorState, LoadingState } from '@/components/feedback';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/hooks/useAuth';
import { useConversationList } from '@/hooks/useConversationList';
import { listColleagueFilters, searchColleagues } from '@/services/colleagueService';
import { calculateAge, formatMessageDate } from '@/utils/format';
import { departmentIcon, tintFor } from '@/utils/visual';
import { colleaguePath, conversationPath, ROUTES } from '@/app/routes';
import styles from './Home.module.css';

const RECENT_LIMIT = 3;
const COLLEAGUES_LIMIT = 10;

/** Perfil incompleto: sem data de nascimento ou com o nome igual ao começo do e-mail. */
function isProfileIncomplete(
  fullName?: string,
  email?: string,
  birthDate?: string | null,
): boolean {
  if (!fullName) return true;
  return !birthDate || fullName === email?.split('@')[0];
}

function isBirthdayToday(birthDate: string): boolean {
  const [, month, day] = birthDate.split('-').map(Number);
  const today = new Date();
  return today.getMonth() + 1 === month && today.getDate() === day;
}

/** Título de seção com o link "Ver todos" à direita. */
function Section({
  title,
  to,
  linkLabel,
  children,
}: {
  title: string;
  to: string;
  linkLabel: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>{title}</h2>
        <Link className={styles.sectionLink} to={to}>
          {linkLabel}
          <Icon name="chevronRight" size={16} />
        </Link>
      </div>
      {children}
    </section>
  );
}

export function HomePage() {
  const { user, profile } = useAuth();
  const conversations = useConversationList();
  const colleagues = useAsync(() => searchColleagues('', {}), []);
  const filters = useAsync(listColleagueFilters, []);
  const recent = conversations.items.slice(0, RECENT_LIMIT);
  const featuredColleagues = colleagues.data?.slice(0, COLLEAGUES_LIMIT) ?? [];
  const birthdayToday = Boolean(
    profile?.birthDate && isBirthdayToday(profile.birthDate),
  );
  const age = profile?.birthDate ? calculateAge(profile.birthDate) : null;
  const profileIncomplete = isProfileIncomplete(
    profile?.fullName,
    user?.email,
    profile?.birthDate,
  );

  return (
    <div className={styles.page}>
      {profileIncomplete && (
        <Link to={ROUTES.profile} className={styles.profileNotice}>
          <span className={styles.noticeIcon} aria-hidden="true">✨</span>
          <span>
            <strong>Complete seu perfil</strong>
            <small>Adicione suas informações para facilitar o contato.</small>
          </span>
          <Icon name="chevronRight" size={18} />
        </Link>
      )}

      {birthdayToday && (
        <section className={styles.birthdayCard}>
          <span className={styles.birthdayIcon} aria-hidden="true">🎂</span>
          <div>
            <strong>Feliz aniversário!</strong>
            <p>
              Que seu dia seja especial{age !== null ? ` — ${age} anos de histórias.` : '.'}
            </p>
          </div>
        </section>
      )}

      <div className={styles.quickActions}>
        <Link to={ROUTES.newChat} className={styles.quickAction}>
          <span className={styles.quickIcon}><Icon name="chat" size={22} /></span>
          <span>Nova conversa</span>
        </Link>
        <Link to={ROUTES.newGroup} className={styles.quickAction}>
          <span className={styles.quickIcon}><Icon name="group" size={22} /></span>
          <span>Novo grupo</span>
        </Link>
        <Link to={ROUTES.people} className={styles.quickAction}>
          <span className={styles.quickIcon}><Icon name="people" size={22} /></span>
          <span>Diretório</span>
        </Link>
      </div>

      <Section title="Conversas recentes" to={ROUTES.messages} linkLabel="Ver todas">
        {conversations.isLoading ? (
          <LoadingState message="Carregando conversas..." />
        ) : conversations.error ? (
          <ErrorState error={conversations.error} onRetry={conversations.refresh} />
        ) : recent.length === 0 ? (
          <EmptyState
            title="Sua caixa de entrada está vazia"
            description="Comece uma conversa com alguém da equipe."
            action={<Link className={styles.emptyLink} to={ROUTES.newChat}>Nova conversa</Link>}
          />
        ) : (
          <div className={styles.conversationList}>
            {recent.map((item) => {
              const preview = !item.lastMessageBody
                ? 'Nenhuma mensagem ainda'
                : item.lastSenderId === user?.id
                  ? `Você: ${item.lastMessageBody}`
                  : item.conversationType === 'group' && item.lastSenderName
                    ? `${item.lastSenderName.split(' ')[0]}: ${item.lastMessageBody}`
                    : item.lastMessageBody;

              return (
                <Link
                  key={item.conversationId}
                  to={conversationPath(item.conversationId)}
                  className={styles.conversationItem}
                >
                  <Avatar name={item.title} size={48} photoPath={item.avatarPath} />
                  <span className={styles.conversationBody}>
                    <strong>{item.title}</strong>
                    <small>{preview}</small>
                  </span>
                  <span className={styles.conversationMeta}>
                    <time>{formatMessageDate(item.lastActivityAt)}</time>
                    {item.unreadCount > 0 && (
                      <span className={styles.unread}>
                        {item.unreadCount > 99 ? '99+' : item.unreadCount}
                      </span>
                    )}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </Section>

      <Section title="Pessoas da equipe" to={ROUTES.people} linkLabel="Ver diretório">
        {colleagues.isLoading ? (
          <LoadingState message="Carregando pessoas..." />
        ) : colleagues.error ? (
          <ErrorState error={colleagues.error} onRetry={colleagues.reload} />
        ) : featuredColleagues.length === 0 ? (
          <EmptyState
            title="Nenhum colega encontrado"
            description="O diretório será exibido quando houver colaboradores ativos."
          />
        ) : (
          <>
            <div className={styles.colleagueGrid}>
              {featuredColleagues.map((person) => (
                <Link
                  key={person.userId}
                  to={colleaguePath(person.userId)}
                  className={styles.colleagueCard}
                >
                  <span
                    className={styles.departmentIcon}
                    style={{ background: tintFor(person.department ?? person.fullName) }}
                    aria-hidden="true"
                  >
                    {departmentIcon(person.department ?? '')}
                  </span>
                  <span className={styles.colleagueText}>
                    <strong>{person.fullName}</strong>
                    <small>{person.jobTitle || person.department || 'Colaborador'}</small>
                  </span>
                  <Avatar
                    name={person.fullName}
                    size={36}
                    photoPath={person.avatarPath}
                  />
                </Link>
              ))}
            </div>
            {filters.data && filters.data.departments.length > 0 && (
              <p className={styles.filterHint}>
                {filters.data.departments.length} setores no diretório
              </p>
            )}
          </>
        )}
      </Section>
    </div>
  );
}
