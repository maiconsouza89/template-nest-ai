# Rodar a imagem de produção do web

Como construir a imagem Docker do web e subir um container, na sua máquina ou numa plataforma de deploy. O exemplo aponta o web para a API rodando na sua máquina, na porta 4000.

Antes de começar, suba a API (`pnpm start:dev`, com o `docker compose up -d --wait` antes).

1. Construa a imagem, a partir da raiz do repositório:

   ```bash
   docker build -f apps/web/Dockerfile -t template-nest-ai-web .
   ```

   O build não precisa de `API_URL` nem da API no ar.

2. Suba o container, com a `API_URL`. Dentro do container, `localhost` é o próprio container: a API da sua máquina é alcançada por `host.docker.internal`.

   ```bash
   docker run -d --name web \
     --add-host host.docker.internal:host-gateway \
     -e API_URL=http://host.docker.internal:4000 \
     -p 127.0.0.1:3000:3000 template-nest-ai-web
   ```

   Numa plataforma, a `API_URL` é o endereço da API na rede em que os dois se enxergam, como `http://api:4000`. É a única variável obrigatória; veja [Configuração](../reference/configuracao.md#variáveis-de-ambiente).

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

## Se algo der errado

| Sintoma | Causa |
|---|---|
| O container termina logo, e `docker logs web` mostra `Config validation error: API_URL: ...` | A `API_URL` falta ou não é uma URL `http` ou `https`. |
| `/health` mostra "API indisponível" | O container não alcança a API: `localhost` na `API_URL`, a API parada, ou a API numa rede que o container não vê. |
| O build falha em `pnpm install --frozen-lockfile` | O `pnpm-lock.yaml` não bate com um `package.json`: rode `pnpm install` e commite o lockfile. |
| O build falha com `Cannot find module` num arquivo de `src/` | O arquivo importa algo de fora do contexto do build; veja o `apps/web/Dockerfile.dockerignore` em [Entrega](../../reference/entrega.md#imagem-do-web). |

O que a imagem contém e como ela é construída está em [Entrega](../../reference/entrega.md#imagem-do-web).
