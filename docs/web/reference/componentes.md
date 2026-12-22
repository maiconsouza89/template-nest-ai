# Componentes do web

Referência dos componentes de interface do web: de onde vêm, onde ficam, como entra um novo e o padrão de erros dos formulários. O porquê da escolha está no [ADR 0020](../../adr/0020-usar-shadcn-ui-com-base-ui-nos-componentes-do-web.md).

## shadcn/ui

Os componentes vêm do [shadcn/ui](https://ui.shadcn.com), sobre o [Base UI](https://base-ui.com). A CLI copia o código para o app: ele é do repositório, e o lint, o Prettier e as regras de arquitetura valem para ele.

| Item | Onde |
|---|---|
| Componentes | `apps/web/src/components/ui/` |
| Configuração da CLI | `apps/web/components.json`: estilo `base-nova`, cor base `neutral`, ícones do `lucide-react` |
| Tokens de cor, raio e fonte | `apps/web/src/app/globals.css`, em variáveis CSS (`--primary`, `--destructive`, `--radius`, `--font-sans`), com os valores do Figma; veja [Tema](tema.md#tokens-e-o-figma) |
| Hooks | `apps/web/src/hooks/`: o `use-mobile.ts`, que veio com o `Sidebar`, e o `use-hydrated.ts`, do template, que diz se o React já hidratou a página (`false` no HTML do servidor), para o que só funciona com JavaScript não aparecer sem ele |
| Junção de classes | `cn()`, do pacote `cn`, importado direto pelos componentes |

Para o agente, a skill `shadcn`, em `.claude/skills/`, traz as regras de uso dos componentes e da CLI, e o MCP `shadcn`, do `.mcp.json` da raiz, busca, mostra e instala componentes do registro; veja [Monorepo](../../reference/monorepo.md).

Os que existem hoje: `Alert`, `AlertDialog`, `Avatar`, `Badge`, `Breadcrumb`, `Button`, `Calendar`, `Card`, `Command`, `Dialog`, `DropdownMenu`, `Empty`, `Field`, `Input`, `InputGroup`, `Kbd`, `Label`, `NativeSelect`, `Popover`, `Select`, `Separator`, `Sheet`, `Sidebar`, `Skeleton`, `Slider`, `Sonner` (o `Toaster`), `Spinner`, `Table`, `Tabs`, `Textarea` e `Tooltip`. O `Label` e o `Separator` entraram como dependências do `Field`. O `Dialog` é o modal da [organização ativa](organizacao-ativa.md) e os [diálogos](organizacoes.md#diálogos) da área de uma organização, e o `DropdownMenu`, o seletor de organização, o menu da conta e o menu "⋯" das linhas de membros e de convites. O `Sidebar` é o menu lateral do [shell](shell.md), e trouxe o `Sheet`, o painel do celular, o `Skeleton` e o `Tooltip`; o `Avatar` mostra a foto ou as letras de uma pessoa e o logo ou as letras de uma organização, pelas peças de [`identity/`](#pessoas-e-organizações). O `Slider` é o controle de zoom do [diálogo de recorte](#envio-de-imagem). O `Textarea` é o controle do `FormTextarea`. O `NativeSelect`, o `<select>` do navegador, e o `Tabs` não têm uso hoje.

Os que entraram com o layout do redesign:

| Componente | Onde é usado | Dependência |
|---|---|---|
| `Breadcrumb` | O breadcrumb da [barra da página](#barra-e-corpo-da-página). | — |
| `Sonner` | O `Toaster`, a região dos [toasts](#toast). | `sonner` |
| `Command` | A [paleta de comandos](shell.md#paleta-de-comandos). O `CommandDialog` abre no `Dialog` do template, do Base UI. | `cmdk`, que traz como dependências dele `@radix-ui/react-dialog`, `react-primitive`, `react-id` e `react-compose-refs`, para o `Command.Dialog` dele, que o web não usa |
| `Kbd` | As teclas do botão da paleta, das opções dela, do rodapé dela e da lista de atalhos. | — |

Os que entraram com as [páginas de tarefas](tarefas.md), e onde as de [organizações](organizacoes.md) também os usam:

| Componente | Onde é usado |
|---|---|
| `Table` | As tabelas das listas de tarefas, de organizações, de membros e de convites, e as linhas do Skeleton das duas primeiras. |
| `InputGroup` | O campo da busca, com o ícone, na lista de tarefas e na aba Membros, e o campo de senha com o botão de [mostrar a senha](#mostrar-a-senha). |
| `Empty` | Os estados vazios: "Nenhuma tarefa ainda", "Nenhuma tarefa encontrada", "Você não participa de nenhuma organização", "Nenhum membro encontrado", "Nenhum convite pendente" e "Organização não encontrada". |
| `Select` | Os campos Status e Responsável das tarefas, e Papel e Novo proprietário das organizações, pelo [`FieldSelect`](#erros-de-formulário). |
| `Popover` e `Calendar` | O dia do campo Prazo, pelo `DueField` da feature. O `Calendar` trouxe a dependência `react-day-picker`; o `DueField` usa também o `date-fns`, para formatar e ler o dia. |
| `AlertDialog` | O [diálogo de alerta](#confirmação) que confirma a exclusão de uma tarefa, a remoção de um membro, o cancelamento de um convite e a saída de uma organização. |

O `Table`, o `Tabs`, o `InputGroup`, o `Empty` e o `Calendar` estão como a CLI os gerou, salvo a formatação. O visual da tabela de tarefas, numa caixa de borda arredondada, com o cabeçalho no fundo `muted`, linhas de 48px e a linha inteira clicável, fica no `className` da `TaskTable`, e não em `table.tsx`.

### O que o template mudou

Um `pnpm dlx shadcn@latest add <componente> --overwrite` desfaz o que está nesta lista. Ao atualizar um destes, refaça a mudança e revise o diff. As mudanças nos arquivos de `ui/` têm um comentário que diz o porquê.

| Arquivo | Mudança | Por quê |
|---|---|---|
| `button.tsx` | Na variante `default`, `hover:bg-primary/90`, e não os 80% da CLI | Com os 80%, o texto do botão primário em hover fica em 4,15:1 no tema Claro, abaixo do AA; com os 90%, 5,14:1 no Claro e 6,28:1 no Escuro. |
| `button.tsx` | Na variante `destructive`, no tema Escuro, o texto em hover 35% mais perto do `foreground` (`dark:hover:text-[color-mix(in_oklch,var(--destructive),var(--foreground)_35%)]`) | Com o preenchimento de 30% do hover, o texto ficava abaixo do AA sobre um cartão (3,89:1) e sobre um diálogo (3,48:1); com o texto mais claro, 4,9:1 sobre o diálogo. Vale para todo botão destrutivo: os das Zonas de perigo da conta e das organizações e o de excluir uma tarefa. |
| `button.tsx` | O `buttonVariants` passa as classes pelo `cn()`, como o `Button` já fazia | Sem a fusão, um link com a cara de botão (`buttonVariants({ variant: 'outline' })`) ficava com a `border-transparent` da base e a `border-border` da variante, e a primeira vinha depois no CSS: no tema Claro, **Editar**, **Cancelar** da edição da tarefa e o link da organização não encontrada ficavam sem borda. |
| `globals.css` | Os tokens do preset trocados pelos do Figma, nos dois temas, e a variante `dark` própria | O web segue o Figma, e o tema Sistema é CSS; veja [Tema](tema.md). |
| `layout.tsx` da raiz | A Geist e a Geist Mono por `next/font/google`, que baixa os arquivos no build e os serve do próprio web, sem pedido do navegador ao Google | As fontes do Figma. O `next build` precisa de rede para baixá-las. |
| `spinner.tsx` | `aria-label="Carregando"` | Texto em pt-BR. |
| `avatar.tsx` | O tamanho `xl`, de 64px (`data-[size=xl]:size-16`), com as letras em `text-xl` e `font-semibold` | O avatar grande do [bloco do envio](#envio-de-imagem) da foto e do logo; a CLI só traz `sm`, `default` e `lg`. |
| `dialog.tsx` | O botão de fechar com "Fechar", no canto e no `DialogFooter` | Texto em pt-BR. |
| `dialog.tsx` | O `DialogContent` centralizado pelas margens (`fixed inset-0 m-auto h-fit`), e não pelo `translate` da CLI (`top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2`) | Um `transform` faz do diálogo o bloco de referência da lista `position: fixed` de um `Select` dentro dele, e a lista abre longe do campo. É o caso dos campos Papel e Novo proprietário. Com a mudança, um diálogo mais alto que a janela transborda só para baixo; nenhum de hoje chega perto disso. |
| `dropdown-menu.tsx` | A prop `container` no `DropdownMenuContent`, repassada ao `Portal` do Base UI: o elemento dentro do qual o menu abre | Sem ela, o menu abre no `<body>`, fora de todo landmark, e o axe acusa conteúdo fora de landmark. O seletor de organização e o menu da conta passam um elemento do menu lateral, e o submenu **Tema** recebe o mesmo, pelo `DropdownMenuSubContent`, que repassa as props ao `DropdownMenuContent`. Os menus "⋯" das linhas de membros e de convites passam um elemento do `<main>`, fora da tabela, que os cortaria. |
| `tooltip.tsx` | A prop `container` no `TooltipContent`, repassada ao `Portal` | O mesmo motivo. Os tooltips da navegação abrem dentro da `nav`, o do botão de recolher o menu, num elemento em volta dele, o do botão da paleta, no item do menu lateral, o do botão sobre o avatar do cabeçalho, na célula do avatar, e o de uma [pessoa](#pessoas-e-organizações), dentro do `<main>`. |
| `select.tsx` | A prop `container` no `SelectContent`, repassada ao `Portal` | O mesmo motivo. A lista de um `FieldSelect` abre dentro do próprio campo, também quando o campo está num diálogo. |
| `popover.tsx` | A prop `container` no `PopoverContent`, repassada ao `Portal` | O mesmo motivo. O calendário do campo Prazo abre dentro do próprio campo. |
| `alert-dialog.tsx` | O `AlertDialogFooter` sem preenchimento: saiu o fundo `muted` da CLI | É o frame do Figma, e o fundo `muted` escurecia o texto de uma ação destrutiva abaixo do contraste AA. |
| `alert-dialog.tsx` | No `AlertDialogAction` com `variant="destructive"`, `dark:bg-destructive/10` | No tema Escuro, os 20% do `Button`, sobre o fundo do diálogo, deixam o texto abaixo do AA; os 10% são os do frame. |
| `alert-dialog.tsx` | O `AlertDialogContent` centralizado pelas margens, como o `DialogContent` | Para os dois diálogos ficarem iguais. Nenhum diálogo de alerta tem um `Select` hoje; um que passe a ter não abre a lista deslocada. |
| `field.tsx` | No `Field`, no celular, o controle com 44px de altura: o `input`, o grupo em volta de um (`input-group`), o botão de um `Select` e o de uma data (`popover-trigger`) | Os controles das páginas do shell têm pelo menos 44px no celular. O `Field` envolve todo campo, de página ou de diálogo: é a regra num lugar só. No computador, as alturas da CLI. |
| `dialog.tsx`, `alert-dialog.tsx` | No `DialogFooter` e no `AlertDialogFooter`, no celular, cada botão e cada link com 44px de altura | Pelo mesmo motivo, nos botões de todo diálogo. |
| `dialog.tsx` | No botão de fechar do canto, no celular, uma área de toque de 44px em volta dos 28px (`after:-inset-[9px]`, contado da caixa de dentro da borda) | O botão continua com o tamanho do Figma, e o toque o alcança como o dos outros controles. |
| `dropdown-menu.tsx` | No `DropdownMenuContent`, no celular, cada item com pelo menos 44px de altura, também num submenu | Os itens dos menus são controles do shell: o menu da conta, o de ordenação, o de um membro, o de um convite e o da foto. |
| `select.tsx` | No `SelectContent`, no celular, cada opção com pelo menos 44px de altura | Pelo mesmo motivo, nas opções de um `Select`. |
| `calendar.tsx` | No celular, `--cell-size` de 44px: os dias e as setas do mês | Pelo mesmo motivo; os sete dias cabem nos 390px. |
| `sidebar.tsx` | No `SidebarMenuButton` de tamanho `default`, 44px de altura no celular | Os itens do menu lateral, na gaveta do celular. |
| `empty.tsx` | No `EmptyContent`, no celular, cada botão e cada link com 44px de altura | As ações de um estado vazio, como **Limpar busca** e **Ver suas organizações**. |
| `alert.tsx` | No `Alert`, no celular, 44px de altura para cada link de uma lista no alerta: a lista dos erros de um formulário, as organizações de que a conta é a única proprietária | Pelo mesmo motivo. O link sozinho numa linha, como **Ir para a conta**, leva o `ALERT_LINK`, de `src/components/feedback/alert-link.ts`; o que fica dentro da frase do alerta fica na linha do texto (WCAG 2.5.8). |
| `slider.tsx` | No celular, o `Control` com 44px de altura em volta do traço de 4px, e o polegar com um toque de 44px em volta dos 12px (`after:-inset-[17px]`); o `Control` ganha `data-slot="slider-control"` | O zoom dos diálogos de recorte: o toque no traço e no polegar com 44px, sem mudar o desenho. O teclado e o arrasto continuam iguais. |
| `sheet.tsx` | O botão de fechar com "Fechar" | Texto em pt-BR. |
| `sidebar.tsx` | Os textos em pt-BR: o título do painel do celular, "Menu lateral", a descrição, "A navegação do app.", e o nome do `SidebarTrigger` e do `SidebarRail`, "Recolher ou abrir o menu lateral" | Texto em pt-BR. |
| `sidebar.tsx` | O cookie `sidebar_state` com validade de 1 ano, e não de 7 dias, e com `SameSite=Lax` | O estado recolhido é uma preferência lembrada entre visitas; veja [Shell](shell.md#o-estado-lembrado). |
| `sidebar.tsx` | `suppressHydrationWarning` no elemento `[data-slot="sidebar"]` do computador | O script inline muda os atributos dele antes de o React hidratar. |
| `sidebar.tsx` | A prop `stateScript` do `Sidebar`, renderizada como primeiro filho do menu do computador | O script que recolhe o menu precisa rodar antes de o navegador analisar o conteúdo dele. Sem a prop, uma rede lenta pinta o menu aberto e anima até recolhido. |
| `sidebar.tsx` | Na variante `inset`, o fundo do invólucro é o token `--shell-frame` (`has-data-[variant=inset]:bg-shell-frame`), e não o `bg-sidebar` da CLI | A [moldura](shell.md#moldura-e-painel) do shell tem cor própria em cada tema; veja [Tema](tema.md#moldura-e-painel). |
| `sidebar.tsx` | Na variante `inset`, o `[data-slot="sidebar-inner"]` sem cor própria (`group-data-[variant=inset]:bg-transparent`) | O menu lateral fica sobre a cor da moldura, atrás dele. |
| `breadcrumb.tsx` | O nome da navegação, "Trilha de navegação", e o texto de leitor de tela do `BreadcrumbEllipsis`, "Mais" | Texto em pt-BR. |
| `sonner.tsx` | O tema vem do `useTheme()` do web, de `src/lib/theme/use-theme.ts`, e não do `next-themes` | O web não usa o `next-themes`; veja [Tema](tema.md). |
| `sonner.tsx` | `font-sans!` no `className` do `Toaster` | A fonte do app, e não a do sistema, que o Sonner põe. Os estilos dele não estão numa camada e ganham das utilities sem o `!`. |
| `sonner.tsx` | O ícone de sucesso na cor `text-success`, só ele | O frame `Toast` do Figma põe a cor do estado só no ícone. |
| `sonner.tsx` | Em `toastOptions.classNames`, 8px entre o ícone e o texto, o texto em 14px, peso 500 e linha de 20px, e a sombra `shadow/floating` do Figma, todos com `!` | O frame `Toast`. |
| `command.tsx` | O título e a descrição padrão do `CommandDialog` em pt-BR: "Paleta de comandos" e "Busque uma tarefa, vá a uma página ou execute uma ação." | Texto em pt-BR. |
| `command.tsx` | O título e a descrição dentro do popup do diálogo, só para leitores de tela (`DialogHeader` com `sr-only`) | Fora do popup, onde o diálogo é renderizado, seriam conteúdo fora de todo landmark. |
| `command.tsx` | O `CommandInput` numa linha de 56px sobre a lista, com o ícone de busca à esquerda e o texto de 16px, no lugar do `InputGroup` pequeno da CLI | O `CommandPalette` do Figma (`446:2155`). |
| `command.tsx` | O `CommandItem` sem o ícone de check no fim | A CLI o esconde, salvo num `data-checked` que nenhuma opção tem. |
| `command.tsx` | A prop `finalFocus` no `CommandDialog`, repassada ao `DialogContent` | Para onde vai o foco ao fechar: a paleta aberta por atalho não tem gatilho para onde voltar; veja [Paleta de comandos](shell.md#paleta-de-comandos). |
| `kbd.tsx` | Na Geist Mono, com borda e sem fundo | O `Kbd` do Figma (`442:1438`). |
| `hooks/use-mobile.ts` | A janela lida com `useSyncExternalStore`, e não num efeito, e a media query exportada em `MOBILE_QUERY` | A regra `react-hooks/set-state-in-effect` do lint reprova a versão da CLI; o script inline do menu lateral lê a mesma media query. |

## Adicionar um componente

A partir de `apps/web/`:

```bash
pnpm dlx shadcn@latest add dialog
```

- O arquivo entra em `src/components/ui/`. Rode `pnpm format` depois: a CLI não segue o Prettier do repositório.
- Revise o diff como código seu. Texto visível e `aria-label` ficam em pt-BR.
- Um componente entra quando uma tela pede, e não antes.
- Atualizar um componente é rodar o mesmo comando com `--overwrite` e revisar o diff: nada chega sozinho.

Um componente próprio que não conhece o domínio fica em `src/components/`, fora de `ui/`, desde o primeiro uso, como os de `form/`. Um que conhece fica na feature.

## Pessoas e organizações

`apps/web/src/components/identity/` tem como uma pessoa e uma organização aparecem em qualquer página. As features `tasks`, `organizations`, `active-organization`, `account` e `auth` as mostram e não se importam: por isso as peças ficam em `components/`.

| Arquivo | O que tem | Quem usa |
|---|---|---|
| `person.tsx` | `Person`: o avatar de duas letras, o nome em cima e o email embaixo, menor. Sem nome, "Sem nome" em cinza no lugar dele, nunca o email. As duas linhas são cortadas com reticências quando não cabem e aparecem inteiras num tooltip. Sem pessoa (`null`), mostra só o texto de `empty`: "Conta excluída", por padrão, ou "Sem responsável". Exporta também `useMainContainer()`, o `<main>` em volta de um elemento, onde um tooltip abre, e `PersonTooltipLines`, o nome e o email inteiros de um tooltip. | O responsável e o autor de uma [tarefa](tarefas.md#pessoas), o membro de uma organização e quem enviou um convite. O autor da lista de tarefas, só com o avatar, usa as duas peças exportadas. |
| `person-account.ts` | O tipo `PersonAccount`, `{ email, name, photoUrl? }`, com `name` `null` para uma conta sem nome e `photoUrl`, a URL da foto, `null` ou ausente sem ela; `personName()`, que devolve o nome ou "Sem nome"; e `DELETED_ACCOUNT`, "Conta excluída". | As peças desta pasta e o [menu da conta](shell.md#menu-da-conta). |
| `person-initials.ts` | `personInitials()`: as duas letras do avatar, em maiúsculas. | O `PersonAvatar`. |
| `person-avatar.tsx` | `PersonAvatar`: a foto da conta, ou as duas letras, num círculo. | O `Person`, o botão do menu da conta, o autor e o responsável da lista de tarefas e o cabeçalho da [área da conta](paginas-de-conta.md#foto-da-conta), com o bloco da foto. |
| `person-option.ts` | `personOption()`: a escolha de uma conta num campo de pessoas, com o nome, ou "Sem nome", como `label` e o email como `description`. | Os campos [Responsável](tarefas.md#pessoas) e Novo proprietário, pelo [`FieldSelect`](#erros-de-formulário). |
| `organization-avatar.tsx` | `OrganizationAvatar`: o logo da organização, ou as duas primeiras letras do nome, em maiúsculas, num quadrado de cantos arredondados; e `organizationInitials(name)`, que as calcula por code point, sem cortar um emoji ao meio. Recebe `organization`, `{ name, logoUrl? }`. | O [seletor de organização](organizacao-ativa.md#seletor-de-organização), o cabeçalho da área de uma organização, com o bloco do logo na [aba Geral](organizacoes.md#logo-da-organização), e a lista de organizações. |

As letras do avatar de uma pessoa:

| A conta | Letras | Exemplo |
|---|---|---|
| Nome de duas palavras ou mais | A inicial da primeira e a da última palavra | "Ana Souza" dá "AS"; "Ana Maria Souza", "AS" |
| Nome de uma palavra | As duas primeiras letras dela | "Ana" dá "AN" |
| Sem nome | As duas primeiras letras do email | `bia@example.com` dá "BI" |

O `Person` tem dois tamanhos e dois encaixes:

| Prop | O que faz |
|---|---|
| `size` | `default`, numa linha de tabela, num cartão ou num resumo; `lg`, com o nome no tamanho de um título, que nenhuma página usa hoje. |
| `email` | `false` mostra só a linha do nome, e o email continua no tooltip, como o Responsável da tabela de tarefas. O padrão é `true`. |
| `nameEnd` e `emailEnd` | O que vai ao fim da linha do nome e da linha do email, como um selo. Nenhuma página os usa hoje: o "Você" da aba Membros fica ao lado do `Person`, pelo `MemberPerson`. |
| `empty` | O texto de quando não há pessoa. |

- **O avatar da organização é quadrado, de cantos arredondados, em todo lugar**; o da pessoa é redondo. Nos frames do Figma do cabeçalho da área e da lista de organizações ele aparece redondo: é uma diferença aceita, a acertar no Figma.
- **O avatar mostra a imagem quando há uma, e as letras quando não.** A foto e o logo vêm pelo `AvatarImage` do shadcn/ui, um `<img>` simples com a URL do bucket, sem o otimizador do `next/image` e sem passar pelo servidor do web. Enquanto a imagem carrega, e quando ela não carrega, como uma URL quebrada ou o bucket fora do ar, o `AvatarFallback` mostra as letras.
- **O logo fica sobre o fundo `muted`**, o mesmo das letras: um logo pode ser transparente em volta.
- **Os dois avatares são decorativos** (`aria-hidden`), e a imagem tem o texto alternativo vazio (`alt=""`): repetem o nome ou o email, que está ao lado e é o que um leitor de tela lê. O texto alternativo nunca traz o nome nem o email.
- **As duas linhas da pessoa são texto, e não um botão**, com `tabIndex={0}`, para o Tab chegar a elas e abrir o tooltip, que traz o nome, quando há, e o email, inteiros. O tooltip abre dentro do `<main>` da página, pela prop `container` do [`TooltipContent`](#o-que-o-template-mudou).
- **"Sem nome" nunca dá lugar ao email:** duas contas sem nome se distinguem pelo email, na linha de baixo.
- **Num campo de pessoas, a cor é a do texto.** Na lista de um `FieldSelect`, cada opção tem o nome e, embaixo, o email, menor e em cinza; no campo fechado, o nome e o email ficam na mesma linha, na cor normal, e "Sem nome" não fica em cinza. No tema Escuro, o cinza dentro do campo ficava abaixo do contraste AA.
- **O tamanho do avatar da organização vem de quem usa**, pelo `className` do `OrganizationAvatar`, como o `size-6` da lista, ou pela prop `size`, como o `xl`, de 64px, do cabeçalho da área.
- **Onde a imagem não aparece:** o campo Responsável de uma tarefa, o campo Novo proprietário e o diálogo "Escolha a organização" mostram só o texto. O tipo deles herda o `photoUrl` de `PersonAccount` sem usá-lo.

## Envio de imagem

`apps/web/src/components/image-upload/` tem o envio de uma imagem com recorte: o botão sobre o canto do avatar do [cabeçalho da área](#cabeçalho-de-área), na aba Perfil da conta (a foto) e na aba Geral de uma organização (o logo). As peças não conhecem o domínio: a feature passa o tipo, o avatar, os textos e as Server Actions.

| Arquivo | O que tem |
|---|---|
| `image-upload-block.tsx` | `ImageUploadBlock`: o avatar, o botão sobre o canto dele, o menu, a linha abaixo do nome e o diálogo. |
| `image-crop-dialog.tsx` | `ImageCropDialog`: o diálogo de recorte, sobre o `Cropper` da biblioteca `react-easy-crop` e o `Slider` do shadcn/ui. |
| `crop-image.ts` | `cropImage(src, area)`: desenha o quadrado escolhido num `<canvas>` de 512×512 e o exporta em WebP, ou em PNG onde o navegador não gera WebP, como o Safari. A API aceita os dois. |
| `image-file.ts` | `IMAGE_TYPES`, `MAX_IMAGE_BYTES`, `isAcceptedImage()` e os textos `IMAGE_NOTE` e `IMAGE_REFUSED`: o que o navegador aceita recortar. |
| `image-kind.ts` | O tipo `ImageKind` (`photo` ou `logo`), o estado e o tipo das Server Actions do bloco (`ImageUploadState`, `ImageUploadAction`) e `IMAGE_PROBLEMS`, as mensagens de `invalid_image` e `storage_unavailable` no diálogo, as mesmas para a foto e o logo. |

As props do `ImageUploadBlock`:

| Prop | O que é |
|---|---|
| `kind` | `photo`, com a moldura redonda, ou `logo`, com a quadrada. |
| `avatar` | O `PersonAvatar` ou o `OrganizationAvatar`, no tamanho `xl`, de 64px. |
| `imageUrl` | A URL da imagem, `null` sem ela: decide entre **Enviar foto** e **Alterar foto**. |
| `labels` | Os textos do tipo: `send` ("Enviar foto"), `edit` ("Alterar foto"), `change` ("Trocar foto"), `cropTitle` ("Recortar a foto") e `saveErrorTitle` ("Não foi possível salvar a foto"). |
| `upload` e `remove` | As Server Actions do envio, que recebe o recorte no campo `image`, e da remoção. |
| `editable` | Se quem vê pode trocar a imagem; `false` tira o botão. O padrão é `true`. |
| `notice` | O que a linha abaixo do nome diz quando `editable` é `false`, como o aviso da conta sem email verificado. |

O bloco ocupa duas células da grade do `AreaHeader`: a do avatar, com o botão, e a linha abaixo do nome (`AVATAR_CELL` e `LINE_CELL`, de `components/layout/area-header.tsx`).

| Situação | O que mostra |
|---|---|
| Sem imagem | O botão redondo **Enviar foto** (**Enviar logo**), com o ícone de câmera, sobre o canto do avatar: escolhe o arquivo. |
| Com imagem | O botão **Alterar foto** (**Alterar logo**), que abre um menu com **Trocar foto** (**Trocar logo**), que escolhe outro arquivo, e **Remover**. |
| Arquivo que o navegador recusa | "Use uma imagem JPEG, PNG ou WebP de até 10 MB." na linha abaixo do nome, em vermelho, e nenhum diálogo. |
| Remoção que a API recusa | O motivo na mesma linha. |
| `editable` falso | Só o avatar, e o `notice`, quando há, na linha. |
| Sem JavaScript | O avatar e, na linha, "Para enviar uma imagem, ligue o JavaScript do navegador.", sem o botão: o recorte precisa de JavaScript. |

- **O botão tem 28px no computador e 32px no celular,** com uma área de toque de 44px em volta, no fundo da página nos dois temas.
- **A nota "JPEG, PNG ou WebP, até 10 MB." é o tooltip do botão** e a descrição dele (`aria-describedby`), num texto só para leitores de tela.
- **O navegador aceita** JPEG, PNG e WebP de até 10 MB, pelo tipo que ele dá ao arquivo. Não é a garantia: a API confere os bytes do que chega.
- **O botão não está no HTML do servidor.** O bloco só o mostra depois de o React hidratar a página (`useHydrated()`); antes, a linha traz a frase sem JavaScript num `<noscript>`.
- **Remover não pede confirmação.** O item envia a Server Action `remove`, e o botão mostra o `Spinner` enquanto espera.
- **O menu e o tooltip abrem dentro da célula do avatar**, pela prop `container`, dentro do `<main>`.
- **A linha é anunciada quando muda** (`aria-live="polite"`).
- **Um sucesso redireciona** para a página com a imagem nova e o aviso: o bloco recomeça, com o diálogo fechado e sem erro.

O diálogo de recorte:

| Peça | Foto | Logo |
|---|---|---|
| Moldura | Redonda. | Quadrada, sobre um fundo quadriculado que mostra a transparência. |
| Imagem | Cobre a moldura em qualquer zoom, e não sai dela. | Abre inteira na moldura, solta para arrastar; o que sobra fica transparente. |
| Zoom | De 1 a 3. | Do encaixe inteiro até 3 vezes ele. |

- **O título** é o do tipo ("Recortar a foto", "Recortar o logo"), e a descrição, só para leitores de tela, "Arraste a imagem e ajuste o zoom para escolher o recorte.". O controle de zoom tem o nome "Zoom" e anda pelas setas do teclado.
- **Salvar** recorta no navegador e envia o quadrado à Server Action no campo `image`, mostrando "Salvando…" enquanto espera, com **Cancelar** desabilitado e o diálogo sem fechar. Fica desabilitado até a imagem carregar.
- **Uma recusa deixa o diálogo aberto**, com o alerta `DialogError` de título "Não foi possível salvar a foto" ("…o logo") e a mensagem: a de `IMAGE_PROBLEMS` para `invalid_image` e `storage_unavailable`, a de hoje para o 429 e "Algo deu errado. Tente de novo." para o resto. Um arquivo que o navegador não consegue desenhar mostra a mesma mensagem do arquivo recusado.
- **Cada arquivo escolhido monta um diálogo novo**: o recorte, o zoom e o erro recomeçam. A URL local do arquivo é liberada quando o diálogo fecha.

O corpo do envio, de até 2 MB, passa do 1 MB padrão das Server Actions: o `next.config.ts` o sobe para `2mb` (`experimental.serverActions.bodySizeLimit`), o limite da API. A chamada à API manda o arquivo em `multipart/form-data` pelo `imageBody()`; veja [Cliente da API](cliente-da-api.md#envio-de-arquivo).

## Barra e corpo da página

`apps/web/src/components/layout/` tem as peças com que toda página do [shell](shell.md) se monta: a barra no alto do painel e a coluna do conteúdo. Para usá-las numa página nova, veja [Criar uma página](../how-to/criar-uma-pagina.md).

| Arquivo | O que tem |
|---|---|
| `page-bar.tsx` | `PageBar`: a barra da página, com o botão de recolher o menu, o breadcrumb e as ações; e o tipo `Crumb`, `{ label, href?, back? }`, um item do breadcrumb. |
| `page-body.tsx` | `PageBody`: a coluna do conteúdo, centralizada no painel, com a largura do tipo da página; e o tipo `PageWidth`. |
| `sidebar-toggle.tsx` | `SidebarToggle`, o botão que recolhe ou abre o menu lateral, e `ToggleLabelScript`, o script que lhe dá o nome antes da hidratação; veja [Shell](shell.md#recolher-o-menu-lateral). |
| `sidebar-cookie.ts` | `isSidebarCollapsed()` e `COLLAPSED_EXPRESSION`, a leitura do cookie `sidebar_state` que os scripts inline rodam. |

As props do `PageBar`:

| Prop | O que é |
|---|---|
| `crumbs` | Os itens do breadcrumb, da seção à página. Um item com `href` é um link; o último, sem `href`, é a página, marcada com `aria-current="page"`. O `back` do primeiro, como "Voltar às tarefas", é o texto do link de voltar no celular. |
| `actions` | Os botões da página, à direita da barra, como **Nova tarefa** ou **Convidar**. |
| `phoneActions` | `false` para a página que põe as ações em outro lugar no celular, como o **Nova tarefa** flutuante da lista de tarefas. O padrão é `true`. |

- **No computador**, a barra tem pelo menos 52px, com uma linha embaixo: o `SidebarToggle`, o breadcrumb, que ocupa o espaço que sobra, e as ações.
- **Um item que não cabe é cortado com reticências**, e o texto inteiro continua no link. A seção, o primeiro item, nunca é cortada; a página, o último, é a primeira a encolher até o fim; um item do meio, como o nome de uma organização, fica inteiro enquanto cabe e cede a largura antes da página.
- **No celular**, onde a barra do layout tem o botão do menu e o breadcrumb não aparece, o `PageBar` mostra no alto do conteúdo o link de voltar à seção, quando o primeiro item tem `href` e `back` e a página fica abaixo dele, com a seta e 44px de altura; e depois a linha das ações, cada uma com 44px de altura, nenhuma sem ações ou com `phoneActions` falso. Veja [Shell](shell.md#link-de-voltar-no-celular).
- **As ações são renderizadas uma vez só:** o CSS as leva de uma largura à outra.
- **O separador é `/`**, e não a seta da CLI.

As larguras do `PageBody`:

| `width` | Até | Páginas |
|---|---|---|
| `list` | 1240px (`max-w-310`) | As listas: tarefas, organizações, membros e convites. |
| `detail` | 1240px | A página de uma tarefa. |
| `form` | 760px (`max-w-190`) | Os formulários, as configurações e o Início. |

O corpo tem 24px de margem em volta, no celular, e 32px dos lados no computador; os filhos ficam um abaixo do outro, com 24px entre eles.

## Cabeçalho de área

`apps/web/src/components/layout/area-header.tsx` tem o `AreaHeader`, o cabeçalho comum à [área da conta](paginas-de-conta.md#área-da-conta) e à [área de uma organização](organizacoes.md#área-da-organização): o avatar de 64px à esquerda e, ao lado, a identidade (o nome e o que vai com ele), centralizada pela altura do avatar.

| Prop | O que é |
|---|---|
| `avatar` | O avatar, na célula dele. |
| `image` | No lugar de `avatar`, o [bloco da imagem](#envio-de-imagem), que põe a célula do avatar, com o botão, e a linha abaixo do nome. |
| `children` | A identidade: o nome, os selos e o que mais a área mostrar. |

O arquivo não é de cliente: o `ImageUploadBlock`, que é, lê dele as classes das duas células, `AVATAR_CELL` e `LINE_CELL`.

## Cards de configuração

`apps/web/src/components/layout/settings-card.tsx` tem o card de uma configuração, como Nome ou Senha, em três peças:

| Peça | O que é |
|---|---|
| `SettingsCard` | O card: uma região (`<section>`) com o nome do título (`title`), num `h2`. `headingId` dá ao título o `id` que outro elemento aponta. |
| `SettingsCardContent` | Os campos, ou o que o card mostra, abaixo do título. |
| `SettingsCardFooter` | O rodapé, no fundo `muted`, com a dica (`hint`) à esquerda, quando há, e o botão à direita. |

- **Em peças, para o formulário envolver o conteúdo e o rodapé** com `className="contents"`, com o botão dentro dele.
- **Os campos do card têm 36px de altura no computador e 44px no celular,** e até 360px de largura; o botão do rodapé, 44px no celular.
- **Nenhum card de hoje usa a dica**, nem uma descrição abaixo do título: os frames aprovados mostram só o título, os campos e o rodapé.
- **Quem usa:** os cards Nome e Email da [aba Perfil](paginas-de-conta.md#aba-perfil), Senha e Sessões ativas da [aba Segurança](paginas-de-conta.md#aba-segurança) e os da [aba Geral](organizacoes.md#aba-geral) de uma organização.

## Zona de perigo

`apps/web/src/components/layout/danger-card.tsx` tem a Zona de perigo de uma aba, da conta ou de uma organização:

| Peça | O que é |
|---|---|
| `DangerZone` | Uma caixa só, com a borda destrutiva, e as ações dentro dela, em linhas separadas por um traço. Uma linha que não renderiza nada não deixa traço. Não tem papel nem nome: as linhas são as regiões. |
| `DangerZoneRow` | Uma ação: uma região (`<section>`) com o nome do título (`title`), num `h2`. O título e o que a ação faz (`description`) ficam à esquerda; o botão que abre o diálogo (`action`), à direita, ou embaixo quando não cabe; e o que vai abaixo dos dois (`children`), como um alerta, na largura da linha. `id` dá à linha uma âncora. |

O botão da linha tem 44px no celular. A [Zona de perigo de uma organização](organizacoes.md#aba-zona-de-perigo) e a da [conta](paginas-de-conta.md#aba-zona-de-perigo) a usam.

## Abas que são links

`apps/web/src/components/navigation/link-tabs.tsx` tem o `LinkTabs`: abas em que cada uma é um link para uma página própria, sublinhadas.

- **É uma navegação** (`<nav>`) com o nome da prop `label`, e a aba da página leva `aria-current="page"`.
- **Quem usa diz qual é a aba da página,** em `current`: o `LinkTabs` não lê a URL.
- **O visual é o das abas `line`:** sem preenchimento; a aba da página com o texto na cor `foreground` sobre uma linha de 2px da cor primária, as outras em cinza e sem linha. Cada aba tem 36px de altura no computador e 44px no celular.
- **O anel do foco fica dentro do link**, porque a navegação corta o que sai dela.
- **As abas rolam para o lado quando não cabem,** como no celular.
- **Quem usa:** as `OrganizationTabs`, da [área de uma organização](organizacoes.md#área-da-organização), e as `AccountTabs`, da [área da conta](paginas-de-conta.md#área-da-conta).

## Chips de status

`apps/web/src/components/navigation/status-chips.tsx` tem os `StatusChips`: chips que são links, cada um para uma lista filtrada por um status, com a contagem num selo quando ela vem (`count`). A [lista de tarefas](tarefas.md) os usa.

- **É uma navegação** com o nome da prop `label`, e o chip da página leva `aria-current="page"`, preenchido com a cor do texto; os outros têm borda.
- **O nome de um link é o rótulo e a contagem,** como "Todas 12".
- **Cada chip tem 32px de altura no computador e 44px no celular.**
- **No celular, os chips ficam numa linha que rola para o lado,** sem barra de rolagem, com a borda direita esmaecida enquanto o último chip não aparece inteiro; a partir de `md`, quebram a linha. Sem JavaScript, a borda fica esmaecida: a medida é do navegador.

## Toast

Um sucesso que muda de página, numa página do shell, aparece num toast: a notificação no canto inferior direito, que some sozinha. É o Sonner, pelo `Toaster` de `components/ui/sonner.tsx`, com as peças do template em `apps/web/src/components/feedback/`:

| Arquivo | O que tem |
|---|---|
| `notice-toast.tsx` | `NoticeToast`: mostra o aviso da URL (`?notice=<nome>`) de texto `message` num toast e tira da URL os parâmetros de `params`. |
| `notice-toaster.tsx` | `NoticeToaster`: a região dos toasts, que o layout de `(app)/` monta uma vez; e `dismissIfCoveringFocus()`. |

O `NoticeToast`, que a página põe onde antes ficava o alerta do aviso:

- **Com JavaScript,** mostra o toast de sucesso, com o texto num `role="status"`, e depois tira da URL os parâmetros do aviso, como `notice` e `title`, pelo `history.replaceState()`, sem pedir a página de novo ao servidor. O resto da query e o hash ficam. Recarregar a página não mostra o toast de novo.
- **Sem a `notice` na URL de agora, não mostra nada:** o aviso já foi mostrado, pelo Strict Mode ou pela página guardada de um passo atrás no histórico.
- **O mesmo aviso que volta mostra o toast de novo,** como ao salvar duas vezes: o componente fica, e a query muda.
- **Sem JavaScript,** o aviso fica no conteúdo da página, no alerta de sucesso de antes, dentro de um `<noscript>`.

O `NoticeToaster`:

| O quê | Como é |
|---|---|
| Lugar | O canto inferior direito, a 24px da borda no computador. Abaixo de `md`, 80px acima do fundo, sobre o **Nova tarefa** flutuante do celular. |
| Duração | 5 segundos. |
| Nome da região | "Notificações" (`customAriaLabel`). |
| Atalho | Nenhum (`hotkey={[]}`): os atalhos do app são os da [paleta](shell.md#atalhos-do-teclado), e o toast não tem ação a alcançar. |
| Tema | O do web, pelo `useTheme()`; veja [O que o template mudou](#o-que-o-template-mudou). |

- **O toast não toma o foco:** é lido como um status.
- **Um toast que cobre o elemento com o foco fecha**, quando aparece, quando termina de entrar e quando o foco muda: o foco nunca fica escondido (WCAG 2.4.11). Só a região do Sonner é observada.
- **Toast nunca mostra erro.** Um aviso que não é de sucesso, como a recusa de uma ação confirmada, continua um alerta no conteúdo da página.
- **Só as páginas do shell têm a região.** As [páginas de conta](paginas-de-conta.md#avisos-entre-páginas), como o login, mostram os avisos num alerta.

Quem usa o `NoticeToast`: os avisos de sucesso da [área da conta](paginas-de-conta.md#avisos-entre-páginas), o "Email confirmado" e o "Você entrou na `<organização>`" de `/account`, os da [área de uma organização](organizacoes.md) e da lista de organizações, e os da [lista e da página de uma tarefa](tarefas.md).

## Mostrar a senha

`apps/web/src/components/form/password-input.tsx` tem o `PasswordInput`: o campo de senha com um botão no fim, que mostra a senha em texto e a esconde de novo. É o Password Input do Figma, sobre o `InputGroup` do shadcn/ui.

- **Todo campo de senha do web o tem:** o `FormField` usa o `PasswordInput` quando recebe `type="password"`.
- **O botão** tem o nome "Mostrar senha", ou "Esconder senha" com a senha em texto, e `aria-pressed`. É um quadrado da altura do campo; no celular, o toque dele inclui a borda do campo, 44px.
- **Clicar no botão deixa o foco e o cursor no campo**, e a checagem do campo espera: o usuário não saiu dele. O Tab ainda chega ao botão.
- **O botão não é um campo do formulário** e só existe depois de o React hidratar a página (`useHydrated()`): sem JavaScript, o campo é o `type="password"` comum, e o formulário funciona como antes.

## Erros de formulário

Os formulários de login e de cadastro, `login/login-form.tsx` e `register/register-form.tsx`, em `apps/web/src/features/auth/`, são os exemplos. O que todo formulário divide não conhece o domínio e fica fora das features, pronto para a próxima:

| Arquivo | O que tem |
|---|---|
| `src/lib/form/use-field-checks.ts` | O hook `useFieldChecks()`: junta os erros que a Server Action devolveu aos que o navegador confere, e devolve as props de cada campo, as linhas do alerta e o `onSubmit`. Confere `<input>`, `<textarea>` e `<select>`. Todo campo é `required`, menos os da opção `optional`, que o formulário pode enviar vazios. |
| `src/components/form/field-frame.tsx` | `FieldFrame`: o que todo campo tem em volta do controle, qualquer que ele seja: o rótulo, a descrição e o erro, e o `id`, o `aria-invalid` e o `aria-describedby` que o controle recebe. A prop `labelEnd` põe um elemento na linha do rótulo, à direita, como o link **Esqueci a senha** do login. |
| `src/components/form/form-actions.tsx` | `FormActions`: os botões do fim do formulário de uma página, lado a lado, com 44px de altura no celular. |
| `src/components/form/form-field.tsx` | `FormField`: um campo com um `<input>`, sobre o `FieldFrame`; com `type="password"`, o [`PasswordInput`](#mostrar-a-senha). |
| `src/components/form/password-input.tsx` | `PasswordInput`: o campo de senha com o botão de mostrar a senha. |
| `src/components/form/form-textarea.tsx` | `FormTextarea`: um campo com um `<textarea>`, o `Textarea` do shadcn/ui. |
| `src/components/form/field-select.tsx` | `FieldSelect`: uma escolha com rótulo e erro, sobre o [`Select`](#shadcnui) e o `FieldFrame`. Envia o valor da escolha com o formulário, pelo `name`. A prop opcional `onValueChange` diz ao formulário cada escolha, para o que ele mostra por ela. Um item com `description` a mostra abaixo do `label` na lista e ao lado dele no campo fechado, como o email de uma [pessoa](#pessoas-e-organizações). |
| `src/components/form/form-alert.tsx` | `FormAlert`: o alerta do topo, com a lista dos campos inválidos ou o erro do formulário. |
| `src/lib/form/form-state.ts` | `FormState`, o que a Server Action devolve, `FieldMessages`, e `issueFieldErrors()` e `refusedMessages()`, que montam os erros por campo do Zod e da API. |
| `src/lib/form/form-data.ts` | `textOf()`, o texto de um campo do `FormData` na Server Action. |
| `src/lib/form/account-name.ts` | `ACCOUNT_NAME_LIMITS` e `ACCOUNT_NAME_MESSAGES`: o limite e as mensagens do Nome da conta, no cadastro e no Perfil. |
| `src/lib/form/new-password.ts` | `NEW_PASSWORD_LIMITS` e `NEW_PASSWORD_MESSAGES`: os limites e as mensagens de uma senha nova, no cadastro, na redefinição e na troca de senha. |
| `src/lib/form/use-field-value.ts` | O hook `useFieldValue()`: o que um campo tem agora, como foi digitado, mesmo antes de o React hidratar a página; `null` no HTML do servidor. Os formulários do nome da organização e do Perfil o usam para desabilitar **Salvar** enquanto nada mudou. |
| `src/components/form/next-input.tsx` | `NextInput`: o `next` da URL num campo escondido, dentro do próprio `<Suspense>`. |

Cada formulário declara os campos, os rótulos e as mensagens num arquivo `*-form-state.ts`, na feature, que o navegador e a Server Action importam. As mensagens do email, que só os formulários de `auth` repetem, ficam em `features/auth/account-fields.ts`. As regras que duas features dividem, a do Nome da conta e a da senha nova, ficam em `src/lib/form/`: uma feature não importa outra.

| Situação | Como aparece |
|---|---|
| Erro de um campo | Mensagem abaixo do campo (`FieldError`), com `data-invalid` no `Field` e `aria-invalid` e `aria-describedby` no input. Depois de uma tentativa de envio, também uma linha no `Alert` do topo, com link para o campo. |
| Erro do formulário inteiro, como senha errada | Só o `Alert` do topo. |
| Sucesso que muda de página | Um [toast](#toast) na página de destino, numa página do shell, ou um `Alert` de sucesso nela, numa página de conta; veja [Avisos entre páginas](paginas-de-conta.md#avisos-entre-páginas). |
| Estado da conta, como o email não verificado | `Badge`. |

- **Sem os balões do navegador:** o `<form>` tem `noValidate`. A validação do HTML continua sendo a fonte da checagem no navegador: o formulário lê o `validity` do input e mostra a própria mensagem, em pt-BR.
- **Quando a checagem roda:** ao sair do campo e ao enviar, nunca enquanto o usuário digita. Um campo vazio só vira erro no envio. Sair do campo para o botão de enviar, ou clicar num link do formulário, como o **Esqueci a senha** do login, não mostra a mensagem: ela empurraria o botão ou o link para fora do clique. O link só evita a checagem quando está sob o ponteiro (`:hover`): chegar a ele com o Tab é sair do campo, e a mensagem aparece. O botão de [mostrar a senha](#mostrar-a-senha) não tira o foco do campo.
- **Os `id` dos campos** vêm do `useId()` do React. Com Cache Components, a página anterior continua no documento, escondida, e dois formulários com um campo `email` teriam o mesmo `id`.
- **Foco:** depois de um envio com erro, o foco vai para o `Alert`.
- **Sem JavaScript:** o formulário vai ao servidor, e a Server Action devolve os mesmos erros, com as mesmas mensagens. Para isso o formulário fica no HTML pré-renderizado, fora de `<Suspense>`, salvo as [exceções](arquitetura.md#antipatterns), como os formulários de tarefas, que precisam de JavaScript.
- **Toast nunca mostra erro.**
- **Um controle novo** entra como o `FormTextarea`: o controle dentro do `FieldFrame`, recebendo as props que ele passa. As props de `fieldProps()` servem a qualquer um deles.
- **Um controle que não é um elemento do formulário**, como o `Select` e o calendário, também vai dentro do `FieldFrame`, e o gatilho dele recebe o `id` e os atributos ARIA. São o `FieldSelect`, de `components/form/`, e o `DueField`, de `features/tasks/form/`: recebem de `fieldProps()` só o `id`, o `name` e o `error`, não conferem nada no navegador, e o valor vai com o formulário pelo `name`, que o `Select` do Base UI envia, ou por um campo escondido. O `FieldSelect` não conhece o domínio: os campos Status e Responsável das tarefas e Papel e Novo proprietário das organizações o usam. O `DueField` conhece e fica na feature; veja [Tarefas](tarefas.md#nova-tarefa).
- **Campo opcional:** o formulário passa os nomes em `optional` ao `useFieldChecks()`, como os de [tarefas](tarefas.md#nova-tarefa) com a descrição, o responsável e o prazo.

De onde vêm as regras:

| Camada | O que confere |
|---|---|
| Navegador | Só os limites que os atributos HTML repetem (`required`, `type="email"`, `minLength`, `maxLength`). |
| Server Action, com Zod | Só a forma e o que impede uma chamada que não pode dar certo. |
| API | As regras dos campos. Um 400 `validation_error` vira erro no campo de cada `errors[].path`. |

As mensagens dos erros da API saem de `apps/web/src/lib/api/problems.ts`:

| Função | O que devolve |
|---|---|
| `problemMessage(problem, messages)` | O texto em pt-BR do código do problema: o de `messages`, que é o que o código quer dizer naquele formulário, ou o que todo formulário divide (`too_many_requests`). Para o resto, e para a API fora do ar, "Algo deu errado. Tente de novo." |
| `problemFieldErrors(problem, messages, fields)` | Os erros por campo de um `validation_error`, ou `null` para outro problema. |
| `problemCode(problem)` | O `<código>` de `/problems/<código>`. |

O `detail` do problema, em inglês, nunca vai para a tela.

## Confirmação

Uma ação destrutiva pergunta antes, num diálogo de alerta: o `AlertDialog` do shadcn/ui, aberto sobre a página. É um estado do componente, e não da URL, e precisa de JavaScript. Nenhuma confirmação muda a URL.

| Quem usa | Componente |
|---|---|
| A [exclusão de uma tarefa](tarefas.md#excluir) | `features/tasks/delete/delete-task.tsx` |
| A [remoção de um membro](organizacoes.md#remover-um-membro) | `features/organizations/members/remove-member-dialog.tsx` |
| O [cancelamento de um convite](organizacoes.md#cancelar-um-convite) | `features/organizations/invite/cancel-invitation-dialog.tsx` |
| A [saída de uma organização](organizacoes.md#sair-da-organização) | `features/organizations/leave/leave-organization.tsx` |
| O [encerramento de uma sessão e das outras](paginas-de-conta.md#sessões-ativas) | `features/account/sessions/end-session.tsx` e `end-other-sessions.tsx` |

Quando a confirmação pede mais que um clique, o diálogo é um `Dialog` comum, com um formulário: a [exclusão de uma organização](organizacoes.md#excluir-a-organização) pede o nome dela, a [transferência da propriedade](organizacoes.md#transferir-a-propriedade), a escolha de um membro, e a [exclusão da conta](paginas-de-conta.md#aba-zona-de-perigo), a senha.

### Diálogo de alerta

O `AlertDialog` não tem um componente próprio do template por cima: a feature o compõe.

- **O gatilho** é o botão da ação (`AlertDialogTrigger`), ou um item de um menu, que abre o diálogo pelo estado `open`, como o menu "⋯" das linhas de membros e de convites.
- **O título** é a pergunta, montada com dados da API, e a descrição diz a consequência.
- **O rodapé** tem o `AlertDialogCancel`, com **Cancelar**, e o `AlertDialogAction`, com `type="submit"` e a variante `destructive`, dentro de um `<form>` cuja `action` é a Server Action. O que a ação lê vai em campos escondidos. No cancelamento de um convite e nos diálogos da área da conta, o botão que fecha é **Voltar**.
- **Enquanto a ação é enviada**, o botão que confirma fica desabilitado, com o `Spinner`.
- **A recusa da API** aparece de um de dois jeitos. Na exclusão de uma tarefa, a ação redireciona para a mesma página, com o motivo num alerta, e o diálogo fecha quando a ação termina (`useFormStatus()`): aberto, ele cobriria o alerta. Nos diálogos de organizações e da área da conta, a ação devolve o erro por `useActionState()`, e o diálogo continua aberto, com o motivo dentro dele; veja [Diálogos](organizacoes.md#diálogos). Os da conta mostram o motivo pelo `AccountDialogError`, de `features/account/account-dialog-error.tsx`, sobre o `DialogError`, de `components/form/dialog-error.tsx`: um `Alert` destrutivo, com o ícone de alerta, o título e a mensagem, e nada sem erro. O [diálogo de recorte](#envio-de-imagem) usa o mesmo `DialogError`.

## Acessibilidade

O e2e roda o `@axe-core/playwright` em cada página de formulário, com e sem erro, e falha com qualquer violação; veja [Testes](testes.md#acessibilidade).

Um menu, um tooltip, a lista de um `Select` e um popover abrem dentro de um landmark da página, pela prop `container` do conteúdo deles: no `<body>`, que é o padrão do Base UI, o axe acusa conteúdo fora de landmark. Quem usa o componente passa um elemento que o contém, por um `ref`; veja [o que o template mudou](#o-que-o-template-mudou). O `Dialog`, o `Sheet` e o `AlertDialog` são diálogos modais e abrem no `<body>`.
