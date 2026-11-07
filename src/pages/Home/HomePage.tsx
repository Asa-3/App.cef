import { Link } from 'react-router';
import { EmptyState } from '@/components/feedback';
import { Avatar } from '@/components/ui/Avatar';
import { useAuth } from '@/hooks/useAuth';
import { calculateAge, getFirstName } from '@/utils/format';
import { ROUTES } from '@/app/routes';
import styles from '../Page.module.css';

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

export function HomePage() {
  const { user, profile } = useAuth();
  const firstName = getFirstName(profile?.fullName, user?.email);
  const details = [profile?.jobTitle, profile?.department].filter(Boolean).join(' · ');

  return (
    <section className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.heroAvatar}>
          <Avatar name={profile?.fullName || user?.email || ''} size={56} photoPath={profile?.avatarPath} />
        </div>
        <p className={styles.heroSmall}>Olá,</p>
        <h2 className={styles.heroTitle}>{firstName} 👋</h2>
        {details && <p className={styles.heroSmall}>{details}</p>}
        {profile?.birthDate && isBirthdayToday(profile.birthDate) && (
          <p className={styles.heroBadge}>🎂 Feliz aniversário! {calculateAge(profile.birthDate)} anos</p>
        )}
      </div>

      {profile && isProfileIncomplete(profile.fullName, user?.email, profile.birthDate) && (
        <Link to={ROUTES.profile} className={styles.callout}>
          <span aria-hidden="true">✍️</span>
          <span>
            <strong>Complete seu perfil</strong>
            <br />
            Confira seu nome e informe sua data de nascimento.
          </span>
        </Link>
      )}

      <EmptyState
        title="Suas conversas estão na aba Mensagens"
        description="Toque em 💬 Mensagens, ou use a 🔍 para encontrar conversas."
        icon="💬"
      />
    </section>
  );
}
