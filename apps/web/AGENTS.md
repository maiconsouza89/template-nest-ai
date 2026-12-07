# AGENTS.md do app `web`

Complementa o `AGENTS.md` da raiz, que traz o fluxo de entrega, a documentação e os commits. Os caminhos abaixo são relativos a `apps/web/`, salvo os de `docs/`.

## Projeto
Web em Next.js 16.5 (App Router, React 19, Turbopack), self-hosted. Chama a API só pelo servidor, com tipos gerados do documento OpenAPI versionado. TypeScript, Tailwind CSS 4, Zod, Vitest e Playwright. A interface fica em pt-BR e o código em inglês.

## Comandos
Os checks da entrega rodam da raiz, pelo Turborepo (`pnpm lint`, `pnpm build`, `pnpm test`, `pnpm test:e2e`). Da raiz também:

```bash
pnpm web:dev                # só o web, em http://localhost:3000, lendo apps/web/.env.local
pnpm generate               # regrava o documento OpenAPI e src/lib/api/schema.d.ts; rode após mudar a API
```

Os scripts que só existem neste app rodam com o filtro, de qualquer pasta:

```bash
pnpm --filter web lint:arch                 # só as regras de arquitetura
pnpm --filter web test:watch                # testes de unidade em watch
pnpm --filter web exec playwright install --only-shell chromium   # uma vez, antes do primeiro test:e2e
```

## Fontes de consulta
Em toda tarefa que toca código Next, consulte antes de escrever. Quando as fontes divergirem, vale a primeira:
1. A documentação empacotada na versão instalada, em `node_modules/next/dist/docs/` (a partir de `apps/web/`). O conhecimento do framework vem dela, e não das skills.
2. As skills do Next em `.claude/skills/`: `next-dev-loop` (verifica a mudança com o `next dev` e um navegador; precisa da CLI [`agent-browser`](https://github.com/vercel-labs/agent-browser), opcional, que o template não instala), `next-cache-components-optimizer` e `next-partial-prefetching-optimizer`.
3. Context7 (MCP `context7`: `resolve-library-id`, depois `query-docs`).
4. Documentação oficial na web.

Com o `pnpm web:dev` rodando, o MCP `next-devtools`, do `.mcp.json` da raiz, dá os erros, as rotas e os logs do app em execução.

As skills do Nest, de `apps/api/.claude/skills/`, não valem aqui.

## Regras do app
- A API só se chama do servidor, por uma função de `src/features/<feature>/`, com o cliente de `src/lib/api/client.ts`. Uma página ou um componente não chama a API direto.
- Um componente que lê o ambiente ou a API chama `await connection()`, de `next/server`, antes. Sem isso, o build grava o resultado como HTML estático.
- Nada que dependa de cookie ou da API entra em `'use cache'`.
- Um componente dinâmico fica dentro de `<Suspense>`.
- Nada no topo de um módulo lê o ambiente: `loadEnv()` e `getApiClient()` só são chamados dentro de função. O `next build` carrega os módulos das páginas sem `API_URL`.
- O cliente da API não usa `client.use()`: o middleware do openapi-fetch chama `Math.random()` e quebra a pré-renderização.
- Depois de mudar uma rota ou um schema da API, rode `pnpm generate` e commite os dois arquivos gerados.
- Uma rota nova é um `page.tsx` em `src/app/`, e a lógica dela fica em `src/features/`. `src/app/` só tem os arquivos especiais do Next.
- Os imports vão num sentido só: `app` → `features` → `components` e `lib`. Uma feature não importa outra. O `pnpm lint` reprova o contrário.

O detalhe de cada convenção está em `docs/web/`, na raiz do repositório:
- `docs/web/reference/`: [arquitetura](../../docs/web/reference/arquitetura.md), [configuração](../../docs/web/reference/configuracao.md), [cliente da API](../../docs/web/reference/cliente-da-api.md) e [testes](../../docs/web/reference/testes.md). Leia o do que a tarefa toca antes de mexer nele.
- `docs/web/how-to/`: [chamar uma rota da API](../../docs/web/how-to/chamar-uma-rota-da-api.md), [criar uma página](../../docs/web/how-to/criar-uma-pagina.md), [adicionar uma variável de ambiente](../../docs/web/how-to/adicionar-variavel-de-ambiente.md) e [rodar a imagem de produção](../../docs/web/how-to/rodar-a-imagem-de-producao.md).
- `docs/web/explanation/`: [por que o web só chama a API do servidor](../../docs/web/explanation/por-que-o-web-so-chama-a-api-do-servidor.md).
- `docs/adr/`: o porquê das decisões (0018 e 0019).
- `docs/glossario.md`: os termos do projeto.

O bloco abaixo é escrito pelo `next dev` e acompanha a versão instalada do Next: não o edite, e commite a mudança quando um upgrade o alterar.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
