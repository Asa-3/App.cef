# Diretrizes para uso de IA no desenvolvimento — App.cef

**Status:** proposta do Tech Lead, sujeita à validação da equipe.
**Aplicação:** atividades acadêmicas de análise, documentação, implementação e testes do App.cef.

## 1. Princípio

Ferramentas de IA podem apoiar decomposição de tarefas, explicação de código, geração de rascunhos, testes e documentação. A responsabilidade pela solução, segurança, correção e aderência aos requisitos permanece com a pessoa que submete a alteração.

## 2. Fluxo obrigatório

1. Vincular a atividade a uma issue e identificar os requisitos/CA relacionados.
2. Fornecer à ferramenta somente contexto necessário e não sensível.
3. Revisar criticamente toda sugestão: lógica, dependências, compatibilidade, segurança, licenças e aderência à baseline.
4. Executar typecheck, build, testes e verificações aplicáveis.
5. Revisar manualmente diffs, efeitos colaterais e tratamento de erros.
6. Registrar no PR o uso relevante de geração assistida, limitações conhecidas e verificações realizadas.
7. Submeter o código ao mesmo processo de revisão exigido para código escrito manualmente.

## 3. Dados proibidos

Nunca inserir em prompts, arquivos de contexto ou ferramentas externas:
- senhas, tokens, chaves Supabase secret/service_role ou credenciais;
- dados pessoais reais de funcionários, clientes ou usuários;
- conteúdo privado de conversas, anexos ou logs identificáveis;
- variáveis de ambiente reais ou dumps de produção.

Usar dados fictícios ou anonimizados. A chave publishable/anon do frontend não substitui a necessidade de RLS e autorização no backend.

## 4. Regras de qualidade

- Não aceitar código gerado sem compreender seu funcionamento.
- Não inventar requisitos, papéis, permissões, endpoints ou regras de negócio.
- Não alterar a baseline homologada sem solicitação e aprovação formal do PO.
- Não declarar testes aprovados se apenas foram escritos ou simulados; registrar execução e resultado.
- Não remover validações, RLS, tratamento de erros ou controles para fazer o build passar.
- Não colar grandes blocos de código sem revisar dependências, manutenção e impacto.

## 5. Revisão e rastreabilidade

O PR deve apontar issue, requisitos, critérios de aceite, testes executados e evidências. O revisor deve avaliar código gerado por IA com o mesmo rigor aplicado a qualquer contribuição. A autoria e a responsabilidade acadêmica pelo conteúdo submetido continuam sendo da equipe.

## 6. Referências

- [Baseline v2.0.0](../Engenharia-de-Requisitos/Baseline_v2.0.0.md)
- [MVP-07 — Plano de Testes](../MVP/07-Plano-de-Testes.md)
- [MVP-08 — Matriz de Rastreabilidade](../MVP/08-Matriz-de-Rastreabilidade.md)
- [Contribuição e revisão de código](../../CONTRIBUTING.md)
