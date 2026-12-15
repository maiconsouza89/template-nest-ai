# Rodada 01 de 05-tema

## Veredito

- CA-08: atendido
- CA-15: atendido
- CA-16: não atendido
- CA-17: atendido
- CA-21: atendido

## Achados

### CA-16: o e2e não abre o `/login`, e sim o `/account` do shell

- **Esperado** (`spec.md`, CA-16; `plan.md`, passo 1; `breakdown.md`, Evidências previstas): o usuário escolheu Escuro, e numa visita seguinte abre `/login`, uma página fora do shell. O teste registra os quadros desse `/login` desde o primeiro e anexa uma captura da primeira pintura dele.
- **Observado:** em `apps/web/test/e2e/theme.e2e-spec.ts`, teste `CA-16 the theme is remembered without a flash`, a ana entra (`openHome` → `signIn`), escolhe Escuro e abre `/login` com `context.newPage()`. A página nova divide o cookie de sessão com a primeira, e com sessão o `/login` responde `307` para `/account`. Os quadros que o teste confere (3 cargas) e a captura anexada como "CA-16 first paint of /login" são do `/account`, dentro do shell, e não do login. O teste passa, mas mede outra página: está desviado do cenário. Nenhum teste da suíte confere o primeiro quadro de uma página fora do shell. Os testes de `/login` no escuro (sem JavaScript, e o `login has no violations: Escuro` do CA-21) olham a página depois de carregada.
- **Evidência:** `evidence/CA-16.md`. A execução de `where.mjs` mostra, com a sessão da ana, `navigation: 307 /login -> /account | 200 /account | final URL: /account | h1: Sua conta`. A captura `CA-16-05-CA-16-first-paint.png`, tirada do mesmo jeito que o e2e, mostra o shell com o breadcrumb "Conta" e "Carregando…".
- **O comportamento está certo; só o teste falha.** Fora do teste, sem sessão, com Escuro guardado, o sistema no claro e a rede lenta, `/login` fica escuro em todos os quadros das 3 cargas (78, 67 e 67 quadros, todos `dark` com o fundo `lab(4.43674 …)`), sem erro nem aviso no console. Evidência: `evidence/CA-16.md`, execução de `ca16-login.mjs` (saída 0), e a captura `CA-16-04-CA-16-login-first-paint.png`, já no escuro.
- **Correção sugerida:** no teste, abrir o `/login` sem sessão e com o `localStorage` mantido. Por exemplo: depois de `chooseTheme(page, 'Escuro')`, sair pelo menu da conta (**Sair**, que não apaga o `localStorage`) ou chamar `await context.clearCookies()`, e então abrir a página nova. Depois do `goto`, conferir `await expect(visit).toHaveURL('/login')` e o título "Entrar", para o teste não poder medir outra página de novo. A captura anexada passa a ser a do login.

### Itens 4 a 7 da unidade

- **4. Contrato:** a task não tem contrato (`contract.md`: "Sem contrato"). Nada a conferir.
- **5. Limites:** nenhuma dependência nova (`package.json` e `pnpm-lock.yaml` fora do diff). Nada lê o tema no servidor: `layout.tsx` só ganhou `suppressHydrationWarning` e o `<ThemeScript />` no `<head>`, sem `cookies()`. A API e o `openapi.json` não mudaram. Os testes que existiam continuam: a única linha de teste removida é a lista de itens do menu em `home.e2e-spec.ts`, que passou de `['Conta', 'Sair']` para `['Conta', 'Tema', 'Sair']`, e afirma mais. Não há ação ⚠️.
- **6. Convenções:** `src/lib/theme/` e `src/components/theme/` não importam nada de `src/features/`. Quem importa o `ThemeMenu` é `features/auth/user-menu`. O dependency-cruiser passa. Nenhum arquivo de `src/components/ui/` mudou. Textos em pt-BR. O axe roda com o menu e o submenu abertos.
- **7. Checks**, rodados da raiz no commit `acd24e6`, com o `apps/web/.next` apagado antes e sem o cache do Turborepo (`--force`), todos com saída 0:
  - `pnpm lint`: as tasks do Turborepo passam, e o `prettier --check .` também.
  - `pnpm build`: passa.
  - `pnpm test`: API 97, web 536.
  - `pnpm test:int`: API 61.
  - `pnpm test:e2e`: API 172, web 265.

## Observações de convenção

- `apps/web/test/e2e/support.ts`: além dos helpers novos, no fim do arquivo, a task mudou o `violationsOf`, no meio dele. Agora ele espera as animações finitas acabarem antes de rodar o axe. A regra do plano fala de helpers que entram, não da mudança de um que já existe, então não reprova. A mudança vale para todos os testes de acessibilidade da suíte, e não afirma menos: o axe passa a ler as cores do fim da animação.
- O plano previa dar a prop `container` ao `DropdownMenuSubContent` em `src/components/ui/dropdown-menu.tsx`. Não foi preciso: o componente já repassa as props ao `DropdownMenuContent`, que aceita `container`. Nenhuma mudança à mão em `ui/`, então nada a listar.
- `ThemeScript` é um Client Component que também sincroniza o tema entre abas (evento `storage`), coberto por `theme-script.spec.tsx`. Isso vai um pouco além do plano, que não pedia sincronizar abas, e não fere limite nenhum.
- Fora do teste, com o build standalone nas portas 3915 e 4915: CA-08, CA-15 e CA-17 se comportam como o cenário diz (`evidence/CA-08.md`, `CA-15.md`, `CA-17.md`, execuções de `exercise-theme.mjs` e capturas). A primeira execução fora do teste do CA-15 (saída 1) foi defeito do meu script: ele clicava de novo no botão do menu durante o fade-in. Corrigido o script, a nova execução passou. Não é defeito do app. A captura do CA-08 foi tirada durante o fade-in do menu.
