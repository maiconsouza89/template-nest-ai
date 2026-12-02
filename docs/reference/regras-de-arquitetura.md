# Regras de arquitetura

Referência das regras que o [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) verifica sobre os imports do projeto. Estão em `.dependency-cruiser.cjs`. Todas têm severidade `error` e não existe lista de violações toleradas.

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
| Arquivo público de uma feature | `*.module.ts`, `*.service.ts`, `*.table.ts` e `*.errors.ts`. |
| Código de teste | `*.spec.ts`, `*-spec.ts`, tudo em `test/` e os `vitest.config.*`. |

As regras reconhecem a camada de um arquivo pelo sufixo do nome (`*.controller.ts`, `*.service.ts`, `*.repository.ts`). O `import type` também conta.

## Fronteiras

| Regra | Proíbe |
|---|---|
| `feature-public-files-only` | Uma feature importar de outra um arquivo que não seja público (repositório, controller, policy, schemas, mapper). |
| `infra-not-to-feature` | Um módulo de infraestrutura importar qualquer arquivo de uma feature. |

## Camadas

| Regra | Proíbe |
|---|---|
| `controller-not-to-data` | Controller importar `*.repository.ts`, `*.table.ts`, `drizzle-orm`, `pg` ou `@nestjs/drizzle`. |
| `service-not-to-http-or-driver` | Service importar controller, `drizzle-orm`, `pg`, `@nestjs/drizzle` ou `@nestjs/platform-*`. |
| `repository-not-to-upper-layers` | Repositório importar service ou controller. |
| `errors-not-to-nest` | `*.errors.ts` importar qualquer pacote `@nestjs/*`. |
| `data-access-only-in-data-files` | `drizzle-orm` e `pg` fora de `src/database/`, `*.repository.ts`, `*.table.ts` e `*.store.ts` (e dos testes desses arquivos) e de `test/database/`, que cria os bancos dos testes. |

## Higiene

| Regra | Proíbe |
|---|---|
| `no-circular` | Dependência circular. |
| `no-orphans` | Arquivo que ninguém importa. Exceções: `src/main.ts`, `*.cli.ts`, `*.d.ts`, arquivos de configuração e código de teste. |
| `not-to-unresolvable` | Import de arquivo ou pacote que não existe. |
| `not-to-dev-dep` | Código de produção importar um pacote de `devDependencies` (exceto `import type`). |
| `not-to-test-code` | Código de produção importar código de teste. |
| `test-libs-only-in-tests` | `vitest`, `@electric-sql/pglite` e `@testcontainers/*` fora do código de teste. |
| `no-class-validator` | `class-validator` e `class-transformer` em qualquer lugar. |
| `no-non-package-json` | Import de pacote que não está no `package.json`. |
| `no-deprecated-core` | Módulo depreciado do núcleo do Node.js. |

## Ao criar uma pasta em `src/`

Uma pasta nova é tratada como feature. Se ela for infraestrutura, acrescente o nome à constante `INFRA`.

O motivo de verificar as regras com o dependency-cruiser está no [ADR 0005](../adr/0005-verificar-regras-de-arquitetura-com-dependency-cruiser.md).
