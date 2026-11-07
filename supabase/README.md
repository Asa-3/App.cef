# Banco de dados (Supabase)

As mudanças no banco ficam versionadas em `migrations/`, em ordem de data.
Como o projeto usa só a nuvem, elas são aplicadas pelo painel do Supabase:

1. Abra **supabase.com → projeto → SQL Editor → New query**.
2. Cole o conteúdo do arquivo da migração e clique em **Run**.
3. Anote no PR que a migração foi aplicada.

| Migração | O que faz |
|---|---|
| `20261106120000_conversas_mensagens_busca.sql` | Perfis, conversas, participantes, mensagens, regras de acesso (RLS) e funções de busca |

`seed_teste_busca.sql` cria conversas de exemplo para testar a busca. Use só em ambiente de teste.

## Regras de acesso (resumo)

- Só colaboradores **ativos** e **logados** acessam dados.
- Cada pessoa só vê as conversas **de que participa**, e as mensagens delas.
- A busca usa as mesmas regras, então nunca mostra conversas de outras pessoas.
- Mensagens não podem ser apagadas de verdade (auditoria, decisão D2).
