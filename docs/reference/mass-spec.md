# Skill `mass-spec-ai`

Referência do que a skill `mass-spec-ai` escreve em `.mass-spec/`: os arquivos de uma spec, o que cada um guarda e o formato dos que o CLI lê. A skill fica em `.claude/skills/mass-spec-ai/` e só roda quando o usuário a chama (`/mass-spec-ai <brief>`, ou sem argumento para retomar a spec ativa). O desenho original e as decisões estão em [`docs/product/specs/mass-spec-ai/`](../product/specs/mass-spec-ai/README.md); as que tiraram a redundância entre os arquivos, em [`formato-2.md`](../product/specs/mass-spec-ai/formato-2.md).

## A regra dos arquivos

Cada fato tem um arquivo dono; os outros apontam para ele pelo caminho e pela seção, sem copiar. Um cenário mora no `spec.md`, a forma de uma rota mora no contrato da task que a implementa, e o briefing de um subagente é um índice do que ler.

## Onde cada fato mora

| Fato | Arquivo dono |
|---|---|
| Cenário: título e gherkin | `spec.md`, seção Cenários |
| Decisão de produto ou de comportamento observável | `spec.md`, seção Premissas |
| O que fazer ou não fazer nesta entrega | `spec.md`, seção Limites |
| O porquê que o código não mostra | `spec.md`, seção Domínio e armadilhas |
| Quais cenários uma task entrega | `breakdown.json`; o `task.md` repete só o ID e o título |
| Forma de rota, payload ou erro | `contract.md` da task que o implementa |
| Decisão técnica que mais de uma task usa | `breakdown.md`, seção Decisões transversais |
| Decisão técnica de uma task só, e o teste de cada cenário | `plan.md` da task |
| Convenção geral de uma área do repositório | `.mass-spec/context.md`, seção Convenções |
| Convenção que só vale para a task | `plan.md`, seção Convenções |
| Checks, passos de qualidade e lições | `.mass-spec/context.md` |
| Teste que cobre o cenário e resultado da rodada | `report.md` da task |
| Resultado de cada cenário na integração | `report.md` da spec |
| Saída de cada comando rodado como evidência | `evidence/CA-NN.md` |
| Papel, regras do papel e o que é só da rodada | briefing |

## Estrutura de `.mass-spec/`

```text
.mass-spec/
├── config.json               # do CLI: versionamento, branches, tetos, modelos
├── context.md                # do repositório: Descoberta, Convenções, Checks, Passos de qualidade, Lições
└── NNN-<slug>/               # uma pasta por spec
    ├── spec.md
    ├── breakdown.json        # tasks, cenários de cada uma, dependências, áreas
    ├── breakdown.md
    ├── questions.md          # do CLI: brief, perguntas, respostas, gates
    ├── state.json            # do CLI: fase, onda, aprovações, tasks
    ├── log.jsonl             # do CLI: um evento por linha
    ├── report.md             # da integração
    ├── briefings/, reviews/, evidence/   # da integração
    └── tasks/NN-<slug>/
        ├── task.md
        ├── contract.md
        ├── plan.md
        ├── state.json        # do CLI
        ├── questions.md      # do CLI: dúvidas do implementador
        ├── report.md
        ├── briefings/        # <tipo>-round-NN.md
        ├── reviews/          # round-NN.md, o veredito de cada rodada
        └── evidence/         # CA-NN.md e os anexos
```

Os arquivos marcados "do CLI" são escritos só por `scripts/mass_spec.py`; o formato deles sai em `python3 .claude/skills/mass-spec-ai/scripts/mass_spec.py --help`.

## Formatos que o CLI confere

| Arquivo | O que é rígido |
|---|---|
| `spec.md` | Os oito títulos (Objetivo, Público, Critérios de sucesso, Fora do escopo, Premissas, Domínio e armadilhas, Limites, Cenários) e cada cenário como `### CA-NN: <título>` seguido de um bloco `gherkin` com Dado, Quando e Então |
| `task.md` | A seção Cenários, com uma linha `- CA-NN: <título>` por cenário, o título igual ao do `spec.md`. Um bloco `gherkin` no arquivo é erro |
| `contract.md` | A seção Expõe, com um `### <item>` por coisa exposta e um bloco de código com exemplo em cada item; ou a linha `Sem contrato: <motivo>` |
| `breakdown.md` | Os marcadores do grafo (a tabela entre eles é gerada por `waves`) e os títulos Decisões transversais, Plano de integração e Evidências previstas |
| `plan.md` | Os títulos Passos, Convenções e Ações ⚠️ previstas |
| `report.md` | A matriz, com uma linha por cenário; no da spec, também os títulos O que revisar e Lições |

`validate` e `ready` recusam o que foge disso. `validate` e `ready` avisam, sem recusar, quando uma premissa cita entre crases um nome de função, classe, decorator ou constante: a premissa descreve o comportamento e cita o arquivo de origem. `ready wave` avisa quando a seção Convenções do `context.md` está vazia.

## O briefing

Um briefing é o arquivo que um subagente recebe: `implement-round-NN.md` para o implementador, `verify-round-NN.md` para o verificador. Ele traz:

- o papel, as regras do papel e o formato do retorno;
- a lista **Leia antes de começar**: a pasta da spec, a pasta da task e o `context.md`, e depois cada arquivo e seção a ler;
- o commit da integração em que essas fontes valem;
- o que é só da rodada: as decisões e respostas, e o caminho do `reviews/round-NN.md` com os achados a corrigir.

O que cada papel lê:

| Fonte | Implementador | Verificador |
|---|---|---|
| `task.md` | inteiro | inteiro |
| `spec.md`, Cenários | os da task | os da task |
| `contract.md` | inteiro | inteiro |
| `plan.md` | inteiro | Convenções e Ações ⚠️ previstas |
| `spec.md`, Limites | sim | sim |
| `spec.md`, Domínio e armadilhas | sim | não |
| `breakdown.md`, Decisões transversais | sim | sim |
| `context.md`, Checks e Convenções das áreas tocadas | sim | sim |
| `context.md`, Passos de qualidade | sim | não |

O verificador de integração lê todos os cenários e os contratos de todas as tasks. O retorno de um subagente lista os arquivos que ele leu, e o orquestrador confere essa lista com a do briefing.

## A evidência

Cada cenário tem um arquivo por unidade, `evidence/CA-NN.md`, escrito pelo comando `evidence`. Uma seção `## Commit <sha>` abre cada rodada, com a pasta em que os comandos rodaram, e cada execução entra embaixo. Uma execução rodada de outra pasta traz a própria linha **Pasta**, que vale dali em diante:

````markdown
# Evidência CA-05

## Commit fe597db1cec1e3503cd60b997912fee49628b0a9

- **Pasta:** /caminho/da/worktree

### Execução 1

- **Data:** 2026-12-09T19:39:04Z
- **Comando:** `python3 -m unittest discover -s tests`
- **Código de saída:** 0

```text
Ran 5 tests in 0.016s

OK
```
````

Um anexo (`--attach`) é copiado para a mesma pasta como `CA-NN-<execução>-<nome do arquivo>` e a execução fica com o código de saída `anexo`. Uma task só passa a `verified` quando cada cenário dela tem uma execução com saída 0, ou um anexo, no commit da rodada.

## Os relatórios

- **Da task** (`tasks/<task>/report.md`): por cenário, o título, o teste que o cobre, o resultado da rodada e o arquivo de evidência; depois os checks, os desvios, as observações de convenção, as pendências e as rodadas.
- **Da spec** (`report.md`): por cenário, a task dona com link para o relatório dela, o resultado na integração e a evidência da integração; depois **O que revisar** e **Lições**. Não repete o teste que cobre o cenário.

## Specs entregues antes deste formato

As specs `001-organizations-web` e `002-criar-organizacao` foram entregues quando o `task.md` copiava os cenários, o briefing copiava as fontes e cada execução de evidência era um arquivo (`CA-NN-MM.md`). Ficam como foram entregues, como registro; o CLI não as converte nem as valida.

## Testes e avaliações da skill

| O quê | Como rodar |
|---|---|
| Testes do CLI: o fluxo inteiro do exemplo `prazos` num repositório temporário | `python3 -m unittest discover -s scripts/tests`, da pasta da skill |
| Avaliações com agente: quatro casos | [`evals/README.md`](../../.claude/skills/mass-spec-ai/evals/README.md) |
| Conferir uma execução pelos arquivos e pelo git | `python3 evals/check.py <caso> <repositório>` |

Os testes do CLI não entram em `pnpm test`: rodam à mão, ao mudar a skill.
