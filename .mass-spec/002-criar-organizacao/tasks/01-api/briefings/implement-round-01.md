# Briefing: implementar `01-api`, rodada 01

Você é o implementador desta task da spec `002-criar-organizacao`. Este arquivo é tudo o que você recebe. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai`.

## Quando a rodada está pronta

- Cada cenário (CA-01, CA-02, CA-03, CA-04, CA-05) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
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
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 01-api --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem e os desvios do plano ou do contrato. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Primeira rodada: não há achados.

## Task

# 01-api: Criar organização pela API

## Entrega

A rota `POST /api/v1/organizations`: um usuário logado, com o email verificado, cria uma organização e vira o `owner` dela. Quem saiu da única organização deixa de ficar preso sem nenhuma. Com a rota no `openapi.json` e nos tipos do web, a `02-web` tem o cliente gerado para chamá-la.

## Cenários

### CA-01: Criar uma organização pela API

```gherkin
Dado que ana@example.com está logada, com o email verificado
Quando ela chama POST /api/v1/organizations com { "name": "  Globex  " }
Então a resposta é 201 com uma organização de name "Globex" e role "owner"
E GET /api/v1/organizations lista essa organização com role "owner"
```

### CA-02: Quem saiu da única organização cria outra

```gherkin
Dado que bia@example.com se cadastrou a partir de um convite da Acme e saiu da Acme
E GET /api/v1/organizations responde items vazio para ela
Quando ela chama POST /api/v1/organizations com { "name": "Initech" }
Então a resposta é 201 com role "owner"
E GET /api/v1/organizations lista só a Initech
```

### CA-03: Recusar nome inválido

```gherkin
Dado que ana@example.com está logada, com o email verificado
Quando ela chama POST /api/v1/organizations com { "name": "   " }
Então a resposta é 400 com o problema validation_error, com erro no campo name
E nenhuma organização nova é gravada
```

### CA-04: Exigir email verificado

```gherkin
Dado que carla@example.com está logada, com o email não verificado
Quando ela chama POST /api/v1/organizations com { "name": "Globex" }
Então a resposta é 403 com o problema email_unverified
E nenhuma organização nova é gravada
```

### CA-05: Limite de criações

```gherkin
Dado que ana@example.com criou 10 organizações nos últimos 10 minutos
Quando ela chama POST /api/v1/organizations com { "name": "Globex" }
Então a resposta é 429 com o problema too_many_requests
```

## Dependências

Nenhuma.

## Limites da task

- Toca só a API, mais os arquivos gerados por `pnpm generate` (`apps/api/openapi.json`, `apps/web/src/lib/api/schema.d.ts`); nada de página ou API falsa do web.
- Sem migração: as tabelas `organizations` e `organization_members` já bastam.
- Não muda `createWithOwner` nem o cadastro além de reaproveitar peças; se precisar mudar o comportamento deles, pergunte antes.


## Contrato

# Contrato de 01-api

## Expõe

### `POST /api/v1/organizations`

Formato de máquina: o path `/api/v1/organizations`, método `post`, em `apps/api/openapi.json` (body `CreateOrganizationInput` ou equivalente; resposta 201 `OrganizationResponse`, o componente que já existe), e o mesmo em `apps/web/src/lib/api/schema.d.ts` depois de `pnpm generate`.

Criada (sessão de conta com email verificado):

```http
POST /api/v1/organizations
Authorization: Bearer <token>
Content-Type: application/json

{ "name": "  Globex  " }

HTTP/1.1 201 Created
Content-Type: application/json

{
  "id": "0198c0de-0000-7000-8000-000000000030",
  "name": "Globex",
  "role": "owner",
  "createdAt": "2026-12-09T12:00:00.000Z",
  "updatedAt": "2026-12-09T12:00:00.000Z"
}
```

Nome inválido (vazio depois de tirar os espaços, ou mais de 100 caracteres):

```http
POST /api/v1/organizations
{ "name": "   " }

HTTP/1.1 400 Bad Request
Content-Type: application/problem+json

{
  "type": "/problems/validation_error",
  "title": "Bad Request",
  "status": 400,
  "detail": "The request is invalid.",
  "instance": "/api/v1/organizations",
  "requestId": "0b0f6f0e-6a55-4a3b-9d4c-3a1f0e6f9c11",
  "errors": [{ "path": "name", "message": "Too small: expected string to have >=1 characters" }]
}
```

O formato é o de [Erros](../../../../docs/api/reference/pipeline-http.md#erros); o `message` vem do Zod e não é contrato: o web decide pelo `path` com `problemFieldErrors`.

Email não verificado:

```http
HTTP/1.1 403 Forbidden
Content-Type: application/problem+json

{ "type": "/problems/email_unverified", "title": "Forbidden", "status": 403, "detail": "…", "instance": "/api/v1/organizations", "requestId": "…" }
```

Limite (11ª criação da mesma conta em 10 minutos; `@Throttle({ default: { limit: 10, ttl: 10 * 60_000 } })`, como o convite):

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 600
Content-Type: application/problem+json

{ "type": "/problems/too_many_requests", "title": "Too Many Requests", "status": 429, "detail": "Too many requests.", "instance": "/api/v1/organizations", "requestId": "…" }
```

Sem sessão: 401, como as outras rotas.

## Consome

Nada de outra task.


## Plano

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
