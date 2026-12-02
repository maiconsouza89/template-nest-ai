# Redefinição de senha

Referência de como quem esqueceu a senha define outra: as duas rotas, o email, o token e o que a redefinição faz com a conta. A redefinição usa o `PasswordResetService` do pacote `@nestjs/authentication`.

## Fluxo

1. A página "esqueci a senha" manda o email em `POST /auth/password/forgot`. A resposta é sempre 202.
2. Se o email tem conta, ela recebe um email com um link.
3. O link abre uma página do front end, com o token na query string: `PASSWORD_RESET_URL?token=...`.
4. A página pede a senha nova e manda as duas coisas em `POST /auth/password/reset`.
5. A API troca a senha e derruba os logins da conta.

O link não aponta para a API, e a API não troca nada por `GET`: scanners de email e pré-visualizações de link seguem os links de uma mensagem. `GET /api/v1/auth/password/reset` responde 404.

## Rotas

Ficam sob `/api/v1` e são públicas.

| Rota | Body | Resposta | Erros |
|---|---|---|---|
| `POST /auth/password/forgot` | `{ email }` | 202, sem corpo | 400 `validation_error`, 429 `too_many_requests` |
| `POST /auth/password/reset` | `{ token, password }` | 200 com `{ "passwordReset": true }` | 400 `validation_error`, 422 `invalid_password_reset_token` |

### Pedir o link

- `email`: um texto de 1 a 254 caracteres. Não precisa ter formato de email: um endereço sem conta, ou que nem é um endereço, recebe a mesma resposta de um cadastrado.
- A resposta sai antes de a conta ser procurada. Nem o corpo nem o tempo da resposta dizem se o email tem conta.
- A procura, a gravação do token e o envio do email acontecem depois da resposta. Uma falha nessa etapa (o servidor SMTP fora do ar) vai só para o log (`A password reset request failed`); quem pediu não fica sabendo e pede de novo.
- O email vai para o endereço que a conta tem gravado, nunca para o texto digitado.
- Cada endereço IP pode fazer 5 pedidos a cada 10 minutos; veja [Limite de requisições](limite-de-requisicoes.md).
- Uma conta tem no máximo 3 links pendentes (`MAX_PENDING_PASSWORD_RESETS`, em `src/auth/password-reset.handler.ts`). Com 3 links ainda válidos, um pedido novo é descartado: a resposta é o mesmo 202, o link novo é apagado sem ser enviado e um aviso vai para o log (`Password reset link not sent: too many pending`). A conta é feita depois de o link ser gravado, então pedidos simultâneos também não passam do teto. Assim uma conta recebe no máximo 3 emails de redefinição por hora, peça quem pedir e de onde pedir, e os links que ela já recebeu continuam valendo.
- Ao encerrar, a aplicação espera os pedidos em andamento.

### Trocar a senha

- `token`: o valor de `?token=` do link.
- `password`: as regras do cadastro, de 12 a 128 caracteres, sem regra de mistura; veja [Autenticação](autenticacao.md#cadastro). Uma senha fora das regras responde 400 e não gasta o token.
- Token desconhecido, já usado ou vencido recebe 422 `invalid_password_reset_token`. O mesmo vale para o token de uma conta que trocou de email ou de senha depois do envio. A resposta não diz qual foi o caso.

## O que a redefinição faz

| Efeito | Detalhe |
|---|---|
| Troca a senha | Grava o hash da senha nova, feito pelo `PasswordHasher`. |
| Revoga os refresh tokens | Todas as famílias da conta. Quem conhecia a senha antiga faz login de novo, em todos os aparelhos. |
| Invalida os outros links | Os links de redefinição pendentes da conta são apagados. |
| Marca o email como verificado | O link chegou ao endereço, e isso prova que ele é da conta. Veja [Verificação de email](verificacao-de-email.md). |

- Os access tokens já emitidos continuam valendo até vencer, no máximo 15 minutos com o padrão; veja [Autenticação](autenticacao.md#access-token).
- A redefinição não faz login: o cliente chama `POST /auth/login` com a senha nova.

## Token

- 256 bits aleatórios. O banco guarda só o SHA-256 dele, na tabela `email_tokens`, com a finalidade `password-reset`; veja [Verificação de email](verificacao-de-email.md#armazenamento).
- Vale 1 hora a partir do envio. O prazo é a constante `PASSWORD_RESET_TTL_HOURS`, em `src/config/auth.config.ts`, que também define o texto do email.
- De uso único: trocar a senha apaga o token na mesma instrução que o lê.
- Preso ao endereço para o qual foi enviado e à senha que substitui: o token guarda uma impressão do hash da senha na hora do envio. Qualquer troca de senha, por qualquer caminho, invalida os links enviados antes. O login que refaz o hash de custo antigo ([Login](autenticacao.md#login)) também os invalida, mesmo com a senha igual, porque o hash muda; o caso está aceito no [`REVIEW.md`](../../REVIEW.md#casos-aceitos).
- Se a troca falha no meio (o banco fora do ar), o link volta a valer até vencer.
- Uma conta pode ter até 3 links pendentes ao mesmo tempo; usar um invalida os outros.
- Um link que deixou de valer porque a senha mudou continua contando para o teto de 3 até vencer.

## Configuração

| Variável | Descrição |
|---|---|
| `PASSWORD_RESET_URL` | Página do front end que o link do email abre: `https://app.example.com/reset-password`. Obrigatória; uma URL `http://` ou `https://`. |

Fica no namespace `auth` (`passwordResetUrl`). O token é acrescentado como `?token=`. Veja [Configuração](configuracao.md).

## Store de sessões

A aplicação não tem sessões: o login devolve tokens, e nada cria uma sessão. Mesmo assim, a redefinição do pacote encerra as sessões da conta e, com `NODE_ENV=production`, a aplicação não sobe sem um store de sessões registrado. O `EmptySessionStore`, de `src/auth/session.store.ts`, cumpre esse papel: é o store em memória do pacote, registrado de propósito, e fica sempre vazio.

Uma aplicação que passe a usar sessões em cookie troca esse store por um no banco.

## Peças

| Arquivo | Papel |
|---|---|
| `src/app.module.ts` | Liga a redefinição no `AuthenticationModule`, com a URL e o prazo. |
| `src/auth/auth.controller.ts` | As rotas `password/forgot` e `password/reset`. |
| `src/auth/auth.service.ts` | `requestPasswordReset` e `resetPassword`. |
| `src/auth/password-reset.handler.ts` | `MailPasswordResetHandler`: acha a conta do email, envia o link (ou o apaga, se a conta já tem links demais) e grava o hash novo. |
| `src/auth/session.store.ts` | `EmptySessionStore`. |
| `src/auth/email-token.store.ts` | Guarda os tokens e conta os pendentes de uma conta (`countPendingEmailTokens`). |
| `src/auth/auth.errors.ts` | `InvalidPasswordResetTokenError`. |
| `src/mail/templates/password-reset.html` | O corpo do email, com o assunto `Redefina a sua senha`. |

## Nos testes

- `test/password-reset.e2e-spec.ts` cobre o fluxo. Como o email sai depois da resposta, o teste espera os pedidos em andamento antes de ler a caixa: `await app.get(PasswordResetService).onModuleDestroy()`. Depois disso, `mailbox(app).assertSent({ to, template: 'password-reset' })` acha o email, ou a caixa está vazia de fato.
- O token está no link: `mail.link('/reset-password').searchParams.get('token')`.
- Para testar o vencimento, o teste adianta só o relógio: `vi.useFakeTimers({ toFake: ['Date'], now })`.
- O Vitest fixa `PASSWORD_RESET_URL` em `https://app.example.com/reset-password`.
- `test/auth-storage.e2e-spec.ts` sobe a aplicação com `NODE_ENV=production`, o que confere os stores exigidos.

Para redefinir uma senha no ambiente local, sem front end, veja [Redefinir uma senha no ambiente local](../how-to/redefinir-senha-no-ambiente-local.md).
