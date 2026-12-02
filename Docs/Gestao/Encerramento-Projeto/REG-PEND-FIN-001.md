# REG-PEND-FIN-001 — Pendências e ressalvas finais

Data: 02/12/2026. Projeto App.Cef — UNIFACS. Versão 1.0. DEC-HOM-FIN-PROJ-001 aprovada expressamente pelo PO; [DEC-INT-FIN-PROJ-001 v1.1](DEC-INT-FIN-PROJ-001.md), alternativa C, integrada pela [PR #164](https://github.com/Asa-3/App.cef/pull/164). Preservam-se baseline v2.0.0, candidato v2.4.0 Adendo 27, 155 RF, 12 RNF, 60 PBIs, 12 épicos, 412 CEN oficiais e 326 complementares anteriormente registrados (separados), M09 e RF-SINC-014 postergados, RPO geral 24 h e específico zero para efeitos críticos definidos, RTO 30 min, disponibilidade 99,9%, auditoria 1 ano, prazo 10/12/2026, Vercel Hobby e Supabase Free sem custos. Todos os aceites anteriores permanecem restritos ao escopo original. Nenhum novo teste, SQL, deploy ou aceite técnico/operacional é declarado. Não há autorização de fechamento automático de issues/PRs.

## Achados (não resolvidos por encerramento acadêmico)
- AUD-FIN-001: PDF experimental 50 MiB versus 2 GB.
- AUD-FIN-002: Antimalware ausente no escopo experimental.
- AUD-FIN-003: Remoção física de anexos não comprovada.
- AUD-FIN-004: Reconciliação de migrations parcial.
- AUD-FIN-005: Regra antiga de saída de grupos registrada como ativa.
- AUD-FIN-006: 25 testes LG/RV/PW não executados.
- AUD-FIN-007: Ambiente descartável indisponível conforme equipe.
- AUD-FIN-008: Lint ausente.
- AUD-FIN-009: Suíte automatizada não localizada.
- AUD-FIN-010: Consulta à proteção main HTTP 403 conforme equipe.
- AUD-FIN-011: Matriz de permissões parcial.
- AUD-FIN-012: Auth servidor não integralmente comprovado.
- AUD-FIN-013: Três RPCs fora do escopo ainda executáveis conforme equipe.
- AUD-FIN-014: Preview de commit anterior não comprova HEAD atual.
- AUD-FIN-015: Push não comprovado.
- AUD-FIN-016: Desempenho 1 s/100 simultâneos não comprovado.
- AUD-FIN-017: Pendências #57/#61 transferidas à #117.
- AUD-FIN-018: Encerramentos administrativos não equivalem a aceite funcional.
## Issues
- [#7](https://github.com/Asa-3/App.cef/issues/7): Push.
- [#8](https://github.com/Asa-3/App.cef/issues/8): Auth e primeiro acesso.
- [#9](https://github.com/Asa-3/App.cef/issues/9): Realtime e desempenho.
- [#90](https://github.com/Asa-3/App.cef/issues/90): Auth e autorização.
- [#91](https://github.com/Asa-3/App.cef/issues/91): CI, lint e testes.
- [#117](https://github.com/Asa-3/App.cef/issues/117): Recuperação, perfis, contatos e validação.
- [#146](https://github.com/Asa-3/App.cef/issues/146): Segurança Supabase.
- [#54](https://github.com/Asa-3/App.cef/issues/54): Presença/digitação — evolução futura.
- [#56](https://github.com/Asa-3/App.cef/issues/56): Busca global — evolução futura.
- [#96](https://github.com/Asa-3/App.cef/issues/96): M09 — encerramento documental, implementação postergada.
## PRs
- [#109](https://github.com/Asa-3/App.cef/pull/109): Anexos experimentais.
- [#110](https://github.com/Asa-3/App.cef/pull/110): Backend, alterações solicitadas pelo PO.
- [#154](https://github.com/Asa-3/App.cef/pull/154): Exclusão e worker pendente.
- [#155](https://github.com/Asa-3/App.cef/pull/155): Persistência auxiliar, testes pendentes.
- [#157](https://github.com/Asa-3/App.cef/pull/157): Reconciliação documental condicionada.
- [#159](https://github.com/Asa-3/App.cef/pull/159): Migration proposta, execução não homologada.
- [#160](https://github.com/Asa-3/App.cef/pull/160): Segurança, 25 testes pendentes.
- [#161](https://github.com/Asa-3/App.cef/pull/161): Preservação histórica.
- [#162](https://github.com/Asa-3/App.cef/pull/162): Auditoria RNF.
- [#163](https://github.com/Asa-3/App.cef/pull/163): Pacote reconstruído e DoD.
## Responsabilidades de continuidade propostas
Tech Lead/Backend: migrations, Auth, grants, RLS, Storage, segurança e ambientes; DEV: integração, lint, testes automatizados e fluxos funcionais; SQA: evidências, regressão e testes autenticados; UX/UI: interface; PO: rastreabilidade, decisões e aceites de domínio; administrador GitHub: proteção da main. Não são novas atribuições formalmente aceitas. Preservar #114/#121 como referências não reconsultadas, critérios históricos, EV e encaminhamentos anteriores. Nenhuma pendência é dispensada normativamente.
