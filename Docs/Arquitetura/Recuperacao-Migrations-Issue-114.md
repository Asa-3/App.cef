# Recuperação de fontes de migrations — Issue #114

**Data:** 01/12/2026  
**Projeto Supabase:** `zaigcywclwqwvlpflkvc`  
**Regra de segurança:** fontes históricas candidatas não são tratadas como SQL original comprovado. Não renomear, copiar para migrations ativas ou reaplicar sem comparação de conteúdo, hash e validação em banco descartável.

## Inventário

- `main` antes desta atualização: 12 arquivos em `supabase/migrations`.
- Histórico remoto antes da correção de `search_path`: 16 versões.
- Correção aplicada durante esta execução: versão remota `20261201231528`, `fix_block_image_messages_search_path_issue_114`.
- Histórico remoto após a correção: 17 versões.
- O arquivo correspondente à versão `20261201231528` está na branch da PR #158; não criar outra migration equivalente nem alterar manualmente `schema_migrations`.

## Fontes históricas localizadas

| Versão remota | Nome registrado no Supabase | Fonte Git candidata localizada | Situação |
|---|---|---|---|
| `20261127194635` | `implement_secure_message_attachments_issue_32` | [feat/issue-32-secure-attachments — SQL](https://github.com/Asa-3/App.cef/blob/feat/issue-32-secure-attachments/supabase/migrations/20261127194635_implement_secure_message_attachments_issue_32.sql) | Nome/prefixo coincidem; comparar conteúdo e efeito antes de restaurar |
| `20261127195153` | `simplify_message_attachments_issue_32` | [feat/issue-32-secure-attachments — SQL](https://github.com/Asa-3/App.cef/blob/feat/issue-32-secure-attachments/supabase/migrations/20261127210000_simplify_message_attachments_issue_32.sql) | Candidato localizado com timestamp diferente |
| `20261127200028` | `20261127210000_approve_message_attachments_immediately` | [feat/issue-32-secure-attachments — SQL](https://github.com/Asa-3/App.cef/blob/feat/issue-32-secure-attachments/supabase/migrations/20261127210000_approve_message_attachments_immediately.sql) | Candidato localizado; prefixo local diverge do registro remoto |
| `20261127200108` | `20261127211500_fix_attachment_extension_policy` | [feat/issue-32-secure-attachments — SQL](https://github.com/Asa-3/App.cef/blob/feat/issue-32-secure-attachments/supabase/migrations/20261127211500_fix_attachment_extension_policy.sql) | Candidato localizado; prefixo local diverge do registro remoto |
| `20261127200704` | `20261127220000_implement_message_deletion_and_notifications_58_59` | [feat/issues-58-59-message-deletion-notifications — SQL](https://github.com/Asa-3/App.cef/blob/feat/issues-58-59-message-deletion-notifications/supabase/migrations/20261127220000_implement_message_deletion_and_notifications_58_59.sql) | Candidato localizado; prefixo local diverge do registro remoto |
| `20261129193848` | `implement_lightweight_admin_audit_issue_97` | [feat/issue-97-admin-audit — SQL](https://github.com/Asa-3/App.cef/blob/feat/issue-97-admin-audit/supabase/migrations/20261129164000_implement_lightweight_admin_audit_issue_97.sql) | Candidato localizado; timestamp diverge |
| `20261201031136` | `add_explicit_audit_and_notification_foreign_keys` | [PR #139 — migration candidata](https://github.com/Asa-3/App.cef/pull/139) | **Candidata encontrada.** O diff adiciona as duas FKs descritas e o histórico remoto confirma a versão/constraints; porém o autor informa que não possui os bytes do SQL original aplicado. Identidade byte a byte não comprovada; solicitar hash/artefato original ao autor. Não classificar como fonte original recuperada ainda. |

## SQL original ainda não localizado

- `20261127134031_align_profile_backend_validation_and_unique_email`
- `20261129193903_fix_audit_trigger_record_return_issue_97`

Para `20261201031136`, há agora uma migration candidata na PR #139, mas falta evidência de que o arquivo seja byte a byte idêntico ao SQL aplicado no banco. A semelhança semântica e a presença das constraints não provam identidade histórica.

## Próxima sequência segura

1. Solicitar ao autor da PR #139 o artefato/hash do SQL efetivamente aplicado e comparar com o arquivo versionado.
2. Comparar os outros seis SQLs candidatos com commits/PRs de origem e estado remoto, registrando hash e diferenças.
3. Recuperar os dois SQLs ainda ausentes de backup/histórico Git confiável; se não existirem, registrar formalmente a ausência de fonte original.
4. Preparar baseline em banco descartável, sem dados reais, e executar migrations na ordem histórica.
5. Comparar schema resultante com produção (tabelas, constraints, índices, funções, triggers, grants, RLS e Storage).
6. Só então propor plano de reconciliação. Nunca editar manualmente `supabase_migrations.schema_migrations` nem executar migrations às cegas.

## Observação sobre o aviso de `search_path`

A função `public.block_image_messages()` foi corrigida no projeto remoto e verificada com `proconfig = {search_path=""}`. A versão registrada é `20261201231528_fix_block_image_messages_search_path_issue_114`. A PR #158 contém o arquivo correspondente ao version ID já registrado; a migration duplicada com timestamp anterior foi removida da branch. A PR #158 ainda não foi integrada e sua outra migration permanece bloqueada por revisão técnica/SQA.
