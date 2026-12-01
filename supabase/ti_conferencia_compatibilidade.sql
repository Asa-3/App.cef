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
  values ('add_group_members'), ('admin_update_colleague_name'), ('complete_my_onboarding'),
         ('conversation_display_title'), ('create_group'), ('delete_push_subscription'),
         ('get_colleague'), ('get_group_info'), ('is_app_admin'), ('leave_group'),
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
bk(nome) as (values ('avatars'), ('group-avatars'), ('chat-media')),
bk_check as (
  select '3. Espaço de arquivos' as area,
         k.nome as item,
         case when b.id is null then 'NÃO EXISTE'
              else 'público=' || b.public::text || ' | limite=' || coalesce(b.file_size_limit::text, '-')
                   || ' | tipos=' || coalesce(array_to_string(b.allowed_mime_types, ', '), 'todos') end,
         case
           when b.id is null then 'ATENÇÃO: espaço não existe'
           when b.public then 'ATENÇÃO: espaço público'
           when k.nome = 'chat-media' and not ('application/pdf' = any (coalesce(b.allowed_mime_types, array['application/pdf'])))
             then 'ATENÇÃO: não aceita PDF'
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
               ('group-avatars', 'SELECT'), ('group-avatars', 'INSERT')) as x(bucket, cmd)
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
              then 'ok' else 'ATENÇÃO: avisos não chegam na hora (rode 20261201120000)' end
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
-- 7) Migrations registradas pelo Supabase (as rodadas pelo SQL Editor não aparecem aqui)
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
union all select * from mig_check
order by 1, 2;
