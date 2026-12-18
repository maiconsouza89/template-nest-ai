# Componentes do web

Referência dos componentes de interface do web: de onde vêm, onde ficam, como entra um novo e o padrão de erros dos formulários. O porquê da escolha está no [ADR 0020](../../adr/0020-usar-shadcn-ui-com-base-ui-nos-componentes-do-web.md).

## shadcn/ui

Os componentes vêm do [shadcn/ui](https://ui.shadcn.com), sobre o [Base UI](https://base-ui.com). A CLI copia o código para o app: ele é do repositório, e o lint, o Prettier e as regras de arquitetura valem para ele.

| Item | Onde |
|---|---|
| Componentes | `apps/web/src/components/ui/` |
| Configuração da CLI | `apps/web/components.json`: estilo `base-nova`, cor base `neutral`, ícones do `lucide-react` |
| Tokens de cor, raio e fonte | `apps/web/src/app/globals.css`, em variáveis CSS (`--primary`, `--destructive`, `--radius`, `--font-sans`), com os valores do Figma; veja [Tema](tema.md#tokens-e-o-figma) |
| Hooks que a CLI instala | `apps/web/src/hooks/`: hoje só o `use-mobile.ts`, que veio com o `Sidebar` |
| Junção de classes | `cn()`, do pacote `cn`, importado direto pelos componentes |

Para o agente, a skill `shadcn`, em `.claude/skills/`, traz as regras de uso dos componentes e da CLI, e o MCP `shadcn`, do `.mcp.json` da raiz, busca, mostra e instala componentes do registro; veja [Monorepo](../../reference/monorepo.md).

Os que existem hoje: `Alert`, `AlertDialog`, `Avatar`, `Badge`, `Button`, `Calendar`, `Card`, `Dialog`, `DropdownMenu`, `Empty`, `Field`, `Input`, `InputGroup`, `Label`, `NativeSelect`, `Popover`, `Select`, `Separator`, `Sheet`, `Sidebar`, `Skeleton`, `Slider`, `Spinner`, `Table`, `Tabs`, `Textarea` e `Tooltip`. O `Label` e o `Separator` entraram como dependências do `Field`. O `Dialog` é o modal da [organização ativa](organizacao-ativa.md) e os [diálogos](organizacoes.md#diálogos) da área de uma organização, e o `DropdownMenu`, o seletor de organização, o menu da conta e o menu "⋯" das linhas de membros e de convites. O `Sidebar` é o menu lateral do [shell](shell.md), e trouxe o `Sheet`, o painel do celular, o `Skeleton` e o `Tooltip`; o `Avatar` mostra a foto ou as letras de uma pessoa e o logo ou as letras de uma organização, pelas peças de [`identity/`](#pessoas-e-organizações). O `Slider` é o controle de zoom do [diálogo de recorte](#envio-de-imagem). O `Textarea` é o controle do `FormTextarea`, e o `NativeSelect`, o `<select>` do navegador, não tem uso hoje.

Os que entraram com as [páginas de tarefas](tarefas.md), e onde as de [organizações](organizacoes.md) também os usam:

| Componente | Onde é usado |
|---|---|
| `Table` | As tabelas das listas de tarefas, de organizações, de membros e de convites, e as linhas do Skeleton das duas primeiras. |
| `Tabs` | As abas por status da lista de tarefas, cada uma um link. As abas da área de uma organização e da área da conta usam só o estilo dele (`tabsListVariants`), num `<nav>` de links, pelo [`LinkTabs`](#abas-que-são-links). |
| `InputGroup` | O campo da busca, com o ícone, na lista de tarefas e na aba Membros. |
| `Empty` | Os estados vazios: "Nenhuma tarefa ainda", "Nenhuma tarefa encontrada", "Você não participa de nenhuma organização", "Nenhum membro encontrado", "Nenhum convite pendente" e "Organização não encontrada". |
| `Select` | Os campos Status e Responsável das tarefas, e Papel e Novo proprietário das organizações, pelo [`FieldSelect`](#erros-de-formulário). |
| `Popover` e `Calendar` | O dia do campo Prazo, pelo `DueField` da feature. O `Calendar` trouxe a dependência `react-day-picker`; o `DueField` usa também o `date-fns`, para formatar e ler o dia. |
| `AlertDialog` | O [diálogo de alerta](#confirmação) que confirma a exclusão de uma tarefa, a remoção de um membro, o cancelamento de um convite e a saída de uma organização. |

O `Table`, o `Tabs`, o `InputGroup`, o `Empty` e o `Calendar` estão como a CLI os gerou, salvo a formatação.

### O que o template mudou

Um `pnpm dlx shadcn@latest add <componente> --overwrite` desfaz o que está nesta lista. Ao atualizar um destes, refaça a mudança e revise o diff. As mudanças nos arquivos de `ui/` têm um comentário que diz o porquê.

| Arquivo | Mudança | Por quê |
|---|---|---|
| `button.tsx` | Na variante `default`, `hover:bg-primary/90`, e não os 80% da CLI | Com os 80%, o texto do botão primário em hover fica em 4,15:1 no tema Claro, abaixo do AA; com os 90%, 5,14:1 no Claro e 6,28:1 no Escuro. |
| `button.tsx` | Na variante `destructive`, no tema Escuro, o texto em hover 35% mais perto do `foreground` (`dark:hover:text-[color-mix(in_oklch,var(--destructive),var(--foreground)_35%)]`) | Com o preenchimento de 30% do hover, o texto ficava abaixo do AA sobre um cartão (3,89:1) e sobre um diálogo (3,48:1); com o texto mais claro, 4,9:1 sobre o diálogo. Vale para todo botão destrutivo: os das Zonas de perigo da conta e das organizações e o de excluir uma tarefa. |
| `globals.css` | Os tokens do preset trocados pelos do Figma, nos dois temas, e a variante `dark` própria | O web segue o Figma, e o tema Sistema é CSS; veja [Tema](tema.md). |
| `layout.tsx` da raiz | A Geist e a Geist Mono por `next/font/google`, que baixa os arquivos no build e os serve do próprio web, sem pedido do navegador ao Google | As fontes do Figma. O `next build` precisa de rede para baixá-las. |
| `spinner.tsx` | `aria-label="Carregando"` | Texto em pt-BR. |
| `avatar.tsx` | O tamanho `xl`, de 64px (`data-[size=xl]:size-16`), com as letras em `text-xl` e `font-semibold` | O avatar grande do [bloco do envio](#envio-de-imagem) da foto e do logo; a CLI só traz `sm`, `default` e `lg`. |
| `dialog.tsx` | O botão de fechar com "Fechar", no canto e no `DialogFooter` | Texto em pt-BR. |
| `dialog.tsx` | O `DialogContent` centralizado pelas margens (`fixed inset-0 m-auto h-fit`), e não pelo `translate` da CLI (`top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2`) | Um `transform` faz do diálogo o bloco de referência da lista `position: fixed` de um `Select` dentro dele, e a lista abre longe do campo. É o caso dos campos Papel e Novo proprietário. Com a mudança, um diálogo mais alto que a janela transborda só para baixo; nenhum de hoje chega perto disso. |
| `dropdown-menu.tsx` | A prop `container` no `DropdownMenuContent`, repassada ao `Portal` do Base UI: o elemento dentro do qual o menu abre | Sem ela, o menu abre no `<body>`, fora de todo landmark, e o axe acusa conteúdo fora de landmark. O seletor de organização e o menu da conta passam um elemento do menu lateral, e o submenu **Tema** recebe o mesmo, pelo `DropdownMenuSubContent`, que repassa as props ao `DropdownMenuContent`. Os menus "⋯" das linhas de membros e de convites passam um elemento do `<main>`, fora da tabela, que os cortaria. |
| `tooltip.tsx` | A prop `container` no `TooltipContent`, repassada ao `Portal` | O mesmo motivo. Os tooltips da navegação abrem dentro da `nav`, o do botão da barra do topo, dentro da barra, e o de uma [pessoa](#pessoas-e-organizações), dentro do `<main>`. |
| `select.tsx` | A prop `container` no `SelectContent`, repassada ao `Portal` | O mesmo motivo. A lista de um `FieldSelect` abre dentro do próprio campo, também quando o campo está num diálogo. |
| `popover.tsx` | A prop `container` no `PopoverContent`, repassada ao `Portal` | O mesmo motivo. O calendário do campo Prazo abre dentro do próprio campo. |
| `alert-dialog.tsx` | O `AlertDialogFooter` sem preenchimento: saiu o fundo `muted` da CLI | É o frame do Figma, e o fundo `muted` escurecia o texto de uma ação destrutiva abaixo do contraste AA. |
| `alert-dialog.tsx` | No `AlertDialogAction` com `variant="destructive"`, `dark:bg-destructive/10` | No tema Escuro, os 20% do `Button`, sobre o fundo do diálogo, deixam o texto abaixo do AA; os 10% são os do frame. |
| `alert-dialog.tsx` | O `AlertDialogContent` centralizado pelas margens, como o `DialogContent` | Para os dois diálogos ficarem iguais. Nenhum diálogo de alerta tem um `Select` hoje; um que passe a ter não abre a lista deslocada. |
| `sheet.tsx` | O botão de fechar com "Fechar" | Texto em pt-BR. |
| `sidebar.tsx` | Os textos em pt-BR: o título do painel do celular, "Menu lateral", a descrição, "A navegação do app.", e o nome do `SidebarTrigger` e do `SidebarRail`, "Recolher ou abrir o menu lateral" | Texto em pt-BR. |
| `sidebar.tsx` | O cookie `sidebar_state` com validade de 1 ano, e não de 7 dias, e com `SameSite=Lax` | O estado recolhido é uma preferência lembrada entre visitas; veja [Shell](shell.md#o-estado-lembrado). |
| `sidebar.tsx` | `suppressHydrationWarning` no elemento `[data-slot="sidebar"]` do computador | O script inline muda os atributos dele antes de o React hidratar. |
| `sidebar.tsx` | A prop `stateScript` do `Sidebar`, renderizada como primeiro filho do menu do computador | O script que recolhe o menu precisa rodar antes de o navegador analisar o conteúdo dele. Sem a prop, uma rede lenta pinta o menu aberto e anima até recolhido. |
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
| `person.tsx` | `Person`: o avatar de duas letras, o nome em cima e o email embaixo, menor. Sem nome, "Sem nome" em cinza no lugar dele, nunca o email. As duas linhas são cortadas com reticências quando não cabem e aparecem inteiras num tooltip. Sem pessoa (`null`), mostra só o texto de `empty`: "Conta excluída", por padrão, ou "Sem responsável". | O responsável e o autor de uma [tarefa](tarefas.md#pessoas), o membro de uma organização, quem enviou um convite e o cabeçalho da [área da conta](paginas-de-conta.md#área-da-conta). |
| `person-account.ts` | O tipo `PersonAccount`, `{ email, name, photoUrl? }`, com `name` `null` para uma conta sem nome e `photoUrl`, a URL da foto, `null` ou ausente sem ela, e `personName()`, que devolve o nome ou "Sem nome". | As peças desta pasta e o [menu da conta](shell.md#menu-da-conta). |
| `person-initials.ts` | `personInitials()`: as duas letras do avatar, em maiúsculas. | O `PersonAvatar`. |
| `person-avatar.tsx` | `PersonAvatar`: a foto da conta, ou as duas letras, num círculo. | O `Person`, o botão do menu da conta e o bloco da foto da [aba Perfil](paginas-de-conta.md#foto-da-conta). |
| `person-option.ts` | `personOption()`: a escolha de uma conta num campo de pessoas, com o nome, ou "Sem nome", como `label` e o email como `description`. | Os campos [Responsável](tarefas.md#pessoas) e Novo proprietário, pelo [`FieldSelect`](#erros-de-formulário). |
| `organization-avatar.tsx` | `OrganizationAvatar`: o logo da organização, ou as duas primeiras letras do nome, em maiúsculas, num quadrado de cantos arredondados; e `organizationInitials(name)`, que as calcula por code point, sem cortar um emoji ao meio. Recebe `organization`, `{ name, logoUrl? }`. | O [seletor de organização](organizacao-ativa.md#seletor-de-organização), o cabeçalho da área de uma organização, a lista de organizações e o bloco do logo da [aba Geral](organizacoes.md#logo-da-organização). |

As letras do avatar de uma pessoa:

| A conta | Letras | Exemplo |
|---|---|---|
| Nome de duas palavras ou mais | A inicial da primeira e a da última palavra | "Ana Souza" dá "AS"; "Ana Maria Souza", "AS" |
| Nome de uma palavra | As duas primeiras letras dela | "Ana" dá "AN" |
| Sem nome | As duas primeiras letras do email | `bia@example.com` dá "BI" |

O `Person` tem dois tamanhos e dois encaixes:

| Prop | O que faz |
|---|---|
| `size` | `default`, numa linha de tabela, num cartão ou num resumo; `lg`, no cabeçalho da área da conta, com o nome no tamanho de um título. |
| `nameEnd` e `emailEnd` | O que vai ao fim da linha do nome e da linha do email, como um selo. O cabeçalho da área da conta põe ali "Administrador do sistema" e "Email não verificado". |
| `empty` | O texto de quando não há pessoa. |

- **O avatar da organização é quadrado, de cantos arredondados, em todo lugar**; o da pessoa é redondo. Nos frames do Figma do cabeçalho da área e da lista de organizações ele aparece redondo: é uma diferença aceita, a acertar no Figma.
- **O avatar mostra a imagem quando há uma, e as letras quando não.** A foto e o logo vêm pelo `AvatarImage` do shadcn/ui, um `<img>` simples com a URL do bucket, sem o otimizador do `next/image` e sem passar pelo servidor do web. Enquanto a imagem carrega, e quando ela não carrega, como uma URL quebrada ou o bucket fora do ar, o `AvatarFallback` mostra as letras.
- **O logo fica sobre o fundo `muted`**, o mesmo das letras: um logo pode ser transparente em volta.
- **Os dois avatares são decorativos** (`aria-hidden`), e a imagem tem o texto alternativo vazio (`alt=""`): repetem o nome ou o email, que está ao lado e é o que um leitor de tela lê. O texto alternativo nunca traz o nome nem o email.
- **As duas linhas da pessoa são texto, e não um botão**, com `tabIndex={0}`, para o Tab chegar a elas e abrir o tooltip, que traz o nome, quando há, e o email, inteiros. O tooltip abre dentro do `<main>` da página, pela prop `container` do [`TooltipContent`](#o-que-o-template-mudou).
- **"Sem nome" nunca dá lugar ao email:** duas contas sem nome se distinguem pelo email, na linha de baixo.
- **Num campo de pessoas, a cor é a do texto.** Na lista de um `FieldSelect`, cada opção tem o nome e, embaixo, o email, menor e em cinza; no campo fechado, o nome e o email ficam na mesma linha, na cor normal, e "Sem nome" não fica em cinza. No tema Escuro, o cinza dentro do campo ficava abaixo do contraste AA.
- **O tamanho do avatar da organização vem de quem usa**, pelo `className` do `OrganizationAvatar`: `size-10` no cabeçalho da área, `size-6` na lista; ou pela prop `size`, como o `xl` do bloco do logo.
- **Onde a imagem não aparece:** o campo Responsável de uma tarefa, o campo Novo proprietário e o diálogo "Escolha a organização" mostram só o texto. O tipo deles herda o `photoUrl` de `PersonAccount` sem usá-lo.

## Envio de imagem

`apps/web/src/components/image-upload/` tem o envio de uma imagem com recorte: o bloco que fica acima do campo Nome nas abas Perfil (a foto) e Geral (o logo). As peças não conhecem o domínio: a feature passa o tipo, o avatar, os textos e as Server Actions.

| Arquivo | O que tem |
|---|---|
| `image-upload-block.tsx` | `ImageUploadBlock`: o avatar grande e os botões, a nota e o diálogo. |
| `image-crop-dialog.tsx` | `ImageCropDialog`: o diálogo de recorte, sobre o `Cropper` da biblioteca `react-easy-crop` e o `Slider` do shadcn/ui. |
| `crop-image.ts` | `cropImage(src, area)`: desenha o quadrado escolhido num `<canvas>` de 512×512 e o exporta em WebP, ou em PNG onde o navegador não gera WebP, como o Safari. A API aceita os dois. |
| `image-file.ts` | `IMAGE_TYPES`, `MAX_IMAGE_BYTES`, `isAcceptedImage()` e os textos `IMAGE_NOTE` e `IMAGE_REFUSED`: o que o navegador aceita recortar. |
| `image-kind.ts` | O tipo `ImageKind` (`photo` ou `logo`), o estado e o tipo das Server Actions do bloco (`ImageUploadState`, `ImageUploadAction`) e `IMAGE_PROBLEMS`, as mensagens de `invalid_image` e `storage_unavailable` no diálogo, as mesmas para a foto e o logo. |

As props do `ImageUploadBlock`:

| Prop | O que é |
|---|---|
| `kind` | `photo`, com a moldura redonda, ou `logo`, com a quadrada. |
| `avatar` | O `PersonAvatar` ou o `OrganizationAvatar`, no tamanho `xl`. |
| `imageUrl` | A URL da imagem, `null` sem ela: decide entre **Enviar** e **Trocar** e **Remover**. |
| `labels` | Os textos do tipo: `send` ("Enviar foto"), `change` ("Trocar foto"), `cropTitle` ("Recortar a foto") e `saveErrorTitle` ("Não foi possível salvar a foto"). |
| `upload` e `remove` | As Server Actions do envio, que recebe o recorte no campo `image`, e da remoção. |
| `editable` | Se quem vê pode trocar a imagem; `false` tira os botões e a nota. O padrão é `true`. |
| `notice` | O que aparece no lugar dos botões quando `editable` é `false`, como o aviso da conta sem email verificado. |

O bloco:

| Situação | O que mostra |
|---|---|
| Sem imagem | **Enviar foto** (**Enviar logo**) e, abaixo, a nota "JPEG, PNG ou WebP, até 10 MB.". |
| Com imagem | **Trocar foto** (**Trocar logo**) e **Remover**, e a nota. |
| Arquivo que o navegador recusa | "Use uma imagem JPEG, PNG ou WebP de até 10 MB." no lugar da nota, em vermelho, e nenhum diálogo. |
| `editable` falso | Só o avatar e o `notice`, quando há. |
| Sem JavaScript | O avatar e "Para enviar uma imagem, ligue o JavaScript do navegador.", sem os botões: o recorte precisa de JavaScript. |

- **O navegador aceita** JPEG, PNG e WebP de até 10 MB, pelo tipo que ele dá ao arquivo. Não é a garantia: a API confere os bytes do que chega.
- **Os botões não estão no HTML do servidor.** O bloco só os mostra depois de o React hidratar a página; antes, o HTML traz a frase sem JavaScript num `<noscript>`.
- **Remover não pede confirmação.** O botão envia o formulário da Server Action `remove`, com o `Spinner` enquanto espera; uma recusa aparece no lugar da nota.
- **A nota é a descrição do botão** (`aria-describedby`) e é anunciada quando vira um erro (`aria-live="polite"`).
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

## Abas que são links

`apps/web/src/components/navigation/link-tabs.tsx` tem o `LinkTabs`: abas em que cada uma é um link para uma página própria, com o visual do `Tabs` do shadcn/ui.

- **É uma navegação** (`<nav>`) com o nome da prop `label`, e a aba da página leva `aria-current="page"`.
- **Quem usa diz qual é a aba da página,** em `current`: o `LinkTabs` não lê a URL.
- **As abas rolam para o lado quando não cabem,** como no celular.
- **Quem usa:** as `OrganizationTabs`, da [área de uma organização](organizacoes.md#área-da-organização), e as `AccountTabs`, da [área da conta](paginas-de-conta.md#área-da-conta).

## Cartão da Zona de perigo

`apps/web/src/components/layout/danger-card.tsx` tem o `DangerCard`: um cartão com título, a explicação do que a ação faz e, abaixo, o que a feature puser, como o botão que abre o diálogo. É uma região (`role="region"`) com o nome do título.

Os três cartões da [Zona de perigo de uma organização](organizacoes.md#aba-zona-de-perigo) e o da [conta](paginas-de-conta.md#aba-zona-de-perigo) o usam.

## Erros de formulário

Os formulários de login e de cadastro, `login/login-form.tsx` e `register/register-form.tsx`, em `apps/web/src/features/auth/`, são os exemplos. O que todo formulário divide não conhece o domínio e fica fora das features, pronto para a próxima:

| Arquivo | O que tem |
|---|---|
| `src/lib/form/use-field-checks.ts` | O hook `useFieldChecks()`: junta os erros que a Server Action devolveu aos que o navegador confere, e devolve as props de cada campo, as linhas do alerta e o `onSubmit`. Confere `<input>`, `<textarea>` e `<select>`. Todo campo é `required`, menos os da opção `optional`, que o formulário pode enviar vazios. |
| `src/components/form/field-frame.tsx` | `FieldFrame`: o que todo campo tem em volta do controle, qualquer que ele seja: o rótulo, a descrição e o erro, e o `id`, o `aria-invalid` e o `aria-describedby` que o controle recebe. |
| `src/components/form/form-field.tsx` | `FormField`: um campo com um `<input>`, sobre o `FieldFrame`. |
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
| Sucesso que muda de página | `Alert` de sucesso na página de destino; veja [Avisos entre páginas](paginas-de-conta.md#avisos-entre-páginas). |
| Estado da conta, como o email não verificado | `Badge`. |

- **Sem os balões do navegador:** o `<form>` tem `noValidate`. A validação do HTML continua sendo a fonte da checagem no navegador: o formulário lê o `validity` do input e mostra a própria mensagem, em pt-BR.
- **Quando a checagem roda:** ao sair do campo e ao enviar, nunca enquanto o usuário digita. Um campo vazio só vira erro no envio. Sair do campo para o botão de enviar, ou para um link do formulário, como o **Esqueci a senha** do login, não mostra a mensagem: ela empurraria o botão ou o link para fora do clique.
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
