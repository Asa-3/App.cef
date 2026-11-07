export type Profile = {
  id: string;
  email: string;
  fullName: string;
  /** 'AAAA-MM-DD' ou null */
  birthDate: string | null;
  phone: string | null;
  department: string | null;
  jobTitle: string | null;
  role: 'colaborador' | 'admin_ti';
  isActive: boolean;
};

export type ProfileUpdate = {
  fullName: string;
  birthDate: string | null;
  phone: string | null;
};
