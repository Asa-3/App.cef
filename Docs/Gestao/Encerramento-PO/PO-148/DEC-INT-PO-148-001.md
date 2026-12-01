# DEC-INT-PO-148-001 — Política de segurança e plano Supabase
Versão 1.0 | 01/12/2026 | Homologada pelo PO | Alternativa B
Referências: #148, #86, #90, #146, #147; baseline v2.0.0.

## Deliberações homologadas
- D01 — Manter o projeto no plano Supabase Free.
- D02 — Não autorizar contratação, upgrade ou despesas adicionais.
- D03 — Dispensar a ativação do recurso pago Leaked Password Protection no escopo da entrega acadêmica.
- D04 — Aceitar temporariamente o risco residual decorrente da indisponibilidade desse recurso.
- D05 — Preservar a política homologada de senhas com, no mínimo, oito caracteres.
- D06 — Manter os mecanismos de segurança disponíveis gratuitamente.
- D07 — Registrar o alerta auth_leaked_password_protection como conhecido e aceito temporariamente, sem classificá-lo como tecnicamente resolvido.
- D08 — Manter a baseline v2.0.0 e o prazo máximo de 10/12/2026.
- D09 — Reavaliar a decisão caso o aplicativo evolua para utilização corporativa real.
- D10 — Não estender esta dispensa automaticamente aos demais requisitos de segurança homologados.

## Controles preservados
Autenticação por usuário e senha; mínimo de oito caracteres; bloqueio após cinco tentativas por um minuto; controle de sessão e dispositivo; recuperação segura; RLS; permissões por perfil; armazenamento privado; proteção de credenciais e secrets; auditoria administrativa. Exigências preservadas, sem presunção de implementação.

## Alternativas
A: Supabase Pro, custo adicional e proteção nativa contra senhas vazadas; descartada.
B: Supabase Free, sem custo adicional e com risco residual específico; homologada para fins acadêmicos.

## Critérios de aceite e evidências
| ID | Critério | Situação |
|---|---|---|
| CA-148-001 | Decisão formal do PO registrada no GitHub | Registro documental; conferir publicação e comentário |
| CA-148-002 | Permanência no plano gratuito confirmada | Decisão aprovada; confirmação operacional pendente |
| CA-148-003 | Risco residual documentado e aceito | Homologado pelo PO |
| CA-148-004 | Política de senha homologada preservada | Preservada normativamente; validação técnica pendente |
| CA-148-005 | Evidência do Security Advisor registrada | Conferência de evidência pendente |
| CA-148-006 | Validação dos controles de autenticação disponíveis no plano gratuito pelo SQA | Pendente |
| CA-148-007 | Ausência de contratação ou cobrança adicional | Nenhum gasto autorizado; confirmação operacional pendente |

A ativação e o teste de rejeição por proteção paga são não aplicáveis à alternativa B; o alerta permanece conhecido, não resolvido. Não encerrar #148 até comprovação dos critérios aplicáveis. #86 permanece aberta; #90 preserva autenticação; #146 e #147 mantêm auditoria e testes.

## Preservação
Baseline v2.0.0, 155 RF, 12 RNF, 60 PBIs, 412 CEN oficiais, postergação M09, RPO específico zero segundos, RPO geral 24 h, RTO 30 min, disponibilidade 99,9%, retenção de auditoria um ano e demais homologações e condicionantes. A decisão não comprova atendimento técnico desses requisitos, não autoriza redução de outros controles, gastos, upgrades ou alterações técnicas.

## Registro de autorização
PO: “Aprovo integralmente a DEC-INT-PO-148-001, adotando a alternativa B e as deliberações D01 a D10. Autorizo a publicação documental no GitHub e o registro da decisão na issue #148. Preserve a baseline v2.0.0, o prazo máximo de 10/12/2026 e todas as demais condicionantes anteriores. Não autorize gastos, upgrades ou alterações técnicas. Encerre a issue somente após a comprovação dos critérios de aceite aplicáveis.”
