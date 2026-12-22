# Plano de 09-primeiros-passos

## Desenho

Hoje a confirmação do email com sessão termina em `redirect(EMAIL_VERIFIED_ACCOUNT_PATH)` (`apps/web/src/features/auth/email-verification/actions.ts`, `verifyEmail`), e não existe página de primeiros passos. Renomear, convidar e criar tarefa vivem em `features/organizations/rename`, `features/organizations/invite` e `features/tasks/create`, que `onboarding` não pode importar (`apps/web/.dependency-cruiser.cjs`, `feature-not-to-feature`).

```
src/app/(onboarding)/getting-started/page.tsx     instant = false; <AuthFrame brand={false}> + <GettingStarted/>
src/features/onboarding/
├─ read-getting-started-progress.api.ts            readGettingStartedProgress (contrato), na raiz: a 10 o usa no cartão
└─ steps/                                          o fluxo das três etapas
   ├─ getting-started.tsx                          Server Component: sessão, organização ativa, papel, etapa da URL
   ├─ getting-started-steps.tsx                    a trilha (view síncrona)
   ├─ organization-step-form.tsx                   'use client'
   ├─ invitations-step-form.tsx                    'use client'
   ├─ task-step-form.tsx                           'use client'
   ├─ actions.ts                                   as três Server Actions
   ├─ step-fields.ts                               rótulos, limites e mensagens das três etapas
   ├─ parse-emails.ts                              a lista do campo Emails
   └─ rename-organization.api.ts, invite.api.ts, create-task.api.ts
```

| Arquivo | O que muda |
|---|---|
| `apps/web/src/lib/navigation.ts` | Um grupo `// ── /getting-started`: o tipo `GettingStartedStep = 'organization' \| 'invitations' \| 'task'`, a lista `GETTING_STARTED_STEPS` na ordem da trilha e `gettingStartedPath(step?)`. Fica aqui porque `auth` (a confirmação), `onboarding` (as etapas) e, na onda 4, o cartão da `10` montam o caminho. O comentário do topo do arquivo passa a dizer "com aviso, com token, ou que mais de uma feature monta". |
| `apps/web/src/features/auth/email-verification/actions.ts` | No `verifyEmail`, onde hoje redireciona para a conta: lê a organização ativa (`readActiveOrganization()`) e o `role` dela, o campo do `ActiveOrganization` que a `04` acrescenta; `owner` vai para `gettingStartedPath('organization')`, qualquer outro caso (outro papel, `none`, `choose`, `unavailable`, `signed-out`) segue para `EMAIL_VERIFIED_ACCOUNT_PATH`. Os outros ramos não mudam. |
| `apps/web/src/app/(onboarding)/getting-started/page.tsx` (novo) | Só compõe: `export const instant = false`, `metadata` com o título, `<AuthFrame brand={false}>` (de `features/shell/auth-frame.tsx`, contrato da `03`) em volta do `<GettingStarted searchParams={searchParams} />`. Sem `layout.tsx` no grupo: as páginas de conta também não têm (relatório da `03`, Desvios). |
| `steps/getting-started.tsx` | `await connection()`; lê a organização ativa (`readActiveOrganization()`), que já traz o `id`, o `name` e o `role`: nenhuma chamada própria para o papel. Sem sessão ou com 401: o caminho para o login ou `/session/end`, de volta à etapa. Sem organização ativa (`none`, `choose`) ou fora de `owner`: `redirect('/')`. A API sem responder (`unavailable`): o texto da tabela Textos sem fonte. `step` ausente ou fora da lista: `readGettingStartedProgress` e `redirect(gettingStartedPath(progress?.next ?? 'organization'))`. Toda ida a outra página sai de um componente dentro de `<Suspense>` sem fallback, como o `GoToLogin` de `features/account/account-tab.tsx`. Com a etapa válida: a trilha, o `<h1>` da etapa e o formulário dela. |
| `steps/getting-started-steps.tsx` | A trilha do frame (componente GettingStartedSteps): um `<ol>` com as quatro etapas, "Email confirmado" sempre feita; antes da atual, feita (check); a atual com `aria-current="step"`; depois, a fazer. O nome de cada etapa fica no DOM em toda largura; abaixo de 568px, os que não são o da atual ficam `sr-only`. Na largura do computador, 520px centrados sobre a coluna de 380px, como no frame. |
| `steps/organization-step-form.tsx` | O campo "Nome da organização" com o nome atual e **Continuar**, na largura da coluna. Sem Voltar e sem Pular, como o frame `463:21762`. |
| `steps/invitations-step-form.tsx` | O `FormTextarea` "Emails" com a descrição "Até 10 emails, separados por vírgula ou por linha.", o `FieldSelect` "Papel" (Administrador e Membro, Membro por padrão, como o diálogo **Convidar**), **Enviar convites** e, abaixo, **Voltar** (link para `?step=organization`) e **Pular por agora** (link para `?step=task`). |
| `steps/task-step-form.tsx` | O campo "Título", **Criar tarefa**, **Voltar** (link para `?step=invitations`) e **Pular por agora** (link para `/tasks`). |
| `steps/actions.ts` | `organizationStepAction`: nome vazio → o erro de `missing`; senão `PATCH` e `redirect(gettingStartedPath('invitations'))`. `invitationsStepAction`: `parseEmails`; mais de 10 → "Convide até 10 pessoas de cada vez"; algum inválido → "Confira os emails: <inválidos>"; nenhum convite sai nesses casos; senão um `POST` por email e `redirect(gettingStartedPath('task'))`. `taskStepAction`: título vazio → `missing`; senão `POST` só com o título na organização ativa e `redirect(taskCreatedPath(id, title))`. Em todas: 401 → `endRefusedSession(gettingStartedPath(etapa))`; `forbidden` → `redirect('/')`; outra recusa → o estado do formulário, com as mensagens de hoje. |
| `steps/parse-emails.ts` | Função pura: separa por vírgula ou quebra de linha, apara, descarta vazios e repetidos (sem diferenciar maiúsculas); devolve os emails, os inválidos (pelo `z.email()`, como o diálogo) e se passou de 10. |
| `steps/step-fields.ts` | Rótulos, limites (`maxLength` 100 do nome, 200 do título, 254 por email) e mensagens das três etapas, copiados de `features/organizations/organization-name.ts`, `features/organizations/invite/invite-form-state.ts`, `features/tasks/task-fields.ts` e dos `*_PROBLEMS` usados; mais as duas mensagens novas do `spec.md` (CA-60, CA-61). |
| Os três `*.api.ts` de `steps/` | Cada um, uma rota, com o timeout do arquivo de origem: 5 s no `PATCH` da organização e no `POST` da tarefa; 30 s no convite (`features/organizations/invite/invite.api.ts`, o SMTP lento). |
| `read-getting-started-progress.api.ts` | O contrato: `GET /organizations/{id}` (`memberCount`; é a única leitura da organização que sobra, e só por esse número, que o `ActiveOrganization` não traz), `GET /organizations/{id}/invitations?limit=1` e `GET /organizations/{id}/tasks/counts`, em paralelo; `organization` pelo nome recebido (`!== 'Minha organização'`), `invitations` por `memberCount > 1` ou um convite, `task` por `all > 0`; `next`, a primeira que falta, ou `null`. Qualquer resposta que não seja 2xx, ou nenhuma, dá `null`. |
| `apps/web/src/lib/session/route-access.ts` | Nada: `/getting-started` exige sessão, e a lista é fechada por padrão. Fica na área para o caso de a implementação achar outra necessidade. |
| `apps/web/test/e2e/getting-started.e2e-spec.ts` (novo) | Os testes de aceitação. |
| `apps/web/test/e2e/sign-up.e2e-spec.ts` | Os testes que confirmam o email de Carla, `owner` da "Minha organização" do cadastro, e esperam `/account?notice=email-verified` (linhas 269, 300, 374 e 431 de hoje). |

**Os campos e botões de 44px.** O `AUTH_FIELDS_CLASS` e o `AUTH_ACTION_CLASS` de `features/auth/auth-page.tsx` são privados de `auth`. O fluxo repete as classes num arquivo próprio, como `features/invitations/action-class.ts` já faz, citando a origem num comentário. O `<h1>` da etapa é o do frame (24px, semibold), abaixo da trilha, sem descrição.

**As mensagens repetidas.** Para não derivarem das de origem, `step-fields.spec.ts` importa as mensagens de `organizations` e de `tasks` (código de teste pode, `apps/web/.dependency-cruiser.cjs`, `pathNot: TEST_CODE`) e afirma que as cópias são iguais.

**Papel da organização ativa.** O `role` vem do `ActiveOrganization` (`apps/web/src/lib/session/active-organization-choice.ts` e `active-organization.ts`), que a `04-tarefas-lista` acrescenta, lido da mesma resposta de `GET /organizations` (`tasks/04-tarefas-lista/plan.md`, Desenho). A `09` começa depois do merge do lote 1 e não muda `lib/session`. **Se, ao começar, o `ActiveOrganization` não tiver `role`, o implementador para e pergunta ao orquestrador, em vez de criá-lo.** A regra de papel da `09` é só `role === 'owner'`; o `canInvite` de `lib/organization-roles.ts` (da `04`) não serve aqui, porque inclui o `admin`.

**A rota bloqueante.** O CA-65 pede as três etapas sem JavaScript, e a primeira mostra o nome da organização no campo (CA-55, CA-66): o formulário precisa de dados da API no HTML. É o critério de [Rota bloqueante](../../../../docs/web/reference/arquitetura.md#rota-bloqueante) ("só vira bloqueante quando precisa aparecer sem JavaScript com dados da API"), a terceira, depois da área da organização e da conta. Os formulários ficam fora de `<Suspense>`.

### Estados que o `spec.md` não cobre

| Situação | O que acontece |
|---|---|
| `/getting-started` sem `step`, ou com um valor fora da lista | Vai para `?step=<primeira que falta>`, ou `organization` quando nenhuma falta ou o progresso não foi lido (contrato). |
| Uma etapa já feita aberta pela URL | Aparece normalmente; Voltar depende disso (CA-66). |
| A trilha numa etapa depois de uma pulada (Convites pulada, na Primeira tarefa) | Marcada como feita, pela posição: a trilha é o caminho do wizard, e o progresso pelos dados é do cartão (`10`). O frame `463:22048` mostra Convites feita na Primeira tarefa. |
| Sem organização ativa (`none` ou `choose`), ou papel que não é `owner` | `/`, que mostra o modal de escolha ou o Início (contrato). |
| A API não responde ao ler a organização ativa (`unavailable`) | O texto da tabela abaixo, na coluna, sem formulário. |
| Conta `owner` com o email ainda não confirmado, que abre a página pela URL | A trilha como o `spec.md` dá, com "Email confirmado" feita; as ações mostram o erro `email_unverified` de hoje ("Confirme seu email para mudar a organização." / "…as tarefas."). |
| Convites: um ou mais `POST` recusados depois da conferência (`already_member`, `email_delivery_failed`, outro) | Os convites aceitos ficam; a etapa continua, com só os emails não convidados no campo e a mensagem da tabela abaixo. Sem recusa, vai à etapa seguinte. Os `POST` saem um depois do outro, na ordem do campo, como o diálogo faz um por vez. |
| `forbidden` numa ação | `/`: o papel mudou desde que a página abriu. |
| Larguras | ≥ 900: coluna de 380px centrada, trilha de 520px. De 568 a 899: a mesma trilha, a coluna com o respiro do `AuthFrame`. < 568: a trilha na largura da coluna, os marcadores e só o nome da etapa atual visível (frame `464:2891`). |

## Passos

1. **Ler os frames.** Pelo MCP do Figma (`create_session`, skill `figma:figma-design-to-code` antes de `get_design_context`), com os node ids de `tasks/01-design/report.md`: `getting-started / organization / 1440` (`463:21762`), `/ invitations / 1440` (`463:21835`), `/ invalid-email / 1440` (`463:21938`), `/ task / 1440` (`463:22048`), `/ invitations / 390` (`464:2891`), e os componentes GettingStartedSteps (`523:2577`) e GettingStartedStep (`523:2342`). Ao fim: as medidas da trilha (marcador de 24px, linha de 1px na cor `border`, check de 14px; feita cheia em `primary`, atual com borda de 2px em `primary`, a fazer com borda `border` e número em `muted-foreground`) e dos botões estão anotadas, e uma diferença entre o frame e este plano voltou ao orquestrador.
2. **Testes de aceitação, falhando.** `apps/web/test/e2e/getting-started.e2e-spec.ts`, em 1440 por 900 salvo onde o cenário dá outra, com o ID no nome de cada teste:
   - `CA-55`: `signUp(page)` (Carla, `owner` da "Minha organização" do cadastro), o link de `verificationLink()`, **Confirmar email** → URL `/getting-started?step=organization`, o campo "Nome da organização" com "Minha organização", a etapa "Organização" com `aria-current="step"`.
   - `CA-56`: Carla sai da "Minha organização" (`dropMember`) e entra na Acme como `member` (`addMember`), confirma → `/account?notice=email-verified`, como hoje.
   - `CA-57`: ana em `?step=organization`, "Acme Ltda", **Continuar** → `?step=invitations`, o nome lido da API falsa é "Acme Ltda", e o item "Organização" da trilha está como feito.
   - `CA-58`: o campo vazio, **Continuar** → "Informe o nome da organização" abaixo do campo (`fieldError`), e o nome continua "Acme"; também com `javaScriptEnabled: false`, para o erro do servidor.
   - `CA-59`: "bruno@acme.com.br, carla@acme.com.br", "Membro", **Enviar convites** → `invitationsOf(FAKE_ORGANIZATION.id)` com os dois emails e `role: 'member'`, e a etapa Primeira tarefa.
   - `CA-60`: "bruno@acme.com.br, carla@" → "Confira os emails: carla@" abaixo do campo, o resumo do `FormAlert`, nenhum convite e nenhum email de convite na API falsa.
   - `CA-61`: 11 emails válidos → "Convide até 10 pessoas de cada vez", nenhum convite.
   - `CA-62`: **Pular por agora** → `?step=task`, nenhum convite.
   - `CA-63`: "Revisar o contrato do fornecedor", **Criar tarefa** → `readTasks()` com a tarefa na Acme; a URL é `/tasks/<id>`, e o toast "Tarefa Revisar o contrato do fornecedor criada" aparece (`role="status"`), como o da `06-toasts`, já integrada: o aviso é o `taskCreatedPath()` de hoje, que a página da tarefa mostra pelo `NoticeToast`, e a `09` não cria aviso novo. Sem JavaScript (CA-65), o mesmo texto fica na página.
   - `CA-64`: **Pular por agora** → `/tasks`.
   - `CA-65`: com `javaScriptEnabled: false`, `signInWithoutJavaScript`, `?step=organization`, "Acme Ltda" e **Continuar**, **Pular por agora**, "Agendar reunião" e **Criar tarefa** → o nome e a tarefa pela API falsa.
   - `CA-66`: em `?step=invitations` depois de renomear para "Acme Ltda", **Voltar** → `?step=organization` com "Acme Ltda" no campo.
   - Fora dos cenários, pelo Desenho: `bia`, posta na Acme como `admin` por `addMember` (no começo ela não é membro de nada), em `/getting-started` vai para `/`; `/getting-started` sem `step` vai para `?step=organization` com a Acme sem convite nem tarefa e para `?step=invitations` depois de renomear; numa janela de 390, só o nome da etapa atual visível e os quatro no nome acessível da lista; o axe sem violações nas três etapas, no estado de erro de convites e em 390.

   Ao fim: os testes existem e falham porque a página não existe e a confirmação ainda vai para a conta.
3. **Unitários.**
   - `steps/parse-emails.spec.ts`: vírgula, linha e as duas juntas; espaços e vazios; repetidos; 10 e 11; os inválidos na ordem em que aparecem.
   - `read-getting-started-progress.api.spec.ts`, contra `useFakeApi()` (`apps/web/test/unit-api.ts`): "Minha organização" sem nada (`done: 0`, `next: 'organization'`); o exemplo do contrato; tudo feito (`next: null`); um membro a mais sem convite; a API fora do ar (`null`).
   - `steps/getting-started-steps.spec.tsx`: em cada etapa, o `aria-current="step"`, as feitas antes dela e a ordem dos quatro nomes.
   - `steps/step-fields.spec.ts`: as mensagens copiadas iguais às de origem.
   - Os três `*.api.ts` de `steps/`, contra `useFakeApi()`, em cada resposta que a ação distingue (sucesso, 400 do campo, 401, 403 `forbidden`, 409 `already_member` / `task_title_taken`).
4. **Caminhos e confirmação.** Antes, confirmar que `ActiveOrganization` tem `role` (senão, parar e perguntar). `lib/navigation.ts` (e o caso novo em `navigation.spec.ts`) e o `verifyEmail`. Ao fim: CA-56 passa, e CA-55 chega à URL (a página ainda não existe).
5. **Progresso.** `read-getting-started-progress.api.ts`. Ao fim: os unitários do passo 3 dele passam.
6. **A página e a trilha.** `page.tsx`, `getting-started.tsx`, `getting-started-steps.tsx` e os três `*.api.ts`. Ao fim: as três etapas aparecem com o formulário (ainda sem ação) e CA-55, CA-64, CA-66 e os testes de redirecionamento passam.
7. **As três ações e os formulários.** `actions.ts`, `step-fields.ts`, `parse-emails.ts` e os três formulários, com `useFieldChecks` e `FormAlert`. Ao fim: CA-57 a CA-63 e CA-65 passam.
8. **Os e2e de hoje.** Em `sign-up.e2e-spec.ts`: "the click confirms it, and goes to the account" passa a deixar Carla `member` da Acme antes de confirmar, como o CA-56 (o teste fala do alerta da conta); "a link already used is of no use", "tells when the API is down…" e "sends a new one, and the one before stops working" passam a esperar `/getting-started?step=organization`. Ao fim: os e2e do web passam inteiros.
9. **Conferir contra os frames.** No build de produção, em 1440 e em 390, nos dois temas: a tela ao lado do frame, e cada texto igual ao do frame (Lições, "Texto de um quadro do Figma…").
10. **Qualidade e checks.** Os passos de `.mass-spec/context.md`, Passos de qualidade, e os checks da seção Checks, com `E2E_WEB_PORT=3939` e `E2E_FAKE_API_PORT=4939`, as portas livres antes (`ss -ltnp | grep -E ':(3939|4939) '`), `apps/web/.next` apagado e o build forçado (Lições).

## Convenções

- As portas dos e2e desta task são 3939 e 4939 (`breakdown.md`, Recursos isolados).
- `/getting-started` é uma rota bloqueante: `instant = false` no `page.tsx`, a leitura da API fora de `<Suspense>`, `connection()` antes, e todo `redirect()` num componente dentro de `<Suspense>` sem fallback ([Arquitetura](../../../../docs/web/reference/arquitetura.md#rota-bloqueante); ADR 0024).
- Um caminho que mais de uma feature monta fica em `src/lib/navigation.ts`, no grupo da página de destino ([Arquitetura](../../../../docs/web/reference/arquitetura.md#caminhos-com-aviso-ou-com-token)).
- `onboarding` não importa `organizations`, `tasks` nem `auth`: repete o que precisa, como `features/invitations/action-class.ts` (`apps/web/.dependency-cruiser.cjs`, `feature-not-to-feature`; [Arquitetura](../../../../docs/web/reference/arquitetura.md#pastas)). A raiz de `onboarding` não importa o fluxo `steps/` (`feature-root-not-to-flow`).
- Voltar e Pular são links (`Button` com `nativeButton={false}` e `render={<Link/>}`, como em `features/tasks/list/task-list-view.tsx`), e não botões de formulário: funcionam sem JavaScript e não enviam nada.
- O papel na organização ativa vem do `role` do `ActiveOrganization`; `lib/session` não muda nesta task, e sem o campo o implementador para e pergunta (decisão do orquestrador; `tasks/04-tarefas-lista/plan.md`, Desenho).
- O convite usa o timeout de 30 s de `features/organizations/invite/invite.api.ts` (Lições, "Timeout de quem chama contra o pior caso de quem é chamado").

## Textos sem fonte

| Texto | Onde | Proposta |
|---|---|---|
| `<title>` da página | `metadata` de `page.tsx` | "Primeiros passos" (o nome da funcionalidade no `spec.md`) |
| Nome acessível da trilha | `aria-label` do `<ol>` | "Etapas dos primeiros passos" |
| Estado de uma etapa feita para o leitor de tela | texto `sr-only` depois do nome | ", feita" |
| Campo Emails vazio | erro abaixo do campo | "Informe ao menos um email" |
| Resumo do `FormAlert`, etapa Organização | `fieldsTitle` | "Corrija o campo para continuar" |
| Resumo do `FormAlert`, etapa Primeira tarefa | `fieldsTitle` | "Corrija o campo para criar a tarefa" (o de `/tasks/new` é "Corrija os campos para criar a tarefa") |
| Título do erro do formulário, por etapa | o `formError` no `FormAlert` | "Não foi possível salvar o nome", "Não foi possível convidar" e "Não foi possível criar a tarefa", os de hoje do formulário do nome, do diálogo Convidar e de `/tasks/new` |
| Parte dos convites recusada | erro abaixo do campo Emails, com o campo só com os não convidados | "Não foi possível convidar: <emails>", e no resumo a mensagem do problema de hoje (`ORGANIZATION_PROBLEMS`) |
| A API sem responder ao abrir a página | na coluna, no lugar do formulário | "Não foi possível carregar a organização ativa. Tente de novo em instantes." (o de hoje em `features/tasks/create/create-task-gate.tsx`) |

## Ações ⚠️ previstas

- Os textos da tabela Textos sem fonte (`spec.md`, Limites: "mudar um texto visível que esta spec ou o Figma não dão").
- `/getting-started` como terceira rota bloqueante. `apps/web/AGENTS.md` diz "uma página nova fica com o `<Suspense>`"; [Arquitetura](../../../../docs/web/reference/arquitetura.md#rota-bloqueante) permite a exceção para uma página que precisa de dados da API sem JavaScript, que é o caso do CA-65. Fica aprovada com o plano; o `docs/` e o `AGENTS.md` do web ("hoje, só a área da organização") se atualizam na fase `integrate`.
