# Passo 14: saída das conferências

Arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`), 2026-12-18. Conferência por `check_step14.tpl.js` (gerado por página com `make_check.py`, a partir de `base-desktop.json` e `base-mobile.json`, a lista de quadros de antes do passo, a mesma do passo 13), uma vez por página, depois das mudanças, só leitura.

Na corrida do computador, o retorno foi resumido (contagens no lugar das listas de cabeçalhos e de botões) e as partes só do celular (controles de 44px e diálogos) ficaram de fora, porque no computador não se aplicam. Depois de corrigir as iniciais do Avatar xl (ver Correção durante o passo), o hash dos textos dos quadros 390 das duas áreas foi conferido de novo.

## O que os passos 11, 12 e 13 conferiam

| Conferência | Computador (`22:5`) | Celular (`22:6`) |
|---|---|---|
| Quadros (antes → depois) | 157 → 159 | 62 → 63 |
| Node ids que sumiram | nenhum | nenhum |
| Node ids novos | `551:32820` `account-profile / photo-menu / 1440`, `551:33000` `organization-general / logo-menu / 1440` | `553:2855` `account-profile / photo-menu / 390` |
| Nomes mudados | nenhum | nenhum |
| Sections fora da lista, nó solto, fluxo vazio, quadro fora do fluxo | nenhum | nenhum |
| Sobreposição (quadros, fluxos, funcionalidades, Conventions) | nenhuma | nenhuma |
| Quadros fora da linha do fluxo, ou sem o padrão primeiro | nenhum | nenhum |
| Nomes repetidos | nenhum | nenhum |
| Nós com `detachedInfo` | 0 | 0 |
| Texto visível fora do quadro | nenhum | 2 em `464:2077`, "Concluída" e "3", o chip sob a borda esmaecida do CA-26, como nos passos 12 e 13 |
| Quadros com ShellFrame / AuthSplit / nenhum | 120 / 37 / 2 (`not-found`, `error`) | 0 / 32 / 31 (o celular com sessão não usa o ShellFrame, como antes) |
| Campos < 44px nos quadros com AuthSplit | 0 de 53 | 0 de 45 |
| Controles < 44px nos quadros 390 com sessão | — | 0 de 295; o botão de câmera tem 32px visíveis num `touch-target` de 44×44 nos 7 quadros que o têm |
| Diálogos do celular, opacidade da camada de fundo | — | 0,8 nos quatro |
| Trilha dos `getting-started / *` (4 etapas, mesmo `y`, `x` crescente, acima do formulário) | os 4 passam | o 1 passa |

**Tamanhos mudados.** Só os quadros das duas áreas mudaram de tamanho, porque a altura acompanha o conteúdo:
- os de `account-profile / *` 1440 passaram de 995, 1107 ou 1123 para 900, sem o card Foto;
- os de `organization-members`, `dialog-invite`, `dialog-change-role`, `dialog-remove-member` e `account-security` cresceram 12 ou 24px, com o cabeçalho de 64px;
- no celular, `account-profile / *` 390 passou de 1032 para 844, `organization-members / owner / 390` de 2284 para 2308, `organization-invitations / owner / 390` de 989 para 1013 e `account-security / default / 390` de 1414 para 1426.

**Textos visíveis mudados (hash).**
- **Computador:**
  - os 9 `organization-general / *` e os 15 `account-profile / *` de antes: saíram o card Foto ou Logo, os botões e a nota;
  - os 4 `getting-started / *`: a trilha do passo 13, que a lista de antes não cobre.
- **Celular:** os 3 `organization-general / *` 390, os 3 `account-profile / *` 390 e `getting-started / invitations / 390`.

Nas outras abas, os textos visíveis são os de antes.

## O que o passo 14 confere

| Conferência | Computador | Celular |
|---|---|---|
| Quadros das duas áreas (com AccountHeader ou OrganizationHeader) | 65 | 15 |
| Cabeçalho antigo (FRAME) ainda presente | nenhum | nenhum |
| Card com o título "Foto" ou "Logo" | nenhum | nenhum |
| Texto visível "Enviar foto", "Trocar foto", "Enviar logo", "Trocar logo" fora de um `DropdownMenuContent` (e "Remover", nas abas Perfil e Geral) | nenhum | nenhum |
| Avatar do cabeçalho ≠ 64×64 | nenhum | nenhum |
| Quadros onde a imagem pode ser trocada sem exatamente um botão, ou com o botão fora do avatar ampliado em 8px, fora do canto inferior direito ou sem toque de 44px no 390 | nenhum, nos 23 que têm o botão | nenhum, nos 7 que têm o botão |
| Botão de câmera em outra aba, em `member`, `unverified` ou `no-javascript` | nenhum | nenhum |
| Três quadros novos nas seções de fluxo deles | `account-profile / photo-menu / 1440` em Conta › Perfil e foto; `organization-general / logo-menu / 1440` em Organizações › Geral e logo | `account-profile / photo-menu / 390` em Conta › Perfil e foto |

**Linha abaixo do nome** (computador; no celular nenhum quadro tem a linha):
- `account-profile / unverified / 1440`: "Verifique o seu email para enviar uma foto";
- `account-profile / file-refused / 1440`: "Use uma imagem JPEG, PNG ou WebP de até 10 MB.", em destructive;
- `account-profile / no-javascript / 1440`: "Para enviar uma imagem, ligue o JavaScript do navegador.".

**Botões.**
- No computador, 28px (`Button` outline `icon-xs`), em 9 quadros `organization-general / *` (todos menos `member`) e em 14 `account-profile / *` (todos menos `unverified` e `no-javascript`).
- No celular, 32px (`icon-sm`) num `touch-target` de 44×44, em `organization-general / owner`, `with-logo` e `crop-logo`, e em `account-profile / default`, `with-photo`, `crop-photo` e `photo-menu`.

## Correção durante o passo

A primeira corrida no celular acusou textos mudados nas outras abas. A causa: as variantes `size=xl` do Avatar, criadas por cópia das `size=lg`, perderam a ligação do texto com a propriedade `avatar-fallback`, e o cabeçalho mostrava "AB". A ligação foi refeita nas quatro variantes, e as iniciais foram postas de novo nos 80 cabeçalhos: "AC" na organização, "AS" na conta e "AN" em `account-profile / no-name`, como as iniciais de antes. Depois disso, o hash das outras abas voltou a ser o de antes (conferido de novo no celular).

## Capturas

- `account-profile-no-photo-1440-480-33479.png`, `account-profile-with-photo-1440-480-33647.png`, `account-profile-photo-menu-1440-551-32820.png`, `account-profile-file-refused-1440-480-34453.png`
- `organization-general-owner-1440-457-17761.png`, `organization-general-member-1440-480-47994.png`, `organization-general-logo-menu-1440-551-33000.png`
- `account-security-default-1440-459-18788.png` (outra aba, sem o botão)
- `account-profile-photo-menu-390-553-2855.png` (celular)
- `component-AccountHeader-557-2725.png`, `component-OrganizationHeader-557-2917.png`
