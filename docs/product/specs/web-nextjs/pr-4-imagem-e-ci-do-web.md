# PR 4: imagem e CI do web

Parte da [spec do web](README.md) (decisões 3 e 19). O web ganha imagem Docker de produção com smoke test, no mesmo modelo da API. O CI passa a rodar só o que foi afetado nos pull requests, e o job `image` passa a cobrir os dois apps. O Dependabot também passa a cobrir o web.

Título: `ci(web): build and smoke-test the web image`.

## Mudanças

**Imagem**

- **`apps/web/next.config.ts`:** `output: 'standalone'` e `outputFileTracingRoot` na raiz do monorepo (`fileURLToPath(new URL('../../', import.meta.url))`).
- **`apps/web/Dockerfile`, construído da raiz** (`docker build --file apps/web/Dockerfile .`), espelhando o da API:
  - **base:** a mesma `node:<versão>-slim` da API, nunca a `node:18-alpine` do guia do Turborepo, que fica abaixo do mínimo do Next 16;
  - **`prune`:** `turbo prune web --docker`, com a versão do turbo lida do `package.json` da raiz;
  - **`build`:** copia `out/json` e o lockfile podado, roda `pnpm install --frozen-lockfile` com cache mount do store, copia `out/full` e roda `pnpm turbo run build --filter=web`;
  - **final:**
    - copia `apps/web/.next/standalone/`, depois `apps/web/.next/static` para `apps/web/.next/static` e `apps/web/public` para `apps/web/public`;
    - apaga os `.env*` que o build copiou para a saída;
    - `ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0`, `USER node`, `EXPOSE 3000` e `CMD ["node", "apps/web/server.js"]`.
- **`.dockerignore`:** acrescenta `apps/web/.next`, `apps/web/.env*.local`, `apps/web/playwright-report` e `apps/web/test-results`.
- **`apps/web/test/image/smoke.sh`**, no estilo do da API, recebe a imagem como argumento. A API falsa de `apps/web/test/fake-api.ts` roda num container `node` na mesma rede. Os passos:
  1. sem `API_URL`, o container termina com código diferente de 0, e a saída nomeia `API_URL`;
  2. com `API_URL` apontando para a API falsa, `/` e `/health` respondem 200, e `/health` mostra a API e o banco no ar;
  3. o processo roda como `node`;
  4. `SIGTERM` termina o processo com 0 em até 30 s.

**CI**

- **`.github/workflows/ci.yml`:**
  - **`checks` e `test`, em pull request:**
    - checkout com `fetch-depth: 0` e `filter: blob:none`;
    - `TURBO_SCM_BASE` com o SHA da base do pull request;
    - `--affected` em cada `pnpm turbo run`.

    No push para `main` e em tag, rodam sem `--affected`. O `format:check` e o passo do documento OpenAPI continuam valendo para o repositório inteiro.
  - **`image`:** matriz `app: [api, web]`, com `fail-fast: false`. Cada entrada roda `docker build --file apps/${{ matrix.app }}/Dockerfile` e o `smoke.sh` do app. Continua só no push de tag e sem publicar.
  - **`ci-passed`:** a condição não muda. Com a matriz, o resultado de `image` já agrega os dois apps. O comentário passa a citar `apps/*/test/image/smoke.sh`.
- **`.github/dependabot.yml`:**
  - **grupo `nextjs`:** `next`, `eslint-config-next`, `react`, `react-dom` e `@types/react*`, que precisam subir juntos;
  - **grupo `openapi`:** `openapi-typescript` e `openapi-fetch`, que têm versão exata e mudam o código gerado;
  - **docker:** um ecossistema em `/apps/web`, com o mesmo `ignore` de major do Node que o da API.

**Documentação**

- **`docs/reference/entrega.md`:** os jobs com `--affected` e quando ele não se aplica, a matriz do job `image`, a imagem do web (estágios, porta, usuário e variáveis) e os grupos novos do Dependabot.
- **`docs/web/how-to/rodar-a-imagem-de-producao.md` (novo):** construir, rodar com `API_URL` e conferir.
- **`docs/reference/monorepo.md`:** a nota de que o `--affected` está ligado no CI.
- **`docs/CHANGELOG.md`:** entrada.

## Critérios de aceite

**Imagem**

- [ ] `docker build --file apps/web/Dockerfile --tag template-nest-ai-web .` passa a partir da raiz.
- [ ] `bash apps/web/test/image/smoke.sh template-nest-ai-web` passa, com os quatro passos.
- [ ] A imagem final não tem `pnpm`, não tem `.env*` e não tem `apps/api`. Conferido com `docker run --rm --entrypoint sh <imagem> -c '...'`.
- [ ] Mudar um arquivo de `apps/api/src` e reconstruir a imagem do web reaproveita do cache a camada de install (`turbo prune`).
- [ ] O smoke da API continua passando.

**CI**

- [ ] Num pull request que só muda `apps/api/src`, o log dos jobs `checks` e `test` não roda nenhuma task do `web`.
- [ ] Num pull request que só muda `apps/web/src`, as tasks da API não rodam.
- [ ] Num pull request que muda o `pnpm-lock.yaml` ou o `turbo.json` da raiz, as tasks dos dois apps rodam.
- [ ] Num pull request só de documentação, o comportamento de hoje se mantém: `checks` e `test` pulados e `CI passed` verde.
- [ ] Num push de tag, o job `image` roda as duas entradas da matriz, e o `CI passed` falha se uma delas falhar ou for pulada.
- [ ] O `dependabot.yml` passa na validação do GitHub (aba Insights → Dependency graph → Dependabot, sem erro de configuração).

**Geral**

- [ ] `pnpm lint`, `pnpm lint:docs`, `pnpm build`, `pnpm test`, `pnpm test:int` e `pnpm test:e2e` passam.
