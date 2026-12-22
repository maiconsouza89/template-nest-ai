# Verificação do passo 14: a foto e o logo pelo botão do avatar do cabeçalho

## Veredito

**Reprovado**, por um achado só. No quadro `account-profile / no-name / 1440` (`480:36618`), o cabeçalho mostra "Sem nome" como um nome comum: na cor do texto e com o tamanho do nome. O web e o `spec.md` da 005 pedem "Sem nome" em cinza.

Fora isso, o passo 14 está feito como o plano pede, e todo check do "Ao fim" dele passa:

- Os cabeçalhos das duas áreas são instâncias de `AccountHeader` (`557:2725`) e `OrganizationHeader` (`557:2917`), com o avatar de 64px em todos os quadros das duas áreas.
- Os cards Foto e Logo saíram, e os botões **Enviar**, **Trocar** e **Remover** também.
- O botão de câmera fica rente ao canto inferior direito do avatar nas abas Perfil e Geral, para quem pode trocar a imagem. Nos quadros de 390, ele tem área de toque de 44px.
- A recusa, o aviso e o pedido de JavaScript ficam na linha abaixo do nome.
- Os três quadros de menu existem.
- Os nomes, os node ids e os fluxos de antes não mudaram.

Conferi tudo eu mesmo, só lendo o arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`) pelo MCP do Figma, nas páginas Componentes (`22:4`), "Telas no computador" (`22:5`) e "Telas no celular" (`22:6`). Não mudei nada no arquivo. Li o `report.md` (seção "Passo 14: botão do avatar") só depois de formar o veredito, e não usei nada de `evidence/figma/avatar-button/`.

Os scripts, a saída e as capturas estão em `evidence/figma/avatar-button-review/`:

- **`check_areas.js`:** roda uma vez por página, com `__PAGE__` trocado. Confere o cabeçalho, o botão, a linha, os cards, os textos de botão, os menus, os textos fora do quadro, as cores soltas e as instâncias sem componente principal em cada quadro das duas áreas.
- **`check_structure.js`:** confere o que os passos 11 a 13 conferiam: as seções, as sobreposições, os nomes repetidos, os textos fora do quadro e os controles de 44px no 390.
- **`hash_frames.js`, `diff_frames_mobile.js` e `baseline_hash.py`:** comparam a lista de quadros com `evidence/figma/flows/frames.tsv`.
- **`adhoc_reads.js`:** as leituras pontuais, dos componentes, do "Conventions", dos diálogos, de "Sem nome" e das iniciais.
- **`output.md`:** a saída.
- **`*.png`:** as capturas. Os nomes dos arquivos trazem o quadro e o node id.

## Achados

### 1. "Sem nome" do cabeçalho da conta na cor do nome, e não em cinza

- **Onde:** `account-profile / no-name / 1440` (`480:36618`), na instância de `AccountHeader` (variante `image=false, button=sm, state=default, line=none`), no texto `name`.
- **Esperado:**
  - O cabeçalho da área da conta é o `Person` do web (`apps/web/src/features/account/account-header.tsx`), que mostra "Sem nome" com `text-muted-foreground` (`apps/web/src/components/identity/person.tsx`, linha 54).
  - `docs/web/reference/componentes.md` diz: "Sem nome, 'Sem nome' em cinza no lugar dele"; a tabela diz que o `Person` é usado no cabeçalho da área da conta.
  - O `spec.md` da `005-conta-redesign` (linha 72) diz: "Sem nome, a linha do nome mostra 'Sem nome', em cinza".
  - No resto do arquivo é assim: todo outro "Sem nome" da página de computador está em `muted-foreground`, como em `home / no-name` e `home / account-menu-no-name` e nas linhas de membros e de convites.
- **O que há:** "Sem nome" em `foreground`, com 24px e o peso do nome. Lido o mesmo que "Ana Souza", ele parece o nome da conta.
- **Prova:** a captura `account-profile-no-name-1440-480-36618.png` e `output.md`, seção "Sem nome" na página de computador: `account-profile / no-name / 1440 | ShellFrame | foreground | 24`.
- **O que corrigir:** pintar "Sem nome" do cabeçalho com `muted-foreground`. Há dois caminhos:
  - uma opção no `AccountHeader` (por exemplo, um booleano ou uma variante `name=none`), para a task 07 ter o estado no componente;
  - um override de cor ligado à variável na instância de `480:36618`.
- **Origem:** não sei se o cabeçalho de antes do passo 14 já tinha "Sem nome" assim, porque não há captura dele nas evidências. Mas o passo 14 trocou esse cabeçalho pela instância nova, e a correção cabe nele.

## O que passou

### Componentes (`22:4`)

- **`AccountHeader` e `OrganizationHeader`:** 14 variantes cada, com os eixos que o passo pede.
  - `image`: false ou true.
  - `button`:
    - `none`;
    - `sm`, o `Button` outline `icon-xs` de 28px;
    - `touch`, o `Button` `icon-sm` de 32px num `touch-target` de 44×44.
  - `state`: `default` ou `removing`, com o `Button` em `loading` e o `Icon/loader-circle`.
  - `line`:
    - `none`;
    - `notice`, em `muted-foreground`;
    - `error`, em `destructive`.
- **O avatar:** o `Avatar size=xl` de 64×64, `circle` na conta e `square` na organização.
- **O botão:**
  - fica em (36,36) no `sm` e em (32,32) no `touch`, com o canto inferior direito rente ao do avatar;
  - usa o `Icon/camera` e o `Button` do arquivo, como instância;
  - o raio é o `radius-4xl`, ligado;
  - se chama "Enviar foto"/"Alterar foto" e "Enviar logo"/"Alterar logo".
- **A descrição dos dois conjuntos:** traz a nota "JPEG, PNG ou WebP, até 10 MB." como dica do botão, igual a `IMAGE_NOTE` em `apps/web/src/components/image-upload/image-file.ts`.
- **Valores soltos:** nenhum padding, gap, raio ou cor solta, e nenhum texto sem estilo ou variável, nos dois conjuntos (`output.md`, Componentes).
- **O bloco de envio antigo:** saiu. Não há conjunto `ImageUpload` em Componentes, nenhuma instância dele nas duas páginas de telas e nenhuma instância com componente principal removido.
- **Capturas:** `component-AccountHeader-557-2725.png` e `component-OrganizationHeader-557-2917.png`. Elas saem no modo Dark da página, por isso o nome em branco não aparece sobre o fundo transparente.

### Quadros das duas áreas

O `check_areas.js` deu `withIssues: []` nas duas páginas: 54 quadros no computador e 13 no celular. Os 13 `dialog-*` das áreas foram conferidos à parte.

- **Cards e botões antigos:**
  - Em nenhum quadro das duas áreas há texto "Foto" ou "Logo".
  - Também não há "Enviar foto", "Trocar foto", "Enviar logo", "Trocar logo", "Alterar foto" ou "Alterar logo" visível fora de um menu.
  - Nas abas Perfil e Geral, não há "Remover" nem `Icon/upload` ou `Icon/trash-2` fora de um menu.
- **O botão:**
  - Está nos 23 quadros do computador e nos 7 do celular em que a imagem pode ser trocada.
  - Fica rente ao canto inferior direito do avatar (distância 0,0), dentro do avatar ampliado em 8px.
  - Nos quadros de 390, fica num `touch-target` de 44×44.
- **Sem o botão:**
  - em `organization-general / member / 1440`, sem linha, como no web, que não dá aviso ao membro (`organization-logo.tsx`, `editable={canRename(...)}` sem `notice`);
  - em `account-profile / unverified / 1440`, com "Verifique o seu email para enviar uma foto";
  - em `account-profile / no-javascript / 1440`, com "Para enviar uma imagem, ligue o JavaScript do navegador.";
  - em todo quadro das outras abas, inclusive os `dialog-*`.
- **A recusa:** `account-profile / file-refused / 1440` tem o botão e "Use uma imagem JPEG, PNG ou WebP de até 10 MB." em `destructive`, igual a `IMAGE_REFUSED`.
- **Os textos:** todos são os de hoje do web ou os do `spec.md`.
- **O avatar:**
  - Tem 64px em todos os 80 cabeçalhos.
  - As iniciais são as do web: "AS" para Ana Souza, "AN" para a conta sem nome (as duas primeiras letras do email) e "AC" para Acme Ltda (`organizationInitials`).
  - A imagem aparece nos estados com foto ou logo.
- **O alinhamento:**
  - O cabeçalho fica alinhado com as abas: x 464 nas páginas de 760px, x 289 nas de 1110px e x 24 no 390.
  - As abas ficam 24px abaixo dele, em todos os quadros.
- **Sobreposições:** só os diálogos de recorte, de sessão e de exclusão cobrem o cabeçalho, de propósito.
- **Cores e instâncias:** nenhuma cor sólida solta fora de instâncias e nenhuma instância sem componente principal.

### Quadros novos

| Quadro | Node id | Onde | Menu |
|---|---|---|---|
| `account-profile / photo-menu / 1440` | `551:32820` | Telas no computador › Conta › Perfil e foto | `551:32976`, "Trocar foto" e "Remover", 4px abaixo do botão e alinhado à esquerda dele |
| `organization-general / logo-menu / 1440` | `551:33000` | Telas no computador › Organizações › Geral e logo | `551:33142`, "Trocar logo" e "Remover" |
| `account-profile / photo-menu / 390` | `553:2855` | Telas no celular › Conta › Perfil e foto | `553:2940`, os dois itens com 44px |

- Os menus são o `DropdownMenuContent` do arquivo, dentro do quadro.
- Os quadros estão nas seções de fluxo deles, sem sobrepor outro quadro.

### Cenários

- **CA-19:** `organization-general / no-logo / 1440` (`480:46932`) mostra o owner sem logo, o card Nome com o botão no rodapé, nenhum card Logo e o botão "Enviar logo" sobre o canto do avatar.
- **CA-73:** `account-profile / no-photo / 1440` (`480:33479`) mostra "Enviar foto" sobre o canto do avatar e nenhum card Foto.
- **CA-74:** `account-profile / photo-menu / 1440` (`551:32820`) mostra o menu com "Trocar foto" e "Remover". `account-profile / removed / 1440` (`480:34621`) mostra o botão de volta a "Enviar foto", sem foto, com o toast "Foto removida" (`account-notice.tsx`).

### O que os passos 11, 12 e 13 conferiam

- **Seções:**
  - O computador tem o "Conventions" e as oito funcionalidades no primeiro nível, com 159 quadros.
  - O celular tem as sete funcionalidades, com 63 quadros.
  - Todo quadro está numa seção de fluxo dentro da funcionalidade dele.
  - Nenhum fluxo está vazio, nenhum quadro se sobrepõe a outro do fluxo e nenhuma funcionalidade se sobrepõe a outra (`problems: []`).
- **Nomes e ids:**
  - Nenhum nome se repete (`dupNames: []`).
  - Os 219 quadros de `flows/frames.tsv` continuam com o mesmo id, nome, funcionalidade e fluxo.
  - O hash das linhas é igual: `98e679a8` no computador e `f1a42138` no celular. O diff do celular deu `missingOrChanged: []`.
  - Os únicos quadros a mais são os três novos.
- **Instâncias:** nenhuma instância sem componente principal nas duas páginas.
- **Textos e controles:**
  - Nenhum texto fora do quadro, salvo os dois chips de `464:2077`, sob a borda esmaecida de propósito (CA-26).
  - Nenhum controle com menos de 44px num quadro 390 com sessão. Os botões de 36px de `172:300` e `343:1520` ficam fora do shell e já estavam registrados em `reviews/gate-fix.md`.
- **Fora do alcance do passo 14:** os campos do Auth Split e as camadas dos diálogos do celular (passo 12) e a trilha dos primeiros passos (passo 13). Os quadros deles não estão nas áreas que o passo 14 mudou, e a lista e os ids deles não mudaram.

### "Conventions" (`154:7`)

O item "Cabeçalho das áreas" descreve a montagem nova:

- os dois componentes, com o Avatar xl;
- o botão `sm` e o `touch`;
- a linha abaixo do nome;
- `button=none` nas outras abas, no member e sem JavaScript;
- os quadros de menu.

## Observações (não reprovam)

1. **O botão cobre um pouco a segunda inicial.**
   - No avatar sem imagem, o desenho do "C" de "AC" e do "S" de "AS" entra uns 8px na horizontal e 3px na vertical sob o botão de 28px. As letras continuam legíveis (`zoom-header-organization-general-no-logo-480-46932.png` e `zoom-header-account-profile-file-refused-480-34453.png`).
   - É o desenho do padrão das redes sociais, mas a task 07 pode querer o mesmo resultado.
2. **A linha abaixo do nome, na conta, fica abaixo do email.** É um desvio declarado no `report.md`. O `spec.md` diz "na linha abaixo do nome", e o email já é a linha logo abaixo. Na captura, a leitura é a esperada, e o bloco de 68px passa 2px acima e abaixo do cabeçalho de 64px sem cortar nada.
3. **O raio de 32px do Avatar xl redondo fica sem variável.** É um desvio declarado e anotado no "Conventions".
4. **O menu é o `DropdownMenuContent`, e não a instância do `DropdownMenu` (`128:843`).** O plano diz "um DropdownMenu do arquivo". O `DropdownMenuContent` é a peça que os outros quadros de menu do arquivo usam, e o "Remover" usa a variante `destructive`. Nem o `spec.md` nem o web dão a cor de "Remover" no menu: hoje ele é um botão `ghost`.
5. **Nenhum quadro mostra a dica (tooltip) do botão nem o estado `removing`.** Eles estão só no componente: a dica na descrição e o `removing` como variante. O passo não pede um quadro para eles.
6. **A tabela de cenários do `report.md`** é do orquestrador; não é defeito do Figma.
   - Ela liga o CA-19 a `organization-general / owner / 1440` (`457:17761`), que agora mostra a organização com logo e "Alterar logo". O CA-19 é "sem logo" com "Enviar logo", que é o quadro `organization-general / no-logo / 1440` (`480:46932`).
   - O CA-73 e o CA-74 não têm linha na tabela.
   - No `contract.md`, as linhas de `organization-general / owner / 1440` ("cards Logo e Nome") e `account-profile / default / 1440` ("cards Foto, Nome e Email") ainda descrevem os cards que saíram.
7. **Dados de exemplo da conta.**
   - `account-profile / default` mostra Ana com foto. `account-security / *`, `account-danger / *` e o menu da conta no menu lateral mostram "AS" sem foto.
   - Na aba Membros, a linha da Ana tem foto.
   - Em `account-profile / no-name / 1440`, o "Sem nome" do menu da conta no menu lateral está em `sidebar-foreground`, e não em `muted-foreground` como em `home / no-name`. Pode ser de antes do passo 14, que não mexeu no menu lateral, mas vale corrigir junto com o achado 1.
   - Também de antes, já registrados: "AL" no `OrganizationSwitcher`, quando o web dá "AC"; as abas do celular com "Zona de perigo" cortado à direita, que já estava assim em `gate-fix-review/controls44-organization-general-owner-390-480-65804.png`.
8. **Versões nomeadas não conferidas.** As ferramentas do MCP que usei não leem o histórico de versões.
9. **Capturas no tema escuro.** As capturas saem no modo Dark escolhido nas páginas, como nas rodadas anteriores.
