import { getSupabase } from '@/lib/supabase';
import { compressAvatarImage } from '@/utils/image';
import type { Profile } from '@/types';

export type PhotoBucket = 'avatars' | 'group-avatars' | 'chat-media' | 'message-attachments';

const AVATAR_BUCKET: PhotoBucket = 'avatars';
const SIGNED_URL_TTL_SECONDS = 3600;
const PROFILE_COLUMNS =
  'id, email, full_name, birth_date, phone, department, job_title, bio, avatar_path, role, is_active';
const LEGACY_PROFILE_COLUMNS =
  'id, email, full_name, department, job_title, role, is_active';
const MISSING_COLUMN_CODE = '42703';

type ProfileRow = {
  id: string;
  email: string;
  full_name: string;
  birth_date?: string | null;
  phone?: string | null;
  department: string | null;
  job_title: string | null;
  bio?: string | null;
  avatar_path?: string | null;
  role: Profile['role'];
  is_active: boolean;
  onboarding_completed_at?: string | null;
};

function mapProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    birthDate: row.birth_date ?? null,
    phone: row.phone ?? null,
    department: row.department,
    jobTitle: row.job_title,
    bio: row.bio ?? null,
    avatarPath: row.avatar_path ?? null,
    role: row.role,
    isActive: row.is_active,
    onboardingCompleted: row.onboarding_completed_at !== null,
  };
}

/** Carrega o perfil; tenta seleções antigas se a migration de campos ainda não chegou. */
export async function getMyProfile(userId: string): Promise<Profile | null> {
  const supabase = getSupabase();
  const selections = [
    `${PROFILE_COLUMNS}, onboarding_completed_at`,
    PROFILE_COLUMNS,
    LEGACY_PROFILE_COLUMNS,
  ];

  for (const columns of selections) {
    const { data, error } = await supabase
      .from('profiles')
      .select(columns)
      .eq('id', userId)
      .maybeSingle();

    if (error?.code === MISSING_COLUMN_CODE) continue;
    if (error) throw error;
    if (!data) return null;

    const row = data as unknown as ProfileRow;
    return mapProfile({
      ...row,
      birth_date: row.birth_date ?? null,
      phone: row.phone ?? null,
      bio: row.bio ?? null,
      avatar_path: row.avatar_path ?? null,
    });
  }

  return null;
}

export async function completeMyOnboarding(): Promise<void> {
  const { error } = await getSupabase().rpc('complete_my_onboarding');
  if (error) throw error;
}

export type ProfileUpdate = {
  fullName: string;
  birthDate: string | null;
  phone: string | null;
  bio: string | null;
};

export async function updateMyProfile(profile: ProfileUpdate): Promise<void> {
  const { error } = await getSupabase().rpc('update_my_profile', {
    p_full_name: profile.fullName,
    p_birth_date: profile.birthDate,
    p_phone: profile.phone,
    p_bio: profile.bio,
  });
  if (error) throw error;
}

/** Envia a foto comprimida, atualiza o perfil via RPC e só então remove a foto anterior. */
export async function uploadAvatar(
  userId: string,
  file: File,
  previousPath?: string | null,
): Promise<string> {
  const supabase = getSupabase();
  const image = await compressAvatarImage(file);
  const path = `${userId}/${Date.now()}.jpg`;

  const { error: uploadError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, image, {
      contentType: 'image/jpeg',
      cacheControl: '31536000',
      upsert: false,
    });
  if (uploadError) throw uploadError;

  const { error: updateError } = await supabase.rpc('update_my_avatar', {
    p_avatar_path: path,
  });
  if (updateError) {
    await supabase.storage.from(AVATAR_BUCKET).remove([path]);
    throw updateError;
  }

  if (previousPath) {
    await supabase.storage.from(AVATAR_BUCKET).remove([previousPath]);
  }
  return path;
}

export async function removeAvatar(previousPath?: string | null): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase.rpc('update_my_avatar', {
    p_avatar_path: null,
  });
  if (error) throw error;
  if (previousPath) {
    await supabase.storage.from(AVATAR_BUCKET).remove([previousPath]);
  }
}

export async function getAvatarUrl(
  path: string,
  bucket: PhotoBucket = AVATAR_BUCKET,
): Promise<string> {
  const { data, error } = await getSupabase()
    .storage.from(bucket)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
  if (error) throw error;
  return data.signedUrl;
}

export function getProfileErrorMessage(error: unknown): string {
  const value = error as {
    code?: string;
    message?: string;
    statusCode?: string;
  };

  if (value?.code === '22023' && value.message) return value.message;
  if (
    error instanceof Error &&
    !('code' in error) &&
    !('statusCode' in error)
  ) {
    return error.message;
  }
  if (!navigator.onLine || value?.message === 'Failed to fetch') {
    return 'Sem conexão com a internet. Tente novamente.';
  }
  if (
    value?.code === 'PGRST202' ||
    value?.message === 'Bucket not found'
  ) {
    return 'Esta função ainda não foi ativada no servidor. Avise a equipe de TI.';
  }
  if (
    value?.statusCode === '413' ||
    value?.message?.includes('exceeded')
  ) {
    return 'A foto é muito grande.';
  }
  return 'Não foi possível salvar agora. Tente novamente em instantes.';
}
