-- =====================================================================
-- App.cef: enviar arquivos JPG e PDF nas conversas
-- Executar no Supabase: SQL Editor > New query > colar tudo > Run.
-- Pode rodar mais de uma vez sem problema.
-- Precisa do script 20261109120000 (fotos e áudios), que já está aplicado.
--
-- Regras aplicadas:
--   - Novo tipo de mensagem: arquivo (file), só JPG ou PDF, até 15 MB.
--   - O nome original do arquivo fica guardado (até 120 caracteres).
--   - Os arquivos ficam no mesmo espaço PRIVADO chat-media: só quem participa
--     da conversa vê ou envia.
--   - D2 (retenção/auditoria): arquivos não podem ser trocados nem apagados.
--   - Fotos (tipo image) continuam bloqueadas, como no script 20261127120000.
--   - O texto da mensagem fica "📎 nome-do-arquivo", então a lista de conversas,
--     a busca e as notificações funcionam sem mudanças.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Nome do arquivo
-- ---------------------------------------------------------------------
alter table public.messages add column if not exists attachment_name text;

-- ---------------------------------------------------------------------
-- 2) Tipo "file" e regras do anexo
-- ---------------------------------------------------------------------
alter table public.messages drop constraint if exists messages_kind_check;
alter table public.messages
  add constraint messages_kind_check check (kind in ('text', 'image', 'audio', 'file'));

alter table public.messages drop constraint if exists messages_attachment_check;
alter table public.messages
  add constraint messages_attachment_check check (
    (kind = 'text' and attachment_path is null)
    or (
      kind in ('image', 'audio', 'file')
      and attachment_path is not null
      and split_part(attachment_path, '/', 1) = conversation_id::text
      and split_part(attachment_path, '/', 2) = sender_id::text
      and (attachment_size is null or attachment_size between 1 and 15728640)
      and (audio_duration_ms is null or audio_duration_ms between 0 and 600000)
      and (
        kind <> 'file'
        or (
          attachment_mime in ('image/jpeg', 'application/pdf')
          and attachment_name is not null
          and char_length(attachment_name) between 1 and 120
        )
      )
    )
  );

-- ---------------------------------------------------------------------
-- 3) Fotos (tipo image) continuam bloqueadas
-- ---------------------------------------------------------------------
create or replace function public.block_image_messages()
returns trigger
language plpgsql
as $$
begin
  if new.kind = 'image' then
    raise exception 'O envio de fotos foi desativado.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists messages_block_image on public.messages;
create trigger messages_block_image
  before insert on public.messages
  for each row execute function public.block_image_messages();

-- ---------------------------------------------------------------------
-- 4) chat-media aceita áudio, JPG e PDF
-- ---------------------------------------------------------------------
update storage.buckets
set allowed_mime_types = array[
  'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac', 'audio/x-m4a',
  'image/jpeg', 'application/pdf'
]
where id = 'chat-media';

-- Faz a API do Supabase enxergar a coluna nova na hora
notify pgrst, 'reload schema';

-- Pronto. Confira: deve aparecer "file" na lista abaixo.
select pg_get_constraintdef(oid) as regra
from pg_constraint
where conname = 'messages_kind_check';
