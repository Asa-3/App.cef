# AUD-PO-RNF-001 v1.0

Auditoria documental homologada pela DEC-INT-PO-RNF-001, alternativa A. Fonte normativa: [baseline v2.0.0](../Baseline_v2.0.0.md), blob e31d1ccec858a0b1e1d6b404aec5c174f32ea05b. Não constitui aceite técnico.

## Inventário literal
| RNF | Enunciado | CA | Critério |
|---|---|---|---|
| RNF-SEG-001 | Proteger comunicação em trânsito com TLS 1.2 ou superior. | CA-NF-001 | Teste de negociação TLS e rejeição de conexão insegura. |
| RNF-SEG-002 | Aplicar autenticação e autorização no servidor em todos os recursos. | CA-NF-002 | Chamadas diretas não autorizadas são rejeitadas. |
| RNF-SEG-003 | Proteger cache local com isolamento do sistema operacional. | CA-NF-003 | Dados não são acessíveis por outro usuário do dispositivo em teste. |
| RNF-DES-004 | Disponibilizar mensagens de texto em até 1 segundo com 100 usuários simultâneos em condições normais. | CA-NF-004 | Teste de carga reproduzível comprova limite no percentil acordado [PENDENTE: percentil]. |
| RNF-DISP-005 | Garantir disponibilidade mensal mínima de 99,9%, excluída manutenção programada. | CA-NF-005 | Relatório mensal de monitoramento demonstra a meta. |
| RNF-REC-006 | Garantir RTO de no máximo 30 minutos. | CA-NF-006 | Exercício de recuperação conclui dentro do limite. |
| RNF-REC-007 | Garantir RPO geral de no máximo 24 horas, sem prejuízo dos objetivos específicos de recuperação aplicáveis ao estado crítico de segurança. | CA-NF-007 | Exercícios de recuperação comprovam perda máxima tolerada de 24 horas para os dados sujeitos ao RPO geral, sem utilização desse limite como justificativa para perda ou reversão de efeitos críticos de segurança sujeitos a política específica. |
| RNF-BKP-008 | Executar backup válido pelo menos diariamente. | CA-NF-008 | Evidência diária de backup bem-sucedido. |
| RNF-BKP-009 | Reter backups por 30 dias. | CA-NF-009 | Política e amostra comprovam retenção. |
| RNF-BKP-010 | Armazenar backups fora do ambiente produtivo. | CA-NF-010 | Verificação demonstra separação. |
| RNF-BKP-011 | Testar restauração mensalmente fora da produção. | CA-NF-011 | Relatório mensal registra restauração e integridade. |
| RNF-REC-012 | Garantir objetivo de ponto de recuperação de zero segundos para os efeitos críticos de segurança efetivamente confirmados e registrados, preservando sua integridade e consistência após falhas, desastres ou restaurações de dados. Quando essa garantia não puder ser comprovada, impedir a retomada de operações dependentes do estado crítico não confiável. | CA-NF-012 | Exercícios controlados de recuperação comprovam perda zero de efeitos críticos de segurança efetivamente confirmados e registrados, ausência de restauração indevida de autorizações e rejeição de operações dependentes de estado não confiável. Resultados inconclusivos ou perda de qualquer efeito crítico confirmado impedem a aprovação deste critério. |

## Achados
| ID | Criticidade | Observação |
|---|---|---|
| AUD-RNF-001 | Alta | TLS sem comprovação integral |
| AUD-RNF-002 | Alta | Autorização integral pendente |
| AUD-RNF-003 | Alta | Cache sem comprovação integral |
| AUD-RNF-004 | Média | Referência histórica ao percentil pendente |
| AUD-RNF-005 | Alta | Desempenho sem execução comprovada |
| AUD-RNF-006 | Média | Metodologia de disponibilidade a refinar |
| AUD-RNF-007 | Alta | Disponibilidade mensal não comprovada |
| AUD-RNF-008 | Alta | RTO não comprovado |
| AUD-RNF-009 | Alta | RPO geral não comprovado |
| AUD-RNF-010 | Alta | Backup diário não comprovado |
| AUD-RNF-011 | Alta | Retenção 30 dias não comprovada |
| AUD-RNF-012 | Alta | Separação do backup não comprovada |
| AUD-RNF-013 | Alta | Restauração mensal não comprovada |
| AUD-RNF-014 | Alta | RPO específico não comprovado |
| AUD-RNF-015 | Média | Matrizes históricas com 11 RNF |
| AUD-RNF-016 | Média | Reconciliação CA-NF-012 incompleta |
| AUD-RNF-017 | Alta | Escopo simplificado #99 insuficiente |
| AUD-RNF-018 | Alta | Viabilidade nos planos gratuitos não demonstrada |
| AUD-RNF-019 | Média | PBI-006 concentra sete RNF |
| AUD-RNF-020 | Média | Compatibilidade a investigar |
| AUD-RNF-021 | Média | Acessibilidade/usabilidade a investigar |
| AUD-RNF-022 | Média | Manutenibilidade/observabilidade a investigar |
| AUD-RNF-023 | Média | Eficiência de recursos/adaptabilidade a investigar |
| AUD-RNF-024 | Média | Privacidade a investigar |

24 achados: 14 altos e 10 médios. Não são defeitos confirmados. 12/12 RNF e CA identificados; 11/12 referências CT-MVP-M12 históricas; nenhuma comprovação integral localizada na auditoria anterior. Evidências parciais preservadas.

## Rastreabilidade registrada na auditoria anterior (não reconciliada)
| RNF | RN | PBI | Teste |
|---|---|---|---|
| RNF-SEG-001 | RN-INF-001 | PBI-005 | CT-MVP-M12-001 |
| RNF-SEG-002 | RN-INF-002 | PBI-005 | CT-MVP-M12-002 |
| RNF-SEG-003 | RN-SINC-007 | PBI-048 | CT-MVP-M12-003 |
| RNF-DES-004 | RN-INF-007 | PBI-007 | CT-MVP-M12-004 |
| RNF-DISP-005 | RN-INF-006 | PBI-001 | CT-MVP-M12-005 |
| RNF-REC-006 | RN-INF-005 | PBI-006 | CT-MVP-M12-006 |
| RNF-REC-007 | RN-INF-005 | PBI-006 | CT-MVP-M12-007 |
| RNF-BKP-008 | RN-INF-003 | PBI-006 | CT-MVP-M12-008 |
| RNF-BKP-009 | RN-INF-003 | PBI-006 | CT-MVP-M12-009 |
| RNF-BKP-010 | RN-INF-003 | PBI-006 | CT-MVP-M12-010 |
| RNF-BKP-011 | RN-INF-004 | PBI-006 | CT-MVP-M12-011 |
| RNF-REC-012 | RN-AUT-020 | PBI-006 | CP-018-035/036 |

## Evidências e limites
#147: nove resultados SQA preservados, sem cobertura integral. #90/#146: pendências preservadas. #148: aceitação específica de risco, sem ampliação. #101: p100, 100 usuários, 1s ponta a ponta por destinatário, PROT-DES-101-001, 52 cenários e 12 grupos de evidências preservados; execução não comprovada. #92: deploy saudável não equivale a disponibilidade mensal. #99: encerramento de escopo simplificado não comprova RTO/RPO, retenção, separação e restauração mensal. Não foram executados testes, inspeções de ambientes ou reconciliação exaustiva dos 412 CEN e documentos UX/arquitetura. As oito lacunas candidatas são consultivas. A metodologia candidata de disponibilidade A=(T-M-I)/(T-M)*100 não é adotada normativamente pela alternativa A.

Preservar baseline v2.0.0, candidato v2.4.0 Adendo 27, 155 RF, 82 RN, 173 CA, 12 RNF, 12 CA-NF, 19 CON, 865 elementos (805 MVP/60 postergados), 60 PBIs, 12 épicos, 143 Must Have, 412 CEN oficiais, 326 complementares anteriores, 121 HU/648 critérios auxiliares, M09/RF-SINC-014 postergados, #120 descartada/#121 preservada, RPO específico zero/geral 24h, RTO 30min, disponibilidade 99,9%, auditoria 1 ano, Free/Hobby sem despesas, prazo 10/12/2026, TER-ENC-PO-001, HOM-MVP-001 documental, HOM-MVP-002/003 pendentes e todas as decisões anteriores.
