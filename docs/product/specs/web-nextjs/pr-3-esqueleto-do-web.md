# PR 3: esqueleto do web

Parte da [spec do web](README.md) (decisões 1 a 18, 20, 21 e 23). Cria o app Next.js 16.5 em `apps/web`. Ele tem uma página inicial e uma página de health que lê a API pelo servidor, com tipos gerados do documento OpenAPI versionado do [PR 2](pr-2-documento-openapi-versionado.md). Entram também os checks, os testes, as instruções do agente e a documentação do app. A imagem Docker e as mudanças de CI que não são necessárias para este PR passar ficam no [PR 4](pr-4-imagem-e-ci-do-web.md).

Título: `feat(web): add the Next.js app skeleton`. O [ADR 0018](../../../adr/0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md) passa a `accepted` neste PR.

Antes de abrir o PR, confira `npm view next version`: a versão de segurança marcada para 2026-12-15 sai na linha 16.5.x e substitui a 16.5.1.

## Mudanças

### Criação do app

- **Ponto de partida:**

  ```bash
  pnpm dlx create-next-app@16.5 apps/web --ts --eslint --tailwind --app --src-dir \
    --import-alias "@/*" --no-react-compiler --no-agent-feedback --use-pnpm --skip-install
  ```

  Confira os nomes das flags no `--help` da versão. Sem flag, o gerador já liga o Cache Components, o `partialPrefetching` e o `AGENTS.md`.

  O que o gerador cria e esta spec não pede sai:
  - a página de exemplo, os SVGs de `public/` e o README;
  - o `apps/web/pnpm-workspace.yaml`, que o pnpm ignora dentro de um workspace. As entradas de `allowBuilds` dele (`sharp` e `unrs-resolver`, ambos `false`) vão para o `pnpm-workspace.yaml` da raiz;
  - o campo `packageManager` do `package.json`: a versão do pnpm vem do `devEngines` da raiz.

  O gerador escreve `typescript: "^5"` e `@types/node: "^20"`, que são trocados pelas versões da lista abaixo.
- **`apps/web/package.json`:**
  - `"name": "web"`, `"private": true`, `"type": "module"` e `engines.node` igual ao da API;
  - **dependências:** `next`, `react` e `react-dom`, `server-only`, `zod` na mesma major da API e `openapi-fetch` com **versão exata**;
  - **dependências de desenvolvimento:**
    - `eslint-config-next` na mesma versão do `next`, `eslint`, `eslint-config-prettier`;
    - `typescript` na mesma versão da API (`~6.0.3`), `@types/node` na versão da API, `@types/react` e `@types/react-dom`;
    - `tailwindcss` 4 e `@tailwindcss/turbopack`;
    - `openapi-typescript` com versão exata;
    - `vitest` na versão da API, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react` e `@testing-library/dom`;
    - `@playwright/test`;
    - `dependency-cruiser` na versão da API.

  O TypeScript fica na 6.0 porque o `eslint-config-next` e o typescript-eslint aceitam só `<6.1.0`, o dependency-cruiser exclui a 7.0 e o openapi-typescript quebra na 7 (decisão 2).
- **`pnpm-workspace.yaml` da raiz:** além do `allowBuilds` do gerador, `peerDependencyRules.allowedVersions` com `openapi-typescript>typescript: '6'`. O openapi-typescript 7.13 declara `typescript ^5.x` e não terá versão nova (decisão 5); ele funciona com o TypeScript 6.0.3, conferido em 2026-12-07.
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
  - `cacheComponents: true`, `partialPrefetching: true` e `typedRoutes: true`, todas chaves de topo;
  - `turbopack.rules` com o loader `@tailwindcss/turbopack` para `*.css`, como o gerador escreve;
  - `experimental.agentUpgrade: false` e `experimental.agentFeedback: false`;
  - `agentRules` no padrão (ligado).

  O `output: 'standalone'` entra no PR 4.
- **`apps/web/.env.example`:** `API_URL=http://localhost:4000`, com um comentário dizendo que o arquivo local é o `.env.local`.

### Estrutura e código

- **`src/app/`, só arquivos especiais:**
  - `layout.tsx`, com `<html lang="pt-BR">`, o título do template e os estilos globais;
  - `page.tsx`, a página inicial: título, uma frase sobre o template e um `<Link href="/health">`;
  - `health/page.tsx`: o título fixo e `<Suspense fallback={...}>` em volta de `<HealthStatus />`;
  - `error.tsx`, Client Component (`'use client'`) em pt-BR, com um botão que chama `retry()`, a forma estável desde o Next 16.3. O `global-error.tsx` fica de fora: a [documentação](https://nextjs.org/docs/app/getting-started/error-handling) o trata como raro;
  - `not-found.tsx`, em pt-BR;
  - `globals.css`, com `@import "tailwindcss"`.
- **`src/features/health/`:**
  - `get-health.ts`: chama `GET /health` e `GET /ready` pelo cliente da API, com `signal: AbortSignal.timeout(2000)` em cada chamada, e devolve `{ api: 'up' | 'down', database: 'up' | 'down' | 'unknown' }`. Cada chamada fica num `try/catch`: o openapi-fetch devolve as respostas 4xx e 5xx em `error`, mas **lança** exceção em conexão recusada e em timeout. A API fora do ar dá `api: 'down'`, e o `/ready` com 503 dá `database: 'down'`. Nenhuma exceção chega à página;
  - `health-status.tsx`: Server Component assíncrono que chama **`await connection()`** (de `next/server`) e depois `getHealth()`, e renderiza a view. O `connection()` vem antes de qualquer leitura do ambiente ou da API: sem ele, o `try/catch` engole o erro de ambiente durante o build, e a página sai estática com "API fora do ar" gravado no HTML (verificado em 2026-12-07);
  - `health-status-view.tsx`: componente síncrono que só recebe o resultado, para os testes de unidade;
  - testes de unidade ao lado (`*.spec.ts(x)`).

  O `connection()` fica no componente, e não no `get-health.ts`, que continua testável no Vitest. Sem arquivo barril: o `app/` importa os arquivos direto.
- **`src/components/`:** a pasta fica vazia, com um `.gitkeep`. Ela é documentada em `docs/web/reference/arquitetura.md`.
- **`src/lib/env.ts`:** `import 'server-only'`, schema Zod `{ API_URL: z.url({ protocol: /^https?$/, hostname: /.+/ }) }` e `loadEnv()`, que valida uma vez por processo. Uma variável inválida lança um erro que nomeia a variável e o problema, no mesmo estilo do `env.schema.ts` da API. Não use `z.httpUrl()`, que recusa `localhost` e `api:4000`.
- **`src/instrumentation.ts`:** `register()`, quando `process.env.NEXT_RUNTIME === 'nodejs'`, chama `loadEnv()` dentro de um `try/catch` que escreve a mensagem e chama `process.exit(1)`. Um erro lançado na `register()` não encerra o servidor: ele vai para o log, e o servidor segue respondendo 500 (verificado com o Next 16.5.1, no `next start` e no standalone). A `register()` não roda no `next build`.
- **`src/lib/api/client.ts`:** `import 'server-only'` e `getApiClient()`, que cria o cliente com `createClient<paths>({ baseUrl: loadEnv().API_URL })`, do `openapi-fetch`, na primeira chamada e o guarda. É o único lugar que conhece a URL da API.
  - **Nada no topo do módulo lê o ambiente:** o `next build` carrega os módulos das páginas, e um `loadEnv()` no topo quebra o build sem `API_URL`.
  - **Sem `client.use()`:** com um middleware registrado, o openapi-fetch chama `Math.random()`, o que quebra a pré-renderização com Cache Components ([issue #2486](https://github.com/openapi-ts/openapi-typescript/issues/2486)). O `Authorization` e o refresh entram, na autenticação, por um `fetch` próprio passado em `createClient({ fetch })`.
- **`src/lib/api/schema.d.ts`:** gerado pelo `generate`, versionado e fora do ESLint e do Prettier.

### Regras de arquitetura

`apps/web/.dependency-cruiser.cjs`, com as regras como erro e sem baseline, como na API. O bloco `options` é o da API (`tsConfig`, `tsPreCompilationDeps`, `exportsFields` e `conditionNames`), que resolve o alias `@/*`. O `next/*` e o `server-only` resolvem como pacotes npm.

- **Ninguém importa de `src/app/`.**
- **Uma feature não importa outra.**
- **`src/components/` não importa de `features/` nem de `app/`.**
- **`src/lib/` não importa de `features/`, `components/` nem `app/`.**
- **O cliente da API (`src/lib/api/`) só é importado por `src/features/`.** A página não chama a API direto.
- **O código de teste (`test/`, `*.spec.ts(x)` e as configurações do Vitest e do Playwright) fica fora das regras de direção**, marcado como código de teste, como na API.

O `server-only` cobre o que o dependency-cruiser não vê: importar `lib/env` ou `lib/api` de um arquivo `'use client'` quebra o build (verificado: "You're importing a module that depends on "server-only" into a React Client Component module").

### Lint e formatação

- **`apps/web/eslint.config.mjs`**, como o gerador escreve, com `defineConfig` e `globalIgnores` de `eslint/config`:
  - `eslint-config-next/core-web-vitals`, `eslint-config-next/typescript` e, por último, `eslint-config-prettier/flat`, que é o import que a [documentação do Next](https://nextjs.org/docs/app/api-reference/config/eslint) mostra;
  - ignora `.next/`, `src/lib/api/schema.d.ts`, `playwright-report/` e `test-results/`;
  - as regras do React Compiler do `eslint-plugin-react-hooks` ficam ativas, como vêm no `eslint-config-next`.

  Com o ESLint 10, o pnpm avisa que os plugins react, import e jsx-a11y ainda não o declaram como peer. A documentação do Next diz que suporta o 10, e o `eslint-config-next` os adapta com `fixupPluginRules`.
- **`.prettierignore` da raiz:** `apps/web/.next`, `apps/web/src/lib/api/schema.d.ts`, `apps/web/next-env.d.ts`, `apps/web/playwright-report` e `apps/web/test-results`.
- **`.gitignore`:** `.next/`, `next-env.d.ts`, `playwright-report/`, `test-results/` e `.env*.local`.

### Testes

Os nomes seguem os da API (decisão 12): `*.spec.ts(x)` ao lado do código e `test/e2e/*.e2e-spec.ts`.

- **`apps/web/vitest.config.ts`**, a partir do [guia do Next](https://nextjs.org/docs/app/guides/testing/vitest), com estas diferenças:
  - `resolve: { tsconfigPaths: true }`, do Vite 8, como na API, no lugar do `vite-tsconfig-paths` do guia;
  - `resolve.alias` de `server-only` para `test/server-only.ts`, um módulo vazio. Sem ele, os testes de `env.ts` e `get-health.ts` quebram ao importar: o `server-only` lança erro fora do servidor do Next. O alias não usa a condição `react-server`, que trocaria também o React pela versão de servidor;
  - `globals: true`, como na API, para o Testing Library desmontar os componentes entre os testes;
  - dois projetos, como as camadas da API: `node` para `src/**/*.spec.ts` (`env.ts` e `get-health.ts`) e `jsdom` para `src/**/*.spec.tsx`.
- **`apps/web/test/fake-api.ts`:** servidor `node:http` que responde `/health` e `/ready` com os corpos dos schemas da API. Um endpoint de controle, `POST /__state`, troca o estado (`ok`, `database-down` ou `offline`, em que o socket fecha sem responder) para cada teste.
- **`apps/web/playwright.config.ts`:**
  - `testDir: 'test/e2e'` e `testMatch: '**/*.e2e-spec.ts'`: o padrão do Playwright só encontra `*.spec.*` e `*.test.*`;
  - **`webServer` com dois processos:** a API falsa numa porta fixa de teste, e `next start` numa porta de teste com `API_URL` apontando para ela. Cada um com `url`, e não `port`, que está obsoleto, e `reuseExistingServer: !process.env.CI`;
  - `use.baseURL` explícito, porque são dois servidores;
  - `workers: process.env.CI ? 1 : undefined`, como na [documentação do Playwright](https://playwright.dev/docs/ci);
  - **navegador:** só Chromium;
  - **`next build`:** fica fora do `webServer`, porque a task `test:e2e` do web depende de `build` no turbo.
- **`apps/web/test/e2e/health.e2e-spec.ts`:**
  - a página inicial abre e o link leva a `/health`;
  - com `ok`, a página mostra a API e o banco no ar;
  - com `database-down`, mostra o banco fora do ar;
  - com `offline`, mostra a API indisponível, e a resposta da página é 200, não 500.

  Os seletores consideram a visibilidade: com Cache Components, a página anterior fica escondida no DOM depois de uma navegação no navegador ([guia do Playwright no Next](https://nextjs.org/docs/app/guides/testing/playwright)).
- **Testes de unidade:**
  - `health-status-view` renderiza cada estado;
  - `env.ts` aceita uma URL http(s), inclusive `http://localhost:4000` e `http://api:4000`, e recusa vazio, outro protocolo e texto solto;
  - `get-health.ts` contra a API falsa, nos três estados.

O Vitest não renderiza Server Components assíncronos ([guia](https://nextjs.org/docs/app/guides/testing/vitest)): o `HealthStatus` só é coberto pelo e2e.

### Turborepo e CI

- **`apps/web/turbo.json` (novo):**
  - `"extends": ["//"]`;
  - **`build`:** `outputs` `[".next/**", "!.next/cache/**", "!.next/dev/**"]`, como na [documentação do turbo](https://turborepo.dev/docs/reference/package-configurations);
  - **`generate`:** `dependsOn: ["api#openapi"]`, `inputs: ["$TURBO_ROOT$/apps/api/openapi.json"]` e `outputs: ["src/lib/api/schema.d.ts"]`. A task só existe no web e não vai para o `turbo.json` da raiz, pelo mesmo motivo da `openapi` (PR 2);
  - **`test:e2e`:** `dependsOn: ["build"]` e `passThroughEnv: ["$TURBO_EXTENDS$", "PLAYWRIGHT_*"]`, como no [guia do turbo para o Playwright](https://turborepo.dev/docs/guides/tools/playwright).
- **`turbo.json` da raiz:** não muda. `check-types`, `build` e os testes do web leem o `schema.d.ts` versionado e não dependem de `generate` (decisão 23).
- **`package.json` da raiz:**
  - script `web:dev`: `pnpm --filter web dev`;
  - script `generate`: `turbo run generate`, o comando que regrava o documento OpenAPI e os tipos do web;
  - o `lint:docs` passa a incluir o `apps/web/AGENTS.md`, ao lado do da API.

  O `pnpm dev` já pega o `dev` do web.
- **`.github/workflows/ci.yml`:**
  - o passo "OpenAPI document is up to date", do PR 2, passa a rodar `pnpm turbo run generate` e a conferir com `git diff --exit-code` o `apps/api/openapi.json` e o `apps/web/src/lib/api/schema.d.ts`. A mensagem de erro manda rodar `pnpm generate` e commitar;
  - no job `test`, a camada `e2e` instala o Chromium do Playwright antes do `turbo run test:e2e`: `pnpm --filter web exec playwright install --with-deps --only-shell chromium`. Sem cache dos navegadores: a [documentação do Playwright](https://playwright.dev/docs/ci) o desaconselha, porque restaurar o cache leva quase o mesmo tempo que baixar, e as dependências do sistema não entram em cache.

### Agentes

- **`apps/web/AGENTS.md`:**
  - o que é o app, os comandos e as fontes de consulta, na ordem da decisão 18 da spec;
  - **as regras do app:**
    - a API só se chama do servidor, por uma feature;
    - componente que lê o ambiente ou a API chama `await connection()` antes;
    - nada que dependa de cookie ou da API entra em `'use cache'`;
    - componente dinâmico fica dentro de `<Suspense>`;
    - nada no topo de um módulo lê o ambiente;
    - o cliente da API não usa `client.use()`;
    - depois de mudar a API, rode `pnpm generate`;
    - rota nova é `page.tsx` em `src/app/`, e a lógica fica em `src/features/`;
  - links para `docs/web/`;
  - o bloco `nextjs-agent-rules`, que o `next dev` grava, versionado como vier. Com `agentUpgrade` e `agentFeedback` desligados, o `next dev` tira do arquivo os blocos de upgrade e de feedback que o gerador escreveu: rode-o uma vez antes do commit.
- **`apps/web/CLAUDE.md`:** `@AGENTS.md`. O gerador não o cria.
- **`apps/web/.claude/skills/`:** as skills first-party do repositório `vercel/next.js`, instaladas com `npx skills add vercel/next.js --skill <nome>`, como no [guia de agentes de IA](https://nextjs.org/docs/app/guides/ai-agents). O `skills-lock.json` da raiz é atualizado.
  - **`next-dev-loop`:** o ciclo de desenvolvimento com o MCP do `next dev` e um navegador. Precisa da CLI `agent-browser`, que o template não instala: o `apps/web/AGENTS.md` e o `docs/explanation/desenvolvimento-com-ia.md` a citam como pré-requisito opcional.
  - **`next-cache-components-optimizer`** e **`next-partial-prefetching-optimizer`:** para otimizar um app que já nasce com Cache Components e Partial Prefetching. As skills `*-adoption` servem para migrar um app existente e ficam de fora.
- **`.mcp.json` (novo, na raiz):** servidor `next-devtools` com `"command": "npx"` e `"args": ["-y", "next-devtools-mcp@latest"]`, como no [guia de MCP do Next](https://nextjs.org/docs/app/guides/mcp).
- **`AGENTS.md` da raiz:**
  - **tabela de apps:** a linha do `web`;
  - **Comandos:** o `pnpm dev` com os dois apps, o `pnpm web:dev` e o `pnpm generate`, que substitui o `pnpm openapi` do PR 2 como o comando a rodar depois de mudar uma rota;
  - **Fontes de consulta:** uma frase que manda a tarefa no web para as fontes de `apps/web/AGENTS.md`;
  - **Documentação:** a linha de `docs/web/`.

### Documentação

- **`docs/web/`:**

  | Pasta | Documentos | Conteúdo |
  |---|---|---|
  | `tutorials/` | `conhecer-o-web.md` | Subir API e web, abrir a página de health, derrubar a API e ver o estado mudar |
  | `how-to/` | `chamar-uma-rota-da-api.md` | Regenerar com `pnpm generate`, chamar numa feature com `try/catch`, tratar o problema RFC 9457 e chamar `connection()` no componente |
  | `how-to/` | `criar-uma-pagina.md` | |
  | `how-to/` | `adicionar-variavel-de-ambiente.md` | Só de servidor, no `env.ts`, no `.env.example` e, se o build a ler, no `env` do turbo |
  | `reference/` | `arquitetura.md` | Pastas, regras do dependency-cruiser, `server-only`, regras de Cache Components (`connection()`, `<Suspense>`, nada no topo do módulo) e antipatterns |
  | `reference/` | `configuracao.md` | `API_URL`, porta, flags do `next.config.ts` e o que cada chave dos blocos gerenciados do `AGENTS.md` faz |
  | `reference/` | `cliente-da-api.md` | O `getApiClient()`, erros devolvidos e lançados, por que sem `client.use()`, e o modo de manutenção do openapi-typescript e do openapi-fetch |
  | `reference/` | `testes.md` | Unidade, e2e, API falsa, o alias do `server-only` e o que o Vitest não cobre |
  | `explanation/` | `por-que-o-web-so-chama-a-api-do-servidor.md` | |

- **`docs/reference/monorepo.md`:** o layout com o `web`, a tabela de tasks com a coluna do web, `generate`, a porta 3000 na seção "Portas", o ambiente (`API_URL` é lida em runtime e não entra no `env` do turbo) e o cache (`.next/`).
- **`docs/reference/entrega.md`:** o Playwright na camada e2e e a checagem dos tipos gerados.
- **`docs/explanation/desenvolvimento-com-ia.md`:** as fontes e as skills do web, o `agent-browser` opcional, o bloco gerenciado e o MCP. O MCP envia telemetria ao Next, que se desliga com `NEXT_TELEMETRY_DISABLED=1`.
- **`README.md`:** o início rápido com o web em `http://localhost:3000`.
- **`CONTRIBUTING.md`:** os escopos `web` (o app inteiro, a configuração e as dependências dele) e `web/<área>` (uma pasta de `src/features/` ou de `src/lib/`).
- **`docs/glossario.md`:** os termos e as revisões do PR 3 da [spec](README.md#termos-do-glossário): Web, Cliente da API, Navegador, App, Aplicação (com a revisão de "aplicação" fora de `docs/api/`), Feature e Regra de arquitetura.
- **ADR 0018:** `accepted`, com o índice regenerado.
- **`docs/CHANGELOG.md`:** entrada.

## Critérios de aceite

**Funcionamento**

- [ ] Num clone limpo, `pnpm install --frozen-lockfile` e depois `pnpm dev` sobem a API na 4000 e o web na 3000.
- [ ] `http://localhost:3000` mostra a página inicial, e o link leva a `/health`.
- [ ] Com API e banco no ar, `/health` mostra a API e o banco no ar.
- [ ] Com o PostgreSQL parado, `/health` mostra o banco fora do ar.
- [ ] Com a API parada, `/health` mostra a API indisponível, com status 200, e o log do web não tem erro não tratado.
- [ ] Sem `API_URL`, ou com `API_URL=ftp://x`, o `next start` termina com código 1 e uma mensagem que nomeia `API_URL`.
- [ ] `pnpm turbo run build --filter=web` passa sem `apps/web/.env.local` e sem `API_URL` no ambiente.
- [ ] Nesse build sem `API_URL`, a saída do `next build` mostra `○ /` e `◐ /health`, e o HTML pré-renderizado de `/health` não contém o estado da API, só o fallback do `<Suspense>`.
- [ ] O bundle do navegador (`.next/static`) não contém a `API_URL` nem o texto `localhost:4000`.

**Checks**

- [ ] `pnpm lint` roda, nos dois apps, o lint de cada um (ESLint no web, oxlint na API), o `check-types` e o `lint:arch`, e passa.
- [ ] Um `<Link href="/nao-existe">` faz o `check-types` falhar (conferido localmente e revertido).
- [ ] Um import de `src/features/health/` dentro de outra feature, ou de `src/lib/api/` dentro de `src/app/`, faz o `lint:arch` falhar (conferido localmente e revertido).
- [ ] Um import de `src/lib/api/client.ts` num arquivo `'use client'` faz o `next build` falhar (conferido localmente e revertido).
- [ ] `pnpm test` roda os testes de unidade dos dois apps. Os do web cobrem `health-status-view`, `env.ts` e `get-health.ts`.
- [ ] `pnpm test:e2e` roda os e2e dos dois apps. Os do web passam sem Docker e cobrem os estados `ok`, `database-down` e `offline`.
- [ ] `pnpm generate` não altera arquivo nenhum, e o passo do CI confere `openapi.json` e `schema.d.ts`.
- [ ] `pnpm turbo run openapi --dry=json` só lista tasks do pacote `api`: o `build` do web não entra.
- [ ] Mudar uma rota da API sem rodar `pnpm generate` faz o passo do CI falhar (conferido localmente).

**Agentes e documentação**

- [ ] O `apps/web/AGENTS.md` tem o bloco `nextjs-agent-rules`, e não tem os blocos de upgrade nem de feedback. Rodar `pnpm web:dev` depois do commit não deixa diff nele.
- [ ] Uma sessão do Claude Code que toca `apps/web/` carrega o `apps/web/AGENTS.md` e as skills do Next, e não as do Nest.
- [ ] Com `pnpm web:dev` rodando, o MCP `next-devtools` do `.mcp.json` lista as rotas `/` e `/health`.
- [ ] `docs/web/` tem os documentos listados, e `pnpm lint:docs`, que agora inclui o `apps/web/AGENTS.md`, passa.
- [ ] O glossário tem Web, Cliente da API e Navegador, e os verbetes App, Aplicação, Feature e Regra de arquitetura revistos. Fora de `docs/api/`, `docs/product/`, `docs/adr/` e do CHANGELOG, nenhum documento usa "aplicação" como sinônimo da API.
- [ ] O ADR 0018 está `accepted`, e a auditoria dos ADRs sai sem erro.
- [ ] `pnpm lint`, `pnpm lint:docs`, `pnpm build`, `pnpm test`, `pnpm test:int` e `pnpm test:e2e` passam.
