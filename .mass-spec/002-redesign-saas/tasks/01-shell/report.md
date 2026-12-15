# Relatório de `01-shell`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 2, commit `9727acb6699887f16ea7958a8d0e220d08b88259`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-01 | Página com sessão abre no shell | `apps/web/test/e2e/shell.e2e-spec.ts`, "CA-01 page with a session opens in the shell"; `apps/web/test/e2e/organizations-list.e2e-spec.ts`, "CA-01: the header links to the organizations" | atendido | `evidence/CA-01.md` |
| CA-02 | O item da seção atual aparece marcado | `apps/web/test/e2e/shell.e2e-spec.ts`, "CA-02 marks the section of the page"; unitários em `apps/web/src/features/shell/sections.spec.ts` e `main-nav-links.spec.tsx` | atendido | `evidence/CA-02.md` |
| CA-03 | Organização leva à organização ativa | `apps/web/test/e2e/shell.e2e-spec.ts`, "CA-03 Organização goes to the active organization" | atendido | `evidence/CA-03.md` |
| CA-07 | Organização sem organização ativa | `apps/web/test/e2e/shell.e2e-spec.ts`, "CA-07 Organização without an active organization" | atendido | `evidence/CA-07.md` |
| CA-20 | Páginas fora do shell | `apps/web/test/e2e/shell.e2e-spec.ts`, "CA-20 pages outside the shell" | atendido | `evidence/CA-20.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Todos rodados pelo verificador no commit `9727acb`, da raiz, todos com saída 0:

- `pnpm exec turbo run lint check-types lint:arch --force`, `pnpm exec prettier --check .` e `pnpm lint`
- `pnpm build --force`
- `pnpm test --force`: api 97, web 509
- `pnpm test:int --force`: 61
- `pnpm test:e2e --force`: api 172, web 241

## Desvios do contrato ou do plano

- O axe da 404 roda com sessão, e o plano pedia sem sessão: sem sessão, o proxy manda um caminho desconhecido ao login. Desvio justificado no próprio teste.
- Nenhum desvio do contrato.

## Observações de convenção

Nenhuma reprova; detalhes em `reviews/round-01.md` e `reviews/round-02.md`.

- Sem JavaScript, a navegação mostra o fallback do `<Suspense>`: os links funcionam, mas Organização leva à lista mesmo com organização ativa e nenhum item fica marcado.
- `apps/web/src/hooks/use-mobile.ts` foi reescrito depois do CLI (`useSyncExternalStore`), pela regra `react-hooks/set-state-in-effect`; um `shadcn add ... --overwrite` desfaz a mudança.
- `avatar` entrou sem uma tela que o use, porque o contrato o pede para a `02` e a `03`.
- Os e2e do CA-01 e do CA-20 afirmam pelo sidebar inteiro (Acme no sidebar; ausência do sidebar e do **Sair**); a checagem manual confirmou o topo do sidebar e a ausência da `nav "Conta"`.
- `sign-up.e2e-spec.ts` troca o clique em **Criar conta** do cabeçalho por `page.goto('/register')`, como o plano manda, embora o link ainda exista no sidebar até a `03`.

## Pendências

- `03-conta-e-inicio`: quando o link **Organizações** sair do menu da conta, trocar a checagem de `organizations-list.e2e-spec.ts` ("CA-01: the header links to the organizations") pela equivalente do shell, e reescrever o corpo de `signOut()` em `test/e2e/support.ts`.
- `06-paginas-de-autenticacao`: devolver os links entre login e cadastro (CA-22).

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- Rodada 01 (`2714318`): CA-01 não atendido. O teste `CA-01: the header links to the organizations` foi apagado de `organizations-list.e2e-spec.ts`, embora o link **Organizações** continuasse no sidebar.
- Rodada 02 (`9727acb`): o teste foi devolvido, igual ao original, com `header(page)` apontando para o sidebar. Todos os cenários atendidos.
