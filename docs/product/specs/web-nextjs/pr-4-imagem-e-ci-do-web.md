# PR 4: imagem e CI do web

Parte da [spec do web](README.md) (decisões 3, 14, 19 e 24). O web ganha imagem Docker de produção com smoke test, no mesmo modelo da API, e o e2e passa a rodar o mesmo servidor da imagem. O CI passa a rodar só o que foi afetado nos pull requests, e o job `image` passa a cobrir os dois apps. O Dependabot também passa a cobrir o web.

Título: `ci(web): build and smoke-test the web image`.

## Mudanças

**Imagem**

- **`apps/web/next.config.ts`:** `output: 'standalone'` e `outputFileTracingRoot` na raiz do monorepo (`fileURLToPath(new URL('../../', import.meta.url))`). O Next 16.5 já usa a raiz do lockfile quando a chave falta, mas a [documentação do `output`](https://nextjs.org/docs/app/api-reference/config/next-config-js/output) a mostra para monorepos, e explícita ela não depende dessa inferência.
- **`apps/web/Dockerfile`, construído da raiz** (`docker build --file apps/web/Dockerfile .`), espelhando o da API:
  - **base:** a mesma `node:<versão>-slim` da API. Nem a `node:18-alpine` do guia de Docker do Turborepo, abaixo do mínimo do Next 16 (Node 20.9), nem a `node:24` do exemplo do Next, abaixo do `.nvmrc`;
  - **`prune`:** `turbo prune web --docker`, com a versão do turbo lida do `package.json` da raiz. O `out/json` já traz o lockfile e o `pnpm-workspace.yaml` podados, e não traz `apps/api`;
  - **`build`:** copia `out/json`, roda `pnpm install --frozen-lockfile` com cache mount do store, copia `out/full` e roda `pnpm --filter web run build`, como o Dockerfile da API. A task `generate` não roda na imagem: o `schema.d.ts` é versionado (decisão 23), e a API nem está no contexto podado;
  - **final**, como o [exemplo oficial](https://github.com/vercel/next.js/blob/canary/examples/with-docker/Dockerfile):
    - copia com `--chown=node:node` o `apps/web/.next/standalone/`, depois o `apps/web/.next/static` para `apps/web/.next/static` e o `apps/web/public` para `apps/web/public`. Com o dono `node`, o servidor consegue gravar o cache de pré-renderização em `apps/web/.next`;
    - apaga o `apps/web/.env` e o `apps/web/.env.production` da saída standalone, os únicos que o `next build` copia para lá. É uma segunda barreira: o contexto de build já não os traz;
    - `ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0`, `USER node`, `EXPOSE 3000` e `CMD ["node", "apps/web/server.js"]`, na forma exec: o `node` é o processo que recebe o `SIGTERM`.
- **Contexto de build, um arquivo por imagem.** O `.dockerignore` da raiz lista o que entra (`*`, depois `!apps/api/...`), então só acrescentar exclusões do web não mudaria nada. Cada imagem passa a ter o seu ao lado do Dockerfile, que o BuildKit usa no lugar do da raiz ([Dockerfile-specific ignore-file](https://docs.docker.com/build/concepts/context/#filename-and-location)):
  - **`apps/api/Dockerfile.dockerignore`:** o conteúdo atual do `.dockerignore` da raiz, sem mudança. O da raiz sai;
  - **`apps/web/Dockerfile.dockerignore`:** a mesma forma, com `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` e, de `apps/web/`, `package.json`, `next.config.ts`, `tsconfig.json`, `src/` e `public/`. Ficam de fora `.next/`, `.env*`, `playwright-report/`, `test-results/` e `node_modules/`.
- **`apps/web/test/image/smoke.sh`**, no estilo do da API, recebe a imagem como argumento e publica o container na porta **3900** do host (ou na de `SMOKE_PORT`). A API falsa de `apps/web/test/fake-api.ts` roda num container `node` na mesma rede. Os passos:
  1. sem `API_URL`, o container termina com código 1, e a saída nomeia `API_URL`;
  2. com `API_URL` apontando para a API falsa, `/` e `/health` respondem 200, e `/health` mostra a API e o banco no ar;
  3. o processo roda como `node`;
  4. `SIGTERM` termina o processo com **143** em até 30 s, depois de terminar as requisições em andamento. É o código do servidor standalone do Next, verificado com o 16.5.1 (decisão 24).

**E2E contra o servidor da imagem**

- **`apps/web/scripts/prepare-standalone.mjs` (novo):** copia o `.next/static` e o `public` para dentro de `.next/standalone/apps/web/`, os mesmos passos do Dockerfile, com `fs.cp`. Script `prepare:standalone` no `package.json` do web.
- **`apps/web/playwright.config.ts`:** o processo do web no `webServer` passa de `next start` para `pnpm run prepare:standalone && node .next/standalone/apps/web/server.js`. Com `output: 'standalone'`, o `next start` funciona, mas avisa "does not work with output: standalone", e o [guia do Playwright no Next](https://nextjs.org/docs/app/guides/testing/playwright) usa o `server.js`. Assim o e2e de todo pull request testa o artefato da imagem, e um erro na cópia de `static` ou `public` aparece antes da tag.

**CI**

- **`turbo.json` da raiz:** `"globalDependencies": [".nvmrc"]`. Uma mudança da versão do Node invalida o cache e afeta todos os pacotes, no CI e na máquina de quem desenvolve.
- **`.github/workflows/ci.yml`:**
  - **job `changes`:** ganha a saída `affected`. Ela fica `true` num pull request que só muda arquivos de `apps/`, `packages/` e da documentação, e `false` em qualquer outro caso: um PR que mexe no `package.json` da raiz, no `pnpm-workspace.yaml`, no workflow ou em outro arquivo da raiz, e todo push. O turbo não vê esses arquivos como mudança de pacote; com `affected=false`, tudo roda;
  - **`checks` e `test`, com `affected=true`:**
    - checkout com `fetch-depth: 0` e `filter: blob:none`;
    - `TURBO_SCM_BASE: ${{ github.event.pull_request.base.sha }}`. Sem ele, o turbo procura a ref `main`, que o `actions/checkout` não cria, e trata todos os pacotes como afetados;
    - `--affected` em cada `pnpm turbo run`.

    Com `affected=false`, e no push para `main` e em tag, rodam sem `--affected`. O `format:check` e o passo do documento OpenAPI continuam valendo para o repositório inteiro, sempre sem `--affected`.
  - **`image`:** matriz `app: [api, web]`, com `fail-fast: false`. Cada entrada roda `docker build --file apps/${{ matrix.app }}/Dockerfile` e o `smoke.sh` do app. Continua só no push de tag e sem publicar.
  - **`ci-passed`:** a condição não muda. Com a matriz, o resultado de `image` agrega os dois apps, como o de `test` já agrega as três camadas. O comentário passa a citar `apps/*/test/image/smoke.sh`.
- **`.github/dependabot.yml`:**
  - **grupo `nextjs`:** `next`, `eslint-config-next`, `react`, `react-dom` e `@types/react*`, que precisam subir juntos;
  - **grupo `openapi`:** `openapi-typescript` e `openapi-fetch`, que têm versão exata e mudam o código gerado. Um PR desse grupo só deve aparecer se o projeto voltar a ter manutenção (decisão 5);
  - os dois grupos ficam **antes** de `dev-dependencies`: um pacote vai para o primeiro grupo que o casa, e `@types/react` e `openapi-typescript` são `devDependencies`;
  - **docker:** um bloco só, com `directories: [/apps/api, /apps/web]`, o mesmo `ignore` de major do Node e um grupo `node`, para as duas imagens subirem de versão no mesmo PR. Confira na [referência do Dependabot](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference) se o grupo entre diretórios pede `group-by: dependency-name`.

**Documentação**

- **`docs/reference/entrega.md`:**
  - os jobs com `--affected`, a saída `affected` do job `changes` e quando ele não se aplica;
  - a matriz do job `image`;
  - a imagem do web: estágios, porta, usuário, variáveis e o código 143 no `SIGTERM`;
  - os `Dockerfile.dockerignore` de cada imagem, no lugar do `.dockerignore` da raiz;
  - a porta 3900 do smoke do web;
  - os grupos novos do Dependabot.
- **`docs/web/how-to/rodar-a-imagem-de-producao.md` (novo):** construir, rodar com `API_URL` e conferir.
- **`docs/web/reference/testes.md`:** o e2e contra o `server.js` standalone e o `prepare:standalone`.
- **`docs/reference/monorepo.md`:** o `--affected` ligado no CI e o `.nvmrc` em `globalDependencies`.
- **`docs/glossario.md`:** as revisões do PR 4 da [spec](README.md#termos-do-glossário): Imagem de produção, CI, Dependabot e Encerramento.
- **`docs/CHANGELOG.md`:** entrada.

## Critérios de aceite

**Imagem**

- [ ] `docker build --file apps/web/Dockerfile --tag template-nest-ai-web .` passa a partir da raiz.
- [ ] `bash apps/web/test/image/smoke.sh template-nest-ai-web` passa, com os quatro passos.
- [ ] A imagem final não tem `pnpm`, não tem `.env*` e não tem `apps/api`. Conferido com `docker run --rm --entrypoint sh <imagem> -c '...'`.
- [ ] `apps/web/.next` na imagem pertence ao usuário `node`.
- [ ] Mudar um arquivo de `apps/api/src` e reconstruir a imagem do web reaproveita do cache a camada de install (`turbo prune`).
- [ ] Com o `.dockerignore` da raiz removido, `docker build --file apps/api/Dockerfile .` envia o mesmo contexto de antes, e o smoke da API continua passando.

**E2E**

- [ ] `pnpm test:e2e` sobe o web pelo `server.js` standalone, e o log não tem o aviso do `next start`.

**CI**

- [ ] Num pull request que só muda `apps/api/src`, o log dos jobs `checks` e `test` não roda nenhuma task do `web`, fora o passo do documento OpenAPI, que roda no repositório inteiro.
- [ ] Num pull request que só muda `apps/web/src`, as tasks da API não rodam.
- [ ] Num pull request que muda o `turbo.json` da raiz ou uma dependência de desenvolvimento da raiz, as tasks dos dois apps rodam.
- [ ] Num pull request que acrescenta uma dependência só ao `apps/api/package.json`, só as tasks da API rodam: o turbo só marca os pacotes cujas dependências mudaram no lockfile.
- [ ] Num pull request que só muda o `.nvmrc`, ou só o `.github/workflows/ci.yml`, as tasks dos dois apps rodam.
- [ ] Num pull request só de documentação, o comportamento de hoje se mantém: `checks` e `test` pulados e `CI passed` verde.
- [ ] Num push de tag, o job `image` roda as duas entradas da matriz, e o `CI passed` falha se uma delas falhar ou for pulada.
- [ ] O `dependabot.yml` passa na validação do GitHub (aba Insights → Dependency graph → Dependabot, sem erro de configuração).

**Geral**

- [ ] `pnpm lint`, `pnpm lint:docs`, `pnpm build`, `pnpm test`, `pnpm test:int` e `pnpm test:e2e` passam.
