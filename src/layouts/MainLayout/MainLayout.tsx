import { Link, NavLink, Outlet } from 'react-router';
import { env } from '@/config/env';
import { ROUTES } from '@/app/routes';
import styles from './MainLayout.module.css';

const NAV_ITEMS = [
  { to: ROUTES.home, label: 'Início', icon: '🏠' },
  { to: ROUTES.messages, label: 'Mensagens', icon: '💬' },
  { to: ROUTES.people, label: 'Pessoas', icon: '👥' },
  { to: ROUTES.profile, label: 'Perfil', icon: '👤' },
];

/** Estrutura padrão das telas: cabeçalho fixo, conteúdo e navegação inferior (padrão mobile). */
export function MainLayout() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <h1 className={styles.title}>{env.appName}</h1>
        <Link to={ROUTES.search} className={styles.headerAction} aria-label="Buscar conversas e mensagens">
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2.5" />
            <path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </Link>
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
            <span aria-hidden="true">{item.icon}</span>
            <span className={styles.navLabel}>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
