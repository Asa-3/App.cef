# Modelo de dados observado no Supabase — App.cef

**Data da inspeção:** 30/11/2026  
**Projeto:** `App.cef` (`zaigcywclwqwvlpflkvc`, região `us-east-1`)  
**Natureza:** inventário técnico do banco ativo; não é proposta de migração nem aprovação de requisitos.  
**Baseline funcional:** `Docs/Engenharia-de-Requisitos/Baseline_v2.0.0.md`.

**Nota de vigência:** seções 1–7 preservadas como fotografia histórica de 30/11/2026; seções 8–9 registram a atualização e as decisões posteriores.

## 1. Escopo e método

Inventário realizado por leitura do catálogo do Supabase: tabelas, colunas, chaves primárias, FKs, estado de RLS e histórico de migrations. Nenhum dado de usuário foi consultado ou alterado. Nenhuma migration, policy, função ou configuração foi aplicada durante esta inspeção.

Foram identificadas **10 tabelas no schema `public`**. Todas aparecem com RLS habilitada. Isso, isoladamente, não comprova que as policies estejam corretas ou completas.

## 2. Diagrama relacional observado

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "id"
  PROFILES ||--o{ CONVERSATIONS : "created_by"
  PROFILES ||--o{ CONVERSATION_MEMBERS : "user_id"
  PROFILES ||--o{ CONVERSATION_MEMBERS : "added_by"
  PROFILES ||--o{ MESSAGES : "sender_id"
  PROFILES ||--o{ PUSH_SUBSCRIPTIONS : "user_id"
  PROFILES ||--o{ NOTIFICATIONS : "recipient_id"
  PROFILES ||--o{ CONVERSATION_REQUESTS : "requester/recipient/responded_by"
  CONVERSATIONS ||--o{ CONVERSATION_MEMBERS : "conversation_id"
  CONVERSATIONS ||--o{ MESSAGES : "conversation_id"
  CONVERSATIONS ||--o{ NOTIFICATIONS : "conversation_id"
  CONVERSATIONS ||--o{ CONVERSATION_REQUESTS : "conversation_id"
  CONVERSATION_MEMBERS ||--o{ CONVERSATION_READS : "conversation_id + user_id"
  MESSAGES ||--o{ NOTIFICATIONS : "message_id"

  AUTH_USERS {
    uuid id PK
  }
  PROFILES {
    uuid id PK,FK
    text email
    text full_name
    text department
    text job_title
    text role
    boolean is_active
  }
  CONVERSATIONS {
    uuid id PK
    text type
    text title
    uuid created_by FK
    timestamptz created_at
    timestamptz last_message_at
    text description
    text avatar_path
  }
  CONVERSATION_MEMBERS {
    uuid conversation_id PK,FK
    uuid user_id PK,FK
    text role
    timestamptz joined_at
    timestamptz left_at
    uuid added_by FK
  }
  MESSAGES {
    uuid id PK
    uuid conversation_id FK
    uuid sender_id FK
    text body
    text kind
    timestamptz created_at
    timestamptz edited_at
    timestamptz deleted_at
    text attachment_path
  }
  CONVERSATION_READS {
    uuid conversation_id PK,FK
    uuid user_id PK,FK
    timestamptz last_read_at
  }
  NOTIFICATIONS {
    uuid id PK
    uuid recipient_id FK
    uuid actor_id
    uuid conversation_id FK
    uuid message_id FK
    text event_type
    timestamptz created_at
    timestamptz read_at
  }
  PUSH_SUBSCRIPTIONS {
    uuid id PK
    uuid user_id FK
    text endpoint
    text p256dh
    text auth_key
  }
  CONVERSATION_REQUESTS {
    uuid id PK
    uuid requester_id FK
    uuid recipient_id FK
    uuid responded_by FK
    uuid conversation_id FK
    text status
  }
  ADMIN_AUDIT_LOGS {
    uuid id PK
    uuid actor_id
    text action
    text target_type
    uuid target_id
    uuid conversation_id
    text result
    jsonb metadata
  }
  ADMIN_AUDIT_LOG {
    bigint id PK
    uuid actor_id
    text event_type
    text target_type
    text target_id
    text result
  }
```

O diagrama representa somente as FKs retornadas pelo catálogo. Campos sem FK declarada não foram convertidos em relacionamentos presumidos. `AUTH_USERS` representa `auth.users`, fora do schema público.

## 3. Inventário das tabelas públicas

| Tabela | Chave primária | Finalidade inferida do esquema | Observações |
|---|---|---|---|
| `profiles` | `id` | Perfil vinculado a `auth.users` | Contém `department` como texto; não existe tabela `departments` observada. |
| `conversations` | `id` | Conversas diretas e em grupo | `type` aceita `direct` e `group`. |
| `conversation_members` | `conversation_id, user_id` | Participantes e papel no grupo | `role` aceita `member` e `admin`; possui `left_at`. |
| `messages` | `id` | Mensagens e metadados de anexos | `kind` aceita text/image/audio/file; conteúdo limitado a 1–4000 caracteres. |
| `conversation_reads` | `conversation_id, user_id` | Última leitura por participante | FK composta para `conversation_members`. |
| `notifications` | `id` | Inbox persistente por destinatário | `event_type` observado limitado a `new_message`; `read_at` é leitura da notificação, não recibo de mensagem. |
| `push_subscriptions` | `id` | Assinaturas de push | Endpoint único; chaves de assinatura armazenadas. |
| `conversation_requests` | `id` | Solicitações de conversa direta | Status: pending/accepted/rejected/cancelled; comentário da tabela indica escrita por RPCs autenticadas. |
| `admin_audit_logs` | `id` | Trilha administrativa estruturada | UUID; `metadata` JSONB; comentário proíbe conteúdo de mensagens, senhas, tokens e segredos. |
| `admin_audit_log` | `id` | Registro de auditoria legado/alternativo | BIGINT; estrutura diferente de `admin_audit_logs`; finalidade e coexistência precisam ser confirmadas. |

### 3.1 Regras e restrições observadas

- `profiles.role`: valores permitidos `colaborador` e `admin_ti`.
- `profiles.is_active`: padrão `true`.
- `conversations.type`: `direct` ou `group`.
- `conversation_members.role`: `member` ou `admin`.
- `messages.body`: entre 1 e 4000 caracteres.
- `messages.kind`: `text`, `image`, `audio` ou `file`.
- `conversation_requests.status`: `pending`, `accepted`, `rejected` ou `cancelled`.
- `notifications.event_type`: atualmente `new_message`.

## 4. Migrations registradas

O histórico do banco retornou 14 migrations:

1. `20261126200634_harden_rls_permissions_issue_26`
2. `20261126200721_implement_admin_and_group_history_authorization_issue_26`
3. `20261127134031_align_profile_backend_validation_and_unique_email`
4. `20261127193908_grant_group_admin_helper_for_storage_policies_issue_26`
5. `20261127193939_make_group_admin_helper_security_invoker_issue_26`
6. `20261127194635_implement_secure_message_attachments_issue_32`
7. `20261127195153_simplify_message_attachments_issue_32`
8. `20261127200028_20261127210000_approve_message_attachments_immediately`
9. `20261127200108_20261127211500_fix_attachment_extension_policy`
10. `20261127200704_20261127220000_implement_message_deletion_and_notifications_58_59`
11. `20261128180628_complete_profile_backend_services_issue_27`
12. `20261128182549_implement_conversation_requests_issue_52`
13. `20261129193848_implement_lightweight_admin_audit_issue_97`
14. `20261129193903_fix_audit_trigger_record_return_issue_97`

O histórico confirma que houve alterações relacionadas a RLS/autorização, perfis, anexos, mensagens/notificações, solicitações de conversa e auditoria. Não substitui revisão do conteúdo SQL nem testes funcionais/negativos.

## 5. Lacunas e decisões pendentes

1. **Organizações e departamentos:** não foi observada tabela própria de organizações ou departamentos. O perfil possui apenas `department` textual. Não criar tabelas sem requisito e decisão do PO.
2. **Papéis:** decisão do PO DEC-INT-PO-009-001 D02-B confirma `colaborador` = Funcionário e `admin_ti` = Administrador. Manter os identificadores técnicos e permissões homologadas; a equivalência semântica não comprova que policies, grants ou implementação estejam corretos. Não renomear valores por esta decisão.
3. **Auditoria duplicada:** `admin_audit_log` e `admin_audit_logs` coexistem com formatos distintos. Identificar consumidores, triggers e histórico antes de consolidar ou descontinuar qualquer uma.
4. **Integridade:** `notifications.actor_id`, `admin_audit_logs.actor_id`, `admin_audit_logs.target_id` e `admin_audit_logs.conversation_id` não apresentaram FKs no inventário consultado. Confirmar se é intencional.
5. **RLS:** as 10 tabelas públicas aparecem com RLS habilitada; políticas precisam de revisão por operação e papel. RLS habilitada não prova isolamento correto.
6. **Schemas privados:** os advisors apontaram `private.push_sent` e `private.push_settings` com RLS habilitada, mas sem policies. Avaliar necessidade de acesso e exposição antes de alterar.
7. **Funções privilegiadas:** os advisors sinalizaram 24 funções `SECURITY DEFINER` executáveis por `authenticated`; revisar necessidade, autorização interna, search_path e privilégios. Não revogar permissões em lote sem análise de chamadas legítimas.
8. **Auth:** advisor indica proteção contra senhas vazadas desabilitada. Validar a política com o responsável de produto/segurança.
9. **Storage:** revisar policies dos buckets/objetos e vínculo com participantes; a existência de migrations de anexos não substitui testes de acesso negativo.

## 6. Estado de segurança observado (30/11/2026)

Advisors Supabase retornaram:
- 2 tabelas privadas com RLS sem policy (`private.push_sent`, `private.push_settings`);
- 1 função com search_path mutável (`public.block_image_messages`);
- 24 funções `SECURITY DEFINER` executáveis por `authenticated`;
- proteção contra senhas vazadas desabilitada.

Os avisos são itens de auditoria, não prova automática de exploração. A correção exige análise de privilégio mínimo e testes de regressão. Referências:
- [RLS e segurança de banco](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Segurança de autenticação](https://supabase.com/docs/guides/auth/password-security)
- [Linter de banco — search_path](https://supabase.com/docs/guides/database/database-linter?lint=0011_function_search_path_mutable)
- [Linter — funções SECURITY DEFINER](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable)

## 7. Critérios para validar a arquitetura do banco

- Modelo revisado por desenvolvimento, QA e PO.
- Entidades e papéis reconciliados com a baseline v2.0.0.
- FKs, constraints e índices conferidos com migrations versionadas.
- Policies RLS revisadas por tabela/operação, com testes positivos e negativos por perfil.
- Funções privilegiadas e Storage revisados com princípio do menor privilégio.
- Auditoria duplicada esclarecida sem apagar histórico.
- Decisões pendentes registradas e aprovadas antes de qualquer mudança estrutural.

**Decisão de produto incorporada:** em 30/11/2026, o PO aprovou a equivalência semântica `colaborador` = Funcionário e `admin_ti` = Administrador (DEC-INT-PO-009-001 D02-B), preservando identificadores técnicos e permissões homologadas.

**Conclusão:** este documento registra o modelo realmente observado no projeto Supabase em 30/11/2026. Ele atende à etapa de inventário e fornece um ERD inicial, mas não declara o banco homologado, seguro ou integralmente aderente aos requisitos. A revisão técnica/DEV/SQA e a confirmação de lacunas de organização/departamento continuam pendentes. Nenhuma alteração foi aplicada ao banco.


---

## 8. Atualização técnica e decisão de escopo — 01/12/2026

### 8.1 Decisão do PO: uma única empresa

Em 01/12/2026, o PO definiu que o MVP atenderá **uma única empresa** e que o departamento continuará armazenado como texto em `profiles.department`.

Consequências para o modelo:
- Não criar tabela `organizations`/ `companies` nem vínculo de organização por usuário.
- Não criar tabela `departments`, FK ou cadastro administrativo de departamentos.
- Preservar `profiles.department` como campo textual opcional.
- Não executar migration para essa decisão: o schema existente já atende ao escopo escolhido.
- Qualquer suporte futuro a múltiplas empresas ou gestão formal de departamentos deverá ser tratado como mudança de requisito, com nova decisão do PO e migration própria.

A lacuna anteriormente descrita como ausência de organizações/departamentos deixa de ser pendência de arquitetura para o MVP; passa a ser uma exclusão intencional de escopo.

### 8.2 Revalidação do catálogo Supabase

Consulta somente leitura ao projeto ativo em 01/12/2026 confirmou:
- **13 tabelas** no schema `public`: `admin_audit_log`, `admin_audit_logs`, `app_admins`, `contact_nicknames`, `conversation_members`, `conversation_reads`, `conversation_requests`, `conversations`, `messages`, `notifications`, `profile_name_changes`, `profiles` e `push_subscriptions`.
- RLS habilitada nas 13 tabelas públicas.
- 21 constraints de foreign key, incluindo a FK composta de `conversation_reads(conversation_id, user_id)` para `conversation_members(conversation_id, user_id)`.
- `profiles.department` permanece `text`, anulável, sem FK para tabela de departamentos.
- O histórico remoto de migrations retornou **16 versões aplicadas**, até `20261201031558`. As duas versões mais recentes são `20261201031136_add_explicit_audit_and_notification_foreign_keys` e `20261201031558_reconcile_foreign_key_support_indexes_issue_121`. Na consulta ao repositório `main` em 01/12/2026, a pasta `supabase/migrations/` continha **12 arquivos SQL**. Portanto, o histórico remoto (16) e os arquivos versionados na branch (12) ainda não estão reconciliados em relação 1:1; a investigação permanece separada na #121, sem inferir que arquivos ausentes devam ser recriados ou reaplicados.

A listagem anterior de dez tabelas e 14 migrations é mantida como fotografia histórica de 30/11/2026. Esta seção registra o inventário atualizado e corrige a contagem atual; não houve alteração de schema durante a auditoria.

### 8.3 Integridade e segurança — limites da validação

- As FKs e constraints foram lidas diretamente de `pg_constraint`; isso confirma a estrutura declarada, mas não substitui testes de comportamento.
- As 13 tabelas públicas têm RLS habilitada. A consulta às policies mostra regras por tabela e operação; a simples existência de policies não prova isolamento completo.
- Na consulta read-only ao Security Advisor em `2026-12-01T21:35:11.749Z`, foram retornados: duas tabelas privadas sem policies (`private.push_sent`, `private.push_settings`), uma função com `search_path` mutável (`public.block_image_messages`), **27 funções `SECURITY DEFINER` executáveis por `authenticated`** e proteção contra senhas vazadas desabilitada. A contagem de 27 é um snapshot do Advisor nessa data/hora, não uma conclusão de vulnerabilidade individual. Os avisos não foram corrigidos nesta issue e não devem ser confundidos com falhas comprovadas de autorização.
- Não foram executados testes autenticados positivos/negativos por perfil, nem testes de regressão de RLS.
- Não foi feita alteração no banco, nas policies, nas funções ou nas configurações de Auth.

### 8.4 Trabalho técnico restante para a #89

1. Revisão de desenvolvimento do ERD, constraints e correspondência entre migrations versionadas e schema ativo.
2. Revisão SQA das regras RLS e dos cenários de acesso positivo/negativo.
3. Rastrear os consumidores de `admin_audit_log` e `admin_audit_logs` para determinar se são estruturas distintas ou legado; não consolidar nem excluir sem evidência.
4. Validar tecnicamente a decisão de domínio registrada na revisão PO da PR #139 (ver seção 9), incluindo preservação histórica e comportamento das duas FKs.
5. Verificar divergências de migrations pendentes separadamente, sem aplicar DDL no escopo desta documentação.

**Conclusão atualizada:** a decisão de produto sobre organização/departamento está resolvida para o MVP. O schema não precisa de novas entidades por esse motivo. A fotografia de 01/12/2026 registra 13 tabelas públicas, 21 FKs e 16 versões de migration aplicadas; os 12 arquivos SQL encontrados em `main` ainda exigem reconciliação documental na #121. A #89 permanece aberta para revisão técnica, SQA e validação de integridade; esta atualização não declara o banco homologado operacionalmente.


### 8.5 Rastreamento das tabelas de auditoria

A inspeção das funções e triggers do banco identificou consumidores distintos:
- `admin_audit_log` recebe eventos pelo trigger `capture_admin_audit_event`, associado a alterações de perfis, grupos/conversas, membros de grupos e exclusão lógica de mensagens.
- `admin_audit_logs` recebe registro na RPC `delete_message` quando um administrador participante exclui mensagem de outro usuário.

Portanto, as duas tabelas **não são duplicatas comprovadas**: têm formatos diferentes e usos observados distintos. Não consolidar nem remover nenhuma delas nesta issue.

Os campos `target_id`/ `target_type` representam alvos polimórficos e não têm FK simples única. `notifications.actor_id` agora possui a FK `notifications_actor_id_fkey` para `profiles.id`, com `ON DELETE SET NULL`, registrada na migration `20261201031136` e verificada no catálogo em 01/12/2026. A constraint está aplicada no banco remoto; não reaplicar a migration. A semântica de domínio foi aprovada pelo PO na PR #139 em 01/12/2026 (ver seção 9); a comprovação técnica permanece pendente. Os demais campos de auditoria sem FK devem ser avaliados sob o requisito de preservação histórica, sem adicionar constraints que possam impedir exclusões legítimas ou apagar rastreabilidade.


### 8.6 Complemento do ERD — entidades presentes no catálogo atual

O ERD da seção 2 é a fotografia de 30/11/2026. Para representar também as três tabelas identificadas na revalidação de 01/12/2026, considerar as relações adicionais abaixo:

```mermaid
erDiagram
  PROFILES ||--o| APP_ADMINS : "user_id"
  PROFILES ||--o{ CONTACT_NICKNAMES : "owner_id"
  PROFILES ||--o{ CONTACT_NICKNAMES : "contact_id"
  PROFILES ||--o{ PROFILE_NAME_CHANGES : "profile_id"
  PROFILES ||--o{ PROFILE_NAME_CHANGES : "changed_by"

  APP_ADMINS {
    uuid user_id PK,FK
  }
  CONTACT_NICKNAMES {
    uuid owner_id PK,FK
    uuid contact_id PK,FK
    text nickname
  }
  PROFILE_NAME_CHANGES {
    bigint id PK
    uuid profile_id FK
    text old_name
    text new_name
    uuid changed_by FK
    timestamptz changed_at
  }
```

O complemento não altera a seção histórica nem cria novas relações. As cardinalidades ilustram as FKs declaradas; regras adicionais de unicidade/atividade devem ser consultadas nas constraints e policies correspondentes.

## 9. Reconciliação documental — decisão de domínio da PR #139

Fonte: [revisão PO #139](https://github.com/Asa-3/App.cef/pull/139#pullrequestreview-6140783762), 01/12/2026, commit `679fcc0e9273168bba51eb07d7171a33f2576145`. A aprovação é de domínio, não homologação técnica.

| Relação | Semântica aprovada | Condição preservada |
|---|---|---|
| notifications.actor_id → profiles.id | ON DELETE SET NULL | Preservar notificação e nome histórico quando exigido pela baseline; não depender exclusivamente do perfil excluído. |
| admin_audit_logs.conversation_id → conversations.id | ON DELETE SET NULL | Preservar registro de auditoria e snapshots históricos de autoria. |
| Campos actor_id da auditoria | Sem FK, snapshots históricos | Preservar atribuição histórica; validar retenção de um ano e ausência de conteúdo sensível. |
| target_id polimórfico | Sem FK genérica | Preservar rastreabilidade e validar integridade conforme tipo de alvo. |

Complemento relacional das duas FKs reportadas no catálogo de 01/12/2026 (referências opcionais após exclusão):

```mermaid
erDiagram
  PROFILES |o--o{ NOTIFICATIONS : "actor_id (SET NULL)"
  CONVERSATIONS |o--o{ ADMIN_AUDIT_LOGS : "conversation_id (SET NULL)"
```

A migration `20261201031136` é reportada como já aplicada; não reaplicar. O catálogo reportado e o arquivo da PR #139 não comprovam equivalência byte a byte com o SQL originalmente executado. Evidência independente do autor, revisão DEV/Tech Lead, testes SQA de exclusão e preservação histórica, RLS positiva/negativa e reconciliação #121 permanecem exigíveis. Os números da seção 8 são snapshots datados, não nova inspeção remota. A revisão Tech Lead da #138 sobre contagens e Advisor foi contemplada na seção 8, mas requer revalidação independente do ERD.

A [DEC-INT-PO-148-001](../Gestao/Encerramento-PO/PO-148/DEC-INT-PO-148-001.md), publicada pela PR #152, mantém Supabase Free, sem gastos ou upgrade; alerta de senhas vazadas conhecido e aceito temporariamente, não resolvido tecnicamente. Demais controles preservados; #148, #146 e #147 permanecem rastreadas. O campo department opcional observado não dispensa o preenchimento obrigatório de setor no fluxo inicial homologado; validar aderência sem alterar schema nesta PR.

Preservar baseline v2.0.0, 155 RF, 12 RNF, 60 PBIs, 412 CEN oficiais, 326 complementares, prazo 10/12/2026, postergação M09 e RF-SINC-014, descarte administrativo #120 e manutenção #121, RPO específico zero segundos, RPO geral 24 h, RTO 30 min, disponibilidade 99,9%, auditoria um ano e HOM-MVP-002/003 pendentes. Não autorizar DDL, alterações remotas, deploy manual, gastos, merge técnico ou encerramento de issues. Não presumir homologação técnica, conformidade jurídica ou reconciliação histórica integral.
