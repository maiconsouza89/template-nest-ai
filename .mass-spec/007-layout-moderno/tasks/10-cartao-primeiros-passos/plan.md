# Plano de 10-cartao-primeiros-passos

## Desenho

A task começa depois do merge da `08-paleta` e da `09-primeiros-passos`. Ela usa, sem mudar: o `readGettingStartedProgress` de `apps/web/src/features/onboarding/read-getting-started-progress.api.ts`, o `GettingStartedStep` e o `gettingStartedPath()` de `apps/web/src/lib/navigation.ts` (contrato da `09`), o `role` do `ActiveOrganization` (`apps/web/src/lib/session/active-organization-choice.ts`, da `04`) e o `SidebarFooter` do layout do shell, onde hoje fica só o `UserMenu` (`apps/web/src/app/(app)/layout.tsx`, depois do merge da `08`). **Se algum desses não estiver na branch ao começar, o implementador para e pergunta ao orquestrador.**

```
src/app/(app)/layout.tsx                          o cartão no SidebarFooter, acima do UserMenu, num <Suspense fallback={null}>
src/lib/session/cookie.ts                         o nome, a duração e as funções puras do cookie dos cartões fechados
src/features/onboarding/
├─ read-getting-started-progress.api.ts           (da 09, sem mudança)
├─ getting-started-card.tsx                       Server Component: papel, cookie, progresso → view ou nada
├─ getting-started-card-view.tsx                  a view síncrona do frame (link, contagem, barra, "Falta: …", fechar)
├─ actions.ts                                     closeGettingStartedAction: grava o cookie
└─ steps/                                         (da 09, sem mudança; a raiz não o importa)
```

| Arquivo | O que muda |
|---|---|
| `apps/web/src/lib/session/cookie.ts` | `GETTING_STARTED_CLOSED_COOKIE = '__Host-Http-getting-started-closed'`, com o prefixo e os atributos (`SESSION_COOKIE_OPTIONS`) dos dois cookies de hoje, e `GETTING_STARTED_CLOSED_COOKIE_MAX_AGE` (365 dias, em segundos). Duas funções puras: `closedOrganizationsOf(value)` devolve os ids do valor, separados por `.`, descartando o que não for UUID (`z.uuid()`) e os repetidos; `withClosedOrganization(value, id)` devolve o valor novo com `id` no fim, sem repetir, guardando só os 50 últimos. O cookie guarda só esses ids (`spec.md`, Limites, 🚫). |
| `apps/web/src/features/onboarding/actions.ts` (novo) | `'use server'`; `closeGettingStartedAction(formData)`: lê `organizationId` (`textOf`), `readActiveOrganization()`; `signed-out` → `endRefusedSession(DEFAULT_NEXT)`; com `active` ou `choose`, só quando `organizationId` é de uma organização da conta em que ela é `owner`, grava o cookie com `withClosedOrganization()` sobre o valor atual (`cookies()`), `{ ...SESSION_COOKIE_OPTIONS, maxAge: GETTING_STARTED_CLOSED_COOKIE_MAX_AGE }`; qualquer outro caso não grava nada. Sem `redirect` nem `refresh()`: gravar o cookie numa Server Action já renderiza de novo a página e os layouts (`node_modules/next/dist/docs/app/getting-started/mutating-data.md`, Cookies), e sem JavaScript o POST do formulário devolve a página de novo, como o `chooseOrganizationAction` de `features/active-organization/actions.ts`. |
| `apps/web/src/features/onboarding/getting-started-card.tsx` (novo) | `import 'server-only'` (lê cookie). `await connection()`; `readActiveOrganization()`; fora de `active` ou com `role !== 'owner'` → `null`, sem chamar mais nada. Depois o cookie: organização fechada → `null`, sem chamar a API. Depois `getAuthenticatedApi()` (sem cliente → `null`) e `readGettingStartedProgress(api, { id, name })`; `null` ou `next === null` → `null`. Senão a view, com `done`, `next`, o id da organização e `closeGettingStartedAction`. |
| `apps/web/src/features/onboarding/getting-started-card-view.tsx` (novo) | A view do componente `GettingStartedCard` do Figma, explicada abaixo. Sem `'use client'`: não tem estado; o botão de fechar é um formulário. |
| `apps/web/src/app/(app)/layout.tsx` | No `<SidebarFooter>`, antes do `<SidebarMenu>` do `UserMenu`: `<Suspense fallback={null}><GettingStartedCard /></Suspense>`. O comentário do topo passa a citar o cartão. Nada mais muda: o `Toaster` da `06` e a paleta da `08` ficam onde estão. |
| `apps/web/test/e2e/getting-started-card.e2e-spec.ts` (novo) | Os testes de aceitação. |
| `apps/web/src/lib/session/cookie.spec.ts` (novo) e `apps/web/src/features/onboarding/getting-started-card-view.spec.tsx` (novo) | Os unitários. Ficam fora das áreas do `breakdown.json`, ao lado do que testam. |

**A view, pelo frame** (componente `GettingStartedCard`, `442:1499`; frames `463:22141`, `463:22331` e `465:3254`):

- Um `<div className="relative">` com dois filhos: o link e o formulário de fechar. O link não pode conter o botão (conteúdo interativo dentro de `<a>`), então o formulário fica por cima, em posição absoluta no canto do cabeçalho, e o link reserva o lugar dele com um espaço vazio do mesmo tamanho.
- **O link** (`next/link`, `href={gettingStartedPath(next)}`) é o cartão inteiro, como diz a descrição do componente no Figma: borda `border`, fundo `background`, raio `lg` (10px), `py-3 pl-3 pr-2`, coluna com `gap-2`, na largura do rodapé. O nome acessível é só o título (`aria-labelledby` no título) e a descrição, a contagem e o "Falta: …" (`aria-describedby`). Assim o nome não colide com os links "Convidar o time" e "Criar a primeira tarefa" da lista vazia, que os e2e de hoje buscam por nome parcial.
  - Cabeçalho: "Primeiros passos" (14px, medium, `foreground`, `flex-1`), "`<done>` de 3" (12px, `muted-foreground`) e o espaço do botão (`size-11 md:size-7`, `aria-hidden`).
  - Barra: 6px de altura, fundo `muted`, raio `sm`, com o preenchimento `primary` em `${done / 3 * 100}%`; `aria-hidden`, porque a contagem já diz o mesmo.
  - "Falta: <etapa>" (13px, `muted-foreground`), pelo `next`, com os textos da tabela abaixo.
  - Foco: o anel dos botões (`focus-visible:ring-3 ring-ring/50`). Hover: fundo `muted/50`.
- **O formulário de fechar**: `<form action={closeAction}>` absoluto em `top-3 right-2` (o padding do link), com `<input type="hidden" name="organizationId">` e o `Button` `variant="ghost"` `size="icon-sm"`, `type="submit"`, `aria-label="Fechar primeiros passos"`, ícone `XIcon` de 16px. Tamanho: 28px no computador e 44px no celular (`size-11 md:size-7`), pelo `spec.md`, Premissas, Celular, e pela Q-017 ("vale o `spec.md`").
- **Menu recolhido:** o cartão some na faixa de ícones (`group-data-[collapsible=icon]:hidden` no `<div>`), como o rótulo do `Kbd` do `CommandPaletteButton` (`features/command-palette/command-palette-button.tsx`).

**Por que o progresso é lido no layout.** O cartão está em toda página do shell; para o `owner` com etapa faltando, cada página faz as três leituras do `readGettingStartedProgress`, além da lista de organizações que o layout já lê. Quem não é `owner` e quem fechou o cartão não fazem nenhuma (a ordem do `getting-started-card.tsx` acima).

### Estados e larguras que a spec não cobre

| Situação | O que acontece |
|---|---|
| Organização ainda com o nome "Minha organização" (nenhuma etapa feita) | "0 de 3", a barra vazia, "Falta: nomear a organização" (Textos sem fonte), e o link vai a `?step=organization`. |
| Menu recolhido na faixa de ícones | O cartão não aparece; volta ao abrir o menu. O Figma não desenha o menu recolhido com o cartão. |
| Celular (390) | O cartão fica na gaveta do menu, acima do menu da conta, como `465:3254`; o botão de fechar tem 44px. Tocar no cartão abre os primeiros passos, fora do shell. |
| Sem JavaScript | O cartão e o link aparecem; **Fechar** envia o formulário, a página volta já sem o cartão. Com JavaScript, o cartão some sem recarregar. |
| A API não responde a alguma das leituras do progresso | O cartão não aparece; o resto do menu e a página não mudam (contrato da `09`). |
| Sem organização ativa (`none`, `choose`, `unavailable`) ou outro papel | Nenhum cartão. |
| O cookie com um valor que não é a lista de ids (editado à mão, versão futura) | As partes que não são UUID são ignoradas; ao fechar outro cartão, o valor é regravado só com os ids. |
| Mais de 50 organizações fechadas | Ficam as 50 fechadas por último; a mais antiga volta a mostrar o cartão se ainda faltar etapa nela. |
| Uma etapa volta a faltar depois de fechado (nome de volta a "Minha organização", a única tarefa excluída) | Continua fechado (`spec.md`, Domínio e armadilhas). |
| O foco depois de fechar | O botão sai da página com o cartão e o foco volta ao documento, como depois de toda ação que re-renderiza; nada move o foco. |
| O progresso muda por uma ação feita no shell (renomear, convidar, criar tarefa) | O cartão é lido de novo quando a ação renderiza a página de novo ou numa navegação que recarrega o layout; o cenário de cada uma é aberto por `page.goto`. |

## Passos

1. **Ler os frames.** Pelo MCP do Figma (`create_session`; skill `figma:figma-design-to-code` antes de `get_design_context`), com os node ids de `tasks/01-design/report.md`: o componente `GettingStartedCard` (`442:1499`, variantes `done=1` e `done=2`), `shell / getting-started-1 / 1440` (`463:22141`), `shell / getting-started-2 / 1440` (`463:22331`) e `shell / menu-open / 390` (`465:3254`). Ao fim: as medidas do Desenho conferidas (cartão de 96px de altura no computador; o botão de fechar no celular com 44px, como a captura de `465:3254` sugere) e uma diferença entre o frame e este plano voltou ao orquestrador.
2. **Testes de aceitação, falhando.** `apps/web/test/e2e/getting-started-card.e2e-spec.ts`, em 1440 por 900 salvo onde o teste diz outra, `mode: 'serial'`, `setApiState('ok')` e `resetAuth()` no `beforeEach`, como `active-organization-switch.e2e-spec.ts`. Helpers locais, sem mexer no `support.ts`: `card(page)` = `sidebar(page).getByRole('link', { name: 'Primeiros passos', exact: true })`, `closeButton(page)` = `sidebar(page).getByRole('button', { name: 'Fechar primeiros passos' })`, e o `switchTo` de `active-organization-switch.e2e-spec.ts`. O estado padrão da API falsa já é o do CA-67: ana, `owner` da "Acme" (o nome do `FAKE_ORGANIZATION`, que já não é "Minha organização"; o "Acme Ltda" do cenário só importa por isso), sem outro membro, sem convite e sem tarefa. Toda ausência do cartão é afirmada depois de a página carregar (`page.goto`/`page.reload` esperam o `load`, que vem depois do fim do streaming) **e** depois de ver o menu da conta (`accountMenu(page)`) e o `<h1>` (`openTasks(page)`, do `support.ts`, espera a lista além do esqueleto; lição da `04`), e com um "antes" em que ele aparece (Lições, "Cenário de ordenação ou filtro precisa de dados que separem os resultados"). Com o ID no nome:
   - `CA-67`: `signIn`, `/tasks` → `card` visível, com "1 de 3" e "Falta: convidar o time" na descrição acessível (`toHaveAccessibleDescription`) e no texto, `href` `/getting-started?step=invitations`; o cartão acima do botão do menu da conta (`expectBelow(card, accountMenu)`); clicar → URL `/getting-started?step=invitations`.
   - `CA-68`: `invite()` (convite pendente na Acme) → `/tasks` mostra "2 de 3" e "Falta: criar a primeira tarefa" (o frame `463:22331`); depois `createTask({ title: 'Agendar reunião' })`, `page.reload()` → `card` com contagem 0.
   - `CA-69`: `/tasks`, `closeButton` → o `card` some sem recarregar; `page.reload()` → continua sem cartão; o cookie `__Host-Http-getting-started-closed` (`context.cookies()`) tem como valor só o id da Acme, `httpOnly`, `secure`, `sameSite: 'Lax'`, `path: '/'`. Também com `javaScriptEnabled: false` e `signInWithoutJavaScript`: fechar devolve a página sem o cartão, e o `/tasks` aberto de novo continua sem ele.
   - `CA-70`: `createOrganization('Pessoal', [{ email: ANA, role: 'owner' }])`, `signIn` (a Acme fica ativa), fechar o cartão; `switchTo(page, 'Pessoal')` → `card` visível, "1 de 3"; `switchTo(page, 'Acme')` → sem cartão.
   - `CA-71`: antes, ana vê o cartão na Acme; depois `addMember(FAKE_ORGANIZATION.id, BIA, 'admin')`, `signIn(page, BIA)` (outro `context`), `/tasks` sem tarefas → sem cartão.
   - Fora dos cenários, pelo Desenho: `createOrganization('Minha organização', [{ email: ANA, role: 'owner' }])` e `switchTo` → "0 de 3", "Falta: nomear a organização", `href` `?step=organization`; o menu recolhido (`Recolher menu`, como `shell-collapse.e2e-spec.ts`) → cartão oculto, e de novo visível ao abrir; em 390 por 844, com o menu aberto (`Abrir menu`, como `shell-mobile.e2e-spec.ts`), o cartão visível na gaveta (o `dialog` "Menu lateral", o `menuPanel` daquele arquivo, e não o `sidebar(page)`, que no celular não tem a gaveta) e o botão de fechar com 44px de altura e de largura (`boxOf`); o axe (`violationsOf`) sem violações com o cartão em 1440, nos dois temas (`storeTheme`), e na gaveta aberta em 390.

   Ao fim: os testes existem e falham porque o cartão não existe.
3. **Unitários.**
   - `src/lib/session/cookie.spec.ts`: `closedOrganizationsOf` com `undefined`, vazio, um id, vários, um pedaço que não é UUID e um repetido; `withClosedOrganization` acrescenta no fim, não repete (o repetido vai para o fim), descarta o que não é UUID e guarda os 50 últimos com 51.
   - `src/features/onboarding/getting-started-card-view.spec.tsx` (Testing Library): com `done` 0, 1 e 2 e cada `next`, o link de nome "Primeiros passos", a descrição "`<done>` de 3 Falta: …", o `href` de `gettingStartedPath(next)`, a largura da barra; o botão "Fechar primeiros passos" fora do link, num formulário com o `organizationId` escondido.
4. **O cookie.** As constantes e as duas funções em `cookie.ts`. Ao fim: os unitários do cookie passam.
5. **A view.** `getting-started-card-view.tsx`, com os textos de `next` num `Record<GettingStartedStep, string>`. Ao fim: o unitário da view passa.
6. **O cartão, a ação e o layout.** `getting-started-card.tsx`, `actions.ts` e a linha do `layout.tsx`. Ao fim: os testes do passo 2 passam.
7. **Os e2e de hoje.** O cartão aparece em toda página do shell de ana no estado padrão da API falsa; rodar os e2e do web inteiros e corrigir, no teste que quebrou, o que a presença do cartão muda: ordem de Tab entre o menu principal e o menu da conta (`shell-collapse.e2e-spec.ts`, `command-palette.e2e-spec.ts`), um axe com a gaveta aberta (`shell-a11y.e2e-spec.ts`, `shell-mobile.e2e-spec.ts`), uma medida do rodapé do menu (`shell-layout.e2e-spec.ts`), uma busca sem escopo por texto que agora também acha o cartão. A correção é no teste, afirmando o cartão onde ele entra no caminho; o código do cartão não muda para um teste antigo passar. Ao fim: os e2e do web passam inteiros.
8. **Conferir contra os frames.** No build de produção, em 1440 e em 390 (menu aberto), nos dois temas: a tela ao lado de `463:22141`, `463:22331` e `465:3254`, e cada texto igual ao do frame (Lições, "Texto de um quadro do Figma…").
9. **Qualidade e checks.** Os passos de `.mass-spec/context.md`, Passos de qualidade, e os checks da seção Checks, com `E2E_WEB_PORT=3940` e `E2E_FAKE_API_PORT=4940`, as portas livres antes (`ss -ltnp | grep -E ':(3940|4940) '`), `apps/web/.next` apagado e o build forçado, e o `Cached:` lido (Lições).

## Convenções

- As portas dos e2e desta task são 3940 e 4940 (`breakdown.md`, Recursos isolados).
- O cookie só se grava em Server Action ou Route Handler (`apps/web/src/lib/session/active-organization.ts`, comentários de `writeActiveOrganization`; `.mass-spec/context.md`, Descoberta, `breakdown`), e um cookie do web usa o prefixo `__Host-Http-` e os atributos de `SESSION_COOKIE_OPTIONS` (`apps/web/src/lib/session/cookie.ts`).
- O cookie dos primeiros passos guarda só os ids das organizações em que o cartão foi fechado (`spec.md`, Limites, 🚫).
- O arquivo que lê o cookie começa com `import 'server-only'` ([Arquitetura](../../../../docs/web/reference/arquitetura.md#código-só-de-servidor)).
- A raiz de `onboarding` não importa o fluxo `steps/` (`apps/web/.dependency-cruiser.cjs`, `feature-root-not-to-flow`); o layout de `(app)/` compõe o cartão, e uma feature não importa outra (`breakdown.md`, Decisões transversais, Peças compartilhadas).
- O papel é o `role === 'owner'` do `ActiveOrganization`, e não o `canInvite`, que inclui o `admin` (`tasks/09-primeiros-passos/plan.md`, Desenho, Papel da organização ativa).
- A ausência de um elemento num e2e é afirmada depois da página carregada além do esqueleto (`apps/web/test/e2e/support.ts`, `openTasks`; `tasks/04-tarefas-lista/report.md`, Rodadas).

## Textos sem fonte

| Texto | Onde | Proposta |
|---|---|---|
| A etapa Organização que falta | "Falta: …" do cartão com 0 de 3 | "Falta: nomear a organização" (os outros dois, "Falta: convidar o time" e "Falta: criar a primeira tarefa", vêm do CA-67 e de `463:22331`) |

## Decisões para o relatório final

Tomadas pela opção recomendada, sem perguntar (o usuário mandou seguir até concluir a spec):

1. **O cookie** chama-se `__Host-Http-getting-started-closed`, dura 365 dias e guarda até 50 ids, separados por `.`, os fechados por último. O `spec.md` não dá a duração nem o limite.
2. **Fechar sem JavaScript** funciona por formulário (a página volta sem o cartão), em vez de esconder o botão: o `breakdown.md` só tira, sem JavaScript, o "fechar sem recarregar".
3. **O link do cartão** tem como nome acessível só "Primeiros passos", com a contagem e a etapa como descrição, para não repetir o nome dos links da lista vazia.
4. **A barra de progresso** é decorativa (`aria-hidden`), sem o componente `progress` do shadcn: a contagem "N de 3" já diz o mesmo, e nenhum componente novo entra.
5. **Menu recolhido**: o cartão some na faixa de ícones.
6. **O foco depois de fechar** não é movido.

## Ações ⚠️ previstas

- O texto "Falta: nomear a organização", da tabela Textos sem fonte (`spec.md`, Limites: "mudar um texto visível que esta spec ou o Figma não dão").
