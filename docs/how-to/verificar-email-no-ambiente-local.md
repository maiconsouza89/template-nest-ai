# Verificar um email no ambiente local

Como confirmar o email de uma conta em desenvolvimento, sem um front end que receba o link. Você lê o token no Mailpit e o manda para a API.

Pré-requisitos: `docker compose up -d`, as migrations aplicadas (`npm run db:migrate`) e a aplicação rodando (`npm run start:dev`).

1. Cadastre a conta:

   ```bash
   curl -X POST http://localhost:3000/api/v1/auth/register \
     -H 'Content-Type: application/json' \
     -d '{"email":"ana@example.com","password":"correct horse battery"}'
   ```

2. Abra a caixa de entrada do Mailpit, em `http://localhost:8025`, e o email `Confirme o seu email`.

3. Copie o valor de `token` do link. O link tem a forma `EMAIL_VERIFICATION_URL?token=<token>`; a página para a qual ele aponta não precisa existir.

4. Mande o token para a API:

   ```bash
   curl -X POST http://localhost:3000/api/v1/auth/email/verify \
     -H 'Content-Type: application/json' \
     -d '{"token":"<token>"}'
   ```

   A resposta é 200 com `{"emailVerified":true}`.

5. Confira: faça login e chame `GET /api/v1/users/me` com o access token. O campo `emailVerified` vem `true`.

## Problemas comuns

| Sintoma | Causa e solução |
|---|---|
| 422 `invalid_email_verification_token` | O token já foi usado, venceu (24 horas) ou foi copiado pela metade. Peça outro link. |
| O email não chegou ao Mailpit | Veja no log da aplicação a linha `Could not send the verification email`; confira `SMTP_URL` e se o serviço `mailpit` está no ar. |
| A aplicação não sobe: `EMAIL_VERIFICATION_URL` | Acrescente a variável ao `.env`; o valor do `.env.example` serve. |

## Pedir outro link

Com o access token da conta:

```bash
curl -X POST http://localhost:3000/api/v1/auth/email/verification \
  -H 'Authorization: Bearer <access token>'
```

A resposta é 202 e um email novo chega ao Mailpit.

As regras do token e das rotas estão em [Verificação de email](../reference/verificacao-de-email.md).
