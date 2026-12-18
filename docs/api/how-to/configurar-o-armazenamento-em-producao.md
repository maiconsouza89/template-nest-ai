# Configurar o armazenamento em produção

Como preparar o bucket das imagens (a foto da conta e o logo da organização) num serviço compatível com S3 e apontar a API para ele. Os exemplos usam o AWS S3 e o Cloudflare R2; outro serviço compatível com S3, como o próprio RustFS, segue os mesmos passos. O comportamento do bucket está em [Armazenamento](../reference/armazenamento.md).

O bucket fica assim:

- **Só com as imagens.** Ele é de leitura pública: tudo o que estiver nele é visto por quem tiver a URL. Um arquivo privado de um projeto derivado vai para outro bucket, privado.
- **Lido por qualquer um, gravado só pela API.** A leitura pública vale para os objetos, e não para a lista deles.
- **Com credenciais que alcançam só esse bucket.** A API precisa gravar (`PutObject`) e apagar (`DeleteObject`) objetos; não lê, não lista e não cria buckets.

## AWS S3

1. Crie o bucket, por exemplo `acme-images`, na região da API. Use um nome sem ponto: o certificado da AWS não cobre `<bucket>.s3.<região>.amazonaws.com` quando o nome tem ponto.
2. Em **Permissions › Block public access (bucket settings)**, escolha **Edit**, desmarque **Block all public access** e deixe marcadas só as duas opções de ACL. As duas opções de políticas (as que citam _bucket or access point policies_) ficam desmarcadas: uma faz o S3 recusar a política do passo 3, a outra faz ele ignorá-la para quem não tem credencial. Se o Block Public Access também estiver ligado na conta ou na organização, vale o mais restritivo: libere as mesmas duas opções lá. A propriedade dos objetos pode ficar em **Bucket owner enforced**, o padrão: a API não usa ACL.
3. Em **Permissions › Bucket policy**, dê a leitura dos objetos a qualquer um, sem a lista:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Principal": "*",
         "Action": ["s3:GetObject"],
         "Resource": ["arn:aws:s3:::acme-images/*"]
       }
     ]
   }
   ```

4. Crie no IAM um usuário só para a API, com esta política, e gere uma chave de acesso para ele:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": ["s3:PutObject", "s3:DeleteObject"],
         "Resource": ["arn:aws:s3:::acme-images/*"]
       }
     ]
   }
   ```

5. Configure as variáveis da API na plataforma de deploy:

   ```
   S3_ENDPOINT=https://s3.us-east-1.amazonaws.com
   S3_REGION=us-east-1
   S3_BUCKET=acme-images
   S3_PUBLIC_URL=https://acme-images.s3.us-east-1.amazonaws.com
   S3_FORCE_PATH_STYLE=false
   S3_ACCESS_KEY_ID=<a chave do usuário do passo 4>
   S3_SECRET_ACCESS_KEY=<o segredo dela>
   ```

   `S3_ENDPOINT` é obrigatória também na AWS: escreva o endpoint da região do bucket. As credenciais vêm só dessas duas variáveis: as `AWS_*` do ambiente, e o papel da instância, não são lidos.

## Cloudflare R2

1. Crie o bucket, por exemplo `acme-images`.
2. Em **Settings** do bucket, em **Custom Domains**, escolha **Add** e ligue o acesso público por um domínio seu, como `images.example.com`; o domínio precisa estar na mesma conta da Cloudflare. O endereço `r2.dev` (**Public Development URL**) serve para testar, mas a Cloudflare o limita e o reserva para desenvolvimento.
3. Em **R2 › Overview**, em **API Tokens**, escolha **Manage** e depois **Create Account API token**. Dê a permissão **Object Read & Write** e marque **Apply to specific buckets only**, só com esse bucket. Essa é a menor permissão do R2 que grava: ela também lê e lista os objetos do bucket, o que a API não usa. Guarde o **Access Key ID** e o **Secret Access Key**: o segredo não aparece de novo.
4. Configure as variáveis da API:

   ```
   S3_ENDPOINT=https://<ACCOUNT_ID>.r2.cloudflarestorage.com
   S3_REGION=auto
   S3_BUCKET=acme-images
   S3_PUBLIC_URL=https://images.example.com
   S3_FORCE_PATH_STYLE=true
   S3_ACCESS_KEY_ID=<o Access Key ID do token>
   S3_SECRET_ACCESS_KEY=<o Secret Access Key do token>
   ```

   O endpoint aparece na confirmação do token e na página **Overview** do R2. Um bucket criado numa jurisdição usa o endpoint dela, como `https://<ACCOUNT_ID>.eu.r2.cloudflarestorage.com`. A região é sempre `auto`. O R2 aceita os dois estilos de endereço, e `S3_FORCE_PATH_STYLE=true` chama `<endpoint>/<bucket>/<chave>`. O domínio público serve o bucket na raiz: `S3_PUBLIC_URL` não leva o nome do bucket.

## Uma CDN à frente do bucket

A CDN é opcional. Com ela, o navegador baixa a imagem da CDN, e a API continua gravando no bucket:

- Aponte a origem da CDN para o endereço público do bucket.
- Troque `S3_PUBLIC_URL` pelo endereço da CDN, com o caminho que corresponde à raiz do bucket. Uma imagem fica em `<S3_PUBLIC_URL>/<chave>`, como `photos/<uuid>.webp`.
- Deixe a CDN respeitar o `Cache-Control` dos arquivos, `public, max-age=31536000, immutable`: uma chave nunca muda de conteúdo, porque trocar a imagem gera uma chave nova.

No R2, o domínio próprio do passo 2 já passa pelo cache da Cloudflare, que guarda `.webp` por padrão e segue o `Cache-Control` dos arquivos. O endereço `r2.dev` não tem cache.

A URL é montada a cada resposta, a partir de `S3_PUBLIC_URL` e da chave que o banco guarda: trocar o endereço e reiniciar a API muda a URL de todas as imagens, inclusive as antigas, sem migrar nada.

## Conferir

1. Suba a API com as variáveis novas. Uma variável ausente ou inválida derruba o boot com `Config validation error`.
2. Com uma conta de email verificado, envie uma foto pelo web, ou por `PUT /api/v1/users/me/photo`, com o arquivo no campo `image`.
3. Abra o `photoUrl` da resposta numa janela anônima: a imagem aparece, sem sessão.
4. Abra a raiz de `S3_PUBLIC_URL`: o serviço não lista os arquivos.

| Sintoma | O que fazer |
|---|---|
| O envio responde 503 `storage_unavailable` | A API não alcança o bucket ou não pode gravar nele. Confira `S3_ENDPOINT`, `S3_REGION`, `S3_FORCE_PATH_STYLE` e a permissão das credenciais; o erro do bucket está no log. |
| O envio responde 200, mas a imagem não abre | Falta a leitura pública, ou `S3_PUBLIC_URL` não aponta para a raiz do bucket. |
| A troca funciona, mas o log mostra `Could not delete a stored file` | As credenciais não podem apagar: falta `s3:DeleteObject`. A imagem antiga continua acessível pela URL dela. |

`/ready` não confere o bucket: com ele fora do ar, a API continua pronta, e só o envio falha. Veja [Saúde e encerramento](../reference/saude.md#rotas).
