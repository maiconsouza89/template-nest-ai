# Por que a sessão renova uma troca por vez

O web mantém o usuário logado por até 30 dias trocando, a cada 15 minutos, o refresh token da sessão por um par novo. Este documento discute por que essa troca passa por uma fila de um só (um single-flight), por que ela roda fora do proxy e o que isso custa com mais de uma instância do web. A decisão está registrada no [ADR 0021](../../adr/0021-guardar-a-sessao-do-web-num-cookie-criptografado-e-renovar-fora-do-proxy.md), e o funcionamento, em [Sessão](../reference/sessao.md#renovação).

## A corrida do refresh

O refresh token da API é de uso único. Cada troca devolve um token novo e gasta o anterior, e um token gasto que volta é tratado como roubo: a API revoga a família inteira, e o usuário faz login de novo ([Autenticação](../../api/reference/autenticacao.md#refresh-token)). É a defesa que o RFC 9700 pede: se duas partes apresentam o mesmo token, uma delas não devia tê-lo.

O problema é que um navegador honesto também apresenta o mesmo token duas vezes. Quando o access token vence, toda requisição que chega logo depois traz o mesmo cookie, com o mesmo refresh token:

- duas abas recarregadas juntas;
- os prefetches dos links de uma página;
- uma página e a Server Action que ela dispara.

Se cada uma fizesse a sua troca, a primeira ganharia um par novo e a segunda apresentaria um token já gasto. A API veria um reuso e derrubaria a sessão. O usuário seria deslogado por abrir duas abas.

## Por que o pacote não resolve

A autenticação da API é do `@nestjs/authentication` ([ADR 0009](../../adr/0009-autenticar-com-os-pacotes-do-nest-jwt-bearer-e-refresh-rotativo-no-banco.md)), e nele duas trocas simultâneas do mesmo token contam como reuso, por desenho. O pacote deixa a solução com o cliente: fazer uma troca por vez e esperar a resposta.

Outros servidores de autorização resolvem do lado deles, com uma janela de tolerância: por alguns segundos depois da troca, o token anterior ainda é aceito e devolve o mesmo par. A [Auth0](https://auth0.com/docs/secure/tokens/refresh-tokens/configure-refresh-token-rotation) chama isso de *rotation overlap period*, e a [Okta](https://developer.okta.com/docs/guides/refresh-tokens/refresh-token-rotation/), de *grace period*, com 30 s por padrão. O pacote não tem essa janela, e escrevê-la à mão, em volta do `TokenService`, seria reescrever a parte de segurança que o ADR 0009 entregou a ele.

Nenhuma norma trata do caso: o [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html) e o [RFC 10017](https://www.rfc-editor.org/rfc/rfc10017.html) descrevem a rotação e a revogação no reuso, e não falam de trocas simultâneas. O [Auth.js](https://authjs.dev/guides/refresh-token-rotation) reconhece a corrida e não traz solução pronta: cita uma trava, com o custo de virar um gargalo.

## O single-flight

O cliente da API, aqui, é o servidor do web, e é ele que faz uma troca por vez. `renewSession()` passa toda troca por um mapa em memória, com o refresh token como chave:

1. a primeira requisição que chega com um refresh token começa a troca e deixa a promessa no mapa;
2. as que chegam com o mesmo token enquanto a troca anda recebem a mesma promessa;
3. depois que a troca termina, o resultado fica no mapa por 30 s, para as requisições que saíram do navegador antes de o cookie novo chegar a ele;
4. todas gravam o mesmo cookie.

A API recebe uma troca só, e não vê reuso.

Uma troca que falha porque a API não respondeu não fica guardada: quem esperava recebe o erro, e a próxima requisição tenta de novo. Uma troca que a API recusa é uma resposta, e não uma falha: o cookie é apagado, e o usuário vai ao login.

Os 30 s têm um custo de segurança, pequeno e aceito: nesse intervalo, quem apresentar o cookie anterior recebe a sessão nova, em vez de derrubar a família. Mas o cookie é criptografado, e quem o tem já tem a sessão. A janela é a mesma que a Okta usa do lado do servidor.

## Por que a renovação não fica no proxy

O proxy roda antes de toda rota e pode gravar cookie, então parece o lugar natural para renovar. Não é, por dois motivos.

O primeiro é o que a documentação do Next diz dele: o proxy não é para buscas lentas, e não deve ser usado como solução completa de gestão de sessão. Ele serve à checagem otimista, que só lê o cookie.

O segundo é que ele roda também nos prefetches. Com a renovação no proxy, cada link pré-carregado de uma página dispararia uma troca: mais chamadas à API e mais chances de corrida.

Por isso o proxy só descriptografa o cookie, uma operação local. A troca roda onde o Next deixa gravar cookie fora dele:

- no Route Handler `/session/refresh`, para onde uma página redireciona quando encontra o access token vencido, já que um Server Component não grava cookie;
- nas Server Actions, que gravam o cookie na própria resposta. Uma ação não redireciona para renovar: o redirecionamento jogaria fora o formulário enviado.

O custo é um redirecionamento a cada 15 minutos por sessão, que o usuário não percebe. Os prefetches que chegarem a `/session/refresh` passam pelo mesmo single-flight que as abas.

## Com várias instâncias

O mapa do single-flight fica na memória de um processo. Duas instâncias do web não o dividem: se as duas abas do exemplo caírem em instâncias diferentes, cada uma faz a sua troca, e a corrida volta.

A saída do template é a afinidade no load balancer (sticky session): as requisições de um navegador vão sempre para a mesma instância, e o single-flight dela basta. É uma exigência de produção, descrita em [Rodar a imagem de produção](../how-to/rodar-a-imagem-de-producao.md#em-produção).

A afinidade não é perfeita. Quando uma instância sai do ar ou o balanceador redistribui as conexões, um navegador pode mudar de instância no meio de uma renovação, e esse usuário faz login de novo. É raro, e o efeito é um login, não uma falha de segurança.

As alternativas ficaram de fora por custo:

| Alternativa | Por que não |
|---|---|
| Uma trava num Redis, dividida entre as instâncias | Traz um serviço a mais para o web operar, só para a renovação. |
| A sessão guardada no servidor, com um id no cookie | O mesmo: Redis ou banco no web. Foi descartada no ADR 0021. |
| A janela de tolerância na API | É a solução certa, e depende do pacote: fica pendente, à espera de um pedido ao `@nestjs/authentication`. |

É também por isso que a Vercel não é suportada para a autenticação: lá cada requisição pode cair numa função diferente, e o single-flight quase nunca junta duas.
