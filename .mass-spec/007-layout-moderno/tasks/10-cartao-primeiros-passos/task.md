# 10-cartao-primeiros-passos: o cartão de primeiros passos no menu lateral

## Entrega

O cartão "Primeiros passos" no menu lateral, para quem é `owner` da organização ativa enquanto falta alguma etapa, com o progresso, a primeira etapa que falta e o botão de fechar, que vale para aquela organização naquele navegador.

## Cenários

- CA-67: Cartão de primeiros passos
- CA-68: Cartão some quando tudo está feito
- CA-69: Fechar o cartão
- CA-70: Cartão fechado vale só para a organização
- CA-71: Cartão só para o owner

## Dependências

- `08-paleta` (merge): o menu lateral com o botão da paleta, acima do qual o cartão não fica.
- `09-primeiros-passos` (merge): as etapas, a URL delas e a leitura do progresso.

## Limites da task

- O cookie guarda só as organizações em que o cartão foi fechado.
- Cookie só se grava em Server Action ou Route Handler (`.mass-spec/context.md`, Descoberta, `breakdown` · commit `a2231bf`).
