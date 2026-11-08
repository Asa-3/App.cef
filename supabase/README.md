# Banco de dados (Supabase)

> **Atalho:** `APLICAR_NAO_LIDAS_E_GRUPOS.sql` junta filtros, não lidas e grupos num script só.
>
> **Atalho:** `APLICAR_PERFIL_E_FOTO.sql` junta as migrações de perfil e foto num script só, com checagem de permissão no início.

As mudanças no banco ficam versionadas em `migrations/`, em ordem de data.
Como o projeto usa só a nuvem, elas são aplicadas pelo painel do Supabase:

1. Abra **supabase.com → projeto → SQL Editor → New query**.
2. Cole o conteúdo do arquivo da migração e clique em **Run**.
3. Anote no PR que a migração foi aplicada.

| Migração | O que faz |
|---|---|
| `20261106120000_conversas_mensagens_busca.sql` | Perfis, conversas, participantes, mensagens, regras de acesso (RLS) e funções de busca |
| `20261107090000_tempo_real_lista_conversas.sql` | Liga o tempo real nas mensagens e cria a função da lista de conversas |
| `20261107100000_perfil_colaborador.sql` | Nascimento e telefone no perfil; o colaborador edita nome, nascimento e telefone |
| `20261107110000_foto_e_recado.sql` | Foto de perfil (Storage privado `avatars`) e recado |
| `20261107120000_boas_vindas.sql` | Tela de boas-vindas: registra quando a pessoa respondeu as perguntas do perfil (uma única vez) |
| `20261107130000_colaboradores.sql` | Diretório de colaboradores (busca e perfil do colega) e início de conversa individual |
| `20261107140000_filtros_colaboradores.sql` | Busca de colaboradores por nome com filtros de setor e cargo |
| `20261107150000_lista_conversas_nao_lidas.sql` | Lista de conversas com não lidas, foto do contato e nomes dos participantes; marca a conversa como lida |
| `20261107160000_grupos.sql` | Grupos: criar, adicionar/remover participantes, administradores, renomear e sair (quem sai fica registrado, sem apagar) |
| `20261107170000_dados_do_grupo.sql` | Descrição e foto do grupo (Storage privado `group-avatars`, só participantes veem); só administradores editam |
| `20261107180000_notificacoes_push.sql` | Notificações push: aparelhos registrados (cada um vê só os seus), aviso automático a cada mensagem nova, senha interna e chaves geradas no próprio servidor |

`ti_preencher_dados_colaborador.sql`: modelo para a TI preencher nome, nascimento, setor, cargo e telefone de um colaborador.

`seed_teste_busca.sql` cria conversas de exemplo para testar a busca. Use só em ambiente de teste.

## Regras de acesso (resumo)

- Só colaboradores **ativos** e **logados** acessam dados.
- Cada pessoa só vê as conversas **de que participa**, e as mensagens delas.
- A busca usa as mesmas regras, então nunca mostra conversas de outras pessoas.
- Mensagens não podem ser apagadas de verdade (auditoria, decisão D2).
- A marcação de leitura (`conversation_reads`) é privada: cada pessoa só vê a própria, e só grava pela função `mark_conversation_read`.
- Grupos: só administradores adicionam, removem, renomeiam e mudam administradores. Quem sai ou é removido perde o acesso na hora (inclusive ao tempo real), mas o registro fica guardado (D2).
- O tempo real (Realtime) também respeita essas regras: cada pessoa só recebe mensagens das próprias conversas.

## Função de envio de notificações (`functions/send-push`)

Roda no Supabase (Edge Function) e manda as notificações para os aparelhos.
Publicar **depois** de rodar `20261107180000_notificacoes_push.sql`:

- **Pelo painel:** Edge Functions → Deploy a new function → Via Editor → nome `send-push` →
  colar `functions/send-push/index.ts` → em configurações, **desligar "Verify JWT"** → Deploy.
- **Ou pela API**, com um token pessoal do Supabase (temporário, nunca gravado no repositório).

"Verify JWT" fica desligado porque o banco chama a função sem login; a função confere
sozinha a senha interna (chamada do banco) ou o login do colaborador (chamada do app).
Não é preciso configurar segredo nenhum: as chaves de envio são geradas pela própria função
na primeira vez e ficam guardadas no esquema `private` do banco.
