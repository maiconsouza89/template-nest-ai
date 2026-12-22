# Correção do passo 14: saída das conferências

Arquivo `andaime-ai` (`8SjHWJkycDnfMhSkUfLpI2`), 2026-12-18. Corrige o achado 1 e a observação 7 de `reviews/avatar-button.md`.

A conferência é a `check_step14_fix.tpl.js`. Ela repete a `check_step14.tpl.js` de `../avatar-button/` e acrescenta a parte 7:
- "Sem nome" do `AccountHeader`;
- "Sem nome" do menu da conta;
- as fotos de exemplo da conta.

O `make_check.py` gera o script de cada página, a partir das listas de antes do passo em `../avatar-button/base-*.json`. Rodou uma vez por página, depois das mudanças, só leitura. Na corrida do computador, as partes só do celular ficaram de fora (controles de 44px e diálogos), e algumas listas voltaram como contagem.

Versões nomeadas:
- "layout moderno — botão do avatar, antes da correção" (`2434491952430497494`);
- "layout moderno — botão do avatar, correção" (`2434517059732486613`).

## Parte 7: a correção

| Conferência | Computador (`22:5`) | Celular (`22:6`) |
|---|---|---|
| `AccountHeader` com "Sem nome" | 1, `account-profile / no-name / 1440`, variante `image=false, button=sm, state=default, line=none, name=empty`, texto em `muted-foreground` | nenhum quadro de celular tem a conta sem nome |
| `AccountHeader` com "Sem nome" fora de `name=empty`, ou fora de `muted-foreground` | nenhum | nenhum |
| "Sem nome" no `UserMenu` do menu lateral | 4, todos em `muted-foreground`: `home / no-name`, os dois de `home / account-menu-no-name` e `account-profile / no-name` (antes em `sidebar-foreground`) | nenhum (a gaveta fica fechada nos quadros da conta) |
| Quadros da conta com a foto do cabeçalho diferente da do menu lateral, imagem diferente da foto da Ana (`55bfecdb…`), ou Segurança e Zona de perigo sem foto | nenhum, em 30 quadros | nenhum, em 7 quadros |

**Foto nos quadros da conta.**
- **Com a foto da Ana no cabeçalho e no menu lateral:**
  - `account-profile / default`, `saved`, `invalid`, `submitting`, `system-admin`, `with-photo` e `photo-menu`;
  - todos os `account-security / *` e `account-danger / *`.
- **Sem foto, nos dois lugares:** `account-profile / no-name`, `unverified`, `no-photo`, `crop-photo`, `saving`, `dialog-error`, `file-refused`, `removed` e `no-javascript`.
- **No celular:**
  - `account-profile / default`, `with-photo` e `photo-menu`, `account-security / default` e os dois `account-danger` têm a foto;
  - `account-profile / crop-photo` não tem.
  - `account-profile / with-photo / 390` estava com a imagem genérica da Biblioteca no cabeçalho, e foi trocada pela foto da Ana.

## Partes 1 a 6: o que os passos 11 a 14 conferiam

| Conferência | Computador | Celular |
|---|---|---|
| Quadros | 159 (157 de antes e os 2 novos) | 63 (62 e o novo) |
| Node ids que sumiram, nomes mudados ou repetidos | nenhum | nenhum |
| Sections fora da lista, nó solto, quadro fora do fluxo | nenhum | nenhum |
| Sobreposição, ordem no fluxo | nenhuma | nenhuma |
| Nós com `detachedInfo` | 0 | 0 |
| Texto visível fora do quadro | nenhum | os 2 de `464:2077` de sempre |
| Campos < 44px nos quadros com AuthSplit | 0 de 53 | 0 de 45 |
| Controles < 44px nos quadros 390 com sessão | — | 0 de 295; os 7 botões de câmera de 32px ficam em `touch-target` de 44×44 |
| Diálogos do celular, opacidade do fundo | — | 0,8 nos quatro |
| Trilhas dos `getting-started / *` | as 4 passam | a 1 passa |
| Textos visíveis mudados desde antes do passo | só `organization-general / *`, `account-profile / *` e os `getting-started` do passo 13 | idem |
| Cabeçalhos das duas áreas | 65, nenhum FRAME antigo | 15 |
| Card "Foto" ou "Logo"; "Enviar/Trocar foto ou logo" ou "Remover" fora de menu | nenhum | nenhum |
| Avatar do cabeçalho ≠ 64px | nenhum | nenhum |
| Botão de câmera: falta, sai do avatar + 8px, sai do canto, ou toque < 44 no 390 | nenhum, em 23 quadros | nenhum, em 7 quadros |
| Botão de câmera em outra aba, `member`, `unverified` ou `no-javascript` | nenhum | nenhum |
| Linha abaixo do nome | `unverified`, `file-refused` e `no-javascript`, com os textos de antes | nenhuma |
| Quadros novos nos fluxos certos | `551:32820`, `551:33000` | `553:2855` |

## Capturas

- `account-profile-no-name-1440-480-36618.png`: "Sem nome" em cinza, no cabeçalho e no menu lateral.
- `account-profile-default-1440-459-18437.png` e `account-security-default-1440-459-18788.png`: a mesma foto no cabeçalho e no menu lateral.
- `account-security-default-390-465-2674.png`: a foto no cabeçalho do celular.
- `component-AccountHeader-557-2725.png`: as 28 variantes, com as de `name=empty` embaixo.
