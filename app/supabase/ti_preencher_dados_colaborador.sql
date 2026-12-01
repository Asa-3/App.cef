-- =====================================================================
-- USO DA TI: preencher os dados de um colaborador já cadastrado
-- 1) Crie o usuário em Authentication > Users > Add user (marque Auto Confirm User)
-- 2) Troque os valores abaixo e rode no SQL Editor
-- Datas no formato 'AAAA-MM-DD'. Deixe null o que não souber.
-- =====================================================================
update public.profiles
set
  full_name  = 'Nome Completo da Pessoa',
  birth_date = '1990-05-20',
  department = 'Financeiro',
  job_title  = 'Analista Financeiro',
  phone      = '11999998888',
  updated_at = now()
where email = 'email.da.pessoa@empresa.com.br';

-- Conferir:
select email, full_name, birth_date, department, job_title, phone, is_active
from public.profiles
order by full_name;
