export type Profile = {
  id: string;
  email: string;
  fullName: string;
  /** 'AAAA-MM-DD' ou null */
  birthDate: string | null;
  phone: string | null;
  department: string | null;
  jobTitle: string | null;
  /** Recado curto exibido no perfil (até 140 caracteres) */
  bio: string | null;
  /** Caminho da foto no Storage (bucket "avatars"), ou null */
  avatarPath: string | null;
  role: 'colaborador' | 'admin_ti';
  isActive: boolean;
  /** true depois que a pessoa passou pela tela de boas-vindas (primeiro acesso) */
  onboardingCompleted: boolean;
};

export type ProfileUpdate = {
  fullName: string;
  birthDate: string | null;
  phone: string | null;
  bio: string | null;
};
