# DEC-INT-PO-009-001 — Decisão integrada do Product Owner

Status: aprovada pelo PO em 30/11/2026 (horário local). Escopo: governança documental e planejamento, sem homologação técnica.

## Deliberações
- D01 — B: aprovar documentalmente a PR #123 (modelo de dados observado), preservando revisão DEV/SQA, lacunas de organização/departamento e validações técnicas. Não autoriza alteração estrutural nem encerramento da #89.
- D02 — B: colaborador corresponde a Funcionário; admin_ti corresponde a Administrador. Manter identificadores técnicos e permissões homologadas; equivalência semântica não comprova policies, grants ou implementação.
- D03 — B: login por nome de usuário e senha; e-mail reservado aos processos homologados de autenticação inicial e recuperação. Preservar M01 e exigir compatibilidade técnica sem alteração normativa.
- D04 — parcialmente definida: sprint de 7 dias; data limite, número de integrantes e horas semanais por integrante a definir. Capacidade e datas de milestones não aprovadas.
- D05 — B: ratificar planejamento com correção da classificação da fonte oficial. import/vercel-source deve ser preservada como candidata à recuperação, não homologada como fonte definitiva; integridade reprovada na auditoria estática (49 arquivos, ponto de entrada ausente, lockfile inválido, roteador interrompido). #114/#117 permanecem abertas; recuperação integral, comparação Vercel, build, typecheck, testes e revisão técnica são condicionantes.

## Marcos de planejamento
Sequência proposta, sem datas ou capacidade comprometidas: MS-01 recuperação e integração (P0); MS-02 governança e contribuição (P1); MS-03 dados, autenticação e segurança (P1); MS-04 CI/CD e proteção (P1); MS-05 Vercel (P1); MS-06 testes e estabilização MVP (P1); MS-07 homologação técnica e operacional. Atividades independentes podem ocorrer em paralelo. Tech Lead deve corrigir a afirmação de oficialidade dos 49 arquivos na PR #125 e atualizar dependências; PO/equipe devem definir capacidade e datas antes de atualizar Project/milestones.

## Preservação
Preservar baseline v2.0.0, 865 elementos oficiais, 805 MVP, 60 postergados, 60 PBIs, 412 CEN oficiais, 326 cenários complementares separados, 143 RF/RNF Must Have, M09 e RF-SINC-014 postergados, RPO específico zero segundos para efeitos críticos confirmados e registrados, RPO geral 24 h, RTO 30 min, delta v2.4.0 candidato, homologações, ressalvas e pendências anteriores. Não presumir reconciliação histórica integral, conformidade jurídica, homologação técnica ou operacional. Não autorizar merge, deploy, alterações Supabase ou encerramento de issues. PRs #122/#124/#125 já aprovadas documentalmente; a correção do roadmap permanece necessária.

## Referências
- https://github.com/Asa-3/App.cef/pull/122
- https://github.com/Asa-3/App.cef/pull/123
- https://github.com/Asa-3/App.cef/pull/124
- https://github.com/Asa-3/App.cef/pull/125
- https://github.com/Asa-3/App.cef/issues/114
- https://github.com/Asa-3/App.cef/issues/117
- [Baseline](../../../Engenharia-de-Requisitos/Baseline_v2.0.0.md)
