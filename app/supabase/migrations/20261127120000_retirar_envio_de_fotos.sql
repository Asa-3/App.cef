-- =====================================================================
-- App.cef: retirar o envio de fotos nas conversas
-- Executar no Supabase: SQL Editor > New query > colar tudo > Run.
-- Pode rodar mais de uma vez sem problema.
--
-- Regras aplicadas:
--   - Não é mais possível enviar mensagem do tipo foto (image).
--   - O espaço chat-media passa a aceitar só arquivos de áudio.
--   - Fotos já enviadas continuam guardadas e visíveis (D2: nada é apagado).
--   - Áudios continuam funcionando normalmente.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Bloqueia novas mensagens de foto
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
-- 2) chat-media aceita só áudio daqui em diante
-- ---------------------------------------------------------------------
update storage.buckets
set allowed_mime_types = array[
  'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac', 'audio/x-m4a'
]
where id = 'chat-media';
