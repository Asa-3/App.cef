# REG-ENC-SQA-001

> **DEC-DESC-120-001 (01/12/2026):** a issue #120 não é mais dependência ativa. Em ENC-007-006 e nas referências compartilhadas, permanece a #121 e toda validação de segurança exigida pela baseline; não se presume resolução técnica. As listas históricas de issues abertas ficam superadas somente quanto à #120.


Versão 1.0 — 30/11/2026. Registro consolidado aprovado pela DEC-ENC-PO-007-001, Alternativa B. Todos os encaminhamentos abaixo permanecem pendentes de execução, sem alteração de responsáveis no GitHub ou autorização técnica.

| ID | Encaminhamento | Ação | Responsabilidade proposta | Vínculos | Estado |
|---|---|---|---|---|---|
| ENC-007-001 | Refinamento dos 412 CEN | Executar a revisão documental individual em sete lotes, mediante autorização específica. | SQA / PO | #74 | Pendente |
| ENC-007-002 | Rastreabilidade individual | Completar vínculos RF, RN, CA, CON, DEC, CEN e PBI, preservando as lacunas. | PO / SQA | #74 / #105 | Pendente |
| ENC-007-003 | Conciliação dos 326 complementares | Avaliar equivalências, sobreposições, aplicabilidade e lacunas sem fundir inventários. | SQA / PO | #74 | Pendente |
| ENC-007-004 | Reconciliação histórica | Preservar e investigar os 92 cenários da AUD-164-002 e as limitações de equivalência literal. | PO / SQA | #105 | Pendente |
| ENC-007-005 | Fonte oficial e versão reproduzível | Identificar versão tecnicamente apta à validação após recuperação e reconciliação. | LT / DEV | #114 / #117 | Pendente |
| ENC-007-006 | Segurança e migrations | Incorporar os encaminhamentos técnicos pendentes da PO-006 ao planejamento de validação. | LT / DEV / SQA | #120 / #121 | Pendente |
| ENC-007-007 | Preparação do ambiente | Definir versão, configuração, massa de dados e condições autorizadas de execução. | LT / SQA | #74 | Pendente |
| ENC-007-008 | Smoke test | Relacionar os dez itens aos casos existentes e executar somente após autorização. | SQA | #74 | Pendente |
| ENC-007-009 | Regressão | Relacionar os 15 itens aos casos aplicáveis e validar o escopo vigente. | SQA | #74 | Pendente |
| ENC-007-010 | Requisitos não funcionais | Validar segurança, desempenho, disponibilidade, recuperação e compatibilidade Android/iOS. | LT / SQA | #74 / #101 / #99 | Pendente |
| ENC-007-011 | Evidências, defeitos e retestes | Produzir registros reproduzíveis, classificar automação e acompanhar correções autorizadas. | SQA / DEV | #74 | Pendente |
| ENC-007-012 | Homologação técnica e operacional | Avaliar os critérios originais da issue, HOM-MVP-002 e HOM-MVP-003 mediante nova deliberação. | PO / LT / SQA | #74 | Pendente |

## Controle de encerramento
Preservar 24 achados, 12 decisões individuais B, 130 deliberações acumuladas, 10 invariantes, 20 critérios complementares, 25 itens de checklist, 16 grupos de evidências, 10 indicadores, RACI e sete lotes. O inventário de 412 IDs não equivale a refinamento individual. Os 326 complementares não foram individualmente conciliados. Nenhum teste executado. Preservar os 19 vínculos CON–PBI classificados L, as lacunas anteriores e os 92 cenários históricos. Dependências #114/#117 e #120/#121 continuam abertas. HOM-MVP-002 e HOM-MVP-003 pendentes. A issue #74 permanece aberta com sete tarefas e seis critérios originais desmarcados. Encerramento exclusivamente documental após verificação dos três documentos finais. Ressalvas RES-PUB-007-001 a 010 e anteriores preservadas por referência ao REL-PUB-PO-007-001 e aos oito originais.

## Condicionantes
Preservar baseline v2.0.0 (blob e31d1ccec858a0b1e1d6b404aec5c174f32ea05b), homologações, 155 RF, 82 RN, 173 CA, 12 RNF, 12 CA-NF, 19 CON, 412 CEN (865 elementos), 805 MVP, 60 postergados, 60 PBIs, 143 RF/RNF Must Have e 326 complementares separados (42/52/80/64/40/48). RPO específico zero segundos para efeitos críticos de segurança confirmados e registrados, RPO geral 24h, RTO 30min. M09 e RF-SINC-014 postergados; v2.4.0 — Adendo nº 27 candidato. Manter abertas #74, #120, #121, #96, #54, #56, #64, #114 e #117. Preservar todas as ressalvas, pendências e homologações anteriores. Não criar, excluir ou renumerar cenários, nem presumir refinamento individual, conciliação, execução, validação técnica, reconciliação histórica integral ou conformidade jurídica. Não alterar os oito documentos originais, títulos, descrições, checkboxes, históricos, responsáveis, labels, Projects, código, migrations, branches técnicas, PRs ou ambientes. Não publicar novos comentários, autorizar merge, testes ou intervenção no Supabase.
