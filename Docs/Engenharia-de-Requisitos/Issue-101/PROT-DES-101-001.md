# PROT-DES-101-001 — Protocolo candidato
## Preparação
Tech Lead identifica commit, build, configuração, dispositivos, rede, instrumentação e capacidade de grupos; SQA registra plano e massa sintética. Ambiente isolado representativo; controles de segurança ativos. 100 usuários distintos autenticados conectados ativos, 50 Android/50 iOS, conversa aberta em primeiro plano. Cobrir Android–Android, Android–iOS, iOS–Android, iOS–iOS. Simulação não comprova isoladamente apresentação visual. Rede candidata RTT ≤100 ms, perda ≤0,1%, jitter ≤20 ms, banda ≥10 Mbps/cliente; revisão técnica obrigatória.
## Execução
5 min aquecimento, 30 min medição, 3 rodadas independentes por perfil, ≥1000 mensagens por rodada. 100 mensagens/min, intervalo nominal 600 ms, alternância programada, semente e sequência registradas; não reduzir carga por lentidão. Textos sintéticos 20/200/1000 caracteres em proporção 40/40/20, Unicode; não são limites funcionais.
| Perfil | Mensagens/rodada | Entregas/rodada |
|---|---:|---:|
| Individual | 3000 | 3000 |
| Grupo 10 | 3000 | 27000 |
| Misto 50/50 individual/grupo 10 | 3000 | 15000 |
| Grupo 100 | 3000 | 297000 |
Total nominal 12 rodadas, 36000 mensagens, 1026000 entregas, 7h incluindo aquecimento. PERF-004 condicionado à capacidade funcional e viabilidade; não presume limite de grupo. Se inviável, registrar bloqueio, não declarar aprovação integral.
## Medição
T0 acionamento real do envio; T1 primeira apresentação visual no destinatário. Unidade par mensagem–destinatário elegível, definido antes do envio. Correlacionar IDs sintéticos, relógios em referência comum, incerteza U ≤10 ms demonstrada. L=T1−T0. Aprovar observação se L+U≤1000; reprovar se L−U>1000; intervalo que atravessa limite ou U>10 inconclusivo. Inconclusivo nunca aprova. Registrar máximo/p100 e p50/p95/p99; proposta operacional: percentis por posto mais próximo, ceil(p*n). Não arredondar antes de classificar.
## Falhas e fechamento
Zero perdas, duplicidades indevidas, entregas não autorizadas e ultrapassagens; nenhuma compensação entre rodadas. Retentativa preserva T0. Falha interna reprova; falha instrumental ou externa comprovada pode tornar ensaio inconclusivo, com evidência e justificativa. Não excluir atraso retroativamente. Offline prévio fora do ensaio principal; revogação/exclusão concorrente segue normas vigentes e registro separado. Acompanhar envios até classificação após janela. Proposta operacional pendente de revisão: observar até 30 s após T0 para diagnóstico de não recebimento, sem ampliar limite de 1 s. Preservar dados brutos e todas as rodadas. Reprovação comprovada prevalece sobre inconclusão. Aprovação exige todos os perfis e rodadas válidos. Nenhuma garantia universal inferida da amostra.
## Invariantes
- INV-DES-001: Limite 1000 ms
- INV-DES-002: 100 usuários simultâneos
- INV-DES-003: Não flexibilizar autorização
- INV-DES-004: Não omitir elegíveis
- INV-DES-005: Não descartar extremos
- INV-DES-006: Retentativa preserva T0
- INV-DES-007: Push não equivale à visibilidade
- INV-DES-008: Offline separado
- INV-DES-009: Não compensar rodadas
- INV-DES-010: Inconclusivo não aprova
- INV-DES-011: Protocolos anteriores vigentes
- INV-DES-012: M09 postergado
## Evidências
- EV-DES-001: Versão e ambiente
- EV-DES-002: Infraestrutura
- EV-DES-003: Dispositivos e rede
- EV-DES-004: 100 usuários
- EV-DES-005: Configuração e massa
- EV-DES-006: Relógios e incerteza
- EV-DES-007: T0/T1 individuais
- EV-DES-008: Estatísticas
- EV-DES-009: Perdas duplicidades falhas exclusões
- EV-DES-010: Relatório por rodada
- EV-DES-011: Regressão e segurança
- EV-DES-012: Parecer técnico e SQA
Registros sem credenciais ou dados pessoais; retenção sujeita à #100.

## Controle e condicionantes
Minuta para homologação documental; nenhuma publicação autorizada. Baseline v2.0.0, SHA e31d1ccec858a0b1e1d6b404aec5c174f32ea05b, preservada. Inventário: 155 RF, 82 RN, 173 CA, 12 RNF, 12 CA-NF, 19 CON, 412 CEN = 865; MVP 805, postergados 60, 60 PBI. Preservar 42 cenários #106, todas as homologações e ressalvas, M09 e RF-SINC-014 postergados, RPO específico zero no escopo vigente, RPO geral 24h, RTO 30min. Nenhum teste executado. #101 permanece aberta; #100, #105, #114, #117 e demais pendências preservadas.
