# Criar um erro de domínio

Como fazer um service sinalizar uma falha de negócio que a API responde com o status certo e um `type` próprio. O exemplo é uma tarefa que não existe.

1. Escolha a exceção do Nest pela situação:

   | Situação | Exceção | Status |
   |---|---|---|
   | O recurso não existe, ou quem chama não pode saber que existe | `NotFoundException` | 404 |
   | A operação colide com o estado atual | `ConflictException` | 409 |
   | Quem chama não pode fazer a operação | `ForbiddenException` | 403 |
   | A requisição quebra uma regra de negócio | `UnprocessableEntityException` | 422 |

2. Declare o erro em `apps/api/src/<feature>/<feature>.errors.ts`, estendendo a exceção. O `errorCode` é em snake_case e único na aplicação; a mensagem é em inglês e vira o `detail` da resposta.

   ```ts
   // apps/api/src/tasks/tasks.errors.ts
   import { NotFoundException } from '@nestjs/common';

   export class TaskNotFoundError extends NotFoundException {
     constructor() {
       super('Task not found.', { errorCode: 'task_not_found' });
     }
   }
   ```

3. Lance o erro no service:

   ```ts
   const task = await this.tasks.findById(organizationId, id);
   if (!task) throw new TaskNotFoundError();
   ```

   O controller não captura nem converte nada. A resposta é:

   ```json
   {
     "type": "/problems/task_not_found",
     "title": "Not Found",
     "status": 404,
     "detail": "Task not found.",
     "instance": "/api/v1/organizations/0198c0de-0000-7000-8000-000000000001/tasks/0198c0de-0000-7000-8000-000000000000",
     "requestId": "..."
   }
   ```

4. Acrescente o `type` ao [catálogo de problemas](../reference/pipeline-http.md#catálogo).

5. Teste a regra no teste unitário do service (`rejects.toThrow(TaskNotFoundError)`) e o status e o `type` no teste e2e da rota.

Não ponha dados sensíveis na mensagem: ela vai para o cliente. Não lance `NotFoundException` e afins sem `errorCode` num service: a resposta sairia com o `type` genérico do status. Depois de publicado, o `errorCode` não muda: o cliente depende dele.
