# Recuperação de fontes de migrations — Issue #114

**Data:** 01/12/2026  
**Projeto Supabase:** `zaigcywclwqwvlpflkvc`  
**Regra de segurança:** os arquivos abaixo são fontes históricas candidatas. Não foram renomeados, copiados para o diretório ativo de migrations nem reaplicados. Nomes e timestamps divergentes exigem comparação semântica antes de qualquer reconciliação.

## Inventário

- `main` antes desta atualização: 12 arquivos em `supabase/migrations`.
- Histórico remoto antes da correção do `search_path`: 16 versões.
- Correção aplicada durante esta execução: versão remota `20261201231528`, `fix_block_image_messages_search_path_issue_114`.
- Histórico remoto após a correção: 17 versões.
- A migration nova ainda precisa ser integrada ao repositório por PR; não alterar `schema_migrations` para fazer contagens coincidirem.

## Fontes históricas localizadas

| Versão remota | Nome registrado no Supabase | Fonte Git candidata localizada | Situação |
|---|---|---|---|
| `20261127194635` | `implement_secure_message_attachments_issue_32` | [feat/issue-32-secure-attachments — SQL](https://github.com/Asa-3/App.cef/blob/feat/issue-32-secure-attachments/supabase/migrations/20261127194635_implement_secure_message_attachments_issue_32.sql) | Nome/prefixo coincidem; comparar contra estado final antes de restaurar |
| `20261127195153` | `simplify_message_attachments_issue_32` | [feat/issue-32-secure-attachments — SQL](https://github.com/Asa-3/App.cef/blob/feat/issue-32-secure-attachments/supabase/migrations/20261127210000_simplify_message_attachments_issue_32.sql) | SQL candidato localizado com timestamp diferente |
| `20261127200028` | `20261127210000_approve_message_attachments_immediately` | [feat/issue-32-secure-attachments — SQL](https://github.com/Asa-3/App.cef/blob/feat/issue-32-secure-attachments/supabase/migrations/20261127210000_approve_message_attachments_immediately.sql) | SQL candidato localizado; prefixo local diverge do registro remoto |
| `20261127200108` | `20261127211500_fix_attachment_extension_policy` | [feat/issue-32-secure-attachments — SQL](https://github.com/Asa-3/App.cef/blob/feat/issue-32-secure-attachments/supabase/migrations/20261127211500_fix_attachment_extension_policy.sql) | SQL candidato localizado; prefixo local diverge do registro remoto |
| `20261127200704` | `20261127220000_implement_message_deletion_and_notifications_58_59` | [feat/issues-58-59-message-deletion-notifications — SQL](https://github.com/Asa-3/App.cef/blob/feat/issues-58-59-message-deletion-notifications/supabase/migrations/20261127220000_implement_message_deletion_and_notifications_58_59.sql) | SQL candidato localizado; prefixo local diverge do registro remoto |
| `20261129193848` | `implement_lightweight_admin_audit_issue_97` | [feat/issue-97-admin-audit — SQL](https://github.com/Asa-3/App.cef/blob/feat/issue-97-admin-audit/supabase/migrations/20261129164000_implement_lightweight_admin_audit_issue_97.sql) | SQL candidato localizado; timestamp diverge |

## SQL original ainda não localizado

- `20261127134031_align_profile_backend_validation_and_unique_email`
- `20261129193903_fix_audit_trigger_record_return_issue_97`
- `20261201031136_add_explicit_audit_and_notification_foreign_keys`

A presença de alterações equivalentes no schema atual ou em outras migrations não substitui a recuperação do SQL histórico. Não reconstruir esses arquivos por aproximação.

## Próxima sequência segura

1. Comparar os seis SQLs candidatos com os commits/PRs de origem e com o estado remoto atual, registrando hash e diferenças.
2. Recuperar os três SQLs ausentes de artefatos/backup/histórico Git confiável; se não existirem, registrar formalmente que não há fonte original.
3. Preparar um baseline de reconstrução em banco descartável, sem dados reais, e executar todas as migrations na ordem histórica.
4. Comparar o schema resultante com produção (tabelas, constraints, índices, funções, triggers, grants, RLS e Storage).
5. Só depois propor um plano de reconciliação de histórico; nunca editar manualmente `supabase_migrations.schema_migrations` nem executar migrations às cegas.

## Observação sobre o aviso de `search_path`

A função `public.block_image_messages()` foi corrigida no projeto remoto e verificada com `proconfig = {search_path=""}`. A versão registrada é `20261201231528_fix_block_image_messages_search_path_issue_114`. A PR #158 foi atualizada para carregar o arquivo `20261201231528_fix_block_image_messages_search_path_issue_114.sql`, correspondente ao version ID já registrado remotamente; a migration duplicada com timestamp anterior foi removida da branch.
