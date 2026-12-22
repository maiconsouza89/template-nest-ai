# Relatório de `09-primeiros-passos`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `e30fb4fe19a4ea2e3b01f17272f4812eb342fccd`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-55 | Confirmar o email leva aos primeiros passos | `apps/web/test/e2e/getting-started.e2e-spec.ts`: "CA-55: confirming the email goes to the step Organização…" | atendido | `evidence/CA-55.md` |
| CA-56 | Confirmar o email sem ser owner | `apps/web/test/e2e/getting-started.e2e-spec.ts`: "CA-56: confirming the email of a member goes to the account…" | atendido | `evidence/CA-56.md` |
| CA-57 | Etapa Organização | `apps/web/test/e2e/getting-started.e2e-spec.ts`: "CA-57: the step Organização renames it…" | atendido | `evidence/CA-57.md` |
| CA-58 | Etapa Organização com o nome vazio | `apps/web/test/e2e/getting-started.e2e-spec.ts`: "CA-58: the step Organização with the name empty…" e, sem JavaScript, "CA-58: the name empty shows the error of the server" | atendido | `evidence/CA-58.md` |
| CA-59 | Etapa Convites com dois emails | `apps/web/test/e2e/getting-started.e2e-spec.ts`: "CA-59: the step Convites invites two emails…" | atendido | `evidence/CA-59.md` |
| CA-60 | Etapa Convites com um email inválido | `apps/web/test/e2e/getting-started.e2e-spec.ts`: "CA-60: the step Convites with an invalid email…" e, sem JavaScript, "CA-60: an invalid email shows the error of the server" | atendido | `evidence/CA-60.md` |
| CA-61 | Etapa Convites com mais de 10 emails | `apps/web/test/e2e/getting-started.e2e-spec.ts`: "CA-61: the step Convites with more than 10 emails…" | atendido | `evidence/CA-61.md` |
| CA-62 | Pular os convites | `apps/web/test/e2e/getting-started.e2e-spec.ts`: "CA-62: skipping the invitations…" | atendido | `evidence/CA-62.md` |
| CA-63 | Etapa Primeira tarefa | `apps/web/test/e2e/getting-started.e2e-spec.ts`: "CA-63: the step Primeira tarefa creates it…" | atendido | `evidence/CA-63.md` |
| CA-64 | Pular a primeira tarefa | `apps/web/test/e2e/getting-started.e2e-spec.ts`: "CA-64: skipping the first task opens the tasks" | atendido | `evidence/CA-64.md` |
| CA-65 | Primeiros passos sem JavaScript | `apps/web/test/e2e/getting-started.e2e-spec.ts`: "CA-65: the three steps work…" (sem JavaScript) | atendido | `evidence/CA-65.md` |
| CA-66 | Voltar à etapa anterior | `apps/web/test/e2e/getting-started.e2e-spec.ts`: "CA-66: Voltar goes to the step before…" | atendido | `evidence/CA-66.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Rodados pelo verificador na worktree, com `apps/web/.next` apagado, o Turborepo forçado, `E2E_WEB_PORT=3939` e `E2E_FAKE_API_PORT=4939`:

| Check | Resultado |
|---|---|
| `pnpm exec turbo run lint check-types lint:arch --force` | 0, 6 tarefas, 0 do cache |
| `pnpm exec prettier --check .` | 0 |
| `pnpm lint` | 0 |
| `pnpm exec turbo run build --force` | 0 |
| `pnpm exec turbo run test --force` | 0: API 223, web 1118 testes |
| `pnpm test:int` | 0: 108 testes |
| `pnpm test:e2e` | 0: API 309, web 521 testes |

Cada cenário também foi exercitado fora da suíte, contra o web do build de produção e a API falsa, por um script Playwright próprio (segunda execução de cada `evidence/CA-NN.md`), com capturas em 1440 e 390 em `evidence/`.

## Desvios do contrato ou do plano

Do contrato, nenhum. Do plano, um que não muda comportamento: Voltar e Pular por agora são `<Link>` com `buttonVariants` (`steps/step-links.tsx`), e não `Button` com `nativeButton={false}` e `render={<Link/>}`. Continuam links, funcionam sem JavaScript e não enviam o formulário. "Corrija o campo para enviar os convites", o resumo do alerta da etapa Convites, não está na tabela de Textos sem fonte do plano, porque vem do frame aprovado `463:21938`.

## Observações de convenção

- O e2e do CA-59 usa o papel padrão (Membro) e não escolhe na lista. O exercício por fora mostrou que a escolha chega ao servidor (Administrador vira `admin`). Um teste que escolha Administrador deixaria isso coberto na suíte.
- O e2e do CA-56 afirma `/account` e o texto "Email confirmado", não o `?notice=email-verified`, que o toast tira da URL. O redirect com o aviso foi conferido por fora (`x-action-redirect`).
- A segunda linha do comentário do topo de `apps/web/src/lib/navigation.ts` passou de 80 colunas. O Prettier não quebra comentários.
- `organizationStepAction` recebe a organização por um campo oculto, e `taskStepAction` lê a organização ativa. A API confere a permissão nas duas.

## Pendências

- Fase `integrate`: documentar `/getting-started` como terceira rota bloqueante (`docs/web/reference/arquitetura.md` e `apps/web/AGENTS.md`, "hoje, só a área da organização"), a página dos primeiros passos e a confirmação do email que leva a ela (`docs/web/reference/paginas-de-conta.md`, Verificar o email), mais `docs/CHANGELOG.md` e `docs/glossario.md`.
- Sem JavaScript, o aviso "Tarefa … criada" vai na URL da tarefa, mas a página da tarefa pede JavaScript hoje (Q-021, item 3). O comportamento é o de antes, e o CA-65 não pede o aviso.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

Uma rodada: o commit `e30fb4fe` foi aceito na rodada 01, sem correções.
