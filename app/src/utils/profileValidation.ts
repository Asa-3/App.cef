import { calculateAge } from './format';

export const BIO_MAX_LENGTH = 140;

export type ProfileFieldErrors = { fullName?: string; birthDate?: string; phone?: string; bio?: string };

/** Mesmas regras do servidor (update_my_profile), com mensagens em português. */
export function validateProfileFields(fullName: string, birthDate: string, phone: string, bio: string): ProfileFieldErrors {
  const errors: ProfileFieldErrors = {};
  if (fullName.trim().length < 3) errors.fullName = 'Informe seu nome completo.';
  if (birthDate) {
    const age = calculateAge(birthDate);
    if (Number.isNaN(age) || age < 14 || age > 110) errors.birthDate = 'Confira a data de nascimento.';
  }
  const digits = phone.replace(/\D/g, '');
  if (phone && (digits.length < 10 || digits.length > 13)) errors.phone = 'Use DDD + número, como (11) 99999-8888.';
  if (bio.trim().length > BIO_MAX_LENGTH) errors.bio = `O recado pode ter no máximo ${BIO_MAX_LENGTH} caracteres.`;
  return errors;
}
