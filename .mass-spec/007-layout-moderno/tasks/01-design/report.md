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
| `organization-general / owner / 1440` | `457:17761` | CA-04, CA-19 |
| `organization-members / owner / 1440` | `457:18050` | CA-09, CA-14 |
| `organization-invitations / owner / 1440` | `457:19077` | aba Convites |
| `organization-danger / owner / 1440` | `457:19511` | CA-20 |
| `organizations-list / default / 1440` | `457:16963` | lista de organizações |
| `account-profile / default / 1440` | `459:18437` | aba Perfil |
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

Os cenários de CA-01 a CA-71 que não estão na tabela não têm tela própria: são comportamento (clique, teclado, tempo, recarga, sem JavaScript) ou a ausência de algo que outro quadro já mostra (`reviews/round-01.md`, O que passou).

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
