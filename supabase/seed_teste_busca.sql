-- =====================================================================
-- DADOS DE TESTE (opcional; use só no ambiente de testes)
-- NÃO PRECISA EDITAR NADA: usa automaticamente os 2 primeiros usuários
-- cadastrados em Authentication > Users.
-- Como usar: SQL Editor > New query > colar TUDO > Run
-- =====================================================================
do $$
declare
  v_eu     uuid;
  v_colega uuid;
  v_direta uuid;
  v_grupo  uuid;
begin
  select id into v_eu from auth.users order by created_at limit 1;
  select id into v_colega from auth.users order by created_at offset 1 limit 1;

  if v_eu is null or v_colega is null then
    raise exception 'São necessários 2 usuários. Crie em Authentication > Users > Add user > Create new user (marque Auto Confirm User).';
  end if;

  -- Garante que os dois têm perfil
  insert into public.profiles (id, email, full_name)
  select u.id, u.email, split_part(u.email, '@', 1) from auth.users u where u.id in (v_eu, v_colega)
  on conflict (id) do nothing;

  -- Só dá nome de exemplo a quem ainda não tem nome de verdade
  update public.profiles set department = coalesce(department, 'TI') where id = v_eu;
  update public.profiles
  set full_name = case when full_name = split_part(email, '@', 1) then 'Maria Souza' else full_name end,
      department = coalesce(department, 'Financeiro')
  where id = v_colega;

  -- Conversa individual
  insert into public.conversations (type, created_by) values ('direct', v_eu) returning id into v_direta;
  insert into public.conversation_members (conversation_id, user_id) values (v_direta, v_eu), (v_direta, v_colega);
  insert into public.messages (conversation_id, sender_id, body, created_at) values
    (v_direta, v_colega, 'Bom dia! Tudo certo para a reunião de hoje?', now() - interval '2 days'),
    (v_direta, v_eu,     'Bom dia! Tudo certo, às 15h.', now() - interval '2 days' + interval '3 minutes'),
    (v_direta, v_colega, 'Você consegue me mandar o relatório financeiro do mês passado?', now() - interval '1 day'),
    (v_direta, v_eu,     'Consigo sim, envio o relatório até o fim do dia.', now() - interval '1 day' + interval '5 minutes'),
    (v_direta, v_colega, 'Obrigada! Lembre de incluir as despesas de viagem.', now() - interval '2 hours');

  -- Grupo
  insert into public.conversations (type, title, created_by) values ('group', 'Equipe de Projetos', v_eu) returning id into v_grupo;
  insert into public.conversation_members (conversation_id, user_id, role) values (v_grupo, v_eu, 'admin'), (v_grupo, v_colega, 'member');
  insert into public.messages (conversation_id, sender_id, body, created_at) values
    (v_grupo, v_eu,     'Pessoal, o cronograma do projeto foi atualizado.', now() - interval '3 hours'),
    (v_grupo, v_colega, 'Ótimo! A reunião de planejamento continua na sexta?', now() - interval '150 minutes'),
    (v_grupo, v_eu,     'Continua sim. Tragam as dúvidas sobre o orçamento.', now() - interval '140 minutes'),
    (v_grupo, v_colega, 'O relatório de custos já está na pasta compartilhada.', now() - interval '30 minutes');
end $$;

-- Mostra quem participa das conversas de teste (use esses e-mails para entrar no app)
select p.email, p.full_name, count(distinct m.conversation_id) as conversas
from public.profiles p
join public.conversation_members m on m.user_id = p.id
group by p.email, p.full_name
order by p.email;

-- Sugestões para testar a busca: "relatorio" (sem acento), "reunião", "Maria", "Projetos", "orçam"
