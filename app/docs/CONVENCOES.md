# Convenções do App.cef (frontend)

## Estrutura de pastas

```
src/
  app/           App, rotas (routes.ts) e configuração do roteador (router.tsx)
  config/        env.ts: ÚNICO lugar que lê variáveis de ambiente
  lib/           Clientes de bibliotecas externas (supabase.ts)
  services/      Funções que falam com o Supabase/API. Nada de JSX aqui.
  hooks/         Hooks reutilizáveis (useAsync, useAuth, ...)
  layouts/       Estruturas de tela (MainLayout: cabeçalho + navegação inferior)
  pages/         Uma pasta por tela, ligada a uma rota
  components/
    feedback/    LoadingState, ErrorState, EmptyState
    ui/          Peças visuais genéricas (Button, Input, Card, ...)
  styles/        tokens.css (cores, espaços) e global.css
  types/         Tipos compartilhados do domínio
```

Regra de dependência: `pages → components/hooks → services → lib/config`.
Uma página nunca chama o Supabase direto; ela usa um service.

## Nomenclatura

| O quê | Padrão | Exemplo |
|---|---|---|
| Componente / página | PascalCase, sufixo `Page` em telas | `MessageCard.tsx`, `MessagesPage.tsx` |
| Estilo do componente | mesmo nome + `.module.css` | `MessageCard.module.css` |
| Hook | camelCase com `use` | `useMessages.ts` |
| Service | camelCase com sufixo `Service` | `messageService.ts` |
| Função de service | verbo + recurso | `listMessages`, `sendMessage` |
| Tipo | PascalCase, sem prefixo `I` | `Message`, `Employee` |
| Constante global | UPPER_SNAKE_CASE | `ROUTES`, `NAV_ITEMS` |
| Rota (URL) | português, minúsculo, com hífen | `/mensagens`, `/meu-perfil` |

- Exports nomeados (`export function X`), sem `export default`.
- Imports internos usam o alias `@/` (ex.: `@/components/feedback`).
- Textos da interface em português; código (variáveis, funções) em inglês.

## Mobile first

- Escreva o CSS para celular primeiro; use `@media (min-width: ...)` só para telas maiores.
- Área de toque mínima: `var(--tap-target)` (44px).
- Use sempre os tokens de `styles/tokens.css` em vez de cores e tamanhos soltos.
- Respeite `env(safe-area-inset-*)` em elementos fixos (iPhone com notch).

## Estados de tela

Toda tela que busca dados trata os 3 estados com os componentes compartilhados:

```tsx
const { data, error, isLoading, reload } = useAsync(listMessages);

if (isLoading) return <LoadingState />;
if (error) return <ErrorState error={error} onRetry={reload} />;
if (!data?.length) return <EmptyState title="Nenhuma mensagem" />;
return <MessageList items={data} />;
```

## Nova tela (passo a passo)

1. Criar `src/pages/NomeDaTela/NomeDaTelaPage.tsx`.
2. Adicionar o caminho em `src/app/routes.ts`.
3. Registrar a rota em `src/app/router.tsx`.
4. Se aparecer na barra inferior, adicionar em `NAV_ITEMS` no `MainLayout`.
