# Rodar a imagem de produção

Como construir a imagem Docker da aplicação, aplicar as migrations com ela e subir um container, na sua máquina ou numa plataforma de deploy. O exemplo usa o PostgreSQL, o Mailpit e o RustFS do `docker-compose.yml`.

Antes de começar, suba os serviços locais (`docker compose up -d --wait`).

1. Construa a imagem:

   ```bash
   docker build -f apps/api/Dockerfile -t template-nest-ai .
   ```

2. Escreva as variáveis de ambiente num arquivo fora do Git, por exemplo `.env.production.local`. Dentro do container, `localhost` é o próprio container: os serviços do `docker-compose.yml` são alcançados pelo nome, na rede do Compose.

   ```
   DATABASE_URL=postgres://app:app@postgres:5432/app
   SMTP_URL=smtp://mailpit:1025
   MAIL_FROM=no-reply@example.com
   EMAIL_VERIFICATION_URL=http://localhost:3000/verify-email
   PASSWORD_RESET_URL=http://localhost:3000/reset-password
   ORGANIZATION_INVITATION_URL=http://localhost:3000/accept-invitation
   ORGANIZATION_URL=http://localhost:3000/organizations
   S3_ENDPOINT=http://rustfs:9000
   S3_REGION=us-east-1
   S3_BUCKET=template-nest-ai-images
   S3_PUBLIC_URL=http://localhost:9000/template-nest-ai-images
   S3_FORCE_PATH_STYLE=true
   S3_ACCESS_KEY_ID=rustfs-dev
   S3_SECRET_ACCESS_KEY=rustfs-dev-secret
   ```

   `S3_ENDPOINT` é o endereço que a aplicação alcança, pelo nome do serviço na rede do Compose; `S3_PUBLIC_URL` é o que o navegador alcança, pela porta publicada na sua máquina. O arquivo é lido pelo Docker, que não interpreta aspas: escreva os valores sem elas. A lista completa das variáveis está em [Configuração](../reference/configuracao.md).

3. Aplique as migrations. É o passo de release: roda uma vez por versão, antes de subir a aplicação.

   ```bash
   docker run --rm --init --env-file .env.production.local \
     --network template-nest-ai_default \
     template-nest-ai node dist/database/migrate.cli.js
   ```

   ```
   Migrations are up to date.
   ```

   `--init` faz o comando obedecer a Ctrl+C e ao `docker stop`: sem ele, o processo é o PID 1 do container, que ignora esses sinais.

4. Suba a aplicação:

   ```bash
   docker run -d --name api --env-file .env.production.local \
     --network template-nest-ai_default \
     -p 127.0.0.1:4000:4000 template-nest-ai
   ```

5. Confira que ela atende e alcança o banco:

   ```bash
   curl -i http://localhost:4000/ready
   ```

   A resposta é 200. Os logs saem em JSON: `docker logs api`.

6. Pare o container, com um prazo maior que os 5 segundos da espera do encerramento:

   ```bash
   docker stop -t 30 api
   docker inspect --format '{{.State.ExitCode}}' api
   ```

   O código de saída é `0`. Remova o container com `docker rm api`.

`template-nest-ai_default` é a rede que o Compose cria, com o nome da pasta do projeto. Se a sua pasta tem outro nome, veja o nome da rede com `docker network ls`.

## Numa plataforma de deploy

- Configure as variáveis de ambiente na plataforma, com `DATABASE_URL`, `SMTP_URL` e as `S3_*` dos serviços de produção; o bucket está em [Configurar o armazenamento em produção](configurar-o-armazenamento-em-producao.md). `NODE_ENV=production` já vem na imagem.
- Rode `node dist/database/migrate.cli.js` como comando de release, com a mesma imagem e as mesmas variáveis, antes de trocar as instâncias. Se ele falhar (código 1), não suba a versão nova. Dois releases ao mesmo tempo não se atrapalham: o segundo espera o primeiro.
- Use `GET /health` como verificação de vida e `GET /ready` como verificação de prontidão.
- Dê ao container um prazo de encerramento maior que os 5 segundos da espera do encerramento; veja [Saúde e encerramento](../reference/saude.md#encerramento).
- Atrás de um balanceador, configure `TRUST_PROXY`; veja [Pipeline HTTP](../reference/pipeline-http.md#segurança).

## Se algo falhar

| Sintoma | O que fazer |
|---|---|
| `Config validation error` e o container termina com código 1 | Corrija a variável citada na mensagem. |
| O passo de release termina com código 1 e um erro de conexão (`ECONNREFUSED`, `ENOTFOUND`) | Confira `DATABASE_URL`: o host precisa ser alcançável de dentro do container. |
| `/ready` responde 503 | O banco não responde; a causa está no log do container. O bucket não entra nessa verificação. |
| O envio de uma foto responde 503 `storage_unavailable` | O bucket não responde: confira `S3_ENDPOINT` e as credenciais, alcançáveis de dentro do container. |
| A foto é gravada, mas a imagem não carrega no navegador | Confira `S3_PUBLIC_URL`, que o navegador precisa alcançar, e a leitura pública do bucket. |
| O container termina com código 137 ao parar | O prazo de encerramento é menor que a espera. Aumente o `-t` do `docker stop`. |

O conteúdo da imagem e os comandos que ela roda estão em [Imagem de produção](../../reference/entrega.md#imagem-de-produção).
