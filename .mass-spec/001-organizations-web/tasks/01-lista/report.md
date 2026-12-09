# Relatório de `01-lista`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `f1d65235824b66f0bb4e33872a1a70821297545e`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-01 | Link de organizações no cabeçalho | `apps/web/test/e2e/organizations-list.e2e-spec.ts`: "CA-01: the header links to the organizations" | atendido | `evidence/CA-01-01.md`, `evidence/CA-01-02.md` |
| CA-02 | Listar as organizações com o papel | `apps/web/test/e2e/organizations-list.e2e-spec.ts`: "CA-02: lists the organizations with the role"; `organization-list-view.spec.tsx`, `organization.spec.ts` | atendido | `evidence/CA-02-01.md`, `evidence/CA-02-02.md`, `evidence/CA-02-03.md` |
| CA-03 | Paginar a lista de organizações | `apps/web/test/e2e/organizations-list.e2e-spec.ts`: "CA-03: pages the organizations"; `list-organizations.api.spec.ts` | atendido | `evidence/CA-03-01.md`, `evidence/CA-03-02.md`, `evidence/CA-03-03.md` |
| CA-04 | Nenhuma organização | `apps/web/test/e2e/organizations-list.e2e-spec.ts`: "CA-04: tells when there is no organization"; `organization-list-view.spec.tsx` | atendido | `evidence/CA-04-01.md`, `evidence/CA-04-02.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree, no commit `f1d6523`, todos com saída 0:

- `pnpm lint`: passa (as tasks do turbo também com `--force`, sem cache).
- `pnpm build --force`: passa.
- `pnpm test --force`: api 97 testes, web 162.
- `pnpm test:int --force`: 59 testes.
- `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e --force`: api 164 testes, web 124.
- `pnpm generate`: não muda nenhum arquivo (a API não mudou).

## Desvios do contrato ou do plano

- `.prettierignore` ganha `.mass-spec/` (Q-01-001, aceito).
- Uma página depois do cursor que volta vazia mostra "Não há mais organizações." e o link "Voltar à primeira página". Não estava no plano; tem teste unitário.
- A API falsa responde 400 para `limit` ou `cursor` inválidos, como o `pageQuerySchema` da API; o web mostra "Não foi possível carregar as organizações." (e2e com axe).
- O contrato foi seguido sem desvio.

## Observações de convenção

- O fluxo importa a raiz da feature com caminho relativo (`../organization`), como os fluxos de `auth` já fazem, enquanto `arquitetura.md` fala em `@/`.
- O `next` do login perde o `?cursor=`: quem volta cai na primeira página.
- Se `/users/me` não responder, a página vai para o `error.tsx`, como `/account`, e não para o alerta da lista.

## Pendências

- `docs/` e `docs/CHANGELOG.md`: ficam para depois dos merges, como o briefing de implementação manda.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

1 rodada (commit `f1d6523`), aceita sem achados.
