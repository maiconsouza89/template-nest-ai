# Erros

Referência do formato das respostas de erro e do catálogo de problemas. A API segue a [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) (Problem Details for HTTP APIs).

## Formato

As respostas de erro têm `Content-Type: application/problem+json` e este corpo. A exceção é o 404 de uma URL fora de `/api`, que sai do adaptador em `text/plain`; veja [Pipeline HTTP](pipeline-http.md#prefixo-e-versão).

| Campo | Tipo | Conteúdo |
|---|---|---|
| `type` | string | Identificador estável do problema: `/problems/<código>`. É o campo que o cliente deve usar para distinguir erros. |
| `title` | string | Nome do status HTTP (`Not Found`, `Conflict`). |
| `status` | number | Status HTTP da resposta. |
| `detail` | string | Explicação desta ocorrência, em inglês. Pode mudar; não serve para lógica do cliente. |
| `instance` | string | Caminho da requisição, sem a query string. |
| `requestId` | string | O mesmo valor do header `X-Request-Id`. |
| `errors` | array | Só em `validation_error`: itens `{ path, message }`, um por campo inválido. |

Exemplo de erro de validação:

```http
HTTP/1.1 400 Bad Request
Content-Type: application/problem+json
X-Request-Id: 0b0f6f0e-6a55-4a3b-9d4c-3a1f0e6f9c11

{
  "type": "/problems/validation_error",
  "title": "Bad Request",
  "status": 400,
  "detail": "The request is invalid.",
  "instance": "/api/v1/tasks",
  "requestId": "0b0f6f0e-6a55-4a3b-9d4c-3a1f0e6f9c11",
  "errors": [
    { "path": "title", "message": "Too small: expected string to have >=1 characters" }
  ]
}
```

## De onde vem cada resposta

| Exceção lançada | Status | Código do `type` |
|---|---|---|
| `ValidationException` (do `ValidationPipe`) | 400 | `validation_error` |
| Outra `HttpException` do Nest, inclusive um [erro de domínio](#erros-de-domínio) | o da exceção | o `errorCode` da exceção, quando ela tem um (`task_not_found`, `missing_credentials`); senão, o nome do status em minúsculas (`not_found`, `too_many_requests`) |
| Qualquer outra coisa | 500 | `internal_server_error` |

- Headers que quem lançou a exceção já pôs na resposta, como `WWW-Authenticate` e `Retry-After`, são mantidos.
- Num erro inesperado, o `detail` é sempre `An unexpected error occurred.`. A mensagem e a pilha originais vão só para o log.
- Toda resposta 5xx é registrada no log com o `requestId` e a exceção completa, incluindo a cadeia de `cause`, inclusive o 503 das verificações de saúde; veja [Logs](logs.md#erros-5xx).
- Se o erro acontece depois de a resposta já ter começado a ser enviada, a conexão é encerrada, porque o status e os headers não podem mais mudar.

## Erros de domínio

Um erro de domínio é uma exceção HTTP do Nest que a feature declara em `src/<feature>/<feature>.errors.ts`, com um `errorCode` estável:

```ts
export class TaskNotFoundError extends NotFoundException {
  constructor() {
    super('Task not found.', { errorCode: 'task_not_found' });
  }
}
```

| Exceção do Nest | Status | Quando usar |
|---|---|---|
| `NotFoundException` | 404 | O recurso não existe, ou quem chama não pode saber que existe. |
| `ConflictException` | 409 | A operação colide com o estado atual (um valor único já em uso). |
| `ForbiddenException` | 403 | Quem chama está identificado, mas não pode fazer a operação. |
| `UnprocessableEntityException` | 422 | A requisição é bem formada, mas quebra uma regra de negócio. |

- O `errorCode` é em snake_case e único na aplicação. Vira o `type` da resposta (`/problems/<errorCode>`) e é contrato com o cliente: não muda depois de publicado.
- A mensagem, em inglês, vira o `detail`.
- Uma exceção do Nest lançada sem `errorCode` responde com o código genérico do status (`not_found`), que não diz qual recurso faltou.

Para criar um, veja [Criar um erro de domínio](../how-to/criar-erro-de-dominio.md).

## Catálogo

Os problemas que a API pode responder hoje. Cada `errorCode` de erro de domínio novo entra nesta tabela.

| `type` | Status | Quando acontece |
|---|---|---|
| `/problems/validation_error` | 400 | Body, query ou parâmetro de rota não passa no schema, inclusive um `:id` que não é um UUID. Traz `errors`. |
| `/problems/bad_request` | 400 | Requisição mal formada, como um JSON que não fecha. |
| `/problems/missing_credentials` | 401 | A rota exige autenticação e a requisição veio sem token. Veja [Autenticação](autenticacao.md#respostas-401). |
| `/problems/unauthorized` | 401 | O token é inválido, venceu ou é de uma conta que não existe mais. |
| `/problems/invalid_credentials` | 401 | Login com email ou senha errados. |
| `/problems/invalid_refresh_token` | 401 | Refresh com token desconhecido, vencido, revogado ou já gasto. O cliente faz login de novo. |
| `/problems/forbidden` | 403 | O usuário autenticado não pode chamar a rota. Veja [Autorização](autorizacao.md#respostas). |
| `/problems/email_unverified` | 403 | A rota exige email verificado e a conta ainda não confirmou o dela. Veja [Tarefas](tarefas.md#quem-pode-chamar). |
| `/problems/not_found` | 404 | A URL fica sob `/api` e não é de nenhuma rota. |
| `/problems/task_not_found` | 404 | A conta não tem tarefa com o ID. Veja [Tarefas](tarefas.md#tarefa-de-outra-conta). |
| `/problems/user_not_found` | 404 | Nenhuma conta tem o email informado. Hoje só o comando `users:promote` lança o erro; nenhuma rota o responde. Veja [Usuários](usuarios.md#erros). |
| `/problems/email_already_registered` | 409 | O email já tem conta. |
| `/problems/task_title_taken` | 409 | A conta já tem uma tarefa com o título. |
| `/problems/payload_too_large` | 413 | O corpo da requisição passa do limite do servidor. |
| `/problems/invalid_email_verification_token` | 422 | O token de verificação de email é desconhecido, já foi usado, venceu ou é de um endereço que a conta não tem mais. Veja [Verificação de email](verificacao-de-email.md#confirmar). |
| `/problems/invalid_password_reset_token` | 422 | O token de redefinição de senha é desconhecido, já foi usado, venceu ou é de uma conta que trocou de email ou de senha. Veja [Redefinição de senha](redefinicao-de-senha.md#trocar-a-senha). |
| `/problems/too_many_requests` | 429 | O cliente passou do limite de requisições. Traz o header `Retry-After`. Veja [Limite de requisições](limite-de-requisicoes.md#resposta). |
| `/problems/internal_server_error` | 500 | Erro inesperado. |
| `/problems/service_unavailable` | 503 | `/health` ou `/ready` durante o encerramento, ou `/ready` com o banco fora do ar. Veja [Saúde e encerramento](saude.md). |

Outras exceções HTTP do Nest respondem com o código derivado do nome do status, conforme a tabela de mapeamento acima.

O formato é publicado no documento [OpenAPI](openapi.md) como o schema `ProblemDetails`, resposta `default` de toda operação.

O motivo do formato e das exceções com `errorCode` está no [ADR 0011](../adr/0011-responder-erros-em-rfc-9457-com-excecoes-do-nest-e-errorcode.md).
