# Saída das leituras (verificação do passo 14)

Arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`), só leitura, em 2026-12-18. Páginas Componentes `22:4`, Telas no computador `22:5`, Telas no celular `22:6`.

## Componentes (`adhoc_reads.js`, item 1)

- `AccountHeader` `557:2725` e `OrganizationHeader` `557:2917`: 14 variantes cada, eixos `image` (false, true), `button` (none, sm, touch), `state` (default, removing), `line` (none, notice, error); propriedades de texto `name`, `line-text` (e `email` na conta); selos por booleano.
- Em todas as variantes: o avatar é `Avatar size=xl` de 64×64 em (0,0) (circle na conta, square na organização).
  - `button=sm`: `Button variant=outline, size=icon-xs` 28×28 em (36,36), canto inferior direito rente ao do avatar, com `Icon/camera`.
  - `button=touch`: `touch-target` 44×44 em (26,26), sem preenchimento nem borda, com o `Button size=icon-sm` 32×32 em (32,32).
  - `state=removing`: o `Button state=loading` com `Icon/loader-circle`.
  - nome do botão: "Enviar foto"/"Alterar foto", "Enviar logo"/"Alterar logo", pela imagem.
  - `line`: texto de 12px, `destructive` em `error`, `muted-foreground` em `notice`.
- Nenhum padding, gap, raio ou cor solta e nenhum texto sem estilo ou variável fora das instâncias, nos dois conjuntos (`{"AccountHeader":[],"OrganizationHeader":[]}`).
- O raio do `Button` está ligado (`topLeftRadius`…`bottomRightRadius`, 26px = `radius-4xl`).
- `clipsContent=false` nas variantes. Com `line`, o bloco do nome tem 68px num cabeçalho de 64px (vai de -2 a 66), sem corte.
- Nenhum conjunto `ImageUpload` na página; nenhuma instância de `ImageUpload` nem com componente principal removido nas duas páginas de telas.

## Quadros das áreas (`check_areas.js`)

- Computador: 54 quadros `account-*`/`organization-(general|members|invitations|danger)` → `withIssues: []`.
  - 11 `dialog-*` das áreas: um cabeçalho cada, `OrganizationHeader image=true, button=none`, avatar 64, "AC" + logo.
  - `organization / not-found` não tem cabeçalho.
- Celular: 13 quadros → `withIssues: []`; `dialog-transfer` e `dialog-delete` 390: cabeçalho de 64 sem botão.
- Botão: em todos os quadros que o têm, a distância ao canto inferior direito do avatar é (0,0). Nos 390, o `touch-target` tem 44×44.

| Quadro | Variante | Avatar | Textos do cabeçalho |
|---|---|---|---|
| org-general owner/saved/with-logo/logo-menu 1440 | img, sm | AC + logo | Acme Ltda · Proprietário |
| org-general no-logo/crop/saving/dialog-error/removed 1440 | sem img, sm | AC | Acme Ltda · Proprietário |
| org-general member 1440 | img, none | AC + logo | Acme Ltda · Membro |
| account-profile default/saved/invalid/submitting/with-photo/photo-menu 1440 | img, sm | AS + foto | Ana Souza · ana@acme.com.br |
| account-profile system-admin 1440 | img, sm | AS + foto | + "Administrador do sistema" |
| account-profile no-name 1440 | sem img, sm | AN | **Sem nome** (foreground, 24px) · ana@acme.com.br |
| account-profile no-photo/crop/saving/dialog-error/removed 1440 | sem img, sm | AS | Ana Souza · ana@acme.com.br |
| account-profile file-refused 1440 | sem img, sm, error | AS | + "Use uma imagem JPEG, PNG ou WebP de até 10 MB." |
| account-profile unverified 1440 | sem img, none, notice | AS | + "Email não verificado" · "Verifique o seu email para enviar uma foto" |
| account-profile no-javascript 1440 | sem img, none, notice | AS | + "Para enviar uma imagem, ligue o JavaScript do navegador." |
| account-security/* e account-danger/* 1440 | sem img, none | AS | Ana Souza · ana@acme.com.br |
| org-members/invitations/danger/* 1440 | img, none | AC + logo | Acme Ltda · papel |

- Menus:
  - 1440: `551:32976` ["Trocar foto", "Remover"] e `551:33142` ["Trocar logo", "Remover"], `DropdownMenuContent` 224×74 em (500,162).
    - O botão vai de (500,130) a (528,158); o menu fica 4px abaixo, alinhado à esquerda dele.
    - Itens `variant=default` e `variant=destructive`, 32px.
  - 390: `553:2940` em (56,154), 224×98. O botão vai de (56,112) a (88,144). Itens de 44px.
- Em nenhum quadro há texto "Foto"/"Logo", texto de botão de imagem fora de menu, `Icon/upload` ou `Icon/trash-2` fora de menu nas abas Perfil e Geral, texto fora do quadro, instância sem componente principal ou cor sólida solta fora de instâncias.
- Sobre o cabeçalho, só os diálogos de propósito (`ImageCropDialog`, `EndSessionDialog`, `EndOtherSessionsDialog`, `DeleteAccountDialog`).

## Estrutura (`check_structure.js`, `hash_frames.js`, `diff_frames_mobile.js`, `baseline_hash.py`)

- Computador: primeiro nível "Conventions" + 8 funcionalidades; 159 quadros.
  - `problems: []`, `dupNames: []`, `textOutside: []`, `instancesWithoutMain: 0`.
- Celular: 7 funcionalidades; 63 quadros.
  - `problems: []`, `dupNames: []`, `instancesWithoutMain: 0`.
  - `textOutside`: só `464:2077` (2, os chips sob a borda esmaecida, CA-26, já registrados nas revisões anteriores).
  - `small390`: só `172:300` e `343:1520` (botões de 36px de 404 e erro, fora do shell; já registrados em `reviews/gate-fix.md`).
- Lista de antes (`flows/frames.tsv`), FNV-1a das linhas "id\tnome\tfuncionalidade\tfluxo" ordenadas (`baseline_hash.out`):
  - computador 157 → `98e679a8`; no Figma, sem os 2 novos, `98e679a8`;
  - celular 62 → `f1a42138`; no Figma, `missingOrChanged: []` e `hashNowWithoutAdded: f1a42138`.
- Novos:
  - `551:32820 account-profile / photo-menu / 1440` em Conta › Perfil e foto;
  - `551:33000 organization-general / logo-menu / 1440` em Organizações › Geral e logo;
  - `553:2855 account-profile / photo-menu / 390` em Conta › Perfil e foto.

## "Sem nome" na página de computador (`adhoc_reads.js`, item 4)

- `home / no-name`, `home / account-menu-no-name`, as linhas de membros e de convites: `muted-foreground`, 14px.
- `account-profile / no-name / 1440`:
  - menu da conta (`ShellFrame`): `sidebar-foreground`, 14px;
  - cabeçalho (`AccountHeader`): `foreground`, 24px.

## Sobreposição das iniciais com o botão (`adhoc_reads.js`, item 5)

- O desenho da segunda inicial entra no botão em cerca de 8 a 9px na horizontal e 3,3px na vertical: `480:46932` "AC", `480:33479` e `480:34453` "AS".
- Nas capturas `zoom-header-*.png`, as letras continuam legíveis.

## "Conventions" (`154:7`)

- Tem o item "Cabeçalho das áreas", que descreve:
  - `AccountHeader`/`OrganizationHeader` com o Avatar xl;
  - o botão `sm`/`touch`;
  - `line=error`/`notice`;
  - `button=none` nas outras abas, no member e sem JavaScript;
  - os quadros `photo-menu`/`logo-menu`;
  - o raio de 32px do Avatar xl redondo sem variável.
