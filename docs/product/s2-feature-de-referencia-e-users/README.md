# S2 · Feature de referência e users

- **Depende de:** S1
- **Decisões:** Q4, Q5, Q10, Q15, Q16, Q17, e Q2 e Q7 nos arquivos tocados
- **Escopo do commit:** `tasks`, `users` e `http` (um commit por assunto, se ajudar a revisão)

## Objetivo

Deixar `tasks`, a feature que todo projeto copia, com a forma exata das docs oficiais: controller, service, uma classe de repositório, schemas, mapper e os três testes. Junto, `users` segue o mesmo padrão. Quem copia `tasks` não deve encontrar nenhum conceito próprio do template que as docs do Nest não expliquem.

## Escopo

**Repositório como classe concreta (Q4)**
- `TasksRepository` e `UsersRepository` viram uma classe `@Injectable()` cada, sem interface, sem `Symbol` e sem o prefixo `Drizzle`.
- Os services injetam pela classe: `constructor(private readonly tasks: TasksRepository)`.
- Os módulos registram a classe direto em `providers`.
- Os specs dos services mockam com `{ provide: TasksRepository, useValue: { … } }`.

**Erros como exceções do Nest (Q5)**
- `tasks.errors.ts`, `users.errors.ts` e `auth.errors.ts` estendem `NotFoundException`, `ConflictException` e `UnprocessableEntityException`, com `errorCode`:
  ```ts
  export class TaskNotFoundError extends NotFoundException {
    constructor() {
      super('Task not found.', { errorCode: 'task_not_found' });
    }
  }
  ```
- Saem `src/http/domain-error.ts` e a tabela `DOMAIN_ERROR_STATUS` de `problem-details.filter.ts`. O filtro já trata `HttpException` lendo `errorCode`.
- Sai a regra `errors-not-to-nest` de `.dependency-cruiser.cjs`, porque ela passa a contrariar o padrão. O comentário da regra `service-not-to-http-or-driver` perde a menção a *"interface and token"*. O resto das regras é a S6.

**`:id` inválido responde 400 (Q10)**
- `@Param('id', { schema: z.uuid() })` no lugar do `IdParamPipe`. Sai `src/http/id-param.pipe.ts` com o spec.

**Policy só onde há regra (Q15)**
- `TasksController` usa `@Can.Anyone()`. O `@Authenticate({ verifiedEmail: true })` fica.
- Saem `tasks.policy.ts` e o spec dele.

**Título único fica (Q16)**
- A regra fica, com um comentário de uma linha no `tasks.table.ts` dizendo que é um exemplo de unique violation que vira 409 e que pode ser removida no projeto novo.

**Um formato de resposta por recurso (Q17)**
- `POST /auth/register` responde `toUserResponse(user)`.
- Sai `src/auth/auth.mapper.ts`. As respostas `{ emailVerified: true }` e `{ passwordReset: true }` viram retorno inline no controller.

**Casos raros que saem (Q2)**
- `src/http/text.ts` e o spec dele saem, junto com o uso nos schemas de `tasks`.

**Fora do escopo**
- Os stores de autenticação e o rehash (S3), e o rate limit das rotas de autenticação (S4).

## Orientações

- **Forma de referência:** a skill `nestjs-feature` (seção *"The shape of a feature"*) e `references/structure.md`. Nesta, os itens 1-3 (camadas), 6 (mapper), 8 (exceções) e 23 (abstração só com segunda implementação). Para o repositório e o 409, `nestjs-data` → `references/data.md` (*"a repository with owner-scoped queries, cursor paging and unique violations mapped to 409"*).
- **`errorCode` é API pública:** `HttpExceptionOptions.errorCode` em `@nestjs/common/exceptions/http.exception.d.ts`. O `type` do problema continua `/problems/<errorCode>`. Confira que os códigos atuais (`task_not_found`, `task_title_taken`, `email_already_registered`, `user_not_found`, `invalid_email_verification_token`, `invalid_password_reset_token`) **não mudam**: são contrato com o cliente.
- **A mensagem do 400 do `:id`:** o pipe de validação já coloca o nome do parâmetro no `path` (Q14), então a resposta sai `errors: [{ path: 'id', … }]`. O e2e deve conferir isso.
- **Policy:** a skill `nestjs-auth` indica `@Can.Anyone()` para *"routes any signed-in user may call (e.g. … the user's own resources)"*. O isolamento por dono continua nas queries.
- **Mudanças de contrato** para a descrição do PR e o `CHANGELOG`:
  - um `:id` inválido passa de 404 para 400;
  - o cadastro passa a devolver também `role` e `updatedAt`.

  Nenhuma das duas remove campo nem muda código de erro existente, então o commit não leva `!`. Confira com o `CONTRIBUTING.md`.

## Critérios de aceite

- [ ] `grep -rn "Symbol(" src` não encontra token de repositório, e nenhum service usa `@Inject(` para chegar a um repositório.
- [ ] `src/http/domain-error.ts`, `src/http/id-param.pipe.ts`, `src/http/text.ts`, `src/tasks/tasks.policy.ts` e `src/auth/auth.mapper.ts` não existem.
- [ ] Todo `*.errors.ts` estende uma exceção do Nest e passa um `errorCode`. Os códigos de erro das respostas são os mesmos de antes, e o e2e confere cada um.
- [ ] `GET /api/v1/tasks/abc` responde 400 `application/problem+json`, com `type: /problems/validation_error` e `errors[0].path === 'id'`.
- [ ] A tarefa de outra conta continua respondendo 404 `task_not_found`.
- [ ] `POST /api/v1/auth/register` responde o mesmo formato de `GET /api/v1/users/me`.
- [ ] Dois `POST /tasks` simultâneos com o mesmo título resultam em um 201 e um 409 `task_title_taken`, no int do repositório.
- [ ] `src/tasks/` tem só: `tasks.module.ts`, `tasks.controller.ts`, `tasks.service.ts`, `tasks.repository.ts`, `tasks.table.ts`, `tasks.schemas.ts`, `tasks.mapper.ts`, `tasks.errors.ts` e os testes.
- [ ] `npm run lint` passa sem a regra `errors-not-to-nest`.

## Documentação

- **ADRs** (skill `adr-writer`):
  - Um registro novo substitui o 0004: mantém o RFC 9457 e troca as categorias de domínio por exceções do Nest com `errorCode`.
  - Um registro novo substitui o 0006: Drizzle com o repositório como classe concreta, isolado pela regra de arquitetura e não por interface.
- **Glossário:**
  - "Categoria de erro" sai.
  - "Erro de domínio" é reescrito: exceção do Nest que a feature define, com um `errorCode` estável.
  - "Repositório" perde *"atrás de uma interface que o service injeta por token"*.
- **Referência:** `erros.md`, `tarefas.md`, `usuarios.md`, `autorizacao.md` e `pipeline-http.md` (a parte de validação do `:id`).
- **How-to:**
  - reescrever `criar-erro-de-dominio.md`, `criar-uma-feature.md` e `restringir-rota-com-policy.md` (com `UsersPolicy` como exemplo);
  - revisar `abrir-rota-e-ler-o-usuario-autenticado.md`.
- **`REVIEW.md`:** corrigir só os itens que ficaram falsos (`IdParamPipe`, `text()`, interface e token). A reescrita é a S6.
