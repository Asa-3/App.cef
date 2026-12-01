# Roadmap técnico e governança de entrega — App.cef

**Versão:** 1.0 | **Data:** 29/11/2026
**Responsável pela proposta:** Líder Técnico
**Baseline:** Engenharia de Requisitos v2.0.0 e MVP-08 v1.0.0.
**Status:** planejamento técnico proposto; dependências e prioridades devem ser acompanhadas no GitHub Project.

## 1. Premissas de governança

- A Engenharia de Requisitos foi encerrada documentalmente pelo PO em 28/11/2026. A baseline v2.0.0 é a referência funcional oficial.
- Homologação documental de 12/12 módulos não significa implementação, teste executado, validação técnica ou aceite operacional.
- O MVP-08 registra 784 elementos documentais, 60 PBIs propostos e 12 lacunas. As associações PBI/issue ainda precisam de validação individual; não se deve declarar 92,9% de implementação.
- O PO mantém objetivos, requisitos, escopo e aprovação de mudanças; PO/TL refinam PBIs; TL orienta arquitetura e viabilidade; desenvolvimento implementa; QA executa testes e mantém evidências; PO realiza o aceite.
- Nenhuma issue deve ser encerrada sem evidência verificável ligada a PR/commit/versão, teste e critério de aceite aplicável.

## 2. Estado técnico observado em 29/11/2026

| Frente | Evidência observada | Situação |
|---|---|---|
| Baseline documental | Baseline v2.0.0 e TER-ENC-ER-001 publicados em `main` | Concluído documentalmente |
| Código da aplicação | Snapshot `app/` na branch `import/vercel-source` | Existe, mas não integrado à `main` |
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
- [ ] Tratar M09 (avisos e lembretes) conforme o escopo MVP e a issue #96, sem misturar com M08.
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
- Não criar milestones artificiais enquanto o PO/equipe não confirmar datas e capacidade. O roadmap pode ser acompanhado no GitHub Project existente.
- Issues candidatas do MVP-08 não são automaticamente mapeamentos confirmados. O estado E/P/V/L deve ser atribuído por evidência.
- Registrar impedimentos com responsável e próximo passo; não marcar tarefa concluída apenas por documentação homologada.

## 7. Riscos e decisões que exigem participação da equipe/PO

1. Qual branch contém a implementação válida e qual deve ser a fonte oficial?
2. Quais módulos entram no MVP efetivo, já que homologação dos 12 módulos não define por si só o escopo da primeira entrega?
3. Quais associações entre os 60 PBIs e issues existentes são confirmadas?
4. Quais migrations, policies RLS, testes e deploys existem fora do repositório e podem ser vinculados como evidência?
5. Quais datas/capacidade justificam milestones?

## 8. Referências

- [Baseline v2.0.0](../Engenharia-de-Requisitos/Baseline_v2.0.0.md)
- [Termo de Encerramento TER-ENC-ER-001](../Engenharia-de-Requisitos/Termo-de-Encerramento.md)
- [MVP-07 — Plano de Testes](../MVP/07-Plano-de-Testes.md)
- [MVP-08 — Matriz de Rastreabilidade](../MVP/08-Matriz-de-Rastreabilidade.md)
- [Board CEF Asa 3](https://github.com/orgs/Asa-3/projects/3/views/1)
- [Comparação entre main e import/vercel-source](https://github.com/Asa-3/App.cef/compare/main...import/vercel-source)
