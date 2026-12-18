# Rodada 01 de integration

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-04: atendido
- CA-05: atendido
- CA-06: atendido
- CA-07: atendido
- CA-08: atendido
- CA-09: atendido
- CA-10: atendido
- CA-11: atendido
- CA-12: atendido
- CA-13: atendido
- CA-14: atendido
- CA-15: atendido
- CA-16: atendido
- CA-17: atendido
- CA-18: atendido
- CA-19: atendido
- CA-20: atendido
- CA-21: atendido
- CA-22: atendido
- CA-23: atendido
- CA-24: atendido
- CA-25: atendido
- CA-26: atendido
- CA-27: atendido
- CA-28: atendido
- CA-29: atendido
- CA-30: atendido
- CA-31: atendido
- CA-32: atendido
- CA-33: atendido
- CA-34: atendido
- CA-35: atendido
- CA-36: atendido
- CA-37: atendido
- CA-38: atendido
- CA-39: atendido
- CA-40: atendido
- CA-41: atendido
- CA-42: atendido
- CA-43: atendido
- CA-44: atendido
- CA-45: atendido
- CA-46: atendido
- CA-47: atendido
- CA-48: atendido

## Achados

Nenhum. Tudo conferido no commit `a3dbcfc` (HEAD da `spec/006-upload-redesign`), da raiz do checkout principal.

**Cenários (itens 1 a 3).** Li o teste de cada cenário contra o Dado / Quando / Então e rodei cada um isolado, pelo filtro, conferindo na saída o número de testes que passaram (e não só o código de saída):

- API, e2e com PostgreSQL e RustFS em container: CA-01 a CA-11 e CA-13 a CA-17 em `apps/api/test/users-photo.e2e-spec.ts`; CA-12, CA-19 a CA-23, CA-25 e CA-27 em `organizations-logo.e2e-spec.ts`; CA-18 em `health.e2e-spec.ts`; CA-24 em `organizations.e2e-spec.ts` (membro, `invitedBy`, `GET /users/me`) e `tasks.e2e-spec.ts` (`author` e `assignee`); CA-26 em `account-deletion.e2e-spec.ts` e `account.service.spec.ts`. CA-13 a CA-16 também no unitário `image-storage.service.spec.ts`.
- Web, Playwright contra a API falsa: CA-30 a CA-38 e CA-43 em `account-photo.e2e-spec.ts`; CA-39 a CA-42 em `organization-logo.e2e-spec.ts`; CA-44 a CA-46 em `avatars.e2e-spec.ts`; CA-47 em `upload-a11y.e2e-spec.ts` (16 execuções do axe: as duas abas e os dois diálogos, 1440 e 390, Claro e Escuro), com os testes de axe do bloco e do diálogo com erro em `account-photo.e2e-spec.ts`.
- Por fora do teste:
  - **CA-28**: um clone novo do commit avaliado, `pnpm install`, `.env` copiado do `.env.example` (só as portas ocupadas pelo Compose do checkout principal trocadas: 5432, 1025, 9000), `docker compose up -d --wait`, `pnpm db:migrate`, `pnpm start:dev`, cadastro, verificação pelo link do Mailpit, login, `curl -F image=@ana.jpg` → 200, e o `photoUrl` baixado sem cookie → 200 `image/webp`, `immutable`, 256×256.
  - **CA-29**: `docker build --file apps/api/Dockerfile` e `apps/api/test/image/smoke.sh` sobre a imagem: o passo 5 envia um JPEG e baixa um WebP de 256×256.
  - **CA-30 e CA-40 na pilha real** (Lições, "Exercitar os cenários também contra a pilha real"): API compilada com `TRUST_PROXY=loopback`, PostgreSQL, RustFS e Mailpit do Compose do clone, e o web do build de produção, dirigidos pelo Chromium do Playwright. A foto: diálogo "Recortar a foto", "Foto salva", a mesma imagem no bloco e no menu da conta, carregada; o arquivo do RustFS é WebP 256×256, sem EXIF, baixado sem sessão. O logo (PNG de 800×200): "Logo salvo", a mesma imagem no bloco, no cabeçalho da área e no seletor de organização; o arquivo tem 256×256, alfa 0 nas linhas de cima e de baixo e 255 no meio. Capturas anexadas.
  - **CA-14 e CA-36 pelo web, na pilha real, com o RustFS pausado** (`docker pause`): "Remover" mostra "Foto removida" depois de 15,4 s, com o avatar em "AS", e a API registra o aviso `Could not delete a stored file` com a chave; "Salvar" mostra no diálogo, aberto, "Não foi possível salvar a imagem agora. Tente de novo em instantes." depois de 15,7 s. Confirma a correção da Q-021/Q-022: os 20 s do web cobrem os 15 s da API com o bucket mudo.
  - **CA-48**: os quadros conferidos pela verificação da `01-design` continuam no arquivo: li hoje, pelo MCP do Figma, a seção "Upload" de Telas no celular (os 4 quadros de 390, com os nomes e node ids do `report.md` da `01-design`) e a captura da seção de Telas no computador (os 19 quadros de 1440); rodei de novo o `check_ca48.py` sobre o inventário da `01-design` (saída 0). As telas que o web entregou seguem os quadros nos textos dos cenários.

**Contrato (item 4).** `pnpm generate` não muda `apps/api/openapi.json` nem `apps/web/src/lib/api/schema.d.ts`. As quatro rotas estão no documento com o corpo `multipart/form-data` (`image`, obrigatório), 200/204, e o 503 nos dois `PUT`; `photoUrl` (anulável, `uri`) em `UserResponse`, `MemberResponse`, `invitedBy` e `author`/`assignee`; `logoUrl` em `OrganizationResponse`; os exemplos batem com os dos contratos da `02`, `03` e `04` (o `updatedAt` do exemplo de `UserResponse` difere, como já registrado na `02`). Os erros `invalid_image` e `storage_unavailable` respondem o corpo dos contratos (afirmado nos e2e); a linha de log tem `level` 40 (`warn`), `msg` e `key`. A API falsa do web tem `/__images/`, `PATCH /__accounts` com `photoUrl`, `PATCH /__organizations`, `POST /__uploads/next` e `GET /__uploads/last`, como os contratos da `05` e da `06`.

**Limites (item 5).** Nenhum teste existente foi removido ou enfraquecido: as linhas removidas de testes antigos são formas trocadas pelo campo novo (`photoUrl`, `logoUrl`, `photoKey`) ou o retorno novo de `leaveAllForDeletion` e `UsersRepository.delete`, afirmando mais. Ações ⚠️: o Multer em memória e o 422 no lugar do 413 (plano da `02`) e o `react-easy-crop` (plano da `06`, Q-014); nenhuma outra (o bucket fora da prontidão, sem CSP, sem `next/image`, nenhum campo existente mudou de formato). 🚫: nada de `AWS_*` (credenciais explícitas no `S3Disk`), `alt=""` nos avatares, a resposta leva a URL completa, só o WebP reprocessado vai ao bucket. A versão do RustFS é a mesma (`rustfs/rustfs:1.0.7`) no `docker-compose.yml`, no global setup dos testes e no `smoke.sh`.

**Convenções (item 6).** `pnpm lint` passa, inclusive sem cache, com o dependency-cruiser (`storage` não importa feature). Nenhuma violação de regra listada no `context.md` ou nos planos que reprove; o que vale registrar está abaixo.

**Checks (item 7).** Todos com saída 0, da raiz:

| Check | Resultado |
|---|---|
| `pnpm lint` | 0; repetido sem cache: `pnpm exec turbo run lint check-types lint:arch --force` 0 e `pnpm exec prettier --check .` 0 |
| `pnpm build` | 0, com `apps/web/.next` apagado e `turbo run build --force` |
| `pnpm test` | 0; repetido com `turbo run test --force`: API 223, web 1029 |
| `pnpm test:int` | 0 (API, 9 arquivos) |
| `pnpm test:e2e` | 0: API 309 testes em 12 arquivos; web 442 (Playwright, portas 3901/4901 livres antes) |
| `pnpm generate` | 0, sem diferença nos arquivos gerados |

**Documentação.** `docs/CHANGELOG.md` tem a entrada de 2026-12-18 sob "Não lançado", com as variáveis obrigatórias, a migration e o timeout de 20 s da Q-022; ADR 0025; `docs/api/reference/armazenamento.md` novo e os documentos do `breakdown.md` atualizados (usuários, organizações, conta, configuração, saúde, pipeline HTTP com o catálogo, testes); o how-to "Configurar o armazenamento em produção"; `docs/web/reference/` (componentes, páginas de conta, organizações, cliente da API, testes); o glossário com **Avatar**, **Foto da conta** e **Logo da organização**.

## Observações de convenção

- **A corrida da foto não tem teste de integração.** `docs/api/reference/testes.md` põe as corridas nos `*.int-spec.ts`; a do logo está lá (`organizations.repository.int-spec.ts`, "makes two writes in transactions at once…"), mas a de `UsersRepository.setPhotoKey` só é provada pelo CA-17 no e2e, como o plano aprovado da `03-api-falhas` mandou. O cenário inteiro (o arquivo que sobra no bucket) só se vê com o RustFS, então o e2e é o lugar dele; o teste da trava no repositório da conta, ao lado do da organização, seria barato.
- **`rustfs-setup` não é de uso único.** O `spec.md` diz "um serviço de uso único que cria o bucket"; ele fica de pé, com `healthcheck`, porque o `docker compose up --wait` falha com um serviço que sai (registrado na `02`). Funciona (CA-28), e vale citar na revisão do PR.
- **Quadros do Figma.** Dois nomes seguem o "Conventions" e não o contrato (`home / with-images / 1440`, `organizations / with-logo / 1440`); os quadros Dark são o modo da página, e as duas páginas estão hoje no modo Dark; a versão nomeada "antes da fatia de upload" não se confere pelo MCP. Tudo já registrado na `01-design`.
- **O caso mais largo não foi desenhado** (nome de 100 caracteres no cabeçalho com o avatar grande; mensagens de erro no diálogo a 390), contra a Lição "Desenhar e conferir o caso mais largo de cada célula". Nesta rodada não conferi esses dois casos no web.
- **Alerta antigo durante o reenvio** (registrado na `06`): depois de um erro, o alerta da tentativa anterior continua no diálogo enquanto "Salvando…" aparece. Nem o spec nem os quadros tratam do caso.
- **Primeira execução dos checks veio do cache.** O `pnpm lint` e o `pnpm test` da primeira passada vieram 100% do cache do Turborepo; repeti-los com `--force` (tabela acima) é o que vale como verificação.
- **Passo 1 do `smoke.sh`.** As duas execuções simultâneas da migração imprimem "Migrations are up to date." (a que aplica não imprime nada); o passo passa, mas a saída não mostra qual das duas aplicou.
