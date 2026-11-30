# Backlog do produto: App.cef

> Proposta inicial do PO. A prioridade é validada pelo Gestor de Tecnologia a cada sprint.
> Status: ✅ feito · 🔄 em andamento · ⏳ a fazer

## Sprint 0: Fundação
| # | História | Status |
|---|---|---|
| 0.1 | Estrutura do frontend (pastas, rotas, layout mobile, estados de carregamento/erro/vazio) | ✅ |
| 0.2 | Ligação com o Supabase (URL + chave publishable) | ✅ |
| 0.3 | Repositório no GitHub (github.com/apenasralfi/app-cef) | ✅ |
| 0.4 | Publicação na Vercel (conta do PO), em https://app-cef.vercel.app. Falta ligar o deploy automático ao GitHub | 🔄 |

## Sprint 1: Acesso
| # | História | Status |
|---|---|---|
| 1.1 | Telas de autenticação: login, recuperar acesso, criar senha (convite/recuperação), sessão persistente e rotas protegidas | ✅ em produção (PR #1) |
| 1.2 | Tabelas de colaboradores e auditoria (RLS) | ⏳ |
| 1.3 | Painel da TI: cadastrar e desativar colaboradores | ⏳ |
| 1.4 | Perfil do colaborador: nome, idade (pela data de nascimento), setor, cargo e telefone; saudação pelo nome | ✅ em produção |
| 1.5 | Foto de perfil e recado, editados pelo colaborador | ✅ em produção |
| 1.6 | Boas-vindas no primeiro acesso: perguntas do perfil uma única vez | ✅ em produção |
| 1.7 | Diretório: localizar colaboradores, ver o perfil e iniciar conversa | ✅ em produção |
| 1.8 | Busca por nome com filtros de setor e cargo no diretório | ✅ em produção (filtros aparecem após rodar o script 20261107140000) |
| 1.9 | Barra de pesquisa na aba Mensagens: achar pessoas e conversas | ✅ em produção |
| 1.10 | Administradores do app (definidos pela TI) mudam o nome oficial dos colegas no perfil; todos veem o nome novo e cada troca fica registrada | 🔄 em revisão (script 20261127150000) |
| 1.11 | Nome do contato: cada pessoa dá o nome que quiser aos colegas (só ela vê) e ele aparece nas conversas, listas, busca, grupos e avisos; nome de grupo continua só com os administradores do grupo | 🔄 em revisão (script 20261130120000) |

## Sprint 2: Busca
| # | História | Status |
|---|---|---|
| 2.1 | Busca de conversas e mensagens, com resultados por conversa e abertura no ponto da mensagem | ✅ em produção (PR #2) |
| 2.2 | Base de dados de conversas e mensagens com RLS (pré-requisito da busca) | ✅ migração aplicada no Supabase |
| 2.3 | Tela de conversa: leitura e envio de mensagens | ✅ em produção |

## Sprint 3: Tempo real
| # | História | Status |
|---|---|---|
| 3.1 | Mensagens em tempo real: assinatura, sem duplicadas, encerramento, recuperação após reconexão e aviso de conexão | ✅ em produção |
| 3.2 | Lista de conversas (aba Mensagens) atualizada em tempo real | ✅ em produção |
| 3.3 | Lista de conversas: não lidas em destaque (contador), foto do contato, busca por participantes | ✅ em produção |

## Sprint 4: Grupos
| # | História | Status |
|---|---|---|
| 4.1 | Criar grupo (escolher participantes e nome) e gerenciar participantes: adicionar, remover, administradores, renomear e sair | ✅ em produção |
| 4.2 | Avisos no grupo ("Fulano adicionou Ciclano", "Fulano saiu") | ⏳ |
| 4.3 | Dados do grupo: nome, descrição e foto (só administradores editam) | ✅ em produção |
| 4.4 | Grupos por setor (criados automaticamente) | ⏳ |

## Sprint 5: Notificações
| # | História | Status |
|---|---|---|
| 5.1 | Com o app aberto: contador de não lidas na aba Mensagens, aviso no topo da tela, número na aba do navegador e no ícone do app | 🔄 em revisão |
| 5.2 | Com o app fechado: notificações push (Android, computador; iPhone com o app instalado na tela inicial) | ✅ em produção |
| 5.3 | Aviso de atividade: "você foi adicionado a um grupo" (aviso no topo ou notificação do sistema com o app aberto) | 🔄 em revisão (script 20261119120000) |
| 5.4 | Confirmação de envio, entrega e leitura com listras no balão | ❌ retirado (script 20261127140000; o aviso de "adicionado ao grupo" continua) |

## Sprint 6: Mídia
| # | História | Status |
|---|---|---|
| 6.1 | Enviar foto na conversa | ❌ retirado (script 20261127120000; fotos já enviadas continuam visíveis) |
| 6.2 | Enviar áudio na conversa (tocar no microfone, gravar até 5 min, enviar ou descartar; player com play/pausa e progresso) | 🔄 em revisão (script 20261109120000) |
| 6.3 | Legenda na foto | ❌ retirado |
| 6.4 | Enviar arquivo JPG ou PDF na conversa (clipe 📎, até 15 MB, confirmação antes de enviar, cartão com nome e tamanho que abre o arquivo) | 🔄 em revisão (script 20261127130000) |
| 6.5 | Enviar planilhas e outros documentos | ⏳ |

## Épicos propostos (ordem sugerida)
1. **Acesso:** login (sem autocadastro), perfil com nome, foto, setor e cargo, e painel da TI para cadastrar e desativar colaboradores.
2. **Conversas 1:1:** lista de conversas, tela de chat, envio e recebimento em tempo real.
3. **Status da mensagem:** enviada (1 listra), entregue (2 listras), lida (3 listras azuis): feito na história 5.4. Falta o "digitando...".
4. **Grupos:** criar grupo, administradores, grupos por setor.
5. **Mídia:** fotos, documentos e áudio (Supabase Storage).
6. **Comunicados:** canal oficial da empresa em que só pessoas autorizadas publicam.
7. **Notificações push:** avisar sobre nova mensagem com o app fechado (PWA).
8. **Busca:** buscar conversas, contatos e mensagens. (adiantada para a Sprint 2)
9. **Compliance:** retenção, exclusão lógica e consulta da trilha de auditoria.

## Decisões tomadas (Gestor de Tecnologia, 2026-11-06)
| # | Decisão | Impacto no produto |
|---|---|---|
| D1 | **A TI cadastra cada colaborador.** Não existe autocadastro. | Tela de login sem "Criar conta". Painel admin (perfil `admin_ti`) para cadastrar, editar e desativar pessoas. A criação de usuários roda numa Supabase Edge Function, porque a chave secreta nunca vai para o app. |
| D2 | **Há exigência de retenção e auditoria (LGPD/compliance).** | Mensagens não são apagadas de verdade: "apagar" só oculta para os usuários (exclusão lógica). Tabela de auditoria para login, cadastro, desativação e acesso a dados. Colaborador desativado perde o acesso, mas o histórico dele fica guardado. |
| D3 | **Sem integração com sistemas existentes.** | O Supabase é a fonte única de usuários e dados. Login por e-mail e senha do próprio Supabase Auth. |

## Decisões pendentes (com o Gestor)
- Por quanto tempo as mensagens devem ser guardadas (ex.: 5 anos)? Depois disso, apagar ou arquivar?
- Quem pode consultar a auditoria: só a TI, ou também o Jurídico/RH?
- O primeiro acesso usa senha provisória definida pela TI ou convite por e-mail?
