# Roadmap técnico e governança de entrega — App.cef

**Versão:** 1.1 candidata à revisão | **Data:** 01/12/2026
**Responsável pela proposta:** Líder Técnico
**Baseline:** Engenharia de Requisitos v2.0.0 e MVP-08 v1.0.0.
**Status:** planejamento técnico proposto; dependências e prioridades devem ser acompanhadas no GitHub Project.

## 1. Premissas de governança

- A Engenharia de Requisitos foi encerrada documentalmente pelo PO em 28/11/2026. A baseline v2.0.0 é a referência funcional oficial.
- Homologação documental de 12/12 módulos não significa implementação, teste executado, validação técnica ou aceite operacional.
- O MVP-08 registra 784 elementos documentais, 60 PBIs propostos e 12 lacunas. As associações PBI/issue ainda precisam de validação individual; não se deve declarar 92,9% de implementação.
- O PO mantém objetivos, requisitos, escopo e aprovação de mudanças; PO/TL refinam PBIs; TL orienta arquitetura e viabilidade; desenvolvimento implementa; QA executa testes e mantém evidências; PO realiza o aceite.
- Nenhuma issue deve ser encerrada sem evidência verificável ligada a PR/commit/versão, teste e critério de aceite aplicável.

## 2. Registro histórico — estado técnico observado em 29/11/2026

| Frente | Evidência observada | Situação |
|---|---|---|
| Baseline documental | Baseline v2.0.0 e TER-ENC-ER-001 publicados em `main` | Concluído documentalmente |
| Código da aplicação | Snapshot parcial `app/` na branch `import/vercel-source`; auditoria estática reprovou sua integridade | Candidata à recuperação, não fonte oficial definitiva; não integrada à `main` |
| Divergência de branches | `import/vercel-source` 49 commits à frente e 57 atrás de `main` | Bloqueio prioritário |
| Stack | React, TypeScript, Vite, React Router e Supabase JS declarados no package.json da branch importada | Observado, sujeito à integração |
| Banco/RLS | Não foram confirmadas migrations, schema nem policies no material inspecionado | Evidência pendente |
| CI | Nenhum workflow foi confirmado em `main` nem no snapshot de arquivos comparado | Pendente |
| Vercel | README da aplicação descreve deploy/preview; configuração efetiva e branch vinculada precisam ser confirmadas | Parcial / não verificado |
| Testes | MVP-07 define estratégia e exemplos, mas declara que nenhum teste foi executado | Execução pendente |

> **Atualização E0 (30/11/2026, issue #114):** o código completo foi integrado em `app/` na branch `integration/vercel-source`, por PR para `main` (branch oficial). Typecheck e build passam e o CI foi criado. Os testes automatizados, a evidência do banco remoto e o ajuste da Vercel continuam pendentes. Detalhes em [Integração do código — Issue #114](../Arquitetura/Integracao-Codigo-Issue-114.md).

## 3. Roadmap por etapas

### E0 — Proteger a fonte de verdade e integrar o código

**Prioridade P0 — bloqueia as demais etapas**
- [ ] PO e equipe confirmam a branch que contém o código-fonte válido.
- [ ] TL compara os commits exclusivos de `main` e `import/vercel-source`, identificando conflitos e arquivos divergentes.
- [ ] Desenvolvedores revisam o snapshot importado e identificam arquivos ausentes, obsoletos ou incompatíveis.
- [ ] Integrar somente por Pull Request, com revisão e build; não realizar merge cego nem force push.
- [ ] Registrar commit de integração e branch oficial de desenvolvimento.
**Saída:** fonte de código definida, PR revisado e aplicação reproduzível a partir da branch oficial.

### E1 — Arquitetura, dados e segurança

**Prioridade P0**
- [ ] Revisar a arquitetura documentada em [Arquitetura Técnica](../Arquitetura/Arquitetura-Tecnica.md).
- [ ] Confirmar schema, migrations, relacionamentos e políticas RLS diretamente no Supabase e versioná-los no repositório.
- [ ] Reconciliar as issues #14, #15, #24, #25, #26 e #89/#90 com evidências reais, sem duplicar trabalho.
- [ ] Resolver ou encaminhar as pendências de segurança preservadas na baseline, incluindo LR-AUT-101, LR-AUT-138, LR-AUT-154 e PBI-058.
**Saída:** modelo de dados e autorização rastreáveis e testáveis.

### E2 — Qualidade de engenharia e segurança do repositório

**Prioridade P1**
- [ ] Definir convenção de branches, commits, PRs e revisão.
- [ ] Configurar CI para typecheck, build, lint (quando configurado) e testes existentes.
- [ ] Proteger `main`, exigir PR e checks compatíveis com o plano da equipe.
- [ ] Garantir ausência de segredos no código e revisar permissões.
**Saída:** mudanças verificadas automaticamente e fluxo de contribuição documentado.

### E3 — Deploy e ambientes

**Prioridade P1**
- [ ] Confirmar integração GitHub–Vercel e branch de produção.
- [ ] Configurar Preview Deployments por PR e variáveis por ambiente.
- [ ] Validar que somente chaves públicas necessárias chegam ao frontend.
- [ ] Documentar rollback e verificar deploy após merge.
**Saída:** preview e produção rastreáveis a commits.

### E4 — Implementação por dependências do produto

**Prioridade P1/P2 — ordenar pelo escopo MVP aprovado pelo PO**
- [ ] Refinar e confirmar os 60 PBIs propostos no MVP-08, vinculando cada um a requisitos, CA, CON/CEN e issues.
- [ ] Priorizar fundação de identidade/perfis e permissões antes de fluxos dependentes.
- [ ] Implementar contatos, conversas, grupos e mensagens conforme as dependências de dados e autorização.
- [ ] Implementar anexos, notificações, sincronização e auditoria conforme escopo e dependências homologados.
- [ ] Preservar M09 (avisos e lembretes) e RF-SINC-014 postergados, conforme escopo homologado; não confundir com M08.
**Saída:** cada PBI tem responsável, critérios, dependências, PR/commit e versão.

### E5 — QA, evidências e aceite

**Prioridade P1/P2, contínua**
- [ ] QA refina o catálogo de testes e os 412 cenários oficiais sem alterar seus IDs.
- [ ] Executar testes funcionais, integração, segurança, desempenho, recuperação, compatibilidade, usabilidade e regressão conforme aplicabilidade.
- [ ] Registrar resultado obtido, ambiente, versão, executor, evidência e defeito.
- [ ] Resolver as lacunas de rastreabilidade do MVP-08 e acompanhar os oito indicadores.
- [ ] Submeter relatório consolidado e aceite final ao PO.
**Saída:** evidências rastreáveis e aceite formal; homologação documental não substitui esta etapa.

## 4. Definition of Ready (DoR)

Uma issue/PBI está pronta para desenvolvimento quando:
- objetivo e escopo estão claros e não contradizem a baseline;
- requisitos, regras, CA e dependências estão vinculados;
- fora de escopo e decisões pendentes estão explícitos;
- critérios de aceite são verificáveis;
- responsável e prioridade foram definidos pelo time/PO;
- UX, dados, API e segurança foram considerados quando aplicáveis.

## 5. Definition of Done (DoD)

Uma issue só pode ser concluída quando:
- implementação está em PR revisado e integrado à branch oficial;
- build/typecheck e checks obrigatórios passam;
- testes aplicáveis foram executados e resultados registrados;
- critérios de aceite foram verificados;
- não há defeito bloqueante/crítico aberto relacionado;
- documentação e rastreabilidade foram atualizadas;
- evidências apontam para PR, commit, versão e execução;
- aceite do PO foi obtido quando a entrega altera comportamento de produto.

## 6. Governança do backlog

- Manter uma issue por unidade de trabalho verificável; vincular duplicidades em vez de replicar escopo.
- Prioridade sugerida: P0 para bloqueios de fonte de verdade, segurança e rastreabilidade; P1 para fundação/CI/deploy e fluxos necessários ao MVP; P2 para incrementos posteriores aprovados; P3 para melhorias não bloqueantes.
- Usar as sete milestones homologadas na DEC-REV-D04-001; confirmar capacidade remanescente e vínculos reais, sem inventar objetos. O roadmap pode ser acompanhado no GitHub Project existente.
- Issues candidatas do MVP-08 não são automaticamente mapeamentos confirmados. O estado E/P/V/L deve ser atribuído por evidência.
- Registrar impedimentos com responsável e próximo passo; não marcar tarefa concluída apenas por documentação homologada.

## 7. Riscos e decisões que exigem participação da equipe/PO

1. Qual branch contém a implementação válida e qual deve ser a fonte oficial?
2. Como comprovar aderência ao escopo MVP já homologado, sem reabrir a definição de escopo?
3. Quais associações entre os 60 PBIs e issues existentes são confirmadas?
4. Quais migrations, policies RLS, testes e deploys existem fora do repositório e podem ser vinculados como evidência?
5. Qual a capacidade remanescente para cumprir as milestones homologadas até 10/12/2026?

## 8. Referências

- [Baseline v2.0.0](../Engenharia-de-Requisitos/Baseline_v2.0.0.md)
- [Termo de Encerramento TER-ENC-ER-001](../Engenharia-de-Requisitos/Termo-de-Encerramento.md)
- [MVP-07 — Plano de Testes](../MVP/07-Plano-de-Testes.md)
- [MVP-08 — Matriz de Rastreabilidade](../MVP/08-Matriz-de-Rastreabilidade.md)
- [Board CEF Asa 3](https://github.com/orgs/Asa-3/projects/3/views/1)
- [Comparação entre main e import/vercel-source](https://github.com/Asa-3/App.cef/compare/main...import/vercel-source)

## Registro histórico de execução — 01/12/2026 (anterior às integrações abaixo)

Esta seção substitui números de divergência anteriores quando houver conflito com o estado abaixo. É um retrato técnico, não uma aprovação de escopo ou cronograma pelo PO.

### Estado atual verificado

| Frente | Evidência | Situação / próximo passo |
|---|---|---|
| Fonte de código | DEC-INT-PO-009-001 D05-B: `import/vercel-source` é candidata à recuperação, não fonte oficial definitiva; auditoria estática reprovou a integridade (ponto de entrada ausente, lockfile inválido e roteador interrompido). Comparação reportada: 49 commits à frente e 245 atrás de `main`. | Decisão do PO registrada; nenhuma fonte definitiva homologada. Manter #114 como P0; não fazer merge/force push sem recuperar e reconciliar os históricos. |
| Recuperação do frontend | PR #119 aponta recovery/restore-complete-app para import/vercel-source, não para main; compare indica 77 commits à frente e 245 atrás | Não integrar como se fosse PR de produção. Corrigir base/estratégia após revisão da #114 e validar arquivos/build. |
| Estrutura GitHub | PR #122 adiciona .gitignore, templates, README com setup condicionado à integração e app/.env.example | Revisão independente solicitada ao PO e SQA. |
| Modelo Supabase | PR #123 documenta 10 tabelas públicas, 14 migrations e ERD observado | Revisão independente solicitada a desenvolvimento, SQA e PO; não equivale a homologação. |
| Autenticação/autorização | PR #124 documenta requisitos M01, policies e RPCs observadas | Revisão de desenvolvimento, SQA e PO pendente; sessão única, transferência, bloqueio e limpeza offline sem comprovação. |
| CI | Workflow está na branch de recuperação; typecheck/build ainda falham em fontes incompletas | Lint/testes e checks obrigatórios continuam pendentes. |
| Vercel | Projeto conectado, mas builds observados falham por package.json ausente na raiz efetiva; a aplicação está em app/ | Não mudar Root Directory/produção antes da integração segura. Último comentário Vercel também registra limite diário de deployments. |
| Supabase | 10 tabelas públicas com RLS; 13 policies consultadas; advisors apontam alertas | Revisão por operação e testes negativos ainda necessários. |
| Governança | CONTRIBUTING.md e diretrizes de IA são propostas publicadas | Aprovação e adoção pela equipe não podem ser presumidas pelo Tech Lead. |

### Ordem de execução e dependências

1. **P0 — #114:** decisão do PO registrada: `import/vercel-source` é candidata à recuperação, não fonte oficial definitiva; sua integridade foi reprovada. Tech Lead e desenvolvimento devem identificar a origem integral dos módulos e inventariar commits/arquivos; SQA revisa integridade; abrir PR de integração somente a partir de branch reconciliada. Não substituir o conteúdo por snapshot histórico da Vercel sem rastreabilidade.
2. **P0 — #117/#119:** recuperar e validar os módulos ausentes somente a partir de fontes verificadas; corrigir arquivos truncados, instalar com npm ci, passar typecheck/build e executar testes antes de considerar CI concluída.
3. **P1 — #87/#88:** concluir onboarding/templates e submeter padrões de contribuição para validação de PO/SQA/equipe. Branch protection/checks são uma configuração separada (#93).
4. **P1 — #89/#90/#121:** revisar modelo de dados, papéis, policies, funções privilegiadas, Auth e Storage; alterações de escopo ou papel exigem decisão do PO; correções de segurança precisam de teste negativo.
5. **P1 — #91/#93:** depois de estabilizar a aplicação, configurar CI em main, exigir checks adequados, branch protection e controles de segredo; verificar disponibilidade no plano GitHub antes de marcar como ativo.
6. **P1 — #92:** somente depois da integração e build válido, ajustar Root Directory, Preview, branch de produção, envs e rollback; validar deployment de preview e produção.
7. **Contínuo — #94:** equipe revisa e adota diretrizes de IA, demonstrando aplicação em PR real.
8. **P1 — #95:** PO/equipe validam prioridades, capacidade, datas e milestones; Tech Lead atualiza dependências e board depois dessa decisão.

### Decisões de planejamento e parâmetros aprovados

- **Sprint:** duração de 7 dias aprovada pelo PO (DEC-INT-PO-009-001 D04).
- **Planejamento homologado:** DEC-D04-PO-009-001 e DEC-REV-D04-001: início 14/10/2026, entrega acadêmica e prazo máximo das milestones 10/12/2026; sete integrantes, 4 h semanais por integrante, sete sprints históricas, 156,8 h planejáveis e 39,2 h de reserva originais. Capacidade adicional e existência/vínculos das milestones no GitHub pendentes de confirmação.

| Milestone | Prazo vigente |
|---|---|
| MS-01 — Recuperação e integração | 04/12/2026 |
| MS-02 — Governança e contribuição | 04/12/2026 |
| MS-03 — Dados, autenticação e segurança | 05/12/2026 |
| MS-04 — CI/CD e proteção | 06/12/2026 |
| MS-05 — Vercel | 07/12/2026 |
| MS-06 — Testes e estabilização | 09/12/2026 |
| MS-07 — Homologação técnica e operacional | 10/12/2026 |

Preservar critérios, baseline v2.0.0 e HOM-MVP-002/003 pendentes. #120 descartada administrativamente; #121 preservada.
- Semântica dos papéis e contrato de login: PO aprovou `colaborador`=Funcionário, `admin_ti`=Administrador e login por nome de usuário/senha, mantendo e-mail para autenticação inicial e recuperação (DEC-INT-PO-009-001 D02-B/D03-B); implementação e compatibilidade técnica continuam pendentes.
- Preservar o escopo MVP homologado; verificar vínculos individuais dos PBIs com issues.
- Aceite das regras de contribuição e diretrizes de IA.

### Critério de encerramento das issues Tech Lead

Fechar apenas quando os critérios da issue estiverem satisfeitos por evidência no repositório, execução técnica, configuração externa verificada e/ou revisão/aceite de quem tem autoridade. PR aberto, documento preliminar, advisor sem remediação ou configuração não consultável não são evidência de conclusão.

## Reconciliação documental vigente — 01/12/2026

Esta seção prevalece sobre snapshots técnicos anteriores, sem apagar o histórico. Referência normativa: [cronograma v1.1](Encerramento-PO/PO-009/DEC-D04-PO-009-001.md), DEC-REV-D04-001. As sete milestones e datas da tabela acima permanecem vigentes. Sete sprints históricas, 196 h brutas, 156,8 h planejáveis, 39,2 h de reserva; período adicional 02–10/12 sem oitava sprint ou capacidade adicional presumida. LT confirma capacidade remanescente e objetos/vínculos reais no Project.

| Frente | Evidência documental vigente | Pendência |
|---|---|---|
| E0 | PR #127 integrada à main; #130 integrada para anexos. main é branch oficial; import/vercel-source permanece candidata histórica, não fonte definitiva. | #114/#117: comprovar integridade e testes; não presumir conclusão. |
| E1 | PRs #123/#124/#145 integradas. [Validação Supabase](../Arquitetura/Validacao-Integracao-Supabase.md) registra snapshot de 12 arquivos locais, 16 versões remotas, 7 coincidentes, 9 remotas sem arquivo e 5 locais sem versão remota. | #86/#121/#146/#147: reconciliação, grants, RLS, Auth e Storage; não aplicar SQL automaticamente. |
| E2 | PR #149 aberta com aprovação PO registrada anteriormente; #122 ainda requer reconciliação. | Verificar CI, checks, proteção e segredos; não presumir configuração. |
| E3 | PR #145 registra deployment READY, build concluído, commit d6a27700f8739009e842fb14051ff09116cb06a1. | Preview, rollback, smoke e testes funcionais não comprovados; #92/#126. |
| E4 | Escopo homologado: 865 elementos oficiais, 805 MVP e 60 postergados, 60 PBIs, 143 RF/RNF Must Have. | Evidências individuais e DoD; M09/RF-SINC-014 postergados. #120 descartada; #121 preservada. |
| E5 | HOM-MVP-001 documental homologada; 412 CEN oficiais e 326 complementares separados. | HOM-MVP-002/003 pendentes; 60/60 PBIs concluídos e aceitos conforme CH-MVP-007, sem presumir atendimento. |

DEC-INT-PO-148-001 B: Supabase Free, sem gastos ou upgrade, risco específico de senhas vazadas aceito temporariamente; alerta não resolvido tecnicamente. PR #152 aberta, publicação pendente. Demais controles preservados, inclusive RPO específico zero, RPO geral 24 h, RTO 30 min, disponibilidade 99,9% e retenção de auditoria um ano. Baseline v2.0.0 e todas as homologações anteriores preservadas; v2.4.0 exclusivamente candidata. Não declarar reconciliação histórica integral, validação técnica ou conformidade jurídica. Nenhum encerramento de issue, alteração de Project, deploy ou migration decorre desta revisão. Revisão SQA e confirmação de capacidade pela LT permanecem necessárias.
