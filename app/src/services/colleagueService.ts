import { getSupabase } from '@/lib/supabase';
import type { Colleague } from '@/types';

type ColleagueRow = {
  user_id: string;
  full_name: string;
  email: string;
  department: string | null;
  job_title: string | null;
  avatar_path: string | null;
  bio: string | null;
};

export type ColleagueFilters = {
  department?: string | null;
  jobTitle?: string | null;
};

export type ColleagueFilterOptions = {
  departments: string[];
  jobTitles: string[];
};

export type ColleagueDetails = Colleague & {
  phone: string | null;
  birthDate: string | null;
  isActive: boolean;
};

function mapColleague(row: ColleagueRow): Colleague {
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

/** Busca colaboradores ativos sem expor dados de autenticação. */
export async function searchColleagues(
  query: string,
  filters: ColleagueFilters = {},
): Promise<Colleague[]> {
  const { data, error } = await getSupabase().rpc('search_colleagues', {
    p_query: query.trim() || null,
    p_limit: 200,
    p_department: filters.department || null,
    p_job_title: filters.jobTitle || null,
  });
  if (error) throw error;
  return ((data ?? []) as ColleagueRow[]).map(mapColleague);
}

export async function listColleagueFilters(): Promise<ColleagueFilterOptions> {
  const { data, error } = await getSupabase().rpc('list_colleague_filters');
  if (error) throw error;
  const result = (data ?? {}) as {
    departments?: string[];
    job_titles?: string[];
  };
  return {
    departments: result.departments ?? [],
    jobTitles: result.job_titles ?? [],
  };
}

export async function getColleague(
  userId: string,
): Promise<ColleagueDetails | null> {
  const { data, error } = await getSupabase().rpc('get_colleague_profile', {
    p_user_id: userId,
  });
  if (error) throw error;
  if (!data) return null;

  const row = data as ColleagueRow & {
    phone?: string | null;
    birth_date?: string | null;
    is_active?: boolean;
  };
  return {
    ...mapColleague(row),
    phone: row.phone ?? null,
    birthDate: row.birth_date ?? null,
    isActive: row.is_active ?? true,
  };
}

/** Cria ou recupera a conversa direta entre o usuário atual e outro colaborador. */
export async function startDirectConversation(
  otherUserId: string,
): Promise<string> {
  const { data, error } = await getSupabase().rpc('start_direct_conversation', {
    p_other_user_id: otherUserId,
  });
  if (error) throw error;
  if (typeof data !== 'string') {
    throw new Error('O servidor não retornou a conversa.');
  }
  return data;
}

export async function isAppAdmin(): Promise<boolean> {
  const { data: authData, error: authError } =
    await getSupabase().auth.getUser();
  if (authError) throw authError;
  if (!authData.user) return false;

  const { data, error } = await getSupabase()
    .from('profiles')
    .select('role')
    .eq('id', authData.user.id)
    .maybeSingle();
  if (error) throw error;
  return data?.role === 'admin';
}

export function getColleagueErrorMessage(error: unknown): string {
  const value = error as { code?: string; message?: string };
  if (value?.code === 'PGRST202') {
    return 'A busca de colaboradores ainda não foi ativada no servidor. Avise a equipe de TI.';
  }
  if (value?.code === '42501') {
    return 'Você não tem permissão para consultar este colaborador.';
  }
  if (value?.code === 'PGRST116') {
    return 'Colaborador não encontrado.';
  }
  if (!navigator.onLine || value?.message === 'Failed to fetch') {
    return 'Sem conexão com a internet. Verifique sua rede e tente novamente.';
  }
  return 'Não foi possível carregar os colaboradores. Tente novamente.';
}
