# 07-web-pessoas: as pessoas pelo nome no web

## Entrega

Toda pessoa que o web mostra passa a aparecer pelo nome, com o email embaixo e o avatar de duas letras: no menu da conta, na saudação do Início, nas tarefas, nos membros, em "Convidado por" e nos seletores de responsável e de transferência. A conta sem nome aparece como "Sem nome", e quem convidou e teve a conta excluída, como "Conta excluída".

## Cenários

- CA-27: As duas letras do avatar
- CA-29: Pessoas com e sem nome na organização
- CA-30: O convite de uma conta excluída

## Dependências

- `01-design`, por `merge`: o componente da pessoa e os frames `user-menu`, `home`, `organization-members / names` e `organization-invitations / deleted-inviter`.
- `02-api-nome`, por `merge`: `name` nas respostas e na API falsa.
- `05-api-exclusao`, por `contract`: `invitedBy: null` e o controle `POST /__invitations` com `"invitedBy": null`. Até o merge dela, a task trabalha contra um stub desse controle na API falsa, trocado no merge (`breakdown.md`, Plano de integração).

## Limites da task

- O componente da pessoa e as duas letras do avatar ficam em `src/components/identity/` e são o contrato que a área da conta usa.
- A saudação do Início e o menu da conta seguem o `spec.md`, Pessoas no web; o cabeçalho da área da conta é da `08-web-perfil`.
- A busca de membros continua só pelo email.
- Atualiza os testes de view e os e2e que afirmam o email como a única linha da pessoa.
