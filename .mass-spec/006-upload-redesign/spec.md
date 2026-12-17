# Fatia Upload do redesign: foto da conta e logo da organização, com recorte no web e armazenamento S3

## Objetivo

Dar à conta uma foto e à organização um logo, a última fatia do roteiro do redesign. Hoje todo avatar do web mostra só as iniciais, e a API não guarda arquivo nenhum. Esta spec desenha o fluxo no arquivo Figma `andaime-ai`, dá à API um armazenamento de arquivos compatível com S3, em todos os ambientes, e as rotas para enviar e remover a foto e o logo, e leva ao web o envio com recorte, nas abas Perfil e Geral, e a imagem em todo avatar. As decisões vêm da conversa com você antes desta spec (`questions.md`, entrada `brief`, Q1 a Q14, e Q-002 e Q-003) e do roteiro da [spec 002](../002-redesign-saas/questions.md) (brief, Q12, Q16, Q17 e Q22).

## Público

- Toda conta com o email verificado, no web, no computador e no celular: quem quer pôr a própria foto.
- `owner` e `admin` de uma organização: quem quer pôr o logo dela.
- Todos os membros, que passam a ver as fotos e os logos onde hoje veem as iniciais.
- Quem parte do template: o armazenamento S3, o envio com tratamento da imagem e o bucket público são a base para qualquer arquivo que um projeto derivado precise guardar.

## Critérios de sucesso

- O fluxo do envio existe no Figma, no computador e no celular, e você o aprovou antes de o código começar.
- Uma conta envia a própria foto, e um `owner` ou `admin` envia o logo da organização, escolhendo no web a parte da imagem que aparece.
- Toda foto e todo logo aparecem onde a conta ou a organização aparece, e as iniciais voltam quando não há imagem ou ela não carrega.
- Nenhum arquivo guardado traz os metadados da imagem original, e todos têm o mesmo formato e tamanho.
- Trocar ou remover uma imagem, ou excluir a conta ou a organização, tira o arquivo antigo do bucket.
- `docker compose up -d` deixa o armazenamento pronto, sem passo manual, e o bucket fora do ar não derruba o resto da API.

## Fora do escopo

- Anexos em tarefas e qualquer outro arquivo além da foto e do logo (Q1).
- Foto vinda do Gravatar ou de login social (Q1).
- Rotina de limpeza de arquivos órfãos: fica como limitação conhecida (Q1, Q8).
- Guardar a imagem original para recortar de novo sem reenviar (Q5).
- Imagem nos emails: continuam citando "Nome (email)" (Q10).
- Content-Security-Policy no web, que não existe hoje (Q-002).
- O otimizador de imagens do Next (Q10).

## Premissas

### Design no Figma

- O design é uma task desta spec, a primeira, e as tasks de código esperam o gate dele. As regras estão em `.mass-spec/context.md`, Convenções, "design no Figma".
- Antes de editar, a task salva no histórico do arquivo a versão nomeada "antes da fatia de upload" (Q12).
- O componente Avatar ganha a variante com imagem, nos tamanhos que já existem, na conta (redondo) e na organização (quadrado arredondado). Entra o componente novo **Recorte de imagem**: a moldura redonda ou quadrada, o controle de zoom e o fundo quadriculado que mostra a transparência do logo (Q12).
- Os frames que a task de design entrega (Q12):
  - **Perfil** (1440): sem foto; com foto; o diálogo de recorte da foto; salvando; erro no diálogo; o arquivo recusado no navegador; conta sem email verificado.
  - **Geral** (1440): sem logo; com logo; o diálogo de recorte do logo, com um logo largo inteiro na moldura; salvando; erro no diálogo; `member` vendo o logo, sem os botões.
  - **Sem JavaScript**: o bloco da imagem com a frase da Q11.
  - **Amostra**: uma linha da aba Membros com foto e outra com iniciais, e o menu lateral com a foto no menu da conta e o logo no seletor de organização.
  - **Celular** (390): o padrão de cada aba e o diálogo de recorte.
  - **Modo Dark**: um frame de cada aba e o diálogo de recorte do logo, por causa do fundo quadriculado.
- Fundamentos, Marca e E-mails não mudam.

### Armazenamento

- A API guarda os arquivos num bucket compatível com S3, em todos os ambientes: em desenvolvimento e nos testes de integração e e2e, um servidor RustFS em container; em produção, qualquer serviço compatível com S3, como AWS S3, Cloudflare R2 ou o próprio RustFS (Q3). Os testes unitários usam um disco em memória, como recomenda a documentação do Nest (Q3).
- O MinIO fica descartado: a edição comunitária está em modo de manutenção e parou de publicar imagens Docker. A segunda opção registrada é o SeaweedFS (Q3).
- A decisão ganha um ADR: S3 em todos os ambientes, o RustFS como servidor local e o bucket público só para imagens (Q3, Q4).
- O bucket é de leitura pública e guarda só fotos e logos. Cada arquivo tem uma chave com um UUID aleatório e o cabeçalho de cache eterno: trocar a imagem gera uma chave nova (Q4).
- Quem tem a URL de uma imagem a vê sem sessão, até ela ser trocada ou removida (Q4).
- O `docker compose up -d` sobe o RustFS, com a versão fixada, e um serviço de uso único que cria o bucket e aplica a leitura pública (Q14).

### Configuração

- A API ganha variáveis obrigatórias, sem as quais ela não sobe, como `ORGANIZATION_URL` ([Configuração](../../docs/api/reference/configuracao.md)) (Q14): `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_PUBLIC_URL`, `S3_FORCE_PATH_STYLE`, `S3_ACCESS_KEY_ID` e `S3_SECRET_ACCESS_KEY`. As credenciais vêm só dessas duas, e não das variáveis `AWS_*`. O `.env.example` traz os valores do RustFS local.
- `S3_PUBLIC_URL` é o endereço público do bucket, de onde o navegador baixa a imagem: em desenvolvimento, o do RustFS; em produção, o do bucket ou de uma CDN (Q4, Q14).
- O web não ganha variável nova: ele não tem Content-Security-Policy, então o navegador carrega a imagem do bucket sem configuração (`apps/web/next.config.ts`, `apps/web/src/proxy.ts`) (Q-002).
- O bucket não entra na verificação de prontidão: com ele fora do ar, `/health/ready` continua respondendo pronto ([Saúde e encerramento](../../docs/api/reference/saude.md)) (Q14).

### Tratamento da imagem

- O navegador recorta e a API reprocessa: a API não confia no arquivo que chega, porque alguém pode chamar o envio sem passar pelo diálogo (Q5).
- A API aceita JPEG, PNG e WebP, conferidos pelos primeiros bytes do arquivo, e não pela extensão ou pelo tipo declarado, de até 2 MB. Qualquer outro arquivo, inclusive SVG e GIF, ou um maior, responde 422 `invalid_image`, erro novo, e nada muda (Q6).
- A API grava toda imagem em WebP, com 256×256 pixels e sem os metadados da original (EXIF, localização GPS, perfil da câmera) (Q5).
- A imagem que chega quadrada é só reduzida. A que não chega quadrada, o que só acontece fora do diálogo, é tratada pela regra do tipo (Q5):
  - **Foto**: cobre o quadrado, cortada no centro.
  - **Logo**: cabe inteira no quadrado, centralizada, com o fundo transparente.
- A transparência de um PNG ou WebP é preservada no WebP gravado (Q5).

### Rotas

- Rotas novas, com o arquivo no campo `image` de um corpo `multipart/form-data` (Q9):

| Rota | Quem pode | Resposta |
|---|---|---|
| `PUT /users/me/photo` | a própria conta | 200 com a conta, como `PATCH /users/me` |
| `DELETE /users/me/photo` | a própria conta | 204, também quando não há foto |
| `PUT /organizations/:organizationId/logo` | `owner` e `admin` | 200 com a organização, como `PATCH /organizations/:organizationId` |
| `DELETE /organizations/:organizationId/logo` | `owner` e `admin` | 204, também quando não há logo |

- As quatro exigem o email verificado e respondem 403 `email_unverified` sem ele, ao contrário do nome da conta, que não exige ([Organizações](../../docs/api/reference/organizacoes.md#rotas)) (Q7).
- O `PUT` sem o campo `image` responde 400 `validation_error` (Q9).
- O `member` que chama as rotas do logo recebe 403 `forbidden`; quem não é membro, 404 `organization_not_found`, como nas outras rotas da organização (Q7).
- Os dois `PUT` têm limite próprio de 10 chamadas por minuto, por conta, somadas as duas rotas; os `DELETE` ficam só no limite global ([Limite de requisições](../../docs/api/reference/pipeline-http.md#limite-de-requisições)) (Q7).
- Com o bucket fora do ar, o `PUT` responde 503 `storage_unavailable`, erro novo, e nada muda (Q-003).

### Campos nas respostas

- Toda pessoa que a API devolve ganha `photoUrl`, a URL completa da foto, ou `null` sem foto: `GET /users/me`, os usuários de `GET /users`, cada membro, o `author` e o `assignee` de uma tarefa e o `invitedBy` de um convite, os mesmos lugares onde está `name` ([A pessoa nas respostas](../../docs/api/reference/usuarios.md#a-pessoa-nas-respostas)) (Q9).
- Toda organização que a API devolve ganha `logoUrl`, a URL completa do logo, ou `null` sem logo: a lista, o detalhe, a criação, o `PATCH`, a transferência e o envio do logo (Q9).
- Os dois campos se somam ao que existe, sem quebrar o contrato (Q9).
- O banco guarda só a chave de cada arquivo, numa coluna nova e anulável na conta e outra na organização, criadas por uma migration. A URL é montada a partir de `S3_PUBLIC_URL` (Q9).

### Ciclo de vida dos arquivos

- Trocar ou remover a imagem grava a chave nova, ou nada, e só depois do commit apaga o arquivo antigo do bucket (Q8).
- Excluir a conta apaga a foto dela; excluir a organização apaga o logo dela, inclusive o de cada organização excluída junto com a conta ([Exclusão da conta](../../docs/api/reference/conta.md)). Os arquivos saem depois do commit (Q8).
- A falha ao apagar um arquivo vai para o log, com a chave, e não muda a resposta: a mudança vale e o arquivo fica órfão. É a regra dos emails de aviso da 004 ([Emails de aviso](../../docs/api/reference/organizacoes.md#emails-de-aviso)) (Q8).
- Quando o banco falha depois de o arquivo novo chegar ao bucket, a API apaga esse arquivo antes de responder o erro; se também essa remoção falha, ela vai para o log (Q8).
- Dois envios ao mesmo tempo para a mesma conta ou organização terminam com uma imagem só: o último a gravar vale, e o arquivo do outro sai do bucket (Q8).

### Avatar no web

- O avatar mostra a foto ou o logo onde já aparece hoje (Q10):
  - **Foto da conta**: o menu da conta, o cabeçalho da área da conta, a tabela e a lista de membros, o autor e o responsável de uma tarefa (na lista, no detalhe e no campo Responsável), "Convidado por" e o seletor de "Transferir a propriedade".
  - **Logo da organização**: o seletor de organização do menu lateral, o diálogo "Escolha a organização", o cabeçalho da área da organização e a lista `/organizations`.
- Sem imagem, ou quando ela não carrega, o avatar mostra as iniciais de hoje (Q10).
- A imagem é decorativa, com texto alternativo vazio: o nome está sempre ao lado (Q10).
- A imagem vem direto do bucket, sem passar pelo servidor do web nem pelo otimizador do Next (Q4, Q10).

### Envio no web

- Nas abas Perfil (foto) e Geral da organização (logo), acima do campo Nome, um bloco com o avatar grande e os botões (Q11):

| Situação | Botões |
|---|---|
| sem imagem | **Enviar foto** (**Enviar logo**) |
| com imagem | **Trocar foto** (**Trocar logo**) e **Remover** |

- Abaixo dos botões, a nota "JPEG, PNG ou WebP, até 10 MB." (Q11).
- Ao escolher, o navegador aceita JPEG, PNG e WebP de até 10 MB. Outro arquivo mostra no bloco o erro "Use uma imagem JPEG, PNG ou WebP de até 10 MB." e não abre o recorte (Q6).
- O arquivo aceito abre o diálogo de recorte, com a moldura, um controle de zoom e os botões **Cancelar** e **Salvar** (Q5, Q11):
  - **Foto**: moldura redonda; a imagem cobre a moldura em qualquer zoom.
  - **Logo**: moldura quadrada; a imagem abre inteira na moldura, e o zoom vai do encaixe inteiro até a ampliação; a sobra fica transparente.
- **Salvar** manda à API só o quadrado recortado, e mostra "Salvando…" enquanto espera (Q5, Q11).
- O sucesso fecha o diálogo, o avatar muda na página e no menu lateral, e aparece o aviso "Foto salva" ("Logo salvo"). Os avisos seguem o molde de hoje ([Avisos da página](../../docs/web/reference/organizacoes.md#avisos-da-página)) (Q11).
- O erro deixa o diálogo aberto, com a mensagem (Q6, Q-003):

| Resposta da API | Mensagem no diálogo |
|---|---|
| 422 `invalid_image` | "Use uma imagem JPEG, PNG ou WebP." |
| 503 `storage_unavailable` | "Não foi possível salvar a imagem agora. Tente de novo em instantes." |
| 429 `too_many_requests` | a mensagem de hoje para o limite ([Mensagens dos erros da API](../../docs/web/reference/paginas-de-conta.md#mensagens-dos-erros-da-api)) |

- **Remover** não pede confirmação: o avatar volta às iniciais, com o aviso "Foto removida" ("Logo removido") (Q11).
- O limite do corpo do envio no servidor do web sobe para 2 MB, o limite da API (Q6).
- A conta sem email verificado vê, no lugar dos botões da foto, o aviso "Verifique o seu email para enviar uma foto" (Q7).
- O `member` vê o logo na aba Geral sem os botões e sem a nota (Q7, Q11).
- Sem JavaScript, o recorte não funciona: o bloco mostra o avatar e "Para enviar uma imagem, ligue o JavaScript do navegador.", sem os botões. O formulário do Nome continua funcionando sem JavaScript (Q11).

### Glossário e documentação

- Entram no glossário, na entrega, **Avatar**, **Foto da conta** e **Logo da organização**, com as definições da Q2 do brief.
- Entra um how-to novo, "Configurar o armazenamento em produção", com AWS S3 e R2: o bucket público só para imagens, a CDN opcional e as credenciais com permissão só naquele bucket (Q14).

## Domínio e armadilhas

- **Avatar não é a imagem.** O avatar existe sempre, e a foto ou o logo é só o que ele mostra quando há imagem. "Ana removeu a foto" deixa o avatar dela com as iniciais (Q2).
- **O logo da organização não é o logo do produto**, o das páginas fora do app ([Glossário](../../docs/glossario.md), "Página fora do app") (Q2).
- **A URL pública é um acesso sem sessão.** Quem saiu de uma organização e guardou a URL da foto de alguém continua vendo a imagem até ela ser trocada. Por isso apagar o arquivo antigo é a parte da troca que protege a pessoa, e a falha ao apagar não pode passar em silêncio: vai para o log, com a chave (Q4, Q8).
- **Um arquivo órfão não quebra nada**, mas ocupa espaço e mantém uma imagem acessível pela URL. A limpeza fica fora desta spec, e o log é o caminho para achá-los.
- **O recorte do navegador não é uma garantia.** A Server Action recebe qualquer corpo, e por isso a regra do tipo, do tamanho e do formato gravado é da API (Q5).
- **O Safari não gera WebP pelo canvas.** O recorte sai em PNG nele e em WebP nos outros navegadores; a API aceita os dois e grava sempre WebP (Q6).
- **O HEIC do iPhone** chega ao navegador como JPEG quando a foto é escolhida no Safari do iOS, e não precisa de regra própria (Q6).
- **O tipo do arquivo vem dos bytes.** Um texto renomeado para `.png`, ou declarado como `image/png`, é recusado (Q6).

## Limites

- ✅ Sempre:
  - conferir o tipo da imagem pelos bytes e gravar sempre o WebP de 256×256 reprocessado pela API, nunca o arquivo recebido;
  - apagar o arquivo antigo só depois do commit;
  - fixar a versão da imagem do RustFS no `docker-compose.yml` e no container dos testes, na mesma versão;
  - conferir, no build da imagem de produção da API, que o tratamento da imagem roda nela.
- ⚠️ Pergunte antes:
  - pôr o bucket na verificação de prontidão da API;
  - guardar a imagem original ou servir a imagem pela API ou pelo web;
  - criar Content-Security-Policy no web;
  - adicionar biblioteca de recorte no web que não esteja recomendada pela skill `shadcn` ou pela documentação do Next;
  - mudar o formato de um campo existente de uma resposta.
- 🚫 Nunca:
  - aceitar SVG ou GIF;
  - guardar fora do bucket o conteúdo da imagem, como no banco ou no disco do servidor;
  - devolver a chave do bucket em vez da URL completa;
  - ler as credenciais do bucket das variáveis `AWS_*`;
  - mostrar o email ou o nome no texto alternativo do avatar.

## Cenários

### CA-01: Enviar a foto

```gherkin
Dado que Ana tem o email verificado e não tem foto
Quando ela chama PUT /users/me/photo com um JPEG quadrado de 1024×1024 no campo image
Então a resposta é 200 com a conta, e photoUrl é uma URL que começa com S3_PUBLIC_URL e termina em ".webp"
```

### CA-02: A foto gravada é um WebP de 256×256 público

```gherkin
Dado que Ana enviou a foto do CA-01
Quando alguém sem sessão baixa o photoUrl
Então a resposta é 200, com o tipo "image/webp", uma imagem de 256×256 e o cabeçalho Cache-Control com "immutable"
```

### CA-03: A foto gravada não tem metadados

```gherkin
Dado um JPEG com EXIF, inclusive a localização GPS
Quando Ana o envia por PUT /users/me/photo
Então a imagem do photoUrl não tem EXIF, XMP nem ICC
```

### CA-04: Foto que não é quadrada é cortada no centro

```gherkin
Dado um PNG de 800×400, com a metade esquerda vermelha e a direita azul
Quando Ana o envia por PUT /users/me/photo
Então a imagem do photoUrl tem 256×256, sem transparência, e a coluna do meio mostra o vermelho à esquerda e o azul à direita
```

### CA-05: Trocar a foto apaga a anterior

```gherkin
Dado que Ana tem uma foto
Quando ela envia outra por PUT /users/me/photo
Então o photoUrl da resposta é diferente do anterior
E a URL anterior responde 404
```

### CA-06: Remover a foto

```gherkin
Dado que Ana tem uma foto
Quando ela chama DELETE /users/me/photo
Então a resposta é 204, GET /users/me traz photoUrl null, e a URL da foto responde 404
```

### CA-07: Remover sem foto

```gherkin
Dado que Ana não tem foto
Quando ela chama DELETE /users/me/photo
Então a resposta é 204
```

### CA-08: Arquivo que não é JPEG, PNG nem WebP é recusado

```gherkin
Dado que Ana tem uma foto
Quando ela envia por PUT /users/me/photo um SVG, um GIF ou um texto com o nome "foto.png" e o tipo "image/png"
Então cada resposta é 422 com o código invalid_image
E o photoUrl de GET /users/me continua o de antes
```

### CA-09: Arquivo maior que 2 MB é recusado

```gherkin
Dado um PNG válido de 2,5 MB
Quando Ana o envia por PUT /users/me/photo
Então a resposta é 422 com o código invalid_image, e nada muda
```

### CA-10: Envio sem o campo image

```gherkin
Dado que Ana tem o email verificado
Quando ela chama PUT /users/me/photo com um multipart sem o campo image
Então a resposta é 400 com o código validation_error
```

### CA-11: Conta sem email verificado não envia nem remove

```gherkin
Dado que Bia não verificou o email
Quando ela chama PUT /users/me/photo com um JPEG válido, ou DELETE /users/me/photo
Então cada resposta é 403 com o código email_unverified, e nada é gravado no bucket
```

### CA-12: Limite de envios

```gherkin
Dado que Ana fez 10 envios entre PUT /users/me/photo e PUT /organizations/:organizationId/logo no último minuto
Quando ela faz o 11º envio
Então a resposta é 429 com o código too_many_requests e o cabeçalho Retry-After
```

### CA-13: Bucket fora do ar no envio

```gherkin
Dado que Ana tem uma foto e o bucket não responde
Quando ela envia outra por PUT /users/me/photo
Então a resposta é 503 com o código storage_unavailable
E o photoUrl de GET /users/me continua o de antes
```

### CA-14: Remover com o bucket fora do ar

```gherkin
Dado que Ana tem uma foto e o bucket não responde
Quando ela chama DELETE /users/me/photo
Então a resposta é 204, GET /users/me traz photoUrl null, e o log tem uma linha de aviso com a chave do arquivo que não saiu
```

### CA-15: Falha ao apagar a foto antiga não desfaz a troca

```gherkin
Dado que Ana tem uma foto e o bucket recusa a remoção de arquivos, mas aceita gravar
Quando ela envia outra por PUT /users/me/photo
Então a resposta é 200 com o photoUrl novo
E o log tem uma linha de aviso com a chave da foto antiga
```

### CA-16: Falha no banco depois do upload apaga o arquivo novo

```gherkin
Dado que o banco falha ao gravar a chave nova da foto de Ana
Quando ela envia uma foto por PUT /users/me/photo
Então a resposta é 500, o photoUrl de GET /users/me continua o de antes
E o bucket não tem o arquivo enviado
```

### CA-17: Envios simultâneos deixam uma foto só

```gherkin
Dado que Ana não tem foto
Quando dois PUT /users/me/photo dela chegam ao mesmo tempo, com imagens diferentes
Então os dois respondem 200
E o bucket tem um arquivo só da conta de Ana, o do photoUrl de GET /users/me
```

### CA-18: A prontidão ignora o bucket

```gherkin
Dado que o banco responde e o bucket não
Quando alguém chama /health/ready
Então a resposta é 200
```

### CA-19: Enviar o logo como admin

```gherkin
Dado que Caio é admin da Acme, com o email verificado
Quando ele chama PUT /organizations/<id da Acme>/logo com um PNG quadrado no campo image
Então a resposta é 200 com a organização, e logoUrl é uma URL que começa com S3_PUBLIC_URL e termina em ".webp"
```

### CA-20: Logo largo cabe inteiro, com fundo transparente

```gherkin
Dado um PNG opaco de 800×200
Quando um owner da Acme o envia por PUT /organizations/<id da Acme>/logo
Então a imagem do logoUrl tem 256×256, a linha de cima e a de baixo são transparentes, e a linha do meio é opaca de ponta a ponta
```

### CA-21: Member não envia nem remove o logo

```gherkin
Dado que Duda é member da Acme
Quando ela chama PUT /organizations/<id da Acme>/logo com um PNG válido, ou DELETE /organizations/<id da Acme>/logo
Então cada resposta é 403 com o código forbidden, e o logoUrl da Acme não muda
```

### CA-22: Quem não é membro recebe 404

```gherkin
Dado que Eva não é membro da Acme
Quando ela chama PUT /organizations/<id da Acme>/logo com um PNG válido
Então a resposta é 404 com o código organization_not_found
```

### CA-23: Remover o logo

```gherkin
Dado que a Acme tem um logo
Quando um owner chama DELETE /organizations/<id da Acme>/logo
Então a resposta é 204, a Acme vem com logoUrl null em GET /organizations/<id da Acme>, e a URL do logo responde 404
```

### CA-24: A foto aparece em toda pessoa

```gherkin
Dado que Ana tem uma foto, é membro da Acme, criou a tarefa "Revisar contrato", é a responsável por ela e convidou eva@example.com
Quando um membro da Acme lista os membros, abre a tarefa e lista os convites
Então o membro Ana, o author e o assignee da tarefa e o invitedBy do convite trazem o photoUrl de Ana
E GET /users/me de Ana traz o mesmo photoUrl
```

### CA-25: O logo aparece em toda organização

```gherkin
Dado que a Acme tem um logo
Quando um membro lista GET /organizations e abre GET /organizations/<id da Acme>
Então a Acme vem com o mesmo logoUrl nas duas respostas
```

### CA-26: Excluir a conta apaga a foto

```gherkin
Dado que Ana tem uma foto e é a única integrante da Solo, que tem um logo
Quando ela exclui a conta por DELETE /users/me
Então a URL da foto de Ana e a do logo da Solo respondem 404
```

### CA-27: Excluir a organização apaga o logo

```gherkin
Dado que a Acme tem um logo
Quando um owner exclui a Acme por DELETE /organizations/<id da Acme>
Então a URL do logo da Acme responde 404
```

### CA-28: O ambiente local fica pronto pelo Compose

```gherkin
Dado um clone novo, com apps/api/.env copiado do .env.example
Quando alguém roda docker compose up -d --wait, pnpm db:migrate e pnpm start:dev, e envia uma foto por PUT /users/me/photo
Então a resposta é 200, e o photoUrl abre no navegador sem sessão
```

### CA-29: A imagem de produção trata a imagem

```gherkin
Dado a imagem de produção da API, construída por apps/api/Dockerfile e ligada ao RustFS do Compose
Quando uma conta verificada envia um JPEG por PUT /users/me/photo
Então a resposta é 200, e o photoUrl é um WebP de 256×256
```

### CA-30: Enviar a foto pelo web

```gherkin
Dado que Ana, com o email verificado e sem foto, está em "/account"
Quando ela clica em "Enviar foto", escolhe um JPEG, e clica em "Salvar" no diálogo de recorte
Então o diálogo fecha, a página mostra o aviso "Foto salva", e o avatar do bloco e o do menu da conta mostram a foto
```

### CA-31: O diálogo da foto mostra o envio em andamento

```gherkin
Dado que Ana está no diálogo de recorte da foto e a API demora a responder
Quando ela clica em "Salvar"
Então o botão mostra "Salvando…" e fica desabilitado até a resposta
```

### CA-32: Com foto, os botões são Trocar foto e Remover

```gherkin
Dado que Ana tem uma foto
Quando ela abre "/account"
Então o bloco mostra os botões "Trocar foto" e "Remover" e a nota "JPEG, PNG ou WebP, até 10 MB."
E não mostra "Enviar foto"
```

### CA-33: Remover a foto pelo web

```gherkin
Dado que Ana tem uma foto e está em "/account"
Quando ela clica em "Remover"
Então a página mostra o aviso "Foto removida", o avatar mostra "AS", e o botão "Remover" some
```

### CA-34: Arquivo recusado no navegador

```gherkin
Dado que Ana está em "/account"
Quando ela clica em "Enviar foto" e escolhe um GIF, ou um JPEG de 11 MB
Então o bloco mostra "Use uma imagem JPEG, PNG ou WebP de até 10 MB."
E o diálogo de recorte não abre
```

### CA-35: Imagem recusada pela API fica no diálogo

```gherkin
Dado que Ana está no diálogo de recorte da foto e a API responde 422 invalid_image
Quando ela clica em "Salvar"
Então o diálogo continua aberto, com "Use uma imagem JPEG, PNG ou WebP."
```

### CA-36: Bucket fora do ar fica no diálogo

```gherkin
Dado que Ana está no diálogo de recorte da foto e a API responde 503 storage_unavailable
Quando ela clica em "Salvar"
Então o diálogo continua aberto, com "Não foi possível salvar a imagem agora. Tente de novo em instantes."
```

### CA-37: Conta sem email verificado não vê os botões da foto

```gherkin
Dado que Bia não verificou o email
Quando ela abre "/account"
Então o bloco mostra o avatar com as iniciais e o aviso "Verifique o seu email para enviar uma foto"
E não mostra "Enviar foto"
```

### CA-38: O recorte da foto cobre a moldura

```gherkin
Dado que Ana escolheu um JPEG de 1600×900 em "Enviar foto"
Quando o diálogo de recorte abre e ela leva o zoom ao mínimo
Então a moldura é redonda e a imagem a cobre de ponta a ponta, sem área transparente
```

### CA-39: O recorte do logo mostra o logo largo inteiro

```gherkin
Dado que Ana, owner da Acme, escolheu um PNG de 800×200 em "Enviar logo"
Quando o diálogo de recorte abre e ela clica em "Salvar" sem mexer no zoom
Então a moldura é quadrada, o logo aparece inteiro nela, e a imagem enviada à API é quadrada, com as faixas de cima e de baixo transparentes
```

### CA-40: Enviar o logo pelo web

```gherkin
Dado que Ana é owner da Acme e está na aba "Geral"
Quando ela clica em "Enviar logo", escolhe um PNG, e clica em "Salvar"
Então a página mostra o aviso "Logo salvo", e o avatar do cabeçalho da área e o do seletor de organização mostram o logo
```

### CA-41: Remover o logo pelo web

```gherkin
Dado que a Acme tem um logo e Ana, owner, está na aba "Geral"
Quando ela clica em "Remover"
Então a página mostra o aviso "Logo removido", e o avatar do cabeçalho da área mostra as iniciais da Acme
```

### CA-42: Member vê o logo sem os botões

```gherkin
Dado que a Acme tem um logo e Duda é member
Quando ela abre a aba "Geral" da Acme
Então o bloco mostra o logo, sem "Trocar logo", "Remover" nem a nota
```

### CA-43: Sem JavaScript, o bloco pede o JavaScript

```gherkin
Dado o navegador sem JavaScript e Ana com o email verificado
Quando ela abre "/account"
Então o bloco mostra o avatar e "Para enviar uma imagem, ligue o JavaScript do navegador.", sem "Enviar foto"
E o formulário do Nome salva o nome
```

### CA-44: Imagem que não carrega volta às iniciais

```gherkin
Dado que a photoUrl de Ana aponta para uma imagem que não existe mais
Quando um membro da Acme abre a aba "Membros"
Então a linha de Ana mostra o avatar com "AS"
```

### CA-45: Foto e logo nas listas do web

```gherkin
Dado que Ana tem uma foto, Bia não tem, e a Acme tem um logo
Quando um membro abre a aba "Membros" da Acme e a lista "/organizations"
Então a linha de Ana mostra a foto, a de Bia mostra as iniciais, e a linha da Acme mostra o logo
```

### CA-46: A imagem do avatar é decorativa

```gherkin
Dado que Ana tem uma foto
Quando um leitor de tela percorre a linha de Ana na aba "Membros"
Então a imagem do avatar tem texto alternativo vazio, e o nome "Ana Souza" é lido uma vez
```

### CA-47: Acessibilidade das abas e do recorte

```gherkin
Dado Ana com foto, owner da Acme com logo
Quando o axe roda em "/account", na aba "Geral" da Acme e com os diálogos de recorte da foto e do logo abertos, a 1440px e a 390px, nos temas Claro e Escuro
Então não há violação
```

### CA-48: O design cobre os cenários e os estados

```gherkin
Dado o fluxo do envio desenhado no arquivo "andaime-ai"
Quando o verificador confere os frames contra este spec.md
Então cada cenário de CA-30 a CA-47 que mostra uma tela tem um frame que o mostra, e os frames de Premissas, Design no Figma, existem, no computador e no celular
```
