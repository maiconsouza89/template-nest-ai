# Plano de 06-web-foto

## Desenho

**Fontes a consultar antes do código** (`.mass-spec/context.md`, Convenções, `apps/web`): a documentação empacotada do Next, em `apps/web/node_modules/next/dist/docs/` (`app/api-reference/config/next-config-js/serverActions.md`, para o `bodySizeLimit`, e `app/guides/server-actions.md`); a skill `shadcn` (o `Slider` e o `Dialog`); no Context7, `/valentinh/react-easy-crop` e o `openapi-fetch` (corpo `multipart/form-data`); `docs/web/reference/paginas-de-conta.md`, `organizacoes.md` (Avisos da página) e `componentes.md`.

**Frames a abrir pelo MCP do Figma antes de escrever cada tela** (node ids em `tasks/01-design/report.md`): os nove `account-profile / … / 1440` (`no-photo` `426:14567`, `with-photo` `426:14659`, `crop-photo` `426:14783`, `saving` `426:14964`, `dialog-error` `426:15147`, `file-refused` `426:15332`, `removed` `426:15425`, `unverified` `426:15524`, `no-javascript` `426:15613`), os dois de 390 (`with-photo` `426:19923`, `crop-photo` `426:20000`) e os componentes ImageUpload (`328:1224`), ImageCropper (`426:1472`) e Slider (`426:1427`). Um desvio do frame volta ao orquestrador (`breakdown.md`, Decisões transversais).

**Biblioteca de recorte: `react-easy-crop` 6.2.5** (ação ⚠️, abaixo). Conferido pelo orquestrador no Context7 e no npm: aceita React 19, traz a moldura redonda (`cropShape="round"`) e a retangular, o zoom com `minZoom` e `maxZoom`, o arrasto por mouse, toque e teclado (`keyboardStep`), o encaixe `cover` e `contain` (`objectFit`), `restrictPosition` e a área recortada em pixels (`onCropComplete`). O véu, a moldura e o quadriculado do frame entram pelas classes e estilos que ela aceita (`classes`, `style`).

**Peças compartilhadas** (`apps/web/src/components/image-upload/`, novas; os nomes podem mudar, a forma do contrato não):

- `image-upload-block.tsx` (cliente): o avatar que recebe por parâmetro, os botões pela situação (`hasImage`), a nota, o erro do arquivo recusado, o `<input type="file">` escondido com `accept` de JPEG, PNG e WebP, e o diálogo. Recebe `kind`, `labels`, `upload` e `remove`, como no contrato, e o que mostrar no lugar dos botões (`unavailable`, um nó: o aviso da conta sem verificação aqui, nada para o `member` na `07-web-logo`).
- `image-crop-dialog.tsx` (cliente): o `Dialog` com o título, o recorte, o `Slider` do zoom e, no rodapé do diálogo, **Cancelar** e **Salvar**. Pela regra do `kind`: `photo`, moldura redonda, a imagem cobre a moldura em qualquer zoom (zoom mínimo 1 com `objectFit` de cobertura e a posição restrita); `logo`, moldura quadrada, a imagem abre inteira (`contain`), o zoom vai do encaixe inteiro à ampliação, sobre o quadriculado.
- `crop-image.ts`: do arquivo, da área recortada e do `kind`, o quadrado de 512×512 num `canvas`, em WebP (`canvas.toBlob(…, 'image/webp')`) ou, quando o navegador devolve outro tipo, como o Safari, em PNG. No `logo`, o que a moldura mostra fora da imagem fica transparente.
- `image-file.ts`: a regra do arquivo aceito no navegador (tipo JPEG, PNG ou WebP e até 10 MB), função pura.
- **Salvar** monta um `FormData` com o campo `image` e chama a Server Action por `useActionState`, dentro de uma transição: enquanto ela não volta, **Salvar** mostra "Salvando…" e fica desabilitado, e **Cancelar** também (Q-012). Com `error` na resposta, o diálogo continua aberto com a mensagem; o sucesso é um redirecionamento da ação.
- **O erro no diálogo** segue o alerta dos diálogos da conta que já existe (`features/account/account-dialog-error.tsx`: `Alert` destrutivo com o ícone de alerta). O usuário decidiu que o alerta tem ícone (Q-011); o ícone de sucesso que está nos dois quadros `dialog-error` é um erro do desenho, levado ao gate desta onda.
- `src/components/ui/slider.tsx`: entra pelo CLI do shadcn (`pnpm dlx shadcn@latest add slider`, de `apps/web/`), seguido de `pnpm format`.
- **Sem JavaScript**, o bloco mostra o avatar e a frase do `spec.md` num `<noscript>`, e os botões não aparecem: saem do HTML do servidor ou ficam escondidos até a hidratação, pelo meio que `docs/web/reference/componentes.md` já usa para o que precisa de JavaScript; o implementador diz qual no retorno. O formulário do Nome não muda.

**Feature `account`** (`apps/web/src/features/account/profile/`)

- `upload-photo.api.ts` e `remove-photo.api.ts`: os arquivos de dados das duas rotas, com o resultado simples de cada resposta que a tela distingue (gravado; 422 `invalid_image`; 503 `storage_unavailable`; 429; 403 `email_unverified`; 401).
- `actions.ts`: `uploadPhotoAction(prev, formData)` e `removePhotoAction`, fechadas como as outras ações da conta; no sucesso, redirecionam para `/account` com o aviso; na recusa, devolvem `{ error }` com a mensagem do `spec.md` (Envio no web) ou, no 429, a mensagem de hoje para o limite.
- `account-profile.tsx`: ganha o bloco da foto acima do formulário do Nome, que a página compõe como já compõe o `nameForm`; com o email não verificado, o bloco recebe o aviso "Verifique o seu email para enviar uma foto" no lugar dos botões.
- `src/lib/navigation.ts` e `account-notice.tsx`: os avisos "Foto salva" e "Foto removida", no grupo da página da conta.
- O avatar do menu da conta muda junto porque a ação revalida o que lê a conta, como a troca do nome já faz.

**`next.config.ts`:** `experimental.serverActions.bodySizeLimit: '2mb'`, com o motivo no comentário (o limite da API; o padrão do Next é 1 MB).

**API falsa** (`apps/web/test/fake-api.ts`), com as linhas `(06-web-foto)` no comentário do topo, como no contrato:

- `PUT /api/v1/users/me/photo`: lê o corpo `multipart/form-data`, guarda os bytes e o tipo do arquivo do campo `image` como a última imagem recebida, e responde 200 com a conta e um `photoUrl` novo sob `/__images/`; 400 sem o campo; 403 `email_unverified` para a conta não verificada; 401 sem sessão.
- `DELETE /api/v1/users/me/photo`: 204, e a conta fica sem foto.
- `POST /__uploads/next`: a próxima resposta de um envio, de foto ou de logo: `{ status: 422 }`, `{ status: 503 }` ou `{ delayMs }`; vale uma vez.
- `GET /__uploads/last`: os bytes e o tipo da última imagem recebida.

**Textos sem fonte no `spec.md`**, para o gate desta onda (Lições, "O plano lista os textos sem fonte na spec"):

| Onde | Texto proposto |
|---|---|
| Título do diálogo da foto | "Recortar a foto" (aprovado, Q-012) |
| Nome acessível do controle de zoom | "Zoom" |
| Título do alerta de erro no diálogo | "Não foi possível salvar a foto" |
| Descrição do diálogo para leitores de tela | "Arraste a imagem e ajuste o zoom para escolher o recorte." |

## Passos

1. **API falsa:** as duas rotas e os dois controles, com os testes dos arquivos de dados no passo 3 exercitando cada resposta. Ao fim: um envio pelo `curl -F` à API falsa devolve a conta com `photoUrl`, e `/__uploads/last` devolve os mesmos bytes.
2. **Aceitação, um teste por cenário, com o ID no nome**, em `apps/web/test/e2e/account-photo.e2e-spec.ts` (novo). Os arquivos de entrada são gerados no próprio teste, numa página do navegador (`canvas`), ou são bytes literais; a imagem enviada é lida de `/__uploads/last` e decodificada na página (`createImageBitmap` e `canvas`).
   - `CA-30`: sem foto, "Enviar foto", um JPEG, "Salvar" → o diálogo fecha, o aviso "Foto salva" aparece, e o avatar do bloco e o do menu da conta têm o `<img>` com o `photoUrl` novo.
   - `CA-31`: com `{ delayMs }`, depois de "Salvar" o botão mostra "Salvando…" e está desabilitado, e volta ao fim.
   - `CA-32`: com foto, o bloco tem "Trocar foto", "Remover" e a nota, e não tem "Enviar foto". O teste afirma o contrário sem foto.
   - `CA-33`: "Remover" → o aviso "Foto removida", o avatar com "AS", e o botão "Remover" não está mais na página.
   - `CA-34`: um GIF e, em outro passo, um JPEG de 11 MB → o bloco mostra o erro do `spec.md`, e nenhum diálogo abre.
   - `CA-35` e `CA-36`: com `{ status: 422 }` e com `{ status: 503 }`, "Salvar" → o diálogo continua aberto com a mensagem de cada um, e a conta continua sem foto.
   - `CA-37`: Bia, sem o email verificado → o avatar com as iniciais e o aviso, sem "Enviar foto".
   - `CA-38`: um JPEG de 1600×900, o zoom levado ao mínimo, "Salvar" → a moldura é a redonda, e a imagem enviada é quadrada e não tem nenhum pixel transparente, nem nos quatro cantos.
   - `CA-43`: num contexto sem JavaScript, o bloco mostra o avatar e a frase, sem "Enviar foto", e o formulário do Nome salva o nome.
   - O `@axe-core/playwright` passa em `/account` com o bloco e com o diálogo de recorte aberto.

   Ao fim: os testes falham pelo motivo certo (não há bloco na aba Perfil).
3. **Unitários:** `image-file.spec.ts` (os tipos e o limite de 10 MB, no limite e um byte acima); os dois arquivos de dados contra a API falsa, em cada resposta que a ação distingue; `actions.spec.ts` no molde dos que existem; a view do bloco com o Testing Library (os botões por situação, a nota, o aviso da conta sem verificação, o erro do arquivo).
4. **Implementação, na ordem:** `next.config.ts`; o `Slider`; as peças compartilhadas; os arquivos de dados e as ações; a aba Perfil e os avisos. Ao fim: os passos 2 e 3 passam.
5. **Conferência contra os frames**, a 1440 e a 390, em cada estado da lista do Desenho, no tema claro e no escuro (o quadriculado); o caso mais largo: a mensagem do 503 no diálogo a 390.
6. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade), com um par de portas próprio para o e2e.

## Convenções

- **O bloco e o recorte ficam em `src/components/`**, sem importar feature; a moldura e os textos chegam por parâmetro, para a `07-web-logo` montar o bloco do logo sem copiar (`task.md`, Limites da task; `breakdown.md`, Decisões transversais).
- **O padrão dos diálogos:** Client Component com a Server Action por `useActionState`; na recusa, o diálogo aberto com a mensagem; no sucesso, o redirecionamento com `?notice=` (`docs/web/reference/organizacoes.md`, Avisos da página; `breakdown.md`, Decisões transversais).
- **O recorte do navegador não é a garantia:** nenhuma regra de formato fica só no web (`.mass-spec/006-upload-redesign/spec.md`, Domínio e armadilhas).
- **A imagem vem direto do bucket**, sem o `next/image` (`.mass-spec/006-upload-redesign/spec.md`, Avatar no web).
- O commit é `feat(web):`, sem `!` (`CONTRIBUTING.md`).

## Ações ⚠️ previstas

- **Adicionar a biblioteca de recorte `react-easy-crop`** ao `apps/web`, que nem a skill `shadcn` nem a documentação do Next recomendam (`spec.md`, Limites, "Pergunte antes"). O que as fontes dão: o shadcn/ui não tem componente de recorte, e o Next não trata do assunto. A alternativa é escrever o recorte à mão (arrasto, pinça, teclado e zoom sobre um `canvas`), umas centenas de linhas com a acessibilidade por nossa conta. A biblioteca custa uma dependência pequena (uma dependência transitiva, `normalize-wheel`) e fica restrita a um arquivo, `image-crop-dialog.tsx`, de onde sai sem mexer no resto. Vai ao usuário no gate desta onda.
