# App.cef

Projeto acadêmico de Engenharia de Software — UNIFACS.

## Sobre o projeto
Aplicativo mobile de comunicação interna empresarial, destinado a facilitar a troca de mensagens e arquivos, a comunicação individual e em grupos e o envio de avisos administrativos.

## Engenharia de Requisitos

A etapa de Engenharia de Requisitos foi formalmente encerrada em 28/11/2026, com aprovação do Product Owner para fins acadêmicos.

| Documento | Versão | Situação |
|---|---|---|
| [Baseline de Requisitos](Docs/Engenharia-de-Requisitos/Baseline_v2.0.0.md) | v2.0.0 | Homologada |
| [Termo de Encerramento](Docs/Engenharia-de-Requisitos/Termo-de-Encerramento.md) | 1.0 — TER-ENC-ER-001 | Aprovado |
| [MVP-07 — Plano de Testes](Docs/MVP/07-Plano-de-Testes.md) | 1.0.0 | Homologado documentalmente |
| [MVP-08 — Matriz de Rastreabilidade](Docs/MVP/08-Matriz-de-Rastreabilidade.md) | 1.0.0 | Homologada documentalmente |

A baseline consolida os requisitos, regras de negócio, critérios de aceitação, rastreabilidade, decisões e pendências do projeto. Os 12 módulos foram homologados documentalmente, com preservação dos 412 cenários oficiais.

A homologação é documental e acadêmica, não equivalendo à validação técnica ou ao aceite operacional do aplicativo. As pendências e ressalvas permanecem registradas na baseline. Alterações posteriores exigem controle de mudanças e aprovação do Product Owner.

### Referências versionadas
- [Baseline v2.0.0 — commit de publicação](https://github.com/Asa-3/App.cef/blob/7a87eb600343d15f2422d547a910e546fc55a582/Docs/Engenharia-de-Requisitos/Baseline_v2.0.0.md)
- [TER-ENC-ER-001 — commit de publicação](https://github.com/Asa-3/App.cef/blob/dac1723c4f228cc38fde163bfe3ff9e638222b0d/Docs/Engenharia-de-Requisitos/Termo-de-Encerramento.md)

## Governança técnica
- [Arquitetura Técnica](Docs/Arquitetura/Arquitetura-Tecnica.md) — proposta preliminar sujeita à integração e revisão.
- [Roadmap Técnico](Docs/Gestao/Roadmap-Tecnico.md) — etapas, prioridades, DoR e DoD.
- [Diretrizes de Uso de IA](Docs/Gestao/Diretrizes-Uso-IA.md) — proposta de uso seguro e revisado de IA.
- [CONTRIBUTING.md](CONTRIBUTING.md) — fluxo proposto de contribuição e code review.

## Gestão do projeto
- [Board CEF Asa 3](https://github.com/orgs/Asa-3/projects/3/views/1)
- [Issue #114 — reconciliar branches antes da integração](https://github.com/Asa-3/App.cef/issues/114)


## Encerramento acadêmico das atividades do Product Owner

A consolidação das dez atividades originais do PO (#76–85) está documentada nos seguintes registros:

- [Índice geral — IDX-PO-001](Docs/Gestao/Encerramento-PO/README.md)
- [Auditoria integrada — AUD-PO-001](Docs/Gestao/Encerramento-PO/AUD-PO-001.md)
- [Pendências e ressalvas — REG-PEND-PO-001](Docs/Gestao/Encerramento-PO/REG-PEND-PO-001.md)
- [Termo de encerramento — TER-ENC-PO-001](Docs/Gestao/Encerramento-PO/TER-ENC-PO-001.md)

O encerramento acadêmico tornou-se eficaz em 30/11/2026, após publicação, verificação e ratificação final da [issue #85](https://github.com/Asa-3/App.cef/issues/85), conforme DEC-ENC-PO-085-001 D01–D44. As dez atividades originais do PO foram ratificadas e verificadas (10/10). A baseline v2.0.0 permanece vigente, com M09 postergado e RPO específico de zero segundos preservado. A homologação acadêmica não equivale à validação técnica ou operacional.

## Desenvolvimento local

> **Estado da integração:** a aplicação frontend está atualmente na branch `import/vercel-source`, em processo de reconciliação com `main` pela [issue #114](https://github.com/Asa-3/App.cef/issues/114). Os comandos abaixo são válidos após a integração da pasta `app/` à branch oficial; não representam uma garantia de que a branch `main` atual já possa executar o aplicativo.

Pré-requisitos: Node.js compatível com Vite 8 e npm.

```bash
cd app
npm ci
cp .env.example .env.local
# Edite .env.local com a URL e a chave pública (anon/publishable) do Supabase
npm run dev
```

Comandos disponíveis no `app/package.json` observado:

- `npm run dev`: servidor local Vite.
- `npm run typecheck`: verificação TypeScript.
- `npm run build`: typecheck e build de produção.
- `npm run preview`: pré-visualização local do build.

Não existe script de lint ou testes automatizados declarado no package.json inspecionado; não execute nem considere esses checks aprovados até que sejam configurados. Nunca coloque chaves `service_role`, senhas ou tokens em variáveis `VITE_*`; elas são expostas ao navegador.

## Estrutura técnica observada

A organização frontend e as regras de dependência estão descritas em [Convenções da aplicação](https://github.com/Asa-3/App.cef/blob/import/vercel-source/app/docs/CONVENCOES.md). A estrutura deve ser integrada e conferida no PR da issue #114 antes de ser considerada parte da branch oficial.
