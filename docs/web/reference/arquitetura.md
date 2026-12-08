# Arquitetura do web

Referência de como o código do web é organizado: as pastas de `apps/web/src/`, o sentido dos imports, o que o lint verifica, o que só roda no servidor e as regras de Cache Components. A sessão e o proxy têm referência própria, em [Sessão](sessao.md), os componentes, em [Componentes](componentes.md), e as páginas da autenticação, em [Páginas de conta](paginas-de-conta.md). O porquê de o web chamar a API só do servidor está no [ADR 0018](../../adr/0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md).

## Pastas

| Pasta | O que fica | Importa de |
|---|---|---|
| `src/app/` | As rotas, só com os arquivos especiais do Next: `layout.tsx`, `page.tsx`, `route.ts`, `error.tsx`, `not-found.tsx` e `globals.css`. Uma página compõe o que as features exportam. Um Route Handler (`route.ts`) só lê a requisição e responde: a lógica dele fica em `features` ou em `lib`, como a de `session/refresh/route.ts`, que é o `renewSession()` de `lib/session`. | `features`, `components`, `lib` (menos `lib/api`) |
| `src/features/<feature>/` | Uma parte do negócio: as funções que chamam a API, as Server Actions, os componentes e os testes dela. Hoje há quatro: `health`, `auth` (login, logout, cadastro, verificação de email, redefinição de senha e o menu do cabeçalho), `account` (o conteúdo de `/account`) e `invitations` (o preview e o aceite do convite, e o alerta de `/account` depois do aceite). | `components`, `lib` |
| `src/components/` | Interface compartilhada por mais de uma feature. Em `ui/` ficam os [componentes do shadcn/ui](componentes.md). | `lib` (menos `lib/api`) |
| `src/lib/` | Infraestrutura: o ambiente (`env.ts`), o cliente da API e as mensagens dos erros dela (`api/`), a [sessão](sessao.md) (`session/`) e o que mais de uma feature lê da requisição: a query string de uma página (`search-params.ts`), os campos de um formulário (`form-data.ts`) e os caminhos do convite, que `auth` e `invitations` montam (`invitation-paths.ts`). | nada acima |
| `src/instrumentation.ts` | Valida o ambiente quando o servidor sobe. | `lib/env` |
| `src/proxy.ts` | Roda antes de toda rota: a checagem otimista da sessão. Veja [Sessão](sessao.md#proxy). | `lib/env`, `lib/session` |
| `test/` | A API falsa, o substituto do `server-only` e os e2e. | qualquer pasta |

`src/lib/session/` é a única pasta de `lib/` que chama a API, além de `lib/api/`: a sessão é usada por várias features, que não podem importar umas às outras.

- Os imports vão num sentido só: `app` → `features` → `components` e `lib`.
- Uma feature não importa outra. O que duas features dividem vai para `components/` ou `lib/`, ou a página compõe as duas. Quando o que uma mostra depende de um dado da outra, a página passa uma função como `children`: em `/register/invitation`, o `PreviewedInvitation`, de `invitations`, pede o preview e chama `children` com ele, que desenha o `InvitationRegisterForm`, de `auth`.
- Não há arquivo barril (`index.ts`): quem usa importa o arquivo direto, com o alias `@/`, que aponta para `src/`.
- Um componente usado por uma feature só fica na pasta dela. Ele vai para `src/components/` quando a segunda feature precisar.

A feature `health` mostra a divisão dentro de uma feature:

| Arquivo | Papel |
|---|---|
| `get-health.ts` | Chama a API e devolve um resultado simples. Não conhece o React nem o Next, e é testado no Vitest contra a API falsa. |
| `health-status.tsx` | Server Component assíncrono: chama `connection()`, depois `getHealth()`, e entrega o resultado à view. Só o e2e o cobre. |
| `health-status-view.tsx` | Componente síncrono que só recebe o resultado. É testado no Vitest com o Testing Library. |

## Regras do dependency-cruiser

As regras estão em `apps/web/.dependency-cruiser.cjs` e rodam em `pnpm lint`, pela task `lint:arch`. Todas são erro, e não há lista de violações conhecidas: corrija o código, não a regra.

| Regra | O que reprova |
|---|---|
| `not-to-app` | Um import de `src/app/` vindo de fora dela. |
| `feature-not-to-feature` | Uma feature importando outra. |
| `components-not-to-features-or-app` | `src/components/` importando de `features/` ou de `app/`. |
| `lib-not-to-upper-layers` | `src/lib/` importando de `features/`, `components/` ou `app/`. |
| `api-client-only-in-features` | `src/lib/api/` importado de fora de `src/features/` e de `src/lib/session/`: uma página ou um componente compartilhado chamando a API direto. |
| `no-circular` | Dependência circular. |
| `no-orphans` | Arquivo que ninguém importa. Exceções: os arquivos de `src/app/`, o `instrumentation.ts` e o `proxy.ts`, que o Next carrega, os `*.d.ts` e o código de teste. |
| `not-to-dev-dep` | Código do app importando uma dependência de desenvolvimento, salvo só o tipo. |
| `not-to-test-code` | Código do app importando um spec ou um arquivo de `test/`. |
| `no-non-package-json` | Pacote que não está no `apps/web/package.json`. |

O código de teste (`*.spec.ts`, `*.spec.tsx` e `test/`) fica fora das regras de direção: um spec importa o que precisa testar.

Para rodar só as regras: `pnpm --filter web lint:arch`.

## Código só de servidor

`src/lib/env.ts`, `src/lib/api/client.ts`, `src/lib/api/request-api.ts` e os arquivos de `src/lib/session/` que leem o cookie começam com `import 'server-only'`. Um arquivo `'use client'` que os importe, direto ou por outro módulo, quebra o `next build`:

```text
You're importing a module that depends on "server-only" into a React Client Component module.
```

É o que o dependency-cruiser não vê: ele confere pastas, e não se o arquivo roda no navegador. O resultado é que a `API_URL`, a `SESSION_SECRET`, os tokens e as respostas cruas da API nunca chegam ao bundle do navegador. Um dado que o navegador precisa chega como prop, de um Server Component, já reduzido ao que a tela mostra.

## Cache Components

O `next.config.ts` liga `cacheComponents`. Com ele, o `next build` pré-renderiza tudo o que não depende da requisição e deixa o resto para ser lido a cada requisição, dentro de um `<Suspense>`. Na saída do build, `○` marca a rota toda estática e `◐` a rota com parte dinâmica.

| Regra | Por quê |
|---|---|
| O componente que lê o ambiente ou a API chama `await connection()`, de `next/server`, antes de qualquer leitura. | Sem ele, o build executa o componente. A leitura falha sem `API_URL`, o `try/catch` da feature engole o erro, e a página sai estática com "API indisponível" gravado no HTML. |
| O `connection()` fica no componente, e não na função que chama a API. | A função continua testável no Vitest, fora do Next. |
| O componente dinâmico fica dentro de `<Suspense>`, com um fallback. | Fora dele, o `next build` falha. O fallback é o que vai no HTML pré-renderizado. |
| Nada no topo de um módulo lê o ambiente: `loadEnv()`, `createApiClient()` e `getRequestApi()` só são chamados dentro de função. | O `next build` carrega os módulos das páginas sem `API_URL`, e uma leitura no topo quebra o build. |
| Nada que dependa de cookie ou da API entra em `'use cache'`. | O resultado seria guardado e servido a outra requisição. |
| O cliente da API não usa `client.use()`. | O middleware do openapi-fetch chama `Math.random()`, que quebra a pré-renderização; veja [Cliente da API](cliente-da-api.md#sem-clientuse). |

Um `AbortSignal.timeout()` antes do `fetch` não quebra a pré-renderização. `Date.now()` e `Math.random()` fora de um componente dinâmico quebram.

## Antipatterns

| Antipattern | No lugar |
|---|---|
| Chamar a API de uma página, de `src/components/` ou de um Client Component | Uma função em `src/features/<feature>/`, chamada por um Server Component. |
| Variável `NEXT_PUBLIC_*` | Variável de servidor em `env.ts`, entregue ao navegador como prop. Veja [Adicionar uma variável de ambiente](../how-to/adicionar-variavel-de-ambiente.md). |
| `process.env` fora de `src/lib/env.ts` | `loadEnv()`. A exceção é o `NEXT_RUNTIME`, que o Next define, em `instrumentation.ts`. |
| Deixar a exceção da API subir até o `error.tsx` | `try/catch` na feature, devolvendo um estado que a página mostra. |
| Lógica, dados ou componentes próprios em `src/app/` | Numa feature; a página só compõe. |
| `fetch` direto para a API | O cliente tipado, `getRequestApi()`. |
| Proteger uma página só com o proxy | `getCurrentUser()` na página e em cada Server Action fechada. Veja [Proteger uma página](../how-to/proteger-uma-pagina.md). |
| Um formulário dentro de `<Suspense>` | O formulário no HTML pré-renderizado, para funcionar sem JavaScript; só o pedaço que lê a URL fica no `<Suspense>`. Veja [Componentes](componentes.md#erros-de-formulário). As exceções são [`/verify-email`](paginas-de-conta.md#verificar-o-email), [`/reset-password`](paginas-de-conta.md#redefinir-a-senha), [`/accept-invitation`](paginas-de-conta.md#aceitar-convite) e [`/register?invitation=`](paginas-de-conta.md#cadastro-a-convite), cujos formulários dependem do token da URL. |
| Validar em runtime a resposta da API | Os tipos gerados já são o contrato, e o CI falha quando ficam para trás do documento OpenAPI. |
