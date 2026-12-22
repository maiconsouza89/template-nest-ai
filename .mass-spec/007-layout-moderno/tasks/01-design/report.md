# Relatório de `01-design`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 2, commit `e93e819916c839e73d71bb349d0ab268b97c1408`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-72 | O design cobre os cenários e os estados | `evidence/figma/round-02/check_ca72_r02.py` sobre a leitura do Figma da rodada 02 (`desktop.tsv`, `mobile.tsv`, `extra.json`), mais as capturas por Section | atendido | `evidence/CA-72.md` (execuções 58 a 82) |

### Frames do contrato

Os node ids que as tasks do web abrem. Os quadros de estado, 157 no computador e 62 no celular, estão com o node id em `evidence/figma/round-02/desktop.tsv` e `mobile.tsv`. Os seis "/ dark" do contrato são os quadros claros abaixo, com o modo Dark da coleção Semantic escolhido na página, como manda o "Conventions" (`154:7`).

| Frame | Node id | Cenários |
|---|---|---|
| `tasks / with-data / 1440` | `452:15345` | CA-01, CA-02, CA-07, CA-10, CA-12, CA-21, CA-22 |
| `tasks / deleted-author / 1440` | `452:15866` | CA-13 |
| `tasks / first-use / 1440` | `452:16411` | CA-36 |
| `tasks / first-use-member / 1440` | `452:16513` | CA-37 |
| `tasks / no-results / 1440` | `452:16271` | busca sem resultado |
| `tasks / toast / 1440` | `454:17131` | CA-38 |
| `task-new / default / 1440` | `454:16985` | CA-08 |
| `task-detail / default / 1440` | `454:16346` | CA-03, CA-15 |
| `task-detail / no-description / 1440` | `454:16519` | CA-16 |
| `task-detail / long-title / 1280` | `454:16671` | CA-06 |
| `task-detail / narrow / 800` | `454:16828` | CA-17 |
| `organization-general / owner / 1440` | `457:17761` | CA-04 |
| `organization-general / no-logo / 1440` | `480:46932` | CA-19 |
| `organization-members / owner / 1440` | `457:18050` | CA-09, CA-14 |
| `organization-invitations / owner / 1440` | `457:19077` | aba Convites |
| `organization-danger / owner / 1440` | `457:19511` | CA-20 |
| `organizations-list / default / 1440` | `457:16963` | lista de organizações |
| `account-profile / default / 1440` | `459:18437` | aba Perfil |
| `account-profile / no-photo / 1440` | `480:33479` | CA-73 |
| `account-profile / photo-menu / 1440` | `551:32820` | CA-74 |
| `account-security / default / 1440` | `459:18788` | CA-05, CA-18, CA-34 |
| `account-danger / default / 1440` | `459:19097` | zona de perigo da conta |
| `home / default / 1440` | `459:19308` | Início |
| `command-palette / empty / 1440` | `459:19479` | CA-43, CA-45 |
| `command-palette / search / 1440` | `459:19673` | CA-47 |
| `command-palette / organizations / 1440` | `459:19749` | CA-49 |
| `command-palette / shortcuts / 1440` | `459:19835` | CA-54 |
| `login / default / 1440` | `461:20447` | CA-27, CA-29, CA-30, CA-31, CA-34 |
| `login / error / 1440` | `461:20583` | login com erro |
| `login / password-shown / 1440` | `461:20712` | CA-32 |
| `register / default / 1440` | `461:20837` | CA-29, CA-34 |
| `register-invitation / default / 1440` | `461:20975` | CA-29, CA-34 |
| `forgot-password / default / 1440` | `461:21102` | CA-29 |
| `reset-password / default / 1440` | `461:21207` | CA-29, CA-34 |
| `verify-email / default / 1440` | `461:21340` | CA-29 |
| `accept-invitation / default / 1440` | `461:21427` | CA-29 |
| `getting-started / organization / 1440` | `463:21762` | CA-55, CA-57 |
| `getting-started / invitations / 1440` | `463:21835` | CA-59 |
| `getting-started / invalid-email / 1440` | `463:21938` | CA-60 |
| `getting-started / task / 1440` | `463:22048` | CA-63 |
| `shell / getting-started-1 / 1440` | `463:22141` | CA-67 |
| `shell / getting-started-2 / 1440` | `463:22331` | cartão com 2 de 3 |
| `tasks / with-data / 390` | `464:2077` | CA-10, CA-23, CA-24, CA-25, CA-26 |
| `task-detail / default / 390` | `464:2411` | CA-17 |
| `organization-members / owner / 390` | `465:2278` | CA-09, CA-23 |
| `account-security / default / 390` | `465:2674` | CA-18, CA-34 |
| `login / default / 390` | `464:2709` | CA-28 |
| `getting-started / invitations / 390` | `464:2891` | CA-59 |
| `shell / menu-open / 390` | `465:3254` | CA-67 |

Os cenários de CA-01 a CA-71, o CA-73 e o CA-74 que não estão na tabela não têm tela própria: são comportamento (clique, teclado, tempo, recarga, sem JavaScript) ou a ausência de algo que outro quadro já mostra (`reviews/round-01.md`, O que passou).

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador da rodada 02 na pasta principal, no commit `e93e819`, todos com saída 0:

| Check | Resultado |
|---|---|
| `pnpm lint` (e sem cache: `pnpm exec turbo run lint check-types lint:arch --force` e `pnpm exec prettier --check .`) | passou, 6 tasks e a formatação |
| `pnpm build` (e `pnpm exec turbo run build --force`) | passou |
| `pnpm test` (e `pnpm exec turbo run test --force`) | passou: API com 21 arquivos e 223 testes; web com 142 arquivos e 1029 testes |
| `pnpm test:int` | passou: 9 arquivos e 108 testes |
| `pnpm test:e2e` | passou: API com 12 arquivos e 309 testes; web com 442 testes Playwright |

## Desvios do contrato ou do plano

- **Grafia dos quadros:**
  - os seis "/ dark" não existem como quadro: o tema escuro é o modo Dark da coleção Semantic escolhido na página, como manda o "Conventions";
  - os quadros de rota levam `/ default /`, como no contrato;
  - `organizations-list`, `task-new` e `task-detail` seguem o contrato, e não a rota;
  - `tasks / toast / 1440` mostra a página da tarefa.
- **Estados fundidos:**
  - `task / no-optionals / 1440` foi para `task-detail / no-description / 1440` (`454:16519`);
  - `organization-members / names / 1440` foi para `organization-members / owner / 1440` (`457:18050`);
  - `account-profile / unverified` e `organization-general / member`, que estavam em duas Sections, ficaram com um quadro só, na Section Upload.
- **Renomes dos estados** para o nome de página do contrato: `new-task`→`task-new`, `task`→`task-detail`, `organizations`→`organizations-list`, `tasks / empty`→`tasks / first-use`, `tasks / search-empty`→`tasks / no-results`, `home / named`→`home / default`, `user-menu / named` e `no-name`→`home / account-menu` e `home / account-menu-no-name`.
- **Section da paleta:** só no computador; o celular não tem quadro de paleta.
- **Fora dos moldes:** `not-found` e `error` ficam sem `ShellFrame` e sem `AuthSplit`. O `spec.md` as deixa fora do shell e sem painel.
- **Campos de 36px nas páginas de conta** e alguns controles de 36 ou 32px nos quadros com sessão do celular, contra os 44px do `spec.md` (Páginas de conta em duas metades; Celular). O implementador levou o desvio ao gate (`reviews/round-02.md`, Observações 1 e 2).

## Observações de convenção

Estão detalhadas em `reviews/round-02.md`, Observações de convenção. Em resumo:

1. Campos de 36px no `AuthSplit`, em 38 quadros.
2. Controles abaixo de 44px em quadros com sessão do celular fora do CA-23.
3. Quatro diálogos do celular com o fundo opaco, que esconde a página (`480:71479`, `480:70992`, `480:71097` e `480:68683`).
4. Não há Section da paleta no celular.
5. `home / menu-open / 390` e `shell / menu-open / 390` mostram a gaveta aberta.
6. Nenhum verificador conferiu as versões nomeadas, porque o MCP não lê o histórico.
7. Continuam da rodada 01:
   - o raio 10 sem variável nos círculos da trilha;
   - "Nova tarefa" sobre "Carregar mais" em `464:2077`;
   - a aba "Zona de perigo" cortada em `465:2278`;
   - "AL" num círculo no `OrganizationSwitcher`;
   - "Olá!" em `shell / menu-open / 390` e "Olá, Ana!" em 1440;
   - a seta do "Papel" no meio do campo nos primeiros passos.
8. As capturas da rodada 02 são por Section, e não quadro a quadro.

## Pendências

- **Gate da onda 2.** Decidir entre os 44px do `spec.md` e os 36px dos quadros, nos campos do `AuthSplit` e nos controles com sessão do celular, antes de as tasks do web abrirem os frames.
- **Gate da onda 2.** Decidir se os quatro diálogos do celular mostram a página atrás, como no computador.
- **Gate da onda 2.** Aprovar os textos do painel da marca, que vêm do protótipo, e a tabela de textos sem fonte.
- **Gate da onda 2.** Confirmar no histórico do arquivo as versões "antes do layout moderno" e "layout moderno — rodada 02".

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- **Rodada 01** (`fc360db`): não atendido. Achado 1: "Convidado por" (`457:19077`) e os itens da aba Membros no celular (`465:2278`) mostravam uma letra e o email, sem o nome. Os 46 quadros novos ficavam numa Section "Layout moderno", ao lado das seções antigas.
- **Rodada 02** (`e93e819`): atendido.
  - O achado 1 foi corrigido com o `Person`, "Sem nome", os papéis alinhados e o avatar quadrado da organização.
  - Pela Q-01-001 e pela Q-01-002, os quadros novos foram para o lugar dos antigos, nas Sections de assunto, e os estados antigos foram redesenhados no layout novo: 157 quadros no computador e 62 no celular, sem nome repetido.
  - A Section "Layout moderno" foi removida, e as Sections da paleta e dos primeiros passos foram criadas.
  - O "Conventions" foi atualizado.

## Passo 14: botão do avatar

Feito no arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`) pelas Q-01-005 e Q-01-006. A troca da foto e do logo fica no cabeçalho da área, num botão de câmera sobre o avatar de 64px, e os cards Foto e Logo saíram. Antes houve uma primeira montagem, com o botão sobre um avatar de 96px dentro do card, desfeita pela Q-01-006 sem voltar o histórico. As conferências, as capturas e os scripts estão em `evidence/figma/avatar-button/` (`output.md`).

**Versões nomeadas:**
- "layout moderno — antes do botão do avatar" (`2434492037805759825`);
- "layout moderno — botão do avatar" (`2434487799404455277`).

### Componentes (Componentes, `22:4`)

| Componente | Node id | O que mudou |
|---|---|---|
| `Icon/camera` | `551:2515` | Novo, o camera do lucide, 16px, no frame Icons. |
| `Avatar` | `104:266` | Ganhou `size=xl` (64px, ligado a `spacing/16`): `556:2478` (circle, sem imagem), `556:2480` (circle, com imagem), `556:2483` (square, sem imagem), `556:2485` (square, com imagem). |
| `AccountHeader` | `557:2725` | Novo conjunto de 14 variantes (tabela abaixo). |
| `OrganizationHeader` | `557:2917` | Novo conjunto de 14 variantes (tabela abaixo). |
| `ImageUpload` | `328:1224`, removido | O bloco de envio antigo, com os botões ao lado do avatar, saiu: nenhum quadro o usa mais. O `ImageUpload` intermediário (`551:2733`) também saiu. O frame de documentação `328:999` passou a se chamar "Area Header" e documenta os dois cabeçalhos. |

**Eixos e propriedades dos cabeçalhos:**
- `image` (false, true) × `button` (none; sm, com o `Button` outline `icon-xs` de 28px; touch, com o `icon-sm` de 32px num `touch-target` de 44×44) × `state` (default; removing, com o `Button` em loading) × `line` (none; error, a recusa em destructive; notice, o aviso ou o pedido de JavaScript em muted-foreground);
- propriedades `name` e `line-text`, e os selos: `show-name-badge`, `email` e `show-email-badge` na conta; `show-role-badge` na organização;
- o botão usa o `Icon/camera` e o raio `radius-4xl`, e se chama "Enviar foto" ou "Alterar foto", "Enviar logo" ou "Alterar logo".

| Variante (image, button, state, line) | AccountHeader | OrganizationHeader |
|---|---|---|
| false, none, default, none | `557:2478` | `557:2726` |
| false, none, default, notice | `557:2492` | `557:2736` |
| false, sm, default, none | `557:2506` | `557:2746` |
| false, sm, default, error | `557:2524` | `557:2760` |
| false, touch, default, none | `557:2542` | `557:2774` |
| false, touch, default, error | `557:2561` | `557:2789` |
| true, none, default, none | `557:2580` | `557:2804` |
| true, none, default, notice | `557:2595` | `557:2815` |
| true, sm, default, none | `557:2610` | `557:2826` |
| true, sm, default, error | `557:2629` | `557:2841` |
| true, sm, removing, none | `557:2648` | `557:2856` |
| true, touch, default, none | `557:2666` | `557:2870` |
| true, touch, default, error | `557:2686` | `557:2886` |
| true, touch, removing, none | `557:2706` | `557:2902` |

### Quadros novos

| Quadro | Node id | Página › funcionalidade › fluxo | Menu |
|---|---|---|---|
| `account-profile / photo-menu / 1440` | `551:32820` | Telas no computador › Conta › Perfil e foto | `551:32976`: "Trocar foto" e "Remover" (destructive), sob o botão |
| `organization-general / logo-menu / 1440` | `551:33000` | Telas no computador › Organizações › Geral e logo | `551:33142`: "Trocar logo" e "Remover" |
| `account-profile / photo-menu / 390` | `553:2855` | Telas no celular › Conta › Perfil e foto | `553:2940`: os dois itens com 44px |

Os menus são o `DropdownMenuContent`, como nos outros quadros de menu do arquivo. Cada quadro novo fica logo depois de `with-photo` ou `with-logo` no fluxo, e os quadros seguintes andaram uma posição.

### Quadros mudados (editados no lugar: nome, node id e fluxo de antes)

- **Cabeçalho de 64px sem o botão:** os 80 quadros das duas áreas trocaram o cabeçalho em FRAME pela instância de `AccountHeader` ou `OrganizationHeader`, com o nome, o email, os selos, a imagem e as iniciais de antes. São 65 no computador e 15 no celular: todos os `organization-*`, `account-*` e os `dialog-*` dessas áreas.
- **Botão de câmera, sem o card Foto ou Logo:**
  - computador: os 9 `organization-general / *` de antes, menos `member`, e os 15 `account-profile / *`, menos `unverified` e `no-javascript`, além dos dois quadros novos;
  - celular: `organization-general / owner`, `with-logo` e `crop-logo` 390, e `account-profile / default`, `with-photo` e `crop-photo` 390.
- **Sem botão, com a linha abaixo do nome:**
  - `account-profile / unverified / 1440`: "Verifique o seu email para enviar uma foto";
  - `account-profile / no-javascript / 1440`: "Para enviar uma imagem, ligue o JavaScript do navegador.";
  - `account-profile / file-refused / 1440` tem o botão e a recusa em destructive.
- **Sem botão e sem linha:** `organization-general / member / 1440`.
- **Recorte:** os quadros `crop-*`, `saving` e `dialog-error` continuam com o diálogo, sobre a página já sem o card.
- O "Conventions" (`154:7`) ganhou o item "Cabeçalho das áreas" (`560:26695`), em Montagem e página.

### Checks do passo 14

Todos passaram nas duas páginas (`evidence/figma/avatar-button/output.md`):
- nenhum card "Foto" ou "Logo";
- nenhum "Enviar foto", "Trocar foto", "Enviar logo", "Trocar logo" ou "Remover" fora de um menu;
- o botão fica dentro do avatar ampliado em 8px, no canto inferior direito, em todos os 23 quadros do computador e 7 do celular que o têm, com toque de 44px no 390;
- nenhum botão nas outras abas;
- avatar de 64px nos 80 cabeçalhos;
- os três quadros novos ficam nos fluxos deles, sem sobreposição;
- o que os passos 11, 12 e 13 conferiam continua valendo, e nenhum node id de antes mudou.

### Desvios

- **Raio do Avatar xl redondo:** é 32px fixo. Nenhuma variável de raio chega à metade de 64px; o `radius-4xl` tem 26px. Está anotado no "Conventions" e na documentação do Avatar.
- **Botão de 32px no celular:** fica num `touch-target` de 44×44 sem preenchimento, como pedem o `spec.md` e o passo. Para isso, a conferência de controles de 44px do passo 12 passou a aceitar um `Button` menor quando ele está num `touch-target` de 44px ou mais (`check_step14.tpl.js`).
- **Linha abaixo do nome, na conta:** fica abaixo do email, que já é a linha logo abaixo do nome. Na organização, fica logo abaixo do nome.
- **"Remover" fora das abas Perfil e Geral:** a conferência do texto "Remover" fora de menu vale só para as abas Perfil e Geral. Nas outras abas, "Remover" é a ação de outros diálogos, como o de remover membro, e não da imagem.
- **Restos internos de cards removidos:** o `getInstancesAsync` do `ImageUpload` intermediário ainda achava 33 instâncias, todas fora de qualquer página: são restos do slot dos cards removidos, que a API não deixou apagar. Elas não aparecem em nenhuma página, e o conjunto foi removido.
- **Frames de documentação em Componentes:** os que estão à direita do "Area Header" foram deslocados para a direita para não sobrepor o frame, que ficou mais largo. As sobreposições que já existiam entre Icons, Button, Input, Textarea, Label, Select, Separator, Alert e Table, de antes do passo, continuam.

### Correção da verificação

A verificação do passo 14 (`reviews/avatar-button.md`) reprovou por um achado, que foi corrigido junto com a observação 7. As conferências e as capturas estão em `evidence/figma/avatar-button-fix/` (`output.md`).

**Versões nomeadas:**
- "layout moderno — botão do avatar, antes da correção" (`2434491952430497494`);
- "layout moderno — botão do avatar, correção" (`2434517059732486613`).

**Achado 1, "Sem nome" em cinza:**
- O `AccountHeader` (`557:2725`) ganhou o eixo `name` (set, empty) e agora tem 28 variantes. As 14 de antes passaram a `name=set`, com os mesmos node ids.
- As 14 novas, de `name=empty`, trazem "Sem nome" em `muted-foreground`, com o tamanho do nome, como o `Person` do web:
  - `570:2536`, `570:2548`, `570:2560`, `570:2575`, `570:2590`, `570:2606`, `570:2622`;
  - `570:2635`, `570:2648`, `570:2664`, `570:2680`, `570:2696`, `570:2713`, `570:2730`.
- O cabeçalho de `account-profile / no-name / 1440` (`480:36618`) passou a `name=empty`. Nenhum outro quadro das duas páginas tem a conta sem nome no cabeçalho.
- No mesmo quadro, o "Sem nome" do menu da conta, no menu lateral, passou de `sidebar-foreground` a `muted-foreground`, como em `home / no-name` e `home / account-menu-no-name`.

**Observação 7, fotos de exemplo:**
- Nos quadros da conta, o cabeçalho e o menu lateral mostram a mesma imagem.
- **Com a foto da Ana:**
  - `account-profile / default`, `saved`, `invalid`, `submitting`, `system-admin`, `with-photo` e `photo-menu`;
  - todos os `account-security / *` e `account-danger / *`, que antes mostravam "AS" no computador e no celular.
- **Sem imagem:** `no-name`, `unverified`, `no-photo`, `crop-photo`, `saving`, `dialog-error`, `file-refused`, `removed` e `no-javascript`.
- `account-profile / with-photo / 390` tinha a imagem genérica da Biblioteca no cabeçalho e passou a ter a foto da Ana.

**Cenários:** na tabela de frames, o CA-19 passou para `organization-general / no-logo / 1440` (`480:46932`), e entraram o CA-73 (`480:33479`) e o CA-74 (`551:32820`).

**Checks:** todos os do passo 14, e os dos passos 11 a 13, passaram de novo nas duas páginas. A parte nova também passou:
- nenhum "Sem nome" fora de `name=empty` e de `muted-foreground`;
- nenhum "Sem nome" do menu da conta fora de `muted-foreground`;
- nenhum quadro da conta com a foto do cabeçalho diferente da do menu lateral.

