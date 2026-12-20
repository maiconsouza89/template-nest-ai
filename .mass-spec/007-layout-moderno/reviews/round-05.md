# Rodada 05 de integration

Esta rodada roda fora do loop do CLI (Q-026), como a 03 e a 04. Avaliei o commit `c959e0df`, que traz a terceira leva de correções do gate final (Q-028): `dd6322c8`, `875244c0` e `c959e0df`. O Figma não mudou.

O diff de código desde a rodada 04 (`git diff 8bc04d21..c959e0df -- apps docs`) toca 20 arquivos, todos no web e em `docs/`. A API e o `openapi.json` não mudaram.

## Veredito

Cenários tocados pela terceira leva, ou expostos à mudança do `Field`, dos rodapés de diálogo, do `FormActions` e do `buttonVariants`:

- CA-03: atendido
- CA-18: atendido
- CA-19: atendido
- CA-20: atendido
- CA-23: atendido
- CA-25: atendido
- CA-27: atendido
- CA-28: atendido
- CA-29: atendido
- CA-30: atendido
- CA-31: atendido
- CA-32: atendido
- CA-33: atendido
- CA-34: atendido
- CA-35: atendido
- CA-57: atendido
- CA-58: atendido
- CA-59: atendido
- CA-60: atendido
- CA-61: atendido
- CA-62: atendido
- CA-63: atendido
- CA-64: atendido
- CA-66: atendido
- CA-73: atendido
- CA-74: atendido
- CA-75: atendido

Os outros 48 cenários ficam como nas rodadas anteriores. Os e2e e os unitários deles passaram de novo na regressão completa abaixo.

### Itens de `final-fixes.md`, terceira rodada

- Item 20 (formulários com 44px no celular): **parcial**. Os três formulários do CA-23, os nove diálogos e as três etapas dos primeiros passos estão com 44px a 390, e o computador ficou como estava. Mas a varredura do item deixou um botão de formulário do shell com 28px: o **Reenviar** do aviso "Confirme seu email", na aba Perfil da conta (Achado 1).
- Item 21 (borda dos botões `outline` no tema claro): atendido. **Editar**, **Cancelar** da edição da tarefa e **Ver suas organizações** têm borda no tema claro, e nenhum outro link com cara de botão mudou.
- Item 22 (miúdos): atendido. A linha em branco de `shell.md` saiu, o unitário de `task-header.spec.tsx:34` deixou de citar o CA-03, e o `CHANGELOG.md` e os documentos citam as alturas novas.

**Resultado da rodada: rejeitada pelo item 20.** Os 27 cenários estão atendidos e todos os checks saem com 0. Falta um controle, que a regra do item cobre e que a varredura pedida no item não mediu.

## O que rodei

### Cenários

O comando de cada execução, com a saída completa, está em `evidence/CA-NN.md`, na seção do commit `c959e0df`.

#### CA-23 (execuções 6 a 15)

Testes do repositório, rodados por mim:

- O `mobile-targets.e2e-spec.ts` inteiro sai com 0, com 6 testes, 2 a mais que na rodada 04.
  - O teste novo do CA-23 mede os formulários a 390.
  - O teste novo dos diálogos mede o campo, o Select e os botões do Convidar, o toque do X e os botões do diálogo de excluir a tarefa.

Li os testes novos, e eles afirmam o que dizem:

- O teste do CA-23 abre `/tasks/new`, `/tasks/<id>?edit=1` e `/organizations/new` a 390.
  - Ele conta os controles visíveis do `form` (6, 7 e 3). Um controle a mais ou a menos reprova o teste, e não só um controle baixo.
  - Depois ele exige ≥ 44 de cada um.
  - A 1440, ele confere só o Título, com 32px (observação 2).
- O teste dos diálogos acha o ponto a 20px do centro do X, fora dos 28px do botão e dentro dos 44px, e exige que o `elementFromPoint` caia no botão.
- O teste da borda (`task-detail-layout.e2e-spec.ts`) abre a página no tema claro e exige que a borda de **Editar** e de **Cancelar** não seja `rgba(0, 0, 0, 0)`. A rodada 04 mediu exatamente esse valor no `8bc04d21`.
- O `button.spec.tsx` falha sem a correção. Voltei o `button.tsx` ao do `8bc04d21`, só na cópia de trabalho, e os 2 testes falharam:
  - `expected [ Array(43) ] to not include 'border-transparent'`;
  - `expected [ Array(38) ] to not include 'h-9'`.

  Depois desfiz a mudança (`git checkout`), e os 2 testes passaram de novo. O log está na execução 16 do CA-75.

Conferência à parte, no navegador (`dump.adhoc.ts`, execuções 7 a 9).

Montei uma worktree no `8bc04d21` e fiz o build dela. Rodei o mesmo script contra os dois builds, em portas próprias (3911 e 3921):

- a 390 no tema claro, e a 1440 nos temas claro e escuro;
- 17 páginas do shell: a lista, nova tarefa, a tarefa, a edição, as organizações, nova organização, organização não encontrada, as quatro abas da organização, as três abas da conta e as três etapas dos primeiros passos;
- os diálogos Convidar, Mudar papel, Remover da organização, Cancelar convite, Sair da organização, Transferir a propriedade, Excluir a organização, Excluir conta, Encerrar sessão, Encerrar as outras e excluir tarefa;
- a paleta, sem texto e com uma busca;
- as páginas de conta: login, cadastro, esqueci a senha, redefinir a senha, cadastro a convite, aceitar convite e confirmação com link inválido.

O script grava, de cada controle visível, a caixa, a borda, o fundo, a cor e a fonte, e tira uma captura. O `compare.py` lista o que ficou abaixo de 44px a 390 e cada diferença entre os builds.

- **As diferenças entre o `8bc04d21` e o `c959e0df` são só as esperadas** (execução 7):
  - A 390, nos três formulários: os campos (Título, Status, Responsável, Prazo, Hora, Nome) e os botões (**Criar tarefa**, **Salvar**, **Cancelar**, **Criar**) passam de 32px ou 36px a 44px.
  - A 390, nos onze diálogos:
    - os campos e os Selects passam de 32 a 44;
    - os botões do rodapé passam de 32 ou 36 a 44;
    - o grupo da senha de Excluir conta passa de 32 a 44, e o botão de mostrar a senha, de 30×30 a 42×42, alinhado ao grupo;
    - cada diálogo cresce de 12px a 40px de altura.
  - Nos dois temas e nas duas larguras, as três bordas do item 21. No tema claro, **Editar**, **Cancelar** e **Ver suas organizações** passam de `rgba(0, 0, 0, 0)` à cor do `border`.
  - Fora disso, nenhuma diferença nas 17 páginas, a 390 e a 1440, nos dois temas:
    - nenhuma diferença nos cards da conta e da organização, de que saiu a regra de 44px que agora vem do `Field`;
    - nenhuma nas etapas dos primeiros passos nem na paleta;
    - nenhuma nas páginas de conta, a 390 e a 1440. Nelas não há altura dobrada, e o botão de mostrar a senha continua com 42×42 dentro do grupo de 44, como antes.
  - A 1440, os mesmos controles têm as alturas de antes:
    - os campos têm 32px;
    - **Criar tarefa**, **Criar** e **Cancelar** de nova organização têm 32px;
    - **Salvar** e **Cancelar** da edição têm 36px.
- **A 390, nada transborda.**
  - Nenhuma página do shell rola para o lado.
  - Os onze diálogos cabem em 844 de altura. O mais alto, Excluir conta, vai de y=214 a y=630, e nenhum rola por dentro.
  - Os controles que passam da borda direita são só as abas da organização e os chips da lista, que rolam para o lado por desenho (CA-26).
  - Olhei as capturas dos formulários, dos diálogos, das etapas, da paleta e do login, e não há corte nem sobreposição.
- **Abaixo de 44px a 390, nos formulários e nos diálogos do shell**, sobram:
  - o X dos diálogos, com 28px, que ganhou a área de toque de 44px. Conferi o toque no Transferir a propriedade e no Excluir a organização (execução 9): a 390, o ponto a +20,+20 do centro cai no X, e o `::after` tem `inset: -8px`. A 1440 não há `::after`.
  - o link "Transferir a propriedade", no texto do diálogo Sair da organização. É a exceção declarada.
  - o **Reenviar** da aba Perfil, com 28px (Achado 1).

  Os campos de busca (o `input` dentro do grupo de 44) e os botões de foto e de logo (32px com toque de 44, como no `spec.md`) estão dentro da regra.
- **Links com cara de botão, antes e depois** (execução 8). Comparei 11 deles nos dois builds: **Nova tarefa** (também o flutuante do CA-25, a 390), **Criar organização**, **Editar**, os dois **Cancelar**, **Ver suas organizações**, **Pular por agora**, **Voltar** dos primeiros passos, o botão de data do Prazo, **Criar conta** e **Esqueci a senha**.
  - Só as três bordas do item 21 mudaram, e as alturas da 390.
  - O `cn()` dentro do `buttonVariants` só tira o `border-transparent` das combinações com `outline`. Calculei a fusão de cada variante e tamanho que o código usa (`cls/diff.mjs`): `default`, `ghost`, `link`, `secondary` e os ícones ficam com as mesmas classes.

As capturas estão em `evidence/`:

- `CA-23-10-390-light-page-tasks-new.png`, `CA-23-11-390-light-page-task-edit.png` e `CA-23-12-390-light-page-organizations-new.png`: os três formulários a 390;
- `CA-23-13-390-light-dialog-convidar.png` e `CA-23-14-390-light-dialog-excluir-tarefa.png`: dois diálogos a 390;
- `CA-23-15-1440-light-page-task-edit.png`: a edição a 1440;
- `CA-75-17-…` (antes), `CA-75-18-…` (depois) e `CA-75-19-editar-before-after.png`, um recorte com os dois juntos: **Editar** a 1440, no tema claro.

#### Outros cenários

- **CA-18, CA-19, CA-20, CA-73 e CA-74**: os e2e de `organization-account-layout.e2e-spec.ts` saem com 0. Os cards perderam a própria regra de 44px, que agora vem do `Field`. A conferência acima não mostra diferença neles.
- **CA-27 a CA-31** (`auth-layout.e2e-spec.ts`) e **CA-32 a CA-35** (`password-visibility.e2e-spec.ts`) saem com 0. O `Field` também envolve as páginas de conta, e a conferência não mostra diferença nelas.
- **CA-57 a CA-64 e CA-66** (`getting-started.e2e-spec.ts`): saem com 0, e as etapas não mudaram.
- **CA-25** (`tasks-layout.e2e-spec.ts`): sai com 0. O **Nova tarefa** flutuante tem as mesmas classes e a mesma caixa (132×48) antes e depois.
- **CA-03** (execuções 9 e 10): o e2e do breadcrumb sai com 0, e os unitários de `page-bar.spec.tsx` e `task-header.spec.tsx` também (14 testes). O unitário do `TaskHeader` deixou de citar o CA-03, como o item 22 pede.
- **CA-75** (execuções 14 a 19): o `task-detail-layout.e2e-spec.ts` inteiro sai com 0, com 8 testes, entre eles o da borda no tema claro. O `button.spec.tsx` sai com 0 no `c959e0df` e com 1 no `button.tsx` antigo.

### Regressão completa, sem cache

O `pnpm dev` do usuário (:3000 e :4000) continuou rodando, e não apaguei o `.next`. Usei as portas 3901/4901, 3911/4911 e 3921/4921, que ficaram livres no fim, e removi a worktree do `8bc04d21`. Os logs estão em `/tmp/claude-1000/s/995038686042/scratchpad/r05/`.

| Comando | Saída | Contagem |
|---|---|---|
| `pnpm exec turbo run lint --force` | 0 | 2 tasks, 0 cached |
| `pnpm lint` | 0 | 6 tasks, 6 cached; Prettier ok |
| `pnpm exec turbo run lint check-types lint:arch --force && pnpm exec prettier --check .` (o `pnpm lint` sem cache) | 0 | 6 tasks, 0 cached; Prettier ok |
| `pnpm lint:docs` | 0 | remark-validate-links sem aviso |
| `pnpm exec turbo run build --force` | 0 | 2 tasks, 0 cached |
| `pnpm exec turbo run test --force` | 0 | API 223 (21 arquivos); web 1210 (169 arquivos), 2 a mais que na rodada 04 (`button.spec.tsx`) |
| `pnpm test:int` | 0 | API 108 (9 arquivos), 0 cached |
| `pnpm test:e2e` | 0 | API 309 (12 arquivos); web 580, 3 a mais que na rodada 04 (o CA-23 dos formulários, os diálogos, a borda no tema claro); nenhum falho nem instável. O único cache é o `web:build`, do build `--force` logo antes |

## Achados

1. **O Reenviar do aviso "Confirme seu email", na aba Perfil, tem 28px no celular.** Este achado reprova o item 20.
   - Esperado: o item 20 de `final-fixes.md` pede para medir a 390 os controles de todos os formulários do shell, "abas da conta e da organização, diálogos, convites, primeiros passos", e corrigir o que ficar abaixo de 44px. A Q-028 registra que essa medição é extensão do orquestrador à decisão do usuário. O `spec.md` (Celular) diz que os botões das páginas do shell têm pelo menos 44px.
   - Observado: com uma conta de email não confirmado, `/account` a 390 mostra o aviso "Confirme seu email" com o botão **Reenviar** de 76×28. É o botão de envio do formulário do aviso. O `8bc04d21` tinha a mesma medida. A varredura do item não o pegou, provavelmente porque a conta dos testes tem o email confirmado e o aviso não aparece para ela.
     - A medida está na execução 7 do CA-23, chave `390-light auth after-sign-up`.
     - A captura é `/tmp/claude-1000/s/995038686042/scratchpad/r05/adhoc/out/head/shots/390-light-auth-after-sign-up.png`.
   - Onde: `apps/web/src/features/auth/email-verification/resend-email-verification.tsx:17`. O `placement` `in-alert` usa `size: 'sm'` (h-7), sem altura própria no celular, e esse `form` não tem `Field` nem `FormActions`.
     - O `placement` `below-alert`, de `/verify-email`, já tem 44px pelo `AUTH_ACTION_CLASS`.
     - O componente só aparece em `/account` (`app/(app)/account/page.tsx:24`).
   - Para corrigir: o mesmo `max-md:h-11` do resto, no botão do `in-alert`, com o caso no e2e de alvos do celular. O e2e precisa de uma conta de email não confirmado (`unverifyEmail` em `test/e2e/support.ts`).

### Diferenças de antes desta rodada, fora dos formulários

Estas não reprovam: estão fora do item 20, que fala dos formulários, e fora dos cenários. Apareceram na varredura, todas iguais no `8bc04d21`, e o usuário decide se valem uma correção.

2. **A lista de organizações no celular**: `/organizations` a 390.
   - O botão **Criar organização** tem 163×36 (`apps/web/src/features/organizations/list/organization-list-view.tsx:19`, `size: 'lg'`). Ele fica ao lado do título, e não na linha de ações do `PageBar`, que daria os 44px.
   - O item da lista não é um link inteiro: só o nome é link, com 36×20 (`organization-name.tsx:22`).
   - O `spec.md` (Celular) pede 44px para os botões e para os links das listas. O CA-23 só cobre a lista de tarefas e a aba Membros.
   - A captura é `/tmp/claude-1000/s/995038686042/scratchpad/r05/adhoc/out/head/shots/390-light-page-organizations.png`.
3. **"Ver suas organizações"**, na página de organização não encontrada, tem 177×32 a 390 (`apps/web/src/app/(app)/organizations/not-found.tsx:37`). A borda foi corrigida, a altura não.

## Observações de convenção

1. **Cada mudança à mão em `src/components/ui/` tem comentário e linha em "O que o template mudou".**
   - O comentário está em `field.tsx:54`, `dialog.tsx:72` e `:110`, `alert-dialog.tsx:91` e `button.tsx:49`.
   - As linhas estão em `docs/web/reference/componentes.md`: a do `button.tsx` (`cn()` no `buttonVariants`), a do `field.tsx`, a de `dialog.tsx`/`alert-dialog.tsx` (rodapés) e a do X do `dialog.tsx`.
   - O `FormActions` é de `src/components/form/` e está na tabela dos componentes de formulário.
2. **O e2e do CA-23 confere o computador por um controle só.** O passo "no computador ficam como estão" é afirmado pelo Título com 32px. A conferência à parte cobriu o resto: nenhuma altura mudou a 1440. Não reprova.
3. **O `FormActions` dá 44px a cada filho direto** (`max-md:*:h-11`), como o `PageBar` faz com as ações, e o rodapé dos diálogos dá a cada `a` e `button` dentro dele.
   - Um filho que seja um invólucro recebe a altura no invólucro.
   - Hoje os três formulários e os diálogos só têm botões e links diretos, e a medida confirma 44px em todos.
4. **A regra do `Field` alcança todo `[data-slot=popover-trigger]` dentro de um campo.** Hoje o único é o botão de data do Prazo. Um campo futuro com outro gatilho de popover, como um botão de ajuda, também ganharia 44px de altura no celular. A linha de `componentes.md` diz "o de uma data".
5. **Item 21: as três telas foram corrigidas pelo `cn()` dentro do `buttonVariants`, sem mexer nelas.** `edit-task-link.tsx`, `edit-task-form.tsx:145` e `organizations/not-found.tsx:37` não mudaram. Os três `cn(buttonVariants(...))` que existiam ficaram sem o `cn()` de fora, e os que fazem `cn(buttonVariants(...), CLASSE)` continuam iguais.
6. **Documentação coerente com o código**, com um ponto cosmético.
   - `tarefas.md` diz 44px no celular e 32/36px no computador, `organizacoes.md` diz 44px e 32px, e `shell.md` cita o `Field`, o `dialog.tsx` e o `FormActions`. A medida confirma os números.
   - O `CHANGELOG.md` tem a entrada da terceira rodada.
   - O ponto cosmético: as tabelas de testes de `tarefas.md:475` e `organizacoes.md:615` ainda descrevem o `mobile-targets.e2e-spec.ts` só pelas listas e abas. Elas não citam os formulários e os diálogos, nem o teste da borda em `task-detail-layout.e2e-spec.ts`.
7. **Limites.**
   - Nenhum teste removido ou enfraquecido. O `mobile-targets` passou de 4 para 6 testes, e o `task-detail-layout` ganhou o da borda.
   - O unitário do `TaskHeader` só trocou o nome (sem o CA-03), e a afirmação continua a mesma.
   - Sem dependência nova e sem mudança na API.
8. **Textos visíveis**: nenhum texto novo nesta rodada.
9. **Nada ficou no repositório além de `evidence/`, `reviews/` e `report.md`.**
   - A conferência à parte, os builds e os logs ficam no scratchpad da sessão (`/tmp/claude-1000/s/995038686042/scratchpad/r05/`), e a worktree do `8bc04d21` foi removida.
   - Não rodei comando do CLI que mude estado. O `evidence` só acrescenta ao `evidence/CA-NN.md` e ao `log.jsonl`, que não commito.
