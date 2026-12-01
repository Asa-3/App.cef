-- =====================================================================
-- App.cef: corrigir "Não abriu (Object not found)" ao tocar num PDF/JPG
-- Executar no Supabase: SQL Editor > New query > colar TUDO > Run
-- (com o seletor de role em "postgres").
-- Pode rodar mais de uma vez. Não apaga nada.
--
-- O Supabase responde "Object not found" em dois casos:
--   a) o arquivo não existe no espaço chat-media;
--   b) o arquivo existe, mas a regra de acesso não deixa a pessoa ver.
-- Parte 1 refaz a regra de acesso (caso b). Parte 2 testa os 5 últimos
-- arquivos enviados e mostra uma tabela dizendo qual é o caso.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Parte 1) Regra para abrir arquivos das conversas
-- (mesma regra de antes: só quem participa da conversa)
-- ---------------------------------------------------------------------
grant execute on function public.group_id_from_path(text) to authenticated;
grant execute on function public.is_conversation_member(uuid) to authenticated;
grant execute on function public.is_active_user() to authenticated;

drop policy if exists "Participantes veem fotos e audios" on storage.objects;
create policy "Participantes veem fotos e audios" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-media'
    and public.is_active_user()
    and public.is_conversation_member(public.group_id_from_path(name))
  );

-- ---------------------------------------------------------------------
-- Parte 2) Teste dos 5 últimos arquivos enviados
-- ---------------------------------------------------------------------
create temp table if not exists diag_arquivos (
  enviado_em timestamptz,
  arquivo text,
  caminho text,
  existe_no_espaco boolean,
  quem_enviou_consegue_abrir boolean,
  erro text
);
truncate diag_arquivos;

do $$
declare
  r record;
  v_visiveis integer;
  v_erro text;
begin
  for r in
    select m.created_at, m.attachment_name, m.attachment_path, m.sender_id
    from public.messages m
    where m.kind = 'file'
    order by m.created_at desc
    limit 5
  loop
    v_visiveis := null;
    v_erro := null;
    begin
      -- Age como quem enviou, logado no app
      perform set_config('request.jwt.claims', json_build_object('sub', r.sender_id, 'role', 'authenticated')::text, true);
      execute 'set local role authenticated';
      select count(*) into v_visiveis
      from storage.objects o
      where o.bucket_id = 'chat-media' and o.name = r.attachment_path;
      execute 'reset role';
    exception when others then
      v_erro := sqlstate || ' - ' || sqlerrm;
    end;

    insert into diag_arquivos values (
      r.created_at,
      r.attachment_name,
      r.attachment_path,
      exists (select 1 from storage.objects o where o.bucket_id = 'chat-media' and o.name = r.attachment_path),
      coalesce(v_visiveis, 0) > 0,
      v_erro
    );
  end loop;
end $$;

-- Resultado: o certo é "existe_no_espaco = true" e "quem_enviou_consegue_abrir = true"
select * from diag_arquivos order by enviado_em desc;
