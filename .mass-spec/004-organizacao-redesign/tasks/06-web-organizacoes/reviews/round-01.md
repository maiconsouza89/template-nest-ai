# Rodada 01 de 06-web-organizacoes

## Veredito

- CA-30: atendido
- CA-31: atendido

## Achados

Nenhum. Commit avaliado: `4301a5bb46822a2bc90ee218285cc59f4a84d15a` (diff contra `77a18df`).

O que foi conferido:

1. **Testes dos cenários.**
   - CA-30 tem um teste em `apps/web/test/e2e/organizations-list.e2e-spec.ts`, "CA-30: the table shows the role, the members and the active organization". Roda a 1440px. Ana é owner da Acme, ativa, com 3 membros (ana, bia, edu), e member da Beta, com 2 (carla, ana). O teste afirma os cabeçalhos exatos, duas linhas, as células da Acme (`/Acme\s*Ativa$/`, "Proprietário", "3") e as da Beta (`/Beta$/`, "Membro", "2"), e que a Beta não tem "Ativa". Não está enfraquecido.
   - CA-31 tem um teste no mesmo arquivo, "CA-31: without any organization, invites to create one". Uma conta criada pelo cadastro, sem organização, vê o texto e a descrição. Não há tabela, há um só link "Criar organização", e o clique leva a `/organizations/new`. O axe roda sem violação. O CA-06 de `organization-create.e2e-spec.ts` também cobre o link e o texto novo.
2. **Os testes passam, rodados por mim** com as portas 3916 e 4916 (`evidence/CA-30.md` e `evidence/CA-31.md`, execução 1).
3. **Fora do teste.** Subi o servidor standalone do build e a API falsa nas portas 3916 e 4916. Um script Playwright próprio, fora da suíte, cria o cenário pelas rotas `/__` da API falsa, entra pela tela e lê a tabela: `["AC Acme Ativa","Proprietário","3"]` e `["BE Beta","Membro","2"]`. Para o CA-31, ele cadastra a carla, sem organização, abre `/organizations` e segue o link até `/organizations/new`. São as execuções de saída 0 em `evidence/CA-30.md` e `evidence/CA-31.md`, com as telas anexadas. Comparei as duas telas com os frames do Figma `384:4072` (lista) e `385:4709` (vazia), e a disposição bate: título com o botão à direita, as colunas, os badges, o avatar e o Empty sem o link do título.
4. **Contrato.** `ORGANIZATION_DELETED_NOTICE` e `organizationDeletedPath(name)` estão em `src/lib/navigation.ts`, no grupo de `/organizations`, ao lado do `left-organization`. `/organizations?notice=organization-deleted&name=Globex` mostra "Globex foi excluída" num `role="status"` acima da lista (e2e "tells the organization deleted, above the list", com o axe a 1440px e a 390px). O `left-organization` continua ("Você saiu da Globex"). Consome `memberCount` da `02-api-listas`, mostrado na tabela e nos cartões.
5. **Limites.**
   - Nenhuma dependência nova, nenhum componente shadcn novo (o `skeleton`, a `table`, o `empty`, o `badge` e o `avatar` já existiam) e nenhuma rota ou resposta da API mudou.
   - A criação muda só o visual, o botão **Criar** e o link **Cancelar**; os testes CA-06 a CA-10 continuam e o teste novo de **Cancelar** passa.
   - `organization-avatar.tsx` e `roleBadgeLabel` são idênticos ao trecho do `breakdown.md` (comparado por script) e ao da worktree da `05-web-area`.
   - Testes antigos:
     - "CA-02" continua;
     - "CA-03" e "CA-04" passam ao comportamento novo, como o plano prevê;
     - o teste de falha de carga troca `?cursor=not-an-id` por `setApiState('offline')`, porque a página não lê mais o cursor. Continua afirmando o texto do alerta, agora completo, e passa a afirmar também a ausência da tabela.
   - O `left-notice.spec.ts` foi substituído pelo `organization-list-notice.spec.ts`, que cobre os mesmos casos e o aviso novo.
   - Nenhuma ação ⚠️.
6. **Convenções.** Nenhuma violação que reprove (veja as observações).
7. **Checks**, todos rodados por mim da raiz da worktree, com `E2E_WEB_PORT=3916` e `E2E_FAKE_API_PORT=4916`, todos com saída 0:
   - `pnpm lint`;
   - `pnpm build`;
   - `pnpm test`;
   - `pnpm test:int`;
   - `pnpm test:e2e`: API, 222 testes passando; web, 304.

## Observações de convenção

- `apps/web/test/e2e/active-organization-changes.e2e-spec.ts` foi tocado, e ele não está na lista de e2e da `06` no `breakdown.md` (Pontos de conflito). A mudança é só o seletor do botão, de "Criar organização" para "Criar" com `exact: true`, forçada pelo nome novo do botão que a spec pede. Não enfraquece o teste. Pode conflitar no merge se outra task da onda tocar o mesmo trecho.
- `OrganizationList` deixou de chamar `getCurrentUser()`. A página fica fechada por `getAuthenticatedApi()`, com redirecionamento ao login, e por um 401 da lista ou o `signed-out` de `readActiveOrganization()`, que levam a `endSessionPath`, como o código anterior já fazia num 401. Está dentro da regra "ou usam `getAuthenticatedApi()` e, num 401, …".
- Há arquivos fora da tabela do plano: `organization-name.tsx`, a peça comum da tabela e dos cartões, e `organization-list-items.spec.tsx`, um unitário a mais. Estão dentro de `list/`, a pasta da task.
- `OrganizationListView` recebe `key={new Date().toISOString()}` para descartar as páginas acrescentadas quando a primeira é lida de novo. Funciona depois do `connection()`, e o build passa.
- Diferenças visuais pequenas em relação aos frames:
  - o título do Empty aparece menor que no frame `385:4709`;
  - o breadcrumb do shell diz "Organização", e o frame, "Organizações". O breadcrumb não é desta task.
- Não comparei com o Figma os frames de celular (`387:11916`), carregando (`385:4403`), erro (`385:5015`), aviso (`385:5321`) nem os da criação. Esses estados estão cobertos pelos e2e: 390px, aviso, API fora do ar e **Cancelar**.
- `evidence/CA-30.md` e `evidence/CA-31.md` têm, cada um, uma execução de saída 1 do meu próprio script, que falhou ao importar `playwright`, antes da correção para `@playwright/test`. Não se referem ao código da unidade.
