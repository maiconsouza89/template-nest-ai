# 06-ver-e-editar: ver e editar uma tarefa em /tasks/<id>

## Entrega

O membro abre uma tarefa, vê os dados dela e a edita no mesmo lugar, inclusive o status.

## Cenários

- CA-27: Ver uma tarefa
- CA-28: Tarefa de outra organização
- CA-29: Editar uma tarefa e mudar o status
- CA-30: Título de outra tarefa na edição
- CA-31: Esvaziar a descrição ou o prazo gravados

## Dependências

- `03-listar-tarefas` (merge): a lista, de onde se chega à tarefa, e a base da feature.

## Limites da task

- É a dona dos campos do formulário de tarefa (contrato), que a `05-criar-tarefa` usa.
- A exclusão é da `07-excluir-tarefa`.
