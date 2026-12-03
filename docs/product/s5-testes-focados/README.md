# S5 · Testes focados

- **Depende de:** S4
- **Decisões:** Q19
- **Escopo do commit:** `test`, ou o escopo da feature quando o commit tocar só uma

## Objetivo

Testar as regras que importam, cada uma na camada mais barata que a prova, e fazer de `tasks` o exemplo canônico das três camadas. As tarefas S2 a S4 já apagaram os specs do código que saiu. Esta tarefa consolida o que sobrou.

## Escopo

**Unit (`src/**/*.spec.ts`)**
- **Fica:**
  - as regras de service (`tasks`, `users` e `auth`);
  - a policy com regra (`UsersPolicy`);
  - as funções com lógica (`toPage`, `isUniqueViolation`) e o `envSchema` reduzido.
- **Sai**, se ainda existir:
  - `app-logger.spec.ts`, `config.module.spec.ts`, `database.module.spec.ts`, `rate-limit.module.spec.ts`, `rate-limit.spec.ts`, `http.config.spec.ts`, `app.config.spec.ts` e `mail.module.spec.ts`;
  - `tasks.mapper.spec.ts`, `users.mapper.spec.ts` e `tasks.schemas.spec.ts`, se só repetirem o schema;
  - `request-id.middleware.spec.ts`, se o e2e já cobrir.

**Int (`*.int-spec.ts`)**
- **Fica:**
  - os repositórios e os stores contra o banco;
  - a suíte de contrato do `@nestjs/authentication` nos stores;
  - os casos de corrida que provam uma regra: título duplicado, refresh token gasto duas vezes, token de email consumido duas vezes e email duplicado no cadastro;
  - o job de limpeza.
- **Encolhe:**
  - `tasks.repository.int-spec.ts` (283 linhas) e `users.repository.int-spec.ts` (304 linhas). Fica um caso por comportamento do contrato do método: escopo por dono, paginação, 409 e update de linha inexistente.

**E2e (`test/*.e2e-spec.ts`)**
- **Um arquivo por feature:** `auth`, `users` e `tasks`, mais `health`. Cada rota tem o caminho feliz e o erro principal, mais o que só aparece por HTTP: 401, 403, status code e headers.
- **Um `http-pipeline.e2e-spec.ts`** com o que é transversal:
  - o formato do problema;
  - o request ID;
  - a validação de body, query e `:id`;
  - a rota inexistente dentro de `/api`;
  - os headers do helmet;
  - o CORS ligado e desligado;
  - o 429 com `Retry-After`;
  - o documento OpenAPI servido;
  - uma linha de log por requisição.
- **Juntar em outros arquivos:**
  - `email-verification` e `password-reset` dentro de `auth`;
  - `http-security`, `rate-limit`, `openapi` e `request-log` dentro de `http-pipeline`;
  - `auth-storage` e `mail` onde fizerem sentido, ou sair.

**Fora do escopo**
- Mudar comportamento da aplicação. Se um teste que sai era o único a provar uma regra que fica, a regra ganha um teste na camada certa.

## Orientações

- **Critério:** skill `nestjs-testing`. *"Cover the behaviour you changed with focused tests (a unit test for a policy or a service rule, one e2e test per new route and its main error) rather than broad e2e suites"*. A tabela *"Pick the level"* diz a camada de cada coisa.
- **Antes de apagar um teste, faça uma pergunta:** que regra ele prova, e ela está nas *"rules that matter"* das skills ou num critério de aceite de S1 a S4? Se estiver, o teste fica, ou é movido para a camada mais barata que a prova.
- **O e2e testa o que o cliente vê:** status, corpo e headers (skill `nestjs-testing`). Detalhe interno, como qual método do repositório foi chamado, é unit.
- **Login real uma vez só:** o resto dos e2e usa o token emitido direto por `TokenService.issue`, como a skill recomenda. Isso simplifica os `beforeAll`.
- **`tasks` como modelo:** `tasks.service.spec.ts`, `tasks.repository.int-spec.ts` e `test/tasks.e2e-spec.ts` ficam curtos e com a mesma organização, porque é isso que um dev copia. Os testes de `users` e `auth` seguem a mesma organização.
- **Cobertura:** rode `npm run test:cov` antes e depois. Uma queda em arquivo de regra (service, policy, repositório, store) precisa de explicação na descrição do PR. Uma queda em código de ligação do framework é esperada.

## Critérios de aceite

- [x] `test/` tem só `auth`, `users`, `tasks`, `health` e `http-pipeline` como e2e, mais os helpers (`create-test-app.ts` e `database/`).
- [x] Nenhum spec unit testa só a ligação de um módulo do Nest (que um provider existe, que um `forRoot` recebeu as opções).
- [x] `tasks` tem exatamente três arquivos de teste: o spec do service, o int do repositório e o e2e.
- [x] Toda regra listada nos critérios de aceite de S1 a S4 continua coberta por pelo menos um teste.
- [x] As linhas de teste e a cobertura de antes e depois estão na descrição do PR.
- [x] Os três projetos passam localmente e no CI.

## Documentação

- **Referência:** `docs/reference/testes.md`, com o que se testa em cada camada e `tasks` como exemplo.
- **How-to:** `docs/how-to/testar-codigo-que-usa-o-banco.md` e a seção de testes de `docs/how-to/criar-uma-feature.md`.
- **Glossário:** "Teste e2e", "Teste de integração" e "Teste unitário" são revisados, se a definição mudar.
