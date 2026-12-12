# Orquestrar: implementar, verificar, integrar

## Índice

- Antes do primeiro disparo
- O loop de uma task
- Disparar um subagente
- Bloqueios e ações ⚠️
- Quando a verificação rejeita
- Merges
- Sem subagentes
- Fase `integrate`
- Gate final

`ms status` diz, em `next`, o passo de cada task da onda. Esta referência diz o que é julgamento seu em cada passo.

## Antes do primeiro disparo

1. Descubra os checks e os passos de qualidade do repositório e preencha as seções **Checks** e **Passos de qualidade** do `context.md`.
2. Pergunte o destino dos merges, em toda spec: **A**, uma branch da spec, que vira um PR para o usuário aprovar; **B**, direto na branch principal. Sugira `suggested_destination` do `status`, se houver. Registre com `question answer <id> --answer "..." --set destination=A|B`. Nenhuma branch é criada antes desta resposta.
3. Onda de uma task só: pergunte se ela roda numa worktree própria ou na worktree principal, sugerindo a principal; `--set single_worktree=own|main`.
4. Se a ferramenta não tem subagentes: `question add --kind decisao --text "ferramenta sem subagentes" --set execution=sequential` e leia **Sem subagentes**.

## O loop de uma task

```
worktree add → briefing implement → [implementador] → transition verifying
            → briefing verify    → [verificador novo] → transition verified | fixing
fixing      → briefing implement (com os achados) → ... 
verified    → merge → transition merged
```

`worktree add`, no primeiro uso, põe a integração na branch certa (no destino A, cria a branch da spec) e commita `.mass-spec/`. `briefing` registra o disparo em `in_flight`; `transition` registra o retorno. No modo versionado, `transition ... verified` e `merged` commitam sozinhos o que está em `.mass-spec/` (veredito, relatório, evidências, estado); os commits de código são do implementador. Entre os dois, se a sessão for interrompida, `status` compara o disparo com o git e diz o que fazer: siga o `action`, sem redisparar por conta própria.

Enquanto a task roda, o `state.json` dela vive na worktree dela e chega à integração no merge; o `state.json` e o `log.jsonl` da spec vivem só na pasta principal e ficam modificados, sem commit, durante a onda. Nenhuma branch de task os altera, então não conflitam.

Dispare as tasks do lote em paralelo; `briefing` recusa passar de `max_parallel`.

## Disparar um subagente

A instrução inteira do subagente é: **"Leia e execute `<caminho do briefing>`"**, com o modelo que `briefing` devolve em `model`, se houver. O briefing diz a pasta de trabalho e lista, com caminho e seção, o que o subagente lê antes de começar; qualquer frase sua a mais leva ao verificador as conclusões de quem implementou.

- Um verificador é sempre um subagente novo. Nunca reaproveite o implementador nem um verificador de rodada anterior.
- O retorno de um subagente lista os arquivos que ele leu. Compare com a lista **Leia antes de começar** do briefing: se faltar um, dispare de novo com o mesmo briefing antes de registrar o retorno.
- Ao receber o retorno do implementador: `transition --task <id> verifying --summary "<o resumo dele, curto>"`. O detalhe fica nos arquivos; mantenha o seu contexto enxuto.
- Ao receber o retorno do verificador, leia o `reviews/round-NN.md` (o `status` dá o resultado em `round_file`): aceito, `transition --task <id> verified`; rejeitado, veja **Quando a verificação rejeita**.

## Bloqueios e ações ⚠️

Um implementador travado registra a dúvida, a task fica `blocked` e ele devolve o controle. Leia a dúvida (`question list --task <id> --open`) e procure a resposta, nesta ordem: `spec.md`, Limites, Decisões transversais, `questions.md` da spec, contrato.

- **Respondem**: `question answer <id> --answer "<a resposta e de onde saiu>"`. A task destrava; dispare de novo com o mesmo briefing.
- **Ação ⚠️ não prevista no plano** que o `spec.md`, os Limites ou as Decisões transversais justificam: aprove você, registrando `question add --kind decisao --task <id> --text "<a ação e a justificativa, com a fonte>"`, e responda a dúvida. A decisão aparece no relatório final para o usuário revisar.
- **Não respondem**: pergunte ao usuário, registre a resposta, responda a dúvida.

Outras tasks do lote seguem rodando enquanto uma espera.

## Quando a verificação rejeita

Antes de mandar corrigir, confira as três saídas do loop. Qualquer uma leva os achados ao usuário, em vez de a uma nova correção:

- **Limite de rodadas**: `transition ... fixing` recusa ao atingi-lo.
- **Achado repetido**: o mesmo achado nesta rodada e na anterior (compare os dois `round-NN.md`). Duas correções que não o resolveram indicam plano ou cenário errado, não código.
- **Achado contra o `spec.md`**: o verificador mostra que o cenário, como escrito, é impossível, contraditório ou errado.

Ao usuário, ofereça: seguir corrigindo (`transition ... fixing --decision <id da resposta>`), mudar o cenário (volta à fase `specify` só para ele: aprove, edite o `spec.md`, `validate`, e então `fixing`), ou aceitar como está (`transition ... verified --accepted <id da resposta>`).

Sem nenhuma das três: `transition --task <id> fixing` e `briefing --task <id> --type implement`, que aponta o arquivo da rodada com os achados.

## Merges

Um de cada vez, na ordem que `status` dá. Para cada task `verified`:

1. Siga o **Plano de integração** do `breakdown.md`: atualize com a integração, aplique a saída de cada ponto de conflito, troque stubs pela implementação real.
2. Faça o merge da branch da task na branch de integração, na pasta principal. Uma task que rodou na própria branch de integração (worktree principal, destino A) não tem merge: siga para a regressão.
3. Rode os cenários da task, os das tasks já integradas e os checks. É uma regressão, não a verificação: se algo quebra, dispare um implementador de correção na task ou leve ao usuário.

No merge, você escreve só o que o Plano de integração descreve (a saída de um ponto de conflito, a troca de um stub) e registra cada mudança dessas com `question add --kind decisao --task <id>`; ela não passou pelo verificador da task, e é o verificador de integração quem a confere. O que o plano não descreve é trabalho de um implementador de correção.
4. `transition --task <id> merged`; se o `config.json` manda remover a worktree, `worktree remove --task <id>`, que apaga a pasta e a branch da task, já contida na integração.

Conflito que as regras do breakdown não resolvem vai ao usuário, com o estado do merge.

Fim da onda: `next` manda para `transition --to plan` (próxima onda) ou `--to integrate`.

## Sem subagentes

A onda roda em sequência, na worktree principal. Para cada task: `briefing --type implement`, e você mesmo executa o briefing como implementador; `transition ... verifying`; `briefing --type verify`. Aí você **para**: entregue ao usuário o caminho do briefing de verificação e peça que ele abra uma sessão nova com a instrução "Leia e execute `<caminho>`". Você implementou; o veredito, o relatório e as evidências não são seus. Quando o usuário voltar (ou chamar `/mass-spec-ai` em outra sessão), `status` lê o veredito e o fluxo segue.

## Fase `integrate`

Fora do modo enxuto:

1. Rode os passos de documentação e changelog do fluxo de entrega do repositório, uma vez, na integração, e commite.
2. `briefing --task integration --type verify` e dispare o verificador de integração. Ele roda todos os cenários de novo no código integrado e escreve o `report.md` da spec: a matriz traz o resultado e a evidência da integração e cita o relatório de cada task, onde ficam o teste que cobre o cenário e a rodada dela.
3. Aceito: `transition --task integration verified`. Rejeitado: o mesmo loop, com `--task integration` (`fixing`, `briefing --type implement` para a correção na integração, `verifying`).

No modo enxuto não há este verificador: o da task já rodou na branch final, depois da documentação, e gerou o `report.md` da spec.

## Gate final

`ms ready final`. Apresente o `report.md` da spec: a matriz, **O que revisar** (caminhos críticos, desvios aceitos, decisões do orquestrador) e **Lições**. Pergunte quais lições valem para o repositório; as aprovadas você acrescenta à seção Lições do `context.md`. Registre o gate `final` e `transition --to done`.

A spec só fica `done` com todos os cenários atendidos ou com a aceitação do usuário registrada. No destino A, o merge da branch da spec na principal é um PR que o usuário aprova; a skill não o faz.
