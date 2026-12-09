# Relatório de `05-convidar`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `2a8efd5ba6f8ea2922b74f31e1a6b29a7b8a43c3`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-21 | Convidar | `apps/web/test/e2e/organization-invitations.e2e-spec.ts` › "CA-21: invites"; `invite-answer.spec.ts`, `invite.api.spec.ts` | atendido | `evidence/CA-21-01.md`, `evidence/CA-21-02.md`, `evidence/CA-21-03.md` |
| CA-22 | Recusar convite para quem já é membro | `apps/web/test/e2e/organization-invitations.e2e-spec.ts` › "CA-22: refuses a member"; `invite-answer.spec.ts`, `invite.api.spec.ts` (409) | atendido | `evidence/CA-22-01.md`, `evidence/CA-22-02.md`, `evidence/CA-22-03.md`, `evidence/CA-22-04.md` |
| CA-23 | Falha no envio do convite | `apps/web/test/e2e/organization-invitations.e2e-spec.ts` › "CA-23: tells the email failed"; `invite-answer.spec.ts`, `invite.api.spec.ts` (503) | atendido | `evidence/CA-23-01.md`, `evidence/CA-23-02.md`, `evidence/CA-23-03.md` |
| CA-24 | Listar os convites pendentes | `apps/web/test/e2e/organization-invitations.e2e-spec.ts` › "CA-24: lists the pending invitations"; `organization-invitations-view.spec.tsx`, `list-invitations.api.spec.ts` | atendido | `evidence/CA-24-01.md`, `evidence/CA-24-02.md`, `evidence/CA-24-03.md` |
| CA-25 | Paginar os convites | `apps/web/test/e2e/organization-invitations.e2e-spec.ts` › "CA-25: pages the invitations"; `organization-invitations-view.spec.tsx`, `list-invitations.api.spec.ts` | atendido | `evidence/CA-25-01.md`, `evidence/CA-25-02.md`, `evidence/CA-25-03.md`, `evidence/CA-25-04.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree, no commit `2a8efd5`:

- `pnpm lint`: passa (oxlint, tsc, regras de arquitetura, Prettier). Refeito sem cache com `turbo run lint check-types lint:arch build test --force`: 10/10 tarefas, saída 0.
- `pnpm build`: passa (no mesmo `--force`).
- `pnpm test`: passa; web 34 arquivos, 218 testes; API 11 arquivos, 97 testes.
- `pnpm test:int`: passa; 9 arquivos, 59 testes, sem cache.
- `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e`: passa; API 164 testes, web 139 (os 8 de `organization-invitations.e2e-spec.ts` incluídos), com os servidores desta worktree em 3901/4901.
- `pnpm generate`: não muda nada.

## Desvios do contrato ou do plano

- CA-24 no e2e usa `expiresAt` em 2099 (afirma "vence em 15/12/2099"), não o `2026-12-15` do plano: a API deixa de listar convites vencidos e a data do cenário passa em 15/12/2026. A data literal é afirmada no teste da view e foi conferida na tela (`evidence/CA-24-02.md`, `CA-24-03.md`).
- CA-22 cria a organização com bia como membro por `createOrganization` (`POST /__organizations`), em vez do controle de membros de `04-remover` que o plano citava.
- `organization-problems.ts` criado como stub do contrato de `03-renomear` (textos iguais aos do contrato, mais `already_member` e `email_delivery_failed`), com um `refusedState(problem, values, fieldMessages, fields)` que o contrato não descreve.
- `refresh()` também depois do 503, para a lista refletir o convite anterior que a API descartou.

## Observações de convenção

- O seletor `invitationRows` do e2e conta todo `listitem` da seção, inclusive os links do `FormAlert` com erro de campo; frágil para testes futuros que contem linhas depois de um erro (por exemplo os da `08-cancelar-convite`).
- Falha de leitura da lista (inclusive 401) mostra "Não foi possível carregar os convites." sem encerrar a sessão, como `OrganizationMembers` de `02-detalhe`.
- `docs/` e `CHANGELOG` sem mudança, como manda o briefing (documentação depois dos merges).

## Pendências

- No merge com `03-renomear` (e com `04-remover`, se também criou o arquivo): conflito add/add em `apps/web/src/features/organizations/organization-problems.ts`; manter `already_member` e `email_delivery_failed` e reconciliar `refusedState` com o que a 03 expõe.
- Na documentação depois dos merges: registrar a seção "Convites pendentes", o formulário de convite e as rotas novas da API falsa (`POST`/`GET .../invitations`, `/__invitations` com opções, `/__invitations/fail-next`) em `docs/web/`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- Rodada 01: aceita sem correção (`reviews/round-01.md`).
