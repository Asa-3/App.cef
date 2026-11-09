-- =====================================================================
-- App.cef: fotos e áudios nas conversas
-- Executar no Supabase: SQL Editor > New query > colar tudo > Run.
-- Pode rodar mais de uma vez sem problema.
--
-- Regras aplicadas:
--   - Cada mensagem tem um tipo: texto, foto (image) ou áudio (audio).
--   - Fotos e áudios ficam num espaço PRIVADO (chat-media): só quem participa
--     da conversa consegue ver ou enviar arquivos dela.
--   - D2 (retenção/auditoria): arquivos não podem ser trocados nem apagados.
--   - O texto da mensagem ("📷 Foto" / "🎤 Áudio") continua preenchido, então
--     a lista de conversas, a busca e as notificações funcionam sem mudanças.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Novas colunas da mensagem
-- ---------------------------------------------------------------------
alter table public.messages add column if not exists kind text not null default 'text';
alter table public.messages add column if not exists attachment_path text;
alter table public.messages add column if not exists attachment_mime text;
alter table public.messages add column if not exists attachment_size integer;
alter table public.messages add column if not exists audio_duration_ms integer;
alter table public.messages add column if not exists image_width integer;
alter table public.messages add column if not exists image_height integer;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'messages_kind_check') then
    alter table public.messages
      add constraint messages_kind_check check (kind in ('text', 'image', 'audio'));
  end if;

  -- Texto não tem arquivo; foto e áudio precisam de um arquivo dentro da pasta
  -- "<conversa>/<quem enviou>/..." (impede apontar para arquivo de outra conversa)
  if not exists (select 1 from pg_constraint where conname = 'messages_attachment_check') then
    alter table public.messages
      add constraint messages_attachment_check check (
        (kind = 'text' and attachment_path is null)
        or (
          kind in ('image', 'audio')
          and attachment_path is not null
          and split_part(attachment_path, '/', 1) = conversation_id::text
          and split_part(attachment_path, '/', 2) = sender_id::text
          and (attachment_size is null or attachment_size between 1 and 15728640)
          and (audio_duration_ms is null or audio_duration_ms between 0 and 600000)
        )
      );
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2) Espaço dos arquivos das conversas (Storage PRIVADO)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat-media',
  'chat-media',
  false,
  15728640, -- 15 MB
  array[
    'image/jpeg', 'image/png', 'image/webp',
    'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac', 'audio/x-m4a'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Usa a função já existente group_id_from_path(): devolve o uuid da 1ª pasta do caminho
-- (ou null se for inválido). Aqui a 1ª pasta é o id da conversa.

drop policy if exists "Participantes veem fotos e audios" on storage.objects;
create policy "Participantes veem fotos e audios" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-media'
    and public.is_active_user()
    and public.is_conversation_member(public.group_id_from_path(name))
  );

drop policy if exists "Participantes enviam fotos e audios" on storage.objects;
create policy "Participantes enviam fotos e audios" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat-media'
    and public.is_active_user()
    and public.is_conversation_member(public.group_id_from_path(name))
    and split_part(name, '/', 2) = (select auth.uid())::text
  );

-- Sem regras de UPDATE/DELETE para chat-media: arquivos enviados não podem ser
-- trocados nem apagados (D2).
