# PROT-SUP-001

> **Vigência — DEC-DESC-120-001 (01/12/2026):** a issue #120 foi descartada administrativamente. Este registro conserva o conteúdo histórico homologado; as obrigações exclusivas da #120, inclusive ENC-006-001 a 006, não integram mais o planejamento ativo. Preservam-se integralmente a #121, ENC-006-007 a 010, as obrigações transversais aplicáveis ENC-006-011/012, requisitos de segurança, critérios oficiais e todas as demais condicionantes. O descarte não comprova resolução técnica nem autoriza alterações no banco. Referências históricas à manutenção da #120 aberta ficam superadas exclusivamente quanto a ela.


Versão 1.0 — 30/11/2026 — materialização local; aguardando DEC-HOM-PO-006-001.

## Invariantes
- INV-SUP-001 — Alterações técnicas não ampliam permissões homologadas.
- INV-SUP-002 — Otimização de consultas não modifica regras de negócio.
- INV-SUP-003 — Proteção de senhas não altera silenciosamente contrato de autenticação.
- INV-SUP-004 — Histórico de migrations corresponde ao estado efetivamente comprovado.
- INV-SUP-005 — Presença de código ou estruturas não representa aprovação normativa.
- INV-SUP-006 — Nenhum índice, função ou policy removido automaticamente.
- INV-SUP-007 — Efeitos críticos preservam RPO específico homologado.
- INV-SUP-008 — M09 e RF-SINC-014 permanecem postergados.
- INV-SUP-009 — Alterações em produção dependem de autorização e validação prévias.
- INV-SUP-010 — Homologação documental não substitui técnica.

## Fluxo condicionado
1. Auditoria documental.
2. Aprovação integrada PO.
3. Inventário e análise de impacto.
4. Planejamento técnico autorizado.
5. Validação em ambiente isolado.
6. Revisão LT e SQA.
7. Nova autorização de mudança.
8. Validação final e encerramento.

Somente materialização local autorizada agora. Nenhuma etapa técnica executada.
## Ressalvas
- RES-SUP-001 — Sem acesso direto ao Supabase.
- RES-SUP-002 — Resultados SQL de 29/11 recuperados de registros históricos GitHub.
- RES-SUP-003 — Sem testes RLS, autenticação ou carga.
- RES-SUP-004 — Equivalência física dos sete índices não verificada diretamente.
- RES-SUP-005 — 143 commits não classificados individualmente.
- RES-SUP-006 — Causa da falha Vercel não comprovada.
- RES-SUP-007 — Sem auditoria integral dos Projects.
- RES-SUP-008 — Sem nova contagem normativa integral.
- RES-SUP-009 — Checklist não comparado individualmente aos 326 cenários.
- RES-SUP-010 — Criticidade, identificadores, critérios, RACI e documentos propostos na auditoria e aprovados na DEC-INT; homologação documental pendente.


## Condicionantes comuns
Baseline v2.0.0 vigente, blob e31d1ccec858a0b1e1d6b404aec5c174f32ea05b; todas as homologações preservadas. 155 RF, 82 RN, 173 CA, 12 RNF, 12 CA-NF, 19 CON, 412 CEN (865 elementos); 805 MVP, 60 postergados, 60 PBIs, 143 RF/RNF Must Have; 326 cenários complementares separados. Nenhum novo cenário. RPO específico 0 s para efeitos críticos confirmados e registrados; RPO geral 24 h; RTO 30 min. M09 e RF-SINC-014 postergados; v2.4.0 — Adendo nº 27 candidato. Todas as ressalvas e pendências anteriores preservadas, incluindo LR-AUT-101 e vinculadas, PBI-058, ENC-004-001, ENC-114-001, ENC-005-001 a 004. Manter abertas #120, #121, #96, #54, #56, #64, #114 e #117. Não publicar nem alterar issues, responsáveis, labels, Projects, código, branches, PRs ou ambientes. Não presumir validação técnica, reconciliação histórica integral ou conformidade jurídica.
