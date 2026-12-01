# Estratégia de autenticação e autorização — App.cef

**Data da inspeção:** 01/12/2026  
**Baseline:** `Docs/Engenharia-de-Requisitos/Baseline_v2.0.0.md`  
**Requisitos de referência:** Matriz Consolidada v1.3.0, M01 (RF-AUT-001 a RF-AUT-018; RN-AUT-001 a RN-AUT-005; CA-AUT-001 a CA-AUT-018).  
**Status:** desenho técnico e inventário do estado atual; não representa homologação de implementação.

## 1. Objetivo e princípios

Definir como a identidade, a sessão e a autorização devem ser organizadas no App.cef, sem alterar os requisitos homologados.

Princípios:
- autenticação centralizada no Supabase Auth;
- identidade da sessão obtida exclusivamente por `auth.uid()`, nunca por ID informado pelo cliente;
- autorização aplicada no banco/RPC/Storage, não apenas por esconder botões na interface;
- menor privilégio e negação por padrão;
- perfis inativos não acessam recursos;
- ações privilegiadas são validadas no servidor;
- revogação deve invalidar acesso remoto e remover dados locais/fila conforme os critérios homologados;
- não armazenar senha em tabela de perfil, logs ou frontend.

## 2. Papéis e identidade

### 2.1 Mapeamento semântico aprovado pelo PO

A baseline descreve os papéis de produto como **Funcionário** e **Administrador**. O schema ativo observado usa:

| Papel de produto | Valor atual no banco | Evidência | Observação |
|---|---|---|---|
| Funcionário | `colaborador` | `profiles.role` default e constraint; DEC-INT-PO-009-001 D02-B | Equivalência semântica aprovada pelo PO; manter identificador técnico e permissões homologadas. |
| Administrador | `admin_ti` | `profiles.role` e função `is_admin_user()`; DEC-INT-PO-009-001 D02-B | Equivalência semântica aprovada pelo PO; manter identificador técnico e permissões homologadas. |

O PO aprovou a equivalência semântica, sem autorizar novos papéis, renomeação de valores, alteração de permissões ou migration. Qualquer mudança técnica continua sujeita a revisão e testes.

### 2.2 Fonte de identidade

- `auth.users.id` é a identidade autenticada.
- `profiles.id` referencia `auth.users.id`.
- `is_active_user()` consulta o perfil associado a `auth.uid()` e exige `is_active = true`.
- `is_admin_user()` exige perfil ativo e `role = 'admin_ti'`.
- O frontend nunca deve aceitar um papel ou ID de usuário como prova de autorização.

## 3. Estratégia de autenticação

O Supabase Auth é o provedor de identidade. O ciclo funcional precisa implementar os seguintes controles:

| Requisito | Comportamento exigido | Situação técnica observada |
|---|---|---|
| RF-AUT-001 | Login com nome de usuário e senha | Contrato aprovado pelo PO (DEC-INT-PO-009-001 D03-B). E-mail fica reservado à autenticação inicial e recuperação conforme M01. A implementação/mapeamento técnico para o Supabase Auth ainda não foi comprovada. |
| RF-AUT-002 | Troca obrigatória da senha inicial | Não foi comprovado estado/flag de senha inicial no schema inspecionado. |
| RF-AUT-003 | Onboarding obrigatório antes do app | `profiles.onboarding_completed_at` existe; RPC `complete_my_onboarding()` existe. Fluxo ponta a ponta não foi testado. |
| RF-AUT-004 | Mínimo de oito caracteres | Configuração de política de senha Auth não foi acessível nesta inspeção; validar no painel/API e por teste. |
| RF-AUT-005 | Troca de senha revoga sessões e exige novo login | Não comprovado por teste de sessão. |
| RF-AUT-006 a 009 | Recuperação por e-mail confirmado, link único de 15 min, invalidar anterior e revogar sessões | Requer configuração Auth e teste de expiração/uso único/revogação; não comprovado nesta inspeção. |
| RF-AUT-010 | Alteração de e-mail somente após confirmação | Requer configuração e teste do fluxo de confirmação do Supabase Auth. |
| RF-AUT-011 a 013 | Uma sessão/dispositivo por conta e transferência confirmada por e-mail | Não é garantido apenas pela sessão padrão do Supabase; requer fluxo server-side de transferência, controle de concorrência e revogação. |
| RF-AUT-014 a 016 | Cinco falhas consecutivas, bloqueio server-side de 60 s, contador reiniciado conforme regra | Não foi encontrada evidência de contador/bloqueio customizado no schema/RPC consultado. Não presumir que rate limit padrão satisfaça esta regra. |
| RF-AUT-017 | Sessão persiste ao reabrir, salvo revogação | Persistência padrão precisa ser testada no cliente e combinada com checagem de revogação. |
| RF-AUT-018 | Logout encerra sessão e apaga dados locais | Exige limpeza de cache, estado, subscriptions e fila offline no cliente; não comprovado. |

A configuração do projeto Auth (provedor, política de senha, URLs de redirect, templates de e-mail, expiração de OTP, MFA, sessão e limites) não foi exposta pela leitura do schema. Esses itens permanecem pendentes de verificação no Supabase Dashboard/Management API. Não registrar valores secretos no repositório.

## 4. Autorização e RLS — inventário observado

Consulta somente leitura a `pg_policies` em 01/12/2026 encontrou 13 policies nos schemas `public` e `private` (nenhuma policy listada em `private`). Todas as tabelas públicas listadas na inspeção do catálogo aparecem com RLS habilitada.

| Tabela | Operação/policy observada | Condição principal |
|---|---|---|
| `profiles` | SELECT — colaboradores ativos veem perfis | `is_active_user()` |
| `conversations` | SELECT — participantes veem conversa | `is_active_user() AND is_conversation_member(id)` |
| `conversations` | SELECT — administradores veem grupos | `type = 'group' AND is_admin_user()` |
| `conversation_members` | SELECT — participantes veem membros | `is_active_user() AND is_conversation_member(conversation_id)` |
| `conversation_members` | SELECT — administradores veem membros dos grupos | `is_admin_user()` e conversa do tipo group |
| `messages` | SELECT — participantes leem mensagens | `can_read_message(conversation_id, created_at)` e não excluída |
| `messages` | INSERT — participantes enviam mensagens | remetente = `auth.uid()`, perfil ativo, membro e mensagem não excluída |
| `conversation_reads` | SELECT — cada um vê a própria leitura | `user_id = auth.uid()` e perfil ativo |
| `conversation_requests` | SELECT — participantes leem solicitações | requester/recipient = `auth.uid()` e perfil ativo |
| `notifications` | SELECT — usuários consultam próprias notificações | recipient = `auth.uid()` e perfil ativo |
| `push_subscriptions` | SELECT — cada um vê próprios aparelhos | user = `auth.uid()` |
| `admin_audit_log` | SELECT — administradores consultam auditoria | `is_admin_user()` |
| `admin_audit_logs` | SELECT — administradores consultam auditoria | `is_admin_user()` |

**Interpretação:** a listagem mostra policies de SELECT e INSERT; operações de escrita adicionais parecem depender de RPCs com validação própria. A ausência de policy direta não é, isoladamente, prova de falha quando o fluxo usa RPC seguro, mas exige inventário completo das chamadas e testes negativos. Não liberar grants nem adicionar policies genéricas para “fazer funcionar”.

## 5. RPCs e funções privilegiadas

O catálogo confirma funções auxiliares como `is_active_user()`, `is_admin_user()`, `is_conversation_member()`, `is_group_admin()` e `can_read_message()`. RPCs de escrita observadas incluem `create_group()`, `add_group_members()`, `leave_group()`, `delete_message()`, `cancel_conversation_request()`, `complete_my_onboarding()` e funções de gerenciamento de push.

As funções `SECURITY DEFINER` inspecionadas utilizam `SET search_path TO ''` e qualificam objetos com schema, reduzindo risco de resolução indevida de objetos. O Advisor ainda sinaliza funções executáveis por `authenticated`; isso exige revisão função a função:
- confirmar que cada RPC precisa ser chamada pelo cliente;
- validar `auth.uid()`, estado ativo, papel, participação e escopo do recurso;
- restringir EXECUTE quando não for necessária;
- garantir que função trigger/interna não seja chamada diretamente;
- testar acesso cruzado entre duas contas e entre perfis Funcionário/Administrador.

Não converter em lote para `SECURITY INVOKER` nem revogar EXECUTE indiscriminadamente: isso pode quebrar RLS e fluxos legítimos. O inventário de policies e a lista de funções devem ser revistos por backend/SQA.

## 6. Sessão, revogação e dados offline

A baseline exige uma única sessão/dispositivo ativo por conta, transferência por link confirmado, revogação da sessão anterior e limpeza local. O Supabase Auth, por si só, não demonstra cumprimento desses requisitos específicos.

Arquitetura necessária:
1. Toda operação protegida valida token e autorização no servidor.
2. A transferência de dispositivo é representada por solicitação server-side com expiração e uso único; concorrência deve produzir no máximo um destino autorizado.
3. A sessão anterior só é revogada no evento de confirmação definido pela baseline; uma solicitação pendente não pode derrubar a sessão atual.
4. Redefinição/troca de senha, bloqueio, exclusão e eventos de revogação invalidam sessões conforme a regra homologada.
5. O cliente limpa tokens, cache privado, subscriptions Realtime, dados persistidos e fila offline conforme o evento. Mensagens/arquivos não autorizados não podem ser reenviados após reconexão.
6. Ao voltar online, o cliente valida sessão/autorização antes de exibir dados privados ou processar a fila.
7. Operações aceitas antes da revogação devem seguir as exceções expressas da baseline; respostas tardias não podem restaurar sessão ou fila revogada.

**Limite atual:** não há evidência de implementação ponta a ponta de transferência de dispositivo, contador de falhas customizado, revogação atômica, limpeza de cache/fila ou testes offline. Não declarar RF-AUT-011..018 concluídos apenas pela existência de Auth e RLS.

## 7. Plano de validação obrigatório

Executar em ambiente de teste, com duas contas controladas e sem dados pessoais reais:

- login válido/inválido e bloqueio após cinco falhas;
- onboarding incompleto bloqueia acesso funcional;
- primeiro acesso exige troca de senha;
- recuperação: e-mail confirmado, link de 15 minutos, uso único, invalidação do link anterior;
- troca/redefinição de senha revoga sessões conforme baseline;
- alteração de e-mail exige confirmação;
- segundo dispositivo só ativa após confirmação; sessão antiga revogada atomicamente;
- concorrência de duas transferências não deixa duas sessões válidas;
- perfil inativo/bloqueado não acessa dados nem RPC;
- usuário A não lê/edita dados privados do usuário B;
- Funcionário não executa operações exclusivas do Administrador;
- participante removido perde acesso conforme regras temporais;
- logout limpa dados locais, subscriptions e fila;
- sessão revogada enquanto offline não reenvia mensagens/arquivos ao reconectar;
- chamadas diretas de RPC e Storage respeitam autorização, mesmo sem frontend;
- links de anexos respeitam autorização e expiração conforme M07.

Cada execução deve registrar ID do cenário, ambiente, versão/commit, executor, resultado, evidência e defeito. O MVP-07 define a estratégia; nenhum cenário é considerado executado por constar na documentação.

## 8. Pendências e decisões que não podem ser presumidas

1. **Decisões de produto registradas:** PO aprovou `colaborador → Funcionário`, `admin_ti → Administrador` (D02-B) e login por nome de usuário/senha, com e-mail reservado à autenticação inicial e recuperação (D03-B). Não há autorização para alterar a baseline ou permissões.
2. Definir e validar a implementação técnica do nome de usuário no Supabase Auth, preservando o contrato aprovado e sem expor/duplicar credenciais.
3. Verificar configurações reais de Auth: política de senha, confirmação de e-mail, templates/redirects, expiração de links, limites de tentativa e revogação.
4. Implementar ou comprovar os fluxos customizados de troca de dispositivo, bloqueio de 60 segundos e limpeza offline.
5. Revisar policies de Storage e todas as RPCs/grants, inclusive as funções SECURITY DEFINER.
6. Executar testes positivos e negativos e obter revisão de backend e SQA; o aceite documental do PO não substitui a validação técnica.

## 9. Conclusão

A arquitetura atual já usa Supabase Auth, perfis ligados a `auth.users`, funções de autorização e RLS em tabelas públicas. O inventário confirma parte da fundação técnica, mas **não comprova aderência integral ao M01**. Os requisitos de identificador, primeiro acesso, sessão única, transferência de dispositivo, bloqueio de tentativas, revogação e limpeza offline permanecem sem evidência suficiente. Esta documentação é uma estratégia inicial para revisão, não uma declaração de segurança ou aceite de implementação.
