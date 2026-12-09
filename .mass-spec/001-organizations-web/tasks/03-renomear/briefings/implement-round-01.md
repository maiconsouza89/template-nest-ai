# Briefing: implementar `03-renomear`, rodada 01

Você é o implementador desta task da spec `001-organizations-web`. Este arquivo é tudo o que você recebe. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/03-renomear`.

## Quando a rodada está pronta

- Cada cenário (CA-09, CA-10, CA-27) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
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
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 03-renomear --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem e os desvios do plano ou do contrato. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Primeira rodada: não há achados.

## Task

# 03-renomear: Renomear a organização

## Entrega

`owner` e `admin` renomeiam a organização. É também a task que estabelece como uma ação da página mostra o sucesso e os erros da API, inclusive o email não verificado, que as outras ações repetem.

## Cenários

### CA-09: Renomear a organização

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela troca o nome para "Acme Brasil" e clica em "Salvar nome"
Então a página mostra o título "Acme Brasil" e o alerta "Nome da organização alterado"
```

### CA-10: Recusar nome vazio

```gherkin
Dado que ana@example.com é proprietária da Acme
Quando ela apaga o nome e clica em "Salvar nome"
Então o campo Nome mostra "Informe o nome da organização"
E a organização continua "Acme"
```

### CA-27: Exigir email verificado

```gherkin
Dado que ana@example.com é proprietária da Acme e o email dela não está verificado
Quando ela troca o nome e clica em "Salvar nome"
Então a página mostra o alerta "Confirme seu email para mudar a organização.", com o link "Ir para a conta" para /account
E a organização continua "Acme"
```

## Dependências

- `02-detalhe`, por `merge`: o formulário entra na página de detalhe.

## Limites da task

- O mapa de mensagens dos problemas (`organization-problems.ts`) e o alerta do email não verificado são desta task; as outras da onda 2 trabalham contra o contrato e acrescentam os códigos delas.


## Contrato

# Contrato de 03-renomear

## Expõe

### Estado de uma ação da página de detalhe

Toda Server Action de `organizations` devolve o `FormState` de `src/lib/form/form-state.ts`, acrescido de `success`, o texto do alerta de sucesso. Quem fica na página mostra o sucesso num `Alert` de `role="status"` e o erro no `FormAlert`; quem sai da página (confirmação, saída) redireciona com `?notice=`.

```ts
type OrganizationActionState<Field extends string, Values> =
  FormState<Field, Values> & { success?: string; unverified?: boolean };

// renomear com sucesso:
{ values: { name: 'Acme Brasil' }, success: 'Nome da organização alterado' }
// email não verificado:
{ values: { name: 'Acme Brasil' }, formError: 'Confirme seu email para mudar a organização.', unverified: true }
```

`unverified: true` faz o `FormAlert` mostrar também o link "Ir para a conta", para `/account`.

Uma ação que fica na página chama `refresh()`, de `next/cache`, depois do sucesso, para a página mostrar o estado novo; a que sai dela redireciona. O formulário é um componente do navegador com `useActionState` e `useFieldChecks`, como `register-form.tsx`.

### Seção `RenameOrganization`

```tsx
// no children de <OrganizationDetail>, logo depois de <OrganizationHeader>
{canRename(organization.role) && <RenameOrganization organization={organization} />}
```

### Mapa de problemas: `organization-problems.ts`

Em `apps/web/src/features/organizations/organization-problems.ts`, para `problemMessage()` de `src/lib/api/problems.ts`. Cada task acrescenta os códigos dela; os comuns são desta.

```ts
export const ORGANIZATION_PROBLEMS = {
  email_unverified: 'Confirme seu email para mudar a organização.',
  forbidden: 'Você não tem mais permissão para isso.',
  organization_not_found: 'Organização não encontrada',
  last_owner: 'A organização precisa de outro proprietário. Promova outro membro antes.',
};
// 05-convidar acrescenta: already_member, email_delivery_failed
// 04-remover acrescenta: member_not_found (o texto leva o email do alvo, montado na ação)
// 08-cancelar-convite acrescenta: invitation_not_found
```

### API falsa

```http
PATCH /api/v1/organizations/:organizationId   { "name": "Acme Brasil" }
200 a organização renomeada
400 validation_error   name vazio depois do trim ou com mais de 100 caracteres
403 forbidden          papel member
403 email_unverified   conta não verificada (o `POST /__auth/unverify` que já existe)
404 organization_not_found
```

## Consome

- `02-detalhe`: a página de detalhe, o lugar da seção e `canRename`.


## Plano

# Plano de 03-renomear

## Desenho

- `apps/web/src/features/organizations/organization-problems.ts` (novo, raiz da feature): `ORGANIZATION_PROBLEMS` com as chaves do contrato desta task (`email_unverified`, `forbidden`, `organization_not_found`, `last_owner`), e `organizationActionState`: o tipo `OrganizationActionState<Field, Values>` do contrato e `refusedState(problem, values, fieldMessages, fields)`, que devolve o estado de uma recusa: `fieldErrors` de um `validation_error`, senão `formError` por `problemMessage(problem, ORGANIZATION_PROBLEMS)` e `unverified: true` quando o código é `email_unverified`. As tasks 04 e 05 usam este helper.
- `apps/web/src/features/organizations/rename/rename-organization.api.ts` (novo): `renameOrganization(api, organizationId, name)`, `PATCH /api/v1/organizations/{organizationId}`, 5 s, `ApiAnswer`.
- `apps/web/src/features/organizations/rename/rename-form-state.ts` (novo): campo `name`, rótulo "Nome", limite `maxLength: 100`, mensagens `missing: "Informe o nome da organização"`, `invalid: "Use um nome de 1 a 100 caracteres"` (as do cadastro, repetidas: um fluxo de outra feature não se importa), estado inicial.
- `apps/web/src/features/organizations/rename/actions.ts` (novo): `renameOrganizationAction(previous, formData)`: lê `organizationId` (escondido) e `name`; nome vazio depois do trim → erro do campo, sem chamar a API; `getAuthenticatedApi()`; 401 → `endRefusedSession(organizationPath(id))`; 200 → `refresh()` e `{ values: { name }, success: "Nome da organização alterado" }`; recusa → `refusedState`.
- `apps/web/src/features/organizations/rename/rename-organization-form.tsx` (novo, `'use client'`): `useActionState` + `useFieldChecks`, `FormField` "Nome" com o nome atual, botão "Salvar nome", `Alert role="status"` com o `success`, `FormAlert` com o `formError` e, com `unverified`, o link "Ir para a conta" para `/account`.
- `apps/web/src/features/organizations/rename/rename-organization.tsx` (novo): seção com `<h2>Nome</h2>` (ou rótulo acessível equivalente) que entrega o formulário; só renderiza com `canRename(organization.role)`.
- `apps/web/src/app/organizations/[organizationId]/page.tsx`: a linha de `03-renomear` no lugar marcado.
- `apps/web/test/fake-api.ts`: `PATCH /api/v1/organizations/:organizationId` (contrato desta task), com 401, 400 de id e de nome (trim, 1 a 100), 404 por `readOrganization`, 403 `email_unverified` para conta não verificada, 403 `forbidden` para `member`; 200 com a organização renomeada e `updatedAt` novo. Bloco com o comentário `// 03-renomear` e linha no cabeçalho de comentários.

## Passos

1. `apps/web/test/e2e/organization-rename.e2e-spec.ts` (novo), em série:
   - `CA-09: renames the organization`: ana troca o nome para "Acme Brasil" e clica em "Salvar nome"; o `h1` é "Acme Brasil" e aparece "Nome da organização alterado". Falha: o formulário não existe.
   - `CA-10: refuses an empty name`: ana apaga o nome e envia; o campo Nome mostra "Informe o nome da organização" (`fieldError`); ao recarregar, o `h1` continua "Acme".
   - `CA-27: asks for a verified email`: `unverifyEmail(ANA)`; ana troca o nome e envia; o alerta mostra "Confirme seu email para mudar a organização." com o link "Ir para a conta" para `/account`; ao recarregar, o `h1` continua "Acme".
   - O axe na página com o formulário, com erro de campo e com o erro do formulário.
2. `rename-organization.api.spec.ts` (novo), com `useFakeApi()`: 200, 400 de nome, 403 `email_unverified`, 403 `forbidden` (bia como `member` de uma organização criada), 404, 401, sem resposta.
3. `organization-problems.spec.ts` (novo): `refusedState` para `validation_error`, `email_unverified` (com `unverified`), `last_owner`, código sem texto (genérico) e sem problema.
4. A rota na API falsa, até 2 passar.
5. `organization-problems.ts`, o arquivo de dados, o estado, a ação, o formulário, a seção e a linha na página, até 1 passar.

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
- O web confere só a forma (o nome vazio); as regras do nome são da API, cujo 400 vira o erro do campo (`docs/web/reference/componentes.md`, De onde vêm as regras).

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
