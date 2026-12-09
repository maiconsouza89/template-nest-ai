# O `breakdown.json`

É o único arquivo JSON que você escreve; os outros (`config.json`, `state.json`, `log.jsonl`) e o `questions.md` são do CLI, e o formato deles está em `ms --help`.

```json
{
  "tasks": [
    {
      "id": "01-prazo",
      "title": "Dar um prazo a uma tarefa",
      "scenarios": ["CA-01", "CA-02"],
      "depends_on": [],
      "areas": ["tarefas/cli.py", "README.md"]
    },
    {
      "id": "02-atrasadas",
      "title": "Listar as tarefas atrasadas",
      "scenarios": ["CA-03", "CA-04"],
      "depends_on": [{"task": "01-prazo", "type": "contract"}],
      "areas": ["tarefas/cli.py", "README.md"]
    }
  ]
}
```

| Campo | Regra |
|---|---|
| `id` | `NN-<slug>`: dois dígitos, hífen, minúsculas, dígitos e hífens. É também o nome da pasta em `tasks/` |
| `scenarios` | os IDs do `spec.md` que a task entrega; cada ID em exatamente uma task |
| `depends_on` | `task` é o id de outra task; `type` é `contract` (mesma onda, contra o contrato) ou `merge` (onda seguinte) |
| `areas` | arquivos ou pastas que a task toca; `waves` avisa quando duas tasks da mesma onda dividem uma área |

Depois de editar o arquivo, rode `ms waves`: ele recalcula ondas, lotes e ordem dos merges e regrava a tabela do `breakdown.md`.
