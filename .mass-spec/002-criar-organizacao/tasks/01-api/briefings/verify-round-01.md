# Briefing: verificar `01-api`, rodada 01

Você é o verificador desta unidade da spec `002-criar-organizacao`. Você não a implementou e julga só pelo que executar: este arquivo é tudo o que você recebe.

- Pasta de trabalho: `/home/ubuntu/projects/pessoal/template-nest-ai`
- Commit a avaliar: `9898973753b44acc025ddd430d321c9692dac949` (o diff da unidade: `git diff 01b2b6c51ab6ec3c0a6c3fa7076f5a78cd50b2ef 9898973753b44acc025ddd430d321c9692dac949`)
- Cenários: CA-01, CA-02, CA-03, CA-04, CA-05

## O que conferir

Para cada cenário:

1. Há um teste que exercita de fato o Dado / Quando / Então. Teste enfraquecido, trivial ou desviado reprova o cenário.
2. O teste passa, rodado por você.
3. O cenário também se comporta assim por fora do teste, quando dá para exercitá-lo (chamar o comando ou o endpoint, abrir a tela).

Para a unidade:

4. O **Contrato** foi respeitado: formatos, rotas, erros e cada exemplo. Se o contrato aponta um arquivo em formato de máquina, o gerado bate com ele.
5. Os **Limites** foram respeitados. No diff: os testes que existiam continuam lá, sem pular nem afirmar menos; toda ação ⚠️ está em **Ações ⚠️ previstas** ou em **Decisões e respostas**; nada fora do escopo.
6. As **Convenções** foram seguidas. Só a violação de uma regra escrita no repositório reprova; o resto vira observação.
7. Todos os comandos de **Checks** passam, rodados por você.


## O que escrever

Você escreve só em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/002-criar-organizacao/tasks/01-api`: `reviews/`, `evidence/` e `report.md`. Código, testes e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais por cenário, rodada de `/home/ubuntu/projects/pessoal/template-nest-ai`:

   ```bash
   python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py evidence --task 01-api --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: o comando grava a saída, o commit e a data. Um cenário só é **atendido** com uma evidência de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `/home/ubuntu/projects/pessoal/template-nest-ai/.mass-spec/002-criar-organizacao/tasks/01-api/reviews/round-01.md`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada 01 de 01-api

   ## Veredito

   - CA-01: atendido | não atendido | parcial
- CA-02: atendido | não atendido | parcial
- CA-03: atendido | não atendido | parcial
- CA-04: atendido | não atendido | parcial
- CA-05: atendido | não atendido | parcial

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py report --task 01-api` e preencha as colunas e seções vazias do `report.md` gerado. 

## Retorno

Três linhas: o veredito por cenário e o caminho do arquivo da rodada.

## Unidade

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


## Limites

- ✅ Sempre: `pnpm generate` depois de mudar a rota, com `apps/api/openapi.json` e os tipos do web no commit; o e2e roda o axe em `/organizations/new`, com e sem erro, sem violação; a página nova trata o 401 como as outras ([Sessão](../../docs/web/reference/sessao.md)).
- ⚠️ Pergunte antes: mudar uma rota, um schema ou uma resposta da API que já existe; mudar o cadastro, o aceite de convite ou a saída da organização; adicionar uma dependência ou um componente shadcn novo; criar migração de banco.
- 🚫 Nunca: chamar a API do navegador; mostrar o `detail` em inglês de um problema; criar a organização sem o vínculo de `owner` na mesma transação.

## Decisões transversais

- Rota: `POST /api/v1/organizations`, body `{ name }`, resposta 201 com `OrganizationResponse` e `role: "owner"`; erros 400 `validation_error` (campo `name`), 403 `email_unverified`, 429 `too_many_requests`, 401 sem sessão. Formato completo no contrato de `01-api`.
- Regras do nome: as mesmas do rename e do cadastro (1 a 100 caracteres depois de `trim`), num schema só no `organizations.schemas.ts`, sem duplicar a regra.
- Organização e vínculo `owner` gravados num mesmo `@Transactional()`; o service reaproveita `OrganizationsRepository.create` e `OrganizationsRepository.addMember(..., 'owner')`, como `createWithOwner`.
- Limite: `@Throttle({ default: { limit: 10, ttl: 10 * 60_000 } })`, igual ao do convite.
- Web: página `/organizations/new` (título "Criar organização"), link "Criar organização" em `/organizations` também na lista vazia; campo "Nome" com `RENAME_MESSAGES` e `RENAME_LIMITS`; botão "Criar organização"; sucesso redireciona para `/organizations/<id>` com o aviso "Organização <nome> criada", pelo mecanismo de `?notice=` que a página da organização já usa (`OrganizationNotice`, `navigation.ts`).
- Web: `email_unverified` da criação mostra "Confirme seu email para criar uma organização." com o link para `/account` (como `unverified` de `refusedState`); `too_many_requests`, o texto comum de `@/lib/api/problems`.
- Commits: escopo `api/organizations` na `01-api` e `web/organizations` na `02-web` (`CONTRIBUTING.md`).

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
