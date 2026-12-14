# Plano de 05-tema

Os caminhos são relativos a `apps/web/`.

## Desenho

### Design de referência

Frames aprovados no Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), página **Telas no computador** (`22:5`). Leia com o MCP do Figma, só para leitura. Não edite o arquivo.

| Frame | Node | Para quê |
|---|---|---|
| `home / theme-menu / 1440` | `342:2816` | O item **Tema** (ícone de sol e seta) entre **Conta** e o separador, e o submenu à direita com Claro, Escuro e Sistema, a opção atual marcada |
| `home / account-menu / 1440` | `342:2718` | O menu da conta com o item **Tema** fechado |
| `Conventions`, bloco **Tema escuro** | `154:20` | As regras do tema escuro do arquivo |

Todos os frames de tela do arquivo estão no tema escuro: servem de referência para o CA-21 e para o passo 6. As cores dos dois temas estão em `.mass-spec/002-redesign-saas/design/tokens.md` e já estão em `src/app/globals.css`, nos blocos `:root` e `.dark`.

### Onde a escolha fica e como vale

- A escolha fica no `localStorage`, na chave `theme`, com `light` ou `dark`. Sem a chave, o tema é Sistema, o padrão (Q-004). O servidor não a conhece (`task.md`, Limites).
- No `<html>`: a classe `dark` para Escuro, `light` para Claro e nenhuma das duas para Sistema.
- `src/app/globals.css`: as cores escuras passam a valer em dois casos: com a classe `dark` no `<html>`; e sem `light` nem `dark`, quando o sistema operacional pede o escuro (`prefers-color-scheme: dark`). É por CSS, então vale sem JavaScript e acompanha o sistema operacional sem recarregar (Q-010, CA-17). A variante `dark:` do Tailwind (`@custom-variant dark`), que os componentes de `src/components/ui/` usam, segue a mesma regra. O `color-scheme` do documento acompanha o tema, para os controles nativos e a barra de rolagem. Os valores de cada token continuam escritos uma vez por tema: consulte a documentação do Tailwind 4 (Context7) para a forma da variante com `@media` e classe.
- `src/lib/theme/` (novo):
  - `theme.ts`: o tipo `Theme` (`'light' | 'dark' | 'system'`), a chave, e as funções puras que leem a escolha de um valor guardado (qualquer valor fora de `light` e `dark` é Sistema) e dizem a classe do `<html>` de cada escolha.
  - `theme-script.tsx`: o script inline do `<head>`, como em `node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md`, seção Themes: lê o `localStorage` dentro de `try/catch` e põe a classe no `<html>` antes da primeira pintura. Usa a mesma função de `theme.ts`, pelo código-fonte dela, como o script do sidebar faz com `isSidebarCollapsed` (`src/features/shell/sidebar-state.tsx`).
  - `use-theme.ts` (`'use client'`): a escolha atual e a função que a muda. Lê com `useSyncExternalStore` (no servidor e na hidratação, Sistema); mudar grava ou apaga a chave, troca a classe do `<html>` na hora e avisa quem assina. Reaplica a classe num `useLayoutEffect`, como a seção Re-applying attributes in development do guia pede.
- `src/app/layout.tsx`: o `<html>` ganha `suppressHydrationWarning`, e o `<head>`, o script de `theme-script.tsx`. Nada mais muda nele. O script vale em todas as páginas, dentro e fora do shell.

### Submenu Tema

- `src/components/theme/theme-menu.tsx` (novo, `'use client'`): um `DropdownMenuSub` com o `DropdownMenuSubTrigger` **Tema** (ícone `Sun`) e, no `DropdownMenuSubContent`, um `DropdownMenuRadioGroup` com Claro, Escuro e Sistema, nessa ordem, a opção atual marcada. Usa o `use-theme.ts`. Recebe o `container` do menu que o contém.
- `src/features/auth/user-menu/user-menu-button.tsx`: o comentário `{/* 05-tema: item "Tema" aqui */}` vira o `ThemeMenu`.
- `src/components/ui/dropdown-menu.tsx`: o `DropdownMenuSubContent` ganha a prop `container`, repassada ao `Portal`, como o `DropdownMenuContent` já tem, para o submenu abrir dentro de um landmark. Com o comentário que explica a mudança.
- No painel do celular, o submenu não cabe à direita do menu: confira a 390px que ele abre inteiro dentro da tela.

## Passos

Portas dos e2e desta task: `E2E_WEB_PORT=3915` e `E2E_FAKE_API_PORT=4915` (`breakdown.md`, Recursos isolados). O `pnpm test:e2e` da raiz não repassa essas variáveis: rode os e2e do web com `pnpm --filter web test:e2e`, ou com `--env-mode=loose` (Q-026). Antes de rodar os e2e depois de trocar de commit, apague `apps/web/.next` (Q-06-002).

1. `test/e2e/theme.e2e-spec.ts` (novo). Falham porque o menu não tem **Tema**:
   - `CA-08 the account menu`: ana, a 1440px. O botão do menu da conta mostra "A" e `ana@example.com`; o menu tem **Conta** com `href` `/account`, **Tema** e **Sair**, nessa ordem.
   - `CA-15 chooses the dark theme`: `page.emulateMedia({ colorScheme: 'light' })`, sem escolha guardada. Escolhe **Tema** > **Escuro**: o `<html>` passa a ter a classe `dark` e o fundo do `<body>` é o do tema escuro, sem navegação (a mesma página, sem `load` novo). Com o submenu aberto, **Sistema** estava marcado antes e **Escuro** depois.
   - `CA-16 the theme is remembered without a flash`: com Escuro escolhido e o sistema no claro, abre `/login` numa página nova do mesmo contexto. Um `page.addInitScript` registra, em todo `requestAnimationFrame` desde o primeiro, a classe do `<html>` e o fundo do `<body>`; com a rede limitada como no e2e do CA-12 (`test/e2e/shell-collapse.e2e-spec.ts`), em 3 recargas, todos os quadros são escuros. Uma captura de tela da primeira pintura vai para a evidência (`breakdown.md`, Evidências previstas). Sem erro nem aviso de hidratação no console.
   - `CA-17 the system theme follows the operating system`: sem escolha guardada, com `colorScheme: 'light'`, o fundo é o claro; `page.emulateMedia({ colorScheme: 'dark' })` com a página aberta, e o fundo passa ao escuro, sem recarregar.
   - Mais um teste: com o JavaScript desligado (`javaScriptEnabled: false`) e `colorScheme: 'dark'`, `/login` aparece no escuro.
   - Mais um teste: com Claro escolhido e o sistema no escuro, a página fica clara; escolher **Sistema** apaga a chave e a página passa ao escuro.
2. `test/e2e/shell-a11y.e2e-spec.ts` (novo): `CA-21 the shell has no violations in both themes`. Em `/`, com sessão, para Claro e para Escuro: a 1440px com o sidebar aberto; a 1440px recolhido; a 390px com o painel do menu aberto. Mais, nos dois temas: o menu da conta com o submenu **Tema** aberto, e `/login`. O axe não aponta violação em nenhum.
3. `src/lib/theme/theme.spec.ts`: as funções puras, para `light`, `dark`, valor ausente e valor inválido.
4. `src/components/theme/theme-menu.spec.tsx` (Testing Library), se o componente puder ser montado fora do menu; senão, o e2e do passo 1 o cobre, e isso vai no retorno.
5. A implementação, até os passos 1 a 4 passarem.
6. A suíte e2e inteira, porque o script muda o `<html>` de todas as páginas (`breakdown.md`, Plano de integração). Uma violação de cor ou de contraste que o CA-21 achar no tema escuro se corrige aqui, no token ou na classe do componente; outra violação volta como dúvida (`task.md`, Limites). Compare o shell no escuro com os frames `170:56` e `342:2816`.
7. Os passos de qualidade e os checks do `context.md`.

## Convenções

- Nenhum `cookies()` nem leitura de preferência no servidor para o tema; o `<html>` continua pré-renderizado igual para todos (Q-010; `apps/web/AGENTS.md`, Regras do app).
- `src/lib/theme/` e `src/components/theme/` não são feature: não importam nada de `src/features/`; `auth/user-menu` os importa (`breakdown.md`, Decisões transversais; `docs/web/reference/arquitetura.md`, Pastas).
- Mudança à mão num componente de `src/components/ui/` leva um comentário que diz por quê, porque um `shadcn add ... --overwrite` a desfaz; liste cada uma no retorno (`docs/web/reference/componentes.md`, shadcn/ui).
- Em `test/e2e/support.ts`, só entram helpers no fim do arquivo.

## Ações ⚠️ previstas

Nenhuma. O tema não usa biblioteca (Q-010), e nenhum componente shadcn novo é necessário: o submenu usa o `dropdown-menu` já instalado.
