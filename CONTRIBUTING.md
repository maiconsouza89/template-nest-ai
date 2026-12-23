# Contribuindo

## Antes de abrir um PR

- `pnpm build`, `pnpm lint`, `pnpm test`, `pnpm test:int`, `pnpm test:e2e` e `pnpm test:journey` (os três precisam de Docker) passam.
- Comportamento novo ou alterado tem teste.
- `docs/` reflete a mudança: documentos afetados, uma entrada no `docs/CHANGELOG.md` e os termos novos no `docs/glossario.md`.
- Decisão de arquitetura ou tecnologia difícil de reverter tem ADR em `docs/adr/`.

O CI roda as mesmas verificações em todo pull request e o reprova se uma falhar; o build da imagem Docker de cada app e o teste de fumaça dela (`docker build -f apps/api/Dockerfile -t template-nest-ai . && bash apps/api/test/image/smoke.sh template-nest-ai`, e o mesmo com `apps/web` e `template-nest-ai-web`) rodam só no push de uma tag de versão (`v*`), então rode-os na sua máquina ao mexer num `Dockerfile` ou no `Dockerfile.dockerignore` ao lado dele; um pull request que só mexe em `docs/` ou em arquivos `.md` não roda nenhuma delas. Veja [Entrega](docs/reference/entrega.md). O fluxo de entrega está no [`AGENTS.md`](AGENTS.md); as convenções de arquitetura, em [`docs/api/reference/`](docs/api/reference/).

## Pull requests

- A `main` só recebe mudanças por pull request, com a verificação `CI passed` verde.
- O merge é sempre por squash: o pull request inteiro vira um commit na `main`. O **título do pull request** vira o título desse commit, então siga nele as regras de [Commits](#commits). Os commits da branch entram no corpo.
- O GitHub apaga a branch do pull request no merge.

A configuração do repositório está em [Configurar o repositório no GitHub](docs/how-to/configurar-o-repositorio-no-github.md).

## Commits

As mensagens seguem o [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/), em inglês:

```
<tipo>(<escopo>): <descrição>

[corpo opcional]

[rodapés opcionais]
```

- **Descrição:** no imperativo, em minúsculas, sem ponto final (`add cursor pagination`, não `Added cursor pagination.`).
- **Corpo:** o porquê da mudança, quando o diff não o mostra.
- **Um commit, uma mudança:** se a descrição precisa de "and", divida o commit.

### Tipos

| Tipo | Quando usar |
|---|---|
| `feat` | Comportamento novo para quem usa a API ou o template. |
| `fix` | Correção de um comportamento errado. |
| `docs` | Só documentação (`docs/`, `README.md`, `AGENTS.md`, `CONTRIBUTING.md`). |
| `refactor` | Mudança de código que não altera comportamento. |
| `perf` | Mudança de código que só melhora desempenho. |
| `test` | Só testes: novos, corrigidos ou reorganizados. |
| `build` | Dependências, `apps/api/package.json`, TypeScript, build, imagem Docker. |
| `ci` | Workflows e automações do repositório. |
| `chore` | Manutenção que não cabe nos outros tipos e não toca `apps/api/src/` nem `apps/api/test/`. |
| `revert` | Reversão de um commit anterior. |

Uma mudança que cabe em dois tipos leva o que descreve o efeito para quem usa: correção com teste novo é `fix`, feature com documentação é `feat`.

### Escopos

O escopo é a pasta de `apps/api/src/` que a mudança toca, um escopo do web, ou uma das áreas transversais abaixo. É opcional só quando a mudança atravessa o projeto inteiro.

| Escopo | Cobre |
|---|---|
| nome da pasta em `apps/api/src/` (`auth`, `users`, `config`, ...) | Aquele módulo, seja feature ou infraestrutura. |
| `app` | `main.ts`, `configure-app.ts` e `app.module.ts`. |
| `web` | O app `web` inteiro, a configuração e as dependências dele. |
| `web/<área>` (`web/health`, `web/api`, ...) | Uma pasta de `apps/web/src/features/` ou de `apps/web/src/lib/`. |
| `deps` | Só troca de versão de dependência de produção ou da imagem base de um `Dockerfile`, ou de uma action em `ci(deps)`. |
| `deps-dev` | Só troca de versão de `devDependencies`. |
| `arch` | Regras de arquitetura e lint. |
| `docker` | Os `Dockerfile` e os `Dockerfile.dockerignore` dos apps, e o `docker-compose.yml`. |
| `monorepo` | `package.json` da raiz, `pnpm-workspace.yaml`, `turbo.json` e lockfile: o gerenciador de pacotes e a organização do repositório. |
| `adr` | Registros em `docs/adr/`. |

Uma feature nova cria o próprio escopo, com o nome da pasta. Os escopos do web levam o prefixo `web/` porque os dois apps têm pastas de mesmo nome, como `auth`: `feat(auth): ...` é da API, e `feat(web/auth): ...`, do web. Para `docs`, use o escopo do que está sendo documentado (`docs(auth): ...`); `adr` vale para os registros de decisão.

### Mudanças incompatíveis

Marque `!` depois do tipo ou do escopo **e** descreva a quebra num rodapé `BREAKING CHANGE:`, dizendo o que quebra e o que fazer:

```
feat(config)!: require JWT_SECRET of at least 32 bytes

BREAKING CHANGE: the app no longer boots with a shorter JWT_SECRET.
Generate a new one with `openssl rand -base64 32`.
```

É incompatível a mudança que obriga quem já usa o projeto a agir:

- **Contrato HTTP:** rota removida ou renomeada, campo removido ou com outro tipo, campo que passa a ser obrigatório, status ou formato de erro diferente.
- **Ambiente:** variável nova obrigatória, variável removida ou renomeada, valor antes aceito que passa a ser recusado.
- **Banco:** migration que não roda sem intervenção manual ou que apaga dados.
- **Plataforma:** versão mínima do Node.js ou do PostgreSQL mais alta, ou outro gerenciador de pacotes.

Não é incompatível: rota ou campo opcional novo, variável nova com valor padrão, mudança interna sem efeito no contrato.

### Exemplos

```
feat(users): add cursor pagination to GET /users
fix(auth): revoke the whole token family on refresh reuse
docs(adr): record NodeAdapter as the HTTP adapter
build(deps-dev): bump vitest to 5.1.2
refactor(app): move global pipes into configureApp
```

## Versões

O projeto segue o [SemVer](https://semver.org/lang/pt-BR/). Antes da 1.0.0, uma mudança incompatível sobe a versão menor (0.**x**.0), e `feat` e `fix` sobem a de correção (0.0.**x**). Ao lançar uma versão, o título `## Não lançado` do `docs/CHANGELOG.md` vira `## X.Y.Z — <data>`.
