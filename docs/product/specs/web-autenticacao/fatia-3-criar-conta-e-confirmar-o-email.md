# Fatia 3: criar conta e confirmar o email

Parte da [spec da autenticação no web](README.md) (decisões 13, 14, 17, 19, 21 e 25). Uma pessoa se cadastra no web, entra direto, vê o aviso de email não verificado, recebe o link, confirma o email no clique e pode pedir outro link.

Título: `feat(web/auth): sign up and verify the email`.

## Mudanças

**API**

- **`apps/api/.env.example`:** `EMAIL_VERIFICATION_URL`, `PASSWORD_RESET_URL` e `ORGANIZATION_INVITATION_URL` trocam `http://localhost:5173` por `http://localhost:3000`, com os mesmos caminhos (decisão 25). O código e o `vitest.config.ts` não mudam.
- **`docs/api/reference/autenticacao.md`:** o 409 do cadastro registrado como desvio consciente da OWASP, com o limite por IP que o contém e a pendência da resposta genérica (decisão 13).

**Web**

- **Componente:** `Badge`, do shadcn/ui.
- **`/register`** (`app/register/page.tsx`), só sem sessão:
  - campos "Email", "Senha" e "Nome da organização", com `autocomplete="email"` e `"new-password"`, e os limites da API nos atributos HTML (senha de 12 a 128, nome de 1 a 100);
  - Server Action: `POST /auth/register`; com 201, `POST /auth/login` com as mesmas credenciais, grava o cookie (decisão 14) e vai para `/account`. Se o login automático falhar (429 ou a API fora), vai para `/login` com o alerta "Conta criada. Entre com sua senha";
  - 409 `email_already_registered`: o alerta "Já existe uma conta com este email", com links para `/login` e para "Esqueci a senha" (que só existe depois da [fatia 4](fatia-4-recuperar-a-senha.md); antes dela, só o link para `/login`).
- **`/verify-email?token=`** (`app/verify-email/page.tsx`), pública (decisão 17):
  - mostra "Confirme o email da sua conta" e o botão **Confirmar email**; abrir a página não chama a API;
  - o botão dispara uma Server Action com `POST /auth/email/verify`;
  - confirmado: com sessão, vai para `/account` com o alerta de sucesso "Email confirmado"; sem sessão, mostra "Email confirmado" e um link para `/login`;
  - 422: "Este link não vale mais". Com sessão, o botão **Reenviar**; sem sessão, "Entre para pedir outro link".
- **`/account`:** com `emailVerified: false`, o `Badge` "Email não verificado" e um `Alert` informativo com o botão **Reenviar** (`POST /auth/email/verification`). Enviado: "Enviamos um novo link para o seu email". 429: "Aguarde alguns minutos para pedir outro link".
- **Cabeçalho:** sem sessão, ganha **Criar conta**.
- **Proxy:** `/verify-email` entra nas rotas públicas; `/register` é só sem sessão.
- **`next.config.ts`:** o header `Referrer-Policy: no-referrer` em `/verify-email` (decisão 19), e o mesmo mecanismo receberá as páginas das fatias 4 e 5.

**Testes**

- **Unidade:** a mensagem de cada código novo no mapa de erros.
- **E2E:** a API falsa ganha `POST /auth/register`, `POST /auth/email/verify` e `POST /auth/email/verification`, com o 409, o 422 e o 429. Os cenários abaixo. O axe roda em `/register` e `/verify-email`, com e sem erro.

**Documentação**

- **`docs/web/reference/sessao.md`:** as rotas públicas e as só sem sessão.
- **`docs/web/reference/paginas-de-conta.md`** (novo): cada página da autenticação, o que mostra em cada estado e a Server Action dela. As fatias seguintes acrescentam as suas.
- **`docs/api/reference/autenticacao.md`** e **`docs/api/reference/configuracao.md`:** a porta 3000 nos exemplos.
- **`CHANGELOG`**.

## Critérios de aceite

```gherkin
# language: pt
Funcionalidade: Criar conta e confirmar o email
  Como alguém sem conta
  Quero me cadastrar e confirmar meu email
  Para usar o web e poder mexer na minha organização

  Cenário: Cadastrar-se e entrar direto
    Dado que estou sem sessão na página "/register"
    Quando preencho "Email" com "carla@example.com"
    E preencho "Senha" com "senha-da-carla-123"
    E preencho "Nome da organização" com "Oficina da Carla"
    E clico em "Criar conta"
    Então estou na página "/account"
    E vejo "carla@example.com" no cabeçalho
    E vejo o selo "Email não verificado"
    E o Mailpit recebeu para "carla@example.com" um email com um link para "/verify-email?token="

  Cenário: Email já cadastrado
    Dado que existe a conta "ana@example.com"
    E que estou sem sessão na página "/register"
    Quando me cadastro com o email "ana@example.com"
    Então vejo um alerta de erro com "Já existe uma conta com este email"
    E vejo um link para "/login"
    E os campos "Email" e "Nome da organização" continuam preenchidos
    E o campo "Senha" está vazio

  Cenário: Senha curta é apontada no campo
    Dado que estou sem sessão na página "/register"
    Quando preencho "Senha" com "curta"
    E saio do campo "Senha"
    Então vejo abaixo do campo "Senha" a mensagem "Use pelo menos 12 caracteres"

  Cenário: Erro de validação da API aparece no campo
    Dado que estou sem sessão na página "/register"
    E que o navegador não roda JavaScript
    Quando me cadastro com o nome da organização só com espaços
    Então vejo abaixo do campo "Nome da organização" uma mensagem de erro
    E vejo um alerta no topo com um link para o campo "Nome da organização"

  @api-falsa
  Cenário: O login automático falha depois do cadastro
    Dado que estou sem sessão na página "/register"
    E que a API vai recusar o próximo login com 429
    Quando me cadastro com o email "davi@example.com"
    Então estou na página "/login"
    E vejo o alerta "Conta criada. Entre com sua senha"

  Cenário: Abrir o link não confirma nada sozinho
    Dado que me cadastrei como "carla@example.com"
    Quando abro o link do email de verificação
    Então vejo o botão "Confirmar email"
    E o email de "carla@example.com" continua não verificado

  Cenário: Confirmar o email no clique
    Dado que me cadastrei como "carla@example.com"
    E abri o link do email de verificação
    Quando clico em "Confirmar email"
    Então estou na página "/account"
    E vejo o alerta de sucesso "Email confirmado"
    E não vejo mais o selo "Email não verificado"

  Cenário: Confirmar o email sem estar logado
    Dado que me cadastrei como "carla@example.com" e saí
    E abri o link do email de verificação
    Quando clico em "Confirmar email"
    Então vejo "Email confirmado"
    E vejo um link para "/login"

  Cenário: Link usado ou vencido
    Dado que me cadastrei como "carla@example.com"
    E já confirmei o email com o link
    Quando abro o mesmo link e clico em "Confirmar email"
    Então vejo "Este link não vale mais"

  Cenário: Pedir outro link
    Dado que me cadastrei como "carla@example.com"
    E estou na página "/account"
    Quando clico em "Reenviar"
    Então vejo "Enviamos um novo link para o seu email"
    E o Mailpit recebeu um novo email de verificação para "carla@example.com"
    E o link do email anterior não vale mais

  Cenário: Pedir links demais
    Dado que me cadastrei como "carla@example.com"
    E já pedi 3 links nos últimos 10 minutos
    Quando clico em "Reenviar"
    Então vejo "Aguarde alguns minutos para pedir outro link"

  Cenário: A página do link não vaza o token
    Quando abro o link do email de verificação
    Então a resposta traz o header "Referrer-Policy: no-referrer"

  Cenário: Quem já entrou não vê o cadastro
    Dado que entrei como "ana@example.com"
    Quando abro a página "/register"
    Então estou na página "/account"
```
