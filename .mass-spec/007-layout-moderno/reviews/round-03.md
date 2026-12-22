# Rodada 03 de integration

Esta rodada roda fora do loop do CLI (Q-026). Avaliei o commit `9f87106b` (as correções do gate final, Q-025: `72dab807`, `3dbb5dde` e `9f87106b`, e as mudanças no arquivo Figma `8SjHWJkycDnfMhSkUfLpI2`). O diff de código desde a rodada 02 (`git diff 6ea6705e..9f87106b -- apps docs`) toca 20 arquivos, todos no web e em `docs/`. A API e o `openapi.json` não mudaram.

## Veredito

Cenários tocados pelas correções, ou cujo texto mudou no `spec.md`:

- CA-03: atendido
- CA-11: atendido
- CA-24: atendido
- CA-44: atendido
- CA-47: atendido
- CA-72: atendido
- CA-75: atendido

Os outros 68 cenários ficam como na rodada 02. O código deles não mudou nesta rodada, e os e2e e unitários deles passaram de novo na regressão completa abaixo.

### Itens de `final-fixes.md`

- Item 1 (linha da tabela abre a tarefa pelo Responsável e pelo Autor): atendido
- Item 2 (Voltar às tarefas no celular): atendido
- Item 3 (botão da paleta com o texto inteiro a 1440): atendido, com desvio para o usuário (observação 1)
- Item 4 (busca da paleta anunciada a leitor de tela): atendido
- Item 5 (ADR das três rotas bloqueantes): atendido
- Item 6 (links no `apps/web/AGENTS.md`): atendido
- Item 7 (documentação): atendido
- Item 8 (Figma: link no detalhe da tarefa a 390): atendido, com diferença de ícone para o usuário (observação 2)
- Item 9 (Figma: ações no alto e barra do topo de 48px a 390): atendido
- Item 10 (Figma: cor fixa no `task-detail / no-description / 1440`): atendido. Não havia cor fixa.
- Aceitos como estão (cards sem descrição nem dica, cartão sem JavaScript, validação ao sair do campo): o `spec.md` traz o texto novo "(gate final, Q-025)", e o código não mudou nesses pontos.

## O que rodei

### Cenários

O comando de cada execução, com a saída completa, está em `evidence/CA-NN.md`, na seção do commit `9f87106b`.

- **CA-03.** E2e `shell-layout.e2e-spec.ts` "CA-03 the breadcrumb of the page of a task" e os unitários `page-bar.spec.tsx` e `task-header.spec.tsx`. Saída 0.
  - O e2e afirma o breadcrumb `['Tarefas', <título>]`, o link `Tarefas` → `/tasks`, nenhum link "Voltar às tarefas" visível (`getByRole` ignora o link `md:hidden`) e "Editar" e "Excluir" na barra.
  - Na conferência à parte, a 1440, `getByRole('link', { name: 'Voltar às tarefas' })` conta 0.
- **CA-11.** E2e `tasks-layout.e2e-spec.ts:144`. Saída 0.
  - O teste clica, com `page.mouse.click` no centro de cada ponto, na célula Prazo, no nome do Responsável, no avatar do Responsável e no avatar do Autor. A cada clique, confere a URL `/tasks/<id>` e o título da tarefa.
  - Depois confere o tooltip do Autor no hover, o tooltip do Responsável no foco por Tab, e que clicar dentro do tooltip ou selecionar o nome não navega.
  - **O teste prova a correção.** Na conferência à parte, o `elementFromPoint` no centro do avatar do Responsável é o `SPAN data-slot=avatar`, e não o link. Sem o `passToRowLink`, o clique não chegaria ao link e o teste falharia.
  - Também à parte: o hover no nome do Responsável mostra o tooltip "Bruno Lima / bia@example.com", e o clique no nome abre a tarefa.
- **CA-24.** E2e `tasks-layout.e2e-spec.ts:280`. Saída 0. O teste toca na linha de baixo do item, fora do título, e no avatar. O código do celular não mudou.
- **CA-75.** E2e `task-detail-layout.e2e-spec.ts:127` e `:153`. Saída 0.
  - O teste afirma, a 390: o link visível, `href="/tasks"`, altura ≥ 44, acima de "Editar", que fica acima do título, nenhuma violação do axe, e o clique leva a `/tasks`. A 1440, o link não aparece, e o breadcrumb aponta para `/tasks`.
  - O e2e entra a 1440 e troca para 390 depois de carregar. Por isso rodei também uma conferência à parte com a página carregada já a 390:
    - o link em y=72, 44px de altura;
    - Editar em y=124 e o título em y=184;
    - em `?edit=1`, o link também aparece, com 44px;
    - a 1440, 0 links.
  - As capturas estão em `evidence/CA-75-04-task-detail-390.png` e `CA-75-05-task-detail-1440.png`.
- **CA-44** (botão da paleta, item 3). E2e "the button of the sidebar shows its whole label and the shortcut", no macOS e fora dele. Saída 0.
  - O teste afirma o texto do Kbd (`⌘K` / `Ctrl K`), o rótulo sem corte (`scrollWidth <= clientWidth`) e o Kbd dentro do botão.
  - Na conferência à parte, com Win32: o rótulo tem scrollWidth 138 = clientWidth 138, e o Kbd tem 38px, em Geist 11px, terminando em x=233, dentro do botão, que vai de 16 a 240. A captura é `evidence/CA-44-04-palette-button-Win32.png`.
- **CA-47** (anúncio da busca, item 4). Unitário `command-palette.spec.tsx` "tells a screen reader it searches and that it failed, not at each key". Saída 0.
  - Ao abrir, o `role="status"` está vazio. Com texto, ele passa a "Buscando tarefas…".
  - Numa segunda tecla, o mesmo nó de texto continua lá (`firstChild` igual), sem novo anúncio.
  - Com a resposta, o status esvazia. Com a falha, passa a "Não foi possível buscar as tarefas.".
  - A nota visível na lista tem `aria-hidden` e não é lida duas vezes.
- **CA-72** (Figma, itens 8 a 10). Usei o MCP do Figma só em leitura: `get_metadata`, `get_variable_defs`, `get_design_context` e `get_screenshot`. O script `check_r03.py` roda sobre o metadata das páginas 22:5 e 22:6 e sai com 0:
  - Página 22:5: 160 frames. Página 22:6: 63 frames. Nenhum nome repetido.
  - Os 29 frames de 390 com barra do topo têm a barra com 48px.
  - `task-detail / default / 390` (`464:2411`) e `task-detail / delete-dialog / 390` (`480:71479`): o primeiro filho do conteúdo é `PageTop` = `BackToTasks` (44px), depois `TaskActions`, depois `TaskDetail`. É a mesma ordem do web a 390: link, ações, título.
  - `task-detail / edit / 390` (`480:71404`): `PageTop` = `BackToTasks`, depois o título e o formulário, como o web em `?edit=1`, sem ações na barra.
  - `organization-members / owner / 390` (`465:2278`) e `organization-invitations / owner / 390` (`480:69709`): `PageActions` = `InviteButton` em y=24, acima do `OrganizationHeader`.
  - Item 10: o `get_design_context` do painel de `task-detail / no-description / 1440` (`I454:16520;444:2080`) dá `bg-[var(--shell/panel,#1b1916)]` no painel e `bg-[var(--card,#1b1916)]` no `TaskProperties`. Não há cor fixa: o `#1b1916` era o valor resolvido da variável.
  - Os frames do CA-75 existem: os três de 390 acima; a 1440, o detalhe sem o link.

### Regressão completa, sem cache

O `pnpm dev` do usuário (:3000 e :4000) continuou rodando, e não apaguei o `.next`. As portas 3901 e 4901 estavam livres e foram liberadas no fim. Os logs estão em `/tmp/claude-1000/s/995038686042/scratchpad/checks/`.

| Comando | Saída | Contagem |
|---|---|---|
| `pnpm exec turbo run lint --force` | 0 | 2 tasks, 0 cached |
| `pnpm exec turbo run lint check-types lint:arch --force && pnpm exec prettier --check .` (o `pnpm lint` inteiro, sem cache) | 0 | 6 tasks, 0 cached; Prettier ok |
| `pnpm lint:docs` | 0 | remark-validate-links sem aviso |
| `pnpm exec turbo run build --force` | 0 | 2 tasks, 0 cached |
| `pnpm exec turbo run test --force` | 0 | API 223 (21 arquivos); web 1205 (168 arquivos), um a mais que na rodada 02 |
| `pnpm test:int` | 0 | API 108 (9 arquivos); `cache: false` no `turbo.json` |
| `pnpm test:e2e` | 0 | API 309 (12 arquivos); web 575 (eram 571; mais 2 do CA-75 e 2 do botão da paleta), nenhum falho nem instável; `cache: false` (o `web:build` veio do build `--force` logo antes) |

## Achados

Nenhum que reprove. Os dois pontos abaixo são diferenças entre o web e os frames, para o usuário decidir.

1. **Editar e Excluir com 36px no celular** (anterior a esta rodada; fora dos cenários tocados).
   - Esperado: o `spec.md`, seção Celular, diz que os botões das páginas do shell têm pelo menos 44px. Os frames de 390 atualizados nesta rodada desenham `EditTaskLink` e `DeleteTaskButton` com 44px (`464:2690`, `464:2699`).
   - Observado: a 390, na página da tarefa, Editar tem 82×36 e Excluir 88×36 (`evidence/CA-75.md`, execução 3). A causa é `apps/web/src/features/tasks/detail/edit-task-link.tsx:12` (`size: 'lg'`, `h-9`), e o `DeleteTask` também usa `size="lg"` (`apps/web/src/features/tasks/delete/delete-task.tsx:60`).
   - Por que não reprova: o CA-23, que afirma os 44px, só cobre `/tasks` e a aba Membros, e os dois botões não mudaram desde a rodada 02. Mas eles agora ficam ao lado do link novo, que tem 44px.
2. **O link Voltar às tarefas sem o ícone do frame.**
   - O `BackToTasks` dos três frames de 390 tem o ícone `Icon/chevron-left` antes do texto (`I589:2990;500:31258`) e 153px de largura.
   - O `TaskBackLink` (`apps/web/src/features/tasks/detail/task-back-link.tsx:13-19`) é só o texto, com 115px.
   - O CA-75 não fala do ícone, e o frame foi desenhado nesta rodada para espelhar o web, então a correção pode ir de qualquer um dos lados.

## Observações de convenção

1. **"Ctrl K" no lugar de "Ctrl+K" (item 3), desvio para o usuário.** O frame `442:1453` (CommandTrigger) só desenha o `⌘K`, num Kbd de Geist Mono 12px com 6px de cada lado. Com "Ctrl+K" nesse Kbd, o rótulo é cortado.
   - O implementador trocou, fora do macOS, o texto por "Ctrl K", num Kbd em Geist 11px com 4px de cada lado (`apps/web/src/features/command-palette/command-palette-button.tsx:24`, `:68-76`).
   - É um texto visível que nem o `spec.md` ("Ctrl+K nos outros sistemas") nem o Figma dão, e os Limites põem isso em "⚠️ Pergunte antes".
   - A lista de atalhos continua mostrando "Ctrl+K" (`apps/web/src/features/command-palette/shortcuts-dialog.tsx:14`), então o app usa as duas grafias.
   - O Kbd tem `aria-hidden`, e o nome acessível do botão não muda.
   - Caminhos possíveis: aceitar "Ctrl K"; desenhar no Figma a variante de fora do macOS; ou estreitar o rótulo, mantendo "Ctrl+K".
2. **ADR 0027 substitui o 0024 (item 5).**
   - Cadeia nos dois lados: o 0024 está `superseded`, com `superseded-by: '0027'` e `date` 2026-12-20; o 0027 está `accepted`, com `supersedes: '0024'`. O Contexto do 0027 abre com o que mudou desde o 0024.
   - O corpo do 0024 não foi editado, só o front-matter, como a skill `adr-writer` pede. O `index.md` tem as duas linhas.
   - O `docs/web/reference/arquitetura.md` aponta para o 0027, e as três rotas que ele lista batem com os oito `page.tsx` que exportam `instant = false`: 4 da organização, 3 da conta e `/getting-started`.
   - O 0024 só aparece ligado no CHANGELOG antigo, que é histórico.
3. **O clique da linha reenviado ao link do título (item 1).** `passToRowLink` (`apps/web/src/features/tasks/list/task-table.tsx:73-89`) manda ao link um `MouseEvent('click')` sintético, com as teclas do clique original.
   - Ficam de fora: o clique num controle, que inclui o próprio link e o `::after` dele, e por isso não navega duas vezes; o clique vindo do portal do tooltip; e o clique que termina uma seleção de texto.
   - O repasse precisa de JavaScript. Sem ele, o clique nos gatilhos do tooltip não abre a tarefa; o resto da linha continua abrindo, pelo `::after`. O `docs/web/reference/tarefas.md` diz isso.
   - Não conferi o Ctrl+clique e o clique do meio nos avatares (abrir numa aba nova): o cenário não pede.
4. **O CA-75 no e2e troca de largura depois de carregar.** O teste entra a 1440 para o login (o menu lateral) e só então vai a 390. Como o link aparece e some só por CSS (`md:hidden`), o resultado é o mesmo da página carregada já a 390, que conferi à parte.
5. **Unitário do CA-03 trivial.** `task-header.spec.tsx:34` afirma que o `TaskHeader` não tem o link, mas o link nunca esteve nesse componente desde esta spec. Ele passa sem dizer nada do cenário. Quem cobre o CA-03 de fato é o e2e `shell-layout.e2e-spec.ts:175`. Não reprova.
6. **Documentação coerente com o código.**
   - `docs/web/reference/tarefas.md`: o repasse do clique, o `TaskBackLink` abaixo de 768px (`md`), também em `?edit=1`, e as tabelas da barra.
   - `docs/web/reference/shell.md`: "Ctrl K", Geist 11px, 224px, e o `role="status"`.
   - `docs/web/reference/primeiros-passos.md`: o cartão não aparece sem JavaScript.
   - `docs/CHANGELOG.md`: a entrada de 2026-12-20, com os links.
   - `apps/web/AGENTS.md`: os links para `primeiros-passos.md` e `adicionar-um-item-a-paleta.md`, e os ADRs 0026 e 0027. O `pnpm lint:docs` valida os links.
7. **Limites.**
   - Nenhum teste removido ou enfraquecido: o e2e do CA-11 ganhou os três pontos e o tooltip; o unitário da paleta passou a procurar a nota dentro da lista (`listNote`), porque agora o mesmo texto também está no `role="status"`.
   - Sem dependência nova e sem mudança na API.
   - Fora "Ctrl K" (observação 1), nenhum texto visível novo que a spec não dê: "Voltar às tarefas" é o texto do CA-75.
8. **Nada ficou no repositório além de `evidence/` e `reviews/`.** A conferência à parte e o script do Figma ficam no scratchpad da sessão (`/tmp/claude-1000/s/995038686042/scratchpad/adhoc/` e `.../figma/`). Não rodei comando do CLI que mude estado. O `evidence` só acrescenta ao `evidence/CA-NN.md`.
