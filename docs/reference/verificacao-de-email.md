# Verificação de email

Referência de como uma conta prova que o endereço de email é dela: o email enviado no cadastro, as duas rotas, o token e onde ele fica guardado. A verificação usa o `EmailVerificationService` do pacote `@nestjs/authentication`.

Uma conta com o email não verificado faz login e usa a API normalmente. A verificação só muda o campo `emailVerified` da conta; uma rota que exija email verificado declara isso por conta própria, como as de [Tarefas](tarefas.md#quem-pode-chamar), e responde 403 `email_unverified` até lá. Veja [Exigir email verificado em uma rota](../how-to/exigir-email-verificado-em-uma-rota.md).

## Fluxo

1. `POST /auth/register` cria a conta e envia um email com um link.
2. O link abre uma página do front end, com o token na query string: `EMAIL_VERIFICATION_URL?token=...`.
3. A página manda o token em `POST /auth/email/verify`.
4. A API marca `emailVerified` na conta.

O link não aponta para a API, e a API não confirma nada por `GET`: scanners de email e pré-visualizações de link seguem os links de uma mensagem e gastariam o token. `GET /api/v1/auth/email/verify` responde 404.

## Rotas

Ficam sob `/api/v1`.

| Rota | Acesso | Body | Resposta | Erros |
|---|---|---|---|---|
| `POST /auth/email/verify` | Pública | `{ token }` | 200 com `{ "emailVerified": true }` | 400 `validation_error`, 422 `invalid_email_verification_token` |
| `POST /auth/email/verification` | Qualquer usuário autenticado | nenhum | 202, sem corpo | 401, 429 `too_many_requests` |

### Confirmar

- `token`: o valor de `?token=` do link, um texto de 1 a 512 caracteres.
- Token desconhecido, já usado, vencido ou enviado para um endereço que não é mais o da conta recebe a mesma resposta, 422 `invalid_email_verification_token`. A resposta não diz qual foi o caso.
- A rota não exige access token: quem abre o link pode não estar logado naquele aparelho.

### Reenviar

- Envia um link novo para o email da conta autenticada. Os links enviados antes deixam de valer: pedidos feitos um depois do outro deixam um link pendente só. Apagar os links antigos e gravar o novo são dois passos, então pedidos simultâneos podem deixar mais de um, até o limite de 3 pedidos abaixo, que vale por instância da aplicação.
- Conta com o email já verificado recebe 202 e nenhum email.
- A resposta só sai depois do envio. Se o envio falha, depois das tentativas do [mailer](email.md#envio), a rota responde 500.
- Cada conta pode pedir 3 emails a cada 10 minutos; passado o limite, a rota responde 429 com `Retry-After`. O limite existe porque o login não exige email verificado: sem ele, uma conta mandaria emails à vontade para um endereço que não é dela. Veja [Limite de requisições](limite-de-requisicoes.md).

## Email no cadastro

- `POST /auth/register` envia o email e só então responde 201. Com o servidor SMTP lento ou fora do ar, o cadastro espera as tentativas de envio antes de responder, o que pode passar de 15 segundos. Um cliente que desiste e repete o cadastro recebe 409 `email_already_registered`: a conta foi criada.
- Se o envio falha, a conta continua criada e a resposta é 201 do mesmo jeito; o erro vai para o log (`Could not send the verification email`, com o `userId`). O usuário pede outro link em `POST /auth/email/verification`.
- Um cadastro recusado (email já em uso, body inválido) não envia nada.
- O email usa o template `email-verification`, com o assunto `Confirme o seu email`. Veja [Email](email.md#templates).

## Token

- 256 bits aleatórios. O banco guarda só o SHA-256 dele; o token existe apenas no email.
- Vale 24 horas a partir do envio. O prazo é a constante `EMAIL_VERIFICATION_TTL_HOURS`, em `src/config/auth.config.ts`, que também define o texto do email.
- De uso único: confirmar apaga o token na mesma instrução que o lê. De duas confirmações simultâneas com o mesmo token, só uma vale.
- Preso à conta e ao endereço para o qual foi enviado. A confirmação é um `UPDATE` condicional (`WHERE id = ... AND email = ...`): se o email da conta mudou depois do envio, ou a conta não existe mais, o token não confirma nada.
- Uma confirmação bem-sucedida apaga os outros links de verificação pendentes da conta.
- A [redefinição de senha](redefinicao-de-senha.md#o-que-a-redefinição-faz) também marca o email como verificado, sem passar por este fluxo.

## Configuração

| Variável | Descrição |
|---|---|
| `EMAIL_VERIFICATION_URL` | Página do front end que o link do email abre: `https://app.example.com/verify-email`. Obrigatória; uma URL `http://` ou `https://`. |

Fica no namespace `auth` (`emailVerificationUrl`). O token é acrescentado como `?token=`; uma query string que a URL já tenha é mantida. Veja [Configuração](configuracao.md).

## Armazenamento

O `DrizzleEmailTokenStore`, de `src/auth/email-token.store.ts`, guarda os tokens no PostgreSQL e se registra no pacote com `AuthenticationStorage.registerSource({ emailTokens: this })`. Só os services do pacote o chamam.

Tabela `email_tokens`, declarada em `src/auth/email-tokens.table.ts`:

| Coluna | Conteúdo |
|---|---|
| `id` | SHA-256 do token. Chave primária. |
| `purpose` | Para que o token serve: `email-verification` ou `password-reset` (`email_tokens_purpose_check`). |
| `user_id` | A conta. Sem chave estrangeira para `users`. |
| `email` | O endereço para o qual o token foi enviado. |
| `fingerprint` | Só em tokens de redefinição de senha: uma impressão do hash da senha na hora do envio. |
| `created_at`, `expires_at` | Datas de envio e de vencimento, pelo relógio da aplicação. |

- A tabela só tem tokens ainda não usados: um token usado é apagado.
- A cada token gravado, o store apaga até 100 tokens vencidos da mesma finalidade e, se a finalidade passar de 10.000 tokens pendentes, os que vencem primeiro, de qualquer conta. O token recém-gravado nunca é apagado. Tokens vencidos de uma finalidade ficam na tabela até o próximo token dela ser gravado. Não há tarefa agendada de limpeza. Uma falha nessa limpeza vira um aviso no log e não derruba a requisição.
- Com `NODE_ENV=production`, a aplicação não sobe se os tokens fossem ficar em memória, isto é, sem o store registrado.

## Peças

| Arquivo | Papel |
|---|---|
| `src/app.module.ts` | Liga a verificação no `AuthenticationModule`, com a URL e o prazo. |
| `src/auth/auth.controller.ts` | As rotas `email/verify` e `email/verification`. |
| `src/auth/auth.service.ts` | `register` envia o link; `verifyEmail`; `resendEmailVerification` apaga os links pendentes da conta e envia outro. |
| `src/auth/email-verification.handler.ts` | `MailEmailVerificationHandler`: envia o email e pede ao `UsersService` para marcar a conta. |
| `src/auth/email-token.store.ts` | `DrizzleEmailTokenStore`. |
| `src/auth/email-tokens.table.ts` | Tabela `email_tokens`. |
| `src/auth/auth.errors.ts` | `InvalidEmailVerificationTokenError`. |
| `src/users/users.service.ts` | `markEmailVerified`; veja [Usuários](usuarios.md#usersservice). |
| `src/mail/templates/email-verification.html` | O corpo do email. |

## Nos testes

- O store roda a suíte de contrato do pacote: em `src/auth/email-token.store.int-spec.ts` no PGlite, com o limite de tokens pendentes reduzido, e, com as corridas (`concurrent: true`), em `src/auth/email-token.store.concurrency-spec.ts` no PostgreSQL real.
- `test/email-verification.e2e-spec.ts` lê o link na [caixa de teste](email.md#nos-testes): `mailbox(app).assertSent({ to, template: 'email-verification' }).link('/verify-email')`, e o token em `searchParams.get('token')`.
- Para testar o vencimento, o teste adianta só o relógio: `vi.useFakeTimers({ toFake: ['Date'], now })`.
- O Vitest fixa `EMAIL_VERIFICATION_URL` em `https://app.example.com/verify-email`.

Para confirmar um email no ambiente local, sem front end, veja [Verificar um email no ambiente local](../how-to/verificar-email-no-ambiente-local.md).
