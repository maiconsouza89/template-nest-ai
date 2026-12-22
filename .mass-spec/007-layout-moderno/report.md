# Relatório da spec `007-layout-moderno`

<!-- Rígido: a matriz (uma linha por cenário, com o ID) e os títulos "## O que revisar" e "## Lições". Gerado por `report`; quem preenche é o verificador, com o resultado de cada cenário rodado de novo na integração. O teste que cobre o cenário e a rodada da task ficam no relatório da task, que a linha cita. -->

## Cenários

Os 74 cenários foram aceitos na rodada 02 de integração (commit `6ea6705e`). O usuário não aprovou o gate final de primeira (Q-025) e decidiu, ponto a ponto, o que mudar. O CA-75 é novo dessa decisão. As correções vieram em cinco levas, cada uma conferida por um verificador novo, fora do loop do CLI (Q-026):

| Leva | Decisão | Commits | Rodada | Resultado |
|---|---|---|---|---|
| 1ª | Q-025 | `72dab807`, `3dbb5dde`, `9f87106b` e o Figma | 03, no `9f87106b` | aceita |
| 2ª | Q-027 | `ccfadaff`, `1e4d16c6`, `423567a5`, `8bc04d21` e o Figma | 04, no `8bc04d21` | aceita |
| 3ª | Q-028 | `dd6322c8`, `875244c0`, `c959e0df` | 05, no `c959e0df` | rejeitada pelo item 20: o **Reenviar** com 28px no celular |
| 4ª | Q-029 | `951131b4`, `5a862a18`, `12b4a922` e o Figma | 06, no `12b4a922` | rejeitada pelo item 26: o zoom do recorte abaixo de 44px e fora da varredura |
| 5ª | Q-030 | `1bdcccaf`, `2961e758`, `fe3f3798` | 07, no `fe3f3798` | **aceita** |

A rodada 07 (`reviews/round-07.md`) avaliou o commit final, `fe3f3798`:

- rodou os cenários tocados pela quinta leva: o CA-23; os que mostram o logo, CA-27 a CA-35, CA-55 e CA-57 a CA-66; e os do botão da foto, CA-73 e CA-74, com os e2e do recorte;
- mediu por conta própria, com teste de acerto, o build do `12b4a922` e o do `fe3f3798` com o mesmo script: 78 estados a 390 e a 767 e 77 a 768, 1024 e 1440;
- mediu à parte o zoom do recorte e o toque do logo, nos dois temas, e comparou pixel a pixel 96 capturas de fora do shell;
- provou que a varredura falha com um controle baixo, sem esconder os testes seguintes, e a rodou três vezes seguidas;
- rodou a regressão completa sem cache, com todos os checks saindo com 0.

No celular, nenhum controle do shell fica abaixo de 44px sem isenção. No computador, nada mudou desde a rodada 06. Os cenários que nenhuma leva tocou ficam com o resultado da última rodada que os rodou, e todos passaram de novo na regressão completa da rodada 07.

| Cenário | Task | Resultado | Evidência |
|---|---|---|---|
| CA-01 | [`02-shell`](tasks/02-shell/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-01.md` |
| CA-02 | [`02-shell`](tasks/02-shell/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-02.md` |
| CA-03 | [`02-shell`](tasks/02-shell/report.md) | atendido: e2e e unitários rodados de novo no `c959e0df` (rodada 05); o unitário do `TaskHeader` deixou de citar o CA-03 | `evidence/CA-03.md` |
| CA-04 | [`02-shell`](tasks/02-shell/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-04.md` |
| CA-05 | [`02-shell`](tasks/02-shell/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-05.md` |
| CA-06 | [`02-shell`](tasks/02-shell/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-06.md` |
| CA-07 | [`04-tarefas-lista`](tasks/04-tarefas-lista/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-07.md` |
| CA-08 | [`02-shell`](tasks/02-shell/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-08.md` |
| CA-09 | [`07-organizacao-e-conta`](tasks/07-organizacao-e-conta/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-09.md` |
| CA-10 | [`04-tarefas-lista`](tasks/04-tarefas-lista/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-10.md` |
| CA-11 | [`04-tarefas-lista`](tasks/04-tarefas-lista/report.md) | atendido: e2e do `tasks-layout` rodado de novo no `12b4a922` (rodada 06); o `TASK_LINK` sobre o `STRETCHED_LINK`, com as mesmas classes | `evidence/CA-11.md` |
| CA-12 | [`04-tarefas-lista`](tasks/04-tarefas-lista/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-12.md` |
| CA-13 | [`04-tarefas-lista`](tasks/04-tarefas-lista/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-13.md` |
| CA-14 | [`07-organizacao-e-conta`](tasks/07-organizacao-e-conta/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-14.md` |
| CA-15 | [`05-tarefa-detalhe`](tasks/05-tarefa-detalhe/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-15.md` |
| CA-16 | [`05-tarefa-detalhe`](tasks/05-tarefa-detalhe/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-16.md` |
| CA-17 | [`05-tarefa-detalhe`](tasks/05-tarefa-detalhe/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-17.md` |
| CA-18 | [`07-organizacao-e-conta`](tasks/07-organizacao-e-conta/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05); os cards sem diferença antes e depois do `Field` de 44px | `evidence/CA-18.md` |
| CA-19 | [`07-organizacao-e-conta`](tasks/07-organizacao-e-conta/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05); os cards sem diferença antes e depois do `Field` de 44px | `evidence/CA-19.md` |
| CA-20 | [`07-organizacao-e-conta`](tasks/07-organizacao-e-conta/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05) | `evidence/CA-20.md` |
| CA-21 | [`02-shell`](tasks/02-shell/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-21.md` |
| CA-22 | [`02-shell`](tasks/02-shell/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-22.md` |
| CA-23 | [`07-organizacao-e-conta`](tasks/07-organizacao-e-conta/report.md) | atendido: `mobile-targets.e2e-spec.ts` (10 testes) e `mobile-sweep.e2e-spec.ts` (20, a 390 e a 767, sem `serial`) no `fe3f3798` (rodada 07); a varredura, rodada três vezes seguidas, passa em 100s, e falha com o zoom do recorte voltado ao de antes e um botão de 36px introduzido (6 testes falham, os outros 14 rodam). Conferido à parte, com teste de acerto, contra o build do `12b4a922`: no shell a 390 nenhum controle abaixo de 44px sem isenção, o zoom do recorte com 44px de toque no traço e no polegar, e nenhuma diferença a 768, 1024 e 1440 em 77 estados | `evidence/CA-23.md` |
| CA-24 | [`04-tarefas-lista`](tasks/04-tarefas-lista/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06) | `evidence/CA-24.md` |
| CA-25 | [`04-tarefas-lista`](tasks/04-tarefas-lista/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06); o `NewTaskLink` sem `className`, com a mesma caixa | `evidence/CA-25.md` |
| CA-26 | [`04-tarefas-lista`](tasks/04-tarefas-lista/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-26.md` |
| CA-27 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07); o logo com toque de 44px no celular, e `/login` idêntica pixel a pixel ao `12b4a922` a 390 e a 1440 | `evidence/CA-27.md` |
| CA-28 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07) | `evidence/CA-28.md` |
| CA-29 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07); nas sete páginas, o toque do logo não cobre nenhum controle vizinho | `evidence/CA-29.md` |
| CA-30 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07) | `evidence/CA-30.md` |
| CA-31 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07) | `evidence/CA-31.md` |
| CA-32 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07); o botão de mostrar a senha com toque de 44px no celular | `evidence/CA-32.md` |
| CA-33 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07) | `evidence/CA-33.md` |
| CA-34 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07) | `evidence/CA-34.md` |
| CA-35 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07) | `evidence/CA-35.md` |
| CA-36 | [`04-tarefas-lista`](tasks/04-tarefas-lista/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06); os botões com 44px pelo `EmptyContent` no celular e 36px no computador | `evidence/CA-36.md` |
| CA-37 | [`04-tarefas-lista`](tasks/04-tarefas-lista/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06) | `evidence/CA-37.md` |
| CA-38 | [`06-toasts`](tasks/06-toasts/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-38.md` |
| CA-39 | [`06-toasts`](tasks/06-toasts/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-39.md` |
| CA-40 | [`06-toasts`](tasks/06-toasts/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-40.md` |
| CA-41 | [`06-toasts`](tasks/06-toasts/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-41.md` |
| CA-42 | [`06-toasts`](tasks/06-toasts/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-42.md` |
| CA-43 | [`08-paleta`](tasks/08-paleta/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-43.md` |
| CA-44 | [`08-paleta`](tasks/08-paleta/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06): "Buscar…" inteiro, com 44px no celular e 36px no computador | `evidence/CA-44.md` |
| CA-45 | [`08-paleta`](tasks/08-paleta/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-45.md` |
| CA-46 | [`08-paleta`](tasks/08-paleta/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-46.md` |
| CA-47 | [`08-paleta`](tasks/08-paleta/report.md) | atendido: e2e e unitários rodados de novo no `8bc04d21` (rodada 04); "Buscando tarefas…", "Nenhum resultado." e o erro anunciados no `role="status"`, sem repetir a cada tecla | `evidence/CA-47.md` |
| CA-48 | [`08-paleta`](tasks/08-paleta/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-48.md` |
| CA-49 | [`08-paleta`](tasks/08-paleta/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-49.md` |
| CA-50 | [`08-paleta`](tasks/08-paleta/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-50.md` |
| CA-51 | [`08-paleta`](tasks/08-paleta/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-51.md` |
| CA-52 | [`08-paleta`](tasks/08-paleta/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-52.md` |
| CA-53 | [`08-paleta`](tasks/08-paleta/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-53.md` |
| CA-54 | [`08-paleta`](tasks/08-paleta/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-54.md` |
| CA-55 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07), com o logo da página com toque de 44px no celular; na rodada 02, também na pilha real (API NestJS, PostgreSQL, Mailpit, web do build) | `evidence/CA-55.md` |
| CA-56 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-56.md` |
| CA-57 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07); o logo da página com toque de 44px no celular | `evidence/CA-57.md` |
| CA-58 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07); o logo da página com toque de 44px no celular | `evidence/CA-58.md` |
| CA-59 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07); o logo da página com toque de 44px no celular | `evidence/CA-59.md` |
| CA-60 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07); o logo da página com toque de 44px no celular | `evidence/CA-60.md` |
| CA-61 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07); o logo da página com toque de 44px no celular | `evidence/CA-61.md` |
| CA-62 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07); o logo da página com toque de 44px no celular | `evidence/CA-62.md` |
| CA-63 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07); o logo da página com toque de 44px no celular | `evidence/CA-63.md` |
| CA-64 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07); o logo da página com toque de 44px no celular | `evidence/CA-64.md` |
| CA-65 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07); o logo da página com toque de 44px no celular | `evidence/CA-65.md` |
| CA-66 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07); o logo da página com toque de 44px no celular | `evidence/CA-66.md` |
| CA-67 | [`10-cartao-primeiros-passos`](tasks/10-cartao-primeiros-passos/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06); o cartão visível na gaveta de 844 com os itens de 44px | `evidence/CA-67.md` |
| CA-68 | [`10-cartao-primeiros-passos`](tasks/10-cartao-primeiros-passos/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-68.md` |
| CA-69 | [`10-cartao-primeiros-passos`](tasks/10-cartao-primeiros-passos/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06) | `evidence/CA-69.md` |
| CA-70 | [`10-cartao-primeiros-passos`](tasks/10-cartao-primeiros-passos/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-70.md` |
| CA-71 | [`10-cartao-primeiros-passos`](tasks/10-cartao-primeiros-passos/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-71.md` |
| CA-72 | [`01-design`](tasks/01-design/report.md) | atendido: `check_ca72_r02.py` no `6ea6705e`; na rodada 03, os frames de 390 do CA-75 e das ações, a barra de 48px e os nomes únicos, pelo `check_r03.py`; na rodada 04, o `CommandTrigger` com `os=macos` e `os=other`, o link de voltar e as ações de 44px nos 14 frames de 390 abaixo de uma seção, 159 e 63 frames sem nome repetido, pelo `check_r04.py` sobre o metadata do Figma; na rodada 06, o `CreateOrganizationLink` de 180×44 no frame `organizations-list / default / 390` e os 63 frames de `22:6` sem nome repetido, pelo MCP do Figma | `evidence/CA-72.md` |
| CA-73 | [`07-organizacao-e-conta`](tasks/07-organizacao-e-conta/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07); o botão da foto com toque de 44px | `evidence/CA-73.md` |
| CA-74 | [`07-organizacao-e-conta`](tasks/07-organizacao-e-conta/report.md) | atendido: e2e rodado de novo no `fe3f3798` (rodada 07), com os e2e do recorte (`account-photo`, `organization-logo`, `upload-a11y`, 17 testes); os itens do menu da foto com 44px pelo `dropdown-menu.tsx` | `evidence/CA-74.md` |
| CA-75 | [`05-tarefa-detalhe`](tasks/05-tarefa-detalhe/report.md) | atendido: e2e (4 testes) e unitários no `8bc04d21` (rodada 04), cada página aberta já a 390. Conferido à parte, a 390 e a 1440: o link com a seta e 44px, antes das ações, em `/tasks/<id>`, `?edit=1`, `/tasks/new`, `/organizations/new` e nas quatro abas da organização; nenhum link em `/`, `/tasks`, `/organizations` e nas três abas da conta; Editar e Excluir com 44px a 390 e 36px a 1440; o link no HTML do servidor, sem JavaScript. Na rodada 05, `task-detail-layout.e2e-spec.ts` (8 testes) no `c959e0df`, com a borda de Editar e Cancelar no tema claro | `evidence/CA-75.md` |

## O que revisar

<!-- Caminhos críticos tocados (auth, dados, segurança), com o arquivo, para o usuário revisar o diff onde importa. -->

Caminhos críticos tocados pela spec, onde o diff merece leitura:

- **Cookie dos primeiros passos** (sessão): `apps/web/src/lib/session/cookie.ts` (o nome `__Host-Http-getting-started-closed` e a duração) e `apps/web/src/features/onboarding/actions.ts` (`closeGettingStartedAction`). O cookie guarda só os ids das organizações, e só se grava em Server Action.
- **Para onde a confirmação do email leva** (auth): `apps/web/src/features/auth/email-verification/actions.ts` e `apps/web/src/lib/session/route-access.ts`. O `owner` vai a `/getting-started`; quem não é `owner` continua indo a `/account?notice=email-verified`.
- **Acesso a `/getting-started`** (autorização): `apps/web/src/app/(onboarding)/` e `apps/web/src/features/onboarding/`. A página exige sessão e manda a `/` quem não é `owner` da organização ativa. É a terceira rota bloqueante (`instant = false`).
- **Busca da paleta** (dados): `apps/web/src/features/tasks/search/` (`searchTasksAction`). A organização é a ativa, lida no servidor, e nunca uma que vem do navegador.
- **Destino depois de trocar de organização** (redirecionamento): `apps/web/src/lib/session/switch-destination.ts`. O caminho que vem do navegador passa pelo `safeNext`.
- **Papel na organização ativa** (autorização na interface): `apps/web/src/lib/session/active-organization.ts`, `active-organization-choice.ts` e `apps/web/src/lib/organization-roles.ts` (`canInvite`). Decidem quem vê "Convidar o time", "Convites", "Convidar pessoa" e o cartão. A API continua decidindo de fato.
- **Avisos que saem da URL**: `apps/web/src/components/feedback/` (`NoticeToast`). O aviso só sai da URL depois de o toast aparecer, e os outros parâmetros ficam.
- **Dependências novas**: `apps/web/package.json` e `pnpm-lock.yaml` (`sonner` 2.0.8 e `cmdk` 1.1.1, este com quatro `@radix-ui/*`). Veja `docs/adr/0026-usar-sonner-nos-toasts-e-cmdk-na-paleta-de-comandos.md`.

Correções do gate final (rodadas 03 a 07), por assunto, no estado do commit final. Os pontos que uma rodada levantou e uma leva seguinte corrigiu já estão no texto de cada assunto.

- **O clique da linha reenviado ao link do título**: `apps/web/src/features/tasks/list/task-table.tsx` (`passToRowLink`).
  - Um clique no nome ou no avatar do Responsável, ou no avatar do Autor, que ficam acima do link para o tooltip, vira um `MouseEvent('click')` sintético no link do título, com as teclas do clique original.
  - Não repassa: o clique num controle, que inclui o próprio link; o clique vindo do portal do tooltip; nem o clique que termina uma seleção de texto.
  - Precisa de JavaScript. Ctrl+clique e clique do meio nesses pontos não foram conferidos.
- **ADR 0027 no lugar do 0024**: `docs/adr/0027-servir-como-rota-bloqueante-as-paginas-que-mostram-dados-da-api-sem-javascript.md`. O 0024 passou a `superseded`, e o 0027 cobre as três rotas bloqueantes, pelo critério "página que precisa mostrar dados da API sem JavaScript".
- **A paleta**: `apps/web/src/features/command-palette/`.
  - O botão do menu lateral é "Buscar…", com "⌘K" ou "Ctrl+K" no Kbd do Figma (`command-palette-button.tsx`). O rótulo "Buscar ou executar…" do Figma foi encurtado (Q-027), e o `spec.md` e o Figma foram ajustados.
  - "Buscando tarefas…", o erro da busca e "Nenhum resultado." são anunciados por um `role="status"` escondido, que fica na página desde que a paleta abre, sem repetir a cada tecla (`command-palette.tsx`). As notas visíveis têm `aria-hidden`. O `CommandEmpty` do cmdk deu lugar a essa nota, e a conta do que se mostra é feita na paleta.
- **O link de voltar no celular, numa regra só**: `apps/web/src/components/layout/page-bar.tsx` (`backCrumb()` e o `[data-slot="page-back"]`).
  - O texto vem do `back` do primeiro item do breadcrumb, declarado por seção: `taskCrumbs()`, em `apps/web/src/features/tasks/task-page.ts`, dá "Voltar às tarefas", e `organizationsCrumb(true)`, em `apps/web/src/features/organizations/organization.ts`, dá "Voltar às organizações". Os dois textos foram adotados pelo orquestrador (Q-027) e estão no `spec.md`.
  - O link aparece só numa página abaixo da seção, com `md:hidden`, a seta `chevron-left` e 44px. É HTML do servidor.
  - Uma seção nova sem `back` fica sem o link no celular. A conta não tem `back`, de propósito.
- **44px no celular, num lugar por tipo de controle.** Cada regra fica abaixo de `md` e não muda o computador: a medição da rodada 07 não acha diferença em 77 estados a 768, 1024 e 1440.
  - Componentes do shadcn/ui mudados à mão, cada um com o comentário e a linha em "O que o template mudou" (`docs/web/reference/componentes.md`):
    - `field.tsx` (`PHONE_CONTROLS`): todo `input`, `input-group`, `select-trigger` e `popover-trigger` dentro de um `Field`. O `Field` envolve todo campo do web, também nas páginas de conta.
    - `dialog.tsx` e `alert-dialog.tsx`: cada `a` e `button` do rodapé com 44px. O X de 28px ganha um toque de 44px pelo `::after` (`-inset-[9px]`).
    - `sidebar.tsx`: o `SidebarMenuButton` `default`, que hoje alcança os itens e o "Buscar…" da gaveta.
    - `dropdown-menu.tsx`, `select.tsx` e `calendar.tsx`: todo item de menu, toda opção e o `--cell-size` do calendário, que passa a 324px de largura e cabe em 390.
    - `empty.tsx` e `alert.tsx`: as ações de um estado vazio e os links de uma lista num alerta.
    - `slider.tsx` (rodada 07): o `Control` com 44px em volta do traço de 4px, e o polegar com um toque de 44px em volta dos 12px (`max-md:after:-inset-[17px]`). Só o zoom dos diálogos de recorte usa o `Slider`.
  - Fora de `ui/`:
    - o `FormActions` (`apps/web/src/components/form/form-actions.tsx`), a linha dos botões de um formulário de página;
    - o `max-md:*:h-11` da linha de ações do `PageBar`, que alcança Editar, Excluir e os dois "Convidar";
    - o `ALERT_LINK` (`apps/web/src/components/feedback/alert-link.ts`), para "Ir para a conta" sozinho numa linha de alerta;
    - o **Reenviar** do aviso "Confirme seu email" (`resend-email-verification.tsx`).
  - Também valem fora do shell, porque vêm de componentes compartilhados: o Select de papel dos primeiros passos e o alerta de erros das páginas de conta.
- **`cn()` dentro do `buttonVariants`**: `apps/web/src/components/ui/button.tsx`.
  - Todo link com cara de botão passa a ter as classes fundidas, como o `Button` já tinha.
  - Na prática, só as combinações com `outline` mudaram: perderam o `border-transparent`, e a borda aparece no tema claro em **Editar**, **Cancelar** da edição e **Ver suas organizações**.
- **O item inteiro da lista de organizações, no celular**: `apps/web/src/features/organizations/list/organization-name.tsx` (`stretched`) e `organization-cards.tsx`, sobre o `STRETCHED_LINK` de `apps/web/src/components/navigation/stretched-link.ts`.
  - O nome continua o único link. O `::after` dele cobre o `li`, que tem `relative`. O link da tarefa (`TASK_LINK`) também passou a usá-lo.
  - A tabela do computador não usa `stretched`.
- **A varredura do celular**: `apps/web/test/e2e/mobile-sweep.e2e-spec.ts`, um e2e permanente, com 20 testes, a 390 e a 767, sem `serial`.
  - O que ela abre está listado em `docs/web/reference/shell.md` (Celular), e a rodada 07 conferiu a lista contra o arquivo. Isso inclui os dois diálogos de recorte, a lista de atalhos, **Carregar mais**, a página de erro e a página não encontrada da raiz.
  - O toque é medido pela caixa do controle e pelo `::after` dele, com um caso para o controle deslizante.
  - As isenções são quatro: o link dentro de uma frase, o texto que só mostra tooltip, o `input` dentro de um grupo de 44px e o que está escondido (`inert`, `aria-hidden` ou fora de vista). Nenhuma esconde um controle que a seção Celular cobre.
  - Com um menu, uma lista ou um diálogo aberto, ela mede só o último aberto. Hoje, esse é sempre o de cima.
  - Uma página ou um estado novo do shell precisa entrar nela.
- **Três correções fora do shell, que nenhuma decisão pediu** (rodada 07). O implementador as fez junto do zoom do recorte. A seção Celular vale para as páginas do shell, e por isso elas não estavam pedidas; ficam como desvio para o usuário aceitar.
  - **Tentar de novo**, da página de erro (`apps/web/src/app/error.tsx`), e **Voltar ao início**, da página não encontrada da raiz (`apps/web/src/app/not-found.tsx`), com 44px no celular. Antes, tinham 32px.
  - O logo "Andaime" (`apps/web/src/features/shell/logo.tsx`), com um toque de 44px no celular em volta dos 28px dele, por um `::after` que cresce só para cima e para baixo. Ele aparece nas páginas de conta, nos primeiros passos e nas páginas de erro.
  - A medição não acha nenhum ponto em que o toque do logo cubra outro controle, em 13 páginas, 4 larguras e 2 temas. As capturas fora do shell só mudam nos dois botões.

Para o usuário saber, sem reprovar:

- **O diálogo de recorte fica 28px mais alto no celular** (de 473 para 501px, dentro de 844). O traço e o polegar têm o mesmo desenho, mas a linha do zoom passa a 44px. O frame `organization-general / crop-logo / 390` (`480:68190`) desenha a linha com 16px, e o Figma não mudou.
- **Fora do shell, continuam abaixo de 44px no celular** três links que a seção Celular não cobre, e que as páginas de conta, que pedem 44px para "campos e botões", também não:
  - **Esqueci a senha**, com 28px, na linha do rótulo Senha do login;
  - **Voltar para o login**, com 32px, no esqueci a senha;
  - **Criar conta** e **Entrar**, com 32px, dentro da frase do alto da página.
- **O Reenviar tem 44px de altura com a fonte de 0,8rem** do tamanho `sm`, e fica mais alto que largo para o texto que tem.

Decisões do usuário no gate final (Q-025), uma a uma:

1. Clique na linha da tabela: corrigir. O nome e o avatar do Responsável e o avatar do Autor abrem a tarefa (CA-11 com o passo novo).
2. Cards de configuração sem descrição nem dica: aceitar e ajustar a spec.
3. Detalhe da tarefa no celular: recolocar o link "Voltar às tarefas", só no celular (CA-75, novo).
4. Ações no alto do conteúdo e barra de 48px no celular: aceitar como está e ajustar os frames.
5. Cartão de primeiros passos sem JavaScript: aceitar como está e registrar.
6. Validação ao sair de um campo para um link, em todos os formulários: aceitar como está.
7. Lições: registram-se as duas marcadas para o repositório inteiro.
8. Pendências menores (o botão da paleta cortado, o anúncio da busca a leitor de tela, o ADR 0024, os links no `AGENTS.md` do web, a cor fixa num frame do Figma): corrigir. A cor fixa não existia.

Decisões do usuário na segunda rodada do gate final (Q-027), uma a uma:

1. "Editar" e "Excluir" com 44px no celular, na página da tarefa: corrigir.
2. Botão da paleta: encurtar o rótulo para "Buscar…" e manter "Ctrl+K".
3. Link de voltar com a seta, como no frame.
4. Link de voltar no celular em todas as páginas com seção-mãe: "Voltar às tarefas" e "Voltar às organizações", textos adotados pelo orquestrador; sem link na conta, no Início e nas listas.
5. Anunciar "Nenhum resultado." a leitor de tela.

Decisões do usuário na terceira rodada do gate final (Q-028), uma a uma:

1. Campos e botões dos formulários de nova tarefa, edição da tarefa e nova organização com 44px no celular: corrigir agora. O orquestrador estendeu o item a uma medição de todos os formulários do shell a 390 (`final-fixes.md`, item 20).
2. Botões `outline` sem borda no tema claro (Editar, Cancelar, organização não encontrada): corrigir agora.

Decisões na quarta rodada do gate final (Q-029):

1. **Reenviar** com 44px no celular: corrigir. O orquestrador mandou, por estar dentro da decisão Q-028.
2. Lista de organizações no celular: **Criar organização** com 44px e o item inteiro como alvo de toque. Decisão do usuário.
3. **Ver suas organizações** com 44px no celular, na organização não encontrada. Decisão do usuário.
4. Varredura final a 390 de todo controle do shell. Pedido do orquestrador (`final-fixes.md`, item 26).

Decisão do usuário na quinta rodada do gate final (Q-030):

1. Controle deslizante do zoom dos diálogos de recorte: corrigir, com um toque de 44px no celular sem mudar o desenho. O diálogo de recorte entra na varredura (`final-fixes.md`, itens 27 e 28).

Decisões do orquestrador:

- Q-026: as correções do gate final rodam fora do loop de integração do CLI, que não tem transição de `verified` para `fixing`. Um implementador corrige o que `final-fixes.md` lista, um verificador novo confere, e o gate final volta ao usuário. As cinco levas (Q-025, Q-027 a Q-030) seguiram esse caminho, com as rodadas 03 a 07.
- Q-021: Decisões do orquestrador no plano da onda 3, a partir dos rascunhos dos planos: (1) o campo role do ActiveOrganization e canInvite em lib/organization-roles.ts são da 04-tarefas-lista; o lote 2 (08, 09) só é disparado depois do merge do lote 1 (04, 05, 06) e reaproveita o campo; (2) a mudança do PageBar (phoneActions) e do Person (prop email) é da 04; a 05 não toca neles; (3) o CA-41 passa a 'Perfil salvo' em /account sem JavaScript, porque /tasks/new e /tasks/<id> pedem JavaScript hoje (docs/web/reference/tarefas.md, Sem JavaScript); (4) os arquivos fora das áreas que os planos listam entram nas áreas das tasks no breakdown.json.
- Q-01-003 (01-design): Correção do Figma depois do merge da 01-design, pela Q-017: o CLI não reabre uma task merged, então o orquestrador dispara um implementador de correção com o passo 12 do plan.md da task e, depois, um verificador novo só para esse passo. O verificador de integração confere de novo.

Desvios:

- O rótulo "Buscar…" no lugar de "Buscar ou executar…" (Q-027): o `spec.md` e o Figma foram ajustados.
- As mudanças à mão em `src/components/ui/` (`field.tsx`, `dialog.tsx`, `alert-dialog.tsx`, `button.tsx`, `sidebar.tsx`, `dropdown-menu.tsx`, `select.tsx`, `calendar.tsx`, `empty.tsx`, `alert.tsx` e `slider.tsx`) têm o comentário e a linha em "O que o template mudou", como `context.md` pede. Um `shadcn add --overwrite` as desfaz.
- **A aceitar:** as três correções fora do shell da rodada 07 (**Tentar de novo**, **Voltar ao início** e o toque do logo), descritas acima. Estão no `CHANGELOG.md` e não mudam o computador.

## Lições

<!-- O que gerou bloqueio, rodada extra ou mudança de cenário, e o que fazer diferente. Marque as que valem para o repositório inteiro: sobem ao context.md no gate final. -->

- `01-design` precisou de 2 rodadas.
- `02-shell` precisou de 2 rodadas.
- `04-tarefas-lista` precisou de 3 rodadas.
- `integration` precisou de 2 rodadas. A rodada 01 achou o comportamento certo em todos os cenários e reprovou só duas pendências de documentação, que os planos aprovados tinham deixado para a fase `integrate` e que ela não fez:
  - o ADR das dependências `sonner` e `cmdk`, que a `08-paleta` e o `breakdown.md` previam;
  - o "hoje, só a área da organização" do `apps/web/AGENTS.md`, que a `09-primeiros-passos` previa.
- `integration` teve uma rodada 03, fora do loop do CLI (Q-026), para as correções do gate final. Os cenários estavam verdes, mas o usuário achou no uso o que os testes não afirmavam:
  - o clique nos gatilhos dos tooltips não abria a tarefa, porque o e2e do CA-11 só clicava na célula Prazo;
  - o celular ficou sem caminho de volta à lista, porque nenhum cenário pedia um.

  Um cenário que diz "a linha inteira" precisa de um teste que clique em cada ponto da linha que tem comportamento próprio. Uma remoção de link precisa de um cenário para cada largura em que ele some.
- `integration` teve uma rodada 04, fora do loop do CLI, para a segunda leva (Q-027). Cada ponto que a rodada 03 levantou como diferença entre o web e os frames virou uma correção. A rodada 04 achou mais duas do mesmo tipo, que vêm de antes desta spec, só ao comparar capturas do web a 390 com os frames: formulários com menos de 44px e um botão `outline` sem borda.

  Uma regra de tamanho do `spec.md` que vale "para toda página do shell" precisa de um cenário que percorra todas, e não só as duas do CA-23.
- `integration` teve uma rodada 05, fora do loop do CLI, para a terceira leva (Q-028). Ela pôs a regra de 44px num lugar por tipo de controle, e a comparação controle a controle com o build anterior mostrou só as mudanças esperadas. Mesmo assim, a varredura pedida deixou passar um botão que só aparece num estado: o **Reenviar** de quem não confirmou o email.

  Uma varredura de tamanhos tem de percorrer os estados que mudam a tela, como email não confirmado, papel, lista vazia e erro, e não só a conta padrão dos testes. Medir o build anterior e o novo com o mesmo script, e comparar controle a controle, acha a regressão visual que uma mudança larga em `components/ui/` pode trazer.
- `integration` teve uma rodada 06, fora do loop do CLI, para a quarta leva (Q-029). A varredura nova passou a ser um e2e permanente e falha de fato com um controle baixo. Mesmo assim, ela deixou de fora dois diálogos que só abrem depois de escolher um arquivo, os de recorte, e o controle deslizante deles ficou abaixo de 44px sem ser listado.

  Uma varredura "de todo diálogo" precisa de uma lista dos diálogos tirada do código (cada `Dialog` e `AlertDialog`), e não da memória de quem a escreve. O que precisa de um passo a mais para abrir, como escolher um arquivo, é o que mais fica de fora.
- `integration` teve uma rodada 07, fora do loop do CLI, para a quinta leva (Q-030), e a aceitou. A regra de 44px no celular custou quatro rodadas (04 a 07), cada uma reprovada ou estendida por um controle que a medida anterior não alcançou.
  - O que resolveu foi medir pelo toque, e não pela caixa nem pelas classes. O teste de acerto (`elementFromPoint`) percorreu todo estado do shell, nas duas larguras do celular, com o mesmo script no build anterior e no novo.
  - O controle composto, como o deslizante, cujo `input` fica dentro do polegar, precisa de regra própria na medida.
  - A varredura sem `serial` mostra todas as falhas de uma vez.
- **Vale para o repositório inteiro: uma regra de tamanho de alvo de toque se verifica por teste de acerto, em todos os estados, antes de corrigir.** Uma regra como "44px no celular" se mede com `elementFromPoint` em cada controle em vista, em toda página e estado: vazio, erro, aviso, papel, email não confirmado, cada menu e cada diálogo, inclusive os que abrem depois de escolher um arquivo. O resultado é uma lista única do que corrigir e do que isentar, com o motivo. Fica num e2e permanente, sem `serial`, com o mesmo script rodado no build anterior para pegar regressão no computador. Medir a caixa ou ler as classes erra o toque que vem de um `::after` e o controle composto.
- **Vale para o repositório inteiro: o que um plano deixa "para a fase `integrate`" vira uma lista conferida no fim dela.** Antes de devolver a fase `integrate`, recolha de cada `plan.md` (Ações ⚠️ previstas e Desenho) e do Plano de integração do `breakdown.md` cada item que diz "cai na fase `integrate`" ou "se atualiza na fase `integrate`". Confira cada um no diff, inclusive o `AGENTS.md` dos apps e os ADRs, que o `/documentation-writer` não cobre por conta própria.
- **Vale para o repositório inteiro: apagar o `.next` sem derrubar o `next dev` de quem trabalha ao lado.** Desde o Next 16, o `next dev` escreve em `apps/web/.next/dev`. Quando há um `next dev` rodando no checkout (por exemplo, o `pnpm dev` do usuário em :3000), limpe o build com `find apps/web/.next -mindepth 1 -maxdepth 1 ! -name dev -exec rm -rf {} +`, e não com `rm -rf apps/web/.next`. Assim, a lição do `.next` restaurado do cache vale sem derrubar o servidor do usuário.
