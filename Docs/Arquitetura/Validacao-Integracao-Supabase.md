# Validação de integração, schema e RLS do Supabase

**Data da verificação:** 01/12/2026  
**Projeto:** `zaigcywclwqwvlpflkvc` (`us-east-1`)  
**Escopo:** inspeção somente leitura do banco remoto e comparação do histórico de migrations com `main`.  
**Importante:** esta verificação não altera o banco e não representa homologação funcional, teste de autorização com usuários reais ou aprovação de deploy.

## Resultado executivo

A conexão com o projeto Supabase foi confirmada. O banco remoto está ativo e foi possível consultar catálogo PostgreSQL, histórico de migrations, políticas RLS e Supabase Security Advisors.

**A arquitetura ainda não pode ser considerada validada para encerramento da Issue #86.** Foram encontrados bloqueios objetivos:

1. O histórico remoto registra 16 migrations, enquanto `main` contém 9 arquivos no diretório `supabase/migrations`.
2. Apenas 6 versões de migration coincidem exatamente entre o histórico remoto e os nomes dos arquivos em `main`.
3. Há 10 versões registradas no banco sem arquivo com o mesmo prefixo de versão em `main`; 3 arquivos em `main` não têm versão correspondente no histórico remoto.
4. Os Security Advisors reportam 27 funções `SECURITY DEFINER` executáveis por `authenticated`, uma função com `search_path` mutável e proteção contra senhas vazadas desabilitada.
5. Duas tabelas do schema `private` têm RLS habilitado sem políticas. Isso pode ser intencional se o acesso for exclusivamente por funções privilegiadas, mas requer confirmação de uso e de grants.

Nenhuma migration foi aplicada, nenhuma policy foi alterada e nenhum dado foi modificado.

## Evidências coletadas

### Projeto e migrations

O projeto remoto consultado foi `zaigcywclwqwvlpflkvc`, região `us-east-1`.

Histórico remoto consultado em `supabase_migrations.schema_migrations`:

| Versão | Nome registrado |
|---|---|
| 20261126200634 | harden_rls_permissions_issue_26 |
| 20261126200721 | implement_admin_and_group_history_authorization_issue_26 |
| 20261127134031 | align_profile_backend_validation_and_unique_email |
| 20261127193908 | grant_group_admin_helper_for_storage_policies_issue_26 |
| 20261127193939 | make_group_admin_helper_security_invoker_issue_26 |
| 20261127194635 | implement_secure_message_attachments_issue_32 |
| 20261127195153 | simplify_message_attachments_issue_32 |
| 20261127200028 | 20261127210000_approve_message_attachments_immediately |
| 20261127200108 | 20261127211500_fix_attachment_extension_policy |
| 20261127200704 | 20261127220000_implement_message_deletion_and_notifications_58_59 |
| 20261128180628 | complete_profile_backend_services_issue_27 |
| 20261128182549 | implement_conversation_requests_issue_52 |
| 20261129193848 | implement_lightweight_admin_audit_issue_97 |
| 20261129193903 | fix_audit_trigger_record_return_issue_97 |
| 20261201031136 | add_explicit_audit_and_notification_foreign_keys |
| 20261201031558 | reconcile_foreign_key_support_indexes_issue_121 |

Arquivos encontrados em `main`:

- `20261126200634_harden_rls_permissions_issue_26.sql`
- `20261126200721_implement_admin_and_group_history_authorization_issue_26.sql`
- `20261127193908_grant_group_admin_helper_for_storage_policies_issue_26.sql`
- `20261127193939_make_group_admin_helper_security_invoker_issue_26.sql`
- `20261128180628_complete_profile_backend_services_issue_27.sql`
- `20261128182549_implement_conversation_requests_issue_52.sql`
- `20261129164000_implement_lightweight_admin_audit_issue_97.sql`
- `20261129220000_add_foreign_key_support_indexes.sql`
- `20261130231000_defer_attachment_notifications_until_upload.sql`

A divergência impede afirmar que um ambiente novo reproduzirá o banco remoto com segurança. **Não se deve executar `db push`, reaplicar migrations antigas, alterar a tabela de histórico ou marcar migrations como aplicadas apenas para fazer os números coincidirem.** Primeiro é necessário recuperar o SQL original e validar dependências e estado atual.

### Schema e RLS

A consulta de catálogo confirmou que todas as tabelas do schema `public` inspecionadas estão com RLS habilitado. A contagem observada foi de 13 tabelas públicas e 16 policies em `public`. Também foram observadas 14 policies em uma tabela do schema `storage`.

Os Security Advisors identificaram:

- `private.push_sent`: RLS habilitado sem policy.
- `private.push_settings`: RLS habilitado sem policy.

A ausência de policies não é, isoladamente, uma falha se essas tabelas não forem acessíveis diretamente pelos papéis da aplicação. É necessário confirmar grants, chamadas indiretas e a intenção arquitetural antes de adicionar policies.

### Funções privilegiadas

O Security Advisor reportou 27 funções `SECURITY DEFINER` do schema `public` executáveis por `authenticated`. Esse alerta exige revisão função a função; não é seguro revogar EXECUTE em lote, pois várias podem ser RPCs legítimas usadas pelo frontend.

A revisão deve confirmar, para cada função:

- validação de `auth.uid()` e usuário ativo;
- checagem de papel administrativo quando aplicável;
- validação de participação e escopo da conversa/recurso;
- prevenção de acesso horizontal entre usuários;
- `search_path` fixo e referências qualificadas;
- grants mínimos por papel.

O advisor também reportou `public.block_image_messages` com `search_path` mutável. A correção deve preservar a definição e comportamento atuais, fixando o caminho explicitamente após revisão da função.

### Autenticação

O Security Advisor reportou `auth_leaked_password_protection`: proteção contra senhas comprometidas desabilitada. A recomendação original de ativação fica superada, exclusivamente para a entrega acadêmica, pela DEC-INT-PO-148-001 (alternativa B, D01–D10, homologada em 01/12/2026): manter Supabase Free, sem gastos ou upgrade, aceitar temporariamente o risco residual específico e preservar os demais controles homologados, incluindo senha mínima de oito caracteres. O alerta permanece conhecido e não tecnicamente resolvido. A ativação e os testes específicos do recurso pago não são aplicáveis à alternativa B; os testes dos controles gratuitos permanecem exigíveis. Referências: issue #148 e PR documental #152 (integração à main pendente).

### Storage e anexos

Os buckets `avatars`, `group-avatars`, `chat-media` e `message-attachments` foram encontrados como privados. O bucket `message-attachments` tem limite de 50 MiB e permite PDF/JPEG. A existência/configuração do bucket não comprova que todas as policies de leitura, upload, substituição e exclusão estejam corretas; esses fluxos ainda precisam de testes com usuários autorizados e não autorizados.

A migration `20261130231000_defer_attachment_notifications_until_upload.sql` está em `main`, mas sua versão não consta no histórico remoto consultado. A aplicação dessa migration não deve ser presumida. O frontend também precisa ser testado ponta a ponta com upload real e confirmação da mensagem.

## Plano de correção seguro

1. Recuperar os arquivos SQL originais das 10 versões remotas ausentes do repositório, a partir do histórico Git, artefatos de CI ou backup confiável. Não reconstruir SQL por aproximação a partir do schema atual.
2. Investigar os três arquivos de `main` sem versão equivalente no histórico remoto. Determinar se são migrations ainda não aplicadas, migrations substituídas ou arquivos com timestamp incorreto.
3. Comparar os SQL recuperados com o schema remoto e testar uma reconstrução em projeto Supabase descartável antes de qualquer alteração de produção.
4. Revisar as 27 funções privilegiadas e ajustar somente as que não comprovarem autorização adequada.
5. Fixar o `search_path` de `block_image_messages` após validar sua definição.
6. Avaliar grants e necessidade das policies em `private.push_sent` e `private.push_settings`.
7. Conforme DEC-INT-PO-148-001, registrar evidência do Advisor e confirmar plano gratuito e ausência de custos; DEV/SQA devem testar os controles de autenticação disponíveis. Não ativar recurso pago nem contratar upgrade. Reavaliar em eventual uso corporativo real.
8. Executar testes RLS positivos e negativos com pelo menos duas contas distintas, além dos testes de Storage e anexos.
9. Confirmar build, CI e deploy em ambiente acessível; registrar links e resultados.

## Consultas de referência

As verificações foram realizadas em modo somente leitura. Para reproduzir os principais inventários:

```sql
select version, name
from supabase_migrations.schema_migrations
order by version;

select schemaname, tablename, policyname, roles, cmd, qual, with_check
from pg_policies
order by schemaname, tablename, policyname;

select n.nspname as schema_name,
       p.proname,
       pg_get_function_identity_arguments(p.oid) as arguments,
       p.prosecdef,
       p.proconfig,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prosecdef
order by p.proname;
```

## Decisão para a Issue #86

**Manter aberta.** A documentação da arquitetura e os inventários do banco avançaram, mas a divergência de migrations, os alertas de segurança e a ausência de testes de integração/RLS e evidência de deploy impedem marcar como concluídos os critérios de aceite de integração, schema, RLS e deploy.

Esta documentação registra o estado observado e o plano de fechamento; não declara o banco homologado nem substitui a revisão do DEV/SQA.


## Retificação do inventário — atualização da main em 01/12/2026

A contagem acima representa o snapshot da `main` no commit-base da PR #145. Após novas integrações na branch principal, a listagem foi refeita em 01/12/2026:

- Arquivos em `supabase/migrations` na `main`: **12**.
- Versões no histórico remoto do Supabase: **16**.
- Prefixos de versão coincidentes: **7**.
- Versões registradas no banco sem arquivo correspondente: **9**.
- Arquivos na `main` sem versão correspondente no histórico remoto: **5**.

Arquivos atuais na `main`:

- `20261126200634_harden_rls_permissions_issue_26.sql`
- `20261126200721_implement_admin_and_group_history_authorization_issue_26.sql`
- `20261127193908_grant_group_admin_helper_for_storage_policies_issue_26.sql`
- `20261127193939_make_group_admin_helper_security_invoker_issue_26.sql`
- `20261128180628_complete_profile_backend_services_issue_27.sql`
- `20261128182549_implement_conversation_requests_issue_52.sql`
- `20261129164000_implement_lightweight_admin_audit_issue_97.sql`
- `20261130231000_defer_attachment_notifications_until_upload.sql`
- `20261201031558_reconcile_foreign_key_support_indexes_issue_121.sql`
- `20261201040000_reconcile_legacy_app_admins_and_profile_name_history_issue_117.sql`
- `20261201040100_enforce_immutable_official_profile_name_issue_117.sql`
- `20261201050000_contact_nicknames_and_group_realtime_issue_117.sql`

Essa diferença é uma atualização de snapshot e não altera a recomendação: recuperar os SQLs originais e testar a reconstrução antes de qualquer reparo do histórico remoto. Não executar migrations em produção nem editar `schema_migrations` para forçar correspondência.


## Evidência de build e produção — atualização 01/12/2026

A inspeção do deployment Vercel da branch `main` encontrou:
- Deployment `dpl_6w8SfmgNBaDQuFyVE1mfTweBjvHA`, estado `READY`.
- Commit `d6a27700f8739009e842fb14051ff09116cb06a1`.
- Build executou `tsc -b && vite build` e terminou com `Build Completed`.
- 226 módulos transformados; publicação concluída.
- URL de produção: https://app-cef.vercel.app

Aviso não bloqueante do Vite: bundle JS principal ~672 kB (194,57 kB gzip), acima do limite de aviso de 500 kB. Recomenda-se code-splitting em trabalho separado de performance.

O deployment comprova build e publicação, mas não smoke tests nem autenticação, autorização, RLS, RPC ou fluxo real de anexos. A validação funcional segue atribuída a DEV/SQA.
