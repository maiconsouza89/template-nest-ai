---
status: accepted
date: 2026-12-18
title: 'Guardar as imagens num bucket S3 público, com o RustFS local'
description: 'Por que a API guarda a foto e o logo num bucket compatível com S3 em todos os ambientes, com o RustFS no Docker Compose e nos testes, em vez de um disco local no desenvolvimento ou do MinIO.'
supersedes:
superseded-by:
---

# 0025. Guardar as imagens num bucket S3 público, com o RustFS local

## Contexto e problema

A spec `006-upload-redesign` dá à conta uma foto e à organização um logo, e a API não guardava arquivo nenhum. Era preciso escolher onde os arquivos ficam em cada ambiente, que servidor faz o papel do S3 na máquina local e nos testes, e como o navegador baixa a imagem. O banco e o disco do servidor ficam de fora: a API roda em mais de uma instância, e o conteúdo no banco pesaria em cada leitura. O pacote first-party `@nestjs/storage` oferece `S3Disk`, `LocalDisk` e `InMemoryDisk` e separa o disco público do privado. As escolhas foram do usuário (`.mass-spec/006-upload-redesign/questions.md`, entrada `brief`, Q3, Q4 e Q14).

## Opções consideradas

- **S3 em todos os ambientes, com o RustFS local**: o `S3Disk` em desenvolvimento, nos testes e2e e em produção; o RustFS (Apache 2.0) em container no Compose e no Testcontainers.
- **`LocalDisk` no desenvolvimento e S3 em produção**: dispensa um container, mas o código de produção só rodaria em produção, e a documentação do Nest desaconselha o disco local fora do desenvolvimento.
- **MinIO como servidor local**: o servidor S3 mais usado para isso; perdeu porque o repositório da edição comunitária deixou de ser mantido e de publicar binários prontos.
- **SeaweedFS como servidor local**: compatível com S3; ficou como a segunda opção registrada.

## Decisão

Escolhido o **S3 em todos os ambientes, com o RustFS local**, porque o desenvolvimento e os testes e2e exercitam o mesmo `S3Disk`, as mesmas credenciais e a mesma URL pública que produção. O bucket é de leitura pública e guarda só as fotos e os logos, cada um sob uma chave com UUID aleatório e cache eterno; o navegador baixa a imagem direto do bucket, ou da CDN à frente dele, e a API devolve a URL completa a partir de `S3_PUBLIC_URL`.

## Consequências

- Bom: `docker compose up -d` deixa o bucket pronto, e o envio com a falha do bucket é testado no e2e contra um servidor S3 real.
- Bom: produção aceita AWS S3, Cloudflare R2 ou o próprio RustFS só trocando as variáveis `S3_*`.
- Ruim: quem tem a URL de uma imagem a vê sem sessão até ela ser trocada ou removida; um arquivo privado de um projeto derivado precisa de outro bucket.
- Ruim: a API ganha sete variáveis obrigatórias, e o e2e, um segundo container; a versão do RustFS fica fixada em três lugares (`docker-compose.yml`, o global setup dos testes e o `smoke.sh`) que mudam juntos.
- Ruim: o bucket local é criado pelo entrypoint da imagem do RustFS, a partir de arquivos que o Compose monta por `configs` com `content`, o que exige o Docker Compose 2.23.1 ou mais novo; o nome do bucket se repete quatro vezes no `docker-compose.yml`.

## Referências

Consultado em 2026-12-18.

- [File storage, documentação do Nest](https://docs.nestjs.com/application/file-storage): o `S3Disk` sem AWS SDK, o `InMemoryDisk` para os testes, o disco público com `publicUrl` separado do privado e o aviso contra o `LocalDisk` em produção.
- [minio/minio no GitHub](https://github.com/minio/minio): o README diz que o repositório não é mais mantido e que a edição comunitária passou a ser distribuída só como código-fonte; o repositório foi arquivado em 2026-04-25.
- [rustfs/rustfs no GitHub](https://github.com/rustfs/rustfs): a licença Apache 2.0, a compatibilidade com S3 e a imagem oficial `rustfs/rustfs`.
