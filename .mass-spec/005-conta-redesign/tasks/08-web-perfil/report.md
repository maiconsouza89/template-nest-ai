# Relatório de `08-web-perfil`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `8d944d430da76c2416bc85b142f6814222db0ad8`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-24 | As abas da área da conta | `apps/web/test/e2e/account-profile.e2e-spec.ts`, "CA-24 (005-conta-redesign): the tabs of the area of the account"; `evidence/support/exercise.mjs CA-24` | atendido | `evidence/CA-24.md` |
| CA-25 | Salvar o nome no Perfil | `apps/web/test/e2e/account-profile.e2e-spec.ts`, "CA-25 (005-conta-redesign): saves the name in the tab Profile"; `evidence/support/exercise.mjs CA-25` | atendido | `evidence/CA-25.md` |
| CA-26 | A conta sem nome | `apps/web/test/e2e/account-profile.e2e-spec.ts`, "CA-26 (005-conta-redesign): the account without a name"; `evidence/support/exercise.mjs CA-26` | atendido | `evidence/CA-26.md` |
| CA-28 | O papel no sistema no Perfil | `apps/web/test/e2e/account-profile.e2e-spec.ts`, "CA-28 (005-conta-redesign): the role in the system in the tab Profile"; `evidence/support/exercise.mjs CA-28` | atendido | `evidence/CA-28.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na pasta principal, no commit avaliado, cada código de saída gravado à parte, depois de apagar `apps/web/.next`:

| Check | Resultado |
|---|---|
| `pnpm exec turbo run lint check-types lint:arch --force` | 0 |
| `pnpm exec prettier --check .` | 0 |
| `pnpm lint` | 0 |
| `pnpm exec turbo run build --force` | 0 |
| `pnpm exec turbo run test --force` | 0 (API 181 testes, web 873) |
| `pnpm test:int` | 0 (101 testes) |
| `E2E_WEB_PORT=3928 E2E_FAKE_API_PORT=4928 pnpm test:e2e --env-mode=loose` | 0 (API 272 testes, web 385) |

Os cenários também foram refeitos fora da suíte, por `evidence/support/exercise.mjs` (Playwright contra o servidor standalone do build e a API falsa em 3928/4928), com as telas anexadas na evidência.

## Desvios do contrato ou do plano

- Contrato: nenhum.
- Plano: o selo "Email não verificado" e o badge "Administrador do sistema" ficam no cabeçalho da área (slots novos `nameEnd`/`emailEnd` do `Person`), não na view `AccountProfile`, seguindo o quadro do Figma; os títulos do alerta do formulário são "Corrija o campo para salvar o perfil" e "Não foi possível salvar o perfil". As duas coisas foram decididas com o usuário em Q-08-001.
- Plano: `account-tab.tsx` lê a conta com `fetchUser` e, sem ela, redireciona por um `GoToLogin` (que chama `getCurrentUser`) dentro de `<Suspense>`, no lugar de chamar `getCurrentUser(accountTabPath(tab))` direto. O comportamento é o previsto (sem sessão, as três abas vão para o login e voltam).

## Observações de convenção

- `features/auth/email-verification/email-verification-status.tsx` ganhou `wrap-anywhere` no parágrafo do alerta "Confirme seu email", para um email longo não transbordar a 390px. Só estilo, fora da lista do plano.
- O redirecionamento da área sem sessão difere do de `organization-tab.tsx` (que chama `redirect` direto); o motivo, a resposta já começada pelo layout, merece entrar em `docs/web/reference/arquitetura.md`, Rota bloqueante, na `integrate`.
- Antes de hidratar, **Salvar** vem habilitado, como previsto para funcionar sem JavaScript; desabilita depois da hidratação.

## Pendências

- Para a `integrate`, como o plano prevê: `docs/web/reference/paginas-de-conta.md` (Conta), `arquitetura.md` (a área da conta nas rotas bloqueantes), `componentes.md` (`LinkTabs`) e `testes.md`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada, aceita sem correção.
