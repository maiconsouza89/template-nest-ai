# Breakdown: bases do redesign — shell do web

## Grafo

<!-- mass-spec:graph:start -->
| Task | Cenários | Depende de | Onda | Lote | Áreas |
|---|---|---|---|---|---|
| `01-shell` | CA-01, CA-02, CA-03, CA-07, CA-20 | — | 1 | 1 | apps/web/src/app/layout.tsx, apps/web/src/app/(app)/, apps/web/src/app/(auth)/layout.tsx, apps/web/src/app/page.tsx, apps/web/src/app/tasks/, apps/web/src/app/organizations/, apps/web/src/app/account/, apps/web/src/app/health/page.tsx, apps/web/src/app/not-found.tsx, apps/web/src/app/error.tsx, apps/web/src/app/globals.css, apps/web/src/features/shell/, apps/web/src/components/ui/, apps/web/package.json, pnpm-lock.yaml, apps/web/test/e2e/ |
| `02-seletor-de-organizacao` | CA-04, CA-05, CA-06 | 01-shell (merge) | 2 | 1 | apps/web/src/features/active-organization/, apps/web/test/e2e/active-organization-switch.e2e-spec.ts, apps/web/test/e2e/active-organization.e2e-spec.ts, apps/web/test/e2e/active-organization-changes.e2e-spec.ts, apps/web/test/e2e/organization-switcher.e2e-spec.ts |
| `03-conta-e-inicio` | CA-09, CA-18, CA-19 | 01-shell (merge) | 2 | 1 | apps/web/src/features/auth/user-menu/, apps/web/src/features/home/, apps/web/src/app/(app)/page.tsx, apps/web/src/lib/session/route-access.ts, apps/web/src/lib/session/route-access.spec.ts, apps/web/test/e2e/auth.e2e-spec.ts, apps/web/test/e2e/sign-up.e2e-spec.ts, apps/web/test/e2e/organization-leave.e2e-spec.ts, apps/web/test/e2e/health.e2e-spec.ts, apps/web/test/e2e/home.e2e-spec.ts, apps/web/test/e2e/support.ts, apps/web/test/e2e/organizations-list.e2e-spec.ts, apps/web/test/e2e/session.e2e-spec.ts |
| `04-recolher-e-celular` | CA-10, CA-11, CA-12, CA-13, CA-14 | 01-shell (merge) | 2 | 1 | apps/web/src/features/shell/, apps/web/src/app/(app)/layout.tsx, apps/web/src/components/ui/, apps/web/test/e2e/shell-collapse.e2e-spec.ts, apps/web/test/e2e/shell-mobile.e2e-spec.ts |
| `06-paginas-de-autenticacao` | CA-22 | 01-shell (merge) | 2 | 2 | apps/web/src/app/(auth)/login/page.tsx, apps/web/src/app/(auth)/register/page.tsx, apps/web/src/app/(auth)/register/invitation/page.tsx, apps/web/src/app/(auth)/forgot-password/page.tsx, apps/web/src/app/(auth)/reset-password/page.tsx, apps/web/src/app/(auth)/verify-email/page.tsx, apps/web/src/app/(auth)/accept-invitation/page.tsx, apps/web/src/features/auth/login/, apps/web/src/features/auth/register/, apps/web/src/features/auth/password-reset/, apps/web/src/features/auth/email-verification/, apps/web/test/e2e/auth-links.e2e-spec.ts, apps/web/test/e2e/password-reset.e2e-spec.ts, apps/web/test/e2e/sign-up-from-invitation.e2e-spec.ts, apps/web/test/e2e/invitations.e2e-spec.ts, apps/web/src/features/auth/auth-page.tsx, apps/web/src/features/auth/auth-links.tsx, apps/web/src/features/invitations/ |
| `05-tema` | CA-08, CA-15, CA-16, CA-17, CA-21 | 02-seletor-de-organizacao (merge), 03-conta-e-inicio (merge), 04-recolher-e-celular (merge), 06-paginas-de-autenticacao (merge) | 3 | 1 | apps/web/src/lib/theme/, apps/web/src/components/theme/, apps/web/src/app/layout.tsx, apps/web/src/app/globals.css, apps/web/src/features/auth/user-menu/, apps/web/test/e2e/theme.e2e-spec.ts, apps/web/test/e2e/shell-a11y.e2e-spec.ts, apps/web/src/components/ui/dropdown-menu.tsx, apps/web/test/e2e/support.ts |

Ordem dos merges: `01-shell` → `02-seletor-de-organizacao` → `03-conta-e-inicio` → `04-recolher-e-celular` → `06-paginas-de-autenticacao` → `05-tema`
<!-- mass-spec:graph:end -->

## Etapas de design antes do código

O trabalho no Figma não é task (Q-002) e vem antes de todo código desta spec: o orquestrador executa as quatro etapas de `spec.md`, Premissas, Design no Figma, e você aprova cada uma no arquivo. A fase `implement` só começa depois de aprovada a etapa 4 (shell, Início, autenticação, 404 e erro, no computador e no celular). Os planos da fase `plan` citam os frames aprovados pelo nome (`página / estado / 1440` e `/ 390`) e pelo node id.

## Pontos de conflito

- `apps/web/src/app/page.tsx`: a `01-shell` o move para `src/app/(app)/page.tsx` sem mudar o conteúdo; a `03-conta-e-inicio`, na onda seguinte, muda o conteúdo já no caminho novo, e a página passa a compor o que `src/features/home/` exporta.
- `apps/web/src/features/active-organization/` e `apps/web/src/features/auth/user-menu/`: donas, `02-seletor-de-organizacao` e `03-conta-e-inicio`. A `01-shell` só os importa no layout, sem mudar o que eles mostram; o encaixe que ela precisar (envolver o retorno num item do sidebar) fica no layout. A `02` e a `03` partem do shell já integrado (Q-016).
- `apps/web/src/features/auth/user-menu/`: a `03` cria o menu; a `05-tema` acrescenta o item **Tema** no ponto do contrato da `03`. As ondas serializam.
- `apps/web/src/features/shell/` e `apps/web/src/app/(app)/layout.tsx`: a `01` cria; a `04-recolher-e-celular` muda (onda 2). As ondas serializam.
- `apps/web/src/app/layout.tsx` e `apps/web/src/app/globals.css`: a `01` muda (tira o cabeçalho, alinha os tokens e a fonte ao Figma); a `05` acrescenta o script de tema e o padrão Sistema (onda 3). As ondas serializam.
- `apps/web/src/components/ui/`, `apps/web/package.json` e `pnpm-lock.yaml`: só a `01` adiciona componentes na onda 1 (`sidebar` e os que ele traz, e `avatar`); a `02` e a `03` usam sem instalar. A `04` pode ajustar o `sidebar` (onda 2). Se a `02` ou a `03` precisar de outro componente, ela o adiciona pelo CLI e o merge mantém os dois lados; no lockfile, regenerar com `pnpm install` em vez de resolver à mão.
- `apps/web/test/e2e/`: a `01-shell` é a única task da onda 1 e corrige toda linha de e2e que a saída do cabeçalho quebra, em qualquer arquivo (Q-016): o `header(page)` passa a apontar para o sidebar, a checagem de "saiu da conta" deixa de procurar o link **Entrar** do cabeçalho, e os links do cabeçalho viram os da navegação principal ou a URL direta. Na onda 2, cada task muda só os e2e das áreas dela, e o `support.ts` só recebe helpers no fim do arquivo; a exceção é a `03-conta-e-inicio`, que reescreve o corpo de `signOut()` quando o **Sair** passa para dentro do menu da conta (plano da `01`, Helpers de e2e).
- Páginas de autenticação: a `01-shell` só muda o layout delas (`src/app/(auth)/layout.tsx`); o conteúdo das páginas e as features `auth/login`, `auth/register`, `auth/password-reset` e `auth/email-verification` são da `06-paginas-de-autenticacao` (onda 2). Entre o merge da `01` e o da `06`, nenhuma página liga o login ao cadastro: a `01` troca o clique em **Criar conta** do cabeçalho (`sign-up.e2e-spec.ts`) pela URL direta, e a `06` devolve os links nas páginas (CA-22).
- `apps/web/test/e2e/password-reset.e2e-spec.ts`, `sign-up-from-invitation.e2e-spec.ts` e `invitations.e2e-spec.ts`: a `06` os atualiza se a coluna sem cartão ou a posição dos links quebrar algum seletor; nenhuma outra task os muda.
- `apps/web/src/lib/api/schema.d.ts` e `apps/api/openapi.json`: nenhuma task muda; a API não muda.

## Recursos isolados

Os e2e leem as portas de `E2E_WEB_PORT` e `E2E_FAKE_API_PORT` (`apps/web/playwright.config.ts`), e cada worktree usa um par próprio, como na spec `001-tasks`: a task `NN` roda com `E2E_WEB_PORT=39(10+NN)` e `E2E_FAKE_API_PORT=49(10+NN)` (`01` → 3911 e 4911, `02` → 3912 e 4912, e assim por diante). A integração usa os padrões, 3901 e 4901. Antes de rodar, confira que as portas do par estão livres (`ss -ltnp | grep -E ':(39NN|49NN) '`). Nenhuma task usa banco nem Docker.

## Decisões transversais

- Grupo de rotas do shell, encaixes do sidebar, navegação principal e helpers de e2e: contrato de `01-shell`. Menu da organização: contrato de `02-seletor-de-organizacao`. Menu da conta e `/` fechada: contrato de `03-conta-e-inicio`. A `02` e a `03` partem do merge da `01` (Q-016). Conteúdo das páginas de autenticação: `06-paginas-de-autenticacao`, sem contrato.
- O shell é uma feature nova, `src/features/shell/` (navegação principal, barra do celular). O layout de `src/app/(app)/` compõe `shell`, `active-organization` e `auth/user-menu`, porque uma feature não importa outra (`docs/web/reference/arquitetura.md`).
- O Início é a feature nova `src/features/home/`, da `03`.
- O tema não é feature de domínio: o script e a leitura da preferência ficam em `src/lib/theme/`, e o submenu em `src/components/theme/`, que `auth/user-menu` importa (`05-tema`).
- Preferências do navegador (tema, sidebar recolhido) não são lidas no servidor: script inline antes da primeira pintura, como em `apps/web/node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md` (Q-010). O HTML de todas as páginas continua pré-renderizado.
- O visual de cada tela segue os frames aprovados no Figma; tokens (cores OKLCH, raio, fonte Geist e Geist Mono) em `globals.css` e no layout raiz, pela `01`. Uma diferença que a implementação exija volta ao usuário (`spec.md`, Limites).
- Textos visíveis e rótulos acessíveis em pt-BR, exatamente os do `spec.md` e dos contratos.

## Plano de integração

- Destino dos merges: definido ao iniciar a implementação (sugestão: A, a branch `spec/002-redesign-saas`, que vira um pull request para a `main`).
- Antes da primeira task: as quatro etapas de design aprovadas (seção Etapas de design antes do código).
- A cada merge: atualizar a branch da task com a integração; rodar os cenários da task e os das já integradas; rodar os checks do `.mass-spec/context.md`, seção Checks.
- No merge da `02` e da `03`: conferir que o seletor e o menu aparecem nos encaixes do sidebar, no computador e no celular.
- No merge da `06` (depois da `04`): conferir as páginas de autenticação contra os frames aprovados, no computador e no celular.
- No merge da `05`: rodar todos os e2e de novo, porque o script de tema muda o `<html>` de todas as páginas.
- Gerados: nenhum. Se uma task mudar o `schema.d.ts`, ela saiu do escopo (a API não muda).
- Passos de qualidade: por task, na rodada do implementador, os do `.mass-spec/context.md`, seção Passos de qualidade. Documentação (`docs/web/reference/`: arquitetura, componentes, organização ativa, sessão e uma referência nova do shell e do tema), `docs/CHANGELOG.md` e `docs/glossario.md`: uma vez, na fase `integrate`, com `/documentation-writer`.

## Evidências previstas

Todos os outros cenários: teste automatizado, descrito no Passo do plano de cada task.

| Cenário | Evidência |
|---|---|
| CA-12 | E2e que registra, por um script de início do Playwright (`addInitScript`), o estado do sidebar no primeiro `<body>` analisado, antes da hidratação, e confere que já está recolhido. |
| CA-16 | E2e com o mesmo registro, para a classe de tema do `<html>` no primeiro quadro, e uma captura de tela da primeira pintura anexada à evidência. |
| CA-17 | E2e com `page.emulateMedia({ colorScheme })`, trocando de `light` para `dark` com a página aberta. |
