# Verificação 2 da correção do gate (passo 12 de `plan.md`)

## Veredito

**Aceito.** Os dois achados de `reviews/gate-fix.md` estão corrigidos no componente e no quadro, e nada do que o passo 12 e o passo 11 conferiam quebrou:

- Os campos dos quadros com `AuthSplit` têm 44px e texto de 16px.
- Os controles dos quadros 390 com sessão têm pelo menos 44px. O único abaixo é o `Slider`, que já era Observação.
- Os quatro diálogos do celular deixam a página aparecer.
- Os ids e os nomes dos 219 quadros são os da rodada 02.

Conferi tudo eu mesmo, lendo o arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`) pelo MCP do Figma, só leitura, nas páginas "Telas no computador" (`22:5`) e "Telas no celular" (`22:6`). Não mudei nada no arquivo. Os scripts, a saída e as capturas estão em `evidence/figma/gate-fix-2-review/` (`output.md` traz os números). Não usei a saída do implementador (`evidence/figma/gate-fix/` e `gate-fix-2/`).

## Achados

Nenhum.

## O que passou

- **Achado 1 de `gate-fix.md`, corrigido: "Mostrar senha" de 32px no celular com sessão.**
  - No `PasswordInput` (`442:1534`), as variantes `state=hidden, size=lg` (`442:1523`) e `state=shown, size=lg` (`442:1530`) têm o botão "Mostrar senha" (`442:1519`) e o "Esconder senha" (`442:1526`) como instância de `Button variant=ghost, size=icon-touch` (`500:31181`), com 44×44. O botão fica no fim do campo de 380×44 (x 335, y 0).
  - As variantes `size=default` continuam com 360×36 e botão de 28×28 (`icon-xs`). Os 24 `PasswordInput` das páginas do shell no computador continuam com 36px.
  - Em `account-security / default / 390` (`465:2674`), os três "Mostrar senha" têm 44×44.
  - Nos 67 `PasswordInput` visíveis das duas páginas, o botão fica dentro do campo e não cobre o texto do valor. A única exceção são os 3 de `account-security / no-javascript / 1440` (`480:49487`), sem botão, como pede o CA-35.
  - Capturas: `finding1-account-security-default-390-465-2674.png` e `component-PasswordInput-442-1534.png`.
- **Achado 2 de `gate-fix.md`, corrigido: link da lista de organizações com 24px.**
  - Em `organizations-list / default / 390` (`480:70666`), os 20 filhos da `OrganizationList` são o `OrganizationLink`, o item inteiro, de 342×73 com altura mínima de 44px (`480:70676` a `480:70848`).
  - Nenhum frame ou grupo chamado link, botão, item, chip ou fechar tem menos de 44px nos 28 quadros 390 com sessão.
  - Captura: `finding2-organizations-list-default-390-480-70666.png`.
- **Campos de 44px nas páginas de conta** (`check_step12.js`):
  - No computador, os 37 quadros com `AuthSplit` têm 53 campos: `Input`, `PasswordInput`, `SelectTrigger` "Papel" e `Textarea`. Todos vêm de variantes `size=lg`, com 44px (o `Textarea`, 64px) e texto de 16px.
  - No celular, os 32 quadros com `AuthSplit` têm 45 campos, do mesmo jeito.
  - O campo de 36px continua no shell do computador: 58 `Input` e 24 `PasswordInput`.
- **Controles de 44px no celular com sessão** (`check_step12.js`, `check_extra.js`):
  - Nos 28 quadros 390 com sessão, conferi 291 controles: botões, itens do menu, campos, chips, itens da lista, abas, dias do calendário, seletor de organização e menu da conta. Só o `Slider` fica abaixo de 44px (Observação 3).
  - As instâncias abaixo de 44px fora dos controles são `Badge`, `Avatar`, `Person`, `Label`, `Skeleton` e `EmptyMedia`. Nenhuma é link nem botão.
  - Nenhum texto tem hyperlink ou sublinhado.
- **Diálogos sobre a página:**
  - A camada de fundo pinta `VariableID:24:3` com opacidade 0,8 nos quatro quadros:
    - `480:71479` (camada `480:71532`);
    - `480:70992` (`480:71063`);
    - `480:71097` (`480:71168`);
    - `480:68683` (`480:68706`).
- **O que o passo 11 conferia:**
  - Nenhum nome se repete: 157 quadros no computador e 62 no celular.
  - Nenhum nó tem `detachedInfo`.
  - O único texto fora do quadro está nos dois chips de `464:2077`, escondidos de propósito sob a borda esmaecida (CA-26).
  - A lista ordenada "id e nome" dos quadros de cada página tem o mesmo checksum da rodada 02 (`checksum.js`, `compare.py`). Logo, nenhum quadro foi criado, removido ou renomeado.
  - Os 46 node ids da tabela de frames do `report.md` continuam com o mesmo nome.
- **Capturas do campo de senha grande** (`pw-*.png`):
  - `login / default / 1440` (`461:20447`), `login / password-shown / 1440` (`461:20712`) e `register / default / 1440` (`461:20837`);
  - `login / default / 390` (`464:2709`), `reset-password / default / 390` (`480:61784`) e `register-invitation / default / 390` (`480:62165`).
  - Em todas, o ícone fica dentro do campo, no fim dele, e nada está cortado, sobreposto ou fora do quadro.

## Observações (não reprovam)

1. **Continuam de `gate-fix.md`**, como ele as listou. Só o `Slider` eu medi de novo; as outras não reconferi uma a uma:
   - o `AuthLink` (32px) e o `ForgotPasswordLink` "Esqueci a senha" (28px) das páginas de conta: a altura desses links é decisão do gate (Observação 1 de lá);
   - campos do celular com sessão que vêm de variantes de 36px esticadas na instância (Observação 2);
   - o `Slider` de 16px nos recortes `480:62766` e `480:68190` (Observação 3);
   - o 404 e o erro do celular com botão de 36px (Observação 4);
   - a aba "Zona de perigo" cortada sem esmaecer nos 8 quadros 390 da organização (Observação 5);
   - "Nova tarefa" sobre o último item em `464:2077` e "AL" no `OrganizationSwitcher` (Observação 6).
2. **Padding direito 0 sem variável.** Nas variantes `size=lg` do `PasswordInput`, o padding direito passou de 4 (`spacing/1`) para 0 sem variável, para o botão encostar no fim do campo. Zero não é espaço solto, mas fica registrado.
3. **Versões nomeadas.** As ferramentas do MCP que tenho não leem o histórico de versões. Não consegui conferir "layout moderno — antes da correção do gate" nem "layout moderno — correção do gate".
