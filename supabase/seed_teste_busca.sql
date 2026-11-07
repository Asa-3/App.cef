-- =====================================================================
-- DADOS DE TESTE da busca (opcional; use só no ambiente de testes)
-- Pré-requisito: rodar antes a migração 20261106120000_conversas_mensagens_busca.sql
-- e ter pelo menos 2 usuários criados em Authentication > Users.
-- Troque os dois e-mails abaixo e execute no SQL Editor.
-- =====================================================================
do $$
declare
  v_eu     uuid := (select id from auth.users where email = 'SEU-EMAIL@empresa.com.br');
  v_colega uuid := (select id from auth.users where email = 'EMAIL-DO-COLEGA@empresa.com.br');
  v_direta uuid;
  v_grupo  uuid;
begin
  if v_eu is null or v_colega is null then
    raise exception 'Confira os e-mails: os dois usuários precisam existir em Authentication > Users.';
  end if;

  update public.profiles set full_name = 'Você (teste)', department = 'TI' where id = v_eu;
  update public.profiles set full_name = 'Maria Souza', department = 'Financeiro' where id = v_colega;

  -- Conversa individual
  insert into public.conversations (type, created_by) values ('direct', v_eu) returning id into v_direta;
  insert into public.conversation_members (conversation_id, user_id) values (v_direta, v_eu), (v_direta, v_colega);
  insert into public.messages (conversation_id, sender_id, body, created_at) values
    (v_direta, v_colega, 'Bom dia! Tudo certo para a reunião de hoje?', now() - interval '2 days'),
    (v_direta, v_eu,     'Bom dia, Maria! Tudo certo, às 15h.', now() - interval '2 days' + interval '3 minutes'),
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

-- Sugestões para testar a busca: "relatorio" (sem acento), "reunião", "Maria", "Projetos", "orçam"
