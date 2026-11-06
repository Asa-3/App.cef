# Backlog do produto: App.cef

> Proposta inicial do PO. A prioridade é validada pelo Gestor de Tecnologia a cada sprint.
> Status: ✅ feito · 🔄 em andamento · ⏳ a fazer

## Sprint 0: Fundação
| # | História | Status |
|---|---|---|
| 0.1 | Estrutura do frontend (pastas, rotas, layout mobile, estados de carregamento/erro/vazio) | ✅ |
| 0.2 | Ligação com o Supabase (URL + chave publishable) | ✅ |
| 0.3 | Repositório no GitHub + deploy automático na Vercel | 🔄 |

## Épicos propostos (ordem sugerida)
1. **Acesso:** login do colaborador (e-mail corporativo), perfil com nome, foto, setor e cargo.
2. **Conversas 1:1:** lista de conversas, tela de chat, envio e recebimento em tempo real.
3. **Status da mensagem:** enviada ✓, entregue ✓✓, lida (✓✓ azul), e "digitando...".
4. **Grupos:** criar grupo, administradores, grupos por setor.
5. **Mídia:** fotos, documentos e áudio (Supabase Storage).
6. **Comunicados:** canal oficial da empresa em que só pessoas autorizadas publicam.
7. **Notificações push:** avisar sobre nova mensagem com o app fechado (PWA).
8. **Busca:** buscar conversas, contatos e mensagens.
9. **Administração:** cadastro e desativação de colaboradores, auditoria.

## Decisões pendentes (com o Gestor)
- Quem pode entrar: só e-mail do domínio da empresa? Cadastro feito pelo RH/TI?
- Há requisito de retenção/auditoria das mensagens (LGPD, compliance)?
- Haverá integração com algum sistema existente (AD, RH)?
