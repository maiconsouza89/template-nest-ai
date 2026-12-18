# Rodada 02 de 01-design

## Veredito

- CA-72: atendido

## Achados

Nenhum que reprove. O achado 1 da rodada 01 está corrigido, e a troca no lugar (Q-01-001 e Q-01-002) foi conferida por script e por captura. Os pontos abaixo de "Observações de convenção" vão para o gate da onda 2.

### O que passou

Conferido pelo `evidence/figma/round-02/check_ca72_r02.py`, sobre `desktop.tsv`, `mobile.tsv` e `extra.json` da mesma pasta. São a minha leitura do arquivo Figma pelo MCP, só leitura, nesta rodada. As execuções 58 e 81 de `evidence/CA-72.md` saem com 0, e a 81 já traz a conferência dos Limites nas outras páginas. As capturas (execuções 59 a 80) cobrem cada Section das duas páginas de telas e o "Conventions".

- **Achado 1 da rodada 01, corrigido:**
  - `organization-invitations / owner / 1440` (`457:19077`): a coluna "Convidado por" usa o `Person`, com "AS Ana Souza ana@acme.com.br", "BI Sem nome bia@acme.com.br", "MN Mariana Albuquerque…" e "CR Caio Ribeiro".
  - `organization-members / owner / 390` (`465:2278`): os 20 itens usam o `Person`, com "Você" ao lado de "Ana Souza" e "Sem nome" para bia. bia é "Proprietário" no celular e em 1440. O avatar da organização no cabeçalho é `Avatar{size=lg, image=true, shape=square}`, com o logo.
- **Q-01-001, um quadro por página e estado:**
  - Nenhum nome se repete: 157 quadros no computador e 62 no celular.
  - Não há Section "Layout moderno" em nenhuma das duas páginas. Os ids `452:15344` e `464:2076` não existem mais.
  - Dos 129 node ids de quadros que os `report.md` das 003 a 006 registram, só `369:832` existe. É o antigo `new-task / 390`, redesenhado no lugar como `task-new / default / 390`, no molde do celular e com os controles de 44px.
  - Cada um desses 129 quadros tem o novo correspondente. Os renomes são os do contrato (`new-task`→`task-new`, `task`→`task-detail`, `organizations`→`organizations-list`, `tasks / empty`→`first-use`, `tasks / search-empty`→`no-results`, `user-menu / *`→`home / account-menu*`). Há dois estados fundidos, com o mesmo conteúdo:
    - `task / no-optionals` foi para `task-detail / no-description / 1440` (`454:16519`): "Sem descrição", "Sem responsável" e prazo "—".
    - `organization-members / names` foi para `organization-members / owner / 1440` (`457:18050`): as linhas de "Ana Souza" e de "Sem nome".
  - As Sections são as de assunto e as duas novas do contrato. No celular há só "Primeiros passos" (Observação 4).
- **Q-01-002, todo quadro no layout novo:**
  - No computador, todo quadro com sessão monta o `ShellFrame` e todo quadro fora do app monta o `AuthSplit`.
  - No celular, os quadros com sessão usam o `SidebarInset` com a `Topbar`, que é a montagem do "Conventions", e os de fora do app usam o `AuthSplit`.
  - As exceções são `not-found` e `error`, no computador e no celular. O `spec.md` (Domínio e armadilhas) as deixa fora do shell e sem painel.
  - Nas capturas, os estados guardam o conteúdo: loading, invalid, submitting, menus, diálogos, toasts e no-javascript. No computador, os diálogos e os menus ficam sobre a página, no layout novo (execuções 64 a 70).
- **Contrato:**
  - Os 39 quadros do computador e os 7 do celular existem, cada um na Section do assunto.
  - Os seis Dark são os claros correspondentes, com as duas páginas no modo Dark (`24:1`) da coleção Semantic e nenhum modo fixado nos quadros, como manda o "Conventions".
  - Os textos e componentes que os cenários citam continuam nos quadros, relidos nesta rodada (`extra.json`, `scenarioTexts`). Exemplos: "Todas 12 / A fazer 5 / Em andamento 4 / Concluída 3", "Revisar contrato… Vencido BL", "Criada por Bruno Lima em 02/12/2026", "Sem descrição", "senha-da-ana" com `PasswordInput{state=shown}` e a camada "Esconder senha", "Tarefa Agendar reunião criada", os quatro quadros da paleta, a trilha dos primeiros passos e o cartão "1 de 3" e "2 de 3".
  - CA-23: na lista de tarefas (`464:2077`) e na aba Membros (`465:2278`) do celular, nenhum controle tem menos de 44px.
  - O "Conventions" (`154:7`) descreve a montagem nova: `ShellFrame`, `PageBar`, `AuthSplit`, 1240 e 760px, a coluna de 380px e as Sections novas.
- **Conventions por quadro:** os 219 quadros têm a largura do nome e a altura mínima ou maior. Nenhum tem nó desanexado nem modo fixado. Fora das instâncias, não há cor, borda, respiro, espaço nem texto sem variável ou estilo. Nenhum texto passa da borda do quadro, salvo os dois chips escondidos de propósito em `464:2077` (CA-26).
- **Limites:**
  - Nesta rodada, nenhum nó novo em Capa, Marca, E-mails, Arquivo e Fundamentos. As variáveis `shell/` continuam só `shell/frame` e `shell/panel` (Q-005, a ação ⚠️ prevista no plano).
  - Componentes ganhou só a variante `AppSidebar{active=home, getting-started=none, collapsed=true}` (`480:39855`), para o `home / collapsed / 1440`. O plano permite variante nova nos componentes que existem.
  - O diff `14a80af..e93e819` só toca `.mass-spec/007-layout-moderno/` (execução 82). Nenhum código nem teste mudou.
- **Checks**, rodados por mim na pasta principal, no commit `e93e819`, todos com saída 0:
  - `pnpm lint`. Rodou como está e também sem cache: `pnpm exec turbo run lint check-types lint:arch --force` (0 em cache) e `pnpm exec prettier --check .`.
  - `pnpm build`. Rodou como está e também com `pnpm exec turbo run build --force` (0 em cache).
  - `pnpm test`. Rodou como está e também com `pnpm exec turbo run test --force`: API com 21 arquivos e 223 testes; web com 142 arquivos e 1029 testes.
  - `pnpm test:int`: 9 arquivos e 108 testes.
  - `pnpm test:e2e`: API com 12 arquivos e 309 testes; web com 442 testes Playwright. Só o `web:build` veio do cache, do mesmo commit.

## Observações de convenção

1. **Campos de 36px nas páginas de conta.** É um desvio do `spec.md` que o implementador levou ao gate. Em 38 quadros com `AuthSplit`, no computador e no celular, o `Input` tem 36px. São login, cadastro, cadastro a convite, esqueci a senha, os primeiros passos e o `SelectTrigger` de convites. O `spec.md`, em "Páginas de conta em duas metades", diz "Campos e botões têm 44px de altura e texto de 16px". O botão "Entrar" tem 44px (CA-31), e o `PasswordInput` também. Nenhum cenário, nem o contrato, nem uma regra escrita no repositório pede a altura do campo, por isso não reprovo. Mas as tasks do web vão abrir esses quadros, e o gate precisa decidir entre o quadro e o `spec.md`.
2. **Controles abaixo de 44px em quadros com sessão do celular.** O `spec.md`, em Celular, pede 44px em "botões, links das listas, chips, abas, campos e o botão do menu", e o "Conventions" diz o mesmo. O CA-23, que só cobre a lista e a aba Membros, passa. Ficam com 36 ou 32px:
   - `Input` em `organization-general / owner / 390` (`480:65804`), `new-organization / default / 390` (`480:70961`) e `account-profile / default / 390` (`480:65426`);
   - os campos e botões dos diálogos `dialog-transfer`, `dialog-delete / typed`, `account-danger / confirm-orgs` e `task-detail / delete-dialog`;
   - os botões de 32px do calendário e dos recortes;
   - o botão de fechar de 28px do cartão em `shell / menu-open / 390`.
3. **Diálogos do celular com o fundo opaco.** Em `task-detail / delete-dialog / 390` (`480:71479`), `dialog-transfer / default / 390` (`480:70992`), `dialog-delete / typed / 390` (`480:71097`) e `account-danger / confirm-orgs / 390` (`480:68683`), a camada atrás do diálogo pinta `background` a 100%. A página no layout novo está lá, mas não aparece (execução 76). No computador e nos recortes do celular (`ImageCropDialog`, a 80%), a página aparece por trás. O plano, passo 11, diz que "os diálogos e os menus ficam sobre a página no layout novo".
4. **Sem Section da paleta no celular.** O contrato fala nas duas Sections novas "nas duas páginas de telas". No celular só existe "Primeiros passos · etapas e cartão", porque não há quadro de paleta no celular, e a Section ficaria vazia.
5. **Dois menus abertos no celular.** Há `home / menu-open / 390` (`480:63227`), a gaveta do "Conventions", e `shell / menu-open / 390` (`465:3254`), o do contrato, com o cartão "Primeiros passos". Os nomes são diferentes, então não há repetição, mas mostram o mesmo estado da gaveta.
6. **Versões nomeadas.** As ferramentas do MCP do Figma que tenho não leem o histórico de versões. Não consegui conferir "antes do layout moderno" nem "layout moderno — rodada 02". O implementador diz que salvou as duas (`state.json` da task, `last_return`).
7. **Continuam da rodada 01:**
   - a grafia `/ default /` e os seis Dark sem quadro próprio (Observação 1 de lá);
   - o raio 10 sem variável nos círculos da trilha dos primeiros passos;
   - "Nova tarefa" sobre a ponta de "Carregar mais" em `464:2077`;
   - a aba "Zona de perigo" cortada sem esmaecer em `465:2278`;
   - "AL" num círculo no `OrganizationSwitcher`.
8. **Capturas por Section.** O `context.md` pede uma captura de cada quadro. Nesta rodada, com 219 quadros, as capturas são por Section, de 4096px, uma por Section das duas páginas, mais as de quadros isolados que cito. As capturas de quadro a quadro da rodada 01 (execuções 2 a 57) valem para os 46 do contrato, que mantêm o node id.
