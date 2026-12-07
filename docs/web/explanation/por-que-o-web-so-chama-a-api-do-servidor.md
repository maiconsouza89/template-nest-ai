# Por que o web só chama a API do servidor

No web deste template, o navegador nunca fala com a API. Toda chamada sai do servidor do Next, de um Server Component, e o navegador recebe o resultado pronto. Este documento discute o que essa escolha compra, o que ela custa e quando deixa de valer. A decisão está registrada no [ADR 0018](../../adr/0018-usar-nextjs-self-hosted-como-web-chamando-a-api-so-do-servidor.md).

## Os dois desenhos

Um front pode alcançar uma API de dois jeitos.

No primeiro, o código que roda no navegador chama a API direto. A API precisa estar exposta na internet, aceitar a origem do front no CORS, e o endereço dela vai gravado no JavaScript que o navegador baixa. O token do usuário fica ao alcance do JavaScript da página.

No segundo, o navegador só conhece o web. O servidor do web chama a API numa rede em que os dois se enxergam, e devolve HTML. A API pode nem ter endereço público.

O template adota o segundo, e as regras do app existem para mantê-lo: o cliente da API é `server-only`, só uma feature o importa, e não há variável `NEXT_PUBLIC_*`.

## O que isso compra

**Uma imagem para qualquer ambiente.** A `API_URL` é lida quando o servidor sobe, e não gravada no build. A mesma imagem roda em homologação e em produção, mudando só a variável. No primeiro desenho, o endereço da API entra no bundle durante o build, e cada ambiente pede um build próprio.

**Sem CORS.** A chamada é de servidor para servidor, e o navegador não participa dela. A API continua com o CORS desligado por padrão, e não há lista de origens para manter em sincronia com os endereços do web.

**Menos superfície exposta.** O bundle do navegador não tem o endereço interno da API, nem as respostas cruas dela. A função da feature devolve só o que a tela mostra, e o resto da resposta nunca sai do servidor. É a camada de acesso a dados que o [guia de segurança do Next](https://nextjs.org/docs/app/guides/data-security) descreve para APIs HTTP externas.

**Caminho aberto para a sessão no servidor.** Quando a autenticação entrar, os tokens ficam em cookies `httpOnly`, que o JavaScript da página não lê, e o servidor os manda à API. Nada disso pede mudança de desenho.

**Uma falha da API é um estado da página.** O servidor decide o que mostrar quando a API não responde. A página de health é o exemplo: com a API fora do ar, ela responde 200 e mostra "API indisponível".

## O que isso custa

**Um salto a mais.** Cada dado passa pelo servidor do web antes de chegar ao navegador. Na mesma rede, o custo é pequeno, mas existe.

**O servidor do web precisa existir.** O web é um processo Node.js, e não um punhado de arquivos estáticos num CDN. É por isso que ele tem imagem Docker e smoke test próprios.

**Interação rica no navegador pede mais uma peça.** Polling, atualização ao vivo e cache compartilhado entre telas não cabem num Server Component. O esqueleto não tem nada disso.

## Quando o navegador precisar falar com a API

O desenho não proíbe para sempre: ele adia até haver um caso. O caminho previsto é um Route Handler do próprio web, que recebe a chamada do navegador e a repassa à API, com um mapa fixo de rotas. O navegador continua sem conhecer a API, e o CORS continua desligado.

Chamar a API direto do navegador muda as premissas do ADR 0018 e pede um ADR novo.

## Por que as regras são verificadas, e não só escritas

Uma regra como "não chame a API do navegador" é fácil de quebrar sem perceber: basta um `'use client'` no arquivo errado. Por isso três verificações a sustentam, cada uma no ponto em que a outra não alcança:

- o `server-only` faz o `next build` falhar quando um Client Component importa o cliente da API ou o ambiente;
- o dependency-cruiser reprova, no `pnpm lint`, o import do cliente fora de uma feature;
- a ausência de variáveis `NEXT_PUBLIC_*` garante que não há endereço para o navegador usar.

É a mesma aposta do resto do template: a fronteira que importa falha o lint ou o build, em vez de esperar a revisão. Veja [Desenvolvimento com IA](../../explanation/desenvolvimento-com-ia.md#o-lint-como-cerca).

## Veja também

- [Arquitetura do web](../reference/arquitetura.md): as pastas e as regras.
- [Cliente da API](../reference/cliente-da-api.md): como chamar e como tratar os erros.
- [ADR 0019](../../adr/0019-gerar-o-cliente-da-api-com-openapi-typescript-e-openapi-fetch.md): de onde vêm os tipos do cliente.
