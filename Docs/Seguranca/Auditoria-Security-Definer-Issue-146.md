# Auditoria de funções privilegiadas e autorização — Issue #146

**Projeto:** Asa-3/App.cef  
**Data do snapshot:** 01/12/2026  
**Projeto Supabase:** `zaigcywclwqwvlpflkvc` (us-east-1; ACTIVE_HEALTHY)  
**Método:** inspeção read-only do catálogo PostgreSQL, grants, policies, advisors e código versionado na `main`.  
**Limite:** esta matriz é evidência de inspeção estática; não substitui testes autenticados positivos/negativos, revisão SQA (#147), validação de Auth nem execução da migration em banco descartável.

## 1. Resultado do catálogo e advisors

| Verificação | Resultado observado |
|---|---:|
| Funções `SECURITY DEFINER` em `public` | 36 |
| Funções privilegiadas executáveis por `authenticated` | 27 |
| Executáveis por `anon` | 0 |
| Com EXECUTE concedido a `PUBLIC` | 0 |
| As 27 com `SET search_path TO ''` | 27 |
| As 27 referenciam `auth.uid()` | 27 |
| Chamam diretamente `is_active_user()` | 22 |
| Função com search_path mutável separadamente | `public.block_image_messages()` |
| Tabelas privadas com RLS sem policies | `private.push_sent`, `private.push_settings` |

Os 9 `SECURITY DEFINER` restantes não são executáveis por `authenticated` nem por `anon`; seus grants observados são restritos a `postgres` e/ou `service_role`. Incluem funções de trigger/auditoria, criação de perfil e rotinas internas de push. Não foram revogados grants em lote.

As 27 funções expostas ao papel `authenticated` no snapshot anterior à PR tinham grants observados para `postgres`, `authenticated` e `service_role`; não tinham grants para `anon` nem `PUBLIC`. A migration desta PR revoga o acesso de cliente a três RPCs de solicitação fora do escopo vigente, reduzindo a lista de 27 para 24 funções executáveis por `authenticated` quando considerada isoladamente. Com a migration da #117, que remove `admin_update_colleague_name()` e `is_app_admin()`, a expectativa combinada passa a 22 funções. `leave_group` permanece executável, mas exige que o chamador seja Admin global ativo e membro; para permitir sua saída, também exige outro administrador de grupo ativo cujo perfil esteja ativo e tenha papel global `admin_ti`.

## 2. Matriz individual das 27 funções

| Função | Tipo / chamador identificado | Justificativa de SECURITY DEFINER e autorização observada | IDOR/BOLA e observação | search_path / grants |
|---|---|---|---|---|
| `add_group_members(uuid,uuid[])` | RPC de grupo | Usuário ativo; exige administrador do grupo; trava grupo; valida participantes ativos e limite de 256 | Escopo por grupo e papel; testar tentativa de alterar grupo alheio | vazio; authenticated, sem anon/PUBLIC |
| `admin_update_colleague_name(uuid,text)` | RPC administrativa | Exige `is_app_admin()` (que valida usuário ativo); registra nome anterior/novo e ator | Alvo é ID fornecido, protegido pelo gate de administrador; testar funcionário comum e alvo inexistente | vazio; authenticated, sem anon/PUBLIC |
| `can_read_message(uuid,timestamptz)` | Helper de policy | Helper precisa consultar participação e regra temporal do histórico; exige usuário ativo, participante ativo e data posterior/igual à entrada no grupo | Não recebe ID de usuário; escopo é `auth.uid()` + conversa | vazio; authenticated, sem anon/PUBLIC |
| `cancel_conversation_request(uuid)` | RPC legado de solicitação; nenhum caller frontend encontrado | Exige usuário ativo e `requester_id = auth.uid()`, estado pending | PO excluiu fluxo de solicitação/aceite/recusa do escopo vigente; migration desta PR revoga EXECUTE para authenticated/anon/PUBLIC | vazio; authenticated no snapshot anterior; revogado para clientes na migration |
| `complete_my_onboarding()` | RPC de perfil | Atualiza somente a linha `id = auth.uid()`, usuário ativo | Autoescopo; sem ID de alvo informado | vazio; authenticated, sem anon/PUBLIC |
| `create_group(text,uuid[])` | RPC administrativa | Exige usuário ativo e `is_admin_user()`; valida participantes ativos e limite | Escopo administrativo; testar colaborador e IDs de terceiros | vazio; authenticated, sem anon/PUBLIC |
| `delete_message(uuid)` | RPC de mensagem | Exige usuário ativo; autor pode excluir a própria mensagem; administrador depende de participação e `can_read_message()` | Proteção por autoria/recurso; testar autor, membro e administrador não participante | vazio; authenticated, sem anon/PUBLIC |
| `delete_push_subscription(text)` | RPC de push | Exige `auth.uid()`; DELETE filtra simultaneamente endpoint e `user_id = auth.uid()` | Não permite excluir endpoint de outro usuário; não verifica diretamente `is_active_user()` | vazio; authenticated, sem anon/PUBLIC |
| `is_active_user()` | Helper de policy/RPC | Retorna somente se o perfil de `auth.uid()` existe e está ativo | Resultado booleano do próprio usuário; não recebe ID externo | vazio; authenticated, sem anon/PUBLIC |
| `is_admin_user()` | Helper de policy/RPC | Confere perfil de `auth.uid()`, ativo e role `admin_ti` | Papel derivado do banco, não de metadata do cliente | vazio; authenticated, sem anon/PUBLIC |
| `is_app_admin()` | Helper administrativo | Exige `is_active_user()` e registro próprio em `app_admins` | Papel administrativo específico consultado pelo próprio UID | vazio; authenticated, sem anon/PUBLIC |
| `is_conversation_member(uuid)` | Helper de policy/RPC | Confere membership do próprio `auth.uid()` e `left_at IS NULL` | Não aceita ID de usuário arbitrário; não verifica diretamente estado ativo. As policies consumidoras combinam o helper com `is_active_user()`; chamada RPC direta por conta inativa pode revelar apenas booleano de membership | vazio; authenticated, sem anon/PUBLIC |
| `leave_group(uuid)` | RPC de grupo; UI em `GroupInfoPage.tsx` | Migration proposta exige `is_admin_user()` (conta ativa com role global `admin_ti`) e membership próprio. A saída é bloqueada se não houver outro administrador de grupo ativo; nenhum membro recebe papel automaticamente. O lock da conversa serializa tentativas concorrentes | Corrige RF-GRP-017/CA-GRP-020 sem violar RN-GRP-001/RF-GRP-004: Funcionário não sai voluntariamente e nenhum colaborador é promovido implicitamente. Admin global só sai quando outro admin de grupo permanece | vazio; authenticated, sem anon/PUBLIC; migration ainda não aplicada |
| `mark_conversation_read(uuid)` | RPC de leitura | Exige usuário ativo e membership na conversa; grava leitura para `auth.uid()` | Autoescopo; conversa alheia é rejeitada | vazio; authenticated, sem anon/PUBLIC |
| `mark_notification_read(uuid)` | RPC de notificação | Exige usuário ativo; UPDATE filtra ID e `recipient_id = auth.uid()` | Impede marcar notificação alheia | vazio; authenticated, sem anon/PUBLIC |
| `remove_group_member(uuid,uuid)` | RPC de grupo | Exige usuário ativo e administrador do grupo; impede autoexclusão por esse caminho; exige membro ativo | ID do alvo protegido pelo gate de administrador e escopo do grupo | vazio; authenticated, sem anon/PUBLIC |
| `rename_group(uuid,text)` | RPC de grupo | Exige usuário ativo e administrador do grupo; trava e confirma tipo group | Escopo por grupo e papel | vazio; authenticated, sem anon/PUBLIC |
| `respond_to_conversation_request(uuid,bool)` | RPC legado de solicitação; nenhum caller frontend encontrado | Exige usuário ativo; somente destinatário responde; valida estado e solicitante ativo; lock da solicitação | PO excluiu fluxo de solicitação/aceite/recusa do escopo vigente; migration desta PR revoga EXECUTE para authenticated/anon/PUBLIC | vazio; authenticated no snapshot anterior; revogado para clientes na migration |
| `save_push_subscription(text,text,text,text)` | RPC de push | Exige usuário ativo; valida endpoint/chaves; associa subscription a `auth.uid()` e restringe conflito ao proprietário | Endpoint não pode ser reassociado por usuário não proprietário | vazio; authenticated, sem anon/PUBLIC |
| `send_conversation_request(uuid)` | RPC legado de solicitação; nenhum caller frontend encontrado | Exige usuário ativo, destinatário ativo, bloqueia autoenvio e duplicidade entre o par | PO excluiu fluxo de solicitação/aceite/recusa do escopo vigente; migration desta PR revoga EXECUTE para authenticated/anon/PUBLIC | vazio; authenticated no snapshot anterior; revogado para clientes na migration |
| `set_contact_nickname(uuid,text)` | RPC de contatos | Exige usuário ativo; grava com `owner_id = auth.uid()`; verifica existência do contato | Não permite gravar apelido em nome de outro titular; não exige explicitamente que contato esteja ativo | vazio; authenticated, sem anon/PUBLIC |
| `set_group_admin(uuid,uuid,bool)` | RPC de grupo | Exige usuário ativo e administrador do grupo; exige que alvo seja membro; protege último administrador | Escopo de grupo/target e regra de último admin | vazio; authenticated, sem anon/PUBLIC |
| `set_group_avatar(uuid,text)` | RPC de grupo | Exige usuário ativo e administrador; valida caminho vinculado ao ID da conversa | Path restrito ao grupo; Storage deve continuar com teste independente | vazio; authenticated, sem anon/PUBLIC |
| `start_direct_conversation(uuid)` | RPC chamada por `app/src/services/colleagueService.ts` | Exige sessão, usuário ativo, destinatário ativo e diferente do próprio usuário; procura/cria conversa com exatamente os dois participantes | PO decidiu em DEC-REC-103-001 que aceite prévio não integra o escopo vigente; manter compatibilidade com a baseline e com o frontend | vazio; authenticated, sem anon/PUBLIC |
| `update_group_details(uuid,text,text)` | RPC de grupo | Exige usuário ativo e administrador do grupo; valida título/descrição | Escopo por grupo e papel | vazio; authenticated, sem anon/PUBLIC |
| `update_my_avatar(text)` | RPC de perfil | Exige usuário ativo; path começa com `auth.uid()`; atualiza somente próprio perfil | Impede apontar para pasta de outro usuário | vazio; authenticated, sem anon/PUBLIC |
| `update_my_profile(text,date,text,text)` | RPC de perfil | Exige usuário ativo; atualiza apenas nome, nascimento, telefone e bio; valida limites; WHERE id = auth.uid() | Campos administrativos e identidade não são parâmetros graváveis | vazio; authenticated, sem anon/PUBLIC |

**Chamadores de frontend identificados no código consultado:** `complete_my_onboarding` e `update_my_profile` em `app/src/services/profileService.ts`; `search_colleagues`, `get_colleague` e `start_direct_conversation` em `app/src/services/colleagueService.ts`; `update_my_avatar` em `profileService.ts`; `set_group_avatar` em `app/src/services/groupService.ts`; `delete_message` em `app/src/services/conversationService.ts`. Helpers são consumidos por policies e/ou RPCs. As funções de trigger e push internas não estão liberadas a authenticated. A busca de código não substitui inventário exaustivo de chamadas dinâmicas.

## 3. Achado separado: block_image_messages

Definição observada no banco:

- `public.block_image_messages()` é `SECURITY INVOKER`, não integra as 27 funções privilegiadas.
- É chamada pelo trigger `messages_block_image`, BEFORE INSERT em `public.messages`.
- O corpo só lê `NEW.kind`, rejeita `image` com `check_violation` e retorna `NEW`.
- Não consulta tabelas, sequences, funções ou objetos de outros schemas.
- O `proconfig` estava NULL, o que explica o advisor `function_search_path_mutable`.

A migration `20261201231528` fixa `search_path = ''` sem alterar corpo, trigger ou regra de negócio; ela **já foi aplicada no Supabase remoto** e o catálogo confirmou `proconfig = {search_path=""}`, removendo o finding `function_search_path_mutable`. A migration `20261202001700` ainda **não foi aplicada**: restringe `leave_group` a Admin global ativo, exige outro administrador de grupo ativo antes da saída (sem promoção automática) e revoga as três RPCs do fluxo de solicitações excluído pelo PO. O rollback do search_path restaura o alerta; rollback das restrições de autorização reabre comportamentos fora da baseline e não é recomendado.

## 4. Policies permissivas múltiplas

O Performance Advisor identifica duas ocorrências de SELECT:

- `conversation_members`: administradores veem membros dos grupos; participantes veem os membros de conversas em que participam e estão ativos.
- `conversations`: administradores veem grupos; participantes ativos veem as conversas de que participam.

As condições são diferentes e representam dois caminhos de autorização. A união das permissões é intencional. Não consolidar sem equivalência formal e testes positivos/negativos de administrador, participante e não participante. O aviso de performance permanece documentado.

## 5. Tabelas privadas sem policies

`private.push_sent` e `private.push_settings` têm RLS habilitada sem policies. A consulta ao catálogo confirmou, para ambas:

- `anon`: sem USAGE no schema e sem SELECT na tabela;
- `authenticated`: sem USAGE no schema e sem SELECT na tabela.

A ausência de policy não expõe essas tabelas aos papéis da aplicação. Acesso interno por funções privilegiadas/serviço deve continuar restrito e ser coberto por testes.

## 6. Correções de senha — decisão PO #148

DEC-INT-PO-148-002, alternativa B, ratifica mínimo de oito caracteres sem categorias obrigatórias. A inspeção encontrou divergência em:

- `app/src/utils/validation.ts`: exigia letras e números;
- `app/src/services/authService.ts`: mensagem `weak_password` exigia letras e números;
- `app/src/pages/ResetPassword/ResetPasswordPage.tsx`: hint visual repetia a exigência.

Esta PR remove a exigência de categorias da validação local, da mensagem de erro e do hint, mantendo mínimo de oito caracteres. A política efetiva do Supabase Auth não foi alterada nem comprovada por esta inspeção; precisa de leitura de configuração e testes Auth conforme COR-148-003 a 006. A proteção contra senhas comprometidas continua desabilitada por decisão temporária e específica do PO DEC-INT-PO-148-001, sem upgrade/custo; o risco permanece registrado.

## 7. Rastreabilidade M01 e bloqueios

A Issue #146 pede matriz para RF-AUT-001..018, RN-AUT-001..016 e CA-AUT-001..034. O inventário de homologação confirma 18 RF, 16 RN, 34 CA e 412 cenários, mas declara que 11 RN e 16 CA adicionais foram reconstruídos e que a rastreabilidade/testes individuais permanecem pendentes. A matriz consolidada atualmente publicada já evoluiu além da v1.3.0 (M01 22 RF, 20 RN, 38 CA na v1.6.2 consultada). Não substituir a baseline nem misturar versões sem reconciliação explícita.

A estratégia de Auth documenta estes estados, ainda não comprovados operacionalmente:

- Login por nome de usuário: o serviço atual ainda chama `signInWithPassword({ email, password })`; mapeamento username → identidade Supabase não comprovado.
- Troca obrigatória da senha inicial e bloqueio até onboarding: não comprovados ponta a ponta.
- Recuperação: link único de 15 min, invalidação do anterior e revogação: configuração e testes pendentes.
- Sessão única/transferência de dispositivo: não implementadas/comprovadas.
- Bloqueio após cinco falhas por 60 s, contador server-side e revogação: não implementados/comprovados.
- Logout/expiração/revogação com limpeza de cache, subscriptions e fila offline: estratégia documentada, testes pendentes.

Não é seguro declarar a Issue #146 concluída enquanto esses critérios e a matriz completa de papéis/operações não tiverem evidência, revisão Backend e aceite SQA (#147).

## 8. Evidências e validações executadas

| Evidência | Resultado |
|---|---|
| Supabase project status | ACTIVE_HEALTHY |
| Security Advisor (snapshot anterior) | 27 SECURITY DEFINER executáveis por authenticated; 1 search_path mutável; 2 tabelas privadas RLS sem policy; leaked password protection disabled |
| Security Advisor após `20261201231528` | Finding `function_search_path_mutable` removido após correção de `block_image_messages`; demais achados permanecem |
| Catálogo pg_proc | 36 funções SECURITY DEFINER em public; 27 authenticated; 0 anon; 0 PUBLIC |
| search_path nas 27 | 27/27 vazio |
| auth.uid() nas 27 | 27/27 presente |
| Grants | 0 EXECUTE para anon e PUBLIC nas 27 |
| Policies | 2 pares permissivos com predicados distintos; mantidos |
| Schema private | sem USAGE/SELECT para anon/authenticated nas duas tabelas |
| Teste de Auth real | Não executado; configuração não alterada |
| Testes RLS/Auth/Storage da #147 | CT-01 a CT-09 reportados como APROVADOS pelo SQA; #147 reaberta pelo PO para 12 achados residuais, evidências e rastreabilidade complementar |
| Migration `20261201231528` | Aplicada e verificada no Supabase remoto; `block_image_messages.proconfig = {search_path=""}` |
| Migration `20261202001700` | Não aplicada; aguarda testes e revisão formal |
| GitHub Actions App CI | PR informa run #232 SUCCESS para npm ci, typecheck e build; confirmar novo HEAD após próximas alterações |
| Vercel Preview | Preview anterior READY; deployments posteriores limitados pelo teto diário do plano Free, sem falha de build comprovada |

A migration `20261201231528` foi aplicada no banco remoto para fixar `search_path` de `block_image_messages`; nenhum grant, policy, dado, Auth ou Storage foi alterado. A migration `20261202001700` não foi aplicada. Nenhum upgrade foi solicitado.

## 9. Próximos gates para encerramento

1. Revisão DEV/Tech Lead desta PR e dos dois casos residuais sem gate direto de usuário ativo.
2. Validar a migration `20261202001700` em banco descartável com testes de autorização e concorrência; não reaplicar `20261201231528`, já aplicada no remoto.
3. SQA complementar a #147: anexar evidências sanitizadas por CT, ambiente/versão/commit, papéis e resultados esperados/observados; tratar os 12 achados AUD-PO-147-001 e delimitar o parecer.
4. Concluir matriz M01 por versão normativa única e mapear RF/RN/CA a módulo, papel, operação, RPC/Storage, validação e evidência.
5. Comprovar configuração Auth e os fluxos username, primeiro acesso, recuperação, sessão única/transferência, bloqueio de 60 s, revogação e limpeza offline.
6. Registrar os resultados SQA na #147 e atualizar a #90; só então avaliar encerramento da #146.

**Status desta entrega:** auditoria estática das 27 funções; migrations versionadas para search_path, restrição de saída de Funcionários e revogação das RPCs de solicitação fora de escopo; correções locais de senha alinhadas à decisão PO. Issue #146 permanece aberta até os gates de execução, Auth, revisão e SQA serem comprovados.


## Revalidação complementar — 02/12/2026 00:14 UTC

- A migration `20261202001700` foi atualizada na branch para remover a promoção automática. Agora exige outro administrador de grupo ativo antes de permitir a saída; se não existir, lança erro `23514` e mantém o último administrador no grupo. O lock da conversa serializa tentativas concorrentes. A migration continua não aplicada no projeto remoto.
- O PO renovou a aprovação de domínio para a regra corrigida, mas explicitou que isso não autoriza merge, aplicação SQL, deploy ou encerramento; testes isolados, Auth real e revisões TL/SQA continuam necessários.
- O parecer SQA da #147 preserva CT-01..CT-09 como aprovados, porém a issue foi reaberta para tratar AUD-PO-147-001 (12 achados) e CA-147-001..012: evidências por caso, ambiente/versão/commit, matriz por papel com resultados esperados/observados, CT-09 com identificação precisa das correções e rastreabilidade M01/PROT-148-004.
- Security Advisor consultado novamente em 02/12/2026 00:14 UTC: 27 SECURITY DEFINER executáveis por `authenticated`; duas tabelas privadas RLS sem policies; leaked password protection desabilitada por decisão temporária do PO. O finding `function_search_path_mutable` não aparece mais. A migration de autorização ainda não aplicada, portanto as três RPCs permanecem no catálogo/grants atuais.
- Histórico de migrations remoto: 17 versões, incluindo `20261201231528`; não 16. A nova migration `20261202001700` ainda não consta do histórico.

**Status:** a correção de `leave_group` e a atualização documental estão na branch da PR #158; os testes SQL isolados, validação efetiva de Auth, complementação SQA e aprovação formal permanecem como gates. Nenhuma alteração foi aplicada ao banco remoto nesta revalidação.


## Nota de risco do estado remoto — 02/12/2026 00:17 UTC

Consulta read-only a `pg_get_functiondef('public.leave_group(uuid)'::regprocedure)` no projeto remoto confirmou que a função atualmente implantada ainda contém o comportamento anterior: permite a saída com base apenas na identidade/membership e promove automaticamente o membro mais antigo a `role = 'admin'` quando o último administrador sai. A migration corrigida `20261202001700` ainda não foi aplicada e não consta no histórico remoto. Portanto, a correção está somente na branch da PR #158; o comportamento remoto permanece inalterado até validação em ambiente descartável, aprovação formal e implantação controlada. Não executar a migration em produção nesta etapa.

No HEAD `019f784f8a9f35abaa39d3f598557ddf3c01646d`, App CI run #235 concluiu SUCCESS e o status Vercel passou a SUCCESS. Esses checks não executam testes SQL/Auth nem substituem a aprovação SQA.
