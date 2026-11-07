import { getSupabase } from '@/lib/supabase';
import type { Profile, ProfileUpdate } from '@/types';

type ProfileRow = {
  id: string;
  email: string;
  full_name: string;
  birth_date: string | null;
  phone: string | null;
  department: string | null;
  job_title: string | null;
  role: Profile['role'];
  is_active: boolean;
};

const PROFILE_COLUMNS = 'id, email, full_name, birth_date, phone, department, job_title, role, is_active';

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    birthDate: row.birth_date,
    phone: row.phone,
    department: row.department,
    jobTitle: row.job_title,
    role: row.role,
    isActive: row.is_active,
  };
}

/** Perfil do usuário logado (dados cadastrados pela TI + o que ele completou). */
export async function getMyProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await getSupabase().from('profiles').select(PROFILE_COLUMNS).eq('id', userId).maybeSingle();
  if (error) throw error;
  return data ? toProfile(data as ProfileRow) : null;
}

/** Atualiza só os campos que o próprio colaborador pode mudar. */
export async function updateMyProfile(update: ProfileUpdate): Promise<void> {
  const { error } = await getSupabase().rpc('update_my_profile', {
    p_full_name: update.fullName,
    p_birth_date: update.birthDate,
    p_phone: update.phone,
  });
  if (error) throw error;
}

/** Mensagem clara para erros ao salvar o perfil (as validações do servidor já vêm em português). */
export function getProfileErrorMessage(error: unknown): string {
  const err = error as { code?: string; message?: string } | undefined;
  if (err?.code === '22023' && err.message) return err.message;
  if (!navigator.onLine || err?.message === 'Failed to fetch') return 'Sem conexão com a internet. Tente novamente.';
  if (err?.code === 'PGRST202') return 'A edição do perfil ainda não foi ativada no servidor. Avise a equipe de TI.';
  return 'Não foi possível salvar agora. Tente novamente em instantes.';
}
