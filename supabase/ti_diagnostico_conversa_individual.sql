-- =====================================================================
-- USO DA TI: descobrir por que uma pessoa não consegue abrir conversa individual
-- Executar no Supabase: SQL Editor > New query > colar TUDO > Run
-- (com o seletor de role em "postgres").
--
-- 1) Troque os dois e-mails abaixo:
--      quem_envia  = quem vê o erro no app
--      quem_recebe = o colega com quem ela tentou conversar
-- 2) Rode. O resultado aparece como uma "mensagem de erro" vermelha que começa
--    com "DIAGNÓSTICO". Isso é de propósito: assim NADA fica gravado no banco.
-- 3) Copie o texto inteiro do DIAGNÓSTICO e mande para o Claude.
-- =====================================================================

do $$
declare
  quem_envia  text := 'email.de.quem.envia@empresa.com.br';
  quem_recebe text := 'email.do.colega@empresa.com.br';

  v_me uuid; v_other uuid; v_conv uuid; v_n integer; v_txt text;
  r text := E'DIAGNÓSTICO\n';
begin
  -- Perfis
  select id into v_me from public.profiles where lower(email) = lower(trim(quem_envia));
  select id into v_other from public.profiles where lower(email) = lower(trim(quem_recebe));
  r := r || format(E'1) quem envia: %s | ativo: %s | login existe: %s\n',
    coalesce(v_me::text, 'NÃO ENCONTRADO'),
    (select is_active from public.profiles where id = v_me),
    exists (select 1 from auth.users where id = v_me));
  r := r || format(E'2) quem recebe: %s | ativo: %s | login existe: %s\n',
    coalesce(v_other::text, 'NÃO ENCONTRADO'),
    (select is_active from public.profiles where id = v_other),
    exists (select 1 from auth.users where id = v_other));

  -- Versões das funções (mais de uma = conflito)
  select string_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')', ' ; ')
    into v_txt
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname in ('start_direct_conversation', 'search_colleagues', 'get_colleague', 'conversation_display_title');
  r := r || format(E'3) funções: %s\n', coalesce(v_txt, 'NENHUMA'));

  if v_me is null or v_other is null then
    raise exception '%', r || 'Pare aqui: confira os e-mails.';
  end if;

  -- Daqui para baixo: age como "quem envia" logado no app
  perform set_config('request.jwt.claims', json_build_object('sub', v_me, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  begin
    select count(*) into v_n from public.search_colleagues(null);
    r := r || format(E'4) lista de colegas: OK (%s pessoas)\n', v_n);
  exception when others then
    r := r || format(E'4) lista de colegas: ERRO %s - %s\n', sqlstate, sqlerrm);
  end;

  begin
    select count(*) into v_n from public.get_colleague(v_other);
    r := r || format(E'5) perfil do colega: OK (%s)\n', v_n);
  exception when others then
    r := r || format(E'5) perfil do colega: ERRO %s - %s\n', sqlstate, sqlerrm);
  end;

  begin
    v_conv := public.start_direct_conversation(v_other);
    r := r || format(E'6) abrir conversa: OK (%s)\n', v_conv);
  exception when others then
    r := r || format(E'6) abrir conversa: ERRO %s - %s\n', sqlstate, sqlerrm);
  end;

  if v_conv is not null then
    begin
      r := r || format(E'7) título da conversa: OK (%s)\n', public.conversation_display_title(v_conv));
    exception when others then
      r := r || format(E'7) título da conversa: ERRO %s - %s\n', sqlstate, sqlerrm);
    end;
    begin
      insert into public.messages (conversation_id, sender_id, body) values (v_conv, v_me, 'teste do diagnóstico');
      r := r || E'8) enviar mensagem: OK\n';
    exception when others then
      r := r || format(E'8) enviar mensagem: ERRO %s - %s\n', sqlstate, sqlerrm);
    end;
  end if;

  -- Desfaz tudo (nada fica gravado) e mostra o resultado
  raise exception '%', r;
end $$;
