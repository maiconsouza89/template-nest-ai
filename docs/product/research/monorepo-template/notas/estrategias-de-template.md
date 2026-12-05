# Estratégias para manter e distribuir variantes do template (API only vs API + frontend) e compartilhar o contrato da API

Pesquisa feita em 2026-12-05. Fontes primárias quando possível; cada seção marca o que ficou sem fonte. Repositório avaliado (só leitura): `template-nest-ai`, NestJS 12 (`@nestjs/core ^12.0.1`, `@nestjs/swagger ^12.1.3`), ESM (`"type": "module"`), Zod 4 (`zod ^4.6.7`), um único `package.json` na raiz, `.github/workflows/ci.yml` e `.github/dependabot.yml` na raiz, 15 ADRs em `docs/adr/`. O `src/http/openapi.ts` já publica o documento em `/docs-json` e fixa `operationIdFactory` com o comentário "Keeps the ids generated clients depend on (`..._api_v1`)", ou seja, o template já prevê clientes gerados a partir do OpenAPI. O how-to `docs/how-to/comecar-um-projeto-a-partir-do-template.md` documenta dois caminhos de criação: "Use this template" / `gh repo create --template` e `git clone --depth 1` + `rm -rf .git` + `git init`; nenhum dos dois mantém vínculo com o template.

## GitHub template repositories: o que é copiado, histórico e como propagar atualizações aos derivados

### Takeaway
Um repositório criado de um template começa com um commit só, sem histórico comum com o template, e o GitHub não oferece nenhum mecanismo nativo de sincronização posterior. A propagação depende de ferramenta externa: `actions-template-sync` (merge com `--allow-unrelated-histories` via PR) ou, trocando o mecanismo de geração, `copier update` / `cruft update`, que guardam a versão e as respostas usadas.

### Cited Findings
- Repositório criado de template "starts with a single commit"; por padrão só a branch default é copiada; a opção **Include all branches** copia todas — [GitHub Docs: Creating a repository from a template](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template)
- Branches copiadas de template têm históricos não relacionados, então "you cannot create pull requests or merge between the branches"; um fork, ao contrário, mantém o histórico completo do pai — [GitHub Docs: Creating a repository from a template](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template)
- Commits num repo criado de template contam no gráfico de contribuição, diferente de commits em fork; dá para criar via `gh repo create` — [GitHub Docs](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template)
- A página oficial não trata de sincronização com o template após a criação, nem detalha que configurações (settings, secrets, rulesets) não são copiadas — [GitHub Docs](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template). O próprio how-to do repositório afirma que "As regras do repositório não vêm na cópia" — `docs/how-to/comecar-um-projeto-a-partir-do-template.md` (inspeção local).
- `actions-template-sync` (AndreasAugustin): roda como GitHub Action no repo derivado e "is creating a pull request with the latest changes within the target repo whenever it runs"; o pull padrão usa `--allow-unrelated-histories --squash --strategy=recursive -X theirs`; "It is not necessarily needed that source and target repository have the same base history"; roda por cron ou manualmente e pode sincronizar para a última tag semver — [GitHub: AndreasAugustin/actions-template-sync](https://github.com/AndreasAugustin/actions-template-sync)
- `actions-template-sync`: arquivos excluídos via `.templatesyncignore` (glob; pode ficar em `.github/`); o README traz um aviso contraditório ("`.templatesyncignore` within the target repository is not supported"); hooks `prepull`, `precommit`, `prepush`, `precleanup`, `prepr` só com `is_allow_hooks` — [README](https://github.com/AndreasAugustin/actions-template-sync)
- Limites de `actions-template-sync`: "Currently `GITHUB_TOKEN` can't be given `workflow` permission", então sincronizar `.github/workflows` exige PAT com escopo `workflow`; com fonte privada e PAT, o destino também precisa ser privado; ele "will close all pull requests with labels configured with `pr_labels`"; versão atual referenciada `@v2` (v2 tornou LFS opt-in e virou composite action); data de release não visível — [README](https://github.com/AndreasAugustin/actions-template-sync)
- `copier update`: condições ideais são `.copier-answers.yml` válido, template versionado em Git com tags e destino versionado em Git; sem tags, usa `--vcs-ref=HEAD` — [Copier docs: Updating a project](https://copier.readthedocs.io/en/stable/updating/)
- Algoritmo do `copier update`: regenera o projeto na versão antiga com as respostas salvas, calcula o diff contra o projeto atual (as mudanças do usuário), atualiza para a versão nova do template e reaplica o diff, com pre/post-migrations; conflitos como marcadores inline (padrão) ou `.rej` (`--conflict rej`) — [Copier docs](https://copier.readthedocs.io/en/stable/updating/)
- Copier: arquivos do template apagados no projeto são excluídos de updates futuros automaticamente ("Template-based files/directories that were deleted in the generated project are automatically excluded from updates"); `copier recopy` regenera do zero; "Never update `.copier-answers.yml` manually"; `copier update --data` muda respostas (ex.: ligar uma opção depois) — [Copier docs](https://copier.readthedocs.io/en/stable/updating/)
- cruft: usa Cookiecutter para gerar e grava hash do template e variáveis em `.cruft.json`; `cruft update` (pode trocar variáveis com `--variables-to-update`), `cruft check` (exit 1 se desatualizado, para CI), `cruft link` (vincula projeto já gerado), `cruft diff --exit-code`; exemplo de Action semanal que abre PR de atualização — [cruft docs](https://cruft.github.io/cruft/)

### Inferences
- Para o fluxo atual (Use this template), o derivado não tem como receber correções do template sem ferramenta extra; `actions-template-sync` é o caminho que preserva o botão "Use this template", mas com `-X theirs` e histórico não relacionado tende a sobrescrever customizações (README, `package.json` renomeado, `openapi.ts` com título trocado) e exigir revisão do PR; e como o template muda `.github/workflows/ci.yml`, precisa de PAT.
- Copier é o único dos mecanismos levantados que combina (1) variantes por pergunta (ex.: `with_frontend: bool`) e (2) atualização posterior com merge das mudanças do usuário. O custo é dependência de Python/`pipx` no fluxo de um template Node, e trocar o how-to de criação. Isso se encaixa na opção (e) "scaffolding que compõe variantes".
- Nenhum mecanismo dá update "de graça": todos exigem que o template mantenha tags/versões (o repositório já versiona em `0.1.0` e tem CHANGELOG, o que ajuda).

### Gaps
- Não confirmei na doc do Copier a sintaxe de exclusão condicional (`_exclude` com Jinja/condicional por resposta) nem a versão atual do Copier; a página de update não mostra versão. Conhecimento prévio (não verificado nesta sessão): Copier suporta nomes de arquivos/pastas templados que somem quando renderizam vazio e `_exclude` com expressões — conferir em copier.readthedocs.io/en/stable/configuring/.
- Não verifiquei a lista oficial do que **não** é copiado de um template (secrets, rulesets, environments, Actions variables). A doc citada não traz.
- Não confirmei o comportamento do `cruft update` (git apply / `.rej`) — a página não descreve.
- Não encontrei data da última release do `actions-template-sync`.

## git subtree, git submodule e fork: mecânica e armadilhas

### Takeaway
Subtree embute outro repositório num subdiretório (opção (b)): consumidor final não precisa de nada especial, mas o "vai e volta" (`pull`/`split`/`push`) é frágil com `--squash`, `--annotate` e histórias grandes. Submodule (d) só aponta para um commit e impõe passos extras em clone/pull/push a todo mundo. Fork (c) mantém histórico compartilhado, mas herda visibilidade do upstream e não serve como "novo projeto".

### Cited Findings
- Subtree vs submodule: subtrees não precisam de `.gitmodules` nem gitlinks e o usuário final "does not need to do anything special"; `split` cria histórico sintético só com commits que tocaram o prefixo, com o conteúdo na raiz; splits repetidos com as mesmas opções geram os mesmos IDs; `push` = `split` + push — [git-subtree (git/contrib/subtree/git-subtree.adoc)](https://raw.githubusercontent.com/git/git/master/contrib/subtree/git-subtree.adoc)
- `--squash` em `add`/`merge` gera um commit único com as diferenças em vez do histórico completo; permite ir para qualquer versão (inclusive mais antiga), pois `merge --squash` põe a subtree exatamente no commit pedido — [git-subtree.adoc](https://raw.githubusercontent.com/git/git/master/contrib/subtree/git-subtree.adoc)
- Armadilha de squash: "When using '--squash', and the previous merge with '--squash' merged an annotated tag of the subtree repository, that tag needs to be available locally"; o mesmo vale para `split` — [git-subtree.adoc](https://raw.githubusercontent.com/git/git/master/contrib/subtree/git-subtree.adoc)
- `split --rejoin` faz merge do histórico sintético de volta para que splits futuros só varram o histórico novo, ao custo de "'git log' showing an extra copy of every new commit"; se o merge foi com `--squash`, use `--squash` no `split --rejoin` também — [git-subtree.adoc](https://raw.githubusercontent.com/git/git/master/contrib/subtree/git-subtree.adoc)
- `--annotate` precisa ser idêntico em todo split, senão o histórico recriado pode não bater e o merge falhar; git subtree tenta contornar, mas "it may not always be effective"; `--ignore-joins` força regenerar todo o histórico e "In a large project, this can take a long time"; recomenda separar commits que tocam a subtree dos que tocam o projeto principal — [git-subtree.adoc](https://raw.githubusercontent.com/git/git/master/contrib/subtree/git-subtree.adoc)
- Submodule: o superprojeto grava só um ponteiro de commit (modo `160000`) e a URL em `.gitmodules`; clone simples deixa diretórios vazios (precisa `--recurse-submodules` ou `git submodule update --init --recursive`); `git pull` não atualiza o checkout do submodule; após `update` o submodule fica em detached HEAD e commits ali "will quite possibly be lost"; push do superprojeto sem push do submodule quebra os outros (mitigação `push.recurseSubmodules check|on-demand`); atualizações divergentes do ponteiro dão conflito que o Git "will not attempt even a trivial merge" — [Pro Git, 7.11 Git Tools – Submodules](https://git-scm.com/book/en/v2/Git-Tools-Submodules) (livro Pro Git 2ª ed., texto base de 2014 com atualizações; ⚠ anterior a 2024, mas é a referência oficial do git-scm)
- Converter um subdiretório rastreado em submodule exige `git rm -r` antes, e trocar de branch entre as duas formas falha com "untracked working tree files would be overwritten" — [Pro Git: Submodules](https://git-scm.com/book/en/v2/Git-Tools-Submodules)
- Fork: "A fork has its own settings and permissions but stays connected to the upstream repository"; forks compartilham dados Git na mesma rede; visibilidade segue o upstream ("Public repository forks are public, and private repository forks are private") e não pode ser mudada isoladamente — [GitHub Docs: About forks](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/about-forks)

### Inferences
- Opção (b) (template fullstack puxando o template de API para `apps/api` via subtree): o fluxo seria `git subtree pull --prefix=apps/api <template-api> <tag> --squash` no template fullstack. Funciona para mão única (API → fullstack), mas: CI, Dependabot, Dockerfile, `docker-compose.yml`, `AGENTS.md`/`CLAUDE.md`, `.claude/skills` e `docs/` ficam na **raiz** do template de API e iriam parar em `apps/api/` — `.github/workflows` dentro de `apps/api/` não roda no GitHub, e os docs/ADRs/CHANGELOG ficariam duplicados (raiz + `apps/api/docs`). Correções feitas no fullstack precisariam de `split`/`push` de volta, que é a parte frágil da ferramenta.
- Além disso, cada projeto criado a partir do template fullstack via "Use this template" volta a ter commit único: o subtree ajuda a sincronizar os **dois templates**, não os projetos derivados. São dois problemas de sincronização distintos.
- Submodule (d) é o pior encaixe para um template: obriga cada projeto derivado a lidar com `.gitmodules`, recursão e ponteiros, e o derivado não "possui" o código da API.
- Fork (c) dá sync com o upstream pelo histórico comum, mas fork de repo público é público, e o GitHub só mostra a relação de rede; não é o modelo de "projeto novo a partir de template".

### Gaps
- A página `git-subtree.adoc` buscada não mencionou os trailers `git-subtree-dir:` / `git-subtree-split:` nem tratamento de renames; não confirmei em fonte primária o comportamento de perda de metadados de split quando o repositório faz squash-merge de PRs (o repositório usa "merge só por squash", ver how-to). Conhecimento prévio, não verificado: `git subtree` localiza merges anteriores procurando esses trailers na mensagem de commit; squash-merge de PR no GitHub pode reescrever a mensagem e perder os trailers, quebrando o próximo `subtree pull`/`split`. Vale confirmar antes de decidir.
- Não busquei a doc do botão "Sync fork" nem os limites de quantidade de forks por dono.

## Geradores/scaffolding: create-turbo, create-t3-app, Nx, degit/tiged/giget, copier/cookiecutter — quem suporta "atualizar depois"

### Takeaway
Os geradores do ecossistema JS (create-turbo, create-t3-app, degit/tiged/giget) são "gerar uma vez": não há caminho de update do projeto gerado. Nx atualiza via `nx migrate`, mas a migração vem dos plugins (dependências e configs), não do "template" do usuário. Só copier e cruft/cookiecutter versionam as respostas e reaplicam o template com merge.

### Cited Findings
- `create-turbo`: `-e, --example` aceita nome de exemplo oficial ou URL do GitHub ("The URL can use any branch and/or subdirectory"); `-p, --example-path` para branch com barra; `-m` npm/yarn/pnpm/bun/...; `--skip-install`, `--skip-transforms`, `--turbo-version` (padrão latest). A página (lastUpdated 2026-12-03) não descreve nenhum mecanismo para atualizar um projeto depois de criado — [Turborepo docs: create-turbo](https://turborepo.dev/docs/reference/create-turbo) (o domínio turborepo.com redireciona 301 para turborepo.dev)
- `create-t3-app`: "a CLI built by seasoned T3 Stack devs to streamline the setup of a modular T3 Stack app... each piece is optional, and the 'template' is generated based on your specific needs"; "This is **NOT** an all-inclusive template"; a página de introdução não trata de upgrade de projetos gerados — [create.t3.gg: Introduction](https://create.t3.gg/en/introduction)
- `nx migrate`: atualiza versões em `package.json`, arquivos de configuração e código-fonte para as novas versões; migrations são fornecidas pelos plugins ("Each Nx plugin can provide migrations for its area of competency"); duas fases (gera `migrations.json`, depois `--run-migrations`); há migrations por gerador, por prompt (IA) e híbridas; com agente, "Nx creates a commit for each migration" — [Nx docs: Automate updating dependencies](https://nx.dev/docs/features/automate-updating-dependencies)
- Copier e cruft: ver seção 1 (update com merge e respostas versionadas) — [Copier](https://copier.readthedocs.io/en/stable/updating/), [cruft](https://cruft.github.io/cruft/)

### Inferences
- `create-turbo --example <URL do GitHub com subdiretório>` permitiria publicar as duas variantes como pastas de um mesmo repositório e escolher na criação, mas sem update posterior — equivalente ao "Use this template" em termos de vínculo.
- O modelo create-t3-app (CLI modular que monta o projeto conforme opções) é o que mais se parece com "API only" vs "API + web" como flags; custo: manter um CLI próprio (código + testes) e, sem um mecanismo tipo copier, nenhum update.
- Para este template, o trade-off real em (e) é: copier (atualização com merge, dependência Python) vs CLI Node próprio/turbo example (sem update). Nx resolve upgrade de ferramentas, não de convenções do template.

### Gaps
- Não verifiquei docs de degit/tiged/giget nesta sessão (todos copiam um tarball/subdiretório sem histórico; conhecimento prévio: degit está sem manutenção ativa há anos, tiged é o fork mantido, giget é o do UnJS/Nuxt — **não verificado**).
- Não li a doc de `turbo gen` (geradores Plop do Turborepo) nem de Nx local generators/presets (a página de `nx migrate` não cobre).
- Não confirmei se create-t3-app tem algum guia de upgrade em outra página.

## Exemplos reais de monorepo NestJS + frontend e o caso "só API"

### Takeaway
Há muitos starters comunitários NestJS + Next.js em Turborepo com pacote `packages/types` compartilhado, mas nenhum encontrado com atividade confirmada em 2026, nenhum oficial do Nest, e nenhum que trate explicitamente a variante "só API" (o caso só-API é tipicamente outro repositório ou simplesmente remover `apps/web`).

### Cited Findings
- `quickheaven/turborepo`: `apps/web` (Next.js), `apps/turborepo-nestjs`, `packages/types` para interfaces compartilhadas, configs ESLint/TS compartilhadas, Docker, pnpm — [awesome.ecosyste.ms entry](https://awesome.ecosyste.ms/projects/github.com%2Fquickheaven%2Fturborepo) (agregador; data de atividade não confirmada)
- `mantaskaveckas/nestjs-turbo`: API NestJS, web Next.js, app de docs, lib de UI e config ESLint compartilhadas; "unofficial starter Turborepo" — [GitHub: mantaskaveckas/nestjs-turbo](https://github.com/mantaskaveckas/nestjs-turbo)
- `klcantrell/swapi-apps-monorepo-example`: "An example monorepo containing a Next.js frontend, Nest.js backend, and a shared types package" — [GitHub](https://www.github.com/klcantrell/swapi-apps-monorepo-example)
- Outros: `CodingWithDibesh/monolith` (Next.js + NestJS + libs compartilhadas) — [GitHub](https://github.com/CodingWithDibesh/monolith); `vndevteam/nestjs-turbo` — [DeepWiki](https://deepwiki.com/vndevteam/nestjs-turbo)
- Guia Telerik sobre migrar REST NestJS + Next.js em monorepo pnpm para tRPC, gerando o tipo do router no backend em vez de manter tipos compartilhados à mão — [Telerik blog](https://www.telerik.com/blogs/rest-trpc-migration-nestjs-monorepos)

### Inferences
- O padrão comunitário dominante é Turborepo + pnpm + `apps/api` + `apps/web` + `packages/*` (types/ui/config). Nenhum desses é referência de qualidade comparável a este template (ADRs, regras de arquitetura, testes com container), então servem só como forma de layout, não como base.
- "Shared types package" feito à mão é o padrão mais comum nesses starters, mas é exatamente o que duplica a fonte de verdade quando a API já valida com Zod e publica OpenAPI.

### Gaps
- A busca não confirmou datas de commit 2025-2026, número de estrelas nem manutenção de nenhum desses repositórios; o report-writer deve tratá-los como exemplos ilustrativos, não como "populares".
- Não encontrei starter oficial do NestJS para monorepo com frontend (o modo monorepo do Nest CLI é para múltiplas apps Nest; não verificado nesta sessão).

## Compartilhamento do contrato API ↔ frontend em monorepo NestJS

### Takeaway
Três famílias: (1) OpenAPI-first gerado do Nest (`@nestjs/swagger` → `@hey-api/openapi-ts`/orval/openapi-typescript), que funciona igual em mono ou polyrepo e é o que este template já prepara (`operationIdFactory` estável, `/docs-json`); (2) pacote de schemas Zod compartilhado; (3) contrato em código (ts-rest/oRPC/tRPC), que acopla mais e, no caso do oRPC, exige ESM e é experimental no Nest.

### Cited Findings
- No template avaliado, `src/http/openapi.ts` usa `SwaggerModule.createDocument` com `operationIdFactory` que "Keeps the ids generated clients depend on (`..._api_v1`)", serve só o JSON (`raw: ['json']`) em `/docs-json` e injeta `ProblemDetails` gerado por `z.toJSONSchema(problemDetailsSchema, { target: 'openapi-3.0', io: 'input' })`; os schemas de request vêm do Zod em `@Body/@Query/@Param({ schema })` — inspeção local de `src/http/openapi.ts`
- NestJS OpenAPI CLI plugin: opt-in, deriva `@ApiProperty()` de tipos TS e decorators class-validator; "As of `@nestjs/swagger` v12, the plugin (with `introspectComments` enabled) picks up `@param` tags as well"; exemplo para monorepo/SWC usa `SwaggerModule.loadPluginMetadata()` antes de `createDocument` — [NestJS docs: OpenAPI CLI plugin](https://docs.nestjs.com/openapi/cli-plugin). A página não traz recomendação de geração de cliente nem de escrever o documento em arquivo.
- `@hey-api/openapi-ts` "generates TypeScript code from OpenAPI specifications": SDKs, tipos, schemas, clientes (Fetch, Angular, Axios, Next.js, Nuxt...), 20+ plugins, plugin Vite (`@hey-api/vite-plugin`, Vite 5–8); o pacote "is in initial development" e recomenda "Please pin an exact version so you can safely upgrade when you're ready" (instalação com `-E`) — [Hey API: Get started](https://heyapi.dev/openapi-ts/get-started)
- `@orpc/nest`: "currently experimental and may be subject to breaking changes"; contratos precisam de `path` em `.route`; "oRPC is an ESM-only library. Therefore, your NestJS application must be configured to support ESM modules"; path params com `/` não funcionam no Fastify; integração "heavily inspired by the NestJS integration from ts-rest" — [oRPC docs: Implement contract in NestJS](https://orpc.unnoq.com/docs/openapi/nest/implement-contract) (via snippet de busca; versões `@orpc/nest` 1.14.x vistas no jsDelivr — [README 1.14.8](https://cdn.jsdelivr.net/npm/@orpc/nest@1.14.8/README.md))
- `@ts-rest/nest` é a integração server do ts-rest para Nest; versões 3.17–3.24 aparecem no socket.dev — [socket.dev: @ts-rest/nest](https://socket.dev/npm/package/@ts-rest/nest/overview/3.24.0)
- tRPC em monorepo NestJS + Next.js: o frontend importa o tipo do router gerado no backend, dispensando tipos à mão — [Telerik blog](https://www.telerik.com/blogs/rest-trpc-migration-nestjs-monorepos)
- Alternativa ao pacote de tipos compartilhado: gerar tipos do OpenAPI por consumidor mantém o contrato sincronizado sem precisar de monorepo — resumo de busca sobre [Nx: monorepo vs polyrepo](https://nx.dev/docs/kb/monorepo-vs-polyrepo) e artigos DEV (agregado; tratar como opinião)

### Inferences
- Como o template já fixa Zod como fonte única (ADR 0003/0013 "validar tudo com Zod") e expõe OpenAPI com operationIds estáveis, a opção de menor acoplamento é OpenAPI → cliente gerado no frontend (hey-api com plugins de Zod/TanStack Query ou orval). Funciona com `apps/web` no mesmo repo (script que roda contra o JSON exportado no build) **e** com frontend em outro repo — ou seja, não força a decisão de monorepo.
- Pacote Zod compartilhado (`packages/contracts`) dá tipos sem codegen, mas: obriga o build/ESM do pacote a servir Nest (NodeNext, `.js` nos imports, como este repo já faz) e o bundler do frontend; prende o frontend à mesma major do Zod; e expõe schemas internos da API. Só faz sentido no monorepo.
- ts-rest/oRPC/tRPC trocam o contrato HTTP descrito por OpenAPI por um contrato em TypeScript: máximo type-safety, maior acoplamento e reescrita dos controllers; oRPC em Nest é experimental (sinal de risco para um template).
- O NestJS 12 oficial não recomenda um gerador específico (pela página lida); a skill `nestjs-production` do repositório cobre `@nestjs/swagger` e deve ser consultada antes de decidir.

### Gaps
- Página de integração NestJS da Hey API (`heyapi.dev/openapi-ts/integrations/nestjs`) retornou 404; não confirmei se ela existe com outro caminho nem nomes exatos dos plugins Zod/TanStack Query.
- `orval.dev/overview` retornou 404; não verifiquei versão atual nem features do orval (conhecimento prévio, não verificado: gera clientes fetch/axios, hooks react-query/swr/vue-query, schemas Zod e mocks MSW a partir de OpenAPI).
- Não verifiquei `openapi-typescript`/`openapi-fetch` nesta sessão.
- Não verifiquei suporte do `@nestjs/swagger` 12 a schemas Zod/Standard Schema na doc oficial (o código do repo indica que funciona via `@Body({ schema })`), nem a página principal de OpenAPI (docs.nestjs.com/openapi/introduction).

## Monorepo vs polyrepo para API + frontend

### Takeaway
A orientação mais citada (Nx, Vercel) é que monorepo paga quando API e frontend mudam juntos (PR atômico, contrato compartilhado, tooling único) e quando o time aceita convenções e CI comuns com execução só do que mudou; polyrepo paga com times isolados, controle de acesso por repo e pouco código compartilhado. Monorepo não obriga deploy conjunto.

### Cited Findings
- Nx: a escolha é "mostly organizational" porque o tooling moderno resolve o lado técnico; monorepo dá mudanças atômicas (um PR atualiza a API compartilhada e todos os consumidores), código importado direto sem publicar pacotes versionados e política de versão única; funciona quando os times concordam com convenções de review, dependências, pastas, Git, CI e deploy; "If they can't agree" → repositórios separados — [Nx: Monorepo vs polyrepo](https://nx.dev/docs/kb/monorepo-vs-polyrepo) (sem data na página; Nx vende ferramenta de monorepo — viés)
- Nx: monorepo não força release conjunto (cada artefato tem tag própria); CI único precisa de ferramenta que rode só o afetado; polyrepo é melhor para controle de acesso estrito e times que compartilham pouco, ao custo de repetir upgrades de dependência e mudanças de CI em todo repositório; agentes de IA funcionam melhor vendo todos os projetos afetados — [Nx](https://nx.dev/docs/kb/monorepo-vs-polyrepo)
- Vercel: a pergunta-chave é o custo de atualizar algo compartilhado; monorepo sem builds incrementais e cache compartilhado é pior que polyrepo — [Vercel: Why monorepos succeed or fail for full-stack teams](https://vercel.com/i/monorepos-full-stack-teams); [Vercel Academy: Monorepos vs polyrepos](https://vercel.com/academy/production-monorepos/monorepos-vs-polyrepos) (via resumo de busca; Vercel mantém o Turborepo — viés)
- Relato de time: após migrar, tipos compartilhados pararam de divergir, mas "created an ownership problem" — [Python in Plain English (Medium, member-only)](https://python.plainenglish.io/monorepo-vs-polyrepo-three-years-later-we-solved-code-sharing-and-created-an-ownership-problem-bbee0ddad632) (relato individual; não lido na íntegra)
- Outras comparações: [Buildkite blog](https://buildkite.com/blog/monorepo-polyrepo-choosing), [joelparkerhenderson/monorepo-vs-polyrepo](https://github.com/joelparkerhenderson/monorepo-vs-polyrepo) (não lidos na íntegra)

### Inferences
- Para o template, o ganho do monorepo (PR atômico API + web, contrato importado) só existe quando há um frontend real; hoje não há, o que favorece (f) YAGNI — consistente com o `AGENTS.md` do repo ("cada abstração, opção ou ponto de extensão entra quando um uso real o pede").
- Converter o template atual em monorepo (a) tem custo imediato alto e concreto para quem só quer API: `package.json`, `Dockerfile`, `docker-compose.yml`, `ci.yml`, `dependabot.yml`, `nest-cli.json`, configs de Vitest/oxlint/depcruise, scripts de lint, docs e skills que hoje assumem a raiz = app Nest mudariam de caminho, e o CI precisaria de filtro por app afetado (Turborepo/Nx) para não perder o benefício.
- Como o contrato via OpenAPI gerado funciona em polyrepo, adiar o monorepo não impede um frontend de consumir a API com tipos fortes hoje; o template já tem o ponto de extensão (`operationIdFactory` estável, `/docs-json`). Um passo pequeno compatível com YAGNI seria exportar o documento OpenAPI para arquivo no build/CI quando o primeiro consumidor aparecer.

### Gaps
- Não encontrei fonte primária e neutra (fora de vendors de monorepo) com dados quantitativos sobre API + frontend em mono vs poly; os números citados em buscas (ex.: "76.8 hours saved per month" com remote cache) vêm de agregadores sem fonte verificável e foram omitidos.
