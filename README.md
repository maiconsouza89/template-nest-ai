# template-nest-ai

[![CI](https://github.com/maiconsouza89/template-nest-ai/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/maiconsouza89/template-nest-ai/actions/workflows/ci.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-green.svg)](LICENSE)
[![Node.js 26](https://img.shields.io/badge/node-26-5FA04E?logo=nodedotjs&logoColor=white)](.nvmrc)
[![NestJS 12](https://img.shields.io/badge/nestjs-12-E0234E?logo=nestjs&logoColor=white)](https://docs.nestjs.com)
[![TypeScript 6](https://img.shields.io/badge/typescript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![PostgreSQL 19](https://img.shields.io/badge/postgresql-19-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-FE5196?logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org/en/v1.0.0/)

Starter opinativo para APIs REST em NestJS, feito para ser desenvolvido com agentes de IA. As decisões transversais já estão tomadas e aplicadas, e há uma feature de referência completa para copiar: o agente segue os padrões que encontra, em vez de decidir de novo a cada projeto.

## O que vem pronto

| Área | O que há |
|---|---|
| Base | NestJS 12 em ESM, TypeScript 6, Node.js 26, `NodeAdapter` |
| Configuração e validação | Ambiente validado no boot e entrada das rotas validada com Zod 4 |
| Banco | PostgreSQL 19 com Drizzle, migrations versionadas em SQL |
| Autenticação | Cadastro, login, JWT, refresh token rotativo, verificação de email e redefinição de senha |
| Autorização | Policies por feature; toda rota é negada até declarar quem pode chamá-la |
| Erros | RFC 9457 (`application/problem+json`) com exceções do Nest e `errorCode` |
| Operação | Logs estruturados, `/health` e `/ready`, encerramento limpo, limite de requisições, `helmet`, CORS e OpenAPI |
| Testes | Vitest em três camadas: unitária, integração e e2e, as duas últimas em PostgreSQL real |
| Entrega | Imagem Docker, GitHub Actions e Dependabot |
| Arquitetura | Fronteiras entre features e camadas verificadas no lint |
| Features | `auth`, `users` e `tasks`, a feature de referência |

## Início rápido

Requisitos: Node.js 26, [pnpm](https://pnpm.io/installation) 12.26.0 (`npm install --global pnpm@12.26.0`) e Docker.

Para começar um projeto seu a partir do template, e não só experimentá-lo, veja [Começar um projeto a partir do template](docs/how-to/comecar-um-projeto-a-partir-do-template.md).

```bash
git clone https://github.com/maiconsouza89/template-nest-ai.git
cd template-nest-ai
pnpm install

cp apps/api/.env.example apps/api/.env
# Preencha JWT_SECRET no apps/api/.env com a saída de:
openssl rand -base64 32

docker compose up -d --wait   # PostgreSQL e Mailpit
pnpm db:migrate               # cria as tabelas

cp apps/web/.env.example apps/web/.env.local
# Preencha SESSION_SECRET no apps/web/.env.local com outra saída de:
openssl rand -base64 32

pnpm dev                      # API em http://localhost:4000 e web em http://localhost:3000
```

Para subir só um dos dois: `pnpm start:dev` (API) ou `pnpm web:dev` (web).

Com os dois no ar:

| Endereço | O que é |
|---|---|
| http://localhost:3000 | O web: página inicial e página de saúde da API |
| http://localhost:4000/api/v1 | Rotas da API |
| http://localhost:4000/docs | Swagger UI, com todas as rotas |
| http://localhost:4000/health | Verificação de saúde |
| http://localhost:8025 | Mailpit: os emails que a API envia |

Para criar a primeira conta, chame `POST /api/v1/auth/register` e confirme o email pelo link que chega ao Mailpit; veja [Testar os emails no ambiente local](docs/api/how-to/testar-emails-no-ambiente-local.md).

Para ver o web chamando a API, e o que ele mostra quando ela para, siga [Conhecer o web](docs/web/tutorials/conhecer-o-web.md).

Primeira vez no template? O tutorial [Conhecer o template](docs/api/tutorials/conhecer-o-template.md) parte daqui, usa a API como um cliente e faz uma mudança completa, até as verificações da entrega.

## Criar uma feature

Copie `apps/api/src/tasks/` e troque os nomes e os campos: [Criar uma feature](docs/api/how-to/criar-uma-feature.md).

## Comandos

```bash
pnpm lint          # oxlint (API), ESLint (web), tipos, regras de arquitetura e formatação
pnpm build
pnpm test          # testes unitários
pnpm test:int      # integração (PostgreSQL em container; precisa de Docker)
pnpm test:e2e      # e2e (API: PostgreSQL em container, precisa de Docker; web: Playwright)
```

## Documentação

| Onde | O que há |
|---|---|
| [`docs/api/tutorials/`](docs/api/tutorials/) | Lições para quem está chegando: [Conhecer o template](docs/api/tutorials/conhecer-o-template.md) |
| [`docs/api/how-to/`](docs/api/how-to/) | Receitas de tarefas recorrentes na API |
| [`docs/api/reference/`](docs/api/reference/) | Um documento por módulo ou assunto da API: rotas, configuração, erros, banco, testes |
| [`docs/api/explanation/`](docs/api/explanation/) | Por que a API tem essa forma: arquitetura modular, estratégia de testes |
| [`docs/web/`](docs/web/) | O web, nas mesmas quatro pastas: [Conhecer o web](docs/web/tutorials/conhecer-o-web.md), guias, referência e [por que o web só chama a API do servidor](docs/web/explanation/por-que-o-web-so-chama-a-api-do-servidor.md) |
| [`docs/how-to/`](docs/how-to/), [`docs/reference/`](docs/reference/) e [`docs/explanation/`](docs/explanation/) | O que vale para o repositório inteiro: começar um projeto, configurar o GitHub, o monorepo, a entrega e o desenvolvimento com IA |
| [`docs/adr/`](docs/adr/index.md) | O porquê das decisões de arquitetura e tecnologia |
| [`docs/glossario.md`](docs/glossario.md) | Os termos do projeto |
| [`docs/CHANGELOG.md`](docs/CHANGELOG.md) | O que mudou em cada versão |
| [`REVIEW.md`](REVIEW.md) | O checklist de revisão: o que o lint não pega, com o porquê em [`docs/api/reference/arquitetura.md`](docs/api/reference/arquitetura.md) |
| [`AGENTS.md`](AGENTS.md) | As instruções que os agentes de IA seguem |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Commits, pull requests e versões |

## Licença

[MIT](LICENSE).
