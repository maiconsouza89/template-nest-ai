# Fatia 1: entrar e sair

Parte da [spec da autenticação no web](README.md) (decisões 2, 3, 5, 8, 9, 11, 12, 14, 20 a 24). Uma conta que já existe entra no web, vê `/account` e o próprio email no cabeçalho, e sai. A fatia também assenta a base das outras: o shadcn/ui, o cookie da sessão, o proxy e `src/lib/session/`.

Nesta fatia ainda não há renovação. O cookie dura o mesmo que o access token (15 minutos), e depois disso o usuário volta ao login. A [fatia 2](fatia-2-continuar-logado.md) estende a sessão.

Título: `feat(web/auth): sign in and out`.

## Mudanças

**API:** nenhuma.

**shadcn/ui** (decisão 23)

- `shadcn init` com Base UI em `apps/web`, com o `components.json` do app e a chave `tailwind.config` vazia, como pede o [guia de monorepo](https://ui.shadcn.com/docs/monorepo). Consultar o Context7 antes, para a versão e as opções da CLI.
- Componentes: `Button`, `Input`, `Field`, `Alert`, `Card` e `Spinner`, em `src/components/ui/`.
- As páginas `/` e `/health` passam a usar os componentes (`Card` e `Alert`).
- A skill `shadcn` (`npx skills add shadcn/ui`) em `apps/web/.claude/skills/`, com a origem no `apps/web/skills-lock.json`. O MCP `shadcn` (`shadcn mcp`) no `.mcp.json` da raiz.
- `apps/web/AGENTS.md`: a skill e o MCP nas fontes de consulta, depois das skills do Next.
- O [ADR 0020](../../../adr/0020-usar-shadcn-ui-com-base-ui-nos-componentes-do-web.md) passa a `accepted`.

**Ambiente**

- `SESSION_SECRET` em `src/lib/env.ts`: base64 que decodifica para exatamente 32 bytes. O `instrumentation.ts` já derruba o processo com o ambiente inválido.
- `apps/web/.env.example`: a variável, com o comando `openssl rand -base64 32`.
- O `playwright.config.ts` e o `test/image/smoke.sh` passam a definir a variável.

**Sessão: `src/lib/session/`** (`server-only`, decisão 24)

- **Cookie** `__Host-Http-session`: um JWE do `jose` (`EncryptJWT` e `jwtDecrypt`, `alg: 'dir'`, `enc: 'A256GCM'`) com o access token, o refresh token e os vencimentos. Consultar o Context7 antes de adicionar o `jose`. Atributos `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, sem `Domain`. Nesta fatia, o `Max-Age` é o `expiresIn` do access token.
- **`getSession()`:** lê e descriptografa o cookie, sem rede. Um cookie que não se descriptografa, ou vencido, vale como "sem sessão".
- **`getAuthenticatedApi()`:** o cliente da API com `Authorization: Bearer` e o `X-Forwarded-For` da requisição, por chamada. Sem `client.use()`, como manda a regra do app.
- **`getCurrentUser()`:** `GET /users/me` com o `cache()` do React. Um 401 leva a `/login?next=<caminho>`.
- **`X-Forwarded-For`** (decisão 9): toda chamada do web à API repassa o header recebido, inclusive as públicas (login).
- **`dependency-cruiser`:** a regra `api-client-only-in-features` passa a aceitar `src/lib/session/`.

**Proxy: `src/proxy.ts`** (decisões 8, 11 e 12)

- Roda em todas as rotas, salvo os arquivos estáticos (o `matcher` do guia de autenticação).
- A decisão fica numa função pura, testada à parte. Rotas públicas nesta fatia: `/` e `/health`. `/login` só sem sessão.
- Sem sessão numa rota fechada: `/login?next=<caminho e query>`. Com sessão em `/login`: `/account`. Um cookie que não se descriptografa é apagado na resposta.
- A validação do `next` (decisão 12) fica em `src/lib/session/`, usada pelo proxy e pela Server Action de login.

**Features**

- **`features/auth/`:**
  - formulário de login (`useActionState`, `noValidate`, `Field`, `Alert`, `Button` com `Spinner`), com `autocomplete="email"` e `"current-password"`;
  - Server Action de login: se já havia sessão, revoga a família dela (`POST /auth/logout`); chama `POST /auth/login`; grava o cookie novo e redireciona para o `next` validado;
  - Server Action de logout: `POST /auth/logout`, apaga o cookie **mesmo se a API falhar ou responder 401**, e redireciona para `/`;
  - menu do usuário no cabeçalho, dentro de `<Suspense>`: com sessão, o email, um link para `/account` e **Sair**; sem sessão, **Entrar**.
- **`features/account/`:** o conteúdo de `/account`: email, papel e data de criação.
- **Mensagens de erro:** um mapa do código do problema da API para a mensagem em pt-BR, com "Algo deu errado. Tente de novo." para o resto, e a conversão de um 400 `validation_error` em erros por campo. Fica em `src/lib/api/`, usado pelas features.
- **Checagem no navegador** (decisão 22): ao sair do campo e ao enviar, pelos atributos HTML e pela API de validação do próprio HTML, com mensagens em pt-BR. O alerta do topo recebe o foco depois do envio.
- **`app/layout.tsx`** ganha o cabeçalho. **`app/login/page.tsx`** e **`app/account/page.tsx`** são novos.

**Testes**

- **Unidade:** o cookie (volta igual; adulterado, vencido ou com outro segredo vira "sem sessão"); a validação do `next` (aceita caminhos internos; recusa `//evil.com`, `https://evil.com`, `/\evil` e vazio); a decisão do proxy, caso a caso; o mapa de erros; a `SESSION_SECRET` no `env.spec.ts`.
- **E2E:** a API falsa ganha `POST /auth/login`, `POST /auth/logout` e `GET /users/me`, com estado e com o `expiresIn` configurável, e registra os headers recebidos (para o `X-Forwarded-For`). Os cenários abaixo. O `@axe-core/playwright` roda em `/login`, com e sem erro; consultar o Context7 antes de adicioná-lo.
- **Imagem:** o smoke ganha o passo "`SESSION_SECRET` inválida encerra com código 1".

**Documentação**

- **`docs/web/reference/sessao.md`** (novo): o cookie, os atributos, `src/lib/session/` e as funções, o proxy e a lista de rotas públicas, o `next`, o `X-Forwarded-For`.
- **`docs/web/reference/componentes.md`** (novo): o shadcn/ui, onde os componentes ficam, como adicionar um, e o padrão de erros dos formulários (decisão 21).
- **`docs/web/how-to/proteger-uma-pagina.md`** (novo): chamar `getCurrentUser()` numa página e numa Server Action.
- **`docs/web/reference/arquitetura.md`:** `src/lib/session/`, `src/components/ui/`, o `proxy.ts` e a regra que mudou.
- **`docs/web/reference/configuracao.md`:** `SESSION_SECRET`.
- **`docs/web/reference/testes.md`:** a API falsa com estado e o axe.
- **`docs/web/how-to/rodar-a-imagem-de-producao.md`:** `SESSION_SECRET`, o proxy obrigatório na frente do web, o `TRUST_PROXY` da API com a faixa do web, as faixas do CloudFront e o `serverActions.allowedOrigins`.
- **Glossário:** entra **Sessão**; muda **Web**, se preciso.
- **ADR 0020** `accepted`. **`CHANGELOG`**.

## Critérios de aceite

```gherkin
# language: pt
Funcionalidade: Entrar e sair
  Como dono de uma conta
  Quero entrar no web com meu email e senha, e sair quando quiser
  Para usar as páginas que exigem login

  Contexto:
    Dado que existe a conta "ana@example.com" com a senha "senha-da-ana-123"

  Cenário: Entrar com email e senha corretos
    Dado que estou sem sessão na página "/login"
    Quando preencho "Email" com "ana@example.com"
    E preencho "Senha" com "senha-da-ana-123"
    E clico em "Entrar"
    Então estou na página "/account"
    E vejo "ana@example.com" no cabeçalho
    E o navegador guarda o cookie "__Host-Http-session" com HttpOnly, Secure e SameSite=Lax

  Cenário: Senha errada
    Dado que estou sem sessão na página "/login"
    Quando preencho "Email" com "ana@example.com"
    E preencho "Senha" com "senha-errada-000"
    E clico em "Entrar"
    Então vejo um alerta de erro no topo do formulário com "Email ou senha incorretos"
    E o campo "Email" continua com "ana@example.com"
    E o campo "Senha" está vazio

  Cenário: Campos inválidos são apontados sem os balões do navegador
    Dado que estou sem sessão na página "/login"
    Quando deixo "Email" vazio
    E clico em "Entrar"
    Então vejo abaixo do campo "Email" a mensagem "Informe seu email"
    E vejo um alerta no topo com um link para o campo "Email"
    E o foco está no alerta
    E nenhum balão nativo do navegador aparece
    E nenhuma chamada foi feita à API

  Cenário: A mensagem do campo aparece ao sair dele, não enquanto digito
    Dado que estou sem sessão na página "/login"
    Quando digito "ana@" no campo "Email"
    Então não vejo mensagem de erro no campo "Email"
    Quando saio do campo "Email"
    Então vejo abaixo do campo "Email" a mensagem "Informe um email válido"

  Cenário: Rota fechada leva ao login e volta depois
    Dado que estou sem sessão
    Quando abro a página "/account"
    Então estou na página "/login?next=%2Faccount"
    Quando entro como "ana@example.com"
    Então estou na página "/account"

  Cenário: O login não leva para outro site
    Dado que estou sem sessão
    Quando abro a página "/login?next=//evil.example.com"
    E entro como "ana@example.com"
    Então estou na página "/account"

  Cenário: Quem já entrou não vê o login
    Dado que entrei como "ana@example.com"
    Quando abro a página "/login"
    Então estou na página "/account"

  Cenário: Sair
    Dado que entrei como "ana@example.com"
    Quando clico em "Sair" no cabeçalho
    Então estou na página "/"
    E vejo "Entrar" no cabeçalho
    E o navegador não guarda mais o cookie "__Host-Http-session"
    Quando abro a página "/account"
    Então estou na página "/login?next=%2Faccount"

  Cenário: Sair mesmo com a API fora do ar
    Dado que entrei como "ana@example.com"
    E a API está fora do ar
    Quando clico em "Sair" no cabeçalho
    Então estou na página "/"
    E o navegador não guarda mais o cookie "__Host-Http-session"

  Cenário: Um cookie adulterado vale como sem sessão
    Dado que o navegador guarda um cookie "__Host-Http-session" adulterado
    Quando abro a página "/account"
    Então estou na página "/login?next=%2Faccount"
    E o navegador não guarda mais o cookie "__Host-Http-session"

  Cenário: Entrar por cima de outra sessão
    Dado que entrei como "ana@example.com"
    E existe a conta "bia@example.com" com a senha "senha-da-bia-123"
    Quando a Server Action de login é chamada com "bia@example.com" e "senha-da-bia-123"
    Então vejo "bia@example.com" no cabeçalho
    E a família de refresh tokens da sessão da Ana foi revogada

  Cenário: O IP do usuário chega à API
    Dado que o proxy na frente do web manda "X-Forwarded-For: 203.0.113.7"
    Quando entro como "ana@example.com"
    Então a API recebe o login com "X-Forwarded-For: 203.0.113.7"

  @api-falsa
  Cenário: Sem renovação, o vencimento do access token leva ao login
    Dado que entrei como "ana@example.com"
    Quando o access token vence
    E abro a página "/account"
    Então estou na página "/login?next=%2Faccount"

  Cenário: Uma SESSION_SECRET inválida impede o web de subir
    Dado que a variável "SESSION_SECRET" tem 16 bytes
    Quando o servidor do web sobe
    Então o processo termina com o código 1
    E a saída cita "SESSION_SECRET"
```

O cenário "Entrar por cima de outra sessão" é validado pelo e2e, que chama a Server Action com a sessão da Ana ainda no cookie: pela interface, o proxy tira quem tem sessão de `/login`.

Os cenários marcados `@api-falsa` dependem de esperar um vencimento e são validados só no e2e, com a API falsa e um `expiresIn` curto. Os outros também rodam no roteiro manual, contra a pilha real.
