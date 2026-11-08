import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { env } from '@/config/env';
import { ROUTES } from '@/app/routes';
import { useNotifications } from '@/components/notifications/NotificationsLayout';
import notificationStyles from '@/components/notifications/Notifications.module.css';
import styles from './MainLayout.module.css';

const NAV_ITEMS = [
  { to: ROUTES.home, label: 'Início', icon: '🏠' },
  { to: ROUTES.messages, label: 'Mensagens', icon: '💬' },
  { to: ROUTES.people, label: 'Pessoas', icon: '👥' },
  { to: ROUTES.profile, label: 'Perfil', icon: '👤' },
];

/** Menu ⋮ do topo (como no WhatsApp): atalhos para nova conversa e novo grupo. */
function HeaderMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => setIsOpen(false), [location.pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const close = (event: MouseEvent | TouchEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setIsOpen(false);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', onKey);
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
        onClick={() => setIsOpen((open) => !open)}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <circle cx="12" cy="5" r="2" fill="currentColor" />
          <circle cx="12" cy="12" r="2" fill="currentColor" />
          <circle cx="12" cy="19" r="2" fill="currentColor" />
        </svg>
      </button>
      {isOpen && (
        <div className={styles.menu} role="menu">
          <Link to={ROUTES.newGroup} className={styles.menuItem} role="menuitem">
            👥 Novo grupo
          </Link>
          <Link to={ROUTES.newChat} className={styles.menuItem} role="menuitem">
            💬 Nova conversa
          </Link>
        </div>
      )}
    </div>
  );
}

/** Estrutura padrão das telas: cabeçalho fixo, conteúdo e navegação inferior (padrão mobile). */
export function MainLayout() {
  const { pathname } = useLocation();
  const { totalUnread } = useNotifications();
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <h1 className={styles.title}>{env.appName}</h1>
        <Link to={ROUTES.search} className={`${styles.headerAction} ${styles.pushRight}`} aria-label="Buscar conversas e mensagens">
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2.5" />
            <path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </Link>
        {/* Menu ⋮ (novo grupo / nova conversa) só na aba Mensagens */}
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
            className={({ isActive }) => (isActive ? `${styles.navItem} ${styles.active}` : styles.navItem)}
          >
            <span aria-hidden="true" className={styles.navIcon}>
              {item.icon}
              {item.to === ROUTES.messages && totalUnread > 0 && (
                <span className={notificationStyles.badge}>{totalUnread > 99 ? '99+' : totalUnread}</span>
              )}
            </span>
            <span className={styles.navLabel}>
              {item.label}
              {item.to === ROUTES.messages && totalUnread > 0 && (
                <span className={styles.srOnly}>, {totalUnread} não lidas</span>
              )}
            </span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
