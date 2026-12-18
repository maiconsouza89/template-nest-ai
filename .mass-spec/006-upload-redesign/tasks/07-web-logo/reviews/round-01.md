# Rodada 01 de 07-web-logo

## Veredito

- CA-39: atendido
- CA-40: atendido
- CA-41: atendido
- CA-42: atendido
- CA-47: atendido

## Achados

Nenhum que reprove. Conferido no commit `393f5aff3ead7e3d385af8401b6711db64659dc5` (HEAD), diff contra `254f3af`.

**Cenários.** Cada um tem um teste que exercita o Dado / Quando / Então, com o ID no nome, e passa rodado isolado (`evidence/CA-NN.md`):

- CA-39 (`organization-logo.e2e-spec.ts`): PNG opaco de 800×200 em "Enviar logo"; afirma moldura quadrada (caixa com largura = altura), o `<img>` do logo dentro da moldura e com a largura dela, "Salvar" sem zoom, e decodifica no navegador a imagem lida de `/__uploads/last`: quadrada, linha de cima e de baixo com alfa 0, linha do meio com alfa 255 de ponta a ponta.
- CA-40: aviso "Logo salvo", URL `?notice=logo-saved`, e o `<img>` com o `logoUrl` novo, carregado (`naturalWidth > 0`), no cabeçalho da área e no seletor de organização.
- CA-41: com logo, "Remover" → "Logo removido", o avatar do cabeçalho com "AC" e sem `<img>`.
- CA-42: Ana (owner) vê "Trocar logo", "Remover" e a nota; Bia (member, num contexto à parte) vê o logo carregado e nenhum dos três. Também a view (`organization-logo.spec.tsx`): owner e admin com botões e nota, member sem botão nenhum nem nota.
- CA-47 (`upload-a11y.e2e-spec.ts`): axe em `/account`, na aba Geral da Acme e com cada diálogo de recorte aberto, a 1440 e 390, Claro e Escuro, com `expect(runs).toBe(16)`.

**Por fora do teste:** um Playwright à parte (scratch, fora do repositório) contra a API falsa e o servidor standalone, com capturas anexadas em `evidence/`: o diálogo do logo largo (moldura quadrada, logo inteiro, faixas em quadriculado), a página depois de salvar (logo no bloco, no cabeçalho e no seletor, aviso), depois de remover (iniciais "AC" nos três lugares, aviso, "Enviar logo") e a visão do member (logo, sem botões nem nota, o Nome como texto).

**Contrato (item 4).** A task não expõe contrato. As rotas que consome, do contrato da `04-api-logo`, estão nos arquivos de dados (`PUT`/`DELETE /api/v1/organizations/{organizationId}/logo`, tipadas pelo `schema.d.ts`) e na API falsa com as respostas do contrato: 200 com a organização no formato do `PATCH` e `logoUrl` novo, 400 sem o campo, 403 `email_unverified` e `forbidden`, 404 `organization_not_found`, 422/429/503 por `/__uploads/next`; `DELETE` 204, também sem logo, com os mesmos 403 e 404. Os arquivos de dados têm teste em cada resposta.

**Limites (item 5).** Nenhum teste existente removido, pulado ou enfraquecido: `organization-general.spec.tsx` só ganhou a prop `logo={null}`; em `support.ts`, o `jpegOf` virou um invólucro do `imageFileOf` com o mesmo resultado. O bloco e o recorte são os da `06-web-foto`, usados com `kind="logo"`, sem cópia; a única mudança fora da feature é a mensagem do diálogo (`IMAGE_PROBLEMS`) movida de `account/profile/actions.ts` para `components/image-upload/image-kind.ts`, compartilhada pela foto e pelo logo, sem mudar texto. Nenhuma ação ⚠️ no diff (sem biblioteca nova, sem CSP, sem mudança de resposta da API).

**Convenções (item 6).** Bloco com `editable={canRename(role)}`, a mesma habilidade do formulário do Nome; o bloco entra acima do Nome, fora de `<Suspense>`, na rota bloqueante; avisos em `src/lib/navigation.ts`, no grupo da aba Geral, e em `organization-notice.tsx`; `import 'server-only'` nos dois `*.api.ts`; linhas `(07-web-logo)` no comentário do topo da API falsa; textos da tabela do plano ("Recortar o logo", "Não foi possível salvar o logo"); commit `feat(web):` sem `!`.

**Checks (item 7)**, rodados da raiz:

- `pnpm lint`: passou (também forçado, sem cache: `turbo run lint check-types lint:arch --force` e `prettier --check .`).
- `pnpm build`: passou (também com `--force`).
- `pnpm test`: passou, com `--force`: API 223, web 1029.
- `pnpm test:int`: passou, 107.
- `pnpm test:e2e`: passou na segunda execução completa (API 309 em 12 arquivos; web 442). Na primeira, o global setup do e2e da API caiu com `URL /health/ready not accessible after 60000ms` ao subir o container do RustFS (`test/storage/rustfs-container.global-setup.ts:39`), antes de qualquer teste; o turbo então parou o e2e do web. `pnpm --filter api test:e2e` sozinho e o `pnpm test:e2e` seguinte passaram inteiros. Código da API não está no diff desta task.

## Observações de convenção

- O e2e da API teve uma queda intermitente ao subir o RustFS em container (timeout de 60 s da espera de prontidão), sem relação com esta task; vale olhar na integração se se repetir.
- `logo-actions.spec.ts` testa as Server Actions no Vitest, com `next/navigation`, `next/cache` e a sessão simulados, enquanto `docs/web/reference/testes.md` põe a Server Action só no e2e. Segue o molde que o plano pediu (`photo-actions.spec.ts`, da `06-web-foto`) e não substitui o e2e, que também cobre as ações.
- No CA-39, a checagem `borderRadius !== '50%'` da moldura é fraca sozinha; a forma quadrada fica garantida pela caixa (largura = altura) e pela captura.
- `e2e` usa Bia no papel de Duda (comentado no teste); o spec nomeia Duda.
