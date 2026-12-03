# Imagem de produção

Referência da imagem Docker da aplicação: como o `Dockerfile` a constrói, o que ela contém, os comandos que roda e o teste que o CI faz nela.

## Build

```bash
docker build -t template-nest-ai .
```

O `Dockerfile` tem quatro estágios. Só o último vira a imagem.

| Estágio | O que faz |
|---|---|
| `base` | `node:26.14.0-slim` com o diretório de trabalho `/app`. Os outros estágios partem dele. |
| `build` | Instala todas as dependências (`npm ci`) e compila com `npm run build`. |
| `prod-deps` | Instala só as dependências de produção: `npm ci --omit=dev`. |
| final | Copia `node_modules` de `prod-deps` e `dist/` de `build`, mais `package.json` e `drizzle/`. |

- A versão exata do Node.js na linha `FROM` é a que o [Dependabot](integracao-continua.md#dependabot) atualiza. A versão maior acompanha a do `.nvmrc`.
- Os pacotes opcionais das dependências são instalados: é por eles que uma dependência nativa entrega o binário de cada plataforma.
- O `.dockerignore` é uma lista de permissão: só entram no contexto do build os arquivos que o `Dockerfile` copia. O `.env` nunca entra.

## Conteúdo

| Caminho na imagem | Conteúdo |
|---|---|
| `/app/dist/` | O código compilado e os templates de email. |
| `/app/node_modules/` | As `dependencies` do `package.json`, sem `devDependencies`. |
| `/app/package.json` | Marca o código como ESM (`"type": "module"`). |
| `/app/drizzle/` | As migrations, que o passo de release aplica. |

A imagem não tem o código-fonte, os testes, a documentação, o Drizzle Kit nem o Nest CLI. As [regras de arquitetura](regras-de-arquitetura.md) reprovam o código de `src/` que importa uma dependência de desenvolvimento, que faltaria aqui.

## Execução

| Item | Valor |
|---|---|
| Usuário | `node`, sem privilégios |
| `NODE_ENV` | `production`, definida na imagem |
| Porta | `3000` (`EXPOSE`), ou o valor de `PORT` |
| Comando padrão | `node dist/main.js` |

As outras variáveis vêm da plataforma que roda o container; a lista está em [Configuração](configuracao.md). Com uma variável inválida ou faltando, o processo termina com código 1 antes de escutar.

Com `NODE_ENV=production`, os logs saem em JSON, a documentação OpenAPI fica desligada e a espera do encerramento é de 5 segundos. Veja [Logs](logs.md), [OpenAPI](openapi.md) e [Saúde e encerramento](saude.md).

## Comandos

A mesma imagem roda a aplicação e os comandos de operação. O comando vai depois do nome da imagem, com as mesmas variáveis de ambiente da aplicação:

| Comando | O que faz |
|---|---|
| `node dist/main.js` | Sobe a aplicação. É o comando padrão. |
| `node dist/database/migrate.cli.js` | Passo de release: aplica as migrations pendentes. Veja [Banco de dados](banco-de-dados.md#comandos). |
| `node dist/users/users.cli.js <email>` | Promove uma conta a `admin`. Veja [Usuários](usuarios.md#comando-userspromote). |

A aplicação não aplica migrations ao subir: rode o passo de release uma vez por versão, antes de subir as instâncias novas.

## Encerramento

O comando padrão está na forma exec e sem `npm` no meio: o processo `node` é o que recebe o `SIGTERM` da plataforma. Ele segue a sequência de [Saúde e encerramento](saude.md#encerramento) e termina com código 0.

O prazo que a plataforma dá ao container antes de matá-lo precisa ser maior que a espera do encerramento, de 5 segundos. Um container morto antes disso termina com código 137.

Os comandos de operação, e a aplicação antes de terminar de subir, não tratam sinais, e o PID 1 de um container ignora um sinal sem tratamento: Ctrl+C e `docker stop` só os param com `docker run --init`, que põe um processo init à frente do `node`.

## Teste de fumaça

```bash
bash test/image/smoke.sh template-nest-ai
```

`test/image/smoke.sh` roda a imagem contra um `postgres:19` num container e verifica o que só a imagem construída mostra:

| Verificação | Falha quando |
|---|---|
| Dois passos de release ao mesmo tempo | As migrations não aplicam só com as dependências de produção, ou as duas execuções aplicam a mesma migration. |
| O passo de release de novo, no banco já migrado | A execução sem migration pendente não é inócua. |
| O container sem variáveis de ambiente | A aplicação sobe com ambiente inválido, ou termina sem citar as variáveis. |
| `GET /ready` e `GET /docs-json` respondem 200 | A aplicação não sobe, não alcança o banco ou falta um pacote na imagem. |
| O processo roda como `node` | A imagem perde o `USER node`. |
| `docker stop` | O processo termina com código diferente de 0. |

O script precisa de Docker e de `curl`, usa a porta `3900` do host (ou a de `SMOKE_PORT`) e remove os containers e a rede que cria. O CI o roda depois do build da imagem, no push de uma tag de versão; veja [Integração contínua](integracao-continua.md#jobs).

## Arquivos

| Arquivo | Papel |
|---|---|
| `Dockerfile` | Os estágios do build e a configuração da imagem. |
| `.dockerignore` | O contexto do build. |
| `src/database/migrate.cli.ts` | O passo de release das migrations. |
| `test/image/smoke.sh` | O teste de fumaça. |

Para construir e rodar a imagem passo a passo, veja [Rodar a imagem de produção](../how-to/rodar-a-imagem-de-producao.md).
