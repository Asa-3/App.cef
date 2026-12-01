# Checklist de testes manuais — App.cef (issue #117)

**Para:** SQA, ou quem for testar no celular.
**Onde:** app publicado (https://app-cef.vercel.app) ou o Preview do PR.
**Como registrar:** preencha a coluna **Resultado** com ✅ (passou), ❌ (falhou) ou ⏭️ (não testado). Em cada ❌, anote o que apareceu e anexe um print na issue. Não coloque senhas nem dados pessoais nos prints.

## Preparação

- **3 contas de teste ativas**, criadas pela TI: **A**, **B** e **C**.
- **2 aparelhos ou navegadores diferentes:** por exemplo, A no celular e B no computador.
- **Um PDF de até 50 MiB e uma foto JPG de até 20 MiB**, além de arquivos acima desses limites para o teste de rejeição.
- **Limite de plataforma:** a organização Supabase está no plano Free, cujo limite global de arquivo é 50 MB. O requisito normativo de PDF até 2 GB permanece não atendido; não alterar plano ou billing sem aprovação.
- **Antes de testar:** rode `supabase/ti_conferencia_compatibilidade.sql` e confirme que tudo aparece como "ok".

**Data:** ____/____/______ | **Responsável:** ______________ | **Versão (commit):** __________ | **Aparelhos:** ______________

## 1. Autenticação

| ID | Passos | Resultado esperado | Resultado |
|---|---|---|---|
| T-AUT-01 | Abrir o app sem estar logado | A tela "Entrar" aparece. Telas internas não abrem pela URL (ex.: `/mensagens` volta para "Entrar"). | |
| T-AUT-02 | Entrar com e-mail e senha corretos de A | Abre "Bem-vindo" (1º acesso) ou o Início | |
| T-AUT-03 | Entrar com senha errada e depois com um e-mail que não existe | Nos dois casos: "E-mail ou senha incorretos" (não revela se o e-mail existe) | |
| T-AUT-04 | "Esqueci minha senha", informar o e-mail e abrir o link recebido | Tela de nova senha. Depois de salvar, entra com a senha nova. | |
| T-AUT-05 | Abrir um link de redefinição já usado ou antigo | "Link inválido", com opção de voltar | |
| T-AUT-06 | Sair do app (Perfil → Sair da conta) e tentar voltar com o botão "voltar" | Não mostra conversas; volta para "Entrar" | |

## 2. Perfil

| ID | Passos | Resultado esperado | Resultado |
|---|---|---|---|
| T-PER-01 | 1º acesso: completar nome e data de nascimento | Salva e vai para o Início; não pede de novo | |
| T-PER-02 | Perfil → Editar meus dados → mudar o recado | O recado novo aparece no perfil de A, visto por B | |
| T-PER-03 | Trocar a foto de perfil (JPG) | A foto aparece para A e para B | |
| T-PER-04 | Ver setor e cargo | Aparecem só para leitura ("atualizados pela equipe de TI") | |
| T-PER-05 | A tenta alterar o próprio nome oficial após concluir o primeiro acesso (pela interface e chamada direta à RPC) | A interface não oferece edição; o servidor rejeita qualquer valor diferente do nome gravado | |

## 3. Pessoas e nomes de contato

| ID | Passos | Resultado esperado | Resultado |
|---|---|---|---|
| T-PES-01 | Pessoas → buscar B pelo nome | B aparece; filtros de setor e cargo funcionam | |
| T-PES-02 | A abre o perfil de B → "Dar nome do contato" → salvar "Beto" | A vê "Beto" na lista, na conversa e na busca | |
| T-PES-03 | Conferir em C | C continua vendo o nome oficial de B (o apelido é só de A) | |
| T-PES-04 | A abre o perfil de B | Não existe ação para alterar o nome oficial de B; somente o titular pode editar os próprios campos permitidos | |
| T-PES-05 | A tenta atribuir um apelido a um perfil desativado | O servidor recusa a operação; nenhum apelido é criado | |

## 4. Conversas individuais

| ID | Passos | Resultado esperado | Resultado |
|---|---|---|---|
| T-CON-01 | A abre o perfil de B → iniciar conversa | A conversa abre sem erro (sem código 42501) | |
| T-CON-02 | A envia texto para B | B recebe **na hora**, sem recarregar | |
| T-CON-03 | B responde | A recebe na hora, na ordem certa | |
| T-CON-04 | A grava e envia um áudio | B ouve o áudio | |
| T-CON-05 | B fica sem ler; A envia 2 mensagens | Na lista de B aparece o contador de não lidas (2); zera ao abrir a conversa | |
| T-CON-06 | Desligar a internet de A e tentar enviar | Aviso de sem conexão; ao religar, volta a funcionar | |
| T-CON-07 | Tocar no nome do colega no topo da conversa | Abre o perfil do colega | |

## 5. Grupos

| ID | Passos | Resultado esperado | Resultado |
|---|---|---|---|
| T-GRU-01 | A cria o grupo "Teste" com B e C | Grupo criado; B e C veem o grupo | |
| T-GRU-02 | Mensagem no grupo | Todos recebem e veem o nome de quem enviou | |
| T-GRU-03 | A (admin do grupo) muda nome, foto e descrição | Muda para todos | |
| T-GRU-04 | B (não admin) tenta editar o grupo | Não consegue | |
| T-GRU-05 | A remove C | C não recebe mais mensagens novas do grupo | |
| T-GRU-06 | A adiciona C de novo | Pela regra da issue #26, C vê só as mensagens depois da nova entrada. Se C vir mensagens antigas, registre como divergência CF-114-02. | |
| T-GRU-07 | B sai do grupo | B some dos participantes; não recebe mais mensagens | |
| T-GRU-08 | A e B observam entrada/saída de participantes sem recarregar; C não participa do grupo | Atualização chega em tempo real apenas aos participantes autorizados | |

## 6. Busca

| ID | Passos | Resultado esperado | Resultado |
|---|---|---|---|
| T-BUS-01 | Buscar uma palavra de uma mensagem enviada | A mensagem aparece com o trecho destacado | |
| T-BUS-02 | Tocar no resultado | Abre a conversa no ponto da mensagem | |
| T-BUS-03 | Buscar pelo nome de uma conversa ou grupo | A conversa aparece | |
| T-BUS-04 | C busca uma palavra de uma conversa só entre A e B | **Não aparece nada** (isolamento) | |

## 7. Anexos (PDF e JPG)

| ID | Passos | Resultado esperado | Resultado |
|---|---|---|---|
| T-ANX-01 | No **celular**: clipe → "Documento PDF" | Abre os arquivos do celular (não só a galeria) | |
| T-ANX-02 | Escolher um PDF de até 50 MiB → confirmar envio | Envia; aparece o cartão com nome e tamanho | |
| T-ANX-03 | B toca no PDF recebido | O PDF abre (sem "Object not found") | |
| T-ANX-04 | Clipe → "Foto JPG" de até 20 MiB → enviar | Envia; B consegue abrir | |
| T-ANX-05 | Enviar PDF acima de 50 MiB e JPG acima de 20 MiB | Mensagem de limite correspondente; nada é enviado | |
| T-ANX-06 | Tentar enviar outro tipo (ex.: .docx) | O app recusa com mensagem clara | |
| T-ANX-07 | C (fora da conversa) tenta abrir o link de um arquivo de A e B | Não abre (acesso negado) | |
| T-ANX-08 | B abre um PDF/JPG enviado antes da migração para `message-attachments` | O arquivo legado em `chat-media` continua abrindo apenas para participantes autorizados | |

## 8. Notificações

| ID | Passos | Resultado esperado | Resultado |
|---|---|---|---|
| T-NOT-01 | Perfil (ou Mensagens) → ativar notificações e aceitar a permissão | Ativa sem erro | |
| T-NOT-02 | App de B fechado; A envia mensagem | B recebe a notificação no aparelho | |
| T-NOT-03 | Tocar na notificação | Abre a conversa certa | |
| T-NOT-04 | Desativar as notificações e repetir T-NOT-02 | B não recebe notificação | |

## 9. Celular e instalação

| ID | Passos | Resultado esperado | Resultado |
|---|---|---|---|
| T-MOB-01 | Instalar o app na tela inicial (Android/iPhone) | Ícone do App.cef; abre em tela cheia | |
| T-MOB-02 | Usar todas as telas em celular pequeno | Nada cortado; botões fáceis de tocar; teclado não cobre o campo de mensagem | |


## 10. Administração e histórico

| ID | Passos | Resultado esperado | Resultado |
|---|---|---|---|
| T-ADM-01 | Conferir a reconciliação de administradores | Usuários ativos anteriormente designados em `app_admins` passam a `profiles.role = 'admin_ti'`; tabela `app_admins` deixa de existir | |
| T-ADM-02 | Testar `is_admin_user()` com Administrador ativo, Funcionário e usuário inativo | Somente o Administrador ativo recebe `true` | |
| T-ADM-03 | Tentar chamar `admin_update_colleague_name` e `is_app_admin` | Funções inexistentes; nenhum usuário consegue alterar nome oficial de terceiros | |
| T-ADM-04 | Administrador e Funcionário consultam `profile_name_changes` | Somente `admin_ti` lê; nenhum usuário autenticado insere, altera ou apaga registros diretamente | |
| T-ADM-05 | Em ambiente descartável, excluir perfil que possui histórico de alteração de nome | Exclusão definitiva é concluída e o histórico permanece com UUIDs e snapshots | |

## Resumo

| Seção | Passou | Falhou | Não testado |
|---|---|---|---|
| 1. Autenticação | | | |
| 2. Perfil | | | |
| 3. Pessoas | | | |
| 4. Conversas | | | |
| 5. Grupos | | | |
| 6. Busca | | | |
| 7. Anexos | | | |
| 8. Notificações | | | |
| 9. Celular | | | |
| 10. Administração e histórico | | | |

**Parecer do SQA:** ________________________________________________
