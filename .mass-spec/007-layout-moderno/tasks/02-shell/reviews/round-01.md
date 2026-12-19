# Rodada 01 de 02-shell

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-04: atendido
- CA-05: atendido
- CA-06: não atendido
- CA-08: atendido
- CA-21: atendido
- CA-22: atendido

Commit avaliado: `420149661b811751dac17743a19d2d86934f14f0` (HEAD da worktree). Cada cenário tem duas execuções em `evidence/CA-NN.md`: o teste de `apps/web/test/e2e/shell-layout.e2e-spec.ts`, filtrado pelo ID, e uma conferência por fora do teste. A conferência por fora usa um script meu (`/tmp/claude-1000/s/995038686042/scratchpad/check/shell-check.mjs`) que abre no Chromium o servidor standalone de produção, ligado à API falsa nas portas 3932 e 4932, mede o cenário e salva uma captura. As capturas estão anexadas em `evidence/`.

## Achados

### CA-06: o primeiro item do breadcrumb também é cortado ("Ta…"), e o frame aprovado não corta ele (Limites, "seguir os frames aprovados no Figma")

- **Esperado.** Pelo frame aprovado `task-detail / long-title / 1280` (node `454:16671`, do `report.md` da `01-design`; o frame é de CA-06), numa janela de 1280 só o último item, o título, é cortado com reticências. "Tarefas" fica inteiro, seguido de "/" e do título cortado, com "Editar" e "Excluir" à direita. O `spec.md`, Premissas, Moldura e barra do topo, também diz: "Um item do breadcrumb que **não cabe** é cortado com reticências". "Tarefas" cabe: o que não cabe é o título.
- **Observado.** Com a tarefa de 200 caracteres a 1280, o link "Tarefas" sai como "Ta…" (`scrollWidth` 49 > `clientWidth` 27). O último item é cortado como o cenário pede, numa linha e com o nome acessível inteiro, e essa parte passa. Os dois itens encolhem juntos porque cada `BreadcrumbItem` tem `min-w-0` e cada link e página tem `truncate` (`apps/web/src/components/layout/page-bar.tsx`, linhas do `crumbs.map`), e o flex distribui a falta de espaço entre eles.
- **Evidência.** `evidence/CA-06.md`: a execução 03 sai com código 1 na linha `FAIL crumb "Tarefas" shows whole, as in the frame: {"text":"Tarefas","scrollWidth":49,"clientWidth":27}`. A execução 04 é a captura do web, com "Ta… / Revisar o contrato de logística…", e a 05 é a captura do frame do Figma, com "Tarefas / Revisar o contrato de prestação…".
- **Como corrigir.** No `PageBar`, os itens antes do último não encolhem (`shrink-0` no `BreadcrumbItem` dos que têm `href`, sem `min-w-0`). Só o último fica com `min-w-0` e `truncate`. Pode ficar um `max-w` de segurança nos anteriores, para um nome de organização muito longo em CA-04, desde que "Tarefas", "Organizações" e "Conta" nunca sejam cortados. No e2e `CA-06 a long title in the breadcrumb`, acrescentar a afirmação de que o link "Tarefas" da trilha não está cortado (`scrollWidth <= clientWidth`). Hoje o teste só olha o último item e passaria com o defeito.

### Itens 4 a 7 da unidade

- **4. Contrato.** Respeitado. O `PageBar` está em `src/components/layout/`, com `crumbs` e `actions` opcional. O último item não tem `href` e sai com `aria-current="page"`. Abaixo de `md`, o breadcrumb fica escondido e as ações ficam numa linha no topo do conteúdo. O `PageBody` tem `list` e `detail` com `max-w-310` (1240px) e `form` com `max-w-190` (760px); medi 760px em `/tasks/new`. `--shell-frame` e `--shell-panel` estão em `:root` e no bloco escuro de `globals.css`, com os valores do contrato, e entram no `@theme inline`. O breadcrumb de cada página bate com a tabela do `spec.md` e com a do plano, que cobre os estados restantes.
- **5. Limites.** A falha é a de CA-06, acima. O resto confere:
  - Nenhum teste foi apagado ou pulado. Os unitários e e2e alterados acompanham o que mudou de lugar: "Voltar às tarefas", que virou o link "Tarefas" da trilha, e "Convidar" e "Nova tarefa", que foram para a barra.
  - As ações ⚠️ do diff estão todas em **Ações ⚠️ previstas**: tirar "Voltar às tarefas", mover os quatro botões sem renomear, o `breadcrumb` do shadcn e os dois tokens. "Trilha de navegação" está em Textos sem fonte.
  - Nenhuma URL mudou. A barra do celular continua como antes.
- **6. Convenções.** Nenhuma violação de regra escrita:
  - O `sidebar.tsx` tem só as duas edições à mão do Desenho.
  - `components/` não importa `features/`: o `SidebarToggle` e o `sidebar-cookie` foram movidos para `components/layout/`.
  - O breadcrumb entrou pelo CLI, com o texto em pt-BR.
  - As portas 3932 e 4932 funcionam.
  - O axe roda nas duas páginas, nos dois temas.
- **7. Checks.** Todos passam, rodados por mim na worktree:
  - `pnpm lint`: saída 0.
  - `pnpm build`: saída 0.
  - `pnpm test`: saída 0; API com 223 testes e web com 1039.
  - `pnpm test:int`: saída 0; 108 testes.
  - `E2E_WEB_PORT=3932 E2E_FAKE_API_PORT=4932 pnpm test:e2e`: saída 0; API com 309 testes e web com 453, inclusive os 11 de `shell-layout`.

  O Turborepo serviu `lint`, `build` e `test` do cache, porque as entradas eram as mesmas do commit avaliado.

## Observações de convenção

- **Layouts apagados.** `organizations/[organizationId]/layout.tsx` e `account/layout.tsx` foram apagados, com o `OrganizationArea` e o `AccountArea`. O cabeçalho e as abas passaram para o `OrganizationTab` e o `AccountTab`, que renderizam a página. O plano dizia que o `OrganizationArea` "fica só com o que o layout bloqueante precisa", e o `context.md`, Convenções `apps/web`, diz que "o layout e as páginas das abas exportam `instant = false`". As páginas das abas continuam exportando `instant = false` e a rota continua bloqueante: o cabeçalho, as abas e a barra vêm no HTML. A regra não fica violada, mas o texto dela e `docs/web/reference` precisam citar que a área não tem mais layout, na fase `integrate`. As abas passam a renderizar de novo a cada navegação, o que é esperado.
- **Viewport de um e2e antigo.** Em `organization-members.e2e-spec.ts`, o teste "the longest name and email are cut with an ellipsis…" passou de 1440 para 900 de largura: a 1440, a lista larga (1240px) já não corta os nomes. A afirmação continua a mesma. É uma consequência da largura nova, não um teste enfraquecido.
- **Largura do menu recolhido.** Em `shell-collapse.e2e-spec.ts`, a largura do menu recolhido passou de 48 para 66: a variante `inset` soma os 8px de cada lado e 2px. O plano previa isso. O mesmo teste ganhou a afirmação de que o painel fica a 8px da faixa de ícones.
- **Diferenças dentro do painel.** Comparei as capturas com os frames `tasks / with-data / 1440` (`452:15345`) e `task-new / default / 1440` (`454:16985`): a moldura, o painel, a barra, o breadcrumb, a posição das ações e a coluna de 760px (x = 464) batem. As diferenças que sobram são do conteúdo das páginas (chips com contador, tabela em card, detalhe em duas colunas, estilo dos botões Editar e Excluir) e são das tasks das ondas 3 e 4, pelos Limites do `task.md`.
- **`link-tabs.tsx`.** O arquivo virou `'use client'`, porque `tabsListVariants` vem do módulo cliente de `Tabs` e agora o usa um Server Component. A mudança é pequena e não fere regra escrita.
