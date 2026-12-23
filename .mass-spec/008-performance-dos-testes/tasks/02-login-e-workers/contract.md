# Contrato de 02-login-e-workers

## Expõe

### Entrar pelo atalho: `signIn(page, conta)` em `apps/web/test/e2e/support.ts`

O mesmo nome e os mesmos argumentos de hoje. Abre a sessão na API falsa e grava os cookies da sessão e da organização ativa, a mais antiga da conta. No fim, a página está numa rota do shell, com o email da conta no menu lateral.

```ts
await signIn(page); // ana@example.com
await signIn(page, BIA);
await page.goto('/tasks');
```

### Entrar pelo formulário: `signInWithForm(page, conta)` em `apps/web/test/e2e/support.ts`

O que o `signIn` faz hoje: preenche o formulário de login e, numa conta de várias organizações, escolhe a mais antiga no diálogo.

```ts
await page.goto('/login?next=%2Ftasks');
await signInWithForm(page, ANA);
await expect(page).toHaveURL('/tasks');
```

### Variáveis da execução local

| Variável | Padrão | O que dá |
|---|---|---|
| `E2E_WORKERS` | 3; no CI, sempre 1 | O número de workers |
| `E2E_WEB_PORT` | 3901 | A primeira porta do web; o worker seguinte usa a seguinte |
| `E2E_FAKE_API_PORT` | 4901 | A primeira porta da API falsa, do mesmo jeito |

```bash
E2E_WORKERS=1 E2E_WEB_PORT=3911 E2E_FAKE_API_PORT=4911 pnpm test:e2e
```

## Consome

- `01-shards`, Jobs do e2e no CI: a configuração do Playwright continua aceitando a parte de cada job.
