/** Caminhos das rotas em um só lugar. Use sempre ROUTES.x em vez de escrever a URL. */
export const ROUTES = {
  // Públicas (autenticação)
  login: '/entrar',
  forgotPassword: '/esqueci-senha',
  resetPassword: '/redefinir-senha',
  // Privadas (exigem login)
  home: '/',
  messages: '/mensagens',
  profile: '/perfil',
} as const;
