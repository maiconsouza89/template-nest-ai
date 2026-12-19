# Plano de 06-toasts

## Desenho

Hoje cada aviso de sucesso de uma página do shell é um `Alert role="status"` com o `CircleCheckIcon`, renderizado no servidor a partir da query (`?notice=…`). Os componentes que o renderizam são sete, e não só os seis arquivos de aviso da task:

| Onde o alerta de sucesso é renderizado hoje | Avisos | Parâmetros que saem da URL |
|---|---|---|
| `features/tasks/detail/task-notice.tsx` (`TaskNotice`) | "Tarefa `<título>` criada"; "Tarefa salva" | `notice`, `title`; `notice` |
| `features/tasks/list/task-list-view.tsx` (`Notice`, com o texto de `task-list-notice.ts`) | "Tarefa `<título>` excluída" | `notice`, `title` |
| `features/organizations/organization-notice.tsx` (`OrganizationNotice`) | os nove de sucesso de `noticeOf()` | `notice` e, conforme o aviso, `email` ou `name` (os caminhos em `src/lib/navigation.ts`) |
| `features/organizations/list/organization-list-view.tsx` (com o texto de `organization-list-notice.ts`) | "Você saiu da `<nome>`"; "`<nome>` foi excluída" | `notice`, `name` |
| `features/account/account-notice.tsx` (`AccountNotice`) | os seis de `noticeOf()` | `notice` |
| `features/invitations/invitation-accepted-notice.tsx` | "Você entrou na `<organização>`" | `notice`, `organization` |
| `features/auth/email-verification/email-verification-status.tsx` | "Email confirmado" | `notice` |

Ficam como estão, com ou sem JavaScript: as recusas (`action-refused` das tarefas e das organizações), o `task-gone`, o "Confirme seu email" do `EmailVerificationStatus` (um estado da conta, não um aviso de sucesso) e os avisos do login (`spec.md`, Premissas, Toasts).

Depois desta task:

```
(app)/layout.tsx
└─ … o shell de hoje …
   <NoticeToaster />            última linha do layout (breakdown.md, Pontos de conflito)

<página>
└─ <NoticeToast message params />   no lugar do <Alert role="status"> de sucesso
   ├─ <noscript><Alert role="status"> o alerta de hoje </Alert></noscript>   só sem JavaScript
   └─ efeito: toast.success(…) e, em seguida, history.replaceState sem `params`
```

| Arquivo | O que muda |
|---|---|
| `apps/web/src/components/ui/sonner.tsx` (novo) | O `sonner` do shadcn, pelo CLI. Duas mudanças à mão, com o comentário do porquê: o `useTheme` vem de `@/lib/theme/use-theme` (`const [theme] = useTheme()`), e não do `next-themes`, que o web não usa (o tema é dele, [Tema](../../../../docs/web/reference/tema.md)); e as classes do frame no `toastOptions.classNames` e no ícone de sucesso (abaixo). |
| `apps/web/src/components/feedback/notice-toaster.tsx` (novo) | `NoticeToaster`, `'use client'`: o `Toaster` de `ui/sonner.tsx` com as opções do app: `duration={5000}`, posição `bottom-right` (a padrão), sem botão de fechar, `hotkey={[]}`, `customAriaLabel="Notificações"` e, abaixo de `md`, o toast mais alto (veja "O toast no celular", abaixo). E a guarda do foco: num `focusin`, e logo depois de um toast aparecer, se a caixa do elemento com foco cruza a de um `[data-sonner-toast]`, `toast.dismiss()`. É o "não cobre o elemento com foco" (`task.md`, Limites; WCAG 2.4.11). |
| `apps/web/src/components/feedback/notice-toast.tsx` (novo) | O `NoticeToast` do contrato, `'use client'`. Renderiza `<noscript>` com o alerta de hoje (`Alert role="status"`, `CircleCheckIcon`, `AlertTitle` com `message`). Com JavaScript, o `<noscript>` não aparece, e um efeito, se a URL de agora (`window.location.search`) ainda tem o `notice`, chama `toast.success(<span role="status">{message}</span>)` e depois tira os `params` da URL por `window.history.replaceState(null, '', …)`, com os outros parâmetros e o `hash` intactos. O efeito depende de `useSearchParams().toString()`, para correr de novo quando o mesmo aviso volta (salvar duas vezes). |
| `apps/web/src/app/(app)/layout.tsx` | Uma linha no fim: `<NoticeToaster />`, depois do `ChooseOrganizationGate`. |
| `apps/web/src/features/tasks/list/task-list-view.tsx` | Só o ramo de sucesso da função `Notice`, que passa a `<NoticeToast message={text} params={['notice', 'title']} />`; o ramo de erro (`task-gone`) e o lugar da função ficam. A `04-tarefas-lista` deixa o bloco `Notice` intacto e no mesmo lugar (`tasks/04-tarefas-lista/plan.md`, Desenho), e a `06` não toca no resto do arquivo: o merge junta duas mudanças em linhas diferentes. |
| `apps/web/src/app/(app)/tasks/[taskId]/page.tsx` e `test/e2e/task-edit.e2e-spec.ts` | A `05-tarefa-detalhe` também os muda (o `TaskNotice` antes das colunas; os seletores da descrição). A `06` não muda a página: o `TaskNotice` continua no lugar que a `05` der, e a mudança fica dentro dele. No `task-edit.e2e-spec.ts`, a `06` muda só as afirmações do aviso "Tarefa salva" e da URL com `notice` (passo 7). |
| Os sete componentes da tabela de cima | O ramo de sucesso troca o `<Alert role="status">…</Alert>` por `<NoticeToast message={…} params={[…]} />`. O texto vem da mesma função de hoje (`noticeOf`, `taskListNoticeOf`, `organizationListNoticeOf`); quem conhece os parâmetros de cada aviso é a mesma função, que passa a devolvê-los junto do texto, ou o componente, quando o aviso é um só. Nenhum texto muda. Os ramos de recusa não mudam. |

**Por que `<noscript>`, e não esconder o alerta depois da hidratação.** Com o alerta visível até o React hidratar, quem tem JavaScript veria o alerta piscar e a página pular quando ele some. O `<noscript>` só aparece sem JavaScript, e o repositório já o usa assim (`features/account/account-no-script.tsx`, `components/image-upload/image-upload-block.tsx`). Numa navegação pelo cliente, como o redirecionamento de uma Server Action, o React não renderiza o conteúdo do `<noscript>`; o efeito mostra o toast.

**Por que `history.replaceState`, e não `router.replace`.** O Next integra o `replaceState` nativo ao router, sem pedir a página de novo ao servidor (`apps/web/node_modules/next/dist/docs/app/getting-started/linking-and-navigating.md`, Native History API). Um `router.replace` leria a API de novo só para tirar o aviso.

**Por que conferir a URL antes do toast.** O efeito pode correr de novo sem um aviso novo: o Strict Mode em desenvolvimento, e a volta pelo histórico, que restaura a árvore em cache com o `NoticeToast`. A URL de agora sem o `notice` quer dizer que este aviso já foi mostrado.

**Toast antes do `Toaster`.** O `sonner` 2.0.8 guarda o toast criado antes de o `Toaster` assinar e o repete ao assinar (`Observer.subscribe`, `node_modules/sonner/dist/index.mjs`, com o comentário "A toast can be created before the `Toaster` had a chance to subscribe"). Por isso a ordem no layout não importa, e o toast criado no efeito aparece: só então o aviso sai da URL, como pede o `spec.md` (Domínio e armadilhas).

**O `role="status"`.** O Sonner anuncia os toasts por uma `<section aria-live="polite">` com nome, mas o `<li>` de cada toast não tem papel (`node_modules/sonner/dist/index.mjs`). O CA-38 pede um elemento com `role="status"`: o texto do toast vai num `<span role="status">`, dentro da região do Sonner. O toast não recebe o foco.

**O toast no celular.** A `04-tarefas-lista`, do mesmo lote, põe "Nova tarefa" abaixo de `md` como botão flutuante de 48px de altura, a 16px da direita e de baixo de `/tasks` (`tasks/04-tarefas-lista/plan.md`, Desenho, Botão flutuante; CA-25). Ele ocupa a faixa de 16 a 64px a partir de baixo, e o toast do Sonner, no mesmo canto, o cobriria: abaixo de 600px, a 16px de baixo; de 600 a 767px, a 24px. Abaixo de `md`, o toast fica a **80px de baixo** (os 64px do botão mais 16px de respiro), em todas as páginas:
- `mobileOffset={{ bottom: 80 }}`, que o Sonner usa abaixo de 600px, com os 16px padrão dos lados;
- `offset={isMobile ? { bottom: 80 } : undefined}` para a faixa de 600 a 767px, com o `useIsMobile()` de `src/hooks/use-mobile.ts`, cujo corte é o `md` (768px). No computador, `undefined` deixa os 24px do frame.

`offset` e `mobileOffset` são as props que o Sonner documenta para a distância até a borda, por lado, e um lado sem valor fica com o padrão (Context7, `/websites/deepwiki_emilkowalski_sonner`, Offset Configuration; `assignOffset` em `dist/index.mjs`). O toast no alto ficou de fora: a prop `position` vale para qualquer largura, e no alto o toast cobriria a barra do celular, com o botão do menu, e o `PageBar` (WCAG 2.4.11). O toast também não muda de lugar conforme a página: o `NoticeToaster` não conhece as páginas, e os 80px valem para todas.

**O visual do frame** (`Toast`, `121:302`, variante `type=success`, `121:290`): a superfície flutuante (`popover`, borda, `radius-lg`, a sombra `shadow/floating`), 356px de largura, 16px de respiro, 8px entre o ícone e o texto, o texto em 14px, peso 500, linha de 20px, e a cor de estado só no ícone de 16px (`text-success`). A 24px da direita e de baixo da janela, o padrão do Sonner no computador. O shadcn já liga `--normal-bg`, `--normal-text` e `--normal-border` ao `popover`, ao `popover-foreground` e à `border`; o que faltar vai nas classes do `toastOptions`.

**Estados e larguras que o `spec.md` não cobre**

| Caso | Como fica | Fonte |
|---|---|---|
| Celular (abaixo de 600px) | O toast na largura da tela menos 16px de cada lado (o padrão do Sonner), a 80px de baixo, acima do botão flutuante da `04`. Não há frame de toast no celular. | `sonner` 2.0.8, `mobileOffset`; "O toast no celular", acima |
| De 600 a 767px | O toast de 356px, a 24px da direita e a 80px de baixo. | "O toast no celular", acima |
| Texto longo, como "Convite enviado para `<email longo>`" | Quebra em mais linhas dentro dos 356px, sem cortar (`[word-break:break-word]` do frame). | Frame `121:290` |
| Ponteiro ou foco sobre o toast | O Sonner pausa a contagem; ela volta ao sair. | `sonner` |
| `prefers-reduced-motion: reduce` | Sem animação de entrada nem de saída: o CSS do Sonner zera `transition` e `animation` de `[data-sonner-toast]`. | `sonner` 2.0.8, `dist/index.mjs` |
| Tema Escuro | As cores do `popover` no escuro, como o frame com o modo Dark. | Frame `454:17131` |
| O mesmo aviso duas vezes seguidas (salvar o nome duas vezes) | Um toast a cada vez. | Desenho acima |

## Passos

1. **Ler os frames.** Pelo MCP do Figma (`create_session`; skill `figma:figma-design-to-code` antes de `get_design_context`): `tasks / toast / 1440` (`454:17131`) e o componente `Toast` (`121:302`, variante `121:290`); para conferir o mesmo toast com outros textos, `task-detail / saved / 1440` (`480:69242`), `organization-general / saved / 1440` (`480:35316`), `organizations-list / deleted / 1440` (`480:27906`) e `account-profile / removed / 1440` (`480:34621`). Ao fim: as medidas estão anotadas, e uma diferença entre o frame e este plano voltou ao orquestrador.
2. **Testes de aceitação, falhando.** `apps/web/test/e2e/toasts.e2e-spec.ts`, com o ID no nome de cada teste. Um helper `noticeToast(page, text)`, o `[data-sonner-toast]` com o texto, vai no fim de `test/e2e/support.ts` (`breakdown.md`, Pontos de conflito, `apps/web/test/e2e/`).
   - `CA-38`: criar "Agendar reunião" pelo formulário de `/tasks/new`; o toast "Tarefa Agendar reunião criada" visível, com um `role="status"` dentro, e a caixa dele a 24px da direita e de baixo da janela de 1440 por 900; a URL é `/tasks/<id>`, sem `notice` nem `title`; o conteúdo da página não tem o alerta.
   - `CA-39`: com o ponteiro fora do toast, ele continua visível depois de 4 s e some antes de 6,5 s. Assim o teste separa os 5 s dos 4 s padrão do Sonner (Lições, "Cenário de ordenação ou filtro precisa de dados que separem os resultados").
   - `CA-40`: depois do toast, `page.reload()`; nenhum `[data-sonner-toast]` e nenhum texto "Tarefa Agendar reunião criada" na página.
   - `CA-41`, como o orquestrador o reescreve no `spec.md` (opção (a) da dúvida 1): "Dado o navegador sem JavaScript, quando a conta salva o nome em /account, a aba mostra o aviso 'Perfil salvo' no conteúdo, como hoje". Com `javaScriptEnabled: false`, entrar e salvar o nome em `/account`, como faz `account-profile.e2e-spec.ts` ("shows the area, and saves the name"); "Perfil salvo" visível no conteúdo, nenhum `[data-sonner-toast]`, e a URL ainda em `/account?notice=profile-saved`.
   - `CA-42`: com JavaScript, `/tasks/<id>?notice=action-refused&problem=email_unverified` e `/tasks?notice=task-gone`; o alerta no conteúdo (`main(page).getByRole('alert')`, como o `visibleAlert` local de `task-delete.e2e-spec.ts`), nenhum `[data-sonner-toast]`, e a URL com o `notice`.
   - Fora dos cenários, pelos Limites da task:
     - salvar o nome da organização duas vezes mostra o toast "Organização salva" duas vezes, e os outros parâmetros da URL ficam (um aviso numa aba com busca);
     - com `page.emulateMedia({ reducedMotion: 'reduce' })`, o toast com `transition-duration` e `animation-name` zerados;
     - um elemento com foco sob o toast fecha o toast (um botão posto no canto inferior direito por `page.evaluate`, e `focus()`);
     - **o toast não cobre o botão flutuante**, a 390×844 e a 700×900, com `/tasks?notice=task-deleted&title=Escrever%20o%20relat%C3%B3rio` numa organização com tarefas. O teste afirma três coisas: a borda de baixo do toast a 80px da de baixo da janela; a caixa do toast sem cruzar a do link "Nova tarefa" visível; e, quando esse link é `position: fixed` (o botão flutuante), a borda de baixo do toast pelo menos 16px acima da de cima dele. Até o merge da `04`, o link visível no celular é o da linha de ações, no alto, e só as duas primeiras valem. No merge da `06`, a `04` já está integrada (ordem 04, 05, 06), e a terceira passa a valer sem mudar o teste;
     - o axe sem violações com o toast na tela, nos dois temas.

   Ao fim: os testes existem e falham porque o toast não existe.
3. **Unitários.**
   - `components/feedback/notice-toast.spec.tsx`, com o `toast` do `sonner` simulado: com o `notice` na URL, chama `toast.success` uma vez e tira só os `params`, deixando os outros parâmetros; sem o `notice` na URL, não chama nada; o HTML do servidor (`renderToString`) tem o alerta com `role="status"` dentro de `<noscript>`.
   - `components/feedback/notice-toaster.spec.tsx`: a guarda do foco chama `toast.dismiss()` quando as caixas se cruzam e não chama quando não se cruzam (caixas simuladas: o jsdom não faz layout).
   - Ajustar os testes de hoje que procuram o alerta de sucesso renderizado no cliente, porque ele passa para dentro do `<noscript>`: `task-notice.spec.tsx`, `organization-notice.spec.tsx`, `account-notice.spec.tsx`, `task-list-view.spec.tsx` e `organization-list-view.spec.tsx`. Passam a afirmar o `NoticeToast` com o texto e os `params`; os casos de recusa ficam como estão. Os `*-notice.spec.ts` das funções de texto só mudam se a função passar a devolver os parâmetros.
4. **O `Toaster`.** De `apps/web/`: `pnpm dlx shadcn@latest add sonner` e `pnpm format`. O CLI acrescenta `sonner` e `next-themes` ao `package.json`; troque o `useTheme` (Desenho) e tire o `next-themes` com `pnpm --filter web remove next-themes`. Depois, o `NoticeToaster` e a linha no `(app)/layout.tsx`. Ao fim: o `package.json` tem o `sonner` e não tem o `next-themes`, e o unitário do `NoticeToaster` passa.
5. **O `NoticeToast`.** O componente. Ao fim: o unitário do passo 3 passa.
6. **Os sete avisos.** Um por vez, pela tabela do Desenho. Ao fim: CA-38 a CA-42 e os testes extras do passo 2 passam.
7. **Os e2e de hoje.** Corrigir, no mesmo commit, os que a mudança quebra. Com JavaScript, o texto passa do conteúdo para o toast, e a URL perde o `notice` logo depois de chegar: um `toHaveURL(…?notice=…)` com JavaScript fica instável e passa a afirmar o caminho sem a query, depois do toast. São os arquivos que afirmam um aviso de sucesso: `account-danger`, `account-photo`, `account-profile`, `account-security`, `active-organization-changes`, `invitations`, `organization-create`, `organization-delete`, `organization-invitations`, `organization-leave`, `organization-logo`, `organization-members`, `organization-rename`, `organization-transfer`, `organizations-list`, `sign-up`, `sign-up-from-invitation`, `task-create`, `task-delete` e `task-edit` (`.e2e-spec.ts`). Os testes sem JavaScript continuam vendo o alerta, e os do login (`auth`, `password-reset`) não mudam. "shows the title of the notice as text", em `task-delete`, passa a olhar o texto no toast. Ao fim: os e2e do web passam inteiros.
8. **Conferir contra o frame.** No build de produção, em 1440, nos dois temas: o toast de `/tasks/<id>?notice=task-created&title=Agendar%20reuni%C3%A3o` ao lado do frame `454:17131`; e em 390, o toast na largura da tela, a 80px de baixo, acima do botão flutuante de `/tasks`.
9. **Passos de qualidade e checks.** `/simplify`, `/code-review` e os checks do `.mass-spec/context.md`, seção Checks, com `E2E_WEB_PORT=3936 E2E_FAKE_API_PORT=4936` no `pnpm test:e2e`, o `apps/web/.next` apagado e o build forçado antes (Lições, "Os e2e do web exigem o build do commit e as portas livres").

## Convenções

- As portas dos e2e desta task são 3936 e 4936 (`breakdown.md`, Recursos isolados).
- As mudanças à mão em `components/ui/sonner.tsx` são as do Desenho, cada uma com o comentário do porquê; o resto do arquivo é do CLI (`breakdown.md`, Pontos de conflito, `apps/web/src/components/ui/`; [Componentes](../../../../docs/web/reference/componentes.md#o-que-o-template-mudou)).
- O que o `NoticeToast` e o `NoticeToaster` usam não pode vir de `src/features/` (`apps/web/.dependency-cruiser.cjs`, `components-not-to-features-or-app`).
- Os nomes e os caminhos dos avisos continuam em `src/lib/navigation.ts`, sem mudar (`docs/web/reference/arquitetura.md`, Caminhos com aviso ou com token).
- O texto de cada aviso não muda, e os avisos do login ficam na página (`task.md`, Limites).
- Os erros de formulário continuam no formulário, e nunca num toast ([Componentes](../../../../docs/web/reference/componentes.md#erros-de-formulário); `tasks/01-design/plan.md`, Convenções).
- Um único `Toaster` no app, montado pelo layout do shell (`contract.md`, Expõe).
- O corte do celular é o `md` (768px) de `src/hooks/use-mobile.ts` (`useIsMobile`), o mesmo do shell, e não os 600px do Sonner ([Shell](../../../../docs/web/reference/shell.md), Celular).
- Nos arquivos que a `04` e a `05` também mudam (`task-list-view.tsx`, `tasks/[taskId]/page.tsx`, `task-edit.e2e-spec.ts`), só o que é do aviso (`breakdown.md`, Pontos de conflito, "Os avisos das features").

## Textos sem fonte

| Texto | Onde | Proposta |
|---|---|---|
| O nome acessível da região dos toasts | `customAriaLabel` do `Toaster` (sem ele, o Sonner diz "Notifications alt+T") | "Notificações" |

## Dúvidas para o gate

1. **O CA-41 não tem como acontecer hoje.** Sem JavaScript, `/tasks/new` pede para ligá-lo e não cria a tarefa, e `/tasks/<id>` também (`(app)/tasks/[taskId]/page.tsx`: a tarefa vem por streaming, com o `<noscript>` "Para ver e gerir as tarefas…"). O "como hoje" do cenário não existe. Sem JavaScript, os avisos de sucesso aparecem hoje só nas rotas bloqueantes: as abas da conta e as da organização.
   - (a) **Recomendada, e a escolhida pelo orquestrador:** reescrever o CA-41 com um aviso que aparece sem JavaScript hoje: "Dado o navegador sem JavaScript, quando a conta salva o nome em /account, a aba mostra o aviso 'Perfil salvo' no conteúdo, como hoje".
   - (b) Manter o texto e testar só que a página da tarefa com `?notice=task-created` sem JavaScript mostra o pedido de JavaScript, sem toast. O teste não mostraria o aviso que o cenário promete.

## Ações ⚠️ previstas

- Acrescentar a dependência `sonner` (2.0.8), que entra com o componente `sonner` do shadcn/ui. O `next-themes`, que o CLI também acrescenta, sai.
- Mudar à mão o `components/ui/sonner.tsx`: o tema do web no lugar do `next-themes` e as classes do frame.
- Com JavaScript, tirar da página os alertas de sucesso dos sete componentes da tabela do Desenho, que passam a toast; sem JavaScript, ficam (`spec.md`, Premissas, Toasts).
- Desligar o atalho `Alt+T` do Sonner (`hotkey={[]}`), que leva o foco aos toasts: os atalhos do app são os da paleta (`spec.md`, Premissas, Paleta ⌘K e atalhos), e o toast não tem ação.
