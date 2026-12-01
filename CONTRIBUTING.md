# Contribuição e revisão de código — App.cef

**Status:** proposta do Tech Lead, sujeita à validação da equipe.
**Branch de referência:** `main` (branch oficial). O código da aplicação fica em `app/`; a origem e as pendências da integração estão em [Integracao-Codigo-Issue-114](Docs/Arquitetura/Integracao-Codigo-Issue-114.md) (issue #114).

## 1. Fluxo de contribuição

1. Toda alteração deve estar vinculada a uma issue do repositório.
2. Criar branch a partir da branch oficial atualizada:
   - `feat/issue-<n>-<descricao-curta>` para funcionalidade;
   - `fix/issue-<n>-<descricao-curta>` para correção;
   - `docs/issue-<n>-<descricao-curta>` para documentação;
   - `chore/issue-<n>-<descricao-curta>` para manutenção.
3. Commits pequenos e objetivos, preferencialmente no padrão Conventional Commits: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`.
4. Abrir Pull Request para `main`; não enviar alterações diretamente à branch principal após a adoção do fluxo.
5. Relacionar a issue com `Closes #<n>` somente quando todos os critérios estiverem comprovados.
6. Não fazer force push na branch compartilhada ou principal.

## 2. Conteúdo mínimo do Pull Request

- Issue relacionada e objetivo da alteração.
- Resumo das mudanças e decisões técnicas.
- Requisitos, regras e critérios de aceitação afetados.
- Evidências de execução: typecheck, build, testes e capturas/logs sem dados sensíveis.
- Riscos, limitações e itens não implementados.
- Impacto em banco, RLS, autenticação, variáveis de ambiente e deploy, quando aplicável.

## 3. Revisão

O autor não deve aprovar sozinho uma alteração de risco relevante. O revisor deve verificar:
- aderência à baseline v2.0.0 e ao escopo autorizado pelo PO;
- segurança, autorização no backend/banco e ausência de segredos;
- tratamento de erros, estados de carregamento e conectividade;
- testes suficientes para o comportamento alterado;
- legibilidade, manutenção e ausência de duplicação;
- documentação e rastreabilidade atualizadas.

Alterações em autenticação, RLS, armazenamento, dados pessoais, sessão ou auditoria exigem revisão técnica reforçada e testes negativos.

## 4. Critérios para merge

- Checks obrigatórios configurados para o repositório passam.
- Revisão aprovada por integrante diferente do autor, conforme disponibilidade e política definida pela equipe.
- Conflitos resolvidos sem descartar alterações de terceiros.
- Critérios de aceite verificados e evidências registradas.
- Nenhum segredo ou dado pessoal real adicionado ao repositório.

Enquanto branch protection e CI não estiverem configurados, este documento é uma regra operacional proposta, não uma garantia automatizada.

## 5. Segurança de configuração

- Usar `.env.example` apenas com nomes e valores fictícios.
- Variáveis `VITE_*` são expostas ao bundle do navegador; nunca colocar nelas chaves secretas.
- Chaves `service_role`, tokens, senhas e credenciais nunca devem ser versionados ou enviados em issues/PRs.
- Reportar possível exposição de segredo imediatamente e realizar rotação/revogação pelo serviço responsável.

## 6. Definition of Done

Consultar [Roadmap Técnico](Docs/Gestao/Roadmap-Tecnico.md). Em síntese: PR revisado e integrado, checks aprovados, testes aplicáveis executados, critérios de aceite verificados, evidências vinculadas e rastreabilidade atualizada.
