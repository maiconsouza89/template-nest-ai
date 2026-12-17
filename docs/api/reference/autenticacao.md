# Autenticação

Referência do cadastro, do login, da sessão, do logout, da verificação de email, da redefinição e da troca de senha e de como as rotas são protegidas. As rotas com que a conta logada cuida da própria segurança (trocar a senha, ver e encerrar sessões, excluir a conta) estão em [Conta](conta.md). A autenticação usa o pacote `@nestjs/authentication`: o `SignInService` e o `SessionCookieProvider` para a sessão, o `EmailVerificationService` para a verificação de email e o `PasswordResetService` para a redefinição de senha. O porquê está no [ADR 0023](../../adr/0023-guardar-a-sessao-do-navegador-no-banco-da-api.md).

## Rotas

Ficam sob `/api/v1`.

| Rota | Acesso | Body | Resposta | Erros |
|---|---|---|---|---|
| `POST /auth/register` | Pública | `{ name, email, password, organizationName? }` ou `{ name, email, password, invitationToken }` | 201 com a conta, no mesmo formato de [`GET /users/me`](usuarios.md#rotas): `{ id, email, name, emailVerified, role, createdAt, updatedAt }` | 400 `validation_error`, 409 `email_already_registered`, 429 `too_many_requests`; com `invitationToken`, também 403 `invitation_email_mismatch` e 422 `invalid_invitation_token` |
| `POST /auth/login` | Pública | `{ email, password }` | 200 com a conta, no formato de `GET /users/me`, e o cookie da sessão em `Set-Cookie` | 400 `validation_error`, 401 `invalid_credentials`, 403 de outra origem, 429 `too_many_requests` |
| `POST /auth/logout` | Qualquer usuário autenticado | nenhum | 204, sem corpo, com o `Set-Cookie` que apaga o cookie | 401 `missing_credentials`, 403 de outra origem |
| `POST /auth/email/verify` | Pública | `{ token }` | 200 com `{ "emailVerified": true }` | 400 `validation_error`, 422 `invalid_email_verification_token` |
| `POST /auth/email/verification` | Qualquer usuário autenticado | nenhum | 202, sem corpo | 401, 429 `too_many_requests` |
| `POST /auth/password/forgot` | Pública | `{ email }` | 202, sem corpo | 400 `validation_error`, 429 `too_many_requests` |
| `POST /auth/password/reset` | Pública | `{ token, password }` | 200 com `{ "passwordReset": true }` | 400 `validation_error`, 422 `invalid_password_reset_token` |

As rotas de email estão em [Verificação de email](#verificação-de-email) e [Redefinição de senha](#redefinição-de-senha).

Toda rota declara a sua resposta de sucesso no [OpenAPI](pipeline-http.md#o-que-entra-no-documento). Os corpos vêm de schemas Zod de `apps/api/src/auth/auth.mapper.ts`, cada um com um `example`, e os tipos que o controller devolve são inferidos deles:

| Schema | Componente | Rotas |
|---|---|---|
| `userResponseSchema`, de `users` | `UserResponse` | `register`, `login` |
| `emailVerifiedResponseSchema` | `EmailVerifiedResponse` | `email/verify` |
| `passwordResetResponseSchema` | `PasswordResetResponse` | `password/reset` |

O login responde a conta, e a sessão vai só no `Set-Cookie`. As rotas sem corpo declaram o status: `logout` com `@ApiNoContentResponse`, `email/verification` e `password/forgot` com `@ApiAcceptedResponse`.

### Cadastro

- `name`: o [nome da conta](usuarios.md#nome-da-conta), obrigatório nas duas formas: de 1 a 100 caracteres, sem contar os espaços das pontas, que são removidos. Ausente, vazio, só de espaços ou longo demais responde 400 `validation_error`.
- `email`: um endereço válido, de até 254 caracteres. É gravado sem espaços nas pontas e em minúsculas; veja [Usuários](usuarios.md#email).
- `password`: de 12 a 128 caracteres, contados como o JavaScript conta (`String.length`): um emoji conta dois. Não há regra de mistura de letras, números e símbolos.
- O body tem uma de duas formas, nunca as duas: sem `invitationToken`, a conta nasce dona de uma organização nova; com ele, nasce membro da organização do convite. Veja [Cadastro a convite](#cadastro-a-convite).
- `organizationName`: opcional. De 1 a 100 caracteres, sem contar os espaços das pontas, que são removidos. É o nome da organização criada com a conta; sem ele, ela se chama "Minha organização" (`DEFAULT_ORGANIZATION_NAME`, em `auth.service.ts`). Vazio, só de espaços ou longo demais responde 400. Veja [Organizações](organizacoes.md).
- **Cada forma recusa o campo da outra.** `organizationName` e `invitationToken` juntos respondem 400 `validation_error`, com um erro em cada um dos dois campos. O schema é um `z.xor` em que cada ramo declara o campo do outro como `z.never().optional()`: sem isso, com `organizationName` opcional, o body de um convite casaria também com o primeiro ramo. No OpenAPI, o campo recusado aparece com `not: {}`.
- `invitationToken`: o token do link do convite, de 1 a 512 caracteres, como no aceite.
- O `PasswordHasher` recusa uma senha que passa de 4096 bytes depois da normalização NFKC, o que só acontece com caracteres que a normalização expande. O schema não confere isso: o cadastro responde 500, e a redefinição, 422 `invalid_password_reset_token`, sem gastar o token.
- Qualquer outro campo do body é ignorado: a conta nasce com `role: 'user'` e, sem `invitationToken`, `emailVerified: false`.
- O banco guarda só o hash da senha, feito com scrypt pelo `PasswordHasher` do pacote.
- A conta, a organização e o vínculo da conta como `owner` dela são gravados num único `@Transactional()` (`OrganizationsService.createWithOwner`): quando qualquer escrita falha, nenhuma fica. O hash da senha é feito antes de a transação abrir.
- **O 409 `email_already_registered` revela que o endereço tem conta.** É um desvio consciente da recomendação da OWASP, de responder igual para um email novo e um já cadastrado. O que o contém é o limite de 10 cadastros por minuto por IP. O motivo é o login automático depois do cadastro, no [web](../../web/reference/paginas-de-conta.md#cadastro): uma resposta sempre igual não diria ao cliente se a conta foi criada. A resposta genérica (sempre 202, com um aviso por email ao dono de um endereço já cadastrado) fica para quando um projeto precisar esconder quem tem conta, e exige abrir mão do login automático.
- **O cadastro não abre sessão.** Quem se cadastra chama o login em seguida, e é o login que grava a sessão; veja [Login](#login).
- Depois de criar a conta, o cadastro sem convite envia o email de verificação, fora da transação, e só então responde. Uma falha no envio não desfaz o cadastro. Veja [Email no cadastro](#email-no-cadastro).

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
- Com a senha certa, o `AuthService` lê a conta e só então abre a sessão, pelo `SignInService.signIn()`. O pacote grava a sessão no banco e põe o cookie na resposta; veja [Sessão](#sessão).
- **A sessão que a requisição trazia termina.** Um login com o cookie de outra sessão, da mesma conta ou de outra, apaga aquela sessão e abre uma nova, contra fixação de sessão. Um login recusado não mexe nela.
- Cada login abre uma sessão. Dois logins da mesma conta, em dois navegadores, são duas sessões independentes. A conta as vê e encerra pelas [rotas de sessões](conta.md#sessões).
- A sessão guarda o user agent e o IP da requisição que a abriu; veja [O que a sessão guarda](#o-que-a-sessão-guarda).
- Um login que chega de outra origem (com `Origin` ou `Sec-Fetch-Site` de outro site) recebe 403, e nenhuma sessão é aberta; veja [Outra origem](#outra-origem).
- O login não refaz o hash. Uma mudança no custo do `PasswordHasher` vale só para senhas novas ou redefinidas; as contas antigas seguem com o hash que têm.
- Uma conta com o email não verificado faz login; veja [Verificação de email](#verificação-de-email).

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "email": "ana@example.com", "password": "correct horse battery" }
```

```http
HTTP/1.1 200 OK
Set-Cookie: __Host-sid=ZDAJLsyVBFLs9NJBYeKgqcyue0x1bC64z1gvvKVKvFo; Max-Age=604800; Path=/; HttpOnly; Secure; SameSite=Lax

{
  "id": "0198c0de-0000-7000-8000-000000000000",
  "email": "ana@example.com",
  "name": "Ana Souza",
  "emailVerified": true,
  "role": "user",
  "createdAt": "2026-12-01T12:00:00.000Z",
  "updatedAt": "2026-12-01T12:00:00.000Z"
}
```

### Logout

Termina a sessão do cookie: ela é apagada do banco, e o cookie seguinte com o mesmo token recebe 401. As outras sessões da conta continuam valendo.

- A rota é fechada: exige uma sessão válida. Sem ela, 401 `missing_credentials`.
- A resposta traz `Set-Cookie: __Host-sid=; Max-Age=0`, que apaga o cookie de quem o guarda.

## Sessão

- O cookie é `__Host-sid`, o nome de `SESSION_COOKIE_NAME`, em `apps/api/src/config/auth.config.ts`. Ele é `HttpOnly`, `Secure`, `SameSite=Lax`, com `Path=/` e sem `Domain`, os padrões do pacote. O `Max-Age` é o prazo absoluto da sessão, 7 dias.
- O valor é um token opaco, de 32 bytes aleatórios em base64url. O banco guarda só o SHA-256 dele, na tabela [`sessions`](#tabela-sessions): o token existe só no cookie.
- **Dois prazos.** A sessão termina depois de 1 dia sem requisição (`idleTtl`) ou 7 dias depois do login, por mais que seja usada (`absoluteTtl`). Depois disso o usuário faz login de novo.
- **A atividade é gravada no máximo uma vez por minuto** (`touchInterval`): uma requisição que chega até 1 minuto depois da última gravação não escreve no banco.
- **Revogar é apagar.** O logout, a [redefinição de senha](#o-que-a-redefinição-faz), a [troca de senha](#troca-de-senha) (as outras sessões), o [encerramento](conta.md#sessões) pela própria conta e a [exclusão da conta](conta.md#exclusão-da-conta) terminam a sessão na requisição seguinte: não há token que siga valendo até vencer.
- O cookie não muda enquanto a sessão dura: o pacote não o regrava a cada requisição. A exceção é a troca de senha, que dá à sessão um token novo.

O cliente devolve o cookie em toda requisição a uma rota fechada:

```http
GET /api/v1/users/me
Cookie: __Host-sid=ZDAJLsyVBFLs9NJBYeKgqcyue0x1bC64z1gvvKVKvFo
```

O cliente da API é o [servidor do web](../../web/reference/sessao.md), que guarda o token no seu próprio cookie e o reenvia nesse header. O navegador não fala com a API.

### O que a sessão guarda

Toda sessão nova guarda, na coluna `metadata` da tabela [`sessions`](#tabela-sessions), o que a conta precisa para reconhecê-la depois:

| Chave | Valor |
|---|---|
| `userAgent` | O header `User-Agent` da requisição que abriu a sessão, cortado em 512 caracteres. |
| `ip` | O IP do cliente, o que a API resolve pelos [proxies confiáveis](pipeline-http.md#proxies-confiáveis). |

- Quem preenche é `sessionMetadata`, de `apps/api/src/auth/session-metadata.ts`, registrada na opção `session.metadata` do `AuthenticationModule`, em `app.module.ts`. O pacote a chama em todo `signIn`, sem o `AuthService` passar nada.
- Vale para toda abertura de sessão. Hoje só o login abre uma.
- O que a requisição não traz fica de fora: sem `User-Agent`, não há a chave `userAgent`.
- **Nenhum dos dois sai numa resposta.** A lista de sessões devolve só o nome do navegador e o do sistema, lidos do user agent; veja [Conta](conta.md#navegador-e-sistema).
- **O user agent é o que o cliente declara.** Serve para a pessoa reconhecer as próprias sessões, e não prova nada. Quem chama a API é o servidor do web, que repassa o `User-Agent` do navegador; sem o repasse, toda sessão teria o user agent do Node. Veja [Sessão no web](../../web/reference/sessao.md).

### Outra origem

`app.enableCsrfProtection()`, em `apps/api/src/configure-app.ts`, recusa com 403 toda escrita (`POST`, `PUT`, `PATCH`, `DELETE`) que um navegador manda de outra origem, com ou sem sessão. A decisão vem dos headers `Sec-Fetch-Site`, `Origin` e `Host`.

| Requisição | Resultado |
|---|---|
| Sem `Sec-Fetch-Site` nem `Origin`: o servidor do web, `curl`, um script | Passa. |
| `Sec-Fetch-Site: same-origin` ou `none`, ou `Origin` igual ao `Host` | Passa. |
| `Origin` de uma origem de `CORS_ORIGINS` | Passa nas rotas públicas. Um login dessa origem ainda recebe 403, do pacote: o `session.trustedOrigins` fica vazio. |
| Qualquer outra, com `Origin` ou `Sec-Fetch-Site` de outro site | 403, no [formato de erro](pipeline-http.md#erros). |

- `GET`, `HEAD` e `OPTIONS` sempre passam.
- O servidor do web não repassa o `Origin` nem o `Sec-Fetch-Site` do navegador. Se repassasse, a API recusaria as escritas dele.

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
- A rota não exige sessão: quem abre o link pode não estar logado naquele aparelho.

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
5. A API troca a senha, termina as sessões da conta e avisa a conta por email.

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
| Termina as sessões | Todas as sessões da conta, pelo `reset()` do pacote. Quem conhecia a senha antiga faz login de novo, em todos os aparelhos, já na requisição seguinte. |
| Invalida os outros links | Os links de redefinição pendentes da conta são apagados. |
| Marca o email como verificado | O link chegou ao endereço, e isso prova que ele é da conta. Veja [Verificação de email](#verificação-de-email). |
| Avisa a conta | Um email "Sua senha foi alterada" para o endereço da conta, sem link: diz quando, que os outros aparelhos foram desconectados e, se não foi a pessoa, que peça outra redefinição. Veja [O aviso de senha alterada](#o-aviso-de-senha-alterada). |

- A redefinição não faz login: o cliente chama `POST /auth/login` com a senha nova.

### O aviso de senha alterada

O `PasswordChangedNotifier`, de `apps/api/src/auth/password-changed.notifier.ts`, envia o email nos dois casos em que a senha muda: na redefinição, ouvindo o evento `password-reset` do pacote, em `AuthenticationEvents.events$`, sem mudar o fluxo do pacote; e na [troca de senha](#troca-de-senha), pelo método público `passwordChanged(userId)`, que o `AuthService` chama e que volta na hora, sem esperar o envio.

- O email sai depois da resposta. Uma falha no envio vai para o log (`Could not mail that the password was changed`, com o `userId`); a senha nova continua valendo e a resposta da rota não muda.
- Usa o template `password-changed`, com o assunto `Sua senha foi alterada`. A hora vai em UTC, com o dia por extenso. Veja [Email](email.md#templates).
- Ao encerrar, a aplicação espera os envios em andamento.

## Troca de senha

A conta logada troca a própria senha em `POST /users/me/password`, uma rota da feature `account`; a rota, o body e os erros estão em [Conta](conta.md#trocar-a-senha). A regra é do `AuthService.changePassword`:

1. Confere a senha atual contra o hash da conta. Sem credenciais, a senha é conferida contra um hash fictício, como no login. Senha errada: `InvalidPasswordError` (422 `invalid_password`), e nada muda.
2. Grava o hash da senha nova por `UsersService.replacePasswordHash`, uma escrita condicional: só troca se o hash ainda for o que acabou de ser conferido. De duas trocas simultâneas, uma grava e a outra recebe o mesmo 422.
3. Pede o [aviso de senha alterada](#o-aviso-de-senha-alterada), por `PasswordChangedNotifier.passwordChanged()`, logo depois da gravação: o que falhar adiante não impede o aviso de uma senha que já mudou.
4. Dá um token novo à sessão da requisição, por `SignInService.rotateSession()`: a resposta leva o `Set-Cookie` novo, e o cookie antigo deixa de valer.
5. Termina as outras sessões da conta, por `SessionService.revokeAll(userId, { except })`.

- **Quem troca continua logado, e os outros saem.** É o contrário da [redefinição](#o-que-a-redefinição-faz), que termina todas as sessões e não faz login.
- A senha nova segue as regras do [cadastro](#cadastro), pelo `newPasswordSchema`; a atual, só o teto de 1024 caracteres, como no login.
- A senha nova pode ser igual à atual, e a conta com o email não verificado também troca.
- A troca não mexe na verificação do email nem nos links de redefinição pendentes; um link pendente deixa de valer porque a senha mudou depois do envio. Veja [Token](#token).
- Se a sessão da requisição terminou no meio (encerrada de outro navegador, ou rotacionada por outra troca), a senha fica trocada, as sessões da conta terminam, o aviso sai, e a resposta é 401 `missing_credentials`.
- `AuthService.confirmPassword(userId, password)` é a mesma conferência, sem troca: é o que a [exclusão da conta](conta.md#exclusão-da-conta) chama antes de excluir.

## Armazenamento

Cada store se registra no pacote com `AuthenticationStorage.registerSource`, e só os services do pacote o chamam. As sessões e os tokens de email ficam no PostgreSQL.

| Store | Arquivo | Registro | Guarda |
|---|---|---|---|
| `DrizzleSessionStore` | `apps/api/src/auth/session.store.ts` | `{ sessions: this }` | As sessões. |
| `DrizzleEmailTokenStore` | `apps/api/src/auth/email-token.store.ts` | `{ emailTokens: this }` | Os tokens de email, das duas finalidades. |

- Com `NODE_ENV=production`, a aplicação não sobe se as sessões ou os tokens de email fossem ficar em memória, isto é, sem o store registrado.
- `user_id` não tem chave estrangeira para `users`, nas duas tabelas. A [exclusão da conta](conta.md#exclusão-da-conta) termina as sessões dela na mesma transação; as que sobrarem de uma conta apagada de outro jeito, e os tokens, ficam até vencer e não servem para nada: a sessão de uma conta que não existe é apagada na requisição que a traz, e um token de email dela não confirma nem troca nada.
- Os vencidos saem pelo [job de limpeza](#job-de-limpeza).

### Tabela `sessions`

Declarada em `apps/api/src/auth/sessions.table.ts`, criada pela migration `20261209010909_replace_refresh_tokens_with_sessions`, que também apaga as tabelas dos refresh tokens.

| Coluna | Conteúdo |
|---|---|
| `id` | SHA-256 do token do cookie. Chave primária. |
| `user_id` | A conta. |
| `created_at` | O login. |
| `expires_at` | O prazo absoluto, 7 dias depois do login. A atividade não o move. |
| `last_active_at` | A última atividade gravada, de onde conta o prazo de inatividade. |
| `mfa` | O segundo fator: `pending`, `verified` ou nulo (`sessions_mfa_check`). O template não usa segundo fator, e a coluna fica nula. |
| `metadata` | O user agent e o IP da requisição que abriu a sessão; veja [O que a sessão guarda](#o-que-a-sessão-guarda). |

- O store grava campos nomeados, e o pacote confere o vencimento ao ler: uma sessão vencida pode continuar na tabela até o job de limpeza.
- A gravação da atividade é um `UPDATE` condicional: só move `last_active_at` para a frente, e só numa sessão que ainda existe. Uma sessão apagada por um logout continua apagada.
- O apagamento diz se foi esta chamada que apagou a linha: de um logout e de outra operação sobre a mesma sessão, só um vence.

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

### Job de limpeza

O `ExpiredTokensJob`, de `apps/api/src/auth/expired-tokens.job.ts`, apaga a cada hora cheia o que venceu, haja ou não gravações. É um `@Cron(CronExpression.EVERY_HOUR)` do `@nestjs/schedule`, registrado com `ScheduleModule.forRoot()` no `AppModule`. O job só chama o `deleteExpired(now)` de cada store e o `deleteExpiredInvitations(now)` do `OrganizationsService`, com o relógio do processo; as queries ficam nos stores e no repositório.

| Tabela | O que sai |
|---|---|
| `sessions` | As sessões que passaram do prazo absoluto (`expires_at`). Uma sessão que venceu por inatividade é recusada desde então, e sai quando chega a esse prazo. |
| `email_tokens` | Os tokens vencidos, das duas finalidades. |
| `organization_invitations` | Os convites vencidos. Veja [Convites](organizacoes.md#vencimento). |

- Com várias instâncias, todas rodam o job na mesma hora. Não há lock: os `DELETE` são idempotentes, e a instância que chega depois apaga zero linhas.
- Uma falha vai para o log pelo próprio `@nestjs/schedule` (contexto `Scheduler`), e a hora seguinte tenta de novo.
- O horário segue o fuso do servidor. Uma rodada em andamento quando a aplicação encerra não é esperada.

## Configuração

| Variável | Descrição |
|---|---|
| `EMAIL_VERIFICATION_URL` | Página do front end que o link de verificação abre: `https://app.example.com/verify-email`; no ambiente local, `http://localhost:3000/verify-email`. Obrigatória; uma URL `http://` ou `https://`. |
| `PASSWORD_RESET_URL` | Página do front end que o link de redefinição abre: `https://app.example.com/reset-password`; no ambiente local, `http://localhost:3000/reset-password`. Obrigatória; uma URL `http://` ou `https://`. |

Ficam no namespace `auth` (`emailVerificationUrl`, `passwordResetUrl`). O token é acrescentado às URLs como `?token=`; uma query string que a URL já tenha é mantida. Veja [Configuração](configuracao.md).

A sessão não tem variável de ambiente nem segredo: o token é aleatório, e o banco guarda o hash dele. Os prazos são constantes de `apps/api/src/config/auth.config.ts`, e mudar um deles é editar a constante:

| Constante | Valor | Validade de |
|---|---|---|
| `SESSION_COOKIE_NAME` | `__Host-sid` | O nome do cookie da sessão, que o documento OpenAPI também declara. |
| `SESSION_IDLE_TTL` | `1d` | Sessão sem requisição. |
| `SESSION_ABSOLUTE_TTL` | `7d` | Sessão, contada do login, por mais que seja usada. É também o `Max-Age` do cookie. |
| `SESSION_TOUCH_INTERVAL` | `1m` | Intervalo mínimo entre duas gravações da atividade de uma sessão. |
| `EMAIL_VERIFICATION_TTL_HOURS` | `24` | Link de verificação de email. |
| `PASSWORD_RESET_TTL_HOURS` | `1` | Link de redefinição de senha. |

Os três prazos da sessão são os padrões do `@nestjs/authentication`. O OWASP sugere de 15 a 30 minutos de inatividade para aplicações de baixo risco; um projeto ajusta `SESSION_IDLE_TTL` ao risco dele. O `AppModule` passa os valores ao `AuthenticationModule`.

## Rotas fechadas por padrão

O `AuthenticationModule`, registrado no `AppModule`, instala um guard global. Toda rota exige uma sessão válida, inclusive as que vierem a ser criadas. Só atende sem sessão a rota marcada com `@Public()`, no método ou no controller. A rota fechada leva também `@ApiCookieAuth()`, para o [documento OpenAPI](pipeline-http.md#autenticação-no-documento) pedir o cookie nela.

Rotas públicas hoje: `POST /auth/register`, `POST /auth/login`, `POST /auth/email/verify`, `POST /auth/password/forgot`, `POST /auth/password/reset`, `GET /health` e `GET /ready`. `/docs` e `/docs-json` não passam pelo guard.

O guard roda antes da validação de entrada: um body inválido numa rota fechada, sem sessão, recebe 401, e não 400.

Uma sessão válida não basta: a rota também declara quem pode chamá-la, com `@Can.Anyone()` ou `@Can()`, ou responde 403. Veja [Autorização](autorizacao.md).

## Usuário autenticado

A cada requisição, o `SessionAuthProvider` recebe do pacote a sessão do cookie, já conferidos os dois prazos, e carrega a conta do banco pelo `user_id` dela. Por isso uma mudança de papel vale na requisição seguinte, e a sessão de uma conta apagada é apagada também. Um `user_id` que não é um UUID não chega à tabela `users`: vale como conta inexistente.

O usuário autenticado é do tipo `UserAccount`, exportado por `apps/api/src/users/users.service.ts`: a linha da tabela sem o hash da senha.

| Onde | Como ler |
|---|---|
| Controller | `@CurrentUser() user: UserAccount`, ou `@CurrentUser('id') userId: string` para um campo. |
| Service | Injete `AuthenticationContext` e chame `requireUser()`. |

Numa rota pública, `@CurrentUser()` entrega `null`.

## Respostas 401

Todas seguem o formato de [Erros](pipeline-http.md#erros), sem o header `WWW-Authenticate`.

| Situação | `type` |
|---|---|
| Rota fechada, requisição sem cookie, com um token desconhecido, de uma sessão vencida ou terminada, ou de uma conta que não existe mais | `/problems/missing_credentials` |
| Login com email ou senha errados | `/problems/invalid_credentials` |

Um cookie que não vale conta como "sem credenciais", e não como erro: os navegadores continuam mandando cookies velhos, e uma rota com `@Authenticate({ optional: true })` segue atendendo.

## Limite de requisições

O cadastro, o login, o reenvio do email de verificação e o pedido de redefinição de senha têm limite próprio, menor que o padrão; as outras rotas de `/auth` só têm o limite padrão. A troca de senha e a exclusão da conta, em `/users/me`, também têm limite próprio. Os valores e o motivo de cada um estão em [Limites](pipeline-http.md#limites). Não há bloqueio de conta por tentativas de senha.

## Nos testes

- `createTestApp` troca o `PasswordHasher` por um de custo mínimo (`logN: 10`). Com o custo real, cada hash leva cerca de 0,3 s e 128 MiB.
- Para autenticar um usuário de teste sem passar pelo login: `signIn(app, email)`, de `apps/api/test/create-test-app.ts`, cria a conta, abre uma sessão por `SessionService.create` e devolve `{ cookie, userId }`. O `cookie` é o header como o web o manda, `__Host-sid=<token>`: `.set('Cookie', cookie)`. O email fica verificado, salvo com `{ verified: false }`. Para uma conta que já existe, `sessionCookie(app, userId)` devolve só o cookie.
- Os dois stores rodam a suíte de contrato do pacote, `authenticationStoreContract` de `@nestjs/authentication/testing`, com as corridas (`concurrent: true`): em `apps/api/src/auth/session.store.int-spec.ts` e `apps/api/src/auth/email-token.store.int-spec.ts`. O vencimento dos tokens de email é provado por essa suíte, não por um e2e.
- `apps/api/src/auth/expired-tokens.job.int-spec.ts` grava linhas vencidas e válidas nas três tabelas, chama o método do job e confere que só as vencidas saíram.
- `apps/api/test/auth.e2e-spec.ts` cobre as rotas de `/auth`, cada uma com o caminho feliz e o erro principal. As respostas do cadastro e do login passam nos schemas. Cobre os atributos do cookie do login, o fim da sessão anterior no login e no logout, o 403 de uma escrita e de um login de outra origem, e o cookie de uma conta apagada. Mantém um teste que entra pelo login real e chama uma rota fechada, e outro que sobe a aplicação com `NODE_ENV=production`, em que o pacote recusa guardar sessões em memória.
- O e2e lê os links na [caixa de teste](email.md#nos-testes): `mailbox(app).assertSent({ to }).link('/verify-email')`, ou `link('/reset-password')`, e o token em `searchParams.get('token')`.
- O email de redefinição sai depois da resposta, então o teste espera os pedidos em andamento antes de ler a caixa: `await app.get(PasswordResetService).onModuleDestroy()`. Depois disso, `mailbox(app).assertSent({ to })` acha o email, ou a caixa está vazia de fato. O aviso de senha alterada também: `await app.get(PasswordChangedNotifier).onModuleDestroy()`. As regras do aviso (o envio, a conta apagada, a falha no log) estão em `apps/api/src/auth/password-changed.notifier.spec.ts`, com um `Subject` no lugar de `AuthenticationEvents.events$`.
- O Vitest fixa `EMAIL_VERIFICATION_URL` em `https://app.example.com/verify-email` e `PASSWORD_RESET_URL` em `https://app.example.com/reset-password`.

Para testar os emails no ambiente local, sem front end, veja [Testar os emails no ambiente local](../how-to/testar-emails-no-ambiente-local.md).

## Peças

| Arquivo | Papel |
|---|---|
| `apps/api/src/app.module.ts` | Registra o `AuthenticationModule`, com o cookie, os prazos e as URLs do namespace `auth`, e o `ScheduleModule`. |
| `apps/api/src/configure-app.ts` | Liga o `app.enableCsrfProtection()`; veja [Outra origem](#outra-origem). |
| `apps/api/src/auth/auth.module.ts` | `AuthModule`: as rotas, o service, o provider, os stores, os handlers de email e o job de limpeza. |
| `apps/api/src/auth/auth.controller.ts` | As rotas de `/auth`. |
| `apps/api/src/auth/auth.service.ts` | `AuthService`: no cadastro, faz o hash e cria a conta com a organização dela, por `OrganizationsService.createWithOwner`, e envia o link, ou a partir do convite, por `OrganizationsService.createFromInvitation`; confere a senha e abre a sessão no login; termina a sessão no logout; `changePassword` e `confirmPassword`, da [troca de senha](#troca-de-senha); `verifyEmail`; `resendEmailVerification` apaga os links pendentes da conta e envia outro; `requestPasswordReset` e `resetPassword`. |
| `apps/api/src/auth/auth.schemas.ts` | Schemas Zod dos bodies; o do cadastro é um `z.xor` das duas formas. |
| `apps/api/src/auth/auth.mapper.ts` | Os schemas das respostas, com exemplo, e `newPasswordSchema`, a regra da senha nova, que a feature `account` também usa. |
| `apps/api/src/auth/auth.errors.ts` | `InvalidEmailVerificationTokenError`, `InvalidPasswordResetTokenError` e `InvalidPasswordError`, o 422 `invalid_password` da troca de senha e da exclusão da conta. |
| `apps/api/src/auth/session-metadata.ts` | `sessionMetadata`: o user agent e o IP que a sessão nova guarda. |
| `apps/api/src/auth/session-auth.provider.ts` | `SessionAuthProvider`: autentica o cookie da sessão e carrega o usuário. Declara o tipo do usuário para o pacote. |
| `apps/api/src/auth/email-verification.handler.ts` | `MailEmailVerificationHandler`: envia o email de verificação e pede ao `UsersService` para marcar a conta. |
| `apps/api/src/auth/password-reset.handler.ts` | `MailPasswordResetHandler`: acha a conta do email, envia o link e grava o hash novo. |
| `apps/api/src/auth/password-changed.notifier.ts` | `PasswordChangedNotifier`: envia o aviso de senha alterada no evento `password-reset` e na troca de senha. |
| `apps/api/src/auth/session.store.ts` | `DrizzleSessionStore`. |
| `apps/api/src/auth/sessions.table.ts` | Tabela `sessions`. |
| `apps/api/src/auth/email-token.store.ts` | `DrizzleEmailTokenStore`. |
| `apps/api/src/auth/email-tokens.table.ts` | Tabela `email_tokens`. |
| `apps/api/src/auth/expired-tokens.job.ts` | `ExpiredTokensJob`: o [job de limpeza](#job-de-limpeza). |
| `apps/api/src/users/users.service.ts` | `markEmailVerified`, `setPasswordHash` e `replacePasswordHash`; veja [Usuários](usuarios.md#usersservice). |
| `apps/api/src/config/auth.config.ts` | Namespace `auth`, o nome do cookie e as constantes das validades. |
| `apps/api/src/mail/templates/email-verification.html` | O corpo do email de verificação. |
| `apps/api/src/mail/templates/password-reset.html` | O corpo do email de redefinição. |
| `apps/api/src/mail/templates/password-changed.html` | O corpo do aviso de senha alterada. |
