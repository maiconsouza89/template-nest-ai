# Rodada 07 de integration

Esta rodada roda fora do loop do CLI (Q-026), como as rodadas 03 a 06. Avaliei o commit `fe3f3798`, que traz a quinta leva de correções do gate final (Q-030): `1bdcccaf`, `2961e758` e `fe3f3798`. O Figma não mudou.

O diff de código desde a rodada 06 (`git diff 12b4a922..fe3f3798 -- apps docs`) toca 10 arquivos, todos no web e em `docs/`:

- `ui/slider.tsx`;
- três arquivos fora do shell: `app/error.tsx`, `app/not-found.tsx` e `features/shell/logo.tsx`;
- os e2e `mobile-sweep.e2e-spec.ts`, `mobile-targets.e2e-spec.ts` e `support.ts`;
- `shell.md`, `componentes.md` e o `CHANGELOG.md`.

A API e o `openapi.json` não mudaram.

## Veredito

Cenários tocados pela quinta leva: o CA-23, os que mostram o logo (as páginas de conta e os primeiros passos) e os do botão da foto, que abrem o recorte.

- CA-23: atendido
- CA-27: atendido
- CA-28: atendido
- CA-29: atendido
- CA-30: atendido
- CA-31: atendido
- CA-32: atendido
- CA-33: atendido
- CA-34: atendido
- CA-35: atendido
- CA-55: atendido
- CA-57: atendido
- CA-58: atendido
- CA-59: atendido
- CA-60: atendido
- CA-61: atendido
- CA-62: atendido
- CA-63: atendido
- CA-64: atendido
- CA-65: atendido
- CA-66: atendido
- CA-73: atendido
- CA-74: atendido

Os outros 52 cenários ficam como nas rodadas anteriores. Os e2e e os unitários deles passaram de novo na regressão completa abaixo.

### Itens de `final-fixes.md`, quinta rodada

- **Item 27 (zoom do recorte com toque de 44px no celular): atendido.**
  - **O toque.** A 390 e a 767, nos dois diálogos, "Recortar a foto" e "Recortar o logo", o `Control` tem 44px.
    - O teste de acerto dá 44px de toque na coluna do polegar e a 25%, 50% e 75% do traço. No `12b4a922`, eram 26px no polegar e 4px no traço.
    - Um clique a 75% do traço muda o zoom de 1 a 2,52 com o ponteiro em qualquer altura de −22px a +21px do centro do traço. A ±24px, o zoom não muda. No `12b4a922`, só mudava em 0.
    - Um toque de verdade (`Input.dispatchTouchEvent`) 19px abaixo do traço, a 60% dele, também muda o zoom.
  - **O teclado e o arrasto.**
    - Home, seta para a direita e PageUp dão os mesmos valores nos dois builds.
    - Um arrasto que começa 20px abaixo do polegar o move: de 3 para 1,58. No `12b4a922`, esse arrasto não fazia nada.
    - Um clique 20px acima do polegar no fim do traço deixa o valor em 3.
  - **O desenho.** O traço continua com 4px e o polegar com 12×12. Na captura lado a lado (execução 38 do CA-23), só a linha do zoom fica mais alta: o diálogo passa de 473 para 501px de altura a 390 e continua cabendo em 844, sem rolar.
  - **A vizinhança.** O toque do polegar e o do `Control` ficam dentro da linha de 44px.
    - Logo acima e logo abaixo do `Control`, o `elementFromPoint` devolve o `dialog-content`, e não o slider.
    - A borda de baixo da área de recorte devolve a imagem.
    - O alto de **Cancelar** devolve o próprio botão.
    - Com o polegar no começo, o `::after` dele cobre o ícone de menos, à esquerda, que é decorativo (`aria-hidden`). Tocar nele pega o polegar, que já está no mínimo.
  - **No computador (768 e 1440), nada muda.** Caixas, toques, cliques, arrasto e teclado são iguais aos do `12b4a922`, e a captura de 1440 do diálogo é idêntica pixel a pixel (execução 40).
  - O `Slider` só é usado no `image-crop-dialog.tsx:230`.
  - O e2e novo do `mobile-targets` mede o traço, o polegar e o `Control`, clica 18px abaixo do traço, arrasta de 18px acima do polegar e aperta End. Ele passa (execução 32).
- **Item 28 (varredura): atendido.**
  - **Ela abre o que a documentação diz.** Li o `mobile-sweep.e2e-spec.ts` inteiro e conferi item a item contra o `shell.md` (Celular) e o `CHANGELOG.md`: cada estado listado tem o seu passo, e nenhum passo falta na lista.
    - O "pode mostrar a página de erro" se confirma: com a API `offline`, `/account` mostra "Algo deu errado", e a varredura passa por ela.
    - A página de um endereço que não existe é aberta com sessão, porque sem sessão o proxy manda ao login.
  - **São 20 testes**, 10 a 390 e 10 a 767, sem `mode: 'serial'`.
  - **Ela falha quando deve** (execução 34).
    - Numa worktree descartável do `fe3f3798` fiz duas mudanças: voltei o `slider.tsx` ao do `12b4a922` e pus um `<button class="h-9">` de 36px na lista de atalhos.
    - A varredura saiu com 1: 6 testes falharam e 14 passaram. Rodaram os 20.
    - As falhas, nas duas larguras: `button "Botão mutante" (36px)` em "the list of the shortcuts", e `input "" (10px)` em "the crop of the logo" e em "the crop of the photo".
    - A worktree foi removida.
  - **Ela é estável.** Rodei a varredura três vezes seguidas no build do `fe3f3798`: 20 de 20 nas três, com 100s, 100s e 101s (execução 33).

**Resultado da rodada: aceita.** Os 23 cenários estão atendidos, e os itens 27 e 28 também. A medição independente a 390 não acha controle do shell abaixo de 44px sem isenção, e o computador não muda. Os checks saem com 0 (tabela abaixo).

## O que rodei

O comando de cada execução, com a saída completa, está em `evidence/CA-NN.md`, na seção do commit `fe3f3798`.

### CA-23 (execuções 32 a 42)

- **Execução 32**: `mobile-targets.e2e-spec.ts` (10 testes, 1 a mais que na rodada 06, o do zoom) e `mobile-sweep.e2e-spec.ts` (20) saem com 0.
- **Execução 33**: as três rodadas seguidas da varredura.
- **Execução 34**: a prova de que a varredura falha, com o diff introduzido e a saída.
- **Execuções 35 e 37**: o controle deslizante e o logo, medidos por teste de acerto nos dois builds (abaixo).
- **Execução 36**: a minha medição independente, contra o build do `12b4a922` e contra o do `fe3f3798`.
- **Execuções 38 a 42**: as capturas lado a lado.

#### Medição independente

Usei o script da rodada 06 (`measure.adhoc.ts`), com estados a mais:

- o diálogo "Recortar o logo";
- a API `database-down` em `/` e `/tasks/new`;
- a API `offline` em seis páginas, que mostram a página de erro em `/account`.

Ele cobre 78 estados a 390 e a 767 e 77 a 768, a 1024 e a 1440: 501 controles por largura no celular e 879 no computador. Rodei o mesmo script nos dois builds, cada um em portas próprias (3911 e 3921).

- **No computador (768, 1024 e 1440), nenhuma diferença** em 77 estados por largura, em caixa, fonte, padding, borda, fundo, raio e caixa do popup. Os estados incluem:
  - os dois diálogos de recorte;
  - a página de erro (`offline` em `/account`);
  - as sete páginas de conta;
  - as três etapas dos primeiros passos;
  - o link de confirmação inválido.
- **No celular (390 e 767), só as mudanças esperadas:**
  - os dois diálogos de recorte passam de 473 para 501px de altura;
  - **Tentar de novo**, da página de erro, passa de 32 a 44px.
  - O logo não muda de caixa (111×28); o toque dele passa a 44px (abaixo).
- **Abaixo de 44px sem isenção, no shell a 390: nenhum.**
  - O script lista o `input` de 10×10 dos dois diálogos de recorte com toque `-1`. É o `input` do polegar do zoom: a coluna do centro dele acerta o `::after` do próprio polegar, que o contém, e o script só aceita o próprio `input`.
  - A medida do controle em si, acima, dá 44px.
  - Restam as isenções documentadas: os nomes de pessoa com tooltip (`span`, 36px) e os `input` dentro de um grupo de 44px (as buscas e os campos de senha).

#### As três correções fora do shell

Medi com um segundo script (`probe.adhoc.ts`), nos dois builds, a 390, 767, 768 e 1440, nos dois temas.

- **Tentar de novo**, da página de erro: 125×44 a 390 e a 767, e 125×32 a 768 e a 1440, como antes. Com a API de volta, ele mostra a página de novo ("Sua conta").
- **Voltar ao início**, da página não encontrada da raiz, com sessão: 123×44 a 390 e a 767, e 123×32 a 768 e a 1440.
- A borda e a cor dos dois botões são as mesmas do `12b4a922` nos dois temas.
- **O logo "Andaime"** tem 44px de toque (por 81px de largura na coluna do centro) a 390 e a 767, e 28px a 768 e a 1440, como antes. Medi em 13 páginas:
  - as sete páginas de conta;
  - o convite com a prévia fora do ar;
  - o link de confirmação inválido;
  - as três etapas de `/getting-started`;
  - a página de erro e a não encontrada.
- **O `::after` do logo não rouba nada.** Em volta do logo, até 16px de distância, de 2 em 2px, procurei todo ponto que o logo recebe e, com o `::after` desligado, cairia noutro controle. Não achei nenhum, em nenhuma página, largura ou tema.
  - O controle mais próximo a 390 é **Criar conta**, a 130px para o lado na mesma linha do login.
  - No esqueci a senha, é **Voltar para o login**, a 82px para o lado.
  - Nos primeiros passos, é o rótulo do campo, 174px abaixo.
  - Na página de erro e na não encontrada, é o botão do centro, 400px abaixo.
  - O `::after` cresce só para cima e para baixo (`inset-x-0`). Por isso não chega aos vizinhos do lado.
  - A trilha do wizard dos primeiros passos não tem controle: o mais próximo é o rótulo do campo.
  - As páginas de fora do shell não têm seletor de tema; o submenu **Tema** fica no menu da conta, dentro do shell.
- **As capturas** das 96 telas fora do shell (12 páginas × 4 larguras × 2 temas), comparadas pixel a pixel entre os dois builds:
  - 87 são idênticas.
  - 8 diferem só onde o botão cresceu: a página de erro e a não encontrada, a 390 e a 767, nos dois temas.
  - 1 difere em 24 pixels de antialiasing na borda de um campo, `/reset-password` a 1440 claro, que nenhuma das mudanças toca.

### Outros cenários

- **CA-27 a CA-31** (`auth-layout.e2e-spec.ts`) saem com 0. A execução 6 do CA-27 é a captura de `/login` a 390 nos dois builds, idêntica pixel a pixel.
- **CA-32 a CA-35** (`password-visibility.e2e-spec.ts`) saem com 0.
- **CA-55 e CA-57 a CA-66** (`getting-started.e2e-spec.ts`) saem com 0. O CA-56 leva a `/account` e não mostra o logo.
- **CA-73 e CA-74** (`organization-account-layout.e2e-spec.ts`) saem com 0.
  - No CA-74 rodei também os e2e do recorte, `account-photo`, `organization-logo` e `upload-a11y`: 17 testes, com 0.
  - O recorte, o envio, a remoção e a acessibilidade do diálogo não mudaram.

### Regressão completa, sem cache

O `pnpm dev` do usuário (:3000 e :4000) continuou rodando, e não apaguei o `.next`. As portas que usei:

- 3901/4901: a varredura, as evidências e o e2e;
- 3911/4911: a medição no `fe3f3798`;
- 3921/4921: a medição no `12b4a922`;
- 3931/4931: a varredura com as mudanças introduzidas.

Todas ficaram livres no fim, e removi as duas worktrees. Os logs estão em `/tmp/claude-1000/s/995038686042/scratchpad/r7v/`.

| Comando | Saída | Contagem |
|---|---|---|
| `pnpm exec turbo run lint --force` | 0 | 2 tasks, 0 cached |
| `pnpm lint` | 0 | 6 tasks, 6 cached; Prettier ok |
| `pnpm exec turbo run lint check-types lint:arch --force && pnpm exec prettier --check .` (o `pnpm lint` sem cache) | 0 | 6 tasks, 0 cached; Prettier ok |
| `pnpm lint:docs` | 0 | remark-validate-links sem aviso |
| `pnpm exec turbo run build --force` | 0 | 2 tasks, 0 cached |
| `pnpm exec turbo run test --force` | 0 | API 223 (21 arquivos); web 1211 (169 arquivos), como na rodada 06 |
| `pnpm test:int` | 0 | API 108 (9 arquivos), 0 cached |
| `pnpm test:e2e` | 0 | API 309 (12 arquivos); web 604, 16 a mais que na rodada 06 (1 do `mobile-targets` e 15 da varredura, que passou de 5 a 20); nenhum falho nem instável. O único cache é o `web:build`, do build `--force` logo antes |
| `pnpm exec playwright test test/e2e/mobile-sweep.e2e-spec.ts`, três vezes seguidas | 0, 0, 0 | 20 de 20 em cada, com 100s, 100s e 101s |

## Achados

Nenhum.

## Observações de convenção

1. **A mudança à mão em `ui/slider.tsx` segue a regra de `context.md`.** Ela tem o comentário em `slider.tsx:29` e a linha em "O que o template mudou" (`componentes.md:74`).
   - A linha descreve o que o código faz: o `max-md:data-horizontal:min-h-11` no `Control`, o `max-md:after:-inset-[17px]` no polegar e o `data-slot="slider-control"`.
   - `error.tsx`, `not-found.tsx` e `logo.tsx` têm comentário. Não estão em `src/components/ui/`, então a tabela não se aplica a eles.
2. **As três correções fora do shell não estavam em `final-fixes.md`.** O implementador as fez por conta própria, junto do item 27:
   - **Tentar de novo** (`app/error.tsx:17`);
   - **Voltar ao início** (`app/not-found.tsx:14`);
   - o toque do logo (`features/shell/logo.tsx:22`).

   A seção Celular do `spec.md` não as cobre, porque vale para "as páginas do shell", e por isso não reprovam. Elas estão no `CHANGELOG.md` e no `shell.md` (o logo). A medida e as capturas mostram que só mudam o que dizem. Ficam como desvio para o usuário aceitar.
3. **O diálogo de recorte fica 28px mais alto no celular.** O desenho do controle não muda, mas a linha do zoom passa de 16 para 44px, e o diálogo, de 473 para 501px, ainda dentro de 844. O frame `organization-general / crop-logo / 390` (`480:68190`) desenha o slider com 16px, e o Figma não mudou. É a consequência esperada de "toque de 44px sem mudar o desenho", e não reprova.
4. **Fora do shell, continuam abaixo de 44px a 390**, como na rodada 06. A seção Celular não os cobre, e as páginas de conta pedem 44px para "campos e botões".
   - **Esqueci a senha**, com 28px, na linha do rótulo Senha do login;
   - **Voltar para o login**, com 32px, no esqueci a senha;
   - **Criar conta** e **Entrar**, com 32px, no meio da frase do alto da página (WCAG 2.5.8 deixa de fora).
5. **A documentação é coerente com o código.**
   - O `shell.md` (Celular) lista o que a varredura abre, e conferi cada item contra o arquivo. O `Logo` ganhou a frase do toque.
   - O `CHANGELOG.md` diz o que mudou.
   - O `componentes.md` tem a linha do `slider.tsx`.
   - Um ponto menor: a lista "Os controles têm pelo menos 44px" do `shell.md:193` não cita o controle deslizante. A linha do `componentes.md` cobre.
6. **Limites e testes.**
   - Nenhum teste foi removido ou enfraquecido. O `mobile-targets` passou de 9 para 10 testes. O `mobile-sweep` foi reescrito: passou de 5 testes a 390 para 20, a 390 e a 767, e a função `smallTargets()` ganhou só o caso do slider (`mobile-sweep.e2e-spec.ts:121`).
   - O `support.ts` ganhou o `openCropDialog()` e o tamanho opcional em `signInOnThePhone()`, que vale 390×844 quando omitido, como antes.
   - Sem dependência nova, sem mudança na API e sem texto visível novo.
7. **Nada ficou no repositório além de `evidence/`, `reviews/` e `report.md`.**
   - A medição, as worktrees, os builds e os logs ficaram no scratchpad da sessão.
   - Não rodei comando do CLI que mude estado. O `evidence` só acrescenta ao `evidence/CA-NN.md` e ao `log.jsonl`, que não commito.
