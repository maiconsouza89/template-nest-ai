# Tema do web

Referência do tema claro e escuro: as opções, onde a escolha fica, como a página aparece no tema certo desde o primeiro quadro, o CSS que o aplica e a relação dos tokens com o Figma. O porquê de a escolha não ser lida no servidor está em [Por que o tema e o menu lateral não são lidos no servidor](../explanation/por-que-o-tema-e-o-menu-lateral-nao-sao-lidos-no-servidor.md).

| O quê | Onde |
|---|---|
| O tipo, a chave e as funções que leem e aplicam a escolha | `apps/web/src/lib/theme/theme.ts` |
| O script inline e a sincronização | `apps/web/src/lib/theme/theme-script.tsx` e `use-theme.ts` |
| O submenu **Tema** | `apps/web/src/components/theme/theme-menu.tsx` |
| Os tokens dos dois temas e a variante `dark` | `apps/web/src/app/globals.css` |
| Onde o script entra | O `<head>` do layout raiz, `apps/web/src/app/layout.tsx` |

O tema não é uma feature de domínio: fica em `lib/theme/` e em `components/theme/`, e o menu da conta, de `features/auth/user-menu/`, importa o submenu. A [paleta de comandos](shell.md#paleta-de-comandos) e o `Toaster` dos [toasts](componentes.md#toast) leem e trocam o tema pelo mesmo `useTheme()`.

## Opções

O item **Tema** do [menu da conta](shell.md#menu-da-conta) abre um submenu com três opções, a atual marcada:

| Opção | Valor | O que a página mostra |
|---|---|---|
| **Claro** | `light` | O tema claro, qualquer que seja o do sistema operacional. |
| **Escuro** | `dark` | O tema escuro, qualquer que seja o do sistema operacional. |
| **Sistema** | `system`, o padrão | O tema do sistema operacional. Muda sozinho quando o sistema muda, sem recarregar. |

- **A paleta de comandos tem as mesmas três opções,** **Tema: Claro**, **Tema: Escuro** e **Tema: Sistema**, que guardam a escolha do mesmo jeito.
- **A escolha vale na hora,** sem recarregar, em todas as páginas, também nas de fora do shell, como o login.
- **É uma preferência do navegador,** e não da conta: outro navegador da mesma conta começa em Sistema.

## Onde a escolha fica

| Item | Valor |
|---|---|
| Armazenamento | `localStorage`, na chave `theme` (`THEME_KEY`) |
| Valores | `light` ou `dark`. Escolher Sistema apaga a chave. |
| Sem a chave, com outro valor, ou sem `localStorage` | Sistema (`readTheme()`) |

O servidor nunca conhece a escolha: o HTML de todas as páginas continua pré-renderizado, igual para todo mundo.

## Como a página aparece no tema certo

| Peça | Quando roda | O que faz |
|---|---|---|
| `ThemeScript` | No `<head>` do layout raiz, antes de o navegador pintar o `<body>` | Lê a chave e põe no `<html>` a classe `light` ou `dark`, ou nenhuma para Sistema. |
| `globals.css` | Sempre | Aplica os tokens do tema escuro com a classe `dark`, ou, sem `light` nem `dark`, quando o sistema operacional pede o escuro (`prefers-color-scheme: dark`). |
| `useThemeSync()` | Depois da hidratação, no `ThemeScript` | Põe a classe de novo antes da pintura, porque o remount do Strict Mode, em desenvolvimento, tira a que o script pôs. E segue uma escolha feita em outra aba, pelo evento `storage`. |
| `useTheme()` | No submenu | Devolve o tema e a função que o troca: grava ou apaga a chave e põe a classe no `<html>` na hora. |

- **O script inline segue o guia do Next** para evitar o flash antes da hidratação (`node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md`, seção Themes), pelo `InlineScript`, de `src/lib/inline-script.tsx`, que os scripts do menu lateral também usam. Ele só roda num carregamento completo; numa navegação no navegador, o tipo `text/plain` o torna texto.
- **O script e o código usam as mesmas funções,** `readTheme()` e `applyTheme()`: o script as roda a partir do código-fonte delas, que por isso não dependem de nada fora do próprio corpo.
- **O `<html>` tem `suppressHydrationWarning`:** o script muda a classe dele antes de o React hidratar.
- **O `useTheme()` lê a escolha com `useSyncExternalStore`,** e no servidor ela é sempre Sistema. Quem põe a página no tema certo antes da hidratação é o script, e não o React.
- **O tema Sistema é CSS, e não JavaScript:** por isso ele segue o sistema operacional sem recarregar, e vale também sem JavaScript.
- **O CSS declara `color-scheme`** de cada tema, `light` ou `dark`, e o navegador desenha no mesmo tema o que é dele, como as barras de rolagem.
- **Não há biblioteca de tema,** como a `next-themes`: o script e as funções são do repositório. O `sonner.tsx` da CLI usa a `next-themes`, e o template o mudou para o `useTheme()` do web; veja [Componentes](componentes.md#o-que-o-template-mudou).

## Moldura e painel

O [shell](shell.md#moldura-e-painel) tem dois tokens próprios, em `globals.css`, que não estão no Figma: são apelidos de tokens que estão.

| Token | Claro | Escuro | Classe |
|---|---|---|---|
| `--shell-frame`, a moldura atrás do menu lateral | `var(--sidebar)` | `var(--background)` | `bg-shell-frame` |
| `--shell-panel`, o painel da página | `var(--background)` | `var(--card)` | `bg-shell-panel` |

- **No escuro, o painel é o mais claro dos dois,** para se destacar da moldura; no claro, a moldura é a mais escura.
- **O `Sidebar` usa `--shell-frame`** no fundo da variante `inset`, por uma mudança feita à mão; veja [Componentes](componentes.md#o-que-o-template-mudou).

## Sem JavaScript

A página segue o tema do sistema operacional, pelo CSS. O submenu não abre, e uma escolha guardada antes não vale até o JavaScript voltar.

## Tokens e o Figma

Os tokens do web seguem o arquivo Figma `andaime-ai`, página Fundamentos, coleção de variáveis **Semantic**, com os modos Light e Dark. Cada variável do Figma tem o nome da variável CSS do web, como `--primary` ou `--sidebar-accent`.

| No Figma | No `globals.css` |
|---|---|
| Modo Light | As variáveis de `:root` |
| Modo Dark | As mesmas variáveis, dentro de `@variant dark` |
| Cores, em sRGB hex | As mesmas cores, convertidas para OKLCH. Além das do preset do shadcn/ui, o Figma traz `--success`, `--warning`, `--destructive-foreground`, `--success-foreground` e `--warning-foreground`, que viram cores do Tailwind (`bg-success`, `text-warning-foreground`). |
| Raio base de 10px e a escala | `--radius: 0.625rem`, e os `--radius-*` derivados dele |
| Fontes Geist e Geist Mono | `--font-sans` e `--font-mono`, das variáveis que o `next/font/google` cria no layout raiz |

Os valores lidos do Figma, o primitivo de cada token e a classe do Tailwind de cada estilo de texto estão em [`.mass-spec/002-redesign-saas/design/tokens.md`](../../../.mass-spec/002-redesign-saas/design/tokens.md), lido em 2026-12-14. Um token novo ou mudado entra primeiro no Figma, nos dois modos, e depois no `globals.css`, nos dois blocos.

## Testes

| O quê | Onde |
|---|---|
| `readTheme()` e `applyTheme()` | `src/lib/theme/theme.spec.ts` |
| A sincronização do `ThemeScript`: a classe da escolha guardada posta de novo, a escolha feita em outra aba, as outras chaves ignoradas | `src/lib/theme/theme-script.spec.tsx` |
| O submenu: as três opções, a marcada, guardar Escuro e esquecer a escolha com Sistema | `src/components/theme/theme-menu.spec.tsx` |
| O menu da conta, escolher o Escuro, o tema lembrado sem piscar, o tema Sistema seguindo o sistema operacional, o Claro valendo sobre o sistema, e o login sem JavaScript no tema escuro do sistema | `test/e2e/theme.e2e-spec.ts` |
| O axe no shell e no login, nos dois temas | `test/e2e/shell-a11y.e2e-spec.ts` |
| A moldura e o painel nos temas Claro e Escuro | `test/e2e/shell-layout.e2e-spec.ts` |
| **Tema: Escuro** pela paleta, guardado | `test/e2e/command-palette.e2e-spec.ts` |
