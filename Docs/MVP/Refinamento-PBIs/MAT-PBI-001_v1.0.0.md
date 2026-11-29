# MAT-PBI-001 — Matriz consolidada dos 60 PBIs

Projeto App.cef — UNIFACS | 29/11/2026 | v1.0.0
Estado: revisado pela REV-PBI-001; candidato v1.0.0, revisão documental 01; aguarda autorização de publicação.

Referências: [Baseline v2.0.0](https://github.com/Asa-3/App.cef/blob/main/Docs/Engenharia-de-Requisitos/Baseline_v2.0.0.md); [MVP-05](https://github.com/Asa-3/App.cef/blob/main/Docs/MVP/05-Product-Backlog.md); [MVP-08](https://github.com/Asa-3/App.cef/blob/main/Docs/MVP/08-Matriz-de-Rastreabilidade.md); [aprovação final](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262937953).

Aceite documental acadêmico com ressalvas; não comprova implementação, testes ou resolução de lacunas. Preservam-se 865 elementos, 805 MVP, 60 postergados, 412 CEN, 19 CON, 143 RF/RNF obrigatórios, M09 postergado, RPO específico zero para efeitos críticos de segurança confirmados e registrados, RPO geral 24 h e RTO 30 min. Os 686 critérios complementares são quantitativo adotado pelo PO, não recontagem literal nem novos requisitos. Issue #115 permanece aberta.

## Inventário individual
Títulos, prioridades, perfis e issues transcritos do MVP-05. Objetivos e vínculos PBI são candidatos (P), salvo vínculos atualizados expressamente aprovados na Etapa 03. RF–CA históricos explícitos (E) não tornam o vínculo PBI verificado (V). E identifica vínculo documental explícito; P, proposta; V, verificação por evidência; L, lacuna. Os vínculos PBI históricos permanecem P, exceto os cinco vínculos explicitamente aprovados na Etapa 03. Campos não recuperados: L.

### PBI-001 — Definir arquitetura e estratégia de distribuição
- EP-001; M12; prioridade P0; perfil Tech Lead.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#86](https://github.com/Asa-3/App.cef/issues/86), [#92](https://github.com/Asa-3/App.cef/issues/92), [#95](https://github.com/Asa-3/App.cef/issues/95).
- Vínculos normativos disponíveis: RNF-DISP-005 → CA-NF-005.
- Aprovação: [Lote 01](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262383736), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-002 — Configurar repositório e padrões de desenvolvimento
- EP-001; M12; prioridade P0; perfil Tech Lead.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#87](https://github.com/Asa-3/App.cef/issues/87), [#88](https://github.com/Asa-3/App.cef/issues/88), [#93](https://github.com/Asa-3/App.cef/issues/93), [#94](https://github.com/Asa-3/App.cef/issues/94).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 01](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262383736), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-003 — Modelar banco de dados e relacionamentos
- EP-001; M12; prioridade P0; perfil Backend.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#14](https://github.com/Asa-3/App.cef/issues/14), [#24](https://github.com/Asa-3/App.cef/issues/24), [#89](https://github.com/Asa-3/App.cef/issues/89).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 01](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262383736), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-004 — Configurar CI/CD e testes automatizados
- EP-001; M12; prioridade P0; perfil Tech Lead / QA.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#22](https://github.com/Asa-3/App.cef/issues/22), [#91](https://github.com/Asa-3/App.cef/issues/91).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 01](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262383736), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-005 — Implementar TLS, autorização e RLS
- EP-001; M12; prioridade P0; perfil Backend.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#15](https://github.com/Asa-3/App.cef/issues/15), [#26](https://github.com/Asa-3/App.cef/issues/26), [#90](https://github.com/Asa-3/App.cef/issues/90).
- Vínculos normativos disponíveis: RNF-SEG-001/002 → CA-NF-001/002.
- Aprovação: [Lote 01](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262383736), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-006 — Validar backup, retenção e recuperação
- EP-001; M12; prioridade P0; perfil Tech Lead.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#99](https://github.com/Asa-3/App.cef/issues/99).
- Vínculos normativos disponíveis: RNF-REC-006/007, RNF-BKP-008/009/010/011 → CA-NF-006–011; RNF-REC-012 → RN-AUT-020 → CA-NF-012 (vínculo PBI E).
- Aprovação: [Lote 01](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262383736), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-007 — Definir mensuração de desempenho
- EP-001; M12; prioridade P0; perfil PO / QA.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#101](https://github.com/Asa-3/App.cef/issues/101).
- Vínculos normativos disponíveis: RNF-DES-004 → CA-NF-004.
- Aprovação: [Lote 01](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262383736), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-008 — Revisar retenção de dados e LGPD
- EP-001; M12; prioridade P0; perfil PO / Tech Lead.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#100](https://github.com/Asa-3/App.cef/issues/100).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 01](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262383736), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-009 — Preparar interface, navegação e design system
- EP-001; M12; prioridade P1; perfil UX/UI / Frontend.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#13](https://github.com/Asa-3/App.cef/issues/13), [#35](https://github.com/Asa-3/App.cef/issues/35), [#36](https://github.com/Asa-3/App.cef/issues/36), [#37](https://github.com/Asa-3/App.cef/issues/37), [#38](https://github.com/Asa-3/App.cef/issues/38), [#45](https://github.com/Asa-3/App.cef/issues/45), [#46](https://github.com/Asa-3/App.cef/issues/46).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 01](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262383736), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-010 — Implementar login e validação de credenciais
- EP-002; M01; prioridade P1; perfil Full Stack.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#25](https://github.com/Asa-3/App.cef/issues/25), [#39](https://github.com/Asa-3/App.cef/issues/39), [#47](https://github.com/Asa-3/App.cef/issues/47), [#60](https://github.com/Asa-3/App.cef/issues/60).
- Vínculos normativos disponíveis: RF-AUT-001 → CA-AUT-001 (E); RF-AUT-019 → RN-AUT-017 → CA-AUT-035 (vínculo PBI E conforme deliberação).
- Aprovação: [Lote 02](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262410742), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-011 — Implementar primeiro acesso obrigatório
- EP-002; M01; prioridade P1; perfil Full Stack.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#25](https://github.com/Asa-3/App.cef/issues/25), [#39](https://github.com/Asa-3/App.cef/issues/39), [#60](https://github.com/Asa-3/App.cef/issues/60).
- Vínculos normativos disponíveis: RF-AUT-002 → CA-AUT-002.
- Aprovação: [Lote 02](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262410742), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-012 — Implementar alteração e recuperação de senha
- EP-002; M01; prioridade P1; perfil Full Stack.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#25](https://github.com/Asa-3/App.cef/issues/25), [#47](https://github.com/Asa-3/App.cef/issues/47), [#60](https://github.com/Asa-3/App.cef/issues/60).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 02](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262410742), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-013 — Implementar gerenciamento do e-mail de recuperação
- EP-002; M01; prioridade P1; perfil Full Stack.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#25](https://github.com/Asa-3/App.cef/issues/25), [#60](https://github.com/Asa-3/App.cef/issues/60).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 02](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262410742), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-014 — Implementar sessão única e transferência de dispositivo
- EP-002; M01; prioridade P1; perfil Backend.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#25](https://github.com/Asa-3/App.cef/issues/25), [#102](https://github.com/Asa-3/App.cef/issues/102).
- Vínculos normativos disponíveis: RF-AUT-011 → CA-AUT-011.
- Aprovação: [Lote 02](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262410742), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-015 — Implementar controle de tentativas e bloqueio
- EP-002; M01; prioridade P1; perfil Backend.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#25](https://github.com/Asa-3/App.cef/issues/25), [#66](https://github.com/Asa-3/App.cef/issues/66).
- Vínculos normativos disponíveis: RF-AUT-015 → CA-AUT-015; RF-AUT-020 → RN-AUT-018 → CA-AUT-036 (vínculo PBI E).
- Aprovação: [Lote 02](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262410742), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-016 — Implementar persistência, revogação e logout seguro
- EP-002; M01; prioridade P1; perfil Full Stack.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#25](https://github.com/Asa-3/App.cef/issues/25), [#66](https://github.com/Asa-3/App.cef/issues/66), [#102](https://github.com/Asa-3/App.cef/issues/102).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 02](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262410742), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-017 — Validar consistência dos fluxos de autenticação
- EP-002; M01; prioridade P1; perfil QA.
- Objetivos candidatos (P): 001,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#66](https://github.com/Asa-3/App.cef/issues/66), [#102](https://github.com/Asa-3/App.cef/issues/102).
- Vínculos normativos disponíveis: RF-AUT-021 → RN-AUT-019 → CA-AUT-037; RF-AUT-022 → RN-AUT-020 → CA-AUT-038 (vínculos PBI E).
- Aprovação: [Lote 02](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262410742), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-018 — Implementar criação administrativa de contas
- EP-003; M02; prioridade P1; perfil Backend.
- Objetivos candidatos (P): 002,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#27](https://github.com/Asa-3/App.cef/issues/27).
- Vínculos normativos disponíveis: RF-USR-001 → CA-USR-001.
- Aprovação: [Lote 03](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262478735), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-019 — Implementar preenchimento inicial de perfil
- EP-003; M02; prioridade P1; perfil Full Stack.
- Objetivos candidatos (P): 002,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#27](https://github.com/Asa-3/App.cef/issues/27), [#57](https://github.com/Asa-3/App.cef/issues/57), [#62](https://github.com/Asa-3/App.cef/issues/62).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 03](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262478735), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-020 — Implementar visualização e edição autorizada
- EP-003; M02; prioridade P1; perfil Full Stack.
- Objetivos candidatos (P): 002,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#27](https://github.com/Asa-3/App.cef/issues/27), [#40](https://github.com/Asa-3/App.cef/issues/40), [#57](https://github.com/Asa-3/App.cef/issues/57), [#62](https://github.com/Asa-3/App.cef/issues/62).
- Vínculos normativos disponíveis: RF-USR-008 → CA-USR-008.
- Aprovação: [Lote 03](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262478735), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-021 — Implementar exclusão e readmissão de contas
- EP-003; M02; prioridade P1; perfil Backend.
- Objetivos candidatos (P): 002,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#27](https://github.com/Asa-3/App.cef/issues/27), [#100](https://github.com/Asa-3/App.cef/issues/100).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 03](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262478735), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-022 — Preservar autoria histórica e identificação
- EP-003; M02; prioridade P1; perfil Backend.
- Objetivos candidatos (P): 002,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#27](https://github.com/Asa-3/App.cef/issues/27), [#100](https://github.com/Asa-3/App.cef/issues/100).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 03](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262478735), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-023 — Implementar lista pessoal e pesquisa de usuários
- EP-004; M03; prioridade P2; perfil Full Stack.
- Objetivos candidatos (P): 003,008 (prefixo OBJ-MVP).
- Issues originais (P): [#40](https://github.com/Asa-3/App.cef/issues/40), [#51](https://github.com/Asa-3/App.cef/issues/51), [#61](https://github.com/Asa-3/App.cef/issues/61).
- Vínculos normativos disponíveis: RF-CON-005 → CA-CON-005.
- Aprovação: [Lote 04](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262514481), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-024 — Implementar adição, edição e remoção de contatos
- EP-004; M03; prioridade P2; perfil Full Stack.
- Objetivos candidatos (P): 003,008 (prefixo OBJ-MVP).
- Issues originais (P): [#51](https://github.com/Asa-3/App.cef/issues/51), [#61](https://github.com/Asa-3/App.cef/issues/61).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 04](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262514481), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-025 — Implementar início de conversa individual
- EP-005; M04; prioridade P1; perfil Full Stack.
- Objetivos candidatos (P): 004,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#29](https://github.com/Asa-3/App.cef/issues/29), [#48](https://github.com/Asa-3/App.cef/issues/48), [#103](https://github.com/Asa-3/App.cef/issues/103).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 05](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262552271), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-026 — Implementar histórico autorizado
- EP-005; M04; prioridade P1; perfil Full Stack.
- Objetivos candidatos (P): 004,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#18](https://github.com/Asa-3/App.cef/issues/18), [#30](https://github.com/Asa-3/App.cef/issues/30).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 05](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262552271), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-027 — Garantir isolamento entre participantes
- EP-005; M04; prioridade P1; perfil Backend / QA.
- Objetivos candidatos (P): 004,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#26](https://github.com/Asa-3/App.cef/issues/26), [#69](https://github.com/Asa-3/App.cef/issues/69).
- Vínculos normativos disponíveis: RF-CVI-003 → CA-CVI-003.
- Aprovação: [Lote 05](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262552271), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-028 — Implementar criação e administração de grupos
- EP-006; M05; prioridade P2; perfil Full Stack.
- Objetivos candidatos (P): 004,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#29](https://github.com/Asa-3/App.cef/issues/29), [#42](https://github.com/Asa-3/App.cef/issues/42), [#53](https://github.com/Asa-3/App.cef/issues/53).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 06](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262586717), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-029 — Implementar gerenciamento de integrantes
- EP-006; M05; prioridade P2; perfil Full Stack.
- Objetivos candidatos (P): 004,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#29](https://github.com/Asa-3/App.cef/issues/29), [#53](https://github.com/Asa-3/App.cef/issues/53).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 06](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262586717), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-030 — Implementar exclusão de grupos e conteúdos
- EP-006; M05; prioridade P2; perfil Backend.
- Objetivos candidatos (P): 004,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#29](https://github.com/Asa-3/App.cef/issues/29), [#53](https://github.com/Asa-3/App.cef/issues/53).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 06](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262586717), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-031 — Implementar períodos de participação e readição
- EP-006; M05; prioridade P2; perfil Backend.
- Objetivos candidatos (P): 004,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#29](https://github.com/Asa-3/App.cef/issues/29), [#71](https://github.com/Asa-3/App.cef/issues/71).
- Vínculos normativos disponíveis: RF-GRP-013/014 → CA-GRP-014/015/016.
- Aprovação: [Lote 06](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262586717), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-032 — Validar permissões e histórico temporal
- EP-006; M05; prioridade P2; perfil QA.
- Objetivos candidatos (P): 004,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#71](https://github.com/Asa-3/App.cef/issues/71).
- Vínculos normativos disponíveis: RF-GRP-014 → CA-GRP-015/016.
- Aprovação: [Lote 06](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262586717), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-033 — Implementar envio, recebimento e persistência
- EP-007; M06; prioridade P1; perfil Full Stack.
- Objetivos candidatos (P): 004,005,008 (prefixo OBJ-MVP).
- Issues originais (P): [#9](https://github.com/Asa-3/App.cef/issues/9), [#19](https://github.com/Asa-3/App.cef/issues/19), [#30](https://github.com/Asa-3/App.cef/issues/30), [#49](https://github.com/Asa-3/App.cef/issues/49).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 07](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262624420), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-034 — Integrar comunicação em tempo real
- EP-007; M06; prioridade P1; perfil Full Stack.
- Objetivos candidatos (P): 004,005,008 (prefixo OBJ-MVP).
- Issues originais (P): [#16](https://github.com/Asa-3/App.cef/issues/16), [#31](https://github.com/Asa-3/App.cef/issues/31), [#33](https://github.com/Asa-3/App.cef/issues/33), [#50](https://github.com/Asa-3/App.cef/issues/50).
- Vínculos normativos disponíveis: RNF-DES-004 → CA-NF-004.
- Aprovação: [Lote 07](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262624420), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-035 — Implementar exclusão autorizada de mensagens
- EP-007; M06; prioridade P1; perfil Backend.
- Objetivos candidatos (P): 004,005,008 (prefixo OBJ-MVP).
- Issues originais (P): [#58](https://github.com/Asa-3/App.cef/issues/58), [#103](https://github.com/Asa-3/App.cef/issues/103).
- Vínculos normativos disponíveis: RF-MSG-005 → CA-MSG-005.
- Aprovação: [Lote 07](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262624420), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-036 — Implementar fila persistente de envio offline
- EP-007; M06; prioridade P2; perfil Full Stack.
- Objetivos candidatos (P): 004,005,008 (prefixo OBJ-MVP).
- Issues originais (P): [#19](https://github.com/Asa-3/App.cef/issues/19), [#21](https://github.com/Asa-3/App.cef/issues/21), [#67](https://github.com/Asa-3/App.cef/issues/67).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 07](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262624420), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-037 — Implementar tentativas, reenvio e deduplicação
- EP-007; M06; prioridade P2; perfil Full Stack.
- Objetivos candidatos (P): 004,005,008 (prefixo OBJ-MVP).
- Issues originais (P): [#19](https://github.com/Asa-3/App.cef/issues/19), [#67](https://github.com/Asa-3/App.cef/issues/67), [#68](https://github.com/Asa-3/App.cef/issues/68).
- Vínculos normativos disponíveis: RF-MSG-012 → CA-MSG-012.
- Aprovação: [Lote 07](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262624420), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-038 — Implementar tratamento de falhas e descarte no logout
- EP-007; M06; prioridade P2; perfil Full Stack.
- Objetivos candidatos (P): 004,005,008 (prefixo OBJ-MVP).
- Issues originais (P): [#19](https://github.com/Asa-3/App.cef/issues/19), [#21](https://github.com/Asa-3/App.cef/issues/21), [#67](https://github.com/Asa-3/App.cef/issues/67).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 07](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262624420), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-039 — Validar viabilidade técnica dos anexos
- EP-008; M07; prioridade P0; perfil Tech Lead.
- Objetivos candidatos (P): 005,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#98](https://github.com/Asa-3/App.cef/issues/98).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 08](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262700594), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-040 — Implementar upload e validação de formato e tamanho
- EP-008; M07; prioridade P2; perfil Backend.
- Objetivos candidatos (P): 005,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#20](https://github.com/Asa-3/App.cef/issues/20), [#32](https://github.com/Asa-3/App.cef/issues/32), [#34](https://github.com/Asa-3/App.cef/issues/34).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 08](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262700594), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-041 — Implementar análise antimalware e novas tentativas
- EP-008; M07; prioridade P2; perfil Backend.
- Objetivos candidatos (P): 005,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#32](https://github.com/Asa-3/App.cef/issues/32), [#98](https://github.com/Asa-3/App.cef/issues/98).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 08](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262700594), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-042 — Implementar armazenamento privado e limpeza
- EP-008; M07; prioridade P2; perfil Backend.
- Objetivos candidatos (P): 005,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#20](https://github.com/Asa-3/App.cef/issues/20), [#32](https://github.com/Asa-3/App.cef/issues/32), [#34](https://github.com/Asa-3/App.cef/issues/34).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 08](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262700594), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-043 — Implementar autorização e links temporários
- EP-008; M07; prioridade P2; perfil Backend.
- Objetivos candidatos (P): 005,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#32](https://github.com/Asa-3/App.cef/issues/32), [#98](https://github.com/Asa-3/App.cef/issues/98).
- Vínculos normativos disponíveis: RF-ARQ-002 → CA-ARQ-002.
- Aprovação: [Lote 08](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262700594), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-044 — Implementar download, interrupção e reinício
- EP-008; M07; prioridade P2; perfil Full Stack.
- Objetivos candidatos (P): 005,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#20](https://github.com/Asa-3/App.cef/issues/20), [#72](https://github.com/Asa-3/App.cef/issues/72), [#98](https://github.com/Asa-3/App.cef/issues/98).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 08](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262700594), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-045 — Resolver exclusão com anexo em análise pendente
- EP-008; M07; prioridade P0; perfil PO / Tech Lead.
- Objetivos candidatos (P): 005,007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#106](https://github.com/Asa-3/App.cef/issues/106).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 08](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262700594), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-046 — Implementar notificações de mensagens
- EP-009; M08; prioridade P2; perfil Full Stack.
- Objetivos candidatos (P): 006,008 (prefixo OBJ-MVP).
- Issues originais (P): [#7](https://github.com/Asa-3/App.cef/issues/7), [#43](https://github.com/Asa-3/App.cef/issues/43), [#55](https://github.com/Asa-3/App.cef/issues/55), [#59](https://github.com/Asa-3/App.cef/issues/59).
- Vínculos normativos disponíveis: RF-NOT-001 → CA-NOT-001.
- Aprovação: [Lote 09](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262732297), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-047 — Validar acesso ao conteúdo e comportamento do push
- EP-009; M08; prioridade P2; perfil QA.
- Objetivos candidatos (P): 006,008 (prefixo OBJ-MVP).
- Issues originais (P): [#70](https://github.com/Asa-3/App.cef/issues/70).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 09](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262732297), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-048 — Implementar cache e consulta offline
- EP-010; M10; prioridade P2; perfil Full Stack.
- Objetivos candidatos (P): 007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#18](https://github.com/Asa-3/App.cef/issues/18), [#21](https://github.com/Asa-3/App.cef/issues/21), [#30](https://github.com/Asa-3/App.cef/issues/30).
- Vínculos normativos disponíveis: RNF-SEG-003 → CA-NF-003.
- Aprovação: [Lote 10](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262764235), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-049 — Implementar sincronização e deduplicação
- EP-010; M10; prioridade P2; perfil Full Stack.
- Objetivos candidatos (P): 007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#21](https://github.com/Asa-3/App.cef/issues/21), [#30](https://github.com/Asa-3/App.cef/issues/30), [#68](https://github.com/Asa-3/App.cef/issues/68).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 10](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262764235), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-050 — Implementar gestão local de anexos
- EP-010; M10; prioridade P2; perfil Frontend.
- Objetivos candidatos (P): 007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#20](https://github.com/Asa-3/App.cef/issues/20), [#21](https://github.com/Asa-3/App.cef/issues/21).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 10](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262764235), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-051 — Aplicar exclusões remotas e limpeza do cache
- EP-010; M10; prioridade P2; perfil Full Stack.
- Objetivos candidatos (P): 007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#21](https://github.com/Asa-3/App.cef/issues/21), [#30](https://github.com/Asa-3/App.cef/issues/30), [#102](https://github.com/Asa-3/App.cef/issues/102).
- Vínculos normativos disponíveis: RF-SINC-014 → CA-SINC-014; RNF-SEG-003 → CA-NF-003 (P).
- Aprovação: [Lote 10](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262764235), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-052 — Implementar registro de operações administrativas
- EP-011; M11; prioridade P1; perfil Backend.
- Objetivos candidatos (P): 007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#97](https://github.com/Asa-3/App.cef/issues/97).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 11](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262792897), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-053 — Implementar consulta, filtros e ordenação
- EP-011; M11; prioridade P2; perfil Full Stack.
- Objetivos candidatos (P): 007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#97](https://github.com/Asa-3/App.cef/issues/97).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 11](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262792897), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-054 — Implementar retenção e exclusão automática
- EP-011; M11; prioridade P2; perfil Backend.
- Objetivos candidatos (P): 007,008 (prefixo OBJ-MVP).
- Issues originais (P): [#97](https://github.com/Asa-3/App.cef/issues/97), [#100](https://github.com/Asa-3/App.cef/issues/100).
- Vínculos normativos disponíveis: RF-AUD-009 → CA-AUD-009.
- Aprovação: [Lote 11](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262792897), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-055 — Reconciliar documentação, UML e rastreabilidade
- EP-012; Transversal; prioridade P0; perfil PO.
- Objetivos candidatos (P): 008 (prefixo OBJ-MVP).
- Issues originais (P): [#80](https://github.com/Asa-3/App.cef/issues/80), [#85](https://github.com/Asa-3/App.cef/issues/85), [#105](https://github.com/Asa-3/App.cef/issues/105).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 12](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262837123), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-056 — Reconciliar issues e remover conflitos de escopo
- EP-012; Transversal; prioridade P0; perfil PO / Tech Lead.
- Objetivos candidatos (P): 008 (prefixo OBJ-MVP).
- Issues originais (P): [#82](https://github.com/Asa-3/App.cef/issues/82), [#103](https://github.com/Asa-3/App.cef/issues/103), [#104](https://github.com/Asa-3/App.cef/issues/104).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 12](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262837123), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-057 — Refinar cenários e preparar plano de testes
- EP-012; Transversal; prioridade P0; perfil PO / QA.
- Objetivos candidatos (P): 008 (prefixo OBJ-MVP).
- Issues originais (P): [#65](https://github.com/Asa-3/App.cef/issues/65), [#84](https://github.com/Asa-3/App.cef/issues/84).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 12](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262837123), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-058 — Validar integração, segurança, desempenho e regressão
- EP-012; Transversal; prioridade P3; perfil QA.
- Objetivos candidatos (P): 008 (prefixo OBJ-MVP).
- Issues originais (P): [#66](https://github.com/Asa-3/App.cef/issues/66), [#67](https://github.com/Asa-3/App.cef/issues/67), [#68](https://github.com/Asa-3/App.cef/issues/68), [#69](https://github.com/Asa-3/App.cef/issues/69), [#70](https://github.com/Asa-3/App.cef/issues/70), [#71](https://github.com/Asa-3/App.cef/issues/71), [#72](https://github.com/Asa-3/App.cef/issues/72), [#74](https://github.com/Asa-3/App.cef/issues/74).
- Vínculos normativos disponíveis: RNF-DES-004, RNF-DISP-005, RNF-REC-006/007, RNF-BKP-011 → CA-NF-004/005/006/007/011.
- Aprovação: [Lote 12](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262837123), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-059 — Validar usabilidade e satisfação dos usuários
- EP-012; Transversal; prioridade P3; perfil UX/UI / QA.
- Objetivos candidatos (P): 008,009 (prefixo OBJ-MVP).
- Issues originais (P): [#44](https://github.com/Asa-3/App.cef/issues/44), [#73](https://github.com/Asa-3/App.cef/issues/73).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 12](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262837123), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

### PBI-060 — Consolidar documentação e homologar o MVP
- EP-012; Transversal; prioridade P3; perfil PO / Equipe.
- Objetivos candidatos (P): 008 (prefixo OBJ-MVP).
- Issues originais (P): [#83](https://github.com/Asa-3/App.cef/issues/83), [#84](https://github.com/Asa-3/App.cef/issues/84), [#85](https://github.com/Asa-3/App.cef/issues/85).
- Vínculos normativos disponíveis: L — associação individual a recuperar.
- Aprovação: [Lote 12](https://github.com/Asa-3/App.cef/issues/115#issuecomment-7262837123), homologação documental acadêmica com ressalvas.
- Critérios integrais, dependências individuais, responsável nominal, UML específico, PR/commit, CT, resultado e evidência: L — não integralmente recuperados/verificados.

## Vínculos históricos adicionais (P)
RNF-SEG-003 → CA-NF-003 também associado ao PBI-051; RNF-DISP-005 → CA-NF-005 também associado ao PBI-058, conforme MVP-08.

## Conferência estrutural
60 IDs únicos; 155 referências originais; 80 issues distintas. Não implica confirmação de cada associação.
