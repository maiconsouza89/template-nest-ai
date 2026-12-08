# Páginas de conta

Referência das páginas da autenticação no web: o que cada uma mostra em cada estado e a Server Action que ela dispara. O login, o logout e a renovação estão em [Sessão](sessao.md#login-e-logout); o padrão de erros dos formulários, em [Componentes](componentes.md#erros-de-formulário); as rotas da API, em [Autenticação](../../api/reference/autenticacao.md).

| Página | Caminho | Acesso | Server Action |
|---|---|---|---|
| Login | `/login` | só sem sessão | `login` |
| Cadastro | `/register` | só sem sessão | `register` |
| Verificar o email | `/verify-email?token=` | pública | `verifyEmail` e `resendEmailVerification` |
| Conta | `/account` | exige sessão | `resendEmailVerification` |

As ações ficam em `apps/web/src/features/auth/actions.ts`. O cabeçalho mostra **Entrar** e **Criar conta** a quem não tem sessão.

## Cadastro

`/register`, com o formulário `register-form.tsx`.

| Campo | Atributos | Mensagens |
|---|---|---|
| Email | `type="email"`, `autocomplete="email"`, até 254 caracteres | "Informe seu email", "Informe um email válido" |
| Senha | `autocomplete="new-password"`, de 12 a 128 caracteres | "Crie uma senha", "Use pelo menos 12 caracteres", "Use de 12 a 128 caracteres" |
| Nome da organização | `autocomplete="organization"`, até 100 caracteres | "Informe o nome da organização", "Use um nome de 1 a 100 caracteres" |

Os limites repetem os da API e ficam em `REGISTER_LIMITS`, de `register-form-state.ts`. A Server Action só confere que os campos vieram preenchidos e que o email tem forma de email: uma senha curta ou um nome só com espaços chega à API, e o 400 dela vira o erro do campo.

O que a ação `register` faz:

| Situação | Resultado |
|---|---|
| A API cria a conta (201) e aceita o login em seguida | Revoga a sessão que o navegador já tinha, grava o cookie novo e vai para `/account`. |
| A API cria a conta e o login falha (429, ou a API caiu no meio) | Revoga a sessão anterior, apaga o cookie e vai para `/login?notice=registered`, que mostra "Conta criada. Entre com sua senha". |
| 409 `email_already_registered` | Alerta "Já existe uma conta com este email", com um link para `/login`. Email e nome da organização continuam preenchidos; a senha, não. |
| 400 `validation_error` | Erro no campo de cada `errors[].path`, e uma linha no alerta do topo com link para o campo. |
| 429 `too_many_requests` | Alerta "Muitas tentativas. Aguarde um minuto e tente de novo." |
| A API não responde | Alerta "Algo deu errado. Tente de novo." |

- **O login automático** é um `POST /auth/login` com as mesmas credenciais: o cadastro da API não devolve tokens.
- **A ação espera até 30 s pelo cadastro**, e não os 10 s das outras chamadas. A API só responde depois de tentar enviar o email, o que passa de 15 s com o servidor SMTP lento; desistir antes mostraria um erro para uma conta que foi criada.
- **O 409 revela que o email tem conta.** É um desvio consciente da OWASP; veja [Autenticação](../../api/reference/autenticacao.md#cadastro).
- O link para "Esqueci a senha" entra no alerta do 409 quando a página existir.

## Verificar o email

`/verify-email?token=` é a página que o link do email de verificação abre; o endereço dela é a `EMAIL_VERIFICATION_URL` da API.

- **Abrir a página não confirma nada.** Ela mostra "Confirme o email da sua conta" e o botão **Confirmar email**, e não chama a API. Um prefetch ou um leitor de links não gasta o token.
- **O botão dispara a ação `verifyEmail`**, que manda o token em `POST /auth/email/verify`.
- **A resposta traz `Referrer-Policy: no-referrer`**, pelo `headers` do `apps/web/next.config.ts`: o token está na URL, e o navegador não a conta a ninguém. A lista `TOKEN_PAGES`, no mesmo arquivo, recebe as outras páginas de link de email.

| Situação | O que aparece |
|---|---|
| Confirmado, e o link era da conta da sessão | Vai para `/account?notice=email-verified`, com o alerta "Email confirmado". |
| Confirmado, sem sessão | "Email confirmado" e um link para `/login`, na própria página. |
| Confirmado, e o link era de outra conta que não a da sessão | "Email confirmado" e um link para `/account`, na própria página. |
| 422 `invalid_email_verification_token`, o 400 de um token malformado, ou link sem token | "Este link não vale mais", e, conforme a conta da sessão: com o email não verificado, o botão **Reenviar**; com o email já verificado, "O email da sua conta já está confirmado" e um link para `/account`; sem sessão, o link "Entre para pedir outro link". |
| Outro erro, ou a API não responde | Alerta "Não foi possível confirmar o email", com o botão ainda na página. |

- **A ação pergunta à API pela conta da sessão**, antes e depois de confirmar (`GET /users/me`): a resposta de `POST /auth/email/verify` não diz de quem era o link. O link era da conta da sessão quando o email dela passou de não verificado a verificado. A segunda pergunta só acontece nesse caso.
- **A ação renova a sessão**, se está na hora: sem isso, `/account` redirecionaria para `/session/refresh`, que perde o `?notice=`.
- **O formulário precisa de JavaScript.** O servidor lê o token da URL e só então entrega o botão, por streaming: assim o botão nunca aparece sem o token que envia. Sem JavaScript, a página mostra um aviso para ligá-lo. O `Referer`, que o login usa nesse caso, não existe aqui, por causa do `no-referrer`.

## Conta

`/account` mostra o email, o papel e a data de criação da conta. O que muda com a verificação do email:

| Estado da conta | O que aparece |
|---|---|
| `emailVerified: false` | O selo "Email não verificado" ao lado do email, e o alerta "Confirme seu email", com o botão **Reenviar**. |
| `emailVerified: true`, chegando por `?notice=email-verified` | O alerta "Email confirmado". |
| `emailVerified: true` | Nada além dos dados. |

O alerta de sucesso só aparece para uma conta que a API diz verificada: a query string, qualquer um escreve.

## Reenviar o link

A ação `resendEmailVerification` é a do botão **Reenviar**, em `/account` e em `/verify-email`. É uma ação fechada: renova a sessão, se está na hora, e chama `POST /auth/email/verification` com o access token. Ela não chama `getCurrentUser()`: a única coisa que faz é essa chamada, e o 401 dela é a checagem real.

O botão só aparece para uma conta com o email não verificado: para uma verificada, a API responde 202 e não envia nada.

| Situação | O que aparece |
|---|---|
| 202 | "Enviamos um novo link para o seu email." Os links enviados antes deixam de valer. |
| 429 `too_many_requests` | "Aguarde alguns minutos para pedir outro link." O limite da API é de 3 pedidos a cada 10 minutos. |
| Sem sessão | Vai para `/login?next=%2Faccount`. |
| 401 | Como numa página: `/session/refresh`, ou o login com `reauth=1`; veja [Sessão](sessao.md#onde-a-renovação-roda). |
| A API não responde | "Algo deu errado. Tente de novo." |

## Avisos entre páginas

Um sucesso que muda de página aparece na página de destino. O redirecionamento leva o nome do aviso na query string, e a página o lê num Server Component dentro de `<Suspense>`. Os nomes e os caminhos ficam em `apps/web/src/features/auth/notices.ts`.

| Caminho | Aviso | Quem redireciona |
|---|---|---|
| `/login?notice=registered` | "Conta criada. Entre com sua senha" | `register`, quando o login automático falha |
| `/account?notice=email-verified` | "Email confirmado" | `verifyEmail`, com sessão |

Recarregar a página mostra o aviso de novo. Sem JavaScript, o aviso não aparece: o que chega por streaming fica escondido.

## Mensagens dos erros da API

O que cada código quer dizer em cada fluxo fica em `apps/web/src/features/auth/problem-messages.ts`, um mapa por fluxo, passado a [`problemMessage()`](componentes.md#erros-de-formulário).

| Mapa | Código | Mensagem |
|---|---|---|
| `LOGIN_PROBLEMS` | `invalid_credentials` | "Email ou senha incorretos." |
| `REGISTER_PROBLEMS` | `email_already_registered` | "Já existe uma conta com este email." |
| `RESEND_VERIFICATION_PROBLEMS` | `too_many_requests` | "Aguarde alguns minutos para pedir outro link." |

## Testes

| O quê | Onde |
|---|---|
| A mensagem de cada código | `src/features/auth/problem-messages.spec.ts` |
| O selo "Email não verificado" | `src/features/account/account-details-view.spec.tsx` |
| `/register` e `/verify-email` nas listas do proxy | `src/lib/session/route-access.spec.ts` |
| O cadastro, a confirmação e o reenvio no navegador, contra a [API falsa](testes.md#api-falsa), e a acessibilidade das páginas | `test/e2e/sign-up.e2e-spec.ts` |
