# Plano de 01-api

## Desenho

Tudo em `apps/api/src/organizations/`, mais os testes e os arquivos gerados:

- `organizations.schemas.ts`: `organizationNameSchema` (`z.string().trim().min(1).max(100)`), usado por `renameOrganizationSchema` e por um novo `createOrganizationSchema = z.object({ name: organizationNameSchema })`, com o tipo `CreateOrganizationInput`. A regra do nome passa a ter uma fonte só nesta feature (o comentário que aponta `auth.schemas.ts` continua valendo).
- `organizations.service.ts`: método `create(user: UserAccount, name: string): Promise<MemberOrganization>`, com `@Transactional()`, que chama `this.organizations.create(name)` e `this.organizations.addMember(organization.id, user.id, 'owner')` e devolve `{ ...organization, role: 'owner' }`, como `createWithOwner`. Se ficar mais simples, `createWithOwner` passa a chamar `create` depois de criar a conta: o comportamento do cadastro não muda.
- `organizations.controller.ts`: `@Post()` `create`, com `@Authenticate({ verifiedEmail: true })`, `@Throttle({ default: { limit: 10, ttl: 10 * 60_000 } })`, `@ApiCreatedResponse({ description, standardSchema: organizationResponseSchema })` e `@Body({ schema: createOrganizationSchema })`; responde `toOrganizationResponse(...)`, 201 (padrão do `@Post()`). Fica antes das rotas com parâmetro, e não colide com `POST invitations/accept` nem com o preview.
- `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts`: regenerados por `pnpm generate`.

Sem migração, sem erro de domínio novo, sem mudança na policy: criar não depende de papel em organização.

## Passos

1. **Testes de aceitação, falhando.** Em `apps/api/test/organizations.e2e-spec.ts`, um `describe('POST /organizations')` com um teste por cenário, o ID no nome:
   - `CA-01`: conta verificada, `{ name: '  Globex  ' }` → 201, `organizationResponseSchema.parse(body)` passa, `name: 'Globex'`, `role: 'owner'`; `GET /organizations` lista o id com `role: 'owner'`.
   - `CA-02`: conta que entrou por convite (os helpers de convite do arquivo: `invite` + `accept`, ou o cadastro a convite) e saiu com `DELETE /:id/membership`; `GET /organizations` com `items: []`; `POST` `{ name: 'Initech' }` → 201 `role: 'owner'`; `GET` lista só a Initech.
   - `CA-03`: `{ name: '   ' }` → 400, `type: '/problems/validation_error'`, `errors` com `path: 'name'`; o número de linhas de `organizations` no banco não muda.
   - `CA-04`: conta com `account({ verified: false })` → 403 `type: '/problems/email_unverified'`; o número de linhas não muda.
   - Também: sem sessão → 401.
   Ao fim: falham com 404 (a rota não existe).
2. **Limite, falhando.** Em `apps/api/test/http-pipeline.e2e-spec.ts`, no `describe('rate limit')` (app com o limite ligado): acrescentar `['organizations', 10, 600]` ao `it.each` dos limites por rota, e um teste `CA-05` que faz 10 `POST /api/v1/organizations` com uma conta verificada (201 cada) e a 11ª responde 429 `type: '/problems/too_many_requests'`. Se o banco desse arquivo não tiver as tabelas de organizações, use o mesmo setup do `organizations.e2e-spec.ts`.
3. **Teste de integração do service.** Em `organizations.service.int-spec.ts`, `describe('create')`: cria a organização e o vínculo `owner`; e, com `addMember` falhando (spy), nenhuma organização fica gravada (a transação desfaz).
4. **Implementação**: schema, service e controller como no Desenho. Ao fim, os passos 1 a 3 passam.
5. **Gerados**: `pnpm generate` da raiz; `apps/api/openapi.json` ganha `post` em `/api/v1/organizations` e `schema.d.ts` o mesmo. `apps/api/test/openapi.e2e-spec.ts` continua passando (ajuste-o se ele fixa a lista de operações).
6. **Fluxo de entrega**: `/simplify`, depois `/code-review` sobre as mudanças; os checks do `context.md`. Documentação e changelog ficam para a fase `integrate`.

## Convenções

- Controller só HTTP; regra no service; queries no repositório; resposta mapeada por `toOrganizationResponse` (`apps/api/AGENTS.md`, Arquitetura; skill `nestjs-feature`, "Where code goes").
- Validação com Zod por `@Body({ schema })` (skill `nestjs-feature`, "Validate every request body"; `docs/api/reference/pipeline-http.md`, Validação de entrada).
- Email verificado com `@Authenticate({ verifiedEmail: true })` (`docs/api/how-to/exigir-email-verificado-em-uma-rota.md`).
- Limite com `@Throttle()` na rota (`docs/api/how-to/limitar-requisicoes-de-uma-rota.md`; `docs/api/reference/pipeline-http.md#limites`).
- Escrita em duas tabelas num `@Transactional()`, repositórios lendo `txHost.tx` (`docs/api/reference/banco-de-dados.md`; `docs/api/how-to/gravar-por-duas-features-numa-transacao.md`).
- OpenAPI com `@ApiCreatedResponse({ standardSchema })` e `pnpm generate` depois de mudar uma rota (`AGENTS.md`, Comandos; `docs/api/reference/organizacoes.md`).
- Testes: e2e com Supertest sobre `createTestApp`, status exato (skill `nestjs-testing`; `docs/api/reference/testes.md`; `docs/api/how-to/testar-codigo-que-usa-o-banco.md`).
- Regras de arquitetura de `pnpm lint` (`docs/api/reference/arquitetura.md`).
- Commit em Conventional Commits, inglês, escopo `api/organizations` (`CONTRIBUTING.md`), por exemplo `feat(api/organizations): create an organization after sign-up`.

## Ações ⚠️ previstas

- Mudar `organizations.schemas.ts` para extrair `organizationNameSchema`, usado pelo `renameOrganizationSchema` que já existe, sem mudar a regra nem a resposta do rename. Se o componente do OpenAPI do rename mudar de nome ou forma, pare e pergunte.
