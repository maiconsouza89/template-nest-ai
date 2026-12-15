# Rodada 01 de 01-shell

## Veredito

- CA-01: não atendido
- CA-02: atendido
- CA-03: atendido
- CA-07: atendido
- CA-20: atendido

## Achados

### Limites (item 5): um e2e que existia foi apagado, e o que ele afirmava continua valendo no shell. Afeta o CA-01.

**Esperado.** O briefing diz que os testes que já existiam continuam no diff, sem pular nem afirmar menos. O contrato (Helpers de e2e) diz que `header(page)` passa a apontar para o sidebar e que "os e2e que já existem continuam a usá-lo". Para esta linha, o plano (passo 8) pede: "o link **Organizações** do cabeçalho vira a checagem equivalente no shell. Se a linha só testava o cabeçalho, ela sai, e o motivo vai no retorno."

**Observado.** O commit `2714318` apaga de `apps/web/test/e2e/organizations-list.e2e-spec.ts` o teste `CA-01: the header links to the organizations`:

```ts
test('CA-01: the header links to the organizations', async ({ page }) => {
  await signIn(page);
  await page.goto('/');
  await expect(
    header(page).getByRole('link', { name: 'Organizações' }),
  ).toHaveAttribute('href', '/organizations');
});
```

Ele não testava só o cabeçalho, que deixou de existir. Testava o link **Organizações** do `UserMenu`, e esse link continua no sidebar desta unidade (`apps/web/src/features/auth/user-menu/user-menu.tsx:43`, no rodapé do sidebar; veja o print do CA-01 em `evidence/CA-01.md`). Com `header = sidebar`, o teste passaria do jeito que estava. Conferi isso no `HEAD`: com a sessão de ana, `/` tem um único `[data-sidebar="sidebar"] >> link "Organizações"`, com `href="/organizations"`. Então havia uma checagem equivalente no shell, e a exceção do plano para apagar a linha não se aplica. O retorno do implementador diz só "teste de header removido em organizations-list", sem o motivo que o plano pede.

**Correção.** Devolva o teste a `organizations-list.e2e-spec.ts`, com `header` (agora o sidebar) ou com `sidebar`, e importe o helper de novo. O resto do arquivo não muda. Quando a `03` tirar o link do menu da conta, ela troca a checagem pela equivalente do shell dela.

**Por que é o CA-01.** O teste apagado afirma o que o shell de uma página com sessão oferece além da navegação principal. Dos cinco cenários, o CA-01 ("Página com sessão abre no shell", o que o sidebar mostra) é o que mais se aproxima. Os demais cenários não dependem dele.

## Observações de convenção

Nada abaixo reprova.

- **Sem JavaScript, a navegação mostra o fallback do `<Suspense>`.** Conferido no `HEAD`: `/tasks` com sessão e JS desligado. Organização aponta para `/organizations`, mesmo com organização ativa, e nenhum item tem `aria-current`. O conteúdo resolvido fica no `<div hidden>` do streaming. Os links são de verdade e funcionam, como o Limite pede, e o plano previu esse fallback. Mesmo assim, sem JS o CA-03 leva à lista e não à organização ativa.
- **`apps/web/src/hooks/use-mobile.ts`** foi reescrito depois do CLI do shadcn (`useSyncExternalStore` no lugar do efeito), por causa da regra `react-hooks/set-state-in-effect`. Um comentário no arquivo registra isso. Um `shadcn add ... --overwrite` futuro desfaz a mudança e o lint volta a falhar.
- **`avatar`** entrou pelo CLI sem uma tela que o use ainda (`docs/web/reference/componentes.md` pede "só quando uma tela o usa"). O contrato manda instalá-lo para a `02` e a `03`, então vale o contrato.
- **O e2e do CA-01** afirma `sidebar(page).toContainText('Acme')`, e não especificamente o topo do sidebar. A checagem manual confirmou que `[data-sidebar="header"]` mostra "Acme" (`evidence/CA-01.md`, execução 2).
- **O axe da 404** roda com sessão, e o plano pedia sem sessão. O teste explica: sem sessão, o proxy manda um caminho desconhecido para o login. É um desvio justificado.
- **`sign-up.e2e-spec.ts`, "the header leads to it"**, virou `page.goto('/register')`, como o plano manda. Ainda assim, o link **Criar conta** continua no sidebar de `/` sem sessão, e a checagem pelo `header` também passaria.
- **Os tokens** de `globals.css` batem com `design/tokens.md`. Conferi a conversão de hex para OKLCH em 11 valores de Light e Dark.
- **Checks rodados no `HEAD` `2714318`, todos com saída 0:**
  - `pnpm lint`, com `turbo --force` para lint, check-types e lint:arch, e o Prettier em seguida
  - `pnpm build --force`
  - `pnpm test --force`: api 97, web 509
  - `pnpm test:int`: 61
  - `pnpm test:e2e`: api 172, web 240
