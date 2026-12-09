# Briefing: implementar `04-remover`, rodada 01

Você é o implementador desta task da spec `001-organizations-web`. Este arquivo é tudo o que você recebe. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/04-remover`.

## Quando a rodada está pronta

- Cada cenário (CA-16, CA-17, CA-18) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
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
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 04-remover --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem e os desvios do plano ou do contrato. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Primeira rodada: não há achados.

## Task

# 04-remover: Remover um membro, com confirmação

## Entrega

`owner` e `admin` removem um membro, depois de confirmar num passo da página. O passo de confirmação é desta task e as outras ações destrutivas o reusam.

## Cenários

### CA-16: Remover pede confirmação

```gherkin
Dado que ana@example.com é proprietária da Acme e bia@example.com é membro
Quando ana clica em "Remover" na linha de bia@example.com
Então a página mostra "Remover bia@example.com da Acme?" com os botões "Remover" e "Voltar"
E bia@example.com continua na lista de membros
```

### CA-17: Remover um membro

```gherkin
Dado que ana@example.com está na confirmação "Remover bia@example.com da Acme?"
Quando ela clica em "Remover"
Então bia@example.com não está mais na lista de membros
E a página mostra o alerta "bia@example.com foi removido da organização"
```

### CA-18: Voltar da confirmação não muda nada

```gherkin
Dado que ana@example.com está na confirmação "Remover bia@example.com da Acme?"
Quando ela clica em "Voltar"
Então a página volta a /organizations/<id da Acme> sem alerta
E bia@example.com continua na lista de membros
```

## Dependências

- `02-detalhe`, por `merge`: a ação entra nas linhas da lista de membros.
- `03-renomear`, por `contract`: usa o formato do estado da ação e o mapa de problemas do contrato dela.

## Limites da task

- O componente de confirmação não conhece o domínio e fica em `src/components/confirm/`.
- O botão aparece só para quem a `OrganizationsPolicy` deixa remover aquele membro (owner: qualquer outro; admin: só `member`), e nunca na linha de quem vê.


## Contrato

# Contrato de 04-remover

## Expõe

### Ações por membro: `memberActions`

`OrganizationMembers` e `OrganizationMembersView` (de `02-detalhe`) ganham a prop opcional `memberActions?: (member: Member) => React.ReactNode`, que vira o `children` de cada `MemberRow`. A página a monta, porque um fluxo não importa outro (Q-02-001):

```tsx
<OrganizationMembers
  organization={organization}
  searchParams={searchParams}
  memberActions={(member) => (
    <RemoveMemberAction organization={organization} member={member} searchParams={searchParams} />
    /* 06-papeis acrescenta aqui: <ChangeRoleAction ... /> */
  )}
/>
```

### Passo de confirmação: `ConfirmCard`

Em `apps/web/src/components/confirm/confirm-card.tsx`, sem domínio. A confirmação é um estado da URL: o botão que a abre é um link (GET) que acrescenta um parâmetro, mantendo os cursores da página; quem vê o parâmetro mostra o `ConfirmCard` **no lugar do item**, com o texto montado dos dados que a API devolveu, nunca da query (um link forjado não mostra um membro e remove outro).

```tsx
<ConfirmCard
  question="Remover bia@example.com da Acme?"
  action={removeMember}                         // Server Action do formulário
  hidden={{ organizationId, userId, email }}    // <input type="hidden">
  confirmLabel="Remover"
  backHref={organizationPath(organizationId, { membersCursor })} // "Voltar": link, não muda nada
/>
```

Parâmetros de confirmação da página de detalhe, um por ação:

```
?remove=<userId>                    04-remover, na linha do membro
?changeRole=<userId>&role=<role>    06-papeis, na linha de quem vê
?leave=1                            07-sair, na seção de saída
?cancelInvitation=<invitationId>    08-cancelar-convite, na linha do convite
```

### Aviso de sucesso depois de uma confirmação

A ação confirmada redireciona para a página de detalhe com o aviso, pelos caminhos de `src/lib/navigation.ts`, num grupo novo `/organizations/[organizationId]`:

```ts
memberRemovedPath(organizationId, 'bia@example.com')
// '/organizations/<id>?notice=member-removed&email=bia%40example.com'
// a página mostra: "bia@example.com foi removido da organização"
```

O email vem da query e é mostrado só como texto.

### API falsa

```http
DELETE /api/v1/organizations/:organizationId/members/:userId
204
403 forbidden          admin removendo admin/owner, ou member
403 email_unverified
404 organization_not_found | member_not_found
409 last_owner
```

## Consome

- `02-detalhe`: `MemberRow`, a coluna de ações e `canRemove`.
- `03-renomear`: o estado da ação e `ORGANIZATION_PROBLEMS`.


## Plano

# Plano de 04-remover

## Desenho

- `apps/web/src/components/confirm/confirm-card.tsx` (novo, sem domínio, Server Component): o `Card` com a pergunta, um `<form action={action}>` com os `hidden` em `<input type="hidden">` e o botão `confirmLabel` (`variant="destructive"`), e o link "Voltar" para `backHref`. Props do contrato desta task. O `action` recebe só o `FormData` (sem `useActionState`): a ação confirmada redireciona.
- `apps/web/src/features/organizations/detail/organization-members.tsx` e `organization-members-view.tsx`: a prop opcional `memberActions` do contrato, passada a cada `MemberRow` como `children`. Teste da view com e sem a prop.
- `apps/web/src/features/organizations/remove-member/remove-member.api.ts` (novo): `removeMember(api, organizationId, userId)`, `DELETE /api/v1/organizations/{organizationId}/members/{userId}`, 5 s, `ApiAnswer`.
- `apps/web/src/features/organizations/remove-member/remove-member-action.tsx` (novo, Server Component assíncrono): recebe `organization`, `member`, `searchParams`. Mostra nada sem `canRemove(organization.role, member.role)` e na linha de quem vê, reconhecida pelo `id` da conta da sessão, de `fetchUser` (`src/lib/session/current-user.ts`, com `cache`: uma chamada por requisição); quem vê sai pela ação de `07-sair`. Com `?remove=<userId deste membro>`, o `ConfirmCard` "Remover <email> da <organização>?" com o botão "Remover" e "Voltar" para a página com o `membersCursor` atual; senão, o link "Remover" para `organizationPath(id, { remove: userId, membersCursor? })`.
- `apps/web/src/features/organizations/remove-member/actions.ts` (novo): `removeMemberAction(formData)`: lê `organizationId`, `userId`, `email` (escondidos); `getAuthenticatedApi()`; 401 → `endRefusedSession`; 204 → `redirect(memberRemovedPath(organizationId, email))`; recusa → `redirect` para a página com `?notice=action-refused&problem=<código>&email=<email>` (veja abaixo).
- `apps/web/src/lib/navigation.ts`: grupo `/organizations/[organizationId]` com `MEMBER_REMOVED_NOTICE`, `memberRemovedPath(organizationId, email)` e `actionRefusedPath(organizationId, problemCode, email?)`.
- `apps/web/src/features/organizations/detail/organization-notice.tsx` (novo, no fluxo `detail/`, para todas as ações confirmadas): lê `?notice=`; `member-removed` → `Alert role="status"` "<email> foi removido da organização"; `action-refused` → `Alert variant="destructive"` com `problemMessage` do código por `ORGANIZATION_PROBLEMS` (o texto de `member_not_found` usa o email: "<email> não está mais na organização."), e o link "Ir para a conta" com `email_unverified`. Só textos do mapa: um código desconhecido mostra o genérico. A página o põe logo depois do `OrganizationHeader`.
- `apps/web/src/features/organizations/organization-problems.ts` (de `03-renomear`, por contrato): acrescente `member_not_found` no fim do objeto. Até o merge de `03-renomear`, crie o arquivo com o formato exato do contrato dela (as quatro chaves comuns mais a sua); no merge, fica o de `03-renomear` com a sua chave.
- `apps/web/src/app/organizations/[organizationId]/page.tsx`: `memberActions` com `RemoveMemberAction` e o `OrganizationNotice`.
- `apps/web/test/fake-api.ts`: `DELETE /api/v1/organizations/:organizationId/members/:userId` (contrato desta task): 401; 400 de ids; 404 `organization_not_found`; 404 `member_not_found`; 403 `forbidden` pela regra de `canRemove`; 403 `email_unverified`; 409 `last_owner` ao remover o único `owner`; 204. Bloco `// 04-remover`.

## Passos

1. `apps/web/test/e2e/organization-members.e2e-spec.ts` (novo), em série, com bia como membro da Acme. A Acme já existe, então acrescente o controle `POST /__organizations/:id/members { email, role }` na API falsa, no bloco `// 04-remover`, e o helper `addMember(organizationId, email, role)` em `support.ts`; `05-convidar` usa o mesmo:
   - `CA-16: asks before removing`: ana clica em "Remover" na linha de bia; aparece "Remover bia@example.com da Acme?" com "Remover" e "Voltar"; bia continua em `membersOf`. Falha: o botão não existe.
   - `CA-17: removes a member`: na confirmação, ana clica em "Remover"; bia sai da lista e aparece "bia@example.com foi removido da organização".
   - `CA-18: going back changes nothing`: na confirmação, ana clica em "Voltar"; a URL é `/organizations/<id>` sem `?`, sem alerta, e bia continua na lista.
   - O axe com a confirmação aberta e com o alerta de sucesso.
2. `remove-member.api.spec.ts`: 204, 404 `member_not_found`, 403 `forbidden` (admin removendo admin), 409 `last_owner`, 401, sem resposta.
3. `confirm-card.spec.tsx` (jsdom): a pergunta, os escondidos, o botão e o `href` de "Voltar". `organization-notice` tem a lógica num helper puro (`noticeOf(searchParams)`) testado no Vitest: cada aviso e o código desconhecido.
4. A rota e o controle na API falsa, até 2 passar.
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
- O componente sem domínio vai para `src/components/` desde o primeiro uso (`docs/web/reference/arquitetura.md`, Pastas).
- Caminho com aviso fica em `src/lib/navigation.ts`, no grupo da página de destino (`docs/web/reference/arquitetura.md`, Caminhos com aviso ou com token).
- O texto da confirmação vem dos dados da API, nunca da query (contrato desta task).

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
