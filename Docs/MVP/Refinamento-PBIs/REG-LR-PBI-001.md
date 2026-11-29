# REG-LR-PBI-001 — Registro consolidado das lacunas

Projeto App.cef — UNIFACS | 29/11/2026 | v1.0.0
Estado: revisado pela REV-PBI-001; candidato v1.0.0, revisão documental 01; aguarda autorização de publicação.

Referências: [Baseline v2.0.0](https://github.com/Asa-3/App.cef/blob/main/Docs/Engenharia-de-Requisitos/Baseline_v2.0.0.md); [MVP-05](https://github.com/Asa-3/App.cef/blob/main/Docs/MVP/05-Product-Backlog.md); [MVP-08](https://github.com/Asa-3/App.cef/blob/main/Docs/MVP/08-Matriz-de-Rastreabilidade.md); [aprovação final](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262937953).

Aceite documental acadêmico com ressalvas; não comprova implementação, testes ou resolução de lacunas. Preservam-se 865 elementos, 805 MVP, 60 postergados, 412 CEN, 19 CON, 143 RF/RNF obrigatórios, M09 postergado, RPO específico zero para efeitos críticos de segurança confirmados e registrados, RPO geral 24 h e RTO 30 min. Os 686 critérios complementares são quantitativo adotado pelo PO, não recontagem literal nem novos requisitos. Issue #115 permanece aberta.

## Inventário por lote
| Lote | PBIs | Critérios adotados | Lacunas | Aprovação |
|---|---|---:|---|---|
| 01 | 001–009 | 57 | 001–006 | [Registro](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262383736) |
| 02 | 010–017 | 81 | 007–012 | [Registro](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262410742) |
| 03 | 018–022 | 45 | 013–018 | [Registro](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262478735) |
| 04 | 023–024 | 18 | 019–022 | [Registro](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262514481) |
| 05 | 025–027 | 31 | 023–028 | [Registro](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262552271) |
| 06 | 028–032 | 56 | 029–037 | [Registro](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262586717) |
| 07 | 033–038 | 70 | 038–049 | [Registro](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262624420) |
| 08 | 039–045 | 90 | 050–063 | [Registro](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262700594) |
| 09 | 046–047 | 26 | 064–071 | [Registro](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262732297) |
| 10 | 048–051 | 58 | 072–083 | [Registro](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262764235) |
| 11 | 052–054 | 45 | 084–093 | [Registro](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262792897) |
| 12 | 055–060 | 109 | 094–107 | [Registro](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262837123) |

Intervalo 001–006 inferido pela sequência; textos individuais não recuperados. Nenhuma resolução individual presumida.

## Lacunas gerais
- LR-MVP-001: RF–RN individual — PT
- LR-MVP-002: RF/RNF–PBI — PT
- LR-MVP-003: Reconciliação issues — PT
- LR-MVP-004: UML — AB
- LR-MVP-005: Catálogo de testes — PT
- LR-MVP-006: 412 cenários — PT
- LR-MVP-007: Latência — AB
- LR-MVP-008: IDs históricos — AB
- LR-MVP-009: Código/PR/commit — AB
- LR-MVP-010: Evidências — AB
- LR-MVP-011: Fora do escopo — PT
- LR-MVP-012: Aceite final — AB

## Classificações
AB aberta; PT parcial; VI vinculada; SB subordinada; RD resolvida documentalmente; RT resolvida tecnicamente.

## Grupos de tratamento (P)
- GR-LR-PBI-001: Governança normativa
- GR-LR-PBI-002: Escopo e issues
- GR-LR-PBI-003: Arquitetura e integração
- GR-LR-PBI-004: Autenticação e autorização
- GR-LR-PBI-005: Anexos e segurança
- GR-LR-PBI-006: Mensagens, grupos e sincronização
- GR-LR-PBI-007: Desempenho e recuperação
- GR-LR-PBI-008: Auditoria e privacidade
- GR-LR-PBI-009: UML, testes e evidências
- GR-LR-PBI-010: Homologação final

## Bloqueios
- BT-PBI-001: #114 integração.
- BT-PBI-002: #99 recuperação não comprovada.
- BT-PBI-003: #98 anexos.
- BT-PBI-004: #102/#107 sessões e RLS.
- BT-PBI-005: #101 latência.
- BT-PBI-006: #100 retenção.

## Pendências preservadas
LR-AUT-101 aberta, vinculadas 115/131/139/147/155; LR-AUT-138 aberta, 146 subordinada, 154 pendente. INC-DOC-003 aberta, 004/005 pendentes. AUD-164-002 aceite com ressalva. R-01 #105 e R-02 #106 abertas; DEC-PBI-045-001 apenas diretriz.
