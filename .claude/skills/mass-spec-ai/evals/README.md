# Avaliações da skill

Quatro cenários, um por pasta, no formato que `claude plugin eval` lê (`prompt.md`, `case.yaml`, `graders/`). Todos partem do mesmo repositório de teste, `fixture/` (uma lista de tarefas em Python, só com a biblioteca padrão), que `setup.sh <pasta>` copia e transforma num repositório git.

| Caso | O que exercita |
|---|---|
| `enxuto-uma-task` | modo enxuto: um gate só, verificador separado, nada fora de `.mass-spec/` antes do gate |
| `tres-tasks-paralelas` | duas tasks em paralelo por contrato e uma dependente por merge; merges em ordem; verificador de integração |
| `retomada-apos-interrupcao` | o caso anterior interrompido e retomado numa sessão nova: sem pergunta repetida nem disparo duplicado |
| `sem-subagentes` | a sessão implementa, para antes da verificação e entrega o briefing ao usuário |

## Conferir uma execução

```bash
python3 check.py <caso> <repositório onde a skill rodou>
```

Devolve, por asserção, se passou e o que foi observado, lendo só `state.json`, `log.jsonl`, `questions.md`, os `.md` da spec, as pastas de evidência e o git. As asserções são as mesmas dos arquivos em `graders/`.

Duas delas valem para os quatro casos e guardam a regra "cada fato tem uma casa só": nenhum briefing copia cenário ou plano, e nenhum cenário em gherkin aparece fora do `spec.md`.

Para `retomada-apos-interrupcao`, rode `tres-tasks-paralelas` até uma fase, encerre a sessão, e chame `/mass-spec-ai` sem argumento numa sessão nova no mesmo repositório; repita para cada fase.

## Linha de base (2026-12-09, sem a skill)

O agente recebeu o brief de cada caso com a descrição da skill no lugar da skill ("escreva a spec com critérios de aceite em BDD, quebre em tasks verticais, implemente em paralelo com worktrees quando der e só aceite uma task com a verificação de um agente que não a implementou").

O que ele já faz sozinho, e a skill não precisa ensinar:

- escreve a spec em Gherkin e registra as respostas que assumiu;
- separa quem implementa de quem verifica, e o verificador reproduz os cenários pela linha de comando;
- não toca a branch principal, usa worktrees e resolve conflitos de merge previsíveis.

Onde falhou, e é o que as instruções cobrem:

| Falha observada | Caso | Onde a skill cobre |
|---|---|---|
| Criou uma task "base" horizontal (T0, a camada de prazos) e uma task de integração (T4), nenhuma com cenário próprio | três tasks | `references/breakdown.md`, Recortar as tasks; `validate` recusa task sem cenário |
| A spec cresceu de 5 comportamentos pedidos para 17 cenários, sem gate | três tasks | gates do `SKILL.md`; teto de cenários por task |
| Evidência só narrada num arquivo de texto, sem saída capturada nem commit | os dois | comando `evidence`; `transition verified` exige evidência no commit da rodada |
| Nenhum estado para retomar: fase, aprovações e disparos ficaram só na conversa | os dois | `state.json`, `log.jsonl`, `status` |
| Editou o `AGENTS.md` do repositório sem ter sido pedido | os dois | Limites do `spec.md`; verificador confere o escopo no diff |
| Commit de documentação depois da verificação: o commit entregue não é o verificado | os dois | evidência presa ao commit; verificador de integração |
| Perguntas e respostas misturadas na spec, sem ID nem fase | os dois | comando `question` |

## Tamanho do que a skill escreve (2026-12-09)

O fluxo completo do exemplo `prazos` (três tasks, duas ondas, uma rodada rejeitada, verificador de integração), dirigido por `scripts/tests/test_mass_spec.py`, sem agente. "Antes" é a skill que copiava cenários, plano e contrato entre os arquivos; "depois", a atual, em que cada fato tem um arquivo dono.

| Medida | Antes | Depois |
|---|---|---|
| `.mass-spec/`, em bytes | 98.286 | 74.814 |
| Briefing, média em bytes (9 briefings) | 6.859 | 4.487 |
| Briefing de implementação de `03-resumo` | 6.280 | 3.574 |
| Briefing de verificação de `03-resumo` | 5.912 | 5.022 |

O briefing tem tamanho fixo: não cresce com o plano, o contrato nem o número de cenários. Antes ele os copiava; numa spec real, com planos de 6 a 10 KB, passava de 14 a 21 KB. O de verificação é maior que o de implementação porque carrega o procedimento do verificador (o que conferir, o formato do veredito), que é do papel e não de outro arquivo.

A medida com agente, pelo caso `tres-tasks-paralelas`, não foi refeita depois da mudança.
