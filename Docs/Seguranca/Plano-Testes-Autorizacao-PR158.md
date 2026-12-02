# Plano de testes de autorização e senha — PR #158

**Issues:** #90, #146, #147 e #148  
**Branch:** `backend/issue-146-security-audit`  
**Estado:** plano preparado; **nenhum teste deste documento foi executado**.  
**Ambiente obrigatório:** projeto Supabase descartável online ou branch de desenvolvimento Supabase, nunca produção e nunca ambiente local/on-premises.  
**Dados:** contas e IDs sintéticos, sem senhas reais ou dados pessoais.

## 1. Preparação e evidências obrigatórias

1. Criar um projeto Supabase descartável online a partir das migrations aprovadas e registrar projeto/ambiente, versão do PostgreSQL, branch, commit exato e versões de migrations.
2. Criar contas sintéticas: colaborador ativo, administrador global ativo, administrador de grupo sem papel global, usuário inativo e usuário sem participação no grupo.
3. Criar um grupo de teste com dois administradores de grupo ativos, outro grupo com somente um administrador, e uma conversa direta para validar rejeição de tipo incorreto.
4. Registrar os UUIDs fictícios dos perfis, grupos e memberships na matriz SQA; nunca registrar tokens JWT, senhas ou dados pessoais.
5. Aplicar a migration `20261202001700` somente nesse ambiente descartável. Não reaplicar `20261201231528`, já aplicada no Supabase remoto.
6. Executar cada chamada com JWT de teste do usuário correspondente, ou simular claims em transação isolada no projeto Supabase descartável, com `SET LOCAL ROLE authenticated` e `request.jwt.claim.sub`.
7. Para cada caso, registrar esperado, observado, SQLSTATE/status HTTP, commit, ambiente, evidência sanitizada e responsável.

## 2. Matriz — `leave_group(uuid)`

| ID | Identidade / estado | Pré-condição | Ação | Resultado esperado |
|---|---|---|---|---|
| LG-01 | Sem sessão / anon | Grupo de teste existente | Chamar RPC | Negado; sem alteração de membership |
| LG-02 | `colaborador` ativo | Membro de grupo | Chamar RPC | Negado com `42501`; permanece membro |
| LG-03 | `admin_ti` ativo, não membro | Grupo existente | Chamar RPC | Negado com `42501`; nenhuma linha alterada |
| LG-04 | Admin de grupo sem `admin_ti` | Membro e admin local | Chamar RPC | Negado com `42501`; papel local não substitui papel global |
| LG-05 | `admin_ti` inativo | Membership existente | Chamar RPC | Negado com `42501`; perfil inativo não sai |
| LG-06 | `admin_ti` ativo e membro | Outro admin de grupo ativo, com perfil ativo e papel global `admin_ti` | Chamar RPC | Sucesso; somente o próprio membership recebe `left_at` e role `member` |
| LG-07 | `admin_ti` ativo e único admin do grupo | Nenhum outro admin de grupo ativo | Chamar RPC | Negado com `23514`; mantém membership e papel |
| LG-08 | `admin_ti` ativo e membro | ID aponta para conversa direta, não grupo | Chamar RPC | Negado com `42501`; nenhuma alteração |
| LG-09 | Dois admins globais que são os dois últimos admins do grupo | Dois administradores globais ativos que também são admins do grupo, em sessões/conexões concorrentes | Ambos tentam sair simultaneamente | No máximo uma saída pode concluir; a segunda deve falhar após obter o lock, preservando ao menos um admin ativo |
| LG-10 | `admin_ti` ativo e membro | Grupo com outro admin ativo | Chamar duas vezes | Primeira chamada conclui; segunda falha por já não ser membro, sem afetar outros membros |

**Invariantes a verificar após cada caso:**
- Nenhum usuário é promovido automaticamente a administrador.
- Nenhum colaborador sai voluntariamente do grupo.
- Nenhum grupo fica sem administrador de grupo ativo com papel global `admin_ti`.
- A RPC altera somente a membership do chamador.
- Chamadas negadas não deixam alterações parciais.

## 3. Matriz — RPCs retiradas do escopo

| ID | RPC | Papel | Resultado esperado |
|---|---|---|---|
| RV-01 | `send_conversation_request(uuid)` | authenticated | EXECUTE negado após migration |
| RV-02 | `respond_to_conversation_request(uuid,boolean)` | authenticated | EXECUTE negado após migration |
| RV-03 | `cancel_conversation_request(uuid)` | authenticated | EXECUTE negado após migration |
| RV-04 | As três RPCs acima | anon | EXECUTE negado |
| RV-05 | As três RPCs acima | service_role/postgres | Confirmar que grants operacionais internos necessários permanecem conforme baseline; não conceder acesso ao cliente |

Para RV-01..RV-04, confirmar também `has_function_privilege(role, signature, 'EXECUTE') = false` no banco de teste. Não executar revogações no projeto de produção como parte deste plano.

## 4. Matriz — política de senha do PO (PROT-148-004)

Executar no servidor Supabase Auth, além da validação do frontend, em contas sintéticas. A regra homologada é mínimo de oito caracteres, sem categorias obrigatórias.

| ID | Caso | Resultado esperado |
|---|---|---|
| PW-01 | 7 caracteres | Rejeitar |
| PW-02 | 8 letras | Aceitar |
| PW-03 | 8 números | Aceitar |
| PW-04 | 8 símbolos | Aceitar |
| PW-05 | 8 caracteres mistos | Aceitar |
| PW-06 | Mais de 8 caracteres | Aceitar |
| PW-07 | Vazio | Rejeitar |
| PW-08 | Confirmação divergente | Rejeitar no fluxo de formulário |
| PW-09 | Primeiro acesso/troca obrigatória | Aplicar a mesma política no servidor e manter bloqueio/onboarding conforme baseline |
| PW-10 | Alteração e recuperação | Aplicar a mesma política no servidor em ambos os fluxos |

**Evidência de configuração:** capturar, em modo somente leitura, os valores efetivos de mínimo de comprimento e nível de complexidade do Supabase Auth. Não declarar PW-01..PW-10 aprovados com base apenas em `validateNewPassword()` no cliente. Manter leaked-password protection separada, conforme DEC-INT-PO-148-001; sua aceitação temporária não dispensa estes casos.

## 5. Critérios de aprovação

- Todos os casos LG-01..LG-10 e RV-01..RV-05 executados em ambiente descartável.
- Nenhum caso negativo altera dados.
- LG-09 comprova a serialização concorrente e preserva outro administrador de grupo ativo com papel global `admin_ti`.
- PW-01..PW-10 executados contra Auth servidor.
- Matriz SQA registra ambiente, commit, versões, papel, pré-condições, esperado/observado, status e evidência por caso.
- SQA emite parecer independente após os resultados; PO/TL não substituem a aprovação SQA.

## 6. Restrições

- Não aplicar `20261202001700` em produção.
- Não reaplicar `20261201231528`, já registrada no histórico remoto.
- Não usar contas, senhas, tokens ou anexos reais.
- Não promover usuários nem alterar regras de domínio durante o teste.
- Não declarar a #147, #146 ou #90 encerradas apenas porque o plano foi escrito.
