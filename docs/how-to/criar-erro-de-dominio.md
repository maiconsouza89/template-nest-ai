# Criar um erro de domínio

Como fazer um service sinalizar uma falha de negócio que a API responde com o status certo, sem o service conhecer HTTP. O exemplo é uma task que não existe.

1. Escolha a categoria pela situação:

   | Situação | Categoria | Status |
   |---|---|---|
   | O recurso não existe, ou quem chama não pode saber que existe | `NotFoundError` | 404 |
   | A operação colide com o estado atual | `ConflictError` | 409 |
   | Quem chama não pode fazer a operação | `ForbiddenError` | 403 |
   | A requisição quebra uma regra de negócio | `BusinessRuleError` | 422 |

2. Declare o erro em `src/<feature>/<feature>.errors.ts`, estendendo a categoria. O `code` é em snake_case e único na aplicação; a mensagem é em inglês e vira o `detail` da resposta.

   ```ts
   // src/tasks/tasks.errors.ts
   import { NotFoundError } from '../http/domain-error.js';

   export class TaskNotFoundError extends NotFoundError {
     constructor() {
       super('task_not_found', 'Task not found.');
     }
   }
   ```

   Esse arquivo não importa nada de `@nestjs/*`.

3. Lance o erro no service:

   ```ts
   const task = await this.tasks.findById(ownerId, id);
   if (!task) throw new TaskNotFoundError();
   ```

   O controller não captura nem converte nada. A resposta é:

   ```json
   {
     "type": "/problems/task_not_found",
     "title": "Not Found",
     "status": 404,
     "detail": "Task not found.",
     "instance": "/api/v1/tasks/0198c0de-0000-7000-8000-000000000000",
     "requestId": "..."
   }
   ```

4. Acrescente o `type` ao [catálogo de problemas](../reference/erros.md#catálogo).

5. Teste a regra no teste unitário do service (`rejects.toThrow(TaskNotFoundError)`) e o status e o `type` no teste e2e da rota.

Não ponha dados sensíveis na mensagem: ela vai para o cliente. Não lance `NotFoundException` e afins do Nest num service: a resposta sairia com o `type` genérico do status.
