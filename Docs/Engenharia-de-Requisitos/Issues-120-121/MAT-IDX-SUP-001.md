# MAT-IDX-SUP-001

Versão 1.0 — 30/11/2026 — materialização local; aguardando DEC-HOM-PO-006-001.

## Sete índices identificados no diff
- IDX-006-001 — conversation_members(added_by)
- IDX-006-002 — conversation_requests(conversation_id)
- IDX-006-003 — conversation_requests(responded_by)
- IDX-006-004 — conversations(created_by)
- IDX-006-005 — messages(sender_id)
- IDX-006-006 — notifications(conversation_id)
- IDX-006-007 — notifications(message_id)

Todos: correspondência física pendente. CREATE INDEX IF NOT EXISTS não comprova equivalência de definição. Os 12 índices sem uso relatados não foram individualmente identificados; preservar até avaliação representativa. Dois índices de conversation_requests vinculados a #103/#114/#117; presença não homologa solicitação prévia, nem autoriza remoção. AUD-006-012/016/018; DEC-LR-SUP-005/006/008; CA-P-SUP-009/010/015.

## Condicionantes comuns
Baseline v2.0.0 vigente, blob e31d1ccec858a0b1e1d6b404aec5c174f32ea05b; todas as homologações preservadas. 155 RF, 82 RN, 173 CA, 12 RNF, 12 CA-NF, 19 CON, 412 CEN (865 elementos); 805 MVP, 60 postergados, 60 PBIs, 143 RF/RNF Must Have; 326 cenários complementares separados. Nenhum novo cenário. RPO específico 0 s para efeitos críticos confirmados e registrados; RPO geral 24 h; RTO 30 min. M09 e RF-SINC-014 postergados; v2.4.0 — Adendo nº 27 candidato. Todas as ressalvas e pendências anteriores preservadas, incluindo LR-AUT-101 e vinculadas, PBI-058, ENC-004-001, ENC-114-001, ENC-005-001 a 004. Manter abertas #120, #121, #96, #54, #56, #64, #114 e #117. Não publicar nem alterar issues, responsáveis, labels, Projects, código, branches, PRs ou ambientes. Não presumir validação técnica, reconciliação histórica integral ou conformidade jurídica.
