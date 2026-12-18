# Páginas de conta

Referência das páginas da autenticação, do convite e da área da conta no web: o que cada uma mostra em cada estado e a Server Action que ela dispara. O login, o logout e a sessão recusada estão em [Sessão](sessao.md#login-e-logout); o padrão de erros dos formulários, em [Componentes](componentes.md#erros-de-formulário); as rotas da API, em [Autenticação](../../api/reference/autenticacao.md).

| Página | Caminho | Acesso | Server Action |
|---|---|---|---|
| Login | `/login` | só sem sessão | `login` |
| Cadastro | `/register` | só sem sessão | `register` |
| Cadastro a convite | `/register?invitation=` | só sem sessão | `registerFromInvitation` |
| Verificar o email | `/verify-email?token=` | pública | `verifyEmail` e `resendEmailVerification` |
| Esqueci a senha | `/forgot-password` | pública | `requestPasswordReset` |
| Redefinir a senha | `/reset-password?token=` | pública | `resetPassword` |
| Aceitar convite | `/accept-invitation?token=` | pública | `acceptInvitation` e `signOutAndContinue` |
| Conta, aba Perfil | `/account` | exige sessão | `saveProfileAction` e `resendEmailVerification` |
| Conta, aba Segurança | `/account/security` | exige sessão | `changePasswordAction`, `endSessionAction` e `endOtherSessionsAction` |
| Conta, aba Zona de perigo | `/account/danger` | exige sessão | `deleteAccountAction` |

Cada [fluxo](arquitetura.md#fluxos-de-uma-feature) de `apps/web/src/features/auth/` tem as ações dele num `actions.ts`: `login/`, `register/`, `email-verification/` e `password-reset/`. As do convite ficam em `apps/web/src/features/invitations/actions.ts`, e as da área da conta, nos fluxos de `apps/web/src/features/account/`: `profile/`, `password/`, `sessions/` e `deletion/`.

As páginas de organizações estão em [Organizações](organizacoes.md).

## O layout

As páginas, menos as de `/account`, ficam no route group `apps/web/src/app/(auth)/`, que não entra na URL, fora do [shell](shell.md). O acesso de cada uma continua em `route-access.ts`: o proxy não vê o grupo; veja [Sessão](sessao.md#proxy). A [área da conta](#área-da-conta) fica no shell, no grupo `(app)/`.

| Parte | Onde | O que é |
|---|---|---|
| Moldura | `(auth)/layout.tsx`, sobre o `OutsideAppLayout`, de `features/shell/` | Só o logo, no canto superior esquerdo, e uma coluna estreita (`max-w-sm`) no centro. Sem menu lateral e sem menu da conta. |
| Conteúdo | `AuthPage`, de `features/auth/auth-page.tsx` | O título e a descrição, centralizados, e o resto da página, um abaixo do outro, sem cartão. |
| Botão principal | `AUTH_ACTION_CLASS`, do mesmo arquivo | Centralizado, abaixo dos campos, com a altura e a largura mínima dos frames do Figma. |
| Links | `AuthLinks` e `AuthLink`, de `features/auth/auth-links.tsx` | Abaixo do botão principal, um por linha, com o visual de um botão `link`. |

Os links de cada página:

| Página | Links |
|---|---|
| Login | **Esqueci a senha**, para `/forgot-password`, e "Não tem conta? **Criar conta**", para `/register` |
| Cadastro | "Já tem conta? **Entrar**", para `/login` |
| Esqueci a senha | **Voltar para o login**, para `/login` |

- **Não há cabeçalho com Entrar e Criar conta:** o login e o cadastro levam um ao outro pelos próprios links.
- **O "Criar conta" do login não repassa o `next`:** o cadastro vai sempre para `/account`.
- **As páginas do convite**, `/accept-invitation` e `/register?invitation=`, seguem o mesmo padrão, com o `AuthPage` e as classes de `features/invitations/action-class.ts`: os textos centralizados e em cinza, e os botões centralizados, um por linha.
- **O tema vale também aqui;** veja [Tema](tema.md).

## Cadastro

`/register`, com o formulário `register/register-form.tsx`.

| Campo | Atributos | Mensagens |
|---|---|---|
| Nome | `autocomplete="name"`, até 100 caracteres | "Informe o seu nome", "Use um nome de 1 a 100 caracteres" |
| Email | `type="email"`, `autocomplete="email"`, até 254 caracteres | "Informe seu email", "Informe um email válido" |
| Senha | `autocomplete="new-password"`, de 12 a 128 caracteres, com a descrição "De 12 a 128 caracteres." | "Crie uma senha", "Use pelo menos 12 caracteres", "Use de 12 a 128 caracteres" |

Os limites repetem os da API e ficam em `REGISTER_LIMITS`, de `register/register-form-state.ts`, que usa a regra do Nome e a da senha nova de [`src/lib/form/`](componentes.md#erros-de-formulário). A Server Action só confere que os campos vieram preenchidos e que o email tem forma de email: uma senha curta chega à API, e o 400 dela vira o erro do campo.

- **O formulário não pede a organização.** A conta nasce proprietária de uma organização chamada "Minha organização", que a API cria por não receber `organizationName`; o nome muda depois, na [aba Geral](organizacoes.md#aba-geral) dela.
- **"Informe o seu nome" aparece só com o campo vazio.** Um nome só de espaços vai à API, e o 400 dela vira "Use um nome de 1 a 100 caracteres" no campo. No [Perfil](#aba-perfil), o mesmo nome mostra "Informe o seu nome", sem chamar a API.
- **O alerta dos campos inválidos** tem o título "Corrija os campos para criar a conta".

O que a ação `register` faz:

| Situação | Resultado |
|---|---|
| A API cria a conta (201) e aceita o login em seguida | Grava o cookie da sessão nova, cujo login encerrou na API a que o navegador já tinha, e vai para `/account`. |
| A API cria a conta e o login falha (429, ou a API caiu no meio) | Encerra a sessão anterior na API, apaga o cookie e vai para `/login?notice=registered`, que mostra "Conta criada. Entre com sua senha". |
| 409 `email_already_registered` | Alerta "Já existe uma conta com este email", com os links **Entrar**, para `/login`, e **Esqueci a senha**, para `/forgot-password`. Nome e email continuam preenchidos; a senha, não. |
| 400 `validation_error` | Erro no campo de cada `errors[].path`, e uma linha no alerta do topo com link para o campo. |
| 429 `too_many_requests` | Alerta "Muitas tentativas. Aguarde um minuto e tente de novo." |
| A API não responde | Alerta "Algo deu errado. Tente de novo." |

- **O login automático** é o `signIn()` da [sessão](sessao.md#login-e-logout), com as mesmas credenciais: o cadastro da API não abre sessão.
- **A ação espera até 30 s pelo cadastro**, e não os 10 s das outras chamadas. A API só responde depois de tentar enviar o email, o que passa de 15 s com o servidor SMTP lento; desistir antes mostraria um erro para uma conta que foi criada.
- **O 409 revela que o email tem conta.** É um desvio consciente da OWASP; veja [Autenticação](../../api/reference/autenticacao.md#cadastro).

## Cadastro a convite

`/register?invitation=<token>` é o cadastro de quem foi convidado e não tem conta: o botão **Criar conta** de [`/accept-invitation`](#aceitar-convite) leva a ela. A conta nasce membro da organização do convite, com o email verificado e sem organização própria; veja [Cadastro a convite](../../api/reference/autenticacao.md#cadastro-a-convite) na API.

A página é `apps/web/src/app/(auth)/register/invitation/page.tsx`. Um rewrite `beforeFiles` do `apps/web/next.config.ts` serve-a quando `/register` tem o parâmetro `invitation`: assim `/register` continua pré-renderizada, com o formulário fora do `<Suspense>`, e esta página carrega pela API. O proxy roda antes do rewrite e vê `/register`, que é só sem sessão.

A cada requisição, a página pede o preview do convite, pelo `PreviewedInvitation`, de `features/invitations`:

| Estado | O que aparece |
|---|---|
| Convite pendente | "Crie sua conta para entrar na **`<organização>`**", o campo Nome, o campo Email com o email do convite, que não pode ser editado (`readOnly`) e traz a descrição "O email do convite.", o campo Senha e o botão **Criar conta**. Não há campo de organização. |
| Preview com 422, o 400 de um token malformado, ou link sem token | O alerta "Este convite não vale mais", com "Peça um novo a quem convidou.", e nenhum formulário. É o mesmo `InvitationUnavailable` de `/accept-invitation`. |
| Preview com 429 | O alerta "Não foi possível abrir o convite", com o pedido para aguardar. |
| A API não responde ao preview | O alerta "Não foi possível carregar o convite agora.", com "Tente de novo em instantes.", e o botão **Tentar de novo**, como em [`/accept-invitation`](#aceitar-convite). O link dele é o da própria página, `/register?invitation=<token>`. |

O formulário é o `InvitationRegisterForm`, de `features/auth/register/invitation-register-form.tsx`, com as regras e as mensagens dos campos Nome e Senha do [cadastro](#cadastro). Depois de uma recusa do servidor, o nome continua preenchido. O que a ação `registerFromInvitation` faz:

| Situação | Resultado |
|---|---|
| A API cria a conta (201) e aceita o login em seguida | Grava o cookie da sessão nova, cujo login encerrou a anterior, e vai para `/account?notice=invitation-accepted&organization=<id>`, com o alerta "Você entrou na `<organização>`". |
| A API cria a conta e o login falha | Como no cadastro: `/login?notice=registered`. |
| 409 `email_already_registered` | Alerta "Já existe uma conta com este email.", com o link **Entrar**, para `/login?next=/accept-invitation?token=…&email=<email do convite>`: o login volta para o convite. |
| 422 `invalid_invitation_token`, ou o 400 de um token vazio ou malformado | Alerta "Este convite não vale mais. Peça um novo a quem convidou.", para um convite cancelado enquanto a pessoa preenchia o formulário. |
| 403 `invitation_email_mismatch` | Alerta "Este convite é para outro email." A interface não chega aqui, porque o email vem travado; só um formulário adulterado. |
| 400, 429 ou a API não responde | Como no cadastro. |

- **Um link para esta página é um `<a>`, e não um `<Link>`**, como o **Criar conta** de `/accept-invitation`. Numa navegação sem recarregar, o roteador do navegador mostraria a casca de `/register` que o Partial Prefetching já buscou, pelo link **Criar conta** do login: ele não conhece o rewrite que serve `?invitation=` com outra página. O carregamento do documento passa pelo servidor, que aplica o rewrite.
- **O cadastro e o login são os do cadastro comum**, pela mesma função `signUp()`, de `register/actions.ts`; muda só o body, que leva também o `invitationToken`.
- **O id da organização do alerta** vem de `GET /organizations`, com a sessão nova: a conta acabou de nascer e tem só a organização do convite. Se a API não responder, a ação vai para `/account` sem o alerta.
- **A resposta traz `Referrer-Policy: no-referrer`**, por uma regra de `headers` com `has` de query no `apps/web/next.config.ts`, só quando há `invitation`, e pela lista `TOKEN_PAGES`, que inclui `/register/invitation`, para quem abre a página pelo caminho dela. O `/register` comum não recebe o header: com `no-referrer`, o navegador envia o formulário sem JavaScript com `Origin: null`, e o Next recusa a Server Action.
- **A página precisa de JavaScript,** como `/accept-invitation`: o formulário depende do preview. Sem JavaScript, aparece um aviso para ligá-lo.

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
| 422 `invalid_email_verification_token`, o 400 de um token malformado, ou link sem token | "Este link não vale mais", e, conforme a conta da sessão: com o email não verificado, o botão **Reenviar**, abaixo do aviso; com o email já verificado, "O email da sua conta já está confirmado" e um link para `/account`; sem sessão, o link "Entre para pedir outro link". |
| Outro erro, ou a API não responde | Alerta "Não foi possível confirmar o email", com o botão ainda na página. |

- **A ação pergunta à API pela conta da sessão**, antes e depois de confirmar (`GET /users/me`): a resposta de `POST /auth/email/verify` não diz de quem era o link. O link era da conta da sessão quando o email dela passou de não verificado a verificado. A segunda pergunta só acontece nesse caso.
- **O formulário precisa de JavaScript.** O servidor lê o token da URL e só então entrega o botão, por streaming: assim o botão nunca aparece sem o token que envia. Sem JavaScript, a página mostra um aviso para ligá-lo. O `Referer`, que o login usa nesse caso, não existe aqui, por causa do `no-referrer`.

## Esqueci a senha

`/forgot-password`, com o formulário `password-reset/forgot-password-form.tsx`. O login leva a ela pelo link **Esqueci a senha**, abaixo do botão **Entrar**, e ela volta ao login pelo link **Voltar para o login**.

| Campo | Atributos | Mensagens |
|---|---|---|
| Email | `type="email"`, `autocomplete="email"`, até 254 caracteres | "Informe seu email", "Informe um email válido" |

O botão **Enviar link** dispara a ação `requestPasswordReset`, que manda o email em `POST /auth/password/forgot`.

| Situação | O que aparece |
|---|---|
| 202 | O alerta de sucesso "Se houver uma conta com esse email, enviamos um link para redefinir a senha", acima do formulário. O email continua no campo. Uma nova tentativa que o navegador barra esconde o alerta. |
| 429 `too_many_requests` | "Aguarde alguns minutos para pedir outro link." O limite da API é de 5 pedidos a cada 10 minutos, por IP. |
| 400 `validation_error` | Erro no campo, e uma linha no alerta do topo. |
| A API não responde | "Algo deu errado. Tente de novo." |

- **A resposta é a mesma com ou sem conta.** A API responde 202 nos dois casos, e a página não tem como distinguir: ninguém descobre por ela quais emails têm conta.
- **A página é pública,** e não só para quem não tem sessão: quem está logado e esqueceu a senha não precisa sair antes.
- **Funciona sem JavaScript:** o formulário não depende da URL e fica fora de `<Suspense>`.

## Redefinir a senha

`/reset-password?token=` é a página que o link do email de redefinição abre; o endereço dela é a `PASSWORD_RESET_URL` da API. O formulário é o `password-reset/reset-password-form.tsx`.

| Campo | Atributos | Mensagens |
|---|---|---|
| Senha nova | `type="password"`, `autocomplete="new-password"`, de 12 a 128 caracteres | "Crie uma senha nova", "Use pelo menos 12 caracteres", "Use de 12 a 128 caracteres" |
| Confirme a senha nova | `type="password"`, `autocomplete="new-password"`, até 128 caracteres | "Confirme a senha nova", "As senhas não conferem" |

Os limites repetem os da API e ficam em `RESET_PASSWORD_LIMITS`, de `password-reset/password-reset-form-state.ts`, que usa o `NEW_PASSWORD_LIMITS` de `src/lib/form/new-password.ts`, o mesmo do cadastro e da [troca de senha](#trocar-a-senha). A confirmação é a única regra que só o web confere, na Server Action: a API recebe uma senha só. Nenhum dos dois campos volta preenchido depois da resposta do servidor.

O botão **Trocar senha** dispara a ação `resetPassword`, que manda o token e a senha em `POST /auth/password/reset`.

| Situação | O que aparece |
|---|---|
| 200 | Encerra a sessão deste navegador na API, se houver, apaga o cookie e vai para `/login?notice=password-reset`, com o alerta "Senha alterada. Entre com a senha nova". Não faz login. |
| As senhas não conferem | "As senhas não conferem" abaixo de "Confirme a senha nova", sem chamar a API. |
| 400 `validation_error` em `password` | Erro no campo "Senha nova", e o link continua valendo. |
| 422 `invalid_password_reset_token`, o 400 de um token malformado, ou link sem token | "Este link não vale mais", no lugar do formulário, com o link **Pedir outro link**, para `/forgot-password`. Sem token, aparece direto, sem chamar a API. |
| Outro erro, ou a API não responde | Alerta "Não foi possível trocar a senha", com o formulário ainda na página. |

- **A troca desloga todos os aparelhos na hora.** A API encerra todas as sessões da conta: os outros navegadores voltam ao login na próxima página fechada que abrirem. Este navegador perde o cookie na hora. Se a sessão dele era de outra conta, a ação também a encerra na API, como no logout: senão, ela continuaria valendo lá.
- **A API avisa por email.** Depois da troca, a conta recebe "Sua senha foi alterada"; veja [Autenticação](../../api/reference/autenticacao.md#o-aviso-de-senha-alterada).
- **A resposta traz `Referrer-Policy: no-referrer`**, pela lista `TOKEN_PAGES` do `apps/web/next.config.ts`.
- **O formulário precisa de JavaScript,** como o de `/verify-email`: o servidor lê o token da URL e só então entrega o formulário, por streaming. Sem JavaScript, a página mostra um aviso para ligá-lo.

## Aceitar convite

`/accept-invitation?token=` é a página que o link do email de convite abre; o endereço dela é a `ORGANIZATION_INVITATION_URL` da API. O que ela mostra fica em `apps/web/src/features/invitations/`.

A cada requisição, a página pede à API o preview do convite (`POST /organizations/invitations/preview`, sem a sessão) e decide pelo resultado e pela sessão:

| Estado | O que aparece |
|---|---|
| Preview com 422, o 400 de um token malformado, ou link sem token | O alerta "Este convite não vale mais", com "Peça um novo a quem convidou.". Sem token, aparece direto, sem chamar a API. |
| Sem sessão | "Você foi convidado para **`<organização>`** como `<papel>`", "Entre ou crie uma conta com `<email>` para aceitar.", o botão **Entrar**, para `/login?next=<esta página>&email=<email do convite>`, e o botão **Criar conta**, para o [cadastro a convite](#cadastro-a-convite). |
| Com sessão, mesmo email | O mesmo texto e o botão **Aceitar convite**. |
| Com sessão, outro email | "Este convite é para `<email do convite>`, e você entrou como `<email da sessão>`." e o botão **Sair e continuar**. |
| Preview com 429 `too_many_requests` | O alerta "Não foi possível abrir o convite", com "Muitas tentativas. Aguarde um minuto e tente de novo." O limite da API é de 10 previews por minuto, por IP. |
| A API não responde ao preview | O alerta "Não foi possível carregar o convite agora.", com "Tente de novo em instantes.", e o botão **Tentar de novo**, que carrega a página de novo. Com ou sem sessão. |

O papel aparece como no email do convite: `admin` como "administrador", `member` como "membro".

O preview é o `previewInvitation()`, de `preview-invitation.api.ts`, que devolve um de quatro estados, e o `InvitationUnavailable`, de `invitation-unavailable.tsx`, mostra os três em que não há convite a mostrar:

| Estado | Quando |
|---|---|
| `pending` | A API devolveu o convite. |
| `invalid` | 422, o 400 de um token malformado, ou link sem token. |
| `limited` | 429. |
| `unavailable` | A API respondeu 5xx ou outro status que a página não trata, demorou mais de 5 s, ou não respondeu. |

- **A API fora do ar não leva à página de erro do app.** O convite pode continuar valendo, e a página diz para tentar de novo.
- **Tentar de novo é um `<a>` com o estilo de botão**, e não um `<Link>` nem um botão: carregar o documento renderiza a página de novo no servidor e passa pelo rewrite de `/register?invitation=`, que o roteador do navegador não conhece. Para um leitor de tela, é um link.
- **Com sessão, a página só espera a conta depois do preview.** Com a API fora do ar, o `getCurrentUser()` também falha, e esperá-lo antes mostraria o erro do app no lugar do aviso.

- **Abrir a página não aceita nada.** O preview não gasta o convite; quem aceita é o clique em **Aceitar convite**, que dispara a ação `acceptInvitation`.
- **Com sessão, a página chama `getCurrentUser()`**: com a sessão recusada pela API, ela passa por `/session/end` e vai ao login, que volta a ela.
- **Sair e continuar** é a ação `signOutAndContinue`: encerra a sessão na API, apaga o cookie, como o logout, e volta para a página do convite, agora sem sessão.
- **A resposta traz `Referrer-Policy: no-referrer`**, pela lista `TOKEN_PAGES` do `apps/web/next.config.ts`.
- **A página precisa de JavaScript,** como `/verify-email`: o que ela mostra depende da API e da sessão, e chega por streaming. Sem JavaScript, aparece um aviso para ligá-lo.

O que a ação `acceptInvitation` faz:

| Situação | Resultado |
|---|---|
| 200 | A organização do convite vira a [organização ativa](organizacao-ativa.md#quando-a-organização-ativa-muda), e a ação vai para `/account?notice=invitation-accepted&organization=<id>`, com o alerta "Você entrou na `<organização>`". |
| 403 `invitation_email_mismatch`, 422 `invalid_invitation_token` ou o 400 de um token malformado | Volta para a página do convite, que mostra o estado de agora: outro email ou convite que não vale mais. |
| Sem sessão | Vai para o login, que volta à página do convite. |
| 401 | Apaga o cookie e vai para o login, que volta à página do convite; veja [Sessão recusada](sessao.md#sessão-recusada). |
| Outro erro, ou a API não responde | Alerta "Não foi possível aceitar o convite", com o botão ainda na página. |

### O email do convite no login

O login aceita `?email=`, que só preenche o campo Email, se estiver vazio. Quem o preenche é o `EmailFromQuery`, de `apps/web/src/features/auth/login/email-from-query.tsx`, um componente do navegador dentro de `<Suspense>`, como o `NextInput`: assim o formulário continua na página pré-renderizada. Sem JavaScript, o campo fica vazio.

## Área da conta

`/account` é a área da conta: um cabeçalho e três abas, cada uma uma página. O que ela mostra fica em `apps/web/src/features/account/`.

| Aba | Caminho | O que tem |
|---|---|---|
| Perfil | `/account` | A foto, o nome, o email e a data de criação da conta. |
| Segurança | `/account/security` | A troca de senha e as sessões ativas. |
| Zona de perigo | `/account/danger` | A exclusão da conta. |

| Parte | Onde | O que é |
|---|---|---|
| Moldura | `AccountArea`, de `account-area.tsx`, no `layout.tsx` de `(app)/account/` | O cabeçalho e as abas em volta da página da aba. Sem sessão, com uma que a API recusou ou com a API fora do ar, só a página. |
| Cabeçalho | `AccountHeader`, de `account-header.tsx` | A pessoa da conta pelo [`Person`](componentes.md#pessoas-e-organizações), no tamanho `lg`: o avatar, com a foto ou as duas letras, o nome, ou "Sem nome" em cinza, e o email embaixo, cada linha cortada com reticências quando não cabe. O título "Sua conta" é um `h1` só para leitor de tela. |
| Selos | No cabeçalho | "Administrador do sistema", ao lado do nome, para uma conta `admin`; "Email não verificado", ao lado do email, enquanto `emailVerified` é `false`. O papel `user` não aparece. |
| Abas | `AccountTabs`, de `account-tabs.tsx`, sobre o [`LinkTabs`](componentes.md#abas-que-são-links) | Uma navegação "Seções da conta", com um link por aba e a da página marcada com `aria-current="page"`. |
| Página da aba | `AccountTab`, de `account-tab.tsx` | Confere a sessão, mostra o aviso da aba e o que as outras features dizem no topo, e entrega a conta ao conteúdo. |

- **A área é uma [rota bloqueante](arquitetura.md#rota-bloqueante).** O layout e as três páginas exportam `instant = false`, e a conta, as sessões e a prévia da exclusão são lidas fora de `<Suspense>`: o cabeçalho, as abas, os formulários e as listas vêm no HTML e aparecem sem JavaScript.
- **Sem sessão, ou com uma que a API recusou, a aba vai para o login,** que volta à mesma aba. O redirecionamento sai de dentro de um `<Suspense>`, pelo `getCurrentUser()`: a resposta já começou, e ali ele vira um redirecionamento que também funciona sem JavaScript.
- **Um pedaço da aba que recebe 401 depois dessa conferência,** como a lista de sessões, vai para `/session/end` pelo `EndRefusedSession`, de `end-refused-session.tsx`, do mesmo jeito.
- **Depois de uma ação que muda o que o layout mostra,** o `redirectToAccount()`, de `redirect-to-account.ts`, chama `refresh()` antes do `redirect()`: o cabeçalho da área e o [menu da conta](shell.md#menu-da-conta) aparecem com o dado novo.
- **Sem JavaScript,** as abas Segurança e Zona de perigo mostram "Para gerenciar a conta, ligue o JavaScript do navegador.", pelo `AccountNoScript`: os diálogos delas precisam dele. A aba Perfil não mostra esse aviso: o formulário do nome funciona sem JavaScript, e só o [bloco da foto](#foto-da-conta) pede o JavaScript, com a frase dele.

### Aba Perfil

`/account`. A página compõe o bloco da foto, `AccountPhoto`, de `profile/account-photo.tsx`, o `ProfileForm`, de `profile/profile-form.tsx`, e a data, pelo `AccountProfile`.

| Campo | Atributos | Mensagens |
|---|---|---|
| Nome | `autocomplete="name"`, até 100 caracteres; vazio para uma conta sem nome | "Informe o seu nome", "Use um nome de 1 a 100 caracteres" |
| Email | Só leitura (`disabled` e `readOnly`), com a descrição "Ainda não é possível trocar o email." | Não é enviado nem conferido. |

Abaixo do formulário, "Conta criada em `<dd/mm/aaaa>`", o dia no fuso de São Paulo.

O botão **Salvar** dispara a ação `saveProfileAction`, que manda o nome em `PATCH /users/me`:

| Situação | Resultado |
|---|---|
| 200 | Volta para `/account?notice=profile-saved`, com o aviso "Perfil salvo" e o nome novo no cabeçalho, no menu da conta e na saudação do [Início](shell.md#início). |
| Nome vazio ou só de espaços | "Informe o seu nome" no campo, sem chamar a API: depois de preenchido, o nome não volta a ficar vazio. |
| 400 `validation_error` | "Use um nome de 1 a 100 caracteres" no campo. |
| Sem sessão, ou 401 | Vai para o login, que volta à aba; veja [Sessão recusada](sessao.md#sessão-recusada). |
| Outro erro, ou a API não responde | Alerta "Não foi possível salvar o perfil", com o motivo. |

- **Salvar fica desabilitado enquanto o nome é o que a conta já tem,** pelo `useFieldValue()`, de `src/lib/form/`. No HTML do servidor o botão vem habilitado: o formulário funciona sem JavaScript.
- **O alerta do campo inválido** tem o título "Corrija o campo para salvar o perfil", no singular: o formulário só tem um campo que se edita.
- **A regra do Nome** é a do cadastro: `ACCOUNT_NAME_LIMITS` e `ACCOUNT_NAME_MESSAGES`, de `src/lib/form/account-name.ts`.

#### Foto da conta

Acima do campo Nome, o bloco da foto: o [`ImageUploadBlock`](componentes.md#envio-de-imagem), com o `PersonAvatar` no tamanho `xl` e os textos da foto.

| Situação | O que o bloco mostra |
|---|---|
| Sem foto | O avatar com as letras, **Enviar foto** e a nota "JPEG, PNG ou WebP, até 10 MB.". |
| Com foto | O avatar com a foto, **Trocar foto**, **Remover** e a nota. |
| `emailVerified: false` | O avatar e "Verifique o seu email para enviar uma foto", no lugar dos botões e da nota: a API exige o email verificado. |
| Sem JavaScript | O avatar e "Para enviar uma imagem, ligue o JavaScript do navegador."; o formulário do nome continua funcionando. |

Escolher o arquivo abre o diálogo "Recortar a foto", com a moldura redonda. **Salvar** chama `uploadPhotoAction`, de `profile/actions.ts`, que manda o recorte em `PUT /users/me/photo`, pelo `uploadPhoto` de `upload-photo.api.ts`; **Remover** chama `removePhotoAction`, que chama `DELETE /users/me/photo`, pelo `removePhoto` de `remove-photo.api.ts`.

| Situação | Resultado |
|---|---|
| 200 no envio | Volta para `/account?notice=photo-saved`, com o aviso "Foto salva" e a foto nova no bloco, no cabeçalho e no menu da conta. |
| 204 na remoção | Volta para `/account?notice=photo-removed`, com o aviso "Foto removida" e as letras no lugar da foto. |
| 422 `invalid_image` | "Use uma imagem JPEG, PNG ou WebP." no diálogo, que fica aberto. |
| 503 `storage_unavailable` | "Não foi possível salvar a imagem agora. Tente de novo em instantes." no diálogo. |
| 429 | A mensagem de hoje para o limite, no diálogo. |
| Sem o campo `image` no corpo | "Use uma imagem JPEG, PNG ou WebP.", sem chamar a API. |
| Sem sessão, ou 401 | Vai para o login, que volta à aba. |
| Outro erro, ou a API não responde | "Algo deu errado. Tente de novo." no diálogo, ou, na remoção, no lugar da nota. |

O alerta do diálogo tem o título "Não foi possível salvar a foto". O que o bloco e o diálogo fazem no navegador está em [Envio de imagem](componentes.md#envio-de-imagem).

O que as outras features mostram no topo da aba, que a página passa ao `AccountTab` em `notices`:

| Estado | O que aparece |
|---|---|
| `emailVerified: false` | O alerta "Confirme seu email", com o botão **Reenviar**; veja [Reenviar o link](#reenviar-o-link). |
| `emailVerified: true`, chegando por `?notice=email-verified` | O alerta "Email confirmado". |
| Chegando por `?notice=invitation-accepted&organization=<id>` | O alerta "Você entrou na `<organização>`", com o nome que a API devolve em `GET /organizations/:organizationId`. |

O alerta "Email confirmado" só aparece para uma conta que a API diz verificada: a query string, qualquer um escreve. No alerta do convite, uma organização de que a conta não é membro, um id inválido ou a API fora do ar não mostram nada. Ele fica em `apps/web/src/features/invitations/invitation-accepted-notice.tsx`, que cria o cliente com `getAuthenticatedApi()`, e a chamada, em `find-organization-name.api.ts`, ao lado. A feature `account` não importa `auth` nem `invitations`: quem junta os três é a página.

### Aba Segurança

`/account/security`, com dois blocos: **Senha** e **Sessões ativas**.

#### Trocar a senha

O formulário é o `ChangePasswordForm`, de `password/change-password-form.tsx`.

| Campo | Atributos | Mensagens |
|---|---|---|
| Senha atual | `type="password"`, `autocomplete="current-password"`, até 1024 caracteres | "Informe a senha atual", "Senha atual incorreta" |
| Nova senha | `type="password"`, `autocomplete="new-password"`, de 12 a 128 caracteres, com a descrição "De 12 a 128 caracteres." | "Crie uma senha nova", "Use pelo menos 12 caracteres", "Use de 12 a 128 caracteres" |
| Confirmar nova senha | `type="password"`, `autocomplete="new-password"`, até 128 caracteres | "Confirme a senha nova", "As senhas não conferem" |

O botão **Alterar senha** dispara a ação `changePasswordAction`, que manda a senha atual e a nova em `POST /users/me/password`:

| Situação | Resultado |
|---|---|
| 204, com o cookie da sessão nova | Grava o cookie e volta para `/account/security?notice=password-changed`, com o aviso "Senha alterada". A conta continua com sessão neste navegador. |
| 204, sem cookie novo | Apaga o cookie e vai para o login: a sessão que o navegador tinha terminou com as outras. |
| As senhas não conferem | "As senhas não conferem" abaixo de "Confirmar nova senha", sem chamar a API. |
| 422 `invalid_password` | "Senha atual incorreta" no campo "Senha atual". |
| 400 `validation_error` | Erro no campo de cada `errors[].path`. |
| Sem sessão, ou 401 | Vai para o login, que volta à aba. |
| Outro erro, ou a API não responde | Alerta "Não foi possível alterar a senha", com o motivo. |

- **A troca encerra as outras sessões da conta,** e a API avisa por email; veja [Autenticação](../../api/reference/autenticacao.md).
- **Nenhum campo volta preenchido** depois da resposta do servidor: o formulário só tem senhas.
- **O alerta dos campos inválidos** tem o título "Corrija os campos para alterar a senha".
- **A senha atual aceita até 1024 caracteres,** como a do login: uma senha criada sob regras antigas ainda prova a conta.
- **O formulário funciona sem JavaScript.**

#### Sessões ativas

O `AccountSessions`, de `sessions/account-sessions.tsx`, pede as sessões em `GET /users/me/sessions` a cada requisição, e o `SessionList` as mostra na ordem da API: a deste navegador primeiro.

| Parte da linha | O que mostra |
|---|---|
| Nome | "`<navegador>` no `<sistema>`", como "Chrome no Windows"; "Dispositivo desconhecido" quando a API não reconheceu um dos dois. |
| Datas | "Último acesso há 5 minutos · Iniciada em 15/12/2026". |
| Fim da linha | O selo "Esta sessão", na sessão deste navegador; o botão **Encerrar**, nas outras. |

- **O último acesso é relativo ao instante em que o servidor leu a lista:** "Último acesso agora" com menos de um minuto; depois em minutos até 59, em horas até 23 e em dias, sempre arredondado para baixo. Não se atualiza sozinho.
- **Iniciada em** é o dia no fuso de São Paulo.
- **Encerrar as outras** aparece acima da lista só quando há outra sessão.
- **No celular,** as partes de cada linha ficam uma abaixo da outra.
- **A lista que a API não devolveu** mostra "Não foi possível carregar as sessões.", e o resto da aba continua.
- **O navegador e o sistema vêm do `User-Agent`,** que o web repassa à API; veja [Sessão](sessao.md#user-agent).

Os dois diálogos são [diálogos de alerta](componentes.md#diálogo-de-alerta), com **Voltar** e o botão que confirma:

| Diálogo | Título e descrição | Confirma | Ação |
|---|---|---|---|
| **Encerrar**, de uma linha | "Encerrar a sessão do `<nome da sessão>`?" e "O `<nome da sessão>` volta para o login na próxima página que abrir." | **Encerrar sessão** | `endSessionAction`, com `DELETE /users/me/sessions/:sessionId` |
| **Encerrar as outras** | "Encerrar as outras sessões?" e "Os outros navegadores voltam para o login na próxima página que abrirem. Esta sessão continua." | **Encerrar as outras** | `endOtherSessionsAction`, com `DELETE /users/me/sessions` |

| Situação | Resultado |
|---|---|
| 204 | Volta para a aba com `?notice=session-ended`, "Sessão encerrada", ou `?notice=other-sessions-ended`, "Outras sessões encerradas". |
| 404 `session_not_found`, em **Encerrar** | O mesmo aviso "Sessão encerrada": a sessão já tinha terminado, e o que foi pedido vale. |
| Sem sessão, ou 401 | Vai para o login, que volta à aba. |
| Outro erro, ou a API não responde | O diálogo continua aberto, com o alerta "Não foi possível encerrar a sessão" ou "Não foi possível encerrar as outras sessões", pelo `AccountDialogError`. |

O id da sessão é opaco para o web. A ação só recusa, sem chamar a API, um id que não seja um segmento de caminho (vazio, com `/` ou com `.`): um id vazio faria da chamada a de encerrar todas as outras.

### Aba Zona de perigo

`/account/danger`, com o cartão **Excluir conta**, um [`DangerCard`](componentes.md#cartão-da-zona-de-perigo) com a descrição "Apaga a sua conta e os dados dela para sempre. Não dá para desfazer.". O `AccountDanger`, de `deletion/account-danger.tsx`, pede a prévia em `GET /users/me/deletion` a cada requisição e decide o que vai no cartão:

| Prévia | O que o cartão mostra |
|---|---|
| Alguma organização bloqueia (`blockingOrganizations`) | O alerta "Você é o único proprietário destas organizações. Transfira a propriedade ou exclua cada uma antes de excluir a sua conta.", com um link por organização para a [Zona de perigo](organizacoes.md#aba-zona-de-perigo) dela, e **Excluir conta** desabilitado. Não há diálogo. |
| Nenhuma bloqueia | O botão **Excluir conta**, que abre o diálogo. |
| A API não devolveu a prévia | "Não foi possível carregar a Zona de perigo.", sem botão. |

O diálogo é um `Dialog` com formulário, o `DeleteAccount`, de `deletion/delete-account.tsx`, montado a cada abertura:

| Parte | O que mostra |
|---|---|
| Título e descrição | "Excluir a sua conta?" e "A sua conta e os dados dela serão apagados para sempre. Não dá para desfazer." |
| Organizações que somem junto | Quando a prévia traz `organizationsToDelete`: "Estas organizações, em que você é o único membro, serão excluídas junto, com as tarefas delas:" e a lista dos nomes. |
| Campo | **Senha**, `type="password"`, `autocomplete="current-password"`, até 1024 caracteres. |
| Botões | **Voltar** e **Excluir conta**. |

O que a ação `deleteAccountAction` faz, com a senha em `DELETE /users/me`:

| Situação | Resultado |
|---|---|
| Senha vazia | "Informe sua senha" no campo, sem chamar a API. |
| 204 | Apaga o cookie da sessão e vai para `/login?notice=account-deleted`, com o aviso "Sua conta foi excluída". Não chama o logout: a API já encerrou todas as sessões da conta. |
| 422 `invalid_password` | "Senha incorreta" no campo. |
| 409 `sole_owner` | A ação lê a prévia de novo, porque o 409 não traz a lista, e o diálogo mostra o alerta do único proprietário acima do campo Senha, que continua, com **Excluir conta** desabilitado. Sem bloqueio na prévia nova, vira o erro do formulário. |
| Sem sessão, ou 401 | Vai para o login, que volta à aba. |
| Outro erro, ou a API não responde | O diálogo continua aberto, com o alerta "Não foi possível excluir a conta". |

- **O cartão aparece sem JavaScript;** o diálogo precisa dele.
- **A senha e a recusa de uma abertura não aparecem na seguinte:** o formulário é montado de novo.

## Reenviar o link

A ação `resendEmailVerification` é a do botão **Reenviar**, na aba Perfil de `/account` e em `/verify-email`. É uma ação fechada: chama `POST /auth/email/verification` com a sessão. Ela não chama `getCurrentUser()`: a única coisa que faz é essa chamada, e o 401 dela é a checagem real.

O botão só aparece para uma conta com o email não verificado: para uma verificada, a API responde 202 e não envia nada.

| Situação | O que aparece |
|---|---|
| 202 | "Enviamos um novo link para o seu email." Os links enviados antes deixam de valer. |
| 429 `too_many_requests` | "Aguarde alguns minutos para pedir outro link." O limite da API é de 3 pedidos a cada 10 minutos. |
| Sem sessão | Vai para `/login?next=%2Faccount`. |
| 401 | Apaga o cookie e vai para `/login?next=%2Faccount`; veja [Sessão recusada](sessao.md#sessão-recusada). |
| A API não responde | "Algo deu errado. Tente de novo." |

## Avisos entre páginas

Um sucesso que muda de página aparece na página de destino. O redirecionamento leva o nome do aviso na query string, e a página o lê num Server Component dentro de `<Suspense>`. Os nomes e os caminhos ficam em `apps/web/src/lib/navigation.ts`, agrupados pela página de destino, como em [Arquitetura](arquitetura.md#caminhos-com-aviso-ou-com-token). Os avisos de `auth` e de `invitations` em `/account` são conferidos com `hasNotice()`, de `apps/web/src/lib/search-params.ts`; os da própria área da conta, pelo `noticeOf()` de `apps/web/src/features/account/account-notice.tsx`, que o `AccountTab` mostra no topo de cada aba; e `/login` o procura no `NOTICES` de `apps/web/src/features/auth/login/login-notice.tsx`.

| Caminho | Aviso | Quem redireciona |
|---|---|---|
| `/login?notice=registered` | "Conta criada. Entre com sua senha" | `register`, quando o login automático falha |
| `/login?notice=password-reset` | "Senha alterada. Entre com a senha nova" | `resetPassword` |
| `/login?notice=account-deleted` | "Sua conta foi excluída" | `deleteAccountAction` |
| `/account?notice=email-verified` | "Email confirmado" | `verifyEmail`, com sessão |
| `/account?notice=invitation-accepted&organization=<id>` | "Você entrou na `<organização>`" | `acceptInvitation` e `registerFromInvitation`; o nome vem da API |
| `/account?notice=profile-saved` | "Perfil salvo" | `saveProfileAction` |
| `/account?notice=photo-saved` | "Foto salva" | `uploadPhotoAction` |
| `/account?notice=photo-removed` | "Foto removida" | `removePhotoAction` |
| `/account/security?notice=password-changed` | "Senha alterada" | `changePasswordAction` |
| `/account/security?notice=session-ended` | "Sessão encerrada" | `endSessionAction` |
| `/account/security?notice=other-sessions-ended` | "Outras sessões encerradas" | `endOtherSessionsAction` |

Um `notice` que a página não conhece não mostra nada.

Recarregar a página mostra o aviso de novo. Sem JavaScript, o aviso do login não aparece: o que chega por streaming fica escondido. Os da área da conta aparecem, porque ela é uma rota bloqueante.

## Mensagens dos erros da API

O que cada código quer dizer em cada fluxo fica num mapa, passado a [`problemMessage()`](componentes.md#erros-de-formulário), no arquivo de mensagens do fluxo, em `apps/web/src/features/auth/`: `login/login-problems.ts`, `register/register-problems.ts` e, para os dois fluxos que pedem um link por email, `link-request-problems.ts`, na raiz.

| Mapa | Código | Mensagem |
|---|---|---|
| `LOGIN_PROBLEMS` | `invalid_credentials` | "Email ou senha incorretos." |
| `REGISTER_PROBLEMS` | `email_already_registered` | "Já existe uma conta com este email." |
| `INVITATION_REGISTER_PROBLEMS` | os de `REGISTER_PROBLEMS`, `invalid_invitation_token` e `invitation_email_mismatch` | "Este convite não vale mais. Peça um novo a quem convidou." e "Este convite é para outro email." |
| `LINK_REQUEST_PROBLEMS` | `too_many_requests` | "Aguarde alguns minutos para pedir outro link.", no reenvio do link de verificação e no pedido do link de redefinição, cujos limites são de poucos pedidos a cada 10 minutos. |

## Testes

| O quê | Onde |
|---|---|
| A mensagem de cada código | `src/features/auth/login/login-problems.spec.ts`, `src/features/auth/register/register-problems.spec.ts` e `src/features/auth/link-request-problems.spec.ts` |
| O token recusado de um link (`isRefusedLinkToken()`) | `src/features/auth/link-request-problems.spec.ts` |
| O cabeçalho da área: o nome, "Sem nome", o email e os selos "Email não verificado" e "Administrador do sistema" | `src/features/account/account-header.spec.tsx` |
| O aviso de cada aba | `src/features/account/account-notice.spec.tsx` |
| A aba Perfil: a view, a ação e a chamada | `src/features/account/profile/account-profile.spec.tsx`, `actions.spec.ts` e `rename-account.api.spec.ts`, na mesma pasta |
| A foto: as ações e as chamadas | `src/features/account/profile/photo-actions.spec.ts`, `upload-photo.api.spec.ts` e `remove-photo.api.spec.ts` |
| O bloco do envio e o arquivo que o navegador aceita | `src/components/image-upload/image-upload-block.spec.tsx` e `image-file.spec.ts` |
| A foto no navegador: o envio pelo diálogo de recorte, "Salvando…", trocar e remover, o arquivo recusado no bloco, o 422 e o 503 no diálogo, a conta sem email verificado, a foto larga cobrindo a moldura, sem JavaScript, e o axe nos dois temas | `test/e2e/account-photo.e2e-spec.ts` |
| A foto e o logo nos avatares: as letras quando a imagem não carrega, a aba Membros e a lista, o texto alternativo vazio, o menu lateral e os cabeçalhos | `test/e2e/avatars.e2e-spec.ts` |
| O axe nas abas Perfil e Geral e nos dois diálogos de recorte | `test/e2e/upload-a11y.e2e-spec.ts` |
| A troca de senha: a ação e a chamada | `src/features/account/password/actions.spec.ts` e `change-password.api.spec.ts` |
| As sessões: o nome, o último acesso e a data, as ações e as chamadas | `src/features/account/sessions/session.spec.ts`, `actions.spec.ts` e os `*.api.spec.ts` da pasta |
| A exclusão: a ação, as chamadas e o alerta do único proprietário | `src/features/account/deletion/actions.spec.ts`, os `*.api.spec.ts` da pasta e `sole-owner-alert.spec.tsx` |
| O aviso do login, inclusive "Sua conta foi excluída" | `src/features/auth/login/login-notice.spec.tsx` |
| A aba Perfil no navegador: as abas, salvar o nome, a conta sem nome, o papel no sistema e o alerta de email | `test/e2e/account-profile.e2e-spec.ts` |
| A aba Segurança no navegador: a troca de senha, as sessões, os dois diálogos, sem JavaScript, e o axe nos dois temas | `test/e2e/account-security.e2e-spec.ts` |
| A aba Zona de perigo no navegador: o bloqueio, a exclusão com e sem organizações, a senha errada, o 409 dentro do diálogo, e o axe nos dois temas, também com o ponteiro sobre **Excluir conta** | `test/e2e/account-danger.e2e-spec.ts` |
| A acessibilidade da área da conta e dos dois cadastros, de ponta a ponta | `test/e2e/account-a11y.e2e-spec.ts` |
| `/register`, `/register/invitation`, `/verify-email`, `/forgot-password`, `/reset-password` e `/accept-invitation` nas listas do proxy | `src/lib/session/route-access.spec.ts` |
| O cadastro, a confirmação e o reenvio no navegador, contra a [API falsa](testes.md#api-falsa), e a acessibilidade das páginas | `test/e2e/sign-up.e2e-spec.ts` |
| Os links entre o login e o cadastro, a ordem dos links do login, o **Reenviar** abaixo do aviso de link vencido, e a acessibilidade | `test/e2e/auth-links.e2e-spec.ts` |
| O pedido do link e a troca da senha no navegador, contra a API falsa, e a acessibilidade das duas páginas | `test/e2e/password-reset.e2e-spec.ts` |
| O preview do convite no web: o convite pendente, o limite, o 503 e a API que não responde | `src/features/invitations/preview-invitation.api.spec.ts` |
| O alerta de cada estado sem convite, e o **Tentar de novo** | `src/features/invitations/invitation-unavailable.spec.tsx` |
| A página do convite em cada estado, inclusive com a API fora do ar, com e sem sessão, o login com o email do convite, o aceite, o alerta em `/account`, o `no-referrer` e a acessibilidade, contra a API falsa | `test/e2e/invitations.e2e-spec.ts` |
| O cadastro a convite no navegador: a conta criada e o alerta, o convite que não vale mais, antes e durante o preenchimento, a API fora do ar no preview, o email que já tem conta, o `no-referrer` e a acessibilidade, contra a API falsa | `test/e2e/sign-up-from-invitation.e2e-spec.ts` |
| O preview do convite: a resposta, o 422 em cada caso e o convite que continua pendente; o cadastro a convite, com cada resposta | `apps/api/test/organizations.e2e-spec.ts` |
| O cadastro a convite tudo ou nada, e dois cadastros simultâneos com o mesmo token | `apps/api/src/organizations/organizations.service.int-spec.ts` |
| O aviso de senha alterada: o envio, a conta apagada e a falha, que vai para o log | `apps/api/src/auth/password-changed.notifier.spec.ts` |
| O aviso de senha alterada na aplicação inteira, e uma falha no envio que não desfaz a troca nem muda a resposta | `apps/api/test/auth.e2e-spec.ts` |
