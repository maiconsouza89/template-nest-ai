# Plano de 07-web-logo

## Desenho

**Fontes a consultar antes do código** (`.mass-spec/context.md`, Convenções, `apps/web`): `docs/web/reference/organizacoes.md` (a área da organização, as habilidades por papel e Avisos da página), `componentes.md` e `testes.md` (Acessibilidade); a documentação empacotada do Next para Server Actions.

**Frames a abrir pelo MCP do Figma antes de escrever** (node ids em `tasks/01-design/report.md`): `organization-general / no-logo` (`426:15818`), `with-logo` (`426:15922`), `crop-logo` (`426:16043`), `saving` (`426:16231`), `dialog-error` (`426:16421`), `removed` (`426:16617`), `member` (`426:16727`), todos de 1440, e os de 390 (`with-logo` `426:20131`, `crop-logo` `426:20203`). O ícone do alerta de erro é o de alerta, e não o de sucesso que está no quadro `dialog-error` (Q-015). Um desvio do frame volta ao orquestrador.

**O que já existe e esta task só usa** (`06-web-foto` e `05-web-avatar`, integradas): o `ImageUploadBlock` e o `ImageCropDialog` de `src/components/image-upload/`, que já tratam o `kind="logo"` (moldura quadrada, a imagem inteira, o quadriculado, a sobra transparente); `lib/api/image-body.ts`, para o corpo `multipart/form-data`; o `OrganizationAvatar` com `size`; os controles `/__uploads/next` e `/__uploads/last` e o `PATCH /__organizations` da API falsa. O bloco da foto em `features/account/profile/` (`account-photo.tsx`, `upload-photo.api.ts`, `remove-photo.api.ts`, as ações e os testes) é o molde, peça por peça.

**Feature `organizations`** (`apps/web/src/features/organizations/`), num fluxo novo, `logo/`:

- `upload-logo.api.ts` e `remove-logo.api.ts`: os arquivos de dados das duas rotas, com o resultado simples de cada resposta que a tela distingue (gravado; 422 `invalid_image`; 503 `storage_unavailable`; 429; 403 `forbidden` e `email_unverified`; 404 `organization_not_found`; 401), tratados como os outros arquivos de dados da organização tratam o 403 e o 404.
- `actions.ts`: `uploadLogoAction` e `removeLogoAction`, com a organização ligada à ação como as outras ações da área fazem; no sucesso, redirecionam para a aba Geral com o aviso; na recusa do envio, devolvem a mensagem do `spec.md` (Envio no web).
- `organization-logo.tsx`: o `ImageUploadBlock` com `kind="logo"`, o `OrganizationAvatar` no tamanho do frame, os rótulos do logo e `editable` vindo da mesma habilidade que libera o formulário do Nome (`organization-abilities.ts`). Sem a habilidade, o bloco mostra só o logo, sem botões, sem nota e sem aviso (CA-42).
- A aba Geral (o fluxo `rename/` ou a página que o compõe): o bloco entra acima do campo Nome.
- `src/lib/navigation.ts` e `organization-notice.tsx`: os avisos "Logo salvo" e "Logo removido", no grupo da aba Geral.
- O avatar do cabeçalho da área e o do seletor do menu lateral mudam junto, porque a ação revalida o que lê a organização, como a troca do nome já faz.

**API falsa** (`apps/web/test/fake-api.ts`), com as linhas `(07-web-logo)` no comentário do topo:

- `PUT /api/v1/organizations/:organizationId/logo`: lê o campo `image`, guarda a imagem como a última recebida, obedece ao `/__uploads/next` e responde 200 com a organização no formato do `PATCH` e um `logoUrl` novo sob `/__images/`; 400 sem o campo; 403 `forbidden` para o `member`; 404 `organization_not_found` para quem não é membro.
- `DELETE /api/v1/organizations/:organizationId/logo`: 204, com os mesmos 403 e 404.
- As respostas são tipadas pelo `schema.d.ts` que a `04-api-logo` gerou; a conferência é contra ele, e não contra um stub (`breakdown.md`, Plano de integração).

**Textos**

| Onde | Texto | Fonte |
|---|---|---|
| Botões | "Enviar logo", "Trocar logo", "Remover" | `spec.md`, Envio no web |
| Avisos | "Logo salvo", "Logo removido" | `spec.md`, Envio no web |
| Título do diálogo | "Recortar o logo" | Q-012 |
| Título do alerta de erro no diálogo | "Não foi possível salvar o logo" | sem fonte: proposto por paralelo com o da foto (Q-016), para o gate desta onda |

## Passos

1. **API falsa:** as duas rotas, exercitadas pelos testes dos arquivos de dados do passo 3.
2. **Aceitação, um teste por cenário, com o ID no nome:**
   - Em `apps/web/test/e2e/organization-logo.e2e-spec.ts` (novo):
     - `CA-39`: Ana, `owner`, escolhe um PNG de 800×200 em "Enviar logo"; com o diálogo aberto, a moldura é a quadrada e o logo aparece inteiro; "Salvar" sem mexer no zoom → a imagem lida de `/__uploads/last` e decodificada na página é quadrada, com a linha de cima e a de baixo transparentes e a do meio opaca de ponta a ponta.
     - `CA-40`: "Enviar logo", um PNG, "Salvar" → o aviso "Logo salvo", e o avatar do cabeçalho da área e o do seletor de organização têm o `<img>` com o `logoUrl` novo.
     - `CA-41`: com logo, "Remover" → o aviso "Logo removido", e o avatar do cabeçalho mostra as iniciais da Acme.
     - `CA-42`: Duda, `member`, na aba "Geral" da Acme com logo → o bloco mostra o logo, e a página não tem "Trocar logo", "Remover" nem a nota. O teste afirma que Ana, na mesma aba, vê os três.
   - Em `apps/web/test/e2e/upload-a11y.e2e-spec.ts` (novo):
     - `CA-47`: Ana com foto, `owner` da Acme com logo; o `@axe-core/playwright` roda em "/account", na aba "Geral" da Acme e com cada um dos dois diálogos de recorte aberto, a 1440 e a 390, nos temas Claro e Escuro, sem violação: dezesseis execuções, e o teste falha se alguma for pulada.

   Ao fim: os testes do logo falham pelo motivo certo (não há bloco na aba Geral). Para o texto do `<noscript>`, o `getByText` precisa de `exact` ou de outro seletor, como o verificador da `06-web-foto` anotou.
3. **Unitários:** os dois arquivos de dados contra a API falsa, em cada resposta que a ação distingue; os testes das ações num arquivo próprio do fluxo, no molde de `photo-actions.spec.ts`; a view do bloco do logo com e sem a habilidade.
4. **Implementação, na ordem:** os arquivos de dados; as ações; o bloco; a aba Geral e os avisos. Ao fim: os passos 2 e 3 passam, e os e2e da área da organização que já existem continuam passando.
5. **Conferência contra os frames**, a 1440 e a 390, nos dois temas, em cada estado da lista do Desenho; o caso mais largo: a mensagem do 503 no diálogo a 390.
6. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade), com um par de portas próprio para o e2e.

## Convenções

- **O bloco e o recorte são os da `06-web-foto`**, sem cópia; o que o logo precisar de diferente entra neles por parâmetro (`task.md`, Limites da task).
- **Os botões seguem a habilidade de papel do formulário do Nome** (`docs/web/reference/organizacoes.md`; `task.md`, Limites da task).
- **A área da organização é rota bloqueante:** o bloco entra no HTML sem `<Suspense>`, como o formulário do Nome (`.mass-spec/context.md`, Convenções, `apps/web`).
- **O padrão dos diálogos e dos avisos** da área da organização (`docs/web/reference/organizacoes.md`, Avisos da página).
- O commit é `feat(web):`, sem `!` (`CONTRIBUTING.md`).

## Ações ⚠️ previstas

Nenhuma.
