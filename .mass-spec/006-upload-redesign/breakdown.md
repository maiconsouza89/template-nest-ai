# Breakdown: 006-upload-redesign

## Grafo

<!-- mass-spec:graph:start -->
| Task | Cenários | Depende de | Onda | Lote | Áreas |
|---|---|---|---|---|---|
| `01-design` | CA-48 | — | 1 | 1 | — |
| `02-api-foto` | CA-01, CA-02, CA-03, CA-04, CA-05, CA-06, CA-07, CA-08, CA-09, CA-10, CA-11, CA-24, CA-28 | — | 1 | 1 | docker-compose.yml, apps/api/.env.example, apps/api/package.json, pnpm-lock.yaml, apps/api/vitest.config.ts, apps/api/src/config/, apps/api/src/storage/, apps/api/src/app.module.ts, apps/api/src/users/, apps/api/src/account/, apps/api/src/organizations/, apps/api/src/tasks/, apps/api/drizzle/, apps/api/test/, apps/api/openapi.json, apps/web/src/lib/api/schema.d.ts, apps/web/test/fake-api.ts |
| `03-api-falhas` | CA-13, CA-14, CA-15, CA-16, CA-17, CA-18, CA-29 | 02-api-foto (merge) | 2 | 1 | apps/api/src/storage/, apps/api/src/users/, apps/api/src/account/, apps/api/src/http/, apps/api/src/health/, apps/api/Dockerfile, apps/api/test/, apps/api/openapi.json, apps/web/src/lib/api/schema.d.ts |
| `05-web-avatar` | CA-44, CA-45, CA-46 | 01-design (merge), 02-api-foto (contract) | 2 | 1 | apps/web/src/components/identity/, apps/web/src/components/ui/avatar.tsx, apps/web/src/features/, apps/web/test/fake-api.ts, apps/web/test/e2e/ |
| `04-api-logo` | CA-12, CA-19, CA-20, CA-21, CA-22, CA-23, CA-25, CA-26, CA-27 | 03-api-falhas (merge) | 3 | 1 | apps/api/src/storage/, apps/api/src/organizations/, apps/api/src/account/, apps/api/src/users/, apps/api/test/, apps/api/openapi.json, apps/web/src/lib/api/schema.d.ts |
| `06-web-foto` | CA-30, CA-31, CA-32, CA-33, CA-34, CA-35, CA-36, CA-37, CA-38, CA-43 | 05-web-avatar (merge), 02-api-foto (contract), 03-api-falhas (contract) | 3 | 1 | apps/web/package.json, pnpm-lock.yaml, apps/web/next.config.ts, apps/web/src/components/, apps/web/src/features/account/, apps/web/src/app/(app)/account/, apps/web/test/fake-api.ts, apps/web/test/e2e/ |
| `07-web-logo` | CA-39, CA-40, CA-41, CA-42, CA-47 | 06-web-foto (merge), 04-api-logo (contract) | 4 | 1 | apps/web/src/components/, apps/web/src/features/organizations/, apps/web/src/app/(app)/organizations/, apps/web/test/fake-api.ts, apps/web/test/e2e/ |

Ordem dos merges: `01-design` → `02-api-foto` → `03-api-falhas` → `05-web-avatar` → `04-api-logo` → `06-web-foto` → `07-web-logo`
<!-- mass-spec:graph:end -->

## Pontos de conflito

- **`apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts`**: tocados pela `02`, pela `03` e pela `04`, que são serializadas por `merge`. Nunca se resolvem à mão: no merge, `pnpm generate` na integração, e o `schema.d.ts` não muda além dos contratos.
- **`apps/api/src/storage/`**: a `02-api-foto` cria a feature e o fluxo de troca de imagem; a `03-api-falhas` o completa; a `04-api-logo` o usa. Serializadas: `02` → `03` → `04`.
- **`apps/api/drizzle/`**: uma migration só, da `02-api-foto`, com as duas colunas. Nenhuma outra task gera migration.
- **`apps/api/src/account/`**: a `02` não muda a exclusão; a `04` faz a exclusão da conta apagar os arquivos. Serializadas.
- **`apps/web/test/fake-api.ts`**: a `02` põe `photoUrl` e `logoUrl` `null` nas respostas (onda 1); a `05` acrescenta as imagens e os controles (onda 2); a `06` e a `07`, as rotas de envio (ondas 3 e 4). Cada task escreve no seu bloco, com uma linha no comentário do topo marcada com o id dela; nenhum bloco de outra task muda.
- **`apps/web/test/e2e/support.ts`**: helpers novos no fim do arquivo, um bloco por task.
- **`pnpm-lock.yaml`**: a `02` (as bibliotecas da API) e, se o plano escolher uma biblioteca de recorte, a `06`. Em ondas diferentes; no merge, `pnpm install` na integração.
- **`apps/web/src/features/` na onda 2**: a `05-web-avatar` só passa `photoUrl` e `logoUrl` às peças do avatar; a `03-api-falhas`, na mesma onda, não toca o web além do `schema.d.ts` gerado.

## Recursos isolados

- **Portas dos e2e do web**, como nas specs anteriores: a task `NN` roda com `E2E_WEB_PORT=39(20+NN)` e `E2E_FAKE_API_PORT=49(20+NN)`. A `05` usa 3925 e 4925; a `06`, 3926 e 4926; a `07`, 3927 e 4927. A integração usa as portas padrão, 3901 e 4901. Antes de rodar, confira que as portas estão livres (`ss -ltnp | grep -E ':(39NN|49NN) '`).
- **Banco e bucket dos testes da API**: o PostgreSQL e o RustFS sobem em container, um de cada por execução, em portas aleatórias do Testcontainers; tasks em paralelo não colidem.
- **RustFS do Compose**: portas 9000 (S3) e 9001 (console), sobrescritas por variável como as do PostgreSQL e do Mailpit; só a integração e o CA-28 o usam.
- **Figma:** a `01-design` não usa worktree de código. Trabalha no Figma, e o que escreve no repositório fica só na pasta da spec.

## Decisões transversais

- Formas de rota, payload e erro: contratos da `02-api-foto` (a foto, o arquivo gravado, `photoUrl`, `logoUrl`, `invalid_image`, as variáveis), da `03-api-falhas` (`storage_unavailable`, a linha de log) e da `04-api-logo` (o logo, o limite somado).
- Os frames que o web segue: contrato da `01-design`, com os node ids no `report.md` dela. As tasks do web leem os frames pelo MCP do Figma antes de escrever a tela, e um desvio do frame volta ao orquestrador.
- **Feature nova `storage` na API** (`apps/api/src/storage/`): o registro do disco S3, o tratamento da imagem e o fluxo de troca de imagem. O fluxo, dado o tipo (foto ou logo), trata o arquivo, grava no bucket, chama a gravação da chave que a feature dona passa (dentro da transação dela, com a linha travada para ler a chave antiga), e depois do commit apaga o arquivo antigo; se a gravação falha, apaga o novo. `users` e `organizations` usam a feature pelos arquivos públicos dela; ela não importa nenhuma feature.
- **A chave mora na tabela dona**: a da foto em `users`, a do logo em `organizations`. A URL é montada na resposta, a partir de `S3_PUBLIC_URL` e da chave, pelo mapper de cada feature, com uma função da feature `storage`.
- **As rotas da foto ficam na feature `users`**, ao lado de `PATCH /users/me`; as do logo, na feature `organizations`, ao lado do `PATCH` dela.
- **Um limite nomeado para os envios**, de 10 por minuto por conta, criado pela `02-api-foto` na rota da foto e aplicado pela `04-api-logo` na do logo, com o mesmo contador.
- **O tratamento da imagem** é só da API, com o `sharp`: o web recorta e reduz para enviar, mas nunca é a garantia do formato gravado.
- **No web, a imagem entra nas peças de `src/components/identity/`** (contrato da `05-web-avatar`), e o bloco do envio e o recorte em `src/components/` (contrato da `06-web-foto`). As features chamam as rotas pelos arquivos de dados delas: a foto em `account`, o logo em `organizations`.
- **O padrão dos diálogos** é o da área da organização e da conta: um Client Component com uma Server Action por `useActionState`; na recusa, o diálogo continua aberto com a mensagem; no sucesso, a ação redireciona para a aba com `?notice=` ([Organizações no web](../../docs/web/reference/organizacoes.md)).
- **Textos.** Valem os do `spec.md`; o que ele não dá entra na tabela de textos do plano, para o gate da onda (Lições, "O plano lista os textos sem fonte na spec").
- **Os testes novos**: na API, `users-photo.e2e-spec.ts` e `organizations-logo.e2e-spec.ts`, e os de integração ao lado do código; no web, `account-photo.e2e-spec.ts`, `organization-logo.e2e-spec.ts` e `upload-a11y.e2e-spec.ts`. Os IDs de cenário no nome dos testes são os desta spec.

## Plano de integração

- **Destino dos merges:** perguntado ao iniciar a implementação; o sugerido é A, a branch `spec/006-upload-redesign`, que vira um PR para a `main`.
- **Antes da onda 2:** a `01-design` verificada e o gate da onda 2 aprovado por você no arquivo Figma (convenção "design no Figma", `.mass-spec/context.md`). A `02-api-foto` não depende do design e entra na integração na onda 1.
- **A cada merge:**
  1. Atualizar a branch da task com a integração.
  2. Se a task mudou rota, rodar `pnpm generate` na integração e conferir que o `schema.d.ts` não mudou além do contrato.
  3. Se a task mudou o lockfile, rodar `pnpm install`.
  4. `docker compose up -d --wait`, para o RustFS da integração estar de pé.
  5. Rodar os cenários da task e os das já integradas.
  6. Rodar os checks do `.mass-spec/context.md`, seção Checks, com as lições sobre o `.next` e as portas.
- **Stubs do web:** a `05` e a `06` rodam contra a API falsa; no merge da `04-api-logo`, a `07` confere o contrato do logo contra o `schema.d.ts` gerado, e não contra o stub.
- **Migration:** uma, a da `02-api-foto`.
- **Passos de qualidade:** por task de código, os do `.mass-spec/context.md`, seção Passos de qualidade. A `01-design` não tem código: os passos dela são as conferências do verificador da convenção "design no Figma".
- **Documentação, uma vez, na fase `integrate`:**
  - `/documentation-writer` e o ADR do armazenamento (skill `adr-writer`): S3 em todos os ambientes, o RustFS local, o bucket público só para imagens, o MinIO descartado;
  - `docs/api/reference/`: um documento novo para a feature `storage`; `usuarios.md` (a foto), `organizacoes.md` (o logo, as exclusões), `conta.md` (a exclusão apaga os arquivos), `configuracao.md` (as variáveis `S3_*`), `saude.md` (o bucket fora da prontidão), `pipeline-http.md` (o catálogo e o limite novo) e `testes.md` (o RustFS em container);
  - `docs/api/how-to/`: o how-to novo "Configurar o armazenamento em produção" e `rodar-a-imagem-de-producao.md` com as variáveis novas;
  - `docs/web/reference/`: `componentes.md` (o avatar com imagem, o bloco do envio, o recorte), `paginas-de-conta.md` (o bloco da foto), `organizacoes.md` (o bloco do logo) e `testes.md` (os controles novos da API falsa);
  - `docs/how-to/comecar-um-projeto-a-partir-do-template.md`, se o `docker compose` novo mudar o primeiro uso;
  - `docs/CHANGELOG.md`, com a migration e as variáveis novas obrigatórias;
  - `docs/glossario.md`, com os termos do `spec.md`, Glossário e documentação.

## Evidências previstas

Todos os outros cenários: teste automatizado, descrito no Passo do plano de cada task.

| Cenário | Evidência |
|---|---|
| CA-48 | A conferência do verificador da `01-design`: a tabela cenário → frame com os node ids, uma captura de cada frame em `tasks/01-design/evidence/`, os estados por tipo de página e os frames Dark |
| CA-28 | Um clone novo numa pasta temporária, com o `.env` copiado do `.env.example`: `docker compose up -d --wait`, `pnpm db:migrate`, `pnpm start:dev`, um envio de foto por `curl` e o `photoUrl` baixado sem sessão, com a saída de cada comando |
| CA-29 | `bash apps/api/test/image/smoke.sh <imagem>` sobre a imagem construída na integração, com a saída |
| CA-30, CA-40 | Além do teste automatizado, exercitados contra a pilha real (API NestJS, PostgreSQL, RustFS e o web do build de produção) pelo verificador da integração (Lições, "Exercitar os cenários também contra a pilha real"): o envio pelo diálogo de recorte, a imagem baixada do RustFS e o WebP de 256×256 |
