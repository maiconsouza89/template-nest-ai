# Plano de 05-web-avatar

## Desenho

**Fontes a consultar antes do código** (`.mass-spec/context.md`, Convenções, `apps/web`): a skill `shadcn` (o `Avatar` de `src/components/ui/`) e, no Context7, o Base UI (`Avatar`). O que o pacote instalado mostra, conferido pelo orquestrador em `node_modules/@base-ui/react/avatar`: o `Avatar.Image` carrega a imagem por fora e só põe o `<img>` na página depois de ela carregar; antes disso e quando ela falha, quem aparece é o `Avatar.Fallback`. É o comportamento do contrato ("AS" enquanto carrega e se falhar), sem código de erro nosso, e o `<img>` é o simples, sem o `next/image`. Sem JavaScript a imagem não chega a aparecer e ficam as iniciais, o que o `spec.md` aceita (Avatar no web: "sem imagem, ou quando ela não carrega").

**Frames a abrir pelo MCP do Figma antes de escrever** (`breakdown.md`, Decisões transversais; node ids em `tasks/01-design/report.md`): o componente Avatar (`104:266`, variantes `image=true`, `shape` circle e square), `organization-members / with-photos / 1440` (`426:16813`), `home / with-images / 1440` (`426:17624`) e `organizations / with-logo / 1440` (`426:17687`).

**Peças** (`apps/web/src/components/identity/`)

- `person-account.ts`: `PersonAccount` ganha `photoUrl?: string | null`.
- `person-avatar.tsx`: com `photoUrl`, um `AvatarImage` (`src`, `alt=""`) antes do `AvatarFallback`, que continua com as iniciais. O `aria-hidden="true"` do `Avatar` fica.
- `organization-avatar.tsx`: a prop passa de `name` para `organization: { name: string; logoUrl?: string | null }`, como o contrato; com `logoUrl`, o `AvatarImage` com o canto `rounded-lg` do quadrado. `organizationInitials` não muda.
- `person.tsx` não muda: recebe a pessoa e a repassa ao `PersonAvatar`.
- `src/components/ui/avatar.tsx` não muda: o `AvatarImage` que o shadcn instalou já existe e passa a ter uso.

**Quem passa a imagem.** As peças já recebem a pessoa ou a organização que a feature leu da API; o trabalho é o campo chegar até elas, sem avatar novo em feature nenhuma (`task.md`, Limites da task):

- **Foto:** o menu da conta (`features/auth/user-menu/`), o cabeçalho da área da conta (`features/account/account-header.tsx`), os membros (`features/organizations/members/`), "Convidado por" (`features/organizations/invite/`) e o autor e o responsável das tarefas (`features/tasks/list/` e `detail/`). Onde a feature monta um tipo próprio da pessoa a partir da resposta, o tipo e o mapeamento ganham `photoUrl`.
- **Logo:** o seletor do menu lateral (`features/active-organization/organization-switcher.tsx`), o cabeçalho da área da organização (`features/organizations/organization-header.tsx`) e a lista `/organizations` (`features/organizations/list/organization-name.tsx`). O tipo `Organization` de cada feature ganha `logoUrl`.
- **Ficam como hoje, só com texto** (decisão do gate desta onda, ver o fim da seção): o campo Responsável (`features/tasks/form/assignee-select.tsx`), o seletor de "Transferir a propriedade" (`features/organizations/transfer/`) e o diálogo "Escolha a organização" (`features/active-organization/choose-organization-dialog.tsx`). Nenhum deles tem avatar hoje, e o design não tem frame deles com imagem.

**API falsa** (`apps/web/test/fake-api.ts`), com uma linha `(05-web-avatar)` em cada item do comentário do topo:

- `GET /__images/<nome>.webp`: 200 `image/webp`, com uma imagem de amostra de 256×256 guardada no próprio arquivo como constante em base64 (o arquivo só importa tipos, e o web não tem o `sharp`); qualquer `<nome>` serve a mesma imagem. Outro caminho sob `/__images/` responde 404, que é o que o CA-44 usa.
- `PATCH /__accounts`: aceita `photoUrl` (texto ou `null`), além de `name` e `role`, e a conta passa a devolvê-lo em toda resposta em que ela aparece como pessoa.
- `PATCH /__organizations` (novo): `{ name, logoUrl }` grava o logo da organização de nome `name`; 204, e 400 sem organização com esse nome.
- Nenhuma rota de envio (`task.md`, Limites da task).

**Sem pergunta em aberto para o implementador:** não há texto novo nesta task; a imagem não tem texto alternativo e nenhum rótulo muda.

**Decisão levada ao gate da onda 2.** O `spec.md` (Avatar no web) diz que o avatar mostra a imagem "onde já aparece hoje" e, na lista, cita o campo Responsável, o seletor de "Transferir a propriedade" e o diálogo "Escolha a organização", que hoje não têm avatar. Este plano segue a regra ("onde já aparece hoje") e deixa os três só com texto. Se o usuário quiser o avatar neles, é desenho novo e volta ao `01-design` e a este plano.

## Passos

1. **API falsa:** as imagens e os dois controles, com o teste deles em `apps/web/test/fake-api.spec.ts` (ou o arquivo que já testa os controles). Ao fim: `GET /__images/ana.webp` responde uma imagem WebP, e a conta e a organização alteradas pelos controles aparecem com `photoUrl` e `logoUrl` nas respostas das rotas da API.
2. **Aceitação, um teste por cenário, com o ID no nome**, em `apps/web/test/e2e/avatars.e2e-spec.ts` (novo), com os dados postos pelos controles do passo 1:
   - `CA-44`: a `photoUrl` de Ana aponta para um caminho de `/__images/` que responde 404; na aba "Membros", o avatar da linha de Ana mostra "AS" e não tem `<img>` visível.
   - `CA-45`: Ana com foto, Bia sem, a Acme com logo. Na aba "Membros", o avatar da linha de Ana tem o `<img>` com o `src` da foto, carregado (`naturalWidth > 0`), e o de Bia mostra as iniciais; em `/organizations`, o avatar da linha da Acme tem o `<img>` do logo. O teste afirma também o antes: sem os controles, as mesmas linhas mostram as iniciais.
   - `CA-46`: na linha de Ana com foto, o `<img>` tem `alt=""`, o avatar está fora da árvore de acessibilidade (`aria-hidden`), e o nome "Ana Souza" aparece uma vez no texto acessível da linha; o `@axe-core/playwright` passa na aba "Membros" com a foto carregada.

   Ao fim: os três falham pelo motivo certo (nenhum `<img>` no avatar).
3. **Unitários** das peças (`person-avatar.spec.tsx`, novo, e `organization-avatar.spec.tsx`): sem URL, só as iniciais e nenhum `<img>`; com URL, as iniciais continuam enquanto a imagem não carrega (no jsdom ela nunca carrega), e o `aria-hidden` fica. Os testes das views que montam a pessoa ou a organização ganham o campo onde afirmam a forma do dado.
4. **Implementação:** as peças, depois cada feature da lista "Quem passa a imagem". Ao fim: os passos 2 e 3 passam, e os e2e que já existem continuam passando sem mudança de expectativa, porque sem imagem nada muda na tela.
5. **Conferência contra os frames:** o avatar com imagem na aba "Membros", no menu lateral e na lista, no computador e a 390, contra os três frames; um desvio do frame volta ao orquestrador (`breakdown.md`, Decisões transversais).
6. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade), com um par de portas próprio para o e2e (`E2E_WEB_PORT`, `E2E_FAKE_API_PORT`).

## Convenções

- **A imagem vem direto do bucket:** um `<img>` com a URL que a API devolve, sem o `next/image`, sem rota do web no meio e sem configuração nova no `next.config.ts` (`.mass-spec/006-upload-redesign/spec.md`, Avatar no web e Limites).
- **Texto alternativo vazio**, sem nome nem email (`.mass-spec/006-upload-redesign/spec.md`, Limites, 🚫 Nunca).
- **As peças de identidade** são o único lugar do avatar de pessoa e de organização (`docs/web/reference/componentes.md`).
- **Contra a API falsa até o fim:** a `02-api-foto` já está integrada, e o `schema.d.ts` gerado já tem `photoUrl` e `logoUrl`; os tipos das features saem dele.
- O commit é `feat(web):`, sem `!` (`CONTRIBUTING.md`).

## Ações ⚠️ previstas

Nenhuma.
