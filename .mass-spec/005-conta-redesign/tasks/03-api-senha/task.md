# 03-api-senha: trocar a senha com a sessão aberta, na API

## Entrega

A conta troca a própria senha sem sair: informa a atual e a nova, a sessão de quem trocou continua, com um ID novo, as outras caem e sai o email "senha alterada". A task cria a feature `account` da API, que as tasks de sessões e de exclusão completam.

## Cenários

- CA-06: Trocar a senha encerra as outras sessões
- CA-07: O email da senha alterada
- CA-08: A senha atual errada
- CA-09: O limite de tentativas de senha

## Dependências

Nenhuma. Roda na onda 1, ao lado da `02-api-nome`; a divisão de arquivos entre as duas está no `breakdown.md`, Pontos de conflito.

## Limites da task

- Cria a feature `apps/api/src/account/` (`breakdown.md`, Decisões transversais), com o erro `invalid_password` que a `05-api-exclusao` reaproveita.
- O email "senha alterada" é o que já existe; o texto não muda.
- O limite de 10 por minuto por usuário entra no catálogo de limites ([Limites](../../../../docs/api/reference/pipeline-http.md#limites)) na fase `integrate`; a task só o aplica.
- Põe a rota na API falsa do web (`apps/web/test/fake-api.ts`), no contrato abaixo, sem mudar nada que o usuário vê.
- Não mexe no cadastro nem no nome (`02-api-nome`), nem nas rotas de sessões (`04-api-sessoes`).
