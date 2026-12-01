-- Issue #114: pin the trigger function search_path without changing behavior.
create or replace function public.block_image_messages()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.kind = 'image' then
    raise exception 'O envio de fotos foi desativado.' using errcode = 'check_violation';
  end if;
  return new;
end;
$function$;
