# Briefing: implementar `02-detalhe`, rodada 01

Você é o implementador desta task da spec `001-organizations-web`. Este arquivo é tudo o que você recebe. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/02-detalhe`.

## Quando a rodada está pronta

- Cada cenário (CA-05, CA-06, CA-07, CA-08) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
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
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 02-detalhe --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem e os desvios do plano ou do contrato. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Primeira rodada: não há achados.

## Task

# 02-detalhe: Ver uma organização e os membros dela

## Entrega

Quem é membro abre uma organização e vê o nome, o próprio papel e os membros, página a página; quem não é, vê "Organização não encontrada". É a página que as tasks seguintes enchem de ações.

## Cenários

### CA-05: Ver uma organização

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela abre /organizations/<id da Acme>
Então a página tem o título "Acme" e mostra "Seu papel: proprietário"
```

### CA-06: Organização não encontrada

```gherkin
Dado que bia@example.com não é membro da Globex
Quando ela abre /organizations/<id da Globex>, ou /organizations/<um UUID que não existe>, ou /organizations/abc
Então a página mostra "Organização não encontrada" e tem a meta robots "noindex"
E não diz se a organização existe
```

### CA-07: Listar os membros

```gherkin
Dado que a Acme tem ana@example.com como proprietária, desde 01/12/2026, e bia@example.com como membro
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Membros" lista ana@example.com com "proprietário" e "01/12/2026", e bia@example.com com "membro"
```

### CA-08: Paginar os membros

```gherkin
Dado que a Acme tem 21 membros
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Membros" lista 20 e o link "Mais membros"
E o link leva a /organizations/<id da Acme>?membersCursor=<userId do 20º>, que lista só o 21º
```

## Dependências

- `01-lista`, por `contract`: as organizações e os membros da API falsa (`organizations` do estado, `POST /__organizations`) no formato do contrato dela. Até o merge, esta task escreve uma versão mínima do mesmo estado; no merge, vale a de `01-lista`.

## Limites da task

- Só leitura: nenhuma Server Action nesta task.
- Cria a casca da página de detalhe com um lugar para cada seção que as tasks seguintes acrescentam (veja o contrato).


## Contrato

# Contrato de 02-detalhe

## Expõe

### Página `/organizations/[organizationId]`

Fechada. Pede `GET /api/v1/organizations/:organizationId`; com 404 ou 400, chama `notFound()` e mostra "Organização não encontrada". Lê `?membersCursor=` para a lista de membros (`GET /api/v1/organizations/:organizationId/members?limit=20&cursor=`).

A página compõe seções, cada uma um componente da feature `organizations`, na ordem abaixo. Esta task entrega o título, o papel e os membros; as outras acrescentam a sua seção numa linha da página, no lugar marcado.

```tsx
// apps/web/src/app/organizations/[organizationId]/page.tsx
<OrganizationHeader organization={organization} />       {/* 02: título e "Seu papel: proprietário" */}
{/* 03-renomear: <RenameOrganization organization={organization} /> */}
<OrganizationMembers organization={organization} searchParams={searchParams} /> {/* 02 */}
{/* 05-convidar: <OrganizationInvitations organization={organization} searchParams={searchParams} /> */}
{/* 07-sair: <LeaveOrganization organization={organization} searchParams={searchParams} /> */}
```

`organization` é o `OrganizationResponse` da API: `{ id, name, role, createdAt, updatedAt }`, com o `role` de quem vê.

### Linha de um membro e o lugar das ações

`OrganizationMembers` desenha cada membro numa linha com email, `roleLabel(role)` e `joinedAt` como `dd/mm/aaaa` (`Intl.DateTimeFormat('pt-BR')`), e uma coluna de ações que recebe o que as outras tasks põem por membro:

```tsx
<MemberRow member={member} viewer={organization}>
  {/* 04-remover: <RemoveMemberButton ... /> ; 06-papeis: <ChangeRoleForm ... /> */}
</MemberRow>
```

### Quem pode o quê: `organization-abilities.ts`

Em `apps/web/src/features/organizations/organization-abilities.ts`, o espelho da `OrganizationsPolicy` da API, só para decidir o que a tela mostra. A API continua decidindo.

```ts
canRename('owner') === true;   canRename('member') === false;
canChangeRoles('owner') === true; canChangeRoles('admin') === false;
canRemove('admin', 'member') === true; canRemove('admin', 'admin') === false; canRemove('owner', 'admin') === true;
invitableRoles('owner')  // ['admin', 'member']
invitableRoles('admin')  // ['member']
invitableRoles('member') // []
canManageInvitations('admin') === true;
```

### API falsa

Responde, a partir do estado de `01-lista`:

```http
GET /api/v1/organizations/0198c0de-0000-7000-8000-000000000010
200 { "id": "0198c0de-0000-7000-8000-000000000010", "name": "Acme", "role": "owner", "createdAt": "...", "updatedAt": "..." }
404 organization_not_found  (não membro ou id que não existe); 400 validation_error (id que não é UUID)

GET /api/v1/organizations/0198c0de-0000-7000-8000-000000000010/members?limit=20
200 { "items": [ { "userId": "...", "email": "ana@example.com", "role": "owner", "joinedAt": "2026-12-01T12:00:00.000Z" } ], "nextCursor": null }
```

O `userId` de um membro é o id da conta, quando ela existe; senão, um UUID estável por email. A lista é em ordem de `userId`, e o `nextCursor` é o `userId` do último.

## Consome

- `01-lista`: o estado das organizações da API falsa, `POST /__organizations` e `roleLabel`.


## Plano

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
