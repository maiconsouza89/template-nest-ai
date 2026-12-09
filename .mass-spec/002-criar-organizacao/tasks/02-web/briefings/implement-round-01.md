# Briefing: implementar `02-web`, rodada 01

Você é o implementador desta task da spec `002-criar-organizacao`. Este arquivo é tudo o que você recebe. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai`.

## Quando a rodada está pronta

- Cada cenário (CA-06, CA-07, CA-08, CA-09, CA-10) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
- Os achados da seção **Achados a corrigir** estão resolvidos.
- A autochecagem passa inteira: os testes dos cenários, todos os comandos de **Checks** e todos os **Passos de qualidade**.
- Existe um commit com tudo, na branch em que a pasta já está, na convenção de commits do repositório. O commit inclui `.mass-spec/` quando o git a rastreia.

## Regras

- Você escreve código e testes. `state.json`, `report.md`, `reviews/` e `evidence/` pertencem a outros papéis; o merge, ao orquestrador.
- Siga o **Plano**, de fora para dentro: o teste de aceitação do cenário primeiro, falhando; depois os unitários; depois a implementação.
- Os testes que já existem continuam rodando e afirmando o que afirmavam.
- Deixe documentação geral e changelog como estão: rodam uma vez, depois dos merges.
- Uma ação marcada ⚠️ em **Limites** só é sua se estiver em **Ações ⚠️ previstas** ou em **Decisões e respostas**.
- Ao travar (dúvida que este briefing não responde, ação ⚠️ não prevista, autochecagem que não fecha), registre e devolva o controle, sem commit:

  ```bash
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 02-web --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem e os desvios do plano ou do contrato. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Primeira rodada: não há achados.

## Task

# 02-web: Criar organização pelo web

## Entrega

A página `/organizations/new` e o link **Criar organização** em `/organizations`, inclusive na lista vazia: quem não tem organização cria uma pelo web e cai na página dela, como proprietário.

## Cenários

### CA-06: Link para criar na lista vazia

```gherkin
Dado que carla@example.com está logada e não é membro de nenhuma organização
Quando ela abre /organizations
Então a página mostra "Você não é membro de nenhuma organização."
E tem o link "Criar organização", que leva a /organizations/new
```

### CA-07: Criar uma organização pelo web

```gherkin
Dado que ana@example.com está logada, com o email verificado, em /organizations/new
Quando ela preenche "Nome" com "Globex" e clica em "Criar organização"
Então ela está em /organizations/<id da Globex>, com o alerta "Organização Globex criada"
```

### CA-08: Nome em branco no web

```gherkin
Dado que ana@example.com está em /organizations/new
Quando ela envia o formulário com "Nome" só com espaços
Então o campo "Nome" mostra "Informe o nome da organização"
E ela continua em /organizations/new
```

### CA-09: Email não verificado no web

```gherkin
Dado que carla@example.com está logada, com o email não verificado, em /organizations/new
Quando ela preenche "Nome" com "Globex" e clica em "Criar organização"
Então a página mostra o alerta "Confirme seu email para criar uma organização." com um link para /account
E ela continua em /organizations/new
```

### CA-10: Limite de criações no web

```gherkin
Dado que a API responde 429 too_many_requests à criação
Quando ana@example.com envia o formulário de /organizations/new
Então a página mostra o alerta "Muitas tentativas. Aguarde um minuto e tente de novo."
E ela continua em /organizations/new
```

## Dependências

- `01-api`, do tipo `merge`: usa o cliente gerado com a rota nova (`apps/web/src/lib/api/schema.d.ts`), que só existe depois do merge dela.

## Limites da task

- Não muda a API nem os arquivos gerados; se a rota precisar mudar, leve ao orquestrador.
- A API falsa (`apps/web/test/fake-api.ts`) ganha `POST /organizations` com as respostas do contrato de `01-api`, e um controle para responder 429 na próxima criação.
- Não muda o texto "Você não é membro de nenhuma organização." nem as outras páginas de organizações além do link.


## Contrato

Sem contrato: a 02-web é a última task e não expõe nada a outra.


## Plano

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


## Limites

- ✅ Sempre: `pnpm generate` depois de mudar a rota, com `apps/api/openapi.json` e os tipos do web no commit; o e2e roda o axe em `/organizations/new`, com e sem erro, sem violação; a página nova trata o 401 como as outras ([Sessão](../../docs/web/reference/sessao.md)).
- ⚠️ Pergunte antes: mudar uma rota, um schema ou uma resposta da API que já existe; mudar o cadastro, o aceite de convite ou a saída da organização; adicionar uma dependência ou um componente shadcn novo; criar migração de banco.
- 🚫 Nunca: chamar a API do navegador; mostrar o `detail` em inglês de um problema; criar a organização sem o vínculo de `owner` na mesma transação.

## Domínio e armadilhas

- **Organização e vínculo numa transação só.** A organização sem o vínculo de `owner` fica órfã: ninguém a vê e ninguém a apaga. As duas inserções rodam num `@Transactional()`, como no cadastro.
- **Não há o que travar.** A organização é nova: a trava `FOR NO KEY UPDATE` das outras mudanças ([O último owner](../../docs/api/reference/organizacoes.md#o-último-owner)) não se aplica.
- **O nome não é único.** Duas criações com o mesmo nome criam duas organizações; o web não pode tratar o nome como chave.
- **`POST /organizations` e `POST /organizations/invitations/accept`** convivem no mesmo controller; a rota nova não pode capturar a do aceite nem a do preview.
- **O `email_unverified` de `ORGANIZATION_PROBLEMS` fala em "mudar a organização"**: a criação precisa de um texto próprio.
- **A rota nova muda `apps/api/openapi.json` e os tipos do web**: `pnpm generate` roda na task da API; a do web usa o cliente gerado.
- **O limite conta por usuário**: duas contas não dividem o contador; a 11ª criação da mesma conta em 10 minutos responde 429 `too_many_requests`.

## Decisões transversais

- Rota: `POST /api/v1/organizations`, body `{ name }`, resposta 201 com `OrganizationResponse` e `role: "owner"`; erros 400 `validation_error` (campo `name`), 403 `email_unverified`, 429 `too_many_requests`, 401 sem sessão. Formato completo no contrato de `01-api`.
- Regras do nome: as mesmas do rename e do cadastro (1 a 100 caracteres depois de `trim`), num schema só no `organizations.schemas.ts`, sem duplicar a regra.
- Organização e vínculo `owner` gravados num mesmo `@Transactional()`; o service reaproveita `OrganizationsRepository.create` e `OrganizationsRepository.addMember(..., 'owner')`, como `createWithOwner`.
- Limite: `@Throttle({ default: { limit: 10, ttl: 10 * 60_000 } })`, igual ao do convite.
- Web: página `/organizations/new` (título "Criar organização"), link "Criar organização" em `/organizations` também na lista vazia; campo "Nome" com `RENAME_MESSAGES` e `RENAME_LIMITS`; botão "Criar organização"; sucesso redireciona para `/organizations/<id>` com o aviso "Organização <nome> criada", pelo mecanismo de `?notice=` que a página da organização já usa (`OrganizationNotice`, `navigation.ts`).
- Web: `email_unverified` da criação mostra "Confirme seu email para criar uma organização." com o link para `/account` (como `unverified` de `refusedState`); `too_many_requests`, o texto comum de `@/lib/api/problems`.
- Commits: escopo `api/organizations` na `01-api` e `web/organizations` na `02-web` (`CONTRIBUTING.md`).

## Decisões e respostas

- Q-002 (instrucao): Ajuste da 001 vira a spec 002 de continuação, que referencia a 001 (a 001 está done e congelada). Solução escolhida: rota POST /organizations na API (quem cria vira proprietário) e, no web, 'Criar organização' a partir da lista, para qualquer usuário logado (não só quem está sem organização).
- Q-010 (instrucao): Usuário aprovou a onda 1, mas pediu para não implementar agora: a spec fica em plan, sem transition para implement nem disparo, até ele pedir.
- Q-011 (pergunta): A Q-010 mandava não implementar até você pedir. Chamar /mass-spec-ai agora é o pedido para implementar a onda 1 (01-api)? → Sim, implementar.
- Q-012 (pergunta): Destino dos merges da spec 002? → A: branch da spec.
- Q-013 (pergunta): A onda 1 tem uma task só (01-api): roda na worktree principal ou numa worktree própria? → Worktree principal.

## Checks

<!-- Os comandos de verificação de uma entrega (lint, build, testes), um por linha, como o repositório os define. Preenchido ao iniciar a implementação. Vai inteiro para os briefings. -->

Da raiz do repositório (`AGENTS.md`, Comandos; `CONTRIBUTING.md`). O e2e roda sob o lock de máquina do `breakdown.md` (Recursos isolados), porque as portas 3901 e 4901 são fixas:

```bash
pnpm lint
pnpm build
pnpm test
pnpm test:int
flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e
```

`pnpm test:int` e o e2e da API precisam de Docker. Antes do primeiro e2e do web numa máquina: `pnpm --filter web exec playwright install --only-shell chromium`. Numa worktree nova: `pnpm install` antes de tudo.

## Passos de qualidade

<!-- As revisões por agente que o fluxo de entrega do repositório pede, por task (por exemplo /simplify e /code-review), e onde caem documentação e changelog. Vai inteiro para o briefing do implementador. -->

Do `AGENTS.md`, Fluxo de entrega:

- Por task, depois de implementar e antes dos checks: a skill `/simplify` sobre as mudanças da task, depois a skill `/code-review` sobre as mesmas mudanças; corrija o que elas apontarem.
- Documentação (`/documentation-writer`, pelo Diátaxis: `docs/api/` para o que é da API, `docs/web/` para o que é do web) e a entrada do `docs/CHANGELOG.md` (sob `## Não lançado`, `### <data> — <título>`): uma vez, na fase `integrate`, não nas tasks.
- Commits em Conventional Commits, em inglês, com o escopo do que a task toca (`CONTRIBUTING.md`, Escopos): `organizations` na API (`feat(organizations): ...`), `web/organizations` no web (`feat(web/organizations): ...`).
