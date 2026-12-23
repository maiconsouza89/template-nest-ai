# Rodada 01 de 05-limpar-organizacoes

## Veredito

- CA-16: atendido
- CA-17: atendido

## Achados

Nenhum.

O que foi conferido no commit `f9624494`:

- **CA-16.** O `playwright test --list` da área dá 174 testes na base e 132 no commit. Os 42 que saíram são os 42 de `evidence/removed.md`; o único nome novo é o do teste que ganhou o `CA-04`. As 39 quebras do Vitest e as 6 do e2e foram reaplicadas numa cópia descartável do commit (`evidence/support/replay-breaks.py`): em toda linha da tabela, falhou o teste citado como a prova que fica. Sem quebra, as mesmas provas passam. Os 132 e2e da área passam.
- **CA-17.** Os dois `actions.spec.ts` passam (18 testes). O verificador quebrou, um a um, 20 pontos das duas ações (`evidence/support/mutate-actions.py`), e cada quebra fez falhar ao menos um teste. No navegador, aceitar o convite, ter o convite recusado e trocar a organização também passam.
- **Contrato.** A task não expõe contrato.
- **Limites.** Em `apps/web/src/`, só mudam arquivos `*.spec.*`. Nenhum `skip`, retry ou asserção mais fraca; nenhuma leitura do axe saiu; nenhuma ação ⚠️; cada formulário mantém um erro no e2e.
- **Checks.** Todos passam, sem o cache do Turborepo: lint, build, `test` (223 da API e 1233 do web), `test:int` (108) e `test:e2e` (309 da API e 566 do web). O `pnpm lint:docs` também passa.

## Observações de convenção

- **Duas funções de `support.ts` ficaram sem uso:** `limitInvitationPreviews()` e `limitNextOrganizationCreation()` (`apps/web/test/e2e/support.ts`, linhas 411 e 463). O `task.md` diz que a função de apoio sem uso sai, e o `breakdown.md` (Recursos compartilhados) deixa a limpeza tirá-la; o passo 5 do `plan.md` diz que `support.ts` não muda. O implementador seguiu o plano e avisou, e por isso não reprova. Falta o orquestrador decidir quando elas saem, junto com a citação delas em `docs/web/reference/testes.md`, linha 112.
- **IDs de cenários antigos que saíram com o teste:** a prova que fica não ganhou o ID em `CA-05` e `CA-10` de `active-organization*`, `CA-07` de `active-organization-switch`, `CA-05` de `organization-switcher` e `CA-06` e `CA-10` de `organization-create`. O `CA-04` e o `CA-09` ganharam. O `breakdown.md` pede que o ID continue no teste que fica, quando ele prova aquele cenário; a tabela de `removed.md` ainda faz a ligação.
- **O 400 do aceite usa um cliente montado no teste**, e não a API falsa, como `docs/web/reference/testes.md` (Server Actions) descreve. A API falsa responde 422 a todo token que não conhece, e o comentário do teste diz isso.
- **`organization-transfer.e2e-spec.ts`:** `confirm` e `refusal` trocaram de lugar sem necessidade; só aumenta o diff.
- **Ainda por fazer, do orquestrador (passo 9 do plano):** pôr a tabela de `removed.md` no corpo do pull request, que o CA-16 cita, e medir o CI. Aqui só a tabela foi conferida.
