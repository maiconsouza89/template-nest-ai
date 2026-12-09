# Plano de 02-web

## Desenho

Um fluxo novo, `create`, na feature `organizations`, no molde do `rename` (`apps/web/src/features/organizations/rename/`). Os caminhos abaixo são relativos a `apps/web/`.

A rota `POST /api/v1/organizations` já está no cliente gerado (`src/lib/api/schema.d.ts`, operação `OrganizationsController_create_api_v1`), entregue pela `01-api`: body `{ name }`, 201 com `OrganizationResponse` (`role: "owner"`), 400 `validation_error` em `name`, 403 `email_unverified`, 429 `too_many_requests`, 401 sem sessão. Esta task não roda `pnpm generate` nem muda os arquivos gerados.

Criar:

- `src/features/organizations/create/create-organization.api.ts`: `createOrganization(api, name): Promise<ApiAnswer<Organization>>`, com `answerOf(api.POST('/api/v1/organizations', { body: { name }, signal: AbortSignal.timeout(5_000) }))`, como `rename-organization.api.ts`.
- `src/features/organizations/create/create-form-state.ts`: `CREATE_FIELDS = ['name']`, `CreateFormState = OrganizationActionState<'name', { name: string }>`, o estado inicial (`{ values: { name: '' } }`) e `CREATE_PROBLEMS = { ...ORGANIZATION_PROBLEMS, email_unverified: 'Confirme seu email para criar uma organização.' }`. Rótulo, limite e mensagens do campo são os do rename, importados de `../rename/rename-form-state` (`RENAME_LABELS`, `RENAME_LIMITS`, `RENAME_MESSAGES`): é a mesma feature, e a regra do nome continua com uma fonte só.
- `src/features/organizations/create/actions.ts` (`'use server'`): `createOrganizationAction(_previous, formData)`. Nome só com espaços: devolve `fieldErrors.name = RENAME_MESSAGES.name.missing`, sem chamar a API. Depois `getAuthenticatedApi()` (sem cliente: `redirect(loginPath('/organizations/new'))`), a chamada, `endRefusedSession('/organizations/new')` no 401, `refusedState(...)` com `CREATE_PROBLEMS` na recusa, e, no sucesso, `redirect(organizationCreatedPath(answer.data.id, answer.data.name))`.
- `src/features/organizations/create/create-organization-form.tsx` (`'use client'`): `useActionState` + `useFieldChecks`, `FormAlert` (título dos campos "Corrija o campo para criar a organização"; erro do formulário por `OrganizationActionError` com o título "Não foi possível criar a organização"), `FormField` do `name` com `RENAME_LIMITS.name` e `autoComplete="organization"`, botão "Criar organização" com `Spinner` enquanto pendente. Sem alerta de sucesso: o sucesso redireciona.
- `src/features/organizations/create/create-organization-session.tsx`: Server Component que chama `await connection()` e `await getCurrentUser('/organizations/new')` e devolve `null`. É a checagem real da página, dentro de `<Suspense fallback={null}>`.
- `src/app/organizations/new/page.tsx`: `metadata.title` "Criar organização", `<h1>` "Criar organização", o `CreateOrganizationForm` **fora** de `<Suspense>` (funciona sem JavaScript) e o `CreateOrganizationSession` dentro de um.
- `test/e2e/organization-create.e2e-spec.ts`: os cinco cenários.

Mudar:

- `src/features/organizations/organization-problems.ts`: `refusedState` ganha um quinto parâmetro opcional, `problems = ORGANIZATION_PROBLEMS`, passado a `problemMessage`. Os chamadores que existem não mudam.
- `src/lib/navigation.ts`, bloco `/organizations/[organizationId]`: `ORGANIZATION_CREATED_NOTICE = 'organization-created'` e `organizationCreatedPath(organizationId, name)`, por `organizationNoticePath(organizationId, { notice, name })`. O nome vai na query e a página só o mostra como texto, como o email dos outros avisos.
- `src/features/organizations/detail/organization-notice.tsx`: `noticeOf` ganha o caso `ORGANIZATION_CREATED_NOTICE`: com `name`, `{ variant: 'success', text: \`Organização ${name} criada\` }`; sem `name`, `null`.
- `src/features/organizations/list/organization-list-view.tsx`: o link "Criar organização" para `/organizations/new`, na primeira página, com a lista vazia ou não. O texto "Você não é membro de nenhuma organização." não muda. Na página posterior vazia ("Não há mais organizações."), o link não é exigido.
- `test/fake-api.ts`: `POST /api/v1/organizations`, na ordem da API: sessão (401), email verificado (403 `email_unverified`), o controle do limite (429, por `tooManyRequests()`), o body (`isOrganizationName`, senão `invalid('name')`); cria a organização com a conta como `owner`, o id por `createdOrganizationId`, e responde 201 com `asSeenBy(...)`. A rota vem antes do casamento de `/api/v1/organizations/:id` e não captura `invitations/preview` nem `invitations/accept`. Controle novo `POST /__organizations/limit`: a próxima criação responde 429; o `DELETE /__auth` o desfaz. O comentário do topo do arquivo lista a rota e o controle.
- `test/e2e/support.ts`: `limitNextOrganizationCreation()`, que chama o controle.

## Passos

1. **Testes de aceitação, falhando.** `test/e2e/organization-create.e2e-spec.ts`, no molde de `organizations-list.e2e-spec.ts` (serial, `setApiState('ok')` e `resetAuth()` no `beforeEach`), um teste por cenário, o ID no nome:
   - `CA-06`: `signUp(page)` (carla, sem organização); em `/organizations`, o `main` tem "Você não é membro de nenhuma organização." e o link "Criar organização" com `href` `/organizations/new`; clicar leva a `/organizations/new`.
   - `CA-07`: `signIn(page)` (ana); em `/organizations/new`, axe sem violação; preenche "Nome" com "Globex", clica em "Criar organização"; a URL é `/organizations/<id>` (o id vem de `readAuth()` ou da lista da API falsa: a organização "Globex" com ana `owner`), com o alerta (`role="status"`) "Organização Globex criada" e o cabeçalho da Globex.
   - `CA-08`: "Nome" só com espaços e envio; `fieldError(page, 'Nome')` com "Informe o nome da organização"; a URL continua `/organizations/new`; axe sem violação com o erro; nenhuma organização criada na API falsa.
   - `CA-09`: `signUp(page)` (carla nasce com o email não verificado); em `/organizations/new`, "Globex" e envio; o alerta "Confirme seu email para criar uma organização." com um link de `href` `/account`; a URL continua; axe sem violação com o alerta.
   - `CA-10`: `signIn(page)`, `limitNextOrganizationCreation()`; envio com "Globex"; o alerta "Muitas tentativas. Aguarde um minuto e tente de novo."; a URL continua.
   - Também: `/organizations/new` sem sessão vai ao login e volta para ela depois (como os outros testes de página fechada em `session.e2e-spec.ts`).
   Ao fim: falham porque a página não existe (404) e o link não está na lista.
2. **API falsa.** A rota e o controle em `test/fake-api.ts`, e o helper em `support.ts`. Ao fim: a API falsa responde como o contrato de `01-api` (`.mass-spec/002-criar-organizacao/tasks/01-api/contract.md`).
3. **Testes de unidade, falhando.**
   - `create/create-organization.api.spec.ts`, no molde de `rename-organization.api.spec.ts`: 201 com a organização e `role: 'owner'`; 400 em `name`; 403 `email_unverified`; 401.
   - `create/actions.spec.ts`, no molde de `rename/actions.spec.ts`: nome em branco não chama a API; sucesso redireciona para `organizationCreatedPath(id, 'Globex')`; `email_unverified` devolve `formError` "Confirme seu email para criar uma organização." e `unverified: true`; 429 devolve o texto comum; 401 chama `endRefusedSession('/organizations/new')`.
   - `detail/organization-notice.spec.tsx`: o caso `organization-created`, com e sem `name`.
   - `list/organization-list-view.spec.tsx`: o link "Criar organização" com `href` `/organizations/new`, na lista vazia e na lista com itens.
   - `organization-problems.spec.ts`: `refusedState` com o mapa passado usa o texto dele; sem o mapa, o de `ORGANIZATION_PROBLEMS` (comportamento atual).
4. **Implementação**, como no Desenho: `navigation.ts`, `organization-problems.ts`, o fluxo `create`, o aviso, o link da lista, a página. Ao fim, os passos 1 e 3 passam.
5. **Build.** `pnpm turbo run build --filter web --force` (lição da 001); na saída, `/organizations/new` aparece com `◐` (parte dinâmica: a checagem da sessão).
6. **Fluxo de entrega**: `/simplify`, depois `/code-review` sobre as mudanças; os checks do `context.md`. Documentação e changelog ficam para a fase `integrate`.

## Convenções

- A API só se chama do servidor, por um `*.api.ts` da feature que recebe o cliente; a ação cria o cliente com `getAuthenticatedApi()` e trata o 401 com `endRefusedSession()` (`apps/web/AGENTS.md`, Regras do app; `docs/web/how-to/chamar-uma-rota-da-api.md`; `docs/web/how-to/proteger-uma-pagina.md`).
- A página é fechada e faz a checagem real com `getCurrentUser()`, num componente com `await connection()`, dentro de `<Suspense>` (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/sessao.md`).
- O formulário fica fora de `<Suspense>` e mostra os erros pelo padrão de `FormAlert`/`FormField`/`useFieldChecks` (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/componentes.md#erros-de-formulário`).
- Nunca o `detail` da API: as mensagens saem de um mapa por código, por `problemMessage()` (`docs/web/reference/componentes.md#erros-de-formulário`; `spec.md`, Limites).
- Rota nova: `page.tsx` em `src/app/`, lógica em `src/features/`; imports `app` → `features` → `components` e `lib`, sem arquivo barril; uma feature não importa outra (`apps/web/AGENTS.md`; `docs/web/reference/arquitetura.md`, Pastas, Fluxos de uma feature e Regras do dependency-cruiser).
- Caminho com aviso em `src/lib/navigation.ts`, agrupado pela página de destino; o sucesso que muda de página aparece na página de destino (`docs/web/reference/arquitetura.md#caminhos-com-aviso-ou-com-token`).
- Antes de escrever código Next, a documentação empacotada em `apps/web/node_modules/next/dist/docs/` (`apps/web/AGENTS.md`, Fontes de consulta); a skill `shadcn` para o formulário.
- Testes: Vitest para `*.api.ts`, ações e views; Playwright contra a API falsa, com axe na página nova, com e sem erro (`docs/web/reference/testes.md`, Unidade, e2e, Acessibilidade e API falsa; `spec.md`, Limites).
- Interface em pt-BR, código em inglês (`apps/web/AGENTS.md`, Projeto).
- Commit em Conventional Commits, inglês, escopo `web/organizations` (`CONTRIBUTING.md`, Escopos), por exemplo `feat(web/organizations): create an organization`.

## Ações ⚠️ previstas

Nenhuma. A task não muda a API, o cadastro, o aceite de convite nem a saída; não adiciona dependência nem componente shadcn (usa os de `src/components/` que o rename já usa); não cria migração.

## Pendências da onda 1

As observações do verificador da `01-api` (`tasks/01-api/reviews/round-01.md`) são dos testes da API: o teste de CA-05 não afirma o `Retry-After`, e o de CA-02 monta o Dado pelo aceite do convite. Esta task não toca a API (Limites da task) e **não as leva**: ficam como estão, relatadas ao usuário no gate da onda 2.
