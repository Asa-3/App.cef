-- =====================================================================
-- USO DA TI / SQA: conferir se o banco está compatível com o app (issue #117)
-- Executar no Supabase: SQL Editor > New query > colar TUDO > Run
-- (com o seletor de role em "postgres").
--
-- SÓ LEITURA: não cria, não altera e não apaga nada.
-- Mostra uma tabela. A coluna "situacao" deve ser "ok" em tudo.
-- Onde aparecer "ATENÇÃO", mande o print para o Tech Lead / Claude.
-- Não mostra chaves, senhas nem dados pessoais.
-- =====================================================================

with
-- 1) Funções (RPC) que o app chama: precisam existir e o usuário logado precisa poder usar
rpc(nome) as (
  values ('add_group_members'), ('complete_my_onboarding'),
         ('conversation_display_title'), ('create_group'), ('delete_push_subscription'),
         ('get_colleague'), ('get_group_info'), ('leave_group'),
         ('list_colleague_filters'), ('list_group_members'), ('list_my_conversations'),
         ('mark_conversation_read'), ('remove_group_member'), ('rename_group'),
         ('save_push_subscription'), ('search_colleagues'), ('search_conversations'),
         ('search_messages'), ('set_contact_nickname'), ('set_group_admin'),
         ('set_group_avatar'), ('start_direct_conversation'), ('update_group_details'),
         ('update_my_avatar'), ('update_my_profile')
),
rpc_check as (
  select '1. Função do app' as area,
         r.nome as item,
         coalesce(string_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')', ' ; '), 'NÃO EXISTE') as valor,
         case
           when count(p.oid) = 0 then 'ATENÇÃO: função não existe'
           when not bool_or(has_function_privilege('authenticated', p.oid, 'execute')) then 'ATENÇÃO: usuário logado sem permissão (42501)'
           when count(p.oid) > 1 then 'ATENÇÃO: mais de uma versão'
           else 'ok'
         end as situacao
  from rpc r
  left join pg_proc p on p.proname = r.nome and p.pronamespace = 'public'::regnamespace
  group by r.nome
),
-- 2) Tabelas que o app lê/grava direto: permissão + regra de acesso (RLS) ligada
tab(nome, precisa) as (
  values ('profiles', 'SELECT'), ('conversations', 'SELECT'), ('conversation_members', 'SELECT'),
         ('messages', 'SELECT'), ('messages', 'INSERT'), ('contact_nicknames', 'SELECT')
),
tab_check as (
  select '2. Tabela' as area,
         t.nome || ' (' || t.precisa || ')' as item,
         case when c.oid is null then 'NÃO EXISTE'
              else 'RLS ' || case when c.relrowsecurity then 'ligada' else 'DESLIGADA' end end as valor,
         case
           when c.oid is null then 'ATENÇÃO: tabela não existe'
           when not c.relrowsecurity then 'ATENÇÃO: RLS desligada'
           when not has_table_privilege('authenticated', c.oid, t.precisa) then 'ATENÇÃO: usuário logado sem permissão de ' || t.precisa
           else 'ok'
         end
  from tab t
  left join pg_class c on c.relname = t.nome and c.relnamespace = 'public'::regnamespace
),
-- 3) Espaços de arquivos (Storage)
bk(nome) as (values ('avatars'), ('group-avatars'), ('chat-media'), ('message-attachments')),
bk_check as (
  select '3. Espaço de arquivos' as area,
         k.nome as item,
         case when b.id is null then 'NÃO EXISTE'
              else 'público=' || b.public::text || ' | limite=' || coalesce(b.file_size_limit::text, '-')
                   || ' | tipos=' || coalesce(array_to_string(b.allowed_mime_types, ', '), 'todos') end,
         case
           when b.id is null then 'ATENÇÃO: espaço não existe'
           when b.public then 'ATENÇÃO: espaço público'
           when k.nome in ('chat-media', 'message-attachments') and not ('application/pdf' = any (coalesce(b.allowed_mime_types, array['application/pdf'])))
             then 'ATENÇÃO: não aceita PDF'
           when k.nome = 'message-attachments' and not ('image/jpeg' = any (coalesce(b.allowed_mime_types, array['image/jpeg'])))
             then 'ATENÇÃO: não aceita JPEG'
           when k.nome = 'message-attachments' and b.file_size_limit is null
             then 'ATENÇÃO: confirmar limite global para PDF 2 GB / JPEG 20 MB'
           when k.nome = 'message-attachments' and b.file_size_limit < 2147483648
             then 'ATENÇÃO: limite do bucket inferior ao requisito PDF 2 GB'
           else 'ok'
         end
  from bk k left join storage.buckets b on b.id = k.nome
),
-- 4) Regras de acesso dos arquivos (Storage): ler e enviar
pol_check as (
  select '4. Regra de arquivos' as area,
         x.bucket || ' (' || x.cmd || ')' as item,
         coalesce((select string_agg(policyname, ' | ') from pg_policies
                   where schemaname = 'storage' and tablename = 'objects' and cmd in (x.cmd, 'ALL')
                     and coalesce(qual, '') || coalesce(with_check, '') like '%''' || x.bucket || '''%'), 'NENHUMA') as valor,
         case when exists (select 1 from pg_policies
                           where schemaname = 'storage' and tablename = 'objects' and cmd in (x.cmd, 'ALL')
                             and coalesce(qual, '') || coalesce(with_check, '') like '%''' || x.bucket || '''%')
              then 'ok' else 'ATENÇÃO: sem regra' end
  from (values ('chat-media', 'SELECT'), ('chat-media', 'INSERT'),
               ('avatars', 'SELECT'), ('avatars', 'INSERT'),
               ('group-avatars', 'SELECT'), ('group-avatars', 'INSERT'),
               ('message-attachments', 'SELECT'), ('message-attachments', 'INSERT')) as x(bucket, cmd)
),
-- 5) Tempo real: tabelas que o app escuta
rt_check as (
  select '5. Tempo real' as area,
         t.nome as item,
         case when exists (select 1 from pg_publication_tables
                           where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t.nome)
              then 'ligado' else 'desligado' end,
         case when exists (select 1 from pg_publication_tables
                           where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t.nome)
              then 'ok' else 'ATENÇÃO: Realtime de participantes não está habilitado (migration 20261201050000)' end
  from (values ('messages'), ('conversation_members')) as t(nome)
),
-- 6) Pontos de conflito entre as migrations do app e as do time (CF-114-01 a 04)
cf_check as (
  select '6. Conflito' as area, 'CF-114-01 conversa individual' as item,
         'solicitações (#52): ' || case when to_regclass('public.conversation_requests') is null then 'não aplicada' else 'tabela existe' end as valor,
         case when coalesce(has_function_privilege('authenticated', to_regprocedure('public.start_direct_conversation(uuid)'), 'execute'), false)
              then 'ok (app abre conversa direto)' else 'ATENÇÃO: app não consegue abrir conversa individual' end
  union all
  select '6. Conflito', 'CF-114-02 regra de leitura de mensagens',
         coalesce((select left(qual, 120) from pg_policies
                   where schemaname = 'public' and tablename = 'messages' and policyname = 'Participantes leem mensagens'), 'NENHUMA'),
         case when exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'messages' and cmd = 'SELECT')
              then 'ok (conferir qual versão está ativa)' else 'ATENÇÃO: ninguém lê mensagens' end
  union all
  select '6. Conflito', 'CF-114-03 auditoria (#97)',
         case when to_regclass('public.admin_audit_log') is null then 'não aplicada' else 'tabela existe' end,
         'informativo'
),
-- 7) Administração e trilha histórica: papéis oficiais, sem RPC de renomeação
admin_check as (
  select '7. Administração e histórico' as area,
         x.item,
         x.valor,
         x.situacao
    from (
      select 'app_admins (deve estar removida)' as item,
             coalesce(to_regclass('public.app_admins')::text, 'ausente') as valor,
             case when to_regclass('public.app_admins') is null then 'ok' else 'ATENÇÃO: registro paralelo de administradores' end as situacao
      union all
      select 'admin_update_colleague_name (deve estar ausente)',
             coalesce(to_regprocedure('public.admin_update_colleague_name(uuid,text)')::text, 'ausente'),
             case when to_regprocedure('public.admin_update_colleague_name(uuid,text)') is null then 'ok' else 'ATENÇÃO: renomeação administrativa ainda disponível' end
      union all
      select 'is_app_admin (deve estar ausente)',
             coalesce(to_regprocedure('public.is_app_admin()')::text, 'ausente'),
             case when to_regprocedure('public.is_app_admin()') is null then 'ok' else 'ATENÇÃO: função de papel paralela ainda existe' end
      union all
      select 'is_admin_user (papel oficial)',
             coalesce(to_regprocedure('public.is_admin_user()')::text, 'NÃO EXISTE'),
             case when to_regprocedure('public.is_admin_user()') is not null then 'ok' else 'ATENÇÃO: função de papel oficial ausente' end
      union all
      select 'profile_name_changes (histórico preservado e somente leitura)',
             case when to_regclass('public.profile_name_changes') is null then 'NÃO EXISTE'
                  else 'RLS=' || coalesce((select relrowsecurity::text from pg_class where oid = to_regclass('public.profile_name_changes')), 'false')
                       || '; SELECT=' || has_table_privilege('authenticated', to_regclass('public.profile_name_changes'), 'SELECT')::text
                       || '; INSERT=' || has_table_privilege('authenticated', to_regclass('public.profile_name_changes'), 'INSERT')::text
                       || '; UPDATE=' || has_table_privilege('authenticated', to_regclass('public.profile_name_changes'), 'UPDATE')::text
                       || '; DELETE=' || has_table_privilege('authenticated', to_regclass('public.profile_name_changes'), 'DELETE')::text end,
             case when to_regclass('public.profile_name_changes') is null then 'ATENÇÃO: histórico ausente'
                  when not (select relrowsecurity from pg_class where oid = to_regclass('public.profile_name_changes')) then 'ATENÇÃO: RLS desligada'
                  when not has_table_privilege('authenticated', to_regclass('public.profile_name_changes'), 'SELECT') then 'ATENÇÃO: SELECT ausente'
                  when has_table_privilege('authenticated', to_regclass('public.profile_name_changes'), 'INSERT')
                    or has_table_privilege('authenticated', to_regclass('public.profile_name_changes'), 'UPDATE')
                    or has_table_privilege('authenticated', to_regclass('public.profile_name_changes'), 'DELETE') then 'ATENÇÃO: escrita direta permitida'
                  else 'ok' end
      union all
      select 'profile_name_changes snapshots',
             case when to_regclass('public.profile_name_changes') is null then 'NÃO EXISTE'
                  else coalesce((select string_agg(column_name, ', ' order by column_name)
                                   from information_schema.columns
                                  where table_schema = 'public' and table_name = 'profile_name_changes'
                                    and column_name in ('profile_name_snapshot', 'changed_by_name_snapshot')), 'nenhum snapshot') end,
             case when to_regclass('public.profile_name_changes') is not null
                       and (select count(*) from information_schema.columns
                             where table_schema = 'public' and table_name = 'profile_name_changes'
                               and column_name in ('profile_name_snapshot', 'changed_by_name_snapshot')) = 2
                  then 'ok' else 'ATENÇÃO: snapshots históricos ausentes' end
      union all
      select 'profile_name_changes sem FK para profiles',
             case when exists (select 1 from pg_constraint
                                where conrelid = to_regclass('public.profile_name_changes')
                                  and confrelid = 'public.profiles'::regclass and contype = 'f')
                  then 'FK encontrada' else 'nenhuma FK' end,
             case when to_regclass('public.profile_name_changes') is not null
                       and not exists (select 1 from pg_constraint
                                        where conrelid = to_regclass('public.profile_name_changes')
                                          and confrelid = 'public.profiles'::regclass and contype = 'f')
                  then 'ok' else 'ATENÇÃO: FK pode bloquear exclusão definitiva' end
      union all
      select 'update_my_profile (nome oficial imutável)',
             case when to_regprocedure('public.update_my_profile(text,date,text,text)') is null then 'NÃO EXISTE'
                  else case when pg_get_functiondef(to_regprocedure('public.update_my_profile(text,date,text,text)')) like '%não pode ser alterado%' then 'regra encontrada' else 'regra não encontrada' end end,
             case when to_regprocedure('public.update_my_profile(text,date,text,text)') is not null
                       and pg_get_functiondef(to_regprocedure('public.update_my_profile(text,date,text,text)')) like '%não pode ser alterado%'
                  then 'ok' else 'ATENÇÃO: nome pode continuar editável' end
    ) x
),
-- 8) Isolamento dos apelidos e grants
nickname_check as (
  select '8. Apelidos privados' as area,
         x.item,
         x.valor,
         x.situacao
    from (
      select 'contact_nicknames (RLS e SELECT sem escrita direta)' as item,
             case when to_regclass('public.contact_nicknames') is null then 'NÃO EXISTE'
                  else 'RLS=' || coalesce((select relrowsecurity::text from pg_class where oid = to_regclass('public.contact_nicknames')), 'false')
                       || '; SELECT=' || has_table_privilege('authenticated', to_regclass('public.contact_nicknames'), 'SELECT')::text
                       || '; INSERT=' || has_table_privilege('authenticated', to_regclass('public.contact_nicknames'), 'INSERT')::text
                       || '; UPDATE=' || has_table_privilege('authenticated', to_regclass('public.contact_nicknames'), 'UPDATE')::text
                       || '; DELETE=' || has_table_privilege('authenticated', to_regclass('public.contact_nicknames'), 'DELETE')::text end as valor,
             case when to_regclass('public.contact_nicknames') is null then 'ATENÇÃO: tabela ausente'
                  when not (select relrowsecurity from pg_class where oid = to_regclass('public.contact_nicknames')) then 'ATENÇÃO: RLS desligada'
                  when not has_table_privilege('authenticated', to_regclass('public.contact_nicknames'), 'SELECT') then 'ATENÇÃO: SELECT ausente'
                  when has_table_privilege('authenticated', to_regclass('public.contact_nicknames'), 'INSERT')
                    or has_table_privilege('authenticated', to_regclass('public.contact_nicknames'), 'UPDATE')
                    or has_table_privilege('authenticated', to_regclass('public.contact_nicknames'), 'DELETE') then 'ATENÇÃO: escrita direta permitida'
                  else 'ok' end as situacao
      union all
      select 'set_contact_nickname (exige contato ativo)',
             case when to_regprocedure('public.set_contact_nickname(uuid,text)') is null then 'NÃO EXISTE'
                  else case when pg_get_functiondef(to_regprocedure('public.set_contact_nickname(uuid,text)')) like '%is_active%' then 'verificação de ativo encontrada' else 'verificação não encontrada' end end,
             case when to_regprocedure('public.set_contact_nickname(uuid,text)') is not null
                       and pg_get_functiondef(to_regprocedure('public.set_contact_nickname(uuid,text)')) like '%is_active%'
                  then 'ok' else 'ATENÇÃO: função ausente ou sem verificação de ativo' end
    ) x
),
-- 9) Migrations registradas pelo Supabase (as rodadas no SQL Editor não aparecem aqui)
mig_check as (
  select '7. Migrations registradas' as area,
         'total registrado' as item,
         case when to_regclass('supabase_migrations.schema_migrations') is null then 'tabela de controle não existe'
              else (xpath('/row/c/text()', query_to_xml('select count(*) as c from supabase_migrations.schema_migrations', false, true, '')))[1]::text end as valor,
         'informativo (scripts rodados no SQL Editor não ficam registrados)' as situacao
)
select * from rpc_check
union all select * from tab_check
union all select * from bk_check
union all select * from pol_check
union all select * from rt_check
union all select * from cf_check
union all select * from admin_check
union all select * from nickname_check
union all select * from mig_check
order by 1, 2;
