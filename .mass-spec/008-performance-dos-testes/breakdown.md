# Breakdown: performance dos testes

## Grafo

<!-- mass-spec:graph:start -->
| Task | Cenários | Depende de | Onda | Lote | Áreas |
|---|---|---|---|---|---|
| `01-shards` | CA-01, CA-02, CA-03, CA-04, CA-05 | — | 1 | 1 | .github/workflows/ci.yml, apps/web/playwright.config.ts, docs/reference/entrega.md, docs/glossario.md, docs/web/reference/testes.md, docs/CHANGELOG.md |
| `02-login-e-workers` | CA-06, CA-07, CA-08, CA-09, CA-10 | 01-shards (merge) | 2 | 1 | apps/web/playwright.config.ts, apps/web/test/fake-api.ts, apps/web/test/e2e/, apps/web/turbo.json, docs/reference/monorepo.md, docs/web/reference/testes.md, docs/CHANGELOG.md |
| `03-regra-e-varreduras` | CA-11, CA-12, CA-13, CA-14 | 02-login-e-workers (merge) | 3 | 1 | apps/web/test/e2e/support.ts, apps/web/test/e2e/shell-a11y.e2e-spec.ts, apps/web/test/e2e/*-a11y.e2e-spec.ts, apps/web/test/e2e/organization-account-layout.e2e-spec.ts, apps/web/test/e2e/account-photo.e2e-spec.ts, apps/web/test/e2e/account-profile.e2e-spec.ts, docs/web/explanation/, docs/api/explanation/estrategia-de-testes.md, apps/web/AGENTS.md, docs/web/reference/testes.md, docs/CHANGELOG.md |
| `04-limpar-conta` | CA-15 | 03-regra-e-varreduras (merge) | 4 | 1 | apps/web/test/e2e/account-*, apps/web/src/features/account/, docs/web/reference/testes.md, docs/CHANGELOG.md |
| `05-limpar-organizacoes` | CA-16, CA-17 | 03-regra-e-varreduras (merge) | 4 | 1 | apps/web/test/e2e/organization-*, apps/web/test/e2e/organizations-list.e2e-spec.ts, apps/web/test/e2e/active-organization*, apps/web/test/e2e/invitations.e2e-spec.ts, apps/web/src/features/organizations/, apps/web/src/features/invitations/, apps/web/src/features/active-organization/, docs/web/reference/testes.md, docs/CHANGELOG.md |
| `06-limpar-tarefas` | CA-18, CA-19 | 03-regra-e-varreduras (merge) | 4 | 1 | apps/web/test/e2e/task-*, apps/web/test/e2e/tasks-*, apps/web/src/features/tasks/, docs/web/reference/testes.md, docs/CHANGELOG.md |
| `07-limpar-autenticacao` | CA-20, CA-21, CA-22 | 04-limpar-conta (merge), 05-limpar-organizacoes (merge), 06-limpar-tarefas (merge) | 5 | 1 | apps/web/test/e2e/auth*, apps/web/test/e2e/sign-up*, apps/web/test/e2e/password-*, apps/web/test/e2e/session.e2e-spec.ts, apps/web/test/e2e/getting-started*, apps/web/src/features/auth/, apps/web/src/features/onboarding/, docs/web/reference/testes.md, docs/CHANGELOG.md |
| `08-jornadas` | CA-23, CA-24, CA-25, CA-26, CA-27 | 07-limpar-autenticacao (merge) | 6 | 1 | apps/web/test/journey/, apps/web/package.json, package.json, turbo.json, .github/workflows/ci.yml, AGENTS.md, docs/reference/entrega.md, docs/glossario.md, pnpm-lock.yaml, docs/web/reference/testes.md, docs/CHANGELOG.md |

Ordem dos merges: `01-shards` → `02-login-e-workers` → `03-regra-e-varreduras` → `04-limpar-conta` → `05-limpar-organizacoes` → `06-limpar-tarefas` → `07-limpar-autenticacao` → `08-jornadas`
<!-- mass-spec:graph:end -->

## Pontos de conflito

- **`apps/web/playwright.config.ts` e `.github/workflows/ci.yml`**: serializados. A `01-shards` põe a divisão, a `02-login-e-workers` põe os workers e as portas, e a `08-jornadas` acrescenta o job dela, cada uma numa onda.
- **`apps/web/test/e2e/support.ts`**: a `02-login-e-workers` e a `03-regra-e-varreduras` o mudam em ondas diferentes. Na onda 4, cada limpeza só tira uma função que ninguém mais usa. No merge, confira de novo com uma busca: a função que outra área passou a usar fica.
- **`apps/web/test/fake-api.ts`**: na onda 4, uma limpeza que precisar de um controle novo o põe no fim do arquivo. No merge, ficam os dois lados.
- **`docs/web/reference/testes.md`, tabela das Server Actions com teste**: as quatro limpezas acrescentam linhas. No merge, ficam todas.
- **`docs/CHANGELOG.md`**: uma entrada por entrega, a mais nova em cima. No merge, ficam as duas.

## Recursos isolados

- **Portas do e2e do web, por task**: a task `NN` começa em `E2E_WEB_PORT=39N0` e `E2E_FAKE_API_PORT=49N0`, com `N` igual ao número da task: a `04` usa de 3940 e 4940, a `05`, de 3950 e 4950, e a `06`, de 3960 e 4960.
- **Workers na onda 4**: as três limpezas rodam ao mesmo tempo, cada uma com `E2E_WORKERS=1`. Três execuções de 3 workers não cabem na memória da máquina: uma só já deixou cerca de 1,4 GB livres.
- **`.next` e build**: cada worktree tem o seu, com as lições do `.mass-spec/context.md` sobre o cache do Turborepo.
- **Containers das jornadas**: só delas, em portas livres escolhidas na hora, sem usar o Compose de desenvolvimento.

## Decisões transversais

- **O que fica no e2e e o que vai para o Vitest**: contrato da `03-regra-e-varreduras`.
- **Entrar com uma conta num teste**: contrato da `02-login-e-workers`.
- **Nomes dos jobs do CI**: contratos da `01-shards` e da `08-jornadas`.
- **A tabela de cada limpeza** vai no corpo do pull request e no relatório da task, com uma linha por teste retirado:

  | Teste retirado | Regra | Prova que fica | Quebra que a fez falhar |
  |---|---|---|---|
  | `account-security`: "a different confirmation does not call the API" | A confirmação diferente não chama a API | `account/password/actions.spec.ts`: "refuses a different confirmation without calling the API" | Tirar a comparação das duas senhas do formulário |

- **A quebra é temporária**: serve para mostrar que a prova falha, e o código volta ao que era antes do commit.
- **Um teste com o ID de um cenário de spec antiga** (`CA-xx`) segue a mesma regra dos outros. O ID continua no nome do teste que fica, quando ele prova aquele cenário.
- **Medir o CI**: a duração vem de `gh run view`, em 3 execuções do mesmo commit, com o tempo de cada job. O relatório da task traz a mediana, as três medidas e a comparação com a estimativa do `spec.md`.

## Plano de integração

- **Destino dos merges:** perguntado ao iniciar a implementação. O sugerido é A, a branch `spec/008-performance-dos-testes`, com um pull request por entrega (Q-013).
- **Entregas e pull requests**, nesta ordem: `01-shards`; `02-login-e-workers`; `03-regra-e-varreduras`; `04-limpar-conta`; `05-limpar-organizacoes`; `06-limpar-tarefas`; `07-limpar-autenticacao`; `08-jornadas`.
- **A cada entrega:**
  1. Atualizar a branch da task com a integração, resolver os pontos de conflito e rodar os cenários dela, os das já integradas e os checks.
  2. Fazer o merge na branch da spec e abrir o pull request dela para a `main`.
  3. Você aprova e faz o merge, com squash.
  4. Trazer a `main` de volta para a branch da spec, com um merge, e conferir que a diferença entre as duas é só a pasta `.mass-spec/`, se houver.
- **Onda 4**: as três limpezas são feitas em paralelo, mas integradas uma por vez. A seguinte só entra na branch da spec depois do merge do pull request da anterior, para cada área ter o seu.
- **Cenários que só o CI prova** (CA-01 a CA-05, CA-22 e CA-27): o pull request da entrega abre como rascunho antes da verificação, porque o verificador lê as execuções dele.
- **Fluxo de entrega**: passos de qualidade, documentação e changelog caem em cada task, e não uma vez no fim, porque cada pull request é uma entrega completa (`AGENTS.md`, Fluxo de entrega). A fase `integrate` confere o conjunto e escreve só o que faltar.
- **Stubs:** nenhum; todas as dependências são por `merge`.

## Evidências previstas

Todos os outros cenários: teste automatizado, descrito no Passo do plano de cada task.

| Cenário | Evidência |
|---|---|
| CA-01, CA-02 | Os jobs e os logs do pull request da `01-shards` (`gh run view --log`), com a soma dos testes comparada a `playwright test --list` |
| CA-03 | Um pull request temporário para a branch da task, com um teste que falha de propósito; fechado e com a branch apagada depois da leitura |
| CA-04 | Um pull request temporário para a branch da task, que só muda `apps/api/`; fechado e com a branch apagada depois da leitura |
| CA-05, CA-22, CA-27 | `gh run view` de 3 execuções do mesmo commit, com a mediana |
| CA-08 | A suíte e2e com o login do web quebrado de propósito: a lista dos testes que falham |
| CA-09, CA-10 | A saída do Playwright, com o número de workers, e as portas em uso durante e depois (`ss -ltn`) |
| CA-11 | Leitura de `docs/web/reference/testes.md` |
| CA-12 | O inventário das combinações antes e depois, gerado das chamadas do axe na suíte |
| CA-13 | O teste com `--repeat-each=30 --retries=0` |
| CA-14 | O mesmo teste com a cor do avatar trocada de propósito: a falha com `color-contrast` |
| CA-15, CA-16, CA-18, CA-20 | A tabela da limpeza, com a saída da prova que falha em cada quebra |
| CA-26 | A contagem de linhas do banco e de emails de desenvolvimento antes e depois, e `docker ps` no fim |
