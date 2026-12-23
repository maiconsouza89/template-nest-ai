# Contexto do repositório

<!-- Rígido: o bloco entre os marcadores (escrito pelos scripts) e os títulos "## Descoberta", "## Convenções", "## Checks" e "## Passos de qualidade". O resto é livre. -->

<!-- mass-spec:specs:start -->
**Spec ativa:** `008-performance-dos-testes`

| Spec | Fase |
|---|---|
| `001-tasks` | done |
| `002-redesign-saas` | done |
| `003-tarefas-redesign` | done |
| `004-organizacao-redesign` | done |
| `005-conta-redesign` | done |
| `006-upload-redesign` | done |
| `007-layout-moderno` | done |
| `008-performance-dos-testes` | done |
<!-- mass-spec:specs:end -->

## Descoberta

<!-- Só links para o que o repositório documenta e inferências do código, cada uma com o arquivo de onde saiu. Abra com o commit em que foi feita. Cada fase acrescenta aqui o que descobriu. -->

### `discover` · commit `a2231bf`

- Idioma: documentação e specs em pt-BR; código, commits e mensagens de log em inglês. A interface do web fica em pt-BR (`AGENTS.md`, `apps/web/AGENTS.md`, `CONTRIBUTING.md`).
- Documentação de agente: `AGENTS.md` na raiz (fluxo de entrega, documentação, commits); `apps/api/AGENTS.md` e `apps/web/AGENTS.md` por app; skills em `.claude/skills/` (`nestjs-*` para a API; `next-*` e `shadcn` para o web; `drizzle`, `turborepo`).
- Fluxo de spec próprio: não há outro fluxo de spec além desta skill, documentada em `docs/reference/mass-spec.md`. O repositório tem regras que se somam a ela: o Fluxo de entrega (`/simplify`, `/code-review`, `/documentation-writer` e os checks, em `AGENTS.md`, seção Fluxo de entrega) e a documentação em Diátaxis com `docs/CHANGELOG.md` e `docs/glossario.md` (`AGENTS.md`, seção Documentação). `docs/product/specs/` guarda specs de mudanças grandes feitas antes de implementar (`AGENTS.md`); as entregues são removidas (commits `b55f8c3`, `9652873`).
- Fato relevante ao brief: a API já tem a feature `tasks` completa, que é a feature de referência (`apps/api/src/tasks/`, `docs/api/reference/tarefas.md`, `docs/glossario.md`, termo **Tarefa**). O web não tem feature de tarefas (`apps/web/src/features/`: `account`, `auth`, `health`, `invitations`, `organizations`).
- Glossário: **Tarefa** é o registro da feature `tasks`; **Task** é um script do Turborepo (`docs/glossario.md`). Nesta spec, as tasks do breakdown seguem o vocabulário da skill.

### `specify` · commit `a2231bf`

- Contrato da feature de tarefas na API: `docs/api/reference/tarefas.md` (rotas, campos, quem pode chamar, erros `task_not_found` e `task_title_taken`).
- Padrões de produto do web para páginas de uma organização (listas, paginação por cursor, confirmação na URL, avisos na query string, mensagens dos erros, sem JavaScript): `docs/web/reference/organizacoes.md`.
- Sessão e ida ao login com `next`: `docs/web/reference/sessao.md`. Erros de formulário e confirmação: `docs/web/reference/componentes.md`.
- O cliente gerado do web já tem as rotas de tarefas: inferido de `apps/web/src/lib/api/schema.d.ts` (`/api/v1/organizations/{organizationId}/tasks`).
- ADRs que valem para o web: 0018 (API só do servidor), 0019 (cliente gerado), 0020 (shadcn com Base UI), 0021 e 0023 (sessão), 0022 (web por feature com fluxos isolados), em `docs/adr/`.
- Não há specs anteriores no formato atual em `.mass-spec/` nem lições registradas.

### `breakdown` · commit `a2231bf`

- Estrutura do web: `app` → `features` → `components` e `lib`; uma feature não importa outra, um fluxo não importa outro; só `features/` e `lib/session/` chamam a API (`docs/web/reference/arquitetura.md`, regras em `apps/web/.dependency-cruiser.cjs`).
- Testes do web: Vitest (`src/**/*.spec.ts(x)`) e Playwright (`test/e2e/*.e2e-spec.ts`) contra a API falsa `apps/web/test/fake-api.ts`, sem banco nem Docker (`docs/web/reference/testes.md`). A API falsa ainda não tem as rotas de tarefas (inferido de `apps/web/test/fake-api.ts`, comentário do topo).
- Os e2e usam as portas fixas 3901 e 4901 e reaproveitam um servidor que já esteja nelas fora do CI (`apps/web/playwright.config.ts`).
- O web tem um cookie só hoje, o da sessão (`apps/web/src/lib/session/cookie.ts`); cookie só se grava em Server Action ou Route Handler (mesmo arquivo, `session.ts`).
- Os componentes shadcn instalados não incluem diálogo nem menu (`apps/web/src/components/ui/`).
- Fluxo de git: a `main` só recebe pull request com squash, título em Conventional Commits (`CONTRIBUTING.md`, seção Pull requests).

### `discover` · commit `9baeba8` (spec `002-redesign-saas`)

- Desde `a2231bf`, a documentação de agente só mudou numa linha de `apps/web/AGENTS.md`; idioma, documentação de agente e fluxo de spec seguem os da descoberta acima (`git diff --stat a2231bf HEAD`). As skills de todos os apps ficam em `.claude/skills/`, na raiz (`AGENTS.md`, Fontes de consulta; commit `c74c082`).
- Fato relevante ao brief: parte do trabalho desta spec não é código, e sim o arquivo Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), editado pelo MCP do Figma (`plugin:figma`), com as skills `figma:figma-use`, `figma:figma-generate-library` e `figma:figma-generate-design`. Páginas atuais: Capa, Marca, Fundamentos, Componentes, Telas no computador, Telas no celular, E-mails (lidas pelo `get_metadata` nesta conversa).
- Fato relevante ao brief: a API já tem organizações, membros, convites e tarefas; as rotas atuais estão em `apps/api/openapi.json`. A lista de tarefas filtra só por `status` e pagina por cursor; não há busca, ordenação, contagem nem responsável; a conta só tem `GET /api/v1/users/me` (inferido de `apps/api/openapi.json`).
- Fato relevante ao brief: os e-mails que a API envia hoje são verificação, redefinição de senha, senha alterada e convite (inferido de `apps/api/src/auth/*.handler.ts`, `apps/api/src/auth/password-changed.notifier.ts`, `apps/api/src/organizations/organization-invitation.mailer.ts`).

### `discover` · commit `8a13e23` (spec `003-tarefas-redesign`)

- Desde `9baeba8`, a documentação de agente só mudou na lista de documentos de `apps/web/AGENTS.md` (shell, tema, item de navegação); idioma, documentação de agente e fluxo de spec seguem os das descobertas acima (`git diff --stat 9baeba8 HEAD`).
- Fluxo de spec: continua só esta skill. Muda o lugar do design no Figma: a partir desta spec ele é uma task da spec, e não trabalho do orquestrador fora do breakdown, como na Q-002 da `002-redesign-saas`. A regra está em Convenções, `design no Figma`.
- Vocabulário: o glossário passou a ter **Task da spec** (a unidade do breakdown) e **Task do Turborepo**, e "task" sozinho não se usa nos documentos (`docs/glossario.md`, mudança feita antes do `init` desta spec, ainda não commitada).
- Fato relevante ao brief: o arquivo Figma `andaime-ai` não tem telas de tarefas; o F09 Notas, com os estados de lista, busca, criação, detalhe, edição e exclusão, está na página Arquivo; a página Componentes tem Table, Empty, InputGroup, Badge, Tabs, Alert Dialog, Avatar e Select, e não tem Calendar, DatePicker nem Popover (lido pelo `get_metadata` em 2026-12-14). As seções de telas têm nomes de assunto ("Shell · menu lateral, Início, 404 e erro"), não números de fluxo, e o frame "Conventions" (`154:7`) de Telas no computador define nomes, larguras e montagem.
- Fato relevante ao brief: o web edita o prazo com `<input type="datetime-local">` (`apps/web/src/features/tasks/create/create-task-form.tsx`, `edit/edit-task-form.tsx`); `/tasks/new` é o único formulário de tarefas fora do `<Suspense>` (`docs/web/reference/arquitetura.md`, tabela de Cache Components).

### `discover` · commit `1da495f` (spec `004-organizacao-redesign`)

- Desde `8a13e23`, nem a documentação de agente (`AGENTS.md`, `apps/*/AGENTS.md`, `CONTRIBUTING.md`) nem esta skill mudaram; idioma, documentação de agente e fluxo de spec seguem os das descobertas acima (`git diff --stat 8a13e23 HEAD`). A convenção `design no Figma` vale para esta spec.
- Fato relevante ao brief: a API permite um ou mais `owner`s por organização, com a regra "ao menos um" (`LastOwnerError`, 409 `last_owner`); não há rota para excluir uma organização nem para transferir a propriedade (`docs/api/reference/organizacoes.md`, O último owner e Rotas; `apps/api/src/organizations/organizations.service.ts`). Tarefas, vínculos e convites têm `ON DELETE CASCADE` para `organizations` (`apps/api/src/tasks/tasks.table.ts`, `apps/api/src/organizations/organizations.table.ts`).
- Fato relevante ao brief: o único e-mail de organização é `organization-invitation` (`apps/api/src/mail/templates/`, `organization-invitation.mailer.ts`); os e-mails "propriedade transferida" e "removido da organização" já têm frames no Figma, desenhados na etapa 3 da `002-redesign-saas` (`.mass-spec/002-redesign-saas/spec.md`, Design no Figma).
- Fato relevante ao brief: no web, a organização é uma página só, `/organizations/<id>`, com renomear, membros, convites e sair em seções; confirmações por parâmetro na URL (`?remove=`, `?leave=1`, `?cancelInvitation=`, `?changeRole=`) com o `ConfirmCard`; listas por cursor na URL ("Mais membros", "Mais convites", "Próxima página"); ações escondidas pelo papel em `apps/web/src/features/organizations/organization-abilities.ts`; um fluxo por ação em `apps/web/src/features/organizations/` (`list`, `create`, `detail`, `rename`, `invite`, `change-role`, `remove-member`, `leave`). Documentado em `docs/web/reference/organizacoes.md`.
- Fato relevante ao brief: o bug #79 vem de `previewInvitation()` (`apps/web/src/features/invitations/preview-invitation.api.ts`), a única função de dados que lança em vez de devolver um `ApiAnswer`; `accept-invitation.tsx` e `previewed-invitation.tsx` não a capturam, e a página de erro genérica aparece. `docs/web/reference/paginas-de-conta.md`, Aceitar convite, documenta isso como esperado.
- Fato relevante ao brief: a conta não tem nome (`apps/api/src/users/users.table.ts`); membros e quem convidou aparecem pelo email. A resposta do convite traz `invitedBy` só com o `id` (`apps/api/src/organizations/organizations.mapper.ts`).

### `plan`, onda 2 · commit `fdac713` (spec `003-tarefas-redesign`)

- No estilo `base-nova`, `table`, `tabs`, `input-group`, `empty`, `select` e `popover` não trazem dependência nova; o `calendar` traz `react-day-picker` e `date-fns` (registro do shadcn, lido pelo MCP `shadcn` em 2026-12-15).
- `useFieldChecks()` confere os controles pelo nome, em `form.elements`, e só `<input>`, `<textarea>` e `<select>` (`apps/web/src/lib/form/use-field-checks.ts`).
- Os e2e do web trazem no nome o ID do cenário da spec que os criou, e os IDs se repetem entre specs: `tasks-list`, `tasks-filter` e `task-create` têm `CA-13` a `CA-26` da `001-tasks` (inferido de `apps/web/test/e2e/*.e2e-spec.ts`).
- O `POST /__tasks` da API falsa já aceita `assignee`, o email de um membro, e o autor é sempre `ana@example.com` (`apps/web/test/fake-api.ts`).
- O `GET /organizations/:id/members` responde `userId`, `email`, `role` e `joinedAt` (`apps/web/src/lib/api/schema.d.ts`, `MemberResponse`).

### `plan`, onda 3 · commit da integração depois da `04-web-criar` (spec `003-tarefas-redesign`)

- O e2e do web não controla o relógio do servidor: `page.clock` só muda o do navegador. Um cenário que depende do "agora" do servidor usa datas relativas a hoje no e2e e as datas literais num teste de view que recebe `now`.
- O registro de pedidos da API falsa (`requestsTo()`) guarda o método, o caminho e os cabeçalhos, sem o corpo. O que a API recebeu se confere pelo estado dela (`readTasks()`) ou no teste da Server Action.
- `readActiveOrganization()` é memorizada por pedido (`cache()`), e `getAuthenticatedApi()` só lê o cookie, sem chamar a API; um segundo componente da mesma página pode chamar as duas (`apps/web/src/lib/session/`).
- O `ConfirmCard` (`apps/web/src/components/confirm/`) é usado pelas organizações; a página da tarefa deixa de usá-lo, e ele continua.

### `plan`, onda 2 · commit `06bee90` (spec `004-organizacao-redesign`)

- O que chega por streaming, dentro de `<Suspense>`, não aparece sem JavaScript: o HTML traz o `fallback`, e um script troca o conteúdo depois. Numa rota que exporta `instant = false`, o conteúdo dinâmico fora de `<Suspense>` sai no HTML e aparece sem JavaScript (`apps/web/node_modules/next/dist/docs/app/api-reference/file-conventions/route-segment-config/instant.md`; protótipo no Next 16.5.1, numa cópia descartável do repositório, em 2026-12-15).
- O `notFound()` de um layout não é pego pelo `not-found.tsx` da pasta dele. Numa pasta sem `not-found.tsx`, o `notFound()` da página sobe para o `not-found.tsx` da pasta de cima, que troca o layout e a página (`layout.md` e `not-found.md`, na mesma documentação; o mesmo protótipo).
- Numa rota bloqueante, a página do `notFound()` só aparece com JavaScript: sem ele, o corpo da resposta sai vazio (o mesmo protótipo).
- Um layout não recebe a query string e não é renderizado de novo numa navegação entre as páginas dele; `useSelectedLayoutSegment()`, num Client Component, dá o segmento da página também no HTML do servidor (`layout.md`, Query params e Pathname; o mesmo protótipo).
- A API falsa cria toda organização em 01/12/2026 (`CREATED_AT`, em `apps/web/test/fake-api.ts`), e `POST /__organizations` não aceita outra data.
- A lista de tarefas esconde o botão do título quando a organização não tem tarefa, e os frames da lista de organizações fazem o mesmo (`docs/web/reference/tarefas.md`, Lista; frame `385:4709`).

### `plan`, onda 3 · commit `78e8e5f` (spec `004-organizacao-redesign`)

- Uma lista com **Carregar mais** é um Client Component, que guarda as linhas no estado; a página, no servidor, não consegue passar a ela uma função que monte as ações de cada linha, como passa hoje (`memberActions`, em `apps/web/src/app/(app)/organizations/[organizationId]/members/page.tsx`). E a regra `flow-not-to-flow` não deixa a lista de um fluxo importar o diálogo de outro (`apps/web/.dependency-cruiser.cjs`). O fluxo `invite/` já junta o formulário, a lista e o cancelamento, com duas Server Actions (`docs/web/reference/organizacoes.md`, tabela dos fluxos).
- O `FieldSelect` das tarefas não importa nada da feature e não avisa a escolha: o `Select` dele não tem `onValueChange` (`apps/web/src/features/tasks/form/field-select.tsx`). O `Select.Root` do Base UI tem `onValueChange(value, eventDetails)` (Context7, `/websites/base-ui_react`, lido em 2026-12-15; o repositório usa `@base-ui/react` `^1.9.0`).
- A API falsa aceita membro sem conta: `POST /__organizations` e `POST /__organizations/:id/members` dão um `userId` ao email (`userIdOf()`, em `apps/web/test/fake-api.ts`). Só `ana@example.com` e `bia@example.com` têm conta desde o início (`FAKE_ACCOUNTS`). Quem entra por essas rotas entra em 01/12/2026 (`CREATED_AT`), salvo o `joinedAt` do `POST /__organizations`.
- Três e2e de fora das listas do `breakdown.md` usam as telas que a onda 3 troca: `organization-detail` (os testes "lists the members" e "pages the members" e o CA-32 leem a seção e a lista de hoje, e o `membersCursor`), `organization-invitations` (a seção de membros vista por um `member`) e `active-organization-changes` (sai da organização pela confirmação `?leave=1`).
- A API espera o envio do e-mail antes de responder à remoção de um membro e à transferência (`notify()`, em `apps/api/src/organizations/organizations.service.ts`), e o SMTP pode segurar o envio por mais de 5 s (`apps/api/src/mail/mail.module.ts`, `timeouts`). O arquivo de dados do convite já espera 30 s por isso (`apps/web/src/features/organizations/invite/invite.api.ts`); o de remover espera 5 s.
- O aviso `member-removed` tem "remove" no nome: um teste que confere que a URL "nunca teve remove" olha o parâmetro `remove`, e não o texto da URL (`apps/web/src/lib/navigation.ts`).

### `plan`, onda 4 · commit `43408a8` (spec `004-organizacao-redesign`)

- O Base UI posiciona a lista de um `Select` pela janela, e um `transform` no popup de um diálogo a desloca. O `dialog.tsx` é centralizado sem `transform` desde o commit `16af8e0`, com o comentário no arquivo; o `alert-dialog.tsx` continua com `-translate-x-1/2 -translate-y-1/2` (`apps/web/src/components/ui/`). O helper `expectListByField()` confere a posição da lista no e2e (`apps/web/test/e2e/support.ts`).
- O `OrganizationMembersView` ganha um `key` novo a cada leitura da primeira página, e o que a página passa em `toolbarActions` fica dentro dele: um diálogo ali fecha a cada `redirectToArea()` e a cada `refresh()` (`apps/web/src/features/organizations/members/organization-members.tsx`).
- O `ConfirmCard` só é importado por `invite/cancel-invitation-action.tsx`, e o `organization-cursors.ts`, só pelo fluxo `invite/` (`grep` em `apps/web/src/`).
- O `POST /__invitations` da API falsa aceita `expiresAt`, e quem convida é sempre `ana@example.com`; a lista só traz os convites que não venceram, pelo relógio real (`isPending()`, em `apps/web/test/fake-api.ts`).
- O `invitedBy` da resposta do convite nunca é nulo (`InvitationResponse`, em `apps/web/src/lib/api/schema.d.ts`).
- Três testes do e2e `organization-roles` usam a seção "Convites pendentes" e o formulário de convidar de hoje: "a member only sees and leaves", "an admin invites only as a member" e "an invitation refused by a role that changed". Os testes do e2e `organization-invitations` trazem os IDs `CA-21` a `CA-26` da spec que os criou.

### `discover` · commit `68830a1` (spec `005-conta-redesign`)

- Desde `1da495f`, a documentação de agente só mudou numa linha de `apps/web/AGENTS.md`, e esta skill não mudou; idioma, documentação de agente e fluxo de spec seguem os das descobertas acima (`git diff --stat 1da495f HEAD`). A convenção `design no Figma` vale para esta spec.
- Fato relevante ao brief: a conta não tem nome nem rota de escrita; a API só tem `GET /users/me` e, para administradores, `GET /users` (`apps/api/src/users/users.controller.ts`, `users.table.ts`).
- Fato relevante ao brief: o CLI de usuários não cria contas: `users:promote <email>` torna `admin` uma conta que já existe (`apps/api/src/users/users.cli.ts`). O brief (Q16 e Q18) supunha um CLI que cria contas; ele não muda nesta spec, e o administrador do sistema que se exclui é reposto promovendo outra conta.
- Fato relevante ao brief: a sessão é gravada pela tabela `sessions` com a coluna `metadata` (jsonb), que ninguém preenche hoje; o login chama `SignInService.signIn(user.id, { method: 'password' })` sem metadata (`apps/api/src/auth/sessions.table.ts`, `auth.service.ts`). O `SessionService` do `@nestjs/authentication` tem `list(userId)`, `revoke(sessionId, { userId })`, `revokeAll(userId, { except })` e `rotate()` (`apps/api/node_modules/@nestjs/authentication/dist/session/session.service.d.ts`).
- Fato relevante ao brief: o web repassa à API o `X-Forwarded-For` que recebeu, e não o `User-Agent` do navegador (`apps/web/src/lib/api/request-api.ts`); o login e o cadastro do web abrem a sessão por `src/lib/session/sign-in.ts`.
- Fato relevante ao brief: a sessão não tem chave estrangeira para `users`; as sessões de uma conta excluída ficam até vencer e não autenticam ninguém, porque `SessionAuthProvider.validate()` carrega a conta a cada requisição (`apps/api/src/auth/sessions.table.ts`, `session-auth.provider.ts`).
- Fato relevante ao brief: excluir uma conta hoje cascateia o vínculo (`organization_members.user_id`, `on delete cascade`) e os convites que ela enviou (`organization_invitations.invited_by`, `on delete cascade`); o autor e o responsável da tarefa ficam `null` (`apps/api/src/organizations/organizations.table.ts`, `apps/api/src/tasks/tasks.table.ts`). Nenhuma rota exclui conta.
- Fato relevante ao brief: o cadastro aceita `organizationName` (obrigatório, de 1 a 100) ou `invitationToken`, um dos dois (`z.xor`, em `apps/api/src/auth/auth.schemas.ts`); o formulário do web pede Nome da organização (`apps/web/src/features/auth/register/register-form.tsx`).
- Fato relevante ao brief: os emails da API são `email-verification`, `password-reset`, `password-changed`, `organization-invitation`, `organization-member-removed` e `organization-ownership-transferred` (`apps/api/src/mail/templates/`); não há "conta excluída".
- Fato relevante ao brief: no web, `/account` é uma página só, dentro do shell, com `AccountDetails` (`apps/web/src/app/(app)/account/page.tsx`, `apps/web/src/features/account/`).

### `plan`, onda 2 · commit `1d6dcbf` (spec `005-conta-redesign`)

- Só o login abre sessão: o `register` não chama `signInService.signIn` (`apps/api/src/auth/auth.service.ts`). O contrato da `04-api-sessoes` diz "no login e nos dois cadastros".
- O `@nestjs/authentication` 1.0.0 instalado aceita `session.metadata` na configuração do `AuthenticationModule` (tipos do pacote e `sign-in.service.js`, em `apps/api/node_modules/@nestjs/authentication/`).
- O `Person` já existe, com uma linha (inicial e email), e as telas de pessoas já passam por ele (`apps/web/src/components/identity/person.tsx`).
- A API falsa não cria organização quando o cadastro traz `organizationName`, e não guarda o body das chamadas (`apps/web/test/fake-api.ts`).
- A trava da organização não barra a entrada de membros, e quem sai de uma organização perde os convites que enviou (`apps/api/src/organizations/`).
- O `newPasswordSchema` mora em `apps/api/src/auth/auth.mapper.ts` desde a `03-api-senha`, porque `*.schemas.ts` é privado da feature (`apps/api/.dependency-cruiser.cjs`).

### `plan`, onda 3 · commit `e7f966b` (spec `005-conta-redesign`)

- A regra do Nome da conta (`NAME_LIMITS`, `NAME_MESSAGES`) mora na feature `auth`, que a feature `account` não pode importar (`apps/web/src/features/auth/account-fields.ts`; `apps/web/.dependency-cruiser.cjs`).
- As abas da área da organização e o hook `useFieldValue` moram dentro da feature `organizations` (`apps/web/src/features/organizations/`, `organization-tabs.tsx` e `rename-organization-form.tsx`).
- A API falsa não tem como tornar uma conta administradora do sistema: `PATCH /__accounts` só aceita o nome (`apps/web/test/fake-api.ts`).
- O `apps/web/turbo.json` repassa `E2E_*` ao `test:e2e` (`passThroughEnv`); dois verificadores da onda 2 relataram precisar de `--env-mode=loose` para as portas da task chegarem ao Playwright, o que não foi conferido.

### `discover` · commit `2228fe6` (spec `006-upload-redesign`)

- Desde `68830a1`, nem a documentação de agente (`AGENTS.md`, `apps/*/AGENTS.md`, `CONTRIBUTING.md`) nem esta skill mudaram (`git diff --stat 68830a1 HEAD`); idioma, documentação de agente e fluxo de spec seguem os das descobertas acima. A convenção `design no Figma` vale para esta spec.
- Fato relevante ao brief: a API não guarda arquivos; nem `@nestjs/storage` nem `sharp` estão instalados, e as tabelas `users` e `organizations` não têm coluna de imagem (`apps/api/package.json`, `apps/api/src/users/users.table.ts`, `apps/api/src/organizations/organizations.table.ts`).
- Fato relevante ao brief: o `@nestjs/storage` é first-party, com `S3Disk` (fala S3 por `fetch`, sem o SDK da AWS; opções `bucket`, `region`, `endpoint`, `forcePathStyle`, `credentials`, `publicUrl`), `InMemoryDisk` para testes e `uploadToDisk()` para o `FileInterceptor()` do `@nestjs/platform-node`, que confere o tipo pelos primeiros bytes (documentação do Nest, `application/file-storage` e `http/file-upload`, pelo Context7).
- Fato relevante ao brief: os testes de integração e e2e da API sobem o PostgreSQL em container pelo Testcontainers, uma vez por execução, num global setup do Vitest (`apps/api/test/database/postgres-container.global-setup.ts`, `@testcontainers/postgresql` em `apps/api/package.json`); o `docker-compose.yml` tem só `postgres` e `mailpit`.
- Fato relevante ao brief: a imagem da API parte de `node:26.15.0-slim` (Debian, glibc) (`apps/api/Dockerfile`).
- Fato relevante ao brief: o web não define Content-Security-Policy: o `next.config.ts` só põe `Referrer-Policy` nas páginas de token, e o `proxy.ts` não escreve cabeçalho de segurança (`apps/web/next.config.ts`, `apps/web/src/proxy.ts`). O brief (Q10 e Q14) supunha um `img-src` a liberar.
- Fato relevante ao brief: o web não muda o limite do corpo da Server Action (`experimental` sem `serverActions.bodySizeLimit`, em `apps/web/next.config.ts`).
- Fato relevante ao brief: o avatar de pessoa e o de organização são `PersonAvatar` e `OrganizationAvatar`, em `apps/web/src/components/identity/`, sobre o `Avatar` do shadcn com Base UI, que já exporta `AvatarImage` e `AvatarFallback` (`apps/web/src/components/ui/avatar.tsx`); hoje só usam o `AvatarFallback`, com as iniciais.

### `breakdown` · commit `2228fe6` (spec `006-upload-redesign`)

- A API tem uma pasta por feature em `apps/api/src/` (`account`, `auth`, `organizations`, `tasks`, `users`) e a infraestrutura em `config/`, `database/`, `http/`, `health/` e `mail/`; a configuração é um arquivo por assunto em `apps/api/src/config/`, validado por `env.schema.ts`.
- Os projetos do Vitest da API são `unit`, `int` e `e2e`, com um global setup só, o do PostgreSQL (`apps/api/vitest.config.ts`).
- A imagem de produção da API tem um teste próprio, `apps/api/test/image/smoke.sh`, que o CI roda depois do `docker build`.
- A API falsa do web tem controles sob `/__*`, entre eles `PATCH /__accounts` e `POST /__organizations` (`apps/web/test/fake-api.ts`); não há `PATCH /__organizations`.
- O `Avatar` do shadcn tem os tamanhos `sm`, `default` e `lg`, e o `AvatarImage` com `object-cover` (`apps/web/src/components/ui/avatar.tsx`).
- `OrganizationResponse` traz `id`, `name`, `role`, `memberCount`, `ownerCount`, `createdAt` e `updatedAt`; `UserResponse`, `id`, `email`, `name`, `emailVerified`, `role`, `createdAt` e `updatedAt` (`apps/api/openapi.json`).

### `discover` · commit `38c8f8a` (spec `007-layout-moderno`)

- Desde `2228fe6`, a documentação de agente (`AGENTS.md`, `apps/*/AGENTS.md`, `CONTRIBUTING.md`) e esta skill não mudaram; só o `docs/glossario.md` mudou (`git diff --stat 2228fe6 HEAD`). Idioma, documentação de agente e fluxo de spec seguem os das descobertas acima, e a convenção `design no Figma` vale para esta spec.
- Fato relevante ao brief: o protótipo do brief fica fora do repositório, no canvas `https://claude.ai/artifact/LrQskh8q8JCSzHqG9WTSq8`, feito nesta conversa com os tokens de `apps/web/src/app/globals.css`; os achados da auditoria que o motivaram estão na conversa, não em `docs/`.
- Fato relevante ao brief: todas as páginas do shell ficam numa coluna de `max-w-3xl` (`apps/web/src/app/(app)/layout.tsx`, linha 86), e a barra do topo fica fora do `SidebarInset`, com só o botão de recolher e o nome da seção (mesmo arquivo; `docs/web/reference/shell.md`, Partes do shell).
- Fato relevante ao brief: o `Sidebar` do shadcn instalado já tem as variantes `sidebar`, `floating` e `inset`, e o `SidebarInset` já arredonda e dá sombra com `peer-data-[variant=inset]` (`apps/web/src/components/ui/sidebar.tsx`, linhas 166 e 326); hoje o layout usa a variante padrão.
- Fato relevante ao brief: as abas das áreas de organização e de conta são links com a aparência do `Tabs` do shadcn (`apps/web/src/components/navigation/link-tabs.tsx`), as mesmas pílulas das abas de status da lista de tarefas.
- Fato relevante ao brief: as páginas de conta usam o `OutsideAppLayout` com uma coluna de `max-w-sm` (`apps/web/src/app/(auth)/layout.tsx`, `apps/web/src/features/shell/outside-app-layout.tsx`).
- Fato relevante ao brief: o web não tem toast, `Kbd` nem `Command` instalados (`apps/web/src/components/ui/`); os avisos de sucesso vêm da query string (`?notice=…`), como em `docs/web/reference/componentes.md`.
- Fato relevante ao brief: os tokens de cor seguem `.mass-spec/002-redesign-saas/design/tokens.md`, com o `--sidebar` (0,215) mais claro que o `--background` (0,17) no modo escuro (`apps/web/src/app/globals.css`).

### `discover` · commit `c0b5562` (spec `008-performance-dos-testes`)

- Desde `38c8f8a`, a documentação de agente só mudou em `apps/web/AGENTS.md` e em `docs/glossario.md` (`git diff --stat 38c8f8a HEAD`); esta skill não mudou. Idioma, documentação de agente e fluxo de spec seguem os das descobertas acima. Esta spec não tem design no Figma: não muda tela nenhuma.
- As decisões do brief vêm de uma entrevista feita antes do `init`: Q-002 a Q-012 de `.mass-spec/008-performance-dos-testes/questions.md`.
- Fato relevante ao brief: o CI de um pull request leva de 13 a 15 min, e o job `Test (e2e)` é quase todo esse tempo; os outros jobs terminam em cerca de 1 min (`gh run view`, execuções 51068848887, 51060602491 e 51140043701, de 2026-12-22). Dentro dele, o Playwright do web leva de 11,7 a 13,3 min para 604 testes com 1 worker, e o e2e da API, cerca de 40 s para 309.
- Fato relevante ao brief: a suíte do web passou inteira em 3 cópias isoladas ao mesmo tempo, com `--shard=1/3` a `3/3`, cada uma com o seu servidor e a sua API falsa (medido em 2026-12-22, build de `c0b5562`). O login pelo formulário somou 25% do tempo dos testes, em 487 deles.

### `specify` · commit `c0b5562` (spec `008-performance-dos-testes`)

- Regra "uma regra, uma prova", hoje só da API: `docs/api/explanation/estrategia-de-testes.md`. As camadas do web, a API falsa e a regra atual das Server Actions: `docs/web/reference/testes.md`, que também registra a falta dos testes de jornada.
- Jobs do CI, `CI passed` e só o que foi afetado: `docs/reference/entrega.md`, seções Jobs e Só o que foi afetado; `.github/workflows/ci.yml`.
- Termos: **CI**, **Teste e2e**, **Teste unitário** (`docs/glossario.md`). "Shard" e "teste de jornada" ainda não estão nele.
- Inferido dos logs do CI (execuções 50306163693 e 51068848887): o teste instável é sempre o CA-21 de `apps/web/test/e2e/shell-a11y.e2e-spec.ts` no tema Escuro, com o menu aberto a 390px. O axe leu o avatar da organização com contraste de 1,01, o de um painel no começo do fade.
- Server Actions sem teste no Vitest: as de `apps/web/src/features/` em `tasks/create`, `tasks/delete`, `auth/login`, `auth/register`, `auth/password-reset`, `auth/email-verification`, `auth/user-menu`, `onboarding/steps`, `invitations` e `active-organization` (pastas com `actions.ts` e sem `*actions.spec.ts`).

### `plan`, onda 1 · commit `c0b5562` (spec `008-performance-dos-testes`)

- O Turborepo entrega o que vem depois de `--` só à task pedida na linha de comando, e não às dependências dela; o hash das dependências muda mesmo assim (documentação do pacote `turbo` 2.11.14, `docs/reference/run.mdx` e `docs/crafting-your-repository/caching.mdx`; conferido num projeto mínimo). O `--dry` mostra o argumento também nas dependências.
- O `actionlint` da máquina aponta hoje só avisos do shellcheck em `.github/workflows/ci.yml` (`SC2086`, pelo `$AFFECTED` sem aspas de propósito, e `SC2016`). Ele não é um check do repositório.

### `plan`, onda 2 · commit `f420ca5` (spec `008-performance-dos-testes`)

- O Playwright carrega a configuração de novo em cada worker, com `TEST_PARALLEL_INDEX` definida: um `baseURL` e um `process.env.FAKE_API_URL` calculados dela dão a cada worker o seu par de servidores, sem mudar os arquivos de teste (conferido numa configuração mínima com 2 workers, no Playwright 1.66; documentação do Playwright, Parallelism, "Worker index and parallel index").
- A API falsa já abre uma sessão sem o formulário: `POST /__sessions`, usado por `openOtherSession()` de `apps/web/test/e2e/support.ts`. O `signIn()` é chamado em 50 dos 55 arquivos de e2e do web.
- `apps/web/src/lib/session/cookie.ts` tem `import 'server-only'`: um teste do Playwright não o importa.

## Convenções

### design no Figma · spec `003-tarefas-redesign` (decidido com o usuário antes do `init`, G2 a G4 e G17 a G19 do brief)

- O design de uma fatia no arquivo `andaime-ai` é uma task da spec, sozinha na primeira onda; as tasks da spec de código dependem dela por `merge`, e o gate da onda seguinte é a aprovação do design pelo usuário no arquivo.
- Os cenários do `spec.md` vêm antes do design e são o que ele atende; uma mudança de cenário que o design exija volta ao usuário antes de entrar no `spec.md`.
- O implementador desenha pelo MCP do Figma (skills `figma:figma-use` e `figma:figma-generate-design`); o verificador, que não desenhou, confere: cada cenário tem o frame que o mostra (tabela cenário → nome do frame e node id); os estados da Q19 da `002-redesign-saas` por tipo de página no computador, e no celular o estado padrão e os que mudam o layout; as convenções do frame "Conventions" (nomes `página / estado / 1440` e `/ 390`, instâncias dos componentes sem desanexar, variáveis para cores e espaços); textos em pt-BR com os termos do `docs/glossario.md` e os rótulos dos cenários iguais nos frames; um frame de cada página no modo Dark; uma captura de cada frame em `evidence/`.
- Uma task da spec de design por fatia, com o computador (1440) e o celular (390).
- O `contract.md` da task de design lista, na seção Expõe, os frames pelo nome, com o cenário de cada um; o `report.md` dela registra o node id de cada frame, e as tasks de código abrem os frames por ele. Frame a mais ou a menos é mudança de contrato.
<!-- As regras gerais de cada área do repositório, uma subseção "### <área>" por área (um app, um pacote, a raiz), cada regra com o arquivo onde está escrita. Escritas na fase plan da primeira spec que toca a área, aprovadas no gate da onda e reaproveitadas pelas specs seguintes. Implementador e verificador leem as áreas que a task toca. -->

### `apps/api` · commit `8a13e23` (spec `003-tarefas-redesign`)

- Antes de escrever código Nest, carregar as skills `nestjs-*` que cobrem a tarefa e, para o Drizzle, a `drizzle`, de `.claude/skills/`; depois o Context7 e a web. Consultar o Context7 antes de usar uma biblioteca nova ou uma API dela que o repositório ainda não usa. Divergir dessas fontes vai ao usuário antes de implementar (`AGENTS.md`, Fontes de consulta).
- Uma feature é um módulo em `src/<feature>/`, com controller, service, repositório, schemas e testes juntos; `src/tasks/` é a referência. Antes de mexer num módulo, ler o documento dele em `docs/api/reference/` (`apps/api/AGENTS.md`, Arquitetura).
- Uma feature usa outra só pelos arquivos públicos (`*.module`, `*.service`, `*.table`, `*.errors`, `*.mapper`), sem dependência circular nem `forwardRef`; a infraestrutura não importa feature (`docs/api/reference/arquitetura.md`, Regras do dependency-cruiser e Antipatterns).
- O controller só cuida de HTTP e passa o resultado pelo mapper; o service guarda a regra, sem Drizzle, e abre a transação com `@Transactional()`; o repositório, classe concreta, consulta por `this.txHost.tx` (`docs/api/reference/arquitetura.md`, Camadas; `docs/api/reference/banco-de-dados.md`, Injeção e Transações; ADRs 0012 e 0014).
- Todo `@Body`, `@Query` e `@Param` declara um schema Zod, inclusive o `:id` (`z.uuid()`); `.optional()` para campo que pode faltar, `.nullable()` só quando `null` limpa o campo, `z.coerce` para números da query (`docs/api/reference/arquitetura.md`, Validação de entrada; ADR 0013).
- Erro de domínio fica em `<feature>.errors.ts`, estende a exceção do Nest com um `errorCode` em snake_case e leva `{ cause }` quando converte outro erro; todo `errorCode` novo entra no Catálogo (`docs/api/reference/pipeline-http.md`, Erros de domínio e Catálogo; `docs/api/how-to/criar-erro-de-dominio.md`; ADR 0011).
- A resposta passa pelo mapper, que lista os campos um a um; o schema Zod dela fica no mapper, com `.meta({ id, example })`; toda rota declara a resposta de sucesso com `@Api*Response({ standardSchema })`; datas em ISO 8601 (`docs/api/reference/pipeline-http.md`, O que entra no documento; `docs/api/reference/arquitetura.md`, Contrato HTTP).
- Depois de mudar uma rota, um schema ou um `@Api*`, `pnpm generate`; `apps/api/openapi.json` e o `schema.d.ts` do web vão no mesmo commit (`AGENTS.md`, Comandos; `docs/api/reference/pipeline-http.md`, Documento versionado).
- Toda query de recurso de uma organização filtra por `organizationId`, depois de o service conferir a participação; update e delete são uma operação condicional com `returning()`; unicidade decidida pela constraint (`docs/api/reference/arquitetura.md`, Banco de dados; `docs/api/reference/banco-de-dados.md`, Violação de unicidade).
- Dentro de `@Transactional()`: nada de HTTP, email ou fila, nenhum erro de banco capturado para seguir em frente, nenhum `Promise.all` de queries (`docs/api/reference/banco-de-dados.md`, Transações).
- Lista pagina por cursor, pedindo `limit + 1` linhas, sem `OFFSET`, a partir do `pageQuerySchema` (`docs/api/reference/banco-de-dados.md`, Paginação; `docs/api/how-to/paginar-uma-lista.md`).
- Mudança de tabela vem com migration gerada pelo `pnpm db:generate --name=…` e revisada, nunca pelo `drizzle-kit push`; migration já aplicada noutro ambiente não se edita (`docs/api/how-to/criar-migration.md`; `docs/api/reference/arquitetura.md`, Banco de dados).
- Testes por camada, pelo sufixo: `*.spec.ts` unitário, `*.int-spec.ts` integração, `test/*.e2e-spec.ts` e2e; cada regra testada uma vez, na camada mais barata; corrida com chamadas simultâneas no `*.int-spec.ts`; o e2e valida a resposta com o schema do mapper (`docs/api/reference/testes.md`, Camadas e O que testar em cada camada; ADR 0010).
- ESM: import relativo termina em `.js`, classe injetada nunca por `import type`; nada de `any` nem de promise solta (`docs/api/reference/arquitetura.md`, Injeção de dependência e ESM; Regras do oxlint).
- `process.env` só em `src/config/env.schema.ts`; a configuração é lida pelo namespace (`docs/api/reference/arquitetura.md`, Regras do oxlint e Configuração).
- Log com `new Logger(Classe.name)` e parâmetros estruturados, sem segredo (`docs/api/reference/arquitetura.md`, Erros e logs).
- O revisor confere o diff contra o `REVIEW.md` e os Casos aceitos de `docs/api/reference/arquitetura.md`.
- `apps/api/src/mail/templates/` fica fora do Prettier e não é reformatada; um template novo segue os vizinhos, com os estilos inline numa linha (`.prettierignore`). Regra acrescentada na onda 2 da spec `005-conta-redesign`.
- O escopo do commit é a pasta de `src/` tocada; mudança incompatível de contrato HTTP leva `!` e o rodapé `BREAKING CHANGE:` (`CONTRIBUTING.md`, Escopos e Mudanças incompatíveis).

### `apps/web` · commit `a2231bf`, revisto em `9baeba8` (spec `002-redesign-saas`)

- Antes de escrever código Next, consultar a documentação empacotada em `apps/web/node_modules/next/dist/docs/`; depois as skills do Next, a `shadcn` (componente de `src/components/ui/` ou formulário), o Context7 e a web, nessa ordem (`apps/web/AGENTS.md`, Fontes de consulta).
- Interface em pt-BR, código em inglês (`apps/web/AGENTS.md`, Projeto).
- A API só se chama do servidor, por um arquivo de dados `*.api.ts` de uma feature, que recebe o cliente e devolve um resultado simples (`ApiAnswer`), sem React nem Next, ou por `src/lib/session/`. Quem cria o cliente é a Server Action ou o Server Component (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/arquitetura.md`, A divisão dentro de uma feature).
- Toda página nasce fechada: a página e cada Server Action fechada chamam `getCurrentUser()`, ou usam `getAuthenticatedApi()` e, num 401, `endRefusedSession()` (`apps/web/AGENTS.md`, Regras do app).
- Formulário fora de `<Suspense>`, com os erros do padrão de `docs/web/reference/componentes.md`, seção Erros de formulário (`apps/web/AGENTS.md`, Regras do app).
- Componente que lê a API chama `await connection()` antes; componente dinâmico dentro de `<Suspense>`; nada que dependa de cookie ou da API em `'use cache'`; nada no topo de um módulo lê o ambiente; o cliente não usa `client.use()` (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/arquitetura.md`, Cache Components).
- A área da organização, `/organizations/<id>` e as abas dela, é a exceção à regra do componente dinâmico dentro de `<Suspense>`: é uma rota bloqueante. O layout e as páginas das abas exportam `instant = false`, e a organização e a primeira página de cada lista são lidas fora de `<Suspense>`, para o cabeçalho, o formulário do nome e as listas aparecerem sem JavaScript. O `connection()` continua. As outras páginas seguem a regra (`.mass-spec/004-organizacao-redesign/spec.md`, Área da organização no web e CA-32; `.mass-spec/004-organizacao-redesign/questions.md`, Q-010). Desde a spec `007-layout-moderno`, as rotas bloqueantes são três, a área da organização, a área da conta e `/getting-started`, e as duas áreas não têm mais `layout.tsx`: cada página de aba exporta `instant = false` e monta o cabeçalho e as abas pelo `OrganizationTab` ou pelo `AccountTab` (`docs/web/reference/arquitetura.md`, Rota bloqueante).
- `src/app/` só tem os arquivos especiais do Next, e a página compõe o que as features exportam. Imports num sentido só, `app` → `features` → `components` e `lib`; uma feature não importa outra; um fluxo não importa outro, e o que dois dividem fica na raiz da feature (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/arquitetura.md`, Pastas e Fluxos de uma feature). O `pnpm lint` confere pelo dependency-cruiser.
- Todo caminho com aviso (`?notice=`) fica em `src/lib/navigation.ts`, no grupo da página de destino (`docs/web/reference/arquitetura.md`, Caminhos com aviso ou com token).
- Só `import 'server-only'` nos arquivos que leem cookie ou criam o cliente; nada disso chega a um `'use client'` (`docs/web/reference/arquitetura.md`, Código só de servidor).
- Testes: o arquivo de dados é testado no Vitest contra a API falsa (`useFakeApi()`), em cada resposta que quem o usa distingue; o componente síncrono (view) com o Testing Library; o assíncrono, a Server Action e o que lê cookie, só no e2e (`docs/web/reference/testes.md`, Unidade).
- Rota da API que o web passa a chamar ganha a resposta na API falsa, tipada pelo `schema.d.ts`, e uma linha no comentário do topo de `apps/web/test/fake-api.ts`; o arquivo só importa tipos do `schema.d.ts` (`docs/web/reference/testes.md`, API falsa).
- O e2e roda o `@axe-core/playwright` em cada página de formulário e nas páginas com alerta ou confirmação, e também com um modal ou um menu aberto, e falha com qualquer violação (`docs/web/reference/testes.md`, Acessibilidade).
- O e2e lê as portas de `E2E_WEB_PORT` e `E2E_FAKE_API_PORT`; duas worktrees ao mesmo tempo usam pares diferentes (`docs/web/reference/testes.md`, e2e, item Portas).
- `DropdownMenuContent` recebe a prop `container`, um elemento dentro de um landmark, para o menu não abrir fora de todo landmark; ao atualizar o componente com `--overwrite`, a prop volta (`docs/web/reference/componentes.md`, shadcn/ui).
- Componente shadcn entra pelo CLI (`pnpm dlx shadcn@latest add <nome>`, de `apps/web/`), seguido de `pnpm format`, e só quando uma tela o usa; texto visível e `aria-label` em pt-BR (`docs/web/reference/componentes.md`, Adicionar um componente).
- O tema de um componente do shadcn vem de `@/lib/theme/use-theme`; o web não usa `next-themes`, e um componente do registro que o traga é ajustado à mão (`docs/web/reference/tema.md`; spec `007-layout-moderno`, onda 3).
- Um cookie do web só se grava em Server Action ou Route Handler, com o prefixo `__Host-Http-` e os atributos de `SESSION_COOKIE_OPTIONS`; o nome e a duração ficam em `src/lib/session/cookie.ts` (`apps/web/src/lib/session/cookie.ts`; comentários de `writeActiveOrganization`, em `apps/web/src/lib/session/active-organization.ts`; spec `007-layout-moderno`, onda 4).
- Toda mudança à mão num arquivo de `src/components/ui/` leva um comentário com o porquê e uma linha na tabela "O que o template mudou" (`docs/web/reference/componentes.md`, O que o template mudou; spec `007-layout-moderno`, onda 3).
- Commits em Conventional Commits, em inglês (`AGENTS.md`, Commits; `CONTRIBUTING.md`).

### Raiz e CI · commit `c0b5562` (spec `008-performance-dos-testes`)

- Documentação, changelog e textos de interface em pt-BR; código, comentários e commits em inglês (`AGENTS.md`, Commits; `apps/web/AGENTS.md`, Projeto; `CONTRIBUTING.md`).
- Antes de mudar `turbo.json`, uma task ou a configuração do cache: a skill `turborepo` e `docs/reference/monorepo.md` (`AGENTS.md`, Fontes de consulta).
- O workflow só lê o repositório (`permissions: contents: read`), e o checkout não guarda a credencial do Git (`docs/reference/entrega.md`, Quando o CI roda).
- `CI passed` é a única verificação exigida nas regras da branch; job acrescentado ao workflow entra no `needs` dela (`docs/reference/entrega.md`, Jobs).
- Num pull request que só muda `apps/`, `packages/` e documentação, todo `turbo run` de lint, build e teste leva `--affected`; o `generate` e a formatação valem sempre para o repositório inteiro (`docs/reference/entrega.md`, Só o que foi afetado; comentários de `.github/workflows/ci.yml`).
- Mudança de comando, job ou convenção atualiza o documento do assunto em `docs/`, e cada entrega tem uma entrada em `docs/CHANGELOG.md`, sob "Não lançado" (`AGENTS.md`, Documentação).
- "Task" sozinho não se usa nos documentos: é **Task do Turborepo** ou **Task da spec** (`docs/glossario.md`).

## Checks

<!-- Os comandos de verificação de uma entrega (lint, build, testes), um por linha, como o repositório os define. Preenchido ao iniciar a implementação. Implementador e verificador leem esta seção. -->

Rodam da raiz do repositório (na worktree da task, da raiz dela), todos, e a entrega só fecha com todos passando (`AGENTS.md`, Comandos e Fluxo de entrega):

```bash
pnpm lint        # oxlint, tsc, regras de arquitetura e formatação
pnpm build
pnpm test        # unitários
pnpm test:int    # integração da API (PostgreSQL em container; precisa de Docker)
pnpm test:e2e    # e2e (API: PostgreSQL em container, precisa de Docker; web: Playwright)
pnpm test:journey # jornadas (web, API, banco e email de verdade; precisa de Docker); existe a partir da task `08-jornadas` da spec `008-performance-dos-testes`
```

- Um check que não puder rodar no ambiente (por exemplo, sem Docker) não se pula: diga qual e por quê, e a entrega não é reportada como pronta (`AGENTS.md`, Fluxo de entrega).
- Depois de mudar uma rota da API, `pnpm generate` antes dos checks (`AGENTS.md`, Comandos).

## Passos de qualidade

<!-- As revisões por agente que o fluxo de entrega do repositório pede, por task (por exemplo /simplify e /code-review), e onde caem documentação e changelog. O implementador lê esta seção. -->

Por task, antes de devolver, nesta ordem (`AGENTS.md`, Fluxo de entrega):

1. `/simplify` sobre as mudanças da task.
2. `/code-review` sobre as mudanças da task.
3. Os checks da seção Checks, todos de novo depois de qualquer correção.

Documentação (`/documentation-writer`, `docs/`), `docs/CHANGELOG.md` e `docs/glossario.md` não são da task: caem uma vez na fase `integrate`, conforme o `breakdown.md` da spec.

Exceção: na spec `008-performance-dos-testes`, que tem um pull request por entrega (Q-013), documentação, changelog e glossário são de cada task, antes dos checks.

## Lições

<!-- O que valeu de specs anteriores para este repositório. Entra aqui com a aprovação do usuário no gate final. -->

- **`pnpm lint --force` não força o Turborepo** (spec `001-tasks`). O script é `turbo run … && prettier --check .`, e o `--force` vai para o Prettier, com as tasks do Turborepo vindo do cache. Para rodar o lint sem cache: `pnpm exec turbo run lint check-types lint:arch --force` e `pnpm exec prettier --check .`.
- **Exercitar os cenários também contra a pilha real** (spec `001-tasks`). Os e2e do web rodam contra a API falsa; o verificador de integração roda os cenários também contra a API NestJS com PostgreSQL e Mailpit e o web do build de produção, como em `.mass-spec/001-tasks/evidence/support/exercise.mjs`. O limite de 10 logins e 10 cadastros por minuto por IP da API real exige espaçar as execuções.
- **O comentário "a rota ainda não existe" sai no merge da task que cria a rota** (spec `001-tasks`). O cast `as Route` e o comentário que o explica ficam velhos quando a task seguinte cria a rota; tirá-los é passo do merge dela, e não do fim da spec.
- **Os e2e do web exigem o build do commit e as portas livres** (spec `002-redesign-saas`). Antes de rodar os e2e do web depois de um merge ou de trocar de branch, apague `apps/web/.next` e force o build (`pnpm exec turbo run build --force`): um `.next` restaurado do cache do Turborepo sobre o de outro build mistura arquivos e derruba os testes. Confira que nada escuta em 3901/4901, porque o Playwright reaproveita, fora do CI, um servidor que já esteja nas portas. Grave o código de saída de cada check à parte: um `| tail` no fim do comando esconde a falha.
- **Regra nova escrita na documentação vale para o código que já existe** (spec `002-redesign-saas`). Ao escrever, na fase `integrate`, uma regra num documento de `docs/`, confira o código que ela já cobre e corrija o que não a cumpre, ou ponha a regra nas Convenções deste arquivo, para valer a partir da spec seguinte.
- **Um teste e2e com data literal perto de hoje vence sozinho** (spec `003-tarefas-redesign`). O servidor do web usa o relógio real, e um prazo de daqui a dez dias vira "Vencido" e derruba o teste. No e2e, use datas relativas a hoje ou bem no futuro; a data literal do cenário fica no teste de view, que recebe o `now`.
- **Cenário de ordenação ou filtro precisa de dados que separem os resultados** (spec `003-tarefas-redesign`). Um cenário cujos dados dão a mesma lista com e sem a ordenação passa mesmo se ela for ignorada. Ao escrever o cenário e o teste, confira que o resultado esperado difere do que se veria sem a ordenação ou o filtro, e afirme o antes e o depois.
- **Desenhar e conferir o caso mais largo de cada célula** (spec `003-tarefas-redesign`). O "Vencido" com hora transbordava a coluna Prazo, e nem o cenário nem o quadro do Figma mostravam esse caso. Na fase de design, desenhe o texto mais largo de cada célula; na verificação, confira o texto que não cabe, além do do cenário.
- **Na pilha real, esperar a lista e não o Skeleton** (spec `003-tarefas-redesign`). O Skeleton da lista também tem linhas e abas, e um script que espera só `tbody tr` lê o carregamento. Espere um link de tarefa e a rede parada.
- **Texto de um quadro do Figma implementado antes do gate do design é conferido contra o quadro aprovado** (spec `004-organizacao-redesign`). Os dois e-mails novos da API saíram na onda 1, antes do gate do design, com textos diferentes dos quadros, e a diferença só apareceu na verificação da integração. No merge da onda seguinte ao gate, confira o texto contra o quadro aprovado; melhor ainda, o teste do cenário afirma o texto do quadro.
- **Script de evidência da pilha real não deixa estado de sessão na pasta da spec** (spec `004-organizacao-redesign`). Um script que grava contas ou cookies de sessão em `evidence/support/` é limpo antes do commit, ou guarda esse estado fora da pasta da spec.
- **O filtro `-t` do Vitest é uma regex** (spec `005-conta-redesign`). Parênteses no nome do teste precisam de escape, senão o filtro não casa com nada e o comando sai com 0. Confira `1 passed` na saída, e não só o código de saída.
- **Na pilha real, subir a API com `TRUST_PROXY=loopback`** (spec `005-conta-redesign`). Sem isso, todas as chamadas do web chegam com o mesmo IP, e o limite por IP trava os scripts de evidência.
- **O formato de um dado gerado por biblioteca se confere no pacote instalado** (spec `005-conta-redesign`). O contrato da `04` dava o ID da sessão em hexadecimal, e o `@nestjs/authentication` instalado gera base64url de 43 caracteres (Q-04-003). Ao escrever o contrato, leia o formato em `node_modules`, e não na memória.
- **Depois de um merge que deixa um lado "só para compilar", rodar o e2e do cenário da outra task** (spec `005-conta-redesign`). No merge da `07` sobre a `05`, as duas views de convites compilavam e tinham perdido o "Conta excluída" de "Convidado por" (Q-07-003). O conflito semântico não aparece no `git merge` nem no `tsc`.
- **O plano lista os textos sem fonte na spec** (spec `005-conta-redesign`). Título de diálogo, mensagem de erro e rótulo que nem a spec nem o Figma dão vão numa tabela do plano, para o usuário decidir no gate da onda. Na `08`, sem a lista, o implementador bloqueou (Q-08-001); na `09` e na `10`, com ela, não.
- **Timeout de quem chama contra o pior caso de quem é chamado** (spec `006-upload-redesign`). Cenário com o bucket fora do ar se confere também pelo web, na pilha real, com `docker pause` no RustFS: a API falsa responde 503 na hora, e o e2e da API simula a falha com um spy no disco, então nenhum teste mostrou que a API esperava 15 s e o web cortava em 5 s e 15 s (Q-021). Quando um app chama outro que espera um serviço externo, o timeout de quem chama fica acima do pior caso de quem é chamado.
- **`pnpm lint` e `pnpm test` da raiz podem vir inteiros do cache do Turborepo** (spec `006-upload-redesign`). Leia a linha `Cached:` da saída; se tudo veio do cache, repita com `pnpm exec turbo run … --force`. Vale para o `test` o que a lição do `--force` já diz do lint.
- **Clone novo para o cenário do Compose sobrescreve só as portas ocupadas** (spec `006-upload-redesign`). Use um `COMPOSE_PROJECT_NAME` próprio e troque só `POSTGRES_PORT`, `MAILPIT_*`, `RUSTFS_PORT` e `RUSTFS_CONSOLE_PORT`, e as mesmas portas no `.env`; o resto do `.env.example` fica como está, e o Compose do checkout principal não é parado.
- **Laço de evidência em script `bash`** (spec `006-upload-redesign`). No zsh do terminal do agente, `set -- $var` não separa palavras, e o laço passa o par inteiro como um argumento só.
- **Uma regra de tamanho de alvo de toque se verifica por teste de acerto, em todos os estados, antes de corrigir** (spec `007-layout-moderno`). Uma regra como "44px no celular" se mede com `elementFromPoint` em cada controle em vista, em toda página e estado: vazio, erro, aviso, papel, email não confirmado, cada menu e cada diálogo, inclusive os que abrem depois de escolher um arquivo. O resultado é uma lista única do que corrigir e do que isentar, com o motivo. Fica num e2e permanente, sem `serial`, com o mesmo script rodado no build anterior para pegar regressão no computador. Medir a caixa ou ler as classes erra o toque que vem de um `::after` e o controle composto.
- **O que um plano deixa "para a fase `integrate`" vira uma lista conferida no fim dela** (spec `007-layout-moderno`). Antes de devolver a fase `integrate`, recolha de cada `plan.md` (Ações ⚠️ previstas e Desenho) e do Plano de integração do `breakdown.md` cada item que diz "cai na fase `integrate`" ou "se atualiza na fase `integrate`". Confira cada um no diff, inclusive o `AGENTS.md` dos apps e os ADRs, que o `/documentation-writer` não cobre por conta própria.
- **Apagar o `.next` sem derrubar o `next dev` de quem trabalha ao lado** (spec `007-layout-moderno`). Desde o Next 16, o `next dev` escreve em `apps/web/.next/dev`. Quando há um `next dev` rodando no checkout (por exemplo, o `pnpm dev` do usuário em :3000), limpe o build com `find apps/web/.next -mindepth 1 -maxdepth 1 ! -name dev -exec rm -rf {} +`, e não com `rm -rf apps/web/.next`. Assim, a lição do `.next` restaurado do cache vale sem derrubar o servidor do usuário.
- **Meta de tempo de CI se escreve com folga e com a regra do que não conta** (spec `008-performance-dos-testes`). A meta de 5 min ficou na borda do ruído do executor do GitHub: com o mesmo código, as medianas foram de 4 min 40 s a 5 min 15 s, e a spec só excluía a fila. Antes de fixar o número, meça o ruído em várias execuções do mesmo commit, e escreva na spec o que fazer com uma tentativa em que um passo de infraestrutura para, como a instalação do navegador.
- **Com `--shard`, o tempo do CI é o da parte mais lenta** (spec `008-performance-dos-testes`). A parte 2/4 tinha menos testes e os arquivos mais lentos, e seguiu definindo o tempo depois de saírem 149 e2e. Antes de prometer ganho com uma limpeza, veja em que parte caem os testes retirados (`playwright test --list --shard=N/M`).
- **Subagentes em paralelo não dividem pasta de rascunho nem portas** (spec `008-performance-dos-testes`). Na onda 4, o script de quebras de uma task foi sobrescrito pelo de outra no scratchpad comum e quebrou código na worktree errada. O plano de cada task dá a ela uma subpasta própria do scratchpad e portas próprias.
- **Antes de retirar um teste, quebrar a regra e ver falhar a prova que fica** (spec `008-performance-dos-testes`). A quebra temporária achou um teste que passava sem conferir nada (`getByText` não acha texto dentro de `noscript`) e uma regra que ficaria sem prova. A saída de cada quebra fica em `evidence/breaks/`, e a tabela "teste retirado, regra, prova que fica" vai no corpo do pull request.
