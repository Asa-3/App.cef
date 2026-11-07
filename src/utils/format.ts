const timeFormatter = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });
const dateFormatter = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });

/** "14:32" se for hoje, "Ontem" se for ontem, senão "05/11/26" (padrão de apps de mensagem). */
export function formatMessageDate(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return timeFormatter.format(date);
  if (date.toDateString() === yesterday.toDateString()) return 'Ontem';
  return dateFormatter.format(date);
}

export function formatTime(iso: string): string {
  return timeFormatter.format(new Date(iso));
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Texto sem acentos e em minúsculas, para comparar buscas ("João" → "joao"). */
export function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

/** Idade em anos completos a partir de 'AAAA-MM-DD'. */
export function calculateAge(birthDate: string, today = new Date()): number {
  const [year, month, day] = birthDate.split('-').map(Number);
  let age = today.getFullYear() - year;
  const hadBirthday = today.getMonth() + 1 > month || (today.getMonth() + 1 === month && today.getDate() >= day);
  if (!hadBirthday) age -= 1;
  return age;
}

/** 'AAAA-MM-DD' → '20/05/1990' (sem problemas de fuso horário). */
export function formatBirthDate(birthDate: string): string {
  const [year, month, day] = birthDate.split('-');
  return `${day}/${month}/${year}`;
}

/** '11999998888' → '(11) 99999-8888' */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  if (digits.length === 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return phone;
}

/** Primeiro nome para saudações. Sem nome cadastrado, usa o começo do e-mail. */
export function getFirstName(fullName: string | undefined | null, email?: string | null): string {
  const first = fullName?.trim().split(/\s+/)[0];
  if (first) return first.charAt(0).toUpperCase() + first.slice(1);
  return email?.split('@')[0] ?? '';
}
