# Inventário dos e2e da autenticação e dos primeiros passos

`playwright test --list` nos dez arquivos da área: **155** testes antes da limpeza. Pela regra de `docs/web/reference/testes.md`, "O que vai em cada camada", **100** ficam e **55** saem. O erro que o e2e mantém em cada formulário está em negrito.

- Os caminhos do Vitest partem de `apps/web/src/features/`, salvo os de `lib/`, que partem de `apps/web/src/`.
- Nenhum teste que lê o axe sai.
- Os testes do login, do cadastro, da sessão e do logout que ficam entram pelo formulário, onde o formulário é o que provam.
- Nenhum nome da coluna **sai** aparece como prova nos `removed.md` de `04`, `05` e `06`.
- A etapa Primeira tarefa não tinha um e2e de erro, e continua assim: os erros dela estão em `onboarding/steps/actions.spec.ts`.

## `auth.e2e-spec.ts` (19, ficam 8)

| Arquivo | Teste | Regra que prova | Classe | Por que fica, ou a prova que fica |
|---|---|---|---|---|
| `auth` | signs in with the right email and password | O login certo abre a sessão, grava o cookie com os atributos e leva à conta | fica | caminho feliz do login |
| `auth` | shows the account, with what the API says about it | A conta mostra o email e o dia do cadastro, e nenhum papel de um usuário comum | sai | `account/account-header.spec.tsx`: "shows the name, the email and the avatar, and no role of a user"; `account/profile/account-profile.spec.tsx`: "shows the form, and the day the account was created, in Brazil" |
| `auth` | refuses a wrong password, keeping the email and not the password | A senha errada mostra o alerta com o foco, guarda o email e esvazia a senha | fica | **o erro do formulário do login** |
| `auth` | points at an invalid field, without the bubbles of the browser nor a call to the API | Um campo inválido aparece no campo e no alerta, sem chamar a API | sai | `auth/login/login-form.spec.tsx`: "points at an invalid field, without the bubbles of the browser nor sending it" |
| `auth` | shows the message of a field when leaving it, not while typing | A mensagem de um campo aparece ao sair dele, e não ao digitar | sai | `auth/login/login-form.spec.tsx`: "shows the message of a field when leaving it, not while typing" |
| `auth` | a closed route goes to the login and comes back afterwards | Uma rota fechada leva ao login, que volta a ela | sai | `lib/session/route-access.spec.ts`: "sends a closed route to the login, which comes back to it"; `auth/login/actions.spec.ts`: "goes to the next of the form" |
| `auth` | the login does not lead to another site | O login não leva a outro site | sai | `auth/login/actions.spec.ts`: "does not lead to another site" |
| `auth` | who is signed in does not see the login | Quem tem sessão não vê o login | sai | `lib/session/route-access.spec.ts`: "sends /login to the account" |
| `auth` | CA-09 signs out by the account menu | **Sair** encerra a sessão, apaga o cookie e leva ao login | fica | caminho feliz do logout; o cookie e a sessão entre as páginas |
| `auth` | signs out even with the API down | **Sair** funciona com a API fora do ar | sai | `auth/user-menu/actions.spec.ts`: "signs out of the browser even when the API does not answer" |
| `auth` | a tampered cookie is no session, and is dropped | Um cookie adulterado não é sessão, e o proxy o apaga | fica | o cookie apagado pelo proxy, no navegador |
| `auth` | a wrong password over another session leaves it as it was | Uma senha errada deixa a sessão que o navegador tinha | sai | `auth/login/actions.spec.ts`: "refuses a wrong password, keeping the email and the session the browser had" |
| `auth` | a session the API refuses shows the login, not an endless redirect | Uma sessão recusada pela API mostra o login, sem um redirecionamento sem fim | sai | e2e `session`: "a session the API ended sends a closed page to the login, and drops the cookie" |
| `auth` | signing in over another session ends it | Entrar sobre outra sessão a encerra | sai | `auth/login/actions.spec.ts`: "ends the session the browser had" |
| `auth` | the IP of the user reaches the API | O IP do usuário chega à API | sai | `auth/login/actions.spec.ts`: "repeats the IP of the browser to the API, in every call" |
| `auth` | without JavaScript › the form shows the same errors, from the server | O formulário mostra os mesmos erros, vindos do servidor | fica | sem JavaScript |
| `auth` | without JavaScript › signs in, and comes back to the closed route | O login volta à rota fechada, pelo `Referer` | fica | sem JavaScript |
| `auth` | accessibility of the login page › has no violation with the errors of the fields | O login com erros nos campos não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `auth` | accessibility of the login page › has no violation with the error of the form | O login com o erro do formulário não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |

## `auth-layout.e2e-spec.ts` (6, ficam 6)

| Arquivo | Teste | Regra que prova | Classe | Por que fica, ou a prova que fica |
|---|---|---|---|---|
| `auth-layout` | on a computer › CA-27 the login in two halves: the brand on the left, the form on the right | O login em duas metades a 1440px | fica | layout |
| `auth-layout` | on a computer › CA-29 each of the seven account pages: the brand panel on the left, its content on the right | As sete páginas no molde a 1440px, sem violação | fica | layout e acessibilidade; também é a prova de que `/register` tem a sua página |
| `auth-layout` | on a computer › CA-30 "Esqueci a senha" on the line of the label Senha, at the right of the field | **Esqueci a senha** na linha do rótulo, no fim do campo | fica | layout |
| `auth-layout` | on a computer › CA-31 "Entrar" 44px tall and as wide as the fields | **Entrar** com 44px e a largura dos campos | fica | layout |
| `auth-layout` | in a narrow window › CA-28 the login with no brand panel: the logo and the form | O login sem o painel da marca numa janela estreita | fica | layout |
| `auth-layout` | in a narrow window › the seven account pages have no violations | As sete páginas a 800px não têm violação | fica | acessibilidade; nenhuma leitura do axe sai |

## `auth-links.e2e-spec.ts` (3, ficam 2)

| Arquivo | Teste | Regra que prova | Classe | Por que fica, ou a prova que fica |
|---|---|---|---|---|
| `auth-links` | CA-22 the login and the sign-up lead to each other | O login e o cadastro levam um ao outro | fica | a navegação entre as duas páginas |
| `auth-links` | "Esqueci a senha" comes between the email and the password | **Esqueci a senha** fica entre o email e a senha | sai | `auth/login/login-form.spec.tsx`: "has "Esqueci a senha" between the email and the password" |
| `auth-links` | the button that asks for another link comes after the alert of a link of no use | **Reenviar** vem depois do alerta de um link que não vale mais, e envia outro | fica | **o erro do formulário da confirmação do email**, com a leitura do axe |

## `sign-up.e2e-spec.ts` (31, ficam 15)

| Arquivo | Teste | Regra que prova | Classe | Por que fica, ou a prova que fica |
|---|---|---|---|---|
| `sign-up` | signing up › CA-22 (005-conta-redesign): asks for the name and not the organization, which is "Minha organização" | O cadastro pede o nome, não pede a organização, e abre a conta com a "Minha organização" | fica | caminho feliz do cadastro |
| `sign-up` | signing up › creates the account and signs in | O cadastro cria a conta e abre a sessão | sai | `auth/register/actions.spec.ts`: "creates the account, signs in to it and goes to the account" |
| `sign-up` | signing up › has its page | O cadastro tem a sua página | sai | e2e `auth-layout`: "CA-29 each of the seven account pages: the brand panel on the left, its content on the right" |
| `sign-up` | signing up › tells an email that already has an account, keeping all but the password | Um email com conta mostra o alerta com o foco e guarda tudo menos a senha | fica | **o erro do formulário do cadastro** |
| `sign-up` | signing up › points at a short password when leaving the field | Uma senha curta aparece ao sair do campo | sai | `auth/register/register-form.spec.tsx`: "points at a short password when leaving the field" |
| `sign-up` | signing up › lists the invalid fields, without a call to the API | O alerta lista os campos inválidos, sem chamar a API | sai | `auth/register/register-form.spec.tsx`: "lists the invalid fields, without sending them" |
| `sign-up` | signing up › goes to the login when only the sign-in fails | Quando só o login falha, o cadastro leva ao login, que diz que a conta foi criada | sai | `auth/register/actions.spec.ts`: "goes to the login, telling the account was created, when only the sign-in fails"; `auth/login/login-notice.spec.tsx`: "tells registered" |
| `sign-up` | signing up › who is signed in does not see it | Quem tem sessão não vê o cadastro | sai | `lib/session/route-access.spec.ts`: "sends /register to the account" |
| `sign-up` | signing up › over another session, ends it | Cadastrar-se sobre outra sessão a encerra | sai | `auth/register/actions.spec.ts`: "ends the session the browser had" |
| `sign-up` | signing up › an account that already exists leaves the other session as it was | Um email que já tem conta deixa a outra sessão | sai | `auth/register/actions.spec.ts`: "tells the email has an account, leaving the session the browser had" |
| `sign-up` | signing up › without JavaScript › an error of the API shows in its field and in the alert | Um erro da API aparece no campo e no alerta | fica | sem JavaScript |
| `sign-up` | signing up › without JavaScript › creates the account and signs in | O cadastro cria a conta e entra | fica | sem JavaScript |
| `sign-up` | confirming the email › opening the link confirms nothing by itself | Abrir o link não confirma nada | fica | a página do link, Server Component assíncrono, não chama a API |
| `sign-up` | confirming the email › the click confirms it, and goes to the account | O clique confirma o email de um membro, e a conta avisa, sem **Reenviar** | sai | e2e `getting-started`: "CA-56: confirming the email of a member goes to the account, as before" |
| `sign-up` | confirming the email › without a session, tells it and links to the login | Sem sessão, a confirmação avisa e leva ao login | sai | `auth/email-verification/actions.spec.ts`: "tells the email is confirmed, and there is no session"; `auth/email-verification/verify-email-form.spec.tsx`: "tells the email is confirmed, and links to the login, without a session" |
| `sign-up` | confirming the email › a link already used is of no use | Um link já usado não vale mais, e a conta confirmada não tem o que reenviar | sai | `auth/email-verification/actions.spec.ts`: "tells a link already used is of no use, with the email of the session "verified""; `auth/email-verification/verify-email-form.spec.tsx`: "tells, for a link of no use, the email of the account is confirmed, with nothing to send" |
| `sign-up` | confirming the email › the link of another account does not speak for the one signed in | O link de outra conta não fala pela que entrou | sai | `auth/email-verification/actions.spec.ts`: "tells the same with a session of another account, which stays unverified"; `auth/email-verification/verify-email-form.spec.tsx`: "tells the email is confirmed, and links to the account, with a session of another account" |
| `sign-up` | confirming the email › a link of no use, without a session, sends to the login | Um link que não vale mais, sem sessão, leva ao login | sai | `auth/email-verification/actions.spec.ts`: "tells a link already used is of no use, with the email of the session "none""; `auth/email-verification/verify-email-form.spec.tsx`: "sends a link of no use to the login, without a session" |
| `sign-up` | confirming the email › a link with no token is of no use, with no call to the API | Um link sem token não vale, sem chamar a API | sai | `auth/email-verification/actions.spec.ts`: "tells the same of a link without a token, without sending it" |
| `sign-up` | confirming the email › tells when the API is down, and the link still works afterwards | Com a API fora do ar, a página avisa, e o mesmo link serve depois | sai | `auth/email-verification/actions.spec.ts`: "tells when the API does not answer"; `auth/email-verification/verify-email-form.spec.tsx`: "tells it could not confirm, and the button tries the same link again" |
| `sign-up` | confirming the email › the page of the link does not tell where the browser came from | A página do link manda `no-referrer` | fica | header da resposta |
| `sign-up` | confirming the email › the notice of the account only shows for a verified email | O aviso da conta só aparece para um email verificado | fica | Server Component assíncrono |
| `sign-up` | asking for another link › sends a new one, and the one before stops working | **Reenviar** envia outro link, e o anterior deixa de valer | fica | caminho feliz do reenvio e da confirmação |
| `sign-up` | asking for another link › tells who asked for too many | O limite de links aparece junto do botão | fica | **o erro do reenvio** |
| `sign-up` | asking for another link › a session the API refuses goes to the login | Uma sessão recusada ao reenviar leva ao login | sai | `auth/email-verification/actions.spec.ts`: "drops the cookie of a session the API refused, and goes to the login" |
| `sign-up` | accessibility › the sign-up page has no violation | O cadastro não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `sign-up` | accessibility › the sign-up page has no violation with the errors of the fields | O cadastro com erros nos campos não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `sign-up` | accessibility › the sign-up page has no violation with the error of the form | O cadastro com o erro do formulário não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `sign-up` | accessibility › the page of the link has no violation | A página do link não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `sign-up` | accessibility › the page of the link has no violation with a link of no use | O link que não vale mais não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `sign-up` | accessibility › the account has no violation with an email to verify | A conta com o email a confirmar não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |

## `sign-up-from-invitation.e2e-spec.ts` (15, ficam 9)

| Arquivo | Teste | Regra que prova | Classe | Por que fica, ou a prova que fica |
|---|---|---|---|---|
| `sign-up-from-invitation` | signing up from an invitation › CA-23 (005-conta-redesign): asks for the name, the email of the invitation fixed | O cadastro a convite pede o nome, com o email fixo | sai | `auth/register/invitation-register-form.spec.tsx`: "CA-23 (005-conta-redesign): asks for the name, the email of the invitation fixed" |
| `sign-up-from-invitation` | signing up from an invitation › from the page of the link, joins the organization with the email verified | Da página do link, o cadastro entra na organização com o email verificado | fica | caminho feliz do cadastro a convite |
| `sign-up-from-invitation` | signing up from an invitation › an invitation no longer valid shows no form | Um convite que não vale mais não mostra o formulário | fica | Server Component assíncrono |
| `sign-up-from-invitation` | signing up from an invitation › CA-33: with the API down, shows the invitation unavailable and retries | Com a API fora do ar, o convite indisponível tem **Tentar de novo** | fica | Server Component assíncrono, com a leitura do axe |
| `sign-up-from-invitation` | signing up from an invitation › an invitation cancelled while the form is filled creates no account | Um convite cancelado durante o preenchimento não cria a conta, e o nome digitado fica no formulário | sai | `auth/register/actions.spec.ts`: "tells an invitation cancelled while filling the form is no longer valid"; `auth/register/invitation-register-form.spec.tsx`: "keeps the name after a refusal of the API" |
| `sign-up-from-invitation` | signing up from an invitation › a form without the token tells the invitation is no longer valid | Um formulário sem token diz que o convite não vale mais | sai | `auth/register/actions.spec.ts`: "sends a form without a token as empty, whose refusal tells the same" |
| `sign-up-from-invitation` | signing up from an invitation › an email with an account goes to the login, and back to the invitation | Um email com conta vai ao login, com ele preenchido, e volta ao convite | fica | **o erro do formulário do cadastro a convite** |
| `sign-up-from-invitation` | signing up from an invitation › a short password is an error of its field | Uma senha curta é erro do campo | sai | `auth/register/invitation-register-form.spec.tsx`: "stops a short password, without sending it" |
| `sign-up-from-invitation` | signing up from an invitation › with a session, goes to the account | Quem tem sessão vai à conta | sai | `lib/session/route-access.spec.ts`: "sends /register/invitation to the account", "sends /register to the account" |
| `sign-up-from-invitation` | signing up from an invitation › is served with no referrer, so the token does not leak | A página manda `no-referrer` | fica | header da resposta |
| `sign-up-from-invitation` | signing up from an invitation › the sign-up without an invitation keeps its referrer | `/register` guarda o referrer | fica | header da resposta |
| `sign-up-from-invitation` | signing up from an invitation › the sign-up without an invitation is not the one of an invitation | `/register` sem convite não é o cadastro a convite | sai | e2e `sign-up`: "CA-22 (005-conta-redesign): asks for the name and not the organization, which is "Minha organização"" |
| `sign-up-from-invitation` | accessibility › the sign-up from an invitation has no violation | O cadastro a convite não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `sign-up-from-invitation` | accessibility › the sign-up from an invitation has no violation with the errors of the fields | Com erros nos campos, não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `sign-up-from-invitation` | accessibility › the sign-up from an invitation has no violation with the error of the form | Com o erro do formulário, não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |

## `password-reset.e2e-spec.ts` (24, ficam 13)

| Arquivo | Teste | Regra que prova | Classe | Por que fica, ou a prova que fica |
|---|---|---|---|---|
| `password-reset` | asking for the link › the link of the login works after leaving an invalid email | **Esqueci a senha** funciona depois de sair de um email inválido | fica | o foco e o clique com o ponteiro sobre o link |
| `password-reset` | asking for the link › a new attempt with an invalid email hides the alert of the one sent | Uma nova tentativa com um email inválido esconde o alerta do envio | sai | `auth/password-reset/forgot-password-form.spec.tsx`: "hides the alert of the link sent on a new attempt with an invalid email" |
| `password-reset` | asking for the link › the login leads to it, and the link is mailed | O login leva à página, e o link é enviado | fica | caminho feliz do pedido |
| `password-reset` | asking for the link › says the same for an email with no account, and mails nothing | A resposta é a mesma para um email sem conta | sai | `auth/password-reset/actions.spec.ts`: "answers the same for an email with no account" |
| `password-reset` | asking for the link › checks the email, without a call to the API | O email vazio é pedido, sem chamar a API | sai | `auth/password-reset/forgot-password-form.spec.tsx`: "asks for the email, without sending the form" |
| `password-reset` | asking for the link › asks to wait after too many links | Depois de muitos links, a página pede para esperar | fica | **o erro do formulário do pedido do link** |
| `password-reset` | asking for the link › without JavaScript › asks for the link | O pedido funciona | fica | sem JavaScript |
| `password-reset` | asking for the link › the sign-up of an email that has an account leads to it | O cadastro de um email com conta leva a **Esqueci a senha** | sai | `auth/register/register-form.spec.tsx`: "leads an email that has an account to the login and to "Esqueci a senha"" |
| `password-reset` | setting the new password › changes it, mails the notice, and the login takes the new one | A senha muda, o aviso aparece e o login aceita a nova | fica | caminho feliz da troca |
| `password-reset` | setting the new password › the old password stops working | A senha antiga deixa de valer | sai | `auth/password-reset/actions.spec.ts`: "changes the password, and goes to the login, telling it" |
| `password-reset` | setting the new password › signs out this browser and the others at once | A troca encerra a sessão deste navegador e a dos outros | sai | `auth/password-reset/actions.spec.ts`: "ends the session of the browser, though of another account, and drops its cookie"; e2e `session`: "a session the API ended sends a closed page to the login, and drops the cookie", o outro navegador na página seguinte |
| `password-reset` | setting the new password › ends the session of another account this browser had | A troca encerra a sessão de outra conta neste navegador | sai | `auth/password-reset/actions.spec.ts`: "ends the session of the browser, though of another account, and drops its cookie" |
| `password-reset` | setting the new password › points at a confirmation that does not match, and empties both | Uma confirmação diferente aparece no campo e esvazia os dois | fica | **o erro do formulário da troca de senha** |
| `password-reset` | setting the new password › points at a short password when leaving the field | Uma senha curta aparece ao sair do campo | sai | `auth/password-reset/reset-password-form.spec.tsx`: "points at a short password when leaving the field" |
| `password-reset` | setting the new password › a used link is of no use, and leads to another | Um link já usado não vale mais, e leva a pedir outro | sai | `auth/password-reset/actions.spec.ts`: "tells a link already used is of no use"; `auth/password-reset/reset-password-form.spec.tsx`: "tells a link the API refused is of no use, and leads to another" |
| `password-reset` | setting the new password › a link with no token is of no use at once | Um link sem token não vale, logo ao abrir | sai | `auth/password-reset/reset-password-form.spec.tsx`: "tells a link with no token is of no use at once" |
| `password-reset` | setting the new password › the page of the link does not leak the token | A página do link manda `no-referrer` | fica | header da resposta |
| `password-reset` | accessibility › the page that asks for the link has no violation | O pedido não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `password-reset` | accessibility › the page that asks for the link has no violation with an error | O pedido com erro não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `password-reset` | accessibility › the page that asks for the link has no violation once sent | O pedido enviado não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `password-reset` | accessibility › the page of the link has no violation | A página do link não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `password-reset` | accessibility › the page of the link has no violation with the errors of the fields | Com erros nos campos, não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `password-reset` | accessibility › the page of the link has no violation with a link of no use | O link que não vale mais não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `password-reset` | the login ignores a notice it does not know | O login ignora um aviso que não conhece | sai | `auth/login/login-notice.spec.tsx`: "tells nothing for unknown", "tells nothing for __proto__" |

## `password-visibility.e2e-spec.ts` (5, ficam 4)

| Arquivo | Teste | Regra que prova | Classe | Por que fica, ou a prova que fica |
|---|---|---|---|---|
| `password-visibility` | CA-32 "Mostrar senha" shows the password in text | **Mostrar senha** mostra o texto digitado | fica | acessibilidade, com a leitura do axe |
| `password-visibility` | CA-33 "Esconder senha" hides the password again | **Esconder senha** esconde de novo, com o valor | sai | `auth/login/login-form.spec.tsx`: "CA-33 (007-layout-moderno): "Esconder senha" hides the password again, keeping it" |
| `password-visibility` | a click on "Mostrar senha" keeps the user in the field: no message yet | O clique em **Mostrar senha** mantém o foco no campo | fica | o foco no navegador |
| `password-visibility` | CA-34 every password field of the web has "Mostrar senha" | Todo campo de senha tem **Mostrar senha** | fica | varredura das páginas |
| `password-visibility` | without JavaScript › CA-35 no "Mostrar senha", and the login works as before | Sem o botão, o login funciona | fica | sem JavaScript |

## `session.e2e-spec.ts` (11, ficam 10)

| Arquivo | Teste | Regra que prova | Classe | Por que fica, ou a prova que fica |
|---|---|---|---|---|
| `session` | the cookie lasts as long as the session in the API at most | O cookie dura o que a API diz que a sessão dura | sai | `auth/login/actions.spec.ts`: "writes the cookie of the session, for as long as the API keeps it, and goes to the account" |
| `session` | the server of the web sends the session to the API as its cookie, and no header of the browser | O web manda a sessão à API no cookie dela, e nenhum header do navegador | fica | a sessão entre o navegador, o web e a API |
| `session` | the cookie never changes while the session goes on | O cookie não muda enquanto a sessão continua | fica | o cookie entre as páginas |
| `session` | a session the API ended sends a closed page to the login, and drops the cookie | Uma sessão encerrada na API leva uma página fechada ao login e apaga o cookie | fica | Server Component assíncrono e Route Handler; é prova de `04-limpar-conta` e, aqui, de um teste de `auth` |
| `session` | the home sends a session the API ended to the login | O mesmo, no Início | fica | Server Component assíncrono |
| `session` | the login of a session the API ended comes back to its next | O login de uma sessão encerrada volta ao `next` | fica | o proxy, a página e o `/session/end` juntos |
| `session` | without JavaScript › a closed page drops a session the API ended | Uma página fechada apaga a sessão encerrada | fica | sem JavaScript |
| `session` | /session/end keeps a session the API still takes: a link of another site signs nobody out | `/session/end` guarda a sessão que a API ainda aceita | fica | Route Handler |
| `session` | with the API down, /session/end keeps the cookie to try again | Com a API fora do ar, `/session/end` guarda o cookie | fica | Route Handler |
| `session` | /session/end does not lead to another site | `/session/end` não leva a outro site | fica | Route Handler |
| `session` | /session/end without a session goes to the login | `/session/end` sem sessão leva ao login | fica | Route Handler |

## `getting-started.e2e-spec.ts` (29, ficam 22)

| Arquivo | Teste | Regra que prova | Classe | Por que fica, ou a prova que fica |
|---|---|---|---|---|
| `getting-started` | CA-55: confirming the email goes to the step Organização of the getting started | Confirmar o email leva o `owner` à etapa Organização | fica | caminho feliz da confirmação; Server Component assíncrono |
| `getting-started` | CA-56: confirming the email of a member goes to the account, as before | Confirmar o email de um membro leva à conta, com o aviso | fica | Server Component assíncrono; também é prova de um teste de `sign-up` |
| `getting-started` | CA-57: the step Organização renames it and goes to the step Convites | A etapa Organização grava o nome e leva a Convites | fica | caminho feliz da etapa |
| `getting-started` | CA-58: the step Organização with the name empty tells it under the field | O nome vazio aparece no campo | fica | **o erro do formulário da etapa Organização** |
| `getting-started` | CA-59: the step Convites invites two emails as members and goes to the step Primeira tarefa | A etapa Convites convida e leva a Primeira tarefa | fica | caminho feliz da etapa |
| `getting-started` | CA-60: the step Convites with an invalid email tells it, and invites no one | Um email inválido aparece no campo, e ninguém é convidado | fica | **o erro do formulário da etapa Convites** |
| `getting-started` | the emails the API refuses stay in the field, and the others are invited | Os emails recusados ficam no campo, e os outros são convidados | sai | `onboarding/steps/actions.spec.ts`: "goes on after an email the API refuses, which stays in the field"; `onboarding/steps/invitations-step-form.spec.tsx`: "keeps the emails the API refused in the field, which tells them, with why in the alert" |
| `getting-started` | a failed email stops the invitations, the next ones kept in the field | Uma falha no envio do email para os convites, e os seguintes ficam no campo | sai | `onboarding/steps/actions.spec.ts`: "stops at a refusal the next emails would meet too, keeping them" |
| `getting-started` | CA-61: the step Convites with more than 10 emails tells it, and invites no one | Mais de 10 emails não convidam ninguém | sai | `onboarding/steps/actions.spec.ts`: "CA-61 (007-layout-moderno): with more than 10, invites nobody, without calling the API" |
| `getting-started` | CA-62: skipping the invitations goes to the step Primeira tarefa, with none sent | **Pular por agora**, em Convites, leva a Primeira tarefa sem convidar | sai | `onboarding/steps/invitations-step-form.spec.tsx`: "CA-62 (007-layout-moderno): "Pular por agora" leads to the step Primeira tarefa, sending nothing"; e2e `getting-started`, "CA-65: the three steps work, and the organization and the task are there", também a exercita, sem quebra própria |
| `getting-started` | CA-63: the step Primeira tarefa creates it in the active organization and opens it with the notice | A etapa Primeira tarefa cria a tarefa e abre a página dela com o aviso | fica | caminho feliz da etapa |
| `getting-started` | CA-64: skipping the first task opens the tasks | **Pular por agora**, em Primeira tarefa, leva às tarefas | sai | `onboarding/steps/task-step-form.spec.tsx`: "CA-64 (007-layout-moderno): "Pular por agora" leads to the tasks" |
| `getting-started` | CA-66: Voltar goes to the step before, with the name of now in the field | **Voltar** mostra o nome de agora | fica | Server Component assíncrono, lido de novo |
| `getting-started` | Voltar in the step Primeira tarefa goes to the step Convites | **Voltar**, em Primeira tarefa, leva a Convites | sai | `onboarding/steps/task-step-form.spec.tsx`: ""Voltar" leads to the step Convites" |
| `getting-started` | without JavaScript › CA-65: the three steps work, and the organization and the task are there | As três etapas funcionam | fica | sem JavaScript |
| `getting-started` | without JavaScript › CA-58: the name empty shows the error of the server | O nome vazio mostra o erro do servidor | fica | sem JavaScript |
| `getting-started` | without JavaScript › CA-60: an invalid email shows the error of the server | Um email inválido mostra o erro do servidor | fica | sem JavaScript |
| `getting-started` | where the page goes › without a step, to the first step left | Sem etapa, vai à primeira que falta | fica | Server Component assíncrono |
| `getting-started` | where the page goes › without a step, by the data of the organization, to the step left after | Sem etapa, a que falta sai dos dados da organização | fica | Server Component assíncrono |
| `getting-started` | where the page goes › with a step that is not one, to the first step left | Uma etapa que não existe vai à primeira que falta | fica | Server Component assíncrono |
| `getting-started` | where the page goes › for who is not the owner of the active organization, to the start | Quem não é `owner` vai ao Início | fica | Server Component assíncrono |
| `getting-started` | where the page goes › without a session, to the login, which comes back | Sem sessão, a etapa vai ao login, que volta a ela | sai | `lib/session/route-access.spec.ts`: "keeps the query string of the closed route in next" |
| `getting-started` | where the page goes › a step already done shows as any other | Uma etapa já feita aparece como as outras | fica | Server Component assíncrono |
| `getting-started` | the trail in a narrow window › shows only the name of the current step, and names the four | A trilha numa janela estreita só mostra o nome da etapa atual | fica | layout |
| `getting-started` | accessibility › the step Organização has no violation | A etapa Organização não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `getting-started` | accessibility › the step Convites has no violation | A etapa Convites não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `getting-started` | accessibility › the step Primeira tarefa has no violation | A etapa Primeira tarefa não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `getting-started` | accessibility › the step Convites has no violation with the error of the field | A etapa Convites com erro no campo não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `getting-started` | accessibility › in a narrow window › the step Convites has no violation | A etapa Convites a 390px não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |

## `getting-started-card.e2e-spec.ts` (12, ficam 11)

| Arquivo | Teste | Regra que prova | Classe | Por que fica, ou a prova que fica |
|---|---|---|---|---|
| `getting-started-card` | the card of the getting started › CA-67: the owner sees "1 de 3" and the card leads to Convites | O `owner` vê "1 de 3", e o cartão leva a Convites | fica | Server Component assíncrono |
| `getting-started-card` | the card of the getting started › CA-68: the card leaves once every step is done | O cartão some com tudo feito | fica | Server Component assíncrono |
| `getting-started-card` | the card of the getting started › CA-69: closing the card hides it, also after a reload | Fechar o cartão o esconde, também depois de recarregar | fica | caminho feliz de fechar; o cookie entre as páginas |
| `getting-started-card` | the card of the getting started › CA-70: the card closed in Acme shows in Pessoal | Fechado na Acme, aparece na Pessoal | fica | Server Component assíncrono e cookie |
| `getting-started-card` | the card of the getting started › CA-71: an admin does not see the card | Um `admin` não vê o cartão | fica | Server Component assíncrono |
| `getting-started-card` | the card of the getting started › the card of an organization with the name of the sign-up has the step Organização left | Com o nome do cadastro, falta a etapa Organização | sai | `onboarding/read-getting-started-progress.api.spec.ts`: "gives none done for the organization of a sign-up, with nothing in it"; `onboarding/getting-started-card-view.spec.tsx`: "with 0 of 3 done, links to the step organization" |
| `getting-started-card` | the card of the getting started › the card leaves the strip of icons of the sidebar collapsed | O cartão some na faixa de ícones | fica | layout |
| `getting-started-card` | the card of the getting started › the card has no violations, in the light theme | O cartão no tema Claro não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `getting-started-card` | the card of the getting started › the card has no violations, in the dark theme | O cartão no tema Escuro não tem violação | fica | acessibilidade; nenhuma leitura do axe sai |
| `getting-started-card` | the card of the getting started on the phone › shows in the drawer of the menu, with a close button of 44px | O cartão no painel do celular, com o botão de 44px | fica | layout |
| `getting-started-card` | the card of the getting started before React takes the page over › CA-69: closing the card posts the form, and the page comes back without it | Fechar antes de o React assumir a página | fica | o formulário sem o JavaScript carregado |
| `getting-started-card` | the card of the getting started without JavaScript › the page works without the card, as without the account menu | A página funciona sem o cartão | fica | sem JavaScript |
