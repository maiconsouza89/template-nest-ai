# Rodada 01 de 09-primeiros-passos

## Veredito

- CA-55: atendido
- CA-56: atendido
- CA-57: atendido
- CA-58: atendido
- CA-59: atendido
- CA-60: atendido
- CA-61: atendido
- CA-62: atendido
- CA-63: atendido
- CA-64: atendido
- CA-65: atendido
- CA-66: atendido

## Achados

Nenhum. Commit avaliado: `e30fb4fe19a4ea2e3b01f17272f4812eb342fccd`, ainda o `HEAD`.

O que foi conferido:

1. **Testes dos cenários.** `apps/web/test/e2e/getting-started.e2e-spec.ts` tem um teste por cenário, com o ID no nome. Cada um exercita o Dado / Quando / Então e afirma o resultado pela API falsa: o nome lido da API (CA-57, CA-58, CA-65, CA-66), `invitationsOf()` com email e papel (CA-59 a CA-62), `emailsTo(..., 'invitation')` vazio (CA-60), `readTasks()` com a organização (CA-63 a CA-65). CA-58 e CA-60 também rodam sem JavaScript, para o erro do servidor. Rodei cada um isolado (`playwright test … -g 'CA-NN:'`, portas 3939/4939), e todos passaram (`evidence/CA-NN.md`, primeira execução).
2. **Por fora do teste.** Subi o web do build de produção (standalone, porta 3998) contra a API falsa (4998) e percorri cada cenário com um script Playwright próprio, fora da suíte (`/tmp/claude-1000/s/995038686042/scratchpad/exercise/exercise.mjs`, segunda execução de cada `evidence/CA-NN.md`). Além do que o e2e cobre:
   - CA-56: o redirect da Server Action é `/account?notice=email-verified` (cabeçalho `x-action-redirect`), e não passa pelos primeiros passos.
   - CA-59: escolhendo na lista primeiro "Administrador" e depois "Membro", saem dois convites como `member`; um terceiro envio com "Administrador" sai como `admin`. Ou seja, o campo Papel chega ao servidor (o e2e só usa o padrão).
   - CA-58, CA-60 e CA-61: o erro está no `aria-describedby` do campo; o CA-61 também com os 11 emails separados por linha.
   - CA-65: sem JavaScript, a URL final é `/tasks/<id>?notice=task-created&title=…`. A página da tarefa pede JavaScript hoje (Q-021, item 3), então o aviso não aparece nela sem JavaScript. O cenário não pede isso.
   - Capturas anexadas em `evidence/` (1440 e 390): a tela bate com o frame `463:21938` (textos, trilha, botões de 44px), e em 390 aparecem só os marcadores e o nome da etapa atual.
3. **Contrato.** `GET /getting-started` sem `step` ou com um valor fora da lista vai à primeira etapa que falta; `organization` quando nada falta (e2e "where the page goes"). A página fica fora do shell, no `AuthFrame brand={false}`, e quem não é `owner` vai para `/`. `readGettingStartedProgress(api, { id, name })` devolve `{ steps, done, next }` com as regras do contrato, e `null` com a API recusando ou fora do ar. O exemplo do contrato dá `{ organization: true, invitations: false, task: false }, done: 1, next: 'invitations'` (`read-getting-started-progress.api.spec.ts`, 8 testes, passando).
4. **Limites.**
   - Nenhum teste existente foi tirado, pulado ou enfraquecido. Em `sign-up.e2e-spec.ts`, "the click confirms it, and goes to the account" passou a pôr Carla como `member` da Acme antes de confirmar, e os três testes que esperavam `/account` passaram a esperar `/getting-started?step=organization`. As duas mudanças são do plano (passo 8).
   - A refatoração de `listAsAna` em `support.ts` mantém o comportamento.
   - A API e o `openapi.json` não mudaram.
   - Os textos novos estão na tabela "Textos sem fonte" do plano, exceto dois: "Corrija o campo para enviar os convites", que vem do frame `463:21938`, e "Ir para a conta", que já existe no web.
   - A rota bloqueante está em Ações ⚠️ previstas.
5. **Convenções.**
   - `instant = false`, `connection()` antes da leitura, todo `redirect()` em `<Suspense>` sem fallback (`GoTo`), e os formulários fora de `<Suspense>`.
   - `gettingStartedPath` está em `lib/navigation.ts`.
   - `onboarding` não importa `organizations`, `tasks` nem `auth` (`lint:arch` passou); só `step-fields.spec.ts` importa, como o plano prevê.
   - Os `*.api.ts` têm `server-only`. O convite usa timeout de 30 s. O papel vem de `ActiveOrganization.role === 'owner'`. Os axe do e2e passam sem violações.
6. **Checks**, rodados por mim na worktree, com `apps/web/.next` apagado e o Turborepo forçado (`E2E_WEB_PORT=3939`, `E2E_FAKE_API_PORT=4939`):

   | Check | Resultado |
   |---|---|
   | `turbo run lint check-types lint:arch --force` | 0, 6 tarefas, 0 do cache |
   | `prettier --check .` | 0 |
   | `pnpm lint` | 0 |
   | `turbo run build --force` | 0 |
   | `turbo run test --force` | 0: API 223, web 1118 testes |
   | `pnpm test:int` | 0: 108 testes |
   | `pnpm test:e2e` | 0: API 309, web 521 testes |

## Observações de convenção

- O plano (Convenções) descreve Voltar e Pular como `Button` com `nativeButton={false}` e `render={<Link/>}`. `step-links.tsx` usa `<Link>` com `buttonVariants`, a forma que o próprio `task-list-view.tsx` e outras telas do web usam. O que a regra pede vale: são links, funcionam sem JavaScript e não enviam o formulário. Não reprova.
- No CA-59, o e2e não escolhe "Membro" na lista: usa o padrão do campo. O exercício por fora mostrou que a escolha chega ao servidor. Um teste que escolha "Administrador" deixaria isso coberto na suíte.
- O teste do CA-56 afirma `/account` e o texto "Email confirmado", não o `?notice=email-verified`, que o toast tira da URL. O redirect com o aviso foi conferido por fora (cabeçalho `x-action-redirect`).
- Em `lib/navigation.ts`, a segunda linha do comentário do topo passou de 80 colunas depois da edição. O Prettier não quebra comentários, e o lint passa.
- `organizationStepAction` lê o `organizationId` de um campo oculto do formulário, enquanto `taskStepAction` usa a organização ativa. A API confere a permissão, então não há falha, mas as duas ações seguem caminhos diferentes.
- A documentação (`docs/`, `apps/web/AGENTS.md` sobre a terceira rota bloqueante) fica para a fase `integrate`, como diz o plano.
