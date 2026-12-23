# Rodada 01 de 07-limpar-autenticacao

## Veredito

- CA-20: não atendido
- CA-21: parcial
- CA-22: atendido

## Achados

### 1. CA-20: uma regra perdeu a prova, e o e2e que a provava saiu

O e2e retirado `sign-up-from-invitation`, "an invitation cancelled while the form is filled creates no account", provava duas regras. A tabela `removed.md` só registra a primeira (o convite cancelado não cria a conta). A segunda estava comentada no teste, "The refusal of the server keeps the name", e era a asserção `await expect(accountName(page)).toHaveValue('Edu Lima')`: depois de uma recusa da API, o formulário do cadastro a convite continua com o nome digitado.

- **Esperado:** pelo CA-20 e pelos Limites da spec ("⚠️ Pergunte antes: tirar um e2e cuja regra não tem outra prova"), a regra continua com uma prova que falha quando ela é quebrada.
- **Observado:** tirei `defaultValue={state.values.name}` do campo Nome em `apps/web/src/features/auth/register/invitation-register-form.tsx`. Os 1410 testes unitários do web passam, e também os quatro e2e que abrem esse formulário (`sign-up-from-invitation`, `auth-layout`, `account-a11y` e `password-visibility`). Com a mesma quebra, o e2e retirado, trazido de `b9f91c75`, falha: esperava "Edu Lima" e recebeu "".
- **Por que as provas apontadas não bastam:** `auth/register/actions.spec.ts` confere que a ação devolve `values: { name }`, mas não que o formulário o usa. O e2e "tells an email that already has an account, keeping all but the password" é de outro formulário, o `register-form.tsx`.
- **Correção:** um caso em `auth/register/invitation-register-form.spec.tsx`, com a ação devolvendo `{ values: { name: 'Edu Lima' }, formError: '…' }`, que confira o valor do campo Nome depois do envio. Testei esse caso num clone: passa no commit avaliado e, sem o `defaultValue`, falha com `expected '' to be 'Edu Lima'`. Guarde a quebra em `breaks/` e acrescente a regra e a prova à linha do teste em `removed.md` e no corpo do PR #114.
- **Evidência:** `evidence/CA-20.md`, a execução de `gaps.py … CA-20`, com saída 1.

O resto do CA-20 confere. Os 55 testes retirados do código são os 55 da tabela, e a tabela do PR é igual à do `removed.md`. Refiz todas as quebras num clone, e cada prova apontada falhou com a sua. Nenhum teste retirado era prova de `04`, `05` ou `06`.

### 2. CA-21: três recusas da API que as ações dos primeiros passos tratam não têm teste

- **Esperado:** o CA-21 pede "o sucesso e cada recusa da API dessas ações", e o passo 2 do plano, um teste "para cada recusa da API que o código trata, lendo os ramos do `actions.ts`; cada ramo ganha um teste".
- **Observado:** em `apps/web/src/features/onboarding/steps/`, cada quebra abaixo deixa os 1410 testes unitários do web verdes:

| Ação | Recusa sem teste | Quebra que ninguém percebe |
|---|---|---|
| `invitationsStepAction` | O 400 `validation_error` de um email: ele fica no campo, e os seguintes são convidados | Tirar `\|\| code === 'validation_error'` de `isOfTheEmail()` |
| `taskStepAction` | O 401 na própria criação da tarefa, com a organização ativa já lida: vai ao login, de volta à etapa | Tirar `await leaveOnRefusal('task', answer)` |
| `organizationStepAction` e `invitationsStepAction` | O 404 `organization_not_found`: "Organização não encontrada" | Tirar a chave de `ORGANIZATION_STEP_PROBLEMS`, em `step-fields.ts` |

- **Sobre a segunda linha:** o teste "drops the cookie of a session the API refused…" da etapa `task` passa pela leitura da organização ativa, e nunca chega à recusa do `POST`.
- **Correção:** quatro casos em `onboarding/steps/actions.spec.ts`. Escrevi os quatro num clone, sem mudar `src/`: passam no commit avaliado, e cada um falha com a sua quebra.
  - 404 ao renomear e 404 ao convidar: entrar com `bia@example.com`, que não é membro da Acme, e enviar o id da Acme. A API falsa já responde 404. O `formError` é "Organização não encontrada", e, em Convites, os emails ficam no campo.
  - 400 ao convidar `a@example.com, b@example.com`: um `vi.spyOn(globalThis, 'fetch')` que responde `problem('validation_error', [{ path: 'email', … }])` ao primeiro `POST` em `/invitations` e deixa passar o resto. Só `a@example.com` fica no campo.
  - 401 ao criar a tarefa: o mesmo spy, no `POST` em `/tasks`. O `redirect` é `loginPath(gettingStartedPath('task'))`.
- **Evidência:** `evidence/CA-21.md`, a execução de `gaps.py … CA-21`, com saída 1.

O resto do CA-21 confere: os seis `actions.spec.ts` existem, levam `CA-21` no `describe` e passam, contra a API falsa e com a sessão de verdade. Quebrei 37 pontos dos seis `actions.ts`, e 34 fizeram um teste falhar. Os três que sobraram são as duas primeiras linhas da tabela e a primeira observação abaixo.

### 3. Conferidos sem falha

- **CA-22:** as três tentativas do run 51290722716, no commit `81d9eb8d`, duraram 264, 295 e 296 s, todas com sucesso: mediana de 4 min 55 s. Os quatro shards rodaram 130, 106, 111 e 112 testes, 459 no total, sem teste instável nem pulado e sem cache do Turborepo.
- **Contrato:** a task não tem contrato.
- **Limites:** o diff só toca testes, documentação e `.mass-spec/`. Não há `skip`, retry nem asserção afrouxada nos testes que ficam, e nada muda nos shards. As cinco funções que saíram do `support.ts` não têm mais uso. A exceção é o achado 1.
- **Checks**, rodados sem o cache do Turborepo, todos com saída 0: `pnpm lint`, `pnpm lint:docs`, `pnpm build`, `pnpm test` (223 da API e 1410 do web), `pnpm test:int` (108) e `pnpm test:e2e` (309 da API e 459 do web, com 3 workers).

## Observações de convenção

- Nenhum teste prova que `invitationsStepAction` mostra o motivo da primeira recusa, e não o da última: trocar `problem ??= answer.problem` por `problem = answer.problem` deixa a suíte verde. Um caso com duas recusas diferentes resolve.
- A folga do CA-22 é de 4 a 5 s em duas das três medidas. A `08-jornadas` acrescenta um job e tem a mesma meta de 5 min (CA-27).
- A numeração de `evidence/breaks/` pula o `56`. Nenhuma linha da tabela o cita.
