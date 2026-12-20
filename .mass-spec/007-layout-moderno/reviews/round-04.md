# Rodada 04 de integration

Esta rodada roda fora do loop do CLI (Q-026), como a 03. Avaliei o commit `8bc04d21`, que traz a segunda leva de correções do gate final (Q-027): `ccfadaff`, `1e4d16c6`, `423567a5` e `8bc04d21`, e as mudanças no arquivo Figma `8SjHWJkycDnfMhSkUfLpI2`.

O diff de código desde a rodada 03 (`git diff 9f87106b..8bc04d21 -- apps docs`) toca 20 arquivos, todos no web e em `docs/`. A API e o `openapi.json` não mudaram.

## Veredito

Cenários tocados pela segunda leva, ou expostos à mudança do `PageBar`:

- CA-03: atendido
- CA-23: atendido
- CA-24: atendido
- CA-25: atendido
- CA-44: atendido
- CA-47: atendido
- CA-72: atendido
- CA-75: atendido

Os outros 67 cenários ficam como na rodada 02 (e na 03, para o CA-11). Os e2e e os unitários deles passaram de novo na regressão completa abaixo.

### Itens de `final-fixes.md`, segunda rodada

- Item 11 ("Editar" e "Excluir" com 44px no celular): atendido. A 390, Editar tem 82×44 e Excluir 88×44. A 1440, continuam com 82×36 e 88×36.
- Item 12 (botão "Buscar…", com "Ctrl+K" fora do macOS e o Kbd do Figma): atendido.
- Item 13 (seta no link de voltar): atendido.
- Item 14 (link de voltar em toda página com seção-mãe, numa regra só): atendido. Conferi as quatro abas da organização à mão.
- Item 15 ("Nenhum resultado." na região viva): atendido.
- Item 16 (documentação): atendido. Há um ponto cosmético na observação 6.
- Item 17 (Figma: "Buscar…" e a variante "Ctrl+K"): atendido. A ausência de "Buscar ou executar" foi conferida por amostra, e não por busca de texto (observação 7).
- Item 18 (Figma: link de voltar a 390 nas páginas novas): atendido.
- Item 19 (Figma: "Editar" e "Excluir" com 44px a 390): atendido.

## O que rodei

### Cenários

O comando de cada execução, com a saída completa, está em `evidence/CA-NN.md`, na seção do commit `8bc04d21`.

#### CA-75 (execuções 8 a 13)

Testes do repositório, rodados por mim:

- O e2e `task-detail-layout.e2e-spec.ts` "the way back to the section" (4 testes) sai com 0.
- O unitário `page-bar.spec.tsx -t 'CA-75'` (2 testes) sai com 0.

Li os testes, e eles afirmam o cenário:

- Cada página é aberta já na largura do teste (`openAt`: `setViewportSize` e depois `goto`). Isso fecha a observação 4 da rodada 03.
- O `expectBack` afirma que o link está visível, o `href`, a altura ≥ 44, a primeira filha `svg.lucide-chevron-left` e nenhum espaço antes do texto.
- Na página da tarefa, o teste afirma: link acima de Editar, Editar acima do título, Editar e Excluir ≥ 44, nenhuma violação do axe, o link também em `?edit=1`, e o clique leva a `/tasks`.
- Em `/tasks/new` e `/organizations/new` (com o axe) e na aba Membros, o teste afirma o link, que ele fica acima de "Convidar" e que o clique leva a `/organizations`.
- Em `/tasks`, `/organizations`, `/` e `/account` não há link. A 1440, as quatro páginas não têm link, e o primeiro link do breadcrumb vai a `/tasks` ou `/organizations`.
- O `expectBelow` (`test/e2e/support.ts:753`) compara as caixas de verdade. Nenhum teste passa sem afirmar o que diz.

Rodei também uma conferência à parte (`r04.adhoc.ts`, execução 10), com cada página carregada já a 390 e depois a 1440:

| Página a 390 | Link | Seta | Caixa do link | Ações (caixa) | Título |
|---|---|---|---|---|---|
| `/tasks/<id>` | "Voltar às tarefas" → `/tasks` | sim | y=72, 137×44 | Editar 82×44, Excluir 88×44, em y=124 | y=192 |
| `/tasks/<id>?edit=1` | "Voltar às tarefas" → `/tasks` | sim | y=72, 137×44 | — | y=140 |
| `/tasks/new` | "Voltar às tarefas" → `/tasks` | sim | y=72, 137×44 | — | y=140 |
| `/organizations/new` | "Voltar às organizações" → `/organizations` | sim | y=72, 180×44 | — | y=140 |
| `/organizations/<id>` (Geral) | "Voltar às organizações" → `/organizations` | sim | y=72, 180×44 | — | y=156 |
| `…/members` | "Voltar às organizações" → `/organizations` | sim | y=72, 180×44 | Convidar 104×44, em y=124 | y=208 |
| `…/invitations` | "Voltar às organizações" → `/organizations` | sim | y=72, 180×44 | Convidar 104×44, em y=124 | y=208 |
| `…/danger` | "Voltar às organizações" → `/organizations` | sim | y=72, 180×44 | — | y=156 |

Nenhuma dessas páginas rola para o lado a 390.

Sem link, a 390 e a 1440: `/`, `/tasks`, `/organizations`, `/account`, `/account/security` e `/account/danger`. O `[data-slot="page-back"]` nem é renderizado nelas.

A 1440, as oito páginas da tabela não mostram o link: o nó está no DOM com `md:hidden`, e a contagem por papel dá 0.

Sem JavaScript, a 390, o link aparece em `/tasks/new`, `/organizations/new` e na aba Membros (44px, com o `href`). Ele está no HTML do servidor: o `GET /organizations/new` traz o `data-slot="page-back"` com o texto.

Em `/tasks/<id>`, sem JavaScript, não aparece link nenhum. A página inteira chega por streaming e mostra o `<noscript>` "Para ver e gerir as tarefas, ligue o JavaScript do navegador." (`docs/web/reference/tarefas.md`, Sem JavaScript). Isso vem de antes desta spec.

As capturas são `evidence/CA-75-11-390-tasks-id.png`, `CA-75-12-390-tasks-new.png` e `CA-75-13-390-organizations-org-members.png`.

#### Outros cenários

- **CA-03** (execuções 7 e 8). O e2e `shell-layout.e2e-spec.ts` "CA-03 the breadcrumb of the page of a task" e os unitários `page-bar.spec.tsx` e `task-header.spec.tsx` saem com 0. O link não aparece a 1440 (acima).
- **CA-23** (execução 3). O `mobile-targets.e2e-spec.ts` inteiro sai com 0 (4 testes): `/tasks` e Membros, "Convidar" e "⋯" em Convites, e a aba Segurança.
- **CA-24** (execução 6) e **CA-25** (execuções 6 e 7). Os e2e de `tasks-layout.e2e-spec.ts` e os unitários de `task-list-view.spec.tsx` e `page-bar.spec.tsx` saem com 0.
  - O `/tasks` tem `phoneActions={false}`, então a regra `max-md:*:h-11` nova não o alcança, e o "Nova tarefa" continua flutuante.
  - A lista não tem link de voltar.
- **CA-44** (execuções 5 a 8). O e2e `command-palette.e2e-spec.ts -g 'CA-44'` sai com 0 (3 testes: Esc devolve o foco, e o botão com o rótulo inteiro e o atalho no macOS e fora dele). A conferência à parte, a 1440:

  | Sistema | Kbd | Caixa do Kbd | Fonte | Rótulo (scrollWidth = clientWidth) | Botão |
  |---|---|---|---|---|---|
  | Win32 | "Ctrl+K" | 56×20, termina em x=233 | Geist Mono 12px | 120 = 120 | 16 a 240 |
  | MacIntel | "⌘K" | 33×20 | Geist Mono 12px | 143 = 143 | 16 a 240 |

  - O Kbd tem `aria-hidden`. `getByRole('button', { name: 'Buscar…', exact: true })` acha o botão: esse é o nome acessível.
  - Com o menu recolhido (Ctrl+B ou ⌘B), o botão fica com 32×32, só o ícone, o Kbd escondido e o tooltip "Buscar…".
  - O placeholder do campo continua "Buscar tarefas, pessoas ou ações…", como no CA-43 do `spec.md`.
- **CA-47** (execuções 5 a 7). Os unitários `command-palette.spec.tsx -t 'screen reader'` (3 testes) e os e2e CA-47 e CA-51 saem com 0. O CA-51 afirma que o `role="status"` diz "Nenhum resultado.".
  - Na conferência à parte, digitei "zzzzz" a 60ms por tecla e gravei cada mudança do `role="status"`: `"" → "Buscando tarefas…" → "Nenhum resultado."`. Foram duas mudanças em cinco teclas, sem anúncio a cada tecla.
  - Com "contr", que acha a tarefa, o status esvazia.
  - Com a API fora do ar (`offline`), o status passa a "Não foi possível buscar as tarefas.", e a nota da lista tem `aria-hidden`.
- **CA-72** (execuções 6 a 10). Usei o MCP do Figma só em leitura: `create_session`, `get_metadata` das páginas 22:4, 22:5 e 22:6, e `get_screenshot`. O script `check_r04.py` sai com 0:
  - O conjunto `CommandTrigger` (`591:3246`) tem as variantes `os=macos` (`442:1453`) e `os=other` (`591:3240`). A captura mostra "Buscar… ⌘K" e "Buscar… Ctrl+K" (`CA-72-10-command-trigger.png`).
  - A página 22:5 tem 159 frames de tela, mais o quadro de documentação `Conventions`. A 22:6 tem 63. Nenhum nome se repete.
  - Os 14 frames de 390 das páginas abaixo de uma seção começam por `PageTop`, e o primeiro filho é `BackToTasks` (153×44) ou `BackToOrganizations` (194×44):
    - `task-detail` default e delete-dialog, depois `TaskActions` com `EditTaskLink` 105×44 e `DeleteTaskButton` 109×44;
    - `task-detail / edit` e as duas `task-new`;
    - `new-organization`;
    - as três `organization-general`;
    - `organization-members` e `organization-invitations`, depois `PageActions` com `InviteButton` 44px;
    - `organization-danger` e os dois diálogos dela.
  - Os frames de Início, das listas, da conta e do shell não têm `BackTo*`.
  - Comparei com o web a 390 o `task-new / default / 390` (`369:832`), o `task-detail / default / 390` (`464:2411`) e o `organization-members / owner / 390` (`465:2278`). Nos três, a ordem é link (com seta), ações, título ou cabeçalho, a mesma do web. As capturas são `CA-72-08-task-new-390.png` e `CA-72-09-org-members-390.png`.
  - A execução 7 procura "Buscar ou executar" e "Ctrl K" no código, nos testes e na documentação do web. Só restam as duas menções históricas: o comentário de `command-palette-button.tsx:16` e `shell.md:215`, "o do Figma, 'Buscar ou executar…', era cortado". O `CHANGELOG.md` guarda as entradas antigas, que são históricas.

### Regressão completa, sem cache

O `pnpm dev` do usuário (:3000 e :4000) continuou rodando, e não apaguei o `.next`. As portas 3901 e 4901 foram liberadas no fim. Os logs estão em `/tmp/claude-1000/s/995038686042/scratchpad/r04/`.

| Comando | Saída | Contagem |
|---|---|---|
| `pnpm exec turbo run lint --force` | 0 | 2 tasks, 0 cached |
| `pnpm lint` | 0 | 6 tasks, 6 cached; Prettier ok |
| `pnpm exec turbo run lint check-types lint:arch --force && pnpm exec prettier --check .` (o `pnpm lint` sem cache) | 0 | 6 tasks, 0 cached; Prettier ok |
| `pnpm lint:docs` | 0 | remark-validate-links sem aviso |
| `pnpm exec turbo run build --force` | 0 | 2 tasks, 0 cached |
| `pnpm exec turbo run test --force` | 0 | API 223 (21 arquivos); web 1208 (168 arquivos), 3 a mais que na rodada 03 |
| `pnpm test:int` | 0 | API 108 (9 arquivos), 0 cached |
| `pnpm test:e2e` | 0 | API 309 (12 arquivos); web 577, 2 a mais que na rodada 03 (o CA-75 passou de 2 para 4 testes); nenhum falho nem instável. O único cache é o `web:build`, do build `--force` logo antes |

## Achados

Nenhum que reprove. Os dois pontos abaixo vêm de antes desta rodada e ficam fora dos cenários. Apareceram ao comparar o web e os frames de 390, e o usuário decide.

1. **Os campos e os botões dos formulários têm 32px no celular.**
   - Esperado: o `spec.md` diz "No celular, os controles das listas, das abas e dos formulários têm pelo menos 44px de altura" (Resultado esperado) e "Os controles das páginas do shell têm pelo menos 44px de altura: botões, …, campos" (Celular). Os frames `task-new / default / 390` (`369:832`) e `task-detail / edit / 390` (`480:71404`) desenham os campos e o botão com 44px.
   - Observado, a 390 (`/tmp/claude-1000/s/995038686042/scratchpad/r04/adhoc/sizes.log`):

     | Página | Campos | Botões |
     |---|---|---|
     | `/tasks/new` | Título, Status, Responsável, Prazo e Hora com 32px | "Criar tarefa" com 32px |
     | `/tasks/<id>?edit=1` | os mesmos, com 32px | "Salvar" e "Cancelar" com 36px |
     | `/organizations/new` | o campo com 32px | "Criar" e "Cancelar" com 32px |

     O link de voltar, acima deles, tem 44px. A captura é `evidence/CA-75-12-390-tasks-new.png`.
   - Por que não reprova: o CA-23 só cobre `/tasks` e a aba Membros, e esses formulários não mudaram nesta rodada nem na 03. É a mesma situação do Editar e Excluir com 36px que a rodada 03 levantou.
2. **"Editar" sem borda no tema claro.**
   - Esperado: o `EditTaskLink` dos frames tem a borda do botão `outline`.
   - Observado: no web, a borda de Editar é `rgba(0, 0, 0, 0)`.
   - A causa é `apps/web/src/features/tasks/detail/edit-task-link.tsx:12`, que usa `buttonVariants({ variant: 'outline', size: 'lg' })` sem passar pelo `cn()`. A classe base `border-transparent` e a `border-border` do `outline` ficam juntas, e a primeira vem depois no CSS gerado.
   - No tema escuro, o `dark:border-input` ganha, e a borda aparece.
   - O mesmo padrão está em `apps/web/src/features/tasks/edit/edit-task-form.tsx:144` ("Cancelar") e `apps/web/src/app/(app)/organizations/not-found.tsx:37`.
   - Vem de antes desta rodada, e nenhum cenário fala da borda.

## Observações de convenção

1. **A regra de 44px vale para toda ação da barra no celular.** O `PageBar` passou a dar `max-md:*:h-11` a cada filho direto da linha das ações (`apps/web/src/components/layout/page-bar.tsx:126`), e não só a Editar e Excluir, como o item 11 pedia.
   - Hoje isso alcança Editar, Excluir e os dois "Convidar". O "Convidar" já tinha 44px e não mudou: 104×44 a 390 e 104×36 a 1440.
   - Uma ação futura que seja um invólucro, e não o botão, recebe os 44px no invólucro, e não no botão. A documentação (`componentes.md`) diz "cada uma com 44px de altura".
   - O `spec.md` (Celular) pede 44px para todos os botões das páginas do shell, então a regra geral vai na direção da spec.
2. **O texto do link de voltar é declarado por seção, no `Crumb.back`.** Ele não é derivado do rótulo: `taskCrumbs()` em `apps/web/src/features/tasks/task-page.ts:19` e `organizationsCrumb(true)` em `apps/web/src/features/organizations/organization.ts:28`.
   - A regra fica num lugar só, o `backCrumb()` do `PageBar`: primeiro item com `href` e `back`, e a página abaixo dele. Isso atende ao "num lugar só" do item 14.
   - Uma seção nova sem `back` não ganha o link no celular. O `criar-uma-pagina.md` diz isso.
   - A conta, cujo primeiro item tem link mas não tem `back`, fica sem o link, como a Q-027 pede.
3. **Textos visíveis novos.** "Buscar…" vem do `spec.md` (Q-027). "Voltar às organizações" foi adotado pelo orquestrador na Q-027 e está no `spec.md` (Barra do topo) e no CA-75. "Voltar às tarefas" é o texto do CA-75. Nenhum outro texto visível novo.
4. **Limites.**
   - Nenhum teste removido ou enfraquecido.
     - O e2e do CA-75 cresceu de 2 para 4 testes.
     - Os testes do CA-44 trocaram "Ctrl K" por "Ctrl+K" e o rótulo pelo novo.
     - Os unitários da paleta passaram a procurar "Nenhum resultado." dentro da lista (`listNote`), porque o texto também está no `role="status"`, e ganharam um teste novo.
   - O `task-back-link.tsx` saiu, substituído pela regra do `PageBar`, como o item 14 pede.
   - Sem dependência nova e sem mudança na API.
5. **Unitário do CA-03 ainda trivial** (observação 5 da rodada 03). `task-header.spec.tsx:34` afirma que o `TaskHeader` não tem o link, e o link nunca esteve lá. Quem cobre o CA-03 é o e2e. Não reprova.
6. **Documentação coerente com o código**, com um ponto cosmético.
   - `shell.md` tem a seção nova "Link de voltar no celular", com a tabela das páginas, o botão "Buscar…" com ⌘K e Ctrl+K, e "Nenhum resultado." na região viva.
   - `componentes.md` traz `Crumb { label, href?, back? }` e os 44px das ações no celular.
   - `tarefas.md` e `organizacoes.md` trazem o link no celular. `criar-uma-pagina.md` traz o `back`. `glossario.md` traz a Barra da página e a Paleta com "Buscar…". O `CHANGELOG.md` tem a entrada de 2026-12-20.
   - O ponto cosmético: `docs/web/reference/shell.md:82-83` tem duas linhas em branco antes de "### Link de voltar no celular". O Prettier não olha `*.md` (`.prettierignore`), e o remark não reclama.
7. **Figma: a busca de "Buscar ou executar" é por amostra.** O `get_metadata` não traz o conteúdo dos textos, só os nomes das camadas: o texto do botão se chama `label`.
   - Conferi o componente nas duas variantes e as capturas de `home / default / 1440` (`459:19308`) e `shell / menu-open / 390` (`465:3254`). As duas mostram "Buscar…".
   - Das 120 instâncias de `CommandTrigger` em 22:5, 119 estão dentro do `AppSidebar`, pelo mesmo caminho (`…;444:2037;443:1447;443:1497`). A outra é a do menu recolhido, só o ícone. As 3 instâncias de 22:6 estão nos frames com o menu aberto.
   - Uma substituição de texto numa instância isolada só apareceria numa busca de texto (pelo `use_figma`), que não rodei, porque a rodada pedia só leitura por `get_metadata` e `get_screenshot`.
8. **Nada ficou no repositório além de `evidence/`, `reviews/` e `report.md`.** A conferência à parte e o script do Figma ficam no scratchpad da sessão (`/tmp/claude-1000/s/995038686042/scratchpad/r04/adhoc/` e `.../r04/figma/`). Não rodei comando do CLI que mude estado. O `evidence` só acrescenta ao `evidence/CA-NN.md`.
