# Rodada 02 de 05-tema

## Veredito

- CA-08: atendido
- CA-15: atendido
- CA-16: atendido
- CA-17: atendido
- CA-21: atendido

## Achados

Nenhum cenário reprovado. O achado da rodada 01 (o e2e do CA-16 media o `/account`, e não o `/login`) foi corrigido.

### CA-16: o achado da rodada 01 foi corrigido

- **Mudança** (`git diff acd24e6 f221198`): só `apps/web/test/e2e/theme.e2e-spec.ts` mudou. Depois de escolher Escuro, o teste chama `context.clearCookies()`, então a página nova não tem sessão e o `localStorage` continua. Logo depois do `goto('/login')`, ele confere que o caminho é `/login`. Em cada uma das 3 cargas, confere que o título "Entrar" aparece. Agora a captura anexada e os quadros medidos são do login. O teste continua afirmando o mesmo: todos os quadros, desde o primeiro, com a classe `dark` e o fundo escuro, com a rede lenta e sem erro nem aviso no console.
- **Evidência** (`evidence/CA-16.md`, commit `f221198`):
  - Execução 7: o e2e passa.
  - Execução 10: `where2.mjs` repete o fluxo do teste fora dele (entrar, guardar Escuro, `clearCookies`, página nova). Saída: `navigation: 200 /login | final URL: /login | h1: Entrar`, `stored theme: dark | html dark: true`. Sem o redirecionamento `307` para `/account` da rodada 01.
  - Execução 8: fora do teste, as 3 cargas de `/login` com a rede lenta têm 77, 67 e 69 quadros, todos escuros. Nada no console.
  - Execução 9: a captura da primeira pintura, já no escuro.

### Itens 4 a 7 da unidade

- **4. Contrato:** a task não tem contrato (`contract.md`: "Sem contrato").
- **5. Limites:** no diff `a4a0f70..f221198`, nenhuma dependência nova: `package.json` e `pnpm-lock.yaml` não mudaram. Nada lê o tema no servidor: o `layout.tsx` só ganhou `suppressHydrationWarning` e o `<ThemeScript />`, sem `cookies()`. A API e o `openapi.json` não mudaram. Os testes que já existiam continuam. A única linha removida é a lista do menu em `home.e2e-spec.ts`, que passou de `['Conta', 'Sair']` para `['Conta', 'Tema', 'Sair']` e afirma mais. Nenhuma ação ⚠️. A rodada 02 só mexeu no teste do CA-16.
- **6. Convenções:** `src/lib/theme/` e `src/components/theme/` não importam nada de `src/features/`, e o `lint:arch` passa. Nenhum arquivo de `src/components/ui/` mudou. Os textos estão em pt-BR. O axe roda com o menu e o submenu abertos.
- **7. Checks**, rodados da raiz no commit `f221198`, com `apps/web/.next` apagado antes, todos com saída 0:
  - `pnpm lint`: a primeira execução veio do cache do Turborepo, porque o `--force` foi para o `prettier`. Rodei de novo `turbo run lint check-types lint:arch --force` (0 de 6 em cache) e `pnpm format:check`: os dois passam.
  - `pnpm build --force`: passa.
  - `pnpm test --force`: API 97, web 536.
  - `pnpm test:int`: API 61.
  - `pnpm test:e2e`: API 172, web 265.

## Observações de convenção

- As observações da rodada 01 continuam valendo, e nenhuma reprova:
  - `violationsOf` mudou no meio de `test/e2e/support.ts`: agora espera as animações finitas terminarem.
  - `ThemeScript` também sincroniza o tema entre abas, além do que o plano pedia.
  - Não foi preciso mudar o `DropdownMenuSubContent`.
- O e2e do CA-16 confere o caminho logo depois do `goto` com `expect(...).toBe`, e não com `toHaveURL`. Como a navegação é esperada até o `commit` e o `/login` sem sessão não redireciona, o resultado é o mesmo. O título "Entrar", conferido em cada carga, fecha a brecha.
- O `pnpm lint --force` da raiz não força o Turborepo: o argumento vai para o `prettier --check`, que o ignora com aviso. Para rodar o lint sem cache, use `pnpm exec turbo run lint check-types lint:arch --force`.
