# Agentes de IA em monorepo e a posição oficial do NestJS (pesquisa de 2026-12-05)

Escopo: como organizar instruções de agente, skills e ferramentas num monorepo (apps/api + apps/web, com Turborepo ou Nx) sem quebrar o fluxo de IA do template, e o que o NestJS diz oficialmente sobre monorepos. Estado atual do template, visto no repositório: o `AGENTS.md` da raiz tem o conteúdo; o `CLAUDE.md` da raiz só contém `@AGENTS.md`; as skills ficam em `.claude/skills/` (adr-writer, documentation-writer, mermaid-diagrams e as 6 skills oficiais do Nest); não existe `.claude/settings.json`.

Versões vistas no npm em 2026-12-05: `@nestjs/skills` 0.1.4 (modificado em 2026-11-26), `@nestjs/cli` 12.0.15, `turbo` 2.11.13, `nx` 24.1.1. As versões do Claude Code citadas abaixo (v2.1.2xx–v2.1.309) saem da documentação oficial atual.

## 1. Claude Code: descoberta de CLAUDE.md, @imports, skills aninhadas, hierarquia de settings e boas práticas oficiais para monorepo

### Takeaway
O Claude Code carrega na partida o CLAUDE.md do diretório de trabalho e de todos os ancestrais. O CLAUDE.md de um subdiretório entra sob demanda, quando o Claude lê ou edita um arquivo ali. As skills seguem a mesma regra: `apps/api/.claude/skills` entra sob demanda e ganha namespace (`/apps/api:nome`) se o nome colidir com uma skill da raiz. Os settings de projeto (`.claude/settings.json`) não são herdados dos diretórios pais. Há um porém importante para este template: por padrão, um `AGENTS.md` aninhado não é lido quando existe um `CLAUDE.md` na raiz. Cada app precisa do seu próprio `CLAUDE.md` com `@AGENTS.md`.

### Cited Findings
**Carregamento do CLAUDE.md**
- "Claude Code loads `CLAUDE.md` and `CLAUDE.local.md` from your current working directory and every directory above it." Os arquivos são concatenados, não se sobrepõem, na ordem da raiz do sistema de arquivos até o diretório de trabalho, então "instructions closer to where you launched Claude are read last." — [Claude Code docs: Memory](https://code.claude.com/docs/en/memory)
- Os arquivos de subdiretório carregam sob demanda: "Instead of loading them at launch, Claude Code loads each one once Claude reads, writes, or edits another file in that subdirectory." Isso inclui leituras via Bash como `cat` ou `head` num único arquivo. — [Memory](https://code.claude.com/docs/en/memory)
- Imports: sintaxe `@path/to/import`, caminho relativo ao arquivo que importa, "maximum depth of four hops". Imports "help you organize a long file but don't reduce its context cost". Import de fora do diretório de trabalho exige aprovação única. Caminhos com espaço precisam de `\ `. — [Memory](https://code.claude.com/docs/en/memory)
- Tamanho: "target under 200 lines per CLAUDE.md file". O CLAUDE.md de subdiretório e as rules carregadas sob demanda têm limite por arquivo de 40.000 caracteres com janela de 200K (150.000–200.000 com 1M). Acima disso, o Claude recebe só o começo do arquivo. O limite vale desde a v2.1.309. — [Memory](https://code.claude.com/docs/en/memory)
- Depois de `/compact`, o CLAUDE.md da raiz do projeto é reinjetado. Os CLAUDE.md aninhados e as rules com `paths:` "load again on demand" (só voltam quando o Claude tocar de novo num arquivo que case). — [Memory](https://code.claude.com/docs/en/memory)
- `claudeMdExcludes`, com globs sobre caminhos absolutos, pula CLAUDE.md e rules de outros pacotes. Pode ficar em qualquer camada de settings, e os arrays se somam. — [Memory](https://code.claude.com/docs/en/memory); [Large codebases](https://code.claude.com/docs/en/large-codebases)
- `.claude/rules/*.md` com frontmatter `paths:` (globs) carrega só quando o Claude lê, escreve ou edita um arquivo que case. Os padrões são relativos ao diretório que contém o `.claude` da rule. — [Memory](https://code.claude.com/docs/en/memory)

**AGENTS.md no Claude Code**
- O Claude Code lê `AGENTS.md` nativamente a partir da v2.1.277. Comportamento padrão (`claude-md-or-agents-md`): "Claude reads `AGENTS.md` only when you have no `CLAUDE.md` in your working directory or above it." Se houver `AGENTS.md` e `CLAUDE.md`, ele lê "Your `CLAUDE.md` files only". Um `CLAUDE.md` que importa `AGENTS.md` traz o AGENTS.md junto pelo import. — [Memory, seção AGENTS.md](https://code.claude.com/docs/en/memory)
- O `AGENTS.md` de um subdiretório só entra "when Claude opens a file there with the Read tool and that subdirectory has none of the three `CLAUDE.md` files of its own". Isso aparece na lista do caso em que nenhum CLAUDE.md conta, ou seja, sem CLAUDE.md no caminho. — [Memory](https://code.claude.com/docs/en/memory)
- O valor `claude-md-and-agents-md` lê os dois tipos de arquivo, mas só é aceito em `~/.claude/settings.json`, num arquivo passado com `--settings` ou em managed settings. Ele é "ignores it in project and local settings files". — [Memory](https://code.claude.com/docs/en/memory)
- A documentação aprova o padrão atual do template: com "A `CLAUDE.md` containing `@AGENTS.md`: you can leave it. Keeping the import never makes Claude read `AGENTS.md` twice". Symlink `CLAUDE.md -> AGENTS.md` também funciona, mas dá problema no Windows e com Edit/Write. — [Memory](https://code.claude.com/docs/en/memory)
- `AGENTS.override.md`, `AGENTS.local.md` e `.agents/` não são lidos pelo Claude Code. — [Memory](https://code.claude.com/docs/en/memory)

**Skills aninhadas (skills por diretório)**
- Tabela de locais: "Nested | `<subdir>/.claude/skills/<skill-name>/SKILL.md` | Sessions started in or below `<subdir>`. A session started above it can load the skill once Claude works on files there." — [Skills](https://code.claude.com/docs/en/skills)
- "Claude Code loads project skills from `.claude/skills/` in the directory where you start it and in every parent directory up to the repository root, so starting in `packages/frontend/` still picks up skills defined at the root." — [Skills](https://code.claude.com/docs/en/skills)
- Skills abaixo do diretório de partida "load the first time Claude reads or edits a file in that subdirectory and stay available for the rest of the session". `/add-dir` as carrega antes (v2.1.257+). — [Skills](https://code.claude.com/docs/en/skills)
- Nomes iguais na raiz e num diretório aninhado: os dois ficam disponíveis. "`/deploy` runs the root skill", e "`/apps/web:deploy` runs the nested skill". — [Skills](https://code.claude.com/docs/en/skills)
- Precedência: enterprise > pessoal > projeto. Skills de plugin ganham namespace `plugin:skill`. Num worktree, se não houver `.claude/skills` na raiz do worktree, a v2.1.277+ carrega as skills do checkout principal. — [Skills](https://code.claude.com/docs/en/skills)
- Custo de contexto: "Every skill in the skill listing adds to your context on every turn". Descrição mais `when_to_use` é truncada em 1.536 caracteres. Com muitas skills, "some skills lose their descriptions entirely". Começando da raiz, as skills de todo subdiretório tocado se acumulam, e esse total "can accumulate into the hundreds". O `paths` no frontmatter da skill permite escopo por glob. — [Skills](https://code.claude.com/docs/en/skills); [Large codebases](https://code.claude.com/docs/en/large-codebases)

**Settings e diretório de partida**
- "Project settings in `.claude/settings.json` aren't inherited from parent directories the way CLAUDE.md files are." "Each subdirectory's `.claude/settings.json` must be self-contained rather than layered on a root file." Em worktrees, a sessão roda a partir da raiz do worktree, então hooks e permissões precisam estar no `.claude/settings.json` da raiz. — [Large codebases](https://code.claude.com/docs/en/large-codebases)
- Partindo da raiz: acesso a todos os arquivos, e só o CLAUDE.md da raiz na partida. Partindo de um subdiretório: só aquela subárvore, mais o CLAUDE.md dela e o dos ancestrais. Para acessar irmãos: `permissions.additionalDirectories` dá só acesso a arquivos, sem CLAUDE.md e sem skills. `--add-dir` carrega as skills, e o CLAUDE.md só com `CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD=1`. — [Large codebases](https://code.claude.com/docs/en/large-codebases)
- Outras ferramentas que a página recomenda: regras `Read` em `permissions.deny` para `dist/`, `build/` e código gerado; plugin de LSP (`typescript-lsp@claude-plugins-official`); `worktree.sparsePaths` e `worktree.symlinkDirectories: ["node_modules"]`; plugin para convenções compartilhadas; hook `SessionStart` para indicar o plugin certo para o diretório. — [Large codebases](https://code.claude.com/docs/en/large-codebases)
- Exemplo oficial de layout: `monorepo/CLAUDE.md` + `packages/api/CLAUDE.md` + `packages/api/.claude/skills/...` + `packages/web/CLAUDE.md` + `packages/web/.claude/skills/...`. O CLAUDE.md da raiz traz regras como "Run package scripts from the package directory, not the monorepo root." — [Large codebases](https://code.claude.com/docs/en/large-codebases)
- Blog da Anthropic (14/05/2026, série "Claude Code at scale"): "The root file should be pointers and critical gotchas only". Começar no subdiretório da tarefa. Pôr os comandos de teste e build de cada subdiretório no CLAUDE.md dele, porque rodar a suíte inteira depois de mudar um serviço causa timeout e gasta contexto. Usar hooks para lint e formatação determinísticos. Revisar a configuração a cada 3–6 meses e depois de lançamentos de modelo. O artigo não traz métricas. — [Claude blog: How Claude Code works in large codebases](https://claude.com/blog/how-claude-code-works-in-large-codebases-best-practices-and-where-to-start)

### Inferences
- **Risco concreto para o template:** se a migração criar `apps/api/AGENTS.md` sem `apps/api/CLAUDE.md`, o Claude Code ignora esse arquivo no modo padrão, porque já existe um `CLAUDE.md` na raiz. O padrão atual precisa ser repetido em cada app (`apps/api/CLAUDE.md` contendo `@AGENTS.md`). A alternativa é remover o CLAUDE.md da raiz e depender do suporte nativo (v2.1.277+), mas isso falha nas sessões em que o AGENTS.md não está disponível.
- As skills do Nest instaladas em `apps/api/.claude/skills/` ficam fora do contexto quando a sessão começa na raiz e o trabalho é no web. Elas entram quando o Claude toca `apps/api`. Isso reduz contexto, mas um `/nestjs` digitado na raiz antes de tocar em `apps/api` não existe ainda. Skills transversais (adr-writer, documentation-writer, mermaid-diagrams) ficam na raiz.
- O `.claude/settings.json` não é herdado. Hooks ou permissões que dependam do app precisam estar na raiz, que vale também para worktrees, ou ser duplicados por app.
- O passo "rode os checks da seção Comandos" do fluxo de entrega precisa de comandos por app (por exemplo `npm run lint -w apps/api`, `turbo run lint --filter=api`) no CLAUDE.md/AGENTS.md de cada app, como recomenda o blog.
- O AGENTS.md atual, que mistura fluxo de entrega, fontes de consulta e arquitetura Nest, está perto do limite de 200 linhas. No monorepo, o natural é que a raiz guarde o fluxo de entrega, commits, documentação e mapa dos apps, e que `apps/api/AGENTS.md` guarde arquitetura Nest e fontes de consulta Nest.

### Gaps
- A documentação não diz se um `@AGENTS.md` dentro de `apps/api/CLAUDE.md` carregado sob demanda tem algum custo ou limite próprio além do limite por arquivo (40K caracteres). Pela regra geral, o import entra junto.
- Não achei documentação oficial sobre como `/simplify` e `/code-review` (skills embutidas) se comportam com diffs que atravessam vários apps. Presumo que operem sobre o diff do git, independente do layout.

## 2. Especificação do AGENTS.md: precedência em monorepos e ferramentas que a seguem

### Takeaway
O agents.md, hoje mantido pela Agentic AI Foundation sob a Linux Foundation, recomenda um AGENTS.md por subprojeto em monorepos, com a regra "o mais próximo do arquivo editado vence; o prompt do usuário vence tudo". O Codex implementa isso concatenando os arquivos da raiz do git até o cwd, com limite de 32 KiB, e tem `AGENTS.override.md`. O Claude Code lê AGENTS.md, mas com as particularidades da seção 1 e sem suporte a `AGENTS.override.md`.

### Cited Findings
- Monorepos: "place an AGENTS.md in each subproject". Os agentes leem o mais próximo na árvore. "The closest AGENTS.md to the edited file wins; explicit user chat prompts override everything." O repositório principal da OpenAI tinha 88 AGENTS.md "at time of writing". — [agents.md](https://agents.md/)
- Ferramentas listadas na página: OpenAI Codex, Google Jules, Factory, Aider, goose, opencode, Zed, Warp, VS Code, Devin, UiPath, JetBrains Junie, Amp, Cursor, RooCode, Gemini CLI, Kilo Code, Phoenix, Semgrep, GitHub Copilot coding agent, Ona, Windsurf, Augment Code. Governança: Agentic AI Foundation / "a Series of LF Projects, LLC". A página não traz datas. — [agents.md](https://agents.md/)
- Codex: começa na raiz do projeto (normalmente a raiz do git) e desce até o cwd. Em cada diretório verifica `AGENTS.override.md`, depois `AGENTS.md`, depois os nomes em `project_doc_fallback_filenames`, e inclui no máximo um arquivo por diretório. A concatenação vai da raiz para baixo, e o mais próximo "override earlier guidance". Ele para de somar ao atingir `project_doc_max_bytes`, que por padrão é 32 KiB. Para monorepos, recomenda `AGENTS.override.md` em diretórios aninhados e uma seção `## Code Review Rules` no AGENTS.md mais próximo do código. — [OpenAI Codex docs: AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md) (antes em developers.openai.com/codex/guides/agents-md; sem data na página)
- Skills fora do Claude: segundo o README das skills do Nest, o Codex lê `.agents/skills/` no repositório e nos diretórios pais até a raiz, mais `~/.agents/skills/`. O Cursor lê `.agents/skills/` e `.cursor/skills/` e também carrega `.claude/skills/` e `.codex/skills/`. O Devin lê `.agents/skills/`. — [nestjs/agent-skills README](https://github.com/nestjs/agent-skills)

### Inferences
- Um layout com `AGENTS.md` na raiz e em cada app (`apps/api/AGENTS.md`, `apps/web/AGENTS.md`) funciona no Codex sem nada extra. No Claude Code, como o template já usa `CLAUDE.md`, cada app precisa de um `CLAUDE.md` com `@AGENTS.md`.
- O AGENTS.md atual, como fonte única, continua sendo o caminho certo para várias ferramentas. Não use `AGENTS.override.md`, porque o Claude Code não o lê.
- O limite de 32 KiB do Codex vale para a soma raiz + app. Mantenha os dois enxutos.
- Para que Codex e Cursor também vejam as skills do Nest, a instalação teria de ir para `.agents/skills/` (`--agent all`). Hoje só existe `.claude/skills/`.

### Gaps
- O agents.md não define formalmente o que acontece com conflitos entre níveis além de "closest wins". Cada ferramenta implementa do seu jeito.
- A lista completa de ferramentas ("View all supported agents") não foi lida.

## 3. Integrações de IA das ferramentas de monorepo: Nx (MCP, `nx configure-ai-agents`) e Turborepo (llms.txt, skill, AGENTS.md gerenciado)

### Takeaway
As duas ferramentas investem em agentes. A integração do Turborepo é leve: um bloco gerenciado opcional no `AGENTS.md`, uma skill, `turbo docs`, docs em markdown, e nenhum MCP próprio documentado. A do Nx é mais profunda e mais acoplada: `configure-ai-agents` escreve AGENTS.md/CLAUDE.md, instala plugin do Claude Code, skills e o servidor MCP, e as ferramentas de CI do MCP exigem Nx Cloud.

### Cited Findings
**Nx**
- `nx configure-ai-agents` pergunta quais agentes configurar (claude, codex, copilot, cursor, gemini, opencode) e "Sets up the Nx MCP server, AI agent config files, and agent skills". Arquivos citados: `AGENTS.md` e `CLAUDE.md`, "etc.". No Claude Code as skills são "installed via a plugin". Nos outros agentes são "copied into your workspace". Alternativa sem plugin: `npx skills add nrwl/nx-ai-agents-config`. Há uma skill de monitor de CI que "bridges your local agent with Nx Cloud". — [Nx docs: AI setup](https://nx.dev/docs/getting-started/ai-setup)
- Ferramentas do MCP do Nx: `nx_docs`, `nx_current_running_tasks_details`, `nx_current_running_task_output` e `nx_visualize_graph` (requer IDE com Nx Console). As que exigem Nx Cloud: `ci_information`, `ci_task_output`, `update_self_healing_fix`. Com `--no-minimal` aparecem `nx_workspace`, `nx_project_details`, `nx_generators` e outras. O modo minimal é o padrão porque as skills agora fazem a análise de workspace e os generators. Configuração: `claude mcp add nx-mcp npx nx mcp` (Nx 21.4+). — [Nx docs: Nx MCP reference](https://nx.dev/docs/reference/nx-mcp)
- O Nx tem plugin oficial para NestJS (`@nx/nest`, mantido pela Nrwl, não pelo time do Nest) e `nx affected` para rodar só os projetos afetados. — [nx.dev Nest](https://nx.dev/docs/technologies/node/nest/introduction); [README @nx/nest 23.0.2](https://unpkg.com/@nx/nest@23.0.2/README.md) (vistos via busca, não abertos)

**Turborepo** (página com `lastUpdated` 2026-12-03)
- Bloco gerenciado no `AGENTS.md`: "When `turbo` detects an AI coding agent, it maintains a managed block in the repo-root `AGENTS.md`", que aponta para os docs empacotados com a versão instalada do `turbo` e funciona offline. Só atualiza o próprio bloco. Opt-in com `"agentGuidance": true` no `turbo.json`, já ativado no starter padrão. A recomendação é commitar o bloco. — [Turborepo: AI guide](https://turborepo.dev/docs/guides/ai)
- Skill: `npx skills add vercel/turborepo`, no padrão agentskills.io (configuração, padrões de monorepo, anti-patterns, performance). — [Turborepo: AI guide](https://turborepo.dev/docs/guides/ai)
- Outros recursos para agentes: `description` por task no `turbo.json` "so AI tools can understand each task's purpose"; `turbo docs "<query>"` com links para a versão instalada; `/llms.txt`, `.md` em qualquer URL de docs, `Accept: text/markdown`; worktrees por agente compartilhando o cache local. — [Turborepo: AI guide](https://turborepo.dev/docs/guides/ai)
- A página não documenta MCP próprio. Ela só aponta para `/agents.md` "including API and MCP surfaces", que não foi lido. — [Turborepo: AI guide](https://turborepo.dev/docs/guides/ai)

### Inferences
- **Lock-in:** o Turborepo acrescenta pouco. O bloco gerenciado convive com o AGENTS.md do template, mas é texto gerado na raiz, que o fluxo de documentação teria de respeitar e não editar. A skill é opcional. O Nx acrescenta um plugin, skills, MCP e arquivos de instrução gerados. Isso ajuda (grafo de projetos estruturado, generators, CI) e cria mais acoplamento, sobretudo se o fluxo passar a depender de Nx Cloud e do self-healing CI. Nada disso é obrigatório para rodar só o afetado: `nx affected` e `turbo run --filter`/`--affected` resolvem pela CLI.
- Atenção à colisão: `nx configure-ai-agents` escreve `AGENTS.md` e `CLAUDE.md`. Num template que já tem os dois com conteúdo curado, é preciso conferir o diff antes de aceitar.
- A ordem de consulta do template (skills do Nest > Context7 > web) teria de incluir a skill do Turborepo ou do Nx para as tarefas de monorepo, ou deixá-las de fora de propósito.

### Gaps
- Não confirmei se `turbo` 2.11 tem `--affected` e `turbo query` documentados para agentes. A página de IA não os cita, e não abri a referência de `run`.
- Não li quais arquivos exatos `nx configure-ai-agents` cria nem como ele mescla com um AGENTS.md já existente.

## 4. NestJS oficial: monorepo mode do Nest CLI, Turborepo/Nx, skills oficiais e o CLI em npm workspaces

### Takeaway
A documentação oficial do Nest só cobre o "monorepo mode" do próprio CLI: workspace no `nest-cli.json`, apps e libraries Nest, um único `package.json`/`node_modules`, sem config por app. Ela não menciona Turborepo, Nx, npm/pnpm workspaces nem frontend. As skills oficiais (`@nestjs/skills` 0.1.4) também não falam de monorepo, salvo uma linha sobre `nest g library`. Não achei documentação oficial sobre `nest build` dentro de npm workspaces.

### Cited Findings
- O modo padrão (standard) é para apps com dependências e settings próprios. O monorepo mode é "a lightweight monorepo" com workspace no `nest-cli.json` (`monorepo: true`, `root`, `projects` com `type`, `root`, `entryFile`, `sourceRoot`, `compilerOptions.tsConfigPath`). `nest generate app` ou `nest generate library` converte o projeto, mas só se ele seguir a estrutura canônica. — [NestJS docs: CLI Workspaces/Monorepo](https://docs.nestjs.com/cli/monorepo)
- Limites: os apps do monorepo não têm `package.json` nem config de lint/Prettier próprios e usam as dependências e a configuração do monorepo. Os `compilerOptions` do projeto não se mesclam com os do topo. As libraries não rodam sozinhas. — [NestJS docs: monorepo](https://docs.nestjs.com/cli/monorepo)
- Builders: `tsc`, `swc` e `rspack`, com `"builder": "rspack"` no exemplo. As opções de webpack estão depreciadas em favor de `builder`. Use `tsc`/`swc` para ter arquivos separados em vez de um bundle. — [NestJS docs: monorepo](https://docs.nestjs.com/cli/monorepo)
- A página não menciona Turborepo, Nx, Lerna, npm/yarn/pnpm workspaces, apps de frontend nem ESM. Nota: a página que li linkava "Version 11" e "© 2017-2026", então pode não estar atualizada para o Nest 12. — [NestJS docs: monorepo](https://docs.nestjs.com/cli/monorepo)
- A busca não encontrou recomendação oficial do Nest entre Turborepo e Nx. Os resultados para Turborepo + Nest são starters da comunidade. O suporte Nest do Nx é do próprio Nx (`@nx/nest`). — [busca: docs.nestjs.com/cli/monorepo, nx.dev/docs/technologies/node/nest, github.com/mantaskaveckas/nestjs-turbo]
- Skills oficiais: o repositório `nestjs/agent-skills` (MIT) tem 6 skills (`nestjs`, `nestjs-feature`, `nestjs-auth`, `nestjs-data`, `nestjs-testing`, `nestjs-production`), "Written for NestJS 12 ... Node.js 20+" e testadas contra Nest 12.5.1. Instalação: `npx @nestjs/skills add --agent agents|claude|cursor|all`, com `--dir <path>` para local customizado, `--global`, `list` e `remove`. Também há plugin do Claude Code (`claude plugin marketplace add nestjs/agent-skills` → `claude plugin install nestjs@nestjs`). Para atualizar, rode `npx @nestjs/skills@latest add` de novo. O README "doesn't mention" monorepo, workspace ou instalação por app. — [nestjs/agent-skills](https://github.com/nestjs/agent-skills); [npm @nestjs/skills 0.1.4, mod. 2026-11-26](https://www.npmjs.com/package/@nestjs/skills)
- Única menção de monorepo nas skills instaladas no template, item 48: "Code shared between several apps (an API and a worker) goes in workspace libraries (`nest g library`); one app doesn't need libraries." A skill `nestjs` manda ler `AGENTS.md`, `package.json` e `nest-cli.json` num projeto existente. — arquivos locais `.claude/skills/nestjs-feature/references/structure.md` e `.claude/skills/nestjs/SKILL.md` (cópia instalada de `@nestjs/skills`)

### Inferences
- O monorepo mode do Nest não serve para apps/api + apps/web: é só Nest, com um único `package.json` e sem config por app. Para um frontend junto, o caminho é npm/pnpm workspaces com Turborepo ou Nx, e `apps/api` continua um projeto Nest em "standard mode" com o próprio `nest-cli.json`, `package.json` e `tsconfig`.
- Como as skills do Nest assumem um projeto Nest na pasta (leem `nest-cli.json` e `package.json` ali), o lugar natural para instalá-las é `apps/api/.claude/skills/` (com `npx @nestjs/skills add --agent claude --dir apps/api/.claude/skills`, se `--dir` aceitar esse uso) ou a raiz. Na raiz elas aparecem até em sessões só de web e custam contexto a cada turno. A alternativa de plugin (`nestjs@nestjs`) as namespaceia como `/nestjs:...` e tira os arquivos do repositório, mas cada pessoa tem que instalar.
- O AGENTS.md do template promete "`npx @nestjs/skills add --agent claude`" como comando de atualização. No monorepo, esse comando precisa do `--dir` ou de ser rodado dentro de `apps/api`. Confirme qual dos dois o instalador suporta.

### Gaps
- Não achei documentação oficial (docs.nestjs.com ou o repositório `nestjs/nest-cli`) sobre `nest build`/`nest start` dentro de npm workspaces: resolução de `tsconfig` paths para pacotes do workspace, hoisting de `node_modules` e ESM com pacotes internos. Não verifiquei issues do `nestjs/nest-cli` sobre isso. Seria preciso testar na prática.
- Não confirmei se `npx @nestjs/skills add` sem `--dir`, rodado dentro de `apps/api`, instala relativo ao cwd ou à raiz do git.
- Não confirmei se docs.nestjs.com tem versão específica para o Nest 12 da página de monorepo.

## 5. Relatos práticos (2025–2026) de times com Claude Code/Codex em Turborepo ou Nx

### Takeaway
As fontes primárias (docs e blog da Anthropic de maio de 2026, docs do Codex) convergem em quatro práticas: arquivo de instruções curto na raiz, um por pacote, começar a sessão no pacote e rodar só os checks do pacote ou do que foi afetado. Os "relatos de times" achados são quase todos posts de blog sem data clara, sem números e às vezes promocionais. Não achei estudo quantitativo.

### Cited Findings
- Anthropic: comandos de teste e build por subdiretório no CLAUDE.md. Rodar a suíte inteira por uma mudança num serviço "causes timeouts and wastes context". Raiz "pointers and critical gotchas only". Os exemplos de clientes são anedóticos (varejista com skill de analytics distribuída como plugin, empresa com LSP para C/C++), sem métricas. — [Claude blog, 2026-05-14](https://claude.com/blog/how-claude-code-works-in-large-codebases-best-practices-and-where-to-start)
- A documentação oficial sugere hooks para rodar linters e type-checkers por diretório depois das edições, e um Stop hook para propor atualizações do CLAUDE.md. — [Large codebases](https://code.claude.com/docs/en/large-codebases)
- O Turborepo recomenda um worktree por agente com cache compartilhado, e `description` nas tasks para os agentes. — [Turborepo AI guide](https://turborepo.dev/docs/guides/ai)
- Blogs da comunidade (DEV Community, ClaudeLab) repetem o modelo raiz + CLAUDE.md por pacote e documentam os comandos `turbo`/`pnpm --filter` na raiz. Um deles diz que uma raiz com mais de ~100 linhas indica regras de pacote no lugar errado. São fontes secundárias, sem dados. — [dev.to/claudeguide: monorepo Turborepo/Nx](https://dev.to/claudeguide/claude-code-monorepo-setup-turborepo-and-nx-guide-500o); [dev.to/myougatheaxo: hierarchical CLAUDE.md](https://dev.to/myougatheaxo/claude-code-in-monorepos-hierarchical-claudemd-and-package-scoped-instructions-1il9); [claudelab.net](https://claudelab.net/en/articles/claude-code/claude-code-monorepo-turborepo-workspace) (vistos só nos resultados de busca, não abertos)

### Inferences
- Para o template, o fluxo de entrega teria duas variantes: checks do app tocado (`turbo run lint build test --filter=...[HEAD]` ou `nx affected -t lint build test`) durante a tarefa, e o conjunto completo antes de reportar pronto, ou só no CI. Isso precisa entrar no AGENTS.md da raiz como regra, não ficar implícito.
- Os testes de integração e e2e com PostgreSQL em container continuam sendo do `apps/api`. O `apps/web` não deveria depender deles nos checks afetados.

### Gaps
- Não achei relato primário (engenharia de empresa, com dados) de times usando Claude Code ou Codex em Turborepo/Nx que meça contexto, custo ou qualidade. O que existe é a orientação geral da Anthropic e posts de blog.
- Não pesquisei a alternativa "manter dois templates" do ponto de vista dos agentes. As fontes acima tratam de monorepo, e a orientação para repositórios separados é o caso padrão de um único CLAUDE.md/AGENTS.md por repositório.
