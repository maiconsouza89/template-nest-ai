# Relatório da spec `007-layout-moderno`

<!-- Rígido: a matriz (uma linha por cenário, com o ID) e os títulos "## O que revisar" e "## Lições". Gerado por `report`; quem preenche é o verificador, com o resultado de cada cenário rodado de novo na integração. O teste que cobre o cenário e a rodada da task ficam no relatório da task, que a linha cita. -->

## Cenários

Os cenários foram aceitos na rodada 02 de integração (commit `6ea6705e`). O usuário não aprovou o gate final de primeira (Q-025). As correções estão nos commits `72dab807`, `3dbb5dde` e `9f87106b`, e no arquivo Figma. A rodada 03 (`reviews/round-03.md`), fora do loop do CLI (Q-026), as conferiu no `9f87106b`:

- rodou de novo CA-03, CA-11, CA-24, CA-44, CA-47 e CA-72;
- rodou o CA-75, que é novo;
- rodou a regressão completa sem cache, com todos os checks saindo com 0.

O verificador aceitou a rodada 03 e levantou pontos que o usuário decidiu um a um (Q-027). A segunda leva de correções está nos commits `ccfadaff`, `1e4d16c6`, `423567a5` e `8bc04d21`, e no arquivo Figma. A rodada 04 (`reviews/round-04.md`), também fora do loop do CLI, a conferiu no `8bc04d21`:

- rodou de novo CA-03, CA-23, CA-24, CA-25, CA-44, CA-47 e CA-72;
- rodou o CA-75 inteiro, com cada página carregada já a 390 e depois a 1440, também sem JavaScript;
- rodou a regressão completa sem cache, com todos os checks saindo com 0.

O verificador aceitou a rodada 04 e trouxe dois achados de antes dela, que o usuário mandou corrigir (Q-028). A terceira leva está nos commits `dd6322c8`, `875244c0` e `c959e0df`; o Figma não mudou. A rodada 05 (`reviews/round-05.md`), também fora do loop do CLI, a conferiu no `c959e0df`:

- rodou o CA-23 com o passo novo e os cenários expostos ao `Field`, aos rodapés de diálogo e ao `buttonVariants` (CA-03, CA-18 a CA-20, CA-25, CA-27 a CA-35, CA-57 a CA-64, CA-66, CA-73 a CA-75);
- comparou no navegador, controle a controle, o build do `8bc04d21` com o do `c959e0df`, a 390 e a 1440, nos dois temas: 17 páginas do shell, onze diálogos, a paleta e as páginas de conta;
- rodou a regressão completa sem cache, com todos os checks saindo com 0.

Os 27 cenários ficaram atendidos, mas a rodada 05 rejeitou o item 20 de `final-fixes.md` como parcial: o **Reenviar** do aviso "Confirme seu email", na aba Perfil, tinha 28px no celular (veja O que revisar).

A quarta leva (Q-029) está nos commits `951131b4`, `5a862a18` e `12b4a922`, e num ajuste no Figma. A rodada 06 (`reviews/round-06.md`), também fora do loop do CLI, a conferiu no `12b4a922`:

- rodou os cenários tocados ou expostos às regras novas de `src/components/ui/`, ao `STRETCHED_LINK` e ao `EmptyContent`: CA-11, CA-23 a CA-25, CA-32 a CA-37, CA-44, CA-67, CA-69 e CA-72 a CA-74;
- provou que a varredura nova falha: com um item do menu lateral de 32px e dois controles de 36px introduzidos numa worktree, ela saiu com 1 e listou os cinco;
- mediu por conta própria, com teste de acerto, 70 estados a 390 e a 767 e 69 a 768, 1024 e 1440, no build do `c959e0df` e no do `12b4a922`;
- rodou a regressão completa sem cache, com o e2e do web duas vezes, e todos os checks saíram com 0.

Os 16 cenários e os itens 23 a 25 ficaram atendidos, e o computador não mudou: nenhuma diferença em 69 estados, a 768, 1024 e 1440. Mas a rodada 06 rejeitou o item 26 como parcial. O controle deslizante do zoom dos diálogos de recorte da foto e do logo tem 4px de trilho e 12px de polegar no celular, e a varredura não o mediu nem o listou (veja O que revisar).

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
| CA-23 | [`07-organizacao-e-conta`](tasks/07-organizacao-e-conta/report.md) | atendido: `mobile-targets.e2e-spec.ts` (9 testes) e `mobile-sweep.e2e-spec.ts` (5) no `12b4a922` (rodada 06); a varredura falha com um controle de 32px ou 36px introduzido; conferido à parte, com teste de acerto, contra o build do `c959e0df` a 390, 767, 768, 1024 e 1440: só as mudanças esperadas no celular e nenhuma no computador. Abaixo de 44px sem isenção no shell resta o controle deslizante dos diálogos de recorte (item 26, parcial) | `evidence/CA-23.md` |
| CA-24 | [`04-tarefas-lista`](tasks/04-tarefas-lista/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06) | `evidence/CA-24.md` |
| CA-25 | [`04-tarefas-lista`](tasks/04-tarefas-lista/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06); o `NewTaskLink` sem `className`, com a mesma caixa | `evidence/CA-25.md` |
| CA-26 | [`04-tarefas-lista`](tasks/04-tarefas-lista/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-26.md` |
| CA-27 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05); as páginas de conta sem diferença antes e depois do `Field` de 44px | `evidence/CA-27.md` |
| CA-28 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05); as páginas de conta sem diferença antes e depois do `Field` de 44px | `evidence/CA-28.md` |
| CA-29 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05); as páginas de conta sem diferença antes e depois do `Field` de 44px | `evidence/CA-29.md` |
| CA-30 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05); as páginas de conta sem diferença antes e depois do `Field` de 44px | `evidence/CA-30.md` |
| CA-31 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05); as páginas de conta sem diferença antes e depois do `Field` de 44px | `evidence/CA-31.md` |
| CA-32 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06); o botão de mostrar a senha com toque de 44px no celular | `evidence/CA-32.md` |
| CA-33 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06) | `evidence/CA-33.md` |
| CA-34 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06) | `evidence/CA-34.md` |
| CA-35 | [`03-paginas-de-conta`](tasks/03-paginas-de-conta/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06) | `evidence/CA-35.md` |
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
| CA-55 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e no `6ea6705e` e, também, na pilha real (API NestJS, PostgreSQL, Mailpit, web do build) | `evidence/CA-55.md` |
| CA-56 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-56.md` |
| CA-57 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05) | `evidence/CA-57.md` |
| CA-58 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05) | `evidence/CA-58.md` |
| CA-59 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05) | `evidence/CA-59.md` |
| CA-60 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05) | `evidence/CA-60.md` |
| CA-61 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05) | `evidence/CA-61.md` |
| CA-62 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05) | `evidence/CA-62.md` |
| CA-63 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05) | `evidence/CA-63.md` |
| CA-64 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05) | `evidence/CA-64.md` |
| CA-65 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-65.md` |
| CA-66 | [`09-primeiros-passos`](tasks/09-primeiros-passos/report.md) | atendido: e2e rodado de novo no `c959e0df` (rodada 05) | `evidence/CA-66.md` |
| CA-67 | [`10-cartao-primeiros-passos`](tasks/10-cartao-primeiros-passos/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06); o cartão visível na gaveta de 844 com os itens de 44px | `evidence/CA-67.md` |
| CA-68 | [`10-cartao-primeiros-passos`](tasks/10-cartao-primeiros-passos/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-68.md` |
| CA-69 | [`10-cartao-primeiros-passos`](tasks/10-cartao-primeiros-passos/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06) | `evidence/CA-69.md` |
| CA-70 | [`10-cartao-primeiros-passos`](tasks/10-cartao-primeiros-passos/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-70.md` |
| CA-71 | [`10-cartao-primeiros-passos`](tasks/10-cartao-primeiros-passos/report.md) | atendido: teste do cenário rodado de novo no `6ea6705e` | `evidence/CA-71.md` |
| CA-72 | [`01-design`](tasks/01-design/report.md) | atendido: `check_ca72_r02.py` no `6ea6705e`; na rodada 03, os frames de 390 do CA-75 e das ações, a barra de 48px e os nomes únicos, pelo `check_r03.py`; na rodada 04, o `CommandTrigger` com `os=macos` e `os=other`, o link de voltar e as ações de 44px nos 14 frames de 390 abaixo de uma seção, 159 e 63 frames sem nome repetido, pelo `check_r04.py` sobre o metadata do Figma; na rodada 06, o `CreateOrganizationLink` de 180×44 no frame `organizations-list / default / 390` e os 63 frames de `22:6` sem nome repetido, pelo MCP do Figma | `evidence/CA-72.md` |
| CA-73 | [`07-organizacao-e-conta`](tasks/07-organizacao-e-conta/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06); o botão da foto com toque de 44px | `evidence/CA-73.md` |
| CA-74 | [`07-organizacao-e-conta`](tasks/07-organizacao-e-conta/report.md) | atendido: e2e rodado de novo no `12b4a922` (rodada 06); os itens do menu da foto com 44px pelo `dropdown-menu.tsx` | `evidence/CA-74.md` |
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

Correções do gate final (rodada 03), onde o diff merece leitura:

- **O clique da linha reenviado ao link do título**: `apps/web/src/features/tasks/list/task-table.tsx` (`passToRowLink`).
  - Um clique no nome ou no avatar do Responsável, ou no avatar do Autor, que ficam acima do link para o tooltip, vira um `MouseEvent('click')` sintético no link do título, com as teclas do clique original.
  - Não repassa: o clique num controle, que inclui o próprio link; o clique vindo do portal do tooltip; nem o clique que termina uma seleção de texto.
  - Precisa de JavaScript. Ctrl+clique e clique do meio nesses pontos não foram conferidos.
- **ADR 0027 no lugar do 0024**: `docs/adr/0027-servir-como-rota-bloqueante-as-paginas-que-mostram-dados-da-api-sem-javascript.md`. O 0024 passou a `superseded`, e o 0027 cobre as três rotas bloqueantes, pelo critério "página que precisa mostrar dados da API sem JavaScript".
- **Anúncio da busca da paleta**: `apps/web/src/features/command-palette/command-palette.tsx`. Um `role="status"` fica escondido fora da lista e na página desde que a paleta abre. A nota visível ganhou `aria-hidden`.

Segunda leva de correções do gate final (rodada 04), onde o diff merece leitura:

- **Link de voltar no celular, numa regra só**: `apps/web/src/components/layout/page-bar.tsx` (`backCrumb()` e o `[data-slot="page-back"]`).
  - O texto vem do `back` do primeiro item do breadcrumb, declarado por seção: `taskCrumbs()`, em `apps/web/src/features/tasks/task-page.ts`, dá "Voltar às tarefas", e `organizationsCrumb(true)`, em `apps/web/src/features/organizations/organization.ts`, dá "Voltar às organizações".
  - O link aparece só numa página abaixo da seção, com `md:hidden`, a seta `chevron-left` e 44px. É HTML do servidor.
  - Uma seção nova sem `back` fica sem o link no celular. A conta não tem `back`, de propósito.
  - O `task-back-link.tsx` da rodada 03 saiu.
  - Os textos "Voltar às tarefas" e "Voltar às organizações" foram adotados pelo orquestrador (Q-027) e estão no `spec.md`.
- **44px para toda ação da barra no celular**: `max-md:*:h-11` na linha das ações do `PageBar`.
  - Vale para cada filho direto, e não só para Editar e Excluir. Hoje alcança Editar, Excluir e os dois "Convidar", que já tinham 44px.
  - Uma ação futura que venha num invólucro recebe a altura no invólucro.
- **Botão da paleta "Buscar…"**: `apps/web/src/features/command-palette/command-palette-button.tsx`.
  - O rótulo "Buscar ou executar…" do Figma foi encurtado para "Buscar…" (Q-027), para caber ao lado de "Ctrl+K", no Kbd do Figma (Geist Mono 12px).
  - O "Ctrl K" estreito da rodada 03 saiu. O nome acessível é "Buscar…".
- **"Nenhum resultado." anunciado**: `apps/web/src/features/command-palette/command-palette.tsx`.
  - O `CommandEmpty` do cmdk deu lugar a uma nota com `aria-hidden` e ao mesmo `role="status"` da busca e do erro.
  - A conta do que se mostra (`nothing`) é feita na paleta, e não pelo cmdk.
- **Diferenças entre o web e os frames de 390, de antes desta rodada** (`reviews/round-04.md`, Achados): os formulários com menos de 44px no celular e "Editar" sem borda no tema claro. O usuário mandou corrigir as duas (Q-028), na terceira leva.

Terceira leva de correções do gate final (rodada 05), onde o diff merece leitura:

- **44px no celular vindos do `Field` do shadcn/ui**: `apps/web/src/components/ui/field.tsx` (`PHONE_CONTROLS`).
  - Abaixo de `md`, todo `input`, `input-group`, `select-trigger` e `popover-trigger` dentro de um `Field` fica com 44px.
  - O `Field` envolve todo campo do web, de página, de diálogo e das páginas de conta. A regra vale para todos, e os cards perderam a regra própria de 44px (`settings-card.tsx`).
  - A comparação com o `8bc04d21` não mostra diferença nos cards, nas etapas dos primeiros passos nem nas páginas de conta.
  - Um campo futuro com outro gatilho de popover também ganha os 44px.
- **44px nos rodapés de diálogo e o toque do X**: `apps/web/src/components/ui/dialog.tsx` e `alert-dialog.tsx`.
  - O `DialogFooter` e o `AlertDialogFooter` dão 44px a cada `a` e `button` dentro deles, no celular.
  - O X continua com 28px e ganha um `::after` de 44px (`after:-inset-2`), só no celular.
  - Os onze diálogos cabem em 844 de altura.
- **`FormActions`**: `apps/web/src/components/form/form-actions.tsx`, novo. A linha dos botões do fim de um formulário de página dá 44px a cada filho direto, no celular (`max-md:*:h-11`). Usado em `/tasks/new`, na edição da tarefa e em `/organizations/new`.
- **`cn()` dentro do `buttonVariants`**: `apps/web/src/components/ui/button.tsx`.
  - Todo link com cara de botão passa a ter as classes fundidas, como o `Button` já tinha.
  - Na prática, só as combinações com `outline` mudam: perdem o `border-transparent`, e a borda aparece no tema claro em **Editar**, **Cancelar** da edição e **Ver suas organizações**.
  - Comparei 11 links com cara de botão nos dois builds, e nenhum outro mudou.
- **Pontos que a rodada 05 levantou** (`reviews/round-05.md`, Achados):
  - **Reprova o item 20**: o **Reenviar** do aviso "Confirme seu email", na aba Perfil da conta, tem 28px no celular (`apps/web/src/features/auth/email-verification/resend-email-verification.tsx:17`, `size: 'sm'`). Ele é um botão de formulário do shell, e a varredura do item não o mediu.
  - **De antes, fora dos formulários, para o usuário decidir**:
    - Em `/organizations` a 390, **Criar organização** tem 36px, e o item da lista não é um link inteiro: só o nome é link, com 20px.
    - Na página de organização não encontrada, **Ver suas organizações** tem 32px a 390.
  - O usuário mandou corrigir os três (Q-029), na quarta leva.

Quarta leva de correções do gate final (rodada 06), onde o diff merece leitura:

- **Regras `max-md` de 44px em componentes do shadcn/ui usados no app inteiro**, cada uma com comentário e linha em "O que o template mudou" (`docs/web/reference/componentes.md`):
  - `sidebar.tsx`: o `SidebarMenuButton` `default` com 44px. Hoje alcança os itens e o "Buscar…" da gaveta.
  - `dropdown-menu.tsx`: todo `[role^=menuitem]` com pelo menos 44px, também nos submenus.
  - `select.tsx`: toda opção com pelo menos 44px.
  - `calendar.tsx`: `--cell-size` de 44px. O calendário passa a 324px de largura e cabe em 390.
  - `empty.tsx`: todo `a` e `button` dentro do `EmptyContent` com 44px.
  - `alert.tsx`: todo `li > a` com 44px, nos erros dos formulários e na lista de organizações de que a conta é a única proprietária.
  - `dialog.tsx`: o toque do X com `-inset-[9px]`, para dar 44px exatos. Antes dava 42.
  - Também valem fora do shell, em componentes compartilhados: o Select de papel dos primeiros passos e o alerta de erros das páginas de conta ganham 44px no celular.
  - A medição não mostra diferença no computador, em 69 estados a 768, 1024 e 1440.
- **O item inteiro da lista de organizações**: `apps/web/src/features/organizations/list/organization-name.tsx` (`stretched`) e `organization-cards.tsx`, sobre o `STRETCHED_LINK` de `apps/web/src/components/navigation/stretched-link.ts`. O link da tarefa (`TASK_LINK`) também passou a usá-lo.
  - O nome continua o único link. O `::after` dele cobre o `li`, que tem `relative`.
  - A tabela do computador não usa `stretched`.
- **A varredura do celular**: `apps/web/test/e2e/mobile-sweep.e2e-spec.ts`, com 5 testes, sobre `smallTargets()`.
  - As isenções são quatro: o link dentro de uma frase, o texto que só mostra tooltip, o `input` dentro de um grupo de 44px e o que está escondido (`inert`, `aria-hidden` ou fora de vista).
  - Nenhuma esconde um controle que a seção Celular cobre.
  - Ela não abre os diálogos de recorte, a lista de atalhos, **Carregar mais** nem o menu do logo.
  - Com `mode: 'serial'`, um teste que falha impede os seguintes de rodar.
- **`ALERT_LINK`**, de `apps/web/src/components/feedback/alert-link.ts`: dá 44px ao "Ir para a conta" sozinho numa linha de alerta.
- **Ponto que a rodada 06 levantou** (`reviews/round-06.md`, Achado 1):
  - **Reprova o item 26**: o controle deslizante do zoom dos diálogos "Recortar a foto" e "Recortar o logo" tem 4px de trilho e 12px de polegar a 390, com toque de 26px pelo polegar (`apps/web/src/components/ui/slider.tsx`, `image-crop-dialog.tsx:230`).
  - A varredura não abre esses diálogos, e o controle não foi corrigido nem listado.
  - O frame do Figma desenha o slider com 16px. Corrigir (toque de 44px) ou isentar (listar no `shell.md`) fica para o usuário.

Decisões do usuário no gate final (Q-025), uma a uma:

1. Clique na linha da tabela: corrigir. O nome e o avatar do Responsável e o avatar do Autor abrem a tarefa (CA-11 com o passo novo).
2. Cards de configuração sem descrição nem dica: aceitar e ajustar a spec.
3. Detalhe da tarefa no celular: recolocar o link "Voltar às tarefas", só no celular (CA-75, novo).
4. Ações no alto do conteúdo e barra de 48px no celular: aceitar como está e ajustar os frames.
5. Cartão de primeiros passos sem JavaScript: aceitar como está e registrar.
6. Validação ao sair de um campo para um link, em todos os formulários: aceitar como está.
7. Lições: registram-se as duas marcadas para o repositório inteiro.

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

Pendências menores da primeira rodada, corrigidas: o botão da paleta cortado, o anúncio da busca a leitor de tela, o ADR 0024, os links no `AGENTS.md` do web e a cor fixa no frame do Figma, que não existia.

Decisões do orquestrador:

- Q-026: as correções do gate final rodam fora do loop de integração do CLI, que não tem transição de `verified` para `fixing`. Um implementador corrige o que `final-fixes.md` lista, um verificador novo confere (rodada 03), e o gate final volta ao usuário. A segunda leva (Q-027) seguiu o mesmo caminho, com a rodada 04, a terceira (Q-028), com a rodada 05, e a quarta (Q-029), com a rodada 06.

- Q-021: Decisões do orquestrador no plano da onda 3, a partir dos rascunhos dos planos: (1) o campo role do ActiveOrganization e canInvite em lib/organization-roles.ts são da 04-tarefas-lista; o lote 2 (08, 09) só é disparado depois do merge do lote 1 (04, 05, 06) e reaproveita o campo; (2) a mudança do PageBar (phoneActions) e do Person (prop email) é da 04; a 05 não toca neles; (3) o CA-41 passa a 'Perfil salvo' em /account sem JavaScript, porque /tasks/new e /tasks/<id> pedem JavaScript hoje (docs/web/reference/tarefas.md, Sem JavaScript); (4) os arquivos fora das áreas que os planos listam entram nas áreas das tasks no breakdown.json.
- Q-01-003 (01-design): Correção do Figma depois do merge da 01-design, pela Q-017: o CLI não reabre uma task merged, então o orquestrador dispara um implementador de correção com o passo 12 do plan.md da task e, depois, um verificador novo só para esse passo. O verificador de integração confere de novo.

Desvios aceitos:

- O "Ctrl K" da rodada 03 e as duas diferenças dos frames de 390 que ela levantou foram decididos pelo usuário na Q-027 e corrigidos na rodada 04.
- O rótulo "Buscar…" no lugar de "Buscar ou executar…" (Q-027): o `spec.md` e o Figma foram ajustados.
- As duas diferenças anteriores que a rodada 04 levantou (formulários com menos de 44px no celular, "Editar" sem borda no tema claro) foram decididas pelo usuário na Q-028 e corrigidas na terceira leva.
- A regra de 44px no `Field` e nos rodapés de diálogo e o `cn()` dentro do `buttonVariants` (rodada 05) são mudanças à mão em `src/components/ui/`. Cada uma tem o comentário e a linha em "O que o template mudou" (`docs/web/reference/componentes.md`). O `FormActions` é um componente novo de `src/components/form/`, listado na tabela dos componentes de formulário.
- As regras `max-md` de 44px no `sidebar.tsx`, `dropdown-menu.tsx`, `select.tsx`, `calendar.tsx`, `empty.tsx` e `alert.tsx`, e o novo inset do X do `dialog.tsx` (rodada 06), são mudanças à mão em `src/components/ui/`. Cada uma tem o comentário e a linha em "O que o template mudou". A medição não mostra diferença no computador.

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
- **Vale para o repositório inteiro: o que um plano deixa "para a fase `integrate`" vira uma lista conferida no fim dela.** Antes de devolver a fase `integrate`, recolha de cada `plan.md` (Ações ⚠️ previstas e Desenho) e do Plano de integração do `breakdown.md` cada item que diz "cai na fase `integrate`" ou "se atualiza na fase `integrate`". Confira cada um no diff, inclusive o `AGENTS.md` dos apps e os ADRs, que o `/documentation-writer` não cobre por conta própria.
- **Vale para o repositório inteiro: apagar o `.next` sem derrubar o `next dev` de quem trabalha ao lado.** Desde o Next 16, o `next dev` escreve em `apps/web/.next/dev`. Quando há um `next dev` rodando no checkout (por exemplo, o `pnpm dev` do usuário em :3000), limpe o build com `find apps/web/.next -mindepth 1 -maxdepth 1 ! -name dev -exec rm -rf {} +`, e não com `rm -rf apps/web/.next`. Assim, a lição do `.next` restaurado do cache vale sem derrubar o servidor do usuário.
