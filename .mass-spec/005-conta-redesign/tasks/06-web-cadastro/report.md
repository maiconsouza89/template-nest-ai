# Relatório de `06-web-cadastro`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `1173544904d193185deac4d206576b57807e613f`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-22 | O cadastro no web | `apps/web/test/e2e/sign-up.e2e-spec.ts`, "CA-22 (005-conta-redesign): asks for the name and not the organization, which is \"Minha organização\"" | atendido | `evidence/CA-22.md` |
| CA-23 | O cadastro a convite pede o nome | `apps/web/test/e2e/sign-up-from-invitation.e2e-spec.ts`, "CA-23 (005-conta-redesign): asks for the name, the email of the invitation fixed" | atendido | `evidence/CA-23.md` |

Os dois cenários também foram exercitados fora dos testes, na pilha real: o web standalone deste commit, a API NestJS, um PostgreSQL e um Mailpit descartáveis (`evidence/support/exercise.cjs`). As capturas estão em `evidence/`.

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados da raiz da worktree, depois de apagar `apps/web/.next`, com o Turborepo forçado e as portas da task (`E2E_WEB_PORT=3926`, `E2E_FAKE_API_PORT=4926`):

| Check | Resultado |
|---|---|
| `pnpm lint` (`turbo run lint check-types lint:arch --force` e `prettier --check .`) | 0 |
| `pnpm build` (`--force`) | 0 |
| `pnpm test` (`--force`) | 0 |
| `pnpm test:int` (`--force`) | 0 |
| `pnpm test:e2e` (`--force --env-mode=loose`) | 0: API, 250 testes; web, 356 passaram, nenhuma falha |

O `--env-mode=loose` faz as portas da task chegarem ao Playwright: o `turbo.json` não as repassa no modo estrito.

## Desvios do contrato ou do plano

- O título do alerta de erros continua "Corrija os campos para criar a conta", e o quadro `register / invalid / 1440` (`406:14215`) mostra "Corrija o campo para criar a conta". A task não mudou esse texto, e o plano manda manter os textos atuais quando o quadro diverge. Mesmo assim, a diferença não foi levada ao orquestrador antes de entrar, como pede o `spec.md`, Limites. Fica para ele decidir.
- O CA-09 de `organization-create.e2e-spec.ts` também passou a usar `signUpWithoutOrganization`: são oito testes, não os sete do plano. As afirmações não mudaram.
- Dois e2e existentes mudaram só a entrada: `Shift+Tab` no teste da senha curta e o token apagado depois de preencher os campos. "the sign-up without an invitation still asks for the organization" foi reescrito para afirmar o Nome e o email editável, porque o campo da organização saiu.

## Observações de convenção

- `apps/web/src/features/organizations/organization-name.ts`, fora das áreas da task, mudou só um comentário que ficou desatualizado.
- Com `organizationName: "   "`, a API falsa cria uma organização de nome vazio, enquanto a API real responde 400. O web não manda mais esse campo.

## Pendências

- Decidir o título do alerta do cadastro: o quadro, no singular, ou o texto atual, no plural.
- Para a `integrate`, como diz o plano: `docs/web/reference/paginas-de-conta.md` (Cadastro e Cadastro a convite) e `docs/web/reference/testes.md` (API falsa).

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada, sem correções.
