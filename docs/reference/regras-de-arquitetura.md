# Regras de arquitetura

Referência das regras que o [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) verifica sobre os imports do projeto, em `.dependency-cruiser.cjs`, e das [regras do oxlint](#regras-do-oxlint) ligadas além do padrão, em `.oxlintrc.json`. Todas têm severidade `error` e não existe lista de violações toleradas.

O que as regras não cobrem e o revisor precisa olhar está em [Antipatterns](antipatterns.md) e no [`REVIEW.md`](../../REVIEW.md).

## Comandos

| Comando | O que faz |
|---|---|
| `npm run lint:arch` | Verifica `src/` e `test/` contra as regras. Sai com código diferente de 0 se houver violação. |
| `npm run lint` | Roda o oxlint, a verificação de tipos, `lint:arch` e, por último, a verificação de formatação. |
| `npm run arch:graph` | Regenera o [diagrama da arquitetura](arquitetura.mmd), com um nó por pasta de `src/`. Não precisa do Graphviz. |

No CI, `lint:arch` é um passo próprio, `Architecture rules`, e uma violação reprova o pull request; veja [Integração contínua](integracao-continua.md).

Uma violação aparece com o nome da regra, o arquivo e o import:

```
error controller-not-to-data: src/tasks/tasks.controller.ts → drizzle-orm
```

## Conceitos que as regras usam

| Conceito | Definição |
|---|---|
| Módulo de infraestrutura | Uma destas pastas de `src/`: `config`, `database`, `http`, `mail`, `health`. A lista é a constante `INFRA` do `.dependency-cruiser.cjs`. |
| Feature | Qualquer outra pasta de `src/`. |
| Arquivo público de uma feature | `*.module.ts`, `*.service.ts`, `*.table.ts`, `*.errors.ts` e `*.mapper.ts`. O mapper é público porque o formato de resposta de um recurso é um só: o cadastro, em `auth`, responde com o `toUserResponse` de `users`. |
| Código de teste | `*.spec.ts`, `*-spec.ts`, tudo em `test/` e os `vitest.config.*`. |

As regras reconhecem a camada de um arquivo pelo sufixo do nome (`*.controller.ts`, `*.service.ts`, `*.repository.ts`). O `import type` também conta.

## Fronteiras

| Regra | Proíbe |
|---|---|
| `feature-public-files-only` | Uma feature importar de outra um arquivo que não seja público (repositório, controller, policy, schemas). |
| `infra-not-to-feature` | Um módulo de infraestrutura importar qualquer arquivo de uma feature. |

## Camadas

| Regra | Proíbe |
|---|---|
| `controller-not-to-data` | Controller importar `*.repository.ts`, `*.table.ts`, `drizzle-orm`, `pg` ou `@nestjs/drizzle`. |
| `service-not-to-http-or-driver` | Service importar controller, `drizzle-orm`, `pg`, `@nestjs/drizzle` ou `@nestjs/platform-*`. |
| `repository-not-to-upper-layers` | Repositório importar service ou controller. |
| `data-access-only-in-data-files` | `drizzle-orm` e `pg` fora de `src/database/`, `*.repository.ts`, `*.table.ts` e `*.store.ts` (e dos testes desses arquivos) e de `test/database/`, que cria os bancos dos testes. |

## Higiene

| Regra | Proíbe |
|---|---|
| `no-circular` | Dependência circular. |
| `no-orphans` | Arquivo que ninguém importa. Exceções: `src/main.ts`, `*.cli.ts`, `*.d.ts`, arquivos de configuração e código de teste. |
| `not-to-unresolvable` | Import de arquivo ou pacote que não existe. |
| `not-to-dev-dep` | Código de produção importar um pacote de `devDependencies` (exceto `import type`). |
| `not-to-test-code` | Código de produção importar código de teste. |
| `test-libs-only-in-tests` | `vitest` e `@testcontainers/*` fora do código de teste. |
| `no-class-validator` | `class-validator` e `class-transformer` em qualquer lugar. |
| `no-non-package-json` | Import de pacote que não está no `package.json`. |
| `no-deprecated-core` | Módulo depreciado do núcleo do Node.js. |

## Regras do oxlint

O oxlint (`npm run lint:code`) roda sobre `src/` e `test/`. Além das regras padrão dele, estas ficam ligadas como erro:

| Regra | Proíbe |
|---|---|
| `typescript/no-explicit-any` | O tipo `any`. Use `unknown` e estreite o tipo. |
| `typescript/no-floating-promises` | Promise sem `await`, sem `return` e sem tratamento: a rejeição escapa do filtro de exceção. |
| `no-restricted-properties` | Ler `process.env`, inclusive por desestruturação (`const { env } = process`), e usar `globalThis.process`, fora de `src/config/env.schema.ts`. |
| `no-restricted-imports` | Importar de `node:process` ou `process`, fora de `src/config/env.schema.ts`, o `env`, o default (`import proc from 'node:process'`) ou o namespace (`import * as proc`). Os outros imports nomeados (`import { argv, exitCode }`) continuam liberados. |

As duas últimas mantêm a leitura do ambiente num lugar só; veja [Configuração](configuracao.md#restrições). A exceção de `src/config/env.schema.ts` fica no bloco `overrides` do `.oxlintrc.json`.

Uma violação aparece com a regra, a posição e a mensagem:

```
src/http/exemplo.ts:3:18: error eslint(no-restricted-properties): 'process.env' is restricted from being used.
```

## Ao criar uma pasta em `src/`

Uma pasta nova é tratada como feature. Se ela for infraestrutura, acrescente o nome à constante `INFRA`.

O motivo de verificar as regras com o dependency-cruiser está no [ADR 0005](../adr/0005-verificar-regras-de-arquitetura-com-dependency-cruiser.md).
