# REG-ENC-SUP-001 — Registro consolidado de encerramento e continuidade

> **Vigência — DEC-DESC-120-001 (01/12/2026):** a issue #120 foi descartada administrativamente. Este registro conserva o conteúdo histórico homologado; as obrigações exclusivas da #120, inclusive ENC-006-001 a 006, não integram mais o planejamento ativo. Preservam-se integralmente a #121, ENC-006-007 a 010, as obrigações transversais aplicáveis ENC-006-011/012, requisitos de segurança, critérios oficiais e todas as demais condicionantes. O descarte não comprova resolução técnica nem autoriza alterações no banco. Referências históricas à manutenção da #120 aberta ficam superadas exclusivamente quanto a ela.


Versão 1.0 — 30/11/2026 — aprovado pelo PO na DEC-ENC-PO-006-001 B. Encaminhamentos exclusivamente documentais, todos pendentes; não constituem autorização técnica, novos requisitos ou cenários. Responsabilidades propostas ratificadas sem alteração dos responsáveis cadastrados.

| ID | Encaminhamento | Responsabilidade | Estado |
|---|---|---|---|
| ENC-006-001 | Analisar impacto normativo da proteção contra senhas comprometidas | PO/LT | Pendente |
| ENC-006-002 | Inventariar individualmente as 32 funções SECURITY DEFINER | LT/DEV | Pendente |
| ENC-006-003 | Validar autorização e grants das 23 funções acessíveis a authenticated | LT/DEV/SQA | Pendente |
| ENC-006-004 | Confirmar exposição do schema private e modelo de acesso às tabelas de push | LT/DEV | Pendente |
| ENC-006-005 | Demonstrar equivalência lógica das policies e preservação das permissões | LT/DEV/SQA | Pendente |
| ENC-006-006 | Avaliar os 12 índices sinalizados sob carga representativa | LT/DEV/SQA | Pendente |
| ENC-006-007 | Comparar as sete definições físicas com a migration versionada | LT/DEV | Pendente |
| ENC-006-008 | Elaborar procedimento seguro de reconciliação do histórico | LT/DEV | Pendente |
| ENC-006-009 | Planejar atualização controlada da branch e tratamento das revisões da PR #118 | LT/DEV | Pendente |
| ENC-006-010 | Avaliar estruturas conversation_requests perante #103, #114 e #117 | PO/LT | Pendente |
| ENC-006-011 | Produzir evidências atualizadas dos Advisors, testes e objetivos de recuperação | LT/DEV/SQA | Pendente |
| ENC-006-012 | Submeter futuras intervenções e encerramentos técnicos à aprovação formal | PO/LT/SQA | Pendente |

## Continuidade
ENC-006-001 a 006: #120; 007 a 010: #121; 011 a 012: transversais. Preservar 24 achados, 12 decisões B, 10 invariantes, 18 critérios, 12 itens de checklist não executados e 12 categorias de evidências, RACI e protocolo originais. Nenhum critério técnico declarado atendido. Preservar estruturas conversation_requests sem presumir aprovação normativa ou autorizar remoção. Não reaplicar migration 20261129220000 em produção. Não converter funções em massa, remover índices automaticamente ou alterar permissões sem demonstração de equivalência e aprovação. Exigir planejamento autorizado, validação isolada, revisão LT/SQA, nova autorização de mudança e validação final. Encerramento documental não encerra as issues.

## Condicionantes preservadas
Baseline v2.0.0 vigente (blob e31d1ccec858a0b1e1d6b404aec5c174f32ea05b), todas as homologações e pendências anteriores. 155 RF, 82 RN, 173 CA, 12 RNF, 12 CA-NF, 19 CON, 412 CEN: 865 elementos, 805 MVP, 60 postergados, 60 PBIs, 143 RF/RNF Must Have. 326 cenários complementares separados (#106:42; #101:52; #100:80; #105:64; #104:40; #114:48); zero novos cenários. RPO específico zero segundos para efeitos críticos de segurança confirmados; RPO geral 24h; RTO 30min. M09 e RF-SINC-014 postergados; v2.4.0 — Adendo nº 27 candidato. Issues #120, #121, #96, #54, #56, #64, #114 e #117 abertas. Preservar LR-AUT-101 e vinculadas, LR-AUT-138/146, LR-AUT-154, INC-DOC-003/004/005/006, AUD-164-002, PBI-058, ENC-004-001, ENC-005-001 a 004, ENC-114-001 e demais pendências. Não alterar os oito documentos originais, títulos, descrições, checkboxes, históricos, responsáveis, labels, Projects, código, migrations, branches técnicas, PRs ou ambientes. Não publicar novos comentários, autorizar merge ou intervenção no Supabase. Não presumir validação técnica, reconciliação histórica integral ou conformidade jurídica.

## Ressalvas
SHA-256 locais homologados em etapa anterior; sem novo cálculo independente dos SHA-256 remotos. Comparação de blobs e leitura remota realizadas na publicação anterior; cabeçalhos históricos preservados. Evidências SQL de 29/11/2026 históricas, sem acesso direto ao Supabase, novos Advisors ou testes. Divergência de branches e PR #118 não reavaliadas. Blob da baseline confirmado, sem recontagem normativa independente. Encaminhamentos organizados a partir das decisões homologadas e aprovados pelo PO. Sem auditoria integral de Projects, validação jurídica ou reconciliação histórica integral. Permanecem as dez ressalvas RES-SUP-001 a 010 dos documentos originais.
