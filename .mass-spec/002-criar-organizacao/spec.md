# Criar organização depois do cadastro

## Objetivo

Deixar qualquer usuário logado, com o email verificado, criar uma organização da qual vira proprietário, pela API e pelo web. Hoje uma organização só nasce no cadastro com `organizationName`: quem se cadastrou a partir de um convite e depois saiu da organização fica sem nenhuma e não tem como criar outra. A spec continua a [`001-organizations-web`](../001-organizations-web/spec.md), que deixou a criação fora do escopo por não existir na API (Q-005 dela); a 001 fica como está.

## Público

Quem usa o web logado: em especial quem não é membro de nenhuma organização, mas também quem já é membro de outras e quer uma nova.

## Critérios de sucesso

- Quem não é membro de nenhuma organização sai dessa situação sozinho, pelo web, sem precisar de convite nem de conta nova.
- A rota nova segue as regras das outras rotas que mudam organizações: email verificado, limite próprio, erros do catálogo, documento OpenAPI.
- Cada erro da criação aparece no web com uma mensagem em pt-BR, nunca com o `detail` da API.

## Fora do escopo

- Excluir organização.
- Teto de organizações por conta (Q-004).
- Impedir a saída da última organização de que se é membro.
- Mudar o cadastro, o cadastro a convite, o aceite de convite ou a saída da organização.
- Organização ativa e seletor de organização.

## Premissas

- A criação ganha a rota `POST /api/v1/organizations`, com `{ name }`, e responde 201 com a organização no formato das outras rotas, com `role: "owner"` (Q-002); o formato está em [Organizações](../../docs/api/reference/organizacoes.md) e vem de `toOrganizationResponse` (`apps/api/src/organizations/organizations.mapper.ts`).
- Exige email verificado, com `@Authenticate({ verifiedEmail: true })`, como as outras rotas que mudam organizações (Q-003); quem entrou por convite já tem o email verificado pelo aceite ([Aceitar](../../docs/api/reference/organizacoes.md#aceitar)).
- Limite próprio de 10 criações a cada 10 minutos por usuário, com `@Throttle()`, como o convite (Q-004; [Limites](../../docs/api/reference/pipeline-http.md#limites)).
- O nome segue as regras do `name` do rename e do `organizationName` do cadastro: 1 a 100 caracteres, sem contar os espaços das pontas (`apps/api/src/organizations/organizations.schemas.ts`, `apps/api/src/auth/auth.schemas.ts`).
- Inferido: o repositório já cria a organização (`OrganizationsRepository.create`, `apps/api/src/organizations/organizations.repository.ts`) e o service já cria organização com dono no cadastro (`createWithOwner`, `apps/api/src/organizations/organizations.service.ts`); a rota nova reaproveita essas peças.
- No web, a página é `/organizations/new`, com o link **Criar organização** em `/organizations`, inclusive quando a lista está vazia; depois de criar, a página redireciona para `/organizations/<id>` com o aviso de sucesso (Q-005).
- Inferido: as mensagens do nome são as do rename, `RENAME_MESSAGES` (`apps/web/src/features/organizations/rename/rename-form-state.ts`), e os erros de domínio passam por `ORGANIZATION_PROBLEMS` e `refusedState` (`apps/web/src/features/organizations/organization-problems.ts`); `too_many_requests` usa o texto comum de `apps/web/src/lib/api/problems.ts`.
- O e2e do web roda contra a API falsa (`apps/web/test/fake-api.ts`), que ganha a rota nova ([Testes do web](../../docs/web/reference/testes.md)).
- Duas tasks, a da API antes da do web, em ondas separadas (Q-006).
- Como na 001, a spec fica só em `.mass-spec/`, e não em `docs/product/specs/` (Q-003/Q-004 da 001); o fluxo de entrega do `AGENTS.md` (`/simplify`, `/code-review`, `/documentation-writer` e os checks) vale para cada task.

## Domínio e armadilhas

- **Organização e vínculo numa transação só.** A organização sem o vínculo de `owner` fica órfã: ninguém a vê e ninguém a apaga. As duas inserções rodam num `@Transactional()`, como no cadastro.
- **Não há o que travar.** A organização é nova: a trava `FOR NO KEY UPDATE` das outras mudanças ([O último owner](../../docs/api/reference/organizacoes.md#o-último-owner)) não se aplica.
- **O nome não é único.** Duas criações com o mesmo nome criam duas organizações; o web não pode tratar o nome como chave.
- **`POST /organizations` e `POST /organizations/invitations/accept`** convivem no mesmo controller; a rota nova não pode capturar a do aceite nem a do preview.
- **O `email_unverified` de `ORGANIZATION_PROBLEMS` fala em "mudar a organização"**: a criação precisa de um texto próprio.
- **A rota nova muda `apps/api/openapi.json` e os tipos do web**: `pnpm generate` roda na task da API; a do web usa o cliente gerado.
- **O limite conta por usuário**: duas contas não dividem o contador; a 11ª criação da mesma conta em 10 minutos responde 429 `too_many_requests`.

## Limites

- ✅ Sempre: `pnpm generate` depois de mudar a rota, com `apps/api/openapi.json` e os tipos do web no commit; o e2e roda o axe em `/organizations/new`, com e sem erro, sem violação; a página nova trata o 401 como as outras ([Sessão](../../docs/web/reference/sessao.md)).
- ⚠️ Pergunte antes: mudar uma rota, um schema ou uma resposta da API que já existe; mudar o cadastro, o aceite de convite ou a saída da organização; adicionar uma dependência ou um componente shadcn novo; criar migração de banco.
- 🚫 Nunca: chamar a API do navegador; mostrar o `detail` em inglês de um problema; criar a organização sem o vínculo de `owner` na mesma transação.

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
