# MAT-SEG-SUP-001

Versão 1.0 — 30/11/2026 — materialização local; aguardando DEC-HOM-PO-006-001.

## Evidências históricas, não verificadas diretamente
#120 relata ACTIVE_HEALTHY, RLS nas tabelas públicas listadas, 32 funções SECURITY DEFINER públicas com search_path vazio, zero executáveis por anon, 23 por authenticated referenciando auth.uid(). private.push_sent e private.push_settings com RLS e sem USAGE/SELECT para anon/authenticated. Proteção de senhas comprometidas desabilitada; duas tabelas com policies permissivas sinalizadas. As policies de administrador e participante têm finalidades distintas; não consolidar sem equivalência comprovada.
## Rastreabilidade preliminar
M01: RF-AUT-002/004/005/006/009/014/015/019/021 e RN-AUT-002 — senha inicial, mínimo oito caracteres, troca, recuperação, revogação, contador, bloqueio, não enumeração e deduplicação. M02 identidade/perfis; M03 contatos; M04 privacidade e participação; M05 grupos; M06 mensagens; M07 arquivos; M08 push; M09 postergação; M10–M12 impactos transversais. Não constitui rastreabilidade individual integral.
## Tratamento
AUD-006-003 a 011: DEC-LR-SUP-001 a 004; CA-P-SUP-001 a 008. Inventário individual, autorização por recurso, grants, chamadores, exposição efetiva e equivalência pendentes. Nenhuma habilitação ou mudança autorizada.


## Condicionantes comuns
Baseline v2.0.0 vigente, blob e31d1ccec858a0b1e1d6b404aec5c174f32ea05b; todas as homologações preservadas. 155 RF, 82 RN, 173 CA, 12 RNF, 12 CA-NF, 19 CON, 412 CEN (865 elementos); 805 MVP, 60 postergados, 60 PBIs, 143 RF/RNF Must Have; 326 cenários complementares separados. Nenhum novo cenário. RPO específico 0 s para efeitos críticos confirmados e registrados; RPO geral 24 h; RTO 30 min. M09 e RF-SINC-014 postergados; v2.4.0 — Adendo nº 27 candidato. Todas as ressalvas e pendências anteriores preservadas, incluindo LR-AUT-101 e vinculadas, PBI-058, ENC-004-001, ENC-114-001, ENC-005-001 a 004. Manter abertas #120, #121, #96, #54, #56, #64, #114 e #117. Não publicar nem alterar issues, responsáveis, labels, Projects, código, branches, PRs ou ambientes. Não presumir validação técnica, reconciliação histórica integral ou conformidade jurídica.
