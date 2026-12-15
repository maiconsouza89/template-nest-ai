# Breakdown: 003-tarefas-redesign

## Grafo

<!-- mass-spec:graph:start -->
| Task | Cenários | Depende de | Onda | Lote | Áreas |
|---|---|---|---|---|---|
| `01-design` | CA-27 | — | 1 | 1 | — |
| `02-api` | CA-01, CA-02, CA-03, CA-04, CA-05, CA-06, CA-07 | — | 1 | 1 | apps/api/src/tasks/, apps/api/src/organizations/, apps/api/src/database/, apps/api/drizzle/, apps/api/test/, apps/api/openapi.json, apps/web/src/lib/api/schema.d.ts, apps/web/src/features/tasks/, apps/web/test/fake-api.ts, apps/web/test/e2e/, apps/api/src/http/ |
| `03-web-lista` | CA-08, CA-09, CA-10, CA-11, CA-12 | 01-design (merge), 02-api (merge) | 2 | 1 | apps/web/src/app/(app)/tasks/page.tsx, apps/web/src/features/tasks/list/, apps/web/src/features/tasks/task.ts, apps/web/src/features/tasks/task-person.tsx, apps/web/src/components/ui/, apps/web/src/lib/navigation.ts, apps/web/test/fake-api.ts, apps/web/test/e2e/ |
| `04-web-criar` | CA-17, CA-18, CA-19, CA-20 | 01-design (merge), 02-api (merge) | 2 | 1 | apps/web/src/app/(app)/tasks/new/, apps/web/src/features/tasks/create/, apps/web/src/features/tasks/task-fields.ts, apps/web/src/features/tasks/task-problems.ts, apps/web/src/features/tasks/form/, apps/web/src/components/ui/, apps/web/package.json, pnpm-lock.yaml, apps/web/test/fake-api.ts, apps/web/test/e2e/ |
| `05-web-lista-ordem` | CA-13, CA-14, CA-15, CA-16 | 03-web-lista (merge) | 3 | 1 | apps/web/src/features/tasks/list/, apps/web/src/components/ui/, apps/web/test/e2e/ |
| `06-web-tarefa` | CA-21, CA-22, CA-23, CA-24, CA-25, CA-26 | 03-web-lista (merge), 04-web-criar (merge) | 3 | 1 | apps/web/src/app/(app)/tasks/[taskId]/, apps/web/src/features/tasks/detail/, apps/web/src/features/tasks/edit/, apps/web/src/features/tasks/delete/, apps/web/src/components/ui/, apps/web/src/lib/navigation.ts, apps/web/test/fake-api.ts, apps/web/test/e2e/ |

Ordem dos merges: `01-design` → `02-api` → `03-web-lista` → `04-web-criar` → `05-web-lista-ordem` → `06-web-tarefa`
<!-- mass-spec:graph:end -->

## Pontos de conflito

- `apps/web/src/lib/api/schema.d.ts` e `apps/api/openapi.json`: só a `02-api` muda, por `pnpm generate`. Uma task do web que precisar de outro formato de rota volta ao orquestrador (`spec.md`, Limites).
- `apps/web/test/fake-api.ts`: a `02-api` o põe no contrato novo inteiro (formato da tarefa, `assigneeId`, `q`, `sort`, contagem), para o web compilar e as tasks seguintes não mexerem nas rotas de tarefas dele. Na onda 2, a `03` e a `04` só acrescentam controles de teste (`/__…`) no fim do arquivo e uma linha cada no comentário do topo; no merge, as duas entram, na ordem dos merges.
- `apps/web/test/e2e/support.ts`: helpers novos só no fim do arquivo, como na spec `002-redesign-saas`. Cada task muda só os e2e das páginas dela: `03` e `05`, os da lista (`tasks-list`, `tasks-filter`); `04`, o `task-create`; `06`, o `task-edit` e o `task-delete`.
- `apps/web/src/components/ui/`: cada componente shadcn tem uma task dona, a primeira que o usa: `03`, `table`, `tabs`, `input-group` e `empty`; `04`, `select`, `popover` e `calendar`; `05`, o que o menu de ordenação pedir além do `dropdown-menu`, que já existe; `06`, `alert-dialog`. Um componente que duas tasks da mesma onda pedirem fica com a primeira na ordem dos merges, e a outra o recebe no merge.
- `apps/web/package.json` e `pnpm-lock.yaml`: só a `04` (a dependência do Calendar). No merge, `pnpm install` na integração.
- `apps/web/src/lib/navigation.ts`: a `03` mexe no grupo `/tasks` só se a lista ganhar caminho novo; a `06` acrescenta o aviso "Tarefa salva". Mudanças em linhas diferentes do grupo.
- `apps/web/src/features/tasks/task.ts` e `task-person.tsx`: donos da `03`; a `05` e a `06` só importam.
- `apps/web/src/features/tasks/task-fields.ts` e `form/`: donos da `04`; a `06` só importa.
- `apps/web/src/features/tasks/list/`: a `03` e depois a `05`, em ondas diferentes.
- **Peças da raiz da onda 3** (`apps/web/src/features/tasks/task-status-badge.tsx` e `task-due.tsx`): a lista (`05`) e a página da tarefa (`06`) mostram o status e o prazo do mesmo jeito, e rodam em paralelo. As duas tasks criam os dois arquivos com o conteúdo abaixo, igual, sem mudar nada nele; o que uma tela precisar a mais (espaço, alinhamento) fica em quem usa a peça. Os testes dos dois arquivos (`task-status-badge.spec.tsx` e `task-due.spec.tsx`) são só da `05`. No merge da `06`, os arquivos têm de chegar iguais aos da integração; se diferirem, vale o da integração, e o que a `06` precisar mudar por causa disso é de um implementador de correção.

  `task-status-badge.tsx`:

  ```tsx
  import { Badge } from '@/components/ui/badge';
  import { statusLabel, type TaskStatus } from './task';

  const VARIANTS = {
    todo: 'outline',
    doing: 'secondary',
    done: 'default',
  } as const satisfies Record<TaskStatus, string>;

  /** The status of a task, as a badge: the same in the list and in its page. */
  export function TaskStatusBadge({ status }: { status: TaskStatus }) {
    return <Badge variant={VARIANTS[status]}>{statusLabel(status)}</Badge>;
  }
  ```

  `task-due.tsx`:

  ```tsx
  import { formatDue, isOverdue, type Task } from './task';

  /**
   * The due date of a task, as the pages show it: in red and with "Vencido"
   * next to it when it passed at `now` and the task is not done; a dash
   * with no due date.
   */
  export function TaskDue({
    task,
    now,
  }: {
    task: Pick<Task, 'dueAt' | 'status'>;
    now: Date;
  }) {
    const { dueAt } = task;
    if (!dueAt) return <span className="text-muted-foreground">—</span>;
    if (!isOverdue(task, now)) {
      return <time dateTime={dueAt}>{formatDue(dueAt)}</time>;
    }
    return (
      <span className="text-destructive">
        <time dateTime={dueAt}>{formatDue(dueAt)}</time>{' '}
        <span className="font-medium">Vencido</span>
      </span>
    );
  }
  ```

## Recursos isolados

- Portas dos e2e do web, como na spec `002-redesign-saas`: a task `NN` roda com `E2E_WEB_PORT=39(10+NN)` e `E2E_FAKE_API_PORT=49(10+NN)` (`03` → 3913 e 4913, `04` → 3914 e 4914, `05` → 3915 e 4915, `06` → 3916 e 4916). A integração usa as padrão, 3901 e 4901. Antes de rodar, confira as portas livres (`ss -ltnp | grep -E ':(39NN|49NN) '`).
- A `02-api` usa o PostgreSQL em container dos testes de integração e e2e da API, um por execução; nenhuma outra task desta spec usa banco nem Docker além dos checks.
- A `01-design` não usa worktree de código: trabalha no Figma, e o que escreve no repositório é só da pasta da spec, pelo CLI.

## Decisões transversais

- Formas de rota, payload e erro: contrato da `02-api`.
- Os frames que o web segue: contrato da `01-design`, com os node ids no `report.md` dela. As tasks do web leem os frames pelo MCP do Figma antes de escrever a tela, e um desvio do frame volta ao orquestrador (`spec.md`, Limites).
- Exibição do prazo, vencido e pessoa (avatar e email): contrato da `03-web-lista`. Nenhuma outra task formata prazo nem pessoa por conta própria.
- Campos do formulário e conversão do prazo: contrato da `04-web-criar`.
- Os nomes dos parâmetros são os mesmos na URL do web e na API: `status`, `q`, `sort` (`newest`, `oldest`, `due`). A URL do web nunca leva o `cursor` depois da `05`.
- Textos: os da Q-007 e os de [Tarefas no web](../../docs/web/reference/tarefas.md) que o `spec.md` não muda; nenhuma task inventa outro texto para o mesmo estado.

## Plano de integração

- Destino dos merges: a definir ao iniciar a implementação.
- Antes da primeira task da onda 2: a `01-design` verificada e o gate da onda 2 aprovado por você no arquivo Figma (convenção "design no Figma", `.mass-spec/context.md`).
- A cada merge: atualizar a branch da task com a integração; se a task mudou rota, `pnpm generate` de novo na integração e conferir que o `schema.d.ts` não mudou além do contrato; `pnpm install` se o lockfile mudou; rodar os cenários da task e os das já integradas; rodar os checks do `.mass-spec/context.md`, seção Checks, com as lições sobre o `.next` e as portas.
- Gerados: `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts`, só pela `02-api`.
- Migração: uma, da `02-api` (a coluna do responsável); nenhuma outra task cria migração.
- Passos de qualidade: por task de código, os do `.mass-spec/context.md`, seção Passos de qualidade. A `01-design` não tem código: os passos dela são as conferências do verificador da convenção "design no Figma".
- Documentação (`/documentation-writer`, `docs/api/reference/tarefas.md`, `docs/web/reference/tarefas.md`, `arquitetura.md`, `componentes.md`, `testes.md`, `banco-de-dados.md` se a paginação mudar de regra, o catálogo de erros de `pipeline-http.md`), `docs/CHANGELOG.md`, `docs/glossario.md` (Responsável, e "task" sozinho trocado em `docs/`) e o commit com `!`: uma vez, na fase `integrate`.

## Evidências previstas

Todos os outros cenários: teste automatizado, descrito no Passo do plano de cada task.

| Cenário | Evidência |
|---|---|
| CA-27 | O verificador da `01-design` lê os frames pelo MCP do Figma (`get_metadata`, `get_screenshot`) e grava em `evidence/CA-27.md` a tabela cenário → frame (nome e node id), a conferência de cada estado da Q19, das convenções, dos textos e do modo Dark, e o caminho da captura de cada frame. |
