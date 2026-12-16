# 02-api-nome: o nome da conta na API

## Entrega

A conta passa a ter nome na API: o cadastro o exige e deixa de exigir o nome da organização, criando "Minha organização" quando ele falta; a conta altera o próprio nome; e toda pessoa que a API devolve (o usuário, o autor e o responsável da tarefa, quem convidou, os membros) traz o nome. Os emails que citam uma pessoa passam a citá-la pelo nome. O `apps/api/openapi.json` e o `schema.d.ts` do web saem regenerados.

## Cenários

- CA-01: Cadastro com nome e sem nome de organização
- CA-02: O cadastro sem nome é recusado
- CA-03: Alterar o nome
- CA-04: O nome não volta a vazio
- CA-05: O nome das pessoas nas respostas
- CA-21: O nome de quem convida no email do convite

## Dependências

Nenhuma. Roda na onda 1, ao lado da `03-api-senha`; a divisão de arquivos entre as duas está no `breakdown.md`, Pontos de conflito.

## Limites da task

- `name` obrigatório no cadastro quebra o contrato: o commit leva `!` e o rodapé `BREAKING CHANGE:`, e `pnpm generate` roda antes dos checks.
- O web tem de continuar compilando e passando nos testes: a task manda `name` no cadastro do web com um valor provisório só onde o contrato o exige (o formulário com o campo Nome é da `06-web-cadastro`), e põe a API falsa (`apps/web/test/fake-api.ts`) no contrato abaixo, sem mudar nada que o usuário vê.
- A coluna nova vem numa migration gerada pelo `pnpm db:generate`.
- Não mexe no `invitedBy` anulável nem na chave estrangeira dos convites, que são da `05-api-exclusao`; nem nas rotas de senha, sessões e exclusão.
- O email "senha alterada" e os emails à própria conta não mudam (Q14).
