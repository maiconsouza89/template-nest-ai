# 04-api-logo: o logo da organização na API

## Entrega

`owner` e `admin` enviam e removem o logo da organização, tratado pela regra do logo (cabe inteiro, fundo transparente), e toda organização devolve o `logoUrl`. Os dois envios, da foto e do logo, passam a somar o mesmo limite de 10 por minuto, e excluir a conta ou a organização tira a foto e os logos do bucket.

## Cenários

- CA-12: Limite de envios
- CA-19: Enviar o logo como admin
- CA-20: Logo largo cabe inteiro, com fundo transparente
- CA-21: Member não envia nem remove o logo
- CA-22: Quem não é membro recebe 404
- CA-23: Remover o logo
- CA-25: O logo aparece em toda organização
- CA-26: Excluir a conta apaga a foto
- CA-27: Excluir a organização apaga o logo

## Dependências

- `03-api-falhas` (merge): usa o fluxo de troca de imagem já com as regras de falha e a trava, sem reescrevê-lo.

## Limites da task

- Quem pode chamar segue a policy de organizações, como o `PATCH` da organização ([Organizações](../../../../docs/api/reference/organizacoes.md#quem-pode-chamar)).
- A coluna do logo já existe, criada pela `02-api-foto`: esta task não gera migration.
- As exclusões leem as chaves dentro da transação delas e apagam os arquivos depois do commit, pelo fluxo compartilhado; a ordem das travas da exclusão não muda.
