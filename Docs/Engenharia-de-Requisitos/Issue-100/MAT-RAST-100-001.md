# MAT-RAST-100-001

## Controle e condicionantes
Minuta para homologação documental — 30/11/2026. DEC-INT-PO-100-001 (D01–D60) e DEC-COMP-PO-100-001 (D01–D40) aprovadas pelo PO. Baseline v2.0.0, SHA e31d1ccec858a0b1e1d6b404aec5c174f32ea05b, permanece vigente. 155 RF, 82 RN, 173 CA, 12 RNF, 12 CA-NF, 19 CON, 412 CEN, 865 elementos (805 MVP, 60 postergados), 60 PBIs. Preservar 42 CT da #106 e 52 CT da #101, RPO específico zero no escopo vigente, RPO geral 24h, RTO 30min, M09 e RF-SINC-014 postergados, todas as homologações e pendências. Novos prazos e refinamentos são candidatos, não autorizam alteração operacional. Sem validação técnica ou jurídica presumida.

## Matriz preliminar
E = explícito; P = proposto; V = verificado; L = lacuna. Nenhuma execução V.
| Fonte | CT-P-PRIV-100 | Vínculo |
|---|---|---|
| RF-USR-009/010/017 | 001–010 | P |
| RF-USR-011–019 | 011–020 | P |
| RF-USR-005 | 053,072 | P |
| RN-USR-004 / T-05 / #100 | 056,065 | E/P |
| RF-AUD-001–009 | 021–030,063,073 | P |
| RNF-BKP-008–011 / RNF-REC-006/007/012 | 031–040 | P |
| RF-AUT-021/022 | 041–042 | P |
| #106 / RF-ARQ-025 | 043–046,075–078 | E/P |
| RF-SINC-015 / RN-SINC-004 | 047–048 | P |
| #101 | 049,079 | E/P |
| LGPD / ANPD | 051–059,061–074 | P |
| #114/#117 | 080 | P |
| 412 CEN históricos | reconciliação individual | L |
| Evidências técnicas | execução | L |

## Refinamentos
- PROP-PRIV-001: Inventariar dados e finalidades
- PROP-PRIV-002: Separar exclusão e histórico
- PROP-PRIV-003: Eliminar dados operacionais desnecessários
- PROP-PRIV-004: Revisar autoria nominal
- PROP-PRIV-005: Direitos titulares
- PROP-PRIV-006: Exceções correção/retenção
- PROP-PRIV-007: Expiração auditoria
- PROP-PRIV-008: Reconciliação restauração
- PROP-PRIV-009: Metadados técnicos
- PROP-PRIV-010: Privacidade evidências
- PROP-PRIV-011: Governança
- PROP-PRIV-012: Exceções e evidência eliminação
## Invariantes
- INV-PRIV-001: Exclusão irreversível
- INV-PRIV-002: Conta excluída não autentica
- INV-PRIV-003: Sessões invalidadas não restauradas
- INV-PRIV-004: Autoria separada da credencial
- INV-PRIV-005: Readmissão não recupera identidade
- INV-PRIV-006: Finalidade documentada
- INV-PRIV-007: Sem prorrogação arbitrária
- INV-PRIV-008: Auditoria sem conteúdo/segredos
- INV-PRIV-009: Auditoria anual
- INV-PRIV-010: Backup 30 dias
- INV-PRIV-011: Restauração não reativa autorizações
- INV-PRIV-012: Metadados críticos não eliminados inseguramente
- INV-PRIV-013: Sem dados reais desnecessários
- INV-PRIV-014: Direitos por procedimento autorizado
- INV-PRIV-015: M09 postergado
- INV-PRIV-016: Homologação não comprova conformidade
## Fontes e limites
- [Issue #100](https://github.com/Asa-3/App.cef/issues/100): aberta, seis atividades e cinco CA não assinalados.
- [Baseline](https://github.com/Asa-3/App.cef/blob/main/Docs/Engenharia-de-Requisitos/Baseline_v2.0.0.md): SHA conferido.
- #97 encerrada com expiração anual fora do escopo; #99 encerrada sem comprovação de backups/RTO/RPO; #105 aberta, reconciliação histórica pendente; #101 e #106 encerradas documentalmente. #32 e #58 abertas, bucket legado e limpeza física; #96 aberta, M09 postergado; #98/#102 encerradas sem comprovação integral; #107 evidências RLS relatadas, não de retenção; #114/#117 abertas.
- [LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm), arts. 5–7, 11, 15–19, 37, 41, 46–50. Resoluções CD/ANPD 2/2022, 15/2024, 18/2024, 19/2024: referências da revisão anterior; verificar vigência e aplicabilidade antes de uso real.
- Sem acesso direto a ambientes, contratos ou inventário real; sem parecer jurídico.

