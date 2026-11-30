# DEC-INT-PO-106-001 — Alternativa B
Registro de aprovação em chat; minuta documental para conferência. D01–D50 aprovadas. Não constitui autorização de publicação.

| D | Deliberação aprovada |
|---|---|
|01|Reconhecer AUD-PO-106-001|
|02|Aprovar 24 achados|
|03|Preservar baseline e homologações|
|04|Cancelar análise após exclusão pelo autor|
|05|Mesmo efeito para exclusão administrativa autorizada|
|06|Preservar restrições administrativas|
|07|Preservar análise após exclusão individual de aviso|
|08|Não excluir globalmente quando todos excluírem individualmente|
|09|Cancelar após exclusão global pelo autor|
|10|Cancelamento lógico independente da interrupção física|
|11|Solicitar interrupção física se suportada|
|12|Invalidar aprovação tardia|
|13|Impedir restauração por rejeição tardia|
|14|Impedir novas análises|
|15|Bloquear acesso imediatamente após confirmação|
|16|Iniciar limpeza após confirmação|
|17|Intervalo máximo de 5 min entre novas tentativas de limpeza|
|18|Prazo regular de 24h para limpeza|
|19|Registrar incidente após prazo|
|20|Manter bloqueio e tratamento até eliminação|
|21|Ordem consistente aprovação/exclusão|
|22|Impedir recriação por edição concorrente|
|23|Isolar resultados de anexos substituídos|
|24|Idempotência|
|25|Reconciliar resultado desconhecido|
|26|Impedir restauração indevida|
|27|Bloquear acesso a estado não confiável|
|28|Preservar RPO zero vigente|
|29|Eventual extensão do RPO zero exige análise específica|
|30|Preservar RPO 24h e RTO 30min|
|31|Metadados mínimos autorizados|
|32|Preservar retenção administrativa; encaminhar #100|
|33|Impedir notificações tardias indevidas|
|34|Preservar sincronização e cache|
|35|Distinguir fila offline e análise servidor|
|36|Preservar postergação M09|
|37|Registrar divergências #32 sem reduzir requisitos|
|38|Não presumir validação #97/#98|
|39|Reconhecer inconsistência #96|
|40|Aprovar oito complementações provisórias|
|41|Aprovar 12 invariantes|
|42|Aprovar 32 cenários complementares|
|43|Aprovar dez grupos de evidências|
|44|Preservar 19 CON e 412 CEN|
|45|Reconciliar IDs e quantitativos antes de alteração|
|46|Encaminhar impactos ao Tech Lead e QA/SQA|
|47|Preparar adendo e matriz para revisão|
|48|Não alterar GitHub sem autorização expressa|
|49|Encerramento condicionado à publicação, verificação e encaminhamentos|
|50|Preservar demais pendências e ressalvas|

## Invariantes INV-106-001–012
1. Pendente inacessível.
2. Exclusão global confirmada impede disponibilização posterior.
3. Resultado tardio não restaura objeto.
4. Nenhuma nova análise de cancelado.
5. Falha de limpeza não restaura autorização.
6. Exclusão individual não afeta terceiros.
7. Administrador não ganha acesso a conversa privada.
8. Fila offline mantém regras próprias.
9. Repetição não duplica efeitos.
10. Recuperação não autoriza estado não confiável.
11. Auditoria não armazena conteúdo excluído.
12. M09 fora do MVP.

## Evidências EV-106-001–010
Permissões; ordem consistente; cancelamento; resultados tardios; remoção física; falhas e retentativas; recuperação; auditoria mínima; sincronização/notificações; regressão de sessão, fila e permissões. Nenhuma executada nesta revisão.

## DEC-COMP-PO-106-001 — aprovação complementar (30/11/2026)
D01–D20 aprovadas pelo PO em chat. Sem autorização de publicação.
| D | Deliberação |
|---|---|
|01|Reconhecer conferência complementar|
|02|Preservar DEC-INT D01–D50|
|03|Reconhecer PC-106-001–005|
|04|Invalidar novos acessos após exclusão definitiva de anexo aprovado|
|05|Interromper transferências em andamento em até cinco segundos após confirmação da exclusão definitiva|
|06|Preservar regras de perda isolada de permissão e revogação de sessão|
|07|Responsabilidade durável do servidor pela limpeza|
|08|Encaminhar retenção de marcadores à #100|
|09|Não ampliar automaticamente RPO zero|
|10|Preservar postergação de RF-SINC-014 e M09|
|11|Preservar CA-MSG-005|
|12|Analisar exclusão de grupos e contas separadamente|
|13|Preservar pendências #32, #58, #96, #97, #98, #100, #105, #114|
|14|Aprovar estrutura dos cinco documentos|
|15|Preparar candidata v2.1.0 e adendo 24, condicionados à conferência histórica|
|16|Complementar cenários sem substituir os 32 anteriores|
|17|Preservar quantitativos oficiais|
|18|Reapresentar documentos para homologação|
|19|Publicação somente com autorização expressa|
|20|Manter #106 aberta até condições de encerramento|

