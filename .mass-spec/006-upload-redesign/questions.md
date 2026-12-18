# Perguntas e instruções: 006-upload-redesign

Escrito só pelo comando `question`. Não edite à mão.

## Q-001 · brief · discover
- **Quando:** 2026-12-17T19:46:14Z
- **Texto:** Fatia de upload do roteiro do redesign (spec 002, questions.md, entrada brief, Q12, Q16, Q17 e Q22: 'upload de avatar e logo (armazenamento de arquivos, com ADR)'). Decisões tomadas na conversa com o usuário (grilling Q1 a Q14): Q1. Uma spec só, no molde da 004 e da 005: foto da conta e logo da organização; uma task só de design no Figma andaime-ai, aprovada antes do código. Inclui o recorte da imagem no web. Fora: anexos em tarefas, foto do Gravatar ou de login social, rotina de limpeza de arquivos órfãos (limitação conhecida). Q2. Termos novos no glossário, na entrega: Avatar (o círculo que representa uma conta ou organização; mostra a imagem enviada quando existe e as iniciais quando não), Foto da conta (a imagem que a conta envia para o avatar dela; evitar 'imagem de perfil' e 'avatar' para o arquivo), Logo da organização (a imagem que um owner ou admin envia para o avatar da organização; não confundir com o logo do produto das páginas fora do app). Q3. Armazenamento com @nestjs/storage (first-party), só S3Disk em todos os ambientes, sem LocalDisk: RustFS (Apache-2.0) com a versão fixada no docker compose e nos testes de integração e e2e da API, em container como o PostgreSQL; InMemoryDisk só nos testes unitários, como recomenda a documentação do Nest; em produção qualquer serviço compatível com S3 (AWS S3, R2, o próprio RustFS). MinIO descartado: a edição comunitária entrou em modo de manutenção em dez/2025 e parou de publicar imagens Docker. Segunda opção registrada: SeaweedFS. Decisão com ADR. Q4. Bucket de leitura pública só para fotos e logos, chave com UUID aleatório (avatars/<uuid>.webp), cache eterno (immutable; trocar a imagem gera chave nova); a API devolve a URL completa a partir do publicUrl do disco; o navegador busca direto do bucket (localhost:9000 no RustFS em desenvolvimento; CDN ou domínio público do bucket em produção). Padrão da documentação do @nestjs/storage (disco público para fotos separado do privado). Custo aceito: quem tem a URL vê a imagem sem sessão, até ela ser trocada ou removida; anexos de projetos derivados ficariam em outro bucket, privado. Q5. O navegador recorta e a API reprocessa: diálogo de recorte com moldura (redonda na foto, quadrada no logo) que se arrasta e amplia; o navegador envia o quadrado recortado; a API não confia no que chega: confere o tipo, decodifica com sharp, reduz para 256x256, grava em WebP e descarta metadados (EXIF, GPS). Foto: a imagem sempre cobre a moldura. Logo: a moldura deixa reduzir a imagem além do quadrado, para caber um logo largo inteiro, com o fundo transparente preservado. Q6. No navegador, ao escolher: JPEG, PNG e WebP até 10 MB, erro na hora sem abrir o recorte; sem SVG (script) nem GIF; HEIC do iPhone chega como JPEG pelo Safari. Na API: JPEG, PNG e WebP conferidos pelos primeiros bytes, até 2 MB; o recorte exporta WebP (PNG no Safari); fora disso 422 invalid_image (erro novo), mensagem no diálogo como 'Use uma imagem JPEG, PNG ou WebP'. Limite do corpo da Server Action sobe para 2 MB. Q7. Foto: só a própria conta. Logo: owner e admin, como renomear; member vê o logo sem os botões. As duas exigem email verificado (diferente do nome da conta), para conta recém-criada não gravar no bucket; na aba Perfil, sem verificação, avatar com iniciais e aviso 'Verifique o seu email para enviar uma foto' no lugar do botão. Limite de 10 envios por minuto por conta; remover só com o limite global. Q8. Trocar ou remover grava a chave nova (ou null) e, depois do commit, apaga o arquivo antigo do bucket. Excluir a conta apaga a foto; excluir a organização apaga o logo, também o de cada organização excluída junto com a conta; depois do commit. Falha ao apagar vai ao log com a chave, a mudança vale e a resposta é de sucesso (como os emails de aviso da 004); o arquivo fica órfão. Falha no banco depois do upload: a API tenta apagar o arquivo novo na hora. Dois envios ao mesmo tempo para a mesma conta ou organização leem a chave antiga sob trava da linha: a última gravação vale e o arquivo da outra é apagado. Q9. Rotas novas, arquivo no campo image de multipart/form-data: PUT /users/me/photo (a própria conta verificada, 200 com a conta como o PATCH /users/me); DELETE /users/me/photo (204, também sem foto); PUT /organizations/:organizationId/logo (owner, admin verificados, 200 com a organização como o PATCH dela); DELETE /organizations/:organizationId/logo (204, também sem logo). PUT sem o campo image: 400 validation_error. Campos aditivos (não quebram o contrato): photoUrl: string | null em toda pessoa (/users/me, membros, author, assignee, invitedBy, onde a 005 pôs name); logoUrl: string | null em toda organização (lista, detalhe, criação). No banco só as chaves: colunas anuláveis users.photo_key e organizations.logo_key, numa migration. Q10. O Avatar do web mostra a imagem em todo lugar onde aparece: foto no menu da conta, cabeçalho da área da conta, membros, autor e responsável das tarefas (lista, detalhe, campo Responsável), Convidado por, seletor de novo proprietário; logo no seletor de organização do menu lateral e no diálogo 'Escolha a organização', no cabeçalho da área da organização e na lista /organizations. Emails sem imagem (continuam 'Nome (email)'). Imagem que não carrega (apagada, bucket fora): iniciais (fallback do Avatar do shadcn). alt='' (decorativa; o nome está ao lado). <img> simples, sem o otimizador do next/image. Origem do bucket no img-src da CSP do web, por variável de ambiente nova. Q11. Na aba Perfil (foto) e na aba Geral da organização (logo), acima do campo Nome: bloco com o avatar grande, botão 'Enviar foto' ('Enviar logo') que vira 'Trocar foto' ('Trocar logo') quando há imagem, e 'Remover' só quando há imagem; nota 'JPEG, PNG ou WebP, até 10 MB.'. Escolher o arquivo abre o diálogo de recorte com moldura, controle de zoom, 'Cancelar' e 'Salvar' ('Salvando…' durante o envio); sucesso fecha o diálogo, o avatar muda na página e no menu lateral, aviso 'Foto salva' ('Logo salvo'); erro deixa o diálogo aberto com a mensagem. Remover sem diálogo de confirmação; avatar volta às iniciais, aviso 'Foto removida' ('Logo removido'). Sem JavaScript: o bloco mostra o avatar e 'Para enviar uma imagem, ligue o JavaScript do navegador.' (como a área da organização); o formulário do Nome continua sem JavaScript. Q12. Figma: versão nomeada 'antes da fatia de upload' primeiro; Avatar ganha a variante com imagem nos tamanhos existentes, na conta (redondo) e na organização (quadrado arredondado); componente novo 'Recorte de imagem' (moldura redonda ou quadrada, zoom, fundo quadriculado da transparência do logo); computador 1440 nas abas Perfil e Geral: sem imagem, com imagem, diálogo de recorte da foto e do logo, salvando, erro no diálogo, conta sem email verificado (Perfil), member vendo o logo (Geral); celular 390: o padrão de cada aba e o diálogo de recorte; amostra: um frame da aba Membros e o menu lateral com fotos e logo. Q13. Testes. API unitários: tratamento com sharp (recorte, 256x256, WebP, sem metadados) e regras de tipo e tamanho, com InMemoryDisk. Integração contra o RustFS: upload e remoção, arquivo antigo apagado depois do commit, arquivo novo apagado quando o banco falha, falha ao apagar indo ao log com a mudança valendo, exclusão da conta e da organização levando os arquivos. E2e com o RustFS: as quatro rotas, invalid_image com SVG, GIF e texto renomeado para .png, 403 do member e da conta sem verificação, limite de requisições, photoUrl e logoUrl em membros, tarefas e convites. Web: API falsa aceita as quatro rotas e devolve URLs que ela mesma serve, com imagem de amostra, sem RustFS; e2e Playwright: enviar a foto pelo diálogo de recorte com arquivo de amostra, aviso e avatar novo no menu lateral; trocar e remover; logo como owner e member sem os botões; erro de formato no navegador e o da API; frase sem JavaScript; fallback das iniciais com URL quebrada; axe nas abas e no diálogo de recorte, a 1440 e a 390, nos dois temas. Q14. Variáveis novas obrigatórias na API (sem elas não sobe, como ORGANIZATION_URL): S3_ENDPOINT, S3_REGION, S3_BUCKET, S3_PUBLIC_URL, S3_FORCE_PATH_STYLE e as credenciais S3_ACCESS_KEY_ID e S3_SECRET_ACCESS_KEY passadas ao S3Disk explicitamente, sem depender de AWS_*; .env.example com os valores do RustFS local. Variável nova no web: a origem pública do bucket para o img-src. docker compose: RustFS com versão fixada e um serviço de uso único que cria o bucket e aplica a política de leitura pública (docker compose up -d deixa tudo pronto). O bucket não entra no /health/ready: com o S3 fora, só o envio de imagens falha com 503, o resto atende e os avatares mostram as iniciais. O sharp traz binários prontos para a imagem base da API; a task confere no build e a entrega confere que a imagem sobe e trata uma imagem. How-to novo 'Configurar o armazenamento em produção', com AWS S3 e R2: bucket público só para imagens, CDN opcional, credenciais com permissão só naquele bucket.

## Q-002 · pergunta · specify
- **Quando:** 2026-12-17T19:47:17Z
- **Texto:** O web não define Content-Security-Policy (apps/web/next.config.ts e apps/web/src/proxy.ts não escrevem o cabeçalho); o brief (Q10, Q14) supunha um img-src a liberar com uma variável nova no web. Sem CSP, o <img> do bucket carrega sem configuração. A spec tira a variável do web e o img-src do escopo, e criar uma CSP no web fica fora desta spec?
- **Opções:** (a) tirar a variável do web e o img-src; CSP no web fora da spec | (b) criar a CSP do web nesta spec, com o img-src do bucket
- **Recomendada:** (a)
- **Resposta:** (a) tirar a variável do web e o img-src; CSP no web fora da spec
- **Respondida em:** 2026-12-17T19:49:50Z

## Q-003 · pergunta · specify
- **Quando:** 2026-12-17T19:47:17Z
- **Texto:** Com o bucket fora do ar, o envio de imagem falha (Q14 do brief: 503). Que problema a API responde? Proposta: 503 storage_unavailable, erro novo no catálogo, e o web mostra no diálogo 'Não foi possível salvar a imagem agora. Tente de novo em instantes.'; remover a imagem com o bucket fora continua valendo, porque a remoção do arquivo é depois do commit e a falha vai ao log (Q8).
- **Opções:** (a) 503 storage_unavailable, mensagem no diálogo; remover vale mesmo com o bucket fora | (b) 503 service_unavailable genérico, já do catálogo
- **Recomendada:** (a)
- **Resposta:** (a) 503 storage_unavailable, mensagem no diálogo; remover vale mesmo com o bucket fora
- **Respondida em:** 2026-12-17T19:50:47Z

## Q-004 · gate · specify
- **Quando:** 2026-12-17T19:52:39Z
- **Texto:** Aprovar o spec.md da 006-upload-redesign: Premissas (design no Figma e lista de frames, com Dark; armazenamento S3 em todos os ambientes com RustFS e ADR; bucket público; variáveis S3_* obrigatórias, nenhuma no web; bucket fora da prontidão; tratamento da imagem: JPEG/PNG/WebP pelos bytes até 2 MB, WebP 256x256 sem metadados, foto cobre e logo cabe; quatro rotas PUT/DELETE com email verificado e limite de 10/min somado; photoUrl e logoUrl aditivos; ciclo de vida dos arquivos; avatar no web; envio com recorte, mensagens e avisos; glossário e how-to), erros novos (invalid_image 422, storage_unavailable 503), sem quebra de contrato, e os cenários CA-01 a CA-47.
- **Gate:** spec
- **Resposta:** sim
- **Respondida em:** 2026-12-17T19:53:36Z

## Q-005 · pergunta · breakdown
- **Quando:** 2026-12-17T20:09:21Z
- **Texto:** Acrescentar o CA-48 'O design cobre os cenários e os estados' (como o CA-41 da 005), para a task de design ter um cenário: cada cenário de CA-30 a CA-47 que mostra uma tela tem um frame, e os frames de Premissas, Design no Figma, existem, no computador e no celular.
- **Opções:** (a) acrescentar | (b) não
- **Recomendada:** (a)
- **Resposta:** (a) acrescentar o CA-48
- **Respondida em:** 2026-12-17T20:09:23Z
- **Impacto:** spec.md CA-48

## Q-006 · gate · breakdown
- **Quando:** 2026-12-17T20:12:34Z
- **Texto:** Aprovar o breakdown da 006-upload-redesign: 7 tasks em 4 ondas (1: 01-design, 02-api-foto; 2: 03-api-falhas, 05-web-avatar; 3: 04-api-logo, 06-web-foto; 4: 07-web-logo), os contratos de cada task, as decisões transversais (feature storage com o fluxo de troca de imagem, chave na tabela dona, rotas em users e organizations, limite nomeado somado, peças do avatar e bloco do envio em src/components) e o plano de integração. Quatro tasks acima do teto de 5 cenários (02: 13, 03: 7, 04: 9, 06: 10), mantidas por serem cortes verticais coesos.
- **Gate:** breakdown
- **Resposta:** sim, com as quatro tasks acima do teto mantidas
- **Respondida em:** 2026-12-17T20:15:04Z

## Q-007 · gate · plan
- **Quando:** 2026-12-17T20:23:56Z
- **Texto:** Aprovar a onda 1 da 006-upload-redesign: contratos e planos de 01-design (seção 'Upload' no Figma a partir dos quadros aprovados de Perfil e Geral, Avatar com imagem, componente Image Cropper, versão 'antes da fatia de upload') e 02-api-foto (RustFS 1.0.7 no Compose com o serviço de uso único rustfs-setup e no Testcontainers, bucket criado e leitura pública só GetObject pelo rc da imagem; credenciais locais rustfs-dev/rustfs-dev-secret; feature de infraestrutura src/storage com @nestjs/storage S3Disk, sharp e o fluxo replace/remove/url; uma migration add_image_keys com photo_key e logo_key; rotas PUT/DELETE /users/me/photo; photoUrl e logoUrl nas respostas). Duas divergências da documentação do Nest: (1) Multer em memória e gravação depois do sharp, no lugar do uploadToDisk(), porque o spec manda gravar só o WebP reprocessado; (2) arquivo acima de 2 MB responde 422 invalid_image, e não o 413 padrão (CA-09). Nenhuma regra nova em context.md, Convenções. Modelos: implementador claude opus 5.5 medium effort, verificador claude opus 5.5 high effort.
- **Gate:** wave-1
- **Resposta:** aprovado, mas não implementar agora: só criar a branch da spec e commitar
- **Respondida em:** 2026-12-17T20:31:25Z

## Q-008 · instrucao · plan
- **Quando:** 2026-12-17T20:31:25Z
- **Texto:** Parar depois do gate da onda 1: não iniciar a implementação; só criar a branch spec/006-upload-redesign e commitar o planejamento.

## Q-009 · pergunta · implement
- **Quando:** 2026-12-17T20:32:17Z
- **Texto:** Destino dos merges da 006-upload-redesign: (A) a branch da spec spec/006-upload-redesign, já criada, que vira um PR para aprovar; (B) direto na branch principal.
- **Opções:** (A) branch da spec, PR no fim | (B) direto na main
- **Recomendada:** (A)
- **Define:** destination=A
- **Resposta:** A: branch da spec
- **Respondida em:** 2026-12-17T20:34:42Z

## Q-010 · pergunta · plan
- **Quando:** 2026-12-17T21:37:15Z
- **Texto:** Onda 2, 05-web-avatar: o spec.md (Avatar no web) diz que o avatar mostra a imagem 'onde já aparece hoje' e cita o campo Responsável, o seletor de 'Transferir a propriedade' e o diálogo 'Escolha a organização', que hoje não têm avatar nem frame com imagem. O que vale?
- **Opções:** (a) os três ficam só com texto, como hoje | (b) ganham avatar com imagem: desenho novo na 01-design e mudança no plano da 05
- **Recomendada:** (a)
- **Resposta:** (a) só texto, como hoje
- **Respondida em:** 2026-12-17T21:44:22Z

## Q-011 · pergunta · plan
- **Quando:** 2026-12-17T21:37:16Z
- **Texto:** Design da 01-design: nos quadros dialog-error (426:15147 e 426:16421) o FormAlert de erro mostra o ícone de sucesso (circle-check); o form-alert.tsx do web não tem ícone. O que o web segue?
- **Opções:** (a) sem ícone, como o form-alert.tsx; corrigir os dois quadros antes da onda 3 | (b) seguir o quadro, com ícone
- **Recomendada:** (a)
- **Resposta:** (b) seguir o quadro, com ícone: o alerta de erro do diálogo ganha o ícone do quadro
- **Respondida em:** 2026-12-17T21:44:22Z

## Q-012 · pergunta · plan
- **Quando:** 2026-12-17T21:37:16Z
- **Texto:** Design da 01-design, textos e estado sem fonte no spec.md: títulos dos diálogos 'Recortar a foto' e 'Recortar o logo', e o Cancelar desabilitado enquanto 'Salvando…'. Valem?
- **Opções:** (a) valem os dois títulos e o Cancelar desabilitado ao salvar | (b) outro texto ou comportamento
- **Recomendada:** (a)
- **Resposta:** (a) valem os dois títulos e o Cancelar desabilitado ao salvar
- **Respondida em:** 2026-12-17T21:44:22Z

## Q-013 · gate · plan
- **Quando:** 2026-12-17T21:37:16Z
- **Texto:** Aprovar a onda 2 da 006-upload-redesign: o design da 01-design no arquivo Figma (seções 'Upload · foto da conta e logo da organização', 19 quadros de 1440 e 4 de 390; desvios: sem quadros '/ dark' duplicados, dois nomes pelo Conventions, bloco de envio lado a lado no celular, botões no rodapé do diálogo, ImageUpload reaproveitado, caso mais largo não desenhado) e os contratos e planos de 03-api-falhas (503 storage_unavailable no envio, falha ao apagar arquivo vira linha de log warn com a chave, timeout por tentativa no S3Disk sem variável nova, bucket fora da prontidão, smoke.sh da imagem com RustFS e um envio de foto) e de 05-web-avatar (photoUrl e logoUrl nas peças de identidade com o AvatarImage do Base UI, OrganizationAvatar passa a receber organization, API falsa com /__images e os controles; contrato ajustado: PATCH /__accounts responde 200 com a conta, como hoje). Nenhuma regra nova em context.md, Convenções. Modelos: implementador claude opus 5.5 medium effort, verificador claude opus 5.5 high effort.
- **Gate:** wave-2
- **Resposta:** Aprovo
- **Respondida em:** 2026-12-17T21:44:22Z

## Q-014 · pergunta · plan
- **Quando:** 2026-12-17T22:36:21Z
- **Texto:** Onda 3, 06-web-foto (ação ⚠️ dos Limites): adicionar a biblioteca de recorte react-easy-crop 6.2.5 ao web. Nem a skill shadcn nem a documentação do Next recomendam uma: o shadcn/ui não tem componente de recorte. A alternativa é escrever o recorte à mão (arrasto, pinça, teclado, zoom), com a acessibilidade por nossa conta.
- **Opções:** (a) react-easy-crop, restrita a um arquivo | (b) recorte escrito à mão, sem dependência
- **Recomendada:** (a)
- **Resposta:** (a) react-easy-crop, restrita a um arquivo
- **Respondida em:** 2026-12-18T01:20:30Z

## Q-015 · pergunta · plan
- **Quando:** 2026-12-17T22:36:21Z
- **Texto:** Onda 3, 06-web-foto: o alerta de erro do diálogo de recorte usa qual ícone? Os quadros dialog-error mostram o circle-check (sucesso); os diálogos da conta que já existem no web (account-dialog-error.tsx) usam o ícone de alerta (circle-alert).
- **Opções:** (a) o ícone de alerta dos diálogos de hoje; os dois quadros são corrigidos no Figma | (b) o circle-check, como está no quadro
- **Recomendada:** (a)
- **Resposta:** (a) o ícone de alerta dos diálogos de hoje; os dois quadros dialog-error ficam para corrigir no Figma
- **Respondida em:** 2026-12-18T01:20:30Z

## Q-016 · pergunta · plan
- **Quando:** 2026-12-17T22:36:21Z
- **Texto:** Onda 3, 06-web-foto, textos sem fonte no spec.md: nome acessível do zoom 'Zoom'; título do alerta de erro no diálogo 'Não foi possível salvar a foto'; descrição do diálogo para leitores de tela 'Arraste a imagem e ajuste o zoom para escolher o recorte.'
- **Opções:** (a) valem os três | (b) outro texto
- **Recomendada:** (a)
- **Resposta:** (a) valem os três
- **Respondida em:** 2026-12-18T01:20:30Z

## Q-017 · gate · plan
- **Quando:** 2026-12-17T22:36:21Z
- **Texto:** Aprovar a onda 3 da 006-upload-redesign: contratos e planos de 04-api-logo (rotas PUT/DELETE /organizations/:organizationId/logo com a policy conferida antes do envio ao bucket e de novo na transação; limite somado com a foto; ImageStorageService.discard para as exclusões; excluir a organização e a conta apaga logo e foto depois do commit; teste de corrida do setLogoKey no repositório) e de 06-web-foto (bloco do envio e diálogo de recorte em src/components/image-upload, recorte de 512x512 em WebP ou PNG, Slider do shadcn, ações e arquivos de dados da foto em account/profile, avisos 'Foto salva' e 'Foto removida', bodySizeLimit de 2 MB, API falsa com as rotas da foto e os controles /__uploads). Contrato da 06 ajustado: GET /__uploads/last devolve os bytes da última imagem, e o teste a decodifica na página, porque a API falsa não tem biblioteca de imagem. Nenhuma regra nova em context.md, Convenções. Modelos: implementador claude opus 5.5 medium effort, verificador claude opus 5.5 high effort.
- **Gate:** wave-3
- **Resposta:** Aprovo
- **Respondida em:** 2026-12-18T01:20:30Z

## Q-018 · pergunta · plan
- **Quando:** 2026-12-18T02:19:16Z
- **Texto:** Onda 4, 07-web-logo, texto sem fonte no spec.md: título do alerta de erro no diálogo de recorte do logo, 'Não foi possível salvar o logo', por paralelo com o da foto (Q-016).
- **Opções:** (a) vale | (b) outro texto
- **Recomendada:** (a)
- **Resposta:** (a) vale
- **Respondida em:** 2026-12-18T02:31:01Z

## Q-019 · gate · plan
- **Quando:** 2026-12-18T02:19:16Z
- **Texto:** Aprovar a onda 4 da 006-upload-redesign: o plano de 07-web-logo (sem contrato: é a última task do web). Fluxo novo features/organizations/logo com os arquivos de dados e as ações das rotas do logo; bloco do logo com o ImageUploadBlock e o ImageCropDialog da 06-web-foto, kind logo, editável pela mesma habilidade do formulário do Nome; avisos 'Logo salvo' e 'Logo removido'; API falsa com PUT/DELETE do logo; e2e organization-logo (CA-39 a CA-42) e upload-a11y (CA-47, dezesseis execuções do axe). Nenhuma regra nova em context.md, Convenções. Onda de uma task só. Modelos: implementador claude opus 5.5 medium effort, verificador claude opus 5.5 high effort.
- **Gate:** wave-4
- **Resposta:** Aprovo
- **Respondida em:** 2026-12-18T02:31:01Z

## Q-020 · pergunta · plan
- **Quando:** 2026-12-18T02:19:16Z
- **Texto:** Onda 4 tem uma task só (07-web-logo): ela roda numa worktree própria ou na worktree principal, na própria branch da spec?
- **Opções:** (a) worktree principal | (b) worktree própria
- **Recomendada:** (a)
- **Define:** single_worktree=main
- **Resposta:** (a) worktree principal
- **Respondida em:** 2026-12-18T02:31:01Z

## Q-021 · pergunta · integrate
- **Quando:** 2026-12-18T03:18:53Z
- **Texto:** Fase integrate: achado ao documentar, conferido no código. Com o bucket mudo, a API espera até 15 s (3 tentativas de 5 s, storage.module.ts). No web, a remoção da foto e do logo corta a chamada em 5 s (remove-photo.api.ts, remove-logo.api.ts) e mostra erro para uma remoção que valeu (CA-14 pelo web); o envio corta em 15 s (upload-photo.api.ts, upload-logo.api.ts), o mesmo tempo da API, e pode mostrar a mensagem genérica no lugar da do 503 (CA-36). Corrigir antes da verificação da integração?
- **Opções:** (a) subir os quatro timeouts do web para 20 s, acima do pior caso da API, com um implementador de correção, antes do verificador | (b) baixar o orçamento da API (por exemplo 2 tentativas de 3 s) e ajustar o web | (c) não corrigir agora; registrar como limitação conhecida
- **Recomendada:** (a)
- **Resposta:** (a) subir os quatro timeouts do web para 20 s, com um implementador de correção, antes do verificador
- **Respondida em:** 2026-12-18T03:27:22Z

## Q-022 · decisao · integrate
- **Quando:** 2026-12-18T03:27:22Z
- **Texto:** Correção na integração, antes do verificador (Q-021): os timeouts de upload-photo.api.ts, upload-logo.api.ts, remove-photo.api.ts e remove-logo.api.ts passam a 20 s, acima do pior caso da API com o bucket mudo (15 s), e o comentário do docker compose no README.md da raiz passa a citar o RustFS. Feita por um implementador de correção, com os docs que citam esses tempos ajustados.

## Q-023 · pergunta · integrate
- **Quando:** 2026-12-18T03:50:23Z
- **Texto:** Gate final: quais lições do report.md sobem para a seção Lições do context.md? (1) bucket fora do ar conferido pelo web na pilha real com docker pause, e timeout de quem chama contra o pior caso de quem é chamado; (2) lint e test da raiz podem vir do cache do Turborepo: ler a linha Cached e repetir com --force; (3) clone novo para o cenário do Compose sobrescreve só as portas ocupadas; (4) no zsh, set -- $var não separa palavras: laço de evidência em script bash.
- **Opções:** qualquer subconjunto de 1 a 4
- **Recomendada:** 1, 2 e 3
- **Resposta:** as quatro: 1, 2, 3 e 4
- **Respondida em:** 2026-12-18T12:24:45Z

## Q-024 · gate · integrate
- **Quando:** 2026-12-18T03:50:23Z
- **Texto:** Aprovar a entrega final da 006-upload-redesign na branch spec/006-upload-redesign (HEAD a3dbcfc mais os commits da skill): 48 cenários (CA-01 a CA-48) atendidos na verificação da integração, sem achados; os cinco checks com saída 0 sem cache; documentação em docs/ com o ADR 0025; correção dos timeouts do web (Q-022). Pendências conhecidas, fora das tasks: os dois quadros dialog-error do Figma com o ícone de sucesso; o caso mais largo (nome de 100 caracteres, erros a 390) não desenhado; os passos de AWS do how-to de produção não conferidos contra a documentação; dois componentes chamados DialogError; a corrida da foto só com teste e2e. O merge na main é um PR do usuário.
- **Gate:** final
- **Resposta:** Aprovo
- **Respondida em:** 2026-12-18T12:24:45Z
