# Plano de 02-detalhe

## Desenho

- `apps/web/src/app/organizations/[organizationId]/page.tsx` (novo): `PageProps<'/organizations/[organizationId]'>`; dentro de um `<Suspense>`, `<OrganizationDetail params={params} searchParams={searchParams} />`. Os comentários com os lugares das seções das outras tasks, como no contrato.
- `apps/web/src/app/organizations/[organizationId]/not-found.tsx` (novo): `<h1>Organização não encontrada</h1>`, o texto "Ela não existe ou você não é membro dela." e o link "Ver suas organizações" para `/organizations`.
- `apps/web/src/features/organizations/detail/find-organization.api.ts` (novo): `findOrganization(api, organizationId)`, `GET /api/v1/organizations/{organizationId}`, 5 s, `ApiAnswer`.
- `apps/web/src/features/organizations/detail/list-members.api.ts` (novo): `listMembers(api, organizationId, cursor?)`, `GET /api/v1/organizations/{organizationId}/members?limit=20&cursor=`, 5 s, `ApiAnswer`.
- `apps/web/src/features/organizations/detail/organization-detail.tsx` (novo): Server Component: `connection()`, `getCurrentUser('/organizations/<id>')`, `getAuthenticatedApi()`, `findOrganization`; 401 → `endSessionPath`; 404 ou 400 → `notFound()`; sem resposta → "Não foi possível carregar a organização. Tente de novo em instantes."; sucesso → `OrganizationHeader` e `OrganizationMembers`.
- `apps/web/src/features/organizations/detail/organization-header.tsx` (novo, síncrono): `<h1>{name}</h1>` e "Seu papel: {roleLabel(role)}".
- `apps/web/src/features/organizations/detail/organization-members.tsx` (novo, assíncrono): lê `membersCursor`, chama `listMembers`, entrega à view; erro → "Não foi possível carregar os membros."
- `apps/web/src/features/organizations/detail/organization-members-view.tsx` (novo, síncrono): `<section aria-labelledby>` com `<h2>Membros</h2>`, uma tabela ou lista com `MemberRow` por membro e o link "Mais membros" para `/organizations/<id>?membersCursor=<nextCursor>` só com `nextCursor`.
- `apps/web/src/features/organizations/detail/member-row.tsx` (novo, síncrono): email, `roleLabel(role)`, `joinedAt` formatado e `children` na coluna de ações.
- `apps/web/src/features/organizations/organization-abilities.ts` (novo, raiz da feature): as funções do contrato, espelhando `apps/api/src/organizations/organizations.policy.ts`.
- `apps/web/src/features/organizations/organization.ts`: de `01-lista` (contrato). Até o merge, esta task cria o mesmo arquivo com `roleLabel` e os tipos exatamente como no contrato de `01-lista`, e acrescenta `formatDate(iso)`: `Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' })`, que dá `01/12/2026`. No merge, o arquivo fica com a união.
- `apps/web/test/fake-api.ts`: até o merge de `01-lista`, uma versão mínima do estado `organizations` e de `POST /__organizations`, no formato exato do contrato de `01-lista`; esta task acrescenta `GET /api/v1/organizations/:organizationId` lendo esse estado (400 `validation_error` para id que não é UUID; 404 `organization_not_found` para não membro e id que não existe) e `GET /api/v1/organizations/:organizationId/members` (ordem por `userId`; `nextCursor` = `userId` do último; 404 para não membro). O `userId` é o id da conta quando ela existe; senão, um UUID v4 estável por email (guardado num `Map` do estado). No merge, vale o estado de `01-lista` e ficam as rotas desta.
- `apps/web/test/e2e/support.ts`: `createOrganization(name, members)` igual ao do contrato de `01-lista` (no merge, um só).

## Passos

1. `apps/web/test/e2e/organization-detail.e2e-spec.ts` (novo), em série:
   - `CA-05: shows the organization and the role`: ana abre `/organizations/<id da Acme>`; título "Acme", texto "Seu papel: proprietário". Falha: a rota não existe.
   - `CA-06: does not tell whether the organization exists`: Globex só com ana; bia logada abre `/organizations/<id da Globex>`, `/organizations/<UUID inexistente>` e `/organizations/abc`; as três mostram "Organização não encontrada" e têm `meta[name="robots"][content*="noindex"]`; o texto da página é igual nas três.
   - `CA-07: lists the members`: a Acme com bia como membro; a seção "Membros" tem ana com "proprietário" e "01/12/2026" e bia com "membro".
   - `CA-08: pages the members`: 20 membros a mais na Acme (21); 20 linhas e "Mais membros" com `href` `/organizations/<id>?membersCursor=<userId do 20º>`; ao seguir, 1 linha.
   - O axe na página com membros e na de não encontrada.
2. `find-organization.api.spec.ts` e `list-members.api.spec.ts` (novos), com `useFakeApi()`: sucesso, 404 de não membro, 400 de id inválido (só o primeiro), segunda página com cursor (só o segundo), 401 sem sessão, sem resposta com `offline`.
3. `organization-members-view.spec.tsx`, `member-row.spec.tsx` (jsdom) e `organization-abilities.spec.ts` (cada habilidade com o papel que permite e o que nega, como `organizations.policy.spec.ts` da API).
4. A API falsa e o `support.ts`, até 2 passar.
5. Os arquivos da feature, a página e o `not-found.tsx`, até os e2e de 1 passarem.

## Convenções

- As mesmas de `01-lista` sobre arquivos de dados, sessão, `connection()`/`<Suspense>`, `src/app/`, fluxos da feature, imports, views síncronas, testes de unidade e e2e, API falsa e idioma (`apps/web/AGENTS.md`; `docs/web/reference/arquitetura.md`; `docs/web/reference/testes.md`; `docs/web/how-to/proteger-uma-pagina.md`).
- `notFound()` com o `not-found.tsx` do segmento; com Cache Components, a resposta fica 200 e o Next põe a meta `noindex` (`node_modules/next/dist/docs/app/api-reference/functions/not-found.md`; Q-011).
- O 404 não distingue não membro de id inexistente (`docs/api/reference/organizacoes.md`, Quem pode chamar).
- `organization-abilities.ts` espelha a `OrganizationsPolicy` e não a substitui (`spec.md`, Limites: nunca decidir uma permissão só no web).
- Decisões transversais do `breakdown.md` (rótulos, datas, paginação com `?membersCursor=`, lugar das seções).

## Ações ⚠️ previstas

Nenhuma.
