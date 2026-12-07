# Conhecer o web: da página de health à API fora do ar

Neste tutorial, você sobe a API e o web na sua máquina, abre a página de health e vê o estado mudar quando o banco e a API param. No fim, o ambiente volta ao que era.

Ao terminar, você terá visto, funcionando, o caminho que toda página do web segue: o navegador pede a página ao servidor do Next, o servidor chama a API, e uma falha da API vira um estado na tela, e não um erro.

**Você vai precisar de:** o ambiente do [início rápido](../../../README.md#início-rápido) pronto, com o `apps/api/.env` preenchido e as tabelas criadas. Leva cerca de 10 minutos.

## 1. Subir a API e o web

1. Crie o arquivo de ambiente do web a partir do exemplo:

   ```bash
   cp apps/web/.env.example apps/web/.env.local
   ```

   Ele tem duas variáveis. `API_URL=http://localhost:4000` diz ao servidor do web onde está a API. `SESSION_SECRET` vem vazia: é a chave do cookie de login. Preencha-a com a saída de:

   ```bash
   openssl rand -base64 32
   ```

2. Suba o PostgreSQL e o Mailpit, e depois os dois apps:

   ```bash
   docker compose up -d --wait
   pnpm dev
   ```

   O `pnpm dev` sobe a API na porta 4000 e o web na 3000, lado a lado na interface do turbo. Espere a linha `Ready` do web.

3. Abra http://localhost:3000. Você verá o título **Template Nest AI** e o link **Ver a saúde da API**.

## 2. Ver a API e o banco no ar

Clique em **Ver a saúde da API**. A página `/health` mostra:

```text
API no ar
Banco de dados no ar
```

O navegador não falou com a API. Confira: abra as ferramentas de desenvolvedor, na aba de rede, e recarregue a página. Não há nenhuma requisição para `localhost:4000`. Quem chamou `GET /health` e `GET /ready` foi o servidor do Next, e o navegador recebeu o resultado já no HTML.

## 3. Parar o banco

1. Em outro terminal, pare só o PostgreSQL:

   ```bash
   docker compose stop postgres
   ```

2. Recarregue http://localhost:3000/health:

   ```text
   API no ar
   Banco de dados fora do ar
   ```

   A API continua respondendo `/health`, que não toca no banco, e passa a responder 503 em `/ready`. O web lê as duas respostas e mostra cada uma.

3. Suba o banco de novo e recarregue a página até ela voltar a mostrar o banco no ar:

   ```bash
   docker compose start postgres
   ```

## 4. Parar a API

1. No terminal do `pnpm dev`, pare tudo com Ctrl-C e suba só o web:

   ```bash
   pnpm web:dev
   ```

2. Recarregue http://localhost:3000/health:

   ```text
   API indisponível
   Banco de dados: estado desconhecido
   ```

   A página respondeu 200, e o terminal do web não mostra erro. A conexão recusada foi tratada dentro da feature de health, que devolveu "API fora do ar" como um resultado. O estado do banco é desconhecido porque só a API sabe dizê-lo.

3. Pare o web com Ctrl-C.

## O que você viu

- O web chama a API só do servidor: o navegador nunca vê a `API_URL`. O porquê está em [Por que o web só chama a API do servidor](../explanation/por-que-o-web-so-chama-a-api-do-servidor.md).
- A página de health lê a API a cada requisição, e o resto dela é HTML pronto. As regras que fazem isso funcionar estão em [Arquitetura](../reference/arquitetura.md#cache-components).
- Uma falha da API é um estado da página. Como tratar cada tipo de falha está em [Cliente da API](../reference/cliente-da-api.md#erros).

Para o próximo passo, veja [Criar uma página](../how-to/criar-uma-pagina.md) e [Chamar uma rota da API](../how-to/chamar-uma-rota-da-api.md).
