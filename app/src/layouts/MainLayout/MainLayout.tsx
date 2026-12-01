import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { ROUTES } from '@/app/routes';
import { Avatar } from '@/components/ui/Avatar';
import { Icon, type IconName } from '@/components/ui/Icon';
import { useAuth } from '@/hooks/useAuth';
import { getFirstName } from '@/utils/format';
import { useNotifications } from '@/components/notifications/NotificationsLayout';
import notificationStyles from '@/components/notifications/Notifications.module.css';
import styles from './MainLayout.module.css';

const NAV_ITEMS: Array<{ to: string; label: string; icon: IconName }> = [
  { to: ROUTES.home, label: 'Início', icon: 'home' },
  { to: ROUTES.messages, label: 'Mensagens', icon: 'chat' },
  { to: ROUTES.people, label: 'Pessoas', icon: 'people' },
  { to: ROUTES.profile, label: 'Perfil', icon: 'user' },
];

/** Título grande de cada aba (no Início aparece a saudação). */
const PAGE_TITLES: Record<string, string> = {
  [ROUTES.messages]: 'Mensagens',
  [ROUTES.people]: 'Pessoas',
  [ROUTES.profile]: 'Meu perfil',
};

/** Menu ⋮ do topo (como no WhatsApp): atalhos para nova conversa e novo grupo. */
function HeaderMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => setIsOpen(false), [location.pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const close = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  return (
    <div className={styles.menuWrap} ref={menuRef}>
      <button
        type="button"
        className={styles.headerAction}
        aria-label="Mais opções"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((value) => !value)}
      >
        <svg
          viewBox="0 0 24 24"
          width="24"
          height="24"
          aria-hidden="true"
        >
          <circle cx="12" cy="5" r="2" fill="currentColor" />
          <circle cx="12" cy="12" r="2" fill="currentColor" />
          <circle cx="12" cy="19" r="2" fill="currentColor" />
        </svg>
      </button>
      {isOpen && (
        <div className={styles.menu} role="menu">
          <Link
            to={ROUTES.newGroup}
            className={styles.menuItem}
            role="menuitem"
          >
            👥 Novo grupo
          </Link>
          <Link
            to={ROUTES.newChat}
            className={styles.menuItem}
            role="menuitem"
          >
            💬 Nova conversa
          </Link>
        </div>
      )}
    </div>
  );
}

export function MainLayout() {
  const { pathname } = useLocation();
  const { totalUnread } = useNotifications();
  const { user, profile } = useAuth();
  const isHome = pathname === ROUTES.home;

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        {isHome ? (
          <Link
            to={ROUTES.profile}
            className={styles.greeting}
            aria-label="Abrir meu perfil"
          >
            <Avatar
              name={profile?.fullName || user?.email || ''}
              size={44}
              photoPath={profile?.avatarPath}
            />
            <span className={styles.greetingText}>
              <span className={styles.greetingName}>
                Olá, {getFirstName(profile?.fullName, user?.email)}
              </span>
              <span className={styles.greetingSub}>Como vai hoje?</span>
            </span>
          </Link>
        ) : (
          <h1 className={styles.title}>{PAGE_TITLES[pathname] ?? 'App.cef'}</h1>
        )}
        <Link
          to={ROUTES.search}
          className={`${styles.headerAction} ${styles.pushRight}`}
          aria-label="Buscar conversas e mensagens"
        >
          <Icon name="search" />
        </Link>
        {pathname === ROUTES.messages && <HeaderMenu />}
      </header>

      <main className={styles.content}>
        <Outlet />
      </main>

      <nav className={styles.bottomNav} aria-label="Navegação principal">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === ROUTES.home}
            className={({ isActive }) =>
              isActive
                ? `${styles.navItem} ${styles.active}`
                : styles.navItem
            }
          >
            <span aria-hidden="true" className={styles.navIcon}>
              <Icon name={item.icon} size={22} />
              {item.to === ROUTES.messages && totalUnread > 0 && (
                <span className={notificationStyles.badge}>
                  {totalUnread > 99 ? '99+' : totalUnread}
                </span>
              )}
            </span>
            <span className={styles.navLabel}>
              {item.label}
              {item.to === ROUTES.messages && totalUnread > 0 && (
                <span className={styles.srOnly}>
                  , {totalUnread} não lidas
                </span>
              )}
            </span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
