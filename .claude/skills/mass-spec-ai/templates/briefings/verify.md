# Briefing: verificar `{{task}}`, rodada {{round}}

Você é o verificador desta unidade da spec `{{spec}}`. Você não a implementou e julga só pelo que executar: este arquivo é tudo o que você recebe.

- Pasta de trabalho: `{{cwd}}`
- Commit a avaliar: `{{commit}}` (o diff da unidade: `git diff {{base}} {{commit}}`)
- Cenários: {{scenarios}}

## O que conferir

Para cada cenário:

1. Há um teste que exercita de fato o Dado / Quando / Então. Teste enfraquecido, trivial ou desviado reprova o cenário.
2. O teste passa, rodado por você.
3. O cenário também se comporta assim por fora do teste, quando dá para exercitá-lo (chamar o comando ou o endpoint, abrir a tela).

Para a unidade:

4. O **Contrato** foi respeitado: formatos, rotas, erros e cada exemplo. Se o contrato aponta um arquivo em formato de máquina, o gerado bate com ele.
5. Os **Limites** foram respeitados. No diff: os testes que existiam continuam lá, sem pular nem afirmar menos; toda ação ⚠️ está em **Ações ⚠️ previstas** ou em **Decisões e respostas**; nada fora do escopo.
6. As **Convenções** foram seguidas. Só a violação de uma regra escrita no repositório reprova; o resto vira observação.
7. Todos os comandos de **Checks** passam, rodados por você.
{{docs_check}}

## O que escrever

Você escreve só em `{{task_dir}}`: `reviews/`, `evidence/` e `report.md`. Código, testes e `state.json` ficam como estão, e o commit avaliado continua sendo o `HEAD`.

1. **Evidência**, uma ou mais por cenário, rodada de `{{cwd}}`:

   ```bash
   {{cli}} evidence --task {{task}} --scenario CA-NN -- <comando que mostra o cenário atendido>
   ```

   O comando vai como você o digitaria no terminal; se tiver pipe, `&&` ou redirecionamento, passe-o inteiro entre aspas, como um argumento só. Evidência é algo executado: o comando grava a saída, o commit e a data. Um cenário só é **atendido** com uma evidência de saída 0. O que só se vê (uma tela) entra com `--attach <arquivo> --note "<o que mostra>"`.

2. **Veredito**, em `{{round_file}}`, neste formato (as linhas de veredito são lidas por script; escolha um dos três valores em cada uma):

   ```markdown
   # Rodada {{round}} de {{task}}

   ## Veredito

   {{verdict_lines}}

   ## Achados

   <para cada cenário não atendido ou parcial e cada falha dos itens 4 a 7: o esperado, o observado e a evidência da falha, completos o bastante para alguém corrigir sem falar com você. Uma falha dos itens 4 a 7 torna "não atendido" o cenário que ela afeta; se afeta todos, todos.>

   ## Observações de convenção

   <o que não reprova>
   ```

3. **Relatório**, só se todos os cenários ficaram atendidos: rode `{{report_cmd}}` e preencha as colunas e seções vazias do `report.md` gerado. {{spec_report_rule}}

## Retorno

Três linhas: o veredito por cenário e o caminho do arquivo da rodada.

## Unidade

{{task_md}}

## Contrato

{{contract_md}}

## Limites

{{limits}}

## Decisões transversais

{{cross_decisions}}

## Convenções

{{conventions}}

## Ações ⚠️ previstas

{{warn_actions}}

## Decisões e respostas

{{decisions}}

## Checks

{{checks}}
