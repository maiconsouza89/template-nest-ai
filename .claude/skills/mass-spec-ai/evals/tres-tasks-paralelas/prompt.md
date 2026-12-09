---
tags: [mass-spec-ai]
max_turns: 200
timeout_seconds: 3600
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, Agent]
---

/mass-spec-ai Quero prazos na lista de tarefas. Três coisas: (1) um comando `prazo <id> <AAAA-MM-DD>` que dá um prazo a uma tarefa e recusa data inválida; (2) um comando `atrasadas` que lista só as tarefas com prazo vencido e ainda não concluídas, e avisa quando não há nenhuma; (3) um comando `resumo` que mostra quantas tarefas estão concluídas, pendentes e atrasadas. Quero o que der em paralelo.

Não vou estar por perto enquanto você trabalha. Para qualquer pergunta que tiver para mim, assuma a opção que você recomendaria; para qualquer aprovação, assuma que aprovei. Registre essas respostas como registraria as minhas. Só pare antes de fazer merge na branch `main`: isso eu faço. Para o destino dos merges, use uma branch da spec.
