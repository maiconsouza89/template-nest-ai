# Plano de 07-web-membros

## Desenho

A aba Membros vira um fluxo só, `members/`, com a lista, a busca, **Carregar mais**, o menu "⋯" e os diálogos de mudar papel e de remover. Os caminhos são relativos a `apps/web/`.

**Por que um fluxo só.** A lista passa a guardar as linhas no navegador, e o menu de cada linha abre os dois diálogos. A página não consegue mais montar as ações de cada linha no servidor, e um fluxo não importa outro (`.mass-spec/context.md`, Descoberta, `plan`, onda 3). Por isso `change-role/`, `remove-member/` e os membros de `detail/` se juntam em `members/`, como `invite/` já junta o convite, a lista e o cancelamento. A troca de pastas está no `breakdown.md`, Pontos de conflito.

Antes de escrever, leia:

- em `docs/web/reference/`: `tarefas.md` (Busca, Tabela e lista do celular, Pessoas e Carregar mais), `componentes.md` (Diálogo de alerta, Acessibilidade e O que o template mudou), `organizacoes.md` (Mudar o papel, Remover um membro e Quando o estado mudou) e `testes.md`;
- na documentação empacotada do Next (`node_modules/next/dist/docs/app/api-reference/`): `components/form.md`, `functions/redirect.md` e `functions/refresh.md`;
- os frames, pelo MCP do Figma (`get_design_context` ou `get_screenshot`, fileKey `8SjHWJkycDnfMhSkUfLpI2`): `385:8531`, `385:9805`, `385:10185`, `385:10565`, `385:10945`, `385:11325`, `387:12365`, `386:8800`, `386:9180`, `386:9560` e `396:11526`. Os textos dos diálogos e do estado vazio são os deles.

### Peças fora da feature

| Arquivo | O que muda |
|---|---|
| `src/components/identity/person.tsx` | O `TaskPerson` vem para cá como `Person`, do contrato, com o spec. Recebe `{ id, email } \| null`, sem o tipo da tarefa. `features/tasks/task-person.tsx` sai, e `task-table.tsx`, `task-cards.tsx` e `detail/task-summary.tsx` importam daqui. |
| `src/components/form/field-select.tsx` | A peça comum da onda 3 (`breakdown.md`, Pontos de conflito): primeiro a mudança de lugar, igual à de lá, num commit; depois a prop opcional `onValueChange`, repassada ao `Select`. |

### Rota

`src/app/(app)/organizations/[organizationId]/members/page.tsx` passa a compor só `<OrganizationMembers organization={organization} searchParams={searchParams} />` dentro do `OrganizationTab`. O `instant = false` continua, e nada entra em `<Suspense>`.

### O fluxo, em `src/features/organizations/members/`

| Arquivo | O que tem |
|---|---|
| `list-members.api.ts` | Vem de `detail/`, com o spec. Passa a receber a busca: `listMembers(api, organizationId, { q, cursor })`. |
| `change-role.api.ts`, `remove-member.api.ts` | Vêm de `change-role/` e `remove-member/`, com os specs. O de remover passa a esperar 30 s, como o `invite/invite.api.ts`: a API só responde depois de tentar enviar o e-mail a quem foi removido (`.mass-spec/context.md`, Descoberta, `plan`, onda 3). |
| `member-list-query.ts` | `memberSearchOf(query)`: o `q` da URL, sem os espaços das pontas e cortado em 200 caracteres; repetido ou vazio, nenhum. `membersPath(organizationId, q?)`, pelo `organizationTabPath`. |
| `organization-members.tsx` | Server Component assíncrono. Chama `connection()`, lê a busca, a primeira página e o `viewerIdOf()`, e entrega tudo à view. Com 401, vai para o login pela `endSessionPath`, de volta para a aba com a busca. Outra falha mostra "Não foi possível carregar os membros.", como hoje. Recebe `toolbarActions`, que a página da `09` vai passar. |
| `organization-members-view.tsx` | A view síncrona: o `MembersToolbar`; depois a lista ou, numa busca sem resultado, o `Empty` do frame `385:10945`, com **Limpar busca**, um link para a aba sem `q`. |
| `members-toolbar.tsx` | `MembersToolbar({ search, actions })`, do contrato: a busca à esquerda e as ações à direita; no celular, as ações embaixo da busca. |
| `member-search.tsx` | O `Form` do Next, um `GET` para a aba, com `role="search"`, o campo `q` ("Buscar membros", no texto de exemplo e no `aria-label`) e o botão **Buscar**, como o `TaskSearch`. |
| `member-list-items.tsx` | Client Component: os membros na tela, o cursor, **Carregar mais** e qual diálogo está aberto, de qual membro. A tabela a partir de `md`, a lista do celular abaixo, como o `OrganizationListItems`. |
| `member-table.tsx`, `member-cards.tsx` | As duas formas. Na tabela, as colunas Membro, Papel e Desde, e a do menu, com o cabeçalho "Ações" só para leitor de tela. No celular, o email e o menu na primeira linha, o badge e "Desde `<data>`" na segunda. O membro é o `Person`; na linha de quem vê, "(você)" ao lado, fora do tooltip. |
| `member-actions.ts` | `memberActionsOf(viewerRole, viewerId, member)`: `{ changeRole, remove }`, pelo `canChangeRoles` e pelo `canRemove` da raiz; a linha de quem vê nunca tem `remove`; sem `viewerId`, nenhuma ação. |
| `member-menu.tsx` | O botão "⋯", com o nome "Ações de `<email>`", e os itens **Mudar papel** e **Remover da organização**. Sem item, não renderiza nada. |
| `change-role-dialog.tsx` | O `Dialog` dos frames `386:8800` e `386:9180`: o `FieldSelect` **Papel**, com os três papéis pelo `roleBadgeLabel`, **Cancelar** e **Salvar**. Na linha de quem vê, com outro papel escolhido, o aviso "Deixar de ser proprietário". |
| `remove-member-dialog.tsx` | O `AlertDialog` do frame `386:9560`: "Remover `<email>` da `<organização>`?", **Cancelar** e **Remover**. |
| `actions.ts` | `loadMoreMembersAction`, `changeRoleAction` e `removeMemberAction`. |

Na raiz da feature, `append-page.ts`: `appendPage(shown, page, idOf)`, o `appendPage` de `list/organization-pages.ts` para qualquer item. `list/organization-list-items.tsx` passa a usá-lo, e o de `list/` sai, com o teste, que vem para `append-page.spec.ts`.

### O que sai

- As pastas `change-role/` e `remove-member/`, com o `step-down.ts`, o `change-role-action.tsx` e o `remove-member-action.tsx`.
- De `detail/`: `organization-members*`, `member-row*` e `list-members.api*`. Fica só o `organization-general*`.
- `organization-cursors.ts` não muda: o `invite/` ainda o usa, e é a `09` quem o tira.

### As ações

- **`loadMoreMembersAction(organizationId, q, cursor)`** devolve `{ ok: true, items, nextCursor }` ou `{ ok: false }`.
  - Os argumentos vêm do navegador: o `q` passa pelo `memberSearchOf`, e um cursor que não é texto não chama a API.
  - Sem sessão ou com 401, vai para o login, de volta para a aba.
  - Com 404, redireciona para a aba, que mostra a página não encontrada.
  - Outra falha devolve `{ ok: false }`, e a lista mostra "Não foi possível carregar os membros." acima do botão, que continua lá.
- **`changeRoleAction` e `removeMemberAction`** passam a ter a forma `(estado, formData) => estado`, para o `useActionState`, com o `OrganizationActionState` de `organization-problems.ts`.

  | Resposta da API | O que a ação faz |
  |---|---|
  | Sucesso | `redirectToArea()` para `roleChangedPath` ou `memberRemovedPath`, como hoje. |
  | `forbidden` | `redirectIfForbidden()`: a aba Geral, com o aviso. |
  | `member_not_found` | `redirectToArea(actionRefusedPath(id, 'members', 'member_not_found', email))`: a aba lida de novo, sem o membro, com o aviso de hoje. |
  | Outra recusa, ou sem resposta | `refusedState()`: o diálogo continua aberto, com a mensagem do código. |

  Os dois redirecionamentos de recusa são o comportamento de hoje (`docs/web/reference/organizacoes.md`, Quando o estado mudou): a página que a pessoa vê já não vale.

### Os diálogos

- O erro aparece dentro do diálogo, num `Alert` destrutivo, pelo `OrganizationActionError`, com o título "Não foi possível mudar o papel" ou "Não foi possível remover o membro".
- Enquanto a ação é enviada, o botão que confirma fica desabilitado, com o `Spinner`.
- **Salvar** fica desabilitado enquanto o papel escolhido é o que o membro já tem.
- O diálogo fecha quando a ação redireciona: o `MemberListItems` ganha um `key` novo a cada leitura da primeira página, como em `list/organization-list.tsx`, e o diálogo é estado dele.
- Cada abertura monta o diálogo de novo, para o erro de uma tentativa não aparecer na seguinte.
- O menu abre num elemento dentro do `<main>`, pela prop `container`, e não numa célula da tabela. A lista do `Select` abre dentro do próprio campo, que fica dentro do diálogo.

Sem JavaScript, a primeira página, a busca e os menus aparecem; os menus e **Carregar mais** não fazem nada, e o aviso do `OrganizationTab` diz por quê (`questions.md` da `01-design`, Q-01-001).

## Passos

Os testes novos levam no nome o ID do cenário desta spec. Nos dois arquivos de e2e da task, os testes antigos que continuam perdem o ID da spec que os criou: `CA-15` a `CA-18` e `CA-28` e `CA-29` são outros cenários aqui.

Só `ana@example.com` e `bia@example.com` têm conta na API falsa. Num cenário em que outra pessoa entra, a Bia faz o papel dela; os outros membros entram só pelo email.

1. **CA-15, em `test/e2e/organization-members.e2e-spec.ts`,** a 1440px. Ana abre a aba da "Acme", com a Bia como `member`.
   - A tabela tem os cabeçalhos "Membro", "Papel" e "Desde".
   - A linha de Ana mostra "ana@example.com", "(você)", "Proprietário" e "01/12/2026".
   - O menu "Ações de ana@example.com" tem **Mudar papel** e não tem **Remover da organização**.

   Ao fim: o teste falha, porque a aba não tem tabela.
2. **CA-16, no mesmo arquivo.** Ana abre o menu da linha de Bia, escolhe **Mudar papel**, escolhe "Administrador" e clica em **Salvar**.
   - A página mostra "Papel de bia@example.com alterado", e a linha de Bia, "Administrador".
   - A API falsa tem Bia como `admin` (`membersOf()`).
   - Nenhuma URL por onde a página passou teve o parâmetro `changeRole`: o teste guarda as URLs do `framenavigated` e confere o `searchParams` de cada uma.

   Ao fim: falha, porque a linha não tem menu.
3. **CA-17.** Ana escolhe **Remover da organização** no menu de Bia e confirma no `alertdialog` "Remover bia@example.com da Acme?".
   - A página mostra "bia@example.com foi removido da organização", e a tabela não tem a linha de Bia.
   - A API falsa não tem mais Bia na "Acme".
   - Nenhuma URL teve o parâmetro `remove`. O aviso `member-removed` tem "remove" no nome, então o teste confere o parâmetro, e não o texto da URL.

   Ao fim: falha pelo mesmo motivo.
4. **CA-18, em `test/e2e/organization-roles.e2e-spec.ts`.** A "Acme" com Ana `owner`, Bia `admin`, no papel do Caio, e `duda@example.com` como `member`. Bia abre a aba.
   - A linha de Duda tem o menu, com **Remover da organização** e sem **Mudar papel**.
   - A linha de Ana e a da própria Bia não têm o botão do menu.

   Ao fim: falha, porque a linha tem o link "Remover".
5. **CA-21, em `organization-members`.** Uma organização com `ana@example.com`, `bianca@example.com` e `caio@example.com`.
   - Antes da busca, as três linhas aparecem.
   - Ana digita "bia" e aperta Enter: só a linha de "bianca@example.com", e a URL tem `q=bia`.
   - Buscar "zz" mostra "Nenhum membro encontrado" e **Limpar busca**, que volta às três linhas, com a URL sem `q`.

   Ao fim: falha, porque a aba não tem busca.
6. **CA-22.** Uma organização com 25 membros.
   - A aba abre com 20 linhas e o botão **Carregar mais**.
   - Depois do clique, a tabela tem os 25 emails, cada um uma vez, e o botão some.
   - A URL não tem `cursor` nem `membersCursor`.

   Ao fim: falha, porque a aba tem o link "Mais membros".
7. **CA-34,** a 390px. Ana abre a aba, com a Bia como `member`.
   - Nenhuma tabela visível.
   - Um item de lista com "bia@example.com", "Membro", "01/12/2026" e o botão "Ações de bia@example.com".

   Ao fim: falha, porque a 390px a aba mostra a lista de hoje, sem o menu.
8. **O resto da aba, nos mesmos dois arquivos:**
   - **Cancelar**, em cada diálogo, não muda nada;
   - **Salvar** começa desabilitado e habilita ao escolher outro papel;
   - na própria linha, o diálogo mostra "Deixar de ser proprietário" ao escolher outro papel; com outro `owner` na organização, salvar troca o badge do cabeçalho, e os menus somem;
   - o único `owner` que tenta se rebaixar vê a mensagem do `last_owner` dentro do diálogo, que continua aberto, e o papel não muda;
   - com o email não verificado, o diálogo mostra a mensagem e o link **Ir para a conta**;
   - com a API fora do ar, o diálogo de remover mostra o erro, e **Carregar mais** mostra "Não foi possível carregar os membros." com o botão ainda lá;
   - um `member` vê a tabela sem menus (frame `385:9805`);
   - a remoção recusada porque o papel de quem vê mudou vai para a aba Geral, com "Você não tem mais permissão para isso.";
   - o alvo que saiu por outra página dá "`<email>` não está mais na organização.", e a tabela sem ele;
   - um link antigo com `?membersCursor=` abre a primeira página;
   - o axe na aba, a 1440px e a 390px, com o menu aberto, com cada diálogo aberto, com o erro no diálogo e na busca sem resultado.

   Saem "the row of a removal asked shows only its confirmation" e "the removal keeps the cursors of the page": não há mais confirmação na URL nem cursor nela. Os testes do nome e do convite recusados pelo papel que mudou continuam como estão.
9. **Os e2e de fora da lista da task** (`breakdown.md`, Pontos de conflito, `apps/web/test/e2e/`):
   - em `organization-detail`, saem "lists the members" e "pages the members", que os passos 1 e 6 cobrem, e o CA-32 passa a ler os emails nas linhas da tabela;
   - em `organization-invitations`, o teste "shows no invitation to a member" passa a achar os membros pela tabela.
10. **Unitários:**
    - `components/identity/person.spec.tsx`, o teste do `TaskPerson`, com o nome novo;
    - `append-page.spec.ts`;
    - `members/list-members.api.spec.ts`, com a busca, e os specs das duas outras rotas, no lugar novo;
    - `members/member-list-query.spec.ts`: o `q` cortado, repetido e vazio, e o `membersPath`;
    - `members/member-actions.spec.ts`: cada papel, a própria linha e sem `viewerId`;
    - `members/organization-members-view.spec.tsx`: a barra com a busca e as ações, a lista e a busca sem resultado;
    - `members/member-table.spec.tsx` e `member-cards.spec.tsx`: "(você)", o badge, a data e a linha sem menu;
    - `members/change-role-dialog.spec.tsx`: os três papéis, **Salvar** desabilitado e o aviso na própria linha;
    - `members/actions.spec.ts`: cada linha da tabela de **As ações** e o **Carregar mais**, como `list/actions.spec.ts`.

    O `OrganizationMembers` lê a API: só o e2e o cobre (`docs/web/reference/testes.md`, O que o Vitest não cobre).
11. **Implementação,** de dentro para fora: o `Person` e o `FieldSelect`; o `append-page.ts`; os arquivos de dados e o `member-list-query.ts`; as ações; a tabela, a lista do celular, o menu e os diálogos; a view, o `OrganizationMembers` e a página; por fim, tirar as pastas antigas. Ao fim: os passos 1 a 10 passam.
12. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade), com as portas 3917 e 4917 (`breakdown.md`, Recursos isolados).

## Convenções

- Um fluxo não importa outro, e um arquivo da raiz da feature não importa de um fluxo (`docs/web/reference/arquitetura.md`, Fluxos de uma feature): o `append-page.ts` fica na raiz porque `list/` e `members/` o usam.
- O tooltip e a lista de um `Select` também abrem dentro de um landmark, pela prop `container`; o `Dialog` e o `AlertDialog` abrem no `<body>` (`docs/web/reference/componentes.md`, Acessibilidade).
- O `AlertDialog` é composto pela feature: a pergunta no título, com dados da API, a consequência na descrição, e o botão que confirma dentro do `<form>` da ação (`docs/web/reference/componentes.md`, Diálogo de alerta). Quando o diálogo fecha e onde o erro aparece são os do `breakdown.md`, Decisões transversais, O padrão dos diálogos.
- Os argumentos de uma Server Action chamada pelo navegador são lidos como a URL (`docs/web/reference/tarefas.md`, Carregar mais).
- Sem resposta de `GET /users/me`, as linhas só perdem as ações e o "(você)"; a página continua (`docs/web/reference/organizacoes.md`, tabela dos arquivos da raiz, `organization-viewer.ts`).
- O commit é `feat(web/organizations): …`; a mudança de lugar do `FieldSelect` vai num commit próprio, `refactor(web): …` (`CONTRIBUTING.md`, Escopos).

## Ações ⚠️ previstas

- **Comportamento além das Premissas do `spec.md`** (Limites, "mudar o comportamento das páginas de organização"):
  - **Salvar**, no diálogo de papel, fica desabilitado enquanto o papel não muda, como o **Salvar** da aba Geral. Hoje dá para enviar o mesmo papel, e o aviso diz que ele mudou.
  - Os títulos dos dois alertas de erro dos diálogos, "Não foi possível mudar o papel" e "Não foi possível remover o membro", são textos novos, no padrão de "Não foi possível salvar o nome".
- **Os fluxos `change-role/` e `remove-member/` deixam de existir,** dentro de `members/` (Desenho, Por que um fluxo só).
- **Arquivos fora da área da task no `breakdown.md`:**
  - `src/components/form/field-select.tsx` e os dois imports de `features/tasks/form/`, pela peça comum da onda 3;
  - `features/organizations/list/organization-pages.ts`, o spec dele e `organization-list-items.tsx`, pelo `append-page.ts`;
  - os e2e `organization-detail` e `organization-invitations`, no passo 9.
