# Arquitetura técnica — App.cef

**Status:** documento de análise técnica preliminar; depende de revisão da equipe. Atualização de 30/11/2026: o código foi integrado em `app/` pela issue #114. Ver [Integração do código — Issue #114](Integracao-Codigo-Issue-114.md).
**Baseline funcional:** `Docs/Engenharia-de-Requisitos/Baseline_v2.0.0.md`.
**Governança:** alterações de requisitos dependem de aprovação do PO. Este documento não cria nem altera requisitos.

## 1. Evidências e limites da análise

> **Atualização (30/11/2026, issue #114):** a branch oficial é `main` e o código completo fica em `app/`, vindo do histórico rastreável de `apenasralfi/app-cef` (ponta `46f02c9`). As migrations do app estão em `app/supabase/migrations/`. O texto abaixo é mantido como registro histórico da análise de 29/11/2026.

A branch `main` é a referência documental atual. A implementação localizada durante a análise está na branch `import/vercel-source`, que, em 29/11/2026, está divergente de `main`: 49 commits à frente e 57 atrás. Portanto, os componentes abaixo descrevem o snapshot importado, não uma arquitetura já integrada ou aprovada como fonte oficial.

O snapshot contém `app/`, uma aplicação web mobile-first/PWA, `package.json`, `.env.example`, documentação de convenções e componentes React/TypeScript. Não foi possível confirmar migrations SQL, schema do Supabase, policies RLS, workflows de CI ou configuração versionada da Vercel no material inspecionado.

## 2. Stack observada

| Camada | Tecnologia observada | Estado |
|---|---|---|
| Interface | React 19 + TypeScript | Presente na branch importada |
| Build/dev server | Vite 8 | Presente no package.json |
| Rotas | React Router 8 | Dependência e router observados |
| Backend gerenciado | Supabase JS 2 | Dependência e chamadas referenciadas no código |
| Identidade | Supabase Auth | Fluxo referenciado em AuthProvider/authService |
| Dados e tempo real | Supabase | Integração prevista; schema/policies não verificados |
| Hospedagem | Vercel | Deploy descrito no README da aplicação; configuração e vínculo com GitHub precisam ser confirmados |
| Instalação | PWA/service worker | Arquivos públicos de manifest e service worker presentes |

## 3. Visão de componentes

```mermaid
flowchart TD
  U[Usuário mobile / navegador] --> PWA[Frontend React + TypeScript]
  PWA --> ROUTER[React Router]
  ROUTER --> UI[Pages, layouts e componentes]
  UI --> HOOKS[Hooks e estado de sessão]
  HOOKS --> SERVICES[Camada de services]
  SERVICES --> AUTH[Supabase Auth]
  SERVICES --> DB[Supabase Database + RLS]
  SERVICES --> RT[Supabase Realtime]
  SERVICES --> STORAGE[Supabase Storage]
  PWA --> VERCEL[Vercel: build, preview e hospedagem]
  GIT[GitHub: versionamento e PR] --> VERCEL
```

O diagrama representa a arquitetura-alvo compatível com a stack declarada no snapshot. As integrações Database, RLS, Realtime e Storage devem ser confirmadas por migrations, policies e testes antes de serem consideradas implementadas.

## 4. Organização e dependências do frontend

A convenção encontrada em `app/docs/CONVENCOES.md` propõe separação entre:
- `app/`: inicialização, rotas e guards;
- `config/`: leitura centralizada de variáveis de ambiente;
- `components/`, `layouts/` e `pages/`: apresentação;
- `hooks/`: lógica reutilizável;
- `services/`: acesso a Supabase/API, sem JSX;
- `lib/`: clientes de bibliotecas externas;
- `types/`: tipos de domínio.

Regra de dependência documentada: páginas → componentes/hooks → services → lib/config. Páginas não devem acessar o Supabase diretamente.

## 5. Segurança e configuração

- Variáveis observadas: `VITE_APP_NAME`, `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
- Somente chave publishable/anon pode ser entregue ao navegador. Chaves secret/service_role nunca podem ser incluídas no bundle, no Git ou em logs.
- RLS deve ser habilitada e testada em todas as tabelas com dados privados antes de disponibilizar fluxos reais.
- Autorização deve ser aplicada no banco/serviço, não apenas ocultando controles na interface.
- Logout, revogação de sessão e perda de autorização precisam invalidar subscriptions e limpar dados locais/fila conforme a baseline.
- Nenhuma política RLS ou configuração de produção foi considerada validada nesta análise.

## 6. Decisões pendentes de validação

1. PO/equipe confirmarem que `import/vercel-source` é a origem oficial do código a integrar.
2. Comparar e reconciliar os 49 commits exclusivos da branch importada com os 57 commits exclusivos de `main`; não fazer merge automático nem force push.
3. Identificar migrations/schema e policies RLS reais do projeto Supabase.
4. Confirmar ambientes Vercel, branch de produção, previews por PR e variáveis configuradas.
5. Definir e executar pipeline CI com typecheck/build e testes existentes.
6. Revisar o diagrama e as decisões com desenvolvedores, SQA e PO.

## 7. Critérios para considerar a arquitetura validada

- Fonte de código oficial definida e integrada por PR revisado.
- Stack, estrutura e dependências verificadas na branch oficial.
- Modelo de dados, migrations e RLS versionados ou referenciados por evidência verificável.
- Fluxos de autenticação/autorização testados conforme a baseline v2.0.0.
- CI e deploy com evidências de execução.
- Revisão registrada pela equipe.

## 8. Referências

- [Baseline de Requisitos v2.0.0](../Engenharia-de-Requisitos/Baseline_v2.0.0.md)
- [Termo de Encerramento da Engenharia de Requisitos](../Engenharia-de-Requisitos/Termo-de-Encerramento.md)
- [MVP-07 — Plano de Testes](../MVP/07-Plano-de-Testes.md)
- [MVP-08 — Matriz de Rastreabilidade](../MVP/08-Matriz-de-Rastreabilidade.md)
- [README da aplicação](../../app/README.md)
- [Convenções da aplicação](../../app/docs/CONVENCOES.md)
- [Integração do código — Issue #114](Integracao-Codigo-Issue-114.md)
