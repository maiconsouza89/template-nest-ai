# Testes do web

Referência das duas camadas de teste do web, da API falsa que as duas usam e do que cada ferramenta não cobre. Os nomes dos arquivos seguem os da API.

| Camada | Arquivos | Ferramenta | Comando da raiz | Precisa de |
|---|---|---|---|---|
| Unidade | `src/**/*.spec.ts` e `src/**/*.spec.tsx`, ao lado do código | Vitest e Testing Library | `pnpm test` | nada |
| e2e | `test/e2e/*.e2e-spec.ts` | Playwright, no Chromium | `pnpm test:e2e` | o navegador do Playwright |

Nenhuma das duas usa Docker, banco ou a API de verdade.

## Unidade

O `apps/web/vitest.config.ts` tem dois projetos, separados pela extensão do arquivo:

| Projeto | Arquivos | Ambiente | Para quê |
|---|---|---|---|
| `node` | `src/**/*.spec.ts` | Node.js | Funções: `env.ts` e as que chamam a API, como `get-health.ts`. |
| `jsdom` | `src/**/*.spec.tsx` | jsdom | Componentes síncronos, com o Testing Library. |

- `globals: true`, como na API: `describe`, `it`, `expect` e `vi` não são importados. É também o que faz o Testing Library desmontar os componentes entre os testes.
- O alias `@/` vem do `tsconfig.json`, por `resolve.tsconfigPaths`.
- **`server-only`:** o pacote lança erro quando importado fora do servidor do Next. O `vitest.config.ts` troca o import por `apps/web/test/server-only.ts`, um módulo vazio, para os testes de `env.ts` e das features poderem importar o código de servidor.
- Uma função que chama a API é testada contra a API falsa, e não com um mock do cliente: o teste sobe a API falsa numa porta livre e aponta a `API_URL` para ela, antes da primeira chamada.

Outros comandos:

```bash
pnpm --filter web test:watch                      # em watch
pnpm --filter web test src/lib/env.spec.ts        # um arquivo
pnpm --filter web exec vitest run --project jsdom # um projeto
```

### O que o Vitest não cobre

O Vitest não renderiza Server Components assíncronos. Por isso a feature separa o componente em dois: o assíncrono, que chama a API (`health-status.tsx`), só é coberto pelo e2e, e o síncrono, que só recebe o resultado (`health-status-view.tsx`), tem teste de unidade.

## e2e

Os e2e rodam num navegador o servidor standalone do web, o mesmo que a imagem de produção roda, contra a API falsa.

Antes da primeira execução, instale o navegador, uma vez:

```bash
pnpm --filter web exec playwright install --only-shell chromium
```

No Linux, acrescente `--with-deps` para instalar também as bibliotecas do sistema, o que pede `sudo`.

O `apps/web/playwright.config.ts`:

| Opção | Valor | Por quê |
|---|---|---|
| `testDir`, `testMatch` | `test/e2e`, `**/*.e2e-spec.ts` | O padrão do Playwright só encontra `*.spec.*` e `*.test.*`. |
| `webServer` | Dois processos: `node test/fake-api.ts` na porta 4901 e, na 3901, `pnpm run prepare:standalone && node .next/standalone/apps/web/server.js`, com `API_URL` apontando para a API falsa | O teste não depende da API de verdade nem de Docker, e exercita o artefato da imagem. |
| `reuseExistingServer` | Ligado fora do CI | Um servidor já de pé nessas portas é reaproveitado. |
| `use.baseURL` | `http://localhost:3901` | São dois servidores: o endereço do web fica explícito. |
| `projects` | Só Chromium | |
| `workers` | 1 no CI | Como a documentação do Playwright recomenda. |

- **`prepare:standalone`:** o `next build` não põe o `.next/static` nem o `public` dentro da saída standalone. O script `apps/web/scripts/prepare-standalone.mjs` os copia para `.next/standalone/apps/web/`, os mesmos passos do `apps/web/Dockerfile`. Assim um erro nessa cópia aparece no e2e de todo pull request, e não só na tag. Com `output: 'standalone'`, o `next start` ainda funciona, mas avisa que não é o servidor certo.
- O `next build` não está no `webServer`: a task `test:e2e` do web depende da `build` no turbo. Ao rodar o Playwright direto (`pnpm --filter web test:e2e`), rode `pnpm build` antes.
- Os testes de um arquivo dividem a API falsa e rodam em série (`test.describe.configure({ mode: 'serial' })`). Cada teste define o estado de que precisa antes de abrir a página.
- **Seletores visíveis:** com Cache Components, a página anterior continua no DOM, escondida, depois de uma navegação no navegador. Um seletor de texto pode casar com as duas: filtre por visibilidade, como o `visibleText()` de `health.e2e-spec.ts`.

## API falsa

`apps/web/test/fake-api.ts` é um servidor `node:http` que responde `/health` e `/ready` com os corpos dos schemas da API.

| Estado | Comportamento |
|---|---|
| `ok` | As duas rotas respondem 200. |
| `database-down` | `/ready` responde o problema 503 da API; `/health` responde 200. |
| `offline` | O socket fecha sem resposta, como com a API fora do ar. |

- **Num teste de unidade:** `startFakeApi()` sobe o servidor numa porta livre e devolve `url`, `setState(estado)` e `close()`.
- **Como processo** (`node test/fake-api.ts`): escuta na porta de `PORT` e, se `HOST` estiver definida, nesse endereço; o padrão é `127.0.0.1`.
- **Num e2e:** o Playwright sobe o arquivo como processo. O teste troca o estado com `POST /__state` e o corpo `{ "state": "<estado>" }`, no endereço de `FAKE_API_URL`.
- Uma rota nova da API que o web passa a chamar ganha a sua resposta aqui, com o corpo do schema da API. O contrato em si não é testado contra a API falsa: quem o garante são os tipos gerados e o check do documento no CI.

## Imagem

O teste de fumaça da imagem de produção, `apps/web/test/image/smoke.sh`, usa a mesma API falsa, num container. Veja [Entrega](../../reference/entrega.md#teste-de-fumaça-do-web).

## No CI

A camada `e2e` do job `Test` instala o Chromium do Playwright antes de rodar `pnpm turbo run test:e2e`, que cobre os e2e dos dois apps. Veja [Entrega](../../reference/entrega.md#jobs).
