import { getSupabase } from '@/lib/supabase';
import type { Profile, ProfileUpdate } from '@/types';
import { prepareAvatar } from '@/utils/image';

const AVATAR_BUCKET = 'avatars';

/** Espaços privados de fotos: de pessoas ('avatars') e de grupos ('group-avatars'). */
export type PhotoBucket = 'avatars' | 'group-avatars' | 'chat-media' | 'message-attachments';
const SIGNED_URL_SECONDS = 60 * 60; // links das fotos valem 1 hora

type ProfileRow = {
  id: string;
  email: string;
  full_name: string;
  birth_date: string | null;
  phone: string | null;
  department: string | null;
  job_title: string | null;
  bio: string | null;
  avatar_path: string | null;
  role: Profile['role'];
  is_active: boolean;
  /** undefined quando o banco ainda não tem a coluna (script de boas-vindas não rodou) */
  onboarding_completed_at?: string | null;
};

const PROFILE_COLUMNS =
  'id, email, full_name, birth_date, phone, department, job_title, bio, avatar_path, role, is_active';

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    birthDate: row.birth_date,
    phone: row.phone,
    department: row.department,
    jobTitle: row.job_title,
    bio: row.bio,
    avatarPath: row.avatar_path,
    role: row.role,
    isActive: row.is_active,
    // Sem a coluna no banco, não mostra as boas-vindas (para não travar ninguém)
    onboardingCompleted: row.onboarding_completed_at !== null,
  };
}

// Colunas da primeira versão do banco: usadas se os scripts de perfil/foto ainda não rodaram
const BASIC_PROFILE_COLUMNS = 'id, email, full_name, department, job_title, role, is_active';
const UNDEFINED_COLUMN = '42703';

/**
 * Perfil do usuário logado (dados cadastrados pela TI + o que ele completou).
 * Tenta da versão mais nova do banco para a mais antiga, para o app nunca quebrar
 * se algum script do Supabase ainda não tiver sido rodado.
 */
export async function getMyProfile(userId: string): Promise<Profile | null> {
  const supabase = getSupabase();
  const attempts = [`${PROFILE_COLUMNS}, onboarding_completed_at`, PROFILE_COLUMNS, BASIC_PROFILE_COLUMNS];

  for (const columns of attempts) {
    const { data, error } = await supabase.from('profiles').select(columns).eq('id', userId).maybeSingle();
    if (error?.code === UNDEFINED_COLUMN) continue; // coluna ainda não existe: tenta a versão anterior
    if (error) throw error;
    if (!data) return null;
    const row = data as unknown as Partial<ProfileRow> & Omit<ProfileRow, 'birth_date' | 'phone' | 'bio' | 'avatar_path'>;
    return toProfile({
      ...row,
      birth_date: row.birth_date ?? null,
      phone: row.phone ?? null,
      bio: row.bio ?? null,
      avatar_path: row.avatar_path ?? null,
    });
  }
  return null;
}

/** Registra que a pessoa concluiu as boas-vindas (não aparece mais). */
export async function completeMyOnboarding(): Promise<void> {
  const { error } = await getSupabase().rpc('complete_my_onboarding');
  if (error) throw error;
}

/** Atualiza só os campos que o próprio colaborador pode mudar. */
export async function updateMyProfile(update: ProfileUpdate): Promise<void> {
  const { error } = await getSupabase().rpc('update_my_profile', {
    p_full_name: update.fullName,
    p_birth_date: update.birthDate,
    p_phone: update.phone,
    p_bio: update.bio,
  });
  if (error) throw error;
}

/**
 * Reduz a foto, envia para a pasta da pessoa no Storage e grava no perfil.
 * Um nome de arquivo novo a cada troca evita que o celular mostre a foto antiga do cache.
 */
export async function uploadMyAvatar(userId: string, file: File, previousPath: string | null): Promise<string> {
  const supabase = getSupabase();
  const image = await prepareAvatar(file);
  const path = `${userId}/${Date.now()}.jpg`;

  const { error: uploadError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, image, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
  if (uploadError) throw uploadError;

  const { error } = await supabase.rpc('update_my_avatar', { p_avatar_path: path });
  if (error) {
    await supabase.storage.from(AVATAR_BUCKET).remove([path]);
    throw error;
  }

  if (previousPath) await supabase.storage.from(AVATAR_BUCKET).remove([previousPath]); // limpa a foto antiga
  return path;
}

export async function removeMyAvatar(currentPath: string | null): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase.rpc('update_my_avatar', { p_avatar_path: null });
  if (error) throw error;
  if (currentPath) await supabase.storage.from(AVATAR_BUCKET).remove([currentPath]);
}

/** Link temporário para exibir uma foto (o espaço das fotos é privado). */
export async function getAvatarUrl(path: string, bucket: PhotoBucket = 'avatars'): Promise<string> {
  const { data, error } = await getSupabase().storage.from(bucket).createSignedUrl(path, SIGNED_URL_SECONDS);
  if (error) throw error;
  return data.signedUrl;
}

/** Mensagem clara para erros ao salvar o perfil ou a foto. */
export function getProfileErrorMessage(error: unknown): string {
  const err = error as { code?: string; message?: string; statusCode?: string } | undefined;
  if (err?.code === '22023' && err.message) return err.message;
  if (error instanceof Error && !('code' in error) && !('statusCode' in error)) return error.message; // validações locais
  if (!navigator.onLine || err?.message === 'Failed to fetch') return 'Sem conexão com a internet. Tente novamente.';
  if (err?.code === 'PGRST202' || err?.message === 'Bucket not found') {
    return 'Esta função ainda não foi ativada no servidor. Avise a equipe de TI.';
  }
  if (err?.statusCode === '413' || err?.message?.includes('exceeded')) return 'A foto é muito grande.';
  return 'Não foi possível salvar agora. Tente novamente em instantes.';
}
