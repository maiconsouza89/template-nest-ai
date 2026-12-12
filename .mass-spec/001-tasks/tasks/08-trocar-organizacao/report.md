# Relatório de `08-trocar-organizacao`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `5b15fabc6647f920a8a3c7519391835ae9fcdc4f`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-06 | Trocar a organização pelo cabeçalho | `apps/web/test/e2e/active-organization-switch.e2e-spec.ts:72` ("CA-06: switches the active organization from the header") | atendido | `evidence/CA-06.md` |
| CA-07 | Trocar numa página de tarefa volta à lista | `apps/web/test/e2e/active-organization-switch.e2e-spec.ts:97` ("CA-07: switching in the page of a task goes to the list") | atendido | `evidence/CA-07.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados da raiz da worktree, no commit `5b15fab`:

| Check | Resultado |
|---|---|
| `pnpm lint` | passou |
| `pnpm build --force` (depois de apagar `apps/web/.next`) | passou |
| `pnpm test` | passou: API 97, web 444 (7 em `switch-destination.spec.ts`) |
| `pnpm test:int` | passou: 61 |
| `pnpm test:e2e` (`E2E_WEB_PORT=3918 E2E_FAKE_API_PORT=4918`) | passou na terceira execução: API 172, web 219. A primeira pegou o e2e instável de `document-title` (veja Pendências); a segunda caiu no `api:test:e2e` com "Failed to connect to Reaper" do testcontainers, com o Docker dividido com outros agentes |

## Desvios do contrato ou do plano

- Contrato: nenhum. `chooseOrganizationAction` é usada como está, com `organizationId` e `redirectTo`.
- Plano: o `organization-switcher.tsx` lê `location.pathname` e `location.search` na hora da escolha, em vez de `usePathname()` e `useSearchParams()`; o destino é o mesmo e o e2e o cobre.
- Plano: o `DropdownMenuContent` gerado pelo CLI ganhou a prop `container`, para o menu abrir dentro do `banner` (no `body`, o axe acusaria conteúdo fora de landmark).

## Observações de convenção

- Em `signInToAcmeAndGlobex`, o comentário "With several organizations, the login chooses the first: Acme" descreve o `signIn()` de `support.ts`, que escolhe a primeira no modal.
- Nenhum teste abre o menu com uma organização só (o plano diz que ele abre com ela marcada); fora dos cenários desta task.

## Pendências

- Na fase `integrate`, `docs/web/reference/componentes.md`: acrescentar o `Dropdown Menu` aos componentes existentes e a prop `container` do `DropdownMenuContent` a "o que o template mudou no que a CLI gerou"; documentar o menu de troca da organização ativa.
- O e2e instável de `document-title` no axe, anterior à unidade, derrubou três testes de organização numa execução completa (CA-26 de `organization-invitations`, CA-17 de `organization-members`, CA-29 de `organization-roles`). Com os três arquivos e `--repeat-each=4`: 1 falha em 108 no commit base `967922d` e 0 em 108 no `HEAD`. Pode derrubar o `pnpm test:e2e` da integração; vale esperar o título antes do axe em outra entrega.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada, aceita sem correção.
