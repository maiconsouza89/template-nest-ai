# Plano de 01-lista

## Desenho

- `apps/web/test/fake-api.ts`: o estado `memberships` (só a Acme) vira `organizations: FakeOrganization[]`, no formato do contrato desta task. A Acme (`FAKE_ORGANIZATION`) começa com ana como `owner`; o aceite de convite e o cadastro a convite continuam pondo o convidado nela; `DELETE /__auth` volta a esse começo. `GET /api/v1/organizations` passa a ler `?limit=&cursor=` e paginar em ordem de `id`, como a API. `GET /api/v1/organizations/:id` passa a procurar no estado (sem mudar o que responde hoje). Controle novo `POST /__organizations`. `GET /__auth` devolve `memberships` como `{ organizationId, email, role }[]`.
- `apps/web/test/e2e/support.ts`: `createOrganization(name, members)`, que chama `POST /__organizations` e devolve o id; `membersOfAcme()` passa a filtrar por `FAKE_ORGANIZATION.id`.
- `apps/web/test/unit-api.ts`: nada muda (`drive` já alcança `/__organizations`).
- `apps/web/src/features/organizations/organization.ts` (novo, raiz da feature): tipo `Organization` (o `OrganizationResponse` do schema), `OrganizationRole` e `roleLabel(role)`.
- `apps/web/src/features/organizations/list/list-organizations.api.ts` (novo): `listOrganizations(api, cursor?)`, `GET /api/v1/organizations?limit=20&cursor=`, timeout de 5 s, devolve `ApiAnswer` da página.
- `apps/web/src/features/organizations/list/organization-list.tsx` (novo): Server Component assíncrono: `connection()`, `getCurrentUser('/organizations')` (checagem real da página), `getAuthenticatedApi()`, lê o `cursor` de `searchParams`, chama o arquivo de dados; 401 → `redirect(endSessionPath('/organizations'))`; sem resposta → "Não foi possível carregar as organizações. Tente de novo em instantes."; sucesso → a view.
- `apps/web/src/features/organizations/list/organization-list-view.tsx` (novo): componente síncrono que recebe a página: a lista (`<ul>`) com cada nome num `<Link href={`/organizations/${id}`}>` e o `roleLabel`; o link "Próxima página" para `/organizations?cursor=<nextCursor>` só com `nextCursor`; com a lista vazia e sem cursor, "Você não é membro de nenhuma organização."
- `apps/web/src/app/organizations/page.tsx` (novo): `metadata` título "Organizações", `<h1>Organizações</h1>` e `<OrganizationList searchParams={searchParams} />` dentro de `<Suspense fallback={<p className="text-muted-foreground">Carregando…</p>}>`.
- `apps/web/src/features/auth/user-menu/user-menu.tsx`: o link "Organizações", para `/organizations`, antes de "Conta", só com sessão.

O `href` de `/organizations/[organizationId]` ainda não existe nesta task: o `typedRoutes` do Next recusaria o `<Link>`. Use `` `/organizations/${id}` as Route ``, como `navigation.ts` faz com os caminhos montados.

## Passos

1. `apps/web/test/e2e/organizations-list.e2e-spec.ts` (novo), em série, com `setApiState('ok')` e `resetAuth()` no `beforeEach`:
   - `CA-01: the header links to the organizations`: ana logada, página inicial, `header(page)` tem o link "Organizações" com `href` `/organizations`. Falha: o link não existe.
   - `CA-02: lists the organizations with the role`: `createOrganization('Globex', [{ email: ANA, role: 'member' }])`; ana abre `/organizations`; a lista tem "Acme" com "proprietário" e "Globex" com "membro"; os `href` são `/organizations/<id>`. Falha: a página não existe.
   - `CA-03: pages the organizations`: 20 organizações a mais com ana como membro (21 no total com a Acme); a primeira página tem 20 itens e "Próxima página" com `href` `/organizations?cursor=<id da 20ª>`; ao seguir, 1 item e sem o link.
   - `CA-04: tells when there is no organization`: carla se cadastra com `signUp(page, CARLA)`, que na API falsa cria a conta sem organização (o cadastro comum dela confere o `organizationName`, mas não cria a organização); carla abre `/organizations`; a página mostra "Você não é membro de nenhuma organização.". Se o cadastro da API falsa passar a pôr carla numa organização, não mude isso: crie um controle que tire carla dela e diga no resumo.
   - O axe (`violationsOf`) em `/organizations` com itens e vazia: sem violação.
2. `apps/web/src/features/organizations/list/list-organizations.api.spec.ts` (novo), com `useFakeApi()`: a primeira página de ana (Acme), a segunda página com o cursor, `ok: false` com status 401 sem sessão, `ok: false` sem status com a API `offline`.
3. `apps/web/src/features/organizations/list/organization-list-view.spec.tsx` (novo, jsdom): itens com os rótulos, o link "Próxima página" só com cursor, o texto da lista vazia.
4. `organization.spec.ts` (novo): `roleLabel` dos três papéis.
5. A API falsa (desenho acima), até os testes de 2 passarem e os e2e e Vitest que já existem continuarem passando (`invitations`, `sign-up-from-invitation` usam `membersOfAcme`).
6. `organization.ts`, o arquivo de dados, a view, o Server Component, a página e o link no cabeçalho, até os e2e de 1 passarem.
7. Atualize o comentário de cabeçalho de `fake-api.ts` com as rotas e o controle novos.

## Convenções

- A API só se chama do servidor, por um arquivo `*.api.ts` da feature, que recebe o cliente e devolve `ApiAnswer`; quem cria o cliente é o Server Component (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/arquitetura.md`, A divisão dentro de uma feature).
- Página nasce fechada; o Server Component chama `getCurrentUser()`; 401 da API vai para `endSessionPath()` (`apps/web/AGENTS.md`; `docs/web/how-to/proteger-uma-pagina.md`).
- Componente que lê a API chama `await connection()` e fica dentro de `<Suspense>`; nada de `'use cache'` com cookie ou API (`apps/web/AGENTS.md`).
- `src/app/` só tem os arquivos especiais; a lógica fica em `src/features/organizations/` (`apps/web/AGENTS.md`).
- Feature com fluxos em subpastas; o que os fluxos dividem fica na raiz da feature e não importa de um fluxo; uma feature não importa outra (`docs/web/reference/arquitetura.md`, Fluxos de uma feature; ADR 0022).
- Sem arquivo barril; imports com `@/` (`docs/web/reference/arquitetura.md`).
- Server Component assíncrono separado de uma view síncrona, testada no Vitest com o Testing Library (`docs/web/reference/testes.md`, O que o Vitest não cobre).
- Arquivo de dados testado contra a API falsa em cada resposta que quem o usa distingue (`docs/web/reference/testes.md`, Unidade).
- e2e em série, seletores visíveis, axe em cada página nova (`docs/web/reference/testes.md`, e2e e Acessibilidade).
- A API falsa só importa tipos do `schema.d.ts` e responde com os tipos do schema (`docs/web/reference/testes.md`, API falsa).
- Interface em pt-BR, código em inglês (`apps/web/AGENTS.md`, Projeto).
- Decisões transversais do `breakdown.md` (rótulos, paginação de 20 com `?cursor=`, estrutura da feature).

## Ações ⚠️ previstas

- Mudar uma página que já existe além do link no cabeçalho: nenhuma. O link "Organizações" no `user-menu.tsx` é a exceção já prevista nos Limites.
