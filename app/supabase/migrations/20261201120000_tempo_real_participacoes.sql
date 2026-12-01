-- =====================================================================
-- App.cef: avisar na hora quando alguém te adiciona em um grupo
-- Executar no Supabase: SQL Editor > New query > colar TUDO > Run
-- (com o seletor de role em "postgres"). Pode rodar mais de uma vez.
--
-- A conferência de 01/12/2026 (ti_conferencia_compatibilidade.sql) mostrou
-- conversation_members fora do tempo real. O app escuta essa tabela para
-- mostrar "Fulano te adicionou ao grupo" e atualizar a lista na hora.
-- O tempo real respeita as regras de acesso (RLS): cada um só recebe
-- as próprias participações.
-- =====================================================================

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversation_members'
  ) then
    alter publication supabase_realtime add table public.conversation_members;
  end if;
end $$;

-- Leitura dos nomes dos contatos pelo app (a regra de acesso limita aos próprios).
-- Explícito porque a migration da issue #26 revogou as permissões padrão das tabelas.
do $$
begin
  if to_regclass('public.contact_nicknames') is not null then
    grant select on public.contact_nicknames to authenticated;
  end if;
end $$;

notify pgrst, 'reload schema';
