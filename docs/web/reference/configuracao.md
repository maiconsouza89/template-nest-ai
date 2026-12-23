# Configuração do web

Referência das variáveis de ambiente, da porta, das opções do `next.config.ts` e do bloco que o Next mantém no `apps/web/AGENTS.md`.

## Variáveis de ambiente

| Variável | Formato | Padrão | Para quê |
|---|---|---|---|
| `API_URL` | URL `http` ou `https`, como `http://localhost:4000` ou `http://api:4000` | obrigatória | Onde o servidor do web alcança a API. |

- O schema está em `apps/web/src/lib/env.ts`, com Zod, e só roda no servidor.
- O ambiente é validado quando o servidor sobe, pela `register()` de `apps/web/src/instrumentation.ts`, no `next dev` e no `next start`. Com uma variável inválida ou faltando, o processo escreve o erro e termina com código 1:

  ```text
  Config validation error:
  API_URL: Invalid input: expected string, received undefined
  ```

- O `next build` não valida o ambiente e não precisa da `API_URL`: ela é lida em runtime, e o mesmo build serve qualquer ambiente.
- Na sua máquina, as variáveis ficam em `apps/web/.env.local`, que o git ignora. Copie do `apps/web/.env.example`: ele já serve para o ambiente local.
- O web não tem segredo próprio: o cookie da sessão guarda só o token opaco da API; veja [Sessão](sessao.md#cookie).
- Não há variável `NEXT_PUBLIC_*`: o navegador não recebe nenhuma variável. Para acrescentar uma, veja [Adicionar uma variável de ambiente](../how-to/adicionar-variavel-de-ambiente.md).

## Porta

| Comando | Porta |
|---|---|
| `pnpm dev`, `pnpm web:dev` (`next dev`) | `3000` |
| `pnpm --filter web start` (`next start`) | `3000` |
| Imagem de produção | `3000` no container; o teste de fumaça a publica na `3900` do host |
| Testes e2e | De `3901` a `3903` o web e de `4901` a `4903` a API falsa, um par por worker; as primeiras mudam com `E2E_WEB_PORT` e `E2E_FAKE_API_PORT`, e o número de workers, com `E2E_WORKERS`; veja [Testes](testes.md#e2e) |

Para mudar: `pnpm --filter web dev --port 3001`, ou a variável `PORT`. A convenção de portas do repositório está em [Monorepo](../../reference/monorepo.md#portas).

## `next.config.ts`

| Opção | Valor | Efeito |
|---|---|---|
| `cacheComponents` | `true` | Pré-renderiza o que não depende da requisição; o resto é lido a cada requisição, dentro de `<Suspense>`. Veja [Arquitetura](arquitetura.md#cache-components). |
| `partialPrefetching` | `true` | Um `<Link>` pré-carrega só a parte estática da rota de destino. |
| `typedRoutes` | `true` | O `href` de um `<Link>` é conferido contra as rotas que existem. O `check-types` roda `next typegen` antes do `tsc`, para gerar os tipos das rotas. |
| `output` | `'standalone'` | O build gera em `.next/standalone/` um servidor só com os arquivos de que precisa: o que a [imagem de produção](../../reference/entrega.md#imagem-do-web) roda. |
| `outputFileTracingRoot` | a raiz do monorepo | As dependências são rastreadas a partir do `node_modules` da raiz, e o servidor fica em `.next/standalone/apps/web/server.js`. |
| `turbopack.rules` | `*.css` com o loader `@tailwindcss/turbopack` | O Tailwind CSS 4 no Turbopack, sem `postcss.config.mjs`. |
| `experimental.agentUpgrade` | `false` | Sem lembretes de upgrade no `next dev` e no `next build`. As versões novas chegam pelo Dependabot. |
| `experimental.agentFeedback` | `false` | O `next dev` não escreve instruções para agentes prepararem relatos de problemas do Next. |
| `experimental.serverActions.bodySizeLimit` | `'2mb'` | O corpo de uma Server Action pode ter até 2 MB, e não o 1 MB padrão: o recorte da foto e do logo vai por uma, até os 2 MB que a API aceita. Veja [Envio de imagem](componentes.md#envio-de-imagem). |
| `agentRules` | padrão (ligado) | O `next dev` mantém o bloco de regras do Next no `apps/web/AGENTS.md`. |

O React Compiler está desligado. As regras dele no ESLint, que vêm no `eslint-config-next`, ficam ativas.

## Bloco gerenciado do `AGENTS.md`

O fim do `apps/web/AGENTS.md` tem um bloco entre `<!-- BEGIN:nextjs-agent-rules -->` e `<!-- END:nextjs-agent-rules -->`. Quem o escreve é o `next dev`, e ele acompanha a versão instalada do Next.

| Opção | Bloco | Estado |
|---|---|---|
| `agentRules` | `nextjs-agent-rules`: manda o agente ler a documentação empacotada em `node_modules/next/dist/docs/`. | Presente e versionado. |
| `experimental.agentUpgrade` | `nextjs-agent-upgrade`: lembretes de upgrade. | Ausente: a opção está desligada. |
| `experimental.agentFeedback` | Instruções de feedback. | Ausente: a opção está desligada. |

- Não edite o bloco à mão: o `next dev` o reescreve.
- Depois de um upgrade do Next, rode `pnpm web:dev` uma vez. Se o bloco mudar, o diff entra no pull request do upgrade.
- O resto do arquivo, acima do bloco, é do repositório.
