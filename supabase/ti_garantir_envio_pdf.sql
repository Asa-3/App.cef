-- =====================================================================
-- USO DA TI: garantir o envio de PDF e JPG e mostrar a configuração
-- Executar no Supabase: SQL Editor > New query > colar TUDO > Run
-- (com o seletor de role em "postgres").
-- Pode rodar quantas vezes quiser. Não apaga nada.
-- No fim aparece uma tabela: a coluna "situacao" deve mostrar "ok" em tudo.
-- =====================================================================

-- 1) Espaço dos arquivos aceita áudio, JPG e PDF (até 15 MB)
update storage.buckets
set allowed_mime_types = array[
      'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac', 'audio/x-m4a',
      'image/jpeg', 'application/pdf'
    ],
    file_size_limit = 15728640
where id = 'chat-media';

-- 2) Coluna do nome do arquivo (se ainda não existir)
alter table public.messages add column if not exists attachment_name text;

notify pgrst, 'reload schema';

-- 3) Conferência
select 'espaço chat-media existe' as item,
       (select count(*)::text from storage.buckets where id = 'chat-media') as valor,
       case when exists (select 1 from storage.buckets where id = 'chat-media') then 'ok' else 'ATENÇÃO' end as situacao
union all
select 'aceita PDF',
       (select array_to_string(allowed_mime_types, ', ') from storage.buckets where id = 'chat-media'),
       case when exists (select 1 from storage.buckets where id = 'chat-media' and 'application/pdf' = any (allowed_mime_types))
            then 'ok' else 'ATENÇÃO' end
union all
select 'limite de tamanho (bytes)',
       (select file_size_limit::text from storage.buckets where id = 'chat-media'),
       case when (select file_size_limit from storage.buckets where id = 'chat-media') >= 15728640 then 'ok' else 'ATENÇÃO' end
union all
select 'tipo "file" liberado nas mensagens',
       (select pg_get_constraintdef(oid) from pg_constraint where conname = 'messages_kind_check'),
       case when (select pg_get_constraintdef(oid) from pg_constraint where conname = 'messages_kind_check') like '%file%'
            then 'ok' else 'ATENÇÃO: rode 20261127130000_arquivos_jpg_pdf.sql' end
union all
select 'regra do anexo aceita PDF',
       left((select pg_get_constraintdef(oid) from pg_constraint where conname = 'messages_attachment_check'), 80) || '...',
       case when (select pg_get_constraintdef(oid) from pg_constraint where conname = 'messages_attachment_check') like '%application/pdf%'
            then 'ok' else 'ATENÇÃO: rode 20261127130000_arquivos_jpg_pdf.sql' end
union all
select 'permissão de enviar arquivos (storage)',
       (select string_agg(policyname, ' | ') from pg_policies where schemaname = 'storage' and tablename = 'objects' and cmd = 'INSERT' and policyname ilike '%fotos e audios%'),
       case when exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and cmd = 'INSERT' and policyname ilike '%fotos e audios%')
            then 'ok' else 'ATENÇÃO' end
union all
select 'permissão de abrir arquivos (storage)',
       (select string_agg(policyname, ' | ') from pg_policies where schemaname = 'storage' and tablename = 'objects' and cmd = 'SELECT' and policyname ilike '%fotos e audios%'),
       case when exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and cmd = 'SELECT' and policyname ilike '%fotos e audios%')
            then 'ok' else 'ATENÇÃO' end;
