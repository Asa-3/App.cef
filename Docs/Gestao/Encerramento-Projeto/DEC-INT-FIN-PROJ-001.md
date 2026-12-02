# DEC-INT-FIN-PROJ-001 — Decisão integrada de encerramento

- Revisão: 1.1
- Data: 02/12/2026
- Autoridade: Product Owner
- Estado: alternativa C aprovada expressamente pelo PO nesta data; publicação documental.
- Referência: AUD-FIN-PROJ-001.

## Histórico e decisão vigente

A revisão preliminar teve a alternativa A (encerramento após conformidade integral) aprovada. Posteriormente, o PO determinou expressamente: “Mude a DEC-INT-FIN-PROJ-001 para a alternativa C”. A alternativa C substitui A exclusivamente quanto à estratégia de encerramento acadêmico. A alternativa B (encerramento controlado) não foi selecionada nesta decisão; suas 30 deliberações propostas não são automaticamente homologadas.

## Alternativa C — Encerramento imediato

Formalizar o encerramento acadêmico com a situação efetivamente constatada, sem exigir novas rodadas de testes ou resolução prévia de todas as pendências como condição para esse encerramento. Consolidar a auditoria, registrar pendências e ressalvas, elaborar os documentos finais, publicar e conferir a documentação e submeter o Termo de Encerramento Geral à aprovação final do PO.

Esta decisão não constitui aceite técnico ou operacional, aprovação de requisitos não atendidos, dispensa normativa de critérios, comprovação de testes não executados, conformidade jurídica ou autorização de fechamento automático de issues. HOM-MVP-002 e HOM-MVP-003 devem registrar a situação efetiva, inclusive ausência de comprovação quando aplicável.

## Condicionantes preservadas

- Baseline v2.0.0, homologações e decisões anteriores; v2.4.0 — Adendo nº 27 permanece candidato.
- 155 RF, 12 RNF, 60 PBIs, 12 épicos e 412 CEN oficiais; cenários complementares permanecem separados.
- M09 e RF-SINC-014 postergados; preservar histórico e escopo futuro.
- RPO específico zero segundos para efeitos críticos confirmados, RPO geral 24 h, RTO 30 min, disponibilidade 99,9% e retenção de auditoria de um ano.
- Prazo acadêmico máximo 10/12/2026; exclusivamente Vercel Hobby e Supabase Free, sem custos ou upgrades.
- Preservar proteções da main, revisões independentes, evidências, pendências e histórico. Não autoriza SQL, deploy, alterações de código, ambiente ou encerramento automático de issues/PRs.

## Encaminhamentos

1. Consolidar AUD-FIN-PROJ-001 com os resultados efetivamente obtidos, distinguindo evidências diretas e relatos da equipe.
2. Registrar PRs, issues, divergências, limitações, testes não executados e responsabilidades remanescentes.
3. Consolidar REL-FIN-PROJ-001, REG-PEND-FIN-001, INV-ENT-PROJ-001, HOM-MVP-002, HOM-MVP-003 e TER-ENC-PROJ-001.
4. Publicar e conferir os documentos respeitando as proteções do repositório.
5. Submeter TER-ENC-PROJ-001 à aprovação final do PO; não presumir encerramento já homologado.

## Referências

- [PR #163 — pacote reconstruído AUD-PO-MVP-001](https://github.com/Asa-3/App.cef/pull/163)
- [PR #162 — auditoria RNF](https://github.com/Asa-3/App.cef/pull/162)
- [Issue #96 — M09 postergado](https://github.com/Asa-3/App.cef/issues/96)

Registro consolidado da decisão expressa na conversa com o PO; não é transcrição integral de documento anterior. A publicação desta revisão não altera a baseline nem comprova execução técnica.
