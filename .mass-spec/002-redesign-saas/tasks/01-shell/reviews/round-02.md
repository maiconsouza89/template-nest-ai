# Rodada 02 de 01-shell

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-07: atendido
- CA-20: atendido

## Achados

Nenhum. O achado da rodada 01 está resolvido: o commit `9727acb` devolve a `apps/web/test/e2e/organizations-list.e2e-spec.ts` o teste `CA-01: the header links to the organizations`, igual ao original (mesmo `signIn`, `page.goto('/')` e a mesma asserção do `href="/organizations"` pelo `header(page)`, que agora é o sidebar), e importa `header` de novo. O commit só mexe nesse arquivo em `apps/`. O teste passa na suíte inteira e sozinho (`evidence/CA-01.md`, execução do commit `9727acb` com `organizations-list.e2e-spec.ts`).

Conferido no `HEAD` `9727acb`, para cada item:

1. **Testes dos cenários.** `apps/web/test/e2e/shell.e2e-spec.ts` tem um teste por cenário, com o ID no nome, e cada um exercita o Dado / Quando / Então: CA-01 (ana em `/tasks` a 1440px; os três links na ordem; o sidebar contém "Acme"), CA-02 (tarefa criada pela API falsa, `/tasks/<id>`; Tarefas com `aria-current="page"`, Início e Organização sem o atributo), CA-03 e CA-07 (esperam a navegação resolvida pela sessão, com Tarefas marcada, antes do clique, então não passam pelo fallback que já aponta para `/organizations`), CA-20 (`/login`, `/register`, `/forgot-password` e `/health` sem sessão: sem `mainNav`, sem sidebar e sem **Sair**).
2. **Passam, rodados por mim.** Cada cenário com `playwright test shell.e2e-spec.ts --grep CA-NN`, nas portas 3911/4911, saída 0 (`evidence/CA-NN.md`).
3. **Por fora do teste.** Contra o build de produção (standalone) e a API falsa, por um script Playwright próprio (`evidence/CA-NN.md`, execuções `v2-manual-shell.mjs`): CA-01 com `[data-sidebar="header"]` mostrando "Acme" e o sidebar dentro de `<aside aria-label="Menu lateral">`, com print anexado; CA-02 com a tarefa aberta e só Tarefas marcada; CA-03 indo a `/organizations/<id da Acme>`, com o `<h1>` "Acme"; CA-07 com uma conta nova, Organização com `href="/organizations"` e o clique em `/organizations`; CA-20 sem a navegação, sem o sidebar, sem o menu da conta (`nav "Conta"`) e com a Logo no `banner`.
4. **Contrato.** Grupo `src/app/(app)/` com as páginas movidas por renome a 100%; ficam fora `(auth)`, `health`, `session`, `not-found.tsx` e `error.tsx`. O layout tem a forma do contrato (`SidebarProvider`, `Sidebar`, `SidebarHeader`/`SidebarContent`/`SidebarFooter`, `Suspense` com `OrganizationSwitcherSkeleton` e `UserMenuSkeleton`, `ActiveOrganizationName` e `UserMenu` em `SidebarMenu` > `SidebarMenuItem`, `SidebarInset` e `ChooseOrganizationGate` no seu `Suspense`). `<nav aria-label="Navegação principal">` com Início, Tarefas e Organização, nesta ordem, e o `href` de Organização como no contrato. `sidebar`, `sheet`, `tooltip`, `skeleton`, `use-mobile` e `avatar` em `src/components/ui/` e `src/hooks/`; `separator`, `input` e `button` já existiam. `sidebar`, `header = sidebar` e `mainNav` em `test/e2e/support.ts` como no contrato.
5. **Limites.** Nenhum teste existente sumiu, foi pulado ou ficou com `.only`/`.skip`/`.fixme`. As trocas nos e2e existentes seguem o passo 8 do plano. Nada muda em `apps/api`, `openapi.json`, `schema.d.ts`, `package.json` ou `pnpm-lock.yaml`: não há ação ⚠️, e o plano não prevê nenhuma.
6. **Convenções.** `src/app/` só com arquivos especiais do Next, e o layout do grupo compõe `shell`, `active-organization` e `auth/user-menu` (o `lint:arch` passa). O que lê sessão ou API fica em `<Suspense>` (`ActiveMainNav` chama `await connection()` antes de `readActiveOrganization()`). Textos em pt-BR. Componentes pelo CLI do shadcn.
7. **Checks**, todos com saída 0 no `HEAD` `9727acb`:
   - `pnpm exec turbo run lint check-types lint:arch --force` e `pnpm exec prettier --check .`, e depois `pnpm lint`
   - `pnpm build --force`
   - `pnpm test --force`: api 97, web 509
   - `pnpm test:int --force`: 61
   - `pnpm test:e2e --force`: api 172, web 241 (240 da rodada 01 mais o teste devolvido)

## Observações de convenção

Nada abaixo reprova. As da rodada 01 continuam valendo e não se repetem aqui, menos as que mudaram de peso:

- **`sign-up.e2e-spec.ts`, "the header leads to it"**, virou "has its page", com `page.goto('/register')`, como o plano manda no passo 8. O link **Criar conta** continua no rodapé do sidebar de `/` sem sessão até a `03`, então a checagem pelo `header` também passaria. A `06` devolve o caminho entre login e cadastro (CA-22).
- **`active-organization.e2e-spec.ts`**: depois de sair, a checagem "o link Tarefas sumiu" deixou de valer na mesma página, porque `/` sem sessão continua no shell, com a `mainNav`, até a `03`. A troca vai a `/tasks`, confere o redirecionamento ao login e então a ausência do link. Afirma o mesmo fato por outro caminho: as tarefas voltam a ficar fechadas.
- **O e2e do CA-20** confere o menu da conta pela ausência do sidebar e do botão **Sair**, e não pela `nav "Conta"`. Como o `UserMenu` só existe no sidebar, isso cobre o cenário; a checagem manual conferiu também `nav "Conta"` ausente.
- **O e2e do CA-01** continua a afirmar "Acme" no sidebar inteiro, e não só no topo. A checagem manual confirmou o topo.
- **`apps/web/src/hooks/use-mobile.ts`** segue reescrito em relação ao CLI (`useSyncExternalStore`), com o motivo comentado. Um `shadcn add ... --overwrite` desfaz a mudança.
