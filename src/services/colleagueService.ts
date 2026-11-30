import { getSupabase } from '@/lib/supabase';
import type { Colleague, ColleagueDetail } from '@/types';

type ColleagueRow = {
  user_id: string;
  full_name: string;
  email: string;
  department: string | null;
  job_title: string | null;
  avatar_path: string | null;
  bio: string | null;
};

type ColleagueDetailRow = ColleagueRow & {
  phone: string | null;
  birthday: string | null;
  is_active: boolean;
};

function toColleague(row: ColleagueRow): Colleague {
  return {
    userId: row.user_id,
    fullName: row.full_name,
    email: row.email,
    department: row.department,
    jobTitle: row.job_title,
    avatarPath: row.avatar_path,
    bio: row.bio,
  };
}

export type ColleagueFilters = {
  department?: string | null;
  jobTitle?: string | null;
};

export type FilterOption = { value: string; total: number };
export type ColleagueFilterOptions = { departments: FilterOption[]; jobTitles: FilterOption[] };

/**
 * Colaboradores ativos (exceto você), por nome e com filtros de setor e cargo.
 * Sem texto e sem filtros, lista todos em ordem alfabética.
 */
export async function searchColleagues(query: string, filters: ColleagueFilters = {}): Promise<Colleague[]> {
  const params: Record<string, string | number | null> = { p_query: query.trim() || null, p_limit: 200 };
  // Só envia os filtros quando usados (compatível com o banco antes do script de filtros)
  if (filters.department) params.p_department = filters.department;
  if (filters.jobTitle) params.p_job_title = filters.jobTitle;

  const { data, error } = await getSupabase().rpc('search_colleagues', params);
  if (error) throw error;
  return ((data ?? []) as ColleagueRow[]).map(toColleague);
}

/** Setores e cargos existentes, para montar os filtros. */
export async function listColleagueFilters(): Promise<ColleagueFilterOptions> {
  const { data, error } = await getSupabase().rpc('list_colleague_filters');
  if (error) throw error;
  const rows = (data ?? []) as Array<{ kind: 'department' | 'job_title'; value: string; total: number }>;
  return {
    departments: rows.filter((row) => row.kind === 'department').map(({ value, total }) => ({ value, total: Number(total) })),
    jobTitles: rows.filter((row) => row.kind === 'job_title').map(({ value, total }) => ({ value, total: Number(total) })),
  };
}

/** Perfil de um colega, ou null se não existir. */
export async function getColleague(userId: string): Promise<ColleagueDetail | null> {
  const { data, error } = await getSupabase().rpc('get_colleague', { p_user_id: userId });
  if (error) throw error;
  const row = ((data ?? []) as ColleagueDetailRow[])[0];
  if (!row) return null;
  return { ...toColleague(row), phone: row.phone, birthday: row.birthday, isActive: row.is_active };
}

/** Abre a conversa individual com o colega (cria se ainda não existir). Devolve o id da conversa. */
export async function startDirectConversation(otherUserId: string): Promise<string> {
  const { data, error } = await getSupabase().rpc('start_direct_conversation', { p_other_user_id: otherUserId });
  if (error) throw error;
  return data as string;
}

export const COLLEAGUE_NAME_MIN = 3;
export const COLLEAGUE_NAME_MAX = 120;

/** Nome sem espaços sobrando (igual ao que o servidor grava). */
export const normalizeColleagueName = (name: string) => name.trim().replace(/\s+/g, ' ');

/** true se eu sou administrador do app (pode mudar o nome dos colegas). Sem o script no banco: false. */
export async function amIAppAdmin(): Promise<boolean> {
  const { data, error } = await getSupabase().rpc('is_app_admin');
  if (error) return false;
  return data === true;
}

/** Administrador muda o nome oficial de um colega (todos passam a ver). Devolve o nome salvo. */
export async function updateColleagueName(userId: string, fullName: string): Promise<string> {
  const name = normalizeColleagueName(fullName);
  if (name.length < COLLEAGUE_NAME_MIN || name.length > COLLEAGUE_NAME_MAX) {
    throw new Error(`Informe o nome completo (${COLLEAGUE_NAME_MIN} a ${COLLEAGUE_NAME_MAX} caracteres).`);
  }
  const { data, error } = await getSupabase().rpc('admin_update_colleague_name', { p_user_id: userId, p_full_name: name });
  if (error) throw error;
  return (data as string | null) ?? name;
}

export function getRenameErrorMessage(error: unknown): string {
  const err = error as { code?: string; message?: string } | undefined;
  if (err instanceof Error && !('code' in err)) return err.message; // validação feita no app
  if ((err?.code === '22023' || err?.code === '42501') && err.message) return err.message;
  if (err?.code === 'PGRST202') return 'A troca de nome ainda não foi ativada no servidor. Avise a equipe de TI.';
  if (!navigator.onLine || err?.message === 'Failed to fetch') return 'Sem conexão com a internet. Tente novamente.';
  return 'Não foi possível salvar o nome agora. Tente novamente em instantes.';
}

/**
 * Mensagem clara para erros do diretório e de abrir conversa.
 * Erros inesperados mostram o código no fim, para a TI identificar a causa.
 */
export function getColleagueErrorMessage(error: unknown): string {
  const err = error as { code?: string; message?: string; status?: number } | undefined;
  const code = err?.code ?? (err?.status ? String(err.status) : undefined);
  if (code === '22023' && err?.message) return err.message;
  if (!navigator.onLine || err?.message === 'Failed to fetch') return 'Sem conexão com a internet. Tente novamente.';
  if (code === 'PGRST202') return 'O diretório de colaboradores ainda não foi ativado no servidor. Avise a equipe de TI.';
  if (code === 'PGRST301' || code === '401' || /jwt/i.test(err?.message ?? '')) {
    return 'Sua sessão expirou. Saia do app e entre de novo.';
  }
  if (code === '42501') {
    // Mensagem em português escrita pelo próprio servidor (ex.: sessão expirada, usuário desativado)
    const message = err?.message ?? '';
    const isOwnMessage = message !== '' && !/permission denied|row-level security|Acesso não permitido/i.test(message);
    return isOwnMessage ? message : 'Seu acesso não permitiu esta ação. Saia e entre de novo; se continuar, avise a TI (código 42501).';
  }
  if (code === 'PGRST203') return 'O servidor tem duas versões da mesma função. Avise a TI (código PGRST203).';
  return `Não foi possível concluir agora. Tente novamente em instantes.${code ? ` (código ${code})` : ''}`;
}
