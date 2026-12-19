# Breakdown: layout moderno no Figma e no web

## Grafo

<!-- mass-spec:graph:start -->
| Task | Cenários | Depende de | Onda | Lote | Áreas |
|---|---|---|---|---|---|
| `01-design` | CA-72 | — | 1 | 1 | — |
| `02-shell` | CA-01, CA-02, CA-03, CA-04, CA-05, CA-06, CA-08, CA-21, CA-22 | 01-design (merge) | 2 | 1 | apps/web/src/app/(app)/, apps/web/src/app/globals.css, apps/web/src/features/shell/, apps/web/src/components/ui/sidebar.tsx, apps/web/src/components/layout/, apps/web/src/features/tasks/task-page.ts, apps/web/src/features/tasks/detail/task-header.tsx, apps/web/src/features/tasks/detail/task-actions.tsx, apps/web/src/features/tasks/list/task-list.tsx, apps/web/src/features/organizations/organization-header.tsx, apps/web/src/features/organizations/organization-area.tsx, apps/web/src/features/account/account-header.tsx, apps/web/src/features/account/account-area.tsx, apps/web/test/e2e/shell.e2e-spec.ts, apps/web/test/e2e/shell-layout.e2e-spec.ts, apps/web/src/components/ui/breadcrumb.tsx, apps/web/src/features/tasks/list/task-list-view.tsx, apps/web/src/features/tasks/list/task-list-skeleton.tsx, apps/web/src/features/organizations/organization-tab.tsx, apps/web/src/features/organizations/members/members-toolbar.tsx, apps/web/src/features/organizations/invite/organization-invitations-view.tsx, apps/web/src/features/account/account-tab.tsx |
| `03-paginas-de-conta` | CA-27, CA-28, CA-29, CA-30, CA-31, CA-32, CA-33, CA-34, CA-35 | 01-design (merge) | 2 | 1 | apps/web/src/app/(auth)/, apps/web/src/features/auth/auth-page.tsx, apps/web/src/features/auth/auth-links.tsx, apps/web/src/features/auth/login/, apps/web/src/features/auth/register/, apps/web/src/features/auth/password-reset/, apps/web/src/features/auth/email-verification/verify-email.tsx, apps/web/src/features/auth/email-verification/verify-email-form.tsx, apps/web/src/features/invitations/, apps/web/src/features/account/password/change-password-form.tsx, apps/web/src/components/form/password-input.tsx, apps/web/src/components/form/form-field.tsx, apps/web/src/features/shell/outside-app-layout.tsx, apps/web/test/e2e/auth-layout.e2e-spec.ts, apps/web/test/e2e/password-visibility.e2e-spec.ts, apps/web/src/components/form/field-frame.tsx, apps/web/src/hooks/use-hydrated.ts, apps/web/src/lib/form/use-field-checks.ts, apps/web/src/components/image-upload/image-upload-block.tsx |
| `04-tarefas-lista` | CA-07, CA-10, CA-11, CA-12, CA-13, CA-24, CA-25, CA-26, CA-36, CA-37 | 02-shell (merge) | 3 | 1 | apps/web/src/features/tasks/list/task-list-view.tsx, apps/web/src/features/tasks/list/task-table.tsx, apps/web/src/features/tasks/list/task-cards.tsx, apps/web/src/features/tasks/list/task-list-items.tsx, apps/web/src/features/tasks/list/task-search.tsx, apps/web/src/features/tasks/list/task-sort.tsx, apps/web/src/features/tasks/list/task-list-skeleton.tsx, apps/web/src/components/ui/table.tsx, apps/web/src/components/navigation/status-chips.tsx, apps/web/test/e2e/tasks-layout.e2e-spec.ts, apps/web/src/features/tasks/list/task-list.tsx, apps/web/src/features/tasks/list/task-author.tsx, apps/web/src/lib/session/active-organization-choice.ts, apps/web/src/lib/session/active-organization.ts, apps/web/src/lib/organization-roles.ts, apps/web/src/features/organizations/organization-abilities.ts, apps/web/src/components/identity/person.tsx, apps/web/src/components/layout/page-bar.tsx, apps/web/test/fake-api.ts, apps/web/test/e2e/support.ts |
| `05-tarefa-detalhe` | CA-15, CA-16, CA-17 | 02-shell (merge) | 3 | 1 | apps/web/src/features/tasks/detail/task-detail.tsx, apps/web/src/features/tasks/detail/task-summary.tsx, apps/web/test/e2e/task-detail-layout.e2e-spec.ts, apps/web/src/app/(app)/tasks/[taskId]/page.tsx, apps/web/src/features/tasks/task.ts, apps/web/test/e2e/task-edit.e2e-spec.ts |
| `06-toasts` | CA-38, CA-39, CA-40, CA-41, CA-42 | 02-shell (merge) | 3 | 1 | apps/web/package.json, pnpm-lock.yaml, apps/web/src/app/(app)/layout.tsx, apps/web/src/components/ui/sonner.tsx, apps/web/src/components/feedback/, apps/web/src/features/tasks/detail/task-notice.tsx, apps/web/src/features/tasks/list/task-list-notice.ts, apps/web/src/features/organizations/organization-notice.tsx, apps/web/src/features/organizations/list/organization-list-notice.ts, apps/web/src/features/account/account-notice.tsx, apps/web/src/features/invitations/invitation-accepted-notice.tsx, apps/web/test/e2e/toasts.e2e-spec.ts, apps/web/src/features/tasks/list/task-list-view.tsx, apps/web/src/features/organizations/list/organization-list-view.tsx, apps/web/src/features/auth/email-verification/email-verification-status.tsx, apps/web/test/e2e/support.ts |
| `08-paleta` | CA-43, CA-44, CA-45, CA-46, CA-47, CA-48, CA-49, CA-50, CA-51, CA-52, CA-53, CA-54 | 02-shell (merge) | 3 | 2 | apps/web/package.json, pnpm-lock.yaml, apps/web/src/components/ui/command.tsx, apps/web/src/components/ui/kbd.tsx, apps/web/src/features/command-palette/, apps/web/src/app/(app)/layout.tsx, apps/web/test/e2e/command-palette.e2e-spec.ts, apps/web/src/features/tasks/search/, apps/web/src/lib/session/switch-destination.ts, apps/web/src/features/active-organization/switch-destination.ts, apps/web/src/features/active-organization/organization-switcher.tsx |
| `09-primeiros-passos` | CA-55, CA-56, CA-57, CA-58, CA-59, CA-60, CA-61, CA-62, CA-63, CA-64, CA-65, CA-66 | 03-paginas-de-conta (merge) | 3 | 2 | apps/web/src/app/(onboarding)/, apps/web/src/features/onboarding/, apps/web/src/features/auth/email-verification/actions.ts, apps/web/src/lib/session/route-access.ts, apps/web/src/lib/navigation.ts, apps/web/test/e2e/getting-started.e2e-spec.ts, apps/web/test/e2e/sign-up.e2e-spec.ts, apps/web/test/e2e/support.ts |
| `07-organizacao-e-conta` | CA-09, CA-14, CA-18, CA-19, CA-20, CA-23, CA-73, CA-74 | 04-tarefas-lista (merge), 03-paginas-de-conta (merge), 06-toasts (contract) | 4 | 1 | apps/web/src/components/navigation/link-tabs.tsx, apps/web/src/components/layout/danger-card.tsx, apps/web/src/components/layout/settings-card.tsx, apps/web/src/features/organizations/, apps/web/src/features/account/, apps/web/src/components/image-upload/image-upload-block.tsx, apps/web/test/e2e/organization-account-layout.e2e-spec.ts, apps/web/test/e2e/mobile-targets.e2e-spec.ts, apps/web/src/app/(app)/account/page.tsx, apps/web/src/app/(app)/organizations/[organizationId]/page.tsx, apps/web/src/app/(app)/organizations/[organizationId]/danger/page.tsx, apps/web/src/components/layout/sidebar-toggle.tsx, apps/web/test/e2e/support.ts, apps/web/test/e2e/account-photo.e2e-spec.ts, apps/web/test/e2e/organization-logo.e2e-spec.ts, apps/web/test/e2e/upload-a11y.e2e-spec.ts, apps/web/test/e2e/organization-members.e2e-spec.ts |
| `10-cartao-primeiros-passos` | CA-67, CA-68, CA-69, CA-70, CA-71 | 08-paleta (merge), 09-primeiros-passos (merge) | 4 | 1 | apps/web/src/app/(app)/layout.tsx, apps/web/src/features/onboarding/getting-started-card.tsx, apps/web/src/features/onboarding/actions.ts, apps/web/src/lib/session/cookie.ts, apps/web/test/e2e/getting-started-card.e2e-spec.ts, apps/web/src/features/onboarding/getting-started-card-view.tsx |

Ordem dos merges: `01-design` → `02-shell` → `03-paginas-de-conta` → `04-tarefas-lista` → `05-tarefa-detalhe` → `06-toasts` → `08-paleta` → `09-primeiros-passos` → `07-organizacao-e-conta` → `10-cartao-primeiros-passos`
<!-- mass-spec:graph:end -->

## Pontos de conflito

- **`apps/web/src/app/(app)/layout.tsx`**: a `02-shell` o reescreve (onda 2). Na onda 3, a `06-toasts` monta o `Toaster` e a `08-paleta`, a paleta e o ouvinte do teclado, cada uma com uma linha no fim do layout; no merge, ficam as duas. A `10-cartao-primeiros-passos` (onda 4) põe o cartão no rodapé do menu lateral, depois do merge da `08`.
- **`apps/web/package.json` e `pnpm-lock.yaml`**: a `06-toasts` acrescenta o componente `sonner` do shadcn e a `08-paleta`, o `command` e o `kbd`, pelo CLI do shadcn. No merge, o `package.json` fica com os dois lados e o lockfile é regenerado com `pnpm install`, sem resolver à mão.
- **`apps/web/src/components/ui/`**: só o CLI do shadcn escreve aqui. A `02-shell` ajusta o `sidebar.tsx` (variante `inset`); a `04-tarefas-lista`, o `table.tsx`, se o frame pedir. As mudanças à mão entram em [O que o template mudou](../../docs/web/reference/componentes.md#o-que-o-template-mudou) na fase `integrate`.
- **Os avisos das features** (`task-notice.tsx`, `task-list-notice.ts`, `organization-notice.tsx`, `organization-list-notice.ts`, `account-notice.tsx`, `invitation-accepted-notice.tsx`): donos da `06-toasts`. A `04`, a `05` e a `07` só mudam onde o aviso aparece na página, sem mudar o arquivo dele.
- **Páginas de `src/app/(app)/`**: a `02-shell` põe o `PageBar` e o `PageBody` em todas. As tasks seguintes mudam só o conteúdo dentro do `PageBody`; uma ação nova na barra volta ao orquestrador.
- **`apps/web/src/features/account/password/change-password-form.tsx`**: a `03-paginas-de-conta` troca os três campos pelo `PasswordInput` (onda 2); a `07-organizacao-e-conta` põe o formulário no card (onda 4), depois do merge da `03`.
- **`apps/web/src/features/onboarding/`**: feature nova, criada pela `09-primeiros-passos` (onda 3); a `10-cartao-primeiros-passos` acrescenta o cartão e a ação de fechar (onda 4), depois do merge da `09`.
- **`apps/web/test/e2e/`**: cada task cria os arquivos de e2e dela, com o nome do `breakdown.json`. Um e2e de hoje que a mudança de layout quebra (um seletor de "Voltar às tarefas", das abas, do aviso) é corrigido pela task que causou a quebra, no mesmo commit. O `support.ts` só recebe helpers no fim do arquivo; dois helpers com o mesmo nome no merge são unidos à mão.
- **`apps/web/test/fake-api.ts`**: nenhuma task precisa de rota nova; a busca e as contagens de tarefas, os convites, o rename e as organizações já existem. Uma task que precisar de controle novo o põe no fim do arquivo.
- **O papel na organização ativa** (`apps/web/src/lib/session/active-organization-choice.ts`, `active-organization.ts` e `apps/web/src/lib/organization-roles.ts`): a `04-tarefas-lista` acrescenta o `role` ao `ActiveOrganization` e o `canInvite(role)`. A `08-paleta`, a `09-primeiros-passos` (lote 2 da onda 3) e a `10-cartao-primeiros-passos` (onda 4) só os leem; o lote 2 é disparado depois do merge do lote 1.
- **`apps/web/src/components/layout/page-bar.tsx` e `apps/web/src/components/identity/person.tsx`**, na onda 3: só a `04-tarefas-lista` os muda (as props `phoneActions` e `email`, que não mudam o padrão). A `05-tarefa-detalhe` usa os dois como estão.
- **`apps/web/src/features/tasks/list/task-list-view.tsx`**: a `04-tarefas-lista` refaz a lista e deixa o bloco `Notice` intacto, no mesmo lugar; a `06-toasts` muda só o ramo de sucesso desse bloco. No merge, ficam os dois lados.
- **`apps/web/src/app/(app)/tasks/[taskId]/page.tsx` e `apps/web/test/e2e/task-edit.e2e-spec.ts`**: a `05-tarefa-detalhe` muda a ordem do `TaskNotice` e os seletores da descrição; a `06-toasts`, só o que é do aviso. No merge, ficam os dois lados.
- **O botão flutuante "Nova tarefa" e o toast, no celular**: o botão é da `04-tarefas-lista`; a `06-toasts` posiciona o toast de modo a não cobri-lo.

## Recursos isolados

- **Portas dos e2e do web**, como nas specs anteriores: a task `NN` roda com `E2E_WEB_PORT=39(30+NN)` e `E2E_FAKE_API_PORT=49(30+NN)`. A `02` usa 3932 e 4932; a `03`, 3933 e 4933; e assim por diante, até a `10`, com 3940 e 4940. A integração usa as portas padrão, 3901 e 4901. Antes de rodar, confira que as portas estão livres (`ss -ltnp | grep -E ':(39NN|49NN) '`).
- **Figma**: a `01-design` não usa worktree de código. Trabalha no Figma, e o que escreve no repositório fica só na pasta da spec.
- Nenhuma task usa banco, bucket nem Docker: a API não muda, e os e2e do web rodam contra a API falsa.

## Decisões transversais

- **Os frames que o web segue**: contrato da `01-design`, com os node ids no `report.md` dela. Toda task de código lê os frames dela pelo MCP do Figma antes de escrever a tela, e um desvio do frame volta ao orquestrador.
- **A barra do topo e a largura**: contrato da `02-shell` (`PageBar`, `PageBody` e as cores da moldura e do painel).
- **O campo de senha e o molde fora do shell**: contrato da `03-paginas-de-conta` (`PasswordInput`, `AuthFrame`).
- **O toast**: contrato da `06-toasts` (`NoticeToast`).
- **Os primeiros passos**: contrato da `09-primeiros-passos` (a página, as etapas e `readGettingStartedProgress`).
- **Peças compartilhadas em `src/components/`**: o que mais de uma feature usa vai para `src/components/` (`layout/`, `form/`, `feedback/`, `navigation/`); o que só uma usa fica na feature. As features novas são `command-palette` e `onboarding`, e o layout de `(app)/` as compõe, porque uma feature não importa outra ([Arquitetura](../../docs/web/reference/arquitetura.md)).
- **A API é chamada só pelo servidor**, também na busca da paleta e no progresso dos primeiros passos: uma Server Action ou um Server Component, pelos arquivos de dados da feature ([Por que o web só chama a API do servidor](../../docs/web/explanation/por-que-o-web-so-chama-a-api-do-servidor.md)).
- **Sem JavaScript, nada se perde**: toda página continua funcionando como hoje; o que só existe com JavaScript (toast, paleta, atalhos, mostrar a senha, fechar o cartão por clique sem recarregar) não aparece sem ele.
- **Movimento**: toast, paleta, menus e diálogos respeitam `prefers-reduced-motion`.
- **Textos.** Valem os do `spec.md` e os de hoje do web; o que nenhum dos dois dá entra na tabela de textos do plano, para o gate da onda (Lições, "O plano lista os textos sem fonte na spec").
- **Os IDs de cenário no nome dos testes** são os desta spec.

## Plano de integração

- **Destino dos merges:** perguntado ao iniciar a implementação; o sugerido é A, a branch `spec/007-layout-moderno`, que vira um PR para a `main`.
- **Antes da onda 2:** a `01-design` verificada e o gate da onda 2 aprovado por você no arquivo Figma (convenção "design no Figma", `.mass-spec/context.md`).
- **A cada merge:**
  1. Atualizar a branch da task com a integração.
  2. Se a task mudou o `package.json`, rodar `pnpm install` e commitar o lockfile regenerado.
  3. Rodar os cenários da task e os das já integradas, com as lições sobre o `.next` e as portas.
  4. Conferir, nas telas da task, o texto contra o frame aprovado (Lições, "Texto de um quadro do Figma…").
  5. Rodar os checks do `.mass-spec/context.md`, seção Checks.
- **Merges da onda 3**: na ordem do grafo; no da `06` e no da `08`, conferir que o layout do shell monta o `Toaster` e a paleta. No da `08`, rodar também o e2e da `06`, porque as duas mexem no layout.
- **Stubs:** nenhum. As dependências de código são por `merge`; a da `07` sobre a `06` é por contrato, e a `07` só começa na onda 4, com a `06` já integrada.
- **Passos de qualidade:** por task de código, os do `.mass-spec/context.md`, seção Passos de qualidade. A `01-design` não tem código: os passos dela são as conferências do verificador da convenção "design no Figma".
- **Documentação, uma vez, na fase `integrate`:**
  - `/documentation-writer`;
  - `docs/web/reference/shell.md` (a moldura, a barra do topo, o breadcrumb, a largura por página, a paleta e o cartão);
  - `docs/web/reference/componentes.md` (`PageBar`, `PageBody`, `PasswordInput`, `NoticeToast`, os cards de configuração, a zona de perigo, as abas sublinhadas, os chips; o que o template mudou no `sidebar.tsx` e no `table.tsx`);
  - `docs/web/reference/paginas-de-conta.md` (o molde de duas metades, o mostrar senha, os avisos que viram toast, a confirmação do email que leva aos primeiros passos);
  - `docs/web/reference/tarefas.md`, `organizacoes.md`, `tema.md` (o painel e a moldura no escuro) e `testes.md`;
  - um documento novo em `docs/web/reference/` para os primeiros passos, e o how-to "Adicionar um item à paleta";
  - `docs/web/how-to/criar-uma-pagina.md` (o `PageBar` e o `PageBody` de toda página nova);
  - um ADR, se o toast e a paleta trouxerem dependências novas (skill `adr-writer`);
  - `docs/CHANGELOG.md` e `docs/glossario.md` (Primeiros passos, Paleta de comandos, Toast).

## Evidências previstas

Todos os outros cenários: teste automatizado, descrito no Passo do plano de cada task.

| Cenário | Evidência |
|---|---|
| CA-72 | A conferência do verificador da `01-design`: a tabela cenário → frame com os node ids, uma captura de cada frame em `tasks/01-design/evidence/`, os estados por tipo de página, o celular e os frames Dark |
| CA-01, CA-21, CA-22, CA-27, CA-29 | Além do teste automatizado, uma captura da tela no build de produção ao lado do frame aprovado, pelo verificador da task, em `evidence/` |
| CA-55, CA-59, CA-63 | Além do teste automatizado, exercitados contra a pilha real (API NestJS, PostgreSQL, Mailpit e o web do build de produção) pelo verificador da integração (Lições, "Exercitar os cenários também contra a pilha real"): o link do email no Mailpit, os convites gravados e a tarefa criada |
