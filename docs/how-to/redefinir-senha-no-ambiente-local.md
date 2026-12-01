# Redefinir uma senha no ambiente local

Como trocar a senha de uma conta em desenvolvimento pelo fluxo de "esqueci a senha", sem um front end que receba o link. Você lê o token no Mailpit e o manda para a API.

Pré-requisitos: `docker compose up -d`, as migrations aplicadas (`npm run db:migrate`), a aplicação rodando (`npm run start:dev`) e uma conta cadastrada.

1. Peça o link:

   ```bash
   curl -i -X POST http://localhost:3000/api/v1/auth/password/forgot \
     -H 'Content-Type: application/json' \
     -d '{"email":"ana@example.com"}'
   ```

   A resposta é 202, com ou sem conta para o email.

2. Abra a caixa de entrada do Mailpit, em `http://localhost:8025`, e o email `Redefina a sua senha`.

3. Copie o valor de `token` do link. O link tem a forma `PASSWORD_RESET_URL?token=<token>`; a página para a qual ele aponta não precisa existir.

4. Mande o token e a senha nova:

   ```bash
   curl -X POST http://localhost:3000/api/v1/auth/password/reset \
     -H 'Content-Type: application/json' \
     -d '{"token":"<token>","password":"a brand new passphrase"}'
   ```

   A resposta é 200 com `{"passwordReset":true}`.

5. Confira: faça login com a senha nova. A senha antiga responde 401, e os refresh tokens emitidos antes deixam de funcionar.

## Problemas comuns

| Sintoma | Causa e solução |
|---|---|
| O email não chegou ao Mailpit | O email não tem conta, ou o envio falhou: veja no log a linha `A password reset request failed`, e confira `SMTP_URL` e o serviço `mailpit`. A rota responde 202 nos dois casos. |
| 422 `invalid_password_reset_token` | O token já foi usado, venceu (1 hora), foi copiado pela metade, ou a senha da conta mudou depois do envio. Peça outro link. |
| 400 `validation_error` em `password` | A senha tem menos de 12 ou mais de 128 caracteres. O token continua valendo. |
| 429 `too_many_requests` | Mais de 5 pedidos de link em 10 minutos. Espere o tempo do header `Retry-After` ou reinicie a aplicação, que zera os contadores. |
| A aplicação não sobe: `PASSWORD_RESET_URL` | Acrescente a variável ao `.env`; o valor do `.env.example` serve. |

As regras do token e das rotas estão em [Redefinição de senha](../reference/redefinicao-de-senha.md).
