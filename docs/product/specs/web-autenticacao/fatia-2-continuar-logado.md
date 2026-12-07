# Fatia 2: continuar logado

Parte da [spec da autenticação no web](README.md) (decisões 4, 6, 7, 8 e 10). A sessão passa a durar o mesmo que o refresh token: o web renova o access token sem o usuário perceber, uma troca por vez, inclusive com várias abas abertas. É a parte mais delicada da autenticação, e por isso fica numa fatia só dela.

Título: `feat(web/auth): keep the session alive`.

## Mudanças

**API:** nenhuma.

**Sessão: `src/lib/session/`**

- **O cookie** passa a ter o `Max-Age` do refresh token: 30 dias a partir da última troca (decisão 4).
- **Single-flight** (decisão 6): um mapa em memória, por refresh token, com a troca em andamento (`POST /auth/refresh`) e, depois que ela termina, o resultado por cerca de 30 s. A segunda chamada com o mesmo refresh token recebe a mesma promessa ou o mesmo par. Uma falha chega a todos os que esperavam e não fica guardada.
- **Quando renovar:** o access token venceu ou falta menos de 60 s.
- **Refresh recusado** (401 `invalid_refresh_token`): o cookie é apagado, e o usuário vai para `/login?next=<caminho>` (decisão 4).

**Onde a renovação roda** (decisão 8)

- **`src/app/session/refresh/route.ts`** (novo, `GET`): renova pelo single-flight, grava o cookie e redireciona para o `next` validado; sem sessão ou com o refresh recusado, apaga o cookie e redireciona para `/login?next=`. Entra na lista de rotas públicas do proxy. Não muda estado de outra sessão que não a do próprio cookie, por isso aceita `GET`.
- **`getCurrentUser()` e `getAuthenticatedApi()`**, numa página: com o access token vencido ou perto de vencer, redirecionam para `/session/refresh?next=<caminho e query>`. Um 401 da API, com o access token ainda dentro do prazo, faz o mesmo.
- **Nas Server Actions:** a renovação acontece na própria action, que grava o cookie, sem redirecionamento.
- **O proxy não muda:** continua só com a checagem otimista. Com o access token vencido e o refresh token dentro do prazo, a sessão existe.

**Testes**

- **Unidade:** o single-flight (chamadas simultâneas fazem uma troca só e recebem o mesmo par; o resultado vale pela janela e depois sai; uma falha chega a todos e não fica guardada; tokens diferentes não se misturam); a decisão de renovar (venceu, falta menos de 60 s, falta mais).
- **E2E:** a API falsa ganha `POST /auth/refresh` com uso único e reuso que revoga a família, e conta as trocas recebidas. Os cenários abaixo, com um `expiresIn` de poucos segundos.

**Documentação**

- **`docs/web/reference/sessao.md`:** a renovação, o single-flight e o seu limite de uma instância, `/session/refresh`, a duração do cookie.
- **`docs/web/explanation/por-que-a-sessao-renova-uma-troca-por-vez.md`** (novo): a corrida do refresh, por que o pacote não a resolve, por que a renovação não fica no proxy, e o que fazer com várias instâncias.
- **`docs/web/how-to/rodar-a-imagem-de-producao.md`:** sticky session com mais de uma instância.
- **[ADR 0021](../../../adr/0021-guardar-a-sessao-do-web-num-cookie-criptografado-e-renovar-fora-do-proxy.md)** passa a `accepted`. **`CHANGELOG`**.

## Critérios de aceite

```gherkin
# language: pt
Funcionalidade: Continuar logado
  Como dono de uma conta
  Quero continuar logado enquanto uso o web
  Para não ter de entrar de novo a cada 15 minutos

  Contexto:
    Dado que existe a conta "ana@example.com" com a senha "senha-da-ana-123"
    E que entrei como "ana@example.com"

  @api-falsa
  Cenário: A renovação ao abrir uma página não aparece para o usuário
    Dado que o access token venceu
    Quando abro a página "/account"
    Então estou na página "/account"
    E vejo "ana@example.com" no cabeçalho
    E a API recebeu exatamente uma troca de refresh token

  @api-falsa
  Cenário: A renovação ao enviar um formulário acontece na própria ação
    Dado que o access token venceu
    Quando clico em "Sair" no cabeçalho
    Então estou na página "/"
    E a família de refresh tokens da sessão foi revogada

  @api-falsa
  Cenário: Várias abas renovando ao mesmo tempo não derrubam a sessão
    Dado que tenho duas abas abertas em "/account"
    E que o access token venceu
    Quando recarrego as duas abas ao mesmo tempo
    Então as duas abas mostram "/account" com "ana@example.com" no cabeçalho
    E a API recebeu exatamente uma troca de refresh token
    E a família de refresh tokens da sessão não foi revogada

  @api-falsa
  Cenário: Os prefetches de uma página não derrubam a sessão
    Dado que o access token venceu
    Quando abro a página "/" com links para páginas fechadas
    E os links são pré-carregados
    Então a família de refresh tokens da sessão não foi revogada

  @api-falsa
  Cenário: Um refresh recusado encerra a sessão
    Dado que o access token venceu
    E a família de refresh tokens da sessão foi revogada na API
    Quando abro a página "/account"
    Então estou na página "/login?next=%2Faccount"
    E o navegador não guarda mais o cookie "__Host-Http-session"

  Cenário: O cookie dura o mesmo que o refresh token
    Quando inspeciono o cookie "__Host-Http-session"
    Então ele vence em 30 dias

  Cenário: Uma troca de senha em outro aparelho derruba esta sessão
    Dado que a senha de "ana@example.com" foi redefinida em outro aparelho
    Quando espero o access token vencer
    E abro a página "/account"
    Então estou na página "/login?next=%2Faccount"

  Cenário: A renovação não abre redirecionamento para fora
    Quando abro a página "/session/refresh?next=https://evil.example.com"
    Então estou na página "/account"
```

O cenário "Uma troca de senha em outro aparelho" depende da [fatia 4](fatia-4-recuperar-a-senha.md) para ser feito pela interface. Antes dela, a redefinição é feita pela API (`POST /api/v1/auth/password/forgot` e o link do Mailpit), e o cenário espera até 15 minutos.
