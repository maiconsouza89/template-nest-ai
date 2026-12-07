# Web com Next.js

Spec aprovada em 2026-12-07. Acrescenta ao template um app web Next.js 16.5 em `apps/web`, só com o esqueleto, em quatro pull requests depois deste, que é só de documentação.

**Base:** a [pesquisa](../../research/web-nextjs/relatorio.md) e uma sessão de perguntas com o mantenedor em 2026-12-07.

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
| 2 | Next.js **16.5** com App Router, React 19.3 e Turbopack | É o estável em 2026-12-07 ([pesquisa](../../research/web-nextjs/relatorio.md#o-que-mudou-nas-duas-últimas-majors)) |
| 3 | Servidor Node self-hosted, com `output: 'standalone'` numa imagem própria, sem Vercel nem export estático | Mesmo modelo de imagem, CI e smoke da API, e caminho aberto para a sessão no servidor. [ADR 0018](../../../adr/0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md) |
| 4 | O web chama a API **só do servidor**, por `src/lib/api/` com `import 'server-only'`. A URL vem de `API_URL`, lida em runtime | Sem CORS, sem URL interna no bundle e com uma imagem que serve qualquer ambiente. É a DAL do guia de segurança do Next. [ADR 0018](../../../adr/0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md) |
| 5 | Contrato pelo documento OpenAPI versionado em `apps/api/openapi.json`, com os tipos gerados por **openapi-typescript** e o cliente **openapi-fetch**, ambos com versão exata | O diff do documento num PR mostra a mudança de contrato, e o cliente não impõe camada de dados. [ADR 0019](../../../adr/0019-gerar-o-cliente-da-api-com-openapi-typescript-e-openapi-fetch.md) |
| 6 | Estrutura em `src/`: `app/` só com as rotas, `features/<feature>/`, `components/` e `lib/`. Os imports vão num sentido só, e uma feature não importa outra | Espelha a API e se verifica com o dependency-cruiser. Referência: bulletproof-react |
| 7 | `cacheComponents: true` e `partialPrefetching: true` | É o modelo para onde o Next vai. A página de health é o exemplo de componente dinâmico dentro de `<Suspense>` |
| 8 | `typedRoutes: true`, com o `check-types` rodando `next typegen` antes do `tsc` | Link para rota inexistente vira erro no `pnpm lint` |
| 9 | React Compiler desligado, com as regras dele do `eslint-plugin-react-hooks` ativas | Ganho quase nulo no esqueleto e build mais lento com o plugin Babel |
| 10 | O ambiente é validado com Zod 4 em `src/lib/env.ts` (`server-only`), no boot, pela `register()` de `src/instrumentation.ts`. As respostas da API não são validadas em runtime | Como na API, uma variável faltando derruba o processo na hora. Os tipos gerados já são o contrato |
| 11 | Lint com **ESLint** (`eslint-config-next/core-web-vitals` + `eslint-config-prettier`) no web, e o oxlint fica na API | Escolha do mantenedor: a configuração que a documentação do Next mostra, com as regras completas de hooks. Ficam dois linters no repositório |
| 12 | Testes: Vitest + Testing Library (jsdom) na task `test`, e Playwright na task `test:e2e`, contra o build de produção e uma **API falsa** em `node:http` | O e2e do web fica hermético, sem Docker nem banco. O contrato já é verificado pelos tipos e pelo check do documento |
| 13 | Tailwind CSS 4, sem biblioteca de componentes | O esqueleto quase não tem UI. O shadcn/ui copia código, e inicializá-lo agora seria adivinhar o design |
| 14 | Portas: front na faixa 3xxx (o web na **3000**) e back na faixa 4xxx (a API na **4000**) | Decisão do mantenedor. O web fica na porta padrão do Next, e a mudança da API é uma quebra num PR próprio |
| 15 | O app se chama `web` (pacote `web`). A documentação vai para `docs/web/{tutorials,how-to,reference,explanation}/` e as instruções do agente para `apps/web/AGENTS.md` + `CLAUDE.md` com `@AGENTS.md` | Mesma forma da API. Uma sessão no web não carrega as instruções do Nest |
| 16 | Os escopos de commit do web levam o prefixo `web/` (`feat(web/health): ...`), e o app inteiro usa `web` | `auth` e `tasks` vão existir nos dois apps. Os escopos da API não mudam |
| 17 | O bloco gerenciado do Next (`agentRules`) fica no `apps/web/AGENTS.md`, versionado. `experimental.agentUpgrade` e `experimental.agentFeedback` ficam desligados | O bloco acompanha cada upgrade sem trabalho nosso. A regra de não mexer no `AGENTS.md` vale para o da raiz |
| 18 | Fontes de consulta do agente no web, nesta ordem: a documentação empacotada do Next, as skills do Next em `apps/web/.claude/skills/`, o Context7 e a web. O MCP `next-devtools` fica no `.mcp.json` da raiz | Espelha as fontes da API, com a documentação da versão instalada em primeiro |
| 19 | No CI: `--affected` nos jobs `checks` e `test` dos pull requests, e o job `image` em matriz `[api, web]`, só no push de tag e sem publicar, como hoje | Com dois apps, rodar só o afetado passa a valer: é o gatilho da [spec da migração](../migracao-monorepo.md#evolução-prevista) |
| 20 | A interface do esqueleto fica em pt-BR (`<html lang="pt-BR">`), sem biblioteca de i18n, e o código em inglês | Mesma convenção de idioma da API e dos documentos |
| 21 | `pnpm dev` sobe os dois apps, e `pnpm web:dev` sobe só o web. O `docker-compose.yml` não muda | Simétrico ao `pnpm start:dev` da API. No dia a dia, os apps rodam fora de container |
| 22 | Dois ADRs: 0018 (Next self-hosted, chamando a API só do servidor) e 0019 (contrato com openapi-typescript + openapi-fetch). Ficam `proposed` no PR 0, e cada um passa a `accepted` no PR que o implementa: o 0019 no PR 2 e o 0018 no PR 3 | Só esses passam nos três testes. Lint, pastas, flags, portas e Tailwind são fáceis de trocar e ficam documentados em `docs/web/` |

## Layout final

Ao fim do PR 4, o que muda no repositório:

```
.
├── .mcp.json                    MCP next-devtools
├── apps/
│   ├── api/
│   │   └── openapi.json         documento OpenAPI versionado (PR 2)
│   └── web/
│       ├── .claude/skills/      skills do Next
│       ├── AGENTS.md            com o bloco nextjs-agent-rules
│       ├── CLAUDE.md            @AGENTS.md
│       ├── Dockerfile           (PR 4)
│       ├── .env.example         API_URL=http://localhost:4000
│       ├── .dependency-cruiser.cjs
│       ├── eslint.config.mjs
│       ├── next.config.ts
│       ├── package.json
│       ├── playwright.config.ts
│       ├── postcss.config.mjs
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
│           ├── e2e/             specs do Playwright
│           ├── fake-api.ts      API falsa em node:http
│           └── image/smoke.sh   (PR 4)
└── docs/
    └── web/{tutorials,how-to,reference,explanation}/
```

## Riscos e verificações

| Risco | Como verificar | Se falhar |
|---|---|---|
| Gerar o documento OpenAPI exige subir a API, com banco e todas as variáveis de ambiente | Rodar `pnpm turbo run openapi` com o compose parado e sem `apps/api/.env` (PR 2) | Gerar o documento pelo e2e, com `toMatchFileSnapshot` do Vitest, e o web lendo o arquivo versionado |
| `NestFactory.create(AppModule, { preview: true })` pode não dar ao `SwaggerModule` os controllers, ou dar um documento diferente do servido | O e2e compara o arquivo versionado com `GET /docs-json` (PR 2) | Boot completo sem `listen`, com valores fictícios só para as variáveis obrigatórias que nada usa sem conexão |
| A `register()` do `instrumentation.ts` pode rodar também no `next build`, que não tem `API_URL` | `pnpm turbo run build` sem `apps/web/.env.local` (PR 3) | Pular a validação quando `process.env.NEXT_PHASE === 'phase-production-build'` |
| Um erro lançado na `register()` pode não encerrar o `next start` | Critério de aceite do PR 3 e passo do smoke do PR 4 | Validar no `server.js` da imagem ou num script de boot que chame `loadEnv()` antes do `next start` |
| O servidor standalone pode não terminar com 0 depois de `SIGTERM` | Passo do smoke (PR 4) | Ajustar a imagem, por exemplo com `NEXT_MANUAL_SIG_HANDLE`, e documentar o comportamento |
| O Playwright no CI precisa dos navegadores, e o download pesa no job | Tempo do job `Test (e2e)` antes e depois (PR 3) | Só Chromium, com cache de `~/.cache/ms-playwright` pela versão do Playwright |
| O `--affected` com clone raso marca tudo como afetado | Um PR só de API sem tasks do web no log (PR 4) | `fetch-depth: 0` com `filter: blob:none`, como na [documentação](https://turborepo.dev/docs/crafting-your-repository/constructing-ci) |
| A versão de segurança do Next marcada para 2026-12-15 | Conferir `npm view next version` antes de abrir o PR 3 | Usar a versão de segurança, que é patch da 16.5 |
| O bloco gerenciado do `AGENTS.md` muda a cada upgrade do Next | Rodar `next dev` depois do commit não deixa diff (PR 3) | O diff entra no PR do upgrade |

## Evolução prevista

| O quê | Gatilho | Mudança |
|---|---|---|
| Autenticação no web | A primeira página que exija usuário logado | Spec própria. Proposta da pesquisa: Server Action de login que grava os tokens em cookies httpOnly, a DAL com `verifySession`, o `proxy.ts` só com checagem otimista e o refresh tratando trocas concorrentes. Sem framework de autenticação |
| Páginas dos links de email | A autenticação no web | As páginas de verificação de email, redefinição de senha e convite, e as três variáveis `*_URL` da API apontando para o web |
| Formulários | O primeiro formulário | Server Action + `useActionState` + Zod. React Hook Form só para formulário complexo no navegador |
| Feature de referência do web | A primeira feature de negócio | Tarefas, espelhando a `tasks` da API, com o how-to "criar uma feature" do web |
| shadcn/ui | O primeiro formulário ou diálogo | `shadcn init` em `apps/web`. Num `packages/ui` só quando houver um segundo front |
| Navegador falando com a API | Polling, atualização ao vivo ou cache compartilhado no navegador | Route Handler como BFF, com mapa fixo de rotas, e TanStack Query hidratado do servidor |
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
