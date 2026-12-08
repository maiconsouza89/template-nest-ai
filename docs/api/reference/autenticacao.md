# Autenticação

Referência do cadastro, do login, do access token, do refresh token, do logout, da verificação de email, da redefinição de senha e de como as rotas são protegidas. A autenticação usa o pacote `@nestjs/authentication`: o `TokenService` para os tokens, o `EmailVerificationService` para a verificação de email e o `PasswordResetService` para a redefinição de senha. O porquê está no [ADR 0009](../../adr/0009-autenticar-com-os-pacotes-do-nest-jwt-bearer-e-refresh-rotativo-no-banco.md).

## Rotas

Ficam sob `/api/v1`.

| Rota | Acesso | Body | Resposta | Erros |
|---|---|---|---|---|
| `POST /auth/register` | Pública | `{ email, password, organizationName }` ou `{ email, password, invitationToken }` | 201 com a conta, no mesmo formato de [`GET /users/me`](usuarios.md#rotas): `{ id, email, emailVerified, role, createdAt, updatedAt }` | 400 `validation_error`, 409 `email_already_registered`, 429 `too_many_requests`; com `invitationToken`, também 403 `invitation_email_mismatch` e 422 `invalid_invitation_token` |
| `POST /auth/login` | Pública | `{ email, password }` | 200 com `{ accessToken, expiresIn, refreshToken }` | 400 `validation_error`, 401 `invalid_credentials`, 429 `too_many_requests` |
| `POST /auth/refresh` | Pública | `{ refreshToken }` | 200 com `{ accessToken, expiresIn, refreshToken }` | 400 `validation_error`, 401 `invalid_refresh_token` |
| `POST /auth/logout` | Qualquer usuário autenticado | `{ refreshToken }` | 204, sem corpo | 400 `validation_error`, 401 `missing_credentials` ou `unauthorized` |
| `POST /auth/email/verify` | Pública | `{ token }` | 200 com `{ "emailVerified": true }` | 400 `validation_error`, 422 `invalid_email_verification_token` |
| `POST /auth/email/verification` | Qualquer usuário autenticado | nenhum | 202, sem corpo | 401, 429 `too_many_requests` |
| `POST /auth/password/forgot` | Pública | `{ email }` | 202, sem corpo | 400 `validation_error`, 429 `too_many_requests` |
| `POST /auth/password/reset` | Pública | `{ token, password }` | 200 com `{ "passwordReset": true }` | 400 `validation_error`, 422 `invalid_password_reset_token` |

As rotas de email estão em [Verificação de email](#verificação-de-email) e [Redefinição de senha](#redefinição-de-senha).

Toda rota declara a sua resposta de sucesso no [OpenAPI](pipeline-http.md#o-que-entra-no-documento). Os corpos vêm de schemas Zod de `apps/api/src/auth/auth.mapper.ts`, cada um com um `example`, e os tipos que o controller devolve são inferidos deles:

| Schema | Componente | Rotas |
|---|---|---|
| `userResponseSchema`, de `users` | `UserResponse` | `register` |
| `tokenPairResponseSchema` | `TokenPairResponse` | `login`, `refresh` |
| `emailVerifiedResponseSchema` | `EmailVerifiedResponse` | `email/verify` |
| `passwordResetResponseSchema` | `PasswordResetResponse` | `password/reset` |

O login e o refresh passam o `TokenPair` do pacote por `toTokenPairResponse`, que lista os três campos: um campo que o pacote acrescente só aparece na resposta depois de listado. As rotas sem corpo declaram o status: `logout` com `@ApiNoContentResponse`, `email/verification` e `password/forgot` com `@ApiAcceptedResponse`.

### Cadastro

- `email`: um endereço válido, de até 254 caracteres. É gravado sem espaços nas pontas e em minúsculas; veja [Usuários](usuarios.md#email).
- `password`: de 12 a 128 caracteres, contados como o JavaScript conta (`String.length`): um emoji conta dois. Não há regra de mistura de letras, números e símbolos.
- O body tem uma de duas formas, nunca as duas nem nenhuma: com `organizationName`, a conta nasce dona de uma organização nova; com `invitationToken`, nasce membro da organização do convite. Veja [Cadastro a convite](#cadastro-a-convite). Os dois campos juntos, ou nenhum, respondem 400 `validation_error`.
- `organizationName`: de 1 a 100 caracteres, sem contar os espaços das pontas, que são removidos. É o nome da organização criada com a conta; veja [Organizações](organizacoes.md).
- `invitationToken`: o token do link do convite, de 1 a 512 caracteres, como no aceite.
- O `PasswordHasher` recusa uma senha que passa de 4096 bytes depois da normalização NFKC, o que só acontece com caracteres que a normalização expande. O schema não confere isso: o cadastro responde 500, e a redefinição, 422 `invalid_password_reset_token`, sem gastar o token.
- Qualquer outro campo do body é ignorado: a conta nasce com `role: 'user'` e, com `organizationName`, `emailVerified: false`.
- O banco guarda só o hash da senha, feito com scrypt pelo `PasswordHasher` do pacote.
- A conta, a organização e o vínculo da conta como `owner` dela são gravados num único `@Transactional()` (`OrganizationsService.createWithOwner`): quando qualquer escrita falha, nenhuma fica. O hash da senha é feito antes de a transação abrir.
- **O 409 `email_already_registered` revela que o endereço tem conta.** É um desvio consciente da recomendação da OWASP, de responder igual para um email novo e um já cadastrado. O que o contém é o limite de 10 cadastros por minuto por IP. O motivo é o login automático depois do cadastro, no [web](../../web/reference/paginas-de-conta.md#cadastro): uma resposta sempre igual não diria ao cliente se a conta foi criada. A resposta genérica (sempre 202, com um aviso por email ao dono de um endereço já cadastrado) fica nas pendências da [spec da autenticação no web](../../product/specs/web-autenticacao/README.md#pendências), para quando um projeto precisar esconder quem tem conta.
- Depois de criar a conta, o cadastro com `organizationName` envia o email de verificação, fora da transação, e só então responde. Uma falha no envio não desfaz o cadastro. Veja [Email no cadastro](#email-no-cadastro).

#### Cadastro a convite

Com `invitationToken`, o cadastro aceita o convite junto: quem foi convidado e não tem conta entra direto na organização, sem criar uma própria. O `AuthService.register` escolhe o caminho pela forma do body e chama `OrganizationsService.createFromInvitation`.

| Situação | Resposta |
|---|---|
| Convite pendente para o email | 201 com a conta, `emailVerified: true`. A conta é membro da organização do convite, com o papel dele, e não é dona de nenhuma. O convite é gasto. |
| Token desconhecido, vencido, cancelado, substituído ou já usado | 422 `invalid_invitation_token`; a conta não é criada. |
| Convite de outro email | 403 `invitation_email_mismatch`; a conta não é criada e o convite **não** é gasto. |
| Email já cadastrado | 409 `email_already_registered`; o convite **não** é gasto. |

- **Tudo ou nada.** O convite, a conta e o vínculo são gravados num único `@Transactional()`. O convite é gasto primeiro, pelo mesmo `DELETE ... RETURNING` do [aceite](organizacoes.md#aceitar); uma falha depois disso, como o 409, desfaz tudo e o convite volta a valer.
- **Dois cadastros simultâneos com o mesmo token** criam uma conta só: o segundo espera a linha que o primeiro apaga, não acha o convite e recebe 422.
- **O email é comparado em minúsculas** com o do convite, como no aceite.
- **A conta nasce verificada**, no próprio `INSERT`: o token prova que o endereço é dela. O email de verificação não é enviado.
- O limite de 10 por minuto por IP e o 409, que revela quem tem conta, valem como no cadastro com organização.

### Login

- As regras de senha do cadastro não valem aqui: uma senha fora delas recebe o mesmo 401 de uma senha errada, e não um 400. O único teto é de 1024 caracteres; acima dele, 400 `validation_error`.
- O `email` segue o formato do cadastro (`z.email()`, até 254 caracteres), depois de tirados os espaços das pontas: um texto que não é endereço, ou que traz o caractere NUL, responde 400 `validation_error`. Ao atualizar o Zod, confira se o formato de email mudou: um formato mais restrito recusaria no login contas cadastradas antes.
- Email inexistente e senha errada recebem a mesma resposta, 401 `invalid_credentials`, no mesmo tempo: sem conta, a senha é conferida contra um hash fictício.
- `expiresIn` é a validade do access token em segundos.
- Cada login começa uma família de refresh tokens. Dois logins da mesma conta, em dois aparelhos, são duas famílias independentes.
- O login não refaz o hash. Uma mudança no custo do `PasswordHasher` vale só para senhas novas ou redefinidas; as contas antigas seguem com o hash que têm.
- Uma conta com o email não verificado faz login; veja [Verificação de email](#verificação-de-email).

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "email": "ana@example.com", "password": "correct horse battery" }
```

```http
HTTP/1.1 200 OK

{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "expiresIn": 900,
  "refreshToken": "kJ8mQ2..."
}
```

### Refresh

Troca um refresh token por um par novo: outro access token e outro refresh token. O refresh token enviado fica gasto.

- O cliente guarda o refresh token novo e descarta o anterior.
- Token desconhecido, vencido, revogado ou já gasto recebe a mesma resposta, 401 `invalid_refresh_token`. O cliente faz login de novo.
- Um token gasto que volta revoga a família inteira; veja [Refresh token](#refresh-token).
- `refreshToken` tem de 1 a 512 caracteres; fora disso, 400.

### Logout

Revoga a família do refresh token enviado: aquele login deixa de poder renovar o access token. Os outros logins da conta continuam valendo.

- A rota é fechada: exige um access token válido. Com o access token vencido, o cliente troca o refresh token primeiro e sai com o par novo.
- Responde 204 também para um token desconhecido ou já revogado, para não revelar quais tokens existem.
- Vale para qualquer token da família, inclusive um já gasto.
- O access token já emitido continua valendo até vencer.

## Access token

- JWT assinado com HS256 e o segredo de `JWT_SECRET`; veja [Configuração](#configuração).
- Vale 15 minutos.
- Só identifica o usuário, na claim `sub`. Não carrega papel nem email.
- Não pode ser revogado antes de vencer, nem pelo logout nem pela redefinição de senha. Trocar `JWT_SECRET` invalida todos os access tokens já emitidos.
- Quando vence, o cliente pede outro em `POST /auth/refresh`.

O cliente o envia em toda requisição a uma rota fechada:

```http
GET /api/v1/users/me
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

## Refresh token

- Texto opaco, sem significado para o cliente. O banco guarda só o SHA-256 dele.
- De uso único: cada troca em `POST /auth/refresh` gasta o token e emite o sucessor, na mesma família.
- Vale 30 dias, contados da emissão. Cada troca recomeça a contagem.
- Uma família dura no máximo 90 dias a partir do login, por mais que seja renovada. Depois disso o usuário faz login de novo.
- **Reuso revoga a família.** Um token gasto que volta significa que duas partes o têm: a aplicação revoga a família inteira, inclusive o token mais novo, e as duas fazem login de novo. O `AuthService` registra um aviso no log. Duas trocas simultâneas do mesmo token contam como reuso: uma recebe o par novo, que já nasce revogado.
- Trocar `JWT_SECRET` não invalida os refresh tokens.
- A [redefinição de senha](#o-que-a-redefinição-faz) revoga todas as famílias da conta.

O cliente deve fazer uma troca por vez e esperar a resposta: repetir a requisição com o mesmo token (um retry depois de um timeout, duas abas) revoga a família.

## Links por email

A verificação de email e a redefinição de senha mandam um link por email. O link abre uma página do front end, com o token na query string (`<URL da página>?token=...`), e a página manda o token à API por `POST`.

O link não aponta para a API, e a API não aceita o token por `GET`: scanners de email e pré-visualizações de link seguem os links de uma mensagem e gastariam o token. `GET /api/v1/auth/email/verify` e `GET /api/v1/auth/password/reset` respondem 404.

As páginas são as variáveis `EMAIL_VERIFICATION_URL` e `PASSWORD_RESET_URL`; veja [Configuração](#configuração). No ambiente local, o `.env.example` as aponta para o web, em `http://localhost:3000`; a de verificação é a página [`/verify-email`](../../web/reference/paginas-de-conta.md#verificar-o-email).

### Token

- 256 bits aleatórios. O banco guarda só o SHA-256 dele, na tabela [`email_tokens`](#tabela-email_tokens); o token existe apenas no email.
- O body o recebe em `token`, um texto de 1 a 512 caracteres: o valor de `?token=` do link.
- De uso único: usar o token o apaga na mesma instrução que o lê. De dois usos simultâneos do mesmo token, só um vale.
- Um token que não vale recebe 422, com o código de erro da rota. A resposta não diz por que ele não vale.

O que muda entre as duas finalidades:

| | Verificação de email | Redefinição de senha |
|---|---|---|
| `purpose` | `email-verification` | `password-reset` |
| Validade, a partir do envio | 24 horas, que também vão para o texto do email (`O link vale por 24 h`) | 1 hora, que também vai para o texto do email (`O link vale por 1 h`) |
| Preso a | A conta e o endereço para o qual foi enviado. A confirmação é um `UPDATE` condicional (`WHERE id = ... AND email = ...`): se o email da conta mudou depois do envio, ou a conta não existe mais, o token não confirma nada. | O endereço para o qual foi enviado e a senha que substitui: o token guarda uma impressão da senha na hora do envio (`fingerprint`). Qualquer troca de senha, por qualquer caminho, invalida os links enviados antes. |

As validades são constantes; veja [Configuração](#configuração).

## Verificação de email

Como uma conta prova que o endereço de email é dela.

1. `POST /auth/register` cria a conta e envia um email com um link.
2. O link abre a página de `EMAIL_VERIFICATION_URL`, com o token.
3. A página manda o token em `POST /auth/email/verify`.
4. A API marca `emailVerified` na conta.

Uma conta com o email não verificado faz login e usa a API normalmente. A verificação só muda o campo `emailVerified` da conta; uma rota que exija email verificado declara isso por conta própria, como as de [Tarefas](tarefas.md#quem-pode-chamar), e responde 403 `email_unverified` até lá. Veja [Exigir email verificado em uma rota](../how-to/exigir-email-verificado-em-uma-rota.md).

A [redefinição de senha](#o-que-a-redefinição-faz) também marca o email como verificado, sem passar por este fluxo.

### Confirmar

`POST /auth/email/verify`.

- Token desconhecido, já usado, vencido ou enviado para um endereço que não é mais o da conta recebe 422 `invalid_email_verification_token`. Veja [Token](#token).
- Uma confirmação bem-sucedida apaga os outros links de verificação pendentes da conta.
- A rota não exige access token: quem abre o link pode não estar logado naquele aparelho.

### Reenviar

`POST /auth/email/verification`.

- Envia um link novo para o email da conta autenticada. Os links enviados antes deixam de valer: pedidos feitos um depois do outro deixam um link pendente só. Apagar os links antigos e gravar o novo são dois passos, então pedidos simultâneos podem deixar mais de um, até o [limite de pedidos da rota](#limite-de-requisições), que vale por instância da aplicação.
- Conta com o email já verificado recebe 202 e nenhum email.
- A resposta só sai depois do envio. Se o envio falha, depois das tentativas do [mailer](email.md#envio), a rota responde 500.

### Email no cadastro

- `POST /auth/register` envia o email e só então responde 201. Com o servidor SMTP lento ou fora do ar, o cadastro espera as tentativas de envio antes de responder, o que pode passar de 15 segundos. Um cliente que desiste e repete o cadastro recebe 409 `email_already_registered`: a conta foi criada.
- Se o envio falha, a conta continua criada e a resposta é 201 do mesmo jeito; o erro vai para o log (`Could not send the verification email`, com o `userId`). O usuário pede outro link em `POST /auth/email/verification`.
- Um cadastro recusado (email já em uso, body inválido) não envia nada.
- O email usa o template `email-verification`, com o assunto `Confirme o seu email`. Veja [Email](email.md#templates).

## Redefinição de senha

Como quem esqueceu a senha define outra.

1. A página "esqueci a senha" manda o email em `POST /auth/password/forgot`. A resposta é sempre 202.
2. Se o email tem conta, ela recebe um email com um link.
3. O link abre a página de `PASSWORD_RESET_URL`, com o token.
4. A página pede a senha nova e manda as duas coisas em `POST /auth/password/reset`.
5. A API troca a senha, derruba os logins da conta e avisa a conta por email.

### Pedir o link

`POST /auth/password/forgot`.

- `email`: um texto de 1 a 254 caracteres. Não precisa ter formato de email: um endereço sem conta, ou que nem é um endereço, recebe a mesma resposta de um cadastrado.
- A resposta sai antes de a conta ser procurada. Nem o corpo nem o tempo da resposta dizem se o email tem conta.
- A procura, a gravação do token e o envio do email acontecem depois da resposta. Uma falha nessa etapa (o servidor SMTP fora do ar) vai só para o log (`A password reset request failed`); quem pediu não fica sabendo e pede de novo.
- O email vai para o endereço que a conta tem gravado, nunca para o texto digitado.
- O email usa o template `password-reset`, com o assunto `Redefina a sua senha`. Veja [Email](email.md#templates).
- Não há teto de links por conta: uma conta pode ter vários pendentes ao mesmo tempo. Quem pede muitos links para um endereço é barrado só pelo [limite da rota](#limite-de-requisições), que conta por IP: pedidos vindos de vários IPs ainda mandam vários emails para a mesma conta, e os links já enviados continuam valendo.
- Ao encerrar, a aplicação espera os pedidos em andamento.

### Trocar a senha

`POST /auth/password/reset`.

- `password`: as regras do [cadastro](#cadastro), de 12 a 128 caracteres, sem regra de mistura. Uma senha fora das regras responde 400 e não gasta o token.
- Token desconhecido, já usado ou vencido recebe 422 `invalid_password_reset_token`. O mesmo vale para o token de uma conta que trocou de email ou de senha depois do envio. Veja [Token](#token).
- Se a troca falha no meio (o banco fora do ar), o link volta a valer até vencer.

### O que a redefinição faz

| Efeito | Detalhe |
|---|---|
| Troca a senha | Grava o hash da senha nova, feito pelo `PasswordHasher`. |
| Revoga os refresh tokens | Todas as famílias da conta. Quem conhecia a senha antiga faz login de novo, em todos os aparelhos. |
| Invalida os outros links | Os links de redefinição pendentes da conta são apagados. |
| Marca o email como verificado | O link chegou ao endereço, e isso prova que ele é da conta. Veja [Verificação de email](#verificação-de-email). |
| Avisa a conta | Um email "Sua senha foi alterada" para o endereço da conta, sem link: diz quando, que os outros aparelhos foram desconectados e, se não foi a pessoa, que peça outra redefinição. Veja [O aviso de senha alterada](#o-aviso-de-senha-alterada). |

- Os access tokens já emitidos continuam valendo até vencer, no máximo 15 minutos; veja [Access token](#access-token).
- A redefinição não faz login: o cliente chama `POST /auth/login` com a senha nova.

### O aviso de senha alterada

O `PasswordChangedNotifier`, de `apps/api/src/auth/password-changed.notifier.ts`, ouve o evento `password-reset` do pacote, em `AuthenticationEvents.events$`, e envia o email. O fluxo do pacote não muda.

- O email sai depois da resposta. Uma falha no envio vai para o log (`Could not mail that the password was changed`, com o `userId`); a senha nova continua valendo e a resposta da rota não muda.
- Usa o template `password-changed`, com o assunto `Sua senha foi alterada`. A hora vai em UTC, com o dia por extenso. Veja [Email](email.md#templates).
- Ao encerrar, a aplicação espera os envios em andamento.

## Armazenamento

Cada store se registra no pacote com `AuthenticationStorage.registerSource`, e só os services do pacote o chamam. Os tokens ficam no PostgreSQL.

| Store | Arquivo | Registro | Guarda |
|---|---|---|---|
| `DrizzleRefreshTokenStore` | `apps/api/src/auth/refresh-token.store.ts` | `{ refreshTokens: this }` | Os refresh tokens. |
| `DrizzleEmailTokenStore` | `apps/api/src/auth/email-token.store.ts` | `{ emailTokens: this }` | Os tokens de email, das duas finalidades. |
| `EmptySessionStore` | `apps/api/src/auth/session.store.ts` | `{ sessions: this }` | Nada; veja [Store de sessões](#store-de-sessões). |

- Com `NODE_ENV=production`, a aplicação não sobe se os refresh tokens, os tokens de email ou as sessões fossem ficar em memória, isto é, sem o store registrado.
- `user_id` não tem chave estrangeira para `users`, nas duas tabelas. Os tokens de uma conta apagada ficam até vencer e não servem para nada: o access token de uma conta que não existe é recusado, e um token de email dela não confirma nem troca nada.
- Os vencidos saem pelo [job de limpeza](#job-de-limpeza).

### Tabelas dos refresh tokens

Declaradas em `apps/api/src/auth/refresh-tokens.table.ts`.

| Tabela | Conteúdo |
|---|---|
| `refresh_tokens` | Um token por linha, gasto ou não: o hash, a família, o usuário, as datas e, quando gasto, `used_at`. |
| `revoked_refresh_token_families` | As famílias revogadas. Uma tabela à parte, para que um token gravado depois da revogação também esteja revogado. |

O store não apaga nada ao gravar: os tokens de famílias vencidas e as revogações vencidas só saem pelo job de limpeza.

### Tabela `email_tokens`

Declarada em `apps/api/src/auth/email-tokens.table.ts`.

| Coluna | Conteúdo |
|---|---|
| `id` | SHA-256 do token. Chave primária. |
| `purpose` | Para que o token serve: `email-verification` ou `password-reset` (`email_tokens_purpose_check`). |
| `user_id` | A conta. |
| `email` | O endereço para o qual o token foi enviado. |
| `fingerprint` | Só em tokens de redefinição de senha: o SHA-256 do hash da senha na hora do envio. |
| `created_at`, `expires_at` | Datas de envio e de vencimento, pelo relógio da aplicação. |

- A tabela só tem tokens ainda não usados: um token usado é apagado.
- A cada token gravado, o store apaga antes os tokens já vencidos, das duas finalidades: é o que o contrato do `EmailTokenStore` do pacote pede. Uma falha nesse `DELETE` falha a gravação, e nenhum token fica guardado sem ter sido enviado.
- Não há teto de tokens pendentes. O que limita o crescimento da tabela é o [limite de requisições](#limite-de-requisições) das rotas que enviam email.

### Store de sessões

A aplicação não tem sessões: o login devolve tokens, e nada cria uma sessão. Mesmo assim, a redefinição do pacote encerra as sessões da conta e, com `NODE_ENV=production`, a aplicação não sobe sem um store de sessões registrado. O `EmptySessionStore` cumpre esse papel: é o store em memória do pacote, registrado de propósito, e fica sempre vazio.

Uma aplicação que passe a usar sessões em cookie troca esse store por um no banco.

### Job de limpeza

O `ExpiredTokensJob`, de `apps/api/src/auth/expired-tokens.job.ts`, apaga a cada hora cheia o que venceu, haja ou não gravações. É um `@Cron(CronExpression.EVERY_HOUR)` do `@nestjs/schedule`, registrado com `ScheduleModule.forRoot()` no `AppModule`. O job só chama o `deleteExpired(now)` de cada store e o `deleteExpiredInvitations(now)` do `OrganizationsService`, com o relógio do processo; as queries ficam nos stores e no repositório.

| Tabela | O que sai |
|---|---|
| `refresh_tokens` | Os tokens de famílias que passaram do vencimento absoluto (`family_expires_at`). |
| `revoked_refresh_token_families` | As revogações de famílias vencidas. |
| `email_tokens` | Os tokens vencidos, das duas finalidades. |
| `organization_invitations` | Os convites vencidos. Veja [Convites](organizacoes.md#vencimento). |

- Com várias instâncias, todas rodam o job na mesma hora. Não há lock: os `DELETE` são idempotentes, e a instância que chega depois apaga zero linhas.
- Uma falha vai para o log pelo próprio `@nestjs/schedule` (contexto `Scheduler`), e a hora seguinte tenta de novo.
- O horário segue o fuso do servidor. Uma rodada em andamento quando a aplicação encerra não é esperada.

## Configuração

| Variável | Descrição |
|---|---|
| `JWT_SECRET` | Segredo que assina os access tokens. Precisa ter 32 bytes ou mais; com um menor a aplicação não sobe. Gere um por ambiente com `openssl rand -base64 32`. |
| `EMAIL_VERIFICATION_URL` | Página do front end que o link de verificação abre: `https://app.example.com/verify-email`; no ambiente local, `http://localhost:3000/verify-email`. Obrigatória; uma URL `http://` ou `https://`. |
| `PASSWORD_RESET_URL` | Página do front end que o link de redefinição abre: `https://app.example.com/reset-password`; no ambiente local, `http://localhost:3000/reset-password`. Obrigatória; uma URL `http://` ou `https://`. |

Ficam no namespace `auth` (`jwtSecret`, `emailVerificationUrl`, `passwordResetUrl`). O token é acrescentado às URLs como `?token=`; uma query string que a URL já tenha é mantida. Veja [Configuração](configuracao.md).

As validades não são variáveis de ambiente. São constantes de `apps/api/src/config/auth.config.ts`, e mudar uma delas é editar a constante:

| Constante | Valor | Validade de |
|---|---|---|
| `ACCESS_TOKEN_TTL` | `15m` | Access token. |
| `REFRESH_TOKEN_TTL` | `30d` | Refresh token, contada de cada emissão. |
| `REFRESH_TOKEN_FAMILY_TTL` | `90d` | Família de refresh tokens, contada do login. |
| `EMAIL_VERIFICATION_TTL_HOURS` | `24` | Link de verificação de email. |
| `PASSWORD_RESET_TTL_HOURS` | `1` | Link de redefinição de senha. |

O `AppModule` passa os valores ao `AuthenticationModule`.

## Rotas fechadas por padrão

O `AuthenticationModule`, registrado no `AppModule`, instala um guard global. Toda rota exige um access token válido, inclusive as que vierem a ser criadas. Só atende sem token a rota marcada com `@Public()`, no método ou no controller. A rota fechada leva também `@ApiBearerAuth()`, para o [documento OpenAPI](pipeline-http.md#autenticação-no-documento) pedir o token nela.

Rotas públicas hoje: `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/email/verify`, `POST /auth/password/forgot`, `POST /auth/password/reset`, `GET /health` e `GET /ready`. `/docs` e `/docs-json` não passam pelo guard.

O guard roda antes da validação de entrada: um body inválido numa rota fechada, sem token, recebe 401, e não 400.

Um token válido não basta: a rota também declara quem pode chamá-la, com `@Can.Anyone()` ou `@Can()`, ou responde 403. Veja [Autorização](autorizacao.md).

## Usuário autenticado

A cada requisição, o `JwtAuthProvider` confere o token e carrega a conta do banco pelo `sub`. Por isso uma mudança de papel vale na requisição seguinte, e o token de uma conta apagada deixa de funcionar.

O usuário autenticado é do tipo `UserAccount`, exportado por `apps/api/src/users/users.service.ts`: a linha da tabela sem o hash da senha.

| Onde | Como ler |
|---|---|
| Controller | `@CurrentUser() user: UserAccount`, ou `@CurrentUser('id') userId: string` para um campo. |
| Service | Injete `AuthenticationContext` e chame `requireUser()`. |

Numa rota pública, `@CurrentUser()` entrega `null`.

## Respostas 401

Todas seguem o formato de [Erros](pipeline-http.md#erros).

| Situação | `type` | `WWW-Authenticate` |
|---|---|---|
| Rota fechada, requisição sem token | `/problems/missing_credentials` | `Bearer realm="api"` |
| Token malformado, com assinatura errada, vencido, com um `sub` que não é ID de usuário ou de conta que não existe mais | `/problems/unauthorized` | `Bearer` com `error="invalid_token"`, o sinal para o cliente fazer login de novo |
| Login com email ou senha errados | `/problems/invalid_credentials` | ausente |
| Refresh com token desconhecido, vencido, revogado ou já gasto | `/problems/invalid_refresh_token` | ausente |

## Limite de requisições

O cadastro, o login, o reenvio do email de verificação e o pedido de redefinição de senha têm limite próprio, menor que o padrão; as outras rotas de `/auth` só têm o limite padrão. Os valores e o motivo de cada um estão em [Limites](pipeline-http.md#limites). Não há bloqueio de conta por tentativas de senha.

## Nos testes

- `createTestApp` troca o `PasswordHasher` por um de custo mínimo (`logN: 10`). Com o custo real, cada hash leva cerca de 0,3 s e 128 MiB.
- Para autenticar um usuário de teste sem passar pelo login: `signIn(app, email)`, de `apps/api/test/create-test-app.ts`, cria a conta e devolve `{ accessToken, expiresIn, refreshToken }`, emitidos por `TokenService.issue`. O email fica verificado, salvo com `{ verified: false }`.
- Os dois stores rodam a suíte de contrato do pacote, `authenticationStoreContract` de `@nestjs/authentication/testing`, com as corridas (`concurrent: true`): em `apps/api/src/auth/refresh-token.store.int-spec.ts` e `apps/api/src/auth/email-token.store.int-spec.ts`. O vencimento dos tokens de email é provado por essa suíte, não por um e2e.
- `apps/api/src/auth/expired-tokens.job.int-spec.ts` grava linhas vencidas e válidas nas quatro tabelas, chama o método do job e confere que só as vencidas saíram.
- `apps/api/test/auth.e2e-spec.ts` cobre as rotas de `/auth`, cada uma com o caminho feliz e o erro principal. As respostas do cadastro e do login passam nos schemas, e o documento OpenAPI traz o schema e o exemplo do par de tokens. Mantém um teste que entra pelo login real e chama uma rota fechada, e outro que sobe a aplicação com `NODE_ENV=production`, em que o pacote recusa guardar tokens em memória.
- O e2e lê os links na [caixa de teste](email.md#nos-testes): `mailbox(app).assertSent({ to }).link('/verify-email')`, ou `link('/reset-password')`, e o token em `searchParams.get('token')`.
- O email de redefinição sai depois da resposta, então o teste espera os pedidos em andamento antes de ler a caixa: `await app.get(PasswordResetService).onModuleDestroy()`. Depois disso, `mailbox(app).assertSent({ to })` acha o email, ou a caixa está vazia de fato. O aviso de senha alterada também: `await app.get(PasswordChangedNotifier).onModuleDestroy()`. As regras do aviso (o envio, a conta apagada, a falha no log) estão em `apps/api/src/auth/password-changed.notifier.spec.ts`, com um `Subject` no lugar de `AuthenticationEvents.events$`.
- O Vitest fixa `EMAIL_VERIFICATION_URL` em `https://app.example.com/verify-email` e `PASSWORD_RESET_URL` em `https://app.example.com/reset-password`.

Para testar os emails no ambiente local, sem front end, veja [Testar os emails no ambiente local](../how-to/testar-emails-no-ambiente-local.md).

## Peças

| Arquivo | Papel |
|---|---|
| `apps/api/src/app.module.ts` | Registra o `AuthenticationModule`, com o segredo, as validades e as URLs do namespace `auth`, e o `ScheduleModule`. |
| `apps/api/src/auth/auth.module.ts` | `AuthModule`: as rotas, o service, o provider, os stores, os handlers de email e o job de limpeza. |
| `apps/api/src/auth/auth.controller.ts` | As rotas de `/auth`. |
| `apps/api/src/auth/auth.service.ts` | `AuthService`: no cadastro, faz o hash e cria a conta com a organização dela, por `OrganizationsService.createWithOwner`, e envia o link, ou a partir do convite, por `OrganizationsService.createFromInvitation`; confere a senha e emite os tokens no login; troca e revoga refresh tokens; `verifyEmail`; `resendEmailVerification` apaga os links pendentes da conta e envia outro; `requestPasswordReset` e `resetPassword`. |
| `apps/api/src/auth/auth.schemas.ts` | Schemas Zod dos bodies; o do cadastro é um `z.xor` das duas formas. |
| `apps/api/src/auth/auth.mapper.ts` | Os schemas das respostas, com exemplo, e `toTokenPairResponse`. |
| `apps/api/src/auth/auth.errors.ts` | `InvalidEmailVerificationTokenError` e `InvalidPasswordResetTokenError`. |
| `apps/api/src/auth/jwt-auth.provider.ts` | `JwtAuthProvider`: autentica o `Authorization: Bearer` e carrega o usuário. Declara o tipo do usuário para o pacote. |
| `apps/api/src/auth/email-verification.handler.ts` | `MailEmailVerificationHandler`: envia o email de verificação e pede ao `UsersService` para marcar a conta. |
| `apps/api/src/auth/password-reset.handler.ts` | `MailPasswordResetHandler`: acha a conta do email, envia o link e grava o hash novo. |
| `apps/api/src/auth/password-changed.notifier.ts` | `PasswordChangedNotifier`: envia o aviso de senha alterada no evento `password-reset`. |
| `apps/api/src/auth/refresh-token.store.ts` | `DrizzleRefreshTokenStore`. |
| `apps/api/src/auth/refresh-tokens.table.ts` | Tabelas `refresh_tokens` e `revoked_refresh_token_families`. |
| `apps/api/src/auth/email-token.store.ts` | `DrizzleEmailTokenStore`. |
| `apps/api/src/auth/email-tokens.table.ts` | Tabela `email_tokens`. |
| `apps/api/src/auth/session.store.ts` | `EmptySessionStore`. |
| `apps/api/src/auth/expired-tokens.job.ts` | `ExpiredTokensJob`: o [job de limpeza](#job-de-limpeza). |
| `apps/api/src/users/users.service.ts` | `markEmailVerified` e `setPasswordHash`; veja [Usuários](usuarios.md#usersservice). |
| `apps/api/src/config/auth.config.ts` | Namespace `auth` e as constantes das validades. |
| `apps/api/src/mail/templates/email-verification.html` | O corpo do email de verificação. |
| `apps/api/src/mail/templates/password-reset.html` | O corpo do email de redefinição. |
| `apps/api/src/mail/templates/password-changed.html` | O corpo do aviso de senha alterada. |
