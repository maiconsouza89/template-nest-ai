# Rodada 01 de 03-api-senha

## Veredito

- CA-06: atendido
- CA-07: atendido
- CA-08: atendido
- CA-09: atendido

## Achados

Nenhum. Conferido no commit `6528d16`:

- **Cenários.** Cada um tem o seu teste em `apps/api/test/account-password.e2e-spec.ts`, com o ID no nome, e afirma o Dado / Quando / Então inteiro:
  - CA-06: duas sessões, 204 sem corpo, cookie novo diferente do antigo, a sessão nova responde 200 e a antiga da A e a da B respondem 401, o login com a nova senha passa e com a antiga não.
  - CA-07: o email "Sua senha foi alterada" chega para a conta, com o texto da redefinição.
  - CA-08: 422 `/problems/invalid_password` com o corpo do contrato, sem `Set-Cookie` e sem email; A e B continuam e o login com a senha de antes passa.
  - CA-09: num app com o `ThrottlerGuard` de verdade, as 10 primeiras chamadas vêm alternando dois `X-Forwarded-For` e a 11ª recebe 429 com `Retry-After`. Se a contagem fosse por IP, cada endereço teria só 5 chamadas e o teste falharia, então ele separa os dois casos.
- **Por fora do teste.** Rodei os quatro cenários contra a API do build (`dist/main.js`), com um PostgreSQL novo em container e o Mailpit do compose. O script está em `evidence/support/exercise-real-api.sh`, e cada cenário tem a execução 2 do seu `evidence/CA-NN.md`. O 422 da API real tem os campos do exemplo do contrato: `title`, `instance` e `requestId`. O 429 veio com `Retry-After: 60`.
- **Contrato.** `pnpm generate` não muda o `openapi.json` nem o `schema.d.ts`: o gerado bate com o commitado. O `test/openapi.e2e-spec.ts` passa. Os outros casos da tabela têm teste e passam: 400 para a senha curta, a longa e cada campo ausente; 401 sem sessão; a nova igual à atual (Q-006); a conta sem email verificado (Q-003). A API falsa do web tem a rota, com o comentário `(03-api-senha)` no topo.
- **Limites.** Nenhum teste saiu nem afirma menos. Em `auth.e2e-spec.ts`, só o helper `cookieOf` mudou de lugar, para `create-test-app.ts`. Não entrou dependência nova, a forma das rotas que já existiam não mudou e o cadastro, o nome e as sessões ficaram fora do diff. Não há ação ⚠️.
- **Checks**, todos rodados por mim nesta worktree, com o cache do Turborepo ignorado em lint, build e test e com as portas 3923 e 4923:
  - `pnpm lint`: saída 0;
  - `pnpm build`: saída 0;
  - `pnpm test`: saída 0, com 141 testes na API e 836 no web;
  - `pnpm test:int`: saída 0, com 91 testes;
  - `pnpm test:e2e`: saída 0, com 233 testes na API e 354 no web.

## Observações de convenção

- **O `newPasswordSchema` mudou para `auth.mapper.ts`.** O plano dizia "um arquivo público de `auth`", e o mapper é um deles pela regra do dependency-cruiser. Mas a convenção põe no mapper o schema da *resposta*, e este é de entrada. Não reprova. Na `integrate`, vale avaliar um lugar mais natural, ou registrar o caso.
- **Duas diferenças em relação ao plano, e as duas melhoram a troca:**
  - A senha é gravada por `replacePasswordHash`, uma escrita condicional sobre o hash conferido, com `returning()` e um `int-spec` de corrida, e não por `setPasswordHash`. Isso segue a convenção "update condicional com `returning()`".
  - O aviso "senha alterada" sai logo depois da gravação, antes de a sessão rotacionar, e não depois do `revokeAll`. Assim o email sai mesmo se a rotação falhar, o que o comentário do código explica.
- **O `InvalidPasswordError` fica em `auth/auth.errors.ts`, como o plano decidiu.** O `task.md` diz que a feature `account` é criada "com o erro `invalid_password`", e a escolha do plano deixa a `05-api-exclusao` usá-lo sem depender de `account`.
- **O `AccountModule` importa só o `AuthModule`.** O plano citava também o `UsersModule`, que hoje não faz falta.
- **Ficam para a `integrate`, como o plano previu:** o catálogo (`invalid_password`), o limite de 10 por minuto em `pipeline-http.md`, a troca de senha em `autenticacao.md` e o documento da feature `account`.
