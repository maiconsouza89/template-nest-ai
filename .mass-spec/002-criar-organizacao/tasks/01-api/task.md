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
