# Adendo de mudança — R-02 (minuta)
Numeração candidata 24, versão candidata v2.1.0; última referência localizada na baseline: Adendo 23 v2.0.0. Confirmar histórico completo antes de atribuir versão oficial. Não substituir baseline v2.0.0.

## Redação complementar proposta
- PROP-RF-106-001: após confirmação autorizada da exclusão global, invalidar logicamente análise pendente, independentemente da disponibilidade do scanner. Solicitar interrupção física se suportada.
- PROP-RF-106-002: impedir início de novas análises e retentativas do objeto cancelado.
- PROP-RF-106-003: aceitar resultado somente para objeto existente, elegível e versão correspondente; ordenar aprovação e exclusão no servidor. Resultado tardio não restaura conteúdo.
- PROP-RF-106-004: bloquear acesso imediatamente e iniciar limpeza física após confirmação.
- PROP-RF-106-005: retentar limpeza em intervalos de até cinco minutos, prazo regular de 24 horas; registrar incidente se ultrapassado, manter bloqueio e tratamento até eliminação.
- PROP-RF-106-006: exclusão individual de aviso afeta apenas histórico do solicitante, sem cancelar análise compartilhada nem provocar exclusão global automática.
- PROP-RF-106-007: reconciliar exclusões comprovadas antes de disponibilizar objetos recuperados; bloquear acesso quando estado necessário não for confiável. Não estender RPO zero automaticamente.
- PROP-RF-106-008: preservar metadados mínimos autorizados, sem conteúdo, com retenção administrativa vigente; retenção técnica sujeita à #100.

## Classificação proposta
Refinamentos de RF-MSG-005–007, RF-ARQ-006–012/024–025, RF-AVI-007/009/012/016, RF-AUD-004/005 e regras associadas. Não atribuir novos IDs oficiais até reconciliação. Preservar inventários homologados, 19 CON, 412 CEN, M09 postergado, RPO zero vigente, RPO geral 24h, RTO 30min, todas as ressalvas.

## Registro histórico dos pontos submetidos à decisão complementar
1. Definir tratamento de links emitidos e transferências iniciadas se aprovação preceder exclusão; não confundir exclusão do objeto com perda isolada de permissão. Não modificar RF-ARQ-004/005/030 sem aprovação específica.
2. Confirmar limpeza durável independente do cliente e viabilidade dos prazos com Tech Lead; prazo de primeira tentativa ainda sem limite numérico explícito.
3. Definir retenção de marcadores técnicos e reconciliação de backup com #100; não prometer perda zero para exclusões sem decisão específica.
4. Confirmar fronteira MVP: CA-MSG-005 permanece; RF-SINC-014 e M09 não são reincluídos.
5. Exclusão de grupo e conta não são automaticamente abrangidas; registrar impacto para revisão separada.

## Eficácia
Aprovação documental, autorização expressa de publicação, verificação integral, encaminhamento técnico e decisão final de encerramento #106. Nenhuma destas minutas altera o GitHub. Não declarar implementação ou testes concluídos.

## Delta aprovado pela DEC-COMP-PO-106-001
Após confirmação de exclusão definitiva autorizada de anexo aprovado, invalidar novos acessos imediatamente e interromper transferências em andamento em até cinco segundos. Preservar regras de perda isolada de permissão e revogação de sessão. A limpeza é responsabilidade durável do servidor, independente do cliente. Retenção de marcadores técnicos permanece encaminhada à #100; não ampliar RPO zero. Preservar CA-MSG-005, postergação de RF-SINC-014 e M09. Exclusão de grupos e contas exige análise separada. Os pontos históricos acima foram deliberados, mas viabilidade, retenção e implementação permanecem pendentes.
## Controle de versão e inventário
Candidata v2.1.0 em formato delta referenciado à v2.0.0, não baseline integral republicada. Adendo candidato 24. 155 RF, 82 RN, 173 CA funcionais, 12 RNF, 12 CA-NF, 19 CON e 412 CEN (865 elementos); 60 PBI, 121 HU, 648 CA auxiliares e 686 complementares preservados. Oito refinamentos provisórios e 42 cenários complementares separados. Homologação documental, autorização expressa, publicação verificada e encaminhamento técnico precedem decisão final da #106.

