# Briefing: implementar `09-acoes-por-papel`, rodada 01

Você é o implementador desta task da spec `001-organizations-web`. Este arquivo é tudo o que você recebe. Trabalhe só em `/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/09-acoes-por-papel`.

## Quando a rodada está pronta

- Cada cenário (CA-11, CA-12, CA-28, CA-29, CA-30) tem um teste que exercita o Dado / Quando / Então dele, com o ID do cenário no nome do teste.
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
  python3 /home/ubuntu/projects/pessoal/template-nest-ai/.claude/skills/mass-spec-ai/scripts/mass_spec.py question add --task 09-acoes-por-papel --blocking --text "<a dúvida, o que você já tentou e as opções que vê>"
  ```

  A resposta chega em **Decisões e respostas** quando você for disparado de novo; o trabalho já feito na pasta continua lá.

## Retorno

Até dez linhas: o commit, o que foi feito, o resultado de cada item da autochecagem e os desvios do plano ou do contrato. Ou: "travado", com o ID da pergunta.

## Achados a corrigir

Primeira rodada: não há achados.

## Task

# 09-acoes-por-papel: Cada papel vê só o que pode, e a tela acompanha o estado de agora

## Entrega

Fecha a página: os cenários que provam a combinação de todas as ações por papel, e o que a tela faz quando o estado mudou entre abrir a página e enviar a ação.

## Cenários

### CA-11: O membro só vê e sai

```gherkin
Dado que bia@example.com é membro da Acme
Quando ela abre /organizations/<id da Acme>
Então a página mostra o nome, os membros e o botão "Sair da organização"
E não mostra o formulário de nome, o de convite, a seção "Convites pendentes", a mudança de papel nem o botão "Remover"
```

### CA-12: O admin gere só os membros

```gherkin
Dado que a Acme tem ana@example.com como proprietária, bia@example.com como administradora e caio@example.com como membro
Quando bia@example.com abre /organizations/<id da Acme>
Então o botão "Remover" aparece só na linha de caio@example.com
E nenhuma linha tem a mudança de papel
E o convite oferece só o papel "membro"
```

### CA-28: Ação negada por papel que mudou

```gherkin
Dado que bia@example.com abriu a Acme como administradora e depois foi rebaixada a membro
Quando ela clica em "Remover" na linha de caio@example.com e confirma
Então a página mostra o alerta "Você não tem mais permissão para isso."
E a página mostra a Acme como membro, sem o botão "Remover"
```

### CA-29: Alvo que não existe mais

```gherkin
Dado que ana@example.com está na confirmação "Remover bia@example.com da Acme?" e bia@example.com já saiu da Acme
Quando ana clica em "Remover"
Então a página mostra o alerta "bia@example.com não está mais na organização."
E a lista de membros não tem bia@example.com
```

### CA-30: Pedir JavaScript

```gherkin
Dado que o navegador está com o JavaScript desligado
E ana@example.com é proprietária da Acme
Quando ela abre /organizations e depois /organizations/<id da Acme>
Então cada página mostra "Para ver e gerir as organizações, ligue o JavaScript do navegador."
```

## Dependências

- `03-renomear`, `05-convidar`, `06-papeis`, `07-sair` e `08-cancelar-convite`, por `merge`: os cenários atravessam todas as ações.

## Limites da task

- Corrige o que as tasks anteriores deixaram fora da regra de visibilidade; não cria ação nova.


## Contrato

Sem contrato: é a última task; acrescenta à API falsa só os controles dos testes dela (mudar o papel e remover um membro por fora, para simular a mudança entre abrir a página e enviar a ação).


## Plano

# Plano de 09-acoes-por-papel

## Desenho

A task fecha as duas páginas de organizações. Não cria ação nova: escreve os cenários que atravessam todas as ações, corrige o que as verificações das ondas 2 e 3 deixaram registrado (Q-019 e a decisão seguinte em `questions.md`) e põe o aviso de JavaScript.

Arquivos novos:

- `apps/web/test/e2e/organization-roles.e2e-spec.ts`: CA-11, CA-12, CA-28, CA-29 e CA-30.
- `apps/web/src/features/organizations/organization-cursors.ts`: `cursorsOf(searchParams)`, que devolve `{ membersCursor?, invitationsCursor? }` só com os cursores presentes na URL, ou `undefined` sem nenhum. É o único lugar que lê os dois nomes. Teste em `organization-cursors.spec.ts`.
- `apps/web/src/features/organizations/organization-viewer.ts`: `viewerIdOf()`, que chama `await connection()`, lê `getSessionToken()` e `fetchUser(token)` (já em `cache`, em `src/lib/session/current-user.ts`) e devolve o id de quem vê, ou `null` sem sessão ou com `/users/me` fora do ar. Teste em `organization-viewer.spec.ts`.

Arquivos mudados:

- `remove-member/remove-member-action.tsx`: usa `cursorsOf` no link "Remover" e no "Voltar" (hoje só leva `membersCursor`) e `viewerIdOf`.
- `change-role/change-role-action.tsx`: usa `cursorsOf` para os campos escondidos e o "Voltar", e `viewerIdOf`. Não mostra o `select` de papel na linha em que a confirmação de remoção está aberta (`?remove=<userId da linha>`): ali fica só o `ConfirmCard`.
- `leave/leave-organization.tsx` e `invite/cancel-invitation-action.tsx`: usam `cursorsOf` no lugar da leitura local.
- `rename/actions.ts` e `invite/actions.ts`: quando a API responde `forbidden`, a ação redireciona para `actionRefusedPath(organizationId, 'forbidden')`, de `src/lib/navigation.ts`, em vez de devolver o estado ao formulário. A página renderiza de novo com o papel de agora, e o alerta "Você não tem mais permissão para isso." fica no `OrganizationNotice`, que continua na tela quando o formulário some. Um `refresh()` só não serve: o formulário que mostraria o erro deixa de existir para o membro.
- `apps/web/src/app/organizations/page.tsx` e `apps/web/src/app/organizations/[organizationId]/page.tsx`: um `<noscript>` com `<p>Para ver e gerir as organizações, ligue o JavaScript do navegador.</p>`, fora do `<Suspense>`, como em `apps/web/src/app/(auth)/reset-password/page.tsx`.
- `apps/web/test/fake-api.ts`, bloco `// 09-acoes-por-papel` junto dos controles `/__`, e no cabeçalho de comentários:
  - `PATCH /__organizations/:id/members { email, role }`: muda o papel do membro por fora.
  - `DELETE /__organizations/:id/members { email }`: tira o membro por fora.
  - 400 para corpo inválido ou organização desconhecida, como o `POST` da `04-remover`.
- `apps/web/test/e2e/support.ts`: `setMemberRole(organizationId, email, role)` e `dropMember(organizationId, email)`, ao lado de `addMember`.
- `leave/leave-organization.api.spec.ts` ou o teste da ação: o caso sem teste que a verificação da 07 apontou, a saída que recebe 404 `organization_not_found` e leva à lista com "Você saiu da …".

Fora do plano, de propósito: a API falsa continua sem revogar os convites enviados por quem é rebaixado ou sai (a API real revoga; nenhum cenário depende disso). Vai para o relatório final.

## Passos

1. **Controles da API falsa.** `apps/web/test/fake-api.ts` e `apps/web/test/e2e/support.ts`: os dois controles e os dois helpers. Ao fim, um teste pode rebaixar e tirar um membro sem passar pela tela.
2. **e2e, falhando pelo motivo certo.** `apps/web/test/e2e/organization-roles.e2e-spec.ts`, em série, com `resetAuth` como os outros arquivos:
   - `CA-11`: bia entra como membro da Acme (`addMember`), com um convite pendente criado por `invite`. A página mostra o nome, a lista de membros e "Sair da organização"; não mostra o formulário de nome, o de convite, a seção "Convites pendentes", nenhum `select` de papel nem "Remover". Axe. Deve passar já: prova a combinação.
   - `CA-12`: Acme com ana proprietária, bia administradora e caio membro. bia vê "Remover" só na linha de caio, nenhum `select` "Papel de …", e o `select` de papel do convite só com "membro". Axe. Deve passar já.
   - `CA-28`: bia, administradora, abre a Acme e clica em "Remover" na linha de caio; com a confirmação aberta, `setMemberRole(acme, BIA, 'member')`; ela confirma. A página mostra o alerta "Você não tem mais permissão para isso.", o papel "membro" no cabeçalho e nenhum "Remover"; caio continua em `membersOf`. Axe. O rebaixamento vem depois de abrir a confirmação porque o clique em "Remover" já renderiza a página de novo.
   - `CA-28`, renomeação: bia, administradora, abre a Acme; `setMemberRole` para `member`; ela envia o formulário de nome. A página mostra o mesmo alerta, sem o formulário de nome, e o nome da Acme não mudou. Falha antes do passo 5.
   - `CA-28`, convite: o mesmo com o formulário de convite; nenhum convite criado (`invitationsOf`). Falha antes do passo 5.
   - `CA-29`: ana abre a confirmação "Remover bia@example.com da Acme?"; `dropMember(acme, BIA)`; ana clica em "Remover". O alerta é "bia@example.com não está mais na organização." e a lista não tem bia. Axe.
   - `CA-30`: `test.describe` com `test.use({ javaScriptEnabled: false })`; entra por `/login` com `fillLogin` (não `signIn`: sem JavaScript o que chega por streaming fica escondido, como em `apps/web/test/e2e/session.e2e-spec.ts`); abre `/organizations` e `/organizations/<id da Acme>`; cada uma mostra "Para ver e gerir as organizações, ligue o JavaScript do navegador.". Falha antes do passo 6.
   - Cursores: com 21 membros e `?membersCursor=…&invitationsCursor=…` na URL, o link "Remover" e o "Voltar" da confirmação mantêm os dois. Falha antes do passo 4.
3. **Unitários dos helpers.** `organization-cursors.spec.ts` (nenhum, um, os dois, valor repetido na query) e `organization-viewer.spec.ts` (sem token, `/users/me` fora do ar, id devolvido), falhando.
4. **Helpers e quem os usa.** `organization-cursors.ts`, `organization-viewer.ts`, e a troca nos quatro componentes. Ajuste os testes existentes que cobriam a leitura local dos cursores (`leave-organization.spec.tsx` e os demais) sem enfraquecer o que afirmam. Ao fim, nenhum arquivo de fluxo cita `'membersCursor'` ou `'invitationsCursor'` para montar um link de ação.
5. **`forbidden` nos formulários.** `rename/actions.ts` e `invite/actions.ts`; unitário do que muda, se o fluxo já tem teste da ação ou do estado. Os e2e de CA-28 passam.
6. **Aviso de JavaScript.** As duas `page.tsx`. CA-30 passa.
7. **Confirmação e `select`.** `change-role-action.tsx` e um teste em `organization-members.e2e-spec.ts` ou no arquivo novo: com `?remove=<id de bia>`, a linha de bia mostra a confirmação e não o `select`.
8. **O caso sem teste da 07**, no arquivo de teste do fluxo `leave/`.
9. Checks, `/simplify`, `/code-review`, commit.

## Convenções

- A API só se chama do servidor, por um `*.api.ts` da feature que recebe o cliente e devolve `ApiAnswer`; quem cria o cliente é a Server Action (`apps/web/AGENTS.md`, Regras do app; `docs/web/reference/arquitetura.md`, A divisão dentro de uma feature).
- Server Action fechada: `getAuthenticatedApi()` e, no 401, `endRefusedSession(<caminho da página>)` (`apps/web/AGENTS.md`, Regras do app; `docs/web/how-to/proteger-uma-pagina.md`, passo 3).
- Feature com fluxos em subpastas; um fluxo não importa outro; o que dois dividem fica na raiz da feature; uma feature não importa outra; sem barril (`docs/web/reference/arquitetura.md`, Fluxos de uma feature; ADR 0022). A página compõe os fluxos (Q-02-001).
- Visibilidade por papel só por `organization-abilities.ts`; o `detail` da API nunca vai para a tela; mensagens por `problemMessage` com `ORGANIZATION_PROBLEMS` (`breakdown.md`, Decisões transversais).
- Depois de um erro de estado (`forbidden`, `member_not_found`, `invitation_not_found`), a página recarrega a organização e as listas da API antes de mostrar o alerta (`breakdown.md`, Decisões transversais).
- Confirmação: `ConfirmCard` com o texto montado dos dados da API, nunca da query, e "Voltar" como link, mantendo os cursores da página (contrato de `04-remover`).
- Caminho com aviso fica em `src/lib/navigation.ts`, no grupo da página de destino (`docs/web/reference/arquitetura.md`, Caminhos com aviso ou com token).
- Um componente que lê a API chama `await connection()` antes e fica dentro de `<Suspense>` (`apps/web/AGENTS.md`, Regras do app).
- Arquivos de dados testados no Vitest contra a API falsa; views e helpers síncronos com o Testing Library ou em teste puro (`docs/web/reference/testes.md`, Unidade).
- e2e em série, seletores visíveis, axe na página com e sem erro; sem JavaScript com `test.use({ javaScriptEnabled: false })` (`docs/web/reference/testes.md`, e2e e Acessibilidade). A API falsa só importa tipos do schema; cada task acrescenta as rotas num bloco `// <task>` e no cabeçalho de comentários (`docs/web/reference/testes.md`, API falsa; `breakdown.md`, Pontos de conflito).
- O e2e roda sob o lock, com as portas 3901 e 4901 livres: `flock /tmp/mass-spec-web-e2e.lock pnpm test:e2e`; antes dele, `pnpm turbo run build --filter web --force` (`breakdown.md`, Recursos isolados; Q-018).
- Interface em pt-BR, código e comentários em inglês (`apps/web/AGENTS.md`).
- Antes de escrever código Next, a documentação empacotada em `apps/web/node_modules/next/dist/docs/` (`apps/web/AGENTS.md`, Fontes de consulta).
- Nenhum teste existente é removido, pulado ou enfraquecido; documentação e changelog ficam para a fase `integrate` (`breakdown.md`, Plano de integração).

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
- Q-021 (decisao): Observações dos verificadores da onda 3 para o plano de 09-acoes-por-papel: (1) ChangeRoleAction e RemoveMemberAction chamam a API sem await connection() próprio (apps/web/AGENTS.md pede; hoje ficam dinâmicas por renderizarem dentro de OrganizationMembers); (2) com ?remove=<id> aberto na linha de outro membro, a confirmação de remoção e o select de papel aparecem juntos; (3) a API falsa não revoga os convites enviados por quem é rebaixado ou sai, e a API real revoga; (4) sem teste: saída com 404 organization_not_found leva à lista com 'Você saiu da …'; (5) o e2e de CA-26 só exercita a proprietária, sem teste de tela do admin.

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
