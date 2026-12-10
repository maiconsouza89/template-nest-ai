# Descoberta

Cada fase descobre só o que ela usa e acrescenta à seção **Descoberta** do `.mass-spec/context.md`. A descoberta guarda links e inferências, nunca cópias: uma cópia envelhece, um link não.

| Fase | O que descobrir | Onde costuma estar |
|---|---|---|
| `discover` | idioma do repositório; se ele tem fluxo de spec próprio; onde fica a documentação de agente | `AGENTS.md`, `CLAUDE.md`, `README`, `docs/`, `CONTRIBUTING` |
| `specify` | contexto de produto, glossário e termos do domínio, specs e ADRs relacionados, lições do `context.md` | `docs/`, glossário, ADRs, specs anteriores em `.mass-spec/` |
| `breakdown` | estrutura do código, áreas que várias tasks tocariam, ferramentas de teste e de evidência, fluxo de git | árvore de pastas, configuração de teste, CI, `CONTRIBUTING` |
| `plan` | stack e versões, arquitetura, convenções, skills e documentação de agente que valem para a task; as convenções gerais da área vão para a seção **Convenções** | manifestos de pacote, documentação de agente da pasta tocada, skills do repositório |
| `implement` | checks (lint, build, testes) e passos de qualidade do fluxo de entrega | documentação de agente, scripts do manifesto, CI |

## Como registrar

- Abra a seção com o commit em que a descoberta foi feita (`git rev-parse --short HEAD`). Numa spec posterior, `git diff --stat <commit> HEAD` mostra o que mudou; confira de novo só o que foi afetado.
- Um item por linha: o fato, e o arquivo de onde saiu. Fato documentado: "Convenção de commits: `CONTRIBUTING.md`". Fato inferido: "Inferido: cada comando é uma função `cmd_*` (`tarefas/cli.py`)".
- O que nem a documentação nem o código respondem vira pergunta da fase, não palpite.
- Na fase `implement`, preencha as seções **Checks** (um comando por linha, exatamente como o repositório os define) e **Passos de qualidade** (as revisões por agente que o fluxo de entrega pede, e onde caem documentação e changelog). Os subagentes leem as duas pelo briefing: um subagente só conhece os checks que estiverem ali.

## Fim da fase `discover`

A seção Descoberta tem o commit, o idioma, a documentação de agente encontrada e a resposta a "o repositório tem fluxo de spec próprio?". Se tem, valem as regras dele onde conflitarem com a skill; diga isso ao usuário já e registre com `question add --kind decisao`. Depois: `transition --to specify`.
