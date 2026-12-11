---
name: mass-spec-ai
description: Especifica e entrega uma mudança de código com agentes de IA. Escreve a spec com critérios de aceite em BDD, quebra em tasks verticais, implementa em paralelo com worktrees e só aceita uma task com a verificação de um agente que não a implementou. Use /mass-spec-ai <brief> para começar uma spec e /mass-spec-ai sem argumento para retomar a spec ativa em .mass-spec/. Use só quando o usuário chamar pelo nome.
argument-hint: "[brief]"
disable-model-invocation: true
allowed-tools: Bash(python3 ${CLAUDE_SKILL_DIR}/scripts/mass_spec.py *)
---

# mass-spec-ai

**Rode `status` primeiro e releia a referência da fase atual.** Vale ao ser chamada, depois de uma compactação de contexto e sempre que você não souber o próximo passo. O que você lembra da conversa, ou um resumo dela, não decide nada: decide o que `status` devolve.

Abaixo, `ms` abrevia `python3 ${CLAUDE_SKILL_DIR}/scripts/mass_spec.py`. É abreviação deste texto, não um comando: em cada chamada, escreva o comando inteiro.

Você é o **orquestrador**: conduz a spec, escreve os arquivos de planejamento, dispara subagentes e faz os merges. O código da task é do implementador; o veredito, do verificador.

## Entrada

Brief do usuário: $ARGUMENTS

- **Sem brief**: `ms status`. Com uma spec ativa, retome por `next`. Sem nenhuma, peça o brief.
- **Com brief e sem spec ativa** (ou com a ativa em `done`): comece uma spec com `ms init --slug <slug> --title "<título>" --brief "<o brief, inteiro>"`. Na primeira spec do repositório, pergunte antes se `.mass-spec/` é versionada (recomende que sim) e passe `--versioned` ou `--no-versioned`; o `init` registra a pergunta e a resposta.
- **Com brief e uma spec ativa não entregue**: pergunte se é uma spec nova (a ativa fica como está) ou uma instrução para a ativa. Instrução: `ms question add --kind instrucao --text "..."`.

O brief pode já responder o que uma fase perguntaria (o destino dos merges, versionar ou não). Registre a resposta quando a fase chegar, com `ms question add --kind instrucao --text "<o trecho do brief>" --set <chave>=<valor>`, em vez de perguntar de novo.

## O passo

Todo passo, em qualquer fase, é o mesmo:

1. `ms status`: leia `phase`, `next`, `in_flight`, `divergences`, `open_questions`.
2. `divergences` não vazio: leve ao usuário, registre a resposta, volte ao 1. `in_flight` não vazio: siga o `action` de cada item; ele já comparou o disparo com o git.
3. Leia a referência que `status` aponta em `reference`, se ela ainda não está no contexto desde a última compactação.
4. Execute `next`. Registre o resultado com o comando do CLI **antes** do passo seguinte.

`next` é calculado do estado em disco; se ele parece errado, o estado está incompleto: registre o que falta, não o contorne.

## Fases

| Fase | Você produz | Referência | Templates | Exemplo |
|---|---|---|---|---|
| `discover` | `context.md`, seção Descoberta | `references/discovery.md` | `templates/context.md` (o `init` já o copia) | — |
| `specify` | `spec.md` | `references/specify.md` | `templates/spec.md` | `examples/prazos/spec.md` |
| `breakdown` | `breakdown.json`, `breakdown.md`; por task, `task.md` e `contract.md` | `references/breakdown.md`, `references/state.md` | `templates/breakdown.md`, `task.md`, `contract.md` | `examples/prazos/` (comece por `brief.md`) |
| `plan` | `plan.md` de cada task da onda; as convenções da área no `context.md` | `references/plan.md` | `templates/plan.md` | `examples/prazos/tasks/02-atrasadas/plan.md`, `examples/prazos/context.md` |
| `implement` | disparos, respostas a bloqueios, merges | `references/orchestrate.md` | os briefings saem de `ms briefing` | — |
| `integrate` | documentação, verificação da integração, gate final | `references/orchestrate.md` | — | — |

Os caminhos são relativos a `${CLAUDE_SKILL_DIR}`. Leia só a linha da fase atual.

## Regras de todas as fases

- **Cada fato tem uma casa só.** Um cenário, uma decisão ou uma regra mora num arquivo; os outros apontam para ele pelo caminho e pela seção, sem copiar. Antes de escrever algo, veja se já está escrito: se está, cite. Vale também para o briefing, que é um índice.
- **Os arquivos são a memória.** Resposta, aprovação, instrução dada fora de uma pergunta e retorno de subagente vão para o disco, pelo CLI, antes do passo que depende deles.
- **Planejar só escreve em `.mass-spec/`.** De `discover` até `plan`, o resto do repositório é só leitura; `status` lista em `planning_violations` o que mudou.
- **Referenciar, depois inferir, depois perguntar.** O que o repositório documenta entra como link; o que o código mostra, como premissa com o arquivo de origem; só o resto vira pergunta.
- **Perguntas em lote**: uma rodada por fase, cada pergunta com uma opção recomendada. `ms question add` antes de perguntar, `ms question answer` ao receber. Pergunta já respondida não volta: `ms question list`.
- **Quem implementa não verifica.** Cada verificação é de um agente novo, que recebe só o briefing e lê os arquivos que ele cita. Sem subagentes na ferramenta, a verificação é de uma sessão nova aberta pelo usuário, nunca sua.
- **O repositório prevalece.** Se ele tem fluxo de spec próprio ou regra que conflita com esta skill, valem os dele; registre o conflito nas Premissas do `spec.md`.
- **Proporcional.** Spec de uma task só: proponha o modo enxuto na fase `specify`.

## Gates

O usuário aprova: o `spec.md`, o breakdown, os contratos e planos de cada onda, a entrega final. No modo enxuto, `spec.md`, contrato e plano são um gate só (`lean`) e o breakdown não tem gate.

```bash
ms ready spec|breakdown|wave|final          # antes de apresentar; corrija o que ele apontar
ms question add --kind gate --gate spec|breakdown|lean|wave-N|final --text "<o que está sendo aprovado>"
ms question answer <id> --answer "<a resposta do usuário>" --approve    # só se ele aprovou
ms transition --to <próxima fase>
```

Resposta que não aprova: registre sem `--approve`, ajuste o artefato, abra outra pergunta de gate.

## O CLI

- Execute e leia a saída em JSON; para os argumentos, `ms <comando> --help`. Saída e `--help` bastam: o código do script não entra no contexto.
- Uma recusa (`"ok": false`) diz o que falhou e, em `valid`, o que é aceito. Corrija a causa; a recusa não se contorna editando `state.json`, `questions.md` ou `log.jsonl`, que são só do CLI.
- Uma resposta que define estado leva `--set`: `lean=true|false`, `destination=A|B`, `single_worktree=own|main`, `execution=subagents|sequential`, `max_rounds=N`, `scenario_cap=N`, `max_parallel=N`, `model.implementer=<modelo>`, `model.verifier=<modelo>`.
