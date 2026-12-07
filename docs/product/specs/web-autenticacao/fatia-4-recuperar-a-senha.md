# Fatia 4: recuperar a senha

Parte da [spec da autenticação no web](README.md) (decisões 17, 18, 19 e 21). Quem esqueceu a senha pede um link, troca a senha, é deslogado de todos os aparelhos, recebe um email avisando da troca e entra com a senha nova.

Título: `feat(auth): recover a forgotten password in the web`.

## Mudanças

**API: email "Sua senha foi alterada"** (decisão 18)

- **Template `password-changed`** em `apps/api/src/mail/templates/`, com o assunto `Sua senha foi alterada`. O texto diz quando a senha foi trocada, que os outros aparelhos foram desconectados, e o que fazer se não foi a pessoa: pedir uma nova redefinição. Não tem link com token.
- **Quando sai:** depois de uma redefinição bem-sucedida, para o email da conta. O `@nestjs/authentication` publica o evento `password-reset`, com o `userId`, em `AuthenticationEvents.events$`. Ouvir esse evento é o caminho preferido, porque não mexe no fluxo do pacote; consultar as skills do Nest e os tipos do pacote ao implementar, e levar ao mantenedor se o evento não servir.
- **Falha no envio:** vai para o log, com o `userId`, e a troca de senha continua valendo. A resposta da rota não muda.
- **Testes:** e2e com o mailer falso (o email sai depois da redefinição; a falha de envio não desfaz a troca nem muda a resposta).
- **Documentação:** `docs/api/reference/autenticacao.md` (a tabela "O que a redefinição faz" ganha o aviso) e `docs/api/reference/email.md` (o template novo).

**Web**

- **`/forgot-password`** (`app/forgot-password/page.tsx`), pública:
  - campo "Email". Depois do envio, sempre o alerta "Se houver uma conta com esse email, enviamos um link para redefinir a senha", sem distinguir os casos;
  - 429: "Aguarde alguns minutos para pedir outro link".
- **`/reset-password?token=`** (`app/reset-password/page.tsx`), pública:
  - campos "Senha nova" e "Confirme a senha nova", com `autocomplete="new-password"` e os limites da API. A confirmação é a única regra que só o web confere (decisão 20 da spec);
  - Server Action: `POST /auth/password/reset`. Com sucesso, **apaga o cookie de sessão** deste navegador, se houver, e vai para `/login` com o alerta de sucesso "Senha alterada. Entre com a senha nova". Não faz login automático;
  - 422: "Este link não vale mais", com um link para `/forgot-password`.
- **`/login`** ganha o link **Esqueci a senha**. O alerta do 409 de `/register` (fatia 3) também.
- **Proxy:** `/forgot-password` e `/reset-password` entram nas rotas públicas.
- **`next.config.ts`:** `Referrer-Policy: no-referrer` em `/reset-password` (decisão 19).

**Testes**

- **E2E:** a API falsa ganha `POST /auth/password/forgot` e `POST /auth/password/reset`, com o 422 e a revogação das famílias da conta. Os cenários abaixo. O axe roda em `/forgot-password` e `/reset-password`, com e sem erro.

**Documentação**

- **`docs/web/reference/paginas-de-conta.md`:** as duas páginas.
- **`CHANGELOG`**.

## Critérios de aceite

```gherkin
# language: pt
Funcionalidade: Recuperar a senha
  Como dono de uma conta que esqueceu a senha
  Quero trocá-la por um link no meu email
  Para voltar a entrar, e tirar quem mais estivesse usando a conta

  Contexto:
    Dado que existe a conta "ana@example.com" com a senha "senha-antiga-123"

  Cenário: Pedir o link
    Dado que estou na página "/login"
    Quando clico em "Esqueci a senha"
    E preencho "Email" com "ana@example.com"
    E clico em "Enviar link"
    Então vejo o alerta "Se houver uma conta com esse email, enviamos um link para redefinir a senha"
    E o Mailpit recebeu para "ana@example.com" um email com um link para "/reset-password?token="

  Cenário: Pedir o link para um email sem conta
    Dado que estou na página "/forgot-password"
    Quando peço o link para "ninguem@example.com"
    Então vejo o mesmo alerta "Se houver uma conta com esse email, enviamos um link para redefinir a senha"
    E o Mailpit não recebeu nenhum email para "ninguem@example.com"

  Cenário: Trocar a senha
    Dado que pedi o link para "ana@example.com"
    E abri o link do email de redefinição
    Quando preencho "Senha nova" com "senha-nova-456"
    E preencho "Confirme a senha nova" com "senha-nova-456"
    E clico em "Trocar senha"
    Então estou na página "/login"
    E vejo o alerta de sucesso "Senha alterada. Entre com a senha nova"
    E o Mailpit recebeu para "ana@example.com" o email "Sua senha foi alterada"
    Quando entro com "ana@example.com" e "senha-nova-456"
    Então estou na página "/account"

  Cenário: A senha antiga deixa de valer
    Dado que troquei a senha de "ana@example.com" para "senha-nova-456"
    Quando entro com "ana@example.com" e "senha-antiga-123"
    Então vejo um alerta de erro com "Email ou senha incorretos"

  Cenário: A troca desloga este navegador e os outros
    Dado que entrei como "ana@example.com" em outro navegador
    E que entrei como "ana@example.com" neste navegador
    Quando troco a senha pelo link do email neste navegador
    Então este navegador não guarda mais o cookie "__Host-Http-session"
    E, depois que o access token do outro navegador vence, ele é mandado para "/login"

  Cenário: As senhas não conferem
    Dado que abri o link do email de redefinição
    Quando preencho "Senha nova" com "senha-nova-456"
    E preencho "Confirme a senha nova" com "senha-nova-789"
    E clico em "Trocar senha"
    Então vejo abaixo do campo "Confirme a senha nova" a mensagem "As senhas não conferem"
    E os dois campos de senha estão vazios

  Cenário: Link usado ou vencido
    Dado que já troquei a senha com o link do email
    Quando abro o mesmo link e tento trocar a senha de novo
    Então vejo "Este link não vale mais"
    E vejo um link para "/forgot-password"

  Cenário: Pedir links demais
    Dado que já pedi 5 links nos últimos 10 minutos deste IP
    Quando peço outro link
    Então vejo "Aguarde alguns minutos para pedir outro link"

  Cenário: A página do link não vaza o token
    Quando abro o link do email de redefinição
    Então a resposta traz o header "Referrer-Policy: no-referrer"
```

O segundo navegador do cenário "A troca desloga este navegador e os outros" é validado no roteiro manual esperando o access token vencer (até 15 minutos). No e2e, a API falsa usa um `expiresIn` curto.
