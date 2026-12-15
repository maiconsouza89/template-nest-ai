# Relatório de `05-tema`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 2, commit `f221198445a5a349dc952bef4ced89ccabd8e2a1`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-08 | Menu da conta | `apps/web/test/e2e/theme.e2e-spec.ts` › `CA-08 the account menu`; `home.e2e-spec.ts` › `the account menu has the account, the theme and the sign-out, and no violations` | atendido | `evidence/CA-08.md` |
| CA-15 | Escolher o tema escuro | `theme.e2e-spec.ts` › `CA-15 chooses the dark theme`; `a choice of Claro wins over the system, and Sistema forgets it`; `src/components/theme/theme-menu.spec.tsx` | atendido | `evidence/CA-15.md` |
| CA-16 | O tema é lembrado sem piscar | `theme.e2e-spec.ts` › `CA-16 the theme is remembered without a flash`; `src/lib/theme/theme.spec.ts`, `theme-script.spec.tsx` | atendido | `evidence/CA-16.md` |
| CA-17 | Tema Sistema segue o sistema operacional | `theme.e2e-spec.ts` › `CA-17 the system theme follows the operating system`; `without JavaScript` › `the login follows the dark theme of the system` | atendido | `evidence/CA-17.md` |
| CA-21 | Acessibilidade do shell nos dois temas | `apps/web/test/e2e/shell-a11y.e2e-spec.ts` › `CA-21 the shell has no violations in both themes: Claro` e `: Escuro`; `the login has no violations: Claro` e `: Escuro` | atendido | `evidence/CA-21.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Da raiz, no commit `f221198`, com `apps/web/.next` apagado antes, todos com saída 0:

- `pnpm lint`: as tasks do Turborepo rodadas sem cache (`turbo run lint check-types lint:arch --force`, 0 de 6 em cache) e o `prettier --check .` passam.
- `pnpm build --force`: passa.
- `pnpm test --force`: API 97, web 536.
- `pnpm test:int`: API 61.
- `pnpm test:e2e`: API 172, web 265.

## Desvios do contrato ou do plano

- A task não tem contrato.
- O plano previa dar a prop `container` ao `DropdownMenuSubContent` em `src/components/ui/dropdown-menu.tsx`. Não foi preciso, porque o componente já repassa as props ao `DropdownMenuContent`. Nenhum arquivo de `ui/` mudou.
- Além do plano, o `ThemeScript` também sincroniza o tema entre abas (evento `storage`), coberto por `theme-script.spec.tsx`. Nenhum limite é ferido.

## Observações de convenção

- O `violationsOf`, no meio de `apps/web/test/e2e/support.ts`, mudou: agora espera as animações finitas terminarem antes de rodar o axe. A regra do plano fala dos helpers novos, que vão no fim do arquivo. Esta mudança vale para toda a suíte e não afirma menos.
- O `pnpm lint --force` da raiz não força o Turborepo: o argumento vai para o `prettier --check`, que o ignora.

## Pendências

Nenhuma da task. A documentação (`docs/web/reference/`, `docs/CHANGELOG.md`, `docs/glossario.md`) cai na fase `integrate`, conforme o `breakdown.md`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- **Rodada 01** (`acd24e6`): CA-08, CA-15, CA-17 e CA-21 atendidos. CA-16 não atendido: o e2e abria `/login` com a sessão da ana, que redireciona para `/account`, então os quadros medidos e a captura eram do shell, e não do login. O comportamento do app já estava certo.
- **Rodada 02** (`f221198`): só o e2e do CA-16 mudou. Agora ele chama `context.clearCookies()` antes de abrir `/login` numa página nova, confere o caminho `/login` e, em cada carga, o título "Entrar". Todos os cenários foram atendidos.
