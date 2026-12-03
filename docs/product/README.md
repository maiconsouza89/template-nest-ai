# Roadmap: simplificação do template

> Data: 2026-12-02
> Documento de apoio à simplificação do template. Sai do repositório quando a última tarefa terminar, como saiu o roadmap da construção (#28).

O template segue as skills oficiais do Nest na forma, mas acumulou abstração sem segunda implementação, proteção contra casos raros no caminho que se copia, uma infraestrutura de teste que precisa de testes próprios e comentários longos demais. Este roadmap leva o código ao objetivo: **legível, intuitivo e fácil de manter**, com o que as fontes oficiais recomendam e nada além.

## Como usar

- **Uma tarefa por subpasta**, do tamanho de um pull request. O `README.md` de cada uma traz objetivo, escopo, orientações e critérios de aceite. Os IDs (`S1`...`S6`) são estáveis.
- **Ordem:** a do grafo. Cada tarefa depende da anterior. A S1 vem primeiro porque é a rede de segurança das outras.
- **Status:** a tarefa está concluída quando todos os critérios de aceite estão marcados e a Definição de pronto é atendida. Ao concluir, marque o nó no grafo (`class S<n> done`). Uma tarefa em andamento leva `class S<n> doing`.
- **Decisões:** cada tarefa cita as decisões que implementa (`Q1`...`Q25`, na tabela abaixo). Uma decisão que precisar mudar durante a implementação é discutida antes, e a tabela é atualizada.
- **Fontes:** para cada ponto, a ordem do `AGENTS.md`: skills oficiais do Nest (`.claude/skills/nestjs*`), depois o Context7, depois a documentação oficial na web (índice em https://docs.nestjs.com/llms.txt).

## Definição de pronto (vale para toda tarefa)

- Os checks da seção Comandos do `AGENTS.md` passam, com o fluxo de entrega rodado: `/simplify`, `/code-review` e `/documentation-writer`.
- **Comentários (Q7):** nos arquivos tocados, um comentário diz só o porquê que o código não mostra, em até duas linhas. O TSDoc fica só em contratos que não são óbvios. A explicação longa vai para a doc de referência do módulo.
- **Casos raros (Q2):** nos arquivos tocados, fica no código só o que as skills chamam de *"mistakes that pass tests"* e *"rules that matter"*. O resto sai do código e, quando valer registrar, vira nota na doc de referência.
- O glossário (`docs/glossario.md`), os ADRs (skill `adr-writer`) e a doc de referência mudam **no mesmo PR** que o código correspondente.
- Uma entrada no `docs/CHANGELOG.md` sob `## Não lançado`.
- O resto de `docs/` não cita este roadmap nem os IDs dele, e não aponta para `docs/product/`.
- Commits em Conventional Commits.

## Grafo

```mermaid
flowchart LR
  classDef done fill:#2e7d32,stroke:#1b5e20,color:#fff
  classDef doing fill:#f9a825,stroke:#f57f17,color:#000

  S1["S1 · Testes em PostgreSQL real"]
  S2["S2 · Feature de referência e users"]
  S3["S3 · Autenticação enxuta"]
  S4["S4 · HTTP, config e comandos"]
  S5["S5 · Testes focados"]
  S6["S6 · Processo e documentação"]

  class S1,S2,S3,S4 done
  class S5 doing

  S1 --> S2 --> S3 --> S4 --> S5 --> S6
```

## Tarefas

| ID | Tarefa | Decisões |
|---|---|---|
| S1 | [Testes em PostgreSQL real](s1-testes-em-postgresql-real/README.md) | Q6, Q19 (infraestrutura), Q24 (comandos) |
| S2 | [Feature de referência e users](s2-feature-de-referencia-e-users/README.md) | Q4, Q5, Q10, Q15, Q16, Q17 |
| S3 | [Autenticação enxuta](s3-autenticacao-enxuta/README.md) | Q2, Q3, Q8 |
| S4 | [HTTP, config e comandos](s4-http-config-e-comandos/README.md) | Q2, Q9, Q11, Q12, Q13, Q14, Q18, Q20 |
| S5 | [Testes focados](s5-testes-focados/README.md) | Q19 |
| S6 | [Processo e documentação](s6-processo-e-documentacao/README.md) | Q21, Q22, Q23, Q24 |

## Decisões

Tomadas numa sessão de perguntas uma a uma, em 2026-12-02.

| # | Decisão |
|---|---|
| Q1 | A revisão começa pelo código e termina no processo (docs, regras, revisão, fluxo). |
| Q2 | Fica no código o que as skills oficiais chamam de *"mistakes that pass tests"* e *"rules that matter"*. A proteção contra casos raros sai do código e, quando valer registrar, vira nota na doc. O teste: quem copia `tasks` precisa entender isso para escrever a feature dele? |
| Q3 | A autenticação mantém as seis funcionalidades: cadastro, login, refresh, logout, verificação de email e redefinição de senha. Só a implementação encolhe. |
| Q4 | O repositório vira uma classe concreta (`TasksRepository`), injetada pela própria classe, sem interface e sem token. |
| Q5 | Os erros de uma feature estendem as exceções do Nest, com `errorCode` (`NotFoundException('…', { errorCode: 'task_not_found' })`). Saem `DomainError` e as quatro categorias. O formato RFC 9457 fica. |
| Q6 | Todo teste com banco usa PostgreSQL real via Testcontainers, com um banco por arquivo clonado de um banco modelo migrado. O PGlite sai, e a suíte `concurrency` entra em `int`. |
| Q7 | Comentário de até duas linhas, só o porquê. A explicação longa vai para a doc de referência do módulo. |
| Q8 | Os tokens expirados são limpos por um job agendado com `@nestjs/schedule`. Os stores ficam só com os métodos do contrato do pacote. |
| Q9 | As variáveis de ambiente passam de 15 para 11: `KEEP_ALIVE_TIMEOUT_MS`, `SHUTDOWN_DELAY_MS`, `ACCESS_TOKEN_TTL` e `REFRESH_TOKEN_TTL` viram constantes. Os namespaces `registerAs` ficam, e o env é lido uma vez só. |
| Q10 | Um `:id` que não é UUID responde 400 `validation_error`, com `@Param('id', { schema: z.uuid() })`. O `IdParamPipe` sai. |
| Q11 | O rate limit segue o padrão do `@nestjs/throttler`: contador por rota e por cliente, tracker por usuário, `@Throttle` direto nas rotas sensíveis. Saem `@RateLimited`, o `generateKey`, o `normalizeIp` e o aviso de `TRUST_PROXY`. |
| Q12 | A linha de log por requisição fica, simplificada: `error` para 5xx, `log` para o resto. Saem `ExpectedUnavailableException` e `markExpectedFailure`. O NestJS Observe fica para uma entrega separada. |
| Q13 | No OpenAPI, sai o `standardSchemaConverter`. Ficam o `operationIdFactory` e o componente `ProblemDetails`. |
| Q14 | O pipe de validação mantém o `exceptionFactory` e o nome do parâmetro no `path`. Sai o limite de 100 issues. |
| Q15 | `tasks` usa `@Can.Anyone()`. A `TasksPolicy` sai, e `UsersPolicy` vira o exemplo de policy. |
| Q16 | O título único por dono fica em `tasks`, como exemplo de unique violation que vira 409. |
| Q17 | Um formato de resposta por recurso: `POST /auth/register` responde `UserResponse`, e o `auth.mapper.ts` sai. |
| Q18 | `db:migrate:release` e `users:promote` ficam como scripts enxutos, sem spec. O advisory lock da migration fica. |
| Q19 | Testes focados: unit para regra de service, policy e função com lógica; int para repositório e store; um e2e por feature mais um `http-pipeline`. `tasks` é o exemplo canônico das três camadas. |
| Q20 | O prefixo passa a ser `setGlobalPrefix('api', { exclude: ['health', 'ready'] })` mais `enableVersioning({ type: URI, defaultVersion: '1' })`. |
| Q21 | As regras do dependency-cruiser passam de 16 para 11. |
| Q22 | `docs/` fica com uma referência por módulo de `src/` mais os assuntos transversais (12 no lugar de 24) e 17 how-tos. |
| Q23 | O `REVIEW.md` fica com umas 40 linhas, só com o que nenhuma ferramenta verifica, cada item apontando para a explicação. |
| Q24 | O fluxo de entrega do `AGENTS.md` mantém as quatro etapas; só a lista de comandos muda. |
| Q25 | Seis PRs, na ordem do grafo. |
