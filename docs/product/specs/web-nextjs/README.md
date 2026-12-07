# Web com Next.js

Spec aprovada em 2026-12-07. Acrescenta ao template um app web Next.js 16.5 em `apps/web`, só com o esqueleto, em quatro pull requests depois deste, que é só de documentação.

**Revista em 2026-12-07**, antes do merge, contra a documentação oficial das versões instaladas e com testes em projetos descartáveis. O que mudou e por quê está em [Revisão de 2026-12-07](#revisão-de-2026-12-07).

**Base:** a [pesquisa](../../research/web-nextjs/relatorio.md) e duas sessões de perguntas com o mantenedor em 2026-12-07.

**Onde cada coisa está:**

- este arquivo traz o que vale para todos os PRs: objetivo, decisões, layout, riscos e evolução;
- cada PR tem um arquivo próprio, com as mudanças e os critérios de aceite.

**Revisão de uma recomendação anterior.** A [pesquisa do monorepo](../../research/monorepo-template/relatorio.md) recomendava só pôr `apps/web` no template quando o mesmo stack de front se repetisse em dois projetos. O mantenedor decidiu pô-lo agora, como base genérica que todo projeto criado do template herda. Quem não quiser web apaga `apps/web`.

## Objetivo

Deixar no template um app web que:

- sobe junto com a API em `pnpm dev`;
- chama a API só pelo servidor, com tipos gerados do documento OpenAPI;
- passa pelos mesmos checks (`pnpm lint`, `build`, `test` e `test:e2e`);
- tem imagem Docker própria com smoke test.

Funcionalmente é só um esqueleto: layout, página inicial e uma página que mostra o health da API. A estrutura, as regras e a documentação dele são o que um projeto derivado copia ao criar a primeira feature real.

## Fora do escopo

- **Autenticação no web:** login, cadastro, logout, sessão em cookie, refresh e `proxy.ts`.
- **Features de negócio:** tarefas, organizações, convites, e as páginas que os links dos emails abrem (`EMAIL_VERIFICATION_URL`, `PASSWORD_RESET_URL` e `ORGANIZATION_INVITATION_URL`).
- **Formulários, biblioteca de componentes e i18n.**
- **Pacotes em `packages/`:** `ui`, `eslint-config`, `typescript-config` e contratos.
- **Cache remoto do Turborepo e publicação de imagens em registry.**

Cada um está em [Evolução prevista](#evolução-prevista), com o gatilho.

## Pull requests

| Ordem | Arquivo | Título | Quebra |
|---|---|---|---|
| 0 | este diretório, a pesquisa e os ADRs 0018 e 0019 como `proposed` | `docs(web): plan the Next.js web app` | não |
| 1 | [API na porta 4000](pr-1-api-na-porta-4000.md) | `feat(config)!: listen on port 4000 by default` | sim |
| 2 | [Documento OpenAPI versionado](pr-2-documento-openapi-versionado.md) | `feat(http): write the OpenAPI document to apps/api/openapi.json` | não |
| 3 | [Esqueleto do web](pr-3-esqueleto-do-web.md) | `feat(web): add the Next.js app skeleton` | não |
| 4 | [Imagem e CI do web](pr-4-imagem-e-ci-do-web.md) | `ci(web): build and smoke-test the web image` | não |

Cada PR passa por todos os checks do `AGENTS.md` e pode ser revertido sozinho, na ordem inversa. Os PRs 1 e 2 só mexem na API e valem mesmo que o web nunca entre.

## Decisões

| # | Decisão | Por quê |
|---|---|---|
| 1 | O web fica no próprio template, só como esqueleto: layout, página inicial e página de health | Ensina a estrutura sem adivinhar o produto. Autenticação e features ficam para os projetos e para a evolução |
| 2 | Next.js **16.5** com App Router, React 19.3 e Turbopack. TypeScript **6.0**, na mesma versão da API (`~6.0.3`) | O 16.5 é o estável em 2026-12-07 ([pesquisa](../../research/web-nextjs/relatorio.md#o-que-mudou-nas-duas-últimas-majors)). O TypeScript 7 quebra o `eslint-config-next` e o typescript-eslint (que aceitam `<6.1.0`), o dependency-cruiser e o openapi-typescript ([ESLint no Next](https://nextjs.org/docs/app/api-reference/config/eslint)) |
| 3 | Servidor Node self-hosted, com `output: 'standalone'` numa imagem própria, sem Vercel nem export estático | Mesmo modelo de imagem, CI e smoke da API, e caminho aberto para a sessão no servidor. [ADR 0018](../../../adr/0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md) |
| 4 | O web chama a API **só do servidor**, pelo cliente da API em `src/lib/api/`, com `import 'server-only'`. A URL vem de `API_URL`, lida em runtime | Sem CORS, sem URL interna no bundle e com uma imagem que serve qualquer ambiente. Segue a abordagem "APIs HTTP externas" do [guia de segurança](https://nextjs.org/docs/app/guides/data-security), com as práticas que o guia descreve para a camada de acesso a dados: `server-only`, só esse módulo lê o ambiente, e ele devolve só o que a página usa. [ADR 0018](../../../adr/0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md) |
| 5 | Contrato pelo documento OpenAPI versionado em `apps/api/openapi.json`, com os tipos gerados por **openapi-typescript** e o cliente **openapi-fetch**, ambos com versão exata. Os dois estão em modo de manutenção desde 2026-09-19: o `pnpm-workspace.yaml` aceita o TypeScript 6 como peer do openapi-typescript, e o cliente não usa `client.use()` | O diff do documento num PR mostra a mudança de contrato, e o cliente não impõe camada de dados. O `client.use()` chama `Math.random()` e quebra a pré-renderização com Cache Components; o `Authorization` e o refresh entram depois por um `fetch` próprio. A saída e os gatilhos de troca estão no [ADR 0019](../../../adr/0019-gerar-o-cliente-da-api-com-openapi-typescript-e-openapi-fetch.md) |
| 6 | Estrutura em `src/`: `app/` só com as rotas, `features/<feature>/`, `components/` e `lib/`. Os imports vão num sentido só, e uma feature não importa outra | Espelha a API e se verifica com o dependency-cruiser. Referência: bulletproof-react |
| 7 | `cacheComponents: true` e `partialPrefetching: true`. Um componente que lê o ambiente ou a API chama `await connection()` antes | É o modelo para onde o Next vai: os dois viram padrão no Next 17. Sem o `connection()`, o build pode gravar como estático um resultado que deveria ser lido a cada requisição; com ele, a página de health sai com pré-renderização parcial ([variáveis de ambiente](https://nextjs.org/docs/app/guides/environment-variables)) |
| 8 | `typedRoutes: true`, com o `check-types` rodando `next typegen` antes do `tsc` | Link para rota inexistente vira erro no `pnpm lint`. É o comando que a [documentação do `typedRoutes`](https://nextjs.org/docs/app/api-reference/config/next-config-js/typedRoutes) mostra |
| 9 | React Compiler desligado, com as regras dele do `eslint-plugin-react-hooks` ativas | Ganho quase nulo no esqueleto e build mais lento com o plugin Babel. O compilador em Rust ainda é experimental |
| 10 | O ambiente é validado com Zod 4 em `src/lib/env.ts` (`server-only`), no boot, pela `register()` de `src/instrumentation.ts`, que chama `process.exit(1)` se a validação falhar. As respostas da API não são validadas em runtime | Como na API, uma variável faltando derruba o processo na hora. Um erro lançado na `register()` só vai para o log, e o servidor continua respondendo 500 (verificado com o Next 16.5.1). A `register()` não roda no `next build`. Os tipos gerados já são o contrato |
| 11 | Lint com **ESLint** (`eslint-config-next/core-web-vitals` + `eslint-config-next/typescript` + `eslint-config-prettier/flat`) no web, e o oxlint fica na API | É a configuração que a [documentação do Next](https://nextjs.org/docs/app/api-reference/config/eslint) mostra e que o `create-next-app` gera. Ficam dois linters no repositório. O oxlint já cobre as regras do `@next/next` e do React Compiler, e é a troca prevista em [Evolução prevista](#evolução-prevista) |
| 12 | Testes: Vitest + Testing Library (jsdom) na task `test`, e Playwright na task `test:e2e`, contra o build de produção e uma **API falsa** em `node:http`. Os nomes dos arquivos seguem os da API: `*.spec.ts(x)` e `test/e2e/*.e2e-spec.ts` | O e2e do web fica hermético, sem Docker nem banco. O contrato já é verificado pelos tipos e pelo check do documento. Uma convenção de nomes no repositório inteiro |
| 13 | Tailwind CSS 4 pelo `@tailwindcss/turbopack`, com a regra em `turbopack.rules` e sem `postcss.config.mjs`. Sem biblioteca de componentes | É o que a [documentação de CSS do Next](https://nextjs.org/docs/app/getting-started/css) manda com Turbopack e o que o `create-next-app` gera. O shadcn/ui copia código, e inicializá-lo agora seria adivinhar o design |
| 14 | Portas: front na faixa 3xxx (o web na **3000**) e back na faixa 4xxx (a API na **4000**). Vale também para os testes: o smoke da API publica na 4900, e o do web na 3900 | Decisão do mantenedor. O web fica na porta padrão do Next, e a mudança da API é uma quebra num PR próprio |
| 15 | O app se chama `web` (pacote `web`). A documentação vai para `docs/web/{tutorials,how-to,reference,explanation}/` e as instruções do agente para `apps/web/AGENTS.md` + `CLAUDE.md` com `@AGENTS.md` | Mesma forma da API. Uma sessão no web não carrega as instruções do Nest |
| 16 | Os escopos de commit do web levam o prefixo `web/` (`feat(web/health): ...`), e o app inteiro usa `web` | `auth` e `tasks` vão existir nos dois apps. Os escopos da API não mudam |
| 17 | O bloco gerenciado do Next (`agentRules`, chave de topo, ligada por padrão) fica no `apps/web/AGENTS.md`, versionado. `experimental.agentUpgrade: false` e `experimental.agentFeedback: false` | O bloco acompanha cada upgrade sem trabalho nosso. O `agentUpgrade` é uma política, e as lembranças de upgrade interrompem o `next dev` e o `next build` rodados por um agente. Com as duas chaves desligadas, o `next dev` tira os blocos delas do arquivo. A regra de não mexer no `AGENTS.md` vale para o da raiz |
| 18 | Fontes de consulta do agente no web, nesta ordem: a documentação empacotada do Next, as skills do Next em `apps/web/.claude/skills/`, o Context7 e a web. O MCP `next-devtools` fica no `.mcp.json` da raiz, como o [guia de MCP](https://nextjs.org/docs/app/guides/mcp) mostra (`npx -y next-devtools-mcp@latest`) | Espelha as fontes da API, com a documentação da versão instalada em primeiro: "o conhecimento do framework vem da documentação empacotada, não das skills" ([agentes de IA](https://nextjs.org/docs/app/guides/ai-agents)) |
| 19 | No CI: `--affected` nos jobs `checks` e `test` dos pull requests, com `TURBO_SCM_BASE` na base do PR, e sem ele quando o PR muda arquivo fora de `apps/`, `packages/` e da documentação. O `.nvmrc` é dependência global do turbo. O job `image` roda em matriz `[api, web]`, só no push de tag e sem publicar, como hoje | Com dois apps, rodar só o afetado passa a valer: é o gatilho da [spec da migração](../migracao-monorepo.md#evolução-prevista). O turbo não vê mudança no `.nvmrc`, no `package.json` da raiz nem no workflow; na dúvida, roda tudo |
| 20 | A interface do esqueleto fica em pt-BR (`<html lang="pt-BR">`), sem biblioteca de i18n, e o código em inglês | Mesma convenção de idioma da API e dos documentos |
| 21 | `pnpm dev` sobe os dois apps, e `pnpm web:dev` sobe só o web. O `docker-compose.yml` não muda | Simétrico ao `pnpm start:dev` da API. No dia a dia, os apps rodam fora de container |
| 22 | Dois ADRs: 0018 (Next self-hosted, chamando a API só do servidor) e 0019 (contrato com openapi-typescript + openapi-fetch). Ficam `proposed` no PR 0, e cada um passa a `accepted` no PR que o implementa: o 0019 no PR 2 e o 0018 no PR 3 | Só esses passam nos três testes. Lint, pastas, flags, portas e Tailwind são fáceis de trocar e ficam documentados em `docs/web/` |
| 23 | O documento OpenAPI e os tipos gerados são versionados, e o CI falha quando divergem do gerado. Um comando regera os dois: `pnpm generate` | Diverge do exemplo de geração de código do Turborepo, que gera sem versionar, numa task da qual o `build` depende. Aqui o diff mostra a mudança de contrato na revisão, e a imagem do web, que o `turbo prune web` monta sem a API, não precisa gerar nada |
| 24 | No `SIGTERM`, o web termina as requisições em andamento e sai com **143**, o padrão do servidor standalone. A API sai com 0 | 143 (128 + 15) é a saída de um processo encerrado pelo sinal, e orquestradores a tratam como parada normal. Forçar o 0 com um `process.exit` cortaria as requisições em andamento, e um handler próprio reimplementaria o que o Next já faz |

## Layout final

Ao fim do PR 4, o que muda no repositório:

```
.
├── .mcp.json                    MCP next-devtools
├── apps/
│   ├── api/
│   │   ├── Dockerfile.dockerignore  contexto de build da imagem da API (PR 4)
│   │   ├── openapi.json         documento OpenAPI versionado (PR 2)
│   │   ├── turbo.json           task openapi (PR 2)
│   │   └── src/openapi.cli.ts   grava o openapi.json (PR 2)
│   └── web/
│       ├── .claude/skills/      skills do Next
│       ├── AGENTS.md            com o bloco nextjs-agent-rules
│       ├── CLAUDE.md            @AGENTS.md
│       ├── Dockerfile           (PR 4)
│       ├── Dockerfile.dockerignore  contexto de build da imagem do web (PR 4)
│       ├── .env.example         API_URL=http://localhost:4000
│       ├── .dependency-cruiser.cjs
│       ├── eslint.config.mjs
│       ├── next.config.ts
│       ├── package.json
│       ├── playwright.config.ts
│       ├── tsconfig.json
│       ├── turbo.json           configuração das tasks só do web
│       ├── vitest.config.ts
│       ├── public/
│       ├── src/
│       │   ├── app/             só arquivos especiais do Next: layout, page, error, not-found
│       │   │   └── health/page.tsx
│       │   ├── components/      UI compartilhada (vazia até o primeiro uso)
│       │   ├── features/
│       │   │   └── health/      leitura do health, componentes e testes
│       │   ├── lib/
│       │   │   ├── api/         cliente da API (server-only) e schema.d.ts gerado
│       │   │   └── env.ts       ambiente validado com Zod (server-only)
│       │   └── instrumentation.ts
│       └── test/
│           ├── e2e/             specs do Playwright (*.e2e-spec.ts)
│           ├── fake-api.ts      API falsa em node:http
│           ├── server-only.ts   módulo vazio no lugar do server-only, para o Vitest
│           └── image/smoke.sh   (PR 4)
└── docs/
    └── web/{tutorials,how-to,reference,explanation}/
```

O `.dockerignore` da raiz sai no PR 4: cada imagem tem o seu, ao lado do Dockerfile.

## Riscos e verificações

| Risco | Como verificar | Se falhar |
|---|---|---|
| O openapi-typescript e o openapi-fetch não recebem mais atualizações, nem de segurança | Os gatilhos do [ADR 0019](../../../adr/0019-gerar-o-cliente-da-api-com-openapi-typescript-e-openapi-fetch.md): precisar do TypeScript 7, um alerta de segurança, ou o fork `openapi-typesafe` ficar estável com mais de um mantenedor | Trocar pelo fork, que gera a mesma saída, ou pelo orval no modo `single` |
| Um componente que lê a API sem `connection()` faz o build gravar o resultado como estático, sem erro | Critério do PR 3: sem `API_URL` no build, a saída mostra `◐ /health` e o HTML pré-renderizado não tem o estado da API | O componente chama `await connection()` antes de ler o ambiente ou a API |
| O ESLint 10 com plugins do `eslint-config-next` que ainda não o declaram (react, import, jsx-a11y) | `pnpm lint` no PR 3. A documentação do Next diz que suporta ESLint 9 e 10, e o pacote aplica `fixupPluginRules` | ESLint 9, até os plugins declararem o 10 |
| O Playwright no CI precisa dos navegadores, e o download pesa no job | Tempo do job `Test (e2e)` antes e depois (PR 3) | Só o shell headless do Chromium (`--only-shell`). Sem cache dos navegadores: a [documentação do Playwright](https://playwright.dev/docs/ci) o desaconselha |
| O `--affected` com clone raso, ou sem a ref da base, marca tudo como afetado | Um PR só de API sem tasks do web no log (PR 4) | `fetch-depth: 0` com `filter: blob:none` e `TURBO_SCM_BASE`, como na [documentação](https://turborepo.dev/docs/crafting-your-repository/constructing-ci) |
| A versão de segurança do Next marcada para 2026-12-15 | Conferir `npm view next version` antes de abrir o PR 3 | Usar a versão de segurança, que sai na linha 16.5.x |
| O bloco gerenciado do `AGENTS.md` muda a cada upgrade do Next | Rodar `next dev` depois do commit não deixa diff (PR 3) | O diff entra no PR do upgrade |

## Evolução prevista

| O quê | Gatilho | Mudança |
|---|---|---|
| Autenticação no web | A primeira página que exija usuário logado | Spec própria. Proposta da pesquisa: Server Action de login que grava os tokens em cookies httpOnly, a DAL com `verifySession`, o `proxy.ts` só com checagem otimista e o refresh tratando trocas concorrentes, num `fetch` próprio passado ao cliente da API. Sem framework de autenticação |
| Páginas dos links de email | A autenticação no web | As páginas de verificação de email, redefinição de senha e convite, e as três variáveis `*_URL` da API apontando para o web |
| Formulários | O primeiro formulário | Server Action + `useActionState` + Zod. React Hook Form só para formulário complexo no navegador |
| Feature de referência do web | A primeira feature de negócio | Tarefas, espelhando a `tasks` da API, com o how-to "criar uma feature" do web |
| shadcn/ui | O primeiro formulário ou diálogo | `shadcn init` em `apps/web`. Num `packages/ui` só quando houver um segundo front |
| Navegador falando com a API | Polling, atualização ao vivo ou cache compartilhado no navegador | Route Handler como BFF, com mapa fixo de rotas, e TanStack Query hidratado do servidor |
| Gerador do contrato | Um dos gatilhos do [ADR 0019](../../../adr/0019-gerar-o-cliente-da-api-com-openapi-typescript-e-openapi-fetch.md) | Fork `openapi-typesafe` ou orval, com ADR novo que substitui o 0019 |
| TypeScript 7 | O typescript-eslint, o dependency-cruiser e o gerador do contrato aceitarem o 7 | Os dois apps sobem juntos |
| oxlint no web | A documentação do Next passar a cobrir o oxlint, ou o lint do web pesar no CI | `oxlint` com o plugin `nextjs` e as regras do React Compiler, e um linter só no repositório |
| Skills de desempenho do Next | A primeira página com problema de desempenho ou de bundle | `next-performance` e `next-bundle-optimizer` em `apps/web/.claude/skills/` |
| React Compiler | O compilador em Rust ficar estável | `reactCompiler: true` |
| i18n | Um projeto com mais de um idioma | next-intl |
| Pacotes compartilhados | Um segundo app que divida código com o web | `packages/*` compilados, com `catalog:` e `workspace:*` do pnpm |
| Cache remoto | O CI passar de 10 minutos | Continua o da [spec da migração](../migracao-monorepo.md#evolução-prevista) |
| Publicar as imagens | O primeiro ambiente que puxe imagem de registry | Job de publicação por tag, com as duas imagens |

## Termos do glossário

Entram no `docs/glossario.md` no PR indicado:

- **Documento OpenAPI versionado** (PR 2): o `apps/api/openapi.json`, gerado da API sem subir o servidor HTTP e igual ao servido em `/docs-json`. É o contrato de onde saem os tipos do cliente da API.
- **Web** (PR 3): o app Next.js em `apps/web`. _Evitar_: front, frontend, site.
- **Cliente da API** (PR 3): o `fetch` tipado do web, criado com os tipos gerados do documento OpenAPI versionado, que só roda no servidor do Next.
- **Navegador** (PR 3): onde roda o código que o web envia ao usuário. _Não confundir_ com Client Component, que roda no navegador e também no servidor, na primeira renderização.

Mudam:

- **App** (PR 3): "Hoje só `api`" passa a "`api` e `web`", e o "_Não confundir_ com a aplicação" sai.
- **Aplicação** (PR 3): deixa de ser sinônimo da API em execução. O verbete vira _Evitar_ fora de `docs/api/`: diga "a API" ou "o web". Dentro de `docs/api/`, que só fala da API, os cerca de 100 usos atuais ficam como estão. Os cerca de 25 usos de fora de `docs/api/` são revistos no PR 3: glossário, `README.md`, `REVIEW.md`, `docs/reference/entrega.md`, `docs/reference/monorepo.md` e o how-to de começar um projeto.
- **Feature** (PR 3): passa a valer para os dois apps: pasta de `src/` de um app com uma fatia do negócio, isolada das outras features. Na API, é um módulo Nest; no web, uma pasta de `src/features/` com a leitura da API, os componentes e os testes.
- **Regra de arquitetura** (PR 3): restrição sobre imports verificada pelo dependency-cruiser no `lint:arch` de cada app, e não só no da API.
- **Imagem de produção** (PR 4): a imagem Docker de cada app, construída pelo `apps/<app>/Dockerfile`.
- **CI** e **Dependabot** (PR 4): o job `image` e as imagens base passam a cobrir os dois apps.
- **Encerramento** (PR 4): o verbete diz que o web, no `SIGTERM`, termina as requisições em andamento e sai com 143, e a API sai com 0.

## Revisão de 2026-12-07

A spec foi conferida contra a documentação empacotada no `next@16.5.1` e no `turbo@2.11.13`, as skills e o código instalado do Nest, o Context7, `npm view` e as páginas oficiais do Playwright, do Docker, do GitHub e do Dependabot. O que dependia de comportamento foi testado em projetos descartáveis: um app Next 16.5.1, um workspace pnpm com turbo, o boot da API em modo preview e os geradores de contrato sobre o documento real da API.

**Mudou por fato novo:**

- **O openapi-typescript e o openapi-fetch estão em modo de manutenção** desde 2026-09-19 ([anúncio](https://github.com/openapi-ts/openapi-typescript/issues/2874)). Ficaram, com os gatilhos de saída no ADR 0019 (decisão 5).
- **O TypeScript 7 é o `latest` do npm**, mas quebra o lint, as regras de arquitetura e o gerador. O web fica na 6.0, como a API (decisão 2).

**Mudou porque o plano falharia como estava escrito:**

- O `client.ts` chamava `loadEnv()` no topo do módulo, e o `next build` sem `API_URL` quebrava ao carregar a página. O cliente passa a ser criado sob demanda, e o componente chama `connection()` antes (decisão 7, PR 3).
- Um erro na `register()` não encerra o `next start` nem o servidor standalone, que seguem respondendo 500. A `register()` chama `process.exit(1)` (decisão 10).
- O servidor standalone sai com 143 no `SIGTERM`, e o smoke esperava 0 (decisão 24, PR 4).
- Sem adaptador, `NestFactory.create(AppModule, { preview: true })` procura o `@nestjs/platform-express`, que não está instalado, e sai com 1 (PR 2).
- Com a task `openapi` no `turbo.json` da raiz, `turbo run openapi` rodava também o `next build` do web (PR 2).
- O `.dockerignore` da raiz é uma lista do que entra; acrescentar exclusões não mudava nada, e o contexto do web ficava sem o `turbo.json` (PR 4).
- O `server-only` lança erro ao ser importado no Vitest, e o `testMatch` padrão do Playwright não encontra `*.e2e.ts` (PR 3).

**Mudou para seguir a fonte oficial:** o Tailwind com `@tailwindcss/turbopack` (decisão 13), o MCP com `npx -y next-devtools-mcp@latest` (decisão 18), o Prettier por `eslint-config-prettier/flat` e o `eslint-config-next` em `devDependencies` (PR 3), o e2e contra o `server.js` standalone depois do PR 4, sem cache dos navegadores do Playwright, e a imagem com `--chown=node:node` como o exemplo oficial do Next (PR 4).

**Mudou por decisão do mantenedor:** os verbetes do glossário que passam a valer para os dois apps, a citação do guia de segurança (decisão 4), a justificativa do ESLint (decisão 11), os nomes dos arquivos de teste (decisão 12), as portas dos smokes (decisão 14), as skills instaladas (PR 3), o `--affected` com as lacunas tratadas (decisão 19) e o código gerado versionado como divergência registrada (decisão 23).

**Riscos que saíram da tabela, porque os testes os resolveram:**

- o documento gerado em modo preview, sem `.env`, banco nem SMTP, é idêntico, byte a byte, ao servido em `/docs-json`;
- a `register()` não roda no `next build`;
- o `next start` com `output: 'standalone'` mostra um aviso e funciona;
- `AbortSignal.timeout` antes do `fetch` não quebra a pré-renderização (o `Date.now()` quebra).
