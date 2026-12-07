# PR 1: API na porta 4000

Parte da [spec do web](README.md) (decisão 14). A porta padrão da API passa de 3000 para 4000, para liberar a 3000 para o web e começar a convenção de portas: front na faixa 3xxx, back na faixa 4xxx.

Título: `feat(config)!: listen on port 4000 by default`, com o rodapé:

```
BREAKING CHANGE: the API listens on port 4000 when PORT is unset, and the
image exposes 4000. Set PORT=3000 to keep the old port.
```

Este PR só mexe na API e na documentação. Ele vem antes do web para que a quebra não se misture com o app novo.

## Mudanças

**Código e imagem**

- **`apps/api/src/config/env.schema.ts`:** o default de `PORT` passa a `4000`.
- **`apps/api/src/config/env.schema.spec.ts`:** os dois testes que esperam o default passam a esperar `PORT: 4000`: "applies the defaults" e "treats an empty variable as not set" (por volta da linha 115, que faz `vi.stubEnv('PORT', '')` e espera o default).
- **`apps/api/.env.example`:** `PORT=4000`.
- **`apps/api/Dockerfile`:** `EXPOSE 4000`, com o comentário "The default of PORT" mantido.
- **`apps/api/test/image/smoke.sh`:**
  - o `-p "127.0.0.1:$PORT:3000"` vira `:4000`;
  - a porta do host (`SMOKE_PORT`) passa de 3900 para **4900**, na faixa do back. A 3900 fica para o smoke do web, no PR 4.

**Documentação**

- **`docs/reference/monorepo.md`:** seção nova "Portas", com a tabela de apps e portas (`api` 4000; o `web` entra no PR 3) e a regra: front na faixa 3xxx, back na faixa 4xxx, e um app novo pega a próxima porta livre da faixa dele. A regra vale também para as portas de teste, como a do smoke (4900).
- **`localhost:3000` vira `localhost:4000`** nos documentos que hoje citam a porta da API:
  - `README.md`;
  - `docs/api/tutorials/conhecer-o-template.md`;
  - `docs/api/how-to/testar-emails-no-ambiente-local.md`, `liberar-origem-no-cors.md`, `limitar-requisicoes-de-uma-rota.md` e `rodar-a-imagem-de-producao.md` (também o `-p 127.0.0.1:4000:4000`);
  - `docs/api/reference/configuracao.md` e `pipeline-http.md` (o default);
  - `docs/reference/entrega.md` (o `EXPOSE`, a porta do smoke e a tabela de variáveis).
- **Não mudam:** o CHANGELOG antigo, os ADRs, os documentos de `docs/product/` e as skills oficiais do Nest em `apps/api/.claude/skills/`, que citam o `3000` do exemplo genérico do Nest e são atualizadas pelo instalador.
- **`docs/CHANGELOG.md`:** entrada com a quebra em destaque e o que fazer (`PORT=3000`).

## Critérios de aceite

- [x] Com `apps/api/.env` sem `PORT`, `pnpm start:dev` escuta na 4000, e `curl -fsS http://localhost:4000/health` responde 200.
- [x] Com `PORT=3000` no `apps/api/.env`, a API volta a escutar na 3000.
- [x] `envSchema.parse(required)` devolve `PORT: 4000`, e `PORT=` vazio também, cobertos pelos testes unitários.
- [x] `docker build --file apps/api/Dockerfile --tag template-nest-ai .` passa, e `bash apps/api/test/image/smoke.sh template-nest-ai` passa com o container na 4000, publicado na 4900 do host.
- [x] `docker inspect` da imagem mostra `4000/tcp` em `ExposedPorts`.
- [x] `git grep -nw 3000 -- README.md apps/api docs ':!apps/api/.claude/skills' ':!docs/product' ':!docs/adr' ':!docs/CHANGELOG.md'` não encontra nada, e o CHANGELOG só cita 3000 em entradas antigas e na entrada deste PR. O `git grep` não entra em `node_modules/` nem em `dist/`, e o `-w` pega também `PORT=3000`, `.default(3000)` e as células `` `3000` `` das tabelas.
- [x] `docs/reference/monorepo.md` tem a seção "Portas" com a convenção.
- [x] O commit tem `!` e o rodapé `BREAKING CHANGE:`, e o CHANGELOG diz como manter a porta antiga.
- [x] `pnpm lint`, `pnpm lint:docs`, `pnpm build`, `pnpm test`, `pnpm test:int` e `pnpm test:e2e` passam.
