# Recuperação das telas privadas

Data: 01/12/2026

Este registro acompanha a restauração das telas importadas pelo roteador principal.

## Telas restauradas

- Perfil: consulta/edição dos dados do próprio colaborador e gerenciamento da própria foto.
- Boas-vindas: conclusão do onboarding pelo RPC já existente.
- Diretório: busca de colaboradores e filtros por setor/cargo.
- Perfil de colega: dados de contato disponíveis e início de conversa direta.
- Nova conversa: seleção de colaborador e abertura/criação de conversa direta.
- Novo grupo: seleção de participantes e criação do grupo.
- Busca: consulta de conversas e mensagens pelas RPCs existentes.
- Conversa: carregamento/atualização em tempo real, envio de texto e anexo PDF/JPG.
- Informações do grupo: consulta/edição de nome e descrição, lista de participantes e saída do grupo.
- Adicionar participantes: seleção de colaboradores ainda não integrantes do grupo.

## Limites e validação

As telas utilizam os serviços, RPCs, tipos e componentes já presentes no app. A autorização efetiva permanece no Supabase/RLS; a interface não concede permissões adicionais. Não foram incluídos indicadores de presença/digitação, recibos de leitura novos, preferências individuais de notificação ou papéis de autorização adicionais.

O CI deve validar typecheck e build após esta restauração. A existência das telas no código não substitui testes integrados com Supabase configurado nem homologação funcional. A integração com `main` permanece bloqueada até CI aprovado e revisão técnica da PR.
