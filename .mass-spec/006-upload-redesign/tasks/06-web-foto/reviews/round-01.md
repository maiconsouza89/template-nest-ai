# Rodada 01 de 06-web-foto

## Veredito

- CA-30: atendido
- CA-31: atendido
- CA-32: atendido
- CA-33: atendido
- CA-34: atendido
- CA-35: atendido
- CA-36: atendido
- CA-37: atendido
- CA-38: atendido
- CA-43: atendido

## Achados

Nenhum. Commit avaliado: `32882cf21b84adc3c8c9199712d1864bc42bec09` (`HEAD`), diff contra `cbd17a3`.

**Cenários (itens 1 a 3).** Cada cenário tem um teste com o ID no nome, em `apps/web/test/e2e/account-photo.e2e-spec.ts`, que faz o Dado / Quando / Então inteiro:

- CA-30 afirma que o diálogo fecha, o aviso "Foto salva", a URL `?notice=photo-saved`, o `<img>` do bloco com o novo `/__images/<uuid>.webp` e o mesmo `src` no avatar do menu da conta.
- CA-31 dá à API falsa uma demora de 2 s e afirma "Salvando…" desabilitado e Cancelar desabilitado (Q-012); depois, o fim.
- CA-32 afirma os dois lados: sem foto, "Enviar foto" e nada de "Remover"; com foto, "Trocar foto", "Remover", a nota e nada de "Enviar foto".
- CA-33 afirma "Foto removida", as iniciais "AS" sem `<img>`, e que "Remover" some.
- CA-34 testa o GIF e o JPEG de 11 MB, com o texto exato, e nenhum diálogo.
- CA-35 e CA-36 afirmam o texto de cada resposta no `alert` do diálogo, o diálogo aberto, Salvar habilitado de novo e a conta ainda sem foto.
- CA-37 usa Bia sem verificação e afirma "BL", o aviso e nenhum botão no bloco.
- CA-38 envia um JPEG de 1600×900 e leva o zoom ao mínimo (End, depois Home, `aria-valuenow` 1). Afirma o `border-radius: 50%` da moldura. Depois decodifica no navegador a imagem que a API falsa recebeu: ela é quadrada, os quatro cantos têm alfa 255 e nenhum pixel é transparente.
- CA-43 roda sem JavaScript e afirma o avatar, a frase exata e nenhum "Enviar foto". Depois salva o nome pelo formulário: "Perfil salvo" e as iniciais "AL".

Os testes de unidade cobrem a regra do arquivo (10 MB aceito, um byte a mais recusado), a view do bloco, os dois arquivos de dados contra a API falsa e as duas ações.

Rodei cada e2e de cenário isolado e os testes de unidade de apoio: tudo com saída 0 (`evidence/CA-*.md`). Também abri a tela por fora dos testes, no web do build contra a API falsa: a 1440 e a 390, nos temas claro e escuro, sem foto, no recorte, no erro 503, em "Salvando…", com a foto salva, depois de remover, com o arquivo recusado, na conta sem verificação e sem JavaScript. As capturas estão em `evidence/` e batem com os quadros da `01-design` (`file-refused`, `no-javascript`, `crop-photo`), com o ícone de alerta da Q-015. O caso mais largo, a mensagem do 503 no diálogo a 390, cabe: o texto quebra dentro do alerta, e Cancelar e Salvar ficam lado a lado.

**Contrato (item 4).** O `curl` contra a API falsa (`evidence/CA-30.md`, execução do `contract.sh`) devolveu:

| Chamada | Resposta |
|---|---|
| `PUT /api/v1/users/me/photo` multipart | 200 com `photoUrl: http://127.0.0.1:<porta>/__images/<uuid>.webp` |
| `GET /__uploads/last` | 200, `Content-Type: image/webp`, os mesmos bytes enviados (`cmp`) |
| `PUT` sem o campo `image` | 400 |
| `POST /__uploads/next` `{status:422}` e `{status:503}` | 204; o envio seguinte responde `invalid_image` e `storage_unavailable`, com o `detail` dos contratos da `02` e da `03` |
| `POST /__uploads/next` `{delayMs:1500}` | 204; o envio seguinte responde 200 em 1,5 s |
| `DELETE /api/v1/users/me/photo` | 204, também sem foto |
| `PUT` sem sessão | 401 |
| `GET /__uploads/last` depois do reset | 404 |

O `ImageUploadBlock` mantém a forma do contrato: o `kind` (`photo` / `logo`) e os rótulos por parâmetro, com as ações de envio e remoção. Os nomes mudaram, como o contrato permite (ver Observações).

**Limites (item 5).** Nenhum teste existente foi removido, pulado ou enfraquecido: só há linhas novas nos arquivos de teste, sem `.skip`, `.only` ou `fixme`. A única ação ⚠️, o `react-easy-crop` `^6.2.5`, está prevista no plano e foi aprovada (Q-014). O `bodySizeLimit: '2mb'` está no `next.config.ts`, com o motivo. Não usa `next/image`. Nada de SVG ou GIF aceito, e o nome e o email não aparecem no texto alternativo.

**Convenções (item 6).** O `src/components/image-upload/` não importa nenhuma feature (o `lint:arch` passa). Os `*.api.ts` têm `server-only` e devolvem `ApiAnswer`. Os avisos estão em `src/lib/navigation.ts`, no grupo da conta. As rotas novas estão na API falsa, com as linhas `(06-web-foto)` no comentário do topo e só tipos importados. O axe roda com o bloco, com o diálogo e com o alerta, a 1440 e a 390, nos dois temas. O `Slider` veio pelo CLI. O commit é `feat(web): …` sem `!`.

**Checks (item 7).** Rodei todos da raiz da worktree, com `E2E_WEB_PORT=3961` e `E2E_FAKE_API_PORT=4961`, porque a worktree da `04-api-logo` ocupava 3901/4901. Antes, apaguei o `apps/web/.next` e forcei o build. Gravei o código de saída de cada um à parte:

| Check | Saída | Resultado |
|---|---|---|
| `pnpm exec turbo run lint check-types lint:arch --force` | 0 | |
| `pnpm exec prettier --check .` | 0 | |
| `pnpm lint` | 0 | |
| `pnpm exec turbo run build --force` | 0 | |
| `pnpm test` | 0 | API 218 e web 997 testes passando |
| `pnpm test:int` | 0 | API 103 testes passando |
| `pnpm test:e2e` | 0 | API 296 e web 437 testes passando, os 12 de `account-photo` entre eles |

## Observações de convenção

Nenhuma reprova.

1. **Componente do shadcn editado à mão.** O `src/components/ui/avatar.tsx` ganhou o tamanho `xl` (64 px) à mão, com um comentário que diz isso. `componentes.md` pede que o componente entre pelo CLI, mas não proíbe ajustar um que já está no projeto (há o precedente da prop `container` do `DropdownMenuContent`). Uma futura atualização com `--overwrite` apaga o `xl`, como a regra já avisa para o `container`. Vale uma linha em `componentes.md` na `integrate`.
2. **Mudança que serve à `07-web-logo`.** O `OrganizationAvatar` ganhou a prop `size`, que nenhuma tela desta task usa. É pequena e coerente com o `PersonAvatar`.
3. **Nomes diferentes do exemplo do contrato.** `hasImage` virou `imageUrl`, que também dá a `key` que reinicia o bloco depois do envio. Os rótulos `saved` e `removed` saíram: os avisos vêm do redirecionamento da ação. Entraram `cropTitle` e `saveErrorTitle` nos rótulos, e `editable` e `notice` no bloco. A `07-web-logo` monta o bloco do logo com `kind="logo"`, os rótulos dela, `editable` falso para o `member` e sem `notice`. O contrato permite a troca de nomes.
4. **Alerta antigo durante o reenvio.** Depois de um erro, ao clicar em Salvar de novo, o alerta da tentativa anterior continua visível enquanto aparece "Salvando…" (captura em `evidence/CA-31.md`). Nem o spec nem os quadros tratam desse caso.
5. **`title` do problema na API falsa.** A API falsa responde com o código no `title` (`"invalid_image"`), e a API real responde `"Unprocessable Entity"`. É como o helper `problem()` da API falsa sempre fez, e o web só lê o `type`.
6. **`getByText` e o `<noscript>`.** Com o JavaScript desligado, o `getByText` sem `exact` do Playwright não achou o texto dentro do `<noscript>`, e com `exact: true` achou. O CA-43 usa `exact: true` e está certo. Isso vale para quem escrever o teste sem JavaScript do logo na `07-web-logo`.
7. **Pilha real não exercitada.** Não rodei os cenários contra a API NestJS com RustFS e o web de produção, só contra a API falsa: isso cabe à verificação da integração (Lições, "Exercitar os cenários também contra a pilha real").
