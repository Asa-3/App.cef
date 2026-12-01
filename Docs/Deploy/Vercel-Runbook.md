# Vercel deployment runbook — App.cef

**Versão:** 1.2 candidata à revisão | **Atualização:** 01/12/2026
**Vercel project:** `app-cef` (team `appcef`, plano Hobby)
**Git repository:** `Asa-3/App.cef`
**Production branch pretendida:** `main`

**Decisão:** DEC-REV-PO-126-001 — alternativa B, D01–D12, homologada pelo PO em 01/12/2026. Auditoria AUD-PO-126-002. Publicação documental não equivale a homologação operacional.

## 1. Estado verificado após integração — 01/12/2026

- A aplicação foi integrada à `main` pela PR #127. A pasta `app/` contém `package.json`, `package-lock.json`, código React/TypeScript/Vite e workflow de CI.
- A integração de anexos PDF/JPEG foi incorporada pela PR #130. A migration de Storage/RPC descrita nessa PR **não foi aplicada em produção**; os testes autenticados de falha e notificação ainda estão pendentes.
- O projeto Vercel `app-cef` está conectado ao repositório `Asa-3/App.cef`, framework Vite, com `main` como branch de produção observada.
- Em 01/12/2026, o deployment de produção mais recente consultado estava **READY**, associado ao commit `b970c8a31ebbf9e4bf983929ed1a91c9dc007f97` (merge da PR #152).
- Os logs desse deployment mostram execução bem-sucedida de `npm run build` (`tsc -b && vite build`) e transformação de 226 módulos. Houve aviso de bundle JavaScript acima de 500 kB; o build não falhou.
- O evento de build informa entrypoint `.`. Como os manifestos estão em `app/` e não há `package.json` na raiz, a configuração efetiva de Root Directory/build context deve ser conferida diretamente nas configurações do projeto antes de qualquer alteração. Não presumir que o valor seja `.` ou `app` apenas pelo caminho do repositório.
- O deployment READY comprova build e publicação do artefato, mas não comprova smoke tests, autenticação, RLS, integração ponta a ponta, disponibilidade, rollback ou homologação operacional.
- Variáveis observadas anteriormente: `VITE_APP_NAME`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Os valores não devem ser copiados para GitHub, PRs ou documentação.

## 2. Configuração de build

Antes de alterar configurações:
1. Abrir Vercel → projeto `app-cef` → Settings → Build and Development Settings.
2. Registrar o valor efetivo de **Root Directory**, Install Command, Build Command e Output Directory.
3. Confirmar que a instalação e o build são executados no contexto correto da pasta `app/`.
4. Preservar framework Vite e branch de produção `main`, salvo decisão formal e revisão.
5. Não alterar Root Directory global apenas para corrigir uma PR isolada.

A configuração deve permanecer compatível com:
- Manifesto: `app/package.json`.
- Lockfile: `app/package-lock.json`.
- Instalação reproduzível: `npm ci`.
- Build: `npm run build` (`tsc -b && vite build`).
- Saída Vite: `dist/` dentro do contexto da aplicação.

## 3. CI e Preview

O workflow `.github/workflows/app-ci.yml` executa em `app/`:
- `npm ci --no-audit --no-fund`;
- `npm run typecheck`;
- `npm run build`.

O workflow não executa deploy e usa valores fictícios de ambiente. A configuração atual não inclui testes automatizados nem lint; esses critérios permanecem pendentes na Issue #91.

Para cada PR:
- Confirmar que o Preview corresponde ao SHA e branch avaliados.
- Conferir build logs e resultado do workflow de CI.
- Executar smoke tests, autenticação e fluxos relevantes no ambiente autorizado.
- Registrar URL, SHA, resultados e limitações sem publicar valores de variáveis.
- Não tratar Preview READY como aceite operacional.

## 4. Produção e liberação

A branch de produção observada é `main`. O deployment READY de 01/12/2026 demonstra que o build de produção voltou a funcionar após a integração de #127.

Antes de uma nova liberação funcional:
- Confirmar que o commit avaliado foi integrado por PR revisada.
- Confirmar Preview do mesmo commit e checks exigidos.
- Verificar variáveis e escopos de ambiente sem expor seus valores.
- Executar testes de autenticação, permissões/RLS, Storage e fluxos críticos.
- Confirmar que migrations necessárias foram aprovadas, aplicadas e verificadas separadamente.
- Obter autorização do responsável pela liberação.

A PR #130 registra que a migration de anexos ainda não foi aplicada em produção. Não habilitar o fluxo novo como operacionalmente homologado antes da coordenação da migration com a versão frontend e dos testes pendentes.

## 5. Variáveis e segredos

Nomes de variáveis anteriormente observados:
- `VITE_APP_NAME`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

O prefixo `VITE_*` expõe o valor no bundle do navegador. Somente configuração pública e chave anon/publishable podem estar nesse grupo. Nunca colocar `service_role`, senhas, tokens privados ou chaves secretas em variáveis `VITE_*`.

Manter secrets exclusivamente no ambiente server-side apropriado. Usar valores e escopos separados para Production, Preview e Development quando necessário. Rotacionar credenciais expostas acidentalmente. Não publicar valores em issues, commits, logs ou PRs.

## 6. Rollback

Rollback afeta produção e exige autorização do responsável pela liberação.

1. Abrir Vercel → projeto `app-cef` → Deployments.
2. Identificar deployment anterior com estado **Ready**, target **Production** e SHA conhecido.
3. Confirmar compatibilidade com schema/dados e variáveis atuais.
4. Registrar deployment atual e alvo pretendido.
5. Executar rollback somente após autorização explícita:
   ```bash
   vercel rollback <deployment-url-or-id>
   ```
6. Verificar domínio de produção e executar smoke tests de navegação, autenticação, fluxos críticos e backend.
7. Registrar incidente, SHA, alvo, resultado e correção posterior.

O deployment READY observado em 01/12/2026 pode ser candidato de rollback no painel, mas ainda não há evidência de teste de rollback nem de compatibilidade com todas as alterações de banco. Não executar simulação em produção sem janela e autorização. Rollback de aplicação não comprova recuperação de dados ou cumprimento de RPO/RTO.

## 7. Evidências e critérios ainda pendentes

| Evidência | Estado em 01/12/2026 |
|---|---|
| Aplicação integrada em `main` | Concluído pela PR #127 |
| Integração frontend de anexos | Incorporada pela PR #130 |
| Build de produção Vercel | READY no SHA registrado acima |
| CI typecheck/build | Workflow versionado; confirmar checks recentes e obrigatoriedade |
| Preview funcional do commit avaliado | Revalidar após integração |
| Smoke tests e autenticação | Pendente de evidência |
| Testes positivos/negativos de RLS | Pendente |
| Migration de anexos aplicada e verificada | Pendente; não aplicar sem coordenação |
| Upload e notificações ponta a ponta | Pendente de evidência autenticada |
| Revisão de secrets e escopos Vercel | Pendente de confirmação atual |
| Rollback testado e compatibilidade de dados | Pendente; exige autorização e alvo seguro |
| Parecer DEV/SQA e aceite PO | Pendente |


## 8. Gate de homologação — HOM-MVP-003

A conclusão deste runbook e a entrega operacional permanecem subordinadas à homologação **HOM-MVP-003**. A Issue #92 é uma evidência operacional vinculada a esse gate, mas não substitui o parecer consolidado da homologação. Não declarar HOM-MVP-003 aprovada apenas porque existe Preview READY ou deployment de produção READY.

Rastreabilidade dos quatro critérios de aceite da Issue #92:

| Critério da #92 | Evidência exigida antes do aceite | Estado atual |
|---|---|---|
| Preview disponível e funcional para revisão | URL do Preview vinculada ao SHA avaliado, build READY e smoke tests funcionais registrados | Preview READY observado; funcionalidade/smoke tests pendentes |
| Deploy de produção automatizado a partir da branch definida | Evidência de deploy automático de `main`, commit/URL e verificação pós-deploy | Produção READY observada; confirmar automação e smoke tests no fluxo atual |
| Secrets não expostos no frontend | Inventário de nomes/escopos e inspeção do bundle/configuração para confirmar ausência de segredos em `VITE_*` | Inventário parcial; validação de escopos e bundle pendente |
| Rollback documentado e procedimento validado com deployment saudável | Runbook revisado, alvo saudável identificado e teste autorizado com evidência; rollback de dados avaliado separadamente | Procedimento documentado; teste/validação ainda pendentes |

**Responsáveis pelas evidências:** Tech Lead coordena o gate e consolida rastreabilidade; DEV executa e registra validações técnicas de Preview, produção e rollback; SQA revisa os resultados e riscos; PO concede o aceite formal da HOM-MVP-003. A Issue #92 permanece aberta enquanto qualquer critério estiver sem evidência ou enquanto a homologação não tiver parecer formal.

A Issue #92 deve permanecer aberta até que seus quatro critérios de aceite sejam comprovados. Este runbook descreve o procedimento e as evidências disponíveis; não declara homologação operacional, rollback testado ou prontidão integral de produção.


## 9. Complementação homologada — DEC-REV-PO-126-001

Os snapshots anteriores permanecem históricos, não constituem nova inspeção dos ambientes. AUD-126-001, 005 e 006 saneados documentalmente; AUD-126-002, 003 e 004 dependem de evidências operacionais.

| Achado | Criticidade | Complementação normativa |
|---|---|---|
| AUD-126-007 | Alta | RTO até 30 min; RPO geral até 24 h; RPO específico zero segundos para efeitos críticos de segurança efetivamente confirmados e registrados. Disponibilidade mensal 99,9% excluída manutenção programada; backups diários, retenção 30 dias e restauração mensal fora da produção. Medir e registrar resultados, sem presumir capacidade dos planos gratuitos. |
| AUD-126-008 | Alta | Após rollback, conferir autoatribuição de domínio e fluxo automático de publicação; rollback pode suspender autoatribuição. Restabelecer somente após validação e autorização específica, registrar estado antes/depois e evidência. |
| AUD-126-009 | Alta | Separar rollback de aplicação, restauração de dados e preservação dos efeitos críticos de segurança. Validar compatibilidade de schema, integridade e objetivos de recuperação separadamente; não executar migrations ou restauração sem autorização. |
| AUD-126-010 | Média | App CI possui filtros de caminho app/** e .github/workflows/app-ci.yml; PR exclusivamente documental pode não disparar o workflow. Registrar checks aplicáveis e não confundir ausência de execução com aprovação técnica. |
| AUD-126-011 | Média | Tech Lead coordena e responde pela autorização técnica de liberação/rollback, DEV executa mediante autorização específica, SQA revisa evidências e riscos, PO concede aceite formal HOM-MVP-003. Nenhuma autorização de execução decorre deste documento. |
| AUD-126-012 | Média | Preview e produção podem gerar artefatos diferentes mesmo com SHA idêntico, devido a configuração, variáveis e contexto de build. Registrar IDs, SHA, ambiente e testes de cada artefato; não presumir equivalência. |
| AUD-126-013 | Média | Preservar Vercel Hobby e Supabase Free, sem gastos ou upgrades. DEC-INT-PO-148-001 B mantém risco residual específico de senhas vazadas aceito academicamente, não tecnicamente resolvido; demais controles exigíveis. Limitações de quota devem ser registradas, sem contratar recursos. |
| AUD-126-014 | Média | Vincular #121 (reconciliação de migrations), #146 (segurança backend), #147 (SQA), #148 (CA-148-004 e 006 pendentes conforme registros anteriores) às evidências aplicáveis de liberação; preservar #90, #86, #114 e #117. Não presumir conclusão nem reaplicar migrations. |

### 9.1 Responsabilidades homologadas

| Atividade | PO | Tech Lead | DEV | SQA |
|---|---|---|---|---|
| Complementar runbook | C | R/A | C | C |
| Conferir configuração Vercel | I | A | R | C |
| Validar Preview e produção | I | A | R | C |
| Verificar exposição de secrets | I | A | R | R |
| Planejar teste de rollback | C | A | R | C |
| Validar recuperação e segurança | I | A | R | R |
| Consolidar evidências | C | A | R | R |
| Homologar HOM-MVP-003 | A/R | C | C | C |

R: execução; A: responsabilidade final; C: consultado; I: informado.

### 9.2 Deliberações e evidências

D01 homologa AUD-PO-126-002; D02 reconhece três saneamentos documentais; D03 preserva três achados operacionais; D04 homologa oito novos apontamentos e criticidades; D05 autoriza complementação v1.2; D06 preserva quatro critérios da #92; D07 preserva objetivos e requisitos; D08 homologa RACI; D09 exige revisão independente DEV/SQA; D10 preserva planos gratuitos; D11 mantém #92 aberta e HOM-MVP-002/003 pendentes; D12 condiciona integração documental a conferência final, aprovações e proteções aplicáveis.

EV-126-001: runbook complementado, revisão pendente; EV-126-002: Preview funcional pendente; EV-126-003: prontidão de produção parcialmente evidenciada; EV-126-004: segurança, desempenho e disponibilidade pendentes; EV-126-005: rollback, backup e recuperação pendentes; EV-126-006: relatório consolidado e parecer HOM-MVP-003 pendentes. Os quatro critérios da #92 continuam sem comprovação integral.

Preservar baseline v2.0.0, 865 elementos oficiais, 805 MVP, 60 postergados, 155 RF, 12 RNF e 12 CA-NF, 60 PBIs, 143 RF/RNF Must Have, 412 CEN oficiais, 326 cenários complementares anteriormente consolidados, delta candidato v2.4.0 — Adendo nº 27, CH-MVP-001 a 015 e ET-001 a 015, M09 e RF-SINC-014 postergados, #120 descartada e #121 preservada, TER-ENC-PO-001 vigente, HOM-MVP-001 documental aprovada, retenção de auditoria de um ano, texto até 1 s com 100 usuários simultâneos e percentil pendente, prazo máximo 10/12/2026 e demais homologações anteriores.

Versão candidata sujeita a revisões DEV e SQA e aprovação documental final. Não presumir validação técnica, reconciliação histórica integral ou conformidade jurídica. Não autoriza merge imediato, alterações técnicas, migrations, deploy, rollback, gastos ou encerramento de issues.
