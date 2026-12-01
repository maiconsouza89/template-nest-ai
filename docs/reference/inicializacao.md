# Inicialização da aplicação

Referência de como a aplicação é criada, configurada e posta para escutar, e do ambiente que ela exige.

## Ambiente

| Item | Valor | Onde está definido |
|---|---|---|
| Node.js | 26 ou mais novo | `.nvmrc` (`26`) e `engines.node` (`>=26`) no `package.json` |
| Tipos do Node | `@types/node` 26 | `package.json` |
| Módulos | ESM (`"type": "module"`) | `package.json` |
| Executor de testes | Vitest 5 | `package.json` |
| Licença | MIT | `LICENSE` e `license` no `package.json` |

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/main.ts` | Cria a aplicação com o `NodeAdapter`, chama `configureApp` e escuta. |
| `src/configure-app.ts` | Exporta `configureApp(app)`, que aplica a configuração global da aplicação. |
| `src/app.module.ts` | Módulo raiz, que importa os demais. |

## Adaptador HTTP

A aplicação usa o `NodeAdapter`, do pacote `@nestjs/platform-node`, e o tipo da aplicação é `NestNodeApplication`. O pacote `@nestjs/platform-express` não está instalado. O motivo da escolha está no [ADR 0002](../adr/0002-usar-nodeadapter-em-vez-de-express.md).

## Endereço e porta

| Parâmetro | Valor | Origem |
|---|---|---|
| Endereço | `0.0.0.0` | fixo em `src/main.ts` |
| Porta | `3000` por padrão | variável de ambiente `PORT` |

## `configureApp(app)`

```ts
function configureApp(app: NestNodeApplication): void
```

Ponto único da configuração global da aplicação (prefixo, pipes, filtros, middleware). É chamado em dois lugares:

- em `src/main.ts`, antes de `app.listen()`;
- nos testes e2e, antes de `app.init()`.

A aplicação de teste não executa `main.ts`, então o que for configurado fora de `configureApp` não existe nos testes e2e. Hoje a função não aplica nenhuma configuração.

## Aplicação nos testes e2e

Os testes e2e criam a aplicação com o mesmo adaptador e a mesma configuração de `main.ts`:

```ts
app = moduleFixture.createNestApplication<NestNodeApplication>(
  new NodeAdapter(),
);
configureApp(app);
await app.init();
```

Sem `new NodeAdapter()`, o Nest tenta carregar o Express, que não está instalado, e o teste falha.

## Scripts

| Script | O que faz |
|---|---|
| `npm run build` | Compila para `dist/`. |
| `npm run start:dev` | Sobe a aplicação recompilando a cada mudança. |
| `npm run start:prod` | Roda `dist/main`. |
| `npm run lint` | Roda o oxlint em `src/` e `test/`. |
| `npm test` | Roda os testes unitários (`**/*.spec.ts`). |
| `npm run test:e2e` | Roda os testes e2e (`**/*.e2e-spec.ts`). |
| `npm run test:cov` | Roda os testes unitários com relatório de cobertura. |
