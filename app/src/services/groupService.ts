import { getSupabase } from '@/lib/supabase';
import type { GroupMember, GroupRole } from '@/types';
import { prepareAvatar } from '@/utils/image';

/** Mesmos limites do banco (o servidor confere de novo; aqui é só para avisar antes). */
export const GROUP_TITLE_MAX_LENGTH = 60;
export const GROUP_MAX_MEMBERS = 256;
export const GROUP_DESCRIPTION_MAX_LENGTH = 500;
/** Espaço privado das fotos de grupo (só participantes veem). */
export const GROUP_AVATAR_BUCKET = 'group-avatars';

type GroupMemberRow = {
  user_id: string;
  full_name: string;
  avatar_path: string | null;
  job_title: string | null;
  department: string | null;
  role: GroupRole;
  joined_at: string;
  is_active: boolean;
};

/** Nome do grupo sem espaços sobrando. Devolve a mensagem de erro, ou null se estiver ok. */
export function validateGroupTitle(title: string): string | null {
  const clean = title.trim().replace(/\s+/g, ' ');
  if (!clean) return 'Dê um nome ao grupo.';
  if (clean.length > GROUP_TITLE_MAX_LENGTH) return `O nome pode ter no máximo ${GROUP_TITLE_MAX_LENGTH} caracteres.`;
  return null;
}

/** Cria o grupo com você como administrador. Devolve o id da conversa. */
export async function createGroup(title: string, memberIds: string[]): Promise<string> {
  const { data, error } = await getSupabase().rpc('create_group', {
    p_title: title.trim(),
    p_member_ids: [...new Set(memberIds)],
  });
  if (error) throw error;
  return data as string;
}

/** Participantes atuais. Vazio se o grupo não existe ou você não participa dele. */
export async function listGroupMembers(conversationId: string): Promise<GroupMember[]> {
  const { data, error } = await getSupabase().rpc('list_group_members', { p_conversation_id: conversationId });
  if (error) throw error;
  return ((data ?? []) as GroupMemberRow[]).map((row) => ({
    userId: row.user_id,
    fullName: row.full_name,
    avatarPath: row.avatar_path,
    jobTitle: row.job_title,
    department: row.department,
    role: row.role,
    joinedAt: row.joined_at,
    isActive: row.is_active,
  }));
}

export async function addGroupMembers(conversationId: string, userIds: string[]): Promise<number> {
  const { data, error } = await getSupabase().rpc('add_group_members', {
    p_conversation_id: conversationId,
    p_user_ids: [...new Set(userIds)],
  });
  if (error) throw error;
  return Number(data ?? 0);
}

export async function removeGroupMember(conversationId: string, userId: string): Promise<void> {
  const { error } = await getSupabase().rpc('remove_group_member', { p_conversation_id: conversationId, p_user_id: userId });
  if (error) throw error;
}

export async function setGroupAdmin(conversationId: string, userId: string, isAdmin: boolean): Promise<void> {
  const { error } = await getSupabase().rpc('set_group_admin', {
    p_conversation_id: conversationId,
    p_user_id: userId,
    p_is_admin: isAdmin,
  });
  if (error) throw error;
}

export async function renameGroup(conversationId: string, title: string): Promise<void> {
  const { error } = await getSupabase().rpc('rename_group', { p_conversation_id: conversationId, p_title: title.trim() });
  if (error) throw error;
}

export type GroupInfo = {
  title: string;
  description: string | null;
  avatarPath: string | null;
  createdAt: string | null;
  createdByName: string | null;
};

/** Nome, descrição e foto do grupo. Null se não existe ou você não participa. */
export async function getGroupInfo(conversationId: string): Promise<GroupInfo | null> {
  const { data, error } = await getSupabase().rpc('get_group_info', { p_conversation_id: conversationId });
  if (error) throw error;
  const row = ((data ?? []) as Array<{
    title: string;
    description: string | null;
    avatar_path: string | null;
    created_at: string | null;
    created_by_name: string | null;
  }>)[0];
  if (!row) return null;
  return {
    title: row.title,
    description: row.description,
    avatarPath: row.avatar_path,
    createdAt: row.created_at,
    createdByName: row.created_by_name,
  };
}

export function validateGroupDescription(description: string): string | null {
  if (description.trim().length > GROUP_DESCRIPTION_MAX_LENGTH) {
    return `A descrição pode ter no máximo ${GROUP_DESCRIPTION_MAX_LENGTH} caracteres.`;
  }
  return null;
}

/** Salva nome e descrição (só administradores; o servidor confere). */
export async function updateGroupDetails(conversationId: string, title: string, description: string): Promise<void> {
  const { error } = await getSupabase().rpc('update_group_details', {
    p_conversation_id: conversationId,
    p_title: title.trim(),
    p_description: description.trim() || null,
  });
  if (error) throw error;
}

/**
 * Reduz a foto, envia para a pasta do grupo e grava no grupo.
 * Nome de arquivo novo a cada troca evita que o celular mostre a foto antiga do cache.
 */
export async function uploadGroupAvatar(conversationId: string, file: File, previousPath: string | null): Promise<string> {
  const supabase = getSupabase();
  const image = await prepareAvatar(file);
  const path = `${conversationId}/${Date.now()}.jpg`;

  const { error: uploadError } = await supabase.storage
    .from(GROUP_AVATAR_BUCKET)
    .upload(path, image, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
  if (uploadError) throw uploadError;

  const { error } = await supabase.rpc('set_group_avatar', { p_conversation_id: conversationId, p_avatar_path: path });
  if (error) {
    await supabase.storage.from(GROUP_AVATAR_BUCKET).remove([path]);
    throw error;
  }
  if (previousPath) await supabase.storage.from(GROUP_AVATAR_BUCKET).remove([previousPath]); // limpa a antiga
  return path;
}

export async function removeGroupAvatar(conversationId: string, currentPath: string | null): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase.rpc('set_group_avatar', { p_conversation_id: conversationId, p_avatar_path: null });
  if (error) throw error;
  if (currentPath) await supabase.storage.from(GROUP_AVATAR_BUCKET).remove([currentPath]);
}

export async function leaveGroup(conversationId: string): Promise<void> {
  const { error } = await getSupabase().rpc('leave_group', { p_conversation_id: conversationId });
  if (error) throw error;
}

/** Mensagem clara para erros de grupo. As mensagens de regra vêm do próprio servidor. */
export function getGroupErrorMessage(error: unknown): string {
  const err = error as { code?: string; message?: string } | undefined;
  if (!navigator.onLine || err?.message === 'Failed to fetch') return 'Sem conexão com a internet. Tente novamente.';
  if (err?.code === 'PGRST202') return 'Este recurso de grupos ainda não foi ativado no servidor. Avise a equipe de TI.';
  // Erros do Storage (envio da foto)
  if (error instanceof Error && error.name.startsWith('Storage')) {
    if (/bucket not found/i.test(error.message)) return 'As fotos de grupo ainda não foram ativadas no servidor. Avise a equipe de TI.';
    if (/row-level security|unauthorized|403/i.test(error.message)) return 'Só administradores podem mudar a foto do grupo.';
    return 'Não foi possível enviar a foto. Tente novamente.';
  }
  // Erros de validação da foto feitos no próprio app (já em português)
  if (error instanceof Error && error.name === 'Error' && !err?.code) return error.message;
  if ((err?.code === '22023' || err?.code === '42501') && err.message && err.message !== 'Acesso não permitido') {
    return err.message;
  }
  if (err?.code === '42501') return 'Você não tem permissão para fazer isso.';
  if (err?.code === 'PGRST301') return 'Sua sessão expirou. Entre novamente.';
  return 'Não foi possível concluir agora. Tente novamente em instantes.';
}
