# Breakdown: 004-organizacao-redesign

## Grafo

<!-- mass-spec:graph:start -->
| Task | Cenários | Depende de | Onda | Lote | Áreas |
|---|---|---|---|---|---|
| `01-design` | CA-36 | — | 1 | 1 | — |
| `02-api-listas` | CA-09, CA-10, CA-11 | — | 1 | 1 | apps/api/src/organizations/, apps/api/drizzle/, apps/api/test/organizations.e2e-spec.ts, apps/api/openapi.json, apps/web/src/lib/api/schema.d.ts, apps/web/src/features/organizations/, apps/web/test/fake-api.ts |
| `03-api-propriedade` | CA-01, CA-02, CA-03, CA-04, CA-05, CA-06, CA-07, CA-08 | — | 1 | 1 | apps/api/src/organizations/, apps/api/src/mail/templates/, apps/api/src/http/, apps/api/test/organizations.e2e-spec.ts, apps/api/openapi.json, apps/web/src/lib/api/schema.d.ts, apps/web/test/fake-api.ts |
| `04-web-convite-indisponivel` | CA-33 | — | 1 | 2 | apps/web/src/features/invitations/, apps/web/test/fake-api.ts, apps/web/test/e2e/invitations.e2e-spec.ts, apps/web/test/e2e/sign-up-from-invitation.e2e-spec.ts |
| `05-web-area` | CA-12, CA-13, CA-14, CA-32 | 01-design (merge), 02-api-listas (merge) | 2 | 1 | apps/web/src/app/(app)/organizations/[organizationId]/, apps/web/src/features/organizations/, apps/web/src/features/active-organization/, apps/web/src/components/identity/, apps/web/src/lib/navigation.ts, apps/web/test/e2e/ |
| `06-web-organizacoes` | CA-30, CA-31 | 01-design (merge), 02-api-listas (merge) | 2 | 1 | apps/web/src/app/(app)/organizations/page.tsx, apps/web/src/app/(app)/organizations/new/, apps/web/src/features/organizations/list/, apps/web/src/features/organizations/create/, apps/web/src/components/identity/, apps/web/src/lib/navigation.ts, apps/web/test/e2e/ |
| `07-web-membros` | CA-15, CA-16, CA-17, CA-18, CA-21, CA-22, CA-34 | 05-web-area (merge) | 3 | 1 | apps/web/src/app/(app)/organizations/[organizationId]/members/, apps/web/src/features/organizations/, apps/web/src/features/tasks/task-person.tsx, apps/web/src/components/identity/, apps/web/src/lib/navigation.ts, apps/web/test/fake-api.ts, apps/web/test/e2e/ |
| `08-web-zona-de-perigo` | CA-25, CA-26, CA-27, CA-28, CA-29 | 03-api-propriedade (merge), 05-web-area (merge), 06-web-organizacoes (merge) | 3 | 1 | apps/web/src/app/(app)/organizations/[organizationId]/danger/, apps/web/src/features/organizations/, apps/web/src/lib/navigation.ts, apps/web/test/fake-api.ts, apps/web/test/e2e/ |
| `09-web-convites` | CA-19, CA-20, CA-23, CA-24, CA-35 | 06-web-organizacoes (merge), 07-web-membros (merge), 08-web-zona-de-perigo (merge) | 4 | 1 | apps/web/src/app/(app)/organizations/[organizationId]/invitations/, apps/web/src/features/organizations/, apps/web/src/lib/navigation.ts, apps/web/test/fake-api.ts, apps/web/test/e2e/ |

Ordem dos merges: `01-design` → `02-api-listas` → `03-api-propriedade` → `04-web-convite-indisponivel` → `05-web-area` → `06-web-organizacoes` → `07-web-membros` → `08-web-zona-de-perigo` → `09-web-convites`
<!-- mass-spec:graph:end -->

## Pontos de conflito

- **API, onda 1** (`apps/api/src/organizations/`, `apps/api/test/organizations.e2e-spec.ts`): a `02-api-listas` e a `03-api-propriedade` mexem na mesma feature em paralelo. A `02` muda as listas, o mapper das respostas e o repositório das leituras; a `03` acrescenta as rotas, os métodos do service, a habilidade da policy, os erros e os mailers. Cada uma acrescenta os seus métodos e os seus testes em blocos próprios (um `describe` por rota nova no e2e), sem reordenar o que já existe. No merge da `03`, depois da `02`, o conflito que sobrar é resolvido mantendo os dois lados.
- **Gerados** (`apps/api/openapi.json`, `apps/web/src/lib/api/schema.d.ts`): mudam só pela `02` e pela `03`, por `pnpm generate`. No merge da `03`, os dois arquivos não se resolvem à mão: `pnpm generate` na integração e commit do resultado. Uma task do web que precisar de outro formato volta ao orquestrador (`spec.md`, Limites).
- **Migration** (`apps/api/drizzle/`): só a `02` cria uma (o índice da ordem dos membros). A `03` não cria nenhuma: a exclusão usa a cascata que existe.
- **`apps/web/test/fake-api.ts`**: a `02` muda as respostas das organizações (contagens, `invitedBy`, `q` e a ordem dos membros); a `03` acrescenta as rotas de transferir e excluir; a `04` acrescenta um controle de teste para o preview responder 503. Cada uma escreve no seu trecho e numa linha própria do comentário do topo; no merge, entram as três, na ordem dos merges. Nas ondas 3 e 4, a `07`, a `08` e a `09` só acrescentam controles de teste (`/__…`) no fim do arquivo; se a `07` e a `08` acrescentarem, no merge da `08` entram os dois blocos, o da `07` antes.
- **`apps/web/src/features/organizations/`**: cada pasta tem uma task dona.
  - `05-web-area`: a raiz da feature (`organization.ts`, `organization-abilities.ts`, o layout, o cabeçalho, as abas, o aviso sem JavaScript), `detail/` e `rename/`;
  - `06-web-organizacoes`: `list/` e `create/`;
  - `07-web-membros`: `members/`, o fluxo novo da aba, que junta os membros de `detail/` (`organization-members*`, `member-row*` e `list-members.api*`), `change-role/` e `remove-member/`; as três origens saem. O porquê está no plano da `07`, Desenho. Na raiz, só o `append-page.ts`, novo, que `list/` passa a usar no lugar do `appendPage` dela;
  - `08-web-zona-de-perigo`: `leave/` e as pastas novas `transfer/` e `delete/`. Na raiz, o `danger-card.tsx`, novo, e uma linha em `organization-problems.ts` (`already_owner`) e em `organization-notice.tsx` (`ownership-transferred`);
  - `09-web-convites`: `invite/`.

  A `05` move as seções de hoje para as abas sem mudá-las; as tasks seguintes as redesenham.
- **`apps/web/src/app/(app)/organizations/not-found.tsx`**: da `05-web-area`, que traz para lá a página "Organização não encontrada" (contrato da `05`, Rotas das abas). A `06-web-organizacoes` não o toca.
- **Peças comuns da onda 2.** A `05` e a `06` rodam em paralelo e as duas mostram o avatar da organização e o papel em badge. As duas criam o arquivo e o trecho abaixo, iguais, sem mudar nada neles; o que uma tela precisar a mais fica em quem usa a peça. Os testes das duas peças são só da `05`. No merge da `06`, os dois têm de chegar iguais aos da integração; se diferirem, vale o da integração.

  `apps/web/src/components/identity/organization-avatar.tsx`:

  ```tsx
  import { Avatar, AvatarFallback } from '@/components/ui/avatar';
  import { cn } from 'cn';

  /**
   * The letters of the avatar of the organization of `name`: its first two,
   * without the spaces at the ends, in upper case. By code point: an emoji
   * is not cut in half.
   */
  export function organizationInitials(name: string): string {
    return Array.from(name.trim()).slice(0, 2).join('').toUpperCase();
  }

  /**
   * The avatar of an organization: its initials in a square with rounded
   * corners. Hidden from assistive technology: the name is next to it.
   */
  export function OrganizationAvatar({
    name,
    className,
  }: {
    name: string;
    className?: string;
  }) {
    return (
      <Avatar
        aria-hidden="true"
        className={cn('rounded-lg after:rounded-lg', className)}
      >
        <AvatarFallback className="rounded-lg">
          {organizationInitials(name)}
        </AvatarFallback>
      </Avatar>
    );
  }
  ```

  Em `apps/web/src/features/organizations/organization.ts`, logo depois de `roleLabel`:

  ```ts
  const ROLE_BADGE_LABELS: Record<OrganizationRole, string> = {
    owner: 'Proprietário',
    admin: 'Administrador',
    member: 'Membro',
  };

  /** The role in an organization, as a badge or an option shows it. */
  export const roleBadgeLabel = (role: OrganizationRole) =>
    ROLE_BADGE_LABELS[role];
  ```

  A `05` troca o `organization-initials.ts` da `active-organization` pela peça nova e move o teste dele; a `06` não toca a `active-organization`.

  Nos quadros do Figma o avatar da organização aparece redondo no cabeçalho da área e na lista. Vale a peça acima, quadrada com cantos arredondados, em todo lugar: é uma diferença aceita (`questions.md`, Q-011).
- **Peça comum da onda 3.** A `07` e a `08` rodam em paralelo, e as duas põem um `Select` com rótulo num diálogo. O `FieldSelect` das tarefas vira peça de `components/`, e as duas fazem a mesma mudança, igual:
  - `git mv apps/web/src/features/tasks/form/field-select.tsx apps/web/src/components/form/field-select.tsx`, sem mudar uma linha do arquivo;
  - em `apps/web/src/features/tasks/form/assignee-select.tsx` e `status-select.tsx`, só o caminho do import muda, de `./field-select` para `@/components/form/field-select`, no mesmo lugar, formatado pelo Prettier.

  A `07` acrescenta depois, só ela, a prop opcional `onValueChange`, repassada ao `Select`. No merge da `08`, o arquivo e os dois imports têm de chegar iguais aos da integração; se diferirem, vale o da integração.
- **`apps/web/src/components/identity/person.tsx`**: dono da `07-web-membros`, que move o `TaskPerson` para lá; a `09-web-convites` só importa.
- **`apps/web/src/lib/navigation.ts`**: cada task acrescenta os seus avisos no grupo da página de destino, em linhas próprias. A `05` muda o grupo da área (caminhos das abas e `organization-saved`); a `06` acrescenta `organization-deleted` no grupo de `/organizations`; a `07`, a `08` e a `09` acrescentam os delas depois do merge da `05`.
- **`apps/web/test/e2e/`**: cada task muda só os e2e das páginas dela.
  - `04-web-convite-indisponivel`: `invitations` e `sign-up-from-invitation`;
  - `05-web-area`: `organization-detail` e `organization-rename`, e as URLs dos outros e2e de organização que a mudança para abas quebrar;
  - `06-web-organizacoes`: `organizations-list` e `organization-create`;
  - `07-web-membros`: `organization-members` e `organization-roles`;
  - `08-web-zona-de-perigo`: `organization-leave`;
  - `09-web-convites`: `organization-invitations` e o e2e novo de acessibilidade da área.

  Os helpers novos de `support.ts` entram só no fim do arquivo. Na onda 3, se a `07` e a `08` acrescentarem, no merge da `08` entram os dois blocos, o da `07` antes.

  Fora dessas listas, na onda 3, só o que a tela nova quebra:
  - `07-web-membros`: em `organization-detail`, os testes da lista e da paginação de membros, que vão para `organization-members`, e os seletores do CA-32; em `organization-invitations`, o seletor da seção de membros;
  - `08-web-zona-de-perigo`: em `active-organization-changes`, a saída pela confirmação, que passa a ser pelo diálogo.
- **`apps/web/src/components/ui/`**: o `dialog`, o `dropdown-menu`, o `alert-dialog`, o `table`, o `tabs`, o `badge`, o `avatar`, o `select`, o `input-group` e o `empty` já existem. Um componente que falte entra pelo CLI do shadcn na primeira task que o usa; se duas tasks da mesma onda o pedirem, fica com a primeira na ordem dos merges, e a outra o recebe no merge.

## Recursos isolados

- **Portas dos e2e do web**, como na spec `003-tarefas-redesign`: a task `NN` roda com `E2E_WEB_PORT=39(10+NN)` e `E2E_FAKE_API_PORT=49(10+NN)`.
  - `04` usa 3914 e 4914;
  - `05`, 3915 e 4915;
  - `06`, 3916 e 4916;
  - `07`, 3917 e 4917;
  - `08`, 3918 e 4918;
  - `09`, 3919 e 4919.

  A integração usa as portas padrão, 3901 e 4901. Antes de rodar, confira que as portas estão livres (`ss -ltnp | grep -E ':(39NN|49NN) '`).
- **Banco:** a `02` e a `03` usam o PostgreSQL em container dos testes de integração e e2e da API, um por execução, e rodam em paralelo sem colidir.
- **Figma:** a `01-design` não usa worktree de código. Trabalha no Figma, e o que escreve no repositório fica só na pasta da spec.

## Decisões transversais

- Formas de rota, payload e erro: contratos da `02-api-listas` (listas, contagens, `invitedBy`) e da `03-api-propriedade` (transferir, excluir, e-mails).
- Os frames que o web segue: contrato da `01-design`, com os node ids no `report.md` dela. As tasks do web leem os frames pelo MCP do Figma antes de escrever a tela, e um desvio do frame volta ao orquestrador (`spec.md`, Limites).
- Rotas das abas, quem vê cada aba, o papel em badge, o aviso sem JavaScript, o `OrganizationTab` que toda página de aba compõe e a leitura da organização: contrato da `05-web-area`.
- **A área da organização é uma rota bloqueante,** sem `<Suspense>`, e as tasks das ondas 3 e 4 mantêm isso na primeira página das listas (`.mass-spec/context.md`, Convenções, `apps/web`).
- **Pessoas e organizações em `src/components/identity/`.** O avatar da organização e a pessoa (avatar e email com tooltip) passam a ser peças de `components/`, porque a feature `organizations` não importa `tasks` nem `active-organization`. As duas features passam a importar as peças de lá.
- **O padrão dos diálogos.** Cada diálogo é um Client Component com uma Server Action por `useActionState`.
  - Na recusa, o diálogo continua aberto e mostra a mensagem que `organization-problems.ts` dá ao código, sem texto novo para o mesmo erro.
  - No sucesso, a ação redireciona para a aba com `?notice=`, pelo `organizationTabPath`, e o aviso aparece entre as abas e o conteúdo. Uma ação que muda o nome ou o papel de quem vê chama `refresh()` antes.
  - As mensagens de hoje continuam ([Organizações no web](../../docs/web/reference/organizacoes.md)).
- **Listas com Carregar mais.** Membros, convites e organizações seguem o padrão da lista de tarefas ([Tarefas no web](../../docs/web/reference/tarefas.md)): o cursor fica fora da URL, cada página traz 20 itens, o botão some na última página, e um `?cursor=` antigo abre a primeira página.
- **Datas** em `dd/mm/aaaa` pelo `formatDate` da feature. **Papéis** em badge e no Select por `roleBadgeLabel`; nas frases, por `roleLabel`.
- **Textos.** Valem os do `spec.md` e, para o que ele não muda, os de [Organizações no web](../../docs/web/reference/organizacoes.md). Nenhuma task inventa outro texto para o mesmo estado.

## Plano de integração

- **Destino dos merges:** A, a branch `spec/004-organizacao-redesign`, que vira um PR para a `main` (`questions.md`, Q-008).
- **Antes da onda 2:** a `01-design` verificada e o gate da onda 2 aprovado por você no arquivo Figma (convenção "design no Figma", `.mass-spec/context.md`). A `04-web-convite-indisponivel` não depende do design e entra na integração na onda 1.
- **A cada merge:**
  1. Atualizar a branch da task com a integração.
  2. Se a task mudou rota, rodar `pnpm generate` de novo na integração e conferir que o `schema.d.ts` não mudou além do contrato.
  3. Se a task mudou o lockfile, rodar `pnpm install`.
  4. Rodar os cenários da task e os das já integradas.
  5. Rodar os checks do `.mass-spec/context.md`, seção Checks, com as lições sobre o `.next` e as portas.
- **Gerados:** `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts`, só pela `02` e pela `03`, regenerados no merge da `03`.
- **Migração:** uma, da `02`.
- **Passos de qualidade:** por task de código, os do `.mass-spec/context.md`, seção Passos de qualidade. A `01-design` não tem código: os passos dela são as conferências do verificador da convenção "design no Figma".
- **Documentação, uma vez, na fase `integrate`:**
  - `/documentation-writer`;
  - `docs/api/reference/organizacoes.md`, `email.md` e o catálogo de `pipeline-http.md`;
  - `docs/web/reference/organizacoes.md`, `organizacao-ativa.md`, `paginas-de-conta.md` (#79), `arquitetura.md` (a área nas exceções de JavaScript, `components/identity/`), `componentes.md` e `testes.md`;
  - `docs/CHANGELOG.md`, com a quebra de `invitedBy` e a migration;
  - `docs/glossario.md`, com **Transferência de propriedade** e **Zona de perigo**, e a **Organização**, que passa a poder ser excluída;
  - o commit com `!`.

## Evidências previstas

Todos os outros cenários: teste automatizado, descrito no Passo do plano de cada task.

| Cenário | Evidência |
|---|---|
| CA-36 | O verificador da `01-design` lê os frames pelo MCP do Figma (`get_metadata`, `get_screenshot`) e grava em `evidence/CA-36.md`: a tabela cenário → frame (nome e node id); a conferência de cada estado da Q19, das convenções, dos textos, do modo Dark e dos assuntos e textos dos dois e-mails; e o caminho da captura de cada frame. |
| CA-04, CA-08 | Além do e2e da API, que lê a caixa de teste, o verificador da integração confere os dois e-mails no Mailpit, na pilha real (Lições, "Exercitar os cenários também contra a pilha real"). |
