-- =====================================================================
-- USO DA TI: administradores do app (podem mudar o nome dos colegas)
-- Pré-requisito: script migrations/20261127150000_administradores_mudam_nome.sql
-- Troque o e-mail e rode SÓ o bloco que precisar no SQL Editor.
-- =====================================================================

-- 1) TORNAR administrador
insert into public.app_admins (user_id)
select id from public.profiles where email = 'email.da.pessoa@empresa.com.br'
on conflict (user_id) do nothing;

-- 2) TIRAR de administrador
-- delete from public.app_admins
-- where user_id = (select id from public.profiles where email = 'email.da.pessoa@empresa.com.br');

-- 3) Conferir quem é administrador
select p.full_name, p.email, a.created_at as administrador_desde
from public.app_admins a
join public.profiles p on p.id = a.user_id
order by p.full_name;

-- 4) Ver as últimas trocas de nome
select c.changed_at as quando, c.old_name as nome_antigo, c.new_name as nome_novo,
       quem.full_name as mudado_por
from public.profile_name_changes c
join public.profiles quem on quem.id = c.changed_by
order by c.changed_at desc
limit 50;
