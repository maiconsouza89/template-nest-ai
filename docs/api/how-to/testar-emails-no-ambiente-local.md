# Testar os emails no ambiente local

Como seguir os links que a aplicação manda por email em desenvolvimento, sem um front end que os receba: confirmar o email de uma conta, redefinir uma senha e aceitar um convite para uma organização. Você lê o token no Mailpit e o manda para a API.

Pré-requisitos: `docker compose up -d`, as migrations aplicadas (`pnpm db:migrate`) e a aplicação rodando (`pnpm start:dev`).

## Ler o token de um email

Os três fluxos usam os mesmos passos para chegar ao token:

1. Abra a caixa de entrada do Mailpit, em `http://localhost:8025`, e o email do fluxo.
2. Copie o valor de `token` do link. O link tem a forma `<URL da página>?token=<token>`, com a URL de `EMAIL_VERIFICATION_URL`, de `PASSWORD_RESET_URL` ou de `ORGANIZATION_INVITATION_URL`; a página para a qual ele aponta não precisa existir.

## Confirmar um email

1. Cadastre a conta. O cadastro envia o email `Confirme o seu email`.

   ```bash
   curl -X POST http://localhost:4000/api/v1/auth/register \
     -H 'Content-Type: application/json' \
     -d '{"name":"Ana Souza","email":"ana@example.com","password":"correct horse battery","organizationName":"Acme"}'
   ```

2. [Leia o token](#ler-o-token-de-um-email) do email.

3. Mande o token para a API:

   ```bash
   curl -X POST http://localhost:4000/api/v1/auth/email/verify \
     -H 'Content-Type: application/json' \
     -d '{"token":"<token>"}'
   ```

   A resposta é 200 com `{"emailVerified":true}`.

4. Confira: faça login e chame `GET /api/v1/users/me` com o cookie da sessão. O campo `emailVerified` vem `true`.

Para pedir outro link, use o cookie da sessão da conta, que o login devolve no header `Set-Cookie` (`curl -i` o mostra). Mande o nome e o valor, até o primeiro `;`:

```bash
curl -X POST http://localhost:4000/api/v1/auth/email/verification \
  -H 'Cookie: __Host-sid=<o valor do cookie>'
```

A resposta é 202 e um email novo chega ao Mailpit. Os links enviados antes deixam de valer.

## Redefinir uma senha

Precisa de uma conta cadastrada.

1. Peça o link:

   ```bash
   curl -i -X POST http://localhost:4000/api/v1/auth/password/forgot \
     -H 'Content-Type: application/json' \
     -d '{"email":"ana@example.com"}'
   ```

   A resposta é 202, com ou sem conta para o email. Se há conta, chega o email `Redefina a sua senha`.

2. [Leia o token](#ler-o-token-de-um-email) do email.

3. Mande o token e a senha nova:

   ```bash
   curl -X POST http://localhost:4000/api/v1/auth/password/reset \
     -H 'Content-Type: application/json' \
     -d '{"token":"<token>","password":"a brand new passphrase"}'
   ```

   A resposta é 200 com `{"passwordReset":true}`.

4. Confira: faça login com a senha nova. A senha antiga responde 401, e as sessões abertas antes deixam de funcionar. No Mailpit chega também o email `Sua senha foi alterada`, sem link.

Com o web rodando, o mesmo fluxo passa pelas páginas: `http://localhost:3000/forgot-password` pede o link, e o link do email abre `/reset-password`.

## Aceitar um convite

Precisa de uma conta com o email verificado que seja `owner` de uma organização, como a de [Confirmar um email](#confirmar-um-email), e do cookie da sessão dela.

1. Pegue o id da organização:

   ```bash
   curl http://localhost:4000/api/v1/organizations \
     -H 'Cookie: __Host-sid=<o cookie do owner>'
   ```

2. Convide um email:

   ```bash
   curl -X POST http://localhost:4000/api/v1/organizations/<organizationId>/invitations \
     -H 'Cookie: __Host-sid=<o cookie do owner>' \
     -H 'Content-Type: application/json' \
     -d '{"email":"bia@example.com","role":"admin"}'
   ```

   A resposta é 201 com o convite, sem o token. Chega ao Mailpit o email `Convite para <organização>`.

3. [Leia o token](#ler-o-token-de-um-email) do email. Para ver o convite sem gastá-lo, mande o token sem login:

   ```bash
   curl -X POST http://localhost:4000/api/v1/organizations/invitations/preview \
     -H 'Content-Type: application/json' \
     -d '{"token":"<token>"}'
   ```

   A resposta é 200 com `organizationName`, `email`, `role` e `expiresAt`.

4. Cadastre a conta convidada, com o mesmo email, e faça login com ela. A conta não precisa confirmar o email.

5. Mande o token com o cookie da sessão da conta convidada:

   ```bash
   curl -X POST http://localhost:4000/api/v1/organizations/invitations/accept \
     -H 'Cookie: __Host-sid=<o cookie da conta convidada>' \
     -H 'Content-Type: application/json' \
     -d '{"token":"<token>"}'
   ```

   A resposta é 200 com a organização e `"role":"admin"`.

6. Confira: `GET /api/v1/users/me` da conta convidada traz `emailVerified` `true`, e `GET /api/v1/organizations` lista a organização.

Com o web rodando, o link do email abre `http://localhost:3000/accept-invitation`, que mostra o convite, leva ao login com o email preenchido e aceita no clique em **Aceitar convite**. O cadastro a partir do convite ainda não passa pelo web.

## Problemas comuns

| Sintoma | Causa e solução |
|---|---|
| O email de verificação não chegou ao Mailpit | O envio falhou: veja no log da aplicação a linha `Could not send the verification email`, e confira `SMTP_URL` e se o serviço `mailpit` está no ar. |
| O email de redefinição não chegou ao Mailpit | O email não tem conta, ou o envio falhou: veja no log a linha `A password reset request failed`, e confira `SMTP_URL` e o serviço `mailpit`. A rota responde 202 nos dois casos. |
| 422 `invalid_email_verification_token` | O token já foi usado, venceu (24 horas) ou foi copiado pela metade. Peça outro link. |
| 422 `invalid_password_reset_token` | O token já foi usado, venceu (1 hora), foi copiado pela metade, ou a senha da conta mudou depois do envio. Peça outro link. |
| 400 `validation_error` em `password` na redefinição | A senha tem menos de 12 ou mais de 128 caracteres. O token continua valendo. |
| 403 `invitation_email_mismatch` no aceite | A conta logada não tem o email convidado. Entre com a conta daquele email; o convite continua valendo. |
| 422 `invalid_invitation_token` | O convite já foi aceito, cancelado, substituído por outro convite ao mesmo email, venceu (7 dias) ou o token foi copiado pela metade. Peça outro convite. |
| 429 `too_many_requests` | Passou do [limite da rota](../reference/pipeline-http.md#limites). Espere o tempo do header `Retry-After` ou reinicie a aplicação, que zera os contadores. |
| A aplicação não sobe: `EMAIL_VERIFICATION_URL`, `PASSWORD_RESET_URL`, `ORGANIZATION_INVITATION_URL` ou `ORGANIZATION_URL` | Acrescente a variável ao `apps/api/.env`; o valor do `apps/api/.env.example` serve. |

As regras dos tokens e das rotas estão em [Autenticação](../reference/autenticacao.md#links-por-email), e as dos convites, em [Organizações](../reference/organizacoes.md#convites). O Mailpit está em [Email](../reference/email.md#ambiente-local).
