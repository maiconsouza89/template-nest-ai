# Plano de 07-organizacao-e-conta

## Desenho

Hoje (depois das ondas 2 e 3) o `OrganizationTab` e o `AccountTab` põem o `PageBar` e, dentro do `PageBody`, o cabeçalho (`OrganizationHeader`, com avatar de 40px e o nome em `text-3xl`; `AccountHeader`, com o `Person` `lg`), as abas (`LinkTabs`, pílulas do `Tabs` do shadcn, 32px), o aviso (`NoticeToast`, da `06`) e o conteúdo da aba. A foto e o logo ficam num bloco `ImageUploadBlock` no topo das abas Perfil e Geral, com **Enviar**/**Trocar** e **Remover** ao lado do avatar e a nota abaixo. Os grupos das abas Perfil, Segurança e Geral não têm card; a Zona de perigo é um `DangerCard` por ação (`components/layout/danger-card.tsx`). Na tabela de membros, "(você)" é texto cinza. No celular, as abas, a busca de membros, os menus "⋯", **Convidar**, **Carregar mais** e o botão do menu ficam abaixo de 44px.

Os frames que a task segue (node ids em `tasks/01-design/report.md`, Frames do contrato e Passo 14; os estados em `tasks/01-design/evidence/figma/round-02/desktop.tsv` e `mobile.tsv`):

| Frame | Node id | O que dá |
|---|---|---|
| `organization-members / owner / 1440` | `457:18050` | CA-09, CA-14: abas sublinhadas; selo "Você" ao lado do `Person`; busca de 320px |
| `organization-general / owner / 1440`, `no-logo`, `logo-menu`, `member` | `457:17761`, `480:46932`, `551:33000`, `480:47994` | CA-19: card Nome; botão do logo; menu; o membro sem botão e com o nome como texto no card, sem rodapé |
| `organization-danger / owner / 1440`, `member`, `no-eligible` | `457:19511`, `480:35471`, `480:35622` | CA-20: a caixa única; só "Sair" para o membro; a linha de transferir sem botão |
| `account-profile / no-photo / 1440`, `with-photo`, `photo-menu`, `file-refused`, `unverified`, `no-javascript`, `no-name` | `480:33479`, `480:33647`, `551:32820`, `480:34453`, `480:34793`, `480:34977`, `480:36618` | CA-73, CA-74 e os estados do botão e da linha abaixo do nome; cards Nome e Email |
| `account-security / default / 1440`, `only-this`, `no-javascript` | `459:18788`, `480:48809`, `480:49487` | CA-18: cards Senha e Sessões ativas; sem rodapé quando só há esta sessão |
| `account-danger / default / 1440`, `blocked` | `459:19097`, `480:58514` | a caixa da conta; o alerta abaixo da linha, o botão desabilitado à direita |
| `organization-members / owner / 390` | `465:2278` | CA-23: botão do menu, abas, busca, **Buscar**, **Convidar** e "⋯" com 44px |
| `organization-invitations / owner / 390` | `480:69709` | "⋯" e **Convidar** com 44px |
| `account-security / default / 390`, `account-profile / photo-menu / 390` | `465:2674`, `553:2855` | campos e botões dos cards com 44px; botão do avatar de 32px com toque de 44px; itens do menu com 44px |
| Componentes `SettingsCard`, `DangerZone`/`DangerZoneRow`, `AccountHeader`, `OrganizationHeader`, `TabsTrigger` (line) | `446:2079`, `446:2126`/`446:2107`, `557:2725`, `557:2917`, `106:295` | as medidas abaixo |

Medidas tiradas dos frames (o implementador confere no passo 1):

- **Abas** (`TabsTrigger` line): link de 36px no computador e 44px no celular, `px-3`, texto 14px `font-medium`; `gap-1` entre as abas; sem fundo no conjunto nem nas abas. A atual: texto `foreground` e borda de baixo de 2px `primary`. As outras: texto `muted-foreground`, sem linha.
- **Cabeçalho das áreas** (`AccountHeader`, `OrganizationHeader`): avatar `xl` (64px), `gap-4` até a identidade. O nome em 24px `font-semibold`, linha de 32px; na conta, o email em 14px `muted-foreground` abaixo; na organização, o selo do papel ao lado do nome. A linha abaixo do nome (na conta, abaixo do email) em 12px, linha de 16px: `destructive` na recusa, `muted-foreground` no aviso e no pedido de JavaScript.
- **Botão do avatar**: redondo, `outline`, fundo `background`, ícone `camera` do lucide de 16px, encostado no canto inferior direito do avatar (`absolute right-0 bottom-0`). 28px no computador; 32px no celular, com área de toque de 44px. Os nomes do Figma (`icon-xs` 28px, `icon-sm` 32px) não são os do `button.tsx` do web, em que `icon-sm` tem 28px e `icon`, 32px: valem os pixels.
- **Menu do avatar**: o `DropdownMenuContent` alinhado ao início do botão, abaixo dele; "Trocar foto"/"Trocar logo" e "Remover" (`variant="destructive"`); itens de 44px no celular.
- **SettingsCard**: `bg-card`, borda `border`, `rounded-xl`; o cabeçalho com `px-6 pt-6 pb-4` e o título em 18px `font-semibold`, linha de 28px; o conteúdo com `px-6 pb-6`, `gap-4`; os campos até 360px (`max-w-90`), de 36px no computador e 44px no celular; o rodapé com `border-t`, fundo `muted`, `px-6 py-3`, o botão à direita (`justify-end`), `w-40`, 44px no celular. O componente do Figma tem descrição e dica opcionais, e nenhum frame as liga (veja Decisões).
- **DangerZone**: `bg-card`, borda de 1px `destructive`, `rounded-xl`, uma linha por ação separada por borda. A linha: `px-6 py-4`, `flex-wrap`, `gap-x-6 gap-y-3`; à esquerda, o título em 14px `font-medium` e a descrição em 13px `muted-foreground`, `gap-1`, `min-w-60 flex-1`; à direita, o botão, 44px no celular. O que vai abaixo da linha (o alerta da conta bloqueada) ocupa a largura toda.
- **Selo "Você"**: o `Badge` `secondary`, ao lado do `Person`, na tabela e no item do celular.
- **Celular** (`465:2278`, `480:69709`): o botão do menu da barra com 44×44; a busca (`flex-1`) e **Buscar** de 44px; **Convidar** de 44px; "⋯" de 44×44; **Carregar mais** de 44px.

Depois desta task:

| Arquivo | O que muda |
|---|---|
| `apps/web/src/components/navigation/link-tabs.tsx` | O visual sublinhado das medidas acima, nos `className` dos links; o contêiner sem o `tabsListVariants` e sem fundo. Continua um `<nav aria-label>` com links e `aria-current="page"` na atual, e rola para o lado quando não cabe. Sem `tabsListVariants`, o `'use client'` e o comentário dele saem, se nada mais o pedir. |
| `apps/web/src/components/layout/settings-card.tsx` (novo) | `SettingsCard({ title, headingId?, children })`: um `<section aria-labelledby>` (região com o nome do título) com o `<h2>`; `SettingsCardContent({ children })`; `SettingsCardFooter({ hint?, children })`, com `data-slot="settings-card-footer"`. Em partes, para o `<form className="contents">` de um card envolver o conteúdo e o rodapé, com o botão dentro do form. Abaixo de `md`, os campos (`[data-slot=input]`, `[data-slot=input-group]`) e os botões do rodapé com 44px, pelo mesmo molde de `AUTH_FIELDS_CLASS` (`features/auth/auth-page.tsx`). `headingId` existe para quem liga outro elemento ao título (a lista de sessões). |
| `apps/web/src/components/layout/danger-card.tsx` | Passa a exportar `DangerZone({ children })`, a caixa (`data-slot="danger-zone"`, sem papel nem nome: as linhas é que são regiões), e `DangerZoneRow({ id?, title, description, action?, children? })` no lugar do `DangerCard`: a linha é um `<section aria-labelledby>` com o nome do título, como o card de hoje (os e2e acham "Excluir conta" e "Sair da organização" por `getByRole('region')`); `action` é o botão à direita; `children`, o que vai abaixo, na largura toda. A caixa separa as linhas com `divide-y`, então uma linha que não renderiza (transferir e excluir, para quem não é `owner`) não deixa borda sobrando. |
| `apps/web/src/components/image-upload/image-upload-block.tsx` | Mesmas props de hoje (o bloco é um só para a foto e o logo, `task.md`, Limites), e `labels` ganha `edit` ("Alterar foto"/"Alterar logo"). Renderiza duas células para a grade do cabeçalho (abaixo), num fragmento: a do avatar (`data-slot="image-upload"`), com o avatar e, sobre o canto, o botão; e a da linha abaixo do nome (`data-slot="image-upload-line"`, `aria-live="polite"`), vazia sem recusa. Sem imagem, o botão "Enviar foto" abre a escolha do arquivo; com imagem, "Alterar foto" é o `DropdownMenuTrigger` do menu "Trocar foto" (abre a escolha) e "Remover" (chama a ação de remover dentro de `startTransition`, sem confirmação, como hoje). O nome do botão é o `aria-label`; a nota `IMAGE_NOTE` é o `Tooltip` e a descrição acessível (`aria-describedby` para um `sr-only` com a nota). Removendo, o botão fica desabilitado com o `Spinner` no lugar do ícone. A recusa do arquivo e a da remoção vão na linha, em `destructive`. `editable={false}`: só o avatar, e a linha com `notice`, se houver. Antes de hidratar: só o avatar, e a linha com o `<noscript>` "Para enviar uma imagem, ligue o JavaScript do navegador.". O `ImageCropDialog`, a escolha, as recusas e os textos não mudam. O menu e o tooltip abrem dentro da célula do avatar, pela prop `container`. Exporta as classes das células (`AVATAR_CELL`, `LINE_CELL`), que o cabeçalho usa sem o bloco. |
| `apps/web/src/features/account/account-header.tsx` | O cabeçalho do frame: uma grade `grid-cols-[auto_minmax(0,1fr)]` com `grid-rows-[1fr_auto_auto_1fr]`, o avatar na coluna 1 nas quatro linhas, a identidade na linha 2 e a linha abaixo do nome na 3, para o par nome e linha ficar centrado no avatar. Prop nova `image?: React.ReactNode`: o bloco, que põe as duas células; sem ela, o `PersonAvatar` `xl` na `AVATAR_CELL`. A identidade: o nome, ou "Sem nome" em `muted-foreground`, com o selo "Administrador do sistema"; o email com o selo "Email não verificado"; os dois cortados com reticências. O `<h1 className="sr-only">Sua conta</h1>` fica. |
| `apps/web/src/features/organizations/organization-header.tsx` | O mesmo molde: o `OrganizationAvatar` `xl`, ou o bloco por `image`; o `<h1>` com o nome em 24px, cortado com reticências, e o selo do papel. |
| `apps/web/src/features/account/account-tab.tsx` | Prop nova `image?: (user: CurrentUser) => React.ReactNode`, passada ao `AccountHeader`. A raiz da feature não importa o fluxo `profile/` (`feature-root-not-to-flow`): quem compõe é a página. |
| `apps/web/src/features/organizations/organization-tab.tsx` | Prop nova `image?: (organization: Organization) => React.ReactNode`, passada ao `OrganizationHeader`. |
| `apps/web/src/features/account/profile/account-photo.tsx`, `apps/web/src/features/organizations/logo/organization-logo.tsx` | Os `LABELS` com `edit`; nada mais muda. |
| `apps/web/src/features/account/profile/account-profile.tsx` | Sem a prop `photo`: os cards (`nameForm`) e "Conta criada em". |
| `apps/web/src/features/account/profile/profile-form.tsx` | Dois cards: "Nome", com o `<form className="contents">` em volta do conteúdo (o `FormAlert` e o campo Nome) e do rodapé (**Salvar**); e "Email", fora do form, com o campo só de leitura e a descrição de hoje, sem rodapé (frames `459:18437`, `551:32820`). |
| `apps/web/src/features/account/password/change-password-form.tsx` | O card "Senha": o form em volta do conteúdo (o alerta e os três campos, que já são `PasswordInput`, da `03`) e do rodapé (**Alterar senha**). |
| `apps/web/src/features/account/sessions/session-list.tsx`, `account-sessions.tsx` | O card "Sessões ativas", com `headingId="active-sessions-title"` para a lista continuar com esse nome; **Encerrar as outras** sai do lado do título e vai para o rodapé, só quando há outra sessão (`480:48809`). A lista que a API não deu: o card com o texto de hoje, sem rodapé. **Encerrar** com 44px no celular. |
| `apps/web/src/features/organizations/detail/organization-general.tsx` | Sem a prop `logo`. O card "Nome": para quem pode renomear, o `nameForm`; para o membro, o nome como texto no conteúdo, sem rodapé (`480:47994`). "Criada em" abaixo. |
| `apps/web/src/features/organizations/rename/rename-organization-form.tsx` | O form em volta do conteúdo do card e do rodapé (**Salvar**). Se o card ficar em `organization-general.tsx` e o form só preencher as partes, tanto faz; o que importa é o botão dentro do form. |
| `apps/web/src/features/organizations/leave/leave-organization.tsx`, `transfer/transfer-ownership-card.tsx`, `delete/delete-organization.tsx` | `DangerCard` → `DangerZoneRow`, com o gatilho do diálogo em `action`. Os diálogos, os textos e quem vê cada linha não mudam. |
| `apps/web/src/features/account/deletion/account-danger.tsx` | A `DangerZone` com a `DangerZoneRow` "Excluir conta": `action` é o `DeleteAccount` ou, bloqueada, o **Excluir conta** desabilitado; `children`, o `SoleOwnerAlert` ou "Não foi possível carregar a Zona de perigo." (`480:58514`). |
| `apps/web/src/features/organizations/members/member-person.tsx` | "(você)" vira `<Badge variant="secondary">Você</Badge>`, depois do `Person`. Vale para a tabela e para o item do celular. |
| `apps/web/src/features/organizations/members/member-search.tsx` | Busca de 320px no computador (`md:w-80`, o form sem `flex-1`) e `flex-1` no celular; campo e **Buscar** com 44px no celular. |
| `members/member-menu.tsx`, `members/member-cards.tsx`, `members/member-list-items.tsx`, `invite/invitation-menu.tsx`, `invite/invitation-list-items.tsx`, `invite/invite-dialog.tsx` | Abaixo de `md`: "⋯" com 44×44, **Carregar mais** e **Convidar** (`InviteDialogButton`) com 44px. A linha de cima do item do celular com `min-h-11`. |
| `apps/web/src/app/(app)/account/page.tsx` | `image={(user) => <AccountPhoto user={user} />}` no `AccountTab`; o `AccountProfile` sem `photo`. Fora das áreas do `breakdown.json`. |
| `apps/web/src/app/(app)/organizations/[organizationId]/page.tsx` | `image={(organization) => <OrganizationLogo organization={organization} />}` no `OrganizationTab`; o `OrganizationGeneral` sem `logo`. Fora das áreas. |
| `apps/web/src/app/(app)/organizations/[organizationId]/danger/page.tsx` | As três linhas dentro de `<DangerZone>`. Fora das áreas. |
| `apps/web/src/components/layout/sidebar-toggle.tsx` | O `SidebarTrigger` com `max-md:size-11`: o botão do menu da barra do celular com 44×44 (CA-23, `465:2278`). O botão da barra da página, no computador, fica como está. Fora das áreas, e da `02`; o `(app)/layout.tsx`, que a `10` muda, não é tocado. |
| `apps/web/test/e2e/organization-account-layout.e2e-spec.ts` e `mobile-targets.e2e-spec.ts` (novos) | Os testes de aceitação. |

### Estados e larguras que o `spec.md` não cobre

| Estado ou largura | O que aparece | Fonte |
|---|---|---|
| Removendo a imagem | O botão do avatar desabilitado, com o `Spinner` no lugar da câmera; o menu fechado | `AccountHeader`, variante `state=removing` (`557:2648`) |
| Recusa do arquivo ou da remoção | A linha abaixo do nome em `destructive`, com o texto de hoje; some ao escolher um arquivo aceito | `480:34453` |
| Conta com o email não verificado | Sem botão; a linha "Verifique o seu email para enviar uma foto" em `muted-foreground` | `480:34793` |
| Membro da organização, na aba Geral | O logo sem botão e sem linha; o card Nome com o nome em texto e sem rodapé | `480:47994` |
| Sem JavaScript, nas abas Perfil e Geral de quem pode trocar | Sem botão; a linha "Para enviar uma imagem, ligue o JavaScript do navegador."; os cards e os forms funcionam | `480:34977` |
| As outras abas das duas áreas | O avatar de 64px sem botão e sem linha | `459:18788`, `457:18050` |
| Conta sem nome | "Sem nome" em `muted-foreground`, no tamanho do nome | `480:36618` |
| Nome ou email longos no cabeçalho | Cortados com reticências, sem empurrar as abas (o e2e de hoje em `account-profile.e2e-spec.ts`) | Hoje |
| Só esta sessão | O card "Sessões ativas" sem rodapé | `480:48809` |
| Transferir sem quem receba, ou sem a lista | A linha com a descrição de hoje e sem botão | `480:35622` |
| Zona de perigo da conta bloqueada | O **Excluir conta** desabilitado à direita; o alerta abaixo, na largura da caixa | `480:58514` |
| Celular (390) | Cabeçalho de 64px; botão do avatar de 32px com toque de 44px; cards com os campos na largura do card e os botões de 44px; as linhas da Zona de perigo com o botão abaixo do texto quando não cabe (`flex-wrap`) | `465:2674`, `553:2855` |
| Tema Escuro | Os mesmos tokens (`card`, `muted`, `destructive`, `primary`) | Frames com o modo Dark |

## Passos

1. **Ler os frames.** Pelo MCP do Figma (`create_session`; skill `figma:figma-design-to-code` antes do `get_design_context`), os frames e os componentes da tabela do Desenho. Ao fim: as medidas do Desenho conferidas, e uma diferença entre o frame e este plano voltou ao orquestrador.
2. **Testes de aceitação, falhando.** Com o ID no nome de cada teste. As abas da conta e da organização são rotas bloqueantes, sem esqueleto; em `/tasks`, esperar a lista pelo `openTasks` do `support.ts`, e não o esqueleto (relatório da `04`, Rodadas). Helpers novos vão no fim do `support.ts`: `avatarButton(page, name)` (o botão do cabeçalho, em `main`) e `chooseImageFrom(page, trigger, file)` (com `page.waitForEvent('filechooser')`; para "Trocar foto"/"Trocar logo", abre antes "Alterar …" e escolhe o item do menu).
   - `apps/web/test/e2e/organization-account-layout.e2e-spec.ts`:
     - `CA-09`: na aba Membros de Acme, o link "Membros" do `<nav>` "Seções da organização" com `aria-current="page"`, `border-bottom-width` de 2px e `border-bottom-color` igual à cor de um elemento-sonda com `color: var(--primary)`, criado por `page.evaluate`; as outras abas sem `aria-current`, fundo transparente e `border-bottom-color` transparente (ou largura 0).
     - `CA-14`: `nameAccount(ANA, 'Ana Souza')`; a 1440, a linha de ana com "Ana Souza" e, na mesma célula, um `[data-slot="badge"]` com "Você", à direita do nome; nenhuma linha com "(você)"; a linha de outro membro sem o selo.
     - `CA-18`: `endSessions`/outra sessão aberta como em `account-security.e2e-spec.ts`; em `/account/security`, a `region` "Senha" com **Alterar senha** dentro do `[data-slot="settings-card-footer"]`, e a `region` "Sessões ativas" com **Encerrar as outras** no rodapé dela.
     - `CA-19`: ana, `owner` de Acme sem logo; na aba Geral, a `region` "Nome" com **Salvar** no rodapé; nenhuma região ou título "Logo"; o botão "Enviar logo" com a caixa dentro da do avatar do cabeçalho ampliada em 8px e o centro no quadrante inferior direito dela.
     - `CA-20`: `addMember(…, BIA, 'member')`; na aba Zona de perigo, as três regiões "Sair da organização", "Transferir a propriedade" e "Excluir a organização" dentro de um `[data-slot="danger-zone"]` só, com a borda na cor de uma sonda `var(--destructive)`; o botão de cada região à direita do título (a borda direita do botão a até 24px da da caixa) e na mesma faixa vertical da região.
     - `CA-73`: ana sem foto, em `/account` (a aba Perfil; o cenário diz `/account/profile`, veja Decisões); o botão "Enviar foto" sobre o canto inferior direito do avatar, como no CA-19; nenhuma região ou título "Foto"; clicar abre a escolha do arquivo (`filechooser`).
     - `CA-74`: `setPhoto(ANA)`; "Alterar foto" abre um menu com os `menuitem` "Trocar foto" e "Remover"; "Remover" tira a foto (o avatar do cabeçalho sem `<img>`, com as iniciais) e o botão passa a "Enviar foto". E "Trocar foto" abre a escolha do arquivo.
     - Fora dos cenários: a recusa de um GIF aparece na linha abaixo do nome, em `destructive`, e nenhum diálogo abre; a conta com o email não verificado vê a linha do aviso e nenhum botão; o membro da organização não vê botão na aba Geral; sem JavaScript (`signInWithoutJavaScript`), sem botão e com a linha que pede JavaScript, e o card Nome salva o nome; nas abas Segurança e Membros, o cabeçalho sem botão; o axe sem violações nas abas Perfil, Segurança, Zona de perigo, Geral e Membros, nos dois temas, e com o menu do avatar aberto.
   - `apps/web/test/e2e/mobile-targets.e2e-spec.ts`:
     - `CA-23`: a 390×844, em `/tasks` com tarefas (pelo `openTasks`): o botão do menu da barra, os chips, o campo de busca, **Buscar**, a ordenação, "Nova tarefa" e cada item da lista com `height >= 44`; depois, na aba Membros de Acme com outro membro e com convites liberados para ana: o botão do menu, cada aba, o campo de busca, **Buscar**, **Convidar**, cada "⋯" e cada item da lista com `height >= 44`. Só os visíveis (`filter({ visible: true })`).
     - Fora do cenário: na aba Convites, "⋯" e **Convidar** com 44px; em `/account/security`, os campos e os botões dos cards com 44px; em `/account`, o ponto 20px fora da caixa do botão do avatar, para baixo e para a direita mas dentro dos 44px, cai no botão (`document.elementFromPoint`), e cada item do menu aberto tem 44px.

   Ao fim: os testes existem e falham porque as abas, os cards, a caixa, o selo, o botão do avatar e os 44px não existem.
3. **Unitários.**
   - `components/navigation/link-tabs.spec.tsx`: um link por aba, a atual com `aria-current="page"` e a classe da borda `primary`, nenhuma com fundo.
   - `components/layout/settings-card.spec.tsx` (novo): a região com o nome do título; o `headingId` dado no `<h2>`; o rodapé com `data-slot`, com e sem dica.
   - `components/layout/danger-card.spec.tsx` (novo): a caixa sem papel; cada linha uma região com o nome do título, a ação e o que vai abaixo.
   - `components/image-upload/image-upload-block.spec.tsx`: reescrito para o botão: sem imagem, "Enviar foto" com a descrição da nota; com imagem, "Alterar foto" abre o menu com "Trocar foto" e "Remover"; "Remover" chama a ação; a recusa na linha; `editable={false}` com e sem `notice`; o HTML do servidor (`renderToString`) sem botão e com o `<noscript>`.
   - `account-header.spec.tsx`, `organization-header.spec.tsx`: o avatar de 64px sem `image`; o `image` no lugar dele; "Sem nome"; os selos.
   - `member-table.spec.tsx`, `member-cards.spec.tsx`: "Você" num selo, e não "(você)".
   - Ajustar `organization-general.spec.tsx`, `account-profile.spec.tsx`, `organization-logo.spec.tsx`, `transfer-ownership-card.spec.tsx`, `leave-organization.spec.tsx`, `delete-organization.spec.tsx` e `sole-owner-alert.spec.tsx` ao que mudou.

   Ao fim: os unitários novos falham pelo motivo certo, e os ajustados compilam.
4. **Os componentes compartilhados.** `link-tabs.tsx`, `settings-card.tsx`, `danger-card.tsx`, `image-upload-block.tsx` e `sidebar-toggle.tsx`. Ao fim: os unitários deles passam e o CA-09 passa.
5. **Os cabeçalhos e o botão do avatar.** `account-header.tsx`, `organization-header.tsx`, `account-tab.tsx`, `organization-tab.tsx`, `account-photo.tsx`, `organization-logo.tsx` e as duas páginas. Ao fim: CA-73, CA-74 e a parte do botão do CA-19 passam.
6. **Os cards.** `profile-form.tsx`, `account-profile.tsx`, `change-password-form.tsx`, `session-list.tsx`, `account-sessions.tsx`, `organization-general.tsx` e `rename-organization-form.tsx`. Ao fim: CA-18 e CA-19 passam.
7. **As zonas de perigo.** `leave-organization.tsx`, `transfer-ownership-card.tsx`, `delete-organization.tsx`, `account-danger.tsx` e `danger/page.tsx`. Ao fim: CA-20 passa.
8. **A tabela de membros e os 44px.** `member-person.tsx`, `member-search.tsx`, os menus, os "Carregar mais" e o `InviteDialogButton`. Ao fim: CA-14 e CA-23 passam.
9. **Os testes de hoje.** Corrigir, no mesmo commit, os que a mudança quebra (achar por `grep` de `image-upload`, `Enviar foto`, `Trocar foto`, `Trocar logo`, `'Remover'`, `(você)`, `JPEG, PNG ou WebP`):
   - `test/e2e/account-photo.e2e-spec.ts`, `organization-logo.e2e-spec.ts` e `upload-a11y.e2e-spec.ts`: os helpers `block`/`blockButton` passam a usar o botão do avatar e o menu ("Trocar foto" e "Remover" viram `menuitem`); a nota deixa de ser texto visível e passa a ser a descrição do botão (`toHaveAccessibleDescription`); a recusa, a linha abaixo do nome. O que os testes afirmam do recorte, do envio e das recusas da API não muda.
   - `test/e2e/organization-members.e2e-spec.ts`: "(você)" vira o selo "Você" (linha 106 de hoje e o comentário da 53).
   - `test/e2e/account-security.e2e-spec.ts`, `account-profile.e2e-spec.ts`, `account-danger.e2e-spec.ts`, `account-a11y.e2e-spec.ts`, `organization-leave.e2e-spec.ts`, `organization-transfer.e2e-spec.ts`, `organization-delete.e2e-spec.ts`, `organization-detail.e2e-spec.ts`, `organization-rename.e2e-spec.ts` e `organization-roles.e2e-spec.ts`: o que mudar de lugar ou de visual (o **Encerrar as outras** no rodapé; o `<h1>` da organização em 24px; as regiões das linhas).

   Ao fim: `E2E_WEB_PORT=3937 E2E_FAKE_API_PORT=4937 pnpm test:e2e` passa inteiro, com as portas livres antes (`ss -ltnp | grep -E ':(3937|4937) '`) e o `apps/web/.next` apagado (Lições, "Os e2e do web exigem o build do commit e as portas livres").
10. **Conferir contra os frames.** No build de produção, nos dois temas, a 1440 e a 390: cada tela ao lado do frame da tabela do Desenho; o caso mais largo (o nome de 100 caracteres no cabeçalho, a descrição longa da linha de excluir a organização, a recusa do arquivo na linha); o texto de cada rótulo, botão e item de menu igual ao do frame (Lições, "Texto de um quadro do Figma…").
11. **Passos de qualidade e checks.** `/simplify`, `/code-review` e os checks do `.mass-spec/context.md`, seção Checks, com `E2E_WEB_PORT=3937 E2E_FAKE_API_PORT=4937` no `pnpm test:e2e`, lendo a linha `Cached:` do lint e dos testes (Lições).

## Convenções

- As portas dos e2e desta task são 3937 e 4937 (`breakdown.md`, Recursos isolados).
- As abas continuam links, com `aria-current="page"` na atual (`task.md`, Limites; [Componentes](../../../../docs/web/reference/componentes.md#abas-que-são-links)).
- As ações, os diálogos e as regras de quem vê cada uma não mudam; o recorte, o envio, a remoção, as recusas e os textos deles também não (`task.md`, Limites; `spec.md`, Premissas, Configurações em cards e zona de perigo).
- O `ImageUploadBlock` é um só para a foto e o logo (`task.md`, Limites).
- Os avisos das áreas continuam no `NoticeToast` da `06`; esta task não muda os arquivos de aviso nem os põe de volta na página (`task.md`, Dependências; `breakdown.md`, Pontos de conflito, "Os avisos das features").
- A raiz de uma feature não importa um fluxo dela: a página compõe o bloco da imagem no cabeçalho pela prop `image` (`apps/web/.dependency-cruiser.cjs`, `feature-root-not-to-flow`).
- `SettingsCard`, `DangerZone` e o `ImageUploadBlock` não importam nada de `src/features/` (`apps/web/.dependency-cruiser.cjs`, `components-not-to-features-or-app`).
- O menu e o tooltip do botão do avatar recebem `container`, um elemento dentro do `<main>` ([Componentes](../../../../docs/web/reference/componentes.md), shadcn/ui e O que o template mudou, `tooltip.tsx`).
- Helpers novos só no fim do `test/e2e/support.ts` (`breakdown.md`, Pontos de conflito, `apps/web/test/e2e/`).

## Decisões para o relatório final

Tomadas pela opção recomendada, como o usuário mandou:

1. **Cards sem descrição e sem dica.** O `spec.md` (Premissas, Configurações em cards e zona de perigo) dá a cada card "título, descrição, os campos e um rodapé com uma dica à esquerda e o botão à direita". Os frames aprovados (`459:18437`, `459:18788`, `457:17761`) mostram só o título, os campos e o rodapé com o botão, e o card Email sem rodapé; nem o `spec.md` nem os frames dão os textos. Vale o frame: o `SettingsCard` aceita descrição e dica, e nenhum card as usa.
2. **CA-73 em `/account`.** O cenário diz `/account/profile`; a aba Perfil fica em `/account` (`apps/web/src/app/(app)/account/page.tsx`; relatório da `06`, Desvios). O teste usa `/account`, sem mudar URL.
3. **"Convidar" no celular continua na linha de ações do alto.** Os frames `465:2278` e `480:69709` o põem abaixo das abas (e, em Membros, abaixo da busca), e o `spec.md` diz "abaixo do título"; o `PageBar` da `02` o põe acima do cabeçalho em todas as páginas, como no detalhe da tarefa. A task só lhe dá 44px; mudar o lugar vale para todas as páginas e é do contrato da `02`.
4. **Barra do celular de 48px.** Os frames têm 56px; o botão de 44px cabe nos 48 de hoje, e o `(app)/layout.tsx` não é tocado (é ponto de conflito da `10`).
5. **Abas de 36px no computador**, como o frame, no lugar dos 32px de hoje; 44px no celular.
6. **"Encerrar as outras" no rodapé do card** "Sessões ativas", como o CA-18 e o frame, e não mais ao lado do título.

## Textos sem fonte

Nenhum. Os nomes "Enviar foto", "Alterar foto", "Trocar foto", "Enviar logo", "Alterar logo", "Trocar logo", "Remover" e "Você" vêm do `spec.md`; os títulos dos cards, dos frames; a nota, as recusas, o aviso e o pedido de JavaScript são os de hoje (`components/image-upload/image-file.ts`, `image-upload-block.tsx`, `account-photo.tsx`).

## Ações ⚠️ previstas

- Tirar os botões **Enviar foto**/**Enviar logo**, **Trocar foto**/**Trocar logo** e **Remover** de ao lado do avatar e pôr no lugar o botão do avatar ("Enviar foto"/"Enviar logo" ou "Alterar foto"/"Alterar logo") com o menu "Trocar foto"/"Trocar logo" e "Remover" (`spec.md`, Premissas, Configurações em cards e zona de perigo; CA-73, CA-74). A nota dos arquivos deixa de ser texto visível e vira a dica e a descrição do botão.
- Trocar o texto "(você)" da tabela de membros pelo selo "Você" (`spec.md`, Premissas, Abas, filtros e tabelas; CA-14).
- Mudar de lugar, sem renomear, **Encerrar as outras**: do lado do título "Sessões ativas" para o rodapé do card (CA-18).
- Tirar o campo Email do form do perfil, sem tirá-lo da página: ele vai para o card "Email", só de leitura, como hoje (frame `459:18437`).
