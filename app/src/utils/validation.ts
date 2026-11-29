/** Regras de validação de formulários. Retornam a mensagem de erro ou undefined. */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN_LENGTH = 8;

export function validateEmail(value: string): string | undefined {
  if (!value.trim()) return 'Informe seu e-mail.';
  if (!EMAIL_PATTERN.test(value.trim())) return 'Digite um e-mail válido, como nome@empresa.com.br.';
  return undefined;
}

export function validatePasswordRequired(value: string): string | undefined {
  if (!value) return 'Informe sua senha.';
  return undefined;
}

export function validateNewPassword(value: string): string | undefined {
  if (!value) return 'Crie uma senha.';
  if (value.length < PASSWORD_MIN_LENGTH) return `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Use letras e números na senha.';
  return undefined;
}

export function validatePasswordConfirmation(password: string, confirmation: string): string | undefined {
  if (!confirmation) return 'Repita a senha.';
  if (password !== confirmation) return 'As senhas não são iguais.';
  return undefined;
}
