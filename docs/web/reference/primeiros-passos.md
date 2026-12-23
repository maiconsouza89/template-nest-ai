# Primeiros passos

Referência dos primeiros passos no web: a página `/getting-started`, que leva o `owner` de uma organização recém-criada por três etapas (dar o nome à organização, convidar o time e criar a primeira tarefa), e o cartão **Primeiros passos**, no menu lateral, que mostra quanto falta. Nenhuma das duas guarda o progresso: ele sai dos dados da organização, lidos na API. As rotas da API estão em [Organizações](../../api/reference/organizacoes.md) e [Tarefas](../../api/reference/tarefas.md).

| O quê | Onde |
|---|---|
| A página | `apps/web/src/app/(onboarding)/getting-started/page.tsx`, no `AuthFrame` sem o painel da marca |
| A feature | `apps/web/src/features/onboarding/`: na raiz, o cartão, a ação de fechá-lo e a leitura do progresso; no fluxo `steps/`, a página e as três etapas |
| Os caminhos das etapas | `GETTING_STARTED_STEPS`, `GettingStartedStep` e `gettingStartedPath(step?)`, em `apps/web/src/lib/navigation.ts`: a confirmação do email e o cartão também os montam |
| O cookie do cartão fechado | `GETTING_STARTED_CLOSED_COOKIE`, `closedOrganizationsOf()` e `withClosedOrganization()`, em `apps/web/src/lib/session/cookie.ts` |

| Página | Caminho | Acesso | Server Actions |
|---|---|---|---|
| Primeiros passos | `/getting-started?step=<etapa>` | exige sessão; só o `owner` da organização ativa | `organizationStepAction`, `invitationsStepAction` e `taskStepAction` |

As etapas, na ordem da trilha:

| Etapa | `step` | Título | Feita quando |
|---|---|---|---|
| Organização | `organization` | "Organização" | O nome da organização não é mais "Minha organização", o que a API dá à organização de um cadastro. |
| Convites | `invitations` | "Convites" | A organização tem outro membro ou um convite pendente. |
| Primeira tarefa | `task` | "Primeira tarefa" | A organização tem uma tarefa. |

## Como se chega

| De onde | Para onde |
|---|---|
| A [confirmação do email](paginas-de-conta.md#verificar-o-email), com sessão, de quem é `owner` da organização ativa | `/getting-started?step=organization`. Quem não é `owner` vai para `/account?notice=email-verified`, como antes. |
| O [cartão](#cartão-de-primeiros-passos) do menu lateral | A primeira etapa que falta. |
| `/getting-started`, sem `step` ou com um valor que não é uma etapa | A primeira etapa que falta, pelo progresso; sem resposta da API, a etapa Organização. |

A confirmação decide pelo `readActiveOrganization()`, em `afterEmailVerifiedPath()`, de `features/auth/email-verification/actions.ts`.

## A página

`/getting-started` é uma [rota bloqueante](arquitetura.md#rota-bloqueante): a página exporta `instant = false`, e o `GettingStarted`, de `steps/getting-started.tsx`, lê a sessão, a organização ativa e o progresso fora de `<Suspense>`. As etapas funcionam sem JavaScript, e a primeira já traz o nome da organização no campo.

| Situação | O que acontece |
|---|---|
| Sem sessão | Vai para o login, que volta à etapa. |
| A API recusa a sessão (401) | Vai para `/session/end`, que apaga o cookie e leva ao login, que volta à etapa. |
| A API não responde | "Não foi possível carregar a organização ativa. Tente de novo em instantes." |
| Sem organização ativa, ou com uma a escolher | Vai para `/`. |
| A conta não é `owner` da organização ativa | Vai para `/`. |
| `owner`, com uma etapa na URL | A trilha, o título da etapa e o formulário dela. |

- **Um `redirect()` depois de a resposta começar** sai de um componente dentro de `<Suspense>`, sem fallback (`GoTo`): ali o Next manda um redirecionamento que também funciona sem JavaScript. Veja [Rota bloqueante](arquitetura.md#rota-bloqueante).
- **Uma etapa já feita pode ser aberta de novo** pela URL ou por **Voltar**: a página não pula etapas feitas.
- **O título da aba do navegador** é "Primeiros passos".
- **Os campos e os botões têm 44px, com texto de 16px**, como nas páginas de conta, pelas classes de `steps/step-class.ts`.

### A trilha

O `GettingStartedSteps`, de `steps/getting-started-steps.tsx`, é uma lista ordenada com o nome "Etapas dos primeiros passos" e quatro etapas lado a lado, ligadas por uma linha: "Email confirmado", sempre feita, e as três etapas.

| Estado | Marcador | Nome |
|---|---|---|
| Feita (as que vêm antes da etapa da URL) | Preenchido, com um check | Na cor do texto, com ", feita" para leitores de tela |
| A etapa da URL | Com borda da cor primária e o número | Em peso 500, com `aria-current="step"` |
| Por fazer | Com borda e o número, em cinza | Em cinza |

- **Uma etapa é feita pela posição na trilha,** e não pelo progresso: as que vêm antes da etapa da URL aparecem feitas.
- **Abaixo de 568px, só o nome da etapa da URL aparece;** os outros ficam só para leitores de tela. No computador, a trilha tem 520px, centralizada sobre a coluna do formulário.

## Etapa Organização

`?step=organization`, com o formulário `steps/organization-step-form.tsx`.

| Campo | Atributos | Mensagens |
|---|---|---|
| Nome da organização | `autocomplete="organization"`, até 100 caracteres, preenchido com o nome de agora | "Informe o nome da organização", "Use um nome de 1 a 100 caracteres" |

O botão **Continuar** dispara a `organizationStepAction`, que manda o nome em `PATCH /organizations/:organizationId`, com as regras da [aba Geral](organizacoes.md#aba-geral). A etapa não tem **Voltar** nem **Pular por agora**: é a primeira.

| Situação | Resultado |
|---|---|
| 200 | Vai para a etapa Convites. |
| Nome vazio ou só de espaços | "Informe o nome da organização" no campo, sem chamar a API. |
| 400 `validation_error` | "Use um nome de 1 a 100 caracteres" no campo. |
| 403 `forbidden` | Vai para `/`: o papel mudou desde que a página abriu. |
| 403 `email_unverified` | O alerta "Confirme seu email para mudar a organização.", com o link **Ir para a conta**. |
| Sem sessão, ou 401 | Vai para o login, que volta à etapa. |
| Outra recusa, ou a API não responde | O alerta "Não foi possível salvar o nome", com o motivo. |

- **O alerta do campo inválido** tem o título "Corrija o campo para continuar".
- **A organização vai num campo escondido**, e a API confere a permissão.

## Etapa Convites

`?step=invitations`, com o formulário `steps/invitations-step-form.tsx`.

| Campo | O que é | Mensagens |
|---|---|---|
| Emails | Um `<textarea>`, com a descrição "Até 10 emails, separados por vírgula ou por linha." | "Informe ao menos um email", "Convide até 10 pessoas de cada vez", "Confira os emails: `<emails>`" |
| Papel | Administrador ou Membro, Membro de início, como no diálogo **Convidar** da aba Membros | — |

O botão **Enviar convites** dispara a `invitationsStepAction`. **Voltar** leva à etapa Organização, e **Pular por agora**, à etapa Primeira tarefa, sem enviar nada.

- **Os emails** são separados por vírgula ou por linha; os espaços das pontas saem, os vazios caem, e um email repetido, com qualquer caixa, conta uma vez (`parseEmails()`, de `steps/parse-emails.ts`).
- **A ação confere todos antes de convidar qualquer um:** nenhum email, mais de 10 ou um que não tem forma de email (a checagem do diálogo **Convidar**, com até 254 caracteres) viram o erro do campo, sem chamar a API.
- **Depois, convida um por vez,** por `POST /organizations/:organizationId/invitations`, com o papel escolhido, esperando até 30 s por cada um.

| Situação | Resultado |
|---|---|
| Todos convidados | Vai para a etapa Primeira tarefa. |
| A API recusa um email por ele mesmo (`already_member` ou `validation_error`) | Os seguintes continuam. No fim, os recusados ficam no campo, com "Não foi possível convidar: `<emails>`" abaixo dele, e o alerta "Não foi possível convidar", com o motivo da primeira recusa. Os convidados continuam convidados. |
| Outra recusa, como `email_delivery_failed`, ou a API não responde | Os emails seguintes não são enviados e ficam no campo com os recusados: cada um esperaria a mesma falha. |
| 403 `forbidden` | Vai para `/`. |
| 403 `email_unverified` | O alerta com "Confirme seu email para mudar a organização." e o link **Ir para a conta**. |
| Sem sessão, ou 401 | Vai para o login, que volta à etapa. |

- **O alerta do campo inválido** tem o título "Corrija o campo para enviar os convites".
- **As mensagens das recusas** são as das organizações: "Este email já é de um membro da organização", "Não foi possível enviar o convite. Tente de novo.", "Você não tem mais permissão para isso." e "Organização não encontrada".

## Etapa Primeira tarefa

`?step=task`, com o formulário `steps/task-step-form.tsx`.

| Campo | Atributos | Mensagens |
|---|---|---|
| Título | Até 200 caracteres | "Informe o título da tarefa", "Use um título de 1 a 200 caracteres", "Já existe uma tarefa com este título na organização" |

O botão **Criar tarefa** dispara a `taskStepAction`, que cria a tarefa na organização ativa, por `POST /organizations/:organizationId/tasks`, só com o título. **Voltar** leva à etapa Convites, e **Pular por agora**, à lista de tarefas, `/tasks`.

| Situação | Resultado |
|---|---|
| 201 | Vai para a página da tarefa nova, com o aviso "Tarefa `<título>` criada" (`taskCreatedPath()`); veja [Tarefas](tarefas.md). |
| Título vazio ou só de espaços | "Informe o título da tarefa" no campo, sem chamar a API. |
| 409 `task_title_taken` | "Já existe uma tarefa com este título na organização" no campo. |
| 400 `validation_error` | "Use um título de 1 a 200 caracteres" no campo. |
| 403 `email_unverified` | O alerta "Confirme seu email para mudar as tarefas.", com o link **Ir para a conta**. |
| 403 `forbidden` | Vai para `/`. |
| Sem organização ativa, ou com uma a escolher | Vai para `/`. |
| Sem sessão, ou 401 | Vai para o login, que volta à etapa. |
| Outra recusa, ou a API não responde | O alerta "Não foi possível criar a tarefa", com o motivo. |

- **A organização é a ativa,** lida no servidor, e não uma do formulário.
- **O alerta do campo inválido** tem o título "Corrija o campo para criar a tarefa".

## Voltar e Pular por agora

São links com o visual de botão (`StepLinks`, de `steps/step-links.tsx`), abaixo do botão principal: **Voltar**, com a variante `ghost`, à esquerda, e **Pular por agora**, com a variante `outline`, à direita. Funcionam sem JavaScript e não enviam o formulário.

## As regras das etapas

A feature `onboarding` não importa `organizations` nem `tasks`: uma feature não importa outra. Os campos, os limites e as mensagens que as etapas dividem com o formulário do nome da organização, com o diálogo **Convidar** e com a criação de uma tarefa estão copiados em `steps/step-fields.ts`, e `steps/step-fields.spec.ts` confere que as cópias continuam iguais às originais. O que só as etapas têm, como os textos do campo Emails, fica no mesmo arquivo. Ele vai ao navegador: não tem Zod nem nada do servidor.

## O progresso

`readGettingStartedProgress(api, organization)`, de `read-getting-started-progress.api.ts`, faz três leituras ao mesmo tempo, cada uma com 5 s de timeout:

| Leitura | Para quê |
|---|---|
| `GET /organizations/:organizationId` | O número de membros (`memberCount`), que a organização ativa não traz. |
| `GET /organizations/:organizationId/invitations?limit=1` | Se há um convite pendente. |
| `GET /organizations/:organizationId/tasks/counts` | Se há uma tarefa (`all`). |

Devolve as etapas feitas, quantas são (`done`) e a primeira que falta (`next`, `null` com todas feitas), ou `null` quando uma das três leituras não deu certo: quem a chama não mostra nada. A etapa Organização sai do nome da organização ativa, sem chamada.

## Cartão de primeiros passos

O `GettingStartedCard`, de `getting-started-card.tsx`, fica no rodapé do [menu lateral](shell.md#cartão-de-primeiros-passos), acima do menu da conta, dentro de um `<Suspense>` sem fallback. A view é o `GettingStartedCardView`, de `getting-started-card-view.tsx`.

| Situação | O que aparece |
|---|---|
| A conta é `owner` da organização ativa, falta uma etapa e o cartão não foi fechado nela | O cartão. |
| A conta não é `owner`, ou não há organização ativa | Nada, sem chamada à API além das organizações, que o shell já lê. |
| O cartão foi fechado nessa organização, neste navegador | Nada, também sem chamada. |
| Todas as etapas feitas | Nada. |
| A API não responde uma das leituras do progresso | Nada. |
| O menu lateral recolhido | Nada: o cartão some na faixa de ícones. |
| Sem JavaScript | Nada: o cartão chega por streaming. A página `/getting-started` continua funcionando, pelo endereço ou pela confirmação do email. |

O cartão:

| Parte | O que mostra |
|---|---|
| Título | "Primeiros passos" |
| Contagem | "`<N>` de 3", as etapas feitas. |
| Barra | O progresso, na cor primária. Decorativa (`aria-hidden`): a contagem já diz o mesmo. |
| O que falta | "Falta: nomear a organização", "Falta: convidar o time" ou "Falta: criar a primeira tarefa", pela primeira etapa que falta. |
| Fechar | O botão **Fechar primeiros passos**, com o ícone de X, de 28px no computador e 44px no celular. |

- **O cartão inteiro é um link para a primeira etapa que falta.** O nome acessível dele é só "Primeiros passos", e a contagem e o que falta são a descrição (`aria-describedby`): os links da lista vazia de tarefas também dizem o que falta, e o nome precisa estar no texto visível (WCAG 2.5.3).
- **O botão de fechar não cabe dentro do link:** o formulário dele fica sobre o canto do cabeçalho do cartão, onde o link guarda um espaço do tamanho dele.
- **O foco não muda** depois de fechar.

### Fechar o cartão

O botão envia o formulário da Server Action `closeGettingStartedAction`, de `actions.ts`, com o id da organização num campo escondido. A ação lê as organizações da conta e só grava se a conta é `owner` daquela organização; senão, não grava nada. Gravar o cookie renderiza de novo a página e o layout, sem o cartão. O formulário vale antes da hidratação: um envio feito antes de o JavaScript carregar devolve a página sem o cartão. Sem JavaScript, o cartão não aparece.

| Atributo do cookie | Valor |
|---|---|
| Nome | `__Host-Http-getting-started-closed` |
| Valor | Os ids das organizações em que o cartão foi fechado, separados por `.`, os fechados por último no fim. Nada mais: as etapas saem dos dados da organização. |
| Limite | Os últimos 50 ids. O que não é um UUID, como um valor editado à mão, e os repetidos saem ao ler. |
| `Max-Age` | 365 dias: fechar o cartão não depende de uma sessão. |
| Outros | Os do cookie da sessão (`SESSION_COOKIE_OPTIONS`); veja [Sessão](sessao.md). |

- **Fechar vale para uma organização:** o cartão continua aparecendo nas outras de que a conta é `owner`.
- **É uma preferência do navegador:** outro navegador da mesma conta mostra o cartão.

## Sem JavaScript

| Onde | O que funciona |
|---|---|
| A página | As três etapas, com os erros do servidor, **Voltar** e **Pular por agora**. |
| O cartão | Não aparece: chega por streaming, como o menu da conta, e o fallback é vazio. É aceito assim: o resto do app funciona sem ele, e a página continua acessível. |
| A etapa Primeira tarefa | Cria a tarefa e vai para a página dela, que precisa de JavaScript; veja [Tarefas](tarefas.md). |

## Testes

| O quê | Onde |
|---|---|
| As chamadas das três etapas | `src/features/onboarding/steps/rename-organization.api.spec.ts`, `invite.api.spec.ts` e `create-task.api.spec.ts` |
| A leitura dos emails | `src/features/onboarding/steps/parse-emails.spec.ts` |
| As cópias das regras de `organizations` e `tasks` | `src/features/onboarding/steps/step-fields.spec.ts` |
| As ações das três etapas: cada resposta da API e para onde vão | `src/features/onboarding/steps/actions.spec.ts` |
| **Voltar** e **Pular por agora**, e os emails recusados que ficam no campo | `src/features/onboarding/steps/invitations-step-form.spec.tsx` e `task-step-form.spec.tsx` |
| A trilha | `src/features/onboarding/steps/getting-started-steps.spec.tsx` |
| O progresso | `src/features/onboarding/read-getting-started-progress.api.spec.ts` |
| O cartão e a ação de fechá-lo | `src/features/onboarding/getting-started-card-view.spec.tsx` e `actions.spec.ts` |
| O cookie do cartão fechado | `src/lib/session/cookie.spec.ts` |
| A página no navegador: a confirmação do email que leva a ela, com e sem ser `owner`, as três etapas, um erro por formulário, voltar, a etapa que falta e sem JavaScript, com pular | `test/e2e/getting-started.e2e-spec.ts` |
| O cartão no navegador: "1 de 3", sumir com tudo feito, fechar, com e sem recarregar, só na organização fechada e só para o `owner` | `test/e2e/getting-started-card.e2e-spec.ts` |
