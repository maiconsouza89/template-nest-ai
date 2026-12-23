# Plano de 07-limpar-autenticacao

## Desenho

- **E2E da área** (só estes mudam): `apps/web/test/e2e/auth.e2e-spec.ts`, `auth-layout`, `auth-links`, `sign-up`, `sign-up-from-invitation`, `password-reset`, `password-visibility`, `session`, `getting-started` e `getting-started-card`. Pelo `playwright test --list`, são 155 testes hoje.
- **Vitest da área**: `apps/web/src/features/auth/` e `apps/web/src/features/onboarding/`, só arquivos `*.spec.ts(x)`. Faltam, e esta task cria (CA-21), um `actions.spec.ts` ao lado de cada `actions.ts`: `auth/login/` (`login`), `auth/user-menu/` (`logout`), `auth/register/` (`register`, `registerFromInvitation`), `auth/password-reset/` (`requestPasswordReset`, `resetPassword`), `auth/email-verification/` (`verifyEmail`, `resendEmailVerification`) e `onboarding/steps/` (`organizationStepAction`, `invitationsStepAction`, `taskStepAction`). `onboarding/actions.spec.ts` já existe.
- **`apps/web/test/e2e/support.ts`**: saem só as quatro funções que as limpezas anteriores deixaram sem uso, `setSystemRole`, `endSessionBehind`, `limitInvitationPreviews` e `limitNextOrganizationCreation`, e as que esta task deixar sem uso. Confira com `grep` em `apps/web/test/` antes de tirar cada uma; o resto do arquivo não muda. A lista de `docs/web/reference/testes.md` (hoje na linha 115) perde os mesmos nomes.
- **Regra que decide**: `docs/web/reference/testes.md`, seção "O que vai em cada camada".
- **Leituras do axe**: `tasks/03-regra-e-varreduras/evidence/axe-inventory-after.md`, na pasta da spec; o dono vale por combinação, e nenhuma leitura sai nesta task.
- **Provas de outras limpezas que moram nesta área e ficam**: em `session.e2e-spec.ts`, "a session the API ended sends a closed page to the login…" (prova de `tasks/04-limpar-conta/evidence/removed.md`). Antes de tirar qualquer teste, procure o nome dele na coluna "Prova que fica" dos `removed.md` das tasks `04`, `05` e `06`: o que aparece ali fica.
- **O `next` do login**: "a closed route goes to the login and comes back afterwards", de `auth.e2e-spec.ts`, não falha quando o login ignora o `next` (achado da `06-limpar-tarefas`: ele volta ao destino padrão). A prova dessa regra é o teste de `tasks-list.e2e-spec.ts`, de outra área; não conte com o teste de `auth` para ela.
- **Evidências**, em `evidence/` da task: `inventory.md`, `removed.md` e `breaks/<n>.txt`.
- **Ambiente**: o e2e do web roda com `E2E_WEB_PORT=3970 E2E_FAKE_API_PORT=4970` e os 3 workers padrão (esta task roda sozinha). Arquivos temporários só em `/tmp/claude-1000/s/740548813181/scratchpad/tasks07/`. Antes do primeiro e2e, apague `apps/web/.next`.

## Passos

1. **Inventário.** Em `evidence/inventory.md`, uma linha por teste da área: arquivo, nome, a regra que ele prova em uma frase, e a classe pela regra das camadas: **fica** (caminho feliz de uma ação; o erro escolhido do formulário; foco, teclado, layout, acessibilidade, sem JavaScript; Server Component assíncrono) ou **candidato a sair** (outra mensagem de erro da API, outra validação, redirecionamento ou aviso que a Server Action decide; ou a mesma regra já provada por outro e2e). Para cada candidato, a prova que fica, com arquivo e nome. Cada formulário mantém um erro no e2e: diga qual. Os testes de login, cadastro, sessão e escolha de organização que ficam continuam pela tela, com `signInWithForm()` (contrato da `02-login-e-workers`).
2. **CA-21, antes de tirar qualquer e2e.** Crie os `actions.spec.ts` do Desenho, no molde de `apps/web/src/features/account/password/actions.spec.ts` e de `apps/web/src/features/invitations/actions.spec.ts` (mesmos mocks de `next/navigation`, `next/headers` e do cliente da API). Cada `describe` leva `CA-21` no nome. Para cada ação: um teste do sucesso (o que grava, para onde redireciona, com que aviso) e um para cada recusa da API que o código trata, lendo os ramos do `actions.ts`; cada ramo ganha um teste. `pnpm --filter web test` passa.
3. **Fechar as provas que faltam.** Para um candidato sem prova no Vitest, escreva o caso no spec que cobre aquela ação ou aquele componente. Se a regra só pode ser provada no navegador, o teste volta para **fica**. Nenhum e2e sai sem prova: isso seria uma ação ⚠️ que este plano não prevê.
4. **A quebra de cada candidato.** Um por vez: quebre a regra no código de `apps/web/src/` (não num teste), rode a prova que fica e guarde o diff e a saída da falha em `evidence/breaks/<n>.txt`; desfaça com `git checkout -- <arquivo>`. Se a prova não falha, corrija a prova ou devolva o e2e para **fica**. Ao fim, `git status --short -- apps/web/src` só mostra arquivos `*.spec.*`.
5. **Retirar.** Apague os e2e candidatos. Um teste que prova várias regras perde só os passos das regras retiradas; uma função de apoio que ficou sem uso sai, do arquivo do teste ou do `support.ts` (Desenho). Um teste que fica com o ID de um cenário antigo (`CA-xx`) mantém o ID no nome. Nenhuma asserção dos que ficam é afrouxada, nenhum `skip`, nenhum retry.
6. **A tabela.** `evidence/removed.md`, no formato de `breakdown.md`, Decisões transversais, com o total da área antes e depois pelo `--list`. É a prova do CA-20: não há teste com o ID no nome.
7. **Documentação.** Em `docs/web/reference/testes.md`: os `actions.spec.ts` novos na tabela "Hoje têm" e a lista das funções do `support.ts`. Uma entrada em `docs/CHANGELOG.md`. Corrija em `docs/web/` qualquer frase que cite um teste ou uma função retirados.
8. **Fluxo de entrega e checks** (`AGENTS.md`): `/simplify`, `/code-review`, depois `pnpm lint`, `pnpm lint:docs`, `pnpm build`, `pnpm test`, `pnpm test:int` e `pnpm test:e2e`. No retorno: o total de e2e da área e da suíte antes e depois, e o tempo da suíte do web com 3 workers.
9. **CA-22, do orquestrador, depois do retorno**: push, pull request em rascunho com a tabela no corpo, e 3 execuções do CI do mesmo commit, uma por vez. A mediana é comparada com 5 min e com a da entrega anterior. Se passar de 5 min, a task não muda os shards nem os testes para chegar lá: o orquestrador leva ao usuário os tempos de cada job (`task.md`, Limites).

## Convenções

- Uma regra, uma prova, e o que fica em cada camada: `docs/web/reference/testes.md`, "O que vai em cada camada".
- Antes de remover um e2e, apontar o teste que fica e mostrar que ele falha com a regra quebrada; registrar a tabela: `spec.md`, Limites.
- O `actions.spec.ts` fica ao lado do `actions.ts`, no projeto `node` do Vitest: `docs/web/reference/testes.md`, parágrafo sobre o `actions.spec.ts`.
- `signIn()` é o atalho e `signInWithForm()` é o formulário: `docs/web/reference/testes.md` e o contrato da `02-login-e-workers`.

## Ações ⚠️ previstas

Nenhuma. O código de `apps/web/src/` que não é teste termina igual ao que começou; nenhuma dependência entra; nenhum e2e sai sem outra prova; o número de shards e a divisão não mudam.
