# 05-web-lista-ordem: ordenar a lista, carregar mais, o prazo vencido e a lista no celular

## Entrega

A lista ganha a ordenação (Mais recentes, Mais antigas, Prazo mais próximo), o **Carregar mais** que acrescenta abaixo sem o cursor na URL, o prazo vencido em vermelho com "Vencido", e a lista em duas linhas no celular. A lista de tarefas fica completa, como nos frames.

## Cenários

- CA-13: Ordenar a lista por prazo
- CA-14: Carregar mais
- CA-15: Prazo vencido
- CA-16: A lista no celular

## Dependências

- `03-web-lista` (merge): estende a lista dela, com as peças do contrato da `03`.

## Limites da task

- Tira o cursor da URL e os estados que dependiam dele (**Próxima página**, "Não há mais tarefas.", **Voltar à primeira página**), com os testes que os cobriam.
- **Carregar mais** pede a página seguinte por uma Server Action, com a mesma aba, busca e ordenação da lista na tela.
