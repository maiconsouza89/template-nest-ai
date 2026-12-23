# AGENTS.md do app `web`


O bloco abaixo é escrito pelo `next dev` e acompanha a versão instalada do Next: não o edite, e commite a mudança quando um upgrade o alterar.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->


Complementa o `AGENTS.md` da raiz, que traz o fluxo de entrega, a documentação e os commits. Os caminhos abaixo são relativos a `apps/web/`, salvo os de `docs/`.

## Projeto
Web em Next.js 16.5 (App Router, React 19, Turbopack), self-hosted. Chama a API só pelo servidor, com tipos gerados do documento OpenAPI versionado. TypeScript, Tailwind CSS 4, shadcn/ui com Base UI, Zod, Vitest e Playwright. A interface fica em pt-BR e o código em inglês.

## Comandos
Os checks da entrega rodam da raiz, pelo Turborepo (`pnpm lint`, `pnpm build`, `pnpm test`, `pnpm test:e2e`, `pnpm test:journey`). Da raiz também:

```bash
pnpm web:dev                # só o web, em http://localhost:3000, lendo apps/web/.env.local
pnpm generate               # regrava o documento OpenAPI e src/lib/api/schema.d.ts; rode após mudar a API
```

Os scripts que só existem neste app rodam com o filtro, de qualquer pasta:

```bash
pnpm --filter web lint:arch                 # só as regras de arquitetura
pnpm --filter web test:watch                # testes de unidade em watch
pnpm --filter web exec playwright install --only-shell chromium   # uma vez, antes do primeiro test:e2e ou test:journey
```

## Fontes de consulta
Em toda tarefa que toca código Next, consulte antes de escrever. Quando as fontes divergirem, vale a primeira:
1. A documentação empacotada na versão instalada, em `node_modules/next/dist/docs/` (a partir de `apps/web/`). O conhecimento do framework vem dela, e não das skills.
2. As skills do Next em `.claude/skills/`, na raiz: `next-dev-loop` (verifica a mudança com o `next dev` e um navegador; precisa da CLI [`agent-browser`](https://github.com/vercel-labs/agent-browser), opcional, que o template não instala), `next-cache-components-optimizer` e `next-partial-prefetching-optimizer`.
3. A skill `shadcn`, em `.claude/skills/`, na raiz, numa tarefa que cria ou muda um componente de `src/components/ui/` ou um formulário.
4. Context7 (MCP `context7`: `resolve-library-id`, depois `query-docs`).
5. Documentação oficial na web.

Com o `pnpm web:dev` rodando, o MCP `next-devtools`, do `.mcp.json` da raiz, dá os erros, as rotas e os logs do app em execução. O MCP `shadcn`, do mesmo arquivo, busca, mostra e instala componentes do registro do shadcn/ui.

As skills do Nest (`nestjs-*`), também em `.claude/skills/`, não valem aqui.

## Regras do app
- A API só se chama do servidor, por um arquivo de dados de `src/features/<feature>/` (`*.api.ts`), que recebe o cliente e devolve um resultado simples, sem React nem Next, ou por `src/lib/session/`. Quem cria o cliente é a Server Action ou o Server Component: `getRequestApi()`, de `src/lib/api/request-api.ts`, ou, numa rota que exige login, `getAuthenticatedApi()`. Uma página ou um componente não chama a API direto.
- Toda página nasce fechada: o proxy (`src/proxy.ts`) só olha o cookie. A página e cada Server Action fechada chamam `getCurrentUser()`, de `src/lib/session/current-user.ts`. Uma ação que só faz uma chamada à API pode usar `getAuthenticatedApi()` no lugar, e a chamada é a checagem: com um 401, a ação chama `endRefusedSession()`. Uma rota pública entra na lista de `src/lib/session/route-access.ts`.
- Um formulário fica fora de `<Suspense>`, para funcionar sem JavaScript, e mostra os erros como em `docs/web/reference/componentes.md`. O que o formulário precisa da URL chega por um pedaço dentro de `<Suspense>`; se ele não funciona sem esse valor, como o de `/verify-email`, é o formulário inteiro que fica dentro.
- Um componente que lê o ambiente ou a API chama `await connection()`, de `next/server`, antes. Sem isso, o build grava o resultado como HTML estático.
- Nada que dependa de cookie ou da API entra em `'use cache'`.
- Um componente dinâmico fica dentro de `<Suspense>`. A exceção é a rota bloqueante, que lê a API fora dele e exporta `instant = false` para o conteúdo aparecer sem JavaScript; hoje, a área da organização, a área da conta e `/getting-started` (`docs/web/reference/arquitetura.md`, seção Rota bloqueante). Uma página nova fica com o `<Suspense>`.
- Nada no topo de um módulo lê o ambiente: `loadEnv()`, `createApiClient()` e `getRequestApi()` só são chamados dentro de função. O `next build` carrega os módulos das páginas sem as variáveis.
- O cliente da API não usa `client.use()`: o middleware do openapi-fetch chama `Math.random()` e quebra a pré-renderização.
- Depois de mudar uma rota ou um schema da API, rode `pnpm generate` e commite os dois arquivos gerados.
- Antes de escrever um teste, leia em `docs/web/reference/testes.md` a seção O que vai em cada camada: ela diz o que fica no e2e e o que vai para o Vitest.
- Uma rota nova é um `page.tsx` em `src/app/`, e a lógica dela fica em `src/features/`. `src/app/` só tem os arquivos especiais do Next.
- Os imports vão num sentido só: `app` → `features` → `components` e `lib`. Uma feature não importa outra. O `pnpm lint` reprova o contrário.

O detalhe de cada convenção está em `docs/web/`, na raiz do repositório:
- `docs/web/reference/`: [arquitetura](../../docs/web/reference/arquitetura.md), [configuração](../../docs/web/reference/configuracao.md), [cliente da API](../../docs/web/reference/cliente-da-api.md), [sessão](../../docs/web/reference/sessao.md), [páginas de conta](../../docs/web/reference/paginas-de-conta.md), [organizações](../../docs/web/reference/organizacoes.md), [organização ativa](../../docs/web/reference/organizacao-ativa.md), [tarefas](../../docs/web/reference/tarefas.md), [shell](../../docs/web/reference/shell.md), [tema](../../docs/web/reference/tema.md), [primeiros passos](../../docs/web/reference/primeiros-passos.md), [componentes](../../docs/web/reference/componentes.md) e [testes](../../docs/web/reference/testes.md). Leia o do que a tarefa toca antes de mexer nele.
- `docs/web/how-to/`: [chamar uma rota da API](../../docs/web/how-to/chamar-uma-rota-da-api.md), [criar uma página](../../docs/web/how-to/criar-uma-pagina.md), [proteger uma página](../../docs/web/how-to/proteger-uma-pagina.md), [adicionar um item à navegação](../../docs/web/how-to/adicionar-um-item-a-navegacao.md), [adicionar um item à paleta](../../docs/web/how-to/adicionar-um-item-a-paleta.md), [adicionar uma variável de ambiente](../../docs/web/how-to/adicionar-variavel-de-ambiente.md) e [rodar a imagem de produção](../../docs/web/how-to/rodar-a-imagem-de-producao.md).
- `docs/web/explanation/`: [por que o web só chama a API do servidor](../../docs/web/explanation/por-que-o-web-so-chama-a-api-do-servidor.md), [por que a sessão fica no banco da API](../../docs/web/explanation/por-que-a-sessao-fica-no-banco-da-api.md) e [por que o tema e o menu lateral não são lidos no servidor](../../docs/web/explanation/por-que-o-tema-e-o-menu-lateral-nao-sao-lidos-no-servidor.md).
- `docs/adr/`: o porquê das decisões (0018, 0019, 0020, 0022, 0023, 0026 e 0027).
- `docs/glossario.md`: os termos do projeto.


