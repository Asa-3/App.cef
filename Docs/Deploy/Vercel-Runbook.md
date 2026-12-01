# Vercel deployment runbook — App.cef

**Versão:** 1.1 candidata à revisão | **Atualização:** 01/12/2026
**Vercel project:** `app-cef` (team `appcef`, plano Hobby)
**Git repository:** `Asa-3/App.cef`
**Production branch pretendida:** `main`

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
