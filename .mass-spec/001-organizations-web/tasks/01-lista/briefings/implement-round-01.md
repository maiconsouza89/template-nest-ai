# Briefing: implementar `01-lista`, rodada 01

Você é o implementador desta task da spec `001-organizations-web`. Este arquivo é tudo o que você recebe. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/01-lista`.

## Quando a rodada está pronta

- Cada cenário (CA-01, CA-02, CA-03, CA-04) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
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
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 01-lista --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem e os desvios do plano ou do contrato. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Primeira rodada: não há achados.

## Task

# 01-lista: Ver a lista das minhas organizações

## Entrega

Quem está logado abre **Organizações** no cabeçalho e vê as organizações de que é membro, com o papel em cada uma, página a página. É a porta de entrada de tudo o que vem depois.

## Cenários

### CA-01: Link de organizações no cabeçalho

```gherkin
Dado que ana@example.com está logada
Quando ela abre a página inicial
Então o cabeçalho tem o link "Organizações", que leva a /organizations
```

### CA-02: Listar as organizações com o papel

```gherkin
Dado que ana@example.com é proprietária da Acme e membro da Globex
Quando ela abre /organizations
Então a página lista "Acme" com o papel "proprietário" e "Globex" com o papel "membro"
E cada nome é um link para /organizations/<id da organização>
```

### CA-03: Paginar a lista de organizações

```gherkin
Dado que ana@example.com é membro de 21 organizações
Quando ela abre /organizations
Então a página lista 20 organizações e o link "Próxima página"
E o link leva a /organizations?cursor=<id da 20ª>, que lista só a 21ª e não tem o link "Próxima página"
```

### CA-04: Nenhuma organização

```gherkin
Dado que carla@example.com não é membro de nenhuma organização
Quando ela abre /organizations
Então a página mostra "Você não é membro de nenhuma organização."
```

## Dependências

Nenhuma.

## Limites da task

- Não toca em `/organizations/[organizationId]`: o link de cada nome só aponta para lá (`02-detalhe`).
- O aviso "Você saiu da `<organização>`" é de `07-sair`; esta task não o cria.


## Contrato

# Contrato de 01-lista

## Expõe

### Página `/organizations`

Fechada (exige sessão). Lê `?cursor=` e pede `GET /api/v1/organizations?limit=20&cursor=<cursor>`. Cada item é um link para `/organizations/<id>`; o link "Próxima página" aparece só com `nextCursor`.

```
GET /organizations                → Acme (proprietário), Globex (membro); sem "Próxima página"
GET /organizations?cursor=0198c0de-0000-7000-8000-000000000020  → a página seguinte
```

### Rótulo dos papéis: `roleLabel(role)`

Em `apps/web/src/features/organizations/organization.ts`, na raiz da feature, para todos os fluxos de `organizations`. Fica na feature `organizations` (uma feature não importa outra: não reusa o de `invitations`).

```ts
roleLabel('owner')  // 'proprietário'
roleLabel('admin')  // 'administrador'
roleLabel('member') // 'membro'
```

### Estado das organizações na API falsa (`apps/web/test/fake-api.ts`)

As memberships de hoje (só a Acme) viram um estado de várias organizações, cada uma com membros. A Acme (`FAKE_ORGANIZATION`) continua existindo no começo, com ana como `owner`, e o aceite de convite e o cadastro a convite continuam pondo o convidado nela. `DELETE /__auth` volta a esse começo.

```ts
interface FakeOrganization {
  id: string;            // UUID
  name: string;
  createdAt: string;     // ISO 8601
  updatedAt: string;
  members: { email: string; role: 'owner' | 'admin' | 'member'; joinedAt: string }[];
}
```

`GET /api/v1/organizations?limit=&cursor=` responde as organizações da conta da sessão, em ordem de `id`, paginadas como a API (`limit` padrão 20, `nextCursor` = `id` da última quando há mais).

Controle para os testes:

```http
POST /__organizations
{ "name": "Globex", "members": [ { "email": "ana@example.com", "role": "member" } ] }

201
{ "id": "0198c0de-0000-7000-8000-0000000000a1" }
```

`joinedAt` é opcional em cada membro (padrão `2026-12-01T12:00:00.000Z`). Os ids gerados crescem na ordem de criação, para que a ordem por `id` seja a de criação. `GET /__auth` continua com `memberships`, agora `{ organizationId, email, role }[]`.

## Consome

Nada de outra task.


## Plano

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


## Limites

- ✅ Sempre: cada página nova chama `getCurrentUser()` ou usa `getAuthenticatedApi()` com o tratamento do 401 ([Sessão](../../docs/web/reference/sessao.md)); o e2e roda o axe em cada página nova, com e sem erro, sem violação; `pnpm generate` não muda nada (a API não muda).
- ⚠️ Pergunte antes: mudar uma rota, um schema ou uma resposta da API; mudar uma página ou um fluxo que já existe no web (cadastro, aceite de convite, `/account`), além de acrescentar o link no cabeçalho; adicionar uma dependência ou um componente shadcn novo que exija JavaScript para funcionar.
- 🚫 Nunca: chamar a API do navegador; mostrar o `detail` em inglês de um problema; decidir uma permissão só no web sem a API decidir também.

## Domínio e armadilhas

- **O papel vem da resposta, não da sessão.** `GET /organizations/:organizationId` traz o `role` de quem chama; o papel do sistema (`users.role`) não dá nada dentro de uma organização.
- **404 igual para quem não é membro e para id que não existe** (`organization_not_found`): a página não pode distinguir os dois. Um id que não é UUID responde 400 e também é "não encontrada".
- **O papel pode mudar entre abrir a página e enviar a ação**: a API responde 403 `forbidden`, 404 `member_not_found` ou `invitation_not_found`. A tela mostra o erro e o estado de agora, não o da página velha.
- **Último owner**: rebaixar ou remover o último `owner`, ou ele sair, responde 409 `last_owner`. O web não pré-calcula isso: a lista de membros é paginada e pode não ter todos os owners.
- **`admin` remove só `member`**; `owner` remove qualquer um. `admin` convida só como `member`; `owner`, como `admin` ou `member`. Mudar papel é só do `owner`.
- **Email verificado**: renomear, mudar papel, remover, convidar e cancelar respondem 403 `email_unverified` para conta não verificada. Sair e listar não exigem.
- **Convidar de novo o mesmo email substitui o convite**: id novo, papel novo, o antigo para de funcionar. Na lista, o convite aparece uma vez.
- **Convidar responde 503 `email_delivery_failed`** quando o email não sai, e o convite é apagado; o limite é de 10 convites a cada 10 minutos por usuário (429).
- **Remover a si mesmo** é sair: a linha de quem vê não tem **Remover**, só a ação **Sair da organização** existe para ele.
- **A lista de membros é ordenada por `userId`**, não por data de entrada; o `nextCursor` é o `userId` do último membro.
- **`problemMessage` e `problemFieldErrors`** (`apps/web/src/lib/api/problems.ts`) dão as mensagens; `too_many_requests` já tem o texto que todo formulário divide.

## Decisões transversais

- **Uma feature, `organizations`, com um fluxo por pasta** (ADR 0022): `list/`, `detail/`, `rename/`, `remove-member/`, `invite/` (convidar e cancelar), `change-role/`, `leave/`. Na raiz da feature: `organization.ts` (`roleLabel`, tipos), `organization-abilities.ts` e `organization-problems.ts`. Não importa de `invitations` nem de `auth`; o rótulo "administrador"/"membro" se repete de propósito.
- **Páginas**: `src/app/organizations/page.tsx` e `src/app/organizations/[organizationId]/page.tsx`, só compondo o que a feature exporta. Ambas fechadas (fora de `route-access.ts`), com `getCurrentUser()`.
- **Rótulos dos papéis**: `owner` "proprietário", `admin` "administrador", `member` "membro". Datas com `Intl.DateTimeFormat('pt-BR')`, `dd/mm/aaaa`.
- **Paginação**: 20 por página; cursores na URL, `?cursor=` em `/organizations`, `?membersCursor=` e `?invitationsCursor=` no detalhe; links "Próxima página", "Mais membros" e "Mais convites".
- **Visibilidade por papel**: só por `organization-abilities.ts` (contrato de `02-detalhe`); nenhuma task decide o papel com `if` solto num componente.
- **Ações**: Server Actions com `getAuthenticatedApi()` e `endRefusedSession()` no 401; estado e mensagens pelo contrato de `03-renomear`; o `detail` da API nunca vai para a tela.
- **Confirmação**: `ConfirmCard` e os parâmetros do contrato de `04-remover`; "Voltar" é um link para a página sem parâmetros.
- **Avisos depois de redirecionar**: pelos caminhos de `src/lib/navigation.ts`; o email ou o nome do alvo vai na query e aparece só como texto. Uma query forjada só mostra um texto falso de sucesso, sem efeito: aceitável, como o "Você entrou na `<organização>`", que busca o nome na API, não daria para fazer aqui depois de o alvo sair.
- **Depois de um erro de estado** (`forbidden`, `member_not_found`, `invitation_not_found`): a página recarrega a organização e as listas da API antes de mostrar o alerta, para mostrar o estado de agora.
- **Contas dos testes**: ana e bia, de `FAKE_ACCOUNTS`; caio e carla entram como membros sem precisar de login, salvo onde o cenário pede.

## Decisões e respostas

- Q-003 (decisao): O repositório guarda as specs de mudança grande em docs/product/specs/ (AGENTS.md, seção Documentação), e a skill as guarda em .mass-spec/. Como o repositório prevalece: a spec é escrita e conduzida em .mass-spec/ e, na fase integrate, o spec.md aprovado é copiado para docs/product/specs/organizations-web/README.md junto com a documentação da entrega. O fluxo de entrega do AGENTS.md (/simplify, /code-review, /documentation-writer e checks) vale para cada task.
- Q-004 (instrucao): Resposta do usuário a Q-003: a spec fica só em .mass-spec/ (versionada); nada vai para docs/product/specs/. O fluxo de entrega do AGENTS.md (/simplify, /code-review, /documentation-writer e checks) continua valendo em cada task.
- Q-013 (pergunta): Destino dos merges das tasks: A, uma branch da spec (spec/001-organizations-web), que vira um PR para o usuário aprovar; B, direto na branch principal. → A: branch da spec, criada a partir da branch atual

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
- Documentação (`/documentation-writer`, em `docs/web/` pelo Diátaxis) e a entrada do `docs/CHANGELOG.md` (sob `## Não lançado`, `### <data> — <título>`): uma vez, na fase `integrate`, não nas tasks.
- Commits em Conventional Commits, em inglês, com o escopo `web/organizations` (`CONTRIBUTING.md`, Commits), por exemplo `feat(web/organizations): list the organizations of the account`.
