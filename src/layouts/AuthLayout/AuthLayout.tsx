import { Outlet } from 'react-router';
import { env } from '@/config/env';
import styles from './AuthLayout.module.css';

/** Fundo em degradê com o logo no topo e o formulário num cartão. */
export function AuthLayout() {
  return (
    <div className={styles.screen}>
      <span className={`${styles.blob} ${styles.blobOne}`} aria-hidden="true" />
      <span className={`${styles.blob} ${styles.blobTwo}`} aria-hidden="true" />

      <header className={styles.brand}>
        <div className={styles.logo} aria-hidden="true">
          <svg viewBox="0 0 64 64" width="40" height="40">
            <path
              d="M16 22a6 6 0 0 1 6-6h20a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H30l-8 7v-7a6 6 0 0 1-6-6z"
              fill="currentColor"
            />
          </svg>
        </div>
        <h1 className={styles.appName}>{env.appName}</h1>
        <p className={styles.tagline}>A comunicação da empresa, na palma da mão</p>
      </header>

      <main className={styles.card}>
        <Outlet />
      </main>
    </div>
  );
}
