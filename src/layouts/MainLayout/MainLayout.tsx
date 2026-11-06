import { NavLink, Outlet } from 'react-router';
import { env } from '@/config/env';
import { ROUTES } from '@/app/routes';
import styles from './MainLayout.module.css';

const NAV_ITEMS = [
  { to: ROUTES.home, label: 'Início', icon: '🏠' },
  { to: ROUTES.messages, label: 'Mensagens', icon: '💬' },
  { to: ROUTES.profile, label: 'Perfil', icon: '👤' },
];

/** Estrutura padrão das telas: cabeçalho fixo, conteúdo e navegação inferior (padrão mobile). */
export function MainLayout() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <h1 className={styles.title}>{env.appName}</h1>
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
