# MAT-RAST-UML-001 — Matriz geral conceitual
v1.0.0 — 30/11/2026. Consolidação por módulo, não por requisito individual.

| Módulo | UML-001 | UML-002 | UML-005 |
|---|---|---|---|
| M01 | Autenticação | Login/encerramento | CMP-02 |
| M02 | Perfis | Perfil | CMP-03 |
| M03 | Contatos | Contatos | CMP-03 |
| M04 | Comunicação | Conversas individuais | CMP-04 |
| M05 | Grupos | Grupos | CMP-04 |
| M06 | Mensagens/fila | Mensagens | CMP-04/07 |
| M07 | Anexos | PDF/JPEG | CMP-05 |
| M08 | Notificações | Notificações | CMP-06 |
| M09 | Avisos | Não explícito | CMP-06 |
| M10 | Histórico/fila | Não explícito | CMP-07 |
| M11 | Auditoria | Não explícito | CMP-08 |
| M12 | Não específico | Não explícito | CMP-08/09 |

UML-003: envio/recebimento de mensagens e arquivos, associação temática M04/M06/M07; demais vínculos não comprovados individualmente. UML-004: sessão, permissões, conversas, fila, anexos, notificações e persistência (associação conceitual M01/M04/M05/M06/M07/M08/M10). UML-006: M04, M05 conceitual não explícito, M06, M10, M12; referências de desempenho conforme matriz específica.

Fontes: [001/005](MAT-RAST-UML-001-005.md), [002](UML-002/MAT-RAST-UML-002-v3.0.md), [003](UML-003/AUD-UML-003-002.md), [004](UML-004/AUD-UML-004-002.md), [006](UML-006/MAT-RAST-UML-006.md). CMP são identificadores documentais. Associações temáticas novas são síntese documental, não decisões normativas.


## Condicionantes
Baseline v2.0.0 prevalece; 60 PBIs e 412 CEN preservados. M09 fora do MVP. Homologação exclusivamente documental acadêmica, sem comprovação de implementação, testes, arquitetura técnica ou cobertura normativa individual. Ressalvas aceitas não são correções. Pendências técnicas e documentais históricas permanecem; nenhuma issue encerrada. Alterações normativas futuras dependem do PO.
