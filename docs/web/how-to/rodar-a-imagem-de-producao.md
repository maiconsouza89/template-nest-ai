# Rodar a imagem de produção do web

Como construir a imagem Docker do web e subir um container, na sua máquina ou numa plataforma de deploy. O exemplo aponta o web para a API rodando na sua máquina, na porta 4000. O que muda numa plataforma está em [Em produção](#em-produção).

Antes de começar, suba a API (`pnpm start:dev`, com o `docker compose up -d --wait` antes).

1. Construa a imagem, a partir da raiz do repositório:

   ```bash
   docker build -f apps/web/Dockerfile -t template-nest-ai-web .
   ```

   O build não precisa de nenhuma variável nem da API no ar.

2. Suba o container, com a `API_URL` e uma `SESSION_SECRET`, a chave do cookie da sessão. Dentro do container, `localhost` é o próprio container: a API da sua máquina é alcançada por `host.docker.internal`.

   ```bash
   docker run -d --name web \
     --add-host host.docker.internal:host-gateway \
     -e API_URL=http://host.docker.internal:4000 \
     -e SESSION_SECRET="$(openssl rand -base64 32)" \
     -p 127.0.0.1:3000:3000 template-nest-ai-web
   ```

   Numa plataforma, a `API_URL` é o endereço da API na rede em que os dois se enxergam, como `http://api:4000`. São as duas variáveis obrigatórias; veja [Configuração](../reference/configuracao.md#variáveis-de-ambiente).

   A chave gerada na linha de comando vale só para este container: ao recriá-lo, quem estava logado sai.

3. Confira que ele atende e alcança a API:

   ```bash
   curl -s http://localhost:3000/health | grep -o 'API no ar'
   ```

   ```text
   API no ar
   ```

   Ou abra http://localhost:3000/health no navegador.

4. Pare e remova o container:

   ```bash
   docker stop -t 30 web
   docker rm web
   ```

   O `docker stop` manda `SIGTERM`: o servidor termina as requisições em andamento e sai com código 143, que é a parada normal dele.

5. Rode o teste de fumaça, que faz as mesmas verificações contra uma API falsa, sem depender da sua API:

   ```bash
   bash apps/web/test/image/smoke.sh template-nest-ai-web
   ```

   ```text
   The image passed the smoke test.
   ```

## Em produção

O login depende de cinco coisas fora da imagem.

1. **Uma `SESSION_SECRET` por ambiente**, guardada com os outros segredos e igual em todas as instâncias do web. Trocá-la desloga todo mundo.

2. **HTTPS e um proxy na frente do web**, como um ALB. O cookie da sessão é `Secure`: em HTTP, o navegador o descarta. E o web repete à API o `X-Forwarded-For` que recebe: exposto direto, o cliente escreve o header que quiser e escapa do [limite por IP](../../api/reference/pipeline-http.md#limites) da API.

3. **A API confiando no web.** No ambiente da API, ponha em [`TRUST_PROXY`](../../api/reference/pipeline-http.md#proxies-confiáveis) a faixa de endereços de onde o web a chama, como a sub-rede dele:

   ```bash
   TRUST_PROXY=10.0.1.0/24
   ```

   Sem isso, a API ignora o header e conta todos os usuários do web como um só. Com um CloudFront na frente do ALB, as faixas dele entram também: cada proxy confiável é um salto que a API pula ao ler o header.

4. **O domínio público nas Server Actions.** O Next só aceita uma Server Action quando o host do `Origin` do navegador bate com o `X-Forwarded-Host` que o web recebe, ou com o `Host` quando ele falta. Se o proxy entrega outro host, o login responde erro: liste o domínio público em `serverActions.allowedOrigins`, no `apps/web/next.config.ts`:

   ```ts
   experimental: {
     serverActions: { allowedOrigins: ['app.example.com'] },
   },
   ```

5. **Sticky session com mais de uma instância do web.** O web renova a sessão uma troca por vez, e isso só vale dentro de uma instância. Sem afinidade, duas requisições do mesmo navegador podem renovar em instâncias diferentes: a API recebe o mesmo refresh token duas vezes, revoga a família, e o usuário volta ao login. No ALB, ligue a stickiness do target group, por cookie do load balancer. Com uma instância só, não é preciso. Veja [Por que a sessão renova uma troca por vez](../explanation/por-que-a-sessao-renova-uma-troca-por-vez.md#com-várias-instâncias).

A Vercel não é suportada para a autenticação: lá a API não tem uma faixa de endereços do web em que confiar. Suportá-la exigiria o IP do cliente num header assinado com um segredo dividido com a API, e uma janela de tolerância de reuso na API. Veja o [ADR 0021](../../adr/0021-guardar-a-sessao-do-web-num-cookie-criptografado-e-renovar-fora-do-proxy.md).

## Se algo der errado

| Sintoma | Causa |
|---|---|
| O container termina logo, e `docker logs web` mostra `Config validation error: API_URL: ...` | A `API_URL` falta ou não é uma URL `http` ou `https`. |
| O container termina logo, e o log mostra `SESSION_SECRET: ...` | A `SESSION_SECRET` falta ou não é o base64 de exatamente 32 bytes. |
| O login volta à página de login, sem erro | O navegador descartou o cookie: o web está em HTTP fora do `localhost`. |
| O login responde erro atrás do proxy, e só atrás dele | O domínio público falta em `serverActions.allowedOrigins`. |
| Usuários voltam ao login sem motivo, com mais de uma instância do web | Falta sticky session no load balancer: a renovação correu em duas instâncias. O log da API mostra `A spent refresh token was presented again`. |
| Uma página responde "Não foi possível renovar a sessão" | A API não respondeu à troca do refresh token. A sessão continua: recarregar tenta de novo. |
| A API responde 429 a usuários diferentes ao mesmo tempo | A API não confia no web: confira o `TRUST_PROXY`. |
| `/health` mostra "API indisponível" | O container não alcança a API: `localhost` na `API_URL`, a API parada, ou a API numa rede que o container não vê. |
| O build falha em `pnpm install --frozen-lockfile` | O `pnpm-lock.yaml` não bate com um `package.json`: rode `pnpm install` e commite o lockfile. |
| O build falha com `Cannot find module` num arquivo de `src/` | O arquivo importa algo de fora do contexto do build; veja o `apps/web/Dockerfile.dockerignore` em [Entrega](../../reference/entrega.md#imagem-do-web). |

O que a imagem contém e como ela é construída está em [Entrega](../../reference/entrega.md#imagem-do-web).
