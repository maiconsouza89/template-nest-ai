# Plano de 06-web-organizacoes

## Desenho

`/organizations` segue o padrão da lista de tarefas (`apps/web/src/features/tasks/list/`): a primeira página lida no servidor, dentro de `<Suspense>` com um Skeleton, e as seguintes por uma Server Action. `/organizations/new` só muda de visual. Os caminhos são relativos a `apps/web/`.

Antes de escrever, leia os frames pelo MCP do Figma (`get_design_context` ou `get_screenshot`, fileKey `8SjHWJkycDnfMhSkUfLpI2`): a lista em `384:4072`, `385:4403` (carregando), `385:4709` (vazia), `385:5015` (erro), `385:5321` (aviso) e `387:11916` (celular); a criação em `385:5627`, `385:5658`, `385:5690`, `385:5721` e `387:12131`.

### Lista, em `src/features/organizations/list/`

| Arquivo | O que tem |
|---|---|
| `organization-list.tsx` | Lê a primeira página e a organização ativa ao mesmo tempo, com `listOrganizations(api)` e `readActiveOrganization()`, de `src/lib/session/active-organization.ts`. Não lê mais `?cursor=`: um link antigo com ele abre a primeira página. Entrega à view a página, o id da ativa, quando há uma, e o aviso. |
| `organization-list-view.tsx` | O título "Organizações" com o link **Criar organização** à direita, com o ícone `Plus` e cara de botão, como o `NewTaskLink` das tarefas. Abaixo, o aviso e a lista. Sem nenhuma organização, o `Empty` com o ícone `Building2`, "Você não participa de nenhuma organização", "Crie uma organização para dividir as tarefas com outras pessoas." e o mesmo link; nesse estado o link do título não aparece, como no frame `385:4709`. |
| `organization-list-items.tsx` | Client Component, no molde do `task-list-items.tsx`: as organizações à vista, a tabela a partir de `md` e a lista abaixo disso, o alerta de falha e o botão **Carregar mais**, que some sem `nextCursor`. |
| `organization-table.tsx` | A `Table` com as colunas "Organização", "Seu papel" e "Membros". Em cada linha: o `OrganizationAvatar` pequeno e o nome, que é um link para `organizationPath(id)`; o `Badge` "Ativa" na organização ativa; o `Badge` `outline` com `roleBadgeLabel(role)`; e `memberCount`. O nome longo é cortado com reticências. |
| `organization-cards.tsx` | A lista do celular, duas linhas por organização: o avatar, o nome e "Ativa"; o papel e "`<n>` membros", ou "1 membro". |
| `organization-list-skeleton.tsx` | O `fallback` do `<Suspense>`: o título, o link e as linhas em `Skeleton`, inertes, com "Carregando…" para leitores de tela, como o `TaskListSkeleton`. |
| `organization-pages.ts` | `appendPage()`: junta a página nova às que estão à vista, sem repetir uma organização pelo `id`. E o texto "Não foi possível carregar as organizações. Tente de novo em instantes.", que a lista e o **Carregar mais** dividem. |
| `actions.ts` | `loadMoreOrganizationsAction(cursor)`: confere a sessão pela chamada, lê a página seguinte e devolve `{ ok: true, items, nextCursor }` ou `{ ok: false }`. Um cursor que não é um texto não chama a API. Sem sessão ou com 401, vai para o login, com `next=/organizations`. |
| `organization-list-notice.ts` | No lugar de `left-notice.ts`: o texto do aviso da query, "Você saiu da `<nome>`" ou "`<nome>` foi excluída". |

`src/app/(app)/organizations/page.tsx` passa a ter só o `<Suspense>` com o Skeleton e o `<noscript>` de hoje: o título vai para a view, porque o link ao lado dele depende da lista.

Em `src/lib/navigation.ts`, no grupo de `/organizations`: `ORGANIZATION_DELETED_NOTICE` e `organizationDeletedPath(name)`, ao lado dos de hoje.

### Criação, em `src/features/organizations/create/`

- `create-organization-form.tsx`: o botão passa a **Criar**, e ao lado dele entra o link **Cancelar**, com cara de botão `outline`, para `/organizations`. Os campos, as mensagens e a ação não mudam ([Criar organização](../../../../docs/web/reference/organizacoes.md#criar-organização)).
- `src/app/(app)/organizations/new/page.tsx`: só o que o frame `385:5627` pedir de espaço e de tamanho do título.

### Peças comuns

`src/components/identity/organization-avatar.tsx` e o `roleBadgeLabel` em `organization.ts`, com o conteúdo do `breakdown.md`, Pontos de conflito, sem mudar nada. Os testes das duas peças são da `05-web-area`.

## Passos

1. **CA-30, em `test/e2e/organizations-list.e2e-spec.ts`,** a 1440px. Ana é `owner` da "Acme", ativa, com 3 membros, e `member` da "Beta", com 2.
   - A tabela tem os cabeçalhos "Organização", "Seu papel" e "Membros".
   - A linha de "Acme" mostra "Proprietário", "3" e "Ativa".
   - A linha de "Beta" mostra "Membro" e "2", sem "Ativa".

   Ao fim: o teste falha, porque a lista não é uma tabela.
2. **CA-31, no mesmo arquivo.** Uma conta sem organização vê "Você não participa de nenhuma organização" e o link **Criar organização**, que leva a `/organizations/new`. Ao fim: falha, porque o texto de hoje é outro.
3. **O resto da lista, no mesmo arquivo:**
   - com 21 organizações, **Carregar mais** acrescenta a última embaixo das 20, sem repetir nenhuma, e some;
   - `/organizations?cursor=<id>` mostra as 20 primeiras;
   - a 390px, cada organização ocupa duas linhas, com "3 membros" e "1 membro";
   - `?notice=organization-deleted&name=Acme` mostra "Acme foi excluída", e `left-organization` continua mostrando "Você saiu da `<nome>`";
   - a API fora do ar mostra o alerta de hoje;
   - o axe na lista com o aviso, a 1440px e a 390px.

   Os testes "CA-03: pages the organizations" e "CA-04: tells when there is no organization", da spec que criou a página, passam a afirmar o comportamento novo.
4. **A criação, em `test/e2e/organization-create.e2e-spec.ts`.** Os testes de hoje passam a clicar em **Criar**. Um teste novo: **Cancelar** leva a `/organizations` sem criar nada. Ao fim: falham pelo nome do botão.
5. **Unitários:**
   - `organization-list-view.spec.tsx`: o estado vazio sem o link do título, e a lista com ele;
   - `organization-table.spec.tsx` e `organization-cards.spec.tsx`: o badge "Ativa" só na ativa, o papel, a contagem no singular e no plural, e o nome longo com o `title` inteiro;
   - `organization-pages.spec.ts`: o `appendPage()`;
   - `organization-list-notice.spec.ts`, no lugar de `left-notice.spec.ts`: os dois avisos, e nenhum sem o nome;
   - `actions.spec.ts`: a página devolvida, a falha, o cursor que não é texto e o 401.
6. **Implementação:** as peças comuns; a ação e o `organization-pages.ts`; a tabela, a lista do celular e o Skeleton; a view, a lista e a página; a criação. Ao fim: os passos 1 a 5 passam.
7. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade), com as portas 3916 e 4916 (`breakdown.md`, Recursos isolados).

## Convenções

- A lista segue [Tarefas no web](../../../../docs/web/reference/tarefas.md), seções Lista e Carregar mais: o que muda de um caso para o outro é só o que este plano diz.
- Sem JavaScript, `/organizations` continua mostrando "Para ver e gerir as organizações, ligue o JavaScript do navegador." ([Organizações no web](../../../../docs/web/reference/organizacoes.md#sem-javascript)): a regra da rota bloqueante vale só para a área da organização.
- O commit é `feat(web/organizations): …` (`CONTRIBUTING.md`, Escopos).

## Ações ⚠️ previstas

Nenhuma.
