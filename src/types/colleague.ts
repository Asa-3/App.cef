/** Colaborador na lista/busca do diretório. */
export type Colleague = {
  userId: string;
  fullName: string;
  email: string;
  department: string | null;
  jobTitle: string | null;
  avatarPath: string | null;
  bio: string | null;
};

/** Perfil de um colega (aniversário só com dia/mês, por privacidade). */
export type ColleagueDetail = Colleague & {
  phone: string | null;
  /** 'DD/MM' ou null */
  birthday: string | null;
  isActive: boolean;
};
