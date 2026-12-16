# 04-api-sessoes: as sessões ativas na API

## Entrega

A sessão passa a guardar o navegador e o IP de quem entrou, e a conta lista as próprias sessões vivas, com o navegador e o sistema lidos do user agent, e encerra uma delas ou todas as outras.

## Cenários

- CA-10: A lista de sessões
- CA-11: Encerrar uma sessão
- CA-12: Encerrar a sessão de outra conta ou a própria
- CA-13: Encerrar as outras sessões

## Dependências

- `03-api-senha`, por `merge`: usa a feature `account` que ela cria.

## Limites da task

- Grava o user agent e o IP em toda abertura de sessão (hoje, o login; o cadastro não abre sessão, Q-04-001), a partir dos cabeçalhos que a API recebe (`breakdown.md`, Decisões transversais). O repasse do user agent pelo web é da `09-web-seguranca`.
- Ler o navegador e o sistema do user agent pode pedir uma biblioteca: adicioná-la é ⚠️ do `spec.md`, Limites, e vai ao usuário no gate do plano, com a alternativa sem biblioteca.
- A resposta nunca traz o IP, o user agent bruto nem o token (`spec.md`, Limites).
- Põe as rotas na API falsa do web, no contrato abaixo, sem mudar nada que o usuário vê.
- Não mexe na troca de senha (`03-api-senha`) nem na exclusão (`05-api-exclusao`).
