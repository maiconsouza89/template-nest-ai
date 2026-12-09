# Rodada 01 de 01-api

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-04: atendido
- CA-05: atendido

## Achados

Nenhum. Commit avaliado: `9898973753b44acc025ddd430d321c9692dac949` (HEAD).

O que foi conferido:

- **Testes por cenário** (rodados por mim, só o teste do cenário com `-t`): `CA-01` a `CA-04` em `apps/api/test/organizations.e2e-spec.ts`, `CA-05` em `apps/api/test/http-pipeline.e2e-spec.ts`, com mais o caso `['organizations', 10, 600]` do `it.each` dos limites. Cada um exercita o Dado / Quando / Então com status exato, o `type` do problema e, no 400 e no 403, a contagem de `organizations` antes e depois. O `describe('create')` de `organizations.service.int-spec.ts` cobre a criação com o vínculo `owner` e o rollback quando `addMember` falha. Evidências `CA-0N-01.md` e `CA-01-02.md`.
- **Por fora dos testes**: a API compilada (`node dist/main`, porta 4950, PostgreSQL e Mailpit do `docker compose`), chamada por `curl` com contas reais (cadastro, verificação pelo link do email, login). Os cinco cenários se comportam como na spec, inclusive o CA-02 pelo caminho literal (bia se cadastra com o `invitationToken` do email da Acme, sai com `DELETE /membership`, a lista fica vazia, cria a Initech e a lista só a tem). Scripts em `evidence/http/`, saídas em `CA-0N-02.md` (`CA-01-03.md` no CA-01).
- **Contrato**: o 201 tem exatamente `id`, `name` (aparado), `role: "owner"`, `createdAt`, `updatedAt`; o 400 é `application/problem+json` com `type` `/problems/validation_error`, `instance` `/api/v1/organizations` e `errors: [{ path: "name", … }]` (também para 101 caracteres); o 403, `/problems/email_unverified`; o 429, `/problems/too_many_requests` com `Retry-After: 600`; sem sessão, 401. `openapi.json` tem o `post` com body `{ name }` (1 a 100) e resposta 201 `$ref` `OrganizationResponse`; `schema.d.ts` tem `post: operations["OrganizationsController_create_api_v1"]`. `pnpm generate` rodado de novo não muda nenhum dos dois arquivos (`CA-01-04.md`). O componente do rename não mudou.
- **Limites**: o diff toca só `apps/api/src/organizations/` (schemas, service, controller), testes da API e os dois arquivos gerados; nenhuma página do web, nenhuma migração. Os testes que existiam continuam intactos (o diff só acrescenta). A única ação ⚠️ (extrair `organizationNameSchema`, usado pelo rename sem mudar regra nem componente do OpenAPI) está prevista. `createWithOwner` passou a chamar `create`, como o plano permite ("o comportamento do cadastro não muda"): continua `@Transactional()`, o `create` aninhado entra na mesma transação, e os e2e do cadastro passam.
- **Convenções**: controller só HTTP, regra no service, gravação pelo repositório, resposta por `toOrganizationResponse`; `@Body({ schema })` com Zod; `@Authenticate({ verifiedEmail: true })`; `@Throttle({ default: { limit: 10, ttl: 10 * 60_000 } })`; `@Transactional()` nas duas escritas; `@ApiCreatedResponse({ standardSchema })`; e2e com Supertest sobre `createTestApp`.
- **Checks** (rodados por mim, da raiz, com `--force` no Turborepo para não reaproveitar cache): `pnpm lint` (oxlint, tsc, regras de arquitetura, Prettier) passa; `pnpm build` passa; `pnpm test` passa (API 97, web 312); `pnpm test:int` passa (61); `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e` passa (API 172, web 166).

## Observações de convenção

- O commit usa o escopo `organizations` (`feat(organizations): …`), e as Convenções da unidade pedem `api/organizations`. O `CONTRIBUTING.md` diz que o escopo é a pasta de `apps/api/src/` e que só os escopos do web levam prefixo (`web/`), então o commit segue a regra escrita; a convenção da unidade é que diverge dela. Vale corrigir o texto da spec para a `02-web` e as próximas.
- O teste de CA-02 monta o Dado com uma conta existente que aceita o convite (`POST /invitations/accept`), não com o cadastro a partir do convite. O estado resultante é o mesmo (membro só da Acme, sem organização própria) e o plano admitia os dois caminhos; o caminho literal foi exercitado por fora do teste (`CA-02-02.md`).
- O teste de CA-05 não afirma o `Retry-After: 600` do contrato; o `it.each` dos limites cobre a janela de 600 s por `x-ratelimit-reset`, e o header foi conferido por fora (`CA-05-02.md`).
- Documentação e `docs/CHANGELOG.md` não foram tocados nesta unidade: o plano os deixa para a fase `integrate`.
