# 05-criar-tarefa: criar uma tarefa em /tasks/new

## Entrega

O membro cria uma tarefa da organização ativa, com título, descrição, status e prazo, e chega à página dela com o aviso de criação.

## Cenários

- CA-23: Criar uma tarefa
- CA-24: Criar só com o título
- CA-25: Título vazio
- CA-26: Título que já existe

## Dependências

- `03-listar-tarefas` (merge): o link **Nova tarefa** e a base da feature.
- `06-ver-e-editar` (merge): os campos do formulário e a página da tarefa, para onde a criação leva.

## Limites da task

- Usa os campos e as mensagens do contrato de `06-ver-e-editar` sem mudá-los.
- Acrescenta o aviso de criação à página da tarefa.
