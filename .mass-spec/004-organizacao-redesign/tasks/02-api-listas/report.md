# Relatório de `02-api-listas`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `c9e4d1170152d468bb6f4788ffd0b770dfcc7f92`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-09 | Buscar membros pelo email | `apps/api/test/organizations.e2e-spec.ts` › "CA-09: finds the members by a part of their email, whatever the case"; regra em `organizations.repository.int-spec.ts` (busca com `%` literal, sem caixa) | atendido | `evidence/CA-09.md` |
| CA-10 | Membros pela entrada na organização | `apps/api/test/organizations.e2e-spec.ts` › "CA-10: lists the members in the order they joined, page after page, with no one repeated"; `organizations.repository.int-spec.ts` (entradas no mesmo instante); `member-cursor.spec.ts` | atendido | `evidence/CA-10.md` |
| CA-11 | Contagens e quem convidou na resposta | `apps/api/test/organizations.e2e-spec.ts` › "CA-11: gives the counts of members and owners, and who sent each invitation"; `organizations.repository.int-spec.ts` (contagens); `organization-invitations.repository.int-spec.ts` (`inviter`) | atendido | `evidence/CA-11.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador, da raiz da worktree, no commit `c9e4d11`, com `TURBO_FORCE=true` (sem cache), `apps/web/.next` apagado antes e os e2e do web em `E2E_WEB_PORT=3912`/`E2E_FAKE_API_PORT=4912`:

| Check | Saída |
|---|---|
| `pnpm lint` | 0 |
| `pnpm build` | 0 |
| `pnpm test` | 0 |
| `pnpm test:int` | 0 |
| `pnpm test:e2e` | 0 (API: 203 testes; web: 295 testes) |

`pnpm generate` rodado de novo não deixa diff em `apps/api/openapi.json` nem em `apps/web/src/lib/api/schema.d.ts`; `drizzle-kit generate` contra o banco migrado responde "No schema changes".

## Desvios do contrato ou do plano

- Contrato: nenhum desvio. O exemplo do CA-09 mostra `Bianca@example.com`, mas a API devolve `bianca@example.com` porque guarda os emails em minúsculas (constraint `users_email_lower_check`, que já existia). O cursor real leva microssegundos (`…46.876123Z`), contra `.000Z` no exemplo; ele é opaco.
- Plano: a regra de `q` foi extraída para `searchQuerySchema` em `apps/api/src/http/pagination.ts`, e `src/tasks/tasks.schemas.ts` passou a usá-la, sem mudar comportamento. O plano previa reaproveitar ou repetir a regra, não extraí-la.
- Plano: `OrganizationsRepository.rename` devolve `void`, sem `returning()`, e não "só a linha renomeada". O service relê com `findForMember`, sob a trava da participação.
- Os e2e do web alterados foram `organization-detail` e `organization-roles`, que montavam o cursor com o `userId`. Estão dentro da ação ⚠️ prevista.

## Observações de convenção

- O teste de paginação que já existia em `organizations.repository.int-spec.ts` passou a afirmar `nextCursor: expect.any(String)`, em vez do `userId`, por causa do cursor opaco. A página seguinte continua afirmada, e os testes novos de caminhada cobrem o cursor.
- As fixtures do web em `detail/`, `leave/` e `list/` ganharam `memberCount`/`ownerCount`, que o tipo gerado exige. Nenhuma mudança visível.

## Pendências

Para a `integrate`, segundo o plano: `docs/api/reference/organizacoes.md` (Listas, a resposta da organização e do convite, Tabelas) e `docs/api/reference/banco-de-dados.md` (Paginação). Também cabe ali registrar o `searchQuerySchema` compartilhado com as tarefas (`docs/api/reference/tarefas.md`, `docs/api/how-to/paginar-uma-lista.md`), além do changelog e do glossário.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada (01), aceita sem correções: os três cenários atendidos, com evidência contra a API real e pelo e2e.
