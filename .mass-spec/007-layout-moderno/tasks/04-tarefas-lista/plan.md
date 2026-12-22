# Plano de 04-tarefas-lista

## Desenho

Hoje (depois da `02-shell`) o `TaskListView` põe o `PageBar` com "Nova tarefa", o `PageBody` de lista e, dentro dele, o título, o aviso, as abas de status (`Tabs` do shadcn, com `aria-selected`), a busca e a ordenação numa linha própria e o `TaskListItems`, que mostra a `TaskTable` a partir de `md` e a `TaskCards` abaixo. Só o título da tarefa é link; Responsável e Autor usam o `Person` (avatar, nome e email). O primeiro uso tem só "Nova tarefa".

Os frames que a task segue (node ids em `tasks/01-design/report.md`, Frames do contrato, e `evidence/figma/round-02/desktop.tsv`):

| Frame | Node id | O que dá |
|---|---|---|
| `tasks / with-data / 1440` | `452:15345` | chips, busca e ordenação numa linha; tabela em caixa; colunas Status 160, Responsável 220, Prazo 220, Autor 88 |
| `tasks / deleted-author / 1440` | `452:15866` | o `DeletedAvatar` da segunda linha |
| `tasks / first-use / 1440` e `first-use-member / 1440` | `452:16411`, `452:16513` | o `Empty` com os dois botões, e só o primeiro |
| `tasks / no-results / 1440` | `452:16271` | a busca sem resultado com chips de contagem 0 |
| `tasks / loading / 1440` | `480:28691` | o Skeleton: chips sem contagem, linhas e o círculo do autor |
| `tasks / with-data / 390` | `464:2077` | chips de 44px que rolam com a borda esmaecida, busca e ordenação de 44px, item de dois andares, botão flutuante |
| `tasks / first-use / 390` | `480:71547` | o primeiro uso no celular, os dois botões lado a lado |

Medidas tiradas dos frames, para o implementador não precisar reabrir tudo (ele confere no passo 1):

- **Chip** (`StatusChip`, `442:1474`): link; 32px no computador e 44px no celular, pílula, `pl-3`, `pr-1.5` (32px) ou `pr-2` (44px), `gap-2`, texto 14px. O atual: fundo `foreground`, texto `background` em `font-medium`, selo `bg-background text-foreground`. Os outros: borda `border`, texto `foreground` normal, selo `bg-muted text-muted-foreground`. O selo: 20px de altura, `min-w-5`, `px-1.5`, texto 12px, raio cheio. Entre os chips, `gap-1.5`.
- **Barra de filtros no computador**: chips, busca (campo de 260px e **Buscar**) e ordenação numa linha só, `gap-3`, a ordenação encostada à direita; controles de 36px. Quando não cabem (painel estreito), quebram linha.
- **Tabela**: caixa com borda e `rounded-lg`; cabeçalho com fundo `muted`, 40px, texto 12px `muted-foreground` normal, `px-4`; linhas de 48px, `px-4`, borda de baixo; a linha sob o ponteiro com fundo `muted`. Título em 14px `font-medium`, sem sublinhado, cortado com reticências. Responsável: avatar de 24px e **só o nome** (sem o email). Autor: só o avatar de 24px.
- **`DeletedAvatar`**: círculo de 24px com borda tracejada `muted-foreground` e o ícone `user` do lucide (14px) no centro.
- **Celular**: barra de filtros em coluna: chips (44px) numa linha que rola, com um esmaecimento de 48px na direita na cor do fundo; abaixo, o campo de busca (`flex-1`) e **Buscar**, de 44px; abaixo, a ordenação, de 44px. O item: `px-4 py-3`, `gap-1.5`, borda de baixo, `min-h-11`; o título em 14px `font-medium`, que quebra linha; a linha de baixo com o badge, o prazo em 13px (`muted-foreground`, ou `destructive` vencido) e, encostado à direita, o avatar de 24px do responsável (nada sem responsável).
- **Botão flutuante**: "Nova tarefa" com o ícone `plus`, primário, 48px, `px-5`, `rounded-md`, sombra `shadow/floating` (duas sombras, `0 2px 6px -2px` e `0 8px 24px -4px`, `neutral/950` a 16%), a 16px da direita e de baixo.
- **Primeiro uso**: `Empty` sem borda, `p-12`; o ícone `list-todo` na caixa `muted`; "Criar a primeira tarefa" (primário, ícone `plus`) e "Convidar o time" (outline, ícone `user-plus`), lado a lado; 36px no computador e 44px no celular.

Depois desta task:

| Arquivo | O que muda |
|---|---|
| `apps/web/src/components/navigation/status-chips.tsx` (novo) | `StatusChips({ label, chips })`, com `chips: { href: Route; label: string; count?: number; current: boolean }[]`: um `<nav aria-label={label}>` (`data-slot="status-chips"`) com um link por chip, o atual com `aria-current="page"`, e a contagem num selo à parte (`data-slot="status-chip-count"`), separada do rótulo por um espaço no texto, para o nome do link ser "Todas 12". Sem `count`, sem selo. `'use client'`: abaixo de `md`, a linha rola na horizontal sem barra de rolagem, e um esmaecimento `aria-hidden` (`data-slot="status-chips-fade"`) cobre a borda direita enquanto o último chip não está inteiro na vista (scroll e `ResizeObserver`, ou `IntersectionObserver` no último chip). Mesmo molde do `LinkTabs`, ao lado dele. |
| `apps/web/src/features/tasks/list/task-list-view.tsx` | `TaskTabs` vira `TaskStatusChips`, sobre o `StatusChips`, com os mesmos `href` de hoje (`taskListPath`). `TaskToolbar` passa a reunir chips, busca e ordenação no desenho do frame (uma linha no computador; coluna no celular). `NewTaskLink` ganha a variante flutuante (`floating`), só abaixo de `md`. O `FirstUse` recebe `organizationId` e `canInvite`: "Criar a primeira tarefa" e, para quem pode convidar, "Convidar o time", link para `organizationTabPath(organizationId, 'members')` de `src/lib/navigation.ts`. A view ganha a prop `canInvite`. O bloco do aviso (`Notice`) fica onde está, sem mudança: é da `06-toasts`. |
| `apps/web/src/features/tasks/list/task-list.tsx` | Passa `canInvite={canInvite(organization.role)}` ao `TaskListView`. Fora da área do `breakdown.json`. |
| `apps/web/src/features/tasks/list/task-table.tsx` | Colunas do frame (Título sem largura, que fica com o que sobra; Status `w-40`, Responsável `w-55`, Prazo `w-55`, Autor `w-22`). A linha inteira abre a tarefa por um **link esticado**: o link do título continua sendo o único link da linha, e um `::after` dele, `absolute inset-0`, cobre a linha (`relative` no `<tr>`). Sem JavaScript, o clique fora do título também abre, e Ctrl ou ⌘+clique abre noutra aba como num link. O anel de foco vai para a linha (`has-[a:focus-visible]:…`). Responsável: `Person` só com o nome (veja `person.tsx` abaixo). Autor: o `TaskAuthor`, com `aria-label` da célula "Autor: `<nome>`" ou "Autor: Conta excluída". |
| `apps/web/src/features/tasks/list/task-author.tsx` (novo) | `TaskAuthor({ author })`, de cliente: com autor, o `PersonAvatar` `sm` dentro de um `Tooltip` cujo conteúdo é o nome (ou "Sem nome") e o email, como o do `Person`, aberto dentro do `<main>` (a mesma `container` do `Person`); o gatilho fica `relative z-10`, acima do link esticado, para o ponteiro chegar a ele. Sem autor, o `DeletedAvatar` do frame, `aria-hidden`, com o tooltip "Conta excluída". Também `TaskAssigneeAvatar`, para o celular: o avatar `sm` e um texto `sr-only` "Responsável: `<nome>`"; sem responsável, só o `sr-only` "Sem responsável". Fora da lista de áreas do `breakdown.json`, mas na mesma pasta. |
| `apps/web/src/features/tasks/list/task-cards.tsx` | O item do frame. O `<li>` é `relative`; o link do título é o link esticado sobre o item inteiro. Título que quebra linha; abaixo, o badge, o `TaskDue` em 13px e o `TaskAssigneeAvatar` à direita. O autor continua fora do celular. |
| `apps/web/src/features/tasks/list/task-list-items.tsx` | Abaixo de `md`, um respiro no fim (depois de "Carregar mais") do tamanho do botão flutuante mais 16px, para o último item e "Carregar mais" poderem rolar para fora de baixo dele (WCAG 2.4.11). "Carregar mais" com 44px no celular. |
| `apps/web/src/features/tasks/list/task-search.tsx`, `task-sort.tsx` | Os tamanhos do frame: campo de 260px no computador e `flex-1` no celular; 36px no computador e 44px no celular (campo, **Buscar** e o botão da ordenação). Nada de comportamento muda. |
| `apps/web/src/features/tasks/list/task-list-skeleton.tsx` | `TaskStatusChips` sem contagem, com "Todas" atual; o `TaskToolbar` novo; as linhas com o círculo de 24px na coluna Autor, como em `480:28691`. O título continua "Tarefas", sem a organização, como hoje (veja Estados). |
| `apps/web/src/components/ui/table.tsx` | O visual de tabela do `spec.md` (Premissas, Abas, filtros e tabelas) e do frame, que vale para toda tabela: o contêiner com `rounded-lg border` e o corte nos cantos; o `TableHeader` com fundo `muted`; o `TableHead` com 40px, `px-4`, texto 12px normal em `muted-foreground`; o `TableCell` com `px-4`; o `TableRow` com `hover:bg-muted`. Antes de mudar, compare com a tabela de `organization-members / owner / 1440` (`457:18050`) e `organizations-list / default / 1440` (`457:16963`): se forem iguais, a mudança fica no `table.tsx`, com um comentário do porquê; se não, ela vai para o `className` da `TaskTable` e o `table.tsx` não muda. |
| `apps/web/src/components/identity/person.tsx` | Uma prop `email?: boolean` (padrão `true`). Com `false`, só a linha do nome; o tooltip continua com o nome e o email. Fora da área do `breakdown.json`. |
| `apps/web/src/components/layout/page-bar.tsx` | Uma prop `phoneActions?: boolean` (padrão `true`). Com `false`, a linha das ações não aparece abaixo de `md` (`max-md:hidden` no contêiner das ações), porque a página põe a ação em outro lugar: na lista, o botão flutuante. Sem ela, o contêiner das ações ocuparia 24px vazios no alto do celular. Fora da área do `breakdown.json`. |
| `apps/web/src/lib/session/active-organization-choice.ts`, `active-organization.ts` | `ActiveOrganization` ganha `role` (`'owner' \| 'admin' \| 'member'`, o tipo de `OrganizationResponse['role']` do `schema.d.ts`), lido da mesma resposta de `GET /organizations` que já traz o papel: nenhuma chamada nova. Fora da área do `breakdown.json`. |
| `apps/web/src/lib/organization-roles.ts` (novo) | `canInvite(role)`: `owner` e `admin`, o mesmo que `canManageInvitations` de `features/organizations/organization-abilities.ts` e "O que cada papel vê" de [Organizações](../../../../docs/web/reference/organizacoes.md#o-que-cada-papel-vê). A feature de tarefas não importa a de organizações; a regra fica em `lib`, e `canManageInvitations` passa a chamá-la (uma linha). Fora da área do `breakdown.json`. |
| `apps/web/test/fake-api.ts`, `apps/web/test/e2e/support.ts` | `POST /__tasks` aceita `author`: o email de uma conta (o autor) ou `null` (autor de conta excluída); sem ele, ana, como hoje. A linha do comentário do topo do `fake-api.ts` e `CreateTaskOptions` ganham o campo. Fora da área do `breakdown.json`. |
| `apps/web/test/e2e/tasks-layout.e2e-spec.ts` (novo) | Os testes de aceitação desta task. |

### Estados e larguras que o `spec.md` não cobre

| Estado ou largura | O que aparece |
|---|---|
| Carregando, no computador | Como `480:28691`, mas com o título "Tarefas" de hoje: o Skeleton não conhece a organização ([Tarefas](../../../../docs/web/reference/tarefas.md#lista), Estados). "Nova tarefa" na barra. |
| Carregando, no celular | Os chips e a barra de filtros inertes e as linhas; sem a linha de ações e sem o botão flutuante (o Skeleton passa `phoneActions={false}` e não desenha o flutuante). |
| A contagem não veio | Os chips sem selo, como hoje as abas sem números. |
| Busca sem resultado | Como `452:16271`: chips, busca e ordenação; "Nenhuma tarefa encontrada", a frase e **Limpar busca**, os textos de hoje. O botão flutuante aparece no celular. |
| Primeiro uso no celular | Como `480:71547`: os dois botões lado a lado, 44px; sem o botão flutuante (no primeiro uso, "Nova tarefa" não aparece, como hoje). |
| Entre 768 e ~1100px (painel estreito) | Chips numa linha; busca e ordenação quebram para a linha de baixo. A tabela continua com Título flexível; abaixo de 768px, a lista do celular, como hoje. |
| Sem organização, email não confirmado, API fora do ar | Como hoje (`WithoutList`), sem chips nem flutuante. |

## Passos

1. **Ler os frames.** Pelo MCP do Figma (`create_session`, skill `figma:figma-design-to-code` antes do `get_design_context`), os frames da tabela do Desenho, mais `tasks / search / 1440` (`480:29211`), `tasks / sort-menu / 1440` (`480:32342`), `tasks / loading-more / 1440` (`480:32917`) e, para o `table.tsx`, `457:18050` e `457:16963`. Ao fim: as medidas do Desenho conferidas, a decisão do `table.tsx` tomada, e uma diferença entre o frame e este plano voltou ao orquestrador.
2. **Testes de aceitação, falhando.** `apps/web/test/e2e/tasks-layout.e2e-spec.ts`, com o ID no nome de cada teste, as portas 3934 e 4934, e dados relativos a hoje para prazos (Lições, "Um teste e2e com data literal…"). Antes, o `author` do `POST /__tasks` na API falsa e no `support.ts`.
   - `CA-07`: a 1440×900, a tarefa "Preparar relatório mensal de vendas com gráficos"; a caixa da tabela com mais de 1000px; o link do título com `scrollWidth <= clientWidth`.
   - `CA-10`: 5 tarefas A fazer, 4 Em andamento e 3 Concluída; os links do `<nav>` dos chips com "Todas 12", "A fazer 5", "Em andamento 4" e "Concluída 3", cada número num `[data-slot=status-chip-count]`; "Todas" com `aria-current="page"` e fundo igual à cor do texto da página (`getComputedStyle(document.body).color`), os outros com fundo transparente e borda. Clicar "A fazer" leva a `/tasks?status=todo` e move o `aria-current` (antes e depois, Lições, "Cenário de ordenação ou filtro…").
   - `CA-11`: a 1440, clicar a célula Prazo da linha de "Agendar reunião" abre `/tasks/<id>` dela; e a linha continua com um único link, o do título, com o `href` da tarefa.
   - `CA-12`: `nameAccount(BIA, 'Bruno Lima')`, `addMember(…, BIA, 'member')`, tarefa com `author: BIA`; a célula Autor com o texto do avatar "BL" e nada mais visível; `getByRole('cell', { name: 'Autor: Bruno Lima' })`; passar o ponteiro sobre o avatar mostra um tooltip com "Bruno Lima".
   - `CA-13`: tarefa com `author: null`; a célula Autor com o `DeletedAvatar` (borda tracejada) e o nome "Autor: Conta excluída".
   - `CA-24`: a 390×844, tocar (`click` com `position`) a linha de baixo do item "Agendar reunião", fora do título, abre a tarefa.
   - `CA-25`: a 390×844, um só link "Nova tarefa" visível, `position: fixed`, com a borda direita a 16px da janela e a de baixo a 16px, e `href="/tasks/new"`; nenhuma linha de ações no alto do conteúdo.
   - `CA-26`: a 390×844, os quatro chips com o mesmo `top` (uma linha), a linha com `scrollWidth > clientWidth`, o esmaecimento visível; depois de rolar até o fim, o esmaecimento escondido e o chip "Concluída" inteiro na vista.
   - `CA-36`: a conta owner, organização sem tarefas: "Nenhuma tarefa ainda", os links "Criar a primeira tarefa" (`/tasks/new`) e "Convidar o time" (`/organizations/<id>/members`), e nenhum chip, busca ou ordenação.
   - `CA-37`: `addMember(…, BIA, 'member')`, login como BIA: "Criar a primeira tarefa" e nenhum "Convidar o time".
   - o axe sem violações em `/tasks` com tarefas, a 1440 e a 390, com o tooltip do autor aberto, e no primeiro uso.

   Ao fim: os testes existem e falham porque os chips, a linha clicável, o avatar do autor, o flutuante e o primeiro uso novo não existem.
3. **Unitários.**
   - `src/components/navigation/status-chips.spec.tsx`: um link por chip, o atual com `aria-current="page"`, o nome "Todas 12", sem selo sem `count`, o `<nav>` com o nome dado.
   - `src/features/tasks/list/task-list-view.spec.tsx`: trocar as afirmações das abas pelas dos chips; o primeiro uso com e sem `canInvite`; "Nova tarefa" na barra e o flutuante; Responsável só com o nome; Autor só com o avatar e o `aria-label`; o item do celular.
   - `src/components/identity/person.spec.tsx`: `email={false}` sem a linha do email, com o email no tooltip.
   - `src/components/layout/page-bar.spec.tsx`: `phoneActions={false}` põe `max-md:hidden` no contêiner das ações.
   - `src/lib/organization-roles.spec.ts` e `src/lib/session/active-organization-choice.spec.ts` (o `role` nas organizações); os objetos `ActiveOrganization` de `features/tasks/list/actions.spec.ts` e `features/tasks/edit/actions.spec.ts` ganham `role`.

   Ao fim: os unitários novos falham pelo motivo certo, e os ajustados compilam.
4. **`role` e `canInvite`.** `active-organization-choice.ts`, `active-organization.ts`, `organization-roles.ts`, `organization-abilities.ts` e `task-list.tsx`. Ao fim: os unitários de `lib` passam e o `tsc` fecha.
5. **`StatusChips`, `table.tsx`, `Person` e `PageBar`.** Os componentes compartilhados. Ao fim: os unitários deles passam.
6. **A lista.** `task-list-view.tsx`, `task-table.tsx`, `task-author.tsx`, `task-cards.tsx`, `task-list-items.tsx`, `task-search.tsx`, `task-sort.tsx` e `task-list-skeleton.tsx`, pela tabela do Desenho. Ao fim: CA-07, CA-10 a CA-13 e CA-24 a CA-26 passam.
7. **O primeiro uso.** Ao fim: CA-36 e CA-37 passam.
8. **Os testes de hoje.** Corrigir, no mesmo commit, os que a mudança quebra:
   - `test/e2e/tasks-list.e2e-spec.ts`: o texto das células Responsável e Autor e o tooltip no CA-08 de antes; o item do celular no CA-16 de antes (o responsável agora é avatar, com o `sr-only`); as abas trocadas pelos chips; o primeiro uso ("Criar a primeira tarefa" no lugar de "Nova tarefa").
   - `test/e2e/tasks-filter.e2e-spec.ts`: os helpers `tabs` e `tab` passam a ler os links do `<nav>` dos chips; `aria-selected` vira `aria-current`; o teste "the tabs have no scrollbar" lê `[data-slot="status-chips"]` a 1440.
   - `test/e2e/task-delete.e2e-spec.ts` (a aba "Concluída") e outros que achem `getByRole('tab')` na lista.
   - `test/e2e/shell-layout.e2e-spec.ts`: o CA-02 continua com um só "Nova tarefa" a 1440; conferir.
   - `test/e2e/avatars.e2e-spec.ts` e `organization-*.e2e-spec.ts`, se o `table.tsx` mudar o que eles medem.

   Ao fim: `E2E_WEB_PORT=3934 E2E_FAKE_API_PORT=4934 pnpm test:e2e` passa inteiro, com as portas livres antes (`ss -ltnp | grep -E ':(3934|4934) '`) e o `apps/web/.next` apagado (Lições, "Os e2e do web exigem o build do commit…").
9. **Conferir contra os frames.** No build de produção, nos dois temas, em 1440, em 900 e em 390: a tela ao lado de cada frame da tabela do Desenho, o caso mais largo de cada célula (o prazo vencido com hora, o nome longo do responsável, o título de 48 caracteres; Lições, "Desenhar e conferir o caso mais largo…") e o texto de cada rótulo igual ao do frame (Lições, "Texto de um quadro do Figma…").
10. **Passos de qualidade e checks.** Os do `.mass-spec/context.md`, seções Passos de qualidade e Checks, com as portas 3934 e 4934 no `pnpm test:e2e`, e lendo a linha `Cached:` do lint e dos testes (Lições).

- **Breadcrumb sem teto fixo no item do meio** (observação do `tasks/02-shell/reviews/round-02.md`; decisão do gate da onda 3). Em `apps/web/src/components/layout/page-bar.tsx`, o item do meio do breadcrumb deixa de ter `max-w-60`: ele encolhe só quando falta espaço, depois do último item, e a seção (o primeiro item) continua sem encolher. Ao fim: o unitário "CA-04 caps a crumb between the section and the page" de `page-bar.spec.tsx` passa a afirmar que o item do meio não tem largura máxima fixa, e um e2e em `tasks-layout.e2e-spec.ts` ou em `shell-layout.e2e-spec.ts` confere que, a 1440, um nome de organização de 52 caracteres aparece inteiro no breadcrumb da aba Geral, e que o CA-06 continua passando.

## Convenções

- As portas dos e2e desta task são 3934 e 4934 (`breakdown.md`, Recursos isolados).
- O link continua no título da linha e do item, para o teclado e o leitor de tela (`task.md`, Limites); a linha inteira é clicável pelo próprio link, sem um segundo link nem `onClick` na linha.
- Os chips são links que mudam a URL, com `aria-current="page"` no atual (`spec.md`, Premissas, Abas, filtros e tabelas); a busca continua um `Form` de `next/form` e "Carregar mais" a Server Action de hoje ([Tarefas](../../../../docs/web/reference/tarefas.md#lista)).
- O aviso da lista (`task-list-notice.ts` e o bloco `Notice` da view) não muda: é da `06-toasts` (`task.md`, Limites; `breakdown.md`, Pontos de conflito).
- O tooltip abre dentro do `<main>`, pela prop `container` (`docs/web/reference/componentes.md`, O que o template mudou, `tooltip.tsx`).
- A feature de tarefas não importa a de organizações: o papel e `canInvite` vêm de `src/lib/` (`apps/web/.dependency-cruiser.cjs`, `feature-not-to-feature`), e o caminho da aba Membros, de `organizationTabPath` de `src/lib/navigation.ts`.
- `StatusChips` fica em `src/components/navigation/`, ao lado do `LinkTabs`, sem importar nada de `src/features/` (`apps/web/.dependency-cruiser.cjs`, `components-not-to-features-or-app`).
- A mudança à mão no `table.tsx`, se houver, leva um comentário do porquê; o registro em [O que o template mudou](../../../../docs/web/reference/componentes.md#o-que-o-template-mudou) cai na fase `integrate` (`breakdown.md`, Pontos de conflito, `src/components/ui/`).
- A API falsa ganha só o campo `author` no controle `POST /__tasks`, com a linha do comentário do topo (`docs/web/reference/testes.md`, API falsa; `breakdown.md`, Pontos de conflito, `apps/web/test/fake-api.ts`).

## Textos sem fonte

| Texto | Onde | Proposta |
|---|---|---|
| O nome do `<nav>` dos chips | `aria-label` | "Status das tarefas" |
| O nome da célula Autor de uma conta sem nome | `aria-label` da célula | "Autor: Sem nome", como o `Person` mostra; o email fica no tooltip |
| O tooltip do `DeletedAvatar` | tooltip | "Conta excluída" |
| O responsável no item do celular, que agora é só o avatar | texto `sr-only` | "Responsável: `<nome>`" ("Responsável: Sem nome" sem nome); sem responsável, "Sem responsável" |

## Ações ⚠️ previstas

- Renomear o botão do primeiro uso de "Nova tarefa" para "Criar a primeira tarefa" e acrescentar "Convidar o time" (`spec.md`, Premissas, Estados vazios; CA-36).
- Trocar as abas de status (`role="tab"`, `aria-selected`) por chips que são links com `aria-current="page"`, com os mesmos rótulos e destinos (`spec.md`, Premissas, Abas, filtros e tabelas; CA-10).
- Mudar de lugar, sem renomear, "Nova tarefa" no celular: da linha de ações para o botão flutuante (`spec.md`, Premissas, Moldura e barra do topo; CA-25).
- Tirar o email visível da célula Responsável da tabela e o nome visível do responsável no item do celular, como nos frames `452:15345` e `464:2077`; o email fica no tooltip e o nome, no nome acessível.
- A mudança à mão no `src/components/ui/table.tsx`, se o passo 1 confirmar que o visual é o de toda tabela.
