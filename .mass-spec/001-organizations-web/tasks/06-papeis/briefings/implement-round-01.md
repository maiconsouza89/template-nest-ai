# Briefing: implementar `06-papeis`, rodada 01

Você é o implementador desta task da spec `001-organizations-web`. Este arquivo é tudo o que você recebe. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/06-papeis`.

## Quando a rodada está pronta

- Cada cenário (CA-13, CA-14, CA-15) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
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
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 06-papeis --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem e os desvios do plano ou do contrato. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Primeira rodada: não há achados.

## Task

# 06-papeis: Mudar o papel de um membro

## Entrega

O `owner` muda o papel de qualquer membro, inclusive o próprio, com confirmação quando deixa de ser proprietário; o último proprietário não consegue se rebaixar.

## Cenários

### CA-13: Mudar o papel de um membro

```gherkin
Dado que ana@example.com é proprietária da Acme e bia@example.com é membro
Quando ana escolhe "administrador" na linha de bia@example.com e clica em "Mudar papel"
Então a linha de bia@example.com mostra "administrador"
E a página mostra o alerta "Papel de bia@example.com alterado"
```

### CA-14: Deixar de ser proprietário com confirmação

```gherkin
Dado que a Acme tem ana@example.com e caio@example.com como proprietários
Quando ana escolhe "membro" na própria linha, clica em "Mudar papel" e confirma em "Deixar de ser proprietário da Acme?"
Então a linha de ana@example.com mostra "membro"
E a página não mostra mais a mudança de papel nem o formulário de convite
```

### CA-15: Recusar o rebaixamento do último proprietário

```gherkin
Dado que ana@example.com é a única proprietária da Acme
Quando ela escolhe "administrador" na própria linha, clica em "Mudar papel" e confirma
Então a página mostra o alerta "A organização precisa de outro proprietário. Promova outro membro antes."
E a linha de ana@example.com continua "proprietário"
```

## Dependências

- `04-remover`, por `merge`: o passo de confirmação.
- `03-renomear`, por `merge`: estado da ação e mapa de problemas.

## Limites da task

- A mudança de papel aparece só para o `owner`.


## Contrato

Sem contrato: nenhuma task depende do que esta expõe; `09-acoes-por-papel` só roda os cenários sobre a página integrada.


## Plano

# Plano de 06-papeis

## Desenho

A mudança de papel fica na linha de cada membro, só para o `owner`. Na linha de outro membro, o formulário envia a Server Action direto. Na linha de quem vê, o formulário é um GET que abre a confirmação `?changeRole=<userId>&role=<papel>` (contrato de `04-remover`), e é o `ConfirmCard` que envia a ação. Depois da ação, a página recarrega por um redirecionamento com aviso, como a remoção: assim a lista mostra o estado de agora, também depois de uma recusa.

- `apps/web/src/features/organizations/change-role/change-role.api.ts` (novo): `changeRole(api, organizationId, userId, role)`, `PATCH /api/v1/organizations/{organizationId}/members/{userId}` com `{ role }`, 5 s, `ApiAnswer<Member>`. O modelo é `remove-member/remove-member.api.ts`.
- `apps/web/src/features/organizations/change-role/change-role-action.tsx` (novo, Server Component assíncrono): recebe `organization`, `member`, `searchParams`. Mostra nada sem `canChangeRoles(organization.role)`. Reconhece a linha de quem vê como `RemoveMemberAction` faz (`getSessionToken` e `fetchUser`, que tem `cache`; com `/users/me` fora do ar, mostra nada).
  - Linha de outro membro: `<form action={changeRoleAction}>` com os escondidos `organizationId`, `userId`, `email`, um `<select name="role">` nativo com os três papéis (`roleLabel`), o papel atual selecionado, e o botão "Mudar papel". O `select` tem nome acessível próprio da linha (`aria-label` "Papel de <email>"), com as classes do `select` de `invite/invite-form.tsx`.
  - Linha de quem vê, sem confirmação aberta: o mesmo `select` e o mesmo botão num formulário GET para a própria página, com `Form` de `next/form` (`node_modules/next/dist/docs/app/api-reference/components/form.md`), o escondido `changeRole=<userId>` e os cursores `membersCursor` e `invitationsCursor` da URL, quando houver, também escondidos.
  - Linha de quem vê, com `?changeRole=<o próprio userId>&role=<admin|member>`: o `ConfirmCard` "Deixar de ser proprietário da <organização>?", botão "Deixar de ser proprietário", com os escondidos `organizationId`, `userId`, `email`, `role`, e "Voltar" para a página com os dois cursores. O `role` da query só vale se for `admin` ou `member`; qualquer outro valor (inclusive `owner`, que não muda nada) mostra o formulário de novo.
- `apps/web/src/features/organizations/change-role/actions.ts` (novo): `changeRoleAction(formData)`: lê `organizationId`, `userId`, `email`, `role`; `getAuthenticatedApi()`; 401 → `endRefusedSession`; 200 → `redirect(roleChangedPath(organizationId, email))`; recusa → `redirect(actionRefusedPath(organizationId, problemCode(answer.problem), email))`. A ação não confere se a confirmação aconteceu: quem decide é a API.
- `apps/web/src/lib/navigation.ts`, grupo `/organizations/[organizationId]`: `ROLE_CHANGED_NOTICE = 'role-changed'` e `roleChangedPath(organizationId, email)`.
- `apps/web/src/features/organizations/detail/organization-notice.tsx`: em `noticeOf`, `role-changed` → sucesso "Papel de <email> alterado" (sem email, nenhum aviso). As recusas já saem: `last_owner`, `forbidden`, `member_not_found` e `email_unverified` estão em `ORGANIZATION_PROBLEMS`; esta task não acrescenta chave.
- `apps/web/src/app/organizations/[organizationId]/page.tsx`: `<ChangeRoleAction organization member searchParams />` em `memberActions`, no lugar do comentário `06-papeis`, depois do `RemoveMemberAction`.
- `apps/web/test/fake-api.ts`, bloco `// 06-papeis`: `PATCH /api/v1/organizations/:organizationId/members/:userId` com `{ role }`, na ordem da API (`docs/api/reference/organizacoes.md`): 401; 403 `email_unverified`; 400 de `userId` ou de `role` fora de `owner|admin|member`; 404 `organization_not_found`; 403 `forbidden` para quem não é `owner`; 404 `member_not_found`; 409 `last_owner` ao tirar o papel do único `owner`; 200 com o membro.

Arquivos que as outras tasks da onda também mudam (`06-papeis`, `07-sair` e `08-cancelar-convite` rodam em paralelo): acrescente só as suas linhas, no fim do bloco ou do objeto, sem reordenar nem reformatar o que já existe. No merge ficam as linhas de todas. São eles: `navigation.ts` e `organization-notice.tsx` (com `08-cancelar-convite`), `page.tsx` (com `07-sair` e `08-cancelar-convite`) e `fake-api.ts` (com as duas).

## Passos

1. `apps/web/test/e2e/organization-members.e2e-spec.ts` (já existe, de `04-remover`): acrescente, sem mudar os testes que estão lá:
   - `CA-13: changes the role of a member`: ana escolhe "administrador" na linha de bia e clica em "Mudar papel"; a linha de bia mostra "administrador" e aparece "Papel de bia@example.com alterado"; `membersOf` confirma. Falha: o botão não existe.
   - `CA-14: stops being an owner after confirming`: com caio como segundo proprietário (`addMember(ACME, 'caio@example.com', 'owner')`), ana escolhe "membro" na própria linha, clica em "Mudar papel", vê "Deixar de ser proprietário da Acme?" e confirma; a linha de ana mostra "membro", e a página não tem mais "Mudar papel" nem o botão "Convidar".
   - `CA-15: the last owner cannot step down`: só ana proprietária; escolhe "administrador" na própria linha, clica e confirma; aparece "A organização precisa de outro proprietário. Promova outro membro antes." e a linha de ana continua "proprietário".
   - "Voltar" na confirmação não muda o papel; o axe com a confirmação aberta, com o alerta de sucesso e com o de recusa.
2. `change-role.api.spec.ts`: 200, 403 `forbidden`, 403 `email_unverified`, 404 `member_not_found`, 409 `last_owner`, 401, sem resposta.
3. `organization-notice.spec.tsx`: `noticeOf` com `role-changed`, com e sem email.
4. A rota na API falsa, até 2 passar.
5. O resto do desenho, até 1 passar.

## Convenções

- A API só se chama do servidor, por um `*.api.ts` da feature que recebe o cliente e devolve `ApiAnswer`; quem cria o cliente é a Server Action (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/arquitetura.md`, A divisão dentro de uma feature).
- Server Action fechada: `getAuthenticatedApi()` e, no 401, `endRefusedSession(<caminho da página>)` (`apps/web/AGENTS.md`, Regras do app; `docs/web/how-to/proteger-uma-pagina.md`, passo 3). O modelo é `apps/web/src/features/organizations/remove-member/actions.ts`.
- Feature com fluxos em subpastas, cada um com o seu `actions.ts`; um fluxo não importa outro; o que dois dividem fica na raiz da feature; uma feature não importa outra; sem barril (`docs/web/reference/arquitetura.md`, Fluxos de uma feature; ADR 0022). A página compõe os fluxos (Q-02-001).
- Visibilidade por papel só por `organization-abilities.ts`; o `detail` da API nunca vai para a tela; mensagens por `problemMessage` com `ORGANIZATION_PROBLEMS` (`breakdown.md`, Decisões transversais; `apps/web/src/lib/api/problems.ts`).
- Confirmação: `ConfirmCard` com o texto montado dos dados da API, nunca da query, e "Voltar" como link (contrato de `04-remover`).
- Caminho com aviso fica em `src/lib/navigation.ts`, no grupo da página de destino (`docs/web/reference/arquitetura.md`, Caminhos com aviso ou com token).
- Um componente que lê a API chama `await connection()` antes e fica dentro de `<Suspense>` (`apps/web/AGENTS.md`, Regras do app).
- Arquivos de dados testados no Vitest contra a API falsa, em cada resposta que quem usa distingue; views e helpers síncronos com o Testing Library ou em teste puro (`docs/web/reference/testes.md`, Unidade).
- e2e em série (`test.describe.configure({ mode: 'serial' })`), seletores visíveis, axe na página com e sem erro (`docs/web/reference/testes.md`, e2e e Acessibilidade). A API falsa só importa tipos do schema e responde com eles; cada task acrescenta as rotas num bloco `// <task>` no fim do handler e no cabeçalho de comentários (`docs/web/reference/testes.md`, API falsa; `breakdown.md`, Pontos de conflito).
- O e2e roda sob o lock, com as portas 3901 e 4901 livres: `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e` (`breakdown.md`, Recursos isolados).
- Interface em pt-BR, código e comentários em inglês (`apps/web/AGENTS.md`).
- Antes de escrever código Next, a documentação empacotada em `apps/web/node_modules/next/dist/docs/` (`apps/web/AGENTS.md`, Fontes de consulta).
- O `select` é nativo, como o de `invite/invite-form.tsx`: funciona sem estado no cliente e não pede componente shadcn novo.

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
- Q-018 (decisao): Regressão do merge da 03-renomear: o e2e do web falhou duas vezes com 'Failed to find Server Action' porque o build do web veio do cache do Turborepo (cache hit de um .next/ gerado na worktree da task, com o mesmo hash). Com 'pnpm turbo run build --filter web --force' antes do e2e, os 135 testes do web e os 164 da API passam. Nas regressões desta spec o build do web roda com --force. O defeito é do cache compartilhado entre worktrees, não do código da task; fica para o usuário decidir a correção no repositório.
- Q-019 (decisao): Pendências das verificações da onda 2 que vão para o plano de 09-acoes-por-papel (onda 4), a única task com a feature inteira nas áreas: (1) remove-member/remove-member-action.tsx mantém só membersCursor nos links 'Remover' e 'Voltar' e perde invitationsCursor, contra o contrato da 04 ('mantendo os cursores da página'); (2) rename/actions.ts não chama refresh() no 403 forbidden, contra a decisão transversal 'Depois de um erro de estado', e CA-28 precisa cobrir a renomeação; (3) as tasks da onda 3 leem os dois cursores cada uma no seu arquivo, e a 09 extrai um helper único na raiz da feature. Nos planos da onda 3, 06 e 08 mudam navigation.ts, detail/organization-notice.tsx e page.tsx, e a 08 muda organization-problems.ts, além das áreas do breakdown.json: é o que o contrato da 04 previa ('OrganizationNotice para todas as ações confirmadas'); no merge ficam as linhas de todas.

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
