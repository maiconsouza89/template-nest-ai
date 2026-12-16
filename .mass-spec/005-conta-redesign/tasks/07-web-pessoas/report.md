# Relatório de `07-web-pessoas`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `533a7adadef240eb975393cd400de29466b7dea4`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-27 | As duas letras do avatar | `apps/web/src/components/identity/person-initials.spec.ts`, "CA-27 (005-conta-redesign)"; o avatar desenhado em `person.spec.tsx` | atendido | `evidence/CA-27.md` |
| CA-29 | Pessoas com e sem nome na organização | `apps/web/test/e2e/organization-members.e2e-spec.ts`, "CA-29 (005-conta-redesign)", e o caso mais largo; exercitado também fora da suíte (`evidence/support/exercise.mjs`) | atendido | `evidence/CA-29.md` |
| CA-30 | O convite de uma conta excluída | `apps/web/test/e2e/organization-invitations.e2e-spec.ts`, "CA-30 (005-conta-redesign)", contra o stub de `POST /__invitations`; exercitado também fora da suíte | atendido | `evidence/CA-30.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree, no commit `533a7ad`, cada código de saída gravado à parte:

| Check | Resultado |
|---|---|
| `pnpm exec turbo run lint check-types lint:arch --force` | 0 |
| `pnpm exec prettier --check .` | 0 |
| `rm -rf apps/web/.next && pnpm exec turbo run build --force` | 0 |
| `pnpm exec turbo run test --force` | 0 (API 150, web 851) |
| `pnpm test:int` | 0 (94) |
| `E2E_WEB_PORT=3927 E2E_FAKE_API_PORT=4927 pnpm test:e2e --env-mode=loose` | 0 (API 250, web 361) |

## Desvios do contrato ou do plano

- **"Sem nome" não fica cinza nos seletores.** No campo Responsável e no seletor de "Transferir a propriedade", "Sem nome" aparece na cor normal, contra o `spec.md`, Pessoas no web. No gatilho, o email usa a cor normal, e não a secundária do plano: segundo o implementador, ela reprovou no contraste do axe no tema escuro. Os seletores não têm quadro e nenhum cenário desta task os cobre. O desvio não está no plano nem em Q-07-001 e vai ao usuário.
- **`PersonAccount` e `personName` estão em `components/identity/person-account.ts`,** e não em `person-initials.ts`, como o plano dizia. O contrato não muda.

## Observações de convenção

- **O Turborepo engole as portas dos e2e.** `turbo.json` está em modo de ambiente estrito, sem `E2E_*` em `passThroughEnv`, e as portas da task só chegam ao Playwright com `--env-mode=loose`. Isso pede uma lição no `context.md` ou um ajuste em `passThroughEnv`.
- **`invitation-table` e `invitation-cards` não têm teste de view com `invitedBy: null`.** O caso está coberto pelo e2e do CA-30 e pelo `person.spec.tsx`.

## Pendências

- **No merge, fica o controle da `05-api-exclusao`.** Saem do `apps/web/test/fake-api.ts` o stub de `POST /__invitations`, o cast `null as unknown as Person` e as marcas `(07-web-pessoas, stub até a 05-api-exclusao)`. Depois, o e2e do CA-30 roda de novo contra o controle da `05` (`breakdown.md`, Plano de integração).
- **Fase `integrate`:** `docs/web/reference/componentes.md` (a pessoa, `PersonAvatar`, o `description` do `FieldSelect`) e `docs/glossario.md`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada: a 01, aceita no commit `533a7ad`, sem correção.
