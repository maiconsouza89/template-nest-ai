# 06-web-cadastro: o cadastro com o Nome

## Entrega

Os dois cadastros do web pedem o Nome como primeiro campo, e o cadastro normal deixa de pedir o nome da organização: a conta nova entra com a organização "Minha organização".

## Cenários

- CA-22: O cadastro no web
- CA-23: O cadastro a convite pede o nome

## Dependências

- `01-design`, por `merge`: os frames `register` e `register-invitation`.
- `02-api-nome`, por `merge`: `name` obrigatório e `organizationName` opcional no `POST /auth/register`, também na API falsa.

## Limites da task

- O campo Nome segue a regra da API, de 1 a 100 caracteres depois de aparado, e mostra "Informe o seu nome" vazio.
- Tira o valor provisório de `name` que a `02-api-nome` pôs no cadastro do web.
- Atualiza os e2e de cadastro que preenchem "Nome da organização" e o que mais a mudança quebrar.
- Não mexe nas páginas da conta (`08-web-perfil` em diante).
