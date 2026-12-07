# Next.js 16.5 como web do template: só servidor, cliente gerado do OpenAPI

Pesquisa feita em 2026-12-07 para a [spec do web](../../specs/web-nextjs/README.md) e revista no mesmo dia, antes do merge, contra a documentação das versões instaladas e com testes em projetos descartáveis. O que a revisão mudou está em [Revisão de 2026-12-07](#revisão-de-2026-12-07). Ela levanta o estado atual do Next.js e as referências de arquitetura, estrutura de pastas e boas práticas para pôr um app web em `apps/web`, ao lado da API NestJS.

**Como foi feita.**

- **Documentação do Next:** a que vem empacotada no pacote `next@16.5.1`, em `node_modules/next/dist/docs/`. É a mesma das páginas de nextjs.org/docs citadas abaixo.
- **Blog do Next:** os posts em Markdown, em nextjs.org/blog/*.md.
- **Turborepo:** a documentação e o exemplo `examples/basic`.
- **Context7:** a biblioteca `/vercel/next.js`.
- **Versões das bibliotecas:** conferidas com `npm view` em 2026-12-07.

A [pesquisa do monorepo](../monorepo-template/relatorio.md) já tinha comparado as famílias de contrato entre API e front, e as conclusões dela que continuam valendo são só citadas aqui.

## Resumo

O Next.js estável é o **16.5.1**, lançado em 2026-12-07; o 16.5.0 saiu em 2026-12-02. O [blog](https://nextjs.org/blog/next-16-5) anuncia uma versão de segurança para 2026-12-15, na linha 16.5.x ([aviso](https://nextjs.org/blog/upcoming-nextjs-security-release-december-2026)).

Recomendações para este template, que a spec transformou em decisões:

- Um app `apps/web` self-hosted, com `output: 'standalone'`.
- **A API é chamada só do servidor do Next**, por um módulo `server-only`. Segue a abordagem "APIs HTTP externas" do [guia de segurança](https://nextjs.org/docs/app/guides/data-security), com as práticas que o guia descreve para a camada de acesso a dados.
- O contrato vem do OpenAPI que a API já publica, com **openapi-typescript + openapi-fetch**, que estão em modo de manutenção desde 2026-09-19.
- Pastas no estilo do bulletproof-react: `src/app` só com as rotas, `src/features`, `src/components` e `src/lib`.
- Cache Components ligado desde o início.
- Vitest + Testing Library e Playwright, como mostra a documentação.

O que a pesquisa achou de mais caro de ignorar:

- O `next dev` reescreve um bloco do `AGENTS.md` do app.
- O guia de Docker do Turborepo usa uma imagem Node abaixo do mínimo do Next 16.
- O Vitest não renderiza Server Components assíncronos.

## O que mudou nas duas últimas majors

**Next 16 (2025-10-21)** ([blog](https://nextjs.org/blog/next-16)):

- **Requisitos:** Node ≥ 20.9 (`engines` do pacote: `>=20.9.0`) e TypeScript ≥ 5.1. O `.nvmrc` do repositório (Node 26) atende.
- **Turbopack é o bundler padrão.** O webpack fica atrás de `--webpack`.
- **Cache Components (`cacheComponents: true`) substitui as flags de PPR.** O cache é opt-in, com `'use cache'`, `cacheLife` e `cacheTag`, e o padrão é dinâmico.
- **APIs novas de cache:** `updateTag()`, só em Server Actions, que lê a própria escrita, e `refresh()`. O `revalidateTag(tag, profile)` passa a exigir o segundo argumento.
- **`proxy.ts` substitui `middleware.ts`.** Ele roda no runtime Node. O `middleware.ts` fica obsoleto e só continua para o Edge.
- **React Compiler:** suporte estável, mas desligado por padrão.
- **Só APIs de requisição assíncronas:** `await params`, `searchParams`, `cookies()` e `headers()`.
- **Removidos:** AMP, **`next lint`**, `serverRuntimeConfig`/`publicRuntimeConfig` e `experimental.ppr`/`dynamicIO`.
- **Rotas paralelas** passam a exigir `default.js`.

**16.1 a 16.5:**

- **16.2** traz a documentação empacotada, o `AGENTS.md` e a API de adaptadores ([blog](https://nextjs.org/blog/next-16-2)).
- **16.3** traz Instant Navigations e Partial Prefetching, o `@next/playwright` e um React Compiler experimental em Rust ([blog](https://nextjs.org/blog/next-16-3)).
- **16.4** traz o React 19.3, com View Transitions e Fragment Refs estáveis ([blog](https://nextjs.org/blog/next-16-4)).
- **16.5** traz builds mais rápidos do Turbopack, `'use cache: remote'` reaproveitado entre deploys, `next build --analyze`, `<Link prefetch="navigation">` e o bloco gerenciado do `AGENTS.md` ([blog](https://nextjs.org/blog/next-16-5)).

**Configuração:**

- **`cacheComponents` pede `partialPrefetching` explícito.** Sem ele, o Next registra um aviso, e os dois viram padrão na próxima major ([cacheComponents](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents), [partialPrefetching](https://nextjs.org/docs/app/api-reference/config/next-config-js/partialPrefetching)).
- **`typedRoutes`** é estável desde a 15.5 ([blog](https://nextjs.org/blog/next-15-5)).
- **Padrões do `create-next-app`** ([instalação](https://nextjs.org/docs/app/getting-started/installation)): TypeScript, ESLint, Tailwind, sem `src/`, sem React Compiler, com Cache Components, `partialPrefetching`, `AGENTS.md` e o feedback de agente ligados. Conferido gerando um projeto com o 16.5.1 dentro de um workspace pnpm:
  - o Tailwind vem pelo `@tailwindcss/turbopack`, numa regra de `turbopack.rules`, sem `postcss.config.mjs` ([CSS](https://nextjs.org/docs/app/getting-started/css));
  - o `package.json` traz `typescript: "^5"`, `@types/node: "^20"`, `eslint: "^10"`, o `eslint-config-next` em `devDependencies` e um campo `packageManager`;
  - ele grava um `pnpm-workspace.yaml` dentro do app, que o pnpm ignora num workspace, e cria um `AGENTS.md`, mas não um `CLAUDE.md`.

## Estrutura de pastas

O Next se declara "unopinionated" ([estrutura de projeto](https://nextjs.org/docs/app/getting-started/project-structure)). Ele descreve três estratégias: o código fora de `app/`, pastas de topo dentro de `app/`, ou divisão por feature ou rota. As ferramentas que oferece são:

- a pasta `src/` opcional;
- pastas privadas `_pasta`, que saem do roteamento;
- grupos de rota `(grupo)`, que dão layout sem mudar a URL;
- colocação segura: só `page` e `route` viram rota.

Os arquivos especiais são `layout`, `page`, `loading`, `not-found`, `error`, `global-error`, `route`, `template` e `default`, mais `proxy.ts` e `instrumentation.ts` na raiz ou em `src/`.

As duas referências de comunidade mais citadas:

| Referência | Como organiza | Como se aplica aqui |
|---|---|---|
| **bulletproof-react** ([estrutura](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md), exemplo em `apps/nextjs-app`) | `src/{app,components,config,features,hooks,lib,styles,testing,types,utils}`. Os imports vão num sentido só, das pastas compartilhadas para `features` e daí para `app`, e uma feature não importa outra. Desaconselha arquivos barril. A verificação usa ESLint `import/no-restricted-paths`. | Espelha a API: features isoladas e infraestrutura que não as conhece. As regras cabem no dependency-cruiser, que o repositório já usa ([ADR 0005](../../../adr/0005-verificar-regras-de-arquitetura-com-dependency-cruiser.md)). |
| **Feature-Sliced Design 2.1** ([com Next.js](https://feature-sliced.design/docs/guides/tech/with-nextjs)) | `app/` do Next na raiz, só com reexportações, e as camadas do FSD em `src/` (`_app`, `_pages`, `widgets`, `features`, `entities`, `shared`). Exportações só de servidor ficam em `index.server.ts`, e o linter é o `steiger`. | Mais rígido, e destoa do resto do repositório. A página ainda cita `middleware.js`, então pode estar atrasada em relação ao Next 16. |

## Dados e mutações com uma API externa

- **Uma forma de acesso a dados por app.** O [guia de segurança](https://nextjs.org/docs/app/guides/data-security) descreve três abordagens e manda escolher uma, sem misturar: "APIs HTTP externas" (zero trust, `fetch` em Server Components, "para aplicações grandes que já existem"), a "camada de acesso a dados" (DAL, "para projetos novos", com exemplo sobre banco) e o acesso no próprio componente. O web segue a primeira, num módulo `server-only` que chama o Nest, com as práticas da DAL: só ele lê o ambiente e devolve só o que a página usa.
- **Ambiente lido em runtime.** O [guia de variáveis de ambiente](https://nextjs.org/docs/app/guides/environment-variables) manda ler o ambiente de runtime durante a renderização dinâmica, depois de `await connection()`. Com Cache Components, um `fetch` sem cache dentro de `<Suspense>` já fica fora da pré-renderização, mas o código que roda antes dele, como a leitura do ambiente, não: sem o `connection()`, um erro de ambiente engolido por um `try/catch` deixa o resultado gravado no HTML do build (verificado com o 16.5.1).
- **Leitura em Server Components, com `<Suspense>` para streaming** ([fetching data](https://nextjs.org/docs/app/getting-started/fetching-data)).
- **Mutação em Server Functions (Actions).** Depois da mutação, `updateTag`, `revalidateTag` ou `refresh`. As Actions rodam uma de cada vez e não servem para leitura ([mutating data](https://nextjs.org/docs/app/getting-started/mutating-data), [backend for frontend](https://nextjs.org/docs/app/guides/backend-for-frontend)).
- **BFF.** Para repassar sem mudar nada, `rewrites`. Com autenticação, validação ou transformação, um Route Handler com **mapa fixo** de rotas encaminhadas, repassando só os headers necessários. Um Server Component não chama um Route Handler do próprio app ([backend for frontend](https://nextjs.org/docs/app/guides/backend-for-frontend)).
- **Cache Components.** Dado que depende de cookie não entra em `'use cache'`: vai em `'use cache: private'` ou fica dinâmico dentro de `<Suspense>` ([use cache: private](https://nextjs.org/docs/app/api-reference/directives/use-cache-private), [autenticação com Cache Components](https://nextjs.org/docs/app/guides/authentication-with-cache-components)).
- **TanStack Query é opcional.** A documentação prefere passar uma Promise do servidor e lê-la com `use()`. Uma biblioteca de cache no navegador (TanStack Query 5.108 ou SWR) entra quando houver polling, refetch no foco ou atualização otimista compartilhada entre componentes, e ela se hidrata do servidor com `HydrationBoundary` ([dados no cliente](https://nextjs.org/docs/app/guides/client-side-data-fetching), [com TanStack Query](https://nextjs.org/docs/app/guides/client-side-data-fetching/tanstack-query)).

## Autenticação com os tokens da API

Fica fora do esqueleto, mas foi pesquisado para registrar o caminho na evolução prevista da spec.

- **O que o [guia de autenticação](https://nextjs.org/docs/app/guides/authentication) recomenda:**
  - a sessão em cookie `httpOnly`, `Secure` e `SameSite`;
  - **no `proxy.ts`, só checagem otimista**: ler o cookie, sem banco nem API, porque o proxy roda também nos prefetches;
  - **a checagem real na DAL**: `verifySession` com o `cache()` do React e `import 'server-only'`;
  - devolver DTOs, não os objetos crus;
  - **não confiar no layout** para checar autenticação: ele não renderiza de novo na navegação nem bloqueia os segmentos filhos.

  Como bibliotecas, o guia cita só `iron-session` (9.1.1) e `jose` (6.3.0).
- **Onde um cookie pode ser escrito:** em Server Functions, Route Handlers e `proxy`, nunca durante a renderização de um Server Component ([cookies](https://nextjs.org/docs/app/api-reference/functions/cookies)).
- **Como encaixaria com esta API.** Hoje a API devolve `{ accessToken, expiresIn, refreshToken }` no body ([Autenticação](../../../api/reference/autenticacao.md)). Uma Server Action de login chamaria `/auth/login` e gravaria os dois tokens em cookies httpOnly, e a DAL mandaria o `Authorization: Bearer`. O refresh viria antes de o access token vencer, no `proxy.ts`, ou depois de um 401, num Route Handler ou numa Action. Esse refresh precisa lidar com trocas concorrentes, porque o refresh token é de uso único e o reuso revoga a família.
- **Bibliotecas:** o Auth.js passou à manutenção do Better Auth em 2025-09, só com correções de segurança, e a v5 continua em `5.0.0-beta.32` ([anúncio](https://better-auth.com/blog/authjs-joins-better-auth)). O Better Auth (1.7.30) é um servidor de autenticação completo e duplicaria o que a API já faz; isso é inferência, não verificada num protótipo. Recomendação: nenhum framework de autenticação no web.
- **Não verificado:** um cookie gravado no `proxy` aparece no `cookies()` da mesma requisição. O Context7 mostrou o merge no código-fonte do Next (`request-store.ts`), mas o próprio comentário do código diz que ele pode não acontecer em todo caminho, e a documentação não fala disso.

## Contrato e tipos entre a API e o web

A API já publica o documento em `/docs-json` e fixa um `operationIdFactory` para clientes gerados (`apps/api/src/http/openapi.ts`). Os problemas RFC 9457 entram no documento pelo `z.toJSONSchema`. Opções em 2026-12-07:

| Opção | O que gera | Situação |
|---|---|---|
| **openapi-typescript 7.13 + openapi-fetch 0.17** | Só tipos (`paths`). O cliente é um `fetch` tipado pequeno, com middleware. Com um middleware registrado, ele chama `Math.random()`, o que quebra a pré-renderização com Cache Components ([#2486](https://github.com/openapi-ts/openapi-typescript/issues/2486)); um `fetch` próprio passado ao `createClient` evita o problema. | **Em modo de manutenção desde 2026-09-19**, sem atualizações nem de segurança ([anúncio](https://github.com/openapi-ts/openapi-typescript/issues/2874)). Última versão em junho. O openapi-typescript declara `typescript ^5.x`: funciona com o 6.0.3, com aviso de peer, e quebra no 7 |
| **orval 8.52** | Funções, schemas Zod 4 e hooks do TanStack Query | Maduro, mas gera bem mais código e empurra para o React Query ([Zod](https://orval.dev/docs/guides/zod)) |
| **@hey-api/openapi-ts 0.99** | O conjunto de plugins mais completo: SDK, Zod, TanStack Query. Para tipar as rotas precisa do SDK: cerca de 3.000 linhas geradas sobre o documento da API | "Initial development"; pede a versão exata fixada ([get started](https://heyapi.dev/openapi-ts/get-started)). Sem versão estável desde junho |
| **openapi-typesafe 1.0.0-rc.16** | Fork do openapi-typescript, com a mesma saída e o `Math.random` corrigido | Criado em 2026-11-02, um mantenedor, ainda em rc, sem endosso do projeto original. A procedência no npm confere com o repositório |
| **nestjs-zod 5.6** | Schemas Zod compartilhados com o Nest | As peer dependencies param no Nest 11 e no swagger 11, e o repositório está no Nest 12 |

A pesquisa do monorepo já tinha descartado o pacote Zod compartilhado e o contrato em código (ts-rest, oRPC, tRPC). O pacote prende o web à major do Zod da API e expõe os schemas internos dela. O contrato em código obriga a reescrever os controllers. Recomendação: **openapi-typescript + openapi-fetch, com versões exatas**, com o documento OpenAPI versionado e os tipos gerados por uma task do Turborepo. Mesmo em manutenção, é a opção que gera só tipos e o menor diff, e o que vai para produção são 17 KB sem dependências. As saídas, com os gatilhos, ficam no [ADR 0019](../../../adr/0019-gerar-o-cliente-da-api-com-openapi-typescript-e-openapi-fetch.md): o fork, que gera a mesma saída, ou o orval.

Os quatro geradores foram rodados em 2026-12-07 sobre o documento real da API, com TypeScript 6.0.3, e todos compilaram nas configurações usuais. O orval 8.52 é o mais ativo, com versão semanal e sem dependência de runtime, mas gera mais código, não tem procedência no npm e pede um wrapper de `fetch` escrito à mão para ler a URL em runtime e autenticar.

## Monorepo, imagem e ambiente

- **Adicionar o app.** O [guia do Turborepo para Next.js](https://turborepo.dev/docs/guides/frameworks/nextjs) manda rodar `pnpm dlx create-next-app@latest apps/<nome>`.
- **Exemplo `basic` do Turborepo:**
  - **layout:** `apps/{web,docs}` e `packages/{ui,eslint-config,typescript-config}`;
  - **o `@repo/ui` é um pacote Just-in-Time**, com os `exports` apontando para `.tsx`;
  - **outputs do build:** `[".next/**", "!.next/cache/**", "!.next/dev/**"]` ([turbo.json do exemplo](https://github.com/vercel/turborepo/blob/main/examples/basic/turbo.json)).
- **`transpilePackages` é desnecessário com o Turbopack**, que compila os pacotes do workspace sozinho ([transpilePackages](https://nextjs.org/docs/app/api-reference/config/next-config-js/transpilePackages)).
- **Pacote interno consumido também pela API precisa ser compilado.** A API roda em Node ESM sem bundler, e o Turborepo não guarda em cache o build de um pacote Just-in-Time ([Internal Packages](https://turborepo.dev/docs/core-concepts/internal-packages)).
- **Variáveis de ambiente.** O Turborepo infere as `NEXT_PUBLIC_*`. No modo estrito, as variáveis de servidor lidas no build precisam estar em `env` ([variáveis de ambiente](https://turborepo.dev/docs/crafting-your-repository/using-environment-variables)). Uma variável lida só em runtime, como a `API_URL` proposta, não afeta o build.
- **Imagem.** O `output: 'standalone'` precisa de:
  - `outputFileTracingRoot` apontando para a raiz do monorepo;
  - a cópia de `public` e `.next/static`;
  - a remoção dos `.env` que o build copia para a saída ([output](https://nextjs.org/docs/app/api-reference/config/next-config-js/output)).

  O `turbo prune web --docker` gera `out/json` e `out/full` ([guia Docker](https://turborepo.dev/docs/guides/tools/docker)). **O Dockerfile desse guia usa `node:18-alpine`, abaixo do mínimo do Next 16**, então não serve para copiar como está.

  O [exemplo oficial do Next](https://github.com/vercel/next.js/blob/canary/examples/with-docker/Dockerfile) usa `node:24.13.0-slim`, `USER node` e `COPY --chown=node:node`, e cria `.next` com dono `node`, para o servidor gravar o cache de pré-renderização. O standalone só copia o `.env` e o `.env.production` para a saída.

  No `SIGTERM`, o `server.js` standalone termina as requisições em andamento e sai com 143; no `SIGINT`, com 130 (verificado com o 16.5.1). O [guia de self-hosting](https://nextjs.org/docs/app/guides/self-hosting) promete o encerramento gracioso, mas não diz o código.

## Ferramentas

- **Testes** ([Vitest](https://nextjs.org/docs/app/guides/testing/vitest), [Playwright](https://nextjs.org/docs/app/guides/testing/playwright)):
  - **unidade:** Vitest + Testing Library, mas o Vitest **não renderiza Server Components assíncronos**, que só se testam no e2e. Um módulo com `import 'server-only'` lança erro ao ser importado no Vitest; um alias para um módulo vazio resolve. O guia usa o `vite-tsconfig-paths`, e o Vite 8 já tem o `resolve.tsconfigPaths`, que a API usa;
  - **e2e:** Playwright; o `instant()` do `@next/playwright` é experimental e exige Cache Components;
  - **versões:** Vitest 5.1.2, o mesmo da API, e Playwright 1.65.2. O Playwright desaconselha o cache dos navegadores no CI ([CI](https://playwright.dev/docs/ci)), e com `output: 'standalone'` o guia do Next roda o e2e contra o `server.js`.
- **TypeScript.** O `latest` do npm é o 7.0.2, mas o typescript-eslint e o `eslint-config-next` aceitam só `<6.1.0`, o dependency-cruiser exclui a 7.0 e o openapi-typescript quebra na 7. A [documentação de ESLint do Next](https://nextjs.org/docs/app/api-reference/config/eslint) avisa que instalar o 7 como `typescript` quebra a configuração. O web fica na 6.0, como a API.
- **Lint.** O `next lint` saiu. A [documentação](https://nextjs.org/docs/app/api-reference/config/eslint) só cobre o ESLint com flat config e `eslint-config-next/core-web-vitals`. O oxlint 1.97 tem um plugin `nextjs` com as mesmas 21 regras do `@next/next`, mais `react`, `react-perf` e `jsx-a11y` ([regras](https://oxc.rs/docs/guide/usage/linter/rules.html)), e desde 2026-08 tem 22 regras do React Compiler, as do preset `recommended` do `eslint-plugin-react-hooks` ([blog](https://oxc.rs/blog/2026-08-18-react-compiler-support)). O Oxc diz ser de 50 a 100 vezes mais rápido que o ESLint, em números dele próprio. A spec ficou com o ESLint no web, por ser a configuração documentada. O Prettier entra por `eslint-config-prettier/flat`, e o ESLint 10 é suportado, com avisos de peer dos plugins react, import e jsx-a11y.
- **Estilo.** O Tailwind 4.3.5 é o padrão do `create-next-app`, pelo `@tailwindcss/turbopack`; o `@tailwindcss/postcss` fica para webpack e Rspack ([CSS](https://nextjs.org/docs/app/getting-started/css)). A CLI do shadcn 4.24 suporta Tailwind 4 e React 19, e `shadcn init --monorepo` cria `apps/web` + `packages/ui` ([monorepo](https://ui.shadcn.com/docs/monorepo)).
- **Formulários.** O padrão oficial é Server Action + `useActionState` + validação com Zod no servidor ([forms](https://nextjs.org/docs/app/guides/forms)). Para formulários complexos no navegador: React Hook Form 7.93 com `@hookform/resolvers`, que aceita Zod 4. A v8 ainda é beta.
- **i18n.** A documentação cita next-intl, paraglide-next, lingui e next-intlayer ([internationalization](https://nextjs.org/docs/app/guides/internationalization)). O next-intl 4.16 aceita `next ^16` e já usa `proxy.ts`.

## Orientação oficial para agentes de IA

- **Documentação empacotada.** Desde a 16.2, a documentação vem em `node_modules/next/dist/docs/`, com um `llms.txt` ([AI agents](https://nextjs.org/docs/app/guides/ai-agents)). Na web, toda página também existe em `.md`, e há `/docs/llms.txt` e `llms-full.txt`.
- **Bloco gerenciado no `AGENTS.md`.** Desde a 16.5, o `next dev` cria e mantém um bloco `<!-- BEGIN:nextjs-agent-rules -->` no `AGENTS.md` do app, que manda o agente ler a documentação da versão instalada. Ele se desliga com `agentRules: false` ([agentRules](https://nextjs.org/docs/app/api-reference/config/next-config-js/agentRules)).

  Há dois blocos à parte. O de upgrade, `experimental.agentUpgrade`, o `create-next-app` liga por padrão. O de feedback, `experimental.agentFeedback`, depende da telemetria do Next e também vem ligado nos projetos criados com as configurações recomendadas ([agentUpgrade](https://nextjs.org/docs/app/api-reference/config/next-config-js/agentUpgrade), [agentFeedback](https://nextjs.org/docs/app/api-reference/config/next-config-js/agentFeedback)).
- **MCP do servidor de dev.** O `next dev` expõe um MCP em `/_next/mcp` (rotas, logs, erros de compilação), lido pelo `next-devtools-mcp` ([MCP](https://nextjs.org/docs/app/guides/mcp)).
- **Skills first-party.** Ficam em `skills/` do repositório vercel/next.js: `next-dev-loop` (pede a CLI `agent-browser`), `next-cache-components-adoption` e `next-partial-prefetching-adoption` (para migrar um app existente), `next-cache-components-optimizer`, `next-partial-prefetching-optimizer`, `next-performance` e `next-bundle-optimizer`. Instalam com `npx skills add vercel/next.js --skill <nome>`. As skills que só repetiam a documentação foram aposentadas a favor da documentação empacotada ([blog](https://nextjs.org/blog/next-16-3-ai-improvements)).

## Riscos e lacunas

| O que | Por que importa | Situação |
|---|---|---|
| O bloco gerenciado do `AGENTS.md` | O `next dev` reescreve um arquivo versionado | Decidido na spec: o bloco fica, e upgrade e feedback de agente ficam desligados |
| A base Node do guia de Docker do Turborepo | `node:18-alpine` não roda o Next 16 | O Dockerfile do web usa a mesma base da API |
| Server Components assíncronos fora do Vitest | A página que lê a API só se testa no e2e | O e2e com Playwright contra uma API falsa |
| O merge de cookie do `proxy` para o `cookies()` | Define onde o refresh pode morar | Não verificado; fica para a spec da autenticação |
| O FSD e o `proxy.ts` | A página do FSD ainda cita `middleware.js` | Não verificado; o FSD não foi escolhido |
| Se a `register()` do `instrumentation.ts` roda também no `next build` | Validar `API_URL` ali poderia quebrar o build, que não tem a variável | Verificado com o 16.5.1: não roda |
| Um erro lançado na `register()` | Uma variável inválida deveria derrubar o processo | Verificado com o 16.5.1: o erro vai para o log, e o servidor segue respondendo 500. É preciso chamar `process.exit(1)` |
| O openapi-typescript e o openapi-fetch sem manutenção | O contrato depende deles | Decidido na spec: ficam, com os gatilhos de saída no ADR 0019 |

## Revisão de 2026-12-07

A revisão conferiu cada afirmação contra a documentação empacotada no `next@16.5.1` e no `turbo@2.11.13`, o código instalado do Nest, o Context7, `npm view` e as páginas oficiais do Playwright, do Docker e do GitHub. O que dependia de comportamento foi testado em projetos descartáveis. Mudou nesta pesquisa:

- a data do 16.5.1 e a linha da versão de segurança;
- a citação do guia de segurança, que não junta as APIs externas e a DAL;
- o modo de manutenção do openapi-typescript e do openapi-fetch, o problema do `Math.random()` com middleware e as alternativas testadas;
- o que o `create-next-app` gera de fato, o Tailwind pelo Turbopack e o TypeScript 7;
- o Vitest com `server-only`, o cache dos navegadores do Playwright, a imagem oficial do Next e o código de saída no `SIGTERM`;
- as skills que existem e os riscos que os testes resolveram.
