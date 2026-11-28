# TERMO DE ENCERRAMENTO DA ENGENHARIA DE REQUISITOS

**Projeto App.cef — Aplicativo Mobile de Comunicação Interna Empresarial**

## 1. Identificação do documento

| Campo | Identificação |
|---|---|
| Identificador | TER-ENC-ER-001 |
| Versão | 1.0 |
| Instituição | UNIFACS |
| Projeto | App.cef |
| Data | 28/11/2026 |
| Responsável | Product Owner |
| Baseline de referência | v2.0.0 — Versão Final Homologada |
| Natureza | Encerramento documental acadêmico |
| Situação | Aprovado pelo PO |

## 2. Objetivo

O presente termo tem como objetivo formalizar o encerramento da etapa de Engenharia de Requisitos do projeto App.cef, registrando a conclusão das atividades de levantamento, análise, especificação, documentação, rastreabilidade e homologação documental dos requisitos do sistema.

Este documento estabelece a baseline v2.0.0 como referência oficial para a continuidade das atividades de desenvolvimento, implementação, testes e validação do produto.

## 3. Escopo do encerramento

O encerramento contempla as seguintes atividades:

- Levantamento e análise das necessidades do sistema.
- Definição dos objetivos e do escopo do produto.
- Especificação dos requisitos funcionais e não funcionais.
- Definição das regras de negócio.
- Elaboração dos critérios de aceitação.
- Definição das prioridades e do escopo do MVP.
- Consolidação das matrizes de requisitos e rastreabilidade.
- Registro das decisões normativas e alterações documentais.
- Homologação documental dos módulos.
- Consolidação, revisão, publicação e verificação da baseline final.

## 4. Módulos homologados

| Identificador | Módulo | Situação |
|---|---|---|
| M01 | Autenticação e sessões | Homologado |
| M02 | Contas e perfis | Homologado |
| M03 | Contatos | Homologado |
| M04 | Conversas individuais | Homologado |
| M05 | Grupos | Homologado |
| M06 | Mensagens e fila de envio | Homologado |
| M07 | Anexos e downloads | Homologado |
| M08 | Notificações | Homologado |
| M09 | Avisos e lembretes | Homologado |
| M10 | Histórico, cache e sincronização | Homologado |
| M11 | Auditoria | Homologado |
| M12 | Infraestrutura, segurança e qualidade | Homologado |

O módulo M01 possui registro de homologação documental dos seus 22 requisitos funcionais. Os módulos M02 a M12 foram homologados coletivamente por determinação expressa do Product Owner, considerando a natureza acadêmica do projeto.

## 5. Entregáveis consolidados

São reconhecidos como entregáveis integrantes da baseline final:

- Matriz Consolidada de Requisitos v2.0.0.
- Matriz de Rastreabilidade de Requisitos v2.0.0.
- Registro Consolidado de Homologação Geral — REG-HOM-GERAL-001.
- Adendo de Mudança nº 23.
- Decisões normativas e registros históricos incorporados à baseline.
- Registros de pendências, ressalvas e encaminhamentos técnicos.

Os documentos principais encontram-se reunidos no arquivo Baseline_v2.0.0.md, publicado no repositório oficial do projeto.

## 6. Indicadores de encerramento

| Indicador | Resultado |
|---|---|
| Total de módulos | 12 |
| Módulos homologados documentalmente | 12 |
| Percentual de homologação documental | 100% |
| Requisitos funcionais homologados do M01 | 22 de 22 |
| Cenários oficiais preservados | 412 |
| Baseline final | v2.0.0 |
| Publicação no GitHub | Concluída |
| Verificação textual pós-publicação | Concluída |
| Homologação técnica do aplicativo | Não abrangida |

## 7. Registro de publicação

A baseline final encontra-se publicada no repositório oficial do projeto, conforme os seguintes dados:

**Repositório:** Asa-3/App.cef

**Branch:** main

**Arquivo:** Docs/Engenharia-de-Requisitos/Baseline_v2.0.0.md

**Commit:** 7a87eb600343d15f2422d547a910e546fc55a582

**Mensagem do commit:**

docs: publicar baseline v2.0.0 final homologada da engenharia de requisitos

**Tag de versionamento proposta:** docs-v2.0.0

A criação da tag deverá ser confirmada separadamente, não constituindo impedimento ao encerramento documental acadêmico.

## 8. Pendências e ressalvas

O encerramento da Engenharia de Requisitos não implica a eliminação automática das pendências anteriormente registradas.

Permanecem preservados:

| Identificador | Situação |
|---|---|
| LR-AUT-101 | Aberta |
| LR-AUT-115 | Vinculada à LR-AUT-101 |
| LR-AUT-131 | Vinculada à LR-AUT-101 |
| LR-AUT-139 | Vinculada à LR-AUT-101 |
| LR-AUT-147 | Vinculada à LR-AUT-101 |
| LR-AUT-155 | Vinculada à LR-AUT-101 |
| LR-AUT-138 | Aberta |
| LR-AUT-146 | Subordinada à LR-AUT-138 |
| LR-AUT-154 | Pendente |
| INC-DOC-003 | Aberta |
| PBI-058 | Aberto |
| AUD-164-002 | Aceito com ressalva documental |

Permanecem igualmente registradas as demais pendências relativas à validação tecnológica, reconciliação global de evidências e conferência de referências externas.

A aceitação do apontamento AUD-164-002 não constitui comprovação da reconciliação semântica individual dos 92 cenários históricos.

Todas as decisões normativas anteriormente homologadas deverão ser preservadas, incluindo:

- RPO específico de zero segundos para efeitos críticos de segurança efetivamente confirmados e registrados.
- RPO geral de 24 horas.
- RTO de 30 minutos.
- Critérios de aceitação e invariantes de segurança.
- Regras de negócio e vínculos de rastreabilidade.
- Prioridades e escopo aprovado do MVP.

## 9. Responsabilidades posteriores ao encerramento

| Responsável | Atribuições |
|---|---|
| Product Owner | Gerenciar o Product Backlog, avaliar mudanças e realizar o aceite funcional do produto. |
| Líder Técnico | Avaliar a viabilidade técnica, arquitetura, infraestrutura e segurança. |
| Desenvolvedores Front-End | Implementar as interfaces e funcionalidades previstas. |
| Desenvolvedores Back-End | Implementar serviços, persistência, integrações e controles de segurança. |
| Desenvolvedores Full Stack | Apoiar a implementação e integração das funcionalidades. |
| UX/UI | Garantir a aderência das interfaces aos requisitos e fluxos homologados. |
| QA | Planejar e executar testes, registrar evidências e identificar não conformidades. |
| Equipe do projeto | Preservar a rastreabilidade entre requisitos, implementação e validação. |

## 10. Controle de mudanças

Após a aprovação deste termo, qualquer alteração na baseline deverá ser submetida a um processo formal de controle de mudanças, contemplando:

1. Identificação da solicitação.
2. Justificativa da alteração.
3. Identificação dos requisitos afetados.
4. Análise de impacto técnico e funcional.
5. Atualização dos critérios de aceitação.
6. Atualização da rastreabilidade.
7. Avaliação e aprovação pelo Product Owner.
8. Atualização do versionamento documental.
9. Publicação da nova versão no repositório oficial.

Nenhuma alteração normativa deverá ser incorporada unilateralmente à baseline homologada.

## 11. Limites da homologação

A homologação registrada possui natureza exclusivamente documental e acadêmica.

Este termo não constitui comprovação de:

- Implementação integral dos requisitos.
- Execução ou aprovação dos cenários de teste.
- Atendimento efetivo aos requisitos não funcionais.
- Validação da arquitetura tecnológica.
- Segurança operacional do aplicativo.
- Disponibilidade em ambiente de produção.
- Aceite definitivo do produto implementado.

Essas condições deverão ser avaliadas nas etapas correspondentes do desenvolvimento.

## 12. Declaração de encerramento

Mediante aprovação deste termo, o Product Owner declara formalmente encerrada a etapa de Engenharia de Requisitos do projeto App.cef para fins acadêmicos.

Fica estabelecida a baseline v2.0.0 — Versão Final Homologada como referência documental oficial do projeto, preservando integralmente os requisitos, decisões, critérios de aceitação, regras de negócio, vínculos de rastreabilidade, pendências e ressalvas anteriormente registrados.

A equipe fica autorizada a utilizar essa baseline como referência para as atividades subsequentes de desenvolvimento, testes e validação.

## 13. Aprovação formal

**Autoridade responsável:** Product Owner.

**Documento submetido à aprovação:** TER-ENC-ER-001 — Versão 1.0.

**Baseline de referência:** v2.0.0 — Versão Final Homologada.

**Deliberação:** Aprovado integralmente.

**Data de aprovação:** 28/11/2026.

**Registro da manifestação expressa do Product Owner:**

> Aprovo integralmente o TER-ENC-ER-001 — Versão 1.0, autorizando o encerramento formal da Engenharia de Requisitos do projeto App.cef para fins acadêmicos, preservando a baseline v2.0.0, as decisões homologadas, as pendências e as ressalvas registradas. Autorizo a publicação do Termo de Encerramento no GitHub.

A aprovação foi registrada por manifestação textual do PO, sem assinatura digital certificada.

## 14. Histórico de versões

| Versão | Data | Descrição |
|---|---|---|
| 1.0 | 28/11/2026 | Elaboração inicial e aprovação formal do Termo de Encerramento da Engenharia de Requisitos. |

---

**App.cef — UNIFACS**

**Engenharia de Requisitos — Baseline v2.0.0**
