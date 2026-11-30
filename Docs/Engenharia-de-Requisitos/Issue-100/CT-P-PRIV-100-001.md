# CT-P-PRIV-100-001

## Controle e condicionantes
Minuta para homologação documental — 30/11/2026. DEC-INT-PO-100-001 (D01–D60) e DEC-COMP-PO-100-001 (D01–D40) aprovadas pelo PO. Baseline v2.0.0, SHA e31d1ccec858a0b1e1d6b404aec5c174f32ea05b, permanece vigente. 155 RF, 82 RN, 173 CA, 12 RNF, 12 CA-NF, 19 CON, 412 CEN, 865 elementos (805 MVP, 60 postergados), 60 PBIs. Preservar 42 CT da #106 e 52 CT da #101, RPO específico zero no escopo vigente, RPO geral 24h, RTO 30min, M09 e RF-SINC-014 postergados, todas as homologações e pendências. Novos prazos e refinamentos são candidatos, não autorizam alteração operacional. Sem validação técnica ou jurídica presumida.

## Catálogo candidato (não executado)
Precondições comuns: ambiente isolado, dados sintéticos, versão identificada, autorização aplicável. Para novos prazos exigir aprovação específica antes de executar como aceitação normativa. Registrar entrada, ação, resultado observado, evidência, versão e classificação aprovado/reprovado/inconclusivo.

| ID | Ação/cenário | Resultado esperado |
|---|---|---|
| CT-P-PRIV-100-001 | Exclusão autorizada | conta inelegível |
| CT-P-PRIV-100-002 | Exclusão por funcionário | negar |
| CT-P-PRIV-100-003 | Login após exclusão | negar |
| CT-P-PRIV-100-004 | Sessão anterior | revogar |
| CT-P-PRIV-100-005 | Link anterior | invalidar conforme regra |
| CT-P-PRIV-100-006 | Readmissão | nova conta/login |
| CT-P-PRIV-100-007 | Perfil desnecessário | eliminar no prazo aprovado |
| CT-P-PRIV-100-008 | E-mail antigo | eliminar ou justificar |
| CT-P-PRIV-100-009 | Credencial antiga | não reutilizar |
| CT-P-PRIV-100-010 | Falha limpeza | pendência sem reativar |
| CT-P-PRIV-100-011 | Mensagem de excluído | preservar histórico autorizado |
| CT-P-PRIV-100-012 | Anexo de excluído | retenção associada |
| CT-P-PRIV-100-013 | Nome histórico | preservar regra |
| CT-P-PRIV-100-014 | Readmissão mesmo nome | sem transferir autoria |
| CT-P-PRIV-100-015 | Aviso autor excluído | somente leitura |
| CT-P-PRIV-100-016 | Admin não autor | negar edição |
| CT-P-PRIV-100-017 | Fim retenção | política aprovada |
| CT-P-PRIV-100-018 | Anonimização candidata | não executar sem decisão |
| CT-P-PRIV-100-019 | Contato excluído | política aprovada |
| CT-P-PRIV-100-020 | Participação grupo | sem restaurar permissão |
| CT-P-PRIV-100-021 | Exclusão conta | auditoria mínima |
| CT-P-PRIV-100-022 | Exclusão mensagem | sem conteúdo |
| CT-P-PRIV-100-023 | Funcionário auditoria | negar |
| CT-P-PRIV-100-024 | Admin auditoria | permitir |
| CT-P-PRIV-100-025 | Registro dentro de ano | preservar |
| CT-P-PRIV-100-026 | Registro vencido | eliminar conforme política |
| CT-P-PRIV-100-027 | Conta responsável excluída | preservar auditoria |
| CT-P-PRIV-100-028 | Alteração indevida log | negar |
| CT-P-PRIV-100-029 | Exceção legal | fundamento e autorização |
| CT-P-PRIV-100-030 | Falha expiração | registrar incidente |
| CT-P-PRIV-100-031 | Backup diário | evidência válida |
| CT-P-PRIV-100-032 | Backup vencido | expirar |
| CT-P-PRIV-100-033 | Armazenamento | separação |
| CT-P-PRIV-100-034 | Restauração mensal | fora produção |
| CT-P-PRIV-100-035 | Backup anterior exclusão | sem reativar |
| CT-P-PRIV-100-036 | Credencial restaurada | negar login |
| CT-P-PRIV-100-037 | Estado não confiável | bloquear dependentes |
| CT-P-PRIV-100-038 | Efeito crítico | RPO específico |
| CT-P-PRIV-100-039 | Recuperação geral | RPO/RTO |
| CT-P-PRIV-100-040 | Registro vencido restaurado | reaplicar retenção |
| CT-P-PRIV-100-041 | Dedup | política vigente |
| CT-P-PRIV-100-042 | Exceção CE-DUP | preservar |
| CT-P-PRIV-100-043 | Marcador #106 | reter necessário |
| CT-P-PRIV-100-044 | Tarefa pendente | não eliminar |
| CT-P-PRIV-100-045 | Resultado tardio | sem ressurreição |
| CT-P-PRIV-100-046 | Falha física | bloqueio e retentativas #106 |
| CT-P-PRIV-100-047 | Logout | limpeza vigente |
| CT-P-PRIV-100-048 | Offline excluído | revogação na reconexão |
| CT-P-PRIV-100-049 | Evidência #101 | dados sintéticos |
| CT-P-PRIV-100-050 | Segredo em log | impedir persistência |
| CT-P-PRIV-100-051 | Acesso titular | procedimento legal |
| CT-P-PRIV-100-052 | Solicitante não autorizado | não divulgar |
| CT-P-PRIV-100-053 | Correção nome | procedimento excepcional |
| CT-P-PRIV-100-054 | Eliminação solicitada | avaliar fundamento |
| CT-P-PRIV-100-055 | Dados sensíveis | análise específica |
| CT-P-PRIV-100-056 | Sem responsável | impedimento jurídico |
| CT-P-PRIV-100-057 | Nova finalidade | avaliar antes |
| CT-P-PRIV-100-058 | Exceção retenção | motivo prazo revisão |
| CT-P-PRIV-100-059 | Fornecedor | avaliar obrigações |
| CT-P-PRIV-100-060 | Encerramento documental | sem presumir conformidade |
| CT-P-PRIV-100-061 | Incidente pessoal | registro específico |
| CT-P-PRIV-100-062 | Incidente dentro cinco anos | conservar quando exigível |
| CT-P-PRIV-100-063 | Auditoria um ano | não ampliar |
| CT-P-PRIV-100-064 | Incidente comunicável | procedimento regulamentar |
| CT-P-PRIV-100-065 | Controlador ausente | impedimento |
| CT-P-PRIV-100-066 | Dispensa encarregado | fundamentar |
| CT-P-PRIV-100-067 | Fornecedor recebe dados | finalidade responsabilidade |
| CT-P-PRIV-100-068 | Transferência | avaliar mecanismo |
| CT-P-PRIV-100-069 | Acesso simplificado | prazo aplicável |
| CT-P-PRIV-100-070 | Declaração completa | prazo legal |
| CT-P-PRIV-100-071 | Dados terceiros | restringir divulgação |
| CT-P-PRIV-100-072 | Correção legítima | encaminhar |
| CT-P-PRIV-100-073 | Correção auditoria | integridade e complemento |
| CT-P-PRIV-100-074 | Dados compartilhados | comunicar quando exigível |
| CT-P-PRIV-100-075 | Bucket legado | incluir avaliação |
| CT-P-PRIV-100-076 | 31 dias tarefa pendente | não eliminar |
| CT-P-PRIV-100-077 | 31 dias backup incompatível | não eliminar |
| CT-P-PRIV-100-078 | Oito CE-PRIV satisfeitas | eliminar conforme aprovação |
| CT-P-PRIV-100-079 | Pseudonimizado | não presumir anônimo |
| CT-P-PRIV-100-080 | Código não reconciliado | inconclusivo |
## Evidências
- EV-PRIV-001: Inventário
- EV-PRIV-002: Finalidades e necessidade
- EV-PRIV-003: Bases legais
- EV-PRIV-004: Exclusão e revogação
- EV-PRIV-005: Autoria
- EV-PRIV-006: Limpeza operacional
- EV-PRIV-007: Acesso registros
- EV-PRIV-008: Auditoria expiração
- EV-PRIV-009: Backup expiração
- EV-PRIV-010: Recuperação
- EV-PRIV-011: Dedup
- EV-PRIV-012: Marcadores #106
- EV-PRIV-013: Evidências #101
- EV-PRIV-014: Direitos
- EV-PRIV-015: Governança fornecedores
- EV-PRIV-016: Parecer competente e SQA
- EV-PRIV-017: Incidentes
- EV-PRIV-018: Agentes e transferências
- EV-PRIV-019: Oito CE-PRIV
- EV-PRIV-020: Storage legado e fornecedores
