# Relatório de `09-web-seguranca`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 1, commit `4acc97adb5cd18da6d110c3728a4b56ba9bd5a8d`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-31 | Trocar a senha pelo web | `apps/web/test/e2e/account-security.e2e-spec.ts`, "CA-31 (005-conta-redesign): changes the password through the web" | atendido | `evidence/CA-31.md` |
| CA-32 | A senha atual errada no web | `apps/web/test/e2e/account-security.e2e-spec.ts`, "CA-32 (005-conta-redesign): the wrong current password on the web" | atendido | `evidence/CA-32.md` |
| CA-33 | As sessões na aba Segurança | `apps/web/test/e2e/account-security.e2e-spec.ts`, "CA-33 (005-conta-redesign): the sessions in the tab Security" | atendido | `evidence/CA-33.md` |
| CA-34 | Encerrar uma sessão pelo web | `apps/web/test/e2e/account-security.e2e-spec.ts`, "CA-34 (005-conta-redesign): ends a session through the web" | atendido | `evidence/CA-34.md` |
| CA-35 | Encerrar as outras pelo web | `apps/web/test/e2e/account-security.e2e-spec.ts`, "CA-35 (005-conta-redesign): ends the other sessions through the web" | atendido | `evidence/CA-35.md` |
| CA-39 | A área da conta sem JavaScript | `apps/web/test/e2e/account-security.e2e-spec.ts`, "without JavaScript › CA-39 (005-conta-redesign): the area of the account without JavaScript" | atendido | `evidence/CA-39.md` |

Cada `evidence/CA-NN.md` tem:
- **Execução 1:** o teste do cenário, isolado, contra a API falsa.
- **Execuções seguintes:** o cenário contra a pilha real (API NestJS com PostgreSQL e Mailpit, web do build de produção), por um script do verificador, fora do repositório.

Duas execuções da pilha real falharam por causa do script, e não do código:
- CA-31, execução 2: o nome do cookie estava errado no script.
- CA-39, execução 2: o 429 do limite de logins da API real.

As duas passaram na execução 3. Ver `reviews/round-01.md`.

## Checks

| Comando | Saída |
|---|---|
| `pnpm exec turbo run lint check-types lint:arch --force` | 0 |
| `pnpm exec prettier --check .` | 0 |
| `pnpm lint` | 0 |
| `rm -rf apps/web/.next && pnpm exec turbo run build --force` | 0 |
| `pnpm build` | 0 |
| `pnpm test` | 0 (web 925, API 181) |
| `pnpm test:int` | 0 (101) |
| `E2E_WEB_PORT=3929 E2E_FAKE_API_PORT=4929 pnpm test:e2e --env-mode=loose` | 0 (API 272, web 403) |

## Desvios do contrato ou do plano

- **Botões dos diálogos.** O código usa **Voltar** e **Encerrar sessão** / **Encerrar as outras**, os da tabela do plano aprovada na Q-09-001. Os quadros `406:12899` e `406:12992` trazem **Cancelar** e **Encerrar** / **Encerrar as outras**. A tabela dizia que o botão de confirmar era "o do quadro", e o do quadro de Encerrar é "Encerrar". Os textos foram aprovados, mas o quadro e o código divergem.
- **Refatorações sem mudança de comportamento, fora da lista de arquivos do plano:**
  - `issuedSessionOf()` em `src/lib/api/session-cookie.ts`, usado pelo `openSession()` de `src/lib/session/sign-in.ts` e pela troca de senha.
  - `signInWithoutJavaScript` passou de `organization-detail.e2e-spec.ts` para `support.ts`, sem mudar de corpo.
- **`AccountSessions` trata o 401 da lista** indo a `/session/end`. O plano só previa o texto de lista indisponível.
- **O atributo `maxLength` da senha atual é 1024**, como no login; o plano não o fixava.

## Observações de convenção

Nenhuma violação das convenções do `context.md` (`apps/web`) nem das do plano. Detalhe em `reviews/round-01.md`.

## Pendências

- **Botões dos diálogos:** levar a divergência ao usuário na integração. Ou o quadro passa a dizer **Voltar** e **Encerrar sessão**, ou o código volta a **Cancelar** e **Encerrar**. A `10-web-zona-de-perigo` deve seguir a mesma escolha.
- **Chromium headless na pilha real:** o user agent dele (`HeadlessChrome/`) não é reconhecido pela API (`apps/api/src/account/user-agent.ts`) e aparece como "Dispositivo desconhecido". É da `04-api-sessoes`; vale saber num script de evidência da integração.

## Rodadas

1. **Rodada 01:** os seis cenários atendidos e os checks todos com saída 0. Nenhuma correção pedida.
