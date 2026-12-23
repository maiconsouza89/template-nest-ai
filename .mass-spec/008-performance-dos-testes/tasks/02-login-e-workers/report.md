# Relatório de `02-login-e-workers`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `d79f0fd5358021f2e348146d2c31d46300dabed6`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-06 | Começar um teste já autenticado | `apps/web/test/e2e/sign-in-shortcut.e2e-spec.ts`: "CA-06 …"; e uma sonda do verificador | atendido | `evidence/CA-06.md` |
| CA-07 | Entrar com uma conta de várias organizações | `apps/web/test/e2e/sign-in-shortcut.e2e-spec.ts`: "CA-07 …"; e uma sonda do verificador | atendido | `evidence/CA-07.md` |
| CA-08 | Continuar provando o login pelo formulário | Execução da suíte com o login quebrado (`evidence/support/broken_login.sh`) | atendido | `evidence/CA-08.md` |
| CA-09 | Rodar o e2e do web com três workers na máquina local | Execução da suíte com os valores padrão (`evidence/support/e2e_ports.py`) | atendido | `evidence/CA-09.md` |
| CA-10 | Ajustar os workers e as portas | Duas execuções ao mesmo tempo, em duas worktrees (`evidence/support/two_worktrees.sh`) | atendido | `evidence/CA-10.md` |

## Checks

Rodados pelo verificador na worktree da task, no commit `d79f0fd5`. O lint, o build e os unitários rodaram também com `--force`, sem nada do cache:

| Check | Resultado |
|---|---|
| `pnpm lint` | passou |
| `pnpm lint:docs` | passou |
| `pnpm build` | passou |
| `pnpm test` | passou: API 223, web 1211 |
| `pnpm test:int` | passou: 108 |
| `pnpm test:e2e` | passou: API 309, web 606 com 3 workers |
| `CI=true pnpm exec turbo run test:e2e --filter=web -- --shard=1/4` | passou: 156, com 1 worker |

### Tempo da suíte do web

| Execução | Workers | Tempo | Quem mediu |
|---|---|---|---|
| Valores padrão | 3 | 5,3 min nas execuções 2 e 3 do CA-09, e 5,4 na 1 | Verificador |
| Ao lado de outra execução (CA-10) | 3 | 6,6 min | Verificador |
| Ao lado de outra execução (CA-10) | 1 | 13,4 min | Verificador |
| Sozinha | 1 | 11,8 min | Implementador, no retorno da rodada; não repetido aqui |

### Testes que ficaram no formulário

| Onde | Testes | Motivo |
|---|---|---|
| `session.e2e-spec.ts` | Os 9 que abrem uma sessão com JavaScript | Provam a sessão que o login deixa |
| `auth.e2e-spec.ts` | "shows the account…" e "the IP of the user reaches the API" | Provam o login e o que ele manda à API |
| `active-organization.e2e-spec.ts` | CA-01 | Prova a organização ativa depois do login |
| `account-security.e2e-spec.ts` | "the user agent of the browser reaches the API" | Lê o `User-Agent` do login |
| `sign-up.e2e-spec.ts` | "without a session, tells it and links to the login" | Entra pelo login depois do cadastro |
| `sign-in-shortcut.e2e-spec.ts` | CA-06 | Compara os cookies com os do formulário |
| Arquivos com `fillLogin()` ou `signInWithoutJavaScript()` | Os que já preenchiam o formulário | Não mudaram: diálogo de escolha, `/login?next=`, senha errada e sem JavaScript |

## Desvios do contrato ou do plano

- Contrato: nenhum.
- O atalho abre `/account`, e não `/`. O contrato pede uma rota do shell, e as duas são.
- Os cookies são gravados por `domain` e `path`, e não por `url`: segundo o comentário do código, o Playwright tira o `secure` da URL.
- Os três servidores do web rodam o `prepare:standalone`, e não só o primeiro. O Playwright os sobe um depois do outro.
- `task-edit.e2e-spec.ts` e `getting-started-card.e2e-spec.ts` ganharam uma espera cada, sem mudar asserção. O `task.md` previa mudar um arquivo só se ele precisasse do formulário.

## Observações de convenção

- Dois comentários ainda dizem que o login escolhe a primeira organização, e agora é o atalho: `task-edit.e2e-spec.ts`, linha 176, e `active-organization-switch.e2e-spec.ts`, em `signInToAcmeAndGlobex`.

## Pendências

- Passo 8 do plano: pull request da entrega e três medidas do CI, depois do merge do #106 (Q-02-001). Sem elas, o tempo do CI ainda não foi comparado com a meta, o que o `spec.md` (Limites) pede antes da entrega seguinte.

## Rodadas

Uma rodada, sem correção.
