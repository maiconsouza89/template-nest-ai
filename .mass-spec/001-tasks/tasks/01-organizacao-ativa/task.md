# 01-organizacao-ativa: organização ativa no cabeçalho, com o modal de escolha

## Entrega

Ao logar, a conta passa a ter uma organização ativa: com uma organização só, ela vira a ativa sem pergunta; com várias, o modal **Escolha a organização** pede uma e não fecha sem ela. O cabeçalho mostra o nome da ativa e ganha o menu **Tarefas**. É a base que as páginas de tarefas e a troca de organização usam.

## Cenários

- CA-01: Login com uma organização a torna ativa
- CA-02: Login com várias organizações abre o modal
- CA-03: O modal não fecha sem escolha
- CA-05: Login sem organização
- CA-12: Menu Tarefas no cabeçalho

## Dependências

Nenhuma.

## Limites da task

- A troca pelo cabeçalho (o menu que abre ao clicar no nome) é da `08-trocar-organizacao`; aqui o nome só aparece.
- O login, a criação, o aceite e a saída não mudam aqui: a `02-acompanhar-mudancas` cuida deles.
- Muda o `apps/web/playwright.config.ts` só para ler as portas de variáveis de ambiente (contrato), com os padrões de hoje.
- Adiciona ao web só o componente shadcn de diálogo, pelo CLI do shadcn. O de menu é da `08-trocar-organizacao`, que o usa: um componente entra quando uma tela o pede (`docs/web/reference/componentes.md`, seção Adicionar um componente).