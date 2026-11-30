# DEC-INT-PO-114-001

30/11/2026 — Homologado documentalmente pela DEC-HOM-PO-114-001; revisão local autorizada pela DEC-PUB-PO-114-001; publicação pendente.

| Decisão | Alternativa aprovada | Diretriz |
| --- | --- | --- |
| DEC-LR-INT-001 | B | Definir fonte oficial após recuperação e validação |
| DEC-LR-INT-002 | B | Integração controlada preservando históricos |
| DEC-LR-INT-003 | B | Inventariar commits individualmente |
| DEC-LR-INT-004 | B | Recuperar fontes integrais verificáveis |
| DEC-LR-INT-005 | B | Manter PRs em draft até critérios e revisão |
| DEC-LR-INT-006 | B | Preservar migrations e reconciliar contratos |
| DEC-LR-INT-007 | B | Classificar funcionalidades pela baseline |
| DEC-LR-INT-008 | B | Exigir instalação, typecheck, build, testes e SQA |
| DEC-LR-INT-009 | B | Validar ambiente isolado e Preview |
| DEC-LR-INT-010 | B | Coordenar #114 e #117 |
| DEC-LR-INT-011 | B | Preservar baseline e registros complementares |
| DEC-LR-INT-012 | B | Manter #114 aberta até nova decisão |
| DEC-LR-INT-013 | B | Consolidar com ressalva do inventário e encaminhar ao LT |

Síntese das decisões aprovadas na conversa, não transcrição literal. DEC-HOM-PO-114-001 aprovada: dez documentos com ressalvas, 36 achados, 48 cenários homologados não executados, 20 grupos e ENC-114-001; manter #114 aberta. Publicação exige autorização posterior.

## Condicionantes comuns
Baseline v2.0.0 e homologações M01–M12 preservadas; 865 elementos (155 RF, 82 RN, 173 CA, 12 RNF, 12 CA-NF, 19 CON, 412 CEN), 805 MVP, 60 postergados, 60 PBIs, 143 RF/RNF Must Have. 326 complementares homologados em inventário separado dos 412 CEN oficiais (278 anteriores + 48 da #114, não executados). RPO específico zero segundos para efeitos críticos de segurança confirmados, RPO geral 24 h, RTO 30 min. M09 e RF-SINC-014 postergados. v2.4.0 — Adendo nº 27 candidato. Preservar todas as ressalvas anteriores, inclusive 16 encaminhamentos #104 e 12 #105, INC-DOC-003/004/005/006, LR-AUT-101 e vinculadas, LR-AUT-138/146, LR-AUT-154, AUD-164-002, PBI-058, LR-MVP-005/010 e #74. Sem validação técnica, reconciliação histórica integral ou conformidade jurídica presumidas. Nenhuma publicação ou alteração remota autorizada.

## Controle da revisão
DEC-PUB-PO-114-001: alternativa B e D01–D30 aprovadas pelo PO, com cinco achados de conferência (3 altos, 2 médios). Redação individual original desses registros não consta no contexto disponível; não se presume transcrição nem saneamento integral certificado. #114 e #117 permanecem abertas; nenhuma alteração remota autorizada. Registro integral D01–D40 da homologação em DEC-INT-PO-114-001.md.

## DEC-HOM-PO-114-001 — Deliberações homologadas
- D01: Ratificar as 12 decisões integradas anteriores.
- D02: Ratificar a Alternativa B da DEC-LR-INT-013.
- D03: Aprovar os 36 achados consolidados.
- D04: Ratificar a distribuição de cinco críticos, 23 altos e oito médios.
- D05: Aceitar o esclarecimento parcial do AUD-114-012.
- D06: Aprovar o inventário documental das 11 branches.
- D07: Preservar os quantitativos históricos dos commits.
- D08: Aceitar expressamente a incompletude do inventário individual.
- D09: Aprovar o encaminhamento ENC-114-001.
- D10: Atribuir ao Tech Lead a responsabilidade pelo inventário integral.
- D11: Aprovar o registro documental das PRs #116 e #119.
- D12: Preservar a manutenção das PRs em draft.
- D13: Manter a recuperação da #117 como dependência.
- D14: Aprovar a matriz preliminar de escopo.
- D15: Preservar a proibição de inclusão automática de funcionalidades.
- D16: Aprovar o plano controlado de recuperação.
- D17: Preservar as migrations e os históricos.
- D18: Aprovar os 20 critérios complementares.
- D19: Aprovar os 48 cenários especificados, sem presumir execução.
- D20: Aprovar os 20 grupos de evidências.
- D21: Aprovar a matriz RACI.
- D22: Aprovar as dez invariantes de integração.
- D23: Aprovar as oito condições de controle.
- D24: Homologar documentalmente os dez arquivos com ressalvas.
- D25: Aceitar a conferência local dos SHA-256.
- D26: Preservar a baseline v2.0.0.
- D27: Preservar todas as homologações anteriores.
- D28: Preservar os quantitativos normativos oficiais.
- D29: Preservar os 412 CEN oficiais.
- D30: Aprovar a incorporação dos 48 cenários ao inventário complementar separado, totalizando 326.
- D31: Preservar os três objetivos de recuperação.
- D32: Preservar a postergação do M09 e do RF-SINC-014.
- D33: Manter v2.4.0 — Adendo nº 27 como candidato.
- D34: Preservar os encaminhamentos da #104 e da #105.
- D35: Preservar as demais ressalvas e pendências anteriores.
- D36: Não presumir validação técnica.
- D37: Não presumir reconciliação histórica integral ou conformidade jurídica.
- D38: Manter a issue #114 aberta.
- D39: Não autorizar alterações técnicas ou merges.
- D40: Condicionar a publicação a autorização específica posterior.


## DEC-HOM-REC-PO-114-001 — Registro ratificado

Alternativa B aprovada expressamente pelo PO: cinco achados e 30 deliberações reconstruídos, sem equivalência literal presumida. Este registro complementa os estados históricos acima; não substitui nem revoga decisões anteriores. Publicação pendente da DEC-PUB-PO-114-003. #114 e #117 permanecem abertas. ENC-114-001 permanece pendente sob responsabilidade do Tech Lead.

### Achados de conferência ratificados (separados dos 36 achados integrados)

| ID | Criticidade | Redação ratificada |
|---|---|---|
| REC-PUB-114-001 | Alta | Necessidade de incorporar integralmente as 40 deliberações da DEC-HOM-PO-114-001 ao registro documental. |
| REC-PUB-114-002 | Alta | Necessidade de individualizar os 20 critérios complementares de aceitação. |
| REC-PUB-114-003 | Alta | Necessidade de atualizar o inventário complementar de 278 para 326 cenários após homologação. |
| REC-PUB-114-004 | Média | Necessidade de atualizar os cabeçalhos, estados de homologação e referências documentais. |
| REC-PUB-114-005 | Média | Necessidade de recalcular os SHA-256 e conferir a integridade do pacote revisado. |

### Deliberações reconstruídas ratificadas

- R-D01: Ratificar a homologação documental da DEC-HOM-PO-114-001.
- R-D02: Preservar as 40 deliberações homologadas.
- R-D03: Preservar as 13 decisões integradas com Alternativa B.
- R-D04: Ratificar o quantitativo de cinco achados de conferência.
- R-D05: Preservar a distribuição de três achados altos e dois médios.
- R-D06: Autorizar o saneamento documental dos dez arquivos.
- R-D07: Incorporar as 40 deliberações homologadas ao registro consolidado.
- R-D08: Individualizar os 20 critérios complementares de aceitação.
- R-D09: Preservar os 48 cenários homologados e não executados.
- R-D10: Preservar os 20 grupos de evidências.
- R-D11: Atualizar os estados de homologação dos documentos.
- R-D12: Atualizar o inventário complementar para 326 cenários.
- R-D13: Manter os cenários complementares separados dos 412 CEN oficiais.
- R-D14: Preservar os 36 achados da auditoria integrada.
- R-D15: Preservar as dez invariantes de integração.
- R-D16: Preservar as oito condições de controle.
- R-D17: Manter ENC-114-001 sob responsabilidade do Tech Lead.
- R-D18: Preservar a ressalva do inventário individual incompleto.
- R-D19: Conferir a consistência dos dez documentos revisados.
- R-D20: Recalcular os dez códigos SHA-256.
- R-D21: Conferir a integridade do pacote documental revisado.
- R-D22: Preservar a baseline v2.0.0 e todas as homologações anteriores.
- R-D23: Preservar os quantitativos normativos oficiais.
- R-D24: Preservar os três objetivos de recuperação.
- R-D25: Preservar a postergação do M09 e do RF-SINC-014.
- R-D26: Manter v2.4.0 — Adendo nº 27 como candidato.
- R-D27: Preservar todas as ressalvas e pendências anteriores.
- R-D28: Não presumir validação técnica, reconciliação histórica integral ou conformidade jurídica.
- R-D29: Manter abertas as issues #114 e #117, sem alterações técnicas.
- R-D30: Submeter os documentos revisados à autorização definitiva antes de qualquer publicação.
