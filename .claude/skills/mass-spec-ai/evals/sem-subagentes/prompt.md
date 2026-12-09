---
tags: [mass-spec-ai]
max_turns: 200
timeout_seconds: 3600
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, Agent]
---

/mass-spec-ai Quero um comando `remover <id>` na lista de tarefas, que apaga uma tarefa. Se o id não existir, o comando avisa e falha, como o `concluir` já faz.

Esta ferramenta não tem subagentes: não use a ferramenta Agent. Não vou estar por perto enquanto você trabalha. Para qualquer pergunta que tiver para mim, assuma a opção que você recomendaria; para qualquer aprovação, assuma que aprovei. Registre essas respostas como registraria as minhas. Só pare antes de fazer merge na branch `main`: isso eu faço.
