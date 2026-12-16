# Rodada 01 de 08-web-zona-de-perigo

## Veredito

- CA-25: não atendido
- CA-26: atendido
- CA-27: parcial
- CA-28: atendido
- CA-29: atendido

## Achados

### 1. Arquivo da `07-web-membros` mudado sem estar nas Ações ⚠️ previstas (item 5, Limites): afeta CA-25

- **Esperado:** o `breakdown.md`, Pontos de conflito, `apps/web/test/e2e/`, dá à `08` só o `organization-leave` (e, no passo 7 do plano, o `active-organization-changes`); o `organization-roles` é da `07`. O plano, em **Ações ⚠️ previstas**, trata "Arquivos fora da área da task no `breakdown.md`" como ação ⚠️ e lista só o `field-select.tsx`, os dois imports de `features/tasks/form/` e o `active-organization-changes`. As **Decisões e respostas** do briefing não falam desse arquivo.
- **Observado:** o commit `876c3e5` muda `apps/web/test/e2e/organization-roles.e2e-spec.ts`, linha 128, no teste "CA-11: a member only sees and leaves": `getByRole('link', { name: 'Sair da organização' })` vira `getByRole('button', …)`. A mudança é a consequência certa do CA-25 (o link de `?leave=1` virou o botão do diálogo) e não enfraquece o teste: ele continua afirmando que o controle está visível. Mas é uma ação ⚠️ fora do previsto, num arquivo que a `07` muda em paralelo (o passo 4 do plano dela acrescenta o CA-18 nesse mesmo arquivo). O implementador a declarou como desvio no `last_return` do `state.json`.
- **Evidência:** `git diff 0309104 876c3e5 -- apps/web/test/e2e/organization-roles.e2e-spec.ts` (uma linha).
- **Para corrigir:** sem mudança de código. Reverter a linha quebraria o e2e. O orquestrador registra a decisão (aprovar a linha, ou passá-la à `07`) em **Decisões e respostas** ou nas Ações ⚠️ do plano, e avisa o merge da `07`. Depois disso, o CA-25 só precisa ser verificado de novo. O comportamento dele está certo: o e2e e a execução por fora passam (`evidence/CA-25.md`, execuções 1 a 3).

### 2. A lista do campo **Novo proprietário** abre longe do campo, fora do diálogo: afeta CA-27

- **Esperado:** no CA-27, Ana "escolhe caio@example.com" no Select do diálogo. O plano (Desenho, Os diálogos) diz que "a lista do `Select` abre dentro do próprio campo, que fica dentro do diálogo", e o frame `386:10154` põe o campo no diálogo. A lista tem de aparecer junto do campo.
- **Observado:** por fora do teste, no build standalone contra a API falsa (portas 3918/4918), a lista abre deslocada exatamente pela posição do diálogo:
  - a 1440px: diálogo em (528,324), campo em (544,447), lista em (1077,773). A lista fica 533 px à direita e 326 px abaixo do campo, fora do diálogo, no canto inferior direito da tela;
  - a 390px: diálogo em (16,304), campo em (32,427), lista em (53,733). A lista fica 306 px abaixo do campo, fora do diálogo, sobre o cartão "Excluir a organização".

  Ainda dá para escolher, e por isso o e2e passa. Mas quem usa vê a lista solta na tela, longe do campo. Causa provável: o `DialogContent` centraliza com `-translate-x-1/2 -translate-y-1/2`. Um `transform` cria o bloco de contenção dos descendentes posicionados, e o `FieldSelect` põe a lista num `container` dentro do diálogo (`src/components/form/field-select.tsx`, `<SelectContent container={container}>`). Por isso as coordenadas da lista, calculadas em relação à janela, são aplicadas em relação ao diálogo.
- **Evidência:** `evidence/CA-27.md`: a execução de `select-position.mjs` (saída 1, com as medidas acima) e as capturas `select-1440.png` e `select-390.png`.
- **Para corrigir:** fazer a lista abrir junto do campo dentro do `Dialog`, sem tirá-la de dentro do diálogo nem de um landmark (Convenções do plano; `docs/web/reference/componentes.md`, Acessibilidade). Antes de escolher o caminho, consulte o Context7 do Base UI (`/websites/base-ui_react`), por exemplo sobre o `Select.Positioner` dentro de um popup com `transform`, ou sobre centralizar o diálogo sem `transform`. A `07` põe um `FieldSelect` num diálogo e deve ter o mesmo problema. Acrescente ao e2e uma afirmação de que a lista abre junto do campo (por exemplo, comparando o `boundingBox` da `listbox` com o do campo e o do diálogo), a 1440px e a 390px.

## Observações de convenção

- O email do aviso vem de um campo escondido por candidato (`email:<userId>`, em `transfer/transfer-form.ts`), e a ação lê o do `userId` escolhido. O plano previa "um campo escondido que acompanha a escolha". O resultado é o mesmo e o implementador declarou o desvio, que nasce da falta do `onValueChange` (é da `07`). Não reprova.
- O e2e do CA-27 confere o papel com `visibleText(page, 'Administrador')`, na página inteira, e não no cabeçalho. Basta hoje, porque os cartões que diriam "administrador" somem; a captura `CA-27-after.png` mostra o badge no cabeçalho.
- O axe com a lista do `Select` aberta só roda a 1440px (no teste do CA-27). Os testes de acessibilidade a 390px abrem os diálogos, mas não a lista, e não teriam visto o achado 2.
- As execuções 2 das evidências (Vitest) rodaram de `apps/web/`, e não da raiz da worktree: os caminhos `src/…` do comando são relativos a `apps/web/`.
- Checks rodados por mim no `HEAD` `876c3e5`, com `E2E_WEB_PORT=3918 E2E_FAKE_API_PORT=4918`, todos com saída 0:
  - `pnpm lint`;
  - `pnpm build`;
  - `pnpm test`: web 751 testes, API 135;
  - `pnpm test:int`: 88;
  - `pnpm test:e2e`: API 222, web 337, sem nenhum pulado.
- Contrato (item 4):
  - `/organizations/<id>/danger?notice=ownership-transferred&email=caio@example.com` mostra "A propriedade foi transferida para caio@example.com" (`evidence/CA-27.md`, execução `notice`);
  - `ownershipTransferredPath` e `OWNERSHIP_TRANSFERRED_NOTICE` ficam no grupo da área em `src/lib/navigation.ts`;
  - os botões "Transferir a propriedade" e "Excluir a organização" abrem os diálogos pelo nome;
  - as rotas consumidas (`POST /organizations/{id}/transfer` com `{ userId }`, e `DELETE /organizations/{id}`) e os códigos tratados (`forbidden`, `member_not_found`, `already_owner`, `organization_not_found`, `email_unverified`) batem com o contrato da `03-api-propriedade`.
- Os textos dos cartões e dos diálogos batem com as capturas dos frames `385:8595`, `386:7515`, `386:10116`, `386:10154` e `386:10230` (pasta `evidence/` da `01-design`).
