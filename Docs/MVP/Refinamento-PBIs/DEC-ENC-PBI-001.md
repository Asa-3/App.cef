# DEC-ENC-PBI-001 — Encerramento acadêmico da Issue #115

App.cef — UNIFACS | v1.0.0 | 29/11/2026 | Aprovada pelo PO, alternativa B.
Natureza: encerramento administrativo acadêmico com ressalvas, não homologação técnica ou operacional.
Referências: [Issue #115](https://github.com/Asa-3/App.cef/issues/115), [baseline v2.0.0](../../Engenharia-de-Requisitos/Baseline_v2.0.0.md), AUD-PBI-002, DEC-AUD-PBI-002, MAT-PBI-001 v1.0.0, REG-LR-PBI-001, REG-HOM-PBI-001, REV-PBI-001 e [DEC-PUB-PBI-001](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262995892).

## Critérios originais (identificadores auxiliares)
| ID | Critério | Avaliação |
|---|---|---|
| CA-115-001 | 60 PBIs com registro individual e justificativa de escopo | Parcial: 60 registros, justificativas individuais incompletas |
| CA-115-002 | Cada vínculo PBI–issue revisado e confirmado ou explicitamente pendente | Parcial: 155 associações, 80 issues distintas, validação incompleta |
| CA-115-003 | Sem issues duplicadas ou compromisso de funcionalidade não aprovada | Parcial: reconciliação preliminar |
| CA-115-004 | Responsável, prioridade, dependências e critérios verificáveis por PBI | Parcial: perfis e prioridades registrados; dependências e critérios individuais não integralmente verificados |
| CA-115-005 | Rastreabilidade até testes/evidências atualizada conforme avanço real | Não comprovado integralmente |
| CA-115-006 | PO aprova backlog refinado | Atendido documentalmente |

## Deliberação
A: manter aberta até cumprimento integral. B: encerramento administrativo acadêmico com ressalvas (aprovada). C: encerramento integral sem ressalvas (rejeitada como incompatível com evidências). Não se substituem os critérios originais. Parecer favorável exclusivamente ao encerramento acadêmico.

## Invariantes aprovadas
- INV-ENC-PBI-001: Preservar integralmente a baseline v2.0.0.
- INV-ENC-PBI-002: Preservar os 60 PBIs e seus identificadores.
- INV-ENC-PBI-003: Preservar os 12 lotes e 12 épicos.
- INV-ENC-PBI-004: Preservar 686 critérios complementares adotados academicamente e histórico 685.
- INV-ENC-PBI-005: Preservar 412 CEN e 19 CON.
- INV-ENC-PBI-006: Preservar 865 elementos normativos, 805 MVP e 60 postergados.
- INV-ENC-PBI-007: Preservar Must Have e priorização original.
- INV-ENC-PBI-008: Preservar E/P/V/L.
- INV-ENC-PBI-009: Preservar 107 apontamentos específicos.
- INV-ENC-PBI-010: Preservar 12 lacunas gerais e estados.
- INV-ENC-PBI-011: Preservar dez grupos de tratamento.
- INV-ENC-PBI-012: Preservar seis bloqueios técnicos.
- INV-ENC-PBI-013: Preservar RPO específico zero, RPO geral 24h e RTO 30min.
- INV-ENC-PBI-014: Preservar R-01, R-02 e demais lacunas normativas.
- INV-ENC-PBI-015: Não declarar integralmente satisfeitos os seis critérios originais.
- INV-ENC-PBI-016: Não equiparar encerramento administrativo à homologação técnica.
- INV-ENC-PBI-017: Não modificar outras issues ou encerrar lacunas automaticamente.
- INV-ENC-PBI-018: Preservar cinco documentos publicados e SHA-256.
- INV-ENC-PBI-019: Registrar decisão antes do encerramento.
- INV-ENC-PBI-020: Verificar estado final da issue.

## Critérios específicos de encerramento
- CA-ENC-PBI-001: 60 PBIs homologados documentalmente — atendido
- CA-ENC-PBI-002: 12 lotes aprovados — atendido
- CA-ENC-PBI-003: AUD-PBI-002 concluída documentalmente — atendido
- CA-ENC-PBI-004: REV-PBI-001 aprovada — atendido
- CA-ENC-PBI-005: Cinco documentos publicados — atendido
- CA-ENC-PBI-006: Cinco SHA-256 correspondentes — atendido
- CA-ENC-PBI-007: Registro da publicação na #115 — atendido
- CA-ENC-PBI-008: Aprovação expressa do PO — atendido
- CA-ENC-PBI-009: Registro da decisão aprovada — a verificar na execução
- CA-ENC-PBI-010: Encerramento e verificação da #115 — a verificar na execução

## Continuidade
LR-MVP-001/002/003/005/006/011 parcialmente tratadas; 004/007/008/009/010/012 abertas. Nenhuma resolvida. 107 apontamentos preservados por intervalo; textos integrais não recuperados. LR-AUT-101 aberta com 115/131/139/147/155 vinculadas; LR-AUT-138 aberta, 146 subordinada, 154 pendente; INC-DOC-003 aberta, 004/005 pendentes; AUD-164-002 com ressalva; R-01 #105 e R-02 #106 abertas. DEC-PBI-045-001 apenas diretriz.
Bloqueios: BT-PBI-001 #114 integração (Tech Lead); 002 #99 recuperação (Tech Lead/QA); 003 #98 anexos (Tech Lead/Backend); 004 #102/#107 sessões/RLS (Backend/QA); 005 #101 latência (PO/QA); 006 #100 retenção (PO/Tech Lead). Perfis propostos, sujeitos à confirmação. REG-LR-PBI-001 mantém os dez grupos e classificações AB/PT/VI/SB/RD/RT.
Preservados 143 RF/RNF obrigatórios, M09 postergado, prioridades P0=13/P1=21/P2=23/P3=3, RPO específico zero para efeitos críticos de segurança confirmados e registrados. Não se presume execução de testes, implementação ou conformidade. 24 PBIs com algum vínculo normativo recuperado, 36 sem vínculo individual recuperado. 686 é adoção acadêmica, não recontagem literal.

## Execução autorizada
Publicar este documento, registrar decisão na issue, conferir ambos, encerrar administrativamente e verificar estado final. Preservar os cinco arquivos anteriores, baseline, MVP-05/MVP-08, código e outras issues. O comentário e estado remoto registrarão o resultado da execução. Não houve nova auditoria semântica dos critérios, lacunas ou cenários.
