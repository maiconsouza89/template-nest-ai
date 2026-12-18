# Rodada 01 de 01-design

## Veredito

- CA-72: não atendido

## Achados

### 1. Dois quadros mostram a pessoa como uma letra e o email, sem o nome, ao contrário do web de hoje e do design aprovado na 005 (item 5: Limites da task, textos)

- **Esperado:** o `task.md` (Limites da task) diz que "os textos dos frames são os do `spec.md` e os de hoje do web", e o plano, passo 10, manda conferir isso em cada quadro. No web de hoje, a pessoa é o `Person` (`apps/web/src/components/identity/person.tsx`): "the avatar of two letters, the name on top and the email below it […] Without a name, 'Sem nome' in gray: never the email in its place". As iniciais vêm de `personInitials` (`person-initials.ts`): duas letras, as do primeiro e do último nome. O web usa o `Person` na coluna "Convidado por" (`features/organizations/invite/invitation-table.tsx:57`, `invitation-cards.tsx:36`) e nos itens da aba Membros, inclusive nos cards do celular (`features/organizations/members/member-cards.tsx`, via `member-person.tsx`). O avatar da organização é quadrado, com cantos arredondados (`components/identity/organization-avatar.tsx`). O design aprovado na 005 já mostrava assim: no quadro `organization-invitations / deleted-inviter / 1440` (`406:15504`), "Convidado por" traz "AS | Ana Souza | ana@example.com" e "BI | Sem nome | bia@example.com". O quadro novo de 1440 da aba Membros (`457:18050`) também segue o `Person`.
- **Observado:**
  - `organization-invitations / owner / 1440` (`457:19077`): a coluna "Convidado por" mostra um `Avatar` com uma letra e o email, sem o nome: "A ana@acme.com.br" (duas vezes), "B bia@acme.com.br", "M mariana.albuquerque…" e "C caio@acme.com.br". O padrão de antes da 005 voltou.
  - `organization-members / owner / 390` (`465:2278`): os 20 itens têm o mesmo formato, um `Avatar` de uma letra e o email, sem o nome. Ficam "A ana@acme.com.br Você", "B bia@acme.com.br", "M mariana.albuquerque.figueiredo@consult…" e assim por diante. Não há "Ana Souza" nem "Sem nome", nenhuma instância de `Person` e nenhuma inicial de duas letras. O papel da bia também diverge: "Membro" no celular, "Proprietário" no quadro de 1440. No cabeçalho, o avatar da organização é `OrganizationAvatar{shape=circle}`, sem logo. No quadro de 1440 da mesma aba, ele é `shape=square`, com o logo.
  - Os textos "A", "B", "C" e "M" como iniciais de pessoa não vêm do `spec.md` nem do web, e não estão numa tabela de textos sem fonte. As tasks do web abrem esses quadros pelo node id para escrever a tela (`breakdown.md`, Decisões transversais), e o resultado seria trocar o nome pelo email no celular e em "Convidado por".
- **Evidência:** `evidence/CA-72.md`, execução 1 (`check_ca72.py`, saída 1), com três linhas `FAIL Textos de hoje do web:` (a coluna "Convidado por", os itens da aba Membros no celular e o avatar redondo da organização). As capturas são a execução 16 (`CA-72-16-d-457-19077.png`) e a execução 45 (`CA-72-45-m-465-2278.png`).
- **Para corrigir:**
  - Em `457:19077`, trocar a célula "Convidado por" por uma instância de `Person` (o conjunto `403:13465`, `state=named`/`no-name`), como em `406:15504`. Com os dados do arquivo: Ana Souza (AS), Sem nome (BI, bia@acme.com.br), Mariana Albuquerque… (MN) e Caio Ribeiro (CR).
  - Em `465:2278`, montar cada item com o `Person` (nome em cima e email embaixo; "Sem nome" para bia), com "Você" ao lado do nome da Ana, e alinhar os papéis com o quadro de 1440.
  - Ainda em `465:2278`, trocar o avatar do cabeçalho por `OrganizationAvatar` com `shape=square` e o logo, como em `457:18050`.
  - Depois, rodar de novo a conferência e capturar os dois quadros.

Pela regra do briefing, uma falha do item 5 torna "não atendido" o cenário que ela afeta. Aqui, o CA-72.

### O que passou

Conferido pelo `evidence/figma/check_ca72.py` sobre o `evidence/figma/inventory.json`, que é a minha leitura do arquivo Figma pelo MCP, só leitura, nesta rodada. A execução 1 tem 3 falhas, as do achado 1. As outras conferências passaram. Também olhei as capturas (execuções 2 a 57): os 46 quadros e as 10 Sections de componentes novos, todas no tema Escuro.

| Cenário | Quadro no computador (node id) | No celular |
|---|---|---|
| CA-01 | `tasks / with-data / 1440` (`452:15345`): o painel (`SidebarInset`) em 256,8, com 1176x884, borda `border` de 1px, raio 12, `shell/panel`, a 8px do topo, da direita e de baixo | — |
| CA-02 | `452:15345`: breadcrumb "Tarefas" (`BreadcrumbItem current=true`); "Nova tarefa" só na `PageBar` | — |
| CA-03 | `task-detail / default / 1440` (`454:16346`): "Tarefas / Revisar contrato…", Editar e Excluir na barra, sem "Voltar às tarefas" | — |
| CA-04 | `organization-members / owner / 1440` (`457:18050`): "Organizações / Acme Ltda / Membros" | — |
| CA-05 | `account-security / default / 1440` (`459:18788`): "Conta / Segurança" | — |
| CA-06 | `task-detail / long-title / 1280` (`454:16671`): o rótulo com 200 caracteres, `ENDING`, `maxLines` 1, 662x20 | — |
| CA-07 | `452:15345`: `TaskTable` com 1110px; "Preparar relatório mensal de vendas com gráficos" ocupa 323 dos 388px da célula | — |
| CA-08 | `task-new / default / 1440` (`454:16985`): o conteúdo com 760px, breadcrumb "Tarefas / Nova tarefa" | — |
| CA-09 | `457:18050`: `TabsTrigger{variant=line,selected=true}` em Membros. A variante tem a borda de baixo de 2px em `primary`; a não marcada fica sem fundo nem borda | `465:2278` |
| CA-10 | `452:15345`: Todas 12, A fazer 5, Em andamento 4, Concluída 3, "Todas" com `current=true` | `464:2077` |
| CA-12 | `452:15345`: Autor só com "BL" na linha de Bruno Lima | — |
| CA-13 | `tasks / deleted-author / 1440` (`452:15866`): o avatar de conta excluída (ícone tracejado) | — |
| CA-14 | `457:18050`: "Ana Souza" com o `YouBadge` "Você" | — |
| CA-15 | `454:16346`: `TaskMain` com 758px e `TaskProperties` à direita (x=790), "Criada por Bruno Lima em 02/12/2026", com Status, Responsável, Prazo, Autor e Criada em | — |
| CA-16 | `task-detail / no-description / 1440` (`454:16519`): "Sem descrição" | — |
| CA-17 | `task-detail / narrow / 800` (`454:16828`): `TaskProperties` em y=224, abaixo da descrição | `464:2411` |
| CA-18 | `459:18788`: `PasswordCard` com "Alterar senha" e `SessionsCard` com "Encerrar as outras" | `465:2674` |
| CA-19 | `organization-general / owner / 1440` (`457:17761`): `LogoCard` e `NameCard`, cada um com o botão | — |
| CA-20 | `organization-danger / owner / 1440` (`457:19511`): um `DangerZone` com borda `destructive` e três `DangerZoneRow`, cada uma com o botão à direita | — |
| CA-21, CA-22 | `452:15345`: moldura com `shell/frame` e painel com `shell/panel`. No escuro, `background` e `card`; no claro, `sidebar` e `background` | — |
| CA-23 | `465:2278`: abas, busca, botões, ações e itens com 44px ou mais | `464:2077`: menu, chips, busca, botões e itens com 44px ou mais |
| CA-24 | — | `464:2077`: `TaskListItem` com título e uma linha de baixo |
| CA-25 | — | `464:2077`: `NewTaskLink` em 233,780 (141x48), no canto inferior direito, sobre a lista |
| CA-26 | — | `464:2077`: `TaskStatusChips` cortado por `StatusChipsScroll`, com o `scroll-fade` em gradiente na borda direita |
| CA-27, CA-30, CA-31 | `login / default / 1440` (`461:20447`): o painel da marca com o logo e o título; "Não tem conta? Criar conta" no alto. "Esqueci a senha" fica na linha do rótulo Senha e termina na borda do campo; "Entrar" tem 380x44, a largura dos campos | — |
| CA-28 | — | `login / default / 390` (`464:2709`): `AuthSplit{brand=false}`, com o logo no alto |
| CA-29 | `login`, `register`, `register-invitation`, `forgot-password`, `reset-password`, `verify-email` e `accept-invitation` `/ default / 1440` (`461:20447`, `461:20837`, `461:20975`, `461:21102`, `461:21207`, `461:21340` e `461:21427`): todos com `AuthSplit{brand=true}` | — |
| CA-32 | `login / password-shown / 1440` (`461:20712`): "senha-da-ana" e `PasswordInput{state=shown}`, com o botão "Esconder senha" | — |
| CA-34 | `PasswordInput` no login, no cadastro, no cadastro a convite, duas vezes em redefinir a senha e três na Segurança | `465:2674` |
| CA-36, CA-37 | `tasks / first-use / 1440` (`452:16411`), sem chips, busca nem ordenação, e `tasks / first-use-member / 1440` (`452:16513`), sem "Convidar o time" | — |
| CA-38 | `tasks / toast / 1440` (`454:17131`): o `Toast{type=success}` "Tarefa Agendar reunião criada" sobre a página da tarefa, a 24px da direita e de baixo | — |
| CA-43, CA-45 | `command-palette / empty / 1440` (`459:19479`): o campo "Buscar tarefas, pessoas ou ações…"; "Ir para" e "Ações" do owner | — |
| CA-47 | `command-palette / search / 1440` (`459:19673`): "contr" e o grupo "Tarefas" só com "Revisar contrato do fornecedor de logística" | — |
| CA-49 | `command-palette / organizations / 1440` (`459:19749`): "Acme Ltda" marcada e "Cliente Beta" | — |
| CA-54 | `command-palette / shortcuts / 1440` (`459:19835`): ⌘K/Ctrl+K, C, ? e ⌘B/Ctrl+B, cada um com o que faz | — |
| CA-55, CA-57 | `getting-started / organization / 1440` (`463:21762`): "Email confirmado" feito e "Nome da organização" com "Minha organização" | — |
| CA-59 | `getting-started / invitations / 1440` (`463:21835`) | `464:2891` |
| CA-60 | `getting-started / invalid-email / 1440` (`463:21938`): "Confira os emails: carla@" abaixo do campo, e o resumo no topo | — |
| CA-63 | `getting-started / task / 1440` (`463:22048`) | — |
| CA-67 | `shell / getting-started-1 / 1440` (`463:22141`): o cartão com "1 de 3" e "Falta: convidar o time"; `shell / getting-started-2 / 1440` (`463:22331`), com "2 de 3" | `shell / menu-open / 390` (`465:3254`) |

Os outros cenários de CA-01 a CA-71 não têm tela própria a desenhar. São comportamento: clique, teclado, tempo, recarga, sem JavaScript, ou a ausência de algo que outro quadro já mostra. É o caso de CA-11, CA-33, CA-35, CA-39 a CA-42, CA-44, CA-46, CA-48, CA-50 a CA-53, CA-56, CA-58, CA-61, CA-62, CA-64 a CA-66 e CA-68 a CA-71 (Observação 6).

- **Contrato:** há 39 quadros no computador (1440, 1280 e 800) e 7 de 390, nem mais nem menos, todos na Section "Layout moderno" (`452:15344` e `464:2076`). Os seis quadros "/ dark" não existem como quadro, pela regra do "Conventions" (Observação 1). Os 11 componentes do contrato estão na página Componentes, com as variantes do plano:
  - `ShellFrame` `444:2036` (com o `AppSidebar` `443:2494`) e `PageBar` `444:2018`, com o breadcrumb longo cortado;
  - `TabsTrigger` `106:295`, com a variante `line`;
  - `StatusChip` `442:1474`, atual e não atual, em `default` e `touch`;
  - `SettingsCard` `446:2079` e `DangerZone` `446:2126`;
  - `PasswordInput` `442:1534`: `hidden` com "Mostrar senha", `shown` com "Esconder senha" e `no-javascript`;
  - `Toast` `121:302`, com `type=success`;
  - `CommandPalette` `446:2155`, com `CommandItem selected`;
  - `GettingStartedCard` `442:1499`, com `done=1` e `done=2`;
  - `AuthSplit` `448:2214`, com `brand=true` e `brand=false`.
- **Conventions:** nenhum nó tem `detachedInfo`, e nenhum quadro ou nó fixa modo. As duas páginas de telas estão no modo Dark da coleção Semantic. A largura de cada quadro é a do nome, e a altura, a mínima (900 ou 844) ou maior. Nos quadros e slots que não são instância, não há cor, borda, respiro nem espaço fora das variáveis, nem texto sem estilo. O único valor solto é o raio dos círculos da trilha (Observação 4). Nenhum texto passa da borda do quadro nem de um ancestral que corta. Os chips "Concluída 3" do celular ficam escondidos de propósito, pelo CA-26.
- **Limites:**
  - Fundamentos ganha só `shell/frame` (`438:6`: claro `sidebar`, escuro `background`) e `shell/panel` (`438:7`: claro `background`, escuro `card`), com escopo de preenchimento, como no plano e na Q-005.
  - Capa, Marca, E-mails e Arquivo não têm nó criado nesta fatia (prefixo a partir de 427). Nas duas páginas de telas, nada mudou fora das Sections novas.
  - O diff `14a80af..fc360db` só toca `.mass-spec/007-layout-moderno/`: `log.jsonl`, `state.json`, o `state.json` da task e o briefing de implementação. Nenhum código nem teste mudou, e a única ação ⚠️ (as duas variáveis) está nas Ações ⚠️ previstas do plano.
- **Checks**, rodados por mim na pasta principal, no commit `fc360db`, todos com saída 0:
  - `pnpm lint`. Rodou primeiro como está, com as 6 tasks do cache, e depois sem cache: `pnpm exec turbo run lint check-types lint:arch --force` (0 em cache) mais `pnpm exec prettier --check .`.
  - `pnpm build`. Também rodou como está e depois com `pnpm exec turbo run build --force` (0 em cache).
  - `pnpm test`. Também rodou como está e depois com `pnpm exec turbo run test --force`: API com 21 arquivos e 223 testes; web com 142 arquivos e 1029 testes.
  - `pnpm test:int`: 9 arquivos e 108 testes.
  - `pnpm test:e2e`: API com 12 arquivos e 309 testes; web com 442 testes Playwright. Só o `web:build` veio do cache, do mesmo commit.

## Observações de convenção

1. **Grafia dos quadros.** O "Conventions" (`154:7`) diz que "o quadro da rota continua sem o estado" e que o tema escuro é "o mesmo quadro, com o modo Dark da coleção Semantic escolhido na página, sem quadro duplicado". O contrato manda seguir a grafia do "Conventions" quando ela diferir. Os seis quadros `/ dark` não existem, como pede o "Conventions": os quadros Dark do contrato são os claros correspondentes, com a página no Dark. Já os nomes mantêm `/ default /`, como no contrato, e há outras diferenças de grafia: `organizations-list` (a rota é `organizations`), `task-detail` e `task-new` (as rotas são `tasks/<id>` e `tasks/new`) e `tasks / toast / 1440`, que mostra a página da tarefa e não a lista. A regra escrita no repositório (`.mass-spec/context.md`) só pede `página / estado / 1440`, então não reprovo. O `report.md` deve registrar a grafia usada.
2. **Capturas só no Escuro.** As duas páginas estão no modo Dark, e não fixei o modo Claro em nenhum quadro para não editar o arquivo. O CA-22 está conferido pelas variáveis: no claro, `shell/frame` aponta para `sidebar` e `shell/panel` para `background`.
3. **Versão nomeada "antes do layout moderno".** As ferramentas do MCP do Figma que tenho não leem o histórico de versões do arquivo. Não consegui conferir que a versão existe; o implementador diz que salvou as versões nomeadas (`state.json` da task, `last_return`).
4. **Raio sem variável.** Os círculos de 20px da trilha dos primeiros passos (`done`, `current` e `pending`, quatro por quadro, nos cinco quadros `getting-started`) têm raio 10 sem variável, e existe `radius-lg` = 10. O "Conventions" pede variável para "o preenchimento, o respiro e o espaço", sem citar o raio, e o `context.md` fala em "variáveis para cores e espaços". O `FormAlert` tem respiro lateral 10 sem variável, mas isso vem do componente `Alert` (`313:958`), como nas fatias anteriores.
5. **Componentes que o contrato chama de novos já existiam.** O `Toast` (`121:302`, com `type=success`) e a variante `line` das abas (`106:277` a `106:293`) já estavam no arquivo. O implementador os usou, sem mudar. Os 16 nós novos de Fundamentos são as linhas das duas variáveis no quadro Semantic (`27:2`).
6. **Cenários sem quadro próprio.**
   - O CA-58 ("Informe o nome da organização") e o CA-61 ("Convide até 10 pessoas de cada vez") têm o mesmo molde do erro de campo do CA-60. O contrato não lista quadro para eles.
   - O CA-12 pede a dica "Bruno Lima" ao passar o mouse, e nenhum quadro a desenha.
   - O CA-01 fala em "afastado 8px […] do menu lateral". O painel encosta no contêiner de 256px do menu, e os 8px são o respiro do próprio `Sidebar variant=inset`, como no shadcn.
7. **Detalhes visuais para o gate:**
   - Em `464:2077`, o "Nova tarefa" flutuante cobre a ponta direita do "Carregar mais" no fim da lista (de 233 a 258px na horizontal e de 814 a 828px na vertical).
   - Em `465:2278`, a aba "Zona de perigo" é cortada na borda direita, sem esmaecer.
   - Nos quadros `getting-started` de convites, a seta do seletor "Papel" fica no meio do campo, não no fim.
   - Em `shell / menu-open / 390` (`465:3254`), o Início por baixo mostra "Olá!", e o de 1440 (`459:19308`), "Olá, Ana!".
   - O `OrganizationSwitcher` do menu lateral mostra "AL" num círculo. O web mostra as duas primeiras letras ("AC") ou o logo, num quadrado. O componente já era assim antes desta fatia.
