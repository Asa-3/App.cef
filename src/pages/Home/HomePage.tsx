import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/Icon';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/hooks/useAuth';
import { useConversationList } from '@/hooks/useConversationList';
import { useNamedPeople } from '@/hooks/useContactNames';
import { listColleagueFilters, searchColleagues } from '@/services/colleagueService';
import { calculateAge, formatMessageDate } from '@/utils/format';
import { departmentIcon, tintFor } from '@/utils/visual';
import { colleaguePath, conversationPath, ROUTES } from '@/app/routes';
import styles from './Home.module.css';

const RECENT_LIMIT = 3;
const COLLEAGUES_LIMIT = 10;

/** Perfil incompleto: sem data de nascimento ou com o nome igual ao começo do e-mail. */
function isProfileIncomplete(fullName?: string, email?: string, birthDate?: string | null): boolean {
  if (!fullName) return true;
  return !birthDate || fullName === email?.split('@')[0];
}

function isBirthdayToday(birthDate: string): boolean {
  const [, month, day] = birthDate.split('-').map(Number);
  const today = new Date();
  return today.getMonth() + 1 === month && today.getDate() === day;
}

/** Título de seção com o link "Ver todos" à direita. */
function Section({ title, to, linkLabel, children }: { title: string; to: string; linkLabel: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>{title}</h2>
        <Link to={to} className={styles.seeAll}>
          {linkLabel}
        </Link>
      </div>
      {children}
    </section>
  );
}

/** Início: atalhos, setores, conversas recentes e colegas (inspirado no app de referência). */
export function HomePage() {
  const { user, profile } = useAuth();
  const conversations = useConversationList();
  const filters = useAsync(listColleagueFilters, []);
  const colleagues = useAsync(() => searchColleagues(''), []);

  const recent = conversations.items.slice(0, RECENT_LIMIT);
  const departments = filters.data?.departments ?? [];
  const people = (useNamedPeople(colleagues.data) ?? []).slice(0, COLLEAGUES_LIMIT);

  return (
    <div className={styles.page}>
      {profile?.birthDate && isBirthdayToday(profile.birthDate) && (
        <p className={styles.birthday}>🎂 Feliz aniversário! {calculateAge(profile.birthDate)} anos</p>
      )}

      <Link to={ROUTES.search} className={styles.search}>
        <Icon name="search" size={20} />
        <span>Buscar conversas e mensagens</span>
      </Link>

      {/* Banner principal */}
      <div className={styles.banner}>
        <div className={styles.bannerText}>
          <h2 className={styles.bannerTitle}>Fale com sua equipe</h2>
          <p className={styles.bannerLead}>Converse com colegas ou crie um grupo em segundos.</p>
          <Link to={ROUTES.newChat} className={styles.bannerButton}>
            Nova conversa
          </Link>
        </div>
        <div className={styles.bannerArt} aria-hidden="true">
          <span className={styles.bubbleBig}>
            <Icon name="chat" size={40} />
          </span>
          <span className={styles.bubbleSmall}>
            <Icon name="group" size={22} />
          </span>
        </div>
      </div>

      {profile && isProfileIncomplete(profile.fullName, user?.email, profile.birthDate) && (
        <Link to={ROUTES.profile} className={styles.callout}>
          <span className={styles.calloutIcon} aria-hidden="true">
            ✍️
          </span>
          <span className={styles.calloutText}>
            <strong>Complete seu perfil</strong>
            <span>Confira seu nome e informe sua data de nascimento.</span>
          </span>
          <Icon name="chevronRight" size={20} />
        </Link>
      )}

      {departments.length > 0 && (
        <Section title="Setores" to={ROUTES.people} linkLabel="Ver todos">
          <ul className={styles.categories}>
            {departments.map((department) => (
              <li key={department.value}>
                <Link to={`${ROUTES.people}?setor=${encodeURIComponent(department.value)}`} className={styles.category}>
                  <span className={styles.categoryIcon} style={{ background: tintFor(department.value) }} aria-hidden="true">
                    {departmentIcon(department.value)}
                  </span>
                  <span className={styles.categoryName}>{department.value}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Conversas recentes" to={ROUTES.messages} linkLabel="Ver todas">
        {conversations.isLoading ? (
          <p className={styles.hint}>Carregando...</p>
        ) : recent.length === 0 ? (
          <p className={styles.hint}>Nenhuma conversa ainda. Toque em “Nova conversa” para começar.</p>
        ) : (
          <ul className={styles.recentList}>
            {recent.map((item) => (
              <li key={item.conversationId}>
                <Link to={conversationPath(item.conversationId)} className={styles.recentItem}>
                  <Avatar
                    name={item.title}
                    size={46}
                    photoPath={item.avatarPath}
                    photoBucket={item.conversationType === 'group' ? 'group-avatars' : 'avatars'}
                  />
                  <span className={styles.recentBody}>
                    <span className={styles.recentTitle}>{item.title}</span>
                    <span className={styles.recentPreview}>{item.lastMessageBody ?? 'Nenhuma mensagem ainda'}</span>
                  </span>
                  <span className={styles.recentMeta}>
                    <time dateTime={item.lastActivityAt}>{formatMessageDate(item.lastActivityAt)}</time>
                    {item.unreadCount > 0 && (
                      <span className={styles.unread} aria-label={`${item.unreadCount} não lidas`}>
                        {item.unreadCount > 99 ? '99+' : item.unreadCount}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {people.length > 0 && (
        <Section title="Colegas" to={ROUTES.people} linkLabel="Ver todos">
          <ul className={styles.colleagues}>
            {people.map((person) => (
              <li key={person.userId}>
                <Link to={colleaguePath(person.userId)} className={styles.colleague}>
                  <span className={styles.colleaguePhoto} style={{ background: tintFor(person.fullName) }}>
                    <Avatar name={person.fullName} size={64} photoPath={person.avatarPath} />
                  </span>
                  <span className={styles.colleagueName}>{person.fullName}</span>
                  <span className={styles.colleagueRole}>{person.jobTitle || person.department || 'Colaborador'}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
