# MAP-INT-001 — Mapeamento das intenções dos usuários

Versão 1.0.0 — 30/11/2026 — homologada academicamente com ressalvas pela DEC-HOM-INT-001 (D01–D26).

## Intenções e jornadas

| ID | Ator | Intenção | Escopo | Fluxo principal | Alternativa | Obstáculo / erro |
|---|---|---|---|---|---|---|
| INT-COM-001 | Ambos | Acessar minha conta | MVP | Informar usuário e senha e autenticar | Cinco falhas bloqueiam por um minuto | Credenciais inválidas ou sessão revogada |
| INT-COM-002 | Ambos | Configurar meu primeiro acesso | MVP | Preencher perfil obrigatório e trocar senha inicial | Retomar troca de senha se perfil já salvo | Sem acesso às demais funções antes da conclusão |
| INT-COM-003 | Ambos | Recuperar minha senha | MVP | Solicitar recuperação e usar link válido | Solicitar novo link se expirado | Link único de 15 minutos |
| INT-COM-004 | Ambos | Alterar minha senha | MVP | Solicitar alteração e confirmar por e-mail | Nova solicitação invalida link anterior | Sessões revogadas após alteração |
| INT-COM-005 | Ambos | Gerenciar meu e-mail de recuperação | MVP | Confirmar endereço atual e novo | Reiniciar solicitação se expirar | Ambas confirmações necessárias em 15 minutos |
| INT-COM-006 | Ambos | Transferir meu acesso para outro dispositivo | MVP | Solicitar acesso e confirmar transferência | Manter sessão anterior enquanto pendente | Sessão única após confirmação |
| INT-COM-007 | Ambos | Encerrar minha sessão | MVP | Solicitar logout e confirmar descarte se houver fila | Desistir do logout antes de confirmar | Perda de itens pendentes e limpeza local |
| INT-COM-008 | Ambos | Consultar meu perfil | MVP | Abrir perfil próprio | Consultar dados disponíveis conforme autorização | Sessão inválida |
| INT-COM-009 | Ambos | Editar meu próprio perfil | MVP | Abrir perfil próprio e salvar campos permitidos | Corrigir dados inválidos | Proibida edição de terceiros |
| INT-COM-010 | Ambos | Consultar perfis de colaboradores | MVP | Selecionar colaborador e visualizar perfil | Retornar se indisponível | Sem permissão de editar terceiros |
| INT-COM-011 | Ambos | Localizar colaboradores | MVP | Pesquisar nome parcial entre cadastrados ativos | Refinar termo se nenhum resultado | Usuário não localizado |
| INT-COM-012 | Ambos | Adicionar contatos | MVP | Selecionar usuário ativo e adicionar à lista pessoal | Retornar à pesquisa se indisponível | Duplicidade permanece pendente |
| INT-COM-013 | Ambos | Editar meus contatos | MVP | Selecionar contato e editar apelido local | Corrigir entrada antes de salvar | Não altera perfil do colaborador |
| INT-COM-014 | Ambos | Remover meus contatos | MVP | Selecionar contato e remover da lista | Manter contato se não concluir | Histórico de conversa preservado |
| INT-COM-015 | Ambos | Iniciar uma conversa individual | MVP | Selecionar usuário ativo e iniciar conversa | Acessar sem contato prévio ou aceite | Terceiros não autorizados |
| INT-COM-016 | Ambos | Consultar conversas autorizadas | MVP | Abrir conversa da qual participa | Consultar cache autorizado se offline | Administrador não participante sem acesso |
| INT-COM-017 | Ambos | Participar de conversas em grupo | MVP | Abrir grupo autorizado e interagir | Acesso cessa após remoção | Funcionário não pode sair voluntariamente |
| INT-COM-018 | Ambos | Consultar histórico autorizado de grupos | MVP | Abrir conteúdo desde entrada vigente | Readmissão inicia novo período | Histórico anterior e intervalo de ausência bloqueados |
| INT-COM-019 | Ambos | Enviar mensagens de texto | MVP | Abrir conversa autorizada e enviar texto | Enfileirar offline e enviar ao reconectar | Falha ou perda de autorização |
| INT-COM-020 | Ambos | Receber mensagens | MVP | Acessar mensagem disponibilizada na conversa | Sincronizar ao reconectar | Sem confirmação de leitura |
| INT-COM-021 | Ambos | Excluir minhas mensagens | MVP | Selecionar mensagem própria e excluir para todos | Operação negada se não autorizada | Sem limite temporal e sem edição |
| INT-COM-022 | Ambos | Enviar arquivos autorizados | MVP | Selecionar PDF ou JPEG e submeter à validação e análise | Reenviar manualmente após rejeição ou expiração | PDF 2 GB e JPEG 20 MB, análise pendente indisponível |
| INT-COM-023 | Ambos | Baixar arquivos autorizados | MVP | Solicitar link autorizado e baixar integralmente | Reiniciar do primeiro byte com novo link se interrompido | Link 5 min, falta de espaço ou revogação |
| INT-COM-024 | Ambos | Reenviar mensagens após falhas | MVP | Retomar manualmente fila após três tentativas automáticas | Reconectar e processar em ordem sem duplicar | Política de falha definitiva permanece pendente |
| INT-COM-025 | Ambos | Receber notificações de mensagens | MVP | Receber push e abrir conteúdo autorizado | Consultar conversa sem push | Permissões do sistema operacional ou rede |
| INT-COM-026 | Ambos | Consultar conteúdo disponível offline | MVP | Abrir dados previamente carregados e autorizados | Sincronizar quando conexão retornar | Cache ausente ou sessão revogada |
| INT-COM-027 | Ambos | Atualizar meu histórico de comunicação | MVP | Sincronizar histórico autorizado com servidor | Preservar dados exibidos em falha e tentar novamente | Conexão instável ou revogação |
| INT-COM-028 | Ambos | Consultar avisos recebidos | Postergado | Abrir histórico cronológico e carregar 20 por vez | Consultar registros carregados offline | Falha de sincronização, sem busca ou filtros |
| INT-COM-029 | Ambos | Remover avisos do meu histórico | Postergado | Excluir aviso do próprio histórico | Manter aviso se operação não concluída | Não equivale à exclusão global |
| INT-COM-030 | Ambos | Receber notificações de avisos | Postergado | Receber push de novo aviso destinado ao usuário | Consultar histórico mesmo sem push | Edição não gera novo push |
| INT-ADM-001 | Administrador | Criar contas de usuários | MVP | Administrador define usuário e senha inicial | Corrigir dados inválidos | Login deve ser distinto de conta excluída |
| INT-ADM-002 | Administrador | Excluir contas de Funcionários desligados | MVP | Administrador exclui conta de Funcionário | Negar operação sem autorização | Exclusão definitiva, histórico e autoria preservados |
| INT-ADM-003 | Administrador | Cadastrar novamente um Funcionário desligado | MVP | Criar nova conta com novo login | Reutilizar nome sem reutilizar identidade | Não recuperar conta excluída |
| INT-ADM-004 | Administrador | Criar grupos | MVP | Administrador cria grupo | Corrigir dados inválidos | Funcionário não autorizado |
| INT-ADM-005 | Administrador | Administrar grupos existentes | MVP | Administrador seleciona grupo e gerencia recursos permitidos | Negar ação não autorizada | Gestão não implica acesso ao conteúdo |
| INT-ADM-006 | Administrador | Adicionar integrantes | MVP | Selecionar usuário e incluir no grupo | Readmissão inicia novo período | Sem acesso ao histórico anterior |
| INT-ADM-007 | Administrador | Remover integrantes | MVP | Selecionar integrante e remover | Bloquear acesso futuro do removido | Fila pendente e cache sujeitos a regras e lacunas vigentes |
| INT-ADM-008 | Administrador | Readmitir integrantes | MVP | Adicionar novamente integrante removido | Consultar somente conteúdo desde nova entrada | Sem recuperar histórico anterior |
| INT-ADM-009 | Administrador | Excluir grupos | MVP | Confirmar exclusão administrativa do grupo | Desistir antes da confirmação | Exclusão irreversível de histórico e anexos, concorrência pendente |
| INT-ADM-010 | Administrador | Excluir mensagens em conversas autorizadas | MVP | Administrador exclui mensagem em conversa já autorizada | Negar acesso a conversa de terceiros | Não amplia permissão de consulta |
| INT-ADM-011 | Administrador | Consultar registros de auditoria | MVP | Abrir auditoria no aplicativo | Consultar registros disponíveis dentro da retenção | Sem conteúdo de mensagens ou exportação |
| INT-ADM-012 | Administrador | Filtrar registros de auditoria | MVP | Selecionar período, tipo ou responsável | Ajustar filtros sem resultados | Somente Administrador, retenção de um ano |
| INT-ADM-013 | Administrador | Enviar avisos e lembretes | Postergado | Selecionar destinatários e enviar texto até 2000 caracteres ou um anexo autorizado | Preservar dados após falha para tentativa manual | Internet obrigatória, não vazio, sem agendamento |
| INT-ADM-014 | Administrador | Consultar avisos enviados | Postergado | Abrir lista de todos os avisos enviados por administradores | Consultar registros carregados offline | Somente autor pode editar ou excluir globalmente |
| INT-ADM-015 | Administrador | Editar avisos de minha autoria | Postergado | Autor altera conteúdo online e salva | Preservar alterações em conflito e consultar versão atual | Destinatários fixos, sem novo push, exclusão concorrente impede salvar |
| INT-ADM-016 | Administrador | Excluir globalmente avisos de minha autoria | Postergado | Autor confirma exclusão global online | Desistir antes da confirmação | Irreversível, sem edição ou exclusão por outro administrador |

## Regras transversais
Autorização no servidor e sessão válida prevalecem. Revogação bloqueia novas operações imediatamente; transferência ativa cessa em até 5 s da revogação efetiva; estado não confiável: detecção até 2 s e interrupção até 5 s após detecção (total até 7 s), conforme baseline. Links residuais somente nas condições normativas de perda isolada de permissão. Análise antimalware a cada 5 min por até 24 h, sem liberar pendentes. Fila de mensagens distinta da análise de anexos. Não resolver lacunas de concorrência, cache, recuperação ou LGPD por inferência. Fluxos são conceituais, não especificações de interface nem evidência de pesquisa com usuários.

## Condicionantes
Baseline v2.0.0 prevalece. Preservar 155 RF, 12 RNF, 60 PBIs, 12 épicos, 412 CEN, 19 CON, 121 HU (99 MVP e 22 postergadas), 646 CA históricos e 648 aceitos academicamente, 686 critérios acadêmicos, 140 LR-HU, seis diagramas e 43 casos de uso registrados. RPO geral 24 h, específico zero, RTO 30 min. M09 e dependências exclusivas postergados. Preservar todas as decisões, lacunas e ressalvas anteriores, inclusive INC-DOC-003/004/005, LR-AUT-101 e vinculadas, LR-AUT-138/154, AUD-164-002 e issues #100/#101/#105/#106. Não introduzir requisitos nem declarar testes executados.

## Fontes
[Baseline v2.0.0](https://github.com/Asa-3/App.cef/blob/main/Docs/Engenharia-de-Requisitos/Baseline_v2.0.0.md); [MVP-02](https://github.com/Asa-3/App.cef/blob/main/Docs/MVP/02-Escopo.md); [MVP-05](https://github.com/Asa-3/App.cef/blob/main/Docs/MVP/05-Product-Backlog.md); [MVP-07](https://github.com/Asa-3/App.cef/blob/main/Docs/MVP/07-Plano-de-Testes.md); [CAT-HU-001](https://github.com/Asa-3/App.cef/blob/main/Docs/Engenharia-de-Requisitos/Historias-de-Usuario/CAT-HU-001_v1.0.0.md); [UML](https://github.com/Asa-3/App.cef/blob/main/Docs/Modelagem-UML/README.md).

## Registro de homologação
DEC-HOM-INT-001 — Alternativa B, D01–D26 aprovadas em 30/11/2026. Preservadas todas as condicionantes e ressalvas anteriores, inclusive RPO específico zero e postergação integral do M09. Não constitui validação prática nem cobertura normativa individual integral.
