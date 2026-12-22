# Rodada 06 de integration

Esta rodada roda fora do loop do CLI (Q-026), como a 03, a 04 e a 05. Avaliei o commit `12b4a922`, que traz a quarta leva de correções do gate final (Q-029): `951131b4`, `5a862a18` e `12b4a922`, mais um ajuste no Figma.

O diff de código desde a rodada 05 (`git diff c959e0df..12b4a922 -- apps docs`) toca 37 arquivos, todos no web e em `docs/`. A API e o `openapi.json` não mudaram.

## Veredito

Cenários tocados pela quarta leva, ou expostos às regras novas de `src/components/ui/`, ao `STRETCHED_LINK` e ao `EmptyContent`:

- CA-11: atendido
- CA-23: atendido
- CA-24: atendido
- CA-25: atendido
- CA-32: atendido
- CA-33: atendido
- CA-34: atendido
- CA-35: atendido
- CA-36: atendido
- CA-37: atendido
- CA-44: atendido
- CA-67: atendido
- CA-69: atendido
- CA-72: atendido
- CA-73: atendido
- CA-74: atendido

Os outros 59 cenários ficam como nas rodadas anteriores. Os e2e e os unitários deles passaram de novo na regressão completa abaixo, duas vezes no caso dos e2e do web.

### Itens de `final-fixes.md`, quarta rodada

- Item 23 (**Reenviar** com 44px): atendido. Com uma conta de email não confirmado, `/account` a 390 mostra **Reenviar** com 76×44. A 1440, ele continua com 28px.
- Item 24 (lista de organizações no celular): atendido.
  - **Criar organização** tem 163×44 a 390.
  - Cada item tem um link só, e nenhum link fica dentro de outro (`main li a a`: 0).
  - Toquei seis pontos do item da Acme: o avatar, o selo "Ativa", o selo do papel, a ponta direita das duas linhas e a borda de baixo. Os seis abriram `/organizations/<id da Acme>`.
  - O teclado para uma vez por item.
  - A 1440, a tabela ficou como estava: o nome continua sem o `::after`, e um clique na ponta da linha não sai de `/organizations`.
- Item 25 (**Ver suas organizações** com 44px): atendido, com 177×44 a 390. A 1440, continua com 32px.
- Item 26 (varredura final a 390): **parcial**.
  - A varredura do implementador e a minha medição concordam em quase tudo. Na minha medição, todo controle do shell a 390 e a 767 tem 44px ou um toque de 44px, ou fica numa das isenções documentadas, menos um.
  - Esse um é o **controle deslizante do zoom**, nos diálogos "Recortar a foto" e "Recortar o logo". O trilho tem 4px e o polegar, 12px. A varredura não abre esses diálogos, e o controle não foi corrigido nem listado com o motivo (Achado 1).

**Resultado da rodada: rejeitada pelo item 26.** Os 16 cenários estão atendidos, os itens 23 a 25 também, e todos os checks saem com 0. O item 26 pede para medir todo controle de todo diálogo do shell e para corrigir ou listar o que fica abaixo de 44px. Um controle de dois diálogos ficou de fora das duas coisas.

## O que rodei

### Cenários

O comando de cada execução, com a saída completa, está em `evidence/CA-NN.md`, na seção do commit `12b4a922`.

#### CA-23 (execuções 18 a 29)

Testes do repositório, rodados por mim. O `mobile-targets.e2e-spec.ts` e o `mobile-sweep.e2e-spec.ts` saem com 0 (execução 18, 14 testes):

- `mobile-targets`: 9 testes, 3 a mais que na rodada 05. Os testes novos cobrem o **Reenviar** com a conta de email não confirmado, a lista de organizações (o botão, o item com um link só e o toque na linha de baixo) e a organização não encontrada.
- `mobile-sweep`: 5 testes, todos novos. Cobrem o `owner`, o `member` com a exclusão da conta, o email não confirmado com a API fora do ar, o menu com o cartão e a conta sem organização.

**A varredura falha de verdade** (execução 19). Montei uma worktree no `12b4a922` e introduzi duas mudanças só nela, sem commit:

- tirei o `max-md:h-11` do `SidebarMenuButton`;
- pus um `<button class="h-9">` e um link com `buttonVariants({ size: 'lg' })`, os dois com 36px, na página de organização não encontrada.

Com esse build, a varredura saiu com 1. Ela listou os itens do menu lateral, `"Início" (32px)` e os outros dois, mais `"Buscar…Ctrl+K" (36px)`, no estado "the menu". No estado "an organization not found", listou `"Botão mutante" (36px)` e `"Link mutante" (36px)`. A worktree foi removida.

**Minha medição independente** (`measure.adhoc.ts`; o resultado está na execução 20 e as capturas, nas execuções 22 a 29). Rodei o mesmo script contra o build do `c959e0df`, numa worktree, e contra o do `12b4a922`, em portas próprias (3911 e 3921). Ele cobre 70 estados a 390 e a 767, e 69 a 768, a 1024 e a 1440:

- O `owner`:
  - os estados: o Início, o menu lateral, o menu da conta, o submenu Tema, o seletor de organização, a paleta (vazia e com "Nenhum resultado.") e a lista de atalhos (`?`);
  - as tarefas: `/tasks`, a ordenação, a busca e a aba vazias, `/tasks/new`, os dois Selects abertos, o calendário aberto, o formulário com erros, a tarefa, o diálogo de excluir, a edição e a tarefa não encontrada;
  - as organizações: `/organizations`, `/organizations/new`, a organização não encontrada, as quatro abas, o menu de um membro, Convidar com o Select de papel aberto e o diálogo de sair;
  - a conta: as três abas, o menu da foto e **o diálogo de recorte**.
- O primeiro uso, como `owner` com o cartão no menu e como `member`, mais a aba Membros do `member`.
- **"Carregar mais"**, com 21 tarefas, e o toast.
- A API fora do ar (`database-down` e `offline`).
- A conta de email não confirmado, em seis páginas.
- A conta sem organização, em três páginas e na paleta.
- Fora do shell: as páginas de conta, as três etapas dos primeiros passos com o Select aberto e o link de confirmação inválido.

O script não lê classes. Ele mede a caixa de cada controle em vista: `a[href]`, `button`, `input`, `select`, `textarea`, os `role` de controle e `[tabindex]`, no último popup aberto ou na página. Abaixo de 44px, ele mede o toque por teste de acerto: o `elementFromPoint`, de 1 em 1px, pela coluna do centro do controle. O resultado foi este:

- **No computador (768, 1024 e 1440), nenhuma diferença** entre os dois builds. Comparei 69 estados por largura, com 817 controles cada: a caixa, a fonte, o padding, a borda, o fundo e o raio. Os estados incluem o menu lateral, os menus, os Selects e o calendário abertos e os estados vazios. O ponto de quebra está certo: a 768 vale o computador, e a 767, o celular, igual a 390.
- **No celular (390 e 767), só as mudanças esperadas:**
  - os itens do menu lateral passam de 32 ou 36 a 44;
  - os itens dos menus suspensos (a conta, Tema, a organização, a ordenação, um membro) passam de 28 ou 32 a 44;
  - as opções dos Selects passam de 28 a 44;
  - os dias e as setas do calendário passam de 28×28 a 44×44;
  - **Limpar busca**, **Criar organização** (na lista e sem organização) e **Ver suas organizações** passam a 44;
  - **Ver as tarefas**, **Ir para a conta**, o link da lista de erros, "Acme" na lista da Zona de perigo da conta e **Transferir a propriedade** passam de 18 a 24px a 44;
  - **Reenviar** passa de 28 a 44.
- **Antes e depois, abaixo de 44px sem isenção, no shell a 390:** o `c959e0df` tinha 90 ocorrências, e o `12b4a922` tem uma, o controle deslizante (Achado 1).
  - O X dos diálogos (28px), os botões da foto e do logo (32px) e o de mostrar a senha (42px) ficavam com 42px de toque antes da correção do inset. Agora têm 44.
- **Regressão visual a 390** (capturas nas execuções 22 a 29):
  - **O menu lateral**, com o cartão, cabe em 844 sem rolar (`scrollHeight` 844 = `clientHeight` 844). Os itens têm 44px, o cartão fica de y=668 a y=780, com o X de 44×44, e o menu da conta, de y=788 a y=836.
  - **Os menus abertos cabem na janela.** O menu da conta vai de y=635 a y=784, e o submenu Tema, de y=543 a y=683.
  - **A lista de um Select** fica junto do campo, com opções de 44px.
  - **O calendário** tem 324px de largura, de x=24 a x=348, e vai de y=246 a y=600. Não rola para o lado nem corta.
  - **Os estados vazios** ficam centralizados, com botões de 44px.
  - **O alerta de erros de `/tasks/new`** tem o link da lista com 44px e sem sobreposição.
  - **Nenhuma página rola para o lado**, a 390 nem a 767.

#### Outros cenários

- **CA-11 e CA-24** (execuções do `tasks-layout.e2e-spec.ts`): saem com 0. O `TASK_LINK` passou a `font-medium ${STRETCHED_LINK}`, a mesma cadeia de classes de antes.
- **CA-25, CA-36 e CA-37**: saem com 0. O **Nova tarefa** e os botões do primeiro uso perderam o `CONTROL_HEIGHT` e recebem os 44px do `EmptyContent` no celular. A medição não mostra diferença: 44px a 390, e 36px a 768 e a 1440.
- **CA-32 a CA-35** (`password-visibility.e2e-spec.ts`): saem com 0. O botão de mostrar a senha tem toque de 44px a 390 e a 767.
- **CA-73 e CA-74** (`organization-account-layout.e2e-spec.ts`): saem com 0. O botão da foto tem toque de 44px, e os itens do menu dele têm 44px, agora pelo `dropdown-menu.tsx`.
- **CA-44** (`command-palette.e2e-spec.ts`, 3 testes) sai com 0. O "Buscar…" do menu lateral passa de 36 a 44 no celular e fica com 36 no computador, inteiro.
- **CA-67 e CA-69** (`getting-started-card.e2e-spec.ts`) saem com 0. O cartão continua visível na gaveta de 844.
- **CA-72** (execução no `evidence/CA-72.md`): conferi pelo MCP do Figma, só leitura.
  - O `CreateOrganizationLink` `480:70674` é instância de `size=touch`, com 180×44, em `organizations-list / default / 390`.
  - A página `22:6`, "Telas no celular", tem 63 frames, todos dentro de 7 seções, sem nome repetido.
  - Não existe frame de 390 da organização não encontrada, então não havia o que corrigir nele.

### Regressão completa, sem cache

O `pnpm dev` do usuário (:3000 e :4000) continuou rodando, e não apaguei o `.next`. Usei as portas 3901/4901 (e2e), 3911/4911 (medição no `12b4a922`), 3921/4921 (medição no `c959e0df`) e 3931/4931 (varredura com as mudanças introduzidas). Todas ficaram livres no fim, e removi as duas worktrees. Os logs estão em `/tmp/claude-1000/s/995038686042/scratchpad/v06/`.

| Comando | Saída | Contagem |
|---|---|---|
| `pnpm exec turbo run lint --force` | 0 | 2 tasks, 0 cached |
| `pnpm lint` | 0 | 6 tasks, 6 cached; Prettier ok |
| `pnpm exec turbo run lint check-types lint:arch --force && pnpm exec prettier --check .` (o `pnpm lint` sem cache) | 0 | 6 tasks, 0 cached; Prettier ok |
| `pnpm lint:docs` | 0 | remark-validate-links sem aviso |
| `pnpm exec turbo run build --force` | 0 | 2 tasks, 0 cached |
| `pnpm exec turbo run test --force` | 0 | API 223 (21 arquivos); web 1211 (169 arquivos), 1 a mais que na rodada 05 (`organization-cards.spec.tsx`) |
| `pnpm test:int` | 0 | API 108 (9 arquivos), 0 cached |
| `pnpm test:e2e` | 0 | API 309 (12 arquivos); web 588, 8 a mais que na rodada 05 (5 da varredura e 3 do `mobile-targets`); nenhum falho nem instável. O único cache é o `web:build`, do build `--force` logo antes |
| `pnpm --filter web test:e2e` (segunda vez) | 0 | web 588; nenhum falho nem instável, a varredura inclusive |

## Achados

1. **O controle deslizante do zoom, nos diálogos de recorte, fica abaixo de 44px no celular e ficou de fora da varredura do item 26.** Este achado reprova o item 26.
   - Esperado: o item 26 de `final-fixes.md` pede para medir a 390 "TODO controle interativo de TODAS as páginas do shell e dos seus estados (… diálogos, menus)". O que fica abaixo de 44px se corrige quando a seção Celular do `spec.md` o cobre ("botões, links de lista, campos, abas, chips, itens de menu"). O que ela não cobre se lista, com o motivo.
   - Observado:
     - Com uma conta com foto, a 390, abri **Alterar foto**, **Trocar foto** e escolhi uma imagem. O diálogo "Recortar a foto" tem o zoom num `Slider` com trilho de 270×4 e polegar de 12×12. O `input type="range"` dele tem 10×10.
     - O toque medido pelo `elementFromPoint` é de 26px pelo polegar, com o `after:-inset-2`, e de 4px pelo trilho.
     - O "Recortar o logo", da aba Geral da organização, usa o mesmo componente.
     - A medida está na execução 21 do CA-23, `probe.log`, linha `slider`, e a captura, na execução 29 (`CA-23-29-390-crop-dialog.png`).
     - A varredura (`mobile-sweep.e2e-spec.ts`) não abre nenhum dos dois diálogos. O controle não está corrigido nem listado em `docs/web/reference/shell.md` (Celular), no `CHANGELOG.md` ou em `final-fixes.md`.
     - O `shell.md:195` diz que a varredura abre "cada página do shell, com os menus, os diálogos e os estados".
     - Com o diálogo aberto, a própria varredura reprovaria o `input "" (10px)`, porque o seletor dela inclui `input`.
   - Onde: `apps/web/src/components/image-upload/image-crop-dialog.tsx:230` (o `Slider`) e `apps/web/src/components/ui/slider.tsx:29`, `:43` (o `Control` sem altura, o polegar `size-3` com `after:-inset-2`).
   - Ressalva: o frame `organization-general / crop-logo / 390` (`480:68190`) desenha o slider com 16px de altura. O `spec.md` diz que o recorte "não muda" (Configurações em cards), e a lista "campos" da seção Celular não nomeia o controle deslizante. Por isso a decisão entre os dois caminhos é do usuário:
     - **corrigir**: 44px de toque no celular, por exemplo um `max-md:min-h-11` no `Control` do `Slider` e um `::after` maior no polegar, com o diálogo de recorte entrando na varredura;
     - **isentar**: listá-lo no `shell.md`, na lista "O que a regra não cobre", com o motivo, e abrir o diálogo na varredura com a isenção explícita.

   Nas duas saídas, o diálogo de recorte entra na varredura.

## Observações de convenção

1. **Cada mudança à mão em `src/components/ui/` tem comentário e linha em "O que o template mudou".**
   - Os comentários estão em `alert.tsx:5`, `calendar.tsx:37`, `dialog.tsx:72`, `dropdown-menu.tsx:47`, `empty.tsx:87`, `select.tsx:89` e `sidebar.tsx:507`.
   - Há uma linha nova para cada um em `docs/web/reference/componentes.md`, e a do X do `dialog.tsx` foi atualizada para `-inset-[9px]`.
   - `STRETCHED_LINK` e `ALERT_LINK` são módulos novos, em `src/components/navigation/` e `src/components/feedback/`, com o porquê no comentário.
2. **A varredura e as isenções dela.** Li o `mobile-sweep.e2e-spec.ts` inteiro.
   - Nenhuma isenção esconde um controle que a seção Celular cobre.
     - A minha medição, que não usa isenção, achou abaixo de 44px só o que as isenções descrevem: os nomes de pessoa com tooltip (`span`, 36px), o `input` da busca dentro do grupo de 44px e, fora do shell, "Criar conta" e "Entrar" no meio da frase.
     - O cálculo do `::after` (`touchOf`) bate com o meu teste de acerto: 44px no X, nos botões da foto e do logo e no de mostrar a senha, 63px no título de uma tarefa e 53px no nome de uma organização.
   - Três limites, que não reprovam:
     - (a) Os estados que a varredura não abre: os dois diálogos de recorte (Achado 1), a lista de atalhos (`?`), **Carregar mais**, o menu do logo (**Alterar logo**) e a largura de 767. Medi todos, e eles passam, menos o recorte.
     - (b) `mode: 'serial'`: quando um teste falha, os seguintes não rodam. Na prova com as mudanças introduzidas, 4 dos 5 testes não rodaram. Dentro de um teste, o `expect.soft` junta todos os estados.
     - (c) Com um popup aberto, a varredura mede só o último popup do DOM. Hoje, esse é sempre o de cima.
3. **Fora do shell, quase nada mudou.**
   - As sete páginas de conta, as três etapas dos primeiros passos e o link de confirmação inválido não têm diferença a 390 nem a 1440.
   - Duas mudanças de 390 alcançam o fora do shell, porque vêm de componentes compartilhados:
     - as opções do Select de papel na etapa Convites passam de 28 a 44px, pelo `select.tsx`. Eu medi.
     - os links da lista de erros do alerta de um formulário de conta passam a 44px, pelo `alert.tsx`. Não medi; está no código.
   - Fora do shell continuam abaixo de 44px a 390, como no `c959e0df`, e a seção Celular não os cobre:
     - o logo "Andaime", com 28px, no topo das páginas de conta e dos primeiros passos;
     - **Esqueci a senha**, com 28px;
     - **Voltar para o login**, com 32px;
     - **Criar conta** e **Entrar**, com 32px, no meio da frase.
   - Pelo código, sem medida no navegador, também ficam abaixo de 44px:
     - **Voltar ao início**, da página não encontrada da raiz (`app/not-found.tsx`, `buttonVariants()`, 32px);
     - **Tentar de novo**, da página de erro (`app/error.tsx`, 32px).
4. **O "Reenviar" tem 44px de altura com a fonte de 0,8rem do tamanho `sm`.** Na captura (execução 27), ele fica mais alto que largo para o texto que tem. Não reprova.
5. **Documentação coerente com o código**, com um ponto.
   - `shell.md`, `componentes.md`, `organizacoes.md`, `tarefas.md` e o `CHANGELOG.md` descrevem o que a medida mostra.
   - O ponto: o `shell.md:195` e o `CHANGELOG.md` dizem que a varredura abre os diálogos de toda página do shell, e ela não abre os de recorte nem a lista de atalhos.
6. **Limites.**
   - Nenhum teste foi removido ou enfraquecido. O `mobile-targets` passou de 6 para 9 testes, e a mudança nele só moveu o `signInOnThePhone`, o `PHONE` e o botão do menu para `support.ts`.
   - O `image-upload-block.tsx` e o `invite-dialog.tsx` perderam a regra local de 44px, que agora vem do `dropdown-menu.tsx` e do `PageBar`. A medição confirma 44px nos dois.
   - Sem dependência nova, sem mudança na API e sem texto visível novo.
7. **Nada ficou no repositório além de `evidence/`, `reviews/` e `report.md`.**
   - A medição, as worktrees, os builds e os logs ficaram no scratchpad da sessão, e as duas worktrees foram removidas.
   - Não rodei comando do CLI que mude estado. O `evidence` só acrescenta ao `evidence/CA-NN.md` e ao `log.jsonl`, que não commito.
