# Começar um projeto a partir do template

Como criar um projeto novo a partir deste repositório e trocar o que ainda tem a identidade do template: nome do pacote, remetente dos emails, título da documentação da API, README, licença, changelog e nome da imagem Docker. Nos exemplos, o projeto novo se chama `minha-api`, do usuário `minha-org` no GitHub; troque pelos seus.

Antes de começar:

- Node.js 26, pnpm 12.26.0 e Docker instalados, como no [início rápido](../../README.md#início-rápido). Veja [Instalar o pnpm](#instalar-o-pnpm).
- Para os comandos com `gh`, o [GitHub CLI](https://cli.github.com/) autenticado.

### Instalar o pnpm

O Node.js 26 não traz mais o Corepack. Instale o pnpm com o npm, que vem com o Node.js, na versão de `devEngines.packageManager` do `package.json`:

```bash
npm install --global pnpm@12.26.0
pnpm --version
```

O [guia de instalação do pnpm](https://pnpm.io/installation) mostra as outras formas (script próprio, Homebrew, mise). O CI e a imagem Docker leem a versão do `package.json`; na sua máquina, uma versão diferente do pnpm 12 funciona, mas pode regravar o `pnpm-lock.yaml` de outro jeito.

## 1. Criar o repositório

### Pelo GitHub

O projeto novo começa com um commit só, sem o histórico do template.

1. No repositório do template, clique em **Use this template → Create a new repository**.
2. Escolha o dono e o nome (`minha-api`) e a visibilidade, e clique em **Create repository**.
3. Clone o repositório novo.

O mesmo pela linha de comando, já clonando:

```bash
gh repo create minha-org/minha-api --template maiconsouza89/template-nest-ai --private --clone
cd minha-api
```

O botão **Use this template** só aparece quando o repositório está marcado como template; veja [Marcar o repositório como template](#marcar-o-repositório-como-template). Sem ele, use o caminho abaixo.

### Pelo Git

Clone o template e troque o histórico dele por um repositório novo:

```bash
git clone --depth 1 https://github.com/maiconsouza89/template-nest-ai.git minha-api
cd minha-api
rm -rf .git
git init -b main
git add -A
git commit -m "chore: start from template-nest-ai 0.1.0"
```

Depois crie o repositório no GitHub e envie a `main` (`gh repo create minha-org/minha-api --private --source . --push`).

## 2. Trocar a identidade do projeto

| Arquivo | O que trocar | Por |
|---|---|---|
| `package.json` (raiz) | `name` e `version` | `minha-api` e `0.0.0`. O `pnpm-lock.yaml` não guarda o nome do pacote e não muda. |
| `apps/api/package.json` | `description`, `author` e `version` | Uma frase sobre o projeto, você e `0.0.0`. O `name` continua `api`: é o nome do app em todo projeto, usado em `pnpm --filter api`. |
| `apps/api/.env.example` | `MAIL_FROM` | O remetente dos emails do seu projeto (`Minha API <no-reply@seu-dominio>`). Se já criou o `apps/api/.env`, troque nele também. Veja [Email](../api/reference/email.md). |
| `docker-compose.yml`, `apps/api/.env.example` e `apps/api/src/users/users.mapper.ts` | O bucket local das imagens, `template-nest-ai-images`: no serviço `rustfs` e nos `configs` dele (quatro lugares do `docker-compose.yml`), em `S3_BUCKET` e `S3_PUBLIC_URL`, e no exemplo do `photoUrl` (`PHOTO_URL_EXAMPLE`) | `minha-api-images`. Rode `pnpm generate` depois de trocar o exemplo, e `docker compose up -d --wait` para criar o bucket novo. Veja [Armazenamento](../api/reference/armazenamento.md#ambiente-local). |
| `apps/api/src/http/openapi.ts` | `.setTitle('Template Nest AI')` | O nome do projeto, que o Swagger UI mostra em `/docs`. Veja [OpenAPI](../api/reference/pipeline-http.md#openapi). |
| `apps/web/src/features/shell/logo.tsx` e `apps/web/src/app/layout.tsx` | O logo, com o símbolo e o nome "Andaime", e o `title` e a `description` do `metadata` | A marca e o nome do projeto. O logo aparece nas páginas fora do app, como o login; veja [Shell](../web/reference/shell.md#dentro-e-fora-do-shell). As cores ficam nos tokens; veja [Tema](../web/reference/tema.md#tokens-e-o-figma). |
| `README.md` | Título, parágrafo de abertura, URL do badge de CI e URL e pasta do `git clone` | O nome do projeto, o que ele faz e `minha-org/minha-api`. A seção "O que vem pronto" descreve o template: reescreva-a ou apague-a. |
| `LICENSE` | Ano e titular do copyright | Você ou a sua organização. Com outra licença, troque também `license` nos dois `package.json` e o badge de licença do `README.md`. |
| `docs/CHANGELOG.md` | As entradas do template | Só o título e uma entrada inicial; veja abaixo. |
| `apps/api/Dockerfile`, `.github/workflows/ci.yml`, `CONTRIBUTING.md`, `docs/reference/entrega.md` e `docs/api/how-to/rodar-a-imagem-de-producao.md` | A tag da imagem, `template-nest-ai` | `minha-api`. Só muda nomes: a imagem funciona com qualquer tag. |

O `docs/CHANGELOG.md` do projeto novo começa assim:

```markdown
# Changelog

## Não lançado

### 2026-12-02 — Projeto criado

- Projeto criado a partir do template-nest-ai 0.1.0.
```

Com `version` em `0.0.0`, a primeira versão que você lançar, seguindo [Versões](../../CONTRIBUTING.md#versões), é a `0.1.0`.

### O que fica como está

- `docs/adr/`: as decisões do template continuam valendo para o projeto. Uma decisão que você mudar ganha um ADR novo, que substitui o antigo.
- `docs/api/`, `docs/reference/`, `docs/how-to/`, `docs/glossario.md`, os dois `AGENTS.md` (raiz e `apps/api/`) e as skills (`.claude/skills/`): descrevem o código que veio junto e orientam os agentes. Atualize-os conforme o projeto evolui.
- `apps/api/src/tasks/`: a feature de referência, que o `AGENTS.md` e [Criar uma feature](../api/how-to/criar-uma-feature.md) mandam copiar. Para removê-la depois, tire também essas referências.
- `docker-compose.yml`: o usuário e o banco locais se chamam `app`, sem o nome do template. Se uma porta padrão estiver ocupada na sua máquina, crie um `.env` na raiz só com `POSTGRES_PORT`, `MAILPIT_SMTP_PORT`, `MAILPIT_UI_PORT`, `RUSTFS_PORT` ou `RUSTFS_CONSOLE_PORT`, e use a mesma porta no `apps/api/.env`. O `docker compose up -d --wait` sobe também o RustFS, o armazenamento das imagens, e cria o bucket sem passo manual.

## 3. Configurar o repositório no GitHub

O CI e o Dependabot funcionam sem configuração, pelos arquivos de `.github/`. As regras do repositório não vêm na cópia; aplique-as no repositório novo com [Configurar o repositório no GitHub](configurar-o-repositorio-no-github.md): merge só por squash e o CI obrigatório antes do merge.

## 4. Conferir

Procure o que ainda tem a identidade do template:

```bash
git grep -n -i -e 'template-nest-ai' -e 'Template Nest AI' -e 'maiconsouza89' -e 'Maicon Souza'
```

Só a entrada inicial do `docs/CHANGELOG.md` e este documento devem aparecer. Depois rode os checks e suba a API, como no [início rápido](../../README.md#início-rápido):

```bash
pnpm lint && pnpm build && pnpm test && pnpm test:int && pnpm test:e2e && pnpm test:journey
```

Faça o commit das trocas (`chore: rename the project to minha-api`) e abra o primeiro pull request; o CI do repositório novo roda nele.

## Marcar o repositório como template

Para quem mantém o template. Marcado, o repositório mostra o botão **Use this template** e aceita `gh repo create --template`. Com permissão de administrador:

- Pela interface: em **Settings → General**, marque **Template repository**.
- Pela linha de comando: `gh repo edit maiconsouza89/template-nest-ai --template`.
