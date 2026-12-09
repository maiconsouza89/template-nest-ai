# Briefing: implementar `05-convidar`, rodada 01

Você é o implementador desta task da spec `001-organizations-web`. Este arquivo é tudo o que você recebe. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/05-convidar`.

## Quando a rodada está pronta

- Cada cenário (CA-21, CA-22, CA-23, CA-24, CA-25) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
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
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 05-convidar --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem e os desvios do plano ou do contrato. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Primeira rodada: não há achados.

## Task

# 05-convidar: Convidar e ver os convites pendentes

## Entrega

`owner` e `admin` convidam um email com um papel e veem os convites pendentes, com o vencimento, página a página.

## Cenários

### CA-21: Convidar

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela preenche o email "carla@example.com", escolhe "administrador" e clica em "Convidar"
Então a página mostra o alerta "Convite enviado para carla@example.com"
E a seção "Convites pendentes" lista carla@example.com com "administrador"
```

### CA-22: Recusar convite para quem já é membro

```gherkin
Dado que bia@example.com é membro da Acme
Quando ana@example.com convida "bia@example.com"
Então o campo Email mostra "Este email já é de um membro da organização"
E nenhum convite novo aparece em "Convites pendentes"
```

### CA-23: Falha no envio do convite

```gherkin
Dado que a API responde 503 email_delivery_failed ao convite
Quando ana@example.com convida "carla@example.com"
Então a página mostra o alerta "Não foi possível enviar o convite. Tente de novo."
E o email continua preenchido no formulário
```

### CA-24: Listar os convites pendentes

```gherkin
Dado que a Acme tem um convite pendente para carla@example.com, como membro, que vence em 15/12/2026
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Convites pendentes" lista carla@example.com com "membro" e "vence em 15/12/2026"
```

### CA-25: Paginar os convites

```gherkin
Dado que a Acme tem 21 convites pendentes
Quando ana@example.com abre /organizations/<id da Acme>
Então a seção "Convites pendentes" lista 20 e o link "Mais convites"
E o link leva a /organizations/<id da Acme>?invitationsCursor=<id do 20º>, que lista só o 21º
```

## Dependências

- `02-detalhe`, por `merge`: a seção entra na página de detalhe.
- `03-renomear`, por `contract`: estado da ação e mapa de problemas.

## Limites da task

- O formulário oferece só os papéis que o papel de quem vê pode convidar (owner: administrador e membro; admin: membro).
- A seção "Convites pendentes" só aparece para `owner` e `admin`.


## Contrato

# Contrato de 05-convidar

## Expõe

### Seção "Convites pendentes" e o formulário de convite

`<OrganizationInvitations organization searchParams />`, na feature `organizations` (fluxo `invite/`). Só para `owner` e `admin` (`canManageInvitations`). Lê `?invitationsCursor=` para `GET /api/v1/organizations/:organizationId/invitations?limit=20&cursor=`. Cada linha: email, `roleLabel(role)` e "vence em dd/mm/aaaa", e uma coluna de ações para `08-cancelar-convite`:

```tsx
<OrganizationInvitations
  organization={organization}
  searchParams={searchParams}
  invitationActions={(invitation) => null /* 08-cancelar-convite: <CancelInvitationAction ... /> */}
/>
```

`invitationActions?: (invitation: Invitation) => React.ReactNode` vira o `children` de cada `InvitationRow`, como `memberActions` de `04-remover`.

O formulário tem Email e Papel (só os de `invitableRoles(role)`), e o botão "Convidar". Sucesso: "Convite enviado para carla@example.com".

### API falsa

```http
POST /api/v1/organizations/:organizationId/invitations   { "email": "carla@example.com", "role": "admin" }
201 { "id": "...", "email": "carla@example.com", "role": "admin", "invitedBy": "<id de ana>", "expiresAt": "2026-12-16T12:00:00.000Z" }
409 already_member     o email já é de um membro
503 email_delivery_failed  depois de POST /__invitations/fail-next; o convite não fica
403 forbidden | email_unverified; 404 organization_not_found; 400 validation_error

GET /api/v1/organizations/:organizationId/invitations?limit=20&cursor=
200 { "items": [ { "id": "...", "email": "carla@example.com", "role": "member", "invitedBy": "...", "expiresAt": "2026-12-15T12:00:00.000Z" } ], "nextCursor": null }
```

Os convites deste estado são os mesmos do preview e do aceite (`/__invitations` de hoje): um convite pendente por organização e email; convidar de novo substitui. Controle para os testes:

```http
POST /__invitations  { "email": "carla@example.com", "organizationId": "...", "role": "member", "expiresAt": "2026-12-15T12:00:00.000Z" }
```

(`organizationId`, `role` e `expiresAt` opcionais: o padrão é o de hoje, ana convidando para a Acme como membro.)

## Consome

- `02-detalhe`: a página, o lugar da seção, `roleLabel` e `invitableRoles`/`canManageInvitations`.
- `03-renomear`: o estado da ação e `ORGANIZATION_PROBLEMS` (acrescenta `already_member` e `email_delivery_failed`).


## Plano

# Plano de 05-convidar

## Desenho

- `apps/web/src/features/organizations/invite/list-invitations.api.ts` (novo): `listInvitations(api, organizationId, cursor?)`, `GET /api/v1/organizations/{organizationId}/invitations?limit=20&cursor=`, 5 s.
- `apps/web/src/features/organizations/invite/invite.api.ts` (novo): `inviteMember(api, organizationId, email, role)`, `POST /api/v1/organizations/{organizationId}/invitations`, **30 s** (a API só responde depois de tentar o email, como o cadastro: `docs/web/reference/paginas-de-conta.md`, Cadastro).
- `apps/web/src/features/organizations/invite/invite-form-state.ts` (novo): campos `email` (até 254, mensagens de email: "Informe o email", "Informe um email válido") e `role`; mensagens de `already_member` no campo Email ("Este email já é de um membro da organização"); estado inicial.
- `apps/web/src/features/organizations/invite/actions.ts` (novo): `inviteAction(previous, formData)`: confere forma (email presente e com `@`, `role` em `admin`/`member`); `getAuthenticatedApi()`; 401 → `endRefusedSession`; 201 → `refresh()` e `{ values: { email: "", role }, success: "Convite enviado para <email>" }`; 409 `already_member` → erro no campo Email; outras recusas → `refusedState` de `03-renomear` (`email_delivery_failed`: "Não foi possível enviar o convite. Tente de novo.", com o email preservado).
- `apps/web/src/features/organizations/invite/invite-form.tsx` (novo, `'use client'`): Email, Papel (`<select>` nativo ou o componente de `src/components/ui/` que existir, só com `invitableRoles(role)`, rótulos por `roleLabel`), botão "Convidar", alerta de sucesso e `FormAlert`.
- `apps/web/src/features/organizations/invite/organization-invitations.tsx` (novo, assíncrono) e `organization-invitations-view.tsx` (síncrono): seção `<h2>Convites pendentes</h2>` com o formulário, a lista (`InvitationRow`: email, `roleLabel`, "vence em dd/mm/aaaa" com `formatDate`, `children` de `invitationActions`), "Nenhum convite pendente." quando vazia, e o link "Mais convites" para `organizationPath(id, { invitationsCursor })`. Só com `canManageInvitations`.
- `apps/web/src/features/organizations/organization-problems.ts`: `already_member` e `email_delivery_failed` no fim do objeto (contrato de `03-renomear`; mesma regra de stub e merge de `04-remover`).
- `apps/web/src/app/organizations/[organizationId]/page.tsx`: a linha de `05-convidar` no lugar marcado, dentro de um `<Suspense>` próprio, como os membros.
- `apps/web/test/fake-api.ts`: os convites passam a ter organização, papel, quem convidou, id e vencimento (`Invitation` hoje é só `{ email, role }` por token); o preview e o aceite continuam iguais para a Acme. Rotas do contrato desta task: `POST` e `GET .../invitations`, com 401, 400, 404, 403 `forbidden` pela regra de `invitableRoles`/`canManageInvitations`, 403 `email_unverified`, 409 `already_member`, 503 depois de `POST /__invitations/fail-next` (o convite não fica), a substituição por email, a lista paginada sem os vencidos. `POST /__invitations` aceita `organizationId`, `role`, `expiresAt` opcionais (contrato). Bloco `// 05-convidar`; `support.ts`: `failNextInvitation()` e `invite()` com as opções novas.

## Passos

1. `apps/web/test/e2e/organization-invitations.e2e-spec.ts` (novo), em série:
   - `CA-21: invites`: ana preenche "carla@example.com", escolhe "administrador" e clica em "Convidar"; aparece "Convite enviado para carla@example.com"; "Convites pendentes" tem carla com "administrador". Falha: o formulário não existe.
   - `CA-22: refuses a member`: bia membro (o controle `POST /__organizations/:id/members`; se `04-remover` ainda não o integrou, crie o mesmo, no formato dela, e no merge fica um); ana convida bia; o campo Email mostra "Este email já é de um membro da organização"; nenhum convite novo na lista.
   - `CA-23: tells the email failed`: `failNextInvitation()`; ana convida carla; "Não foi possível enviar o convite. Tente de novo."; o campo Email continua "carla@example.com".
   - `CA-24: lists the pending invitations`: `invite` de carla, como membro, com `expiresAt` `2026-12-15T12:00:00.000Z`; a linha tem carla, "membro" e "vence em 15/12/2026".
   - `CA-25: pages the invitations`: 21 convites; 20 linhas e "Mais convites" com `?invitationsCursor=<id do 20º>`; ao seguir, 1 linha.
   - O axe na seção com convites, com erro de campo e com erro do formulário.
2. `list-invitations.api.spec.ts` e `invite.api.spec.ts`: sucesso, 409, 503, 403 `forbidden` (admin convidando como admin), 401, sem resposta; a lista com cursor.
3. `organization-invitations-view.spec.tsx` e um teste da ação pura de montagem do estado, se a ação tiver lógica além da chamada (extraia para uma função testável).
4. A API falsa e o `support.ts`, até 2 passar, sem quebrar os e2e de convite que existem (`invitations`, `sign-up-from-invitation`).
5. O resto do desenho, até 1 passar.

## Convenções

- A API só se chama do servidor, por um `*.api.ts` da feature que recebe o cliente e devolve `ApiAnswer`; quem cria o cliente é a Server Action (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/arquitetura.md`, A divisão dentro de uma feature).
- Server Action fechada: `getAuthenticatedApi()` e, no 401, `endRefusedSession(<caminho da página>)` (`apps/web/AGENTS.md`; `docs/web/how-to/proteger-uma-pagina.md`, passo 3; `apps/web/src/features/auth/email-verification/actions.ts`).
- Feature com fluxos em subpastas, cada um com o seu `actions.ts`; um fluxo não importa outro; o que dois dividem fica na raiz da feature; uma feature não importa outra; sem barril (`docs/web/reference/arquitetura.md`, Fluxos de uma feature; ADR 0022). A página compõe os fluxos (Q-02-001).
- Erros de formulário: `useFieldChecks`, `FormField`, `FormAlert`, estado em `*-form-state.ts`, `noValidate`, foco no alerta; o `detail` da API nunca vai para a tela; mensagens por `problemMessage`/`problemFieldErrors` (`docs/web/reference/componentes.md`, Erros de formulário; `apps/web/src/lib/api/problems.ts`).
- Ação que fica na página chama `refresh()` de `next/cache` depois do sucesso (`node_modules/next/dist/docs/app/api-reference/functions/refresh.md`).
- Arquivos de dados testados no Vitest contra a API falsa, em cada resposta que quem usa distingue; views síncronas com o Testing Library (`docs/web/reference/testes.md`, Unidade).
- e2e em série, seletores visíveis, `test.describe.configure({ mode: "serial" })`, axe na página com e sem erro (`docs/web/reference/testes.md`, e2e e Acessibilidade). A API falsa só importa tipos do schema e responde com eles (`docs/web/reference/testes.md`, API falsa).
- Interface em pt-BR, código em inglês (`apps/web/AGENTS.md`).
- Decisões transversais do `breakdown.md` e os contratos citados.
- Um email é guardado em minúsculas pela API; o web não normaliza (`docs/api/reference/organizacoes.md`, Campos).
- Timeout maior para a chamada que envia email (`docs/web/reference/paginas-de-conta.md`, Cadastro).

## Ações ⚠️ previstas

Nenhuma.


## Limites

- ✅ Sempre: cada página nova chama `getCurrentUser()` ou usa `getAuthenticatedApi()` com o tratamento do 401 ([Sessão](../../docs/web/reference/sessao.md)); o e2e roda o axe em cada página nova, com e sem erro, sem violação; `pnpm generate` não muda nada (a API não muda).
- ⚠️ Pergunte antes: mudar uma rota, um schema ou uma resposta da API; mudar uma página ou um fluxo que já existe no web (cadastro, aceite de convite, `/account`), além de acrescentar o link no cabeçalho; adicionar uma dependência ou um componente shadcn novo.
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
- Q-015 (decisao): Com Q-014, CA-30 deixa de ser de 04-remover (remover sem JavaScript) e passa a 09-acoes-por-papel (o aviso de JavaScript em /organizations e /organizations/<id>), que fecha as páginas; 04-remover fica com CA-16 a CA-18 e 09 com 5 cenários, no teto.
- Q-017 (instrucao): O usuário aprovou a onda 2 e pediu para não implementar ainda: não criar worktree, não disparar implementador nem fazer transition --to implement até ele pedir.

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
