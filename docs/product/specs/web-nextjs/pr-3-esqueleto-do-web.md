# PR 3: esqueleto do web

Parte da [spec do web](README.md) (decisões 1 a 18, 20 e 21). Cria o app Next.js 16.5 em `apps/web`. Ele tem uma página inicial e uma página de health que lê a API pelo servidor, com tipos gerados do documento OpenAPI versionado do [PR 2](pr-2-documento-openapi-versionado.md). Entram também os checks, os testes, as instruções do agente e a documentação do app. A imagem Docker e as mudanças de CI que não são necessárias para este PR passar ficam no [PR 4](pr-4-imagem-e-ci-do-web.md).

Título: `feat(web): add the Next.js app skeleton`. O [ADR 0018](../../../adr/0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md) passa a `accepted` neste PR.

Antes de abrir o PR, confira `npm view next version`: a versão de segurança marcada para 2026-12-15 é patch da 16.5 e substitui a 16.5.1.

## Mudanças

### Criação do app

- **Ponto de partida:** `pnpm dlx create-next-app@16.5 apps/web` com TypeScript, ESLint, Tailwind, App Router, `src/`, alias `@/*` e sem React Compiler. Confira os nomes das flags no `--help` da versão. O que o gerador cria e esta spec não pede sai: a página de exemplo, os SVGs de `public/` e o README.
- **`apps/web/package.json`:**
  - `"name": "web"`, `"private": true`, `"type": "module"` e `engines.node` igual ao da API;
  - **dependências:** `next` e `eslint-config-next` na mesma versão, `react` e `react-dom`, `server-only`, `zod` na mesma major da API e `openapi-fetch` com **versão exata**;
  - **dependências de desenvolvimento:** `openapi-typescript` com versão exata, `typescript`, `@types/*`, `eslint`, `eslint-config-prettier`, `tailwindcss` 4 e `@tailwindcss/postcss`, `vitest` na versão da API, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@playwright/test` e `dependency-cruiser` na versão da API.
- **Scripts do `apps/web/package.json`:**

  | Script | Comando |
  |---|---|
  | `dev` | `next dev` |
  | `build` | `next build` |
  | `start` | `next start` |
  | `lint` | `eslint .` |
  | `check-types` | `next typegen && tsc --noEmit` |
  | `lint:arch` | `depcruise src test` |
  | `test` | `vitest run` |
  | `test:watch` | `vitest` |
  | `test:e2e` | `playwright test` |
  | `generate` | `openapi-typescript ../api/openapi.json --output src/lib/api/schema.d.ts` |

- **`apps/web/next.config.ts`:**
  - `cacheComponents: true`, `partialPrefetching: true` e `typedRoutes: true`;
  - `experimental.agentUpgrade: false` e `experimental.agentFeedback: false`;
  - `agentRules` no padrão (ligado).

  O `output: 'standalone'` entra no PR 4.
- **`apps/web/.env.example`:** `API_URL=http://localhost:4000`, com um comentário dizendo que o arquivo local é o `.env.local`.

### Estrutura e código

- **`src/app/`, só arquivos especiais:**
  - `layout.tsx`, com `<html lang="pt-BR">`, o título do template e os estilos globais;
  - `page.tsx`, a página inicial: título, uma frase sobre o template e um `<Link href="/health">`;
  - `health/page.tsx`: o título fixo e `<Suspense fallback={...}>` em volta de `<HealthStatus />`;
  - `error.tsx` e `not-found.tsx`, em pt-BR;
  - `globals.css`, com o Tailwind.
- **`src/features/health/`:**
  - `get-health.ts`: chama `GET /health` e `GET /ready` pelo cliente da API, com timeout de 2 s em cada chamada, e devolve `{ api: 'up' | 'down', database: 'up' | 'down' | 'unknown' }`. A API fora do ar dá `api: 'down'`, e o `/ready` com 503 dá `database: 'down'`. Nenhuma exceção chega à página;
  - `health-status.tsx`: Server Component assíncrono que chama `getHealth()` e renderiza a view;
  - `health-status-view.tsx`: componente síncrono que só recebe o resultado, para os testes de unidade;
  - testes de unidade ao lado (`*.test.ts(x)`).

  Sem arquivo barril: o `app/` importa os arquivos direto.
- **`src/components/`:** a pasta fica vazia, com um `.gitkeep`. Ela é documentada em `docs/web/reference/arquitetura.md`.
- **`src/lib/env.ts`:** `import 'server-only'`, schema Zod `{ API_URL: z.url({ protocol: /^https?$/ }) }` e `loadEnv()`, que valida uma vez por processo. Uma variável inválida lança um erro que nomeia a variável e o problema, no mesmo estilo do `env.schema.ts` da API.
- **`src/instrumentation.ts`:** `register()` chama `loadEnv()` quando `process.env.NEXT_RUNTIME === 'nodejs'`. Se ela rodar também no `next build`, a validação pula a fase de build (risco da [spec](README.md#riscos-e-verificações)).
- **`src/lib/api/client.ts`:** `import 'server-only'` e `createClient<paths>({ baseUrl: loadEnv().API_URL })`, do `openapi-fetch`. É o único lugar que conhece a URL da API.
- **`src/lib/api/schema.d.ts`:** gerado pelo `generate`, versionado e fora do ESLint e do Prettier.

### Regras de arquitetura

`apps/web/.dependency-cruiser.cjs`, com as regras como erro e sem baseline, como na API:

- **Ninguém importa de `src/app/`.**
- **Uma feature não importa outra.**
- **`src/components/` não importa de `features/` nem de `app/`.**
- **`src/lib/` não importa de `features/`, `components/` nem `app/`.**
- **O cliente da API (`src/lib/api/`) só é importado por `src/features/`.** A página não chama a API direto.
- **O código de teste (`test/`, `*.test.ts(x)` e as configurações do Vitest e do Playwright) fica fora das regras de direção.**

O `server-only` cobre o que o dependency-cruiser não vê: importar `lib/env` ou `lib/api` de um arquivo `'use client'` quebra o build.

### Lint e formatação

- **`apps/web/eslint.config.mjs`:**
  - `eslint-config-next/core-web-vitals`, `eslint-config-next/typescript` e, por último, `eslint-config-prettier`;
  - ignora `.next/`, `src/lib/api/schema.d.ts` e `playwright-report/`;
  - as regras do React Compiler do `eslint-plugin-react-hooks` ficam ativas, como vêm no `eslint-config-next`.
- **`.prettierignore` da raiz:** `apps/web/.next`, `apps/web/src/lib/api/schema.d.ts`, `apps/web/next-env.d.ts`, `apps/web/playwright-report` e `apps/web/test-results`.
- **`.gitignore`:** `.next/`, `next-env.d.ts`, `playwright-report/`, `test-results/` e `.env*.local`.

### Testes

- **`apps/web/vitest.config.ts`:** ambiente `jsdom` e o plugin React, com os arquivos `src/**/*.test.ts(x)`, seguindo o [guia do Next](https://nextjs.org/docs/app/guides/testing/vitest).
- **`apps/web/test/fake-api.ts`:** servidor `node:http` que responde `/health` e `/ready` com os corpos dos schemas da API. Um endpoint de controle, `POST /__state`, troca o estado (`ok`, `database-down` ou `offline`, em que o socket fecha sem responder) para cada teste.
- **`apps/web/playwright.config.ts`:**
  - **`webServer` com dois processos:** a API falsa numa porta fixa de teste, e `next start` numa porta de teste com `API_URL` apontando para ela;
  - **navegador:** só Chromium;
  - **`next build`:** fica fora do `webServer`, porque a task `test:e2e` do web depende de `build` no turbo.
- **`apps/web/test/e2e/health.e2e.ts`:**
  - a página inicial abre e o link leva a `/health`;
  - com `ok`, a página mostra a API e o banco no ar;
  - com `database-down`, mostra o banco fora do ar;
  - com `offline`, mostra a API indisponível, e a resposta da página é 200, não 500.
- **Testes de unidade:**
  - `health-status-view` renderiza cada estado;
  - `env.ts` aceita uma URL http(s) e recusa vazio, outro protocolo e texto solto;
  - `get-health.ts` contra a API falsa, nos três estados.

### Turborepo e CI

- **`apps/web/turbo.json` (novo):**
  - `"extends": ["//"]`;
  - **`build`:** `outputs` `[".next/**", "!.next/cache/**", "!.next/dev/**"]`;
  - **`generate`:** `dependsOn: ["api#openapi"]`, `inputs: ["$TURBO_ROOT$/apps/api/openapi.json"]` e `outputs: ["src/lib/api/schema.d.ts"]`;
  - **`test:e2e`:** `dependsOn: ["build"]`.
- **`turbo.json` da raiz:** a task `generate`. As tasks que já existem não mudam: `check-types`, `build` e os testes leem o `schema.d.ts` versionado e não dependem de `generate`.
- **`package.json` da raiz:**
  - script `web:dev`: `pnpm --filter web dev`;
  - script `generate`: `turbo run generate`.

  O `pnpm dev` já pega o `dev` do web.
- **`.github/workflows/ci.yml`:**
  - o passo "OpenAPI document is up to date", do PR 2, passa a rodar `pnpm turbo run openapi generate` e a conferir com `git diff --exit-code` também o `apps/web/src/lib/api/schema.d.ts`;
  - no job `test`, a camada `e2e` instala o Chromium do Playwright (`pnpm --filter web exec playwright install --with-deps chromium`) antes do `turbo run test:e2e`, com cache de `~/.cache/ms-playwright` pela versão do Playwright.

### Agentes

- **`apps/web/AGENTS.md`:**
  - o que é o app, os comandos e as fontes de consulta, na ordem da decisão 18 da spec;
  - **as regras do app:**
    - a API só se chama do servidor, por uma feature;
    - nada que dependa de cookie ou da API entra em `'use cache'`;
    - componente dinâmico fica dentro de `<Suspense>`;
    - depois de mudar a API, rode `pnpm openapi generate`;
    - rota nova é `page.tsx` em `src/app/`, e a lógica fica em `src/features/`;
  - links para `docs/web/`;
  - o bloco `nextjs-agent-rules`, que o `next dev` grava, versionado como vier.
- **`apps/web/CLAUDE.md`:** `@AGENTS.md`.
- **`apps/web/.claude/skills/`:** as skills first-party do repositório vercel/next.js que servem a um app self-hosted. Pelo menos `next-dev-loop` e `next-cache-components-adoption`, depois de conferir a lista e o instalador. O `skills-lock.json` da raiz é atualizado.
- **`.mcp.json` (novo, na raiz):** servidor `next-devtools` com `pnpm dlx next-devtools-mcp@<versão exata>`.
- **`AGENTS.md` da raiz:**
  - **tabela de apps:** a linha do `web`;
  - **Comandos:** o `pnpm dev` com os dois apps, o `pnpm web:dev` e o `pnpm generate`;
  - **Fontes de consulta:** uma frase que manda a tarefa no web para as fontes de `apps/web/AGENTS.md`;
  - **Documentação:** a linha de `docs/web/`.

### Documentação

- **`docs/web/`:**

  | Pasta | Documentos | Conteúdo |
  |---|---|---|
  | `tutorials/` | `conhecer-o-web.md` | Subir API e web, abrir a página de health, derrubar a API e ver o estado mudar |
  | `how-to/` | `chamar-uma-rota-da-api.md` | Regenerar, chamar numa feature e tratar o problema RFC 9457 |
  | `how-to/` | `criar-uma-pagina.md` | |
  | `how-to/` | `adicionar-variavel-de-ambiente.md` | Só de servidor, no `env.ts`, no `.env.example` e, se o build a ler, no `env` do turbo |
  | `reference/` | `arquitetura.md` | Pastas, regras do dependency-cruiser, `server-only`, regras de Cache Components e antipatterns |
  | `reference/` | `configuracao.md` | `API_URL`, porta e flags do `next.config.ts` |
  | `reference/` | `cliente-da-api.md` | |
  | `reference/` | `testes.md` | Unidade, e2e, API falsa e o que o Vitest não cobre |
  | `explanation/` | `por-que-o-web-so-chama-a-api-do-servidor.md` | |

- **`docs/reference/monorepo.md`:** o layout com o `web`, a tabela de tasks com a coluna do web, `generate`, a porta 3000 na seção "Portas", o ambiente (`API_URL` é lida em runtime e não entra no `env` do turbo) e o cache (`.next/`).
- **`docs/reference/entrega.md`:** o Playwright na camada e2e e a checagem dos tipos gerados.
- **`docs/explanation/desenvolvimento-com-ia.md`:** as fontes e as skills do web, o bloco gerenciado e o MCP.
- **`README.md`:** o início rápido com o web em `http://localhost:3000`.
- **`CONTRIBUTING.md`:** os escopos `web` (o app inteiro, a configuração e as dependências dele) e `web/<área>` (uma pasta de `src/features/` ou de `src/lib/`).
- **`docs/glossario.md`:** os termos e as revisões do PR 3 da [spec](README.md#termos-do-glossário), com a revisão de "aplicação" fora de `docs/api/`.
- **ADR 0018:** `accepted`, com o índice regenerado.
- **`docs/CHANGELOG.md`:** entrada.

## Critérios de aceite

**Funcionamento**

- [ ] Num clone limpo, `pnpm install --frozen-lockfile` e depois `pnpm dev` sobem a API na 4000 e o web na 3000.
- [ ] `http://localhost:3000` mostra a página inicial, e o link leva a `/health`.
- [ ] Com API e banco no ar, `/health` mostra a API e o banco no ar.
- [ ] Com o PostgreSQL parado, `/health` mostra o banco fora do ar.
- [ ] Com a API parada, `/health` mostra a API indisponível, com status 200, e o log do web não tem erro não tratado.
- [ ] Sem `API_URL`, ou com `API_URL=ftp://x`, o `next start` termina com código diferente de 0 e uma mensagem que nomeia `API_URL`.
- [ ] `pnpm turbo run build --filter=web` passa sem `apps/web/.env.local`.
- [ ] Na saída do `next build`, `/` aparece estática e `/health` com pré-renderização parcial.
- [ ] O bundle do navegador (`.next/static`) não contém a `API_URL` nem o texto `localhost:4000`.

**Checks**

- [ ] `pnpm lint` roda, nos dois apps, o lint de cada um (ESLint no web, oxlint na API), o `check-types` e o `lint:arch`, e passa.
- [ ] Um `<Link href="/nao-existe">` faz o `check-types` falhar (conferido localmente e revertido).
- [ ] Um import de `src/features/health/` dentro de outra feature, ou de `src/lib/api/` dentro de `src/app/`, faz o `lint:arch` falhar (conferido localmente e revertido).
- [ ] Um import de `src/lib/api/client.ts` num arquivo `'use client'` faz o `next build` falhar (conferido localmente e revertido).
- [ ] `pnpm test` roda os testes de unidade dos dois apps. Os do web cobrem `health-status-view`, `env.ts` e `get-health.ts`.
- [ ] `pnpm test:e2e` roda os e2e dos dois apps. Os do web passam sem Docker e cobrem os estados `ok`, `database-down` e `offline`.
- [ ] `pnpm turbo run openapi generate` não altera arquivo nenhum, e o passo do CI confere `openapi.json` e `schema.d.ts`.
- [ ] Mudar uma rota da API sem rodar `generate` faz o passo do CI falhar (conferido localmente).

**Agentes e documentação**

- [ ] O `apps/web/AGENTS.md` tem o bloco `nextjs-agent-rules`, e rodar `pnpm web:dev` depois do commit não deixa diff nele.
- [ ] Uma sessão do Claude Code que toca `apps/web/` carrega o `apps/web/AGENTS.md` e as skills do Next, e não as do Nest.
- [ ] Com `pnpm web:dev` rodando, o MCP `next-devtools` do `.mcp.json` lista as rotas `/` e `/health`.
- [ ] `docs/web/` tem os documentos listados, e `pnpm lint:docs` passa.
- [ ] O glossário tem Web, Cliente da API e Navegador, e os verbetes App e Aplicação revistos. Fora de `docs/api/`, `docs/product/`, `docs/adr/` e do CHANGELOG, nenhum documento usa "aplicação" como sinônimo da API.
- [ ] O ADR 0018 está `accepted`, e a auditoria dos ADRs sai sem erro.
- [ ] `pnpm lint`, `pnpm lint:docs`, `pnpm build`, `pnpm test`, `pnpm test:int` e `pnpm test:e2e` passam.
