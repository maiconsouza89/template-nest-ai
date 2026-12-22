# Segunda verificação do passo 14: a correção do "Sem nome" do cabeçalho da conta

## Veredito

**Aceito.** O achado 1 de `reviews/avatar-button.md` está corrigido. Em `account-profile / no-name / 1440` (`480:36618`), o cabeçalho usa a variante nova `name=empty` do `AccountHeader`, com "Sem nome" em `muted-foreground`. O "Sem nome" do menu lateral do mesmo quadro também passou para `muted-foreground`, como em `home / no-name` e `home / account-menu-no-name`.

A correção não quebrou o passo 14: todo check do "Ao fim" dele passa de novo. A tabela de cenários do `report.md` liga o CA-19, o CA-73 e o CA-74 aos quadros certos.

Conferi tudo eu mesmo, só lendo o arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`) pelo MCP do Figma, nas páginas Componentes (`22:4`), "Telas no computador" (`22:5`) e "Telas no celular" (`22:6`). Não mudei nada no arquivo. Não usei nada de `evidence/figma/avatar-button/` nem de `evidence/figma/avatar-button-fix/`. Do `report.md`, li só a tabela de quadros, para o item 4.

Os scripts, a saída e as capturas estão em `evidence/figma/avatar-button-2-review/`:

- **`areas.js`:** confere cada quadro das duas áreas nas duas páginas:
  - o cabeçalho, a variante, o nome e a variável da cor dele;
  - o avatar: tamanho, imagem (`imageHash`) ou iniciais;
  - o botão: posição, área de toque e nome;
  - a linha abaixo do nome e os textos cortados;
  - o avatar e o rótulo do `UserMenu` do menu lateral;
  - os cards e botões antigos, os menus, os textos fora do quadro, as cores soltas e as instâncias sem componente principal.

  Também lista todo "Sem nome" da página, com o dono e a variável.
- **`components.js`:** confere as 28 variantes de `AccountHeader` e as 14 de `OrganizationHeader`.
- **`structure.js`:** confere o que os passos 11 a 13 conferiam: seções, sobreposições, nomes repetidos, textos fora do quadro, controles de 44px e os diálogos das áreas.
- **`diff_frames_22-5.js` e `diff_frames_22-6.js`:** gerados de `evidence/figma/flows/frames.tsv`. Comparam cada linha "id, nome, funcionalidade, fluxo" com o arquivo como ele está hoje.
- **`adhoc.js`:** as leituras pontuais.
- **`output.md`:** a saída.
- **`*.png`:** as capturas, com o quadro e o node id no nome do arquivo. `zoom-*` são recortes ampliados das capturas.

## Achados

Nenhum.

## O que passou

### 1. O achado 1 está corrigido

- **O cabeçalho de `480:36618`:**
  - Usa `AccountHeader [image=false, button=sm, state=default, line=none, name=empty]`.
  - O texto `name` é "Sem nome", com 24px, SemiBold e cor ligada a `muted-foreground`.
  - O email também está em `muted-foreground`.
  - O avatar mostra "AN", e o botão é "Enviar foto".
  - Ver `output.md`, "Leituras pontuais", e as capturas `account-profile-no-name-1440-480-36618.png` e `zoom-header-480-36618.png`. Na captura, "Sem nome" sai em cinza: o pixel do traço é (149,147,143).
- **Não há outro "Sem nome" de cabeçalho.**
  - Nas duas páginas, o único cabeçalho de área com "Sem nome" é o de `480:36618`.
  - Todo outro "Sem nome" visível está em `muted-foreground`: o do menu lateral de `home / no-name` e de `home / account-menu-no-name`, e os do `Person` em Membros, Convites e diálogos, no computador e no celular (`output.md`, lista "Sem nome").
- **O menu lateral de `480:36618`:**
  - O `UserMenu` › `label` "Sem nome" agora está em `muted-foreground`, 14px.
  - É a mesma variável e o mesmo tamanho do `label` de `home / no-name` (`480:29742`).
  - Os recortes `zoom-sidebar-480-36618.png` e `zoom-sidebar-home-no-name-480-29742.png` saem iguais.
- **O componente tem o estado.**
  - O `AccountHeader` ganhou o eixo `name` (`set` | `empty`), e as 14 variantes `name=empty` mostram "Sem nome" em `muted-foreground`.
  - A descrição do conjunto registra o estado, como o `Person` do web.
  - Assim, a task 07 tem o estado no componente.

### 2. As imagens do avatar são coerentes na área da conta

- **No computador**, a imagem do cabeçalho e a do `UserMenu` do menu lateral são a mesma (`55bfecdb5f`) em todos os quadros com foto:
  - `account-profile` default, saved, invalid, submitting, system-admin, with-photo e photo-menu;
  - as oito `account-security`;
  - as seis `account-danger`.
- **Sem imagem, nos dois lugares, com as iniciais**, nos estados:
  - `no-name`, com "AN";
  - `unverified`, `no-photo`, `crop-photo`, `saving`, `dialog-error`, `file-refused`, `removed` e `no-javascript`, com "AS".
- **No celular**, o cabeçalho tem a mesma foto `55bfecdb5f` em:
  - `account-profile / default`, `with-photo` e `photo-menu`;
  - `account-security / default`;
  - `account-danger / default` e `confirm-orgs`.

  `crop-photo / 390` não tem imagem. Os quadros de conta do celular não têm outro avatar: a barra do topo não tem o menu da conta.
- **As capturas confirmam:** `account-profile-default-1440-459-18437.png`, `account-security-default-1440-459-18788.png`, `account-danger-default-1440-459-19097.png` e `account-profile-photo-menu-1440-551-32820.png` mostram a mesma ilustração da Ana no cabeçalho e no rodapé do menu lateral. `account-profile-with-photo-390-480-62548.png` mostra a foto com o botão de câmera de 32px.

### 3. O passo 14 continua valendo

**Componentes (`22:4`).** O `components.js` deu `issues: []` nas 42 variantes:

- **O avatar:** o `Avatar` `size=xl` de 64×64, com a imagem da variante, `circle` na conta e `square` na organização.
- **O botão:**
  - `button=none` não tem botão;
  - `sm` é o `Button` `outline` `icon-xs` de 28px;
  - `touch` é o `icon-sm` de 32px num `touch-target` de 44×44;
  - o botão fica rente ao canto inferior direito do avatar, com o `Icon/camera`;
  - em `removing`, ele usa o `Icon/loader-circle` com o `Button` em `state=loading`;
  - o nome é "Enviar" ou "Alterar", conforme a imagem.
- **A linha:** `notice` em `muted-foreground` e `error` em `destructive`.
- **O nome:** `name=set` em `foreground` e `name=empty` em `muted-foreground`.
- **Valores soltos:** nenhum padding, gap, raio ou cor solta nos nós próprios, e todo texto tem estilo.
- **Textos:** nenhum truncamento e nenhum texto desenhado fora da variante.
- **Instâncias:** nenhuma sem componente principal.
- **A montagem dos conjuntos:** nenhuma variante sobrepõe outra ou sai do conjunto. O raio do botão é ligado a `radius-4xl`.
- **Captura:** `component-AccountHeader-557-2725.png`.

**Quadros das duas áreas.** O `areas.js` deu `withIssues: []` nos 54 quadros do computador e nos 13 do celular:

- Em nenhum há texto "Foto" ou "Logo", texto de botão de imagem ou "Remover" fora de um menu, nem `Icon/upload` ou `Icon/trash-2` fora de um menu.
- O avatar do cabeçalho tem 64px em todos.
- **O botão** está só nas abas Perfil e Geral:
  - fica rente ao canto inferior direito do avatar, a 0,0 do canto, dentro do avatar ampliado em 8px;
  - tem 28px no computador e 32px num toque de 44×44 no celular;
  - se chama "Enviar" sem imagem e "Alterar" com imagem.
- **Sem o botão:** `organization-general / member`, `unverified` e `no-javascript`, todas as outras abas e os 13 `dialog-*`.
- **As linhas abaixo do nome:**
  - `unverified`: "Verifique o seu email para enviar uma foto", em `muted-foreground`;
  - `no-javascript`: "Para enviar uma imagem, ligue o JavaScript do navegador.", em `muted-foreground`;
  - `file-refused`: "Use uma imagem JPEG, PNG ou WebP de até 10 MB.", em `destructive`.
- **Os menus:**
  - `551:32976` em `551:32820`, com "Trocar foto" e "Remover";
  - `551:33142` em `551:33000`, com "Trocar logo" e "Remover";
  - `553:2940` em `553:2855`.

  Os três são `DropdownMenuContent`, dentro do quadro, sob o botão.
- **O resto:** nenhum texto do cabeçalho fica fora do quadro, cortado ou desenhado fora do cabeçalho. Não há cor sólida solta fora de instâncias nem instância sem componente principal.

**Os passos 11 a 13.** O `structure.js` confere as seções, os nomes e os controles:

- **Seções:**
  - O computador tem o "Conventions" e as oito funcionalidades no primeiro nível, com 159 quadros.
  - O celular tem as sete funcionalidades, com 63 quadros.
  - `problems: []`: nenhum quadro fora de uma seção de fluxo, nenhum fluxo vazio e nenhuma sobreposição de quadros, fluxos ou funcionalidades.
- **Nomes e instâncias:** nenhum nome repetido e nenhuma instância sem componente principal.
- **Textos fora do quadro:** só os dois chips de `464:2077`, sob a borda esmaecida, de propósito (CA-26).
- **Controles menores que 44px no celular:**
  - os `AuthLink` e `ForgotPasswordLink` das telas de autenticação, sem sessão;
  - `172:300` e `343:1520`, fora do shell, já registrados em `reviews/gate-fix.md`.

  Nenhum está num quadro com sessão.

**Nomes e node ids.** Os diffs contra `flows/frames.tsv` deram `missingOrChanged: []` nas duas páginas:

- as 157 linhas do computador e as 62 do celular continuam com o mesmo id, nome, funcionalidade e fluxo;
- os únicos quadros a mais são os três de menu:
  - `551:32820`, `account-profile / photo-menu / 1440`, em Conta › Perfil e foto;
  - `551:33000`, `organization-general / logo-menu / 1440`, em Organizações › Geral e logo;
  - `553:2855`, `account-profile / photo-menu / 390`, em Conta › Perfil e foto.

### 4. Cenários do `report.md`

A tabela "Frames do contrato" liga o CA-19 a `480:46932`, o CA-73 a `480:33479` e o CA-74 a `551:32820`. Os quadros mostram o que os cenários dizem:

- **CA-19:** `organization-general / no-logo / 1440` (`480:46932`, `organization-general-no-logo-1440-480-46932.png`) mostra:
  - a Acme Ltda, com o selo "Proprietário" e sem logo (as iniciais "AC");
  - o botão "Enviar logo" sobre o canto do avatar;
  - o card "Nome", com "Salvar" no rodapé;
  - nenhum card "Logo".
- **CA-73:** `account-profile / no-photo / 1440` (`480:33479`, `account-profile-no-photo-1440-480-33479.png`) mostra a conta sem foto ("AS"), o botão "Enviar foto" sobre o canto e nenhum card "Foto". Os cards são Nome e Email.
- **CA-74:**
  - `account-profile / photo-menu / 1440` (`551:32820`, `account-profile-photo-menu-1440-551-32820.png`) mostra a conta com foto e o botão "Alterar foto", com o menu aberto sob ele: "Trocar foto" e "Remover", este em vermelho.
  - O "escolher Remover" está em `account-profile / removed / 1440` (`480:34621`, `account-profile-removed-1440-480-34621.png`): sem foto, nem no cabeçalho nem no menu lateral, com o botão de volta a "Enviar foto" e o toast "Foto removida".

As linhas de `contract.md` que a primeira verificação apontou (observação 6) agora descrevem a tela nova:

- `organization-general / owner / 1440`: "card Nome, 'Alterar logo' no avatar do cabeçalho";
- `account-profile / default / 1440`: "cards Nome e Email".

## Observações (não reprovam)

1. **Aspas como entidades na descrição do `AccountHeader`.**
   - A descrição do conjunto `557:2725` traz `&amp;quot;Enviar foto&amp;quot;` e os outros nomes entre aspas, com o escape dobrado. O trecho novo, do `name=empty`, traz `&quot;Sem nome&quot;`.
   - A descrição do `OrganizationHeader` traz só `&quot;`, sem o escape dobrado.
   - Não há aspa literal em nenhuma das duas.
   - Pela API não dá para saber se o Figma mostra as entidades ao pé da letra no painel. Mas o escape dobrado só aparece no conjunto que a correção reescreveu. Vale regravar a descrição com aspas simples ou sem aspas (`output.md`, "Leituras pontuais").
2. **O "Conventions" não cita `name=empty`.** O item "Cabeçalho das áreas" (`560:26695`) não fala do estado sem nome. O estado está na descrição do componente, então a task 07 o encontra, mas o "Conventions" é a referência de montagem.
3. **A foto da Ana fora da área da conta**, fora do alcance desta correção.
   - Na área da organização, o menu lateral mostra "AS" sem foto em todos os quadros, menos em `organization-members / with-photos` (`480:49903`).
   - Nesse quadro, o menu lateral usa outra imagem (`41b35e1833`, um degradê), enquanto a linha da Ana na tabela, no mesmo quadro, usa a ilustração da área da conta (`55bfecdb5f`). Ver `organization-members-with-photos-1440-480-49903.png`.
   - `home / with-images` (`480:50859`) também usa `41b35e1833`.
   - Na área da conta tudo é coerente (item 2). A mistura está nos quadros do Shell e da organização.
4. **De antes, ainda valem:**
   - "AL" no `OrganizationSwitcher`, quando o web dá "AC" (visível em todas as capturas de 1440);
   - as observações 1 a 5 de `reviews/avatar-button.md`: o botão sobre a segunda inicial, a linha abaixo do email, o raio de 32px do Avatar xl sem variável, o `DropdownMenuContent` no lugar do `DropdownMenu` e a dica e o `removing` só no componente.
5. **Versões nomeadas não conferidas.** As ferramentas do MCP que usei não leem o histórico de versões.
6. **Capturas no tema escuro.** As capturas saem no modo Dark escolhido nas páginas, como nas rodadas anteriores.
