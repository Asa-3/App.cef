export type GroupRole = 'admin' | 'member';

/** Participante de um grupo (só quem não saiu). */
export type GroupMember = {
  userId: string;
  fullName: string;
  avatarPath: string | null;
  jobTitle: string | null;
  department: string | null;
  role: GroupRole;
  joinedAt: string;
  /** false quando a TI desativou o colaborador */
  isActive: boolean;
};
