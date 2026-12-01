# Integração do código da aplicação — Issue #114

**Identificador:** REL-INT-114-002
**Data:** 30/11/2026
**Branch de integração:** `integration/vercel-source` → `main` (Pull Request)
**Branch oficial após o merge:** `main`
**Status:** PR #127 integrado em `main` em 01/12/2026. A integração de código foi concluída; validação de migrations/Supabase, testes funcionais e homologação permanecem acompanhados na issue #114.

Este relatório registra só o que foi verificado. Itens sem evidência ficam marcados como **pendente**. Nenhuma chave, token ou segredo foi copiado para este documento, para commits ou para logs.

## 1. Fonte do código: origem rastreável

A auditoria de #114/#117 tinha dois bloqueios:
1. `import/vercel-source` tinha só 49 arquivos em `app/`, e 12 deles estavam truncados ou corrompidos.
2. O snapshot completo da Vercel (deploy `READY` `dpl_HFvy8uFDb3ok5Hw6vUgAWxrXYUQ1`, 136 arquivos) informava o SHA `dfb4f6f15b83ceca1876b21034cabe6256262a35`, que não existia no GitHub do Asa-3.

O código-fonte foi desenvolvido no repositório **`apenasralfi/app-cef`** (fluxo com branch e PR, PRs #1–#35). As evidências verificadas foram:

| Verificação | Resultado |
|---|---|
| O SHA `dfb4f6f15b83…` existe em `apenasralfi/app-cef`? | **Sim.** É o merge do PR #30, de 27/11/2026. A árvore desse commit tem **136 arquivos**, o mesmo número do snapshot `READY` da Vercel. |
| Os arquivos de `import/vercel-source/app/` vêm desse histórico? | **30 de 49** são idênticos byte a byte (mesmo Git blob SHA) a arquivos do histórico. Os **19** restantes (`package-lock.json`, os 12 arquivos corrompidos listados em #117, `sw.js`, 3 CSS e 2 documentos) têm **exatamente 1.506 bytes** e terminam em bytes inválidos. São cortes do início dos arquivos originais, por exemplo `package-lock.json` com 1.506 de 47.153 bytes. |
| Versão atualmente em produção | `46f02c9132946eb17ecd64a88858fd333a73d79d` (merge do PR #35), 11 commits depois de `dfb4f6f`. |

**Conclusão técnica (para aprovação do PO):** a fonte íntegra e rastreável é o histórico de `apenasralfi/app-cef`, com ponta em `46f02c9`. `import/vercel-source` é uma cópia parcial desse histórico. A quantidade de arquivos não foi usada como critério, conforme DEC-INT-114-002.

## 2. Como a integração foi feita (sem reescrever histórico)

Na branch `integration/vercel-source`, avançada de forma simples (fast-forward) até `main`, sem force push:

1. **Merge de `import/vercel-source`** (`--no-ff`): preserva os 49 commits importados. O merge foi limpo, porque as duas migrations em comum têm o mesmo conteúdo.
2. **Merge de subárvore de `apenasralfi/app-cef@46f02c9` em `app/`**: o histórico completo (83 commits) entra no repositório e os 19 arquivos truncados são substituídos pelas versões íntegras.
3. **Documentação e CI:** este relatório, o workflow `.github/workflows/app-ci.yml` e as atualizações de README, CONTRIBUTING, Arquitetura e Roadmap.

O que fica fora de `app/` e **não muda**: `Docs/` (baseline v2.0.0, PBIs, encerramentos), `README.md` (só ganha uma seção), `CONTRIBUTING.md` (só a linha da branch de referência) e as 7 migrations de `supabase/migrations/`.

## 3. Inventário de diferenças

| Lado | Conteúdo exclusivo | Tratamento |
|---|---|---|
| `main` | Documentação homologada, `CONTRIBUTING.md`, 5 migrations de backend (#26, #27, #52, #97) | Preservado sem alteração |
| `import/vercel-source` | 49 arquivos em `app/` e `LICENSE` | Histórico preservado. Conteúdo de `app/` substituído pela versão íntegra; `LICENSE` mantido |
| `apenasralfi/app-cef` | Aplicação completa (150 arquivos rastreados), 20 migrations do app e scripts de TI | Incorporado em `app/` |
| `recovery/restore-complete-app` (PR #119) | Reconstruções parciais (tokens recriados, lockfile regenerado) | **Não incorporado**: superado pela fonte íntegra. Sugestão: fechar o #119 após a aprovação deste PR |

## 4. Revisão de dependências, configuração e arquivos sensíveis

- Dependências: `react`/`react-dom` 19, `react-router` 8, `@supabase/supabase-js` 2, `vite` 8 e `typescript` 7. O `package-lock.json` é íntegro e o `npm ci` passa.
- Variáveis de ambiente: `VITE_APP_NAME`, `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. O `.env.example` só tem placeholders e `.env*.local` está no `.gitignore`.
- Varredura do histórico completo (todas as branches) em busca de chaves secret/service_role, JWTs, tokens GitHub/Vercel e chaves privadas: **nenhuma ocorrência**.
- A Edge Function `send-push` lê a chave privilegiada só por variável de ambiente do Supabase (`Deno.env`), nunca do código.
- Observação: a migration `20261107180000_notificacoes_push.sql` contém a URL pública do projeto Supabase (endpoint da função). Não é chave nem segredo, e a mesma URL já vai no bundle público do app.

## 5. Build, typecheck e testes (evidência local)

Executado em 30/11/2026 no commit `46f02c9` (idêntico a `app/` desta branch), com Node 26:

| Comando | Resultado |
|---|---|
| `npm ci` | OK: 38 pacotes |
| `npm run typecheck` (`tsc -b`) | OK: sem erros |
| `npm run build` (`tsc -b && vite build`) | OK: só um aviso de tamanho de chunk (>500 kB), que não bloqueia |
| Testes automatizados | **Não existem** no projeto. Pendente: o MVP-07 define a estratégia, mas não há suíte implementada |

O workflow `app-ci.yml` repete `npm ci`, typecheck e build no próprio PR. O resultado fica registrado nos checks do PR.

## 6. Banco de dados: migrations, schema e RLS

Há **dois conjuntos** de migrations, mantidos separados para não alterar a ordem histórica:

- `app/supabase/migrations/`: 20 migrations do app (06/11 a 30/11/2026), que criam o schema, as RLS, o Storage `chat-media`, os grupos, as notificações push, os nomes dos contatos etc.
- `supabase/migrations/`: 7 migrations do time de backend (#26, #27, #52, #97). Elas referenciam funções e tabelas criadas pelas migrations do app (por exemplo `handle_new_user`, `notify_push_on_message`, `is_group_admin`, `conversation_reads`), o que indica que foram escritas sobre o mesmo schema.

**Não verificado neste PR (pendente, com evidência a coletar no Supabase):** quais dessas migrations estão aplicadas no projeto remoto e em que ordem. Este PR não altera o banco.

### Conflitos funcionais encontrados (decisão do PO/TL)

| ID | Conflito | Impacto |
|---|---|---|
| CF-114-01 | `#52` (`20261128182549`) **revoga** `start_direct_conversation` de `authenticated` e cria o fluxo de solicitação e aprovação. O app usa `start_direct_conversation` para abrir conversa individual, e a migration do app `20261130130000` concede de novo a permissão. | Se #52 for aplicada depois, a conversa individual do app falha com `42501`, como já aconteceu em produção. É preciso decidir entre o fluxo do app e o de #52 (#52/#63 e DEC-REC-103-001). |
| CF-114-02 | `#26` (`20261126200721`) redefine a policy "Participantes leem mensagens" (`can_read_message`, histórico de grupo pela entrada mais recente) e `create_group`. As migrations do app têm outras versões dessas regras. | Vale a última versão aplicada. É preciso conferir no banco qual está ativa. |
| CF-114-03 | `#26` (`20261126200634`) revoga todos os privilégios de tabelas de `authenticated` e concede só `SELECT` em 6 tabelas e `INSERT` em `messages`. A tabela `contact_nicknames`, criada depois, depende dos privilégios padrão do Supabase. | Conferir as permissões efetivas de `contact_nicknames`, `app_admins` e `profile_name_changes`. |
| CF-114-04 | `#27` reescreve `search_colleagues`, `get_colleague`, `get_my_profile` e `update_my_profile` com as mesmas assinaturas usadas pelo app. | Conferir se o retorno é compatível com o que a tela espera. |

## 7. Deploy (Vercel)

- O projeto Vercel `app-cef` está ligado a `Asa-3/App.cef`, branch `main`, com Root Directory `.`. Sem `package.json` na raiz, o build de `main` falha com `ENOENT`, e um build com falha **não substitui** a produção.
- Com o código em `app/`, o merge deste PR **não muda a produção por si só**: o build de `main` continua usando a raiz até alguém mudar a configuração.
- Liberação (etapa separada, com aprovação do PO): mudar o Root Directory para `app`, validar o Preview e só depois promover. O código promovido será o mesmo `46f02c9` que já está em produção.
- Nenhuma configuração da Vercel foi alterada e nenhum deploy foi feito por este PR.

## 8. Pendências registradas

1. SHA do merge final: registrar na issue #114 após a aprovação.
2. Evidência do banco remoto (migrations aplicadas e ordem, policies ativas): conflitos CF-114-01 a 04.
3. Testes automatizados e execução dos cenários do MVP-07: não existem.
4. Ajuste do Root Directory na Vercel e validação do Preview: etapa de liberação separada.
5. Fechar ou arquivar o PR #119 e o #116 como superados, por decisão da equipe.

## 9. Atualização — issue #117 (01/12/2026)

- **Commit de integração do PR #127:** `d7e024227451e529480899267891f105cf456222` (merge em `main`).
- **Testes dos fluxos:** o roteiro está em [`app/docs/CHECKLIST-TESTES.md`](../../app/docs/CHECKLIST-TESTES.md), com 47 casos. **Ainda não foi executado**; os resultados devem ser registrados pelo SQA na #117.
- **Compatibilidade com o banco:** o script só de leitura está em [`app/supabase/ti_conferencia_compatibilidade.sql`](../../app/supabase/ti_conferencia_compatibilidade.sql). **O resultado deve ser anexado à #117**; até lá, a compatibilidade não é declarada.
- **Anexos:** em 30/11/2026, `20261130140000_corrigir_abrir_arquivos.sql` foi executado no Supabase. A tabela de diagnóstico mostrou os 5 últimos arquivos (4 PDF e 1 JPG) com `existe_no_espaco = true` e `quem_enviou_consegue_abrir = true`, sem erros.
- **Vercel Preview com Root Directory `app`:** pendente. Precisa de um token de acesso e do fim do limite diário de builds do plano gratuito.


## 9. Retificação pós-merge — 01/12/2026

Esta seção atualiza o estado do relatório após a conclusão do PR #127. As seções anteriores preservam o registro histórico da análise e das pendências existentes antes do merge.

### Integração efetivamente concluída

| Item | Evidência atual |
|---|---|
| PR de integração | [#127](https://github.com/Asa-3/App.cef/pull/127) — merged |
| Branch oficial | `main` |
| Diretório do app | `app/` |
| SHA do merge | `d7e024227451e529480899267891f105cf456222` |
| Aprovações registradas | PO, Tech Lead e SQA |
| CI no PR | App CI aprovado: `npm ci`, typecheck e build |
| Histórico | Preservado por merge; sem force push |
| Documentação | README, arquitetura e roadmap atualizados |

### Evidência posterior de produção

Em consulta posterior, o deployment Vercel de produção da branch `main` no commit `c41793b5f1baea6959b1a84208867293025f1e3c` estava em estado `READY`. Os logs registram `tsc -b && vite build`, transformação de 226 módulos e publicação concluída. O status Vercel do commit estava `success`.

Essa evidência posterior comprova build e publicação da branch principal, mas não substitui Preview dedicado, smoke tests ou testes funcionais de autenticação, autorização, RLS e anexos.

### Pendências técnicas preservadas

1. **Migrations:** o relatório [Validação de integração, schema e RLS do Supabase](Validacao-Integracao-Supabase.md) registra 16 versões remotas, 12 arquivos em `supabase/migrations`, 7 prefixos coincidentes, 9 versões remotas sem arquivo correspondente e 5 arquivos locais sem versão remota. Recuperar SQL original e testar reconstrução isolada antes de qualquer mudança; não editar `schema_migrations` nem reaplicar migrations por aproximação.
2. **RLS e funções:** 13 tabelas públicas observadas com RLS habilitada; 27 funções `SECURITY DEFINER` executáveis por `authenticated` exigem revisão individual e testes negativos com contas distintas. Não revogar permissões em lote.
3. **Autenticação:** a proteção contra senhas vazadas permanece temporariamente desabilitada conforme DEC-INT-PO-148-001, alternativa B (Supabase Free, sem upgrade/custos); o risco residual foi aceito pelo PO. Os controles gratuitos continuam sujeitos a teste.
4. **Testes:** a suíte automatizada e os cenários do MVP-07 ainda precisam ser implementados/executados por DEV/SQA.
5. **Vercel:** produção da `main` está publicada; Preview dedicado e smoke tests ainda precisam de evidência.
6. **Homologação:** aceite técnico/operacional final permanece pendente.

### PRs substituídas

- PR #116: fechada/merged no mesmo SHA da integração #127.
- PR #119: fechada sem merge; recuperação superada pela integração #127.

**Conclusão:** a reconciliação e integração do código previstas na frente principal da #114 foram executadas. A issue permanece aberta para as verificações externas e testes acima, sem declarar como concluídas atividades sem evidência.
