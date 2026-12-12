# Skill `mass-spec-ai`: sem redundância entre os arquivos

Spec em revisão, de 2026-12-09. Muda o que a skill [`mass-spec-ai`](README.md) escreve em `.mass-spec/`, para que cada fato fique em um arquivo só. Não muda as fases, os gates nem os papéis.

**Base:** a leitura das duas specs que a skill já entregou, `001-organizations-web` e `002-criar-organizacao`, e uma sessão de perguntas com o mantenedor em 2026-12-09.

## Problema

Nas duas specs entregues, o mesmo conteúdo aparece em vários arquivos:

- **Cenários em quatro cópias:** `spec.md`, `task.md` (cópia literal, exigida pelo `validate`), briefing de implementação e briefing de verificação.
- **Briefings que concatenam as fontes:** cada um repete `task.md`, `contract.md`, `plan.md`, os Limites, as armadilhas e as Decisões transversais. Têm de 14 a 21 KB e ficam versionados; na 001 somam cerca de 330 KB.
- **Uma decisão em até sete lugares:** na 002, o limite de 10 criações em 10 minutos está nas Premissas, nas armadilhas e no CA-05 do `spec.md`, nas Decisões transversais, no `contract.md` e duas vezes no `plan.md`.
- **O "como" no `spec.md`:** as Premissas citam decorators, funções e caminhos de código, e a spec envelhece quando o código muda. O relatório da 002 registra que ela ainda cita `RENAME_MESSAGES`, renomeado na entrega.
- **Evidências previstas que repetem o plano:** na 002, as dez linhas da tabela do `breakdown.md` dizem o que o Passo 1 de cada `plan.md` repete.
- **Convenções relistadas por task:** das nove convenções do plano da `01-api`, sete valem para qualquer task da API.
- **Relatórios e evidências:** a matriz de cenários existe no relatório da task e no da spec, e cada execução vira um arquivo (dois a quatro por cenário).

## Objetivo

- Cada fato tem um arquivo dono; os outros apontam para ele.
- O briefing de implementação de uma task fica abaixo de 4 KB e não cresce com o plano, o contrato nem o número de cenários. O de verificação carrega também o procedimento do verificador (o que conferir, o formato do veredito), que é do papel, e fica perto de 5 KB.
- O `spec.md` aprovado no gate fala de produto e de comportamento, e continua correto depois de um rename no código.
- Os evals de comportamento que já existem continuam passando.

## Fora do escopo

- Reescrever as specs 001 e 002: estão em `done` e ficam como estão.
- Manter no CLI qualquer leitura do formato antigo, ou um número de versão do formato: o formato desta spec é o único.
- Mudar fases, gates, papéis ou a regra de que quem implementa não verifica.
- A sobreposição entre `questions.md`, `log.jsonl` e as aprovações do `state.json`: os três são escritos só pelo CLI, e o ganho é pequeno.

## Regra de base

**Cada fato tem uma casa só; os outros arquivos apontam por caminho e seção.** A regra entra em "Regras de todas as fases" do `SKILL.md` e vale também para o briefing. As decisões abaixo são aplicações dela.

## Decisões

1. **Alvo.** Muda só a skill, em `.claude/skills/mass-spec-ai/`: referências, templates, exemplo, evals e `scripts/mass_spec.py`.

2. **Briefing como índice.** O briefing deixa de copiar as fontes. Ele traz:
   - o papel, as regras e o formato do retorno;
   - o que é só da rodada: as decisões e respostas, e o caminho do `reviews/round-NN.md` com os achados a corrigir, que moram lá;
   - a lista "leia antes de começar", com caminho e seção: `task.md`, `contract.md`, `plan.md`, as seções Limites e Domínio e armadilhas do `spec.md`, os cenários da task pelos IDs, as Decisões transversais do `breakdown.md`, e os checks e as convenções da área no `context.md`;
   - o commit em que as fontes valem.

   O retorno do subagente lista os arquivos que ele leu, e o orquestrador confere a lista. Com `versioned: false`, os caminhos são absolutos, do repositório principal. O briefing continua versionado.

   Isto revisa a decisão 27 da spec original ("o briefing é tudo o que eles têm"): o subagente continua sem receber a conversa nem a skill, mas lê os arquivos de planejamento que o briefing cita.

3. **Cenários só no `spec.md`.** O `task.md` lista o ID e o título de cada cenário. O `validate` confere que cada ID existe no `spec.md`, pertence a exatamente uma task e tem o título igual. Somem a comparação caractere a caractere e o passo de editar a cópia quando um cenário muda depois do gate.

4. **Premissas sem o "como".** As Premissas do `spec.md` guardam decisões de produto e de comportamento observável. O que cita decorator, função ou arquivo vai para as Decisões transversais ou para o `plan.md`. Uma premissa inferida do código descreve o comportamento e cita o arquivo de origem como prova. O `ready spec` avisa, sem recusar, quando uma premissa traz identificador de código.

5. **Domínio e armadilhas sem repetir regra.** Uma armadilha que vira limite ou cenário fica só lá. A seção guarda o porquê que não é ordem nem é verificável; vazia, fica "Não se aplica: <motivo>".

6. **Decisões transversais.** A seção guarda só o que nenhum contrato diz e que mais de uma task usa. Forma de rota, payload ou erro vira uma linha que aponta para o contrato da task dona. Uma decisão que só uma task usa vai para o `plan.md` dela.

7. **Evidências previstas.** A tabela lista só os cenários cuja evidência não é um teste automatizado do repositório. Para os outros, uma linha diz que o teste está descrito no plano de cada task. O título continua obrigatório.

8. **Convenções por área.** As convenções gerais de cada área do repositório moram no `context.md`, numa seção por área, com as fontes. Entram com a aprovação do usuário no gate da onda. O `plan.md` cita só as da task. O verificador reprova a violação de uma convenção citada em qualquer das duas listas.

9. **Relatório da spec.** A matriz mantém uma linha por cenário, com o resultado da integração e a evidência dela, e aponta para o relatório da task. "Título" e "Teste que o cobre" ficam só no relatório da task.

10. **Evidências.** Um arquivo por cenário e por task (`evidence/CA-01.md`), com um bloco por execução. O cabeçalho comum (commit, pasta) aparece uma vez por rodada. Screenshots e scripts seguem como arquivos ao lado.

11. **Um formato só.** O formato desta spec é o final e o oficial da skill. O CLI não guarda número de versão, não reconhece o formato antigo e não o converte. As specs 001 e 002, já entregues, ficam em `.mass-spec/` como registro.

## Onde cada fato mora

| Fato | Arquivo dono |
|---|---|
| Cenário (título e gherkin) | `spec.md` |
| Decisão de produto ou de comportamento | `spec.md`, Premissas |
| O que fazer ou não fazer nesta entrega | `spec.md`, Limites |
| O porquê que o código não mostra | `spec.md`, Domínio e armadilhas |
| Quais cenários uma task entrega | `breakdown.json` e `task.md` (IDs e títulos) |
| Forma de rota, payload ou erro | `contract.md` da task que o implementa |
| Decisão técnica que mais de uma task usa | `breakdown.md`, Decisões transversais |
| Decisão técnica de uma task só, e o teste de cada cenário | `plan.md` |
| Convenção geral de uma área, checks, lições | `context.md` |
| Convenção específica da task | `plan.md` |
| Teste que cobre o cenário, resultado da rodada | `report.md` da task |
| Resultado da integração | `report.md` da spec |
| Saída de cada execução | `evidence/CA-NN.md` |
| Papel, regras, achados e respostas da rodada | briefing |

## Avaliação

- **Exemplo:** `examples/prazos/` reescrito no formato novo.
- **Testes do CLI:** `scripts/tests/test_mass_spec.py` cobre o `validate` novo, o briefing-índice, e o arquivo de evidência por cenário.
- **Evals:** dois graders novos nos quatro casos: o briefing não contém bloco gherkin nem o texto do plano; nenhum cenário aparece copiado fora do `spec.md`.
- **Medida:** no eval `tres-tasks-paralelas`, antes e depois, os bytes de `.mass-spec/` sem as imagens e o tamanho médio do briefing. Meta: briefing de implementação abaixo de 4 KB, com os graders de comportamento passando. Eles cobrem o risco da decisão 2: um subagente que pula uma leitura falha na verificação ou na evidência de um cenário.

## Entrega

- Um PR, com commit `feat(mass-spec)!:`. As mudanças dependem umas das outras, e a skill ficaria quebrada entre merges separados.
- Feita sem a própria skill: usá-la para se alterar rodaria o formato que está sendo removido. Vale o fluxo de entrega do `AGENTS.md`.
- Documentação: `docs/reference/mass-spec.md`, novo, com o estado atual da skill e a tabela "Onde cada fato mora"; entrada no `docs/CHANGELOG.md`.
