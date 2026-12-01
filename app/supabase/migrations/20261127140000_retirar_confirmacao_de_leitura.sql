-- =====================================================================
-- App.cef: retirar a confirmação de entrega e leitura (as "listras")
-- Executar no Supabase: SQL Editor > New query > colar TUDO > Run
-- (com o seletor de role em "postgres").
-- Pode rodar mais de uma vez. Roda tudo ou nada (transação).
-- Funciona tendo ou não rodado o script 20261119120000.
-- Deu certo se a última linha mostrar: "Confirmação de leitura retirada ✅"
--
-- Regras aplicadas:
--   - Volta a regra antiga: cada pessoa só vê a PRÓPRIA leitura. Ninguém mais
--     consegue saber se ou quando os outros receberam/leram as mensagens.
--   - O contador de não lidas continua funcionando (usa a própria leitura).
--   - O aviso de "você foi adicionado a um grupo" continua funcionando.
--   - Nenhuma mensagem é apagada (D2).
-- =====================================================================

begin;

-- 1) Cada pessoa só vê a própria leitura (como antes do script 20261119120000)
drop policy if exists "Participantes veem as leituras da conversa" on public.conversation_reads;
drop policy if exists "Cada um ve a propria leitura" on public.conversation_reads;
create policy "Cada um ve a propria leitura" on public.conversation_reads
  for select to authenticated
  using (user_id = (select auth.uid()) and public.is_active_user());

-- 2) Funções das listras não são mais usadas pelo app
drop function if exists public.get_conversation_receipts(uuid);
drop function if exists public.mark_messages_delivered();

-- 3) Leituras não precisam mais ir pelo tempo real
-- (conversation_members continua: é ele que dá o aviso de "adicionado ao grupo")
do $$
begin
  if exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversation_reads'
  ) then
    alter publication supabase_realtime drop table public.conversation_reads;
  end if;
end $$;

commit;

notify pgrst, 'reload schema';

select 'Confirmação de leitura retirada ✅' as resultado;
