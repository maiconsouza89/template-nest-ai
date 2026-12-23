# AGENTS.md

## Projeto
Template para workflow de desenvolvimento com IA, organizado como monorepo pnpm: os apps ficam em `apps/` e os pacotes compartilhados, quando existirem, em `packages/`. Na raiz fica o que vale para o repositório inteiro; em cada app, o que só ele usa.

| App | O que é | Instruções |
|---|---|---|
| `apps/api` | API em NestJS: ESM, Vitest, PostgreSQL com Drizzle, validação com Zod | `apps/api/AGENTS.md`, lido ao tocar um arquivo do app |
| `apps/web` | Web em Next.js: App Router, chama a API só pelo servidor, Tailwind, Vitest e Playwright | `apps/web/AGENTS.md`, lido ao tocar um arquivo do app |

## Comandos
Rodam da raiz. Os checks rodam pelo Turborepo, que guarda em cache o que não mudou, nos dois apps; os demais delegam a um app:

```bash
docker compose up -d        # PostgreSQL e Mailpit locais
pnpm db:migrate             # cria/atualiza as tabelas; rode após subir um banco novo
pnpm dev                    # API (porta 4000) e web (porta 3000) em watch
pnpm start:dev              # só a API, lendo apps/api/.env
pnpm web:dev                # só o web, lendo apps/web/.env.local
pnpm generate               # regrava apps/api/openapi.json e os tipos do web; rode após mudar uma rota

# checks da entrega
pnpm lint                   # oxlint, tsc, regras de arquitetura e formatação
pnpm build
pnpm test                   # unitários
pnpm test:int               # integração (PostgreSQL em container; precisa de Docker)
pnpm test:e2e               # e2e (API: PostgreSQL em container, precisa de Docker; web: Playwright)
pnpm test:journey           # jornadas (web e API de verdade, com os containers delas; precisa de Docker e Playwright)
```

Os demais scripts de um app rodam com `pnpm --filter <app> <script>` e estão no `package.json` dele; cada um é explicado no documento de `docs/` do assunto.

## Fontes de consulta
Ao planejar uma spec que envolve a API e em toda tarefa que toca código Nest, carregue antes as skills do Nest que cobrem a tarefa, de `.claude/skills/` (`nestjs`, `nestjs-feature`, `nestjs-data`, `nestjs-auth`, `nestjs-testing`, `nestjs-production`). Antes de adicionar uma biblioteca, veja se há pacote first-party do Nest (skill `nestjs`, `references/docs-map.md`). Quando as fontes divergirem, vale a primeira:
1. Skills oficiais do Nest (instale ou atualize com `pnpm dlx @nestjs/skills add --dir .claude/skills`). Para o Drizzle, a skill oficial `drizzle`, que vem do `drizzle-kit` instalado e que o `pnpm install` liga em `.claude/skills/`.
2. Context7 (MCP `context7`: `resolve-library-id`, depois `query-docs`).
3. Documentação oficial na web (índice: https://docs.nestjs.com/llms.txt).

Numa tarefa no web, ou ao planejar uma spec que envolve o web, as fontes são as de `apps/web/AGENTS.md`: a documentação empacotada do Next, as skills do Next e a `shadcn`, o Context7 e a web. As skills do Nest não valem lá, nem as do Next na API.

Todas as skills ficam em `.claude/skills/`, na raiz, para que o agente as encontre também quando a sessão parte da raiz, como no planejamento de uma spec; o nome diz o app de cada uma (`nestjs-*`, `next-*`, `shadcn`).

Para a configuração do monorepo (`turbo.json`, tasks, cache, `turbo prune`), carregue a skill `turborepo`, de `.claude/skills/`, e leia `docs/reference/monorepo.md`.

O código fica alinhado às recomendações dessas fontes. Quando um motivo concreto justificar divergir delas, leve a decisão ao usuário antes de implementar: o que a fonte recomenda, o que você propõe, por que compensa e o custo de cada caminho.

Consulte o Context7 antes de adicionar ou atualizar uma biblioteca e antes de usar uma API dela que o repositório ainda não usa; ao adicionar, confira a versão estável mais recente; ao migrar de versão ou corrigir erro de biblioteca, leia o guia de migração antes. O código do repositório mostra a API da versão instalada. Sem a biblioteca no Context7, use a web e diga isso.

## Fluxo de entrega
No Claude Code, numa entrega de implementação (código novo ou alterado), antes de reportar como pronta:

1. Rode a skill `/simplify` sobre as mudanças.
2. Depois rode a skill `/code-review` sobre as mudanças.
3. Depois rode a skill `/documentation-writer` para registrar a evolução em `docs/` (veja Documentação). Tire tipo, público, objetivo e escopo da própria mudança; pergunte ao usuário só o que ela não responder.
4. Por fim, rode os checks da seção Comandos e só encerre com todos passando. Se um falhar, corrija e rode todos de novo.

Se uma etapa não se aplicar, diga na mensagem final qual foi pulada e por quê. Os checks não se pulam: se um não puder rodar no ambiente (por exemplo, sem Docker), diga qual e por quê, e não reporte a entrega como pronta.

## Documentação
Toda evolução fica em `docs/`, segundo o Diátaxis:
- `docs/api/{tutorials,how-to,reference,explanation}/`: o que é da API. Atualize os documentos afetados e crie os que faltarem. Módulo, comando ou convenção nova ganha seu lugar aqui.
- `docs/web/{tutorials,how-to,reference,explanation}/`: o que é do web, do mesmo jeito.
- `docs/{how-to,reference,explanation}/`: o que vale para o repositório inteiro (começar um projeto, GitHub, entrega, desenvolvimento com IA).
- `docs/adr/`: decisão de arquitetura ou tecnologia difícil de reverter (skill `adr-writer`).
- `docs/CHANGELOG.md`: uma entrada por entrega (`### <data> — <título>`), com o que mudou e links para os documentos tocados, sob `## Não lançado` (crie o título se não existir).
- `docs/glossario.md`: use os termos dele e acrescente os novos.
- `docs/product/`: pesquisas (`research/`) e specs (`specs/`) feitas antes de implementar uma mudança grande. Registram a decisão do momento e não são atualizadas depois da entrega; o estado atual fica nas pastas acima. Ao implementar uma spec, siga-a e leve ao usuário o que precisar mudar nela.

Este `AGENTS.md` só muda quando o fluxo de trabalho muda; o resto da evolução do projeto vai para `docs/`.

## Commits
Conventional Commits em inglês (`<tipo>(<escopo>): <descrição>`); tipos, escopos, `!`/`BREAKING CHANGE:` e versões no `CONTRIBUTING.md`.
