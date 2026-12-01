import type { ReactNode, CSSProperties } from 'react';
import { Link } from 'react-router';
import { ScreenHeader } from '@/components/ui/ScreenHeader';

export const pageStyle: CSSProperties = { maxWidth: 760, margin: '0 auto', padding: '20px 16px 40px', display: 'grid', gap: 16 };
export const cardStyle: CSSProperties = { background: 'var(--surface, #fff)', border: '1px solid var(--border, #e5e7eb)', borderRadius: 16, padding: 16, display: 'grid', gap: 12 };
export const fieldStyle: CSSProperties = { width: '100%', boxSizing: 'border-box', border: '1px solid var(--border, #d1d5db)', borderRadius: 10, padding: '12px 14px', font: 'inherit', background: 'var(--surface, #fff)', color: 'inherit' };
export const buttonStyle: CSSProperties = { border: 0, borderRadius: 10, padding: '12px 16px', background: 'var(--primary, #2563eb)', color: '#fff', font: 'inherit', fontWeight: 600, cursor: 'pointer' };
export const secondaryButtonStyle: CSSProperties = { ...buttonStyle, background: 'var(--surface-muted, #eef2ff)', color: 'var(--text, #1f2937)' };
export const mutedStyle: CSSProperties = { color: 'var(--text-muted, #64748b)', fontSize: 14 };
export function PageFrame({ title, children, fallbackTo }: { title: string; children: ReactNode; fallbackTo?: string }) {
  return <><ScreenHeader fallbackTo={fallbackTo}>{title}</ScreenHeader><main style={pageStyle}>{children}</main></>;
}
export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <p role={error ? 'alert' : 'status'} style={{ ...cardStyle, color: error ? '#b91c1c' : 'inherit', background: error ? '#fef2f2' : '#f0fdf4' }}>{children}</p>;
}
export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} style={{ color: 'var(--primary, #2563eb)', textDecoration: 'none', fontWeight: 600 }}>{children}</Link>;
}
